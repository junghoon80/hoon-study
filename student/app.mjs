import {deviceAction} from './device.mjs'
import {blank,subjects,reasons,types,check,compare,line,fmt,sequence,id,today,plus,validate,mergeChanges,parseScores,reportDetails,ocrLines,lessonSuggestions} from './core.mjs'
import {feedTrend,overviewTrend,chart,demo,diff,esc as h,icon as ic,logo,styleFor} from './ui.mjs'
import {readCalendar,lesson,exportCalendar,planSchedule} from './calendar.mjs'
import {sanitizeProfile,recommend} from './curriculum.mjs'
import {newDraft,changeDraft,setupScreen,planScreen,guidePanel,weekGuideAction} from './planner.mjs'
import {schools} from './admissions.mjs'
import {studyHome,studyWelcome} from './study-home.mjs'
import {studyExample} from './study-example.mjs'
import {createStudyTour} from './study-tour.mjs'

const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)]
const app=$('#app'), dlg=$('#dialog'), small=matchMedia('(max-width:760px)')
const viewOptions=new URLSearchParams(location.search)
const focusView=viewOptions.get('view')==='focus'
const studyView=!viewOptions.has('view')
const exampleMode=studyView&&viewOptions.get('example')==='1'
const feedView=studyView||viewOptions.get('view')==='feed'
let previewSample=!studyView&&(feedView||focusView)&&viewOptions.get('sample')==='1'
if(feedView)document.body.classList.add('feedView')
if(studyView)document.body.classList.add('studyView')
if(focusView)document.body.classList.add('focusView')
const practice=exampleMode?{data:studyExample(),rev:0}:null
const reviewPageSize=24
let reviewQuery='', reviewScope='all', reviewLimit=reviewPageSize
let expandedExam='',expandedSubject=''
let db=blank(), rev=-1, page='home', examID='', subject='수학', sample=false, saving=false, toastTimer, currentForm=0, lastAction, dialogOrigin, activeTrigger, changed=false
let undoReceipt=null,unconfirmedRestore=null
let planDraft=null,planBase='',planStep=1,guideKey='',guideState=null,guideTicket=0
function prefersPersonalRecords(){
  try{return localStorage.getItem('hoonMode')==='mine'}catch{return false}
}
function rememberRecordMode(personal){
  if(exampleMode)return
  if(personal&&previewSample){
    previewSample=false
    const url=new URL(location.href);url.searchParams.delete('sample');history.replaceState(null,'',url)
  }
  try{
    if(personal)localStorage.setItem('hoonMode','mine')
    else localStorage.removeItem('hoonMode')
  }catch{/* This preference is optional. Learning records live in IndexedDB. */}
}
const samples=demo(feedView), useDB=()=>sample?samples:db
const pages={home:['요약','home'],grades:['성적','chart'],academy:['학원','book'],mistakes:['오답','notes'],goals:['목표','target']}
const titleDate=d=>d.slice(2).replaceAll('-','.')
const short=d=>Number(d.slice(5,7))+'월 '+Number(d.slice(-2))+'일'
const newest=a=>[...a].reverse().sort((x,y)=>y.date.localeCompare(x.date))
const sortClass=a=>[...a].sort((x,y)=>(x.date+x.time).localeCompare(y.date+y.time))
const find=(table,key,data=useDB())=>data[table].find(x=>x.id===key)
const empty=d=>!d.profile&&['exams','goals','lessons','mistakes'].every(k=>!d[k].length)
function btn(act,content,cls='',key='',label='',aria={}){
  const attributes=Object.entries(aria).map(([name,value])=>' aria-'+name+'="'+h(value)+'"').join('')
  return `<button type="button" data-act="${act}" data-id="${h(key)}" class="${cls}"${attributes} ${label?`aria-label="${h(label)}" title="${h(label)}"`:''}>${content}</button>`
}
const primary=(act,name,icon='plus',key='')=>btn(act,ic(icon,18,2.2)+name,'primary',key)
const opts=(options,v)=>options.map(s=>`<option ${s===v?'selected':''} value="${h(s)}">${h(s)}</option>`).join('')
const select=(name,options,v)=>`<select name="${name}">${opts(options,v)}</select>`
const input=(name,v='',ph='',type='text',attrs='')=>`<input name="${name}" type="${type}" value="${h(v)}" placeholder="${h(ph)}" ${attrs}>`
const label=(name,body)=>`<label class="field"><span>${name}</span>${body}</label>`
const field=(text,name,v,ph='',attrs='maxlength=80')=>label(text,input(name,v,ph,'text',attrs))
const number=(name,value,ph,required=false)=>input(name,value,ph,'text','inputmode="decimal" maxlength="9" '+(required?'required':''))
const dateField=(text,name,v)=>label(text,input(name,v,'','date','required min="1900-01-01" max="2199-12-31"'))
const area=(name,v,ph,limit=600,rows=3)=>`<textarea name="${name}" maxlength="${limit}" rows="${rows}" placeholder="${h(ph)}">${h(v)}</textarea>`
const reasonPills=reason=>`<div class="reasonset">${reasons.map(s=>btn('reason',s,'reason '+(s===reason?'picked':''),s,'',{pressed:s===reason})).join('')}</div>`
const hint=t=>`<p class="hint">${t}</p>`
const spacer=()=>'<div class="sp"></div>'
const formData=()=>Object.fromEntries(new FormData($('#form')))
const formEl=n=>$('#form').elements.namedItem(n)
const value=n=>formEl(n).value.trim()
const num=s=>{check(s!==''&&/^\d+(?:\.\d{1,2})?$/.test(s),'빈칸과 숫자를 확인해 주세요. 소수 둘째 자리까지 쓸 수 있어요.');return Number(s)}
const choices=(list,act)=>list.map(([icon,t,desc,key])=>btn(act,ic(icon,24,1.9)+`<span><b>${h(t)}</b><small>${h(desc)}</small></span>`+ic('arrow',14),'choice',key)).join('')
function toast(msg){
  clearTimeout(toastTimer)
  const box=$('#status');box.textContent=msg;box.className='show'
  toastTimer=setTimeout(()=>box.className='',3400)
}
function fail(e){
  const msg=e?.message||'잠시 후 다시 시도해 주세요.'
  if(e?.conflict){
    if(!dlg.open)modal('다른 탭의 변경 확인','')
    const r=e.record,desc=r?(r.rows?r.rows.map(x=>x.subject+' '+x.score+'/'+r.max+(r.unit==='점'?'점':'문제')).join(' · '):
      r.time?[r.time,r.state,r.topic,r.page?r.page+'쪽':'',r.homework].filter(Boolean).join(' · '):
      r.target!==undefined?r.subject+' · 목표 '+r.target:[r.subject,r.text?.slice(0,100),r.done?'복습 완료':''].filter(Boolean).join(' · ')):''
    const box=$('#error')
    box.innerHTML='<p>'+h(msg)+'</p>'+(r?hint('최근 저장된 내용 · '+h([r.date,r.title||r.name,desc].filter(Boolean).join(' · '))):'')+
      hint('이 화면의 변경은 저장되지 않았어요. 필요한 내용을 확인한 뒤 최신 기록을 열어 주세요.')+btn('loadLatest','최신 기록 열기','mutedBtn')
    box.scrollIntoView({block:'nearest'});return
  }
  if(!dlg.open||!$('#error')){toast(msg);return}
  $('#error').textContent=msg
  if(e.field?.isConnected){
    e.field.setAttribute('aria-invalid','true')
    e.field.setAttribute('aria-describedby','error')
    e.field.focus({preventScroll:true})
    e.field.scrollIntoView({block:'center'})
  }else $('#error').scrollIntoView({block:'nearest'})
}
async function api(name,body={}){
  if(practice){
    if(name==='state')return {rev:practice.rev,data:practice.data}
    if(name==='save'){
      check(body.rev===practice.rev,'예시 기록이 바뀌었어요. 다시 확인해 주세요.')
      practice.data=validate(body.data)
      return {rev:++practice.rev}
    }
    if(!['ocr','explain','admission'].includes(name))throw Error('내 공간에서 사용할 수 있는 기능이에요.')
  }
  return deviceAction(name,body)
}
function focusLocation(control){
  if(control?.id==='main-content')return {main:true}
  if(!app.contains(control)||!control?.matches('button[data-act]'))return null
  const region=control.closest('nav,header,main,footer')?.tagName||'main'
  const action=control.dataset.act,key=control.dataset.id
  const siblings=$$(region+' button[data-act]',app).filter(b=>b.dataset.act===action&&b.dataset.id===key)
  return {region,action,key,index:siblings.indexOf(control),text:control.textContent}
}
function restoreFocus(location){
  if(!location||dlg.open)return
  let target
  if(!location.main){
    const siblings=$$(location.region+' button[data-act]',app).filter(b=>b.dataset.act===location.action&&b.dataset.id===location.key&&!b.disabled)
    target=siblings[location.index]
    if(target?.textContent!==location.text)target=siblings.find(b=>b.textContent===location.text)||target
  }
  const resolved=target||$('#main-content')
  resolved?.focus({preventScroll:true})
}

