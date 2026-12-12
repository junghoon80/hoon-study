import {grades,levels,fields,recommend} from './curriculum.mjs'
import {schools,guideFor} from './admissions.mjs'
import {esc as h,icon} from './ui.mjs'

const levelsHelp={기초:'개념과 예제를 함께 보면 이해해요.',기본:'기본 문제는 혼자 풀고 응용에서 막혀요.',심화:'낯선 문제와 심화 과제에 도전하고 싶어요.'}
const schoolTypes={high:'고등학교',university:'대학교'}
const fieldFor={stem:'자연',humanities:'인문',business:'사회',arts:'예술',general:'미정'}
const sel=(values,current)=>values.map(([v,label])=>'<option value="'+h(v)+'"'+(v===current?' selected':'')+'>'+h(label)+'</option>').join('')
const picker=(label,name,options,value,required=true)=>'<label class="planField"><span>'+label+'</span><select name="'+name+'"'+(required?' required':'')+'>'+sel(options,value)+'</select></label>'
const write=(label,name,value,limit)=>'<label class="planField"><span>'+label+'</span><input name="'+name+'" required maxlength="'+limit+'" value="'+h(value)+'"></label>'
const action=(name,text,cls='planLink')=>'<button type="button" class="'+cls+'" data-act="'+name+'">'+text+'</button>'
const external=(url,label)=>'<a href="'+h(url)+'" target="_blank" rel="noopener noreferrer">'+h(label)+' ↗</a>'
export function entryYear(grade,type,now=new Date()){
  const age=grades.indexOf(grade)
  const [year,month]=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit'}).format(now).split('-').map(Number)
  const schoolYear=year-(month<3?1:0)
  return schoolYear+Math.max(1,(type==='high'?3:6)-Math.max(age,0))
}
export function newDraft(profile){
  if(!profile)return {grade:'',level:'',targetType:'high',schoolId:'undecided',schoolName:'미정',major:'',field:'미정',year:'',manualYear:false,majorChoice:''}
  const school=schools.find(s=>s.id===profile.schoolId)
  const majorChoice=school?.majors.some(m=>m.name===profile.major)?profile.major:profile.major&&profile.major!=='미정'?'custom':''
  return {...profile,manualYear:true,majorChoice}
}
export function changeDraft(draft,key,value){
  if(key==='grade'){
    draft.grade=value
    if(!draft.schoolId||draft.schoolId==='undecided')draft.targetType=value.startsWith('고')?'university':'high'
  }else if(key==='targetType'||key==='schoolId'){
    if(key==='targetType'){draft.targetType=value;draft.schoolId='undecided'}else draft.schoolId=value
    draft.schoolName=schools.find(s=>s.id===draft.schoolId)?.name||(draft.schoolId==='custom'?'':'미정')
    draft.major='';draft.majorChoice=''
  }else if(key==='majorChoice'){
    draft.majorChoice=value;draft.major=value==='custom'?'':value
    const item=schools.find(s=>s.id===draft.schoolId)?.majors.find(m=>m.name===value)
    if(item)draft.field=item.field||fieldFor[item.track]||'미정'
  }else if(['level','schoolName','major','field','year'].includes(key)){
    draft[key]=value
    if(key==='year')draft.manualYear=true
  }
  if((key==='grade'||key==='targetType')&&!draft.manualYear)draft.year=entryYear(draft.grade,draft.targetType)
}
export function setupScreen(draft,step,hasProfile){
  const intro=step===1
  const title=intro?'지금 어디부터 시작할까요?':'어디로 가고 싶나요?'
  const school=schools.find(s=>s.id===draft.schoolId)
  const stepOne=()=>picker('현재 학년','grade',[['','학년 선택'],...grades.map(g=>[g,g])],draft.grade)+
    '<fieldset class="levelField"><legend>지금의 학습 수준</legend>'+levels.map(l=>'<label><input required type="radio" name="level" value="'+l+'"'+(draft.level===l?' checked':'')+'><span><b>'+l+'</b><small>'+levelsHelp[l]+'</small></span></label>').join('')+'</fieldset>'
  const stepTwo=()=>{
    const options=schools.filter(s=>s.type===draft.targetType).map(s=>[s.id,s.name])
    const majorOptions=school?.majors||[]
    const major=draft.targetType==='university'?(majorOptions.length?picker('희망 학과','majorChoice',[['','아직 미정'],...majorOptions.map(m=>[m.name,m.name]),['custom','다른 학과 직접 입력']],draft.majorChoice,false):'')+
      ((draft.majorChoice==='custom'||!majorOptions.length)?'<label class="planField"><span>희망 학과'+(draft.majorChoice==='custom'?'':' (선택)')+'</span><input name="major" maxlength="60" value="'+h(draft.major)+'"'+(draft.majorChoice==='custom'?' required':'')+'></label>':''):''
    return picker('목표 학교 유형','targetType',Object.entries(schoolTypes),draft.targetType)+
      picker('목표 학교','schoolId',[['undecided','아직 미정'],...options,['custom','다른 학교 직접 입력']],draft.schoolId)+
      (draft.schoolId==='custom'?write('학교 이름','schoolName',draft.schoolName,60):'')+major+
      '<div class="planPair">'+picker('관심 계열','field',fields.map(f=>[f,f]),draft.field)+'<label class="planField"><span>입학 예정 학년도</span><input type="number" inputmode="numeric" name="year" min="2000" max="2100" required value="'+h(draft.year)+'"></label></div>'
  }
  return '<section class="planSetup"><p class="planStep">학습 계획 설정 · '+step+' / 2</p><h1>'+title+'</h1><p class="planIntro">'+(intro?'학년과 수준에 맞춰 처음 4주 동안 할 일을 정해요.':'목표가 아직 미정이어도 관심 계열부터 시작할 수 있어요.')+'</p>'+
    '<form id="planForm">'+(intro?stepOne():stepTwo())+'<p id="planError" role="alert"></p><div class="planFormActions">'+
    (!intro?action('planBack','이전'):hasProfile?action('planCancel','취소'):'')+'<button type="submit" class="planSubmit">'+(intro?'목표 선택하기':'내 계획 만들기')+icon('right',15)+'</button></div></form></section>'
}
function documentCard(doc,prior,major){
  const majorFact=doc.majorFacts&&Object.hasOwn(doc.majorFacts,major)?doc.majorFacts[major]:''
  return '<div class="guideDocument"><h3>'+h(doc.title)+'</h3>'+
    (doc.scope?'<small>적용 범위 · '+h(doc.scope)+'</small>':'')+
    (doc.facts?.length?'<ul>'+doc.facts.map(f=>'<li>'+h(f)+'</li>').join('')+'</ul>':'')+
    (majorFact?'<p><b>'+h(major)+'</b> · '+h(majorFact)+'</p>':'')+
    (doc.prep?'<p class="schoolPrep"><b>'+(prior?'참고할 준비 활동':'학교별 준비 활동')+'</b> '+h(doc.prep)+'</p>':'')+
    external(doc.url,'공식 요강 열기')+(doc.checkedOn?'<small>자료 확인 '+h(doc.checkedOn)+'</small>':'')+(doc.listedOn?'<small>게시글 확인 '+h(doc.listedOn)+'</small>':'')+'</div>'
}
export function guidePanel(profile,state){
  const school=schools.find(s=>s.id===profile.schoolId&&s.type===profile.targetType)
  const heading='<h2>학교 입시요강</h2>'
  if(!school){
    if(profile.schoolId==='undecided')return heading+'<p>목표 학교를 고르면 입학 예정 학년도의 공식 요강을 확인할 수 있어요.</p>'
    const lookup=y=>'https://www.google.com/search?q='+encodeURIComponent(profile.schoolName+' '+y+'학년도 '+(profile.targetType==='high'?'신입생 입학전형요강':'학부 신입생 모집요강 입학처'))
    return heading+'<p>'+h(profile.schoolName)+'의 공식 자료는 직접 찾아볼 수 있어요. 현재 계획은 학년·수준·관심 계열과 학습 기록을 기준으로 추천했어요.</p><div class="guideLinks">'+external(lookup(profile.year),profile.year+'학년도 요강 검색')+external(lookup(profile.year-1),(profile.year-1)+'학년도 요강 검색')+'</div>'
  }
  const stored=guideFor(school.id,profile.year)
  const doc=state?.document||(!state||state.loading||state.error?stored.guide:null)
  const status=doc?(doc.year===profile.year?'지원학년도 자료':'전년도 참고 자료'):'확인된 요강 없음'
  const recent=state?.archived||school.guides.slice().sort((a,b)=>b.year-a.year).find(g=>g.year<profile.year-1)
  const verify=state?.checkedAt?' · 공식 목록 최종 확인 '+new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date(state.checkedAt)):''
  const notice=state?.loading?'공식 게시판에서 수집한 자료 확인 중…':state?.error?state.error:state?.note||'학교에서 공개한 자료를 확인해요.'
  return '<div class="guideHeading">'+heading+'</div><p>'+h(school.name)+' · 지원 '+profile.year+'학년도</p>'+
    '<div class="guideStatus" aria-live="polite"><b>'+status+'</b><span>'+h(notice+verify)+'</span></div>'+
    (doc?documentCard(doc,doc.year!==profile.year,profile.major):'')+
    (!doc&&recent?'<details class="otherGuide"><summary>'+recent.year+'학년도 과거 자료 보기</summary><p>지원학년도와 두 해 이상 차이가 있어요.</p>'+documentCard(recent,true,profile.major)+'</details>':'')+
    '<div class="guideLinks">'+external(school.noticeUrl,'학교 입학 공지')+'</div>'
}
export function weekGuideAction(profile,state){
  if(!schools.some(s=>s.id===profile.schoolId&&s.type===profile.targetType))return ''
  const doc=state?.document||(!state||state.loading||state.error?guideFor(profile.schoolId,profile.year).guide:null)
  if(!doc?.prep)return ''
  return '<div class="schoolPrep"><b>'+h(profile.schoolName)+' · '+doc.year+'학년도 '+(doc.year===profile.year?'요강으로 점검':'전년도 참고 활동')+'</b><p>'+h(doc.prep)+'</p></div>'
}
function weekCard(week, completed, open, profile, state){
  // A recommendation may change with a new score. Reopen the activity actually completed.
  const item=completed||week
  const label=completed?'완료 취소':'이번 주차 완료'
  const result=completed?'<small>'+h(completed.date)+' 완료</small>':''
  return '<details class="planWeek" data-week="'+week.week+'"'+(open?' open':'')+'>'+
    '<summary><span>'+item.week+'주차</span><strong>'+h(item.title)+'</strong>'+
    (completed?'<span class="weekDone">'+icon('check',14)+' 완료</span>':'')+icon('down',14)+'</summary>'+
    '<div><p>'+h(item.activity)+'</p><dl><dt>횟수</dt><dd>'+h(item.frequency)+'</dd><dt>확인 기준</dt><dd>'+h(item.check)+'</dd></dl>'+
    (week.week===4?'<div id="planSchoolAction">'+weekGuideAction(profile,state)+'</div>':'')+
    '<div class="weekActions">'+result+'<button type="button" class="weekCheck" data-act="toggleWeek" data-id="'+week.week+'" aria-label="'+week.week+'주차 '+label+'">'+icon('check',16)+label+'</button></div></div></details>'
}

