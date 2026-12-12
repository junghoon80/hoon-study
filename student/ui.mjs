const shapes={
  help:'<circle cx="12" cy="12" r="9.25"/><path d="M9.5 9a2.6 2.6 0 0 1 5.1.6c0 2-2.6 2.3-2.6 4.2m0 2.9v.1"/>',
  home:'<path d="M3 10 12 2.8 21 10v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>',
  arrow:'<path d="m9 5 7 7-7 7"/>',
  back:'<path d="m15 5-7 7 7 7"/>',
  down:'<path d="m5 9 7 7 7-7"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  flag:'<path d="M5 22V4c6-5 8 4 15 0v10c-7 4-9-5-15 0" />',
  check:'<path d="m5 12 4.4 4.8L19 7"/>',
  edit:'<path d="M7 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-6M17 2l4 4-11 11-5 1 1-5Z"/>',
  cal:'<rect x="3" y="4.5" width="18" height="16.5" rx="3.2"/><path d="M7.5 2.5v4m9-4v4M3 10h18"/>',
  target:'<path d="M20.9 10.8a9 9 0 1 1-7.7-7.7M17 12a5 5 0 1 1-5-5m0 5 8-8m-4 4V5l3-3v3h3l-3 3z"/>',
  chart:'<path d="M4 20V14a1.6 1.6 0 1 1 3.2 0v6zm6.5 0V5a1.6 1.6 0 1 1 3.2 0v15zm6.5 0V10a1.6 1.6 0 1 1 3.2 0v10z" fill="currentColor" stroke-width=".7"/>',
  trend:'<path d="m2 17 7-7 4 4 8-9M14 5h7v7"/>',
  up:'<path d="M12 20V4m-7 7 7-7 7 7"/>',
  list:'<circle cx="12" cy="12" r="9.3"/><path d="m8 12 3 3 5-6"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  rows:'<path d="M8 6h12M8 12h12M8 18h12M3 6h1M3 12h1M3 18h1"/>',
  notes:'<rect x="4" y="2.5" rx="2.5" width="16" height="19"/><path d="M8.5 3v18M12 8h4m-4 4h3"/>',
  bell:'<path d="M9 20a3.25 3.25 0 0 0 6 0M4 17c-1 0-1.3-.9-.6-1.9C7 11 3 3 12 3s5 8 8.6 12.1c.7 1 .4 1.9-.6 1.9Z"/>',
  gear:'<path d="m9.6 3 .5-1h3.8l.5 2.2 2 .9 2.1-1.2 2.6 3-1.2 1.7.8 2 1.7.4v3.2l-2 .5-.9 2 1 1.8-2.6 2.5-2-1.1-2 .7-.5 1.5h-3l-.6-1.7-2.2-.8-1.7 1-2.6-2.7 1-1.8-.8-2L1.6 14v-3.7l1.9-.5.9-2.1-1.1-1.9 2.6-2.6 2 1 1.5-.5Z"/><circle cx="12" cy="12" r="3.2"/>',
  side:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M9 4v16"/>',
  more:'<path stroke-width="3.4" d="M4 12h.1m7.9 0h.1m7.9 0h.1"/>',
  time:'<circle cx="12" cy="12" r="9.25"/><path d="M12 6v6l4 2"/>',
  book:'<path d="M2 4q6-2 10 1 4-3 10-1v15q-6-2-10 1-4-3-10-1zM12 5v15"/>',
  spark:'<path d="M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10Z"/>'
};
export function icon(name,n=20,sw=1.75){return `<svg aria-hidden="true" focusable="false" width="${n}" height="${n}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" fill="none">${shapes[name]}</svg>`}
export const logo=`<div class="logo"><svg aria-hidden="true" focusable="false" width="37" height="34" viewBox="0 0 37 34" fill="none"><path d="M3.8 24.8 14.6 6.2a3.8 3.8 0 0 1 6.6 3.8L10.4 28.6a3.8 3.8 0 0 1-6.6-3.8Z" fill="#499BFF"/><path d="M6.8 23.6 27.4 9.2" stroke="#1377F6" stroke-width="7.6" stroke-linecap="round"/><path d="M16 24.8 27 6.2a3.8 3.8 0 0 1 6.6 3.8L22.7 28.6a3.8 3.8 0 0 1-6.7-3.8Z" fill="#005AEA"/></svg>Hoon</div>`;
Object.assign(shapes,{
 grad:'<path d="m2 9 10-5 10 5-10 5zM6 11.3V17q6 4.2 12 0v-5.7M22 9v7"/>',
 math:'<path d="M3 6.5h7M6.5 3v7M14 6.5h7M4 15l5 5m0-5-5 5m10-3h7m-3.5-2.9v.15m0 5.55v.15"/>',
 science:'<path d="M9 3h6m-5 0v7L4 19a1.3 1.3 0 0 0 1 2h14a1.3 1.3 0 0 0 1-2l-6-9V3M7 15h10"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3q-8 9 0 18 8-9 0-18Z"/>',
 abc:'<path d="m2.5 18 5-13 5 13m-8-4.5h6.4m4-3q5-3.7 6 1V18m0-5.1q-7.2-.4-6 3.5.6 3.2 5.6.3"/>',
 right:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
 drop:'<path d="M12 4v16m-7-7 7 7 7-7"/>',
 pen:'<path d="m3 21 5.5-1L21 7.5 16.5 3 4 15.5zM14 5.5l4.5 4.5M4 15.5l4.5 4.5"/>',
 close:'<path d="M5 5l14 14M19 5 5 19"/>'
})
const colors=[['국어',86,90,'book','orange'],['수학',82,91,'math','blue'],['영어',92,88,'abc','green'],['과학',84,87,'science','violet'],['사회',86,86,'globe','ocean']];
export const diff=(n,unit='')=>n?`<strong class="delta row ${n>0?'gain':'loss'}">${icon(n>0?'up':'drop',16,2.45)}${Math.abs(n)}${unit}<span class="sr">${n>0?' 상승':' 하락'}</span></strong>`:`<span class="noChange"><span aria-hidden="true">–</span><span class="sr">변화 없음</span></span>`;

