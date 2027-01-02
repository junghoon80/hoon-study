import json,pathlib,sys,shutil
folder=pathlib.Path(sys.argv[1])
out=pathlib.Path(__file__).resolve().parents[2]/'reports/cross'
batch=json.loads((out/'results.json').read_text())
steps=[]
def read():
 path=folder/f'step{len(steps)}.txt'
 snap=json.loads(path.read_text()[9:-1])
 assert (snap['width'],snap['height'])==(1180,820)
 steps.append(snap['text'])
 return snap['text']
for lesson in batch['lessons']:
 for r in batch['rows']:
  if lesson['subject']!=r['subject']:continue
  text=read()
  assert lesson['title'] in text and r['question'] in text
  assert ('학생 배포 차단' in text)==(not r['pass'])
  assert all(o in text for o in r['options'])
  if r['id'] in {'test30','과학1','통합사회3','영어2','통합사회1','수학2'}:
   shutil.copyfile(folder/f'step{len(steps)-1}.png',out/(r['id']+'.png'))
 student=read()
 assert 'Qwen' not in student and '강의 교차 검증' not in student
assert len(steps)==39
(out/'ipad.json').write_text(json.dumps(steps,ensure_ascii=False,indent=2))
print('39 checks complete')
