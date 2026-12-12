import {test, before, after} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {chromium,webkit} from 'playwright'
import axe from 'axe-core'
import {previewServer} from '../scripts/preview.mjs'

let browser, server, base
before(async () => {
  if (process.env.HOON_LIVE_URL) base = process.env.HOON_LIVE_URL
  else {
    server = previewServer('/hoon-study/').listen(0, '127.0.0.1')
    await once(server, 'listening')
    base = 'http://127.0.0.1:'+server.address().port+'/hoon-study/'
  }
  browser = await (process.env.HOON_TEST_WEBKIT ? webkit : chromium).launch()
})
after(async () => {
  await browser?.close()
  if (server) await new Promise(resolve => server.close(resolve))
})

async function open(t, width=390) {
  const context = await browser.newContext({viewport:{width, height:844}, colorScheme:'dark',hasTouch:true, reducedMotion:'reduce'})
  const page = await context.newPage()
  const failures = []
  context.on('request', request => {
    const url=new URL(request.url())
    // URL.createObjectURL previews are local reads, scoped to this test's origin.
    const preview=url.protocol==='blob:'&&url.origin===new URL(base).origin
    if ((!preview&&!url.href.startsWith(base)) || request.method() !== 'GET') failures.push(request.method()+' '+request.url())
  })
  page.on('pageerror', error => failures.push(error.message))
  page.on('response', response => { if (response.status() >= 400) failures.push(response.status()+' '+response.url()) })
  page.setDefaultTimeout(10000)
  t.after(async () => { await context.close(); assert.deepEqual(failures, []) })
  await page.goto(base)
  return page
}
const action = (page, name) => page.locator('[data-act="'+name+'"]:visible').first()

test('모바일에서 학습 계획을 만들고 새로고침 후 다시 연다', async t => {
  const page = await open(t)
  await action(page,'startSetup').click()
  await page.locator('#planForm [name=grade]').selectOption('중3')
  await page.locator('#planForm label:has(input[name=level][value="기본"])').click()
  const next = page.locator('#planForm [type=submit]')
  await next.click()
  await page.locator('#planForm [name=schoolId]').waitFor()
  await next.click()
  await page.getByRole('heading', {name:'나의 4주 학습 계획'}).waitFor()
  assert.equal(await page.locator('.planWeek').count(), 4)
  await page.reload()
  await page.getByRole('heading', {name:'오늘의 공부'}).waitFor()
  await page.locator('[data-act=page][data-id=plan]:visible').first().click()
  await page.getByRole('heading', {name:'나의 4주 학습 계획'}).waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
})

test('공개 경로에서 예시 학생, 펜슬 노트, 학원 상담 도구를 연다', async t => {
  const page = await open(t,360)
  await action(page,'exampleStart').click()
  await page.getByRole('heading', {name:'오늘의 공부'}).waitFor()
  assert.equal(new URL(page.url()).searchParams.get('example'), '1')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await action(page,'exampleExit').click()
  await page.getByRole('link',{name:'펜슬 노트'}).click()
  await page.locator('canvas').first().waitFor()
  assert.equal(page.url(),base+'pen/')
  await page.goto(base)
  await page.getByRole('link',{name:/선생님용 학원 상담 도구/}).click()
  await page.locator('[data-page=roster]').first().waitFor()
  assert.equal(page.url(), base+'classroom/')
})

const menu=(page,id)=>page.locator('nav [data-id="'+id+'"]').click()
async function seed(page, size=0) {
  await page.evaluate(async count=>{
    const {deviceAction}=await import('./device.mjs')
    const {studyExample}=await import('./study-example.mjs')
    const data=studyExample()
    // Include both earlier completed work and a pending assignment for today.
    const math=data.lessons.find(item=>item.id==='example-lesson-math-2')
    const date=data.mistakes.find(item=>item.id==='example-mistake-math').date
    data.lessons.push({...math,id:'lesson-today',date,homework:'오늘 수업 문제 3개',done:false})
    math.done=true
    if(count) data.mistakes=Array.from({length:count},(_,index)=>({
      ...data.mistakes[1], id:'case-'+index, text:'합성함수 연습 '+index, done:index%2===0
    }))
    await deviceAction('save',{rev:0,data})
  },size)
  await page.reload()
  await page.locator('.journalHeadline').waitFor()
}

