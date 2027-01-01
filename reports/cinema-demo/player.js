const $=id=>document.getElementById(id), all=sel=>Array.from(document.querySelectorAll(sel));
const variants=[
 ['Codex 01','미드나이트','강의 구간을 오른쪽에 펼치고, 필요한 순간에 같은 자리를 필기장으로 바꿔요.','구간 목록과 오른쪽 노트'],
 ['Codex 02','딥 포레스트','세로 눈금으로 구간을 옮기고, 도구를 가장자리로 모아 영상에 집중해요.','왼쪽 필기장과 가장자리 도구'],
 ['Codex 03','페이퍼','영상 아래에서 구간을 고르고, 밝은 줄 노트에 이어서 풀어요.','책갈피와 줄 노트'],
 ['AGY 01','클레이 룸','오른쪽 손잡이를 당기면 보고 있던 장면이 필기장 위에 붙어요.','현재 장면과 슬라이드 필기장'],
 ['AGY 02','갤러리 룸','상단 책갈피로 앞뒤 구간을 찾고, 영상에 펜을 대면 오른쪽에 필기장이 열려요. 폰 세로 화면에서는 영상 아래에 열려요.','상단 책갈피와 오른쪽 노트']
]
const paths={
 play:'M6 3 21 12 6 21Z',pause:'M7 5V19M17 5V19',
 nextClip:'M18 5v14M5 5l10 7-10 7Z',prevClip:'M6 5v14M19 5 9 12l10 7Z',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6m3-9q6 6 0 12',mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l5 6m0-6-5 6',
 cc:'M5 5h14q3 0 3 3v8q0 3-3 3H5q-3 0-3-3V8q0-3 3-3ZM10 10a3 3 0 1 0 0 4m8-4a3 3 0 1 0 0 4',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 back:'M4 5v5h5M4 10a8.5 8.5 0 1 1 1 7',
 marker:'M6 3h12v18l-6-4-6 4Z',time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 plus:'M12 4v16M4 12h16',list:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
 loop:'M4 10V8q0-3 3-3h11l-3-3m3 3-3 3M20 14v2q0 3-3 3H6l3 3m-3-3 3-3',
 script:'M3 4h18v14H9l-5 3 1-3H3ZM7 9h10M7 13h7',left:'m15 6-6 6 6 6',
 right:'m9 6 6 6-6 6',capture:'M4 7h4l2-3h4l2 3h4q1 0 1 1v11H3V8q0-1 1-1ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 draw:'M4 7H3v14h14v-1M7 5h5m7 9v3H7V5m4 8 1-4 7-7 3 3-7 7-4 1Z',
 exercise:'M13 4v4h4M4 3h10l5 5v12H4ZM7 14l3 3 5-6',
 grip:'M9 7h.1M9 12h.1M9 17h.1M15 7h.1M15 12h.1M15 17h.1'
}
const ico=(n,w=20)=>paths[n]?'<svg width="'+w+'" height="'+w+'" aria-hidden="true" viewBox="0 0 24 24" fill="'+(n==='play'?'currentColor':'none')+'" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" stroke-width="'+(n==='pause'?3.8:n==='grip'?3:1.75)+'"><path d="'+paths[n]+'"/></svg>':baseIcon(n,w)
const btn=(a,body,cl='',attrs='')=>'<button class="'+cl+'" data-act="'+a+'" '+attrs+'>'+body+'</button>'
const icon=(a,n,name,cl='')=>btn(a,ico(n),'icon '+cl,'title="'+name+'" aria-label="'+name+'"')
const mm=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
const pad2=i=>String(i+1).padStart(2,'0')
const last=chapters.at(-1).end
const escapeHTML=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const gallery=$('gallery'),studio=$('studio'),video=$('clip'),seek=$('seek'),dialog=$('sheet')
let theme=0,writing=false,rawText=false,example=true,repeat=false,current=-1,marks=[],memoAt=0,shotAt=0,notifyTimer
let tool='pen',color=0,lines=[],undone=[],drawing=null,device=null,drag=null,swiped=false
function toast(s){$('message').textContent=s;$('message').hidden=false;clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>$('message').hidden=true,2100)}
function displayDialog(name,main){$('dialogTitle').textContent=name;$('content').innerHTML=main;dialog.showModal()}

