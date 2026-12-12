import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { schools } from '../student/admissions.mjs'
import { admissionFor, selectGuide } from '../student/guide-snapshot.mjs'
import { refreshSnapshot } from '../scripts/refresh-guides.mjs'
import { guidePanel, weekGuideAction } from '../student/planner.mjs'

const snu = schools.find(school => school.id === 'snu')
const observed = new Date('2026-12-12T01:00:00Z')
const html = elements => new Response('<html><a href="/">홈</a>' + elements + '</html>',
  { headers: { 'content-type': 'text/html; charset=utf-8' } })
const anchors = '<a href="/new">2028학년도 대학 신입학생 수시모집 안내</a>' +
  '<a href="/wrong">2028학년도 신입학생 정시모집요강</a>' +
  '<a href="https://outside.invalid/other">2027학년도 수시모집요강</a>' +
  '<a href="/grad">2027학년도 대학원 수시모집요강</a>'
const visit = async url => url === snu.noticeUrl ? html(anchors) : html('')
const fail = async () => { throw new Error('offline') }

test('고정된 네 공식 게시판으로 학교당 한 요청을 보내고 새 학년도의 공식 수시 문서만 채택한다', async () => {
  const calls = []
  const snapshot = await refreshSnapshot(null, { now: observed, fetchImpl: async url => { calls.push(url); return visit(url) } })
  assert.deepEqual(calls.sort(), schools.map(s => s.noticeUrl).sort())
  const current = selectGuide(snu, 2028, snapshot)
  assert.equal(current.document.url, 'https://admission.snu.ac.kr/new')
  assert.equal(current.document.listedOn, '2026-12-12')
  assert.equal(current.checkedAt, observed.toISOString())
  assert.deepEqual(current.document.facts, [])
  assert.equal(current.document.prep, undefined)
  assert.equal(selectGuide(snu, 2027, snapshot).document.url, snu.guides[0].url)
})

test('일부·전체 접속 실패는 지난 자료와 성공 확인일을 보존하며 미게시로 단정하지 않는다', async () => {
  const first = await refreshSnapshot(null, { now: observed, fetchImpl: visit })
  const later = new Date('2027-01-01T01:00:00Z')
  const second = await refreshSnapshot(first, { now: later, fetchImpl: url => url === snu.noticeUrl ? fail() : html('') })
  assert.equal(second.schools.snu.online, false)
  assert.equal(second.schools.snu.checkedAt, first.schools.snu.checkedAt)
  assert.deepEqual(second.schools.snu.documents, first.schools.snu.documents)
  assert.equal(second.schools.hana.checkedAt, later.toISOString())
  const third = await refreshSnapshot(second, { now: later, fetchImpl: fail })
  const selected = selectGuide(snu, 2028, third)
  assert.match(selected.note, /이전에 확인/)
  assert.equal(selected.document.url, 'https://admission.snu.ac.kr/new')
  const previous = selectGuide(snu, 2029, third)
  assert.equal(previous.status, 'previous')
  assert.equal(previous.document.year, 2028)
  const absent = selectGuide(snu, 2030, third)
  assert.equal(absent.document, null)
  assert.equal(absent.archived.year, 2028)
  const profile = {schoolId:'snu', schoolName:snu.name, targetType:'university', year:2030}
  assert.match(guidePanel(profile, absent), /2028학년도 과거 자료 보기/)
  assert.equal(weekGuideAction(profile, absent), '')
})

test('학생의 학교·학년도가 달라도 요청 주소가 같고 직접 입력한 학교는 자동 조회를 하지 않는다', async () => {
  const requests = []
  const get = async (url, options) => {
    requests.push([url.href, options])
    return new Response('{}', {status: 200})
  }
  await admissionFor('snu', 2027, get)
  await admissionFor('hana', 2029, get)
  assert.equal((await admissionFor('https://outside.invalid', 2028, get)).status, 'unavailable')
  assert.equal((await admissionFor('hana', NaN, get)).status, 'unavailable')
  assert.equal(requests.length, 2)
  assert.deepEqual(requests[0], requests[1])
  assert.match(requests[0][0], /\/guide-snapshot\.json$/)
  assert.equal(requests[0][1].referrerPolicy, 'no-referrer')
  const fallback = await admissionFor('snu', 2028, fail)
  assert.equal(fallback.status, 'previous')
  assert.equal(fallback.document.year, 2027)
  assert.equal(fallback.checkedAt, null)
})

test('리다이렉트·비공식 링크·잘못된 저장 레코드가 선택 결과에 들어오지 않는다', async () => {
  const snapshot = await refreshSnapshot(null, { now: observed, fetchImpl: async () =>
    new Response(null, {status:302, headers:{location:'https://outside.invalid/change'}}) })
  assert.equal(snapshot.schools.snu.online, false)
  snapshot.schools.snu.documents.push({year:2028,url:'https://outside.invalid/new',title:'수시',listedOn:'2026-12-12'})
  snapshot.schools.snu.documents.push({year:2028,url:snu.guides[0].url,title:'수시',listedOn:'2026-02-30'})
  assert.equal(selectGuide(snu, 2028, snapshot).status, 'previous')
})

test('배포 스냅샷에 지원 학교 전체와 실제로 판독한 자료 또는 기존 자료가 있다', async () => {
  const installed = JSON.parse(await readFile(new URL('../student/guide-snapshot.json', import.meta.url)))
  assert.equal(installed.version, 1)
  assert.deepEqual(Object.keys(installed.schools).sort(), schools.map(s => s.id).sort())
  for (const school of schools) {
    const selected = selectGuide(school, school.guides[0].year, installed)
    assert.equal(selected.status, 'current')
    assert.ok(selected.document.checkedOn || selected.document.listedOn)
  }
})
