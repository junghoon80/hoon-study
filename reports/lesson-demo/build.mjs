import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=n=>fs.readFileSync(n,'utf8')
const demo=fs.existsSync('math.mp4')&&fs.existsSync('math.json')
const chapter=demo?JSON.parse(read('math.json').replace(/^\uFEFF/,'')):['구간 확인','완전제곱식','꼭짓점','양 끝 비교'].map((title,i)=>({title,start:i*11,end:(i+1)*11,text:title}))
const media=demo?fs.readFileSync('math.mp4').toString('base64'):''
const thumbs=process.argv[2]?JSON.parse(read(process.argv[2])):[]
const doc=read('shell.html').replace('/*CSS*/',()=>read('design.css')).replace('/*JS*/',()=>[
  'const chapter='+JSON.stringify(chapter)+', covers='+JSON.stringify(thumbs)+';',
  'const clip64="'+media+'";', read('sketch.js'),read('app.js')
].join('\n'))
fs.writeFileSync('../hoon-study-lesson-studio.html',doc)
console.log({demo,chapters:chapter.length,thumbs:thumbs.length,bytes:Buffer.byteLength(doc)})
