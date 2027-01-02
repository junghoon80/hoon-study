import {readFileSync,writeFileSync} from 'node:fs'
import vm from 'node:vm'
const read=p=>readFileSync(new URL('../../reports/'+p,import.meta.url),'utf8')
const context={subjectSources:JSON.parse(read('subjects/sources.json')),practiceData:JSON.parse(read('adaptive/sets.json'))}
const packs=vm.runInNewContext(read('studio/subject-data.js')+'\nsubjectSources.map((_,k)=>subjectPack(k))',context)
const blind=packs.map(({material,items},k)=>{
 const source=[material,material,'',`시간(초):0,5,10. 누적 이동거리(m):0,${material.d},${material.d}. 사이 구간은 직선.`,`지역 A,B,C의 [인구(명),면적(km²)]: ${JSON.stringify(material)}`,material][k]
 return {name:context.subjectSources[k].name,material:String(source),tasks:items.filter(q=>q.key!==undefined).map(q=>q.title+(q.options?' 선택지 '+q.options.join(' / '):' 단위 '+q.unit))}
})
writeFileSync(process.argv[2],JSON.stringify(blind))
