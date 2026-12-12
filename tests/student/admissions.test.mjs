import test from 'node:test'
import assert from 'node:assert/strict'
import {schools, guideFor} from '../../student/admissions.mjs'

test('학교별 요강과 전년도 자료는 동일 학교의 실제 학년도로 선택', () => {
  for (const school of schools) {
    const current = guideFor(school.id, '2027')
    const previous = guideFor(school.id, 2028)
    assert.equal(current.status, 'current')
    assert.equal(current.guide.year, 2027)
    assert.equal(current.school, school)
    assert.equal(previous.status, 'previous')
    assert.equal(previous.guide, current.guide)
    assert.equal(guideFor(school.id, 2026).guide.year, 2026)
  }
  for (const year of [2026, 2027]) {
    const guide = guideFor('snu', year).guide
    assert.match(guide.majorFacts['컴퓨터공학부'], /확률과 통계/)
    assert.match(guide.majorFacts['기계공학부'], /물리학Ⅱ/)
  }
})

test('두 해 이상 지난 자료와 미래 자료는 해당 학년도 요강으로 표시하지 않는다', () => {
  for (const year of [2025, 2029, '잘못된 학년도', 2027.5]) {
    const result = guideFor('snu', year)
    assert.equal(result.status, 'unavailable')
    assert.equal(result.guide, null)
  }
  assert.deepEqual(guideFor('미등록 학교', 2027), {school: null, guide: null, status: 'unavailable'})
})

test('각 요강의 출처, 확인일, 전형 범위와 학습 활동을 확인할 수 있다', () => {
  for (const school of schools) {
    assert.equal(new URL(school.noticeUrl).protocol, 'https:')
    for (const guide of school.guides) {
      assert.equal(new URL(guide.url).protocol, 'https:')
      assert.ok(guide.facts.length && guide.prep && guide.scope)
      assert.match(guide.checkedOn, /^\d{4}-\d{2}-\d{2}$/)
      assert.ok(guide.title.includes(String(guide.year)))
      assert.equal(guide.kind, school.type === 'university' ? '수시' : '고입')
    }
    if (school.type === 'university') {
      assert.ok(school.majors.some(major => major.field === '공학'))
      assert.ok(school.majors.some(major => major.field === '인문'))
    }
  }
})
