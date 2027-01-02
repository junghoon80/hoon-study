// The HTML uses verified local materials. The simulator experiment is separate.
const labNow=()=>state.packs?.[state.lab]
function labMedia(k,p,q){
 const m=p.material
 if(k===3){
  const point=x=>p.at===1?btn('labPick',x?'5~10초':'0~5초',q.pick===x?'on':'',x):''
  return '<svg aria-label="시간과 누적 이동 거리 그래프" role="img" viewBox="0 0 440 240"><g fill="none" stroke="#c2d4e3"><path d="M55 40H410M55 115H410M55 190H410M225 40V190M395 40V190" stroke-dasharray="5 5"/><path d="M55 26V190H415" stroke="#4b607b"/></g><g font-size="14" fill="#23435c"><text x="16" y="17">누적 이동 거리 (m)</text><text x="21" y="45">'+m.d+'</text><text x="21" y="120">'+m.d/2+'</text><text x="50" y="211">0</text><text x="219" y="211">5</text><text x="385" y="211">10</text><text x="350" y="234">시간 (초)</text></g><path d="M55 190L225 40H395" stroke="#117969" fill="none" stroke-width="5"/><g fill="#117969"><circle cx="55" cy="190" r="6"/><circle cx="225" cy="40" r="6"/><circle cx="395" cy="40" r="6"/></g></svg>'+row(point(0),point(1))+table([['시간 (초)','0','5','10'],['거리 (m)','0',m.d,m.d]])
 }
 if(k===4){
  const cells=m.map(([pop,area],i)=>{
   const d=pop/area,rank=d>=2000?3:d>=1000?2:1
   return btn('labPick','ABC'[i]+'<small>'+'●'.repeat(rank)+'</small>','region tone'+rank+(q.pick===i?' picked':''),i).replace('<button ','<button '+(p.at>1?'disabled ':'')+'aria-label="지역 '+'ABC'[i]+' 범례 '+rank+'" ')
  })
  return wrap('miniMap',...cells)+'<small>가상 지역 · 면적 비례 아님 · 인구 밀도 (명/km²)</small>'+wrap('legend','● 1,000 미만　 ●● 1,000 이상 2,000 미만　 ●●● 2,000 이상')+table([['지역','인구 (명)','면적 (km²)'],...m.map(([pop,area],i)=>['ABC'[i],pop.toLocaleString('en-US'),area])])
 }
 if(k===1)return stack('<b>'+(p.at===0?'두 문장을 듣고 답해요.':'관계절과 선행사')+'</b>','<audio id="labSound" controls preload="metadata" aria-label="영어 기준 음성" src="'+voiceSample+'"></audio>',p.at===0&&!q.checked&&!q.assisted?'<small>듣기를 마치면 답을 확인할 수 있어요.</small>'+btn('labScript','대본으로 연습하기'):'<p lang="en">'+m+'</p>',q.assisted?pill('대본 도움 · 점수 제외'):'')
 if(k===2)return stack('<b>이차함수와 직선</b>',note('그래프의 교점과 서로 다른 실근의 개수를 연결해 보세요.'),'<p>'+esc(q.title)+'</p>')
 return m.map((s,i)=>btn('labMark','<b>'+String(i+1).padStart(2,'0')+'</b><span>'+s+'</span>',q.mark===i?'lineMark chosen':'lineMark',i)).join('')+'<small>문장을 눌러 근거를 표시해요.</small>'
}
function labPanel(){
 const k=state.lab,p=labNow()
 if(!p)return note('단원을 다시 확인해 주세요.')+btn('labExit','문제집')
 const q=p.items[p.at],fixed=q.key!==undefined
 const tabs=row(...subjects.map((s,i)=>btn('labGo',s,i===k?'on':'',i)))
 const nav=row(...p.items.map((a,i)=>btn('labAt',String(i+1)+(a.checked?' ✓':''),p.at===i?'on':'',i)),btn('labSummary','결과'))
 const provenance=['자체 지문','자체 제작 음성','검산한 수학 문제','자체 운동 자료','가상 지역 통계','사건 요약'][k]
 const material=card(provenance,wrap('labDoc',labMedia(k,p,q)))
 const answer=q.options?stack(...q.options.map((s,i)=>btn('labPick',String.fromCharCode(65+i)+'　'+s,'labOption '+(q.pick===i?'on':''),i))):
 fixed?'<label>답안 '+(q.unit?'('+q.unit+')':'')+'<input id="labText" aria-label="답안" value="'+esc(q.text)+'" inputmode="'+(q.unit?'text':'decimal')+'" placeholder="숫자 또는 단위 포함"></label>':
 q.kind==='말하기'?stack(note('녹음은 이 화면에서만 재생해요. 화면을 떠나면 삭제돼요.'),row(btn('labRecord','녹음 시작'),btn('labStop','정지')), '<audio controls id="labMine" aria-label="내 녹음" hidden></audio>','<small id="micState" role="status">마이크를 쓸 수 없으면 소리 내어 연습해요.</small>'):
 '<textarea id="labText" aria-label="내 문장" rows="3" placeholder="내 문장을 적어 보세요.">'+esc(q.text)+'</textarea>'
 const result=q.checked?wrap('labReview','<b>'+(q.assisted?'대본 연습':fixed?q.correct?'정답이에요':'다시 살펴봐요':q.kind==='말하기'?'자기 점검 · 점수 제외':'작성 기준 · 점수 제외')+'</b><p>'+esc(q.why)+'</p>',q.feedback?note(q.feedback):'',btn('labRetry','다시 풀기')):''
 const body=stack(pill(q.kind),'<h3>'+(k===2?'자료 속 문제의 답을 구하세요.':esc(q.title))+'</h3>',answer,'<small id="labError" role="alert"></small>',result||primary('labCheck',fixed?'답 확인':'점검 기준 보기'),row(p.at?btn('labAt','이전','',p.at-1):'',p.at<4?btn('labAt','다음 문항 →','',p.at+1):btn('labSummary','결과 보기')))
 return wrap('subjectLab',wrap('line',tabs,btn('labExit','문제집으로')),wrap('line','<h2>'+lessonUnits[k]+'</h2>',nav),twins(material,card('',body)),wrap('line','<small>단원 연습 · 강의 원문과 별도로 만든 자료예요.</small>',row([0,3,4].includes(k)?btn('labExtra','추가 문제'):'',btn('labSource','강의 확인 기록'),[3,4].includes(k)?btn('labChange','자료 바꿔 풀기'):'')))
}
let recording,labStream,labURL
function clearLabMedia(){
 if(recording?.state==='recording'){recording.onstop=null;recording.stop()}
 labStream?.getTracks().forEach(t=>t.stop())
 if(labURL)URL.revokeObjectURL(labURL)
 recording=labStream=labURL=null
}
function labBind(){
 const p=labNow()
 if(!p||!document.querySelector('.desk .subjectLab'))return
 const q=p.items[p.at],field=$('labText'),audio=$('labSound')
 if(field){
  field.readOnly=!!q.checked
  field.oninput=()=>{q.text=field.value}
 }
 if(audio){
  audio.onloadedmetadata=()=>{if(q.position&&!q.heard)audio.currentTime=q.position}
  audio.ontimeupdate=()=>{q.position=audio.currentTime}
  audio.onended=()=>{
   let heard=0
   for(let i=0;i<audio.played.length;i++)heard+=audio.played.end(i)-audio.played.start(i)
   q.heard=heard>=audio.duration*0.9
   if(!q.heard)$('labError').textContent='건너뛴 부분까지 다시 들어 보세요.'
  }
  audio.onerror=()=>{$('labError').textContent='음원을 재생하지 못했어요. 대본 연습으로 전환할 수 있어요.'}
 }
}
const labActions={
 labGo(n){
  state.lab=state.subject=+n
  state.packs??={}
  state.packs[n]??=subjectPack(+n)
  state.labOpen=true
  if(current!=='Q1')navigate('Q1');else render()
 },
 labExit(){state.labOpen=false;render()},
 labAt(n){$('dialog').close();labNow().at=+n;render()},
 labPick(n){
  const p=labNow(),q=p.items[p.at]
  if(q.checked)return say('다시 풀기를 선택해 주세요.')
  q.pick=+n
  if(state.lab===1){
   document.querySelectorAll('.desk .labOption').forEach(b=>b.classList.toggle('on',+b.dataset.arg===+n))
  }else render()
 },
 labMark(n){
  const p=labNow(),q=p.items[p.at]
  q.mark=q.mark===+n?null:+n
  if(state.lab===0&&p.at<2&&!q.checked)q.pick=q.mark
  render()
 },
 labChange(){popup(stack('<h2>새 자료로 시작할까요?</h2>',note('이 과목의 연습 답안 5개가 초기화돼요.'),primary('labReset','새 자료로 시작')))},
 labReset(){$('dialog').close();state.packs[state.lab]=subjectPack(state.lab,1-labNow().variant);render()},
 labRetry(){
  const p=labNow(),q=p.items[p.at]
  q.checked=false;q.assisted=false;q.heard=false;q.position=0;q.pick=null;q.feedback=''
  render()
 },
 labScript(){const p=labNow();p.items[p.at].assisted=true;render()},
 labExtra(){
  const p=labNow(),m=p.material
  const data=state.lab===0?['조사에서 더 공부할 공간을 찾는다고 말한 학생은 몇 명인가요?',42,'명','두 번째 문장의 응답 인원을 확인해요.']:
   state.lab===3?['처음 5초 동안의 이동 거리는 몇 m인가요?',m.d,'m','5초일 때의 누적 거리에서 시작점의 거리를 빼요.']:
   ['A지역과 B지역의 면적 차이는 몇 km²인가요?',Math.abs(m[0][1]-m[1][1]),'km²','두 지역의 면적 중 큰 값에서 작은 값을 빼요.']
  p.extra={key:data[1],unit:data[2],why:data[3]}
  popup(stack(pill('AI 초안 검토 후 편집 · 별도 연습'),'<h3>'+data[0]+'</h3>',note(state.lab===0?m[1]:state.lab===3?'0초에 0 m, 5초에 '+m.d+' m를 기록했어요.':'면적 · A '+m[0][1]+' km², B '+m[1][1]+' km²'),
  '<input id="extraAnswer" aria-label="추가 문제 답안" placeholder="답을 입력해 주세요.">',primary('checkExtra','답 확인'),'<div id="extraResult" role="status"></div>'))
 },
 checkExtra(){
  const q=labNow().extra,ok=matchQuantity(q,$('extraAnswer').value)
  $('extraResult').textContent=ok===null?'숫자와 단위를 확인해 주세요.':(ok?'정답이에요. ':'다시 확인해요. ')+q.why
 },
 labSource(){
  const src=subjectSources[state.lab]
  popup(stack('<h2>강의 확인 기록</h2>',esc(src.title),...src.frames.map(f=>note(Math.round(f.end)+'초 · '+(f.tags.join(' · ')||'일치하는 핵심어 없음'))),'<small>영상의 두 구간에서 문자 단서를 확인했어요. 문제는 검토한 단원 자료로 구성했어요.</small>','<a target="_blank" rel="noopener noreferrer" href="'+esc(src.url)+'">EBSi 공식 강의 열기 ↗</a>'))
 },
 labCheck(){
  const p=labNow(),q=p.items[p.at],error=$('labError')
  if(q.kind==='말하기'&&recording?.state==='recording'){error.textContent='녹음을 먼저 정지해 주세요.';return}
  if(q.kind==='듣기'&&!q.heard&&!q.assisted){error.textContent='끝까지 듣거나 대본 연습을 선택하세요.';return}
  if(q.options){
   if(q.pick==null){error.textContent='답을 골라 주세요.';return}
   q.correct=q.pick===q.key
  }else if(q.key!==undefined){
   q.correct=matchQuantity(q,q.text||'')
   if(q.correct==null){error.textContent='수치와 요청한 단위를 확인해 주세요. 오답으로 기록하지 않았어요.';return}
  }else if(q.kind!=='말하기'){
   if(!q.text?.trim()){error.textContent='먼저 한 문장을 작성해 주세요.';return}
   if(q.kind==='영작'){
    const missing=['girl','who','sang','friend'].filter(w=>!q.text.toLowerCase().split(/[^a-z]+/).includes(w))
    q.feedback=missing.length?'확인할 표현 · '+missing.join(', '):'핵심 표현 4개가 있어요. 예문과 어순을 비교해 보세요.'
   }
  }
  q.checked=true;render()
 },
 labSummary(){
  const p=labNow(),done=p.items.filter(q=>q.checked),auto=done.filter(q=>q.key!==undefined&&!q.assisted)
  popup(stack('<h2>'+subjects[state.lab]+' · 연습 결과</h2>',note('정답 '+auto.filter(q=>q.correct).length+' / 자동 채점 '+auto.length+'　·　자기 점검 및 도움 '+(done.length-auto.length)+'　·　미완료 '+(5-done.length)),...p.items.map((q,i)=>go('labAt',(i+1)+'번 · '+(!q.checked?'미완료':q.key===undefined||q.assisted?'점수 제외':q.correct?'정답':'오답'),esc(q.title),i))))
 },
 async labRecord(){
  const status=$('micState')
  if(recording?.state==='recording')return
  clearLabMedia()
  try{
   $('labSound').pause()
   const stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(!status.isConnected||labStream){stream.getTracks().forEach(t=>t.stop());return}
   labStream=stream
   const rec=recording=new MediaRecorder(stream),parts=[]
   rec.ondataavailable=e=>parts.push(e.data)
   rec.onstop=()=>{
    stream.getTracks().forEach(t=>t.stop())
    if(!status.isConnected||rec!==recording)return
    const mine=$('labMine')
    mine.src=labURL=URL.createObjectURL(new Blob(parts,{type:rec.mimeType}))
    mine.hidden=false;status.textContent='내 녹음과 기준 음성을 번갈아 들어 보세요.'
   }
   rec.start();status.textContent='● 녹음 중 · 30초 후 자동 정지해요.'
   setTimeout(()=>{if(rec.state==='recording')rec.stop()},30000)
  }catch{clearLabMedia();status.textContent='마이크 사용 불가 · 녹음 없이 따라 읽어도 돼요.'}
 },
 labStop(){if(recording?.state==='recording')recording.stop()}
}
