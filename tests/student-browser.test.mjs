import {test, before, after} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {previewServer} from '../scripts/preview.mjs'

let browser, server, base
before(async () => {
  if (process.env.HOON_LIVE_URL) base = process.env.HOON_LIVE_URL
  else {
    server = previewServer('/hoon-study/').listen(0, '127.0.0.1')
    await once(server, 'listening')
    base = 'http://127.0.0.1:'+server.address().port+'/hoon-study/'
  }
  browser = await chromium.launch()
})
after(async () => {
  await browser?.close()
  if (server) await new Promise(resolve => server.close(resolve))
})

async function open(t, width=390) {
  const context = await browser.newContext({viewport:{width, height:844}, colorScheme:'dark'})
  const page = await context.newPage()
  const failures = []
  context.on('request', request => {
    if (!request.url().startsWith(base) || request.method() !== 'GET') failures.push(request.method()+' '+request.url())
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
