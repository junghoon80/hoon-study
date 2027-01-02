import json,sys
tokens=json.load(open(sys.argv[2]))
steps=[]
def step(role,s,action,expect):
 code="""await waiting;
 const $=q=>document.querySelector(q)
 const check=(v,t)=>{if(!v)throw Error(t+' '+document.body.innerText.slice(0,180))}
 const click=async(a,n)=>{const b=$('[data-r="'+a+'"]'+(n==null?'':'[data-value="'+n+'"]'));check(b&&b.getClientRects().length,a);b.click();await waiting}
 window.rawFetch??=window.fetch.bind(window)
 window.fetch=(url,opts)=>{opts.headers.Authorization='Bearer TOKEN';return window.rawFetch(url,opts)}
 subject=SUB;tab='';picked=0;await reload()
 ACTION
 check(!$('#warning')?.textContent,'error')
 check(innerWidth>innerHeight&&document.body.scrollWidth<=innerWidth,'size')
 const text=document.body.innerText
 for(const t of EXPECT)check(text.split(/\\s+/).join('').includes(t.split(/\\s+/).join('')),t)
 return JSON.stringify({width:innerWidth,height:innerHeight,text})
 """
 steps.append(code.replace('TOKEN',tokens[role]).replace('SUB',str(s)).replace('ACTION',action).replace('EXPECT',json.dumps(expect)))
if __import__('os').environ.get('QUALITY_UI'):
 data=json.load(open('../../reports/quality/result.json'))
 for i,subject in enumerate(['국어','영어','수학','과학','통합사회','한국사']):
  for j,row in enumerate([r for r in data['results'] if r['final']['subject']==subject]):
   for phase in range(4):
    t=row[['before','guided','final','final'][phase]]
    expect=[t['question'],t['reason'] if not t.get('missing') else '생성하지 못했어요']
    if phase==3:expect+=['재검증 통과' if not row['errors'] else '보류','Qwen3 독립 검토']
    step('review',i,f"""await click('quality')
     for(let stage=0;stage<={phase};stage++){{
      const b=$('[data-r=pick][data-no="'+(stage*3+{j})+'"]')
      check(b,'stage');b.click();await waiting
     }}
     check($('.plans').innerText.includes({json.dumps(expect[0])}),'question')""",expect)
  step('student',i,"check(!$('[data-r=quality]')&&!document.body.innerText.includes('Qwen'),'restricted')",['내 풀이 기록'])
 json.dump(steps,open(sys.argv[1],'w'))
 print(len(steps)-1)
 sys.exit()
if __import__('os').environ.get('CROSS_UI'):
 data=json.load(open('../../reports/cross/results.json'))
 for i,subject in enumerate(['국어','영어','수학','과학','통합사회','한국사']):
  items=[r for r in data['rows'] if r['subject']==subject]
  for j,item in enumerate(items):
   step('review',i, f"""await click('cross')
    const target=$('[data-r=pick][data-no="{j}"]')
    check(target,'item');target.click();await waiting""",
    [item['question'], '검산 기준', 'Qwen 독립 검토','해설 검토 대기' if item['pass'] else '학생 배포 차단'])
  step('student',i,"check(!$('[data-r=cross]')&&!document.body.innerText.includes('Qwen'),'student privacy')",['내 풀이 기록'])
 json.dump(steps,open(sys.argv[1],'w'))
 print(len(steps)-1)
 sys.exit()
for i in [2,0,1,3,4,5]:
 step('review',i,"await click('ai')",['블라인드','복수 정답 시험'])
 step('review',i,"""await click('ai')
 const verify=()=>{$('#confirmed').checked=true;$('#reason').value='보기와 지문 및 계산을 대조해 확인했어요.'}
 if($('[data-r=edit]')){verify();await click('edit')}
 verify()
 if($('#override')){await click('approve');check($('#warning').textContent,'disagreement');verify();$('#override').checked=true}
 await click('approve')""",['승인'])
 step('student',i,'',['2 / 3','오답 1개','문제 신고'])
 step('parent',i,'',['2 / 3','오답 1개'])
 step('student',i,"$('#reason').value='정답이 오답으로 처리됐어요.';await click('report')",['검토 중','2 / 3','기본 연습'])
 step('review',i,'',['검토 중','2건','최초 채점 기준'])
 step('review',i,"$('#confirmed').checked=true;$('#reason').value='원문과 검산 결과에 맞게 정답표를 바로잡았어요.';await click('rekey')",['1 / 1 → 0 / 1','2 / 3 → 3 / 3'])
 step('student',i,'',['3 / 3','오답 0개','기본 연습','정답 정정'])
 step('parent',i,"check(!document.body.innerText.includes('학생 1'),'privacy')",['2 / 3 → 3 / 3','오답 0개'])
 for n in [15,30]:step('student',i,"await click('start',"+str(n)+")",['1 / '+str(n)])
step('student',2,"await click('answer',0);$('#reason').value='보기 오류';await click('report')",['검토 중'])
step('review',2,"$('#confirmed').checked=true;$('#reason').value='문항 제외 검사';await click('void')",['문항 무효'])
step('parent',2,'',['3 / 3','문항 무효','오답 0개'])
step('student',2,"await click('start',15);await click('answer',1);$('#reason').value='근거 확인';await click('report')",['검토 중'])
step('review',2,"$('#confirmed').checked=true;$('#reason').value='근거 대조 완료';await click('reject')",['기존 채점 유지'])
step('parent',2,'',['기존 채점 유지',' / 4'])
json.dump(steps,open(sys.argv[1],'w'))
print(len(steps)-1)
