const $=id=>document.getElementById(id)
const ids=Object.keys(model),devices=['iPhone 가로 · 844×390','iPad Air 11형 · 1180×820','웹 · 1920×1080 예시','iPhone 세로 · 390×844'],layouts=['phone','pad','web','phone portrait']
const displayOrder=[1,2,3]
const autoDevice=()=>innerWidth<600?3:innerHeight<500?0:innerWidth<=1190?1:2
let manualDevice=false
const initial=()=>({sets:[{...sheet(),starter:true}],index:0,focus:0,events:[],started:{},log:[],serial:0,marks:[],seconds:new Set(),subject:2,time:0,library:[],prefs:{},job:0,solo:0,strokes:{},mask:false})
let state=initial(),device=autoDevice(),mode='play',role=0,current='A1',historyStack=[],authenticated=false
let visualMap=false
let filterRole='전체',query='',scale=1,review={},jobTimer,toastTimer
try{review=JSON.parse(localStorage.getItem('hoon-mock-review-v1')||'{}')}catch{}
const label=i=>i+'　'+model[i].name
function say(s){$('toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',2600)}
function download(name,data){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
const roleHome=()=>role?'P1':'S1'
function capture(){const v=document.querySelector('#studio video');if(v&&Number.isFinite(v.currentTime)&&v.readyState)state.time=v.currentTime}
function enter(id){
 const previous=current
 current=id
 if(id!=='Q1')state.labOpen=false
 if(id!=='Q2')singleStudy=false
 if(roles(id)>=0)role=roles(id)
 if(id==='L2'&&(!historyStack.length||!['L4','L5','L6','T4'].includes(previous)))state.notesOpen=false
 if(id==='L2'&&previous==='L1'&&state.complete){state.time=0;state.replaying=true}
 if(id==='L4'||id==='L2'||id==='M2')state.erase=false
 if(id==='P2'||id==='R6'){state.weekOffset=0;state.pickedDay=null}
 if(id==='Q3')state.coach=''
 if(id==='L4')state.noteOrigin=historyStack.at(-1)
 if(id==='Q1'&&previous==='L6')state.subject=2
 if(id[0]==='K')state.subject=Number(id[1])-1
 if(id[0]==='U'&&id!=='U1'&&tools[state.subject]!==id)state.subject=tools.indexOf(id)

 if(id==='U1'&&historyStack.at(-1)==='S5')state.subject=2
 if(id==='A1'){authenticated=false;historyStack=[];role=0}
 render()
 const target=document.querySelector(id==='A2'?'.desk [data-do=S1]':'.desk h1')
 if(target){
  if(target.tagName==='H1')target.tabIndex=-1
  target.focus({preventScroll:true})
 }
}
function jump(id){
 capture();historyStack=[];mode='play'
 authenticated=!['A1','A2','A3'].includes(id)
 if(id==='A4'||id==='A5')role=0
 enter(id)
}
function navigate(id){
 capture()
 if(id==='L4'&&current==='Q2')state.noteOrigin='Q2'
 if(current==='A2'&&['P1','S1','A4'].includes(id)){
  authenticated=true;role=+(id==='P1');historyStack=[];return enter(id)
 }
 if(!authenticated&&!['A1','A2','A3'].includes(id))return jump('A1')
 if(current==='A5'&&id==='T4')return say('시험 필기는 동기화하지 않아요.')
 if(roles(id)>=0&&roles(id)!==role)return say('이 계정에서 열 수 없는 화면이에요.')
 if((id==='E1'&&current!=='M4')||(id==='M4'&&current==='M3')){
  Object.assign(state,{newExam:'',score:'',date:'',mask:false})
 }
 if(id==='M4'&&current!=='E2')state.mask=false
 if(['S1','P1','A1'].includes(id))historyStack=[]
 else if(historyStack.includes(id))historyStack.length=historyStack.indexOf(id)
 else if(id!==current)historyStack.push(current)
 enter(id)
}
function back(){
 if(current==='Q1'&&state.labOpen)return actions.labExit()
 const hint=document.querySelector('.desk .hintBox:not([hidden])')
 const full=document.querySelector('.desk .paperFull')
 if(full&&!hint)return togglePaper(full.id.slice(7))
 if(hint){
  const j=hint.id.slice(4)
  setHint(j,false)
  if($('problem'+j).getBoundingClientRect().top>innerHeight-160)actions.locate(j)
  return
 }
 capture()
 if(!authenticated)return jump('A1')
 if(current==='A6'&&role&&historyStack.length===0)return enter('P6')
 const target=historyStack.pop()||(['A4','A5'].includes(current)?'A1':current==='A6'?role?'P6':'T1':model[current].fallback)
 if(!target||target==='-'||target==='A2')return enter(roleHome())
 const origin=current
 enter(target)
 if(target==='Q2'&&origin==='Q3')actions.locate(state.focus)
}
function saveReview(){
 const key=current+'-'+device
 review[key]={name:model[current].name,device:devices[device],status:$('decision').value,memo:$('memo').value}
 try{localStorage.setItem('hoon-mock-review-v1',JSON.stringify(review));say('이 브라우저에 검토 의견을 저장했어요.')}catch{say('현재 탭에만 저장돼요. 검토표를 내려받아 주세요.')}
 $('dialog').close();render()
}
function popup(body){
 $('dialog').innerHTML=stack(body,btn('close','닫기'))
 if(!$('dialog').open)$('dialog').showModal()
}
function reviewPanel(){
 const q=review[current+'-'+device]||{}
 popup('<h2>'+label(current)+' · '+devices[device]+'</h2><p>'+model[current].note+'</p><select id="decision" aria-label="검토 상태">'+['검토 중','수정 필요','확정'].map(s=>'<option '+(q.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select><textarea id="memo" maxlength="1500" placeholder="개인정보를 제외한 디자인 의견">'+esc(q.memo)+'</textarea>'+row(primary('saveReview','의견 저장'),btn('exportReview','저장한 검토표 다운로드')))
}
function queue(){
 clearTimeout(jobTimer)
 if(state.job!==1||state.paused)return
 jobTimer=setTimeout(()=>{state.job=2;if(mode==='play'&&['E3','B2','B1','S1','P1','S6'].includes(current))render();if(authenticated)say('시험지 분석이 끝났어요.')},4500)
}
function syncField(el){
 if(!el.dataset.field)return
 state[el.dataset.field]=el.value
 if(el.dataset.field==='search')filterMaterials()
}
function filterMaterials(){
 const status=$('materialStatus')
 if(!status)return
 const query=(state.search||'').trim()
 let count=0
 for(const b of document.querySelectorAll('.desk [data-do=material]')){
  b.hidden=!b.textContent.includes(query)
  if(!b.hidden)count++
 }
 status.textContent=!query?'':count?'검색 결과 '+count+'건':'검색 결과가 없어요. 다른 제목을 입력해 보세요.'
 document.querySelector('.desk [data-do=clearSearch]').hidden=!state.search
}
const actions={
 ...labActions,...serviceActions,...courseActions,...workActions,...dayActions,...weekActions,...paperActions,paperFull:togglePaper,
 bankReport(){if(authenticated&&role===1)window.open('hoon-bank.html#parent-2','_blank','noopener')},
 bankReview(){if(authenticated&&role===1)window.open('hoon-bank.html','_blank','noopener')},
 bankStudy(k){if(authenticated&&role===0)window.open('hoon-bank.html#student-'+k,'_blank','noopener')},
 tabletDemo(){window.open('hoon-ipad.html','_blank','noopener')},
 clearSearch(){
  const input=document.querySelector('.desk [data-field=search]')
  state.search=input.value='';filterMaterials();input.focus()
 },
 more(){
  popup('<h2>더보기</h2>'+go('S3','일정')+go('R1','오답')+go('S2','과목')+go('M1','자료'))
 },
 annotate(){
  const tools=document.querySelector('.desk .sourceTools')
  const on=tools.classList.toggle('writingOn')
  document.querySelector('.desk .sourcePage').classList.toggle('writingOn',on)
  tools.querySelector('[data-do=annotate]').textContent=on?'필기 완료':'원본 위 필기'
  state.erase=false
  tools.querySelector('[data-do=pen]').textContent='지우개'
  if(!on)say('원본과 필기를 따로 보관했어요.')
 },
 mode(m){capture();mode=m;render()},jump,back,
 device(n){manualDevice=true;capture();device=Number(n);render()},
 role(r){Object.assign(state,{edit:null,eventTitle:'',target:null,when:null});role=Number(r);jump(roleHome())},
 reset(){clearTimeout(jobTimer);state=initial();role=0;jump('A1');say('체험 기록을 초기화했어요. 검토 의견은 유지돼요.')},
 zoom(n){scale=Math.max(.65,Math.min(9,scale+Number(n)));const el=$('tree'),f=scale/parseFloat(el.firstElementChild.style.width)*100,x=(el.scrollLeft+el.clientWidth/2)*f-el.clientWidth/2,y=(el.scrollTop+el.clientHeight/2)*f-el.clientHeight/2;el.firstElementChild.style.width=scale*100+'%';$('pins').style.width=scale*100+'%';if(visualMap){$('pins').innerHTML='';drawMap()}el.scrollTo(x,y)},
 visual(){visualMap=!visualMap;scale=visualMap?3:1;render()},
 close(){ $('dialog').close() },
 review:reviewPanel,saveReview,exportReview(){download('hoon-review.json',review)},
 privacy(){popup('<h2>개인정보 안내</h2><p>가상 데이터로만 체험하세요. 로그인과 AI 요청은 전송하지 않아요. 검토 의견만 이 브라우저에 저장해요.</p>')},
 request(){say('등록 요청 예시를 보냈어요. 다른 계정으로 다시 시도해요.')},
 subject(n){state.subject=Number(n);render()},
 finishSetup(){navigate(historyStack.at(-1)==='T2'?'T2':'S1')},
 logout(){Object.assign(state,{edit:null,when:null,target:null,eventTitle:'',removed:null});clearTimeout(toastTimer);$('toast').textContent='';jump('A1')},
 toggle(k){state[k]=!state[k];render()},
 pref(k){const [r,j]=k.split('-');state.prefs[k]=!state.prefs[k];render();say(settings[r][j][state.prefs[k]?2:1])},
 undo(){if(!strokes().length)return;strokes().pop();if(current!=='A5')state.pending=true;paint()},
 pen(){state.erase=!state.erase;document.querySelector('.desk [data-do=pen]').textContent=state.erase?'펜으로':'지우개'},
 saveInk(){if(current==='A5')return say('필기 시험을 마쳤어요.');state.pending=true;say('데모 메모리에 저장했어요. 동기화 대기 중이에요.')},
 mark(){
  capture()
  const t=Math.floor(state.time)
  if(state.marks.includes(t))return say(stamp(t)+'에 이미 북마크가 있어요.')
  state.marks.push(t);state.marks.sort((a,b)=>a-b)
  say(stamp(t)+'에 북마크를 저장했어요.')
 },
 seek(t){state.time=Number(t);navigate('L2');document.querySelector('.desk video')?.play().catch(()=>say('재생 버튼을 눌러 주세요.'))},
 recalc(){if(!state.reason?.trim())return say('정정 내용을 적어 주세요.');navigate('R4');say('내 의견을 근거에 추가했어요.')},
 material(n){state.material=['공통수학 1 · 교재','학교 중간고사','이차함수 · 강의',...state.library][Number(n)];navigate(n==='1'?'E1':n==='2'?'L1':'M2')},
 checkMask(){if(!state.mask)return say('이름을 먼저 가려 주세요.');navigate('E2')},
 linkCheck(){try{if(new URL(state.url).protocol!=='https:')throw Error();navigate('M6')}catch{say('https://로 시작하는 주소를 입력해 주세요.')}} ,
 addMaterial(){
  const name=state.title?.trim()||'수학 자료 '+(state.library.length+1)
  if(state.library.includes(name))return say('같은 제목의 자료가 있어요.')
  state.library.push(name);state.material=name;state.title='';state.search='';historyStack=['M1'];enter('M2')
 },
 canReplaceExam(){
  return (state.job!==2&&state.recorded==null)||confirm('기존 시험 결과를 새 기록으로 바꿀까요? 취소하면 기존 결과가 유지돼요.')
 },
 recordScore(){if(!state.score?.trim()||!(+state.score>=0&&+state.score<=100))return say('0점에서 100점 사이로 입력해 주세요.');if(!this.canReplaceExam())return;state.exam=state.newExam?.trim()||'수학 시험';state.recorded=+state.score;navigate('E6')},
 analyze(){
  if(!state.mask){say('이름을 가린 사본을 먼저 준비해요.');return navigate('M4')}
  if(!this.canReplaceExam())return
  if(state.job!==1){for(const a of state.sets)a.exam=false;state.exam=state.newExam?.trim()||'수학 중간고사';state.job=1;state.recorded=null;state.corrected=false;queue()}
  historyStack=['M1'];enter('E3')
 },
 blur(){clearTimeout(jobTimer);state.job=3;render()},
 correct(){state.corrected=true;navigate('E4')},
 sync(){state.pending=false;if(historyStack.at(-1)==='A6')back();else render();say('동기화 완료 예시예요.')},
 keep(){state.copies=true;state.pending=false;navigate('T4');say('두 버전을 모두 남겼어요.')},
 exportData(){download('hoon-study-demo.json',{notes:state.strokes,materials:state.library,workbooks:state.sets,events:state.events})},
 correctKey(){state.key=true;render()},
 worker(){state.paused=!state.paused;queue();render()},
 restore(){state.restored=true;render()},
 lock(){state.locked=!state.locked;render()},
 unlock(){jump('A1')},print(){window.print()},
 openGuide(){popup('<h2>체험 가이드</h2><p>예시 로그인으로 시작하거나 원하는 동선을 골라요. 상단 역할 전환은 목업 전용이에요.</p>'+go('guide','강의 · 필기 · 문제집','영상 재생 → 필기 → 강의 정리 → 확인 문제','L2')+go('guide','시험지 자동 분석','이름 가리기 → 분석 시작 → 결과 확인','M4')+go('guide','일정 등록','일정 추가 → 상단 학생 전환 → 일정 확인','P5')+go('guide','동기화와 로그아웃','보관함 → 충돌 확인 → 두 사본 보존','T4'))},
 guide(i){$('dialog').close();jump(i)}
}
const tabIcons={
 S1:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',L1:'M3 5h18v14H3Z M10 9l5 3-5 3Z',
 Q1:'M12 6Q8 3 2 5v15q6-2 10 0 4-2 10 0V5q-6-2-10 1v14',
 Q3:'M4 4h16v13H9l-5 4Z M12 7v7m-3.5-3.5h7',more:'M5 12h.2m6.7 0h.2m6.7 0h.2',
 P2:'M4 20v-7m8 7V4m8 16V9',P3:'M5 3h14v18H5Z M8 12l3 3 5-6',
 B1:'M7 3h14v14H7Z M3 7v14h14 M11 8h6m-6 4h4',P5:'M3 5h18v16H3Z M3 10h18M8 3v4m8-4v4'
}
function tabIcon(key){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(key==='more'?4:1.9)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+tabIcons[key==='P1'?'S1':key]+'"/></svg>'
}
function frame(i,d,preview=false){
 const c=model[i],r=roles(i)<0?role:roles(i),auth=['A1','A2','A3','A4','A5'].includes(i)
 const navIds=r?['P1','P2','P3','B1','P5']:['S1','L1','Q1','Q3','R1','S3','S2','M1']
 const navText=r?['홈','주간 학습','시험 결과','시험지','일정']:['홈','강의','문제집','AI 선생님','오답','일정','과목','자료']
 const section=navIds.includes(i)?i:i==='R6'?null:['P4','B5','B6'].includes(i)?'P6':({L:'L1',Q:'Q1',K:'S2',U:'S2',E:'M1',M:'M1',B:'B1',R:'R1'})[i[0]]
 const phone=d===0||d===3
 const tabs=phone&&!r?[...navIds.slice(0,4),'more']:navIds
 const selected=phone&&!r&&['R1','S3','S2','M1'].includes(section)?'more':section
 const nav=auth?'':'<nav class="nav" aria-label="주요 메뉴">'+tabs.map((n,j)=>{
  const text=n==='more'?'더보기':navText[j]
  const button=btn(n,(phone?tabIcon(n):'')+text,selected===n?'on':'')
  return selected===n?button.replace('<button ','<button aria-current="location" '):button
 }).join('')+'</nav>'
 const shell=wrap('apphead','<div class="brand"><i>h</i>Hoon '+pill(auth?'가족':r?'부모':'학생')+'</div>',auth?'<small>예시 로그인</small>':row(r?'':btn('S6','알림'),btn(r?'P6':'T1',r?'가족 설정':'내 설정')))
 const head=['S1','P1','A1'].includes(i)?'':btn('back','‹ 이전','subtle')
 const name=i==='S1'?'준호의 오늘':i==='P1'?'준호의 학습 현황':c.name
 const live=state
 if(preview&&['Q5','Q6','R1','R2','P1','P2','R6'].includes(i)&&!active().items.some(q=>q.submitted)){
  state={...live,sets:[{...sheet(),starter:true}],focus:0,index:0}
  active().items.forEach((q,j)=>{q.value=j===0?'1':q.key;q.submitted=true})
 }
 let body=content(i,d,r,preview)
 state=live
 const visibleNav=auth?[]:navIds
 let next=[...c.out,...c.menu].filter(([n])=>!visibleNav.includes(n)&&!shell.includes('data-do="'+n+'"')&&!body.includes('data-do="'+n+'"')&&n!==i)
 if(['S1','P1','T1','P6','A1','A2','A3','A4','A5','A6','E2','Q4','Q5','E5','M4','M5','P5','T5'].includes(i))next=[]
 if(i==='E3'&&state.job!==2)next=next.filter(([n])=>n==='S1')
 if(i==='L2'||i==='L6'&&state.courseDemo)next=[]
 if(['M1','M2','E3','E6','L5','S3','S6','B1','B4','P2','P3','R1','R2','R3','R6'].includes(i)||i.startsWith('Q'))next=[]
 if(i==='L4')next=state.noteOrigin==='Q2'?[]:[['L6','강의 후 확인']]
 const float=['패널','대화상자'].includes(c.kind)
 const wrapBody=wrap('content',i==='L2'?'':wrap('bodyHead',head,auth&&i!=='A4'&&i!=='A5'?'':'<h1>'+name+'</h1>'),body,next.length?wrap('links',...next.map(([n,s])=>btn(n,(s||model[n].name)+' ›'))):'')
 return '<div class="screen '+layouts[d]+(i==='Q2'&&compactSet(active())?' oneProblem':'')+(r?' parent':'')+(!r&&state.prefs['0-4']?' largeText':'')+'">'+shell+wrap('appbody',nav,float?wrap(c.kind==='패널'?'panelback':'modalback',wrapBody):wrapBody)+'</div>'
}
function controls(){
 return wrap('controls',...['학생','부모'].map((s,j)=>btn('role',s,role===j?'on':'',j)),
 '<select id="jump" aria-label="검토할 화면">'+ids.map(i=>'<option value="'+i+'" '+(current===i?'selected':'')+'>'+label(i)+'</option>').join('')+'</select>',btn('tabletDemo','7번 체험'),btn('walkthrough','하루 체험'),btn('openGuide','빠른 이동'),btn('review','의견'+(review[current+'-'+device]?' ✓':'')),btn('reset','초기화'),'<small class="resolution"></small>')
}
function tile(id,d){
 const title=label(id)
 return wrap('preview',wrap('line','<b>'+title+'</b>',pill(devices[d])), '<div class="mini" tabindex="0" role="button" aria-label="'+title+'" data-do="tile" data-arg="'+id+':'+d+'"><div inert>'+frame(id,d,true)+'</div></div>',wrap('line','<small>'+esc(review[id+'-'+d]?.status||model[id].kind)+'</small>',btn('tile','열기 →','',id+':'+d)))
}
actions.tile=v=>{manualDevice=true;const [i,n]=v.split(':');device=Number(n);jump(i)}
function drawMap(){
 const tree=$('tree'),svg=tree.firstElementChild
 svg.style.width=scale*100+'%'
 if(!visualMap)return
 for(const g of svg.querySelectorAll('[data-card]')){
   const box=g.getBBox(),id=g.dataset.card
   const panel=document.createElement('div')
   panel.className='pin'
   panel.style.cssText='left:'+box.x/32.4+'%;top:'+box.y/21.6+'%;width:'+box.width/32.4+'%;height:'+box.height/21.6+'%;'
   panel.dataset.do='jump';panel.dataset.arg=id
   panel.innerHTML='<div inert>'+frame(id,device,true)+'</div><b>'+id+' '+esc(model[id].name)+'</b>'
   $('pins').append(panel)
   const app=panel.querySelector('.screen')
   app.style.transform='scale('+Math.min(panel.clientWidth/app.offsetWidth,(panel.clientHeight*.77)/app.offsetHeight)+')'
 }
}
function resize(){
 for(const el of document.querySelectorAll('.mini')){
 const app=el.querySelector('.screen'),f=el.clientWidth/app.offsetWidth
 app.style.transform='scale('+f+')'
 el.firstChild.style.height=app.offsetHeight*f+'px'
 el.style.height=(mode==='compare'?Math.min(840,app.offsetHeight*f+2):Math.min(350,app.offsetHeight*f+2))+'px'
 }
}
function gallery(){
 const visible=ids.filter(i=>(filterRole==='전체'||filterRole===['공통','학생','부모'][roles(i)+1])&&(label(i)+model[i].group).toLowerCase().includes(query.toLowerCase()))
 $('tiles').innerHTML=visible.map(i=>tile(i,device)).join('')||'검색 결과가 없어요.'
 $('count').textContent=visible.length+'개 화면'
 resize()
}
function render(){
 clearLabMedia()
 const full=document.querySelector('.desk .paperFull')
 if(full)togglePaper(full.id.slice(7))
 capture()
 $('bar').innerHTML='<div class="brand"><i>h</i> Hoon Studio</div>'+row(...Object.entries({play:'체험',gallery:'전체 목업',tree:'연결 지도',compare:'기기 비교',design:'시스템 설계'}).map(([k,v])=>btn('mode',v,mode===k?'on':'',k)))+wrap('tools',...displayOrder.map(j=>btn('device',j===2?'웹 · 반응형':devices[j],device===j?'on':'',j)),btn('device','추가 · 폰 가로',device===0?'on':'',0))
 let html=''
 if(mode==='play'){
 const locked=authenticated&&device===1&&!role&&state.locked
 html=controls()+(locked?card('iPad가 잠겼어요.',note('가족 설정에서 기기 접근 권한을 확인해요.')+btn('unlock','로그인으로')):wrap('desk',frame(current,device)))
 }
 if(mode==='gallery')html=wrap('controls',field('query','화면 번호나 이름 검색',query),'<select aria-label="역할" id="roleFilter">'+['전체','공통','학생','부모'].map(x=>'<option '+(x===filterRole?'selected':'')+'>'+x+'</option>').join('')+'</select>','<b id="count"></b>')+'<div class="tiles" id="tiles"></div>'
 if(mode==='compare')html=controls()+wrap('split',...displayOrder.map(d=>tile(current,d)))
 if(mode==='tree')html=wrap('controls',btn('visual',visualMap?'이름으로 보기':'화면 축소판 보기','primary'),btn('zoom','− 축소','',-.5),btn('zoom','＋ 확대','',.5),btn('jump','부모 홈','', 'P1'),btn('jump','가족 설정','','P6'),btn('jump','학생 설정','','T1'))+'<div class="board" id="tree">'+map+'<div id="pins"></div></div>'
 if(mode==='design')html=wrap('controls','<b>운영 구성 제안 · 5장</b>',btn('print','PDF 인쇄'))+design().join('')
 $('studio').innerHTML=html+'<div class="under">목업 전용 · 실제 계정·사진을 입력하지 마세요. 학습 데이터는 현재 탭에서만 유지돼요. 검토 의견은 이 브라우저에 저장해요.</div>'
 if(mode==='tree'){
 $('pins').style.width=scale*100+'%';drawMap()
 for(const g of $('tree').querySelectorAll('[data-card]')){g.dataset.do='jump';g.dataset.arg=g.dataset.card;g.setAttribute('role','button');g.setAttribute('tabindex',0)}
 }
 if(mode==='gallery')gallery()
 if(mode==='compare')resize()
 if(mode==='play'){measureFrame();paint();bindWriting();filterMaterials();setupVideo();labBind();if(singleStudy&&current==='Q2'&&device===1)applyStudyMode()}
 if(mode==='play'&&current==='L2'&&document.querySelector('.desk .lectureBar')){
  document.querySelector('.desk .lectureBar').scrollIntoView({block:'start'})
 }else if(mode==='play'&&authenticated&&innerWidth<900)document.querySelector('.desk .screen')?.scrollIntoView()
 else if(mode==='play')window.scrollTo(0,0)
}
function strokes(){
 const key=current==='M2'?'material:'+(state.material||'공통수학 1 · 교재')+':42':current==='Q2'||current==='L4'&&state.noteOrigin==='Q2'?'answer-'+state.subject:current==='A5'?'test':'lecture'
 return state.strokes[key]??=[]
}
function paint(){
 const c=document.querySelector('.desk canvas.ink');if(!c)return
 const undo=document.querySelector('.desk [data-do=undo]')
 if(undo)undo.disabled=!strokes().length
 const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height)
 ctx.lineCap='round';ctx.lineJoin='round'
 for(const l of strokes()){
  ctx.globalCompositeOperation=l.eraser?'destination-out':'source-over';ctx.strokeStyle='#224ba6';ctx.lineWidth=(l.eraser?34:4)*c.width/840
  ctx.beginPath();for(const [x,y] of l.points)ctx.lineTo(x,y);ctx.stroke()
 }
 const xy=e=>[e.offsetX*c.width/c.clientWidth,e.offsetY*c.height/c.clientHeight]
 c.onpointerdown=e=>{if(!e.isPrimary)return;c.setPointerCapture(e.pointerId);if(undo)undo.disabled=false;strokes().push({eraser:state.erase,points:[xy(e)]});if(current!=='A5')state.pending=true;if(current==='M2')rememberWork('material')}
 c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){strokes().at(-1)?.points.push(xy(e));paint()}}
}
function setupVideo(){
 const v=document.querySelector('.desk video');if(!v)return
 v.onended=()=>{track(v);if(v.isConnected&&state.courseDemo){prepareCourse();navigate('L6')}};v.src=movie;v.onloadedmetadata=()=>v.currentTime=Math.min(v.duration,state.time)
 v.ontimeupdate=()=>{if(v.isConnected){track(v);state.time=v.currentTime;if(state.courseDemo)prepareCourse();if(!v.paused&&!state.complete&&v.currentTime>0)rememberWork('lesson');const time=document.querySelector('.desk .card .pill');if(time)time.textContent=stamp(state.time);if($('caption'))$('caption').textContent=(subs.find(s=>s.end>state.time)||subs.at(-1)).text}}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b)return
 const k=b.dataset.do
 if(model[k]&&b.closest('dialog'))$('dialog').close()
 if(current==='L1'&&k==='L2')state.courseDemo=false; if(model[k])navigate(k);else actions[k]?.(b.dataset.arg)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('dialog').open&&mode==='play'&&!document.fullscreenElement){
  if(current==='L2'&&state.notesOpen&&document.querySelector('.desk .lectureLayout'))actions.toggleNotes()
  else back()
 }
 if(e.key==='Enter'&&e.target.matches('[role=button]'))e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))
})
document.addEventListener('input',e=>{
 if(e.target.dataset.field==='query'){query=e.target.value;gallery()}else syncField(e.target)
})
document.addEventListener('change',e=>{
 if(e.target.id==='jump')jump(e.target.value)
 if(e.target.id==='roleFilter'){filterRole=e.target.value;gallery()}
})
function measureFrame(){
 const label=document.querySelector('.controls .resolution')
 if(label)label.textContent=(device===2?'웹 · 현재 창 '+innerWidth+'×'+innerHeight:devices[device]+' 기준')+' CSS px'
}
window.addEventListener('resize',()=>{
 if(!manualDevice&&device!==autoDevice()&&mode==='play'){
  const next=autoDevice()
  if([0,3].includes(next)&&[0,3].includes(device)){
   device=next
   document.querySelector('.desk .screen')?.classList.toggle('portrait',device===3)
   document.querySelectorAll('[data-do=device]').forEach(b=>b.classList.toggle('on',+b.dataset.arg===device))
  }else if(!document.querySelector('.desk video')){device=next;render()}
 }
 measureFrame();resize()
})
render()