const looks=[['라벤더','가는 선'],['코발트','단색 면'],['민트','두 가지 톤'],['앰버','각진 선 · 야간']]
let look=0
function lookPicker(){
 return '<div class="looks" role="group" aria-label="갤러리 룸 색상과 아이콘">'+looks.map(([name,detail],i)=>
  btn('look'+i,'<i>'+ico('pen',20)+'</i><span>'+name+'<small>'+detail+'</small></span>','palette4 look'+i,'aria-pressed="'+(look===i)+'"')
 ).join('')+'</div>'
}
function setLook(i){
 look=i
 document.body.className='palette4 look'+i
 all('.looks button').forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
}
function setupGallery(){
 $('choices').innerHTML=variants.map(([who,name,desc],i)=>'<article class="choice palette'+i+'"><div class="row"><div class="row"><small>'+who+'</small><h2>'+name+'</h2></div>'+icon('theme'+i,'next',name+' 열기')+'</div>'+btn('theme'+i,thumbs[i]?'<img alt="'+name+' 시안 보기" width="1180" height="820" src="data:image/jpeg;base64,'+thumbs[i]+'">':name,'preview')+'<p>'+desc+'</p></article>').join('')+'<aside class="guide"><span>직접 비교하기</span><h2>장면 하나를 고르고<br>필기장을 펼쳐 보세요.</h2><p>상단의 필기장 열기와 시간 메모를 눌러 보세요. 상단 시안 버튼으로 다른 배치를 살펴볼 수 있어요.</p><p>Codex가 다섯 안을 모두 제작했어요. AGY는 두 안의 색상과 화면 배치를 제안했어요.</p></aside>'
 $('switches').innerHTML=variants.map(([who,name],i)=>btn('theme'+i,'<em>'+who+'</em> <span>'+name+'</span>','','aria-label="'+who+' '+name+'"')).join('')
}
function initMedia(){
 video.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(clip64),c=>c.charCodeAt(0))],{type:'video/mp4'}))
 const f=t=>new Date(Math.round(1000*t)).toISOString().substring(11,23)
 const track=document.createElement('track');track.kind='captions';track.srclang='ko';track.label='한국어'
 track.src=URL.createObjectURL(new Blob(['WEBVTT\n\n'+chapters.map(c=>f(c.start)+' --> '+f(c.end)+'\n'+c.text).join('\n\n')+'\n'],{type:'text/vtt'}))
 video.appendChild(track);video.textTracks[0].mode='hidden'
 $('overlay').innerHTML=ico('play',28)
 $('controls').innerHTML=icon('play','play','재생','toggle')+icon('back','back','5초 뒤로','skip5')+icon('nextChapter','nextClip','다음 구간','skipNext')+'<time id="timer"></time><span class="spacer"></span>'+icon('loop','loop','현재 구간 반복')+icon('sound','sound','음소거 전환')+btn('rate','1×','speed','title="재생 속도"')+icon('cc','cc','한국어 자막')+icon('full','full','전체 화면')
 seek.max=last
 $('ticks').innerHTML=chapters.slice(1).map(c=>'<i style="left:'+100*c.start/last+'%"></i>').join('')
 seek.oninput=()=>jump(Number(seek.value));video.onloadedmetadata=refreshVideo
 video.onplay=video.onpause=video.onended=updateButtons
 video.ontimeupdate=()=>{if(repeat&&current>=0&&video.currentTime>=chapters[current].end-.03){video.currentTime=chapters[current].start;if(video.ended)play()}refreshVideo()}
 video.onpointerdown=e=>{if(e.pointerType==='pen'&&theme===4&&!writing){e.preventDefault();setPad(true)}}
 video.onclick=e=>{if(!(e.pointerType==='pen'&&theme===4))togglePlay()}
 refreshVideo();updateButtons()
}
function play(){video.play().catch(e=>{if(e.name!=='AbortError')toast('영상을 열지 못했어요. Safari 또는 Chrome에서 확인해 보세요.')})}
function togglePlay(){if(video.paused)play();else video.pause()}
function jump(t,autoplay=false){repeat=false;video.currentTime=Math.max(0,Math.min(t,last));refreshVideo();if(autoplay)play()}
function updateButtons(){
 $('overlay').hidden=!video.paused
 const el=q=>$('controls').querySelector('[data-act="'+q+'"]')
 el('play').innerHTML=ico(video.paused?'play':'pause')
 el('play').title=video.paused?'재생':'일시 정지';el('play').setAttribute('aria-label',el('play').title)
 el('sound').innerHTML=ico(video.muted?'mute':'sound')
 for(const [k,on] of [['sound',video.muted],['cc',video.textTracks[0].mode==='showing'],['loop',repeat]])el(k).setAttribute('aria-pressed',on)
 el('rate').textContent=video.playbackRate+'×'
}
function refreshVideo(){
 const t=video.currentTime
 $('timer').innerHTML=mm(t)+' <span>/ '+mm(last)+'</span>'
 seek.value=t;seek.setAttribute('aria-valuetext',mm(t))
 $('stage').style.setProperty('--pos',(100*t/last)+'%')
 const index=Math.max(0,chapters.findLastIndex(c=>c.start<=t+.01))
 if(current!==index){current=index;updateChapters()}
 updateButtons()
}
function chapterButtons(){
 return chapters.map((c,i)=>btn('chapter'+i,'<em>'+pad2(i)+'</em><span>'+c.title+'</span><small>'+mm(c.start)+'</small>','chapter')).join('')
}
function updateChapters(){
 all('.chapter').forEach((el,i)=>{el.setAttribute('aria-pressed',i===current);if(i===current)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')})
 for(const el of all('.nowTitle'))el.textContent=chapters[current].title
 for(const el of all('.nowText'))el.textContent=chapters[current].text
 for(const el of all('.nowIndex'))el.textContent=pad2(current)
 const prev=$('prev'),next=$('next')
 if(prev){prev.textContent=current?chapters[current-1].title:'처음부터';next.textContent=current<3?chapters[current+1].title:'직접 풀기'}
}
function renderVariant(i){
 theme=i
 gallery.hidden=true;studio.hidden=false;document.body.className='palette'+theme
 all('#switches button').forEach((b,j)=>b.setAttribute('aria-pressed',j===theme))
 const padBtn=btn('pad',ico('pen')+'<span>필기장 열기</span>','primary padButton')
 const summary=btn('marks',ico('marker')+'<span>시간 메모</span><small class="count"></small>','outline memoList')
 const quiz=btn('quiz',ico('exercise')+'<span>직접 풀기</span>','outline practice','aria-label="직접 풀기"')
 const currentChapter='<div class="now"><b><span class="nowIndex"></span>　<span class="nowTitle"></span></b><p class="nowText"></p></div>'
 const save=btn('memo',ico('plus',18)+'지금 메모','outline')
 const script=btn('script',ico('script')+'강의 대본','link')
 const index=chapterButtons()
 $('captionCard')?.remove()
 $('actions').innerHTML=summary+quiz+padBtn
 $('railTop').innerHTML='';$('sideTools').innerHTML='';$('index').innerHTML='';$('under').innerHTML=''
 if(theme===0){
  $('index').innerHTML='<div class="row indexTitle"><h2>강의 구간</h2><small>04</small></div><div class="stack">'+index+'</div><div class="extras">'+script+save+'</div>'
  $('under').innerHTML='<div class="brief row">'+currentChapter+btn('quick',ico('marker')+'장면 저장','outline')+'</div>'
 }else if(theme===1){
  $('index').innerHTML='<div class="forestTitle">구간</div><div class="stack">'+index+'</div>'
  $('sideTools').innerHTML=btn('pad',ico('pen',24)+'<span>필기</span>','padButton')+btn('memo',ico('time',23)+'시간 메모')+btn('script',ico('script',23)+'대본')+btn('quick',ico('marker',23)+'저장')
  $('under').innerHTML='<div class="forestFoot row">'+currentChapter+btn('loop',ico('loop')+'구간 반복','outline')+'</div>'
 }else if(theme===2){
  $('under').innerHTML='<div class="paperIndex">'+index+'</div>'
  $('actions').innerHTML=script+summary+quiz+padBtn
  $('actions').insertAdjacentHTML('afterbegin',save)
 }else if(theme===3){
  $('clayHandle').innerHTML=ico('grip',20)+'<span>필기</span>'+ico('left',16)
  $('under').innerHTML='<div class="clayIndex row">'+index+btn('quick',ico('marker')+'핀 고정','outline')+'</div>'
  $('actions').innerHTML=script+summary+quiz+padBtn
 }else{
  $('actions').innerHTML=script+summary+quiz+padBtn; $('railTop').innerHTML=btn('previous',ico('left')+'<span id="prev"></span>','rose')+'<div class="chapterSlots">'+index+'</div>'+btn('next','<span id="next"></span>'+ico('right'),'olive')
  $('under').innerHTML=lookPicker()+'<div class="row galleryFoot">'+script+save+'</div>'
  $('deck').insertAdjacentHTML('beforeend','<section id="captionCard">'+currentChapter+'<div class="row">'+script+btn('quick',ico('marker',17)+'장면 저장','outline')+'</div></section>')
  setLook(look)
 }
 $('clayHandle').hidden=theme!==3
 setPad(writing);updateChapters();refreshMarks();updateButtons()
 window.scrollTo(0,0)
}
function snapshot(){
 if(video.readyState<2){$('still').removeAttribute('src');video.addEventListener('loadeddata',()=>{if(writing&&theme===3)snapshot()},{once:true});return}
 shotAt=video.currentTime
 const canvas=document.createElement('canvas');canvas.width=800;canvas.height=450
 canvas.getContext('2d').drawImage(video,0,0,800,450)
 $('still').src=canvas.toDataURL('image/jpeg',.9)
 $('refControls').innerHTML=btn('fromShot',ico('play',13)+mm(shotAt)+' 장면','link')+btn('capture',ico('capture',16)+'다시 캡처','link')
}
function setPad(on){
 writing=on;studio.classList.toggle('writing',on);$('book').hidden=!on
 $('reference').hidden=theme!==3
 if(on&&theme===3)snapshot()
 all('.padButton').forEach(el=>{el.setAttribute('aria-expanded',on);el.querySelector('span').textContent=el.closest('#sideTools')?(on?'접기':'필기'):(on?'필기장 접기':'필기장 열기')})
 $('clayHandle').setAttribute('aria-label',on?'필기장 접기':'필기장 열기')
 if(theme===3){$('clayHandle').setAttribute('aria-label',on?'접기 · 필기장 접기':'필기 · 필기장 열기')} if(theme===3)$('clayHandle').innerHTML=ico('grip',20)+'<span>'+(on?'접기':'필기')+'</span>'+ico(on?'right':'left',16)
 if(writing)requestAnimationFrame(sizePaper)
}
function showMarks(){
 displayDialog('시간 메모',btn('memo',ico('plus')+mm(video.currentTime)+'에 메모 남기기','primary wide')+'<div id="allMarks">'+markItems()+'</div>')
}
function markItems(){
 return marks.length?marks.map(({at,name},i)=>'<div class="row marked">'+btn('saved'+i,'<b>'+mm(at)+'</b> <span>'+escapeHTML(name)+'</span>','saved')+icon('remove'+i,'cross','이 시간 메모 삭제')+'</div>').join(''):'<p>메모를 남기면 그 장면으로 바로 돌아갈 수 있어요.</p>'
}
function addMark(name,t){
 marks.push({name,at:t});marks.sort((a,b)=>a.at-b.at);refreshMarks();toast(mm(t)+'에 저장했어요.')
}
function refreshMarks(){
 all('.count').forEach(el=>el.textContent=marks.length||'')
 $('points').innerHTML=marks.map(m=>'<i style="left:'+100*m.at/last+'%"></i>').join('')
 $('timeMarks').innerHTML='<div class="row">'+btn('marks',ico('marker',16)+'시간 메모 '+marks.length,'link')+btn('memo',ico('plus',16)+'지금 메모','link')+'</div>'
 if($('allMarks'))$('allMarks').innerHTML=markItems()
}
function addPrompt(){
 memoAt=video.currentTime;video.pause()
 displayDialog('시간 메모 남기기','<form id="newMark"><label for="thought">'+mm(memoAt)+'　·　'+chapters[current].title+'</label><input id="thought" maxlength="130" placeholder="예를 들어, 구간의 양 끝을 비교해요"><button type="submit" class="primary wide">메모 저장</button></form>')
 $('thought').focus();$('newMark').onsubmit=e=>{e.preventDefault();addMark($('thought').value.trim()||chapters[current].title,memoAt);dialog.close()}
}
function showTest(){
 video.pause()
 displayDialog('조건을 바꿔 풀어 봐요','<p>0 ≤ x ≤ 4일 때 이차함수 y = x² − 2x + 4의 최댓값과 최솟값을 구하세요.</p><form id="test"><div class="row"><label>최댓값<input type="number" required step="any" id="high"></label><label>최솟값<input type="number" required step="any" id="low"></label></div><button type="submit" class="primary wide">확인하기</button></form><div id="explain" role="status"></div>'+btn('replay',ico('play',16)+'양 끝 비교 다시 듣기','link wide'))
 $('test').onsubmit=e=>{e.preventDefault();const ok=$('high').valueAsNumber===12&&$('low').valueAsNumber===3;$('explain').textContent=ok?'맞아요. x가 0, 1, 4일 때 y는 각각 4, 3, 12예요.':'꼭짓점 x = 1과 구간의 양 끝에서 값을 다시 비교해 봐요.'}
}
function setupInk(){
 $('notesControls').innerHTML=icon('example','peek','필기 예시 표시')+icon('pad','cross','필기장 접기')
 $('tools').innerHTML=['pen','mark','eraser'].map((n,i)=>icon(n,n,['펜','형광펜','지우개'][i])).join('')+'<i></i>'+['남색','주황색','청록색'].map((name,i)=>btn('color'+i,'<i></i>','swatch','aria-label="'+name+' 잉크"')).join('')+'<i></i>'+icon('undo','undo','되돌리기')+icon('redo','redo','다시 실행')
 $('sample').innerHTML=sketch(true).replace('#dcf5e1','#24437f').replace('#b4eda8','#587eb6')
 refreshTools();new ResizeObserver(sizePaper).observe($('canvas'))
 const c=$('canvas')
 const pos=e=>{let r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
 c.onpointerdown=e=>{if(device!==null||e.button!==0)return;device=e.pointerId;c.setPointerCapture(device);drawing={tool,color,pts:[pos(e)]};paint()}
 c.onpointermove=e=>{if(e.pointerId!==device||!drawing)return;let moves=e.getCoalescedEvents?.()||[];drawing.pts.push(...(moves.length?moves:[e]).map(pos));paint()}
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{if(e.pointerId!==device||!drawing)return;lines.push(drawing);drawing=null;device=null;undone=[];refreshTools();paint()}
 const grip=$('clayHandle')
 grip.onpointerdown=e=>{drag=e.clientX;swiped=false;grip.setPointerCapture(e.pointerId)}
 grip.onpointerup=e=>{if(drag!==null&&Math.abs(drag-e.clientX)>25){swiped=true;setPad(e.clientX<drag)}drag=null}
 grip.onpointercancel=()=>{drag=null;swiped=false}
}
function refreshTools(){
 $('sample').hidden=!example
 for(const el of all('#tools button,#notesControls [data-act=example],.tabs button')){
  const a=el.dataset.act
  if(['undo','redo'].includes(a))el.disabled=!(a==='undo'?lines:undone).length
  else el.setAttribute('aria-pressed',a===tool||a==='color'+color||a===(rawText?'type':'ink')||(a==='example'&&example))
 }
}
function sizePaper(){
 const c=$('canvas'),d=Math.min(devicePixelRatio,2)
 if(!c||!c.clientWidth||!c.clientHeight)return
 c.width=c.clientWidth*d;c.height=c.clientHeight*d;c.getContext('2d').setTransform(d,0,0,d,0,0);paint()
}
function paint(){
 const c=$('canvas'),ctx=c.getContext('2d'),colors=['#183f88','#ce4f24','#087969']
 ctx.clearRect(0,0,c.clientWidth,c.clientHeight)
 for(const l of drawing?[...lines,drawing]:lines){
  ctx.globalCompositeOperation=l.tool==='eraser'?'destination-out':'source-over'
  ctx.strokeStyle=l.tool==='mark'?'#fbd13d85':colors[l.color]
  ctx.lineWidth=l.tool==='mark'?16:l.tool==='eraser'?22:2.5
  ctx.lineCap=ctx.lineJoin='round';ctx.beginPath()
  for(const [i,[x,y]] of l.pts.entries()){const u=x*c.clientWidth,v=y*c.clientHeight;if(i===0){ctx.moveTo(u,v);ctx.lineTo(u+.1,v)}else ctx.lineTo(u,v)}
  ctx.stroke()
 }
}
function respond(a,b){
 if(a.startsWith('look'))return setLook(Number(a.at(-1)))
 if(a.startsWith('theme'))return renderVariant(Number(a.slice(5)))
 if(a.startsWith('chapter'))return jump(chapters[Number(a.slice(7))].start)
 if(a.startsWith('color')){tool='pen';color=Number(a.at(-1));refreshTools();return}
 if(a.startsWith('saved')){dialog.close();jump(marks[Number(a.slice(5))].at);return}
 if(a.startsWith('remove')){marks.splice(Number(a.slice(6)),1);refreshMarks();return}
 if(a.startsWith('talk')){dialog.close();jump(chapters[Number(a.slice(4))].start,true);return}
 switch(a){
 case 'gallery':video.pause();gallery.hidden=false;studio.hidden=true;document.body.className='';$('message').hidden=true;studio.classList.remove('focus');$('focus').textContent='집중 보기';window.scrollTo(0,0);break
 case 'focus':b.textContent=studio.classList.toggle('focus')?'시안':'집중 보기';break
 case 'play':togglePlay();break
 case 'back':jump(video.currentTime-5);break
 case 'nextChapter':jump(chapters[(current+1)%4].start);break
 case 'next':current===3?showTest():jump(chapters[current+1].start);break
 case 'previous':jump(chapters[Math.max(0,current-1)].start);break
 case 'rate':video.playbackRate=({1:1.25,1.25:1.5,1.5:2,2:.75,.75:1})[video.playbackRate];updateButtons();break
 case 'cc':video.textTracks[0].mode=video.textTracks[0].mode==='showing'?'hidden':'showing';updateButtons();break
 case 'sound':video.muted=!video.muted;updateButtons();break
 case 'loop':repeat=!repeat;updateButtons();toast(repeat?'이 구간을 반복해요.':'반복을 껐어요.');break
 case 'full':if(document.fullscreenElement)document.exitFullscreen();else if($('stage').requestFullscreen)$('stage').requestFullscreen().catch(()=>toast('브라우저에서 전체 화면을 열 수 없어요.'));else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();else toast('집중 보기로 바꿔 보세요.');break
 case 'pad':if(swiped&&b===$('clayHandle')){swiped=false;return}setPad(!writing);if(writing&&matchMedia('(max-width:760px)').matches)$('book').scrollIntoView({block:'nearest'});break
 case 'type':case 'ink':rawText=a==='type';$('inkArea').hidden=rawText;$('textArea').hidden=!rawText;refreshTools();if(rawText)$('text').focus();break
 case 'example':example=!example;refreshTools();break
 case 'pen':case 'mark':case 'eraser':tool=a;refreshTools();break
 case 'undo':case 'redo':{const [from,to]=a==='undo'?[lines,undone]:[undone,lines];if(from.length)to.push(from.pop());paint();refreshTools();break}
 case 'script':video.pause();displayDialog('강의 대본',chapters.map((c,i)=>btn('talk'+i,'<b>'+mm(c.start)+'　'+c.title+'</b><span>'+c.text+'</span>','talk')).join(''));break
 case 'quick':addMark(chapters[current].title,video.currentTime);break
 case 'memo':if(dialog.open)dialog.close();addPrompt();break
 case 'marks':showMarks();break
 case 'quiz':showTest();break
 case 'replay':dialog.close();jump(chapters[3].start,true);break
 case 'close':dialog.close();break
 case 'capture':snapshot();toast('현재 강의 장면을 붙였어요.');break
 case 'fromShot':jump(shotAt);break
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b)respond(b.dataset.act,b)})
document.addEventListener('keydown',e=>{if(studio.hidden||dialog.open||e.target.closest('input,textarea,button')||e.ctrlKey||e.altKey||e.metaKey)return;if(e.code==='Space'){e.preventDefault();togglePlay()}else if(e.code==='ArrowRight')jump(video.currentTime+5);else if(e.code==='ArrowLeft')jump(video.currentTime-5)})
$('close').innerHTML=ico('cross')
setupGallery();initMedia();setupInk()
function route(){
 const id=location.hash.slice(1)
 if(id==='gallery')return respond('gallery')
 if(/^[1-5]$/.test(id)){setPad(false);return renderVariant(Number(id)-1)}
 look=/^5-[1-4]$/.test(id)?Number(id.at(-1))-1:0
 renderVariant(4);setPad(true)
}
window.addEventListener('hashchange',route)
route()

