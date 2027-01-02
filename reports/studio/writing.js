// Paper coordinates never depend on the device pixel ratio or the visible crop.
function sheetWidth(lines){
 let w=720
 for(const line of lines)for(const p of line)w=Math.max(w,p.x+16)
 return Math.ceil(w)
}
function sheetHeight(lines){
 let h=180
 for(const line of lines)for(const p of line)h=Math.max(h,p.y+32)
 return Math.ceil(h)
}
function mathPaper(j){
 const tool=(key,label,description)=>btn(key,label,'',j).replace('<button ','<button aria-label="'+description+'" ')
 return '<div class="writing scratch mathPaper">'+
 wrap('paperBar',row(tool('paperMove','이동','이동'),tool('eraseLine','한 획 취소','한 획 취소').replace('data-arg="'+j+'"','data-arg="'+j+'-scratch"')),
 row(tool('paperMinus','−','필기 축소'),tool('paperReset','100%','기본 배율로 복원'),tool('paperPlus','＋','필기 확대')),
 tool('paperFull','전체 화면','전체 화면'))+
 '<div class="paperWindow"><canvas width="720" height="320" data-writing="scratch" data-n="'+j+'" aria-label="'+(j+1)+'번 풀이 공간"></canvas></div>'+
 wrap('paperFoot',tool('paperUp','↑','위쪽 줄 보기'),'<small role="status"></small>',tool('paperDown','↓','아래쪽 줄 보기'))+'</div>'
}
function paperCanvas(j){return $('problem'+j)?.querySelector('.mathPaper canvas')}
const paperObserver=new ResizeObserver(entries=>{for(const e of entries)e.target.repaint?.()})
function bindPaper(c,q,j){
 const area=c.closest('.mathPaper'),g=c.getContext('2d')
 const button=key=>area.querySelector('[data-do="'+key+'"]')
 const v=q.paper??={x:0,y:0,zoom:100}
 let gesture=null
 function scale(){return v.zoom/100}
 function draw(){
  const w=c.clientWidth,h=c.clientHeight
  if(!w||!h)return
  const d=Math.min(2,devicePixelRatio||1),s=scale()
  if(c.width!==w*d||c.height!==h*d){c.width=w*d;c.height=h*d}
  g.setTransform(d,0,0,d,0,0)
  g.clearRect(0,0,w,h)
  g.lineWidth=1;g.strokeStyle='#dbe6f6'
  for(let y=36-v.y%36;y*s<h;y+=36){
   g.beginPath();g.moveTo(0,y*s);g.lineTo(w,y*s);g.stroke()
  }
  g.scale(s,s);g.translate(-v.x,-v.y)
  g.lineWidth=3;g.lineCap=g.lineJoin='round';g.strokeStyle='#204b9b'
  for(const l of q.scratch){
   if(!l.length)continue
   g.beginPath();g.moveTo(l[0].x,l[0].y)
   for(const p of l)g.lineTo(p.x,p.y)
   const p=l[l.length-1];g.lineTo(p.x+.01,p.y);g.stroke()
  }
  const moving=area.classList.contains('moving')
  button('paperMove').setAttribute('aria-pressed',String(moving))
  button('paperReset').textContent=v.zoom+'%'
  button('paperReset').setAttribute('aria-label',v.zoom+'% · 기본 배율로 복원')
  button('paperPlus').disabled=v.zoom>=200
  button('paperMinus').disabled=v.zoom<=75
  button('paperUp').disabled=v.y===0
  button('eraseLine').disabled=!q.scratch.length
  const line=Math.floor(v.y/36)+1
  const text=(moving?'드래그로 이동 · 이동을 다시 누르면 필기':'풀이 공간')+' · '+line+'번째 줄부터'
  const label=area.querySelector('small')
  if(label.textContent!==text)label.textContent=text
 }
 function point(e){
  const r=c.getBoundingClientRect()
  return {x:(e.clientX-r.left-c.clientLeft)/scale()+v.x,y:(e.clientY-r.top-c.clientTop)/scale()+v.y}
 }
 function pan(x,y){
  v.x=Math.max(0,Math.min(1200,x))
  v.y=Math.max(0,y)
  draw()
 }
 c.onpointerdown=e=>{
  if(!e.isPrimary||gesture)return
  if(e.isTrusted)c.setPointerCapture(e.pointerId)
  const moving=area.classList.contains('moving')
  gesture={id:e.pointerId,moving,x:e.clientX,y:e.clientY,left:v.x,top:v.y}
  if(!moving){q.scratch.push([point(e)]);rememberWork('book',j);draw()}
 }
 c.onpointermove=e=>{
  if(gesture?.id!==e.pointerId)return
  if(gesture.moving)return pan(gesture.left+(gesture.x-e.clientX)/scale(),gesture.top+(gesture.y-e.clientY)/scale())
  q.scratch.at(-1).push(point(e));draw()
 }
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{
  if(gesture?.id!==e.pointerId)return
  if(e.type==='pointerup')c.onpointermove(e)
  gesture=null;updateCount()
 }
 c.paperTool=key=>{
  if(key==='paperMove')area.classList.toggle('moving')
  if(key==='paperUp'||key==='paperDown')return pan(v.x,v.y+(key==='paperUp'?-144:144))
  if(key==='paperReset'){v.zoom=100;v.x=0}
  if(key==='paperPlus'||key==='paperMinus')v.zoom=Math.min(200,Math.max(75,v.zoom+(key==='paperPlus'?25:-25)))
  pan(v.x,v.y)
 }
 c.repaint=draw
 paperObserver.observe(c);draw()
}
const paperActions=Object.fromEntries(['paperMove','paperPlus','paperMinus','paperReset','paperUp','paperDown'].map(k=>[k,j=>paperCanvas(j)?.paperTool(k)]))
function togglePaper(j){
 const el=$('problem'+j),button=el.querySelector('[data-do=paperFull]')
 const full=el.classList.toggle('paperFull')
 button.textContent=full?'원래 화면':'전체 화면'
 button.setAttribute('aria-label',full?'원래 화면':'전체 화면')
 if(full)el.dataset.returnY=scrollY
 for(const node of document.querySelectorAll('#bar,.controls,.desk .apphead,.desk .nav,.desk .bodyHead,.desk .gradebar,.desk .gradebar~.problem:not(.paperFull),.desk .content>.stack>.line'))node.inert=full
 if(!full)window.scrollTo(0,Number(el.dataset.returnY))
 paperCanvas(j).repaint()
 button.focus({preventScroll:true})
}
function reviewPaper(lines){
 return '<svg width="100%" viewBox="0 0 '+sheetWidth(lines)+' '+sheetHeight(lines)+'" aria-label="내 풀이" role="img">'+lines.map(l=>'<polyline fill="none" stroke="#204b9b" stroke-linecap="round" stroke-width="3" points="'+l.map(p=>Number(p.x)+','+Number(p.y)).join(' ')+'"/>').join('')+'</svg>'
}