function modal(title,content,submit='',handler=null,wide=false){
  if(!dlg.open)dialogOrigin=focusLocation(activeTrigger||document.activeElement)
  currentForm++;lastAction=handler;changed=false
  dlg.className=wide?'wide':''
  dlg.innerHTML=`<form id="form" autocomplete="off">
   <div class="modalHead between"><h2 id="dialog-title">${h(title)}</h2>${btn('close',ic('close',19),'circle','','닫기')}</div>
   <div class="formBody">${exampleMode&&title!=='예시 학생 공간'?'<p class="studioModeHint">예시 학생 공간 · 변경은 새로고침하면 초기화돼요.</p>':''}${content}</div><div class="modalFoot"><div id="error" role="alert"></div>${submit?`<button class="primary submit" type="submit">${h(submit)}</button>`:''}</div></form>`
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
  $('.modalHead button').focus({preventScroll:true})
}
function close(force=false){
  if(!dlg.open)return
  if(!force&&(saving||(changed&&!confirm('저장하지 않고 닫을까요?'))))return
  ++currentForm;changed=false;lastAction=null;dlg.close();dlg.innerHTML=''
  restoreFocus(dialogOrigin);dialogOrigin=null
  if(syncPending)queueMicrotask(syncRecords)
}
dlg.addEventListener('cancel',e=>{e.preventDefault();close()})
function clearFormError(){
  for(const field of $$('[aria-invalid=true]',dlg)){
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-describedby')
  }
  $('#error').textContent=''
}
dlg.addEventListener('input',e=>{
  if(['restore','backupPhotos'].includes(e.target.id)){clearFormError();return}
  changed=true
  const field=$('[aria-invalid=true]',dlg)
  if(!field||field===e.target||['unit','max'].includes(e.target.name))clearFormError()
})
dlg.addEventListener('submit',async e=>{
  e.preventDefault()
  const form=e.target
  if(!lastAction||saving||form.pending||form.scanning)return
  clearFormError()
  const button=$('button[type=submit]',form)
  const request=Symbol('submit')
  form.pending=request
  if(button)button.disabled=true
  try{await lastAction(formData())}
  catch(err){if(form.isConnected&&form.pending===request)fail(err)}
  finally{
    if(form.pending===request){
      form.pending=null
      if(button&&!form.scanning)button.disabled=false
    }
  }
})
window.addEventListener('beforeunload',e=>{if(changed||saving){e.preventDefault();e.returnValue=''}})
function activate(name){
  page=name;render({main:true});window.scrollTo(0,0)
  if(syncPending)queueMicrotask(syncRecords)
}
function applyRecords(state){
  db=validate(state.data);rev=state.rev
  if(undoReceipt?.rev!==rev)undoReceipt=null
  const pending=unconfirmedRestore
  if(!pending||rev<=pending.beforeRev)return null
  unconfirmedRestore=null
  // A later edit is never eligible for undo, even if counts happen to match.
  if(rev!==pending.beforeRev+1||JSON.stringify(db)!==JSON.stringify(pending.after))return 'changed'
  if(pending.kind==='restore')undoReceipt={data:pending.before,rev}
  return pending.kind
}
async function refresh(){
  const data=await api('state')
  return applyRecords(data)
}
async function save(change,msg,after,{replace=false}={}){
  check(!saving,'다른 기록을 저장하고 있어요.')
  const origin=dlg.open?dialogOrigin:focusLocation(activeTrigger||document.activeElement),previousPage=page
  saving=true
  try{
    const base=db,copy=structuredClone(base);change(copy)
    const draft=validate(copy)
    let data=draft,expected=rev,result
    for(let attempt=0;;attempt++){
      try{result=await api('save',{rev:expected,data,profileAware:true});break}
      catch(e){
        if(replace&&e.offline){
          unconfirmedRestore={kind:replace==='undo'?'undo':'restore',before:base,beforeRev:expected,after:data}
          const recovery=$('#restoreRecovery')
          if(recovery)recovery.hidden=false
          throw Error('기기 저장소의 응답이 끊겼어요. 다시 연결한 뒤 ‘복원 결과 확인’을 누르면 현재 기록을 확인할 수 있어요.')
        }
        if(e.status!==409)throw e
        if(replace||attempt>=2){
          if(replace)undoReceipt=null
          const message=replace==='undo'?'다른 탭의 변경을 보관하기 위해 되돌리기를 멈췄어요. 최신 기록을 확인해 주세요.':
            replace?'다른 탭에서 기록을 변경해 복원을 멈췄어요. 최신 기록을 확인하고 다시 복원해 주세요.':'다른 탭에서 계속 저장하고 있어요. 잠시 후 다시 시도해 주세요.'
          throw Object.assign(Error(message),{conflict:true})
        }
        const remote=await api('state')
        data=mergeChanges(base,draft,validate(remote.data));expected=remote.rev
      }
    }
    rev=result.rev;db=data;sample=false;undoReceipt=null;unconfirmedRestore=null;rememberRecordMode(true)
    if(!exampleMode)notifyTabs()
    close(true);if(after)after();render(previousPage===page?origin:{main:true});toast((exampleMode?'예시 · ':'')+(msg||'저장했어요.'))
  }finally{saving=false;if(syncPending)queueMicrotask(syncRecords)}
}
function upsert(d,k,x){
  const i=d[k].findIndex(v=>v.id===x.id)
  if(i===-1)d[k].push(x);else d[k][i]=x
}
function remove(k,key,text){
  if(!confirm(text+' 삭제할까요?'))return
  return save(d=>{d[k]=d[k].filter(v=>v.id!==key)},'삭제했어요.')
}
function navigation(){
  const menu=Object.entries(pages).map(([key,[name,icon]])=>btn('page',ic(icon,21,1.9)+`<span>${name}</span>`,'navItem center '+(key===page?'chosen selected':''),key,'',key===page?{current:'page'}:{})).join('')
  return `<header class="frame between appbar">${btn('page',logo,'brand','home','홈')}<nav class="row tabs" aria-label="주요 메뉴">${menu}</nav>
  <div class="row tools"><a class="planEntry" href="./?tab=plan">학습 계획</a>${btn('add',ic('camera',18,2)+'성적 입력','enter center')}${btn('settings','H','monogram center','','내 기록 · 백업 및 설정')}</div></header>`
}
const groupIcon=s=>{const [shape,color]=styleFor(s);return `<span class="center subjectIcon ${color}">${ic(shape,19,1.9)}</span>`}
const blankBox=(title,sub,action)=>`<section class="card empty"><h2>${title}</h2><p>${sub}</p>${action}</section>`
const subhead=(title,actions)=>`<div class="between sectionTitle"><h1>${title}</h1><div class="row actions">${actions}</div></div>`
const homeDate=e=>{const m=e.title.match(/[중고](\d)\s*(\d)학기\s*(중간|기말)/);return m?m[1]+'-'+m[2]+' '+m[3]:e.date.slice(5).replace('-','/')}
function examScreen(data){
  const current=find('exams',examID,data)||newest(data.exams)[0]
  if(!current)return blankBox('첫 시험을 기록해 볼까요?','성적표 사진 한 장이나 점수 한 줄로 시작할 수 있어요.',primary('add','성적 입력','camera'))
  examID=current.id
  if(!line(current,subject))subject=current.rows[0].subject
  const history=sequence(data,current),seq=history.filter(e=>line(e,subject)),display=seq.slice(-6),prev=seq.at(-2)
  const prior=history.at(-2),previousBySubject=new Map()
  for(const exam of history.slice(0,-1)){
    for(const row of exam.rows)previousBySubject.set(row.subject,exam)
  }
  const showPriorDates=current.rows.some(r=>previousBySubject.has(r.subject)&&previousBySubject.get(r.subject)!==prior)
  const grade=line(current,subject).score
  const different=prior&&(current.rows.length!==prior.rows.length||current.rows.some(r=>!line(prior,r.subject)))
  const avg=e=>e.rows.reduce((n,r)=>n+r.score,0)/e.rows.length
  const {rows,unit,max}=current, unitName=unit==='점'?'점':'개'
  const gain=prev?fmt(grade-line(prev,subject).score):null
  const dates=display.map(homeDate)
  const labels=dates.map((v,i)=>dates.filter(x=>x===v).length>1?v+'·'+dates.slice(0,i+1).filter(x=>x===v).length:v)
  const chartDescription=display.map(e=>e.date+' '+e.title+' '+line(e,subject).score+unitName).join('. ')
  const chartBody=display.length>1?chart(display.map(e=>line(e,subject).score),labels,max,small.matches,subject+' 성적 추이',chartDescription):`<div class="oneScore"><div><i style="width:${grade/max*100}%"></i></div>${hint('다음에 같은 기준으로 기록하면 변화가 보여요.')}</div>`
  return `<div class="intro between"><div class="headingBlock">
    ${btn('scope',ic('grad',21)+h(current.type)+ic('down',13,2.5),'row scope')}
    <h1>${btn('chooseExam',h(current.title)+ic('down',21,2.3),'row mainTitle')}</h1></div>
    <div class="avg"><small>${rows.length>1?rows.length+'과목 평균':h(short(current.date))}</small><div class="row avgnum"><b>${rows.length>1?fmt(avg(current)):max}<span>${rows.length>1?unitName:unit+' 만점'}</span></b>${rows.length>1&&prior&&!different?diff(fmt(avg(current)-avg(prior)),unitName):''}</div></div></div>
  <div class="split">
    <section class="card scores"><div class="between chartTitle"><h2>${btn('subject',h(subject)+' 성적 추이'+ic('down',16,2.2),'row')}</h2><span>최근 ${display.length}회</span></div>
    <div class="bigScore row"><b>${grade}<span>${unitName}</span></b>${prev?diff(gain,unitName)+`<small>${gain===0?'직전과 같아요':showPriorDates?prev.date.slice(5).replace('-','/')+' 기록 대비':prev.title.includes('중간')?'중간고사 대비':'직전 기록 대비'}</small>`:`<small>${max}${unit} 중</small>`}</div>
    ${chartBody}</section>
    <section class="card compareCard"><div class="between tablehead"><h2>과목별 변화</h2><span>${max}${unit} ${unit==='점'?'만점':'기준'}</span></div>
    <div class="schoolrow headings"><div>과목</div><div>${showPriorDates?'이전':prior?.title.includes('중간')?'중간':'직전'}</div><div>${current.title.includes('기말')?'기말':'이번'}</div><div>변화</div></div>
    ${rows.map(r=>{
      const previous=previousBySubject.get(r.subject),before=line(previous,r.subject)?.score
      const change=before==null?'직전 기록 없음':r.score===before?'변화 없음':fmt(Math.abs(r.score-before))+unitName+(r.score>before?' 상승':' 하락')
      const description=[r.subject,before==null?'':'직전 '+before+unitName,showPriorDates&&previous?previous.date+' '+previous.title:'','이번 '+r.score+unitName,change].filter(Boolean).join(', ')
      return btn('switchSubject',`<div class="row">${groupIcon(r.subject)}${h(r.subject)}</div><div class="before">${before??'·'}${showPriorDates&&previous?`<small>${previous.date.slice(5).replace('-','/')}</small>`:''}</div><b>${r.score}</b>${before==null?'<span>·</span>':diff(fmt(r.score-before))}${ic('arrow',14,2.2)}`,'schoolrow entry '+(subject===r.subject?'active':''),r.subject,description,{pressed:subject===r.subject})
    }).join('')}
    ${prior&&different?hint((showPriorDates?'각 과목에서 가장 최근에 본 같은 기준의 시험과 비교해요. ':'')+'두 시험의 과목 구성이 달라 평균 증감은 표시하지 않아요.'):''}
    ${rows.length<4?btn('examDetail','시험 기록 보기 '+ic('arrow',14),'more row',examID):''}
    </section>
  </div>`
}
function goalCard(g,full=false){
  const base=find('exams',g.base),row=line(base,g.subject),unit=base.unit==='문제'?'개':'점'
  const res=line(find('exams',g.result),g.subject)
  const shown=res?.score??row.score
  const scale=base.max<=20&&Number.isInteger(base.max)?base.max:20
  return `<section class="card nextGoal"><div class="between aimTitle"><h2>${res?res.score>=g.target?'목표 달성':'점검 완료':'다음 목표'}</h2>
    ${btn(sample?'start':'goalDetail',(sample?'내 기록 시작':'목표 보기')+ic('arrow',13,2.3),'more row',g.id)}</div>
    <div class="goalBody row"><div class="goalName"><span>${h(base.type+' · '+g.subject)}${full||!sample&&!res?' · '+short(g.due)+' 확인':''}</span><h3>${h(g.title)}</h3></div>
    <div class="goalProgress"><div class="resultLine between"><span>${res?'확인 결과':'지난 결과'} <b>${shown}${unit}</b></span><span>목표 <b>${g.target}${unit}</b></span></div>
    <div class="bar row" aria-hidden="true">${Array.from({length:scale},(_,i)=>`<i class="${i<Math.round(shown/base.max*scale)?'doneColor':i<Math.round(g.target/base.max*scale)?'targetColor':''}"></i>`).join('')}</div></div>
    <div class="myNote"><span>${res?'기준 시험과 비교':'내가 고른 오답 이유'}</span>${res?`<div class="row noteLine">${row.score}${unit}에서 ${diff(fmt(res.score-row.score),unit)}</div>`:btn(sample?'start':'editExam',h(row.reason||'선택 안 함')+ic('pen',16,2),'row noteLine',g.base)}</div></div></section>`
}
function orderedGoals(data){
  return [...data.goals].reverse().sort((a,b)=>Number(!!a.result)-Number(!!b.result)||(!a.result?a.due.localeCompare(b.due):0))
}
function home(){
  const data=useDB(),g=orderedGoals(data)[0]
  const lessonNext=sortClass(db.lessons).find(l=>l.state==='예정'&&l.date>=today())
  return examScreen(data)+(g?goalCard(g):db.exams.length?`<div class="card extra between"><div><h2>다음 목표</h2>${hint('지난 결과를 선택하고 다시 확인할 점수를 정해요.')}</div>${primary('newGoal','목표 추가')}</div>`:'')+
  (lessonNext&&!sample?lessonTile(lessonNext):'')+
  (sample?'':`<div class="shortcuts row">${btn('newProblem',ic('camera')+'오답 사진','mutedBtn')}${btn('newLesson',ic('book')+'학원 진도','mutedBtn')}${btn('settings',ic('phone')+'기록 백업','mutedBtn')}</div>`)
}
function grades(){
  const heading=subhead('성적 기록',primary('add','기록 추가'))
  if(!db.exams.length)return heading+blankBox('첫 시험을 남겨 보세요','성적표 사진을 찍거나 엑셀에서 과목과 점수를 복사해 오세요.',primary('add','입력 방법 선택','camera'))
  const ordered=newest(db.exams)
  const list='<section class="card listCard">'+ordered.map(e=>btn('examDetail','<div class="grow"><small>'+h(e.type)+' · '+titleDate(e.date)+'</small><h3>'+h(e.title)+'</h3><p>'+e.rows.map(r=>h(r.subject)+' '+r.score+'/'+e.max+e.unit).join('　')+'</p></div>'+ic('arrow',16),'listItem',e.id)).join('')+'</section>'
  if(!studyView)return heading+list
  const exam=find('exams',examID,db)||ordered[0]
  examID=exam.id
  if(feedSubject&&!line(exam,feedSubject))feedSubject=''
  return heading+'<div class="studioGrades"><div>'+examPost(db,exam)+'</div><section class="studioHistory"><h2>시험 목록</h2>'+list+'</section></div>'
}
function goals(){
  return subhead('학습 목표',primary('newGoal','목표 추가'))+(db.goals.length?orderedGoals(db).map(g=>goalCard(g,true)).join(''):blankBox('다음 시험에서 확인할 한 가지','수학 단원평가 4개에서 7개까지, 기준이 되는 시험부터 골라요.',primary(db.exams.length?'newGoal':'add',db.exams.length?'목표 추가':'먼저 시험 기록')))
}
const pageNames={home:'학습 요약',grades:'성적 기록',academy:'학원 수업',mistakes:'오답 노트',goals:'학습 목표'}
function focusLayout(){
  const links=Object.entries(pages).map(([key,[shortName,icon]])=>
    btn('page',ic(icon,19)+ '<span class="wideName">'+pageNames[key]+'</span><span class="shortName">'+shortName+'</span>',
      'railLink',key,pageNames[key],key===page?{current:'page'}:{})).join('')
  const setting=btn('settings',ic('gear',18)+'<span>내 기록 설정</span>','railSettings','','내 기록 · 백업')
  const start=sample?btn('start','예시 성적 <span>· 내 기록 시작</span>','sampleLink'):''
  const body=page==='home'?focusHome():({grades,academy,mistakes,goals})[page]()
  return '<header class="focusRail">'+btn('page',logo,'focusBrand','home','Hoon 홈')+'<nav class="focusNav" aria-label="주요 메뉴">'+links+'</nav>'+setting+'</header>'+
    '<div class="focusSurface"><header class="focusTop"><div class="topTitle"><span class="deskTitle">'+pageNames[page]+'</span><div class="mobileBrand">'+logo+'</div></div>'+
    '<div class="topTools">'+start+btn('recordMenu',ic('plus',17,2)+'기록 추가','recordButton')+btn('settings',ic('gear',20),'mobileSettings','','내 기록 · 백업')+'</div></header>'+
    '<main id="main-content" class="focusMain" tabindex="-1" aria-label="'+pageNames[page]+'">'+body+'</main></div>'
}
function focusGoal(goal,data){
  if(!goal)return data.exams.length?btn('newGoal',ic('target',20)+'다음 시험 목표 설정'+ic('plus',16),'goalPrompt'):''
  const base=find('exams',goal.base,data),unit=base.unit==='점'?'점':'개'
  const result=find('exams',goal.result,data)
  const context=result?'확인 결과 '+line(result,goal.subject).score+unit:base.type+' · '+goal.subject+' · 지난 결과 '+line(base,goal.subject).score+unit
  return btn(sample?'exampleGoal':'goalDetail','<span class="goalMark">'+ic('target',21)+'</span><span class="goalCopy"><small>'+(result?'확인한 목표':'다음 목표')+
    '</small><strong>'+h(goal.title)+'</strong><span>'+h(context)+'</span></span><span class="goalWhen">'+(result?'결과 보기':short(goal.due)+' 확인')+'</span>'+ic('arrow',15),
    'focusGoal',goal.id)
}
function examComparison(data,exam,subject=''){
  const history=sequence(data,exam),subjects=exam.rows.map(row=>row.subject)
  const sameSubjects=e=>e.rows.length===subjects.length&&subjects.every(s=>line(e,s))
  const series=history.filter(subject?e=>line(e,subject):sameSubjects)
  const score=e=>subject?line(e,subject).score:e.rows.reduce((sum,row)=>sum+row.score,0)/e.rows.length
  const previous=subject?series.at(-2):history.at(-2)
  const change=previous&&(subject||sameSubjects(previous))?fmt(score(exam)-score(previous)):null
  return {history,subjects,unit:exam.unit==='점'?'점':'개',recent:series.slice(-6),value:fmt(score(exam)),change,score}
}
function focusHome(){
  const data=useDB(),exam=find('exams',examID,data)||newest(data.exams)[0],goal=orderedGoals(data)[0]
  const nextClass=sortClass(db.lessons).find(l=>l.state==='예정'&&l.date>=today())
  if(!exam)return blankBox('첫 시험을 기록해 볼까요?','학원 테스트 점수나 성적표 사진 한 장으로 시작하세요.',primary('add','성적 입력','camera'))+(nextClass?lessonTile(nextClass):'')
  examID=exam.id
  const {history,subjects,unit,recent,value,change,score:mean}=examComparison(data,exam)
  const diffText=change===null?'':change===0?'직전과 같음':Math.abs(change)+unit+' '+(change>0?'상승':'하락')
  const resultLabel=subjects.length===1?h(subjects[0])+' '+(exam.unit==='점'?'점수':'정답 수'):subjects.length+'과목 평균'
  const subjectBefore=new Map()
  for(const past of history.slice(0,-1))for(const row of past.rows)subjectBefore.set(row.subject,{score:row.score,date:past.date})
  const rows=exam.rows.map(r=>{
    const before=subjectBefore.get(r.subject),delta=before?fmt(r.score-before.score):null
    const open=expandedExam===exam.id&&expandedSubject===r.subject
    const rowLabel=r.subject+', 이번 '+r.score+unit+(before?', '+before.date+' '+before.score+unit:'')+', 추이 '+(open?'접기':'보기')
    const difference=delta===null?'·':delta===0?'―':(delta>0?'+':'−')+Math.abs(delta)
    const control=btn('expandGrade','<strong>'+h(r.subject)+'</strong><span class="then">'+(before?.score??'·')+'</span><b>'+r.score+'</b><span class="move '+(delta>0?'rise':'')+'">'+difference+'</span>'+ic('down',14),'gradeLine',r.subject,rowLabel,{expanded:open})
    if(!open)return control
    const trend=history.filter(e=>line(e,r.subject)).slice(-6)
    return control+'<div class="rowTrend"><div><b>'+h(r.subject)+' 성적 추이</b><small>최근 '+trend.length+'회 · '+exam.max+h(exam.unit)+' 기준</small></div>'+
      overviewTrend(trend.map(e=>line(e,r.subject).score),trend.map(e=>titleDate(e.date)),exam.max,small.matches,r.subject+' 성적 추이',unit)+'</div>'
  }).join('')
  return '<div class="focusHeading"><div class="examMeta">'+h(exam.type)+'<i></i>'+h(exam.date.slice(0,4)+'년 '+short(exam.date))+'</div><h1>'+
    btn('allExams',h(exam.title)+ic('down',18,2),'focusExam','','시험 선택 · '+exam.title)+'</h1></div>'+
    '<section class="resultPanel" aria-label="이번 시험 결과"><div class="resultNumber"><div class="resultLabel">'+resultLabel+'</div><div class="heroValue">'+value+'<span>'+unit+'</span></div>'+
    (diffText?'<div class="resultChange">'+(change?ic(change>0?'trend':'drop',16):'')+h(diffText)+' <span>직전 시험 대비</span></div>':'<div class="resultChange muted">'+exam.max+h(exam.unit)+' 기준</div>')+
    '</div><div class="resultTrend"><div class="trendHeading">'+(subjects.length>1?'평균 추이':'성적 추이')+'<span>최근 '+recent.length+'회</span></div>'+
    overviewTrend(recent.map(e=>fmt(mean(e))),recent.map(e=>titleDate(e.date)),exam.max,small.matches,subjects.length>1?'시험 평균 추이':subjects[0]+' 성적 추이',unit)+'</div></section>'+
    focusGoal(goal,data)+'<section class="focusSubjects"><div class="sectionHeading"><h2>과목별 결과</h2><span>'+exam.max+h(exam.unit)+' 기준</span></div>'+
    '<div class="gradeLine columnNames" aria-hidden="true"><span>과목</span><span>직전</span><span>이번</span><span>변화</span><span></span></div>'+rows+'</section>'+
    (nextClass&&!sample?'<section class="nextClass"><h2>다음 학원 수업</h2>'+lessonTile(nextClass)+'</section>':'')
}

