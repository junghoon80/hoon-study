const $=id=>document.getElementById(id)
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(key,label,arg='',kind='',disabled=false)=>'<button data-act="'+key+'" data-n="'+arg+'" class="'+kind+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
const studentOnly=location.hash.startsWith('#student')
const demo=location.pathname.endsWith('hoon-recovery.html')||location.hash.startsWith('#demo')
const key=demo?'hstudy-repair-demo':'hstudy-bank-1'
let persistent=false,stored={}
try{stored=JSON.parse(localStorage.getItem(key)||'{}');persistent=true}catch{}
const bank=bankEngine(catalog(drafts),stored)
if(demo)seedRepair(bank)
const crossEntry=location.pathname.endsWith('hoon-cross.html')
let recoveryRole=location.pathname.endsWith('hoon-quality.html')?'quality':crossEntry?'cross':location.hash.startsWith('#parent')?'parent':demo?'student':''
let focusNo=0
function showRepair(){
 $('app').innerHTML=repairView(bank,['ai','cross','quality'].includes(recoveryRole)?'review':recoveryRole,s,recoveryRole,lab,true,focusNo)
 if(studentOnly||location.hash.startsWith('#parent'))document.querySelector('nav').innerHTML=studentOnly?'<button data-r="back">문제은행</button>':''
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-r]')
 if(!b)return
 const action=b.dataset.r,no=Number(b.dataset.no),n=Number(b.dataset.value)
 if(action==='back'){recoveryRole='';return render()}
 if(action==='subject'){s=no;focusNo=0}
 else if(action==='pick')focusNo=no
 else if(Object.hasOwn(roles,action)){
  recoveryRole=action;focusNo=no||0
 }else{
  const ok=change(bank,['ai','cross','quality'].includes(recoveryRole)?'review':recoveryRole,s,{action,no,n,note:$('reason')?.value,confirmed:$('confirmed')?.checked,override:$('override')?.checked},lab)
  if(!ok){$('warning').textContent='처리 상태, 확인란과 사유를 확인해 주세요.';return}
  if(action==='answer'||action==='start')focusNo=0
  save()
 }
 showRepair()
})
let s=Number(location.hash.split('-')[1]??(crossEntry?3:demo?2:0))||0
if(!subjects[s])s=0
let mode=studentOnly?'plan':'review',filter='pending',selected='',high=false,size=15,weak=null,sourceSeen=false
const statusLabel={approved:'승인',pending:'검토 대기',discarded:'폐기'}
const status=(r)=>{const x=bank.get(r.id);return x.status==='approved'&&!bank.eligible(r.id)?'pending':x.status}
const chip=(text,k='neutral')=>'<span class="chip '+k+'">'+esc(text)+'</span>'
const items=()=>bank.rows.filter(r=>r.s===s)
const track=()=>weak??bank.weakSkill(s)??0
function save(){
 try{localStorage.setItem(key,JSON.stringify(bank.data))}catch{persistent=false}
}
function notice(text){
 $('toast').textContent=text
 clearTimeout(notice.timer);notice.timer=setTimeout(()=>$('toast').textContent='',2900)
}
function review(){
 const all=items(),shown=all.filter(r=>status(r)===filter)
 const r=shown.find(r=>r.id===selected)||shown[0]
 selected=r?.id||''
 const list=shown.map(a=>btn('select','<small>'+a.id+'　'+levels[a.l]+' · '+skills[s][a.skill]+'</small><b>'+esc(bank.get(a.id).d.question)+'</b><small>'+(a.draft?'기기 내 AI':'편성용 예시')+'　'+(checkItem(a,bank.get(a.id).d).length?'수정 필요':'기준 일치')+'</small>',a.id,'entry '+(a===r?'selected':''))).join('')
 return '<div class="heading"><div><small>콘텐츠 관리　/　'+subjects[s]+'</small><h1>문제 검토함</h1></div><span>승인 예시 54개와 실제 AI 초안 1개로 검증해요.</span></div>'+
 '<div class="review"><aside class="box"><div class="tabs">'+['pending','approved','discarded'].map(f=>btn('filter',statusLabel[f]+' '+all.filter(a=>status(a)===f).length,f,filter===f?'active':'')).join('')+'</div><div class="list">'+(list||'<p>이 상태의 문항이 없어요.</p>')+'</div></aside>'+
 (r?detail(r):'<div class="box pad"><h2>검토할 문항이 없어요.</h2>'+btn('filter','승인본 보기','approved')+'</div>')+'</div>'
}
const checks=['발문과 선지','정답과 해설','출처 ID']
function detail(r){
 const x=bank.get(r.id),d=x.d,issues=checkItem(r,d),pending=status(r)==='pending',dead=x.status==='discarded'
 const groups=[issues.filter(i=>/발문|선지/.test(i)),issues.filter(i=>/정답|해설/.test(i)),issues.filter(i=>/출처|누락/.test(i))]
 return '<article class="box pad"><div class="row">'+chip(statusLabel[status(r)],status(r))+chip(r.draft?(x.v===1?'기기 내 AI 초안':'AI 초안 수정본'):'편성용 승인 예시')+'<small>'+r.id+' · v'+x.v+'</small><div class="grow"></div>'+btn('audit','이력 '+x.log.length)+'</div>'+
 '<p class="material">'+esc(r.material)+'</p><h2>'+esc(d.question)+'</h2><div class="pair"><div>제시 정답　<b>'+esc(d.answer)+'</b></div><div>오답 선지　<b>'+esc(d.alternative)+'</b></div></div>'+
 '<p class="reason">'+esc(d.reason)+'</p><div class="tests">'+groups.map((g,i)=>'<div class="'+(g.length?'warn':'pass')+'"><b>'+(g.length?'! ':'✓ ')+checks[i]+'</b><small>'+esc(g.join(' · ')||(i===1?'대조 답 '+solve(r):i===2?'등록 자료 일치':'기준안 일치'))+'</small></div>').join('')+'</div>'+
 '<div class="row evidence"><small>'+esc(d.source||'출처 없음')+'</small>'+btn('source',sourceSeen?'근거 다시 보기':'근거 확인 →')+'</div>'+
 (pending&&r.draft&&!crossAudit(r,lab)?'<p class="material">기준안과 검토 AI가 달라요. 정답과 오답을 직접 재검증하고 근거를 남겨 주세요.</p><label><input type="checkbox" id="override"> AI 불일치 원인을 재검산했어요.</label>':'')+
 (pending?'<div class="confirm"><label><input id="sourceOK" type="checkbox" '+(sourceSeen?'checked':'disabled')+'>자료 대조</label><label><input id="contentOK" type="checkbox">정답·오답과 해설 확인</label></div>':'')+
 (dead?'<p>폐기 사유 · '+esc(x.log.at(-1).comment)+'</p>':'<div class="actions">'+btn('discard','폐기','','danger')+btn('edit','수정')+'<div class="grow"></div>'+(pending?btn('approve',issues.length?'승인 차단':'승인하기','','primary',true):chip('수정 시 즉시 승인 해제'))+'</div>')+'</article>'
}
function showModal(title,body,tools=''){
 $('dlg').innerHTML='<div class="row"><h2>'+title+'</h2><div class="grow"></div>'+btn('close','닫기')+'</div>'+body+'<p role="alert" id="warning"></p><div class="row">'+tools+'</div>'
 if(!$('dlg').open)$('dlg').showModal()
}
const labels={question:'발문',answer:'정답',alternative:'오답 선지',reason:'해설',source:'출처 ID'}
function editBox(r){
 const d=bank.get(r.id).d
 showModal('문항 수정','<p>수정하면 기존 승인이 해제돼요. 기준안에 없는 새 표현은 보류해요.</p>'+btn('reference','검산한 기준안 불러오기')+
 editable.map(k=>'<label>'+labels[k]+'<textarea rows="'+(['answer','alternative','source'].includes(k)?1:2)+'" id="f-'+k+'">'+esc(d[k])+'</textarea></label>').join('')+
 '<label>수정 사유<input id="comment" placeholder="어떤 오류를 고쳤나요?"></label>',btn('commit','저장하고 재검토','edit','primary'))
}
function sourceBox(r){
 const ctx=sources[s]
 showModal('근거와 정답 대조','<p class="material">'+esc(r.evidence)+'</p><b>'+esc(r.ref.source)+'</b><p>'+esc(r.ref.reason)+'</p>'+
 (s===5?'<a target="_blank" rel="noopener" href="'+historyURL+'">우리역사넷 근대 연표 ↗</a>':'<p>자체 제작 자료예요. 외부 강의에서 문제를 옮기지 않았어요.</p>')+
 '<hr><small>과목별 이전 강의 실험 · 문항 출처와 구분해요.</small><p>'+esc(ctx.title)+'</p><a href="'+esc(ctx.url)+'" target="_blank" rel="noopener">EBSi 공식 페이지 ↗</a>',
 btn('sourceAccept','자료와 근거를 대조했어요','','primary',bank.get(r.id).d.source!==r.ref.source))
}
function auditBox(r){
 showModal('검토 이력',bank.get(r.id).log.slice().reverse().map(e=>'<section><b>v'+e.v+'　'+esc(e.event)+'</b><small>　'+esc(e.at?new Date(e.at).toLocaleString('ko-KR'):'초기 상태')+'</small><p>'+esc(e.comment)+'</p>'+
 (e.before?editable.filter(k=>e.before[k]!==e.d[k]).map(k=>'<p>'+labels[k]+' · '+esc(e.before[k])+' → '+esc(e.d[k])+'</p>').join(''):'')+'</section>').join(''))
}
function planScreen(){
 const set=bank.plan(s,high,size,track()),available=bank.pool(s),prior=bank.data.sessions[s]
 const count=set.refs.filter(t=>bank.lookup.get(t.id).skill===track()).length
 const shortage=set.missing.map((m,i)=>m?levels[i]+' '+m+'개 부족':'').filter(Boolean)
 const toggle=(k,text,n,on)=>btn(k,text,n,on?'selected':'')
 return '<div class="heading"><div><small>학생　/　'+subjects[s]+'</small><h1>맞춤 문제집</h1></div>'+chip('승인 문항 '+available.length+'개','approved')+'</div>'+
 '<div class="plans"><article class="box pad"><h2>학습 수준</h2><div class="pair">'+toggle('level','기초 보강 · 예시 40%',0,!high)+toggle('level','심화 도전 · 예시 90%',1,high)+'</div>'+
 '<h2>오답 집중</h2><small>'+(weak!==null?'직접 선택한 유형을 우선해요.':bank.weakSkill(s)!==null?'현재 오답이 가장 많은 유형을 반영했어요.':'아직 오답이 없어 첫 유형을 예시로 골랐어요.')+'</small><div class="row choices">'+skills[s].map((t,i)=>toggle('weak',t,i,track()===i)).join('')+'</div>'+btn('auto','내 오답으로 다시 추천')+
 '<h2>문제 수</h2><div class="pair">'+[15,30].map(n=>toggle('size',n+'문항',n,size===n)).join('')+'</div></article>'+
 '<article class="box pad"><small>편성 미리보기</small><h1>'+subjects[s]+' '+size+'문항</h1><div class="meter">'+set.quota.map(n=>'<i style="flex:'+n+'"></i>').join('')+'</div>'+
 set.quota.map((n,i)=>'<div class="line"><b>'+levels[i]+' '+n+'문항</b><small>승인 '+available.filter(r=>r.l===i).length+'개</small></div>').join('')+
 '<p class="material">'+(shortage.length?shortage.join(' · ')+'<br>문항을 반복하거나 미승인본으로 채우지 않아요.':skills[s][track()]+' 유형 '+count+'개를 포함했어요.')+'</p>'+
 btn('start','새 문제집 만들기 →','','primary wide',!!shortage.length)+
 (prior?bank.valid(prior)?btn('resume','이어서 풀기 · '+(prior.cursor+1)+'번','','wide'):'<p class="warn">이전 세트의 승인이 바뀌었어요. 새로 편성해 주세요.</p>':'')+'</article></div>'
}
function session(){
 const set=bank.data.sessions[s]
 if(!bank.valid(set)){mode='plan';return planScreen()}
 const n=set.cursor,t=set.refs[n],r=bank.lookup.get(t.id),d=bank.get(r.id).d
 const chosen=set.answers[n],keyIndex=correctIndex(r.id),answered=chosen!==undefined
 const total=Object.keys(set.answers).length,correct=set.refs.filter((ref,i)=>set.answers[i]===correctIndex(ref.id)).length
 return '<div class="heading"><h1>'+subjects[s]+'　'+(n+1)+' / '+set.n+'</h1>'+btn('plan','편성으로 돌아가기')+'</div><div class="plans"><article class="box pad">'+chip(levels[r.l])+' '+chip(skills[s][r.skill])+'<p class="material">'+esc(r.material)+'</p><h2>'+esc(d.question)+'</h2>'+
 [0,1].map(i=>btn('answer',(i?'②　':'①　')+esc(keyIndex===i?d.answer:d.alternative),i,'wide option '+(chosen===i?'selected':''),answered)).join('')+
 (answered?'<p class="material">'+(chosen===keyIndex?'정답이에요. ':'오답이에요. ')+esc(d.reason)+'</p>'+button('student','이 문제 신고',bank.data.attempts.findLast(a=>a.id===r.id)?.no):'')+
 '<div class="row">'+btn('at','이전',n-1,'',n===0)+btn('at','다음',n+1,'primary',n===set.n-1)+'</div><small>'+esc(d.source)+' · v'+t.v+'</small></article>'+
 '<aside class="box pad"><h2>전체 문항</h2><p>정답 '+correct+' · 오답 '+(total-correct)+' · 미응답 '+(set.n-total)+'</p><div class="grid">'+set.refs.map((ref,i)=>btn('at',String(i+1)+(i in set.answers?set.answers[i]===correctIndex(ref.id)?' ✓':' ×':''),i,i===n?'active':'')).join('')+'</div></aside></div>'
}
function render(){
 if(recoveryRole)return showRepair()
 $('toast').textContent=''
 sourceSeen=false
 $('app').innerHTML='<header><strong><i>h</i> H:Study <span>문제은행</span></strong><nav>'+(!studentOnly?btn('review','문항 검토','',mode==='review'?'active':''):'')+btn('plan','학생 문제집','',mode!=='review'?'active':'') +button('student','풀이 기록·신고')+(!studentOnly?button('review','신고 검토')+button('ai','AI 검증')+button('cross','강의 교차 검증')+button('quality','자동 수정'):'')+'</nav></header>'+
 '<main><div class="subjects">'+subjects.map((t,i)=>btn('subject',t,i,s===i?'current':'')).join('')+'</div>'+(mode==='review'?review():mode==='plan'?planScreen():session())+'<footer>목업 · '+(persistent?'이 브라우저에 저장해요.':'현재 화면에서만 유지해요.')+(!studentOnly&&!demo?' <a href="hoon-field.html" target="_blank" rel="noopener">강의 18편 · 검증 통과 문제집</a>　<a href="hoon-recovery.html" target="_blank" rel="noopener">채점 오류 복구 체험</a>':'')+' 실제 학생 정보는 입력하지 마세요.</footer></main>'
}
function canApprove(){
 const r=bank.lookup.get(selected)
 return mode==='review'&&(!$('override')||$('override').checked)&&r&&sourceSeen&&$('sourceOK')?.checked&&$('contentOK')?.checked&&!checkItem(r,bank.get(selected).d).length
}
function refresh(){
 const b=document.querySelector('[data-act=approve]')
 if(b)b.disabled=!canApprove()
}
document.addEventListener('change',refresh)
function createSet(){
 if(!bank.start(s,high,size,track()))return notice('승인 문항이 부족해요.')
 save();mode='session';render()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!b||b.disabled)return
 const k=b.dataset.act,a=b.dataset.n,n=Number(a),r=bank.lookup.get(selected),x=bank.get(selected)
 const close=()=>$('dlg').close()
 if(k==='close')return close()
 if(k==='subject'){s=n;weak=null;filter='pending';selected='';if(mode==='session')mode='plan'}
 else if(k==='plan'){mode='plan';weak=null}
 else if(k==='level')high=!!n
 else if(k==='size')size=n
 else if(k==='weak')weak=n
 else if(k==='auto')weak=null
 else if(k==='start'){
  if(bank.valid(bank.data.sessions[s]))return showModal('새로 편성할까요?','<p>이 과목의 이전 풀이를 교체해요. 오답 유형은 유지해요.</p>',btn('replace','새로 만들기','','primary'))
  return createSet()
 }else if(k==='replace'){close();return createSet()}
 else if(k==='resume'&&bank.valid(bank.data.sessions[s]))mode='session'
 else if(k==='at'&&mode==='session'){const set=bank.data.sessions[s];if(set?.refs[n])set.cursor=n;save()}
 else if(k==='answer'&&mode==='session'){bank.answer(s,bank.data.sessions[s].cursor,n);save()}
 else if(studentOnly)return
 else if(k==='review'){mode='review';filter='pending';selected=''}
 else if(mode!=='review')return
 else if(k==='filter'){filter=a;selected=''}
 else if(k==='select')selected=a
 else if(k==='audit')return auditBox(r)
 else if(k==='source')return sourceBox(r)
 else if(k==='sourceAccept'){
  close();sourceSeen=true
  if($('sourceOK')){$('sourceOK').disabled=false;$('sourceOK').checked=true}
  refresh();return
 }else if(k==='edit')return editBox(r)
 else if(k==='reference'){
  for(const name of editable)$('f-'+name).value=r.ref[name]
  $('comment').value='기준안 대조 · '+checkItem(r,x.d).join(', ')
  return
 }else if(k==='approve'||k==='discard'){
  if(k==='approve'&&!canApprove())return
  return showModal(k==='approve'?'승인 확인':'문항 폐기', '<p>'+r.id+' · v'+x.v+'　'+(k==='approve'?'이 버전을 학생 문제집에 사용할 수 있어요.':'기존 세트에서도 차단돼요. 되돌릴 수 없어요.')+'</p><label>검토 사유<input id="comment" placeholder="검토 내용을 적어 주세요."></label>',btn('commit',k==='approve'?'승인 확정':'폐기 확정',k,k==='approve'?'primary':'danger'))
 }else if(k==='commit'){
  const d=a==='edit'?Object.fromEntries(editable.map(name=>[name,$('f-'+name).value.trim()])):undefined
  const ok=bank.commit(selected,a,{v:x.v,d,source:sourceSeen,content:!!canApprove(),comment:$('comment').value})
  if(!ok){$('warning').textContent='변경 내용과 검토 사유, 확인 항목을 다시 살펴보세요.';return}
  close();filter=status(r);save();notice(a==='edit'?'수정본을 다시 검토해 주세요.':a==='approve'?'승인했어요.':'폐기했어요.')
 }else return
 render()
})
addEventListener('storage',e=>{
 if(e.key!==key)return
 $('dlg').close()
 Object.assign(bank.data,JSON.parse(e.newValue||'{"changes":{},"sessions":{},"mistakes":{}}'))
 render()
})
render()
