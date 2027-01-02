import {readFile,writeFile} from 'node:fs/promises'
const read=f=>readFile(new URL(f,import.meta.url),'utf8')
const data={lab:{quality:{...JSON.parse(await read('../../quality/result.json')),repeat:JSON.parse(await read('../../quality/repeat.json')),audit:JSON.parse(await read('../../quality/audit.json'))},cross:JSON.parse(await read('../../cross/results.json')),assessment:JSON.parse(await read('../../recovery/assessment.json')),review:JSON.parse(await read('../../recovery/codex-review.json')),writer:JSON.parse(await read('../../recovery/writer.json'))},drafts:JSON.parse(await read('../../bank/drafts.json')),sources:JSON.parse(await read('../../subjects/sources.json'))}
const js=(await Promise.all(['catalog.mjs','verify.mjs','engine.mjs','cross.mjs','quality-tasks.mjs','quality-evidence.mjs','quality.mjs','repair.mjs','ui.js'].map(read))).join('\n').replace(/^import .*$/gm,'').replace(/^export /gm,'')
const page='<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>H:Study · 문제은행</title><style>'+await read('bank.css')+'</style></head><body><div id="app"></div><dialog id="dlg"></dialog><div role="status" id="toast"></div><script>const {drafts,sources,lab}='+JSON.stringify(data).replaceAll('<','\\u003c')+'\n'+js+'</script></body></html>'
await writeFile(new URL('../../hoon-bank.html',import.meta.url),page)
await writeFile(new URL('../../hoon-recovery.html',import.meta.url),page.replace('H:Study · 문제은행','H:Study · 채점 복구 체험'))
await writeFile(new URL('../../hoon-cross.html',import.meta.url),page.replace('H:Study · 문제은행','H:Study · 강의 교차 검증'))
await writeFile(new URL('../../hoon-quality.html',import.meta.url),page.replace('H:Study · 문제은행','H:Study · 생성 문항 재검증'))