export const chart=(vals,labels,max,mini=false,title='성적 추이',description='')=>{
  const w=mini?330:604, h=mini?140:226, left=mini?25:37, right=w-(mini?18:28), top=mini?12:17, bottom=h-(mini?28:36);
  const last=vals.length-1
  const low=max===100&&Math.min(...vals)>=65?60:0
  const pos=i=>last?left+i*(right-left)/last:(left+right)/2, yy=v=>top+(max-v)*(bottom-top)/(max-low);
  const ticks=Array.from({length:5},(_,i)=>+((low+(max-low)*i/4).toFixed(2)));
  const line=vals.map((v,i)=>i?`C${pos(i-.605)} ${yy(vals[i-1])} ${pos(i-.395)} ${yy(v)} ${pos(i)} ${yy(v)}`:`M${pos(i)} ${yy(v)}`).join(' ');
  return `<svg class="gradeplot" role="img" aria-labelledby="trend-title" aria-describedby="trend-values" viewBox="0 0 ${w} ${h}" width="100%" overflow="visible">
  <title id="trend-title">${esc(title)}</title><desc id="trend-values">${esc(description||labels.map((label,i)=>label+' '+vals[i]).join('. '))}</desc>
  <defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#1684ff" stop-opacity=".22"/><stop offset="1" stop-color="#1886ff" stop-opacity=".007"/></linearGradient>
  <linearGradient id="ink"><stop stop-color="#35aaff"/><stop offset="1" stop-color="#0070ff"/></linearGradient></defs>
  ${ticks.map(num=>`<path d="M${left} ${yy(num)}H${right+6}" stroke="#e4e9f0" stroke-dasharray="${num===low?0:'3 4'}"/><text x="${left-(mini?8:13)}" y="${yy(num)+4}" text-anchor="end">${num}</text>`).join('')}
  <path d="${line}V${bottom}H${pos(0)}Z" fill="url(#shade)"/><path d="${line}" fill="none" stroke="url(#ink)" stroke-width="${mini?2.65:3.7}" stroke-linecap="round"/>
  ${vals.map((v,i)=>`<g transform="translate(${pos(i)} ${yy(v)})">${i==last?`<circle fill="#007bff21" r="${mini?9:13}"/>`:''}<circle r="${mini?3.4:i==last?5.4:4.3}" fill="${i==last?'#007aff':'white'}" stroke="#1285ff" stroke-width="${mini?2:2.6}"/><text class="pointLabel ${i===last?'last':''}" text-anchor="middle" y="${mini?-11:-16}">${v}</text></g>
  <text class="xaxis ${i==last?'current':''}" x="${pos(i)}" y="${h-7}" text-anchor="middle">${esc(labels[i])}</text>`).join('')}
  </svg>`
}
Object.assign(shapes,{
 camera:'<path d="M3 7h4l2-3h6l2 3h4q1 0 1 2v10q0 1-1 1H3q-1 0-1-1V9q0-2 1-2Z"/><circle cx="12" cy="13" r="4"/>',
 upload:'<path d="M12 15V3m-5 5 5-5 5 5M3 14v6q0 1 2 1h14q2 0 2-1v-6"/>',
 phone:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M11 18h2"/>',
 scan:'<path d="M3 8V4q0-1 1-1h4m8 0h4q1 0 1 1v4m0 8v4q0 1-1 1h-4m-8 0H4q-1 0-1-1v-4M5 12h14"/>',
 mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/>',
 photo:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.6"/><path d="M3.5 18 9 13l3.5 3 4.5-6 4 5"/>'
})
export function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
export function styleFor(s){const r=colors.find(x=>x[0]===s);return r?[r[3],r[4]]:['book','blue']}
export function demo(withActivity=false){
  const exams=['중2 2학기 중간고사','중2 2학기 기말고사','중3 1학기 중간고사','중3 1학기 기말고사','중3 2학기 중간고사','중3 2학기 기말고사'].map((title,i)=>({
    title,type:'학교 내신',id:'sample'+i,date:['2025-10-14','2025-12-04','2026-04-23','2026-07-05','2026-10-13','2026-12-09'][i],max:100,unit:'점',
    rows:colors.map(([subject,b,a],j)=>({subject,score:i>=4?i===5?a:b:[[82,87,81,83],[72,81,77,86],[83,91,89,93],[71,79,86,80],[81,82,83,87]][j][i]}))
  }))
  exams.unshift({id:'sampleA',type:'학원 시험',date:'2026-12-08',title:'이차함수 단원평가',unit:'문제',max:10,rows:[{subject:'수학',score:4,reason:'부호 실수'}]})
  const lessons=withActivity?[{id:'sampleLesson',date:'2026-12-07',time:'18:00',name:'영어 독해 수업',subject:'영어',book:'독해 연습',topic:'문단의 주제 찾기',page:42,total:120,state:'이해했어요',homework:'43쪽 1~3번',done:false,external:''}]:[]
  const mistakes=withActivity?[{id:'sampleMistake',date:'2026-12-08',subject:'수학',text:'y = (x − 2)² + 3의 꼭짓점은?',answer:'괄호 안이 0일 때 제곱한 값이 가장 작아요. x = 2를 넣으면 y = 3이므로 꼭짓점은 (2, 3)이에요.',source:'예시 풀이',photo:'',done:false}]:[]
  return {exams,goals:[{id:'sampleG',base:'sampleA',subject:'수학',target:7,title:'이차함수 10문제 중 7개 맞히기',result:null,due:'2026-12-15'}],lessons,mistakes}
}