let feedTab='overview',feedSubject=''
const feedLabels={home:'내 피드',grades:'성적 기록',academy:'학원 수업',mistakes:'오답 노트',goals:'학습 목표',plan:'학습 계획'}
const feedGlyphs={국어:['가','coral'],수학:['x²','lilac'],영어:['Aa','sage'],과학:['science','sand'],사회:['globe','sky']}
function feedWordmark(){
  return '<span class="feedWordmark" lang="en">hoon<span>.</span></span>'
}
function feedStories(exam){
  const all=['',...exam.rows.map(row=>row.subject)]
  return '<div class="feedStories" role="group" aria-label="과목 선택">'+all.map(subject=>{
    const [glyph,color]=Object.hasOwn(feedGlyphs,subject)?feedGlyphs[subject]:[subject.slice(0,1),'stone']
    const art=subject?(glyph==='science'||glyph==='globe'?ic(glyph,18,1.5):h(glyph)):ic('grid',16,1.6)
    return btn('feedSubject','<span class="storyRim"><span class="storyArt '+(subject?color:'ink')+'" aria-hidden="true">'+art+'</span></span><span class="storyName">'+h(subject||'전체')+'</span>',
      'feedStory',subject,subject||'전체',{pressed:feedSubject===subject})
  }).join('')+'</div>'
}
function feedPostHeader(name,detail,icon,tone,action=''){
  return '<div class="feedByline"><span class="feedAvatar '+tone+'">'+ic(icon,16,1.65)+'</span><div><b>'+h(name)+'</b><small>'+h(detail)+'</small></div>'+action+'</div>'
}
function feedActivityPosts(data,subject='',limit=3){
  const items=[
    ...data.mistakes.slice().reverse().map(record=>({record,kind:'mistake'})),
    ...data.lessons.filter(l=>l.state==='이해했어요'||l.state==='복습 필요').map(record=>({record,kind:'lesson'}))
  ]
  const recent=items.filter(({record})=>!subject||record.subject===subject)
    .sort((a,b)=>b.record.date.localeCompare(a.record.date)||(b.record.time||'').localeCompare(a.record.time||''))
    .slice(0,Math.max(0,Math.min(3,limit)))
  const brief=text=>{
    const normalized=text.trim().replace(/\s+/g,' ')
    return normalized.length>76?normalized.slice(0,75)+'…':normalized
  }
  return recent.map(({record,kind})=>{
    const mistake=kind==='mistake'
    const name=mistake?'오답 노트':'학원 진도'
    const title=mistake?brief(record.text)||'사진으로 남긴 문제':brief(record.name)
    const summary=mistake?[record.done?'복습 완료':'다시 풀 문제']:
      [record.topic||record.book,record.page?record.page+'쪽까지':'',record.state]
    const action=!sample&&data===db?btn(mistake?'problem':'editLesson',ic('arrow',14,1.6),'feedIconBtn feedMore',record.id,name+' 열기 · '+title):''
    const answer=mistake&&record.answer?'<details class="feedAnswer"><summary><span>풀이 보기</span><span>풀이 접기</span></summary><p>'+h(record.answer)+'</p></details>':''
    return '<article class="feedActivityPost">'+feedPostHeader(name,record.subject+' · '+short(record.date),mistake?'notes':'book',mistake?'coral':'sky',action)+
      '<h2 class="feedActivityTitle">'+h(title)+'</h2><p class="feedActivitySummary">'+h(brief(summary.filter(Boolean).join(' · ')))+'</p>'+answer+'</article>'
  }).join('')
}
function feedGoalPost(data,goal){
  const base=find('exams',goal.base,data),result=find('exams',goal.result,data)
  const unit=base.unit==='점'?'점':'개'
  const meta=base.type+' · '+goal.subject
  const detail=result?'확인 결과 '+line(result,goal.subject).score+unit:'지난 결과 '+line(base,goal.subject).score+unit+' · 목표 '+goal.target+unit
  return '<article class="feedGoalPost">'+feedPostHeader(result?'목표 점검':'다음 목표',meta,'target','mint')+
    btn(sample?'exampleGoal':'goalDetail','<b>'+h(goal.title)+'</b>'+ic('arrow',13,1.6),'feedGoalTitle',goal.id)+
    '<p>'+h(detail)+'</p><small>'+h(short(goal.due))+' 확인</small></article>'
}
function feedResults(exam,history,selectExam){
  const unit=exam.unit==='점'?'점':'개'
  const previousBySubject=new Map()
  for(const past of history.slice(0,-1))for(const row of past.rows)previousBySubject.set(row.subject,row.score)
  return '<section class="feedResults"><div class="feedResultHead"><h2>'+h(exam.title)+'</h2>'+selectExam+'</div><p>'+h(exam.type)+' · '+exam.max+h(exam.unit)+' 기준</p>'+
    '<div class="feedResultRow feedColumns"><span>과목</span><span>직전</span><span>이번</span><span>변화</span><span></span></div>'+
    exam.rows.map(row=>{
      const before=previousBySubject.get(row.subject),delta=before===undefined?null:fmt(row.score-before)
      const change=delta==null?'·':delta===0?'―':(delta>0?'+':'−')+Math.abs(delta)
      return btn('feedSubject','<strong>'+h(row.subject)+'</strong><span>'+(before??'·')+'</span><b>'+row.score+'</b><span>'+change+'</span>'+ic('arrow',12,1.6),
        'feedResultRow',row.subject,row.subject+' '+row.score+unit+' · 추이 보기')
    }).join('')+'</section>'
}
function examPost(data,exam){
  const {history,subjects,unit,recent,value,change,score}=examComparison(data,exam,feedSubject)
  const caption=feedSubject?feedSubject+(exam.unit==='점'?' 점수':' 정답 수'):subjects.length===1?subjects[0]+(exam.unit==='점'?' 점수':' 정답 수'):subjects.length+'과목 평균'
  const changeText=change==null?exam.max+exam.unit+' 기준':change===0?'직전과 같음':'직전보다 '+Math.abs(change)+unit+' '+(change>0?'상승':'하락')
  const tabs='<div class="feedTabs" role="group" aria-label="피드 보기">'+[['overview',studyView?'점수 추이':'기록 피드'],['subjects','과목별 성적']].map(([key,text])=>
    btn('feedTab','<span>'+text+'</span>','feedTab',key,text,{pressed:feedTab===key})).join('')+'</div>'
  const changeExam=btn('allExams',ic('more',19),'feedIconBtn feedMore','','다른 시험 선택')
  const info=feedPostHeader('성적 기록',exam.type+' · '+short(exam.date),'pen','lilac',changeExam)
  const sheet='<div class="feedSheet"><div class="feedSheetTop"><span>'+h(caption)+'</span><span>최근 '+recent.length+'회</span></div>'+
    '<div class="feedScoreLine"><b class="feedScore">'+value+'<small>'+unit+'</small></b><span class="feedChange">'+(change?ic(change>0?'trend':'drop',13,1.8):'')+h(changeText)+'</span></div>'+
    feedTrend(recent.map(e=>fmt(score(e))),recent.map(e=>titleDate(e.date)),exam.max,unit,caption+' 추이')+'</div>'
  const post='<article class="feedExam">'+info+'<h2 class="feedExamTitle">'+h(exam.title)+'</h2>'+sheet+
    '<div class="feedPostActions">'+btn('feedMistake',ic('camera',17,1.65)+'오답 남기기','feedTextAction')+(studyView?btn('examDetail',ic('rows',16,1.65)+'시험 상세','feedTextAction',exam.id):btn('feedDetails',ic('rows',16,1.65)+'점수 보기','feedTextAction'))+'</div></article>'
  return feedStories(exam)+tabs+(feedTab==='subjects'?feedResults(exam,history,changeExam):post)
}
function feedHome(){
  const data=useDB(),ordered=newest(data.exams),exam=find('exams',examID,data)||ordered[0]
  if(!exam||feedSubject&&!line(exam,feedSubject))feedSubject=''
  const goal=orderedGoals(data).find(g=>!feedSubject||g.subject===feedSubject)
  const nextClass=sortClass(data.lessons).find(l=>l.state==='예정'&&l.date>=today()&&(!feedSubject||l.subject===feedSubject))
  const upcoming=nextClass?'<section class="feedClass"><h2>다음 수업</h2>'+
    btn('editLesson','<span><b>'+h(nextClass.name)+'</b><small>'+h([nextClass.subject,short(nextClass.date),nextClass.time].join(' · '))+'</small></span>'+ic('arrow',12),'feedRecentItem',nextClass.id)+'</section>':''
  const activity=feedActivityPosts(data,feedSubject)
  if(!exam){
    const emptyPrompt=blankBox('첫 기록을 남겨 보세요','성적표, 틀린 문제, 학원 교재 중 하나를 찍어 시작해요.',btn('feedCapture',ic('camera',17)+'기록 추가','feedEmptyAction'))
    return '<div class="feedEmpty"><h1>내 피드</h1>'+((activity||upcoming)?activity+upcoming:emptyPrompt)+'</div>'
  }
  examID=exam.id
  const others=ordered.filter(e=>e.id!==exam.id&&(!feedSubject||line(e,feedSubject))).slice(0,3)
  const recentList=others.length?'<section class="feedRecent"><h2>최근 시험</h2>'+others.map(e=>
    btn('openExam','<span><b>'+h(e.title)+'</b><small>'+h(e.type)+' · '+h(titleDate(e.date))+'</small></span>'+ic('arrow',12,1.5),'feedRecentItem',e.id)).join('')+'</section>':''
  const context=upcoming+recentList
  return '<div class="feedGrid"><div class="feedColumn"><h1 class="sr">내 학습 피드</h1>'+examPost(data,exam)+
    (feedTab==='subjects'?'':activity+(goal?feedGoalPost(data,goal):''))+'</div>'+(context?'<aside class="feedContext" aria-label="관련 학습 기록">'+context+'</aside>':'')+'</div>'
}
let expandedWeeks
function plannerPage(){
  if(!db.profile||planDraft){
    if(!planDraft){planDraft=newDraft(null);planBase=JSON.stringify(null)}
    return setupScreen(planDraft,planStep,Boolean(db.profile))
  }
  const key=db.profile.schoolId+'/'+db.profile.year
  if(guideKey!==key){
    guideKey=key;guideState=null
    if(schools.some(s=>s.id===db.profile.schoolId&&s.type===db.profile.targetType)){
      guideState={loading:true}
      queueMicrotask(()=>refreshGuide(key))
    }
  }
  const screen=planScreen(db.profile,db,guideState,expandedWeeks)
  expandedWeeks=undefined
  return screen
}
function studentSpace(){
  const welcome=page==='home'&&empty(db)
  const labels={home:'오늘',plan:'학습 계획',grades:'성적',academy:'학원',mistakes:'오답'}
  const menu={home:'home',plan:'flag',grades:'chart',academy:'book',mistakes:'notes'}
  const activePage=page==='goals'?'plan':page
  const nav=Object.entries(menu).map(([key,icon])=>btn('page',ic(icon,21,1.65)+'<span>'+labels[key]+'</span>',
    'feedNavLink',key,labels[key],key===activePage?{current:page==='goals'?'location':'page'}:{})).join('')
  const mode=exampleMode?btn('exampleExit','<span class="studioExampleLabel">예시 학생</span><span class="studioSwitchText">내 공간</span><span class="studioShort">예시 종료</span>'+ic('right',12),'studioSwitch','','예시 종료 · 내 공간으로'):''
  const help=welcome?'':btn('tourStart',ic('help',18,1.6),'feedIconBtn','','사용법 보기')
  const capture=btn('feedCapture',ic('camera',18,1.7)+'<span>기록</span>','studioCapture','','사진으로 기록 추가')
  const notebook='<a class="studioPen" aria-label="펜슬 노트" href="./pen/">'+ic('pen',17,1.8)+'<span>펜슬 노트</span></a>'
  const header='<header class="feedHead"><div class="feedHeadInner">'+btn('page',feedWordmark(),'feedBrand','home','Hoon 홈')+
    '<div class="feedHeadTools">'+notebook+mode+help+capture+btn('settings',ic('gear',17,1.65),'feedIconBtn','','설정')+'</div></div></header>'
  let content
  if(welcome)content=studyWelcome()
  else if(page==='home')content=studyHome(db)
  else if(page==='plan')content=plannerPage()+(db.profile&&!planDraft?btn('page',ic('target',16)+'시험 목표 보기','studioGoalsLink','goals'):'')
  else content=({grades,academy,mistakes,goals})[page]()
  if(page==='home') content+='<div class="classroomEntry"><a href="./classroom/">선생님용 학원 상담 도구 '+ic('arrow',13)+'</a></div>'
  const title=welcome?'시작하기':page==='goals'?'시험 목표':labels[page]
  return '<div class="feedShell'+(welcome?' studioWelcomeShell':'')+'">'+header+'<div class="feedBody">'+
    (welcome?'':'<nav class="feedNav" aria-label="주요 메뉴">'+nav+'</nav>')+
    '<main id="main-content" class="feedMain" tabindex="-1" aria-label="'+title+'">'+content+'</main></div></div>'
}
async function refreshGuide(key=guideKey){
  const profile=db.profile
  if(!profile||key!==profile.schoolId+'/'+profile.year||key!==guideKey)return
  const ticket=++guideTicket
  const repaint=()=>{
    const box=$('#school-guide')
    if(box&&key===guideKey&&ticket===guideTicket){
      box.innerHTML=guidePanel(profile,guideState)
      const week=$('#planSchoolAction');if(week)week.innerHTML=weekGuideAction(profile,guideState)
    }
  }
  guideState={loading:true};repaint()
  let result
  try{result=await api('admission',{schoolId:profile.schoolId,year:profile.year})}
  catch(err){result={error:err.message}}
  if(ticket===guideTicket&&key===guideKey){guideState=result;repaint()}
}
function redrawPlanForm(focusName){
  render()
  const form=$('#planForm')
  if(focusName)form?.elements.namedItem(focusName)?.focus?.({preventScroll:true})
  else $('#main-content')?.focus({preventScroll:true})
}
app.addEventListener('input',e=>{
  if(e.target.id==='reviewSearch'){
    reviewQuery=e.target.value
    reviewLimit=reviewPageSize
    $('#reviewList').innerHTML=reviewList()
    return
  }
  if(!planDraft||!e.target.closest('#planForm')||e.target.tagName!=='INPUT')return
  changeDraft(planDraft,e.target.name,e.target.value)
})
app.addEventListener('change',e=>{
  if(!planDraft||!e.target.closest('#planForm')||e.target.tagName!=='SELECT')return
  const name=e.target.name
  changeDraft(planDraft,name,e.target.value)
  if(['targetType','schoolId','majorChoice'].includes(name))redrawPlanForm(name)
})
app.addEventListener('submit',async e=>{
  if(e.target.id!=='planForm'||!planDraft)return
  e.preventDefault()
  if(saving)return
  if(planStep===1){planStep=2;redrawPlanForm();window.scrollTo(0,0);return}
  const button=e.target.querySelector('[type=submit]')
  try{
    if(planBase!==JSON.stringify(db.profile??null))throw Object.assign(Error('다른 탭에서 학습 목표를 변경했어요.'),{conflict:true})
    const profile=sanitizeProfile(planDraft)
    button.disabled=true
    const resetProgress=db.completedWeeks?.length&&JSON.stringify(profile)!==planBase
    if(resetProgress&&!confirm('목표를 바꾸면 주차별 완료 표시와 이전 활동 내용이 초기화돼요. 새 계획을 만들까요?'))return
    await save(d=>{d.profile=profile;if(resetProgress)delete d.completedWeeks},'학습 계획을 저장했어요.',()=>{planDraft=null;planStep=1;guideKey='';page='plan'})
    $('#main-content')?.focus({preventScroll:true});window.scrollTo(0,0)
  }catch(err){
    const error=$('#planError')
    if(error){
      error.textContent=err.message
      if(err.conflict)error.insertAdjacentHTML('beforeend',btn('planReload','최신 목표 다시 열기','planLink'))
    }
  }finally{button.disabled=false}
})
function studentFeed(){
  const menu=pages
  const nav=Object.entries(menu).map(([key,[,icon]])=>btn('page',ic(icon,21,1.6)+'<span>'+feedLabels[key]+'</span>','feedNavLink',key,feedLabels[key],key===page?{current:'page'}:{})).join('')
  const sampleLink=sample?btn('start','예시 피드 <span>· 내 기록 시작</span>','feedSample','','내 기록 시작'):''
  const notebook='<a class="studioPen" aria-label="펜슬 노트" href="./pen/">'+ic('pen',17,1.8)+'<span>펜슬 노트</span></a>'
  const header='<header class="feedHead"><div class="feedHeadInner">'+btn('page',feedWordmark(),'feedBrand','home','Hoon 홈')+'<div class="feedHeadTools">'+notebook+sampleLink+
    btn('feedCapture','<span class="composeIcon">'+ic('plus',13,2)+'</span>','feedIconBtn','','기록 추가')+btn('settings',ic('gear',18,1.65),'feedIconBtn','','내 기록 설정')+'</div></div></header>'
  const content=page==='plan'?plannerPage():page==='home'?feedHome():({grades,academy,mistakes,goals})[page]()
  return '<div class="feedShell">'+header+'<div class="feedBody"><nav class="feedNav" aria-label="주요 메뉴">'+nav+'</nav>'+
    '<main id="main-content" class="feedMain" tabindex="-1" aria-label="'+feedLabels[page]+'">'+content+'</main></div></div>'
}

