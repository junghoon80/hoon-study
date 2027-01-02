const labels=['국어','영어','수학','과학','통합사회','한국사']
const root=document.getElementById('root')
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const btn=(k,t,i=0,c='',off=false)=>`<button data-k="${k}" data-i="${i}" class="${c}" ${off?'disabled':''}>${esc(t)}</button>`
const box=t=>'<section class="box pad">'+t+'</section>'
function figure(t){
 if(!t.type)return ''
 const {x,y,alt}=t
 if(t.type==='서술형')return '<p>'+esc(alt)+'</p>'
 const graph=t.type==='그래프',end=x>0?340:80,d=x>0?1:-1
 const drawing=graph?`<path d="M64 12V160H366" stroke="#506383" fill="none"/><text x="8" y="16">위치(m)</text><text x="65" y="180">0</text><text x="300" y="180">2</text><text x="322" y="180">시간(s)</text><path stroke="#b1c0d6" stroke-dasharray="4 4" fill="none" d="M64 ${160-y*9}H305V160"/><line x1="64" y1="${160-x*9}" x2="305" y2="${160-y*9}" stroke="#204fbb" stroke-width="4"/><text x="36" y="${165-x*9}">${x}</text><text x="36" y="${165-y*9}">${y}</text>`:
 `<text x="210" y="38" text-anchor="middle">오른쪽이 양의 방향이에요</text><circle cx="${420-end}" cy="95" r="18" fill="#182d49"/><path d="M${420-end} 95H${end}l${-18*d} -14m0 28l${18*d} -14" fill="none" stroke="#2455bc" stroke-width="5"/><text text-anchor="middle" x="210" y="140">${Math.abs(x)} m/s · ${y}초</text>`
 return '<svg role="img" aria-label="'+esc(alt)+'" viewBox="0 0 420 190">'+drawing+'</svg>'
}
