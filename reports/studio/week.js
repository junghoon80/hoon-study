// Work is grouped by local calendar days, not rolling 24-hour intervals.
function calendarDate(day,offset){
 const d=new Date(day+'T12:00:00')
 d.setDate(d.getDate()+offset)
 return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
}
const shortDay=d=>Number(d.slice(5,7))+'/'+Number(d.slice(8,10))
function weekDates(offset=0){
 const monday=calendarDate(localDay(),offset*7-(new Date(localDay()+'T12:00:00').getDay()+6)%7)
 return Array.from({length:7},(_,n)=>calendarDate(monday,n))
}
function weekly(parent){
 const offset=state.weekOffset||0,days=weekDates(offset),s=state
 const logs=s.log.filter(l=>days.includes(l.day))
 const plans=s.events.filter(e=>days.includes(e.date.slice(0,10)))
 const finished=plans.filter(e=>e.done).length
 const missed=plans.filter(e=>!e.done&&e.date.slice(0,10)<localDay())
 const count=kind=>logs.filter(l=>l.kind===kind).length
 const score=kind=>{
  const attempts=logs.filter(l=>l.kind===kind)
  const total=attempts.reduce((v,l)=>v+(l.total||0),0)
  const correct=attempts.reduce((v,l)=>v+(l.correct||0),0)
  return total?correct+' / '+total:'—'
 }
 const picked=days.includes(s.pickedDay)?s.pickedDay:null
 const shown=logs.filter(e=>!picked||e.day===picked).reverse()
 const moves=s.events.filter(e=>e.moves?.some(m=>days.includes(m.from.slice(0,10))))
 const daysWithActivity=new Set(logs.map(e=>e.day)).size
 const entries=shown.map(e=>wrap('logEntry','<time>'+shortDay(e.day)+'　'+e.time+'</time>',wrap('logText','<b>'+e.kind+'</b>','<small>'+(!parent||!s.prefs['1-2']?esc(e.subject)+' · ':'')+e.detail+'</small>'))).join('')
 return stack(wrap('weekPanel',wrap('line','<h3>'+days[0].slice(0,4)+'년 '+shortDay(days[0])+' – '+shortDay(days[6])+'</h3>',
 row(btn('week','‹ 이전 주','','-1'),offset?btn('week','이번 주','','0'):'',offset<0?btn('week','다음 주 ›','','1'):'')),
 '<p>학습 기록이 있는 날 <b>'+daysWithActivity+'일</b>　·　일정 '+finished+' / '+plans.length+' 완료</p>',
 wrap('weekDays',...days.map((day,j)=>{
  const n=logs.filter(l=>l.day===day).length
  return '<button data-do="pickDay" data-arg="'+day+'" aria-pressed="'+(picked===day)+'" class="'+(day===localDay()?'today':'')+'"><small>'+('월화수목금토일'[j])+'</small><b>'+shortDay(day)+'</b><span>'+(n?n+'건':day>localDay()?'예정':'—')+'</span></button>'
 })), '<small>날짜를 누르면 해당 날짜의 기록만 보여요. 다시 누르면 한 주 전체를 볼 수 있어요.</small>'),
 parent?bankWeek(days):'',
 wrap('weekStats',stat('강의 완료',count('강의 수강 완료')+'강','90% 이상 시청'),stat('첫 풀이',score('첫 풀이'),'정답 / 채점'),stat('유사 문제',score('유사 문제'),'정답 / 채점'),stat('오답 복습',count('오답 복습 완료')+'개','복습 완료 기준')),
 cols(card(picked?shortDay(picked)+' 학습 기록':'주간 학습 기록',entries||note('이 기간에 완료하거나 채점한 기록이 없어요.')),
 card('일정 점검',note('변경한 일정 '+moves.length+'개 · 지난 미완료 '+missed.length+'개')+
 (missed.length?missed.map(e=>planLine(e,parent)).join(''):'')+
 moves.map(e=>'<p>'+esc(e.title)+'<br><small>'+shortDay(e.moves.find(m=>days.includes(m.from.slice(0,10))).from)+' → '+shortDay(e.date)+(e.done?' · 완료':'')+'</small></p>').join('')+
 btn(parent?'P5':'S3','일정 보기'))),
 note('학습일에는 시청·필기·답안 작성도 포함해요. 강의는 90% 이상 시청했을 때, 문제는 채점했을 때 집계해요. 옮긴 일정은 새 날짜에만 세요.'))
}
function rememberWork(kind,item){
 if(!state.log.some(e=>e.day===localDay()&&e.work===kind)){
  const summary={material:['교재 필기','필기 시작'],lesson:['강의 시청','재생 시작'],book:['문제 풀이','답안 작성']}[kind]
  activity(...summary,kind==='material'?'교재':kind==='lesson'?'이차함수':heading(active()),{work:kind})
 }
 state.lastWork={kind,item,device:['폰','iPad','웹','폰'][device],day:localDay(),time:localTime(),index:state.index,material:state.material}
 if(kind==='book')state.lastBook=state.lastWork
}
function nextWork(){
 const last=state.lastWork
 const hint=last?last.device+' · '+shortDay(last.day)+' '+last.time:''
 if(last?.kind==='material')return hero('이어서 공부하기　/　'+hint,esc(last.material||'공통수학 1 · 교재'),'<p>42쪽 · 내 필기</p>'+primary('resumeMaterial','교재 이어보기'))
 if(last?.kind==='lesson'&&!state.complete&&state.time>0)
  return hero('이어서 공부하기　/　'+hint,'이차함수의 최대와 최소','<p>'+stamp(state.time)+'까지 시청 · 북마크 '+state.marks.length+'개</p>'+primary('L2','강의 이어보기'))
 const x=state.sets[last?.index]
 if(last?.kind==='book'&&x&&x.items.some(q=>!q.submitted)){
  const n=openBookWork().item
  return hero('이어서 공부하기　/　'+hint,heading(x),'<p>'+x.items.filter(answered).length+' / '+x.items.length+'문제 작성 · 채점 전 '+x.items.filter(q=>!q.submitted&&answered(q)).length+'개</p>'+row(primary('resumeBook',n<0?'답안 모아보기':'이어서 풀기'),btn('Q1','문제집 보기')))
 }
 return resumeStudy()
}
function changePlan(e,date){
 if(e.date!==date){
  e.moves??=[]
  e.moves.push({from:e.date,to:date})
  e.date=date
 }
}
const weekActions={
 week(n){state.weekOffset=n==='0'?0:Math.min(0,(state.weekOffset||0)+Number(n));state.pickedDay=null;render()},
 pickDay(d){state.pickedDay=state.pickedDay===d?null:d;render();document.querySelector('.desk .weekStats')?.scrollIntoView({block:'start'})},
 resumeMaterial(){state.material=state.lastWork.material;navigate('M2')},
 resumeBook(){
  const work=openBookWork()
  if(!work)return navigate('Q1')
  state.index=work.last.index
  state.subject=active().k
  const n=work.item
  if(n<0)return navigate('Q4')
  if(device===1&&work.book.items[n].scratch.length)singleStudy=true
  this.locate(n)
 },
 adjust(j){
  const e=state.events[j]
  popup('<h2>일정 조정</h2><b>'+esc(e.title)+'</b>'+note('현재 일정 · '+planDate(e)+'<br>진행한 학습과 작성한 답은 유지돼요.')+
   row(...[0,1].map(n=>btn('shiftPlan',(n?'내일 ':'오늘 ')+e.date.slice(11),'',j+':'+n)),btn('shiftPlan','다른 날짜 선택','',j+':edit')))
 },
 shiftPlan(arg){
  const [j,n]=arg.split(':'),e=state.events[j]
  $('dialog').close()
  if(n==='edit'){navigate(role?'P5':'S3');this.editEvent(j);document.querySelector('[data-field=when]').focus();return}
  const date=localDay(Number(n))+e.date.slice(10)
  if(state.events.some(other=>other!==e&&other.date===date)){
   navigate(role?'P5':'S3');this.editEvent(j);state.when=date;document.querySelector('[data-field=when]').value=date;document.querySelector('[data-field=when]').focus()
   say('같은 시간에 일정이 있어요. 날짜와 시간을 다시 골라 주세요.');return
  }
  changePlan(e,date)
  state.events.sort((a,b)=>a.date.localeCompare(b.date))
  this.clearEvent();say('일정을 '+planDate(e)+'로 옮겼어요.')
 }
}

function bankWeek(days){
 const link=btn('bankReport','문제은행 성적 · 채점 변경 내역')
 try{
  const data=JSON.parse(localStorage.getItem('hstudy-bank-1')||'{}')
  const submitted=(data.attempts||[]).filter(a=>a.user==='me'&&days.includes(new Date(a.at).toLocaleDateString('sv-SE')))
  if(!submitted.length)return link
  let correct=0,total=0,pending=0,updated=0
  for(const a of submitted){
   const c=data.cases.find(c=>c.id===a.id&&c.v===a.v)
   if(c?.state==='open')pending++
   if(['rekey','void','both'].includes(c?.state))updated++
   if(c?.state==='void')continue
   total++
   if(c?.state==='both'||(c?.state==='rekey'?c.key:a.key)===a.choice)correct++
  }
  return card('문제은행 · 선택한 주의 제출',note('정답 '+correct+' / '+total+'　·　검토 중 '+pending+'건　·　정정 반영 '+updated+'건')+link)
 }catch{return link}
}
addEventListener('storage',e=>{if(e.key==='hstudy-bank-1'&&authenticated&&role===1&&current==='P2')render()})