function render(location=focusLocation(document.activeElement)){
  if(studyView||focusView||feedView){app.innerHTML=studyView?studentSpace():feedView?studentFeed():focusLayout();restoreFocus(location);return}
  const banner=sample?`<div class="sample row"><span>예시 성적</span>${btn('start','내 기록 시작 '+ic('arrow',11,2.6),'row')}</div>`:''
  app.innerHTML=navigation()+`<main class="frame" id="main-content" tabindex="-1" aria-label="${pages[page][0]}">${banner}${({home,grades,goals,academy,mistakes})[page]()}</main>
    <footer class="frame between">${btn('settings',ic('gear',16)+'설정 · 백업','row')}</footer>`
  restoreFocus(location)
}


const pick=(title,list,select)=>modal(title,choices(list,select))
function addExam(){
  pick('성적 입력',[
    ['camera','성적표 사진','사진에서 과목과 점수를 읽고 확인해요.','scan'],
    ['pen','점수 바로 입력','학원 테스트, 내신, 모의고사를 기록해요.','manual'],
    ['notes','엑셀 붙여넣기','PC에서 과목과 점수 두 열을 한 번에 넣어요.','table']
  ],'method')
}
const photoButtons=()=>`<div class="pair photoButtons">
  <label class="primary">${ic('camera',20)}사진 촬영<input class="sr" type="file" data-photo accept="image/*" capture="environment"></label>
  <label class="mutedBtn">${ic('photo',20)}사진 선택<input class="sr" type="file" data-photo accept="image/*"></label></div>`+
  (exampleMode?btn('samplePhoto','예시 사진으로 연습','planLink'):'')
async function compress(file){
  check(file&&file.size<=24000000,'24MB 이하 사진을 골라 주세요.')
  const url=URL.createObjectURL(file)
  try{
    const im=new Image();im.src=url;await im.decode()
    const canvas=document.createElement('canvas'),factor=Math.min(1,2048/Math.max(im.width,im.height))
    canvas.width=Math.round(im.width*factor);canvas.height=Math.round(im.height*factor)
    const context=canvas.getContext('2d');context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height)
    context.drawImage(im,0,0,canvas.width,canvas.height)
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85))
    if(!blob)throw Error('사진을 압축하지 못했어요.')
    return {blob,data:canvas.toDataURL('image/jpeg',.7)}
  }catch{throw Error('사진을 열지 못했어요. JPG 또는 PNG로 다시 시도해 주세요.')}
  finally{URL.revokeObjectURL(url)}
}
const lessonFields={book:'교재',topic:'단원',page:'현재 페이지',total:'전체 페이지',homework:'숙제'}
const suggestionActions={book:'applyBook',topic:'topic',page:'applyPage',total:'applyTotal',homework:'applyHomework'}
function applyLessonValue(name,value){
  const field=formEl(name)
  field.value=value
  field.dispatchEvent(new Event('input',{bubbles:true}))
}
function showLessonSuggestions(text){
  const suggestions=lessonSuggestions(text),buttons=[],filled=[]
  const knownBook=value('book')
  const bookConflict=suggestions.book.length>1||(knownBook&&suggestions.book.length===1&&knownBook!==suggestions.book[0])
  const detectedPage=Number(suggestions.page[0]),detectedTotal=Number(suggestions.total[0])
  const pageLimit=Number(value('total'))||detectedTotal
  const pageConflict=Boolean(pageLimit&&detectedPage>pageLimit||detectedTotal&&Number(value('page'))>detectedTotal||
    detectedTotal&&detectedPage>detectedTotal)
  for(const [key,label] of Object.entries(lessonFields)){
    const input=formEl(key),choices=suggestions[key]
    const checkPage=pageConflict&&(key==='page'||key==='total')
    if(choices.length===1&&!input.value&&!input.dataset.manual&&!bookConflict&&!checkPage){
      input.value=choices[0]
      input.dataset.auto=choices[0]
      filled.push(label)
    }else{
      for(const candidate of choices.filter(v=>v!==input.value)){
        const caption=key==='page'?candidate+'쪽 적용':label+' · '+candidate
        buttons.push(btn(suggestionActions[key],h(caption),'chip link',candidate))
      }
    }
  }
  if(!suggestions.topic.length){
    for(const line of suggestions.lines.slice(0,8))buttons.push(btn('topic',h(line),'chip',line,'단원으로 선택 · '+line))
  }
  $('#ocrChoices').innerHTML=buttons.join('')
  refreshLessonHistory()
  if(bookConflict)return '교재 이름이 달라요. 사진을 확인하고 적용할 항목만 눌러 주세요.'
  if(pageConflict)return '현재 쪽수와 전체 쪽수를 확인해 주세요. 사진에서 읽은 값을 눌러 선택할 수 있어요.'
  if(suggestions.homework.length>1)return '숙제 범위를 사진과 대조하고 맞는 후보를 선택해 주세요.'
  if(filled.length)return filled.join('·')+' 입력 완료. 사진과 확인해 주세요.'
  return buttons.length?'사진에서 읽은 항목을 눌러 적용하세요.':'사진과 입력한 내용을 확인해 주세요.'
}

let photoData='',photoMode='',photoTicket=0
async function loadPhoto(file,{retryImage=null,example=false}={}){
  if(saving)return
  if(example&&!exampleMode)return
  const instance=currentForm,ticket=++photoTicket,active=()=>instance===currentForm&&ticket===photoTicket
  const preview=$('#preview'),submit=$('.submit'),progress=$('#progress')
  if(!preview)return
  const form=$('#form'),raw=formEl('raw'),initialText=raw?.value
  let decoded=retryImage
  function offerRetry(message){
    progress.textContent=message+' '
    const button=document.createElement('button')
    button.type='button';button.className='chip link';button.textContent='같은 사진 다시 읽기'
    button.onclick=()=>{if(active())loadPhoto(null,{retryImage:decoded})}
    progress.append(button)
  }
  const unsolved=$('[data-act=keepProblem]')
  form.scanning=true
  if(unsolved){
    form.pending=null
    submit.textContent='쉽게 설명해 줘'
    unsolved.disabled=true
    const answerButton=$('[data-act=saveProblem]')
    if(answerButton)answerButton.disabled=true
  }
  submit.disabled=true;progress.textContent='기기에서 글자를 읽고 있어요. 처음에는 인식 도구를 내려받습니다…';$('#error').textContent=''
  try{
    if(example){
      progress.textContent='예시 사진을 여는 중이에요…'
      const response=await fetch('./samples/'+photoMode+'.png',{signal:AbortSignal.timeout(10000)})
        .catch(()=>{throw Error('예시 사진을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.')})
      check(response.ok,'예시 사진을 불러오지 못했어요. 다시 눌러 주세요.')
      file=await response.blob()
      if(!active())return
      progress.textContent='기기에서 글자를 읽고 있어요. 처음에는 인식 도구를 내려받습니다…'
    }
    decoded=retryImage||await compress(file)
    const {blob,data}=decoded
    if(!active())return
    // Commit only a decoded image. A broken file must not wipe an existing draft.
    if(unsolved&&!retryImage){
      $('#answer').innerHTML='';unsolved.hidden=false;$('#problemExcerpt').replaceChildren()
      delete form.dataset.excerpt
    }
    if(raw&&!retryImage&&raw.value===initialText&&raw.dataset.recognized===raw.value)raw.value=''
    if(photoMode==='report')showParsed()
    if(photoMode==='lesson'&&!retryImage){
      $('#ocrChoices').innerHTML=''
      for(const key of Object.keys(lessonFields)){
        const field=formEl(key)
        if(field.dataset.auto===field.value)field.value=''
        delete field.dataset.auto
      }
    }
    photoData=data
    preview.innerHTML=`<img src="${data}" alt="선택한 사진">`
    changed=true
    const result=await api('ocr',blob)
    if(!active())return
    const lines=ocrLines(result.words)
    if(!lines.trim()){
      offerRetry('글자를 찾지 못했어요. 가까이 다시 찍거나 직접 입력해도 돼요.')
      return
    }
    if(photoMode==='problem'&&lines.length>raw.maxLength){
      form.dataset.excerpt='yes'
      const canSelect=lines.length<=32000
      progress.textContent=canSelect?'여러 문제가 함께 찍혔을 수 있어요. 아래 글자에서 한 문제의 조건과 질문을 선택하거나 한 문제만 다시 찍어 주세요.':'한 문제의 조건과 질문만 보이게 가까이 다시 찍어 주세요.'
      const excerpt=$('#problemExcerpt')
      excerpt.innerHTML=canSelect?label('사진에서 읽은 전체 글자 · 풀이할 부분 선택','<textarea id="excerptSource" rows="5" readonly>'+h(lines)+'</textarea>')+
        btn('useExcerpt','선택한 글자 사용','mutedBtn'):''
      return
    }
    if(photoMode==='problem'){
      delete form.dataset.excerpt;$('#problemExcerpt').replaceChildren()
    }
    if(photoMode==='report'&&lines.length>raw.maxLength){
      progress.textContent='인식한 내용이 너무 길어요. 한 학생의 시험일·과목·원점수 부분만 가까이 찍거나 표를 붙여넣어 주세요.'
      return
    }
    if(photoMode==='lesson'){
      progress.textContent=showLessonSuggestions(lines)
      return
    }else{
      if(raw.value.trim()){
        progress.textContent='직접 입력한 내용을 유지했어요.'
        if(lines.trim()){
          const use=btn('applyRecognition','인식 결과로 바꾸기','chip link')
          progress.insertAdjacentHTML('beforeend',' '+use)
          progress.querySelector('button').onclick=()=>{
            raw.dataset.recognized=raw.value=lines.slice(0,raw.maxLength)
            raw.dispatchEvent(new Event('input',{bubbles:true}))
            progress.textContent='인식 결과를 적용했어요. 원본과 확인해 주세요.'
          }
        }
        return
      }
      raw.dataset.recognized=raw.value=lines.slice(0,raw.maxLength)
      raw.dispatchEvent(new Event('input',{bubbles:true}))
    }
    progress.textContent='인식한 글자가 원본과 맞는지 확인해 주세요.'
  }catch(e){
    if(active()){
      if(decoded)offerRetry(e.message)
      else{progress.textContent='';fail(e)}
    }
  }
  finally{
    if(active()){
      form.scanning=false
      submit.disabled=false
      if(unsolved)unsolved.disabled=false
      const answerButton=$('[data-act=saveProblem]')
      if(answerButton)answerButton.disabled=false
    }
  }
}
const preview=()=>`<div id="progress" role="status" class="hint"></div><div id="preview"></div>`
const rosterMessage='한 학생의 과목·원점수만 선택해 주세요. 이름과 점수가 나열된 명단은 개인 성적표로 가져올 수 없어요.'
function showParsed(){
  const {results,warnings,roster}=parseScores(formEl('raw').value)
  if(roster){$('#matches').innerHTML=hint(rosterMessage);return}
  $('#matches').innerHTML=`<div class="parsed">${results.length?results.map(r=>`<span>${h(r.subject||'과목 미지정')} ${r.score}${r.max!=null?'/'+r.max:''}</span>`).join(''):'과목과 원점수를 확인해 주세요. 등급과 평균은 제외해요.'}</div>${warnings.length?`<details><summary>제외한 항목 ${warnings.length}개 확인</summary><pre>${h(warnings.join('\n'))}</pre></details>`:''}`
}
function importScores(scan,preferredGoal=null){
  photoData='';photoMode='report'
  modal(scan?'성적표 사진 읽기':'엑셀 붙여넣기',
    (preferredGoal?hint(h(preferredGoal.title)+' 목표의 재시험 성적을 확인해요.'):'')+
    (scan?hint('이름과 학번을 가리고 과목·원점수만 찍어 주세요. 사진은 브라우저에서 읽고 저장하지 않아요.')+photoButtons()+preview():hint('엑셀에서 과목과 점수를 복사하세요. 평균·등급도 있으면 ‘과목’과 ‘원점수’가 있는 제목 줄까지 붙여넣으세요.'))+
    label(scan?'인식한 내용 · 수정 가능':'과목과 점수',area('raw','','국어 90\n수학 91\n영어 88',32000,5))+
    '<div id="matches"></div>'+hint('점수로 읽힌 줄만 다음 단계로 넘어갑니다. 결시와 빈칸은 0점으로 바꾸지 않아요.'),
    '점수 확인하기',()=>{
      const raw=formEl('raw').value
      const {results,warnings,unit,ambiguous,mixed,roster}=parseScores(raw)
      check(!roster,rosterMessage)
      check(!mixed,'정답 수와 점수는 나누어 입력해 주세요.')
      check(results.length,'과목과 점수를 확인하거나 사진을 다시 찍어 주세요.')
      check(results.length<=50,'한 번에 50과목까지 가능해요.')
      check(new Set(results.map(r=>r.max??100)).size===1,'만점이 다른 과목은 나눠서 기록해 주세요.')
      const details=reportDetails(raw),base=preferredGoal&&find('exams',preferredGoal.base,db)
      const type=details.type||base?.type||(unit==='문제'?'학원 시험':'학교 내신')
      const date=details.reviewDate?'':details.dates[0]||today()
      examForm({type,date,title:details.title,reportDates:details,max:results[0].max??100,unit,rows:results,ambiguous},scan?photoData:'',warnings.length,preferredGoal)
    })
}
function rowForm(row={},open=false){
  const reason=row.reason||''
  return `<div class="rowForm"><div class="entryline">
    ${label('과목',input('sub',row.subject??'','과목 선택','text','list="subjects" maxlength="24" required'))}
    ${label('받은 점수',number('score',row.score??'','예) 90',true))}
    ${btn('dropRow',ic('close',17),'circle','','이 과목 삭제')}</div>
    <details ${open||reason||row.note?'open':''}><summary>오답 이유·메모 <small>선택</small></summary>
    <input type="hidden" name="reason" value="${h(reason)}">${reasonPills(reason)}
    ${field('한 줄 메모','note',row.note||'','필요할 때만 남겨요.','maxlength=600')}</details></div>`
}
const dataList=()=>`<datalist id="subjects">${[...new Set([...subjects,...db.exams.flatMap(e=>e.rows.map(r=>r.subject)),...db.lessons.map(l=>l.subject)])].map(s=>`<option value="${h(s)}"></option>`).join('')}</datalist>`
function subPicker(name,v){return label('과목',select(name,[...new Set([...(v?[v]:[]),...subjects,...db.lessons.map(l=>l.subject)])],v||'수학'))}