test('첫 문제를 키보드로 풀고 예시 숙제를 한 번의 터치로 완료하거나 취소한다', async t=>{
  const page=await open(t,320)
  const wrong=page.locator('.quickChoices button').first()
  await wrong.press('Enter')
  assert.match(await page.locator('#answerHint').innerText(),/양수/)
  // WebKit on macOS follows system keyboard navigation settings. Option-Tab includes buttons.
  await page.keyboard.press(process.env.HOON_TEST_WEBKIT?'Alt+Tab':'Tab')
  const selected=page.locator('.quickChoices button:focus-visible')
  assert.equal(await selected.textContent(),'9')
  assert.notEqual(await selected.evaluate(b=>getComputedStyle(b).outlineStyle),'none')
  await page.keyboard.press('Space')
  await page.locator('#answerHint.correct').waitFor()
  await action(page,'exampleStart').tap()
  const task=page.locator('.taskCheck')
  await task.tap()
  await page.locator('.taskCheck[aria-pressed=true]').waitFor()
  await task.tap()
  await page.locator('.taskCheck[aria-pressed=false]').waitFor()
  await action(page,'goalDetail').tap()
  await page.locator('dialog[open]').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.journalFocus [data-act=problem]').tap()
  await action(page,'doneProblem').tap()
  await page.locator('.journalFocus [data-act=editLesson]').waitFor()
  await menu(page,'mistakes')
  assert.equal(await page.locator('.reviewFilter[data-id=todo]').innerText(),'다시 풀기 0')
  await action(page,'exampleExit').tap()
  await page.locator('.journalWelcome').waitFor()
  assert.equal(await page.evaluate(async()=> (await (await import('./device.mjs')).deviceAction('rev')).rev),0)
})

test('천 문제에서 처음 24개만 표시하고 검색, 상태 필터, 초기화와 더 보기를 지원한다', async t=>{
  const page=await open(t)
  await seed(page,1000)
  await menu(page,'mistakes')
  const cards=page.locator('#reviewList .mistake'), search=page.locator('#reviewSearch')
  assert.equal(await cards.count(),24)
  await action(page,'moreReview').click()
  assert.equal(await cards.count(),48)
  assert.ok(await cards.nth(24).evaluate(b=>b===document.activeElement))
  await search.fill('수학 813')
  assert.equal(await cards.count(),1)
  assert.ok(await search.evaluate(el=>el===document.activeElement))
  await page.locator('.reviewFilter[data-id=done]').click()
  assert.equal(await cards.count(),0)
  await action(page,'clearReview').click()
  assert.equal(await cards.count(),24)
  await page.locator('.reviewFilter[data-id=todo]').click()
  await search.fill('813')
  await cards.first().click()
  await action(page,'doneProblem').click()
  await action(page,'clearReview').waitFor()
  await page.locator('.reviewFilter[data-id=done]').click()
  assert.match(await cards.innerText(),/813/)
  assert.match(await page.locator('.reviewCount').innerText(),/1문제 중 1문제/)
})

