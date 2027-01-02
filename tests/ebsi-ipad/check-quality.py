import json,pathlib,sys,shutil
folder=pathlib.Path(sys.argv[1])
out=pathlib.Path(__file__).resolve().parents[2]/'reports/quality'
batch=json.loads((out/'result.json').read_text())
steps=[]
def read():
 path=folder/f'step{len(steps)}.txt'
 snap=json.loads(path.read_text()[9:-1])
 assert (snap['width'],snap['height'])==(1180,820)
 steps.append(snap['text'])
 return snap['text']
def norm(t):return ''.join(t.split())
for lesson in batch['lessons']:
 for row in batch['results']:
  if lesson['subject']!=row['final']['subject']:continue
  for phase,key in enumerate(['before','guided','final','final']):
   t=row[key]
   text=read()
   assert lesson['title'] in text and t['question'] in text
   assert all(norm(t[k]) in norm(text) for k in ('answer','alternative','reason'))
   if phase==3:
    assert ('재검증 통과' in text)==(not row['errors'])
    assert 'Qwen3' in text
   if (t['id']=='과학1' or (phase==2 and t['id'] in ['국어2','국어3','영어1','수학1','통합사회3','한국사1'])):
    shutil.copyfile(folder/f'step{len(steps)-1}.png',out/(t['id']+'-'+str(phase)+'.png'))
 student=read()
 assert '자동 수정' not in student and 'Qwen' not in student
assert len(steps)==78
(out/'ipad.json').write_text(json.dumps(steps,ensure_ascii=False,indent=2))
print('78 iPad steps OK')
