"""Verify a completed repair-ui.sh run. Keep credentials and app bundle out of evidence."""
import sys,json,pathlib,shutil
root=pathlib.Path(sys.argv[1])
out=pathlib.Path(__file__).resolve().parents[2]/'reports/recovery'
state=json.loads((root/'state.json').read_text())
steps=[]
for i in range(72):
 raw=(root/f'step{i}.txt').read_text()
 step=json.loads(raw[9:-1])
 assert (step['width'],step['height'])==(1180,820)
 steps.append(step['text'])
for group,s in enumerate([2,0,1,3,4,5]):
 i=group*11
 assert '승인' in steps[i+1] and '검토 대기' not in steps[i+1]
 assert '오답 1개' in steps[i+2] and '오답 0개' in steps[i+8]
 old=steps[i+2].split('추천 기준')[1].splitlines()
 new=steps[i+8].split('추천 기준')[1].splitlines()
 assert old[0]!=new[0] and old[2]!=new[2]
 c=next(c for c in state['cases'] if c['s']==s and c['state']=='rekey')
 assert len(c['notices'])==2 and c['affected']==2
 assert c['id'] not in state['mistakes'] and state['otherMistakes']['peer'][c['id']]
 assert all(t['id']!=c['id'] for t in state['sessions'][str(s)]['refs'])
 assert c['id'] not in new[2]
 assert state['changes'][c['id'].split('-')[0]+'-AI']['status']=='approved'
assert [c['state'] for c in state['cases'][:2]]==['reject','void']
assert '3 / 3' in steps[68] and ' / 4' in steps[71]
(out/'ipad-steps.json').write_text(json.dumps(steps,ensure_ascii=False,indent=2))
for i,name in [(0,'audit'),(2,'before'),(4,'pending'),(5,'review'),(6,'decision'),(7,'after'),(8,'parent'),(68,'void'),(71,'reject')]:
 shutil.copyfile(root/f'step{i}.png',out/(name+'.png'))
print('72 steps, 6 approvals, recommendation changes and all affected grades OK')
