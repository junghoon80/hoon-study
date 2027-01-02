// Shared family plan and work log. Store only summaries in the family view.
let previewClock=null
function localDay(offset=0){
 const d=previewClock?new Date(previewClock):new Date()
 d.setDate(d.getDate()+offset)
 return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
}
const localTime=()=>(previewClock?new Date(previewClock):new Date()).toTimeString().slice(0,5)
function activity(kind,detail,subject='',metrics={}){
 state.log.push({day:localDay(),time:localTime(),kind,detail,subject,...metrics})
}
const targets={'':'직접 완료 표시',L2:'이차함수 강의',Q1:'문제집 풀기',R1:'오답 복습'}
function completePlan(target){
 const e=state.events.find(e=>e.id===state.started?.[target])
 if(!e||e.done||e.target!==target||e.date.slice(0,10)>localDay())return
 e.done=true
 delete state.started[target]
 say('일정 완료 · '+e.title)
}
function planDate(e){
 const day=e.date.slice(0,10)
 return (day===localDay()?'오늘':day===localDay(1)?'내일':day.slice(5).replace('-','월 ')+'일')+' '+e.date.slice(11)
}
function planLine(e,parent,edit=false){
 const late=!e.done&&e.date.slice(0,10)<localDay()
 const future=e.date.slice(0,10)>localDay(),j=state.events.indexOf(e)
 const start=!parent&&!e.done&&!future&&e.target
 const action=start?(e.target==='R1'&&!remaining().length?pill('복습할 오답 없음'):btn('startEvent',state.started[e.target]===e.id?'이어 하기':'공부 시작','primary',j)):''
 return wrap('planLine',wrap('planInfo','<small>'+planDate(e)+' · '+e.author+' 등록</small>','<b>'+esc(e.title)+'</b>',e.target?'<small>'+targets[e.target]+'</small>':''),row(e.done?pill('완료 ✓'):future?pill('예정'):start?'':pill('할 일'),action,late?btn('adjust','일정 조정','subtle',j):'',!parent&&!future&&(!start||edit)?btn('finishEvent',e.done?'완료 취소':'완료 표시','',j):'',edit?btn('editEvent','수정','',j)+btn('removeEvent','삭제','',j):''))
}
function dailyPlan(parent){
 const all=state.events,today=all.filter(e=>e.date.startsWith(localDay()))
 const late=all.filter(e=>!e.done&&e.date.slice(0,10)<localDay())
 const next=all.find(e=>e.date.slice(0,10)>localDay())
 const n=today.filter(e=>e.done).length
 return card('',wrap('line','<h3>오늘 일정'+(today.length?' · '+n+' / '+today.length+' 완료':'')+'</h3>',btn(parent?'P5':'S3','일정 보기','subtle'))+
 (today.length?today.map(e=>planLine(e,parent)).join(''):note('오늘 등록한 일정이 없어요.'))+
 (late.length?'<small class="upcoming">지난 미완료 일정 '+late.length+'개</small>'+planLine(late[0],parent):'')+
 (next?'<small class="upcoming">다음 일정</small>'+planLine(next,parent):''))
}
function daySummary(parent,full=false){
 const log=state.log.filter(e=>e.day===localDay()&&!e.work)
 const hidden=parent&&state.prefs['1-2']
 const entries=(full?log:log.slice(-4)).slice().reverse().map(e=>wrap('logEntry','<time>'+e.time+'</time>',wrap('logText','<b>'+e.kind+'</b>','<small>'+(!hidden&&e.subject?esc(e.subject)+' · ':'')+e.detail+'</small>'))).join('')
 return card('',wrap('line','<h3>오늘의 학습 기록</h3>',full?pill(localDay()):btn(parent?'P2':'R6',parent?'주간 학습 현황':'진도 상세','subtle'))+
 (entries||note('강의를 마치거나 채점하면 여기에 기록돼요.'))+
 (remaining().length?note('아직 복습하지 않은 오답이 '+remaining().length+'개 있어요.'):'' ))
}
function calendar(parent){
 const [title,why]=recommend(),s=state
 const choices=Object.entries(targets).map(([id,label])=>'<option value="'+id+'" '+(s.target===id?'selected':'')+'>'+label+'</option>').join('')
 const editor=card(s.edit==null?'일정 추가':'일정 수정',stack(
  '<label>할 일'+field('eventTitle','예시 · 수학 오답 복습',s.eventTitle)+'</label>',
  '<label>날짜와 시간<input aria-label="날짜와 시간" type="datetime-local" data-field="when" value="'+esc(s.when??localDay()+'T16:30')+'"></label>',
  '<label>연결할 학습<select data-field="target">'+choices+'</select></label>',
  '<small>학생이 일정에서 공부를 시작하면 수강 완료, 문제집 전체 채점 또는 오답 복습 완료 시 표시돼요. 직접 표시할 수도 있어요.</small>',
  primary('saveEvent',s.edit==null?'일정 추가':'변경 저장'),s.edit!=null?btn('clearEvent','취소'):'' ))
 return stack(card('학습 일정',(s.removed?row('일정을 삭제했어요.',btn('restoreEvent','삭제 취소')):'')+
 (s.events.length?s.events.map(e=>planLine(e,parent,true)).join(''):note('아직 등록된 일정이 없어요.'))),
 twins(editor,card('AI 추천 일정 · 예시',note(title+'<br>'+why+'<br>내일 오후 7시')+(s.edit==null?btn('suggest','이 일정으로 채우기'):''))),
 parent?'':row(btn('S4','숙제와 학원'),btn('S5','시험 일정')))
}
function resumeStudy(){
 const x=active(),left=x.items.filter(q=>!q.submitted),n=x.items.findIndex(q=>!q.submitted&&!answered(q))
 const next=n<0?x.items.findIndex(q=>!q.submitted):n
 const ready=left.filter(answered).length
 const title=!left.length?'채점을 마쳤어요':ready===left.length?'답을 모두 적었어요':ready||left.length<x.items.length?'남은 '+(left.length-ready)+'문제 이어 풀기':left.length+'문제 풀기'
 return hero((x.source?'유사 문제':'나의 문제집')+'　/　'+heading(x),title,'<p>'+statusText(x)+(ready?' · 채점 전 '+ready+'개':'')+'</p>'+row(!left.length?primary('Q5','채점 결과 보기'):ready===left.length?primary('Q4','답안 모아보기'):primary('locate',ready?'이어서 풀기':'문제집 열기',next),btn('Q1','＋ 문제 만들기')))
}
function home(){
 const s=state
 return stack(cols(dailyPlan(false),nextWork()),trio(
  go('L1','영상 강의','이차함수 · '+(s.complete?'수강 완료':watched()+'% 시청')),
  go('Q3','AI 선생님','힌트 · 풀이 설명 · 비슷한 문제'),
  go('R1','오답 노트',remaining().length?'남은 복습 '+remaining().length+'문제':'남은 복습이 없어요')),
  daySummary(false),go(s.recorded!=null?'E6':s.job?'E3':'E1','시험지 등록과 리뷰',s.recorded!=null?'기록한 점수 보기':jobStatus()),s.shared?go('L3','가족이 공유한 강의'):'')
}
function parentHome(){
 const s=state
 return stack(cols(daySummary(true),dailyPlan(true)),'<h3>누적 학습 현황</h3>',summaryCards(),
 row(go('B1','시험지 관리',jobStatus()),s.job===2||s.recorded!=null?go('P3','시험 결과','점수 확인'):btn('B4','시험지 등록')))
}
function progressPage(parent,history){
 const s=state
 const details=s.sets.filter(x=>x.items.some(q=>q.submitted)).map(x=>note((x.source?'유사 문제':'첫 풀이')+' · '+heading(x)+'<br>'+statusText(x)+' · 정답 '+x.items.filter(q=>q.submitted&&right(q)).length+'개')).join('')
 return stack(parent?weekly(true):daySummary(false,true),'<h3>누적 학습 현황</h3>',summaryCards(),note('이번 체험에서 90% 이상 본 강의를 완료로 세요. 채점한 문제만 집계하고 복습은 직접 완료하거나 유사 문제 3개를 모두 맞히면 기록해요.'),
 !parent?card('문제집별 기록',history+go(s.job===2||s.recorded!=null?'E6':'E1','시험 기록')):s.prefs['1-2']?'':card('문제집별 채점',details+go('P3','시험 결과')))
}
function walkthrough(){
 popup('<h2>하루 체험 순서</h2>'+note('같은 탭에서 학생과 부모 예시 계정으로 번갈아 로그인해요. 새로고침하면 체험 기록이 사라져요.')+
  stack(card('아침 · 학생', '일정에서 오늘 16:30 수학 강의와 20:00 오답 복습을 추가해요. 연결할 학습으로 이차함수 강의와 오답 복습을 각각 선택해요.'),
   card('방과 후 · 학생','홈에서 강의를 시작해 끝까지 본 뒤 강의 정리에서 확인 문제를 풀어요. 처음 수학 5문제에 5, 11, 19, 4, 14를 적고 채점해요.'),
   card('저녁 · 부모와 학생','부모 홈에서 복습이 남았는지 확인해요. 학생 홈에서 오답 복습을 시작하고 2번 해설에서 AI 선생님에게 물어봐요. 비슷한 문제의 답은 이 예시에서 6, 8, 10이에요.'),
   card('마무리 · 부모','오늘의 학습 기록에서 첫 풀이와 유사 문제를 비교해요. 일정에 내일 할 일을 저장하고 학생 홈에서도 확인해요.')))
}
const dayActions={
 walkthrough,
 startEvent(j){
  const e=state.events[j]
  state.started[e.target]=e.id
  if(e.target==='L2'&&state.complete){state.time=0;state.replaying=true}
  if(e.target==='Q1'&&state.lastWork?.kind==='book'&&state.sets[state.lastWork.index].items.some(q=>!q.submitted))return this.resumeBook()
  navigate(e.target)
 },
 finishEvent(j){const e=state.events[j];e.done=!e.done;if(state.started[e.target]===e.id)delete state.started[e.target];render()}
}

function markReviewed(index,j,detail){
 const x=state.sets[index],q=x.items[j]
 if(!wrong(q)||q.reviewed)return
 q.reviewed=true;activity('오답 복습 완료',detail,heading(x))
 if(!remaining().length)completePlan('R1')
}
