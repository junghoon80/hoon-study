// Local demonstration only. Drafts never contain student responses.
function prepareCourse(){
 const count=state.complete?30:Math.floor(watched()/10)*3
 const drafts=state.drafts??=[]
 while(drafts.length<count){
  const i=drafts.length
  const q=exercise(2,i<2?0:i-1,i>=10&&i%4<2)
  if(i===1){
   q.prompt=q.prompt.replace('최댓값','최솟값')
   q.key='1'
   q.steps[2]='꼭짓점에서의 값 1이 두 끝값 5와 2보다 작아요.'
   q.errors={5:'왼쪽 끝에서의 값이에요. '}
   q.why='구간에 꼭짓점이 포함되는지 먼저 확인해요.'
  }
  if(i>=5&&i%4===2){
   const a=2+(i-1)%3
   const form='(x − '+a+')² + '+i
   q.prompt=q.prompt.replace(form,'x² − '+(2*a)+'x + '+(a*a+i))
   q.hint='x의 계수의 절반을 이용해서 완전제곱식으로 바꿔 보세요.'
   q.steps.unshift('식을 정리하면 y = '+form+'이에요.')
  }
  q.written=i>=4&&(i+1)%3===0
  drafts.push(q)
 }
 const meter=$('courseMeter')
 if(meter)meter.textContent='AI 문제 준비 시연 · '+(subs.find(s=>s.end>state.time)||subs.at(-1)).title+'　'+drafts.length+' / 30문항'
}
function coursePicker(){
 if(!state.complete)return card('문제를 준비하고 있어요',note(lectureStatus())+primary('continueCourse','보지 않은 구간부터 보기'))
 return stack(wrap('courseIntro',pill('EBSi 연계 체험 · 자체 예시 영상'),'<h2>이차함수의 최대와 최소</h2>','<p>꼭짓점과 구간의 양 끝에서 함숫값을 비교해요.</p>'),
 '<h2>몇 문제를 풀까요?</h2>',wrap('trio',...[5,15,30].map((n,i)=>btn('courseSet','<small>'+['짧게 확인','유형 연습','집중 풀이'][i]+'</small><strong>'+n+'문항</strong><span>예제 2 + 추가 '+(n-2)+'</span>','courseChoice',n))),
 note('자체 강의의 한 예제를 최대·최소 두 문항으로 나눴어요. 추가 문제는 식과 수를 바꾼 연습이에요. 서술형은 최종 숫자만 채점해요.'))
}
const compactSet=x=>x.adaptive||x.course||x.items.length>10
function markCursor(n){
 const x=active()
 x.cursor=n
 state.lastBook={kind:'book',item:n,device:['폰','iPad','웹','폰'][device],day:localDay(),time:localTime(),index:state.index}
}
function compactPractice(x,d){
 const i=state.focus,q=x.items[i],total=x.items.length
 const arrow=(n,label)=>btn('locate',label,'',n).replace('<button ',n<0||n>=total?'<button disabled ':'<button ')
 return stack(wrap('gradebar courseBar',
 row(arrow(i-1,'‹ 이전'),btn('courseMap',(i+1)+' / '+total+'　전체 ▦','on'),arrow(i+1,'다음 ›')),
 row(x.adaptive?pill(q.source):x.course?pill(i<2?'강의 예제':'추가 연습'):'',btn('flagItem',q.flag?'★ 다시 보기':'☆ 다시 보기',q.flag?'on':''),btn('Q4','답안'),x.items.every(a=>a.submitted)?primary('Q5','결과 보기'):primary('grade','<span id="filled">한 번에 채점</span>'))),problem(q,i,d))
}
const courseActions={
 pickCourse(){
  state.courseDemo=true
  navigate('L6')
 },
 continueCourse(){
  state.time=Array.from({length:45},(_,i)=>i).find(i=>!state.seconds.has(i))||0
  this.beginCourse()
 },
 beginCourse(){
  state.courseDemo=true
  navigate('L2')
  const v=document.querySelector('.desk video')
  v.play().catch(()=>say('재생 버튼을 눌러 주세요.'))
 },
 courseSet(n){
  if(!state.complete||!['5','15','30'].includes(n))return
  prepareCourse()
  const x={course:true,k:2,seed:0,hard:false,items:JSON.parse(JSON.stringify(state.drafts.slice(0,+n)))}
  state.index=state.sets.push(x)-1
  state.focus=0;state.subject=2;markCursor(0)
  historyStack=['S1','L6'];enter('Q2')
 },
 flagItem(){
  const q=active().items[state.focus]
  q.flag=!q.flag
  const b=document.querySelector('.desk [data-do=flagItem]')
  b.classList.toggle('on',q.flag);b.textContent=q.flag?'★ 다시 보기':'☆ 다시 보기'
 },
 courseMap(filter='all'){
  const items=active().items
  const cell=(q,n)=>{
   const status=q.submitted?'채점':answered(q)?'작성':'빈칸'
   return btn('pickItem',(n+1)+(q.flag?' ★':'')+'<small>'+status+(q.scratch.length||q.ink.length?' · 필기':'')+'</small>',n===state.focus?'on':'',n)
  }
  const cells=items.map((q,n)=>filter==='flag'&&!q.flag||filter==='blank'&&(answered(q)||q.submitted)?'':cell(q,n)).join('')
  popup('<h2>전체 문항</h2>'+row(...[['all','전체 '+items.length],['blank','미응답'],['flag','★ 다시 보기']].map(([id,name])=>btn('courseMap',name,filter===id?'on':'',id)))+(cells?wrap('courseGrid',cells):note('해당하는 문항이 없어요.')))
 },
 pickItem(n){$('dialog').close();this.locate(n)}
}
