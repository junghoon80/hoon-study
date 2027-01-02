from pathlib import Path
import json,re,sys
data=[]
for line in Path(sys.argv[1]).read_text().splitlines():
 if line.startswith('LESSON '):
  _,name,url=line.split()
  lesson=dict(name=name,url=url,frames=[],drafts=[])
  data.append(lesson)
 elif line.startswith('TITLE '):lesson['title']=line[6:]
 elif line.startswith('FRAME '):
  _,a,b,_,n,_,*tags=line.split()
  assert float(b)>float(a)
  lesson['frames'].append(dict(start=round(float(a),2),end=round(float(b),2),characters=int(n),tags=tags[0].split(',') if tags else []))
 elif line.startswith('DRAFT '):lesson['drafts'].append(json.loads(line[6:]))
 elif line.startswith('ERROR '):lesson['error']=line[6:]
 elif line.startswith('END '):lesson['end']=json.loads(line[4:])[0]
assert [d['name'] for d in data]==['국어','영어','수학','과학','통합사회','한국사']
for d in data:
 print(d['name'],d.get('title'),len(d['frames']),len(d['drafts']))
 assert len(d['frames'])==2 and ('error' in d or len(d['drafts'])==2 and d['end']>d['frames'][-1]['end'])
dest=Path(sys.argv[2])
(dest/'drafts-review-only.json').write_text(json.dumps([dict(name=d['name'],drafts=d.pop('drafts')) for d in data],ensure_ascii=False,indent=2))
(dest/'sources.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
