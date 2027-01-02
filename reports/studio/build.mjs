import {revise} from './model.mjs'
import {readFile,writeFile} from 'node:fs/promises'
const read=(file,enc='utf8')=>readFile(new URL(file,import.meta.url),enc)
const atlas=await read('../hoon-atlas.html')
const model=JSON.parse(atlas.match(/^const D=(.*)$/m)[1])
const map=revise(model,JSON.parse(atlas.match(/^const \[names,boards\]=(.*)$/m)[1])[1][0])
const movie=await read('../lesson-demo/math.mp4','base64')
const subs=await read('../lesson-demo/math.json')
if(Object.keys(model).length!==72)throw Error('화면 수 확인')
const data=JSON.stringify({model,map,subs:JSON.parse(subs),movie:'data:video/mp4;base64,'+movie}).replaceAll('<','\\u003c')
const html='<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hoon Study · 가족 학습 스튜디오</title><style>'+await read('studio.css')+await read('workbook.css')+'</style><body><header id="bar"></header><main id="studio"></main><dialog id="dialog"></dialog><div id="toast" role="status"></div><script>const {model,map,subs,movie}='+data+'\nconst readInk=(()=>{'+(await read('../../pen/recognition.mjs')).replace('export function','function')+';return recognizeLines})()\n'+(await Promise.all(['architecture.js','screens.js','workbook.js','day.js','week.js','studio.js'].map(x=>read(x)))).join('\n')+'</script></body></html>'
await writeFile(new URL('../hoon-studio.html',import.meta.url),html)
