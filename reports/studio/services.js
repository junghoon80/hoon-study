const providers=['EBSi','메가스터디','대성마이맥','YouTube']
function linkedLabel(){
 return providers.filter((_,i)=>state.links?.[i]).join(' · ')||'연결된 서비스 없음'
}
function servicePanel(){
 const linked=state.links||{}
 const service=(name,i)=>wrap('serviceLine',stack('<b>'+name+'</b>','<small>'+(linked[i]?'연결됨 · 체험':i===0?'공개 강의 · 계정 없이 체험':'구독 계정 연결 예시')+'</small>'),btn('provider',linked[i]?'해제':'연결',linked[i]?'':'primary',i).replace('<button ','<button aria-label="'+name+(linked[i]?' 해제':' 연결')+'" '))
 return wrap('services','<h2>강의 서비스 연결</h2>','<small>연결 과정을 체험해요. 실제 계정과 비밀번호는 사용하지 않아요.</small>',wrap('providerList',...providers.map(service)),
 linked[0]?stack('<b>수학 문제 난이도</b>',row(...[40,90].map((n,i)=>btn('profile',(i?'심화 도전':'기초 보강')+' · '+n+'%',(state.profile||40)===n?'on':'',n))),
 '<small>최근 정답률 예시예요. 강의 수준과 함께 문항 비율을 정해요.</small>',
 wrap('serviceLine',stack('<b>판서로 유사 문제 준비</b>','<small>원문은 확인 후에만 추가해요.</small>'),btn('boardOpt',state.board?'켜짐':'꺼짐',state.board?'on':'').replace('<button ','<button role="switch" aria-label="판서로 유사 문제 준비" aria-checked="'+!!state.board+'" ')),
 primary('linkedClass','EBSi 맞춤 연습 보기')):'')
}
function linkedPractice(){
 const score=state.profile||40
 const sample=practiceData[score+'-30']
 const counts=[0,1,2].map(level=>sample.filter(q=>q.level===level).length)
 if(state.confirmed&&state.board){counts[0]--;counts[2]++}
 return wrap('services',wrap('line',pill('EBSi · 검증 결과 체험'),btn('services','연결 설정')),
 '<h2>29강 이차방정식과 이차함수</h2>','<small>올림포스 고난도 · 공통수학1　/　강의 심화 · 정답률 예시 '+score+'%</small>',
 wrap('mixBox','<b>30문항 구성</b>',wrap('mixTrack',...counts.map(n=>'<i style="flex:'+n+'"></i>')),wrap('line',...counts.map((n,i)=>'<span>'+['기초','응용','심화'][i]+' '+n+'</span>'))),
 state.board?go('boardReview',state.confirmed?'판서 조건 확인 완료':'판서 원문 확인 필요',state.confirmed?'첫 문항에 포함 · 수정하기':'자동 추가 보류 · 유사 문제 검토 보기'):note('판서 분석을 껐어요. 단원 연습만 담아요.'),
 '<small>iPad 실험 예시 · 30개 정답 검산 완료 · AI 문장 검토 '+(score===40?8:11)+'개 보류 후 별도 확인</small>',
 row(...[5,15,30].map(n=>primary('adaptiveSet',n+'문항 풀기',n))))
}
const serviceActions={
 services(){popup(servicePanel())},
 provider(n){
  const linked=state.links?.[n]
  popup('<h2>'+providers[n]+(linked?' 연결을 해제할까요?':' 연결 체험')+'</h2>'+note(linked?'이미 만든 문제집과 필기는 유지돼요.':+n===0?'공개 강의의 제목과 단원으로 맞춤 연습을 준비해요. 판서 분석은 별도로 켤 수 있어요.':'서비스의 공식 로그인 화면을 거치는 설정 예시예요. 강의 체험은 EBSi에서 지원해요.')+row(btn('services','취소'),primary('confirmLink',linked?'연결 해제':'연결하기',n)))
 },
 confirmLink(n){
  const links=state.links??={}
  links[n]=!links[n]
  if(!links[0]){state.board=false;delete state.confirmed}
  render();this.services()
 },
 profile(n){state.profile=+n;this.services()},
 boardOpt(){state.board=!state.board;this.services()},
 linkedClass(){if(state.links?.[0])popup(linkedPractice())},
 boardReview(){
  const q=practiceData[(state.profile||40)+'-30'].find(q=>q.source==='판서 유형 변형')
  popup(wrap('services','<h2>판서 검토</h2>',pill(state.confirmed?'직접 확인한 식이 있어요':'원문 추가 보류'),'<p>그래프 조건과 함수 기호가 불확실해요. 원문은 자동으로 넣지 않아요.</p>',card('유사 문제 · 새로 만든 식',q?esc(q.prompt):'일치하는 유형을 찾지 못했어요.'),note('AI가 문장을 검토하고 앱이 정답을 계산해요. 원문과의 일치 여부는 별도 확인이 필요해요.'),btn('boardEdit','판서의 식 직접 확인하기'),btn('linkedClass','문항 선택으로 돌아가기')))
 },
 boardEdit(){
  const fields=['a','b','c','d'].map((name,i)=>'<label>'+name+'<input inputmode="text" aria-label="계수 '+name+'" id="board'+i+'" value="'+(state.confirmed?.values[i]??'')+'" placeholder="정수"></label>').join('')
  popup(wrap('services','<h2>판서 조건 확인</h2>',note('영상과 대조한 정수 계수를 넣어 주세요. 그래프에서 식을 확인할 수 없다면 보류해요.'),
   '<b>f(x) = x² + ax + b<br>g(x) = −x² + cx + d</b>',
   '<p>y = 2f(x) + 3g(x)가 x축과 만나는 두 점의 x좌표 합을 구하는 유형만 지원해요.</p>',
   wrap('boardFields',fields),'<small role="alert" id="boardError"></small>',
   primary('confirmBoard','검산 후 첫 문항으로 넣기'),btn('holdBoard','원문 보류하기')))
 },
 holdBoard(){delete state.confirmed;this.linkedClass()},
 confirmBoard(){
  const raw=[0,1,2,3].map(i=>$('board'+i).value.trim())
  const error=$('boardError')
  if(raw.some(v=>!/^[-+]?\d{1,3}$/.test(v)))return error.textContent='네 값을 모두 세 자리 이내 정수로 입력해 주세요.'
  const values=raw.map(Number),[a,b,c,d]=values
  const sum=2*a+3*c,constant=2*b+3*d
  if(sum*sum+4*constant<=0||sum<0)return error.textContent='서로 다른 두 교점이 있고 좌표 합이 0 이상인 문제만 추가할 수 있어요.'
  const term=n=>n<0?' − '+(-n):' + '+n
  state.confirmed={values,source:'판서 직접 확인',level:2,answer:sum,
   prompt:'f(x) = x²'+term(a)+'x'+term(b)+', g(x) = −x²'+term(c)+'x'+term(d)+'일 때 y = 2f(x) + 3g(x)의 그래프와 x축이 만나는 두 점의 x좌표 합을 구하세요.',
   hint:'두 함수를 합쳐 x의 계수를 확인해요.',steps:['두 함수를 합치면 −x²'+term(sum)+'x'+term(constant)+'이에요.','근과 계수의 관계로 두 근의 합은 '+sum+'이에요.']}
  this.linkedClass()
 },
 adaptiveSet(n){
  if(!state.links?.[0])return
  const items=practiceData[(state.profile||40)+'-30'].slice(0,+n).map((a,i)=>{
   if(i===0&&state.board&&state.confirmed)a=state.confirmed
   if(!state.board&&a.source==='판서 유형 변형'){
    const k=i+3
    a={level:2,source:'단원 연습',prompt:'y = x² + '+(k+1)+'의 그래프가 직선 y = 2x + k와 한 점에서 만날 때 k를 구하세요.',hint:'두 식의 차를 완전제곱식으로 정리해요.',steps:['(x − 1)² + '+k+' − k = 0이에요.','중근 조건에서 k = '+k+'예요.'],answer:k}
   }
   return {...exercise(2,i),...a,key:String(a.answer),errors:{},why:a.hint,written:a.level===2}
  })
  $('dialog').close()
  state.index=state.sets.push({adaptive:true,k:2,hard:true,seed:0,items})-1
  state.focus=0;state.subject=2;markCursor(0)
  historyStack=['S1','L1'];enter('Q2')
 }
}
