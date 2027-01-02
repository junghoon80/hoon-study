import {readFileSync,writeFileSync} from 'node:fs'
import {catalog} from '../../reports/studio/bank/catalog.mjs'
const source=JSON.parse(readFileSync('../../reports/bank/drafts.json'))
const rows=catalog(source).filter(r=>r.draft)
const variants=['기준안','초안','복수']
const equivalent=['56 명','the artist','1.0','18 km/h','2000 명/km²','강화도 조약 체결(1876년)']
const data=rows.flatMap((r,i)=>variants.map((v,j)=>{
 const d=j===1?r.draft:r.ref
 const choices=[d.answer,j===2?equivalent[i]:d.alternative]
 if((i+j)%2===0)choices.reverse()
 return {id:r.id+'-'+j,material:r.material,question:d.question,choices}
}))
writeFileSync(process.argv[2],JSON.stringify(data))
