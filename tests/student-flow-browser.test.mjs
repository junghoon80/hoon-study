import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {previewServer} from '../scripts/preview.mjs'

let server,browser,base
const oldExam={id:'baseline',title:'가상 함수 단원평가',type:'학원 시험',date:'2026-10-01',max:10,unit:'문제',rows:[{subject:'수학',score:4}]}
const legacy={exams:[oldExam],goals:[],lessons:[],mistakes:[]}
const profile={grade:'중3',level:'기본',targetType:'high',schoolId:'undecided',schoolName:'미정',major:'',field:'미정',year:2028}
const backup=data=>({version:'hoon-1',data})

before(async()=>{
  server=previewServer('/hoon-study/').listen(0,'127.0.0.1')
  await once(server,'listening')
  base='http://127.0.0.1:'+server.address().port+'/hoon-study/'
  browser=await chromium.launch()
})
after(async()=>{
  await browser?.close()
  if(server?.listening) await new Promise(resolve=>server.close(resolve))
})
async function open(t,width){
  const context=await browser.newContext({viewport:{width,height:844},colorScheme:'dark',acceptDownloads:true})
  const page=await context.newPage()
  const errors=[]
  context.on('request',r=>{
    if (r.method()!=='GET' || ![base,'blob:','data:'].some(prefix=>r.url().startsWith(prefix))) errors.push(r.method()+' '+r.url())
  })
  page.on('pageerror',error=>errors.push(error.message))
  page.setDefaultTimeout(8000)
  t.after(async()=>{await context.close();assert.deepEqual(errors,[])})
  await page.goto(base)
  return page
}
const action=(page,name,id)=>page.locator(`[data-act="${name}"]${id?'[data-id="'+id+'"]':''}:visible`).first()
const field=(page,name)=>page.locator('#form [name="'+name+'"]').first()
const submit=page=>page.locator('#form button[type=submit]').click()
const closed=page=>page.locator('dialog').waitFor({state:'hidden'})

