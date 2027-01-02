const subjects=['국어','영어','수학','과학','통합사회','한국사']
const topics=['논증의 구조','관계대명사','이차함수','속도와 시간','인구 밀도','개항과 조약']
const progress=[64,55,42,28,10,8]
const settings=[
 [['학년','고등학교 1학년','고등학교 2학년'],['복습 알림','20:00','알림 끔'],['필기장','오른쪽','왼쪽'],['강의 자막','표시','숨김'],['글자 크기','기본','크게'],['사진 전송','가림 확인','Wi-Fi에서 가림 확인']],
 [['주간 보고','일요일 저녁','알림 끔'],['분석 오류 알림','즉시','하루 한 번'],['가족 공유','과목별 요약','전체 학습량만'],['자동 백업','매일 03:00','매주 일요일'],['화면 잠금','5분','1분']]]
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(key,text,kind='',arg='')=>`<button data-do="${key}" data-arg="${esc(arg)}" class="${kind}">${text}</button>`
const primary=(key,text,arg)=>btn(key,text,'primary',arg)
const go=(key,head,detail='',arg)=>btn(key,`<span>${head}<small>${detail}</small></span><i>›</i>`,'go',arg)
const card=(title,body)=>'<section class="card">'+(title?'<h3>'+title+'</h3>':'')+body+'</section>'
const hero=(tag,title,body)=>'<section class="hero"><strong>'+tag+'</strong><h2>'+title+'</h2>'+body+'</section>'
const wrap=(name,...parts)=>'<div class="'+name+'">'+parts.join('')+'</div>'
const row=(...s)=>wrap('row',...s),stack=(...s)=>wrap('stack',...s),cols=(...s)=>wrap('cols',...s),twins=(...s)=>wrap('twins',...s),trio=(...s)=>wrap('trio',...s)
const note=s=>wrap('note',s),pill=s=>'<span class="pill">'+s+'</span>'
const bar=(s,n,max=100)=>`<div><div class="metric"><b>${s}</b><small>${n}${max==100?'%':' / '+max}</small></div><div class="track"><i style="width:${Math.min(100,n/max*100)}%"></i></div></div>`
const stat=(s,n,tail)=>card('',`<small>${s}</small><strong class="stat">${n}</strong><small>${tail}</small>`)
const field=(k,placeholder,val=state[k]||'')=>`<input data-field="${k}" aria-label="${placeholder}" placeholder="${placeholder}" value="${esc(val)}" maxlength="80">`
const table=rows=>'<div class="scroll"><table>'+rows.map((r,i)=>'<tr>'+r.map(v=>i?'<td>'+v+'</td>':'<th>'+v+'</th>').join('')+'</tr>').join('')+'</table></div>'
const dates='<div class="dates">'+Array.from('월화수목금토일',(s,i)=>'<span>'+s+'<br>'+(10+i)+'</span>').join('')+'</div>'
const bars=()=>'<div class="bars">'+[3,4,2,5,3,5,2+state.solo].map((n,j)=>'<div>'+n+'<i style="height:'+Math.min(100,n*17)+'px"></i>'+'목금토일월화수'[j]+'</div>').join('')+'</div>'
const curve=`<svg class="chart" viewBox="0 0 350 164" role="img" aria-label="구간 양 끝과 꼭짓점을 표시한 이차함수"><path d="M30 8V140H339M30 40H335M30 75H335M30 110H335M126 9V140M222 9V140M318 9V140" fill="none" stroke="currentColor" opacity=".19"/><path d="M30 15Q174 165 318 90" fill="none" stroke="#28bca4" stroke-width="4"/><g fill="#eea947"><circle cx="30" cy="15" r="5"/><circle cx="222" cy="115" r="5"/><circle cx="318" cy="90" r="5"/></g><g fill="currentColor" font-size="13"><text x="44" y="18">(0, 5)</text><text x="212" y="100">(2, 1)</text><text x="289" y="74">(3, 2)</text><text x="25" y="158">0</text><text x="217" y="158">2</text><text x="313" y="158">3</text></g></svg>`
const math='<div class="formula">y = x² − 4x + 5</div><b>0 ≤ x ≤ 3에서 최댓값을 구하세요.</b>'
const book=(test=false)=>card('내 필기장',row(pill(stamp(state.time)),btn('undo','한 획 취소'),btn('pen',state.erase?'펜으로':'지우개'))+'<canvas class="ink" width="840" height="420" aria-label="필기 영역"></canvas>'+row(btn('saveInk','필기 저장','subtle'),test?'':btn('T4','동기화')))
const stamp=t=>'00:'+String(Math.floor(t)).padStart(2,'0')
const studyChart=()=>card('과목별 진도',subjects.slice(0,4).map((s,i)=>bar(s,progress[i])).join(''))
const roles=i=>'PB'.includes(i[0])?1:'A'.includes(i[0])?-1:0
function preferences(r,ids){
 return ids.map(j=>{let [label,a,b]=settings[r][j];return go('pref',label,state.prefs[r+'-'+j]?b:a,r+'-'+j)}).join('')
}
function login(title,s){return wrap('card login','<div class="brand"><i>h</i> Hoon Study</div><h1>'+title+'</h1>'+s)}
function jobStatus(){if(state.job===1&&state.paused)return '분석 일시 중지 · 재개 대기 중';return ['등록한 시험지가 없어요','분석 중 · 6쪽 중 4쪽','완료 · 결과 확인','4쪽을 다시 찍어 주세요'][state.job]}
const lessons=['지문은 “모든 관찰에는 맥락이 있다”라고 주장해요. 근거 문장을 찾아보세요.','The book that I borrowed was fascinating. 관계절은 어느 부분일까요?','구간의 양 끝과 꼭짓점을 비교하세요.','10초에 100m를 등속으로 움직여요. 초속을 구해 보세요.','인구 2만 명, 면적 50km²인 지역의 인구 밀도는 얼마인가요?','강화도 조약과 갑오개혁 중 먼저 일어난 사건은 무엇일까요?']
const questions=['필자의 주장을 지지하는 자료는?','관계절이 수식하는 단어는?','최댓값은?','속력은 몇 m/s인가요?','1km²당 인구는 몇 명인가요?','먼저 일어난 사건은?']
const solutions=['관찰 조건을 비교한 실험','book','5','10','400','강화도 조약']
const hints=['주장에 근거를 주는 사례를 찾아요.','관계대명사 바로 앞의 명사를 찾아요.','왼쪽 끝 x = 0도 대입했나요?','거리를 시간으로 나눠요.','인구를 면적으로 나눠요.','개항과 개혁의 연도를 비교해요.']
const tools=['U2','U3','U4','U5','U6','U6']
function content(i,d,r,preview=false){
 const s=state,k=i[0]==='K'?Number(i[1])-1:s.subject
 const topic=topics[k],subject=subjects[k];const page=workbook(i,d,preview);if(page!==undefined)return page
 const score=s.corrected?'20개 확인':'19개 확인 · 1개 보류'
 const scan=wrap('page','<small>공통수학 1　 /　중간고사　·　4쪽</small><h3>이름　'+(i!=='M4'||s.mask?'█████':'김예시')+'</h3><hr>'+math+'<hr>18. 나의 답　'+(i!=='M4'&&s.corrected?'②':'③')+'　　 정답　②')

 switch(i){
 case 'A1':return login('공부를 이어가요',note('데모 계정으로 로그인해요. 실제 Google 계정은 사용하지 않아요.')+primary('A2','Google로 계속하기')+btn('privacy','개인정보 처리 안내'))
 case 'A2':return login('계정 확인', '<p>실제 서비스에서는 서버가 역할을 확인해요. 체험할 예시 계정을 골라 보세요.</p>'+go('S1','준호 · 학생','오늘의 공부')+go('P1','준호의 부모','가족 학습 현황')+row(btn('A4','처음 온 학생'),btn('A3','미등록 계정')))
 case 'A3':return login('가족 등록이 필요해요',note('이 계정에는 연결된 학생 정보가 없어요.')+btn('request','부모에게 등록 요청')+primary('A1','다른 계정 선택'))
 case 'A4':return card('처음 공부할 과목을 골라요',note('고등학교 1학년 · 2022 개정 교육과정')+wrap('links',subjects.map((x,j)=>btn('subject',x,j===k?'primary':'',j)).join(''))+primary('A5','기기 설정으로'))
 case 'A5':return twins(book(true),card('기기 권한',note('촬영과 알림은 기능을 처음 사용할 때 선택해요.')+preferences(0,[1,2])+primary('finishSetup','설정 마치기')))
 case 'A6':return card('이 기기에서 로그아웃할까요?',note(!r&&s.pending?'미전송 필기가 있어요. 먼저 보관함에서 동기화해요.':'미전송 필기 0건 · 이 기기의 개인 화면을 잠가요.')+row(btn('back','취소'),!r&&s.pending?primary('T4','보관함 확인'):primary('logout','로그아웃 확인')))
 case 'S1':return home(d)
 case 'S2':return wrap('trio',subjects.map((v,j)=>card(v,bar(topics[j]+' · 예시',progress[j])+go('K'+(j+1),j<4?'이어서 학습':'확장 과목 체험'))).join(''))
 case 'S4':return card('학원 수업 · 수학',bar('과제 진행',s.done?12:9,12)+go('M2','교재 42–43쪽','금요일 오후 6시까지')+row(primary('toggle',s.done?'완료 취소':'숙제 완료','done'),btn('Q1','남은 문제 풀기')))
 case 'S5':return card('5월 14일 · 수학 중간고사',bar('시험 대비',68)+go('U1','우선 확인 · 이차함수')+primary('E1','시험 등록'))
 case 'K1':case 'K2':case 'K3':case 'K4':case 'K5':case 'K6':
 return cols(hero(subject+'　·　이번 단원',topic,(k===2?curve:'<p>'+lessons[k]+'</p>')+btn(tools[k],model[tools[k]].name)),card('학습 경로',bar('예시 교재 진도',progress[k])+go('U1','단원 상세')+go('Q1','문제집')+go('R4','약점 다시 보기')))
 case 'U1':return twins(card(subject+' · '+topic,bar('최근 10문항',7,10)+note(lessons[k])),card('이어서 학습',go('Q1','단원 문제')+go('L1','시범 강의 · 수학')+go('M2','연결된 교재')))
 case 'U2':case 'U3':case 'U4':case 'U5':case 'U6':{
 const n=tools.indexOf(i)===4&&k===5?5:tools.indexOf(i)
 return cols(card(topics[n],(n===2?curve+math:note(lessons[n]))+(n===3?table([['시간','거리'],['0초','0m'],['5초','50m'],['10초','100m']]):'')+btn('toggle',s.reveal?'근거 접기':'단서 보기','subtle','reveal')+(s.reveal?note(hints[n]):'')),card('내 근거',field('evidence','생각한 이유')+go('L4','노트에 기록')+primary('practice','문제 풀기',n)))}
 case 'L1':return twins(hero('EBSi 연계 체험 · 자체 영상 45초','이차함수의 최대와 최소',curve+note('자체 강의로 AI 문제 준비를 시연해요. 실제 EBS 영상은 공식 사이트에서 봐요.')+(s.complete?primary('pickCourse','5 · 15 · 30문항 선택하기'):primary('beginCourse','강의 보며 문제 준비하기'))+btn('L2',s.complete?'다시 보기':s.time?'▶　이어서 보기':'영상만 보기')),card('강의 서비스',(s.links?.[0]?go('linkedClass','EBSi · 29강 맞춤 연습','이차방정식과 이차함수'):'')+go('services','강의 서비스 연결',linkedLabel())+go('L3','EBS 공식 강의','외부 강의 시점 남기기')+go('U1','단원으로 돌아가기')))
 case 'L2':{
 const mobile=d===0||d===3
 const closed=preview||!s.notesOpen
 const left=!mobile&&s.prefs['0-2']
 const toggle='<button class="noteToggle" data-do="toggleNotes" aria-expanded="'+!closed+'" '+(preview?'':'aria-controls="lectureNotes"')+'>'+(closed?'필기장 열기':'필기장 접기')+'</button>'
 const bar=wrap('lectureBar'+(left?' left':''),btn('back','‹ 이전','subtle'),left?toggle:'','<h1>이차함수의 최대와 최소</h1>',btn('mark','북마크'),btn('L6','강의 정리'),left?'':toggle)
 const film=wrap('lesson',preview?hero('공통수학 1','이차함수의 최대와 최소',curve):'<video controls playsinline preload="metadata" aria-label="이차함수 강의"></video>',s.prefs['0-3']?'':'<div class="note" id="caption">'+subs[0].text+'</div>',wrap('line','<small id="viewProgress">'+lectureStatus()+'</small>',btn('L5','북마크 목록')))
 const notes='<aside '+(preview?'':'id="lectureNotes"')+' aria-label="강의 필기장">'+book()+btn('L4','필기장 크게 보기')+'</aside>'
 return bar+(s.courseDemo?'<div id="courseMeter">AI 문제 준비 시연 · 자체 강의</div>':'')+wrap('lectureLayout cols'+(closed?' folded':'')+(left?' left':''),left?notes+film:film+notes)}
 case 'L3':return card('외부 강의 · 연결 예시',note('원본 사이트에서 강의를 시청한 뒤 시점을 직접 기록해요. 외부 로그인과 재생은 이 시안에서 생략해요.')+field('external','예시 12:08')+go('L5','시점 기록 보기'))
 case 'L4':return stack(book(),row(primary('back','열었던 화면으로'),btn('L5','북마크 목록')))
 case 'L5':return card('강의 북마크',(s.marks.length?s.marks.map(t=>go('seek',stamp(t)+'부터 재생','이차함수의 최대와 최소',t)).join(''):go('L2','강의에서 북마크를 눌러 보세요','현재 재생 위치를 저장해요'))+go('L3',esc(s.external||'12:08')+'　원본 강의')+go('L4','연결된 필기'))
 case 'L6':if(s.courseDemo)return coursePicker();return card('강의 핵심',note(lectureStatus())+note('최댓값을 찾을 때는 꼭짓점과 두 끝값을 모두 비교해요.')+field('memo','내 질문 남기기')+primary('practice','확인 문제 풀기',2))
 case 'M1':return stack(row(primary('M3','＋ 자료 가져오기'),btn('E1','시험 등록')),row(field('search','제목 검색'),(s.search?btn('clearSearch','검색어 지우기','subtle'):'<button hidden data-do="clearSearch" class="subtle">검색어 지우기</button>')),'<div id="materialStatus" role="status"></div>',wrap('stack',...['공통수학 1 · 교재','학교 중간고사','이차함수 · 강의',...s.library].map((v,j)=>go('material',esc(v),'자료 열기',j))))
 case 'M2':return sourcePage()
 case 'M3':return card('자료 종류를 선택해요',go('M4',(d===0||d===3)?'카메라 촬영 예시':'사진 또는 PDF 예시','가상 시험지 6쪽')+go('M5','공식 강의 주소')+go('M1','취소'))
 case 'M4':return cols(card('예시 사진 · 4 / 6쪽',scan),card('전송할 사본 정리',note(s.mask?'예시 사본에서 이름을 가렸어요. 전송 전에 다시 확인해 주세요.':'예시 사본에서 이름을 가려 주세요. 실제 학생 사진은 사용하지 않아요.')+btn('toggle',s.mask?'가림 취소':'이름 가리기','subtle','mask')+primary('checkMask','시험 분석으로')+btn('M6','교재로 등록')))
 case 'M5':return card('원본 링크를 보관해요',field('url','https://www.ebsi.co.kr/')+note('구독 정보와 영상 파일은 복사하지 않아요.')+primary('linkCheck','주소 확인'))
 case 'M6':return card('자료 등록',field('title','자료 제목')+note('같은 제목으로 다시 등록하면 먼저 알려드려요.')+primary('addMaterial','자료함에 저장'))
 case 'E1':return card('학교 시험 정보',field('newExam','시험 이름')+field('date','시험일 예시 2027-05-14')+field('score','직접 입력할 점수 · 100점 만점')+row(primary('M4','시험지 선택'),btn('recordScore','점수만 기록')))
 case 'E2':return card('자동 분석 전 확인',note('예시 6쪽 · '+(s.mask?'이름 가림 완료':'가림 확인 필요'))+row(btn('M4','페이지 수정'),primary('analyze',s.job===1?'진행 상황 보기':'분석 시작')))
 case 'E3':return card(jobStatus(),bar('완료한 페이지',s.job===2?6:s.job?4:0,6)+(!s.job?go('M4','시험지 선택'):s.job===3?go('M4','4쪽만 다시 촬영'):s.job===2?go('E4','문항별 결과 확인'):stack(note(s.paused?'분석이 재개되면 자동으로 이어져요.':'분석이 자동으로 진행돼요. 다른 화면으로 가도 돼요.'),s.paused?'':btn('blur','흐린 사진 예시'),btn('S1','기다리며 공부하기'))))
 case 'E4':return twins(card('수학 · 18번',scan),card(score,note(s.corrected?'원본 대조 완료':'③과 ②의 모양이 비슷해요. 원본을 대조해요.')+go('E5','직접 정정')+go('E6','시험 결과')))
 case 'E5':return card('시험 답안 수정',scan+row(primary('correct','②로 수정'),btn('M4','다시 촬영')))
 case 'E6':return examResult()
 case 'R4':return twins(studyChart(),card('확인할 조건',(s.reason?note('내 의견 · '+esc(s.reason)):'')+bar('지난 예시 · 혼자 맞힌 문제',7,10)+go('R5','추천 근거와 수정','5월 12일 기준')))
 case 'R5':return card('추천 근거와 내 의견',note('기록　최근 두 번 끝값을 빠뜨렸어요.')+note('AI 추정　정의역을 놓쳤을 수 있어요.')+field('reason','내 생각을 적어 주세요')+primary('recalc','요약에 반영'))
 case 'T1':return twins(card('내 학습',preferences(0,[0,1])+go('T2','기기와 접근성')+go('T3','개인 AI 연결')+go('services','강의 서비스 연결',linkedLabel())),card('기록과 계정',go('T4','동기화',s.pending?'전송 대기 중':'저장 완료')+go('T6','기록 관리')+go('R6','성적과 학습 기록')+btn('A6','로그아웃')))
 case 'T2':return card('이 기기의 학습 환경',preferences(0,[2,3,4,5])+go('A5','필기 입력 시험'))
 case 'T3':return card('개인 AI · 연결 예시',note('가족 분석 계정을 대신 사용하지 않아요. 추가 결제는 없어요.')+btn('toggle',s.off?'개인 AI 다시 연결':'연결 끊기','subtle','off')+go('Q3','AI 선생님')+go('Q2','직접 풀기'))
 case 'T4':return card('이 기기의 보관함',note(s.pending?'기기 저장 완료 · 서버 전송 대기':s.copies?'두 사본을 보관했어요.':'최근 기록을 모두 보냈어요.')+row(primary('sync','동기화 예시'),btn('T5','충돌 체험'))+go('L4','필기 계속하기')+go('Q2','풀이 복귀'))
 case 'T5':return stack(twins(card('이 기기',note('00:32 · 양 끝 대입')),card('다른 기기',note('00:32 · 정의역 확인'))),primary('keep','두 사본 모두 보존'))
 case 'T6':return card('개인 기록',note('이 시안에서 남긴 가상 기록만 내보내요.')+primary('exportData','학습 기록 내려받기')+btn('A6','로그아웃'))
 case 'P1':return parentHome(d)
 case 'P4':return card('준호 · 연결 기기',table([['기기','권한','상태'],['iPhone','학생','접속 중'],['iPad','학생',s.locked?'잠금':'연결됨'],['Web','부모','현재 계정']])+btn('lock',s.locked?'iPad 잠금 해제':'iPad 원격 잠금 예시'))
 case 'P6':return twins(card('가족과 알림',go('P4','가족 기기와 권한')+preferences(1,[0,1,2,4])),card('분석과 보관',go('bankReview','문제은행 검토','검산 · 출처 대조 · 승인 이력')+note('시험지 전송 즉시 자동 분석')+go('B5','가족 분석 계정')+preferences(1,[3])+go('B6','백업과 복원')+btn('A6','로그아웃')))
 case 'B2':return card('작업 대기열',note(jobStatus())+bar('처리량',s.job===2?6:s.job?4:0,6)+table([['작업','상태'],['학습 서버','HP · 실행 중'],['시험 분석',s.paused?'일시 중지':'실행 중']])+go('B5','시험 분석 설정'))
 case 'B3':return card('공식 정답표 대조',table([['문항','공식 답','등록 답'],['17','①','①'],['18','②',s.key?'②':'③']])+note('학생이 입력한 답은 바꾸지 않아요.')+primary('correctKey',s.key?'정정 완료':'정답표만 ②로 수정'))
 case 'B5':return card('HP · 시험지 분석',note('분석만 잠시 멈춰도 강의와 필기는 계속 사용할 수 있어요. 대기 중인 분석은 다시 시작하면 이어져요.')+btn('worker',s.paused?'분석 다시 시작':'분석 일시 중지')+go('B2','작업 현황'))
 case 'B6':return card('백업과 복원',note('HP 밖에 암호화해 보관하는 예시예요. 실제 백업은 아직 연결하지 않았어요.')+table([['시점','대상'],['오늘 03:00','암호화한 기록'],['어제 03:00','파일 목록']])+note(s.restored?'임시 공간에서 복원 확인 · 운영 자료 유지':'원본과 분리된 공간에서만 확인해요.')+primary('restore','격리 복원 시험'))
 default:return note('화면을 선택해 주세요.')
 }
}

