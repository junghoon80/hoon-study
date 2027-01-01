const $=id=>document.getElementById(id), all=sel=>Array.from(document.querySelectorAll(sel));
const concepts=[
 ['Codex 01','나란히 노트','강의와 필기를 한 화면에 두고, 기억할 장면에 메모를 남겨요.'],
 ['Codex 02','집중 상영관','영상을 넓게 보다가 오른쪽에서 구간을 고르고 필기장을 열어요.'],
 ['Codex 03','펼친 교재','한 권의 책처럼 왼쪽은 풀이 노트, 오른쪽은 강의로 써요.'],
 ['AGY 01','종이 작업대','영상 창을 옆에 붙이고, 복습할 때는 지난 풀이를 반투명하게 겹쳐 봐요.']
];
const names=['오늘','자료함','강의 노트','문제 풀이','오답 복습','학습 기록'], symbols=['home','books','movie','pen','hist','chart'];
const defs={
home:'M3 10 12 3l9 7v10h-6v-7H9v7H3Z',books:'M3 4h4v16H3zM10 4h3v16h-3zM16 5l3-1 3 15-3 1Z',
movie:'M3 4h18v16H3ZM10 9l5 3-5 3Z',chart:'M3 20h18M6 16v-4m6 4V4m6 12V8',
play:'M6 3l14 9-14 9Z',pause:'M7 4v16M17 4v16',cc:'M2 5h20v14H2ZM10 10a3 3 0 1 0 0 4m8-4a3 3 0 1 0 0 4',
pin:'M6 3h12v18l-6-4-6 4Z',plus:'M12 4v16M4 12h16',full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
photo:'M3 4h18v16H3ZM4 17l6-6 4 4 3-3 4 4M15 8h.5',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
sound:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6m3-9q6 6 0 12',mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l5 6m0-6-5 6',
notes:'M5 3h14v18H5ZM8 8h8m-8 4h8m-8 4h4',chev:'m9 6 6 6-6 6',arrow:'M20 12H4l6-6m-6 6 6 6'
}
const icon=(n,size=19)=>defs[n]?'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="'+(n==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(n==='pause'?3:1.8)+'"><path d="'+defs[n]+'"/></svg>':baseIcon(n,size)
const btn=(act,content,cl='',extra='')=>'<button type="button" data-action="'+act+'" class="'+cl+'" '+extra+'>'+content+'</button>'
const sym=(act,n,title,extra='')=>btn(act,icon(n),'symbol','title="'+title+'" aria-label="'+title+'" '+extra)
const go=(i,txt,cl='primary')=>btn('go'+i,txt,cl)
const logo='<div class="logo"><i>h</i>Hoon Study</div>'
const mm=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const dur=chapter.at(-1).end
let theme=0,scene=2,tc=0,speed=1,muted=false,captions=false,help=false,example=true,ghost=true,bookmarks=[],note='',noteTab='ink',cinemaPad=false,recMode=false,added=false,slot='all',chosen='math',defer=false,checked=false,tries=0,graded=null,inputs=['',''],tipTimer,inkTool='pen',inkColor=0,canvasWatch=null
const layers={2:[],3:[],4:[]}, undone={2:[],3:[],4:[]}
const src=clip64?URL.createObjectURL(new Blob([Uint8Array.from(atob(clip64),c=>c.charCodeAt(0))],{type:'video/mp4'})):''
const vttTime=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23)
const trackSrc=URL.createObjectURL(new Blob(['WEBVTT\n\n'+chapter.map(c=>vttTime(c.start)+' --> '+vttTime(c.end)+'\n'+c.text).join('\n\n')+'\n'],{type:'text/vtt'}))
const gallery=()=>{$('cards').innerHTML=concepts.map(([who,name,desc],i)=>'<article class="pick c'+i+'"><div class="row"><div class="title"><b>'+who+'</b><h2>'+name+'</h2></div>'+btn('open'+i+'2',icon('next',22),'launch','aria-label="'+name+' 강의 열기"')+'</div>'+btn('open'+i+'2',covers[i]?'<img width="1180" height="820" alt="'+name+' 강의 노트 열기" src="data:image/jpeg;base64,'+covers[i]+'">':'미리 보기','cover')+'<p>'+desc+'</p><div class="shortcuts">'+names.map((txt,j)=>btn('open'+i+j,txt,'','aria-label="'+name+' '+txt+'"')).join('')+'</div>'+(i===3?'<small>AGY 콘셉트 · Codex 제작</small>':'')+'</article>').join('')}
function tag(txt){return '<span class="tag">'+txt+'</span>'}
function toast(txt){$('toast').hidden=false;$('toast').textContent=txt;clearTimeout(tipTimer);tipTimer=setTimeout(()=>$('toast').hidden=true,2900)}
function modal(title,content){$('dt').textContent=title;$('inside').innerHTML=content;$('dialog').showModal()}
function remember(){const v=$('film');if(v){if(v.readyState>0)tc=v.currentTime;v.pause()}if($('memo'))note=$('memo').value;canvasWatch?.disconnect()}
function render(t=theme,s=scene){
 remember();$('dialog').close();$('toast').hidden=true;theme=t;scene=s;$('gallery').hidden=true;$('studio').hidden=false
 document.body.className='t'+t
 $('sets').innerHTML=concepts.map(([who,name],j)=>btn('theme'+j,'<b>'+who+'</b><span>'+name+'</span>','','aria-pressed="'+(j===t)+'"')).join('')
 let nav=names.map((name,j)=>btn('go'+j, (t===3?'<em>0'+(j+1)+'</em>':icon(symbols[j]))+'<span>'+name+'</span>','navitem',j===scene?'aria-current="page"':'')).join('')
 $('workspace').innerHTML='<header class="mast">'+logo+'<nav aria-label="학습실">'+nav+'</nav><div class="avatar" title="학생 계정 예시">훈</div></header><main class="app scene'+scene+'">'+[today,library,lecture,solve,review,record][scene]()+'</main>'
 if(scene===2)setupVideo()
 if($('pad'))setupPen()
 if(scene===3){$('mx').value=inputs[0];$('mn').value=inputs[1];$('answers').onsubmit=submit}
 window.scrollTo(0,0)
}
function heading(kicker,title,action=''){return '<div class="head row"><div><div class="label">'+kicker+'</div><h1>'+title+'</h1></div>'+action+'</div>'}
function graph(){return '<svg class="heroart" viewBox="0 0 360 215" fill="none" aria-hidden="true"><g transform="rotate(-7 176 114)"><rect x="46" y="34" width="255" height="156" rx="12" fill="var(--gold)"/><rect x="66" y="22" width="255" height="156" rx="12" fill="#fffcf0"/><path stroke="#d6d3cb" d="M85 58h221M85 88h221M85 118h221M85 148h221M130 32v133m40-133v133m40-133v133m40-133v133m40-133v133"/><path stroke="#48565c" stroke-width="2" d="M110 34v129m-20-18h220"/><path d="M111 51Q192 210 281 51" stroke="#264ab4" stroke-width="5" stroke-linecap="round"/><circle cx="195" cy="131" r="11" stroke="#fb794d" stroke-width="4"/><circle cx="111" cy="51" r="6" fill="#fb794d"/><circle cx="281" cy="51" r="6" fill="#fb794d"/></g><g transform="translate(281 110) rotate(16)"><rect x="2" width="22" height="90" fill="#fc815f"/><path d="M2 90h22l-11 20Z" fill="#fae5bf"/><path d="M9 102h8l-4 8Z" fill="#202834"/></g></svg>'}
function quick(i,top,sub,symb,extra=''){return go(i,'<i>'+icon(symb,23)+'</i><span><strong>'+top+'</strong><small>'+sub+'</small></span>'+extra+icon('chev'),'quick')}
function today(){return heading('오늘 할 일　 /　월요일','오늘은 어디서 시작할까요?',tag('공통수학1 · 2단원'))+
'<div class="dash"><section class="hero"><div><div class="label">이어서 보기　 /　공통수학1</div><h2>이차함수의<br>최대와 최소</h2><p>구간의 양 끝과 꼭짓점을 비교해요.</p>'+go(2,icon('play',16)+(tc?'이어서 보기':'강의 시작'))+'</div>'+graph()+'</section>'+
'<section class="card agenda"><div class="row"><h2>오늘의 추천</h2>'+tag('직접 선택')+'</div>'+quick(3,'조건을 바꿔 한 번 더','새로운 문제 · 약 3분','pen')+quick(4,'지난 시험 7번','구간 끝값을 다시 확인해요','hist')+quick(1,'학교 시험지 정리','사진에서 찾은 문제를 확인해요','photo')+'</section>'+
'<section class="card weekly"><div class="row"><h2>이번 주 학습</h2>'+go(5,'기록 보기 '+icon('next',17),'link')+'</div>'+bars()+'</section><section class="card focus"><div class="label">최근의 변화</div><h2>끝값을 한 번 더 확인했어요</h2><p>지난 오답을 혼자 다시 풀었어요. 다음엔 구간을 바꿔 볼까요?</p>'+go(4,'지난 풀이 비교 '+icon('next',17),'link')+'</section></div>'}
const data=[['강의','이차함수의 최대와 최소','공통수학1 · 자체 제작 영상','movie',2],['시험지','학교 수학 시험 7번','지난 오답 · 구간 끝값 누락','photo',4],['노트','완전제곱식으로 바꾸기','나의 강의 필기 · 공통수학1','pen',2],['문제','조건을 바꾼 연습 문제','함수의 구간과 최댓값 · 1문항','book',3]]
function library(){return heading('내 학습 자료　 /　공통수학1','자료함',btn('import',icon('plus')+'시험지 가져오기','primary'))+
'<div class="filters">'+['all','강의','시험지','노트','문제'].map((s,i)=>btn('filter'+i,s==='all'?'전체':s,'','aria-pressed="'+(slot===s)+'"')).join('')+'</div><div class="libgrid">'+data.filter(r=>slot==='all'||slot===r[0]).map(([type,title,sub,s,j])=>go(j,'<div class="art '+s+'">'+(j===2&&s==='movie'?graph():s==='photo'?'<div class="sheetIcon">07<span> y = x² − 4x + 5 </span><i></i><i></i><i></i><b>×</b></div>':s==='book'?'<div class="typeArt">ƒ(x)</div>':sketch(false))+'</div><div class="meta">'+tag(type)+'<h2>'+title+'</h2><small>'+sub+'</small></div>','card item')).join('')+'</div><p class="footnote">체험용 자료 4개를 준비했어요. 실제 교육 플랫폼의 강의는 원본 링크를 연결하는 방식으로 검토하고 있어요.</p>'}
function bars(){return '<div class="bars">'+[23,37,17,39,31,52,28].map((m,i)=>'<div><small>'+m+'분</small><i style="height:'+m*1.12+'px"></i><small>'+[ '화','수','목','금','토','일','월'][i]+'</small></div>').join('')+'</div>'}
function record(){return heading('학습 기억　 /　예시 데이터','이번 주의 변화',go(4,'오답 복습 '+icon('next'),'primary'))+'<div class="stats"><section class="card"><div class="row"><h2>공부한 시간</h2><span class="metric">3시간 47분</span></div>'+bars()+'</section><section class="card"><div class="row"><h2>개념별 확인</h2>'+tag('공통수학1')+'</div>'+[['완전제곱식',2,2],['구간의 양 끝',1,3],['꼭짓점 찾기',1,2]].map(([n,c,d])=>'<div class="skill"><div class="row">'+n+'<b>'+c+' / '+d+'</b></div><progress value="'+c+'" max="'+d+'" aria-label="'+n+'"></progress></div>').join('')+'</section><section class="card span"><div class="row"><h2>추천의 근거</h2>'+tag('학교 시험 · 지난주')+'</div>'+quick(4,'월요일　|　7번에서 왼쪽 끝을 놓쳤어요','직접 확인한 오답 · 옛 풀이와 비교','hist')+quick(2,'수요일　|　구간을 표시하는 법을 공부했어요','강의 장면과 내 필기 열기','movie')+quick(3,'금요일　|　혼자 한 번 맞혔어요','다른 구간에서 한 번 더 확인해요','ok')+'</section></div><p class="footnote">이 화면은 예시 주간 기록이에요. 시안에서 연습한 답은 성적에 반영되지 않아요.</p>'}
function film(){
return '<section class="player"><div class="moviebox"><video id="film" preload="auto" playsinline aria-label="이차함수의 최대와 최소 한국어 미니 강의" src="'+src+'"><track kind="captions" src="'+trackSrc+'" srclang="ko" label="한국어"></video>'+btn('play',icon('play',28),'playGlass','aria-label="강의 재생" id="playGlass"')+'</div>'+
'<div class="playbar"><input type="range" id="seek" aria-label="강의 재생 위치" min="0" max="'+dur+'" step="0.01" value="'+tc+'"><div class="row">'+sym('play','play','재생','id="togglePlay"')+'<time id="time">'+mm(tc)+' / '+mm(dur)+'</time><div class="grow"></div>'+sym('mute',muted?'mute':'sound','음소거 전환','aria-pressed="'+muted+'"')+btn('speed',speed+'×','speed','title="재생 속도" aria-label="재생 속도 '+speed+'×"')+sym('cc','cc','한국어 자막','aria-pressed="'+captions+'"')+sym('wide','full','영상 크게 보기')+'</div></div></section>'
}
function jumps(){return '<div class="jumps">'+chapter.map((c,i)=>btn('jump'+i,'<small>'+mm(c.start)+'</small><b>'+c.title+'</b>','jump')).join('')+'</div>'}
function markerList(){return bookmarks.map((m,i)=>'<div class="row markrow">'+btn('mark'+i,'<time>'+mm(m.t)+'</time> <span>'+esc(m.name)+'</span>','mark')+sym('remove'+i,'cross','갈피 삭제')+'</div>').join('')}
function lecture(){
const tools='<div class="row action">'+(theme===3?btn('tuck',icon('int')+'필기 넓히기','outline','aria-pressed="false"'):'')+(theme===1?btn('switch',icon(cinemaPad?'notes':'pen')+(cinemaPad?'구간 목록':'필기 열기'),'outline'):'')+go(3,'직접 풀기 '+icon('next',17))+'</div>'
const title=heading(theme===3?'강의 필름　 /　공통수학1':'공통수학1　 /　02　이차함수','이차함수의 최대와 최소',tools)
const markbox='<div class="row marksTop"><b>내 갈피 <small id="nb">'+bookmarks.length+'</small></b>'+btn('bookmark',icon('pin',16)+'지금 표시','link')+'</div><div id="marks">'+markerList()+'</div>'
const steps='<div class="row capTop"><b>강의 구간</b>'+btn('transcript',icon('notes',17)+'강의 대본','link')+'</div>'+jumps()
const noteBox='<section class="notebook"><div class="row notehead"><div class="row noteswitch">'+btn('ink','손필기','','aria-pressed="'+(noteTab==='ink')+'"')+btn('type','텍스트','','aria-pressed="'+(noteTab==='type')+'"')+'</div>'+btn('stamp',icon('clock',17)+'시간 메모','link')+'</div><div class="notemain">'+(noteTab==='ink'?pad(true):'<textarea id="memo" aria-label="강의 메모" placeholder="기억할 내용을 적어 보세요.">'+esc(note)+'</textarea>')+'</div><div id="notemarks">'+(theme===1&&cinemaPad?markbox:'')+'</div></section>'
const cap='<div class="caption"><div class="row"><b id="chapTitle"></b>'+btn('stamp',icon('clock',16)+'시간 메모','link')+'</div><p id="spoken"></p></div>'
let layout=''
if(theme===0)layout='<div class="filmcol">'+film()+steps+'<div class="markbox">'+markbox+'</div></div>'+noteBox
if(theme===1)layout='<div class="filmcol">'+film()+(cinemaPad?steps:cap)+'</div>'+(cinemaPad?noteBox:'<aside class="card playlist">'+steps+'<div class="markbox">'+markbox+'</div></aside>')
if(theme===2)layout=noteBox+'<div class="filmcol">'+film()+steps+'<div class="markbox">'+markbox+'</div></div>'
if(theme===3)layout='<aside class="strip"><div class="label">필름 인덱스　/　01</div>'+steps+'<div class="markbox">'+markbox+'</div></aside><div class="filmcol">'+film()+'</div>'+noteBox
return title+'<div class="lecture'+(cinemaPad?' writing':'')+'">'+layout+'</div>'
}
function setupVideo(){
 const v=$('film'),seek=$('seek'); v.muted=muted;v.playbackRate=speed
 const init=()=>{if(!v.isConnected)return;v.currentTime=Math.min(tc,v.duration||dur);v.textTracks[0].mode=captions?'showing':'hidden'}
 if(v.readyState>0)init();else v.addEventListener('loadedmetadata',init,{once:true})
 function refresh(){
  const t=v.currentTime||0
  seek.value=t;seek.style.setProperty('--pos',100*t/dur+'%');$('time').textContent=mm(t)+' / '+mm(dur)
  const i=Math.max(0,chapter.findLastIndex(c=>c.start<=t+.05))
  all('.jump').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
  if($('chapTitle')){$('chapTitle').textContent=chapter[i].title;$('spoken').textContent=chapter[i].text}
 }
 function state(){
  if(!$('togglePlay'))return
  $('togglePlay').innerHTML=icon(v.paused?'play':'pause')
  $('togglePlay').title=v.paused?'재생':'일시정지';$('togglePlay').setAttribute('aria-label',$('togglePlay').title)
  $('playGlass').hidden=!v.paused
 }
 v.ontimeupdate=()=>{if(v.isConnected)refresh()};v.onpause=v.onplay=v.onended=()=>{if(v.isConnected)state()}
 v.onclick=toggleVideo;seek.oninput=()=>{v.currentTime=Number(seek.value);refresh()}
 state();refresh()
}
function toggleVideo(){const v=$('film');if(!v.paused)return v.pause();v.play().catch(()=>toast('이 환경에서는 MP4를 열지 못했어요. Safari나 Chrome에서 열어 보세요.'))}
function markNow(withText){
 const t=$('film').currentTime;const n=chapter.findLastIndex(c=>c.start<=t+.05)
 if(withText){$('film').pause();modal('장면에 메모 남기기','<label for="stamptext">'+mm(t)+'　·　'+chapter[n].title+'</label><input id="stamptext" maxlength="70" placeholder="예를 들어, 양 끝을 모두 비교해요">'+btn('addstamp','갈피에 저장','primary'));$('stamptext').focus();return}
 insertMark(t,chapter[n].title)
}
function insertMark(t,name){
 if(!bookmarks.some(m=>Math.abs(t-m.t)<.4&&m.name===name))bookmarks.push({t,name})
 if($('nb'))$('nb').textContent=bookmarks.length
 if($('marks'))$('marks').innerHTML=markerList()
 toast(mm(t)+' 장면에 갈피를 남겼어요.')
}
function pad(sample=false,old=false){
 const colors=theme===1?['#d5d8fc','#b0f5e3','#ffab8d']:['#203e93','#1d2726','#ca432d']
 const eg=old?sketch(theme===1,true).replace('#dcf5e1','#3459af'):sketch(true).replace('#dcf5e1',theme===1?'#d5d8fc':'#264591').replace('#b4eda8',theme===1?'#c3ffdd':'#3157b5')
 return '<div class="inktools" role="group" aria-label="필기 도구">'+['pen','mark','eraser'].map((n,i)=>sym('tool'+i,n,['펜','형광펜','지우개'][i],'aria-pressed="'+(inkTool===n)+'"')).join('')+'<i></i>'+colors.map((c,j)=>btn('color'+j,'<span style="background:'+c+'"></span>','swatch','aria-label="잉크 '+(j+1)+'" aria-pressed="'+(j===inkColor)+'"')).join('')+'<i></i>'+sym('undo','undo','되돌리기')+sym('redo','redo','다시 실행')+(sample?sym('sample','peek','기존 필기 예시 전환','aria-pressed="'+example+'"'):'')+'</div><div class="paper"><div id="sample" class="'+(old?'ghost':'')+'" '+(!(old?ghost:sample&&example)?'hidden':'')+'>'+eg+'</div><canvas id="pad" aria-label="펜이나 마우스로 직접 쓰는 필기 영역"></canvas><span class="paperfoot">'+(old?'지난 풀이와 비교':sample?'공통수학1　 /　내 강의 필기':'여기에 직접 풀어 보세요')+'</span></div>'
}
function setupPen(){
 const c=$('pad'),ctx=c.getContext('2d'),lines=layers[scene],next=undone[scene]
 const colors=theme===1?['#d5d8fc','#b0f5e3','#ffab8d']:['#203e93','#1d2726','#ca432d']
 let id=null,stroke=null
 function paint(l){
  ctx.globalCompositeOperation=l.tool==='eraser'?'destination-out':'source-over'
  ctx.lineWidth=l.tool==='eraser'?26:l.tool==='mark'?16:2.45
  ctx.strokeStyle=l.tool==='mark'?'#eab5366e':colors[l.index];ctx.lineCap=ctx.lineJoin='round'
  ctx.beginPath()
  l.pts.forEach(([x,y],i)=>{let a=x*c.clientWidth,b=y*c.clientHeight;if(i===0){ctx.moveTo(a,b);ctx.lineTo(a+.05,b)}else ctx.lineTo(a,b)})
  ctx.stroke()
 }
 function repaint(){
  ctx.clearRect(0,0,c.clientWidth,c.clientHeight);lines.forEach(paint);if(stroke)paint(stroke)
  all('[data-action=undo]')[0].disabled=!lines.length;all('[data-action=redo]')[0].disabled=!next.length
 }
 c.refresh=repaint
 canvasWatch=new ResizeObserver(()=>{if(!c.isConnected)return;const d=Math.min(devicePixelRatio,2);c.width=Math.max(1,c.clientWidth*d);c.height=Math.max(1,c.clientHeight*d);ctx.setTransform(d,0,0,d,0,0);repaint()});canvasWatch.observe(c)
 const pos=e=>{let r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
 c.onpointerdown=e=>{if(id!==null||e.button!==0)return;id=e.pointerId;c.setPointerCapture(id);stroke={index:inkColor,tool:inkTool,pts:[pos(e)]};repaint()}
 c.onpointermove=e=>{if(e.pointerId!==id||!stroke)return;const list=e.getCoalescedEvents?.()||[];stroke.pts.push(...(list.length?list:[e]).map(pos));repaint()}
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{if(e.pointerId!==id||!stroke)return;lines.push(stroke);stroke=null;next.length=0;id=null;repaint()}
}
function solve(){
return heading('혼자 풀기　 /　구간을 바꾼 문제','강의에서 배운 방법을 써 봐요',go(2,icon('arrow')+' 강의로','outline'))+
'<div class="exercise"><section class="notebook">'+(theme===3?go(2,icon('movie')+' 강의 필름 · 접힘','stamp'):'')+'<div class="qtext"><i>08</i><div><div class="formula">y = x² − 2x + 4　<span>0 ≤ x ≤ 4</span></div>이차함수의 최댓값과 최솟값을 구하세요.</div></div>'+pad()+'</section>'+
'<aside class="card"><h2>내 답 확인하기</h2><p>먼저 혼자 풀고, 필요한 순간에만 힌트를 열어 보세요.</p><form id="answers"><div class="row"><label>최댓값<input type="number" id="mx" required inputmode="decimal" step="any"></label><label>최솟값<input type="number" id="mn" required inputmode="decimal" step="any"></label></div><button class="primary wide">채점하기</button></form>'+btn('hint',icon('star')+'AI 힌트 보기','outline wide')+'<div class="feedback" id="feedback" role="status">'+(graded||'')+'</div><div class="hint" id="how" '+(!help?'hidden':'')+'>꼭짓점이 구간 안에 있나요? 양쪽 끝과 꼭짓점에서의 값을 모두 비교해 보세요.<small>도움을 받은 풀이는 연습으로 기록해요.</small></div>'+go(4,'지난 시험 복습 '+icon('next'),'link')+'</aside></div>'
}
function submit(e){
 e.preventDefault();inputs=[$('mx').value,$('mn').value];const ok=Number(inputs[0])===12&&Number(inputs[1])===3
 graded=ok?(help||tries?'맞았어요! 이번에는 연습으로 남기고 다음 날 다른 문제로 다시 확인해요.':'맞았어요! 처음 혼자 맞힌 유형이라 다음에 한 번 더 추천할게요.'):Number(inputs[1])===3?'최솟값은 맞았어요. 오른쪽 끝 x = 4에서의 값을 확인해 보세요.':'꼭짓점을 다시 찾아 보세요. x² − 2x를 완전제곱식으로 만들려면 어떤 수가 필요할까요?'
 if(!ok)tries++;$('feedback').textContent=graded
}
function review(){
return heading('학교 시험　 /　지난 오답 07','왼쪽 끝을 놓친 이유',btn('overlay',icon('peek')+(ghost?'이전 풀이 숨기기':'이전 풀이 겹치기'),'outline'))+
'<div class="exercise review"><section class="notebook"><div class="qtext"><i>07</i><div><div class="formula">y = x² − 4x + 5　<span>0 ≤ x ≤ 3</span></div>최댓값을 구할 때 빠뜨린 부분을 덧써 보세요.</div></div>'+pad(false,true)+'</section><aside class="card">'+tag('혼자 맞힌 횟수　1 / 3')+'<h2>꼭짓점과 오른쪽 끝만 계산했어요</h2><p>지난 풀이에서 x = 0을 대입한 줄이 보이지 않아요. 이 지점을 포함하면 최댓값이 달라질까요?</p><div class="reviewcard">'+btn('rewatch',icon('play',16)+mm(chapter.at(-1).start)+' · 양 끝 비교 다시 듣기','link')+'</div>'+btn('solution','정답과 풀이 확인','outline wide')+btn('schedule',added?'다음 복습에 추가했어요':defer?'다음에 다시 고르기':'변형 문제 복습에 넣기','primary wide')+btn('later','이번에는 건너뛰기','link')+'</aside></div>'
}
function openEpisode(t,shouldPlay=false){
 if(scene!==2)render(theme,2)
 const v=$('film');const seek=()=>{v.currentTime=t;if(shouldPlay)v.play().catch(()=>{})}
 if(v.readyState)seek();else v.addEventListener('loadedmetadata',seek,{once:true})
}
function demoScan(){
 modal('시험지 가져오기','<p>예시 사진에서 잘라 낸 문항을 확인해 보세요. 이 체험에서는 실제 사진을 전송하지 않아요.</p><div class="scandemo"><small>공통수학1　 /　시험지 2쪽</small><h3>07　0 ≤ x ≤ 3에서 y = x² − 4x + 5의 최댓값과 최솟값을 구하세요.</h3>'+sketch(false,true).replace('#dcf5e1','#284879')+'</div>'+btn('confirm','7번 확인하고 복습하기','primary wide'))
}
function handle(a,b){
 if(scene===3&&$('mx'))inputs=[$('mx').value,$('mn').value]
 const k=Number(a.at(-1))
 if(a.startsWith('open'))return render(+a[4],k)
 if(a.startsWith('theme')){const resume=$('film')&&!$('film').paused;render(k,scene);if(resume)$('film').play().catch(()=>{});return}
 if(a.startsWith('go'))return render(theme,k)
 if(a.startsWith('filter')){slot=['all','강의','시험지','노트','문제'][k];return render()}
 if(a.startsWith('jump'))return openEpisode(chapter[k].start)
 if(/^mark\d/.test(a))return openEpisode(bookmarks[Number(a.slice(4))].t)
 if(/^remove\d/.test(a)){bookmarks.splice(Number(a.slice(6)),1);$('marks').innerHTML=markerList();$('nb').textContent=bookmarks.length;return}
 if(a.startsWith('tool')||a.startsWith('color')){
  if(a.startsWith('color'))inkColor=k
  inkTool=a.startsWith('color')?'pen':['pen','mark','eraser'][k]
  all('.inktools [data-action^=tool]').forEach((q,i)=>q.setAttribute('aria-pressed',inkTool===['pen','mark','eraser'][i]))
  all('.swatch').forEach((q,i)=>q.setAttribute('aria-pressed',i===inkColor));return
 }
 const v=$('film')
 const keepPlaying=()=>{const resume=v&&!v.paused;render();if(resume)$('film').play().catch(()=>{})}
 switch(a){
 case 'home':remember();$('studio').hidden=true;$('gallery').hidden=false;document.body.className='';$('studio').classList.remove('full');all('[data-action=expand]')[0].textContent='집중 보기';window.scrollTo(0,0);break
 case 'expand':b.textContent=$('studio').classList.toggle('full')?'시안 비교':'집중 보기';break
 case 'import':demoScan();break
 case 'confirm':render(theme,4);break
 case 'close':$('dialog').close();break
 case 'tuck':{const wide=document.querySelector('.lecture').classList.toggle('tucked');b.innerHTML=icon('int')+(wide?'영상 펼치기':'필기 넓히기');b.setAttribute('aria-pressed',wide);break} case 'switch':cinemaPad=!cinemaPad;keepPlaying();break
 case 'sample':example=!example;$('sample').hidden=!example;b.setAttribute('aria-pressed',example);break
 case 'play':toggleVideo();break
 case 'rewatch':openEpisode(chapter.at(-1).start,true);break
 case 'cc':captions=!captions;v.textTracks[0].mode=captions?'showing':'hidden';b.setAttribute('aria-pressed',captions);toast(captions?'한국어 자막을 켰어요.':'자막을 껐어요.');break
 case 'mute':muted=!muted;v.muted=muted;b.innerHTML=icon(muted?'mute':'sound');b.setAttribute('aria-pressed',muted);break
 case 'speed':speed=({1:1.25,1.25:1.5,1.5:2,2:.75,.75:1})[speed];v.playbackRate=speed;b.textContent=speed+'×';b.setAttribute('aria-label','재생 속도 '+speed+'×');break
 case 'wide':if(document.fullscreenElement)document.exitFullscreen();else if(v.closest('.player').requestFullscreen)v.closest('.player').requestFullscreen().catch(()=>toast('이 브라우저에서 전체화면을 열 수 없어요.'));else if(v.webkitEnterFullscreen)v.webkitEnterFullscreen();else toast('집중 보기로 시안 도구를 접어 보세요.');break
 case 'stamp':markNow(true);break
 case 'addstamp':$('dialog').close();insertMark(v.currentTime,$('stamptext').value.trim()||'내 메모');break
 case 'bookmark':markNow(false);break
 case 'transcript':v.pause();modal('강의 대본',chapter.map((c,i)=>btn('talk'+i,'<b>'+mm(c.start)+'　'+c.title+'</b><span>'+c.text+'</span>','transcript')).join(''));break
 case 'ink':case 'type':noteTab=a;keepPlaying();break
 case 'undo':case 'redo':{const [from,to]=a==='undo'?[layers[scene],undone[scene]]:[undone[scene],layers[scene]];if(from.length)to.push(from.pop());$('pad').refresh();break}
 case 'hint':help=true;$('how').hidden=false;b.textContent='힌트 사용 중';break
 case 'overlay':ghost=!ghost;$('sample').hidden=!ghost;b.innerHTML=icon('peek')+(ghost?'이전 풀이 숨기기':'이전 풀이 겹치기');break
 case 'solution':modal('7번 풀이','<p>y = (x − 2)² + 1로 정리해요.</p><p>x가 0, 2, 3일 때 y는 각각 5, 1, 2예요. 최댓값은 5이고 최솟값은 1이에요.</p>'+go(3,'조건을 바꿔 다시 풀기','primary wide'));break
 case 'schedule':added=true;defer=false;b.textContent='다음 복습에 추가했어요';toast('이 시안에서만 복습 후보로 남겨요.');break
 case 'later':added=false;defer=true;render(theme,0);toast('이번 복습은 건너뛰었어요. 오답으로 남지 않아요.');break
 default:if(a.startsWith('talk')){$('dialog').close();openEpisode(chapter[k].start,true)}
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b)handle(b.dataset.action,b)})
gallery()
if(/^#[0-3][0-5]$/.test(location.hash))render(+location.hash[1],+location.hash[2])

