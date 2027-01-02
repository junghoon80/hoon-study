// Normalize to metres, seconds, m/s or the exact statistical dimension.
const units={
 distance:{m:1,km:1000,cm:.01},duration:{s:1,min:60,h:3600,ms:.001},
 speed:{'m/s':1,'km/h':1/3.6,'cm/s':.01,'m/min':1/60},
 density:{'명/km2':1,'명/㎢':1},growth:{'%':1},points:{'%p':1,'%P':1,'퍼센트포인트':1},
 count:{명:1},roots:{'':1,개:1},gap:{년:1}
}
export function quantity(input,type){
 const m=String(input).normalize('NFKC').trim().match(/^([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*([^\d\s.,].*|)$/)
 if(!m)return null
 const u=m[2].replace(/\s/g,'')
 if(!Object.hasOwn(units[type]||{},u))return null
 const value=Number(m[1].replaceAll(',',''))*units[type][u]
 return Number.isFinite(value)?value:null
}
function ratio(a,b){
 if(!Number.isFinite(a)||!Number.isFinite(b)||b<=0)throw Error('자료 또는 분모 오류')
 return a/b
}
const pronouns={person:['who'],thing:['which'],possessive:['whose'],restrictPerson:['who','that'],restrictThing:['which','that'],objectPerson:['who','whom','that']}
export function solution({type,data:d}){
 switch(type){
  case 'count':if(d.yes>=0&&d.yes<=d.total)return d.yes;break
  case 'roots':return Math.sign(d.b*d.b-4*d.c)+1
  case 'gap':return Math.abs(d.b-d.a)
  case 'speed':return ratio(quantity(d.d,'distance'),quantity(d.t,'duration'))
  case 'density':return ratio(d.population*d.scale,d.area)
  case 'growth':return 100*ratio(d.after-d.before,d.before)
  case 'points':return d.after-d.before
  case 'pronoun':if(Object.hasOwn(pronouns,d.kind))return pronouns[d.kind]
 }
 throw Error('지원하지 않는 조건')
}
export function judge(t,options){
 if(options.length!==2)return 'error'
 const answer=solution(t)
 const mask=options.reduce((mask,o,i)=>{
  const x=quantity(o,t.type)
  const valid=Array.isArray(answer)?answer.includes(o.trim().toLowerCase()):x!==null&&Math.abs(x-answer)<1e-9
  return mask+(valid?1<<i:0)
 },0)
 return ['none','A','B','both'][mask]
}
export function gate(key,review,rule){
 return ['A','B'].includes(key)&&key===review&&key===rule
}
