import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { chromium, webkit, devices } from 'playwright'

const apple = process.env.HOON_TEST_WEBKIT === '1'

const base = '/hoon-study/pen/'
const root = new URL('../dist/pen/', import.meta.url)
let server, address, browser
before(async () => {
  server = createServer(async (req, res) => {
    const file = req.url === base ? 'index.html' : req.url.slice(base.length)
    if (req.method !== 'GET' || !req.url.startsWith(base) || !/^[a-z]+\.(html|css|mjs)$/.test(file)) return res.writeHead(404).end()
    const types = { html: 'text/html; charset=utf-8', css: 'text/css', mjs: 'text/javascript' }
    try { const body = await readFile(new URL(file, root)); res.writeHead(200, { 'content-type': types[file.split('.').at(-1)] }).end(body) }
    catch { res.writeHead(404).end() }
  })
  server.listen(0, '127.0.0.1'); await once(server, 'listening')
  address=`http://127.0.0.1:${server.address().port}${base}`; browser=await (apple ? webkit : chromium).launch()
})
after(async () => { await browser?.close(); if(server?.listening) await new Promise(resolve=>server.close(resolve)) })

async function visit(t, width) {
  const device = apple ? devices['iPad (gen 7)'] : {}
  const context = await browser.newContext({ ...device, viewport: { width, height: 870 }, hasTouch: true, acceptDownloads: true })
  const failures=[]
  context.on('request', req=>{
    if (!['http:', 'https:'].includes(new URL(req.url()).protocol)) return
    if (!req.url().startsWith(address) || req.method()!=='GET' || new URL(req.url()).search) failures.push(req.method()+' '+req.url())
  })
  const page=await context.newPage(); page.on('pageerror',error=>failures.push(error.message)); page.setDefaultTimeout(5000)
  t.after(async()=>{ await context.close(); assert.deepEqual(failures,[]) })
  await page.goto(address); await page.locator('#saved-state').getByText('새 풀이').waitFor()
  return page
}
async function ink(page, paths) {
  const area=page.locator('canvas'); await area.scrollIntoViewIfNeeded()
  const box=await area.boundingBox()
  for (const path of paths) {
    const move=([x,y])=>page.mouse.move(box.x+(x*3+55)*box.width/800,box.y+(y*3+20)*box.height/440)
    await move(path[0]); await page.mouse.down()
    for (const point of path.slice(1)) await move(point)
    await page.mouse.up()
  }
}
async function save(page) {
  await page.locator('#save').click(); await page.locator('#saved-state').getByText('기기에 저장됨').waitFor()
}
async function download(page) {
  const downloaded=page.waitForEvent('download'); await page.locator('#export').click()
  return readFile(await (await downloaded).path())
}
const paths=[[[12,1],[6,7],[0,14]],[[1,0],[7,7],[13,14]],[[23,4],[24,2],[26,0],[29,0],[31,1],[32,3],[31,6],[26,11],[23,14],[28,14],[33,14]]]

test('사진과 펜 획을 분리 보관하고 후보를 고친 뒤만 평가하며 휴대폰에서 두 풀이를 다시 연다', async t=>{
  const page=await visit(t,1100)
  assert.equal(await page.locator('.back').getAttribute('href'),'../')
  await page.locator('#title').fill('가상 함수 풀이'); await page.locator('#base').fill('2(x−3)=8')
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=40;c.height=40;return c.toDataURL('image/png').split(',')[1]})
  await page.locator('#image-file').setInputFiles({name:'가상문제.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
  await page.locator('#photo').waitFor(); assert.equal(await page.locator('#camera-file').getAttribute('capture'),'environment')
  await ink(page,paths); await page.locator('#read').click()
  const line=page.locator('.line-editor input').first(); assert.equal(await line.inputValue(),'x2')
  await page.getByRole('button',{name:'2번째 2 → ²'}).click(); assert.equal(await line.inputValue(),'x²')
  assert.ok(await page.locator('#hints').isHidden()); assert.ok(await page.locator('#check').isDisabled())
  await line.fill('2x−3=8'); await page.locator('#confirmed').check(); await page.locator('#check').click()
  await page.locator('#hint-list [data-status="different"]').waitFor()
  assert.match(await page.locator('#hints').innerText(),/2 × \(−3\)/)
  await page.locator('[data-layer="revised"]').click(); assert.ok(await page.locator('#hints').isHidden())
  await ink(page,paths.slice(0,2)); await page.locator('#undo').click()
  await page.locator('#manual').click(); await line.fill('2x−6=8')
  await page.locator('#confirmed').check(); await page.locator('#check').click(); await page.locator('#hint-list [data-status="equivalent"]').waitFor()
  await save(page); const file=await download(page), exported=JSON.parse(file).problem
  assert.equal(exported.original.strokes.length,3); assert.equal(exported.revised.strokes.length,1)
  assert.ok(exported.original.strokes[0].points.length>=3); assert.ok(exported.photo.startsWith('data:image/jpeg;base64,'))
  const savedLink=page.url()
  assert.match(savedLink, /#problem=[a-z0-9-]+$/)
  assert.equal(new URL(savedLink).search, '')
  await page.reload()
  await page.locator('#hint-list [data-status="different"]').waitFor()
  assert.deepEqual(JSON.parse(await download(page)).problem,exported)

  const mobile=await visit(t,390)
  await mobile.locator('#import').setInputFiles({name:'틀린파일.json',mimeType:'application/json',buffer:Buffer.from('{"format":"기타"}')})
  await mobile.getByRole('alert').getByText(/버전 1/).waitFor()
  await mobile.locator('#import').setInputFiles({name:'공유문제.json',mimeType:'application/json',buffer:file})
  await mobile.locator('#hint-list [data-status="different"]').waitFor()
  await mobile.locator('[data-layer="revised"]').click(); await mobile.locator('#hint-list [data-status="equivalent"]').waitFor()
  assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1))
  await save(mobile); assert.deepEqual(JSON.parse(await download(mobile)).problem,exported)
})

