import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { chromium } from 'playwright'

const appRoot = new URL(process.env.HOON_PREVIEW_NAME==='classroom' ? '../dist-classroom/classroom/' : '../dist/classroom/', import.meta.url)
const basePath = '/hoon-study/classroom/'
const mimeTypes = {
  html: 'text/html; charset=utf-8', css: 'text/css', mjs: 'text/javascript',
  svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon', woff2: 'font/woff2',
}
let server, browser, baseURL

before(async () => {
  server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost')
    const path = pathname.slice(basePath.length) || 'index.html'
    const type = mimeTypes[path.split('.').at(-1)]
    if (request.method !== 'GET' || !pathname.startsWith(basePath) || !/^[a-z0-9_-]+\.[a-z0-9]+$/i.test(path) || !type) {
      response.writeHead(404).end()
      return
    }
    try {
      const bytes = await readFile(new URL(path, appRoot))
      response.writeHead(200, { 'content-type': type }).end(bytes)
    } catch {
      response.writeHead(404).end()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  baseURL = `http://127.0.0.1:${server.address().port}${basePath}`
  browser = await chromium.launch()
})

after(async () => {
  await browser?.close()
  if (server?.listening) {
    await new Promise(resolve => server.close(resolve))
  }
})

async function visit(t, width = 1280, touch = false) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch:touch, isMobile:touch, acceptDownloads: true })
  const unexpectedRequests = [], errors = []
  await context.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (['data:', 'blob:'].includes(url.protocol)) return route.continue()
    const isAsset = url.href === baseURL || /\.(html|mjs|css|png|svg|ico|woff2)$/.test(url.pathname)
    if (request.method() !== 'GET' || !url.href.startsWith(baseURL) || url.search || !isAsset) {
      unexpectedRequests.push(`${request.method()} ${url.href}`)
      return route.abort()
    }
    return route.continue()
  })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(5000)
  t.after(async () => {
    await context.close()
    assert.deepEqual(errors, [], '페이지 실행 중 자바스크립트 오류')
    assert.deepEqual(unexpectedRequests, [], '허용되지 않은 외부 또는 비정적 요청')
  })
  await page.goto(baseURL)
  return page
}

const nav = (page, name) => page.locator(`[data-page="${name}"]`).first().click()
const act = (page, name) => page.locator(`[data-action="${name}"]`).first().click()
const submit = form => form.locator('button[type="submit"], button:not([type])').click()
const studentA = { id: '001', name: '가상가온' }
const studentB = { id: '002', name: '가상다온' }

async function addRoster(page) {
  await nav(page, 'roster')
  const form = page.locator('#roster-form')
  await form.locator('[name="roster"]').fill(`${studentA.id}\t${studentA.name}\n${studentB.id}\t${studentB.name}`)
  await submit(form)
  await page.getByRole('cell', { name: studentA.name, exact: true }).waitFor()
}

async function newExam(page, title, date) {
  await nav(page, 'exams')
  await act(page, 'exam-new')
  const form = page.locator('#exam-form')
  await form.locator('[name="title"]').fill(title)
  await form.locator('[name="date"]').fill(date)
  await form.locator('[name="subject"]').fill('수학')
  await form.locator('[name="max"]').fill('10')
  return form
}

async function downloadBackup(page) {
  await nav(page, 'backup')
  const downloaded = page.waitForEvent('download')
  await act(page, 'export')
  const file = await downloaded
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) }
}

async function selectStudent(page, id) {
  await nav(page, 'counsel')
  await page.locator('#student-select').selectOption(id)
}

async function checkMobileLayout(page) {
  const layout = await page.evaluate(() => ({
    body: document.documentElement.scrollWidth,
    screen: document.documentElement.clientWidth,
  }))
  assert.ok(layout.body <= layout.screen + 1, `화면 폭 ${layout.screen}px에서 본문이 ${layout.body}px로 넘칩니다`)
}

test('모바일 체험은 개인 학급과 분리되고 주요 화면이 작은 폭에 맞는다', async t => {
  const page = await visit(t, 360)
  await checkMobileLayout(page)
  await act(page, 'sample-open')
  await nav(page, 'counsel')
  const choices = page.locator('#student-select option')
  assert.ok(await choices.count() >= 2)
  await checkMobileLayout(page)
  await nav(page, 'exams')
  await checkMobileLayout(page)
  await nav(page, 'roster')
  await checkMobileLayout(page)
  const rosterField = page.locator('#roster-form [name="roster"]')
  await rosterField.fill(`${await rosterField.inputValue()}\n99999\t가상체험추가`)
  await submit(page.locator('#roster-form'))
  await page.getByRole('cell', { name: '가상체험추가', exact: true }).waitFor()
  await act(page, 'sample-close')
  await page.reload()
  const personal = JSON.parse((await downloadBackup(page)).bytes)
  assert.equal(personal.roster.length, 0)
  assert.equal(personal.exams.length, 0)
})