function fieldError(field,message){
  return Object.assign(Error(message),{field})
}
function examNumber(field,label,limit,whole){
  let amount
  try{amount=num(field.value.trim())}
  catch{throw fieldError(field,label+'에 0 이상의 숫자를 입력해 주세요. 소수 둘째 자리까지 쓸 수 있어요.')}
  if(amount>limit)throw fieldError(field,label+'에 '+limit+' 이하의 값을 입력해 주세요.')
  if(whole&&!Number.isInteger(amount))throw fieldError(field,label+'에 정수를 입력해 주세요.')
  return amount
}

function reportDateNote(details){
  if(!details)return ''
  if(!details.reviewDate)return hint(details.dates.length?'시험일 표기를 읽었어요. 원본과 날짜를 확인해 주세요.':'시험일 표기를 찾지 못해 오늘 날짜를 넣었어요. 지난 시험이면 날짜를 바꿔 주세요.')
  return hint('시험 날짜를 하나로 확인할 수 없어요. 원본을 보고 날짜를 선택하거나 직접 입력해 주세요.')+
    (details.dates.length?'<div class="row actions">'+details.dates.map(d=>btn('applyExamDate',d,'chip link',d)).join('')+'</div>':'')
}
function examForm(proto={},photo='',warnings=0,linkGoal=null){
  const formID=proto.id||id(),editing=!!proto.id,rows=proto.rows||[{subject:db.exams.at(-1)?.rows[0].subject||'수학'}]
  const type=proto.type||'학원 시험',title=proto.title||''
  const placeholders={'학원 시험':'단원평가','학교 내신':'기말고사','모의고사':'모의고사','개인 연습':'복습 테스트'}
  modal(editing?'성적 수정':linkGoal?'다시 확인한 결과':'성적 입력',
    (photo?`<div id="preview"><img src="${photo}" alt="성적표 확인용 사진"></div>`:'')+
    (warnings?hint('제외한 항목 '+warnings+'개가 있어요. 빠진 과목을 확인해 주세요.'):'')+
    `<div class="pair">${label('시험 종류',select('type',types,type))}${dateField('시험 날짜','date',proto.date??today())}</div>`+reportDateNote(proto.reportDates)+
    field('시험 이름','title',title,placeholders[type],'maxlength=80 list="examnames"')+
    `<datalist id="examnames">${[...new Set(['중간고사','기말고사','단원평가','단어 시험','주간 테스트',...db.exams.map(e=>e.title)])].map(t=>`<option value="${h(t)}"></option>`).join('')}</datalist>
    <div class="pair">${label('기록 방식',proto.ambiguous?'<select name="unit" required><option value="">단위 선택</option><option value="점">점수</option><option value="문제">정답 수</option></select>':select('unit',['점','문제'],proto.unit||'점'))}${label('<span id="maxLabel">만점</span>',number('max',proto.max??100,'100',true))}</div>${dataList()}<div id="rows">${rows.map(r=>rowForm(r,rows.length===1)).join('')}</div>`+
    btn('addRow',ic('plus',16)+'과목 추가','mutedBtn')+
    (!editing&&db.goals.some(g=>!g.result)?'<div id="goalMatches" hidden></div>':'')+
    (photo?'<label class="consent"><input type="checkbox" required>원본과 시험 날짜·과목·점수·만점을 대조했어요.</label>':'')+
    (editing?btn('delExam','시험 기록 삭제','deleteBtn',proto.id):''),
    editing?'수정 저장':'성적 저장',async f=>{
      const whole=f.unit==='문제',maxField=formEl('max'),maxLabel=whole?'전체 문제 수':'만점'
      const max=examNumber(maxField,maxLabel,10000,whole)
      if(!max)throw fieldError(maxField,maxLabel+'은 0보다 커야 해요.')
      const used=new Set()
      const entries=$$('.rowForm').map(row=>{
        const input=$('[name=sub]',row),name=input.value.trim()
        if(!name)throw fieldError(input,'과목 이름을 입력해 주세요.')
        if(used.has(name))throw fieldError(input,name+' 점수가 두 번 들어갔어요. 과목 이름을 확인해 주세요.')
        used.add(name)
        const score=examNumber($('[name=score]',row),name+(whole?' 정답 수':' 점수'),max,whole)
        return {subject:name,score,note:$('[name=note]',row).value.trim(),reason:$('[name=reason]',row).value}
      })
      const exam={id:formID,unit:f.unit,date:f.date,title:f.title.trim()||placeholders[f.type],type:f.type,max,rows:entries}
      const repeat=db.exams.find(x=>x.id!==exam.id&&x.date===exam.date&&x.title===exam.title&&x.type===exam.type&&entries.some(r=>line(x,r.subject)))
      if(repeat&&!confirm('같은 날 같은 시험의 과목이 이미 있어요. 별도 시험으로 추가할까요?'))return
      const links=$$('#goalMatches input:checked').map(control=>control.value)
      await save(d=>{
        upsert(d,'exams',exam)
        for(const key of links)find('goals',key,d).result=exam.id
      },links.length?'목표 '+links.length+'개에 결과를 연결했어요.':'성적을 저장했어요.',()=>{
        examID=exam.id;subject=entries[0].subject;page=links.length?'goals':'home';window.scrollTo(0,0)
      })
    })
  formEl('type').onchange=()=>formEl('title').placeholder=placeholders[value('type')]
  if(proto.ambiguous||editing||proto.rows)formEl('max').dataset.preserve='yes'
  formEl('max').oninput=()=>formEl('max').dataset.preserve='yes'
  if($('#goalMatches'))bindGoalChoices(linkGoal)
  updateUnit()
  if(photo||proto.rows&&!editing)changed=true
}
function bindGoalChoices(preferred){
  const form=$('#form'),box=$('#goalMatches')
  const exams=new Map(db.exams.map(e=>[e.id,e]))
  const pending=orderedGoals(db).filter(g=>!g.result)
  let previousKeys=null,preselect=preferred?.id
  function refreshChoices(){
    const criteria={type:value('type'),max:Number(value('max')),unit:value('unit')}
    const date=value('date'),subjects=new Set($$('.rowForm [name=sub]').map(el=>el.value.trim()))
    const matches=pending.filter(g=>{
      const base=exams.get(g.base)
      return subjects.has(g.subject)&&date>=base.date&&compare(base,criteria)
    })
    const keys=matches.map(g=>g.id).join(',')
    if(keys===previousKeys)return
    previousKeys=keys
    const checked=new Set($$('input:checked',box).map(el=>el.value))
    if(preselect&&matches.some(g=>g.id===preselect)){checked.add(preselect);preselect=null}
    const outside=preferred&&!matches.some(g=>g.id===preferred.id)
    box.hidden=!matches.length&&!outside
    box.innerHTML=(outside?hint(h(preferred.title)+' 목표와 시험 종류·날짜·과목·만점·단위가 맞는지 확인해 주세요. 이 목표에는 연결되지 않아요.'):'')+
      (matches.length?'<fieldset class="goalChoices"><legend>함께 확인할 목표</legend>'+hint('범위와 난이도가 비슷한 목표만 선택하세요. 선택 없이 성적만 저장할 수 있어요.')+
      matches.map(g=>{
        const base=exams.get(g.base),unit=base.unit==='점'?'점':'개'
        return '<label class="consent"><input type="checkbox" name="goalLink" value="'+h(g.id)+'" '+(checked.has(g.id)?'checked':'')+'><span>'+h(g.title)+
          '<small>'+h(g.subject+' · '+base.title+' · '+base.date+' · '+line(base,g.subject).score+unit+' → '+g.target+unit)+'</small></span></label>'
      }).join('')+'</fieldset>':'')
  }
  form.refreshGoalChoices=refreshChoices
  form.addEventListener('input',e=>{if(['sub','type','max','unit','date'].includes(e.target.name))refreshChoices()})
}
function updateUnit(){
  const q=value('unit')==='문제'
  $('#maxLabel').textContent=q?'전체 문제 수':'만점'
  const rows=$$('.rowForm')
  rows.forEach((r,index)=>{
    $('.entryline .field:nth-child(2)>span',r).textContent=q?'맞힌 개수':'받은 점수'
    $('[name=score]',r).placeholder=q?'예) 7':'예) 90'
    const remove=$('[data-act=dropRow]',r)
    remove.hidden=rows.length===1
    labelRemoveRow(r,index)
  })
  $('#form').refreshGoalChoices?.()
}
function labelRemoveRow(row,index){
  const name=$('[name=sub]',row).value.trim()||String((index??$$('.rowForm').indexOf(row))+1)+'번째'
  const button=$('[data-act=dropRow]',row)
  const label=name+' 과목 삭제'
  button.setAttribute('aria-label',label);button.title=label
}
function examDetail(key){
  const e=find('exams',key)
  modal(e.title,`<p class="hint">${e.date} · ${h(e.type)}</p>${e.rows.map(r=>`<div class="detailLine"><div class="between"><h3>${h(r.subject)}</h3><b>${r.score} / ${e.max}${e.unit}</b></div>${r.reason||r.note?hint(h([r.reason,r.note].filter(Boolean).join(' · '))):''}</div>`).join('')}
    <div class="pair">${btn('openExam','그래프 보기','mutedBtn',key)}${btn('editExam','수정하기','mutedBtn',key)}</div>`+
    primary('newGoal','이 시험으로 목표 설정','target',key))
}
const defaultGoalTitle=(subject,target,unit)=>subject+' '+target+(unit==='점'?'점 받기':'개 맞히기')
function goalForm(examId='',old){
  if(!db.exams.length)return addExam()
  const formID=old?.id||id(),exams=newest(db.exams)
  const e=find('exams',old?.base||examId,db)||exams[0]
  const lockBase=Boolean(old?.result)
  const customTitle=old&&old.title!==defaultGoalTitle(old.subject,old.target,e.unit)?old.title:''
  modal(old?'목표 수정':'목표 추가',
    (lockBase?hint('확인 결과가 연결되어 있어요. 기준 시험이나 과목을 바꾸려면 목표 보기에서 결과 연결을 먼저 해제하세요.'):'')+
    label('기준 시험',`<select name="base">${exams.map(a=>`<option value="${a.id}" ${a.id===e.id?'selected':''}>${h(a.title)} · ${titleDate(a.date)} · ${h(a.type)}</option>`).join('')}</select>`)+
    label('과목','<select name="subject"></select>')+'<div class="hint" id="baseScore"></div>'+
    `<div class="pair">${label('목표 점수 또는 개수',number('target',old?.target??'','목표',true))}${dateField('다시 확인할 날','due',old?.due||'')}</div>`+
    field('목표 제목 · 선택','title',customTitle,'빈칸이면 과목과 점수로 만들어요.')+
    (old?btn('delGoal','목표 삭제','deleteBtn',old.id):''),'목표 저장',f=>{
      const a=find('exams',lockBase?old.base:f.base,db),chosenSubject=lockBase?old.subject:f.subject
      const target=examNumber(formEl('target'),'목표',a.max,a.unit==='문제')
      const goal={id:formID,title:f.title.trim()||defaultGoalTitle(chosenSubject,target,a.unit),subject:chosenSubject,base:a.id,due:f.due,target,result:old?.result||null}
      return save(d=>upsert(d,'goals',goal),'목표를 저장했어요.',()=>page='goals')
    })
  function suggestTitle(){
    const base=find('exams',value('base'),db),target=value('target')
    formEl('title').placeholder=target?defaultGoalTitle(value('subject'),target,base.unit):'빈칸이면 과목과 점수로 만들어요.'
  }
  function fill(){
    const a=find('exams',value('base'),db)
    suggestTitle()
    $('#baseScore').textContent='지난 결과 '+line(a,value('subject')).score+' / '+a.max+a.unit
    const due=formEl('due')
    formEl('target').placeholder=String(a.max);due.min=a.date
    if(!old&&!due.dataset.manual){
      const suggested=plus(a.date>today()?a.date:today(),7)
      due.value=suggested>due.max?due.max:suggested
    }
  }
  function pickSubject(){
    const a=find('exams',value('base'),db)
    formEl('subject').innerHTML=opts(a.rows.map(r=>r.subject),old?.subject||subject);fill()
  }
  formEl('target').oninput=suggestTitle
  formEl('due').oninput=()=>formEl('due').dataset.manual='yes'
  formEl('base').disabled=formEl('subject').disabled=lockBase
  formEl('base').onchange=pickSubject;formEl('subject').onchange=fill;pickSubject()
}
function goalDetail(key){
  const g=find('goals',key),base=find('exams',g.base),r=line(base,g.subject),res=find('exams',g.result),all=newest(db.exams).filter(e=>e.id!==base.id&&e.date>=base.date&&compare(e,base)&&line(e,g.subject))
  modal(g.title,`<div class="detailLine"><h3>${h(base.title)} · ${h(g.subject)}</h3>${hint(base.date+' · '+base.type)}<p>지난 결과 ${r.score} / ${base.max}${base.unit} → 목표 ${g.target}${base.unit==='점'?'점':'개'}</p>
    ${r.reason||r.note?hint('내 기록 · '+h([r.reason,r.note].filter(Boolean).join(' · '))):''}</div>`+
    (res?`<h3>확인 결과 · ${line(res,g.subject).score} / ${res.max}${res.unit}</h3>${hint(res.date+' · '+h(res.title))}${btn('unlink','결과 연결 해제','mutedBtn',g.id)}`:
    hint(g.due+'에 비슷한 범위와 난이도의 시험으로 확인해요.')+primary('resultPhoto','성적표 사진으로 기록','camera',key)+btn('result','점수 바로 입력','mutedBtn',key)+
    (all.length?'<h3>이미 기록한 시험 연결</h3>'+choices(all.map(e=>['list',e.title,e.date+' · '+line(e,g.subject).score+'/'+e.max,e.id]),'link'):''))
    +btn('editGoal','목표 수정 · 삭제','mutedBtn',key))
  $('#form').dataset.goal=key
}