export function planScreen(profile,data,state,expandedWeeks){
  const result=recommend(profile,data)
  const done=new Map(data.completedWeeks?.map(item=>[item.week,item]))
  const firstOpen=result.weeks.find(item=>!done.has(item.week))?.week??4
  const weeks=result.weeks.map(item=>weekCard(item,done.get(item.week),
    expandedWeeks?expandedWeeks.includes(item.week):item.week===firstOpen,profile,state)).join('')
  const aim=[profile.schoolName==='미정'?'목표 학교 미정':profile.schoolName,profile.major&&profile.major!=='미정'?profile.major:'',profile.year+'학년도'].filter(Boolean).join(' · ')
  return '<div class="planGrid"><section class="planColumn"><div class="guideHeading"><p class="planStep">'+h(profile.grade+' · '+profile.level+' · '+profile.field)+'</p>'+action('planEdit','목표 수정')+'</div><h1>나의 4주 학습 계획</h1><p class="planIntro">'+h(aim)+'</p>'+
    (profile.schoolId!=='undecided'?'<a class="guideJump" href="#school-guide">입시요강 보기 ↓</a>':'')+
    '<div class="planFocus"><span>이번 달 집중할 과목</span><h2>'+h(result.focus)+'</h2><p>'+h(result.goal)+'</p></div>'+
    '<div class="weekHeading"><h2 class="planSubhead">주차별 할 일</h2><span>'+done.size+' / 4주 완료</span></div>'+
    '<progress class="weekMeter" max="4" value="'+done.size+'" aria-label="완료한 주차"></progress>'+weeks+
    '<details class="planWhy"><summary>이 계획을 추천한 이유</summary><p>'+h(result.reason)+'</p>'+result.evidence.map(e=>'<p>'+h(e)+'</p>').join('')+'</details></section>'+
    '<aside id="school-guide" class="planGuide" aria-label="학교 공식 입학자료">'+guidePanel(profile,state)+'</aside></div>'
}
