// Read-only source snapshots. Selecting a scene resets edits to that scene.
let scene=0
const scenesHeader=document.createElement('header')
scenesHeader.className='sceneTop'
$('bar').before(scenesHeader)
function showScene(i){
 clearTimeout(jobTimer)
 clearTimeout(toastTimer)
 $('toast').textContent=''
 const s=scenes[i]
 scene=i
 scenesHeader.innerHTML=wrap('line',row('<b>준호의 일주일</b>',btn('prevScene','‹ 이전 장면'),'<select id="scene" aria-label="장면 선택">'+scenes.map((a,n)=>'<option value="'+n+'" '+(n===i?'selected':'')+'>'+('월화수목금토일'[a.day])+' · '+a.title+'</option>').join('')+'</select>',btn('nextScene',i===scenes.length-1?'처음으로':'다음 장면 ›')),pill(s.device+' · '+(s.snapshot.role?'부모':'학생'))) + '<p>'+s.caption+'　<small>장면을 바꾸면 해당 시점의 예시 기록으로 돌아가요.</small></p>'
 scenesHeader.querySelector('[data-do=prevScene]').disabled=!i
 $('scene').onchange=e=>showScene(+e.target.value)
 if(document.querySelector('.desk video'))document.querySelector('.desk video').remove()
 state=structuredClone(s.snapshot.state)
 state.seconds=new Set(state.seconds)
 device=s.snapshot.device;manualDevice=true;role=s.snapshot.role
 const base='2027-04-'+(12+s.day)
 previewClock=base+(role?'T21:00:00':'T18:30:00')
 jump(s.snapshot.id)
 if(i===0)actions.annotate()
 window.scrollTo(0,0)
}
actions.prevScene=()=>showScene(Math.max(0,scene-1))
actions.nextScene=()=>showScene((scene+1)%scenes.length)
showScene(0)