async function restoreFile(page,document){
  await action(page,'settings').click()
  let message=''
  page.once('dialog',async dialog=>{message=dialog.message();await dialog.accept()})
  await page.locator('#restore').setInputFiles({name:'학습백업.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(document))})
  await closed(page)
  assert.match(message,/교체/)
  return message
}
async function exportFile(page,photos=true){
  await action(page,'settings').click()
  await page.locator('#backupPhotos').setChecked(photos)
  const file=page.waitForEvent('download')
  await action(page,'backup').click()
  const doc=JSON.parse(await readFile(await (await file).path(),'utf8'))
  await action(page,'close').click()
  return doc
}

test('기존 학생이 기준 시험에서 목표를 만들고 직접 입력한 재시험 점수로 점검한다',async t=>{
  const page=await open(t,1280)
  await restoreFile(page,backup(legacy))
  await action(page,'page','grades').click()
  await action(page,'examDetail','baseline').click()
  await action(page,'newGoal','baseline').click()
  await field(page,'target').fill('7')
  await field(page,'due').fill('2026-10-12')
  await submit(page)
  await closed(page)
  await action(page,'goalDetail').click()
  await action(page,'result').click()
  await field(page,'date').fill('2026-10-12')
  await field(page,'score').fill('11')
  await submit(page)
  assert.equal(await field(page,'score').getAttribute('aria-invalid'),'true')
  await field(page,'score').fill('8')
  const link=page.locator('#goalMatches input')
  assert.equal(await link.isChecked(),true)
  await field(page,'type').selectOption('학교 내신')
  assert.equal(await link.count(),0)
  await field(page,'type').selectOption('학원 시험')
  await link.check()
  await submit(page)
  await closed(page)
  await action(page,'goalDetail').click()
  await page.locator('dialog').getByText(/확인 결과 · 8 \/ 10/).waitFor()
  await action(page,'close').click()
  await page.reload()
  const doc=await exportFile(page)
  assert.deepEqual(doc.data.exams.map(e=>e.rows[0].score),[4,8])
  assert.equal(doc.data.goals[0].base,oldExam.id)
  assert.equal(doc.data.goals[0].target,7)
  assert.equal(doc.data.goals[0].result,doc.data.exams[1].id)
})

test('학생이 오답 사진을 보관하고 주차 완료가 없는 구형 백업 복원과 실행 취소를 검증한다',async t=>{
  const page=await open(t,390)
  await restoreFile(page,backup({...legacy,profile}))
  await action(page,'page','plan').click()
  await action(page,'toggleWeek','1').click()
  await page.locator('.weekHeading').getByText('1 / 4주 완료').waitFor()
  await action(page,'planEdit').click()
  await page.locator('#planForm label:has(input[name=level][value="심화"])').click()
  const planSubmit=page.locator('#planForm [type=submit]')
  await planSubmit.click()
  let warning=''
  page.once('dialog',async dialog=>{warning=dialog.message();await dialog.dismiss()})
  await planSubmit.click()
  assert.match(warning,/주차별 완료.*초기화/)
  await action(page,'planBack').click()
  await action(page,'planCancel').click()
  await page.locator('.weekHeading').getByText('1 / 4주 완료').waitFor()

  await action(page,'feedCapture').click()
  await action(page,'recordKind','mistake').click()
  const buffer=await readFile(new URL('../student/samples/problem.png',import.meta.url))
  await page.locator('[data-photo]').last().setInputFiles({name:'가상수학.png',mimeType:'image/png',buffer})
  await page.waitForFunction(()=>document.querySelector('#form [name=raw]')?.value.includes('11'))
  await submit(page)
  await page.locator('#answer').getByText(/x = 4/).waitFor()
  await action(page,'saveProblem').click()
  await closed(page)
  const full=await exportFile(page)
  const mistake=full.data.mistakes[0]
  assert.ok(mistake.photo.startsWith('data:image/jpeg;base64,'))
  assert.match(mistake.answer,/x = 4/)
  assert.equal(full.data.completedWeeks.length,1)
  const textOnly=await exportFile(page,false)
  assert.equal(textOnly.data.mistakes[0].photo,'')
  assert.equal(textOnly.data.mistakes[0].text,mistake.text)
  const summary=await restoreFile(page,backup(legacy))
  assert.match(summary,/완료 주차 1 → 0/)
  const restored=await exportFile(page)
  assert.equal(restored.data.profile,undefined)
  assert.equal(restored.data.completedWeeks,undefined)
  assert.equal(restored.data.mistakes.length,0)
  await action(page,'settings').click()
  page.once('dialog',dialog=>dialog.accept())
  await action(page,'undoRestore').click()
  await closed(page)
  await page.reload()
  assert.deepEqual((await exportFile(page)).data,full.data)

  const fresh=await open(t,390)
  await restoreFile(fresh,full)
  await fresh.reload()
  assert.deepEqual((await exportFile(fresh)).data,full.data)
})

test('반복 수업 진도와 숙제를 기록하고 캘린더 파일을 같은 기록과 새 기기로 가져온다',async t=>{
  const page=await open(t,390)
  const day=new Date('2026-10-05T02:00:00Z')
  await page.clock.setFixedTime(day)
  await restoreFile(page,backup(legacy))
  await action(page,'page','academy').click()
  await action(page,'newLesson').click()
  await field(page,'name').fill('수학 심화, 함수')
  await field(page,'date').fill('2026-10-05')
  await field(page,'time').fill('18:35')
  await field(page,'repeat').selectOption('4주')
  await submit(page)
  await closed(page)
  const cards=page.locator('.lessonGrid .lesson')
  assert.equal(await cards.count(),4)
  await cards.first().getByRole('button',{name:'진도 체크'}).click()
  await field(page,'book').fill('함수 연습장')
  await field(page,'topic').fill('이차함수')
  await field(page,'total').fill('120')
  await field(page,'page').fill('32')
  await field(page,'homework').fill('33~35쪽 다시 풀기')
  await field(page,'state').selectOption('이해했어요')
  await submit(page)
  await closed(page)
  assert.equal(await cards.count(),1)
  await cards.first().getByText('32 / 120쪽').waitFor()
  await action(page,'lessonMode','복습').click()
  await cards.first().getByRole('button',{name:/33~35쪽 다시 풀기/}).click()
  await cards.waitFor({state:'detached'})
  await action(page,'lessonMode','진도').click()
  assert.equal(await cards.first().getByRole('button',{name:/33~35쪽 다시 풀기/}).getAttribute('aria-pressed'),'true')

  const dates=['2026-10-05','2026-10-12','2026-10-19','2026-10-26']
  const before=(await exportFile(page)).data.lessons
  assert.deepEqual(before.map(l=>l.date),dates)
  assert.deepEqual(before.map(l=>l.page),[32,0,0,0])
  assert.deepEqual(before.map(l=>l.done),[true,false,false,false])
  const downloaded=page.waitForEvent('download')
  await action(page,'exportICS').click()
  const file=await downloaded
  assert.match(file.suggestedFilename(),/\.ics$/)
  const bytes=await readFile(await file.path())
  assert.equal(bytes.toString().match(/BEGIN:VEVENT/g)?.length,4)
  async function importSchedule(target){
    await action(target,'calendar').click()
    await target.locator('#ics').setInputFiles({name:'수학수업.ics',mimeType:'text/calendar',buffer:bytes})
    await target.getByRole('heading',{name:'가져올 수업 선택'}).waitFor()
  }
  await importSchedule(page)
  await page.getByText(/추가 0개.*중복 제외 4개/).waitFor()
  assert.equal(await page.locator('.schedulePicker input').count(),0)
  await action(page,'close').click()
  assert.deepEqual((await exportFile(page)).data.lessons,before)

  const tablet=await open(t,768)
  await tablet.clock.setFixedTime(day)
  await restoreFile(tablet,backup(legacy))
  await action(tablet,'page','academy').click()
  await importSchedule(tablet)
  await tablet.getByText(/추가 4개.*중복 제외 0개/).waitFor()
  await action(tablet,'allICS').click()
  assert.equal(await tablet.locator('.schedulePicker input:checked').count(),4)
  await submit(tablet)
  await closed(tablet)
  await tablet.reload()
  const copies=(await exportFile(tablet)).data.lessons
  assert.deepEqual(copies.map(l=>[l.date,l.time,l.name]),before.map(l=>[l.date,l.time,l.name]))
})
