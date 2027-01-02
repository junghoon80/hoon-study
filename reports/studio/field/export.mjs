import {sources} from './validate.mjs'
import {writeFileSync} from 'node:fs'
const path=name=>new URL('../../field/'+name,import.meta.url)
import {publish} from './gate.mjs'
const items=publish().rows
const names=['국어','영어','수학','과학','통합사회','한국사']
const table=[['번호','과목','강의명','공식 강의','재생 초','근거 요약','문제','정답','오답','해설','최초 검토','수정 여부','근거 동반 검토','목업 판정','재심 사유']]
for(const t of items){
 const source=sources[t.lecture]
 table.push([t.id,names[t.lecture[0]],source.title,source.url,t.start,t.note,(t.alt||'')+t.q,t.a,t.b,t.why,t.first?.join('/')||'',t.type?'추가':t.changed?'수정':'유지',t.second?.join('/')||'',t.errors.length?'보류':t.disputed?'두 AI 재심 통과':'교차 검토 승인',t.decision||''])
}
const csv=table.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
writeFileSync(path('items.csv'),'\ufeff'+csv+'\r\n')