test('동시에 열린 두 탭에서 이전 명단으로 최신 기록을 덮어쓸 수 없다', async t => {
  const first = await visit(t)
  const second = await first.context().newPage()
  await second.goto(baseURL)
  await nav(first, 'roster')
  await nav(second, 'roster')
  const draft = second.locator('#roster-form')
  await draft.locator('[name="roster"]').fill('999\t가상뒤늦은입력')
  await addRoster(first)
  await submit(draft)
  await second.getByText(/다른 탭/).first().waitFor()
  assert.equal(await draft.locator('[name="roster"]').inputValue(), '999\t가상뒤늦은입력')
  const stored = JSON.parse((await downloadBackup(second)).bytes)
  assert.deepEqual(stored.roster.map(s => s.id), ['001', '002'])
})

test('선생님이 오류를 바로잡고 학생별 상담에서 다음 시험 결과를 점검하고 복원한다', async t => {
  const page = await visit(t)
  await addRoster(page)
  let form = await newExam(page, '함수 첫 시험', '2026-11-10')
  await form.locator('[data-mode="paste"]').click()
  const paste = form.locator('[name="paste"]')
  await paste.fill('001\t=2+1\n001\t0\n999\t7')
  await submit(form)
  for (const message of ['수식', '중복', '미등록', '누락']) {
    await page.getByText(new RegExp(message)).last().waitFor()
  }
  const save = page.locator('[data-action="exam-save"]')
  assert.ok(await save.count() === 0 || await save.isDisabled())
  await paste.fill('원생번호\t점수\n001\t0\n002\t결시')
  await submit(form)
  await act(page, 'exam-save')
  await form.waitFor({ state: 'detached' })
  await selectStudent(page, studentA.id)
  const goal = page.locator('#goal-form')
  const baseline = goal.locator('option').filter({ hasText: '함수 첫 시험' })
  await goal.locator('[name="examId"]').selectOption(await baseline.getAttribute('value'))
  await goal.locator('[name="action"]').fill('함수 그래프의 x절편 확인')
  await goal.locator('[name="dueDate"]').fill('2026-12-01')
  await submit(goal)
  await page.getByText('함수 그래프의 x절편 확인', { exact: true }).first().waitFor()

  form = await newExam(page, '함수 다시 보기', '2026-12-01')
  await form.locator('[data-score-id="001"]').fill('11')
  await form.locator('[data-score-id="002"]').fill('6')
  await submit(form)
  await page.getByText(/0부터 만점 10/).waitFor()
  await form.locator('[data-score-id="001"]').fill('7')
  await submit(form)
  await act(page, 'exam-save')
  await form.waitFor({ state: 'detached' })
  await selectStudent(page, studentA.id)
  const review = page.locator('form.review-form')
  const followup = review.locator('option').filter({ hasText: '함수 다시 보기' })
  await review.locator('[name="examId"]').selectOption(await followup.getAttribute('value'))
  await review.locator('[name="comparable"]').check()
  await submit(review)
  await review.waitFor({ state: 'detached' })

  await nav(page, 'exams')
  const correction = page.locator('details').filter({ hasText: '함수 다시 보기' })
  await correction.locator('summary').click()
  await correction.locator('[data-edit-exam]').click()
  const corrected = page.locator('#exam-form')
  assert.equal(await corrected.locator('[data-score-id="001"]').inputValue(), '7')
  await corrected.locator('[data-score-id="001"]').fill('8')
  await submit(corrected)
  await act(page, 'exam-save')
  await corrected.waitFor({ state: 'detached' })
  await selectStudent(page, studentA.id)
  await page.getByText(/기준 대비 \+8점/).first().waitFor()

  await page.evaluate(() => { window.print = () => { document.body.dataset.printInvoked = 'yes' } })
  await act(page, 'print')
  assert.equal(await page.locator('body').getAttribute('data-print-invoked'), 'yes')
  await page.emulateMedia({ media: 'print' })
  const printed = await page.locator('body').innerText()
  assert.ok(printed.includes(studentA.name) && printed.includes('함수 그래프의 x절편 확인'))
  assert.ok(!printed.includes(studentB.name), '인쇄물에는 선택한 학생만 표시해야 합니다')
  assert.ok((await page.pdf({ format: 'A4' })).subarray(0, 4).equals(Buffer.from('%PDF')))
  await page.emulateMedia({ media: 'screen' })

  await selectStudent(page, studentB.id)
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  await page.emulateMedia({ media: 'print' })
  const nextPrint = await page.locator('body').innerText()
  assert.ok(nextPrint.includes(studentB.name) && !nextPrint.includes(studentA.name), '기본 인쇄도 현재 학생만 출력')
  await page.emulateMedia({ media: 'screen' })

  await page.reload()
  const file = await downloadBackup(page)
  const data = JSON.parse(file.bytes)
  assert.deepEqual(data.exams[0].results, [{ studentId: '001', score: 0 }, { studentId: '002', score: null }])
  assert.equal(data.goals[0].reviewExamId, data.exams[1].id)

  const mobile = await visit(t, 390)
  await nav(mobile, 'backup')
  const upload = mobile.locator('#restore-file')
  await upload.setInputFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{') })
  await mobile.getByText(/JSON 백업 파일을 읽을 수 없습니다/).waitFor()
  const afterInvalid = JSON.parse((await downloadBackup(mobile)).bytes)
  assert.deepEqual(afterInvalid.roster, [])
  await upload.setInputFiles({ name: file.name, mimeType: 'application/json', buffer: file.bytes })
  await act(mobile, 'restore-confirm')
  await mobile.getByRole('status').filter({ hasText: '기록을 복원했습니다' }).waitFor()
  await mobile.reload()
  assert.deepEqual(JSON.parse((await downloadBackup(mobile)).bytes), data)
  await selectStudent(mobile, studentA.id)
  await checkMobileLayout(mobile)
})

test('연속 점수 입력과 결시 취소, 잘못된 행 이동이 입력값을 보존한다', async t => {
  const page = await visit(t, 320, true)
  await page.emulateMedia({colorScheme:'dark'})
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor), 'rgb(18, 18, 18)')
  assert.ok((await page.locator('[data-page=home]').boundingBox()).height >= 44)
  await addRoster(page)
  assert.equal(await page.evaluate(()=>document.activeElement.id),'content')
  const form = await newExam(page, '직접 입력 연습', '2026-11-11')
  for (const selector of ['[data-mode=direct]','[type=submit]','[data-action=exam-save]','select[name=source]']) {
    const box = await form.locator(selector).boundingBox()
    assert.ok(box.width>=44 && box.height>=44,selector+' 터치 영역')
  }
  const first = form.locator('[data-score-id="001"]')
  const second = form.locator('[data-score-id="002"]')
  await first.fill('0')
  await first.press('Enter')
  assert.equal(await second.evaluate(el=>el===document.activeElement), true)
  assert.equal(await form.locator('[role=alert]').count(), 0)
  await second.fill('9')
  const absent = second.locator('..').getByRole('button')
  await absent.tap()
  assert.equal(await second.inputValue(), '결시')
  assert.equal(await absent.getAttribute('aria-pressed'), 'true')
  await absent.tap()
  assert.equal(await second.inputValue(), '9')
  await second.press('Shift+Enter')
  assert.equal(await first.evaluate(el=>el===document.activeElement), true)
  await first.fill('11')
  await submit(form)
  assert.equal(await first.getAttribute('aria-invalid'), 'true')
  assert.equal(await first.evaluate(el=>el===document.activeElement), true)
  await first.fill('0')
  assert.equal(await first.getAttribute('aria-invalid'), null)
  await form.locator('[data-mode=paste]').click()
  const paste=form.locator('[name=paste]')
  await paste.fill('001\t0\n002\t=9+1')
  await submit(form)
  assert.equal(await paste.evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd)), '002\t=9+1')
  await form.locator('[data-mode=direct]').click()
  await submit(form)
  await page.locator('[data-action=exam-save]').tap({timeout:1500})
  const detail=page.locator('details').first()
  await detail.waitFor()
  assert.equal(await page.evaluate(()=>document.activeElement.id),'content')
  assert.equal(await detail.locator('tbody tr').count(), 0)
  await detail.locator('summary').click()
  await detail.getByRole('cell', {name:'0 / 10',exact:true}).waitFor()
  assert.equal(await detail.locator('tbody tr').count(),2)
  await checkMobileLayout(page)
  await page.emulateMedia({colorScheme:'light'})
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor), 'rgb(254, 254, 253)')
})

test('이름과 번호로 큰 명단에서 동명이인을 구분하여 원하는 상담표를 연다', async t => {
  const page=await visit(t)
  await nav(page,'roster')
  const form=page.locator('#roster-form')
  const names=Array.from({length:150},(_,i)=>String(i+1).padStart(4,'0')+'\t'+(i>=148?'가상동명':'가상학생'+(i+1)))
  await form.locator('[name=roster]').fill(names.join('\n'))
  await submit(form)
  await page.getByRole('cell',{name:'0150',exact:true}).waitFor()
  await nav(page,'counsel')
  await page.locator('#student-search').fill('가상동명')
  assert.equal(await page.locator('#student-matches button').count(),2)
  await page.locator('#student-search').fill('0150')
  await page.locator('#student-matches button').click()
  assert.equal(await page.locator('#student-select').inputValue(),'0150')
  await page.emulateMedia({media:'print',colorScheme:'dark'})
  const body=await page.locator('body').innerText()
  assert.ok(body.includes('가상동명') && body.includes('0150') && !body.includes('0149'))
})
