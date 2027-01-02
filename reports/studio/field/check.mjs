import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {scan,pack} from './validate.mjs'
const read=name=>readFileSync(new URL('../../field/'+name,import.meta.url),'utf8')
const decisions=JSON.parse(read('decisions.json'))
const all=scan(decisions)
assert.equal(all.length,180)
assert.equal(all.filter(t=>t.errors.length).length,0)
const raw=scan()
const input=read('questions.psv').trim().split('\n')
const summary=[]
for(let s=0;s<6;s++){
 const subset=all.filter(t=>Number(t.lecture[0])===s)
 assert.equal(subset.length,30)
 for(const n of [15,30]){
  const items=pack(all,s,n)
  assert.equal(items.length,n)
  for(let k=0;k<3;k++)assert.equal(items.filter(t=>t.lecture===String(s)+k).length,n/3)
  assert.ok(items.every(t=>!t.errors.length))
 }
 const stats={initial:subset.filter(t=>t.first.some(v=>v!=='일치')).length,revised:subset.filter(t=>t.changed).length,disputed:subset.filter(t=>t.disputed).length}
 summary.push(stats)
 assert.equal(pack(raw,s,30).length,stats.disputed?0:30)
 const block=structuredClone(all)
 block.filter(t=>t.lecture===String(s)+0).slice(0,6).forEach(t=>t.errors.push('근거 변경'))
 assert.equal(pack(block,s,15).length,0)
 assert.equal(pack(block,s,30).length,0)
}
for(const i of Object.keys(decisions)){
 const updated=[...input];updated[i-1]+=' 재검토'
 assert.ok(scan(decisions,updated)[i-1].errors.length)
}
console.log(summary)
console.log(new Set(all.map(t=>t.key)).size,'segments',new Set(all.map(t=>t.lecture)).size,'lectures')
import {sources} from './validate.mjs'
for(const s of Object.values(sources)){
 const old=s.title
 s.title+=' 변경'
 assert.ok(scan(decisions).filter(t=>sources[t.lecture]===s).every(r=>r.errors.length))
 s.title=old
}
for(let i=0;i<180;i++){
 const copy=input.slice()
 copy[i]+='.'
 assert.ok(scan(decisions,copy)[i].errors.length)
}
// Recompute the quantitative items from the values used in the lectures and applications.
const calc=(id,value,unit='')=>{
 const q=all[id-1]
 assert.equal(q.a.replaceAll('−','-'),String(value)+unit,id+' '+q.q)
}
calc(41,3*4,'개')
calc(65,-(4));calc(66,4**2-2*1);calc(67,-1-1)
calc(68,12/2)
const xy=(12/2-2**2)/3
assert.equal(xy,2/3);assert.equal(2**2+2*xy,16/3)
calc(71,2*0+5);calc(72,3);calc(73,4);calc(74,(3+1)*4)
calc(76,2-1);calc(77,(-1-2)/(2+1));calc(78,1-(-2));calc(80,(1-2)*5+3)
calc(81,Math.cbrt(27),'y');calc(85,Math.sqrt(3**2+16));calc(90,1+9+4)
for(let x=-5;x<=5;x++){
 assert.equal(0+(x+3)*(x**2-3*x+9),x**3+27)
 assert.equal(0+(x-1)*(x+5),x*x+4*x-5)
 assert.equal(0+(x-1)*(x*x-x-6),x**3-2*x*x-5*x+6)
}
calc(94,(15-5)/2,' m/s');calc(96,15/3,'초');calc(99,Math.abs(-1)*4,' m')
calc(104,(10+30)/2,' m/s');calc(105,500/20,'초');calc(106,(30-10)/25,' m/s²')
calc(107,2*40/25,' m/s²');calc(108,3.2*5,' m/s');calc(109,4-4,' m/s');calc(110,2/4,'초 후')
calc(114,4*10,' kg·m/s');assert.equal(all[114].a,'+'+4*(15-10)+' N·s')
assert.equal(all[115].a,'+'+(20/10)+' N');calc(117,-1-3,' m/s')
calc(118,-8/.2,' N');calc(120,2*6/2,' N·s')
console.log('source, content, quantity and algebra checks passed')