export function overviewTrend(values,labels,max,compact=false,title='시험 평균 추이',unit='점'){
  if(!Number.isFinite(max)||max<=0)return ''
  const points=values.map((value,index)=>({value,label:String(labels[index]??'')}))
    .filter(({value})=>Number.isFinite(value)&&value>=0&&value<=max).slice(-6)
  if(!points.length)return ''

  const width=compact?310:480,height=compact?90:126
  const top=8,bottom=height-22,right=width-7
  const low=Math.min(...points.map(p=>p.value))>=max*.6?max*.6:0
  const ticks=[low,(low+max)/2,max]
  const tickText=value=>String(Number(value.toFixed(4)))
  const left=12+Math.max(...ticks.map(n=>tickText(n).length))*6
  const y=value=>bottom-(value-low)/(max-low)*(bottom-top)
  const last=points.length-1
  const x=index=>last?left+(right-left)*index/last:(left+right)/2
  const line=points.map((p,i)=>(i?'L':'M')+x(i)+' '+y(p.value)).join(' ')
  const color='#365cc4'
  const description=title+'. '+max+unit+' 기준. '+points.map(p=>p.label+' '+p.value+unit).join('. ')
  const dates=[...new Set([0,Math.floor(last/2),last])]
  const grid=ticks.map(n=>`<path d="M${left} ${y(n)}H${right}" stroke="#e5e8ed"/><text x="${left-8}" y="${y(n)+3.5}" text-anchor="end">${tickText(n)}</text>`).join('')
  const dateLabels=dates.map(i=>{
    const date=points[i].label.replace(/^(\d{2})(\d{2})-(\d{2})-(\d{2})$/,'$2.$3.$4')
    const anchor=!last?'middle':i===0?'start':i===last?'end':'middle'
    return `<text x="${x(i)}" y="${height-3}" text-anchor="${anchor}">${esc(date)}</text>`
  }).join('')
  const shape=last?`<path d="${line}V${bottom}H${left}Z" fill="${color}" fill-opacity=".045"/><path d="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`:''
  return `<svg class="overviewTrend" role="img" aria-label="${esc(description)}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%">
    <title>${esc(description)}</title><g fill="#687380" font-size="${compact?10.5:11}">${grid}${dateLabels}</g>
    ${shape}<circle cx="${x(last)}" cy="${y(points[last].value)}" r="4" fill="${color}" stroke="white" stroke-width="1.5"/>
  </svg>`
}

