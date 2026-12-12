import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blank, lessonSuggestions, mergeChanges, validate } from '../../student/core.mjs'

const profile = { grade: '중3', level: '기본', targetType: 'high', schoolId: 'undecided', schoolName: '', major: '', field: '자연', year: 2027 }
const week = (n, overrides = {}) => ({
  week: n, title: `${n}주차 수학 복습`, date: '2026-12-09', activity: '지난 단원에서 틀린 식을 다시 푼다.',
  frequency: '주 2회', check: '원래 식에 해를 대입한다.', ...overrides,
})
const snapshot = (completedWeeks = [], goal = profile) => validate({ ...blank(), profile: goal, completedWeeks })
const conflicts = fn => assert.throws(fn, error => error.conflict === true)

test('기존 백업에 주차 기록이 없어도 복원하고 실제 완료한 활동과 날짜를 순서대로 보존한다', () => {
  const legacy = { ...blank(), profile }
  assert.deepEqual(validate(blank()), blank())
  assert.deepEqual(validate(legacy), legacy)
  assert.deepEqual(snapshot([]), legacy)
  const saved = snapshot([week(4), week(1)])
  assert.deepEqual(saved.completedWeeks, [week(1), week(4)])
  assert.deepEqual(validate(JSON.parse(JSON.stringify(saved))), saved)
})

test('완료 주차는 프로필과 유효한 주차·날짜·활동 네 항목이 있어야 복원한다', () => {
  assert.throws(() => validate({ ...blank(), completedWeeks: [week(1)] }))
  for (const invalid of [false, {}, [null], [week(0)], [week(5)], [week(2.5)], [week('1')], [week(1), week(1)],
    [week(1), week(2), week(3), week(4), week(1)], [week(1, { date: '2026-02-29' })]]) {
    assert.throws(() => validate({ ...blank(), profile, completedWeeks: invalid }))
  }
  for (const [key, max] of [['title', 160], ['activity', 1500], ['frequency', 200], ['check', 600]]) {
    for (const value of [undefined, ' ', 1, '가'.repeat(max + 1)]) {
      assert.throws(() => snapshot([week(1, { [key]: value })]), `잘못된 ${key} 허용`)
    }
  }
})

test('다른 주차의 완료와 취소를 두 탭의 저장 순서에 관계없이 반영한다', () => {
  const base = snapshot([week(1)])
  const mine = snapshot([])
  const latest = snapshot([week(1), week(3)])
  const original = structuredClone([base, mine, latest])
  assert.deepEqual(mergeChanges(base, mine, latest), snapshot([week(3)]))
  assert.deepEqual(mergeChanges(base, latest, mine), snapshot([week(3)]))
  assert.deepEqual([base, mine, latest], original)
  const old = validate({ ...blank(), profile })
  assert.deepEqual(mergeChanges(old, snapshot([week(2)]), snapshot([week(1)])), snapshot([week(1), week(2)]))
})

test('같은 주차의 같은 저장은 한 번 반영하고, 서로 다른 활동이나 취소와 수정이 겹치면 충돌을 알린다', () => {
  const old = snapshot(), done = snapshot([week(1)])
  const changed = snapshot([week(1, { activity: '다른 교재로 연습한다.' })])
  assert.deepEqual(mergeChanges(old, done, done), done)
  assert.deepEqual(mergeChanges(done, old, old), old)
  conflicts(() => mergeChanges(old, done, changed))
  conflicts(() => mergeChanges(done, old, changed))
  conflicts(() => mergeChanges(done, changed, old))
})

test('계획 전환과 이전 계획의 완료를 섞지 않고 동일한 계획 전환과 그 뒤의 주차 완료를 보존한다', () => {
  const base = snapshot([week(1)])
  const oldPlanChange = snapshot([week(1), week(2)])
  const switched = snapshot([], { ...profile, level: '심화' })
  conflicts(() => mergeChanges(base, switched, oldPlanChange))
  conflicts(() => mergeChanges(base, oldPlanChange, switched))
  assert.deepEqual(mergeChanges(base, switched, base), switched)
  assert.deepEqual(mergeChanges(base, base, switched), switched)
  assert.deepEqual(mergeChanges(base, switched, switched), switched)
  // Contents can match an old activity even though both tabs marked progress on the new plan.
  const newWeekOne = snapshot([week(1)], switched.profile)
  const newWeekTwo = snapshot([week(2)], switched.profile)
  assert.deepEqual(mergeChanges(base, newWeekOne, newWeekTwo), snapshot([week(1), week(2)], switched.profile))
})

test('숙제의 OCR 0. 61~65는 페이지 후보와 읽힌 원문을 모두 보존하고 현재 진도로 가져오지 않는다', () => {
  const result = lessonSuggestions('오늘 진도: p. 60\n숙제:\n０． ６１～６５\n전체: 150쪽')
  assert.deepEqual(result.homework, ['p. 61~65', '0. 61~65'])
  assert.deepEqual(result.page, ['60'])
  assert.deepEqual(result.total, ['150'])
  for (const text of ['0. 65~61', '0. 0~65', '0. 61~10001', '0.61~65', '0. 61~65번 문제']) {
    const parsed = lessonSuggestions(`과제: ${text}`)
    assert.deepEqual(parsed.homework, [text]); assert.deepEqual(parsed.page, [])
  }
  const unrelated = lessonSuggestions('단원: 0. 61~65\n진도: 0. 61~65')
  assert.deepEqual(unrelated.topic, ['0. 61~65']); assert.deepEqual(unrelated.homework, []); assert.deepEqual(unrelated.page, [])
})
