import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.HOON_CHROMIUM||'/usr/bin/chromium'})
try{
 const p=await b.newPage({viewport:{width:1280,height:920}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.setDefaultTimeout(3500)
 await p.setContent(await readFile(new URL('../hoon-week.html',import.meta.url),'utf8'))
 await p.locator('#scene').waitFor()
 for(let n=0;n<10;n++){
  await p.locator('#scene').selectOption(String(n))
  console.log(n,await p.evaluate(()=>[current,scenes[scene].snapshot.id]))
  assert.ok(await p.locator('.desk .content').isVisible())
  if(n===0||n===1)assert.ok(await p.locator('.sourcePage canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x!==0)))
  if(n===4)assert.ok(await p.locator('[data-do=adjust]').first().isVisible())
  if(n===8)assert.match(await p.locator('.desk').innerText(),/3 \/ 5 완료/)
  if(n===9)assert.match(await p.locator('.desk').innerText(),/3 \/ 4 완료/)
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 }
 await p.locator('[data-do=nextScene]').click()
 assert.equal(await p.locator('#scene').inputValue(),'0')
 assert.deepEqual(errors,[])
 console.log('10개 장면 재생 확인')
}finally{await b.close()}