function courseKey(l){return JSON.stringify([l.subject,l.name])}
function hasProgress(l){return l.state!=='예정'&&l.state!=='결석'&&Boolean(l.page||l.topic||l.book)}
function latestProgress(records){
  const recent=records[0]
  if(!recent||recent.page||recent.topic)return recent
  for(const older of records.slice(1)){
    if(older.book&&older.book!==recent.book)break
    if(older.book===recent.book&&(older.page||older.topic))return older
  }
  return recent
}
function priorProgress(target){
  const before=target.date+'T'+target.time
  const candidates=sortClass(db.lessons.filter(l=>l.id!==target.id&&courseKey(l)===courseKey(target)&&
    l.date+'T'+l.time<before&&hasProgress(l))).reverse()
  return latestProgress(candidates)
}
function courseChoices(){
  const sorted=sortClass(db.lessons)
  const ordered=[...sorted.filter(l=>l.date<=today()).reverse(),...sorted.filter(l=>l.date>today())]
  const unique=new Map()
  for(const l of ordered)if(!unique.has(courseKey(l)))unique.set(courseKey(l),l)
  return [...unique.values()].slice(0,4)
}
function rememberCourseValue(name,value){
  const input=formEl(name)
  input.value=String(value)
  input.dataset.courseValue=String(value)
  delete input.dataset.auto
}
function forgetCourseValues(names){
  for(const name of names){
    const input=formEl(name)
    if(input.dataset.courseValue===input.value)input.value=name==='time'?'17:00':''
    delete input.dataset.courseValue
  }
}
function useBook(source){
  if(!source?.book)return
  const book=formEl('book'),total=formEl('total')
  if(book.value&&book.value!==source.book)return
  if(!book.value)rememberCourseValue('book',source.book)
  if(source.total&&!total.value)rememberCourseValue('total',source.total)
}
function refreshLessonHistory(){
  const box=$('#lessonHistory')
  if(!box)return
  const prior=priorProgress({id:box.dataset.lesson,name:value('name'),subject:value('subject'),date:value('date'),time:value('time')})
  if(!prior){box.replaceChildren();return}
  const text=['지난 진도',short(prior.date),prior.book,prior.topic,prior.page?prior.page+'쪽':''].filter(Boolean).join(' · ')
  const currentBook=value('book')
  const canUse=prior.book&&(!currentBook||currentBook===prior.book&&prior.total&&!value('total'))
  box.innerHTML=hint(h(text))+(canUse?btn('usePriorBook','지난 교재 사용','chip link',prior.id):'')
}
function chooseCourse(key){
  const source=find('lessons',key,db)
  if(!source)return
  forgetCourseValues(['book','total','time'])
  formEl('subject').value=source.subject
  rememberCourseValue('name',source.name);rememberCourseValue('time',source.time)
  const previous=priorProgress({id:'',name:source.name,subject:source.subject,date:value('date'),time:value('time')})
  useBook(source.book?source:previous)
  changed=true;refreshLessonHistory()
}


let classFilter='전체',lessonMode=''
function lessonTile(l){
  const complete=l.state!=='예정',range=l.page?l.page+(l.total?' / '+l.total:'')+'쪽':''
  return `<section class="card lesson"><div class="between"><div class="row lessonName">${groupIcon(l.subject)}<div><small>${l.date===today()?'오늘':titleDate(l.date)} · ${l.time} · ${h(l.subject)}</small><h3>${h(l.name)}</h3></div></div>
  ${btn('editLesson',complete?ic('pen',16)+'수정':'진도 체크','mutedBtn',l.id)}</div>
  ${l.topic||l.book||range?`<div class="between progressLine"><p>${h([l.book,l.topic].filter(Boolean).join(' · '))}</p><strong>${range}</strong></div>`:''}
  ${l.total&&l.page?`<div class="bookbar"><i style="width:${100*l.page/l.total}%"></i></div>`:''}
  <div class="row tags">${['이해했어요','복습 필요','결석'].map(t=>btn('classStatus',t,'chip '+(t===l.state?'picked':''),l.id,'',{pressed:t===l.state})).join('')}${btn('lessonTest','+ 시험','chip link',l.id)}</div>
  ${l.homework?btn('homework',ic(l.done?'check':'notes',18)+'숙제 · '+h(l.homework),'row hw '+(l.done?'complete':''),l.id,'',{pressed:l.done}):''}</section>`
}
function academy(){
  const groups=['전체',...new Set(db.lessons.map(x=>x.subject))]
  if(!groups.includes(classFilter))classFilter='전체'
  const selected=sortClass(db.lessons.filter(l=>classFilter==='전체'||l.subject===classFilter))
  const upcoming=selected.filter(l=>l.state==='예정'&&l.date>=today())
  const past=selected.filter(l=>l.state!=='예정'||l.date<today()).reverse()
  if(!lessonMode)lessonMode=past.length?'진도':'예정'
  const review=[...past,...upcoming].filter(l=>l.state==='복습 필요'||Boolean(l.homework&&!l.done))
  const displayed=lessonMode==='예정'?upcoming:lessonMode==='복습'?review:past
  const courseHistory=new Map()
  for(const l of past.filter(hasProgress)){
    const k=courseKey(l)
    if(!courseHistory.has(k))courseHistory.set(k,[])
    courseHistory.get(k).push(l)
  }
  const recentProgress=[...courseHistory.values()].map(latestProgress)
  return subhead('학원 수업',primary('newLesson','수업 추가'))+
    `<div class="row toolstrip">${btn('calendar',ic('cal',18)+'일정 가져오기','mutedBtn')}${btn('exportICS',ic('upload',18)+'일정 내보내기','mutedBtn')}</div>`+
    (!db.lessons.length?blankBox('수업이 어디까지 나갔나요?','매주 반복을 선택하면 수업 후 진도만 체크하면 돼요.',primary('newLesson','첫 수업 등록','book')):
    `<div class="row tags">${groups.map(g=>btn('classFilter',h(g),'chip '+(classFilter===g?'picked':''),g,'',{pressed:classFilter===g})).join('')}</div>
    ${recentProgress.length?`<div class="overviewGrid">${recentProgress.map(l=>btn('editLesson',`<small>${h(l.name)} · 최근 진도</small><h3>${h(l.topic||l.book||l.subject)}</h3><p>${h(l.state)}${l.page?' · '+l.page+'쪽':''}${l.total?(l.page?' / ':' · 전체 ')+l.total+'쪽':''}</p>`,'card brief',l.id)).join('')}</div>`:''}
    <div class="row subtabs">${['진도','예정','복습'].map(t=>btn('lessonMode',(t==='복습'?'복습·숙제 '+review.length:t==='예정'?'예정 '+upcoming.length:t),'tab '+(lessonMode===t?'on':''),t,'',{pressed:lessonMode===t})).join('')}</div>
    <div class="lessonGrid">${displayed.length?displayed.map(lessonTile).join(''):hint(lessonMode==='복습'?'지금 남은 숙제나 복습할 수업이 없어요.':'해당하는 수업이 없어요.')}</div>`)
}
function lessonForm(key){
  const current=find('lessons',key,db),l=current||lesson()
  const recent=current?[]:courseChoices()
  const occurrenceIDs=[l.id]
  photoMode='lesson';photoData=''
  modal(current?'수업 진도 체크':'학원 수업 등록',
    (recent.length?`<div class="row tags courseChoices" role="group" aria-label="최근 수업"><small>최근 수업</small>${recent.map(item=>btn('chooseCourse',h(item.name),'chip',item.id,'최근 수업 · '+item.subject+' · '+item.name)).join('')}</div>`:'')+
    `<div class="pair">${subPicker('subject',l.subject)}${field('수업명','name',l.name,'예) 수학 심화','maxlength=150 list="classNames"')}</div>
     <datalist id="classNames">${[...new Set(db.lessons.map(s=>s.name))].map(n=>`<option value="${h(n)}"></option>`).join('')}</datalist>
     <div class="pair">${dateField('수업일','date',l.date)}${label('시작 시간',input('time',l.time,'','time','required'))}</div>`+
    (current?'':label('매주 같은 요일에 반복',select('repeat',['이번만','4주','8주','12주','16주'],'이번만')))+
    `<details ${current?'open':''} id="lessonExtra"><summary>교재·진도·숙제 기록</summary><div id="lessonHistory" data-lesson="${h(l.id)}"></div>
    ${hint('학원 안내문이나 교재를 찍으면 진도·숙제 등 읽힌 항목을 채워요. 저장 전에 사진과 대조해 주세요.')}
    ${photoButtons()}${preview()}<div class="tags row" id="ocrChoices"></div>
    ${field('교재','book',l.book,'교재 이름','maxlength=90')}
    ${field('배운 단원','topic',l.topic,'예) 이차함수의 그래프','maxlength=160')}
    <div class="pair">${label('현재 페이지',number('page',l.page||'','쪽'))}${label('전체 페이지',number('total',l.total||'','선택'))}</div>
    ${field('숙제','homework',l.homework,'예) 50~54쪽','maxlength=240')}</details>`+
    label('수업 상태',select('state',['예정','이해했어요','복습 필요','결석'],l.state))+
    (current?btn('delLesson','수업 삭제','deleteBtn',l.id):''),'수업 저장',f=>{
      const n=parseInt(f.repeat)||1, page=f.page?num(f.page):0,total=f.total?num(f.total):0
      const state=f.state==='예정'&&(page||f.topic)&&f.date<=today()?'복습 필요':f.state
      if(f.state==='예정'&&state!=='예정'){formEl('state').focus();throw Error('진도를 기록했다면 수업 상태에서 이해도를 골라 주세요.')}
      const name=f.name.trim()||f.subject+' 수업'
      const list=Array.from({length:n},(_,i)=>({...l,id:occurrenceIDs[i]??(occurrenceIDs[i]=id()),date:plus(f.date,i*7),name,subject:f.subject,time:f.time,book:f.book,total,page:i?0:page,topic:i?'':f.topic,state:i?'예정':state,homework:i?'':f.homework,done:i||f.homework!==l.homework?false:l.done}))
      const keep=list.filter(a=>!db.lessons.some(b=>a.id!==b.id&&a.date===b.date&&a.time===b.time&&a.name===b.name&&a.subject===b.subject))
      check(keep.length===list.length,'겹치는 수업이 있어요. 시간이나 반복 횟수를 확인해 주세요.')
      return save(d=>list.forEach(a=>upsert(d,'lessons',a)),n+'회 수업을 저장했어요.',()=>{lessonMode=state==='예정'&&f.date>=today()?'예정':'진도';pageToAcademy()})
    })
  if(current)$('#lessonExtra').open=true
  for(const name of ['subject','name','date','time','book','total']){
    const input=formEl(name)
    input.addEventListener('input',()=>{
      delete input.dataset.courseValue
      if(name==='name'||name==='subject')forgetCourseValues(name==='subject'?['name','book','total','time']:['book','total','time'])
      if(name==='book')forgetCourseValues(['total'])
      refreshLessonHistory()
    })
  }
  refreshLessonHistory()
  formEl('state').onchange=()=>{if(value('state')!=='예정')$('#lessonExtra').open=true}
}
function pageToAcademy(){page='academy';classFilter='전체'}
function pickSchedule(events,unhandled=[],cancelled=[]){
  const {choices,duplicates,review}=planSchedule(db.lessons,events,cancelled)
  const notes=[...review,...unhandled]
  const stamp=l=>l.date+' '+l.time
  const rows=choices.map(({kind,record,original},i)=>{
    let detail=stamp(record)
    if(kind==='update')detail='일정 변경 · '+original.name+' '+stamp(original)+' → '+stamp(record)
    if(kind==='cancel')detail='휴강 · 선택하면 예정 목록에서 삭제 · '+stamp(record)
    return `<label class="consent"><input type="checkbox" name="ic" value="${i}" data-kind="${kind}"><span>${h(record.name)}<small>${h(detail)}</small></span></label>`
  })
  const count=kind=>choices.filter(c=>c.kind===kind).length
  modal('가져올 수업 선택',hint('추가 '+count('add')+'개 · 변경 '+count('update')+'개 · 휴강 '+count('cancel')+'개 · 중복 제외 '+duplicates+'개')+
    (notes.length?`<details><summary>직접 확인할 일정 ${notes.length}개</summary><ul>${notes.map(n=>'<li>'+h(n)+'</li>').join('')}</ul></details>`:'')+
    (choices.length?`<input type="search" name="query" placeholder="수업명으로 찾기" aria-label="수업명으로 찾기">${choices.some(c=>c.kind!=='cancel')?btn('allICS','보이는 추가·변경 수업 모두 선택','mutedBtn'):''}
    <div class="schedulePicker">${rows.join('')}</div><p class="hint" role="status" id="scheduleCount">선택 0개</p>`:hint('가져올 수업이 없어요.')),
    choices.length?'선택한 일정 반영':'',()=>{
      const selected=$$('[name=ic]:checked').map(x=>choices[Number(x.value)])
      check(selected.length,'반영할 일정을 한 개 이상 선택해 주세요.')
      const remove=new Set(selected.filter(c=>c.kind==='cancel').map(c=>c.original.id))
      if(remove.size&&!confirm('선택한 휴강 수업 '+remove.size+'개를 예정 목록에서 삭제할까요?'))return
      return save(d=>{
        d.lessons=d.lessons.filter(l=>!remove.has(l.id))
        for(const c of selected)if(c.kind!=='cancel')upsert(d,'lessons',c.record)
      },selected.length+'개 일정을 반영했어요.',()=>{lessonMode='예정';pageToAcademy()})
    })
  if(choices.length){
    formEl('query').oninput=()=>$$('.schedulePicker label').forEach(x=>x.hidden=!x.textContent.includes(value('query')))
    $('.schedulePicker').onchange=()=>$('#scheduleCount').textContent='선택 '+$$('[name=ic]:checked').length+'개'
  }
}