test('두 탭에서 수정 알림을 반영하고 열린 입력창과 주차별 활동을 보존한다',async t=>{
  const page=await open(t)
  await seed(page)
  const other=await page.context().newPage()
  await other.goto(base)
  await other.locator('.journalHeadline').waitFor()
  assert.equal(await page.locator('.taskCheck').getAttribute('data-id'),'lesson-today')
  await page.locator('.taskCheck').tap()
  await other.locator('.taskCheck[aria-pressed=true]').waitFor({timeout:4000})
  await other.locator('.journalTask .journalNoteRow').click()
  const field=other.locator('#form [name=homework]')
  const original=await field.inputValue()
  await menu(page,'plan')
  await action(page,'toggleWeek').click()
  await page.locator('progress[value="1"]').waitFor()
  assert.equal(await field.inputValue(),original)
  await other.keyboard.press('Escape')
  await other.locator('.journalSide progress[value="1"]').waitFor({timeout:4000})
  await other.reload()
  await menu(other,'plan')
  assert.equal(await other.locator('.planWeek[open]').getAttribute('data-week'),'2')
  await other.locator('.planWeek[data-week="1"] summary').click()
  await other.locator('[data-act=toggleWeek][data-id="1"]').click()
  await page.locator('progress[value="0"]').waitFor({timeout:4000})
  await page.reload()
  await page.locator('.journalSide progress[value="0"]').waitFor()
})

test('새 방문의 전송량과 6개 화면의 모바일 줄바꿈·터치 영역·동작 줄이기',async t=>{
  const page=await open(t)
  await action(page,'exampleStart').waitFor()
  const stats=await page.evaluate(()=>{
    const resources=performance.getEntriesByType('resource')
    return {
      bytes:[...resources,...performance.getEntriesByType('navigation')].reduce((sum,e)=>sum+e.decodedBodySize,0),
      ocr:resources.some(e=>e.name.includes('/vendor/ocr/'))
    }
  })
  t.diagnostic('첫 방문 HTML과 정적 리소스 압축 전 '+stats.bytes+' B')
  assert.ok(stats.bytes>0&&stats.bytes<=330000)
  assert.equal(stats.ocr,false)
  async function check(name){
    for(const width of [320,360,390,430,768,1024,1360]){
      await page.setViewportSize({width,height:844})
      const issues=await page.evaluate(()=>{
        const notes=[]
        if(document.documentElement.scrollWidth>innerWidth)notes.push('가로 넘침')
        for(const el of document.querySelectorAll('.feedWordmark,.studioSwitch span')){
          if(!el.clientWidth)continue
          const range=document.createRange()
          range.selectNodeContents(el)
          if(range.getBoundingClientRect().height>parseFloat(getComputedStyle(el).fontSize)*1.65)notes.push(el.innerText+' 줄바꿈')
        }
        const primary='.journalPrimary,.journalSecondary,header button,header a,.quickChoices button,.taskCheck,.journalLightAction,nav button,.primary,.weekCheck,.reviewFilter'
        for(const el of document.querySelectorAll(primary)){
          const r=el.getBoundingClientRect()
          if(!r.height)continue
          if(r.height<44||r.width<44||r.right>innerWidth+1||r.left<-1)notes.push([el.textContent,r.width,r.height,r.left,r.right])
        }
        if(document.getAnimations().length)notes.push('동작 줄이기')
        return notes
      })
      assert.deepEqual(issues,[],name+' '+width+'px '+JSON.stringify(issues))
    }
  }
  await check('start')
  await action(page,'exampleStart').click()
  await page.locator('.journalHeadline').waitFor()
  await check('home')
  for(const name of ['grades','academy','mistakes','plan']){
    await menu(page,name)
    await check(name)
  }
})

