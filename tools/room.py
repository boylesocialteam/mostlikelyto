"""Optional developer tool. Makes the quiet room tone (tv/audio/room.mp3) from many synthetic voices talking at once.
Same requirements as voice.py. python3 tools/room.py MODEL_FOLDER"""
import os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
TALK = ["Well, we took the train up on Friday and it rained the whole weekend, but honestly the food was lovely and nobody minded at all.",
  "She said she would bring the good glasses, and then of course she left them on the kitchen table, so we used the mugs again.",
  "I have been meaning to paint that hallway since the spring. Maybe next month, when the evenings are a bit lighter.",
  "No, he is much better at cooking than he used to be. Last week he made a proper pie, with pastry and everything.",
  "Did you see the garden? The whole back fence came down in the wind, and the dog thought it was wonderful.",
  "We should do this more often, really. It has been ages since everybody was in the same room at the same time.",
  "They moved out near the coast, a little place with a view of the harbour, and now they never want to come back to town."]
VOICES = ['bf_isabella', 'bm_george', 'bf_lily', 'bm_lewis', 'bm_daniel', 'bf_alice', 'bm_fable']
k = Kokoro(os.path.join(sys.argv[1], 'kokoro.onnx'), os.path.join(sys.argv[1], 'voices.bin')); sr, secs = 24000, 30; n = sr * secs; R = np.random.default_rng(5)
L, Rr = np.zeros(n), np.zeros(n)
for i, (v, t) in enumerate(zip(VOICES, TALK)):
    a, _ = k.create(t, voice=v, speed=1.0, lang='en-gb')
    for j in range(5): # each voice several times, at other pitches, places and moments
        rate = R.uniform(.88, 1.12); b = np.interp(np.arange(0, len(a) - 1, rate), np.arange(len(a)), a)
        if R.random() < .5: b = np.concatenate([b[len(b) // 2:], np.zeros(sr // 2), b[:len(b) // 2]])
        at, pan, far = R.integers(n), R.uniform(.15, .85), R.uniform(.35, 1); idx = (at + np.arange(len(b))) % n
        L[idx] += b * far * (1 - pan); Rr[idx] += b * far * pan
    print(v, flush=True)
# A soft, long echo and a gentle treble cut turn the words into a murmur.
m = int(1.1 * sr); t = np.arange(m) / sr
def wash(x, seed):
    ir = np.random.default_rng(seed).normal(size=m) * np.exp(-t * 6) * np.minimum(1, t / .02); ir /= np.sqrt((ir ** 2).sum())
    return .25 * x + np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(ir, n), n)
x = np.stack([wash(L, 1), wash(Rr, 2)], 1); x *= .1 / np.sqrt((x ** 2).mean())
with tempfile.NamedTemporaryFile(suffix='.wav') as f:
    sf.write(f.name, x, sr)
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tv', 'audio', 'room.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f.name, '-af', 'highpass=f=110,lowpass=f=1500,lowpass=f=2600,alimiter=limit=.7:level=false', '-ar', '24000', '-b:a', '48k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', out], check=True)