function calendarModal(){
  modal('캘린더 일정 가져오기',hint('Apple·Google 캘린더에서 내보낸 .ics 파일을 읽어요. 오늘부터 13주 동안 추가할 수업만 선택하세요. 한국 시각과 UTC 기준, 매일·매주 반복을 지원해요.')+
    '<label class="mutedBtn">.ics 파일 선택<input class="sr" type="file" id="ics" accept=".ics,text/calendar"></label><div id="icalList"></div>')
  $('#ics').onchange=async e=>{
    try{
      const instance=currentForm,file=e.target.files[0];if(!file)return
      check(file.size<=3000000,'3MB 이내의 일정 파일을 선택해 주세요.')
      const text=await file.text()
      if(instance!==currentForm)return
      const {events,unhandled,cancelled}=readCalendar(text)
      pickSchedule(events,unhandled,cancelled)
    }catch(err){fail(err)}
  }
}
async function showPenProblems() {
  const list = document.getElementById('student-pen-list')
  if (!list) return
  try {
    const { listProblems } = await import('./pen/notebook.mjs')
    const problems = await listProblems()
    if (!list.isConnected || !problems.length) return
    list.replaceChildren(...problems.map(({id,title}) => {
      const link = document.createElement('a')
      link.href = './pen/#problem=' + encodeURIComponent(id)
      link.textContent = title || '이름 없는 문제'
      return link
    }))
  } catch {
    list.textContent = '저장한 펜 문제 목록을 불러오지 못했어요.'
  }
}
function resetReview(){
  reviewQuery='';reviewScope='all';reviewLimit=reviewPageSize
}
function reviewList(){
  const words=reviewQuery.trim().normalize().toLowerCase().split(/\s+/)
  const matches=newest(db.mistakes.filter(m=>{
    if(reviewScope!=='all'&&m.done!==(reviewScope==='done'))return false
    if(!words[0])return true
    const text=[m.subject,m.text,m.date,titleDate(m.date),m.source].join(' ').normalize().toLowerCase()
    return words.every(word=>text.includes(word))
  }))
  const visible=matches.slice(0,reviewLimit)
  const status='<p role="status" class="reviewCount">'+matches.length+'문제 중 '+visible.length+'문제 표시</p>'
  if(!matches.length)return status+blankBox('해당하는 문제가 없어요','다른 단어나 과목을 검색해 보세요.',btn('clearReview','검색과 필터 초기화','mutedBtn'))
  const cards=visible.map(m=>btn('problem',`${m.photo?`<img src="${m.photo}" alt="오답 사진" loading="lazy">`:''}
    <small>${h(m.subject)} · ${titleDate(m.date)} · ${m.done?'복습 완료':'다시 풀기'}</small>
    <h3>${h(m.text.slice(0,85)||'사진 문제')}</h3><p>${h(m.source||'풀이 전')}</p>`,'card brief mistake',m.id)).join('')
  const more=matches.length-visible.length
  return status+'<div class="overviewGrid">'+cards+'</div>'+(more?btn('moreReview',Math.min(more,reviewPageSize)+'문제 더 보기','mutedBtn reviewMore'):'')
}
function reviewBrowser(){
  const scopes=[['all','전체'],['todo','다시 풀기'],['done','복습 완료']]
  const done=db.mistakes.filter(m=>m.done).length
  const counts={all:db.mistakes.length,todo:db.mistakes.length-done,done}
  return '<div class="reviewTools"><input type="search" id="reviewSearch" aria-label="오답 검색" placeholder="과목, 문제, 날짜 검색" maxlength="160" value="'+h(reviewQuery)+'">'+
    '<div role="group" aria-label="복습 상태">'+scopes.map(([key,name])=>btn('reviewScope',name+' '+counts[key],'reviewFilter',key,'',{pressed:key===reviewScope})).join('')+
    '</div></div><div id="reviewList">'+reviewList()+'</div>'
}
function mistakes(){
  let pens=''
  if (!exampleMode && !sample) {
    pens='<section class="savedPens"><h3>펜슬로 푼 문제</h3><div id="student-pen-list"></div><a href="./pen/">펜슬 노트 열기</a></section>'
    queueMicrotask(showPenProblems)
  }
  return subhead('오답 노트',primary('newProblem','문제 촬영','camera'))+
    (db.mistakes.length?reviewBrowser():
    blankBox('막힌 문제를 찍어 보세요','문제 한 개를 크게 찍고 읽힌 수식을 확인하면 풀이를 볼 수 있어요.',primary('newProblem','사진 또는 문제 입력','camera')))+
    hint('확인한 식으로 규칙 기반 풀이를 제공해요. 인식한 숫자와 부호를 먼저 대조해 주세요.')+pens
}
function problemForm(old=null,initialSubject='수학'){
  photoMode='problem';photoData=old?.photo||''
  modal('문제 풀이',hint('이름을 가리고 한 문제만 찍어 주세요. 사진은 저장을 선택할 때만 이 브라우저에 남습니다.')+photoButtons()+preview()+'<div id="problemExcerpt"></div>'+
    subPicker('subject',old?.subject||initialSubject)+label('문제 · 인식한 글자와 수식을 확인해 주세요',area('raw',old?.text||'','문제를 입력해도 돼요. 예) 2x + 3 = 11',3000,4))+
    '<label class="consent"><input type="checkbox" name="keep" checked>오답 노트에 저장할 때 사진도 포함</label>'+
    '<div id="answer"></div>'+btn('keepProblem','풀이 없이 오답 노트에 저장','mutedBtn'),'쉽게 설명해 줘',async f=>{
      const n=currentForm,ticket=photoTicket,text=f.raw.trim()
      const textOnly=$('#form').dataset.excerpt==='yes'
      check(!textOnly||text,'원본에서 한 문제의 조건과 질문을 선택하거나 한 문제만 다시 찍어 주세요.')
      check(text||photoData,'문제를 찍거나 입력해 주세요.')
      $('#progress').textContent='확인한 식을 계산하고 있어요…'
      $('.submit').textContent='풀이 준비 중…'
      try{
        const response=await api('explain',{text,photo:textOnly?'':photoData.split(',')[1]||''})
        if(n!==currentForm||ticket!==photoTicket)return
        check(value('raw')===text,'입력 내용이 바뀌었어요. 다시 요청해 주세요.')
        showProblemAnswer(text,response.explanation,response.source)
        $('#answer').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
      }finally{if(n===currentForm&&ticket===photoTicket){$('#progress').textContent='';$('.submit').textContent='다시 설명해 줘'}}
    })
  $('#form').dataset.problem=old?.id||id()
  if(photoData)$('#preview').innerHTML=`<img src="${photoData}" alt="사진 문제">`
  if(old?.answer){
    showProblemAnswer(old.text,old.answer,old.source)
    $('.submit').textContent='다시 설명해 줘'
  }
}
const solution=(answer,source)=>`<div class="solution"><h3>${h(source)}</h3><pre>${h(answer)}</pre>${source.startsWith('Mac AI')?hint('AI가 만든 풀이예요. 식과 답을 교재와 확인해 주세요.') :''}</div>`
function showProblemAnswer(text,answer,source){
  const panel=$('#answer')
  panel.innerHTML=solution(answer,source)+btn('saveProblem','오답 노트에 저장','primary')
  panel.dataset.input=text
  panel.dataset.source=source
  $('[data-act=keepProblem]').hidden=true
}
function keepProblem(withAnswer){
  const text=value('raw'),photo=formEl('keep').checked?photoData:'',subject=value('subject'),key=$('#form').dataset.problem
  check(text||photo,'글자 또는 사진을 남겨 주세요.')
  const ans=$('#answer')
  if(withAnswer)check(ans.dataset.input===text,'문제가 바뀌었어요. 다시 설명을 요청해 주세요.')
  const original=find('mistakes',key,db),answer=withAnswer?$('pre',ans).textContent:''
  const done=Boolean(original?.done&&original.text===text&&original.photo===photoData&&original.answer===answer)
  const m={id:key,date:original?.date||today(),subject,text,photo,answer,source:withAnswer?ans.dataset.source:'',done}
  return save(d=>upsert(d,'mistakes',m),'오답 노트에 저장했어요.',()=>{resetReview();page='mistakes'})
}
function openProblem(key){
  const m=find('mistakes',key)
  modal(m.subject+' 오답',`<div id="preview">${m.photo?`<img src="${m.photo}" alt="문제 사진">`:''}</div><pre>${h(m.text)}</pre>`+
    (m.answer?`<details><summary>풀이 확인</summary>${solution(m.answer,m.source)}</details>`:'')+
    btn('retryProblem','문제 수정 · 다시 설명','mutedBtn',key)+btn('doneProblem',m.done?'다시 풀기로 변경':'복습 완료','primary',key)+btn('delProblem','오답 삭제','deleteBtn',key))
}

function download(name,body,type){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type}))
  a.href=url;a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),4000)
}
const recordNames={exams:'성적',lessons:'학원 수업',goals:'목표',mistakes:'오답'}
function restoreSummary(before,after,document){
  const lines=[]
  let missing=0,modified=0
  for(const [key,label] of Object.entries(recordNames)){
    const next=new Map(after[key].map(item=>[item.id,item]))
    for(const item of before[key]){
      if(!next.has(item.id))missing++
      else if(JSON.stringify(item)!==JSON.stringify(next.get(item.id)))modified++
    }
    lines.push(label+' '+before[key].length+' → '+after[key].length+'건')
  }
  const stamp=new Date(document.exportedAt)
  if(before.profile||after.profile){
    const target=data=>data.profile?data.profile.grade+' · '+data.profile.level+' · '+(data.profile.schoolName||'목표 미정'):'없음'
    lines.push('학습 프로필 '+target(before)+' → '+target(after))
    lines.push('완료 주차 '+(before.completedWeeks?.length||0)+' → '+(after.completedWeeks?.length||0)+'주')
  }
  const exported=typeof document.exportedAt==='string'&&Number.isFinite(stamp.getTime())?'\n파일 생성 '+stamp.toLocaleString('ko-KR'):''
  const cacheNotice=document.snapshotSource==='last-loaded'?'\n저장소 접근이 중단됐을 때 마지막으로 본 화면에서 만든 파일이에요.':''
  return '현재 기록을 이 백업 내용으로 교체할까요?\n\n'+lines.join('\n')+
    '\n\n기존 기록 중 빠지는 항목 '+missing+'건 · 값이 바뀌는 항목 '+modified+'건'+exported+cacheNotice+
    '\n다음 저장이나 새로고침 전까지 이 화면의 설정에서 되돌릴 수 있어요.'
}
async function exportBackup(){
  const instance=currentForm
  const stillOpen=()=>instance===currentForm&&dlg.open
  let snapshot,snapshotRev,snapshotSource='current'
  try{
    const latest=await api('state')
    if(!stillOpen())return
    snapshot=validate(latest.data);snapshotRev=latest.rev
  }catch(err){
    if(!stillOpen())return
    if(!err.offline)throw err
    if(!confirm('저장소를 열 수 없어요. 마지막으로 이 화면에 불러온 기록을 내보낼까요? 다른 탭에서 이후에 저장한 기록이 빠질 수 있어요.'))return
    snapshot=db;snapshotRev=rev;snapshotSource='last-loaded'
  }
  const includePhotos=$('#backupPhotos').checked
  const data=includePhotos?snapshot:{...snapshot,mistakes:snapshot.mistakes.map(m=>
    m.photo?{...m,photo:'',text:m.text||'사진을 제외한 오답'}:m)}
  const now=new Date()
  const stamp=today()+'-'+now.toTimeString().slice(0,8).replaceAll(':','')
  const suffix=(snapshotSource==='last-loaded'?'-마지막열람':'')+(includePhotos?'':'-사진제외')
  const document={version:'hoon-1',exportedAt:now.toISOString(),snapshotSource,sourceRevision:snapshotRev,includesPhotos:includePhotos,data}
  download('Hoon-'+stamp+suffix+'.json',JSON.stringify(document),'application/json')
  $('#backupStatus').textContent='내보낸 기록 · '+Object.entries(recordNames).map(([key,label])=>label+' '+data[key].length+'건').join(', ')+', 사진 '+data.mistakes.filter(m=>m.photo).length+'장'
}
async function checkRestore(){
  if(!unconfirmedRestore||saving)return
  saving=true
  try{
    const outcome=await refresh()
    if(!outcome){
      fail(Error('이 브라우저에는 기존 기록이 그대로 있어요. 연결이 안정된 뒤 파일을 다시 고르거나 결과를 한 번 더 확인해 주세요.'));return
    }
    sample=false;page='home';examID='';close(true);render({main:true})
    toast(outcome==='restore'?'이 브라우저에 복원 파일과 같은 기록이 있어요. 설정에서 되돌릴 수 있어요.':
      outcome==='undo'?'이 브라우저에 복원 전 기록이 다시 들어 있는 것을 확인했어요.':'그 사이 브라우저의 기록이 달라졌어요. 최신 기록을 열었어요.')
  }finally{saving=false}
}
function undoRestore(){
  const receipt=undoReceipt
  check(receipt&&receipt.rev===rev,'새 변경이 있어요. 최신 기록을 확인해 주세요.')
  if(!confirm('직전 복원을 되돌리고 그 전의 성적·학원·목표·오답 기록을 다시 열까요?'))return
  return save(d=>{delete d.profile;delete d.completedWeeks;Object.assign(d,receipt.data)},'복원 전 기록으로 돌아왔어요.',()=>{page='home';examID='';planDraft=null;guideKey='';resetReview()}, {replace:'undo'})
}


