"""Source-specific clarifications. Preserve the same slot, correct answer and lecture."""
from pathlib import Path
import json,re
base=Path(__file__).resolve().parents[2]/'reports/field'
notes=dict(line.split('|') for line in (base/'notes.psv').read_text().splitlines())
votes=json.loads((base/'review.json').read_text())
def agree(q,a,b):
 opts=sorted([a,b])
 v=votes.get(json.dumps([q,*opts],ensure_ascii=False),[])
 return len(v)==2 and all(re.findall(r'VERDICT=(BOTH|NONE|A|B)',s)==['AB'[o.index(a)]] for s,o in zip(v,[opts,opts[::-1]]))
revisions=[]; final=[]
for i,line in enumerate((base/'drafts.psv').read_text().splitlines(),1):
 ref,q,a,b,e=line.split('|')
 changes=[]
 if not agree(q,a,b):changes.append('보기 순서 교차 검사 불일치')
 # Remove wording that allows more than one interpretation or refers to the position of a choice.
 for old,new in [('목록 하나라는 뜻을 유지하며','목록이 하나일 때'),('list를 lists로만','players를 player로 바꾼다'),('자연스러운 형태는?','문법에 맞는 형태는?')]:
  if old in q+b and old!=new:
   q=q.replace(old,new);b=b.replace(old,new);changes.append('발문 또는 오답 명료화')
 if 'lists로 바꾸면' in e:e='주어는 단수 list이고 of players는 수식어예요. 동사는 changes여야 해요.'
 if '첫 식에' in e:e=e.replace('첫 식에',a+'에');changes.append('보기 위치 의존 제거')
 if '그대로다'==b and '반대로 바뀌면' in q:
  q=q.replace('속도가 반대로 바뀌면','속도 방향이 반대가 되면');changes.append('방향 명시')
 if '두 음운이 하나' in e and 'ㅎ' in q:q=q.replace('결과는?','결과로 나는 거센소리는?');changes.append('발음 조건 명시')
 if '수식어' not in e and 'they have been' in q.lower():q=q.replace('시제는?','시제와 상의 조합은?');changes.append('진행과 완료 구분')
 if '신라’의 표준 발음' in q:q=q.replace('표준 발음','유음화를 반영한 표준 발음');changes.append('적용 규칙 명시')
 if '‘밭’을' in q:q='음절 끝소리 규칙에 따라 '+q;changes.append('적용 규칙 명시')
 if '고모음' in q:q=q.replace('가르는','분류할 때의 조음');changes.append('분류 기준 명시')
 if '뒤의 ㄴ을 만나' in q:q=q.replace('뒤의 ㄴ을 만나','비음화로');changes.append('적용 규칙 명시')
 if '음절 안에서' in q:q=q.replace('결합하면?','결합하면 어떤 종류의 모음이 될까요?');changes.append('질문 범위 한정')
 # A second independent pass can use the lecture note. The student never sees the hint.
 revised='|'.join([ref,q,a,b,e])
 final.append(revised)
 if changes:revisions.append(dict(number=i,actions=changes,changed=line!=revised))
(base/'questions.psv').write_text('\n'.join(final)+'\n')
(base/'changes.json').write_text(json.dumps(revisions,ensure_ascii=False,indent=1))
print(len(revisions),sum(r['changed'] for r in revisions))
