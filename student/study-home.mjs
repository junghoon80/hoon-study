import {esc as h,icon} from './ui.mjs'
import {fmt,plus} from './core.mjs'
import {studyExample} from './study-example.mjs'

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
  if(data.profile)return {category:'나의 학습 계획',subject:data.profile.grade,title:'이번 주에 할 공부',note:[data.profile.schoolName==='미정'?'':data.profile.schoolName,data.profile.major==='미정'?'':data.profile.major].filter(Boolean).join(' · ')||data.profile.level+' 수준의 4주 계획',label:'계획 열기',action:'page',id:'plan',mark:'flag'}
  return {category:'첫 공부 기록',subject:'',title:'오늘 풀었던 문제를 남겨 볼까요?',note:'문제나 성적표를 찍어 기록할 수 있어요.',label:'사진으로 기록',action:'feedCapture',id:'',mark:'camera'}
}
function focusCard(item,preview=false){
  const clauses=item.mark==='notes'&&/^(.{6,100}?(?:일 때|인 경우|라면)[,，]?)[ \t]+(.{2,150})$/u.exec(item.title)
  const question=clauses?'<span class="journalPremise">'+h(clauses[1])+' </span><span>'+h(clauses[2])+'</span>':h(item.title)
  const copy='<div class="journalFocusMeta"><span>'+icon(item.mark,15,1.8)+' '+h(item.category)+'</span>'+(item.subject?'<span>'+h(item.subject)+'</span>':'')+'</div>'+
    '<h2 class="journalQuestion">'+question+'</h2>'
  const footer=preview?'<div class="journalPreviewFoot">'+h(item.note)+'</div>':
    '<div class="journalFocusFoot"><small>'+h(item.note)+'</small>'+button(item.action,item.label,'journalLightAction',item.id,'right')+'</div>'
  return '<article class="journalFocus"'+(preview?'':' data-tour="readiness"')+'>'+copy+footer+'</article>'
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
function eventRow(item,today,preview=false){
  const open=preview?'<div class="journalEvent">':'<button type="button" class="journalEvent" data-act="'+item.action+'" data-id="'+h(item.id)+'">'
  return open+'<span class="journalAvatar '+item.tone+'">'+icon(item.mark,17,1.6)+'</span>'+
    '<span class="journalEventCopy"><small>'+h(item.category)+'<i aria-hidden="true">·</i>'+h(when(item.date,today))+'</small><strong>'+h(item.title)+'</strong><span>'+h(item.detail)+'</span></span>'+
    (preview?'':icon('arrow',12,1.5))+(preview?'</div>':'</button>')
}
function academyNote(lessons,today,now,focusId){
  const upcoming=lessons.filter(l=>l.state==='예정'&&l.id!==focusId&&(l.date>today||l.date===today&&l.time>=now)).sort(bySoonest)[0]
  const homework=lessons.filter(l=>!l.done&&l.state!=='결석'&&l.homework&&l.date<=today).sort(byNewest)[0]
  if(!upcoming&&!homework)return ''
  const row=(label,lesson,title,detail,mark)=>'<button type="button" class="journalNoteRow" data-act="editLesson" data-id="'+h(lesson.id)+'"><span class="journalNoteLabel">'+icon(mark,14,1.6)+h(label)+'</span><strong>'+h(title)+'</strong><small>'+h(detail)+'</small></button>'
  return '<aside class="journalSide"><h2 class="journalSectionTitle">수업 챙기기</h2>'+
    (upcoming?row('다음 수업',upcoming,upcoming.name,when(upcoming.date,today)+' '+upcoming.time,'time'):'')+
    (homework?row('남은 숙제',homework,homework.homework,homework.name,'notes'):'')+'</aside>'
}
export function studyHome(data){
  const moment=new Date(),today=seoulDay.format(moment),now=seoulTime.format(moment)
  const first=readiness(data,today,now)
  const events=studyEvents(data,today,first.id)
  const sidebar=academyNote(data.lessons,today,now,first.id)
  const grade=data.profile?.grade
  return '<div class="journalHome"><div class="journalHeadline"><div><p class="journalDate">'+h(longDay.format(moment))+(grade?' · '+h(grade):'')+'</p><h1>오늘의 공부</h1></div></div>'+
    '<div class="journalLayout'+(sidebar?'':' journalSolo')+'">'+focusCard(first)+sidebar+
    (events.length?'<section class="journalStream"><h2 class="journalSectionTitle">최근 공부 기록</h2>'+events.map(item=>eventRow(item,today)).join('')+'</section>':'')+
    '</div></div>'
}
export function studyWelcome(data=studyExample()){
  const moment=new Date(),today=seoulDay.format(moment)
  const first=readiness(data,today,seoulTime.format(moment))
  const events=studyEvents(data,today,first.id).slice(0,2)
  const goal=[data.profile?.schoolName,data.profile?.major].filter(s=>s&&s!=='미정').join(' ')
  return '<div class="journalWelcome"><section class="journalIntro"><h1>나의<br><em>공부 노트</em><span>.</span></h1>'+
    '<p>틀린 문제와 수업 진도를 사진으로 남기고,<br class="journalBreak"> 다음에 할 공부를 확인하세요.</p>'+
    '<div class="journalWelcomeActions">'+button('exampleStart','예시 학생으로 둘러보기','journalPrimary','','right')+
    button('startSetup','내 학습 계획 만들기','journalSecondary')+'</div>'+
    '<button type="button" data-act="tourStart" class="journalHow">'+icon('list',15,1.6)+'사용법 보기</button></section>'+
    '<section class="journalPreview" aria-label="예시 학생의 학습 기록"><div class="journalPreviewHeading"><span class="journalProfileMark" aria-hidden="true">'+icon('book',17,1.7)+'</span><div><h2>'+h(data.profile?.grade||'')+' 예시 학생</h2>'+(goal?'<p>목표 · '+h(goal)+'</p>':'')+'</div></div>'+
    focusCard(first,true)+events.map(item=>eventRow(item,today,true)).join('')+'</section></div>'
}
