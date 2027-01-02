import json,pathlib,shutil,sys
folder=pathlib.Path(sys.argv[1])
out=pathlib.Path(__file__).resolve().parents[2]/'reports/field'
steps=[]
for i in range(48):
 t=json.loads((folder/f'step{i}.txt').read_text()[9:-1])
 steps.append(t)
 assert t['s']==i//8 and [t['width'],t['height']]==[1180,820]
 if i%8 in (2,3,4,5,6,7):
  n=15 if i%8<5 else 30
  assert t['n']==n and len(set(t['ids']))==n
  assert all((v-1)//30==i//8 for v in t['ids'])
  if i%8 in [3,4,6,7]:
   assert t['at']==n-1 and f'제출 {n}' in t['text']
  if i%8 in [4,7]:assert t['text']==steps[-2]['text']
for i,key in [(0,'list'),(1,'review'),(19,'math15'),(30,'science30'),(46,'history30')]:
 shutil.copyfile(folder/f'step{i}.png',out/(key+'.png'))
(out/'ipad.json').write_text(json.dumps(steps,ensure_ascii=False,indent=1))
print('6 subjects, 12 sets, 48 snapshots OK')