function sourcePage(){
 const paper=`<div class="sourcePage">
 <svg viewBox="0 0 840 630" role="img" aria-label="교재 42쪽 12번. 0 이상 3 이하인 x에서 y = x² − 4x + 5의 최댓값을 구하세요.">
 <rect width="840" height="630" fill="#fffefa"/>
 <g fill="#1b324d" font-family="sans-serif">
 <text x="44" y="56" font-size="25" fill="#476087">이차함수의 최댓값과 최솟값</text>
 <text x="745" y="56" font-size="24">42쪽</text>
 <path d="M44 82 H796" stroke="#9cb1cb" stroke-width="2"/>
 <text x="44" y="146" font-size="36" font-weight="700" fill="#2556bf">12</text>
 <text x="115" y="146" font-size="32">0 ≤ x ≤ 3에서 최댓값을 구하세요.</text>
 <text x="115" y="224" font-family="serif" font-size="44">y = x² − 4x + 5</text>
 <text x="44" y="310" font-size="24" fill="#627892">풀이</text>
 <path d="M44 382 H796 M44 462 H796 M44 542 H796" stroke="#d5deea" stroke-width="2"/>
 </g></svg><canvas class="ink" width="1680" height="1260" aria-label="42쪽에 손글씨 쓰기"></canvas></div>`
 return stack(wrap('line','<b>'+esc(state.material||'공통수학 1 · 교재')+'</b>',pill('예시 교재')),
 wrap('sourceTools',primary('annotate','원본 위 필기'),btn('undo','한 획 취소'),btn('pen','지우개')),
 paper,row(btn('Q1','문제집'),btn('L1','관련 강의')))
}