export function feedTrend(values,labels,max,unit='점',title='성적 추이'){
  if(!Array.isArray(values)||!Number.isFinite(max)||max<=0)return ''
  const points=values.map((value,i)=>({value,label:String(labels?.[i]||((i+1)+'회차'))}))
    .filter(p=>Number.isFinite(p.value)&&p.value>=0&&p.value<=max)
  if(!points.length)return ''

  const width=420,height=82,top=9,bottom=60,right=width-6,last=points.length-1
  const floor=points.every(p=>p.value/max>=.6) ? .6 : 0
  const scaleY=ratio=>bottom-(ratio-floor)/(1-floor)*(bottom-top)
  const ratios=[floor,(floor+1)/2,1]
  const tickText=ratio=>String(Number((max*ratio).toPrecision(4)))
  const left=10+Math.max(...ratios.map(ratio=>tickText(ratio).length))*7
  const x=i=>last?left+(right-left)*i/last:(left+right)/2
  const y=i=>scaleY(points[i].value/max)
  const grid=ratios.map(ratio=>{
    const position=scaleY(ratio)
    return `<path d="M${left} ${position}H${right}" stroke="currentColor" stroke-opacity=".16" stroke-width=".75"/><text x="${left-7}" y="${position+4}" text-anchor="end">${tickText(ratio)}</text>`
  }).join('')
  const line=points.map((p,i)=>(i?'L':'M')+x(i)+' '+y(i)).join(' ')
  const dateIndices=last>=4?[0,Math.floor(last/2),last]:last?[0,last]:[0]
  const dates=dateIndices.map(i=>{
    const label=points[i].label.replace(/^(\d{2})(\d{2})-(\d{2})-(\d{2})$/,'$2.$3.$4')
    const anchor=!last?'middle':i===0?'start':i===last?'end':'middle'
    return `<text x="${x(i)}" y="${height-4}" text-anchor="${anchor}">${esc(label)}</text>`
  }).join('')
  const description=esc(title+'. '+max+unit+' 기준. '+points.map(p=>p.label+' '+p.value+unit).join('. '))
  return `<svg xmlns="http://www.w3.org/2000/svg" class="feedTrend" role="img" aria-label="${description}" viewBox="0 0 ${width} ${height}" width="100%">
    <title>${description}</title><g color="#615673" fill="currentColor" font-size="12">${grid}${dates}</g>
    <path d="${line}" fill="none" stroke="#60448b" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x(last)}" cy="${y(last)}" r="3.7" fill="#60448b" stroke="#f6f1ff" stroke-width="1.4"/>
  </svg>`
}
