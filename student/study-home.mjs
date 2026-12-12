import {esc as h,icon} from './ui.mjs'
import {fmt,plus} from './core.mjs'
import {recommend} from './curriculum.mjs'

const seoulDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'})
const seoulTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const longDay=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',weekday:'long'})
const dateShort=date=>Number(date.slice(5,7))+'월 '+Number(date.slice(8,10))+'일'
const byNewest=(a,b)=>b.date.localeCompare(a.date)||(b.time||'').localeCompare(a.time||'')
const bySoonest=(a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)
function when(date,today){
  if(date===today)return '오늘'
  if(date===plus(today,1))return '내일'
  if(date===plus(today,-1))return '어제'
  return dateShort(date)
}
function button(act,label,cls,id='',glyph=''){
  return '<button type="button" data-act="'+h(act)+'" data-id="'+h(id)+'" class="'+cls+'">'+h(label)+(glyph?icon(glyph,15,1.65):'')+'</button>'
}
function examSummary(exam){
  const unit=exam.unit==='점'?'점':'개'
  if(exam.rows.length===1)return exam.rows[0].subject+' · '+exam.rows[0].score+unit+' / '+exam.max+unit
  const mean=fmt(exam.rows.reduce((sum,row)=>sum+row.score,0)/exam.rows.length)
  return exam.rows.length+'과목 평균 '+mean+unit
}
function readiness(data,today,now){
  const mistake=[...data.mistakes].reverse().filter(m=>!m.done&&m.date<=today).sort(byNewest)[0]
  if(mistake)return {category:'다시 풀 오답',subject:mistake.subject,title:mistake.text||'사진으로 남긴 문제',note:when(mistake.date,today)+' 남긴 문제',label:'다시 풀기',action:'problem',id:mistake.id,mark:'notes'}
  const lesson=data.lessons.filter(l=>l.state==='예정'&&(l.date>today||l.date===today&&l.time>=now)).sort(bySoonest)[0]
  if(lesson)return {category:'다음 수업',subject:lesson.subject,title:lesson.name,note:when(lesson.date,today)+' '+lesson.time+(lesson.topic?' · '+lesson.topic:''),label:'수업 열기',action:'editLesson',id:lesson.id,mark:'book'}
  if(data.profile&&data.completedWeeks?.length===4)return {category:'나의 학습 계획',subject:data.profile.grade,title:'4주간의 공부를 마쳤어요!',note:'완료한 활동을 돌아보고 새 목표를 정해 보세요.',label:'계획 돌아보기',action:'page',id:'plan',mark:'flag'}
  if(data.profile){
    const done=new Set(data.completedWeeks?.map(item=>item.week))
    const next=recommend(data.profile,data,today).weeks.find(item=>!done.has(item.week))
    return {category:next.week+'주차 학습 계획',subject:data.profile.grade,title:next.title,note:next.frequency,label:'활동 열기',action:'page',id:'plan',mark:'flag'}
  }
  return {category:'첫 공부 기록',subject:'',title:'오늘 풀었던 문제를 남겨 볼까요?',note:'문제나 성적표를 찍어 기록할 수 있어요.',label:'사진으로 기록',action:'feedCapture',id:'',mark:'camera'}
}
function focusCard(item){
  const clauses=item.mark==='notes'&&/^(.{6,100}?(?:일 때|인 경우|라면)[,，]?)[ \t]+(.{2,150})$/u.exec(item.title)
  const question=clauses?'<span class="journalPremise">'+h(clauses[1])+' </span><span>'+h(clauses[2])+'</span>':h(item.title)
  const copy='<div class="journalFocusMeta"><span>'+icon(item.mark,15,1.8)+' '+h(item.category)+'</span>'+(item.subject?'<span>'+h(item.subject)+'</span>':'')+'</div>'+
    '<h2 class="journalQuestion">'+question+'</h2>'
  const footer=
    '<div class="journalFocusFoot"><small>'+h(item.note)+'</small>'+button(item.action,item.label,'journalLightAction',item.id,'right')+'</div>'
  return '<article class="journalFocus" data-tour="readiness">'+copy+footer+'</article>'
}
function studyEvents(data,today,skipId){
  const events=[]
  for(const lesson of data.lessons){
    if(lesson.date>today||!['이해했어요','복습 필요'].includes(lesson.state))continue
    const progress=[lesson.topic,lesson.page?lesson.page+'쪽까지':''].filter(Boolean).join(' · ')
    events.push({...lesson,category:'학원 진도',title:lesson.name,detail:progress||lesson.state,mark:'book',tone:'sage',action:'editLesson'})
  }
  for(const exam of data.exams){
    if(exam.date<=today)events.push({id:exam.id,date:exam.date,category:exam.type,title:exam.title,detail:examSummary(exam),mark:'chart',tone:'lilac',action:'examDetail'})
  }
  for(const mistake of data.mistakes){
    if(mistake.date<=today&&mistake.id!==skipId)events.push({id:mistake.id,date:mistake.date,category:mistake.subject+' 오답',title:mistake.text||'사진으로 남긴 문제',detail:mistake.done?'복습 완료':'다시 풀 문제',mark:'notes',tone:'peach',action:'problem'})
  }
  return events.sort(byNewest).slice(0,4)
}
function eventRow(item,today){
  const open='<button type="button" class="journalEvent" data-act="'+item.action+'" data-id="'+h(item.id)+'">'
  return open+'<span class="journalAvatar '+item.tone+'">'+icon(item.mark,17,1.6)+'</span>'+
    '<span class="journalEventCopy"><small>'+h(item.category)+'<i aria-hidden="true">·</i>'+h(when(item.date,today))+'</small><strong>'+h(item.title)+'</strong><span>'+h(item.detail)+'</span></span>'+
    icon('arrow',12,1.5)+'</button>'
}
function academyNote(data,today,now,focusId){
  const {lessons,goals,profile}=data
  const goal=goals.filter(item=>!item.result).sort((a,b)=>a.due.localeCompare(b.due))[0]
  const upcoming=lessons.filter(l=>l.state==='예정'&&l.id!==focusId&&(l.date>today||l.date===today&&l.time>=now)).sort(bySoonest)[0]
  const assignments=lessons.filter(l=>l.homework&&l.date<=today&&l.state!=='결석').sort(byNewest)
  const pending=assignments.filter(item=>!item.done)
  const task=pending[0]||assignments[0]
  if(!upcoming&&!task&&!goal&&!profile)return ''
  const row=(label,lesson,title,detail,mark)=>'<button type="button" class="journalNoteRow" data-act="editLesson" data-id="'+h(lesson.id)+'"><span class="journalNoteLabel">'+icon(mark,14,1.6)+h(label)+'</span><strong>'+h(title)+'</strong><small>'+h(detail)+'</small></button>'
  const count=data.completedWeeks?.length||0
  return '<aside class="journalSide"><h2 class="journalSectionTitle">챙길 일</h2>'+
    (upcoming?row('다음 수업',upcoming,upcoming.name,when(upcoming.date,today)+' '+upcoming.time,'time'):'')+
    (task?'<div class="journalTask">'+row(task.done?'완료한 숙제':'남은 숙제 '+pending.length+'건',task,task.homework,task.name,'notes')+
      '<button type="button" data-act="homework" data-id="'+h(task.id)+'" class="taskCheck" aria-label="'+h(task.name+' 숙제 '+(task.done?'완료 취소':'완료'))+'" aria-pressed="'+task.done+'">'+(task.done?icon('check',16,2.5):'완료')+'</button></div>':'')+
    (goal?'<button type="button" class="journalNoteRow" data-act="goalDetail" data-id="'+h(goal.id)+'"><span class="journalNoteLabel">'+icon('target',15)+' 시험 목표</span><strong>'+h(goal.title)+'</strong><small>'+h(when(goal.due,today))+' 확인'+(goal.due<today?' · 확인일 지남':'')+'</small></button>':'')+
    (profile?'<button type="button" class="journalNoteRow" data-act="page" data-id="plan"><span class="journalNoteLabel">'+icon('flag',15)+' 학습 계획</span><strong>'+count+' / 4주 완료</strong><progress aria-label="완료한 주차" max="4" value="'+count+'"></progress></button>':'')+
    '</aside>'
}
export function studyHome(data){
  const moment=new Date(),today=seoulDay.format(moment),now=seoulTime.format(moment)
  const first=readiness(data,today,now)
  const events=studyEvents(data,today,first.id)
  const sidebar=academyNote(data,today,now,first.id)
  const grade=data.profile?.grade
  return '<div class="journalHome"><div class="journalHeadline"><div><p class="journalDate">'+h(longDay.format(moment))+(grade?' · '+h(grade):'')+'</p><h1>오늘의 공부</h1></div></div>'+
    '<div class="journalLayout'+(sidebar?'':' journalSolo')+'">'+focusCard(first)+sidebar+
    (events.length?'<section class="journalStream"><h2 class="journalSectionTitle">최근 공부 기록</h2>'+events.map(item=>eventRow(item,today)).join('')+'</section>':'')+
    '</div></div>'
}
export function studyWelcome(){
  return `<div class="journalWelcome">
    <section class="journalIntro">
      <h1>나의<br> <em>공부 노트</em><span>.</span></h1>
      <p>오늘 막힌 문제를 사진으로 남기고,<br>다시 풀면서 나만의 학습 계획을 완성해요.</p>
      <div class="journalWelcomeActions">
        ${button('startSetup','내 학습 계획 만들기','journalPrimary','','right')}
        ${button('exampleStart','예시 학생으로 둘러보기','journalSecondary')}
      </div>
      <button type="button" data-act="tourStart" class="journalHow">${icon('help',17)} 사용법 보기</button>
    </section>
    <section class="journalPreview" aria-label="수학 오답 복습 체험">
      <div class="journalPreviewHeading"><span class="journalProfileMark">${icon('notes',21)}</span>
        <h2>오답 다시 풀기</h2><span>고1 수학 예제</span>
      </div>
      <div class="journalFocus">
        <p class="previewFormula">f(x) = 2x + 1, &nbsp; g(x) = x²</p>
        <h3 class="journalQuestion">(g ∘ f)(−2)의 값은?</h3>
        <div class="quickChoices" role="group" aria-label="정답 선택">
          ${['−9','9','7'].map(choice=>`<button type="button" data-act="quickAnswer" data-id="${choice}" aria-pressed="false">${choice}</button>`).join('')}
        </div>
      </div>
      <div id="answerHint" role="status">${icon('help',17)}<span>답을 골라 풀이를 확인해 보세요.</span></div>
      <a class="penTry" href="./pen/#example">${icon('pen',18)} 펜슬로 전개식 고쳐 보기 ${icon('right',16)}</a>
    </section>
  </div>`
}