test('학생, 펜, 학원 9개 화면을 두 가지 테마에서 자동 접근성 검사한다',async t=>{
  const page=await open(t)
  const errors=[]
  for(const colorScheme of ['light','dark']){
    await page.emulateMedia({colorScheme})
    const scan=async name=>{
      const result=await page.evaluate(async()=>{
        const tags=['wcag2a','wcag2aa','wcag21aa','wcag22aa']
        const {violations}=await window.axe.run(document,{runOnly:{type:'tag',values:tags}})
        return violations.map(v=>[v.id,v.nodes.map(n=>n.target.join(' '))])
      })
      if(result.length)errors.push({name,colorScheme,result})
    }
    await page.goto(base)
    await action(page,'exampleStart').waitFor()
    await page.evaluate(axe.source)
    await scan('start')
    await action(page,'exampleStart').click()
    await page.locator('.journalHeadline').waitFor()
    await page.evaluate(axe.source)
    await scan('home')
    for(const name of ['grades','academy','mistakes','plan']){
      await menu(page,name)
      await scan(name)
    }
    await action(page,'feedCapture').click()
    await scan('capture')
    for(const [path,selector] of [['pen/#example','#confirmed'],['classroom/','[data-action=sample-open]']]){
      await page.goto(base+path)
      await page.locator(selector).first().waitFor()
      await page.evaluate(axe.source)
      await scan(path)
    }
  }
  assert.deepEqual(errors,[])
})

test('사용법의 기록 메뉴에서 수업 사진의 불확실한 숙제 범위를 골라 적용한다', async t=>{
  const page=await open(t,390)
  await action(page,'tourStart').click()
  await page.locator('[data-tour-action=next]').click()
  await page.locator('[data-tour-action=capture]').click()
  await page.locator('[data-act=recordKind][data-id=lesson]').click()
  const extra=page.locator('#lessonExtra')
  if(!await extra.evaluate(el=>el.open))await extra.locator('summary').click()
  await action(page,'samplePhoto').click()
  await page.waitForFunction(()=>document.querySelector('#form [name=page]')?.value==='42',null,{timeout:60000})
  const candidates=page.locator('[data-act=applyHomework]')
  if(await candidates.count()){
    assert.equal(await page.locator('#form [name=homework]').inputValue(),'')
    await candidates.filter({hasText:'p. 61~65'}).click()
  }
  assert.equal(await page.locator('#form [name=homework]').inputValue(),'p. 61~65')
})

test('잘못된 백업을 거부하고 사용자가 입력한 오답을 사진 인식 전후로 보존한다',async t=>{
  const page=await open(t)
  await seed(page)
  await action(page,'settings').click()
  await page.locator('#restore').setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{"version":')})
  await page.locator('#error').filter({hasText:'백업 파일'}).waitFor()
  await page.keyboard.press('Escape')
  await menu(page,'mistakes')
  assert.equal(await page.locator('.mistake').count(),2)
  await action(page,'newProblem').click()
  const raw=page.locator('#form textarea[name=raw]')
  await raw.fill('x + 1 = 6')
  const photo=page.locator('input[data-photo]').last()
  await photo.setInputFiles({name:'broken.jpg',mimeType:'image/jpeg',buffer:Buffer.from('broken')})
  await page.locator('#error').filter({hasText:'사진을 열지 못했어요'}).waitFor()
  assert.equal(await raw.inputValue(),'x + 1 = 6')
  await photo.setInputFiles(fileURLToPath(new URL('../student/samples/problem.png',import.meta.url)))
  await action(page,'applyRecognition').waitFor({timeout:60000})
  assert.equal(await raw.inputValue(),'x + 1 = 6')
  await action(page,'applyRecognition').click()
  assert.match(await raw.inputValue(),/11/)
})

test('작업이 없는 1분 동안 정기 저장소 조회가 없다',async t=>{
  const page=await open(t)
  await page.clock.install()
  await page.addInitScript(()=>{
    window.studentReads=0
    const get=IDBObjectStore.prototype.get
    IDBObjectStore.prototype.get=function(...args){
      if(this.name==='student')window.studentReads++
      return get.apply(this,args)
    }
  })
  await page.reload()
  await page.locator('.journalWelcome').waitFor()
  await page.clock.runFor(1000)
  const first=await page.evaluate(()=>window.studentReads)
  assert.ok(first>=2)
  await page.clock.runFor(60000)
  assert.equal(await page.evaluate(()=>window.studentReads),first)
})
