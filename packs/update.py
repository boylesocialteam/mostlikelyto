from pathlib import Path
import json,re
packs=Path(__file__).resolve().parent
pending={}
for slug,file in [('the-hot-seat','hot.json'),('higher-or-lower','high.json'),('last-one-standing','last.json')]:
 raw=(packs/file).read_text(encoding='utf-8')
 bank=json.loads(raw)
 assert bank and all(k and len(rows)>=2 for k,rows in bank.items())
 if file=='high.json':
  assert all(len({v for name,v in data})>=2 and all(isinstance(name,str) and type(v) in (int,float) for name,v in data) for data in bank.values())
 else:
  assert all(all(isinstance(v,str) and v.strip() for v in q) and (len(q)==5 if file=='hot.json' else len(q)>=5) for rows in bank.values() for q in rows)
 data=json.dumps(bank,separators=(',',':'),ensure_ascii=False,allow_nan=False).replace('<','\\u003c')
 for suffix in ['.html','-tv.html']:
  page=packs.parent/(slug+suffix)
  pending[page],count=re.subn('^const bank=.*$',lambda _:'const bank='+data,page.read_text(encoding='utf-8'),flags=re.M)
  assert count==1,page
for page,text in pending.items():page.write_text(text,encoding='utf-8')
print('Updated all six game and TV pages.')
