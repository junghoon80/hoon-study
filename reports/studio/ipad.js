let singleStudy=false
function applyStudyMode(){
 const toggle=document.querySelector('.desk [data-do=studyMode]')
 if(!toggle)return
 toggle.textContent=singleStudy?'전체 펼치기':'한 문제씩 보기'
 toggle.setAttribute('aria-pressed',String(singleStudy))
 const screen=toggle.closest('.screen')
 screen.classList.toggle('oneProblem',singleStudy)
 for(const el of screen.querySelectorAll('[id^=problem]'))el.hidden=singleStudy&&el.id!=='problem'+state.focus
 if(singleStudy)screen.scrollIntoView({block:'start'})
}
// Remember unfinished work across a detour into a lesson.
function openBookWork(){
 const last=state.lastBook||(state.lastWork?.kind==='book'?state.lastWork:null)
 const book=state.sets[last?.index]
 if(!book||book.items.every(q=>q.submitted))return null
 const q=book.items[last.item]
 if(compactSet(book)&&q&&!q.submitted)return {last,book,item:last.item}
 const item=q&&!q.submitted&&!answered(q)&&(q.scratch.length||q.ink.length)
  ?last.item:book.items.findIndex(a=>!a.submitted&&!answered(a))
 return {last,book,item}
}
function paperPreview(q){
 const marks=q.scratch.length?q.scratch:q.ink
 if(!marks.length)return '<div class="paper emptyPaper">여기서 풀이를 시작해요.</div>'
 const width=q.scratch.length?sheetWidth(marks):360
 const top=q.scratch.length?Math.max(0,(q.scratch.at(-1).at(-1)?.y||0)-145):0
 const paths=marks.map(line=>'<polyline points="'+line.map(p=>Number(p.x)+','+Number(p.y)).join(' ')+'"/>').join('')
 return '<svg class="paper" viewBox="0 '+top+' '+width+' 180" role="img" aria-label="'+(q.scratch.length?'내 풀이 필기':'손글씨 답')+' 미리보기"><g fill="none" stroke="#204b9b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'+paths+'</g></svg>'
}
function tabletHome(){
 const work=openBookWork()
 let main=nextWork(),secondary=''
 if(work&&work.item>=0){
  const {book,last,item}=work,q=book.items[item],n=item+1
  const when=last.day===localDay(-1)?'어제':last.day===localDay()?'오늘':shortDay(last.day)
  const count=book.items.filter(a=>!a.submitted&&answered(a)).length
  const hasInk=q.scratch.length||q.ink.length
  main='<section class="folio">'+
   wrap('folioTop',wrap('line','<h2>'+heading(book)+'</h2>','<span>'+when+' '+last.time+' · '+last.device+'</span>'),
   '<div class="folioProgress" aria-hidden="true">'+book.items.map((a,i)=>'<i class="'+(i===item?'here':answered(a)?'wrote':'')+'"></i>').join('')+'</div>')+
   wrap('folioBody',wrap('line','<strong>'+n+'번 <span>/ '+book.items.length+'</span></strong>','<small>'+(hasInk?'풀이 중 · ':'')+'채점 전 '+count+'개</small>'),
   '<p>'+esc(q.prompt)+'</p>',hasInk?'<b>내 손필기</b>':'',paperPreview(q),
   primary('resumeBook',n+'번 이어 풀기　→'))+'</section>'
  if(state.lastWork?.kind==='lesson'&&!state.complete)secondary=go('L2','강의 이어보기',stamp(state.time))
  if(state.lastWork?.kind==='material')secondary=go('resumeMaterial','교재 이어보기',esc(state.lastWork.material||'공통수학 1 · 교재'))
 }
 const rest=remaining().length
 const today=state.log.filter(e=>e.day===localDay())
 const latest=today.at(-1)
 const links=[state.packs?.[state.lab]?go('labGo',subjects[state.lab]+' 단원 연습 이어 풀기',(state.packs[state.lab].at+1)+'번 / 5',state.lab):'',secondary,go('R6','학습 기록',latest?'오늘 '+latest.time+' · '+esc(latest.kind):'오늘 기록 없음')]
 if(state.job||state.recorded!=null)links.push(go(state.recorded!=null?'E6':'E3','시험지 등록과 리뷰',state.recorded!=null?'기록한 점수 보기':jobStatus()))
 if(state.shared)links.push(go('L3','가족이 공유한 강의'))
 return wrap('studyDesk',main,wrap('studyRail',dailyPlan(false),
  rest?go('R1','오답 복습',rest+'문제 남음'):'',...links))
}
function hintBox(q,j){
 return '<aside class="hintBox" id="hint'+j+'" hidden aria-label="'+(j+1)+'번 AI 힌트">'+
  wrap('line','<strong>AI 선생님 · '+(j+1)+'번</strong>',btn('hideHint','닫기','',j))+
  (state.off?note('개인 AI가 연결되지 않았어요. 직접 풀이를 계속할 수 있어요.')+btn('T3','다시 연결'):
  '<small>첫 힌트 · 예시</small><p>'+esc(q.hint)+'</p><details><summary>다음 힌트</summary><p>'+esc(active().adaptive?q.steps[0]:active().k===2?'꼭짓점과 양 끝의 x값을 식에 각각 넣고, 세 값을 비교해 보세요.':q.steps[0])+'</p></details><details><summary>풀이와 정답 보기</summary>'+q.steps.map(step=>'<p>'+esc(step)+'</p>').join('')+'</details>')+'</aside>'
}
function setHint(j,show){
 const box=$('hint'+j),button=document.querySelector('.desk [data-do=ask][data-arg="'+j+'"]')
 if(!box||!button)return
 if(!show)box.querySelectorAll('details').forEach(el=>el.open=false)
 box.hidden=!show
 button.setAttribute('aria-expanded',String(show))
 if(show){
  for(const previous of document.querySelectorAll('.desk .hintBox:not([hidden])')){
   if(previous!==box)setHint(previous.id.slice(4),false)
  }
  state.focus=+j
  if(!state.off)active().items[j].help=true
  box.querySelector('button').focus({preventScroll:true})
 }else button.focus({preventScroll:true})
}
function showTabletExample(){
 device=1
 state=initial()
 const book=sheet(2,10)
 state.sets=[book]
 for(const j of [0,2,3,4,5])book.items[j].value=book.items[j].key
 // Example handwriting in the same coordinates as the editable canvas.
 const lines=[
  [[42,33],[49,42],[63,56]],[[63,31],[41,58]],[[77,40],[100,39]],[[78,50],[99,49]],
  [[114,36],[119,30],[130,28],[136,34],[135,39],[114,56],[141,55]],
  [[155,42],[210,42]],[[198,34],[210,42],[198,50]],
  [[231,31],[242,48],[248,44],[257,28]],[[257,28],[248,56],[242,66],[232,67],[226,62]],
  [[274,39],[297,39]],[[275,48],[296,48]],[[311,29],[336,28],[326,41],[320,58]],
  [[44,106],[66,130]],[[64,104],[44,131]],[[81,113],[101,112]],[[81,122],[102,122]],
  [[130,104],[121,106],[116,119],[120,131],[130,132],[138,124],[137,110],[130,104]],
  [[152,117],[207,117]],[[196,109],[207,117],[196,125]],
  [[229,105],[238,121],[244,119],[253,103]],[[253,103],[245,131],[239,140],[232,141],[225,136]],
  [[268,114],[293,113]],[[268,123],[292,122]],
  [[308,110],[313,104],[323,103],[330,108],[329,115],[319,121],[319,126]],[[318,134],[319,135]]
 ]
 book.items[6].written=true
 book.items[6].scratch=lines.map(l=>l.map(([x,y])=>({x,y})))
 state.lastBook=state.lastWork={kind:'book',index:0,item:6,device:'iPad',day:localDay(-1),time:'21:32'}
 state.events=[{id:1,date:localDay()+'T16:30',author:'학생',title:'수학 학원',target:''},{id:2,date:localDay()+'T20:00',author:'학생',title:'영어 단어 복습',target:''}]
 state.serial=2
 jump('S1')
}
