"""Read only the state probes from the bundled WKWebView UI test."""
from pathlib import Path
import sys, json, shutil
root=Path(sys.argv[1])
steps=[json.loads((root/f'step{i}.txt').read_text()[9:-1]) for i in range(100)]
assert all(st['overflow']==0 and st['width']==1180 for st in steps)
def first(events,name):
 return next(st for st in events if st['name']==name)
for subject in ['국어','영어','수학','과학','통합사회','한국사']:
 events=[st for st in steps if st['subject']==subject]
 assert first(events,'초안')['available']==54
 assert first(events,'승인')['available']==55
 assert first(events,'출처 변경')['status']=='pending' and not first(events,'기존 세트 차단')['valid']
 assert first(events,'폐기')['status']=='discarded'
 assert first(events,'재편성')['available']==54
 assert first(events,'기초 15')['weak']!=first(events,'심화 30')['weak']
 cross=set()
 for st in events:
  if st['name'] not in ('기초 15','심화 30','재편성','수준 교차 확인'):continue
  assert st['valid'] and len(set(st['ids']))==st['n'] and st['hits']>st['n']/3
  ai=any(t.endswith('-AI') for t in st['ids'])
  assert ai==(st['name'] in ('기초 15','심화 30'))
  if st['name']=='수준 교차 확인':
   levels=[(int(t.split('-')[1])-1)//18 for t in st['ids']]
   assert [levels.count(i) for i in range(3)]==st['quota']
   cross.add(tuple(st['quota']))
 assert cross=={(7,5,3),(14,10,6),(3,5,7),(6,10,14)}
 print(subject,first(events,'초안')['issues'],len(cross))
assert steps[-1]['available']==49
if len(sys.argv)>2:
 out=Path(sys.argv[2])
 (out/'ipad.json').write_text(json.dumps(steps,ensure_ascii=False,indent=1))
 for n in [0,12,25,26,28,29,30,31,32,33,34,35,36,37,38,51,64,99]:
  shutil.copy(root/f'step{n}.png',out)
print('100 steps passed')