test('다른 탭에서 먼저 수정한 문제를 보존하고 오래된 탭의 메모도 내보낼 수 있다', async t=>{
  const page=await visit(t,920)
  await page.locator('#title').fill('가상 원본'); await save(page)
  const second=await page.context().newPage(); await second.goto(address)
  await second.locator('#library').selectOption({label:'가상 원본'}); await second.locator('#saved-state').getByText('기기에 저장됨').waitFor()
  await page.locator('#title').fill('먼저 저장한 수정'); await save(page)
  await second.locator('#title').fill('다른 탭의 초안'); await second.locator('#save').click(); await second.getByRole('alert').getByText(/다른 탭/).waitFor()
  assert.equal(JSON.parse(await download(second)).problem.title,'다른 탭의 초안')
  await page.reload(); await page.locator('#library').selectOption({label:'먼저 저장한 수정'}); await page.locator('#saved-state').getByText('기기에 저장됨').waitFor()
  assert.equal(await page.locator('#title').inputValue(),'먼저 저장한 수정')
})


test('터치 획과 화면 회전 뒤에도 노트 좌표를 보존하고 어두운 모드에서 종이는 밝게 유지한다', async t=>{
  const page=await visit(t,810)
  await page.emulateMedia({colorScheme:'dark'})
  assert.equal(await page.locator('html').evaluate(node=>getComputedStyle(node).backgroundColor),'rgb(18, 18, 18)')
  assert.equal(await page.locator('.canvas-frame').evaluate(node=>getComputedStyle(node).backgroundColor),'rgb(255, 254, 250)')
  const area=page.locator('canvas'); await area.scrollIntoViewIfNeeded(); const box=await area.boundingBox()
  const x=box.x+box.width/2,y=box.y+box.height/2
  await page.touchscreen.tap(x,y)
  if (!apple) {
    const session=await page.context().newCDPSession(page)
    await session.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,pointerType:'pen',force:0.6,x:x-40,y})
    await session.send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,pointerType:'pen',force:0.6,x:x-20,y:y+15})
    await session.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,clickCount:1,pointerType:'pen',x:x-20,y:y+15})
    await session.detach()
  }
  const first=JSON.parse(await download(page)).problem.original.strokes
  assert.equal(first.length,apple?1:2)
  assert.ok(Math.abs(first[0].points[0].x-400)<4 && Math.abs(first[0].points[0].y-220)<4)
  if (!apple) assert.ok(first[1].points.length>=2)
  await page.setViewportSize({width:1080,height:780})
  assert.deepEqual(JSON.parse(await download(page)).problem.original.strokes,first)
})

test('예제로 시작해 분배 오류와 고친 세 줄을 확인하고 개인 풀이를 보존한다', async t=>{
  const page=await visit(t,810)
  await page.locator('#title').fill('작성 중인 내 풀이')
  page.once('dialog',dialog=>dialog.dismiss())
  await page.getByRole('button',{name:'예제로 풀어보기'}).click()
  assert.equal(await page.locator('#title').inputValue(),'작성 중인 내 풀이')
  page.once('dialog',dialog=>dialog.accept())
  await page.getByRole('button',{name:'예제로 풀어보기'}).click()
  assert.equal(new URL(page.url()).hash,'#example')
  await page.reload()
  await page.locator('.line-editor input').waitFor()
  assert.equal(await page.locator('.line-editor input').inputValue(),'2x−3=8'); assert.ok(await page.locator('#check').isDisabled())
  await page.locator('#confirmed').check(); await page.locator('#check').click()
  await page.locator('#hint-list [data-status="different"]').waitFor()
  await page.locator('[data-layer="revised"]').click(); assert.ok(await page.locator('#hints').isHidden())
  assert.deepEqual(await page.locator('.line-editor input').evaluateAll(nodes=>nodes.map(el=>el.value)),['2x−6=8','2x=14','x=7'])
  await page.locator('#confirmed').check(); await page.locator('#check').click(); assert.equal(await page.locator('#hints [data-status="equivalent"]').count(),3)
  assert.equal(await page.locator('#library option').count(),1)
})
