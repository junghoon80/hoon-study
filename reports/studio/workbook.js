// Local practice sets. A submitted question is immutable, retries get a new sheet.
function exercise(k,n,hard=false){
 const a=2+n%3,b=1+n,t=5+n
 let prompt,key,hint,steps,why,errors={}
 if(k===2){
  const min=n%2===1,m=hard?2:1,left=m*a*a+b,right=m+b
  prompt='0 ≤ x ≤ '+(a+1)+' 에서 y = '+(hard?'2':'')+'(x − '+a+')² + '+b+' 의 '+(min?'최솟값':'최댓값')+'을 구하세요.'
  key=min?b:left
  hint='꼭짓점의 x좌표가 구간 안에 있나요? 양 끝에서도 값을 구해 보세요.'
  steps=['제곱한 값은 0 이상이므로 x = '+a+' 에서 가장 작아요.','왼쪽 끝은 '+m+' × '+a+'² + '+b+' = '+left+', 오른쪽 끝은 '+m+' × 1 + '+b+' = '+right+'예요.',[left,b,right].join(', ')+' 중 '+(min?'가장 작은':'가장 큰')+' 값은 '+key+'예요.']
  errors[right]='오른쪽 끝에서 구한 값과 같아요. 왼쪽 끝과 꼭짓점의 값도 비교해 봐요. '
  errors[min?left:b]=min?'왼쪽 끝에서 구한 값이에요. 꼭짓점에서 더 작아지는지 확인해 봐요. ':'꼭짓점의 값과 같아요. 여기서는 최댓값을 물었어요. '
  why=min?'끝값만 비교하면 구간 안에서 가장 낮은 꼭짓점을 놓쳐요.':'꼭짓점은 가장 낮은 곳이에요. 두 끝 중 꼭짓점에서 더 먼 쪽을 찾아요.'
 }else if(k===3||k===4){
  const speed=t*2,d=t*speed
  prompt=k===3?d+' m를 '+t+'초 동안 달렸어요. 평균 속력은 몇 m/s인가요?':'인구 '+d*100+'명, 면적 '+t+' km²인 지역의 1 km²당 인구는 몇 명인가요?'
  key=k===3?speed:speed*100
  hint=hints[k];why='단위당 값을 구할 때는 전체 양을 단위 수로 나눠요.'
  steps=[hint,(key*t)+' ÷ '+t+' = '+key]
 }else{
  const [q,yes,no,ex]=({
   0:[['독서는 어휘력을 높인다. 이 주장을 뒷받침하는 근거는?','독서 전후 어휘 시험 결과','도서관 주소','어휘력 변화를 측정해야 해요.'],['교내 자전거 거치대를 늘려야 한다. 적절한 근거는?','거치 공간 부족 실태 조사','급식 만족도','실제 수요가 공간보다 많은지 살펴요.'],['수면은 집중력을 높인다. 알맞은 근거는?','수면 시간별 집중력 실험','선호하는 과목 조사','수면 시간과 집중력의 관계를 봐요.']],
   1:['book','pen','bag','hat','coat','watch','ring'].map(x=>['The '+x+' that I bought is new. 관계절이 꾸미는 말은?',x,'I','that I bought가 앞의 명사 '+x+'을 꾸며요.']),
   5:[['먼저 일어난 사건은?','강화도 조약','갑오개혁','1876년과 1894년이에요.'],['먼저 일어난 사건은?','임오군란','갑신정변','1882년과 1884년이에요.'],['먼저 일어난 사건은?','갑신정변','대한제국 수립','1884년과 1897년이에요.']]
  })[k][n%(k===1?7:3)]
  prompt=q+'　① '+(n%2?no:yes)+'　② '+(n%2?yes:no);key=n%2+1
  hint=hints[k];steps=[ex,'정답은 '+yes+'예요.'];why=ex
 }
 return {prompt,errors,unit:k===3?'m/s':k===4?'명/km²':undefined,key:String(key),hint,steps,why,value:'',choice:[0,1,5].includes(k),ink:[],scratch:[],memo:[],reason:''}
}
function sheet(k=2,count=5,seed=0,hard=false){
 return {k,hard,seed,items:Array.from({length:count},(_,j)=>exercise(k,j+seed,hard))}
}
const active=()=>state.sets[state.index]
const answered=q=>q.value.trim()!==''
const validAnswer=(q,s)=>q.unit?matchQuantity(q,s)!==null:(q.choice?/^[12]$/:/^\d+$/).test(s.trim())
const right=q=>answered(q)&&(q.unit?matchQuantity(q,q.value)===true:Number(q.value)===+q.key)
const wrong=q=>q.submitted&&!right(q)
const remaining=()=>state.sets.flatMap(x=>x.items).filter(q=>wrong(q)&&!q.reviewed)
const heading=x=>x.adaptive?'EBSi · 이차방정식과 이차함수':x.exam?'시험 오답 · 19번':subjects[x.k]+' · '+topics[x.k]+(x.hard?' 심화':'')
const statusText=x=>x.items.filter(q=>q.submitted).length+' / '+x.items.length+'문제 채점'
function startSet(k,count,hard=false,retry=false){
 const seed=state.sets.reduce((v,x)=>x.k===k?Math.max(v,x.seed+x.items.length):v,0)
 const x=sheet(k,count,seed,hard)
 if(retry){
  x.source=[state.index,state.focus]
  if(k===2){
   const min=active().items[state.focus].prompt.includes('최솟값')
   const first=seed+(seed%2===Number(min)?0:1)
   x.items=x.items.map((_,j)=>exercise(k,first+j*2,hard))
   x.seed=first+count-1
  }
 }
 if(state.sets.length===1&&active().starter&&!active().items.some(q=>answered(q)||q.scratch.length||q.ink.length||q.help)&&!retry){
  x.seed=0;x.items=sheet(k,count,0,hard).items;state.sets=[]
 }
 state.index=state.sets.push(x)-1;state.focus=0;state.subject=k
 if(compactSet(x))markCursor(0)
 historyStack=['S1','Q1'];enter('Q2')
}
function pad(q,j,type,title){
 return '<div class="writing '+type+'"><div class="line"><small>'+title+'</small>'+btn('eraseLine','한 획 취소','subtle',j+'-'+type)+'</div><canvas data-writing="'+type+'" data-n="'+j+'" width="'+(type==='ink'?360:720)+'" height="180" aria-label="'+(j+1)+'번 '+title+'"></canvas></div>'
}
function bindWriting(){
 paperObserver.disconnect()
 updateCount()
 document.querySelectorAll('.desk [data-writing]').forEach(c=>{
  const j=+c.dataset.n,type=c.dataset.writing,q=active().items[j],lines=q[type],g=c.getContext('2d')
  if(c.closest('.mathPaper'))return bindPaper(c,q,j)
  if(type==='scratch'&&(sheetHeight(lines)>180||sheetWidth(lines)>720)){
   c.width=sheetWidth(lines)
   c.height=Math.min(8192,sheetHeight(lines));c.style.maxHeight='none'
  }
  function draw(){
   g.clearRect(0,0,c.width,c.height);g.strokeStyle='#204b9b';g.lineCap=g.lineJoin='round';g.lineWidth=4
   for(const l of lines){g.beginPath();for(const p of l)g.lineTo(p.x,p.y);g.stroke()}
  }
  function point(e){const r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}}
  if(c.closest('details')){draw();return}
  c.onpointerdown=e=>{if(!e.isPrimary)return;c.setPointerCapture(e.pointerId);lines.push([point(e)]);if(type!=='memo')rememberWork('book',j)}
  c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){lines.at(-1).push(point(e));draw()}}
  c.onpointerup=e=>{if(!c.hasPointerCapture(e.pointerId))return;lines.at(-1).push(point(e));draw();if(type==='ink')readAnswer(q,j);else if(type==='scratch')updateCount()}
  draw()
 })
}
function readAnswer(q,j){
 const result=readInk(q.ink).map(l=>l.text).join('?')
 q.unclear=q.ink.length>0&&!/^\d+$/.test(result)
 q.value=q.unclear?'':result
 const input=$('answer'+j)
 if(input){$('error'+j).textContent=q.unclear?answerError(q):'';input.setAttribute('aria-invalid',String(q.unclear));input.value=q.value;input.placeholder=q.unclear?'다시 써 주세요':'답'}
 updateCount()
}
function updateCount(){
 const n=active().items.filter(q=>!q.submitted&&answered(q)).length
 document.querySelectorAll('.desk .gradebar [data-do=locate]').forEach(b=>{
  const q=active().items[b.dataset.arg]
  if(b.closest(".courseBar"))return
  b.dataset.filled=answered(q)
  b.dataset.ink=!!q.scratch.length
  b.setAttribute('aria-description',(q.submitted?'채점 완료':answered(q)?'답 작성':q.scratch.length?'풀이 있음':'미응답'))
 })
 const grade=document.querySelector('.desk [data-do=grade]')
 if(grade)grade.disabled=!n&&!active().items.some(q=>!q.submitted&&q.unclear)
 if($('filled'))$('filled').textContent=n?n+'문제 채점하기':'한 번에 채점'
}
function answerError(q){
 return q.unit?'숫자와 단위('+q.unit+')를 확인해 주세요.':q.choice?'1 또는 2를 입력해 주세요.':'숫자로 다시 입력해 주세요.'
}
function problem(q,j,d){
 const num=j+1
 if(q.submitted)return '<div id="problem'+j+'">'+go('explain',num+'번 · '+(right(q)?'정답':'오답'),q.prompt,j)+'</div>'
 const input='<input aria-describedby="error'+j+'" id="answer'+j+'" aria-label="'+num+'번 답" inputmode="'+(q.unit?'text':'numeric')+'" data-answer="'+j+'" placeholder="'+(q.unclear?'다시 써 주세요':'답')+'" value="'+esc(q.value)+'">'
 return '<section class="problem" id="problem'+j+'">'+twins(stack(row(pill(String(num).padStart(2,'0')),q.choice?'객관식':q.written?'서술형':'단답형',(d===1?btn('ask','AI 힌트','subtle',j).replace('<button ','<button aria-expanded="false" aria-controls="hint'+j+'" '):btn('ask','AI 힌트','subtle',j))),'<h3>'+q.prompt+(q.written?' 풀이 과정을 함께 쓰세요.':'')+'</h3>',d===1&&active().k===2?mathPaper(j):pad(q,j,'scratch','풀이 공간')),wrap('response',d===1?hintBox(q,j):'',stack(d===1||state.penAnswers?pad(q,j,'ink','손글씨 답 · 숫자만'):'',row(q.choice?['①','②'].map((s,i)=>btn('choose',s,q.value==i+1?'on':'',j+'-'+(i+1))).join(''):'',input),'<small role="alert" class="answerError" id="error'+j+'"></small>',d===1||state.penAnswers?'<small>인식된 답은 직접 고칠 수 있어요.</small>':'<small>숫자로 답을 적어 주세요.</small>')))+'</section>'
}
function summaryCards(){
 const all=state.sets.filter(x=>!x.starter||x.items.some(q=>answered(q)||q.scratch.length||q.ink.length)).flatMap(x=>x.items),done=all.filter(q=>q.submitted),miss=done.filter(wrong)
 return wrap('trio overview',
  stat('강의 수강',state.complete?'1 / 1':'0 / 1','시청 '+watched()+'% · 90%부터 완료'),
  stat('문제 풀이',all.length?done.length+' / '+all.length:'시작 전',all.length?'채점 / 전체 · 정답 '+done.filter(right).length+'개':'문제를 풀면 진도가 표시돼요.'),
  stat('오답 복습',miss.length?miss.filter(q=>q.reviewed).length+' / '+miss.length:'없음',miss.length?'복습 완료 / 전체 오답':'복습할 오답이 없어요.'))
}
const watched=()=>Math.floor(state.seconds.size/45*100)
function track(v){
 if(!v.isConnected||!v.duration)return
 for(let j=0;j<v.played.length;j++){
  for(let t=0;t<45;t++)if(v.played.start(j)<=(t+.5)*v.duration/45&&v.played.end(j)>=(t+.5)*v.duration/45)state.seconds.add(t)
 }
 if(!state.complete&&watched()>=90){
  state.complete=true;activity('강의 수강 완료','90% 이상 시청','이차함수')
  completePlan('L2')
 }
 if(state.replaying&&v.ended){state.replaying=false;completePlan('L2')}
 if($('viewProgress'))$('viewProgress').textContent=lectureStatus()
}
function lectureStatus(){return (state.complete?'수강 완료':'시청 '+watched()+'%')+' · 90% 이상 시청하면 자동 완료돼요.'}
function recommend(){
 const x=state.sets.find(x=>x.items.some(q=>wrong(q)&&!q.reviewed))
 return x?['오답 다시 풀기'+(role&&state.prefs['1-2']?'':' · '+heading(x)),'복습이 필요한 오답이 '+remaining().length+'개 있어요.','R1']:!state.complete?[state.time?'이차함수 강의 이어보기':'이차함수 강의 보기','아직 수강을 마치지 않았어요.','L2']:['문제집 풀기','배운 내용을 문제로 확인해요.','Q1']
}
function tomorrow(){
 return localDay(1)+'T19:00'
}
function examResult(){
 const s=state
 if(s.recorded!=null)return card(esc(s.exam||'시험 결과'),note(s.recorded+'점 · 직접 입력한 점수예요. 문항을 복습하려면 시험지를 등록해 주세요.')+btn('M4','시험지 등록'))
 if(s.job!==2)return go(s.job?'E3':'E1','시험 결과 준비하기',jobStatus())
 return stack(trio(stat('시험',esc(s.exam||'수학 중간고사'),'학교 내신'),stat('점수',s.corrected?87:82,s.corrected?'100점 만점':'임시 점수'),stat('답안 확인',s.corrected?'20 / 20':'19 / 20','시험지 분석 예시')),s.corrected?'':go('E4','18번 답 확인하기','③과 ② 중 원본의 답을 확인해요.'),card('19번 · 틀린 문제 예시',note('0 ≤ x ≤ 3 에서 y = (x − 2)² + 1 의 최댓값은?　내 답 1')+row(primary('examReview','다시 풀고 해설 보기'),btn('practice','같은 단원 3문제 만들기','','2-3'))))
}
function workbook(i,d,preview){
 const s=state,x=active(),j=s.focus,q=x.items[j],items=x.items,done=items.filter(a=>a.submitted),miss=done.filter(wrong)
 const history=s.sets.map((a,n)=>go('openSet',n+1+'권　'+heading(a),statusText(a),n)).reverse().join('')
 const similar=primary('similar','비슷한 문제 3개 만들기')
 const reviewList=arr=>arr.map(a=>go('explain',(items.indexOf(a)+1)+'번　'+(right(a)?'정답':'오답')+'　내 답 '+esc(a.value)+' → 정답 '+a.key,a.prompt,items.indexOf(a))).join('')
 const lesson=card((j+1)+'번　'+q.prompt,q.submitted?note('내 답 '+esc(q.value)+'　/　정답 '+q.key+(q.help?' · 힌트 사용':''))+(q.scratch.length?'<details><summary>내 풀이 펼치기</summary>'+reviewPaper(q.scratch)+'</details>':''):'')
 const steps=()=>stack(...q.steps.map((t,n)=>note((n+1)+'　'+t)),note('헷갈리기 쉬운 부분　'+q.why))
 const showResult=()=>go('Q2','아직 채점한 문제가 없어요','먼저 문제집을 풀어 보세요.')
 switch(i){
 case 'Q1':if(!preview&&state.labOpen)return labPanel();return twins(card('문제 만들기',stack(row(...subjects.map((v,n)=>btn('subject',v,s.subject===n?'on':'',n))),go('bankStudy','승인 문제은행','오답 맞춤 · 15 또는 30문항',s.subject),go('labGo','강의 단원 연습 · 5문항',lessonUnits[s.subject],s.subject),'<h2>'+topics[s.subject]+'</h2>',s.subject===2?row(btn('level','기본',!s.hard?'on':'','0'),btn('level','심화',s.hard?'on':'','1')):'',row(...([0,5].includes(s.subject)?[3]:s.subject===2&&d===1?[3,5,10,15,25,30]:[3,5]).map(n=>primary('practice',n+'문제 만들기',s.subject+'-'+n))),note('교과별 예시 문제를 조합해요. 수학은 숫자와 난이도를 바꿔 출제해요.'))),card('내 문제집',history+go('Q3','AI 선생님에게 질문하기')))
 case 'Q2':if(compactSet(x))return compactPractice(x,d);return stack(wrap('line',pill(heading(x)),row(d===1?btn('studyMode','한 문제씩 보기','subtle'):btn('toggle',s.penAnswers?'답 필기 닫기':'손글씨로 답 쓰기','','penAnswers'),btn('Q4','답안 모아보기'))),'<div class="gradebar">'+row(...items.map((a,n)=>btn('locate',String(n+1),answered(a)?'on':'',n)))+(done.length===items.length?primary('Q5','결과 보기'):primary('grade','<span id="filled">'+items.filter(a=>!a.submitted&&answered(a)).length+'문제 채점하기</span>'))+'</div>',note('푼 문제만 한 번에 채점해요. 빈칸은 나중에 이어 풀 수 있어요.'),...items.map((a,n)=>problem(a,n,d)))
 case 'Q4':return card('내 답안',items.map((a,n)=>go('locate',n+1+'번　'+esc(a.value||(a.scratch.length?'풀이 있음':'미응답')),a.submitted?'채점 완료':'문제로 돌아가기',n)).join('')+row(btn('Q2','이어서 풀기'),done.length===items.length?primary('Q5','결과 보기'):primary('grade','한 번에 채점')))
 case 'Q5':return !done.length?showResult():stack(x.source&&items.every(a=>a.submitted&&right(a))?go('R6','원래 오답까지 복습 완료','오늘의 학습 기록 보기'):'',trio(stat('정답',done.length-miss.length+' / '+done.length,'채점한 문제 기준'),stat('오답',miss.length,'문제를 눌러 해설 보기'),stat('미응답',items.length-done.length,'점수에서 제외')),row(miss.length?primary('explain','첫 오답부터 복습',items.indexOf(miss[0])):'',items.length>done.length?btn('locate','남은 문제 이어 풀기','',items.findIndex(a=>!a.submitted)):'',btn('Q1','내 문제집')),miss.length?card('틀린 문제',reviewList(miss)):'',card('맞힌 문제',reviewList(done.filter(right))||'아직 없어요.'))
 case 'Q3':return s.off?go('T3','개인 AI 다시 연결'):stack(row(pill('개인 과외 · 예시 답변'),btn('Q1','다른 단원 문제 만들기')),row(...items.map((a,n)=>btn('tutorItem',n+1+'번',n===j?'on':'',n))),twins(stack(lesson,row(btn('coach','어디서 시작해요?','','hint'),btn('coach','차근차근 설명해 주세요','','steps'),btn('coach',wrong(q)?'왜 틀렸어요?':'주의할 점은요?','','why'))),card('AI 선생님',stack(s.coach==='steps'?steps():s.coach==='why'?note((wrong(q)?'내 답 '+esc(q.value)+'과 정답 '+q.key+'를 비교해 봐요. ':'')+(q.errors[q.value]||q.why)):s.coach==='hint'?note(q.hint):note('막힌 부분을 골라 주세요. 풀이를 보거나 같은 유형을 더 연습할 수 있어요.'),row(btn(q.submitted?'Q6':'locate',q.submitted?'해설로':'이어서 풀기','',j),similar)))))
 case 'Q6':case 'R2':return !q.submitted?showResult():stack(lesson,twins(card('풀이와 해설',steps()+row(btn('ask','AI 선생님에게 질문','',j),similar)),card('다음에 기억할 점',stack(pad(q,j,'memo','틀린 이유 · 자유 필기'),'<input aria-label="틀린 이유" data-reason placeholder="원하면 글로도 남겨요" value="'+esc(q.reason)+'">',row(wrong(q)?btn('reviewed',q.reviewed?'복습 완료 ✓':'복습 완료로 표시'):'',btn('Q5','채점표'),btn('R1','모든 오답'))))))
 case 'R1':return stack(row(btn('R3','복습 일정 잡기'),btn('Q1','문제 만들기')),s.job===2?go('E6','시험 결과와 오답 보기',esc(s.exam||'수학 중간고사')):'',remaining().length?note('복습할 오답이 '+remaining().length+'개 있어요.'):go('Q1','남은 오답이 없어요','문제집으로 이동'),...s.sets.map((a,n)=>a.items.some(wrong)?card(heading(a),a.items.map((p,l)=>wrong(p)?go('openWrong',(l+1)+'번　'+p.prompt,p.reviewed?'복습 완료':'풀이와 해설',n+'-'+l):'').join('')):''))
 case 'R3':return go('S3','복습 일정 추가',recommend()[1])
 case 'R6':case 'P2':return progressPage(i==='P2',history)
 case 'S3':case 'P5':return calendar(i==='P5')
 case 'S6':return stack(go('S3','AI 추천 일정',recommend()[1]),go('E3','시험지 분석',jobStatus()))
 case 'B4':return twins(card('수학 시험지 등록',stack(field('examDraft','시험 이름',''+(s.examDraft??'수학 중간고사')),note('예시 시험지 6쪽 · 이름과 번호를 가린 사본만 사용해요. 학생이 이미 푼 시험지를 분석해요.'),primary('registerExam','예시 시험지 등록 및 자동 분석'))),card('가족 자료',go('B1','등록한 시험지',jobStatus())+btn('toggle',s.shared?'강의 공유 중지':'강의 링크 공유','subtle','shared')))
 case 'B1':return stack(card(esc(s.exam||'수학 시험지'),note(jobStatus())+row(btn('B4','시험지 등록'),s.job?btn('B2','분석 상태'):'',s.job===2?s.job===2||s.recorded!=null?btn('P3','시험 결과'):'':'')),go('B3','공식 정답표 확인'))
 case 'P3':return s.prefs['1-2']?note('과목별 요약 공유가 꺼져 있어요.'):s.job!==2&&s.recorded==null?go('B1','시험지 분석',jobStatus()):stack(card(esc(s.exam||'수학 중간고사'),note((s.recorded??(s.corrected?87:82))+'점 · '+(s.recorded!=null?'직접 입력':s.corrected?'답 확인 완료':'학생이 18번 답을 확인하기 전 임시 점수예요.'))),go('P5','복습 일정 추가'),go('P2','문제집 진도 보기'))
 }
}
const workActions={
 examReview(){
  const x=sheet(2,1)
  x.exam=true
  const saved=state.sets.findIndex(a=>a.exam)
  state.index=saved>=0?saved:state.sets.push(x)-1
  state.focus=0;navigate(active().items[0].submitted?'Q6':'Q2')
 },
 level(v){state.hard=v==='1';render()},
 practice(arg){const [k,n]=arg.split('-').map(Number);startSet(k,n||([0,5].includes(k)?3:5),k===2&&state.hard)},
 similar(){const a=active();if(state.off)return navigate('T3');startSet(a.k,3,a.hard,true)},
 openSet(n){state.index=+n;state.focus=active().cursor||0;if(compactSet(active()))markCursor(state.focus);state.subject=active().k;navigate(active().items.every(a=>a.submitted)?'Q5':'Q2')},
 locate(n){
  if(!active().items[n])return
  state.focus=+n
  if(compactSet(active())){
   markCursor(+n)
   if(current!=='Q2')navigate('Q2')
   else render()
   document.querySelector('.desk .courseBar')?.scrollIntoView({block:'nearest'})
   return
  }
  if(current!=='Q2')navigate('Q2')
  const problem=$('problem'+n)
  if(!problem)return
  for(const b of document.querySelectorAll('.desk .gradebar [data-do=locate]')){
   if(+b.dataset.arg===+n)b.setAttribute('aria-current','step')
   else b.removeAttribute('aria-current')
  }
  problem.tabIndex=-1
  problem.focus({preventScroll:true})
  if(singleStudy&&device===1)applyStudyMode()
  else problem.scrollIntoView({block:device===1?'start':'center'})
 },
 studyMode(){
  singleStudy=!singleStudy
  if(singleStudy){
   const first=[...document.querySelectorAll('.desk .problem')].find(e=>e.getBoundingClientRect().bottom>100)
   if(first)state.focus=Number(first.id.slice(7))
  }
  applyStudyMode()
  this.locate(state.focus)
 },
 choose(arg){const [j,v]=arg.split('-');const a=active().items[j];rememberWork('book',+j);a.value=v;a.unclear=false;a.ink=[];render();this.locate(j)},
 eraseLine(arg){const [j,type]=arg.split('-'),a=active().items[j];a[type].pop();if(type==='ink')readAnswer(a,j);bindWriting()},
 grade(){
  const a=active(),pending=a.items.filter(q=>!q.submitted&&answered(q))
  const bad=a.items.findIndex(q=>!q.submitted&&(q.unclear||answered(q)&&!validAnswer(q,q.value)))
  if(bad>=0){
   this.locate(bad)
   const input=$('answer'+bad)
   if($('hint'+bad)&&!$('hint'+bad).hidden)setHint(bad,false)
   input.setAttribute('aria-invalid','true');input.focus({preventScroll:true})
   $('error'+bad).textContent=answerError(a.items[bad]);return
  }
  if(!pending.length)return say('푼 문제의 답을 먼저 적어 주세요.')
  pending.forEach(q=>{q.submitted=true;if(!q.help)state.solo++})
  activity(a.source?'유사 문제':'첫 풀이',pending.length+'문제 중 '+pending.filter(right).length+'개 정답',heading(a),{total:pending.length,correct:pending.filter(right).length})
  if(a.items.every(q=>q.submitted)&&!a.source)completePlan('Q1')
  if(a.source&&a.items.every(q=>q.submitted&&right(q)))markReviewed(...a.source,'유사 문제 3개 모두 정답')
  state.focus=a.items.findIndex(wrong);if(state.focus<0)state.focus=a.items.indexOf(pending[0])
  navigate('Q5')
 },
 explain(n){state.focus=+n;navigate('Q6')},
 openWrong(arg){[state.index,state.focus]=arg.split('-').map(Number);navigate('R2')},
 ask(n){
  if(current==='Q2'&&device===1&&$('hint'+n))return setHint(n,$('hint'+n).hidden)
  state.focus=+n;navigate('Q3')
 },
 hideHint(n){setHint(n,false)},
 tutorItem(n){state.focus=+n;state.coach='';render()},
 coach(v){state.coach=v;if(!active().items[state.focus].submitted)active().items[state.focus].help=true;render()},
 reviewed(){markReviewed(state.index,state.focus,'직접 완료 표시');navigate('R1')},
 suggest(){
  if((state.eventTitle||state.when!=null||state.target)&&!confirm('작성하던 제목과 시간, 연결 학습을 추천 일정으로 바꿀까요?'))return
  const [title,,target]=recommend();Object.assign(state,{eventTitle:title,when:tomorrow(),target,edit:null});render();document.querySelector('[data-field=eventTitle]').focus()},
 clearEvent(){Object.assign(state,{eventTitle:'',when:null,target:null,edit:null});render()},
 saveEvent(){
  const s=state,title=s.eventTitle?.trim(),date=s.when??(localDay()+'T16:30')
  if(!title||!date){document.querySelector(!title?'[data-field=eventTitle]':'[data-field=when]').focus();return say('할 일과 시간을 입력해 주세요.')}
  if(s.events.some((e,j)=>j!==s.edit&&e.date===date)){document.querySelector('[data-field=when]').focus();return say('같은 시간에 일정이 있어요. 시간을 바꿔 주세요.')}
  const prev=s.events[s.edit]
  const entry=prev||{id:++s.serial,date,author:role?'부모':'학생'}
  if(prev&&prev.target!==s.target&&s.started[prev.target]===prev.id)delete s.started[prev.target]
  changePlan(entry,date)
  Object.assign(entry,{title,target:s.target})
  if(!prev)s.events.push(entry)
  s.removed=null
  s.events.sort((a,b)=>a.date.localeCompare(b.date));this.clearEvent();say('일정을 저장했어요.')
 },
 editEvent(j){const e=state.events[j];Object.assign(state,{edit:+j,eventTitle:e.title,when:e.date,target:e.target});render();document.querySelector('[data-field=eventTitle]').focus()},
 removeEvent(j){
  state.removed=state.events.splice(+j,1)[0]
  if(state.edit===+j)return this.clearEvent()
  if(state.edit!=null&&state.edit>+j)state.edit--
  render()
 },
 restoreEvent(){
  const editing=state.events[state.edit]
  state.events.push(state.removed);state.removed=null
  state.events.sort((a,b)=>a.date.localeCompare(b.date))
  if(editing)state.edit=state.events.indexOf(editing)
  render()
 },
 registerExam(){
  if(state.job===1)return navigate('B1')
  if(!this.canReplaceExam())return
  for(const a of state.sets)a.exam=false
  Object.assign(state,{exam:state.examDraft?.trim()||'수학 중간고사',job:1,mask:true,recorded:null,corrected:false});queue();navigate('B1')
 },
 toggleNotes(){
  const panel=document.querySelector('.desk .lectureLayout')
  state.notesOpen=!panel.classList.toggle('folded')
  const control=document.querySelector('.desk [data-do=toggleNotes]')
  control.setAttribute('aria-expanded',String(state.notesOpen))
  control.textContent=state.notesOpen?'필기장 접기':'필기장 열기'

 }
}
document.addEventListener('input',e=>{
 const el=e.target
 if(el.hasAttribute('data-answer')){
  rememberWork('book',+el.dataset.answer);const q=active().items[el.dataset.answer]
  if(validAnswer(q,el.value)){
   el.removeAttribute('aria-invalid');$('error'+el.dataset.answer).textContent=''
  }
  q.value=el.value;q.unclear=false;updateCount()
 }
 if(el.hasAttribute('data-reason'))active().items[state.focus].reason=el.value

})