function settings(){
  if(exampleMode){
    modal('예시 학생 공간',hint('여기서는 성적을 추가하고, 오답을 다시 풀고, 목표를 바꿔 볼 수 있어요. 연습한 내용은 이 탭에서만 유지되며 새로고침하면 처음 예시로 돌아가요.')+
      btn('tourStart','사용법 다시 보기','mutedBtn')+btn('exampleExit','내 공간으로','primary'))
    return
  }
  modal('내 기록과 설정',
    (studyView?'<div class="studioSettingsLinks">'+btn('tourStart','사용법 보기','planLink')+btn('exampleStart','예시 학생 둘러보기','planLink')+btn('studyGoals','시험 목표','planLink')+'</div>':'')+
    hint('학습 기록과 선택한 사진은 이 브라우저에 저장해요. 다른 기기에서 이어 보려면 백업 파일을 옮겨 복원하세요.')+
    `<h3>성적 ${db.exams.length} · 학원 ${db.lessons.length} · 오답 ${db.mistakes.length} · 목표 ${db.goals.length}</h3>`+
    `<h3>파일 백업</h3>${hint('백업 파일에는 개인 학습 기록이 평문으로 들어가요. 개인 기기에 보관하세요.')}
    <label class="consent"><input id="backupPhotos" type="checkbox" checked>오답 사진 함께 내보내기</label>
    <div class="pair">${btn('backup','내보내기','mutedBtn')}<label class="mutedBtn">복원하기<input id="restore" class="sr" type="file" accept=".json,application/json"></label></div>
    <div id="backupStatus" class="hint" role="status"></div>
    <div id="restoreRecovery" ${unconfirmedRestore?'':'hidden'}>${btn('checkRestore','복원 결과 확인','mutedBtn')}</div>
    ${undoReceipt?.rev===rev?btn('undoRestore','직전 복원 되돌리기','mutedBtn'):''}
    ${hint('사진 글자 인식과 수식 검산은 이 기기에서 처리해요.')}`+
    (!studyView&&empty(db)?btn('demo','예시 성적 다시 보기','mutedBtn'):''))
  const instance=currentForm
  let selection=0
  $('#restore').onchange=async e=>{
    const ticket=++selection,input=e.target,file=input.files[0]
    const active=()=>ticket===selection&&instance===currentForm&&dlg.open&&input.isConnected
    try{
      if(!file)return
      check(file.size<42000000,'파일 크기가 너무 커요.')
      const text=await file.text()
      if(!active())return
      const parsed=JSON.parse(text.replace(/^\uFEFF/,''))
      check(parsed?.version==='hoon-1','Hoon 백업 파일을 선택해 주세요.')
      check(Object.keys(recordNames).every(key=>Array.isArray(parsed.data?.[key])),'백업 파일의 성적·학원·목표·오답 목록을 확인해 주세요.')
      const restored=validate(parsed.data),previous=db
      if(!confirm(restoreSummary(previous,restored,parsed)))return
      await save(d=>{delete d.profile;delete d.completedWeeks;Object.assign(d,restored)},'복원했어요. 설정에서 직전 복원을 되돌릴 수 있어요.',()=>{
        undoReceipt={data:previous,rev};page='home';examID='';planDraft=null;guideKey='';resetReview()
      }, {replace:true})
    }catch(err){
      if(active())fail(err instanceof SyntaxError||err instanceof TypeError?Error('백업 파일을 읽을 수 없어요. Hoon에서 내보낸 JSON 파일인지 확인해 주세요.'):err)
    }finally{if(ticket===selection)input.value=''}
  }
}
function personal(){
  sample=false;rememberRecordMode(true);examID='';close(true);activate('home')
}
function chooseExam(type){
  const list=newest(useDB().exams).filter(e=>!type||e.type===type)
  pick('시험 선택',list.map(e=>['notes',e.title,e.type+' · '+e.date,e.id]),'openExam')
}
const actions={
  samplePhoto:()=>loadPhoto(null,{example:true}),
  startSetup:()=>activate('plan'),
  quickAnswer:(key,choice)=>{
    for(const button of $$('.quickChoices button'))button.setAttribute('aria-pressed',String(button===choice))
    const hint=$('#answerHint')
    hint.classList.toggle('correct',key==='9')
    hint.innerHTML=ic(key==='9'?'check':'help',18)+'<span>'+(key==='9'?
      '정답이에요! f(−2) = −3, g(−3) = (−3)² = 9':
      key==='−9'?'음수 전체를 제곱하면 양수가 돼요. 다시 골라 보세요.':'먼저 f(−2) = 2 × (−2) + 1을 구해 보세요.')+'</span>'
  },
  reviewScope:key=>{
    reviewScope=key;reviewLimit=reviewPageSize
    for(const button of $$('.reviewFilter'))button.setAttribute('aria-pressed',String(button.dataset.id===key))
    $('#reviewList').innerHTML=reviewList()
  },
  moreReview:()=>{
    const index=reviewLimit
    reviewLimit+=reviewPageSize
    $('#reviewList').innerHTML=reviewList()
    $$('#reviewList .mistake')[index]?.focus()
  },
  clearReview:()=>{resetReview();render();$('#reviewSearch')?.focus()},
  exampleStart:()=>location.assign('./?example=1'),
  exampleExit:()=>location.assign('./'),
  studyGoals:()=>{close(true);activate('goals')},
  tourStart:()=>{
    close(true)
    if(!exampleMode&&empty(db)){location.assign('./?example=1&tour=1');return}
    tour.start()
  },
  toggleWeek:async key=>{
    const week=Number(key)
    const completed=db.completedWeeks||[]
    const undo=completed.some(item=>item.week===week)
    const selected=$$('.planWeek[open]').map(el=>Number(el.dataset.week))
    const item=recommend(db.profile,db).weeks.find(item=>item.week===week)
    await save(d=>{
      d.completedWeeks=undo?completed.filter(saved=>saved.week!==week):[...completed,{...item,date:today()}]
    },week+'주차 '+(undo?'완료를 취소했어요.':'활동을 완료했어요.'),()=>{expandedWeeks=selected})
  },
  planEdit:()=>{planDraft=newDraft(db.profile);planBase=JSON.stringify(db.profile??null);planStep=1;redrawPlanForm()},
  planReload:async()=>{await refresh();actions.planEdit()},
  planCancel:()=>{planDraft=null;planStep=1;render({main:true});if(syncPending)syncRecords()},
  planBack:()=>{planStep=1;redrawPlanForm()},
  planRefresh:()=>refreshGuide(),
  feedTab:key=>{feedTab=key;if(key==='subjects')feedSubject='';render()},
  feedSubject:key=>{
    feedSubject=key;feedTab='overview';render()
    const button=$$('.feedStory').find(b=>b.dataset.id===key)
    button?.focus({preventScroll:true})
    button?.scrollIntoView({block:'nearest',inline:'nearest'})
  },
  feedCapture:()=>actions.recordMenu(),
  feedDetails:()=>{actions.feedTab('subjects');$('.feedTab[data-id=subjects]')?.focus({preventScroll:true})},
  feedMistake:()=>{
    problemForm(null,feedSubject||'수학')
  },
  allExams:()=>chooseExam(),
  expandGrade:key=>{
    expandedSubject=expandedExam===examID&&expandedSubject===key?'':key
    expandedExam=examID;render()
    $$('.focusSubjects [data-act=expandGrade]').find(b=>b.dataset.id===key)?.focus({preventScroll:true})
  },
  exampleGoal:k=>{
    const g=find('goals',k,samples),e=find('exams',g.base,samples)
    modal(g.title,hint('예시 목표 · '+h(e.title))+'<p>'+h(g.subject)+' · 지난 결과 '+line(e,g.subject).score+' / '+e.max+'문제</p>'+
      hint(short(g.due)+'에 비슷한 범위의 시험으로 다시 확인해요.')+btn('start','내 기록 시작','primary'))
  },
  recordMenu:()=>modal('기록 추가',choices([['camera','성적표','사진, 점수 입력, 엑셀 붙여넣기','exam'],['notes','오답 문제','사진에서 문제를 읽고 풀이 확인','mistake'],['book','학원 수업','교재 사진, 수업 진도, 숙제','lesson']],'recordKind')),
  recordKind:k=>k==='exam'?addExam():k==='mistake'?problemForm():lessonForm(),
  close:()=>close(),page:k=>{
    if(previewSample)sample=k==='home'
    else if(k!=='home')sample=false
    activate(k)
  },
  settings,add:addExam,method:k=>k==='manual'?examForm():importScores(k==='scan'),start:personal,
  demo:()=>{sample=true;examID='';subject='수학';rememberRecordMode(false);close(true);activate('home')},
  scope:()=>pick('시험 종류',[...new Set(useDB().exams.map(e=>e.type))].map(t=>['grad',t,'등록된 시험 보기',t]),'kind'),
  kind:k=>chooseExam(k),chooseExam:()=>chooseExam(find('exams',examID)?.type),
  openExam:k=>{examID=k;feedTab='overview';close(true);activate(studyView?'grades':'home')},
  subject:()=>pick('과목 선택',find('exams',examID).rows.map(r=>[styleFor(r.subject)[0],r.subject,String(r.score),r.subject]),'switchSubject'),
  switchSubject:k=>{subject=k;close(true);render();if(small.matches){$('[data-act=subject]').focus({preventScroll:true});$('.scores').scrollIntoView({block:'nearest'})}},
  examDetail:k=>sample?personal():examDetail(k),
  addRow:()=>{$('#rows').insertAdjacentHTML('beforeend',rowForm());updateUnit();$$('.rowForm [name=sub]').at(-1).focus()},
  dropRow:(_,b)=>{
    const row=b.closest('.rowForm'),next=row.nextElementSibling||row.previousElementSibling
    row.remove();changed=true;updateUnit()
    if(next)$('[name=sub]',next).focus()
  },
  reason:(k,b)=>{const row=b.closest('.rowForm'),v=$('[name=reason]',row);v.value=k===v.value?'':k;$$('.reason',row).forEach(a=>{
    const selected=a.dataset.id===v.value
    a.classList.toggle('picked',selected);a.setAttribute('aria-pressed',String(selected))
  });changed=true},
  editExam:k=>examForm(find('exams',k,db)),delExam:k=>remove('exams',k,'이 시험을'),
  newGoal:k=>goalForm(k),goalDetail,editGoal:k=>goalForm('',find('goals',k)),delGoal:k=>remove('goals',k,'목표를'),
  applyExamDate:k=>{
    const field=formEl('date');field.value=k;field.dispatchEvent(new Event('input',{bubbles:true}));field.focus()
  },
  resultPhoto:k=>importScores(true,find('goals',k,db)),
  result:k=>{
    const g=find('goals',k),e=find('exams',g.base)
    examForm({type:e.type,title:e.title+' 재확인',unit:e.unit,max:e.max,rows:[{subject:g.subject}]},'',0,g)
  },
  link:k=>{const goal=$('#form').dataset.goal;if(confirm('범위와 난이도가 비슷한 시험인가요? 확인하면 이 결과를 연결해요.'))return save(d=>find('goals',goal,d).result=k,'결과를 연결했어요.')},
  unlink:k=>save(d=>find('goals',k,d).result=null,'연결을 해제했어요. 시험 기록은 남아 있어요.'),
  chooseCourse,usePriorBook:k=>{useBook(find('lessons',k,db));changed=true;refreshLessonHistory()},
  newLesson:()=>lessonForm(),editLesson:lessonForm,delLesson:k=>remove('lessons',k,'이 수업만'),
  classFilter:k=>{classFilter=k;render()},lessonMode:k=>{lessonMode=k;render()},
  classStatus:(k,b)=>{
    const state=b.textContent===find('lessons',k,db).state?'예정':b.textContent
    return save(d=>find('lessons',k,d).state=state,'수업 상태를 변경했어요.',()=>{lessonMode=state==='예정'&&find('lessons',k,db).date>=today()?'예정':'진도'})
  },
  homework:k=>save(d=>{const l=find('lessons',k,d);l.done=!l.done},find('lessons',k).done?'숙제를 다시 할 일로 옮겼어요.':'숙제를 완료했어요.'),
  lessonTest:k=>{const l=find('lessons',k,db);examForm({title:(l.topic||l.name).slice(0,70)+' 테스트',type:'학원 시험',date:l.date,rows:[{subject:l.subject}]})},
  topic:k=>applyLessonValue('topic',k),
  applyPage:k=>applyLessonValue('page',k),applyTotal:k=>applyLessonValue('total',k),
  applyBook:k=>applyLessonValue('book',k),applyHomework:k=>applyLessonValue('homework',k),
  calendar:calendarModal,allICS:()=>{
    const boxes=$$('.schedulePicker label:not([hidden]) input:not([data-kind=cancel])')
    const checked=!boxes.every(c=>c.checked)
    boxes.forEach(c=>c.checked=checked)
    if(boxes.length){changed=true;boxes[0].dispatchEvent(new Event('change',{bubbles:true}))}
  },
  exportICS:()=>download('Hoon-'+today()+'.ics',exportCalendar(db),'text/calendar;charset=utf-8'),
  useExcerpt:()=>{
    const source=$('#excerptSource'),raw=formEl('raw'),excerpt=source.value.slice(source.selectionStart,source.selectionEnd).trim()
    if(!excerpt||excerpt.length>raw.maxLength)throw fieldError(source,'조건과 질문이 함께 들어가도록 3,000자 이내로 선택해 주세요.')
    raw.value=excerpt;raw.dispatchEvent(new Event('input',{bubbles:true}))
    $('#progress').textContent='선택한 글자로 풀이해요. 식과 마지막 질문을 확인해 주세요.'
    raw.focus()
  },
  newProblem:()=>problemForm(),keepProblem:()=>keepProblem(false),saveProblem:()=>keepProblem(true),
  problem:openProblem,retryProblem:k=>problemForm(find('mistakes',k,db)),
  doneProblem:k=>save(d=>{const m=find('mistakes',k,d);m.done=!m.done},find('mistakes',k).done?'다시 풀 문제에 추가했어요.':'복습을 완료했어요.'),
  delProblem:k=>remove('mistakes',k,'사진과 풀이를 포함한 오답을'),
  backup:exportBackup,undoRestore,checkRestore,
  loadLatest:async()=>{
    if(saving||!confirm('이 화면의 저장되지 않은 변경을 닫고 최신 기록을 열까요?'))return
    saving=true
    try{await refresh();sample=false;close(true);render();toast('최신 기록을 열었어요.')}
    finally{saving=false}
  },
  retryOpen:()=>start(true)
}
const tour=createStudyTour({navigate:activate,openCapture:()=>actions.recordMenu()})
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b||b.disabled)return
  const action=actions[b.dataset.act]
  if(!action)return
  try{
    activeTrigger=b
    let result
    try{result=action(b.dataset.id,b)}finally{activeTrigger=null}
    if(result?.then){b.disabled=true;await result}
  }catch(err){fail(err)}
  finally{b.disabled=false}
})
dlg.addEventListener('change',e=>{
  const el=e.target
  if(el.matches('[data-photo]')&&el.files[0]){loadPhoto(el.files[0]);el.value=''}
  if(el.name==='unit'){if(formEl('max').dataset.preserve){updateUnit();return}if(value('unit')==='문제'&&value('max')==='100')formEl('max').value='10';else if(value('unit')==='점'&&value('max')==='10')formEl('max').value='100';updateUnit()}
})
dlg.addEventListener('paste',e=>{
  if($('#preview')&&$('[data-photo]')&&e.clipboardData?.files[0]?.type.startsWith('image/')){
    e.preventDefault();loadPhoto(e.clipboardData.files[0]);return
  }
  const field=e.target
  if(field.matches('textarea[name=raw]')&&e.clipboardData){
    const text=e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n')
    if(field.value.length-(field.selectionEnd-field.selectionStart)+text.length>field.maxLength){
      e.preventDefault();fail(fieldError(field,'붙여넣을 내용이 너무 길어요. 필요한 부분만 '+field.maxLength.toLocaleString('ko-KR')+'자 이내로 선택해 주세요.'))
    }
  }
})
dlg.addEventListener('input',e=>{
 if(e.target.name==='sub')labelRemoveRow(e.target.closest('.rowForm'))
 if(e.target.closest('#lessonExtra')&&Object.hasOwn(lessonFields,e.target.name)){
   delete e.target.dataset.auto;delete e.target.dataset.courseValue;e.target.dataset.manual='1'
 }
 if(e.target.name==='raw'&&$('#matches'))showParsed()
 if(e.target.name==='raw'&&$('#answer')){$('#answer').innerHTML='';$('[data-act=keepProblem]').hidden=false}})
small.addEventListener('change',()=>{if(rev>=0)render()})
// Publish a revision only. Fetch the latest records from this browser after edits finish.
let channel,syncing=false,syncPending=false
const changeKey='hoon-study-revision'
function notifyTabs(){
  try{
    if(channel)channel.postMessage(rev)
    else localStorage.setItem(changeKey,String(rev))
  }catch{/* Visibility and focus also trigger a revision check. */}
}
function watchRecords(){
  try{channel=new BroadcastChannel(changeKey);channel.onmessage=syncRecords}
  catch{window.addEventListener('storage',event=>{if(event.key===changeKey)syncRecords()})}
  window.addEventListener('focus',syncRecords)
  window.addEventListener('pageshow',syncRecords)
  document.addEventListener('visibilitychange',syncRecords)
}
const busy=()=>document.hidden||saving||dlg.open||page==='plan'&&planDraft
async function syncRecords(){
  syncPending=true
  if(syncing||busy())return
  syncing=true
  try{
    while(syncPending&&!busy()){
      syncPending=false
      const before=rev
      const result=await api('rev')
      delete app.dataset.offline
      if(result.rev===rev)continue
      if(busy()){syncPending=true;break}
      const state=await api('state')
      if(busy()||before!==rev){syncPending=true;continue}
      const recent=sample||!examID||examID===newest(db.exams)[0]?.id
      const showingExample=previewSample&&sample&&page==='home'
      applyRecords(state);sample=showingExample
      if(recent&&!showingExample)examID=''
      const search=document.activeElement?.id==='reviewSearch'?$('#reviewSearch').selectionStart:null
      render()
      if(search!=null&&$('#reviewSearch')){
        $('#reviewSearch').focus({preventScroll:true})
        $('#reviewSearch').setSelectionRange(search,search)
      }
      if(!showingExample)toast('다른 탭에서 바꾼 내용을 불러왔어요.')
    }
  }catch{if(!dlg.open)app.dataset.offline='yes'}
  finally{syncing=false}
}
async function start(retrying=false){
  try{
    await refresh();sample=!studyView&&(previewSample||(empty(db)&&!prefersPersonalRecords()))
    if(studyView&&viewOptions.get('tab')==='plan')page='plan'
    render(retrying?{main:true}:undefined)
    if(exampleMode){
      if(viewOptions.get('tour')==='1'){
        const url=new URL(location.href);url.searchParams.delete('tour');history.replaceState(null,'',url)
        tour.start()
      }
      return
    }
    watchRecords()
  }catch(e){
    const retry=primary('retryOpen','다시 시도','right')
    app.innerHTML='<main id="main-content" class="frame" tabindex="-1" aria-label="연결 안내">'+
      blankBox('Hoon에 연결할 수 없어요',h(e.message),retry)+'</main>'
    if(retrying)restoreFocus({main:true})
  }
}
start()
