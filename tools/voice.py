"""Optional developer tool. Turns the dealer's spoken takes into the files the website plays.

The dealer is a voice designed in VoiceStudio (github.com/debpalash/VoiceStudio) with the OmniVoice engine:
"female, middle-aged, moderate pitch, british accent". The lines were spoken in batches with [pause 1000ms] between them,
then cut apart. To change a line or the dealer, save one WAV per take, named <key>-<take>.wav as in LINES, then run:

  python3 tools/voice.py FOLDER_OF_WAVS        needs numpy, soundfile and ffmpeg

It writes tv/audio/dealer-c/*.mp3 and tv/audio/lines.js. Give a new dealer a new folder name, so browsers fetch the new files.
"""
import json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
VOICE = 'dealer-c'
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
word = lambda n: ONES[n] if n < 20 else ['twenty', 'thirty'][n // 10 - 2] + ('-' + ONES[n % 10] if n % 10 else '')
ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
LINES = {
    'evening': ['Good evening everyone, and welcome to Game Night Roulette.', 'Good evening, and a very warm welcome to Game Night Roulette.'],
    'welcome': ['Hello everyone, and welcome to Game Night Roulette.', 'Hello, and a very warm welcome to Game Night Roulette.'],
    'again': ["Welcome back, everyone. Shall we begin?", "Lovely to have you back. Here's a new game."],
    'bets': ['Place your bets please, everyone.', "The table's open, so place your bets, please.", "And we're off again. Place your bets, please.", "Whenever you're ready, place your bets, please."],
    'final': ["This is the final spin of the game, so place your bets, please.", "Last round, everyone. Place your bets, please."],
    'finalevening': ["This is your final spin of the evening, so place your bets, please.", "Our last spin of the evening, everyone. Place your bets, please."],
    'last': ['Last bets, please.', 'Any last bets, please?', 'Just a few seconds left. Last bets, please.'],
    'lock': ["That's no more bets, thank you. Good luck, everyone.", 'No more bets now, thank you.', 'Thank you, everyone. No more bets.', 'And no more bets, please. Good luck.'],
    'straight': ["Oh, and we've got a straight-up winner. Well played!", "A straight-up winner. Congratulations!", "Straight up, right on the number. Very well done."],
    'straights': ["Oh, and we've got more than one straight-up winner!", "Straight-up winners at the table. Congratulations, all of you."],
    'house': ['No winners that time, everyone.', "Nothing on that one, I'm afraid.", 'No winners on that spin.'],
    'pay': ["Let's pay the winners.", 'Congratulations to our winners.', 'Well done to our winners there.'],
    'leader': ["And we have a new leader!", "Ooh, there's a change at the top.", "We've a new name at the top of the table."],
    'level': ["And it's level at the top.", "We've got a tie for the lead."],
    'nobets': ["No bets this round, so we'll move on.", "Nothing on the table, so on we go."],
    'pause': ["We'll take a short break there.", "Let's pause there for a moment."],
    'winner': ["And that's the game. Congratulations to our winner!", "That's it, everyone. A big well done to our winner!"],
    'joint': ["Well, we finish level at the top. Congratulations to our joint winners!", "And we have joint winners. Congratulations, all of you!"],
    'thanks': ['Thank you all for playing Game Night Roulette.', 'Thanks for playing, everyone. See you again soon.'],
    'hello': ["Hello, I'll be your dealer.", "Hello there. I'm ready when you are."],
    'n0': ["It's zero. Zero, green.", 'And that lands on zero, green.'],
}
for i, n in enumerate(ORDER[1:], 1):
    w, c, o, h = word(n), 'red' if i % 2 else 'black', 'odd' if n % 2 else 'even', 'low' if n < 19 else 'high'
    LINES[f'n{n}'] = [f'{w.capitalize()}, {c}, {o} and {h}.', f"And it's {w}, {c}. {o.capitalize()} and {h}."]

def main(folder):
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tv', 'audio'); out = os.path.join(here, VOICE); os.makedirs(out, exist_ok=True); book = {}
    for key, takes in LINES.items():
        for i, text in enumerate(takes):
            a, sr = sf.read(os.path.join(folder, f'{key}-{i + 1}.wav')); a = a if a.ndim == 1 else a.mean(1)
            loud = np.flatnonzero(np.abs(a) > .008); a = a[max(0, loud[0] - int(.04 * sr)):loud[-1] + int(.2 * sr)].copy()
            f, b = int(.01 * sr), int(.12 * sr); a[:f] *= np.linspace(0, 1, f); a[-b:] *= np.linspace(1, 0, b) ** 1.5
            # Level only. Light limiting and no heavy compression, so her natural rise and fall is kept.
            gain = 20 * np.log10(.135 / np.sqrt(np.mean(a[np.abs(a) > .02] ** 2)))
            with tempfile.NamedTemporaryFile(suffix='.wav') as t:
                sf.write(t.name, a, sr)
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t.name, '-af', f'highpass=f=70,volume={gain:.2f}dB,alimiter=limit=.85:level=false', '-ac', '1', '-ar', '24000', '-b:a', '72k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', os.path.join(out, f'{key}-{i + 1}.mp3')], check=True)
            book.setdefault(key, []).append([text, round(len(a) / sr, 2)])
    with open(os.path.join(here, 'lines.js'), 'w') as f:
        f.write(f"// Written by tools/voice.py. Each entry: the words, and the length in seconds. Files: {VOICE}/<key>-<take>.mp3\nexport const VOICE = '{VOICE}'\n")
        f.write('export const LINES = {\n' + ',\n'.join(f'  {k}: {json.dumps(v, ensure_ascii=False)}' for k, v in book.items()) + '\n}\n')
if __name__ == '__main__': main(sys.argv[1])
