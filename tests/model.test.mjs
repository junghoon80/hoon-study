import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  emptyState, parseRoster, saveRoster, previewScores, addExam, correctExamScores, addGoal,
  comparableExams, reviewGoal, restoreState,
} from '../classroom/model.mjs'

const names = '원생번호\t이름\r\n001\t가온\r\n002\t누리'
const scores = '원생번호\t원점수\n001\t0\n002\t결시'
const info = { title: '함수 1차', subject: '수학', source: '학원 시험', date: '2026-11-01', max: 10 }
const classroom = () => saveRoster(emptyState(), names)
const firstExam = () => addExam(classroom(), info, scores)
function withGoal() {
  const state = firstExam()
  return addGoal(state, { studentId: '001', examId: state.exams[0].id, action: '부호를 검산하기', dueDate: '2026-11-10' })
}
function secondExam(state, changes = {}, input = '001,7.5\n002,0') {
  return addExam(state, { ...info, title: '함수 재시험', date: '2026-11-08', ...changes }, input)
}

test('헤더·줄바꿈·번호 앞자리 0·동명이인을 보존하고 잘못된 명단은 한꺼번에 막는다', () => {
  const expected = [{ id: '001', name: '가온' }, { id: '002', name: '누리' }]
  assert.deepEqual(parseRoster('\uFEFF' + names), { rows: expected, errors: [] })
  assert.deepEqual(parseRoster('001,가온\n002,가온').errors, [])
  for (const text of ['', '원생번호\t이름', '001,가온\n001,누리', '\t누리', '001\t', '1,가온,여분', '001,=A1']) {
    assert.throws(() => saveRoster(emptyState(), text))
  }
})

test('직접 입력과 붙여넣기의 점수가 같고 0점과 결시가 구분된다', () => {
  const { roster } = classroom()
  const expected = { rows: [{ studentId: '001', score: 0 }, { studentId: '002', score: null }], errors: [], issues: [] }
  assert.deepEqual(previewScores(roster, scores, '10'), expected)
  assert.deepEqual(previewScores(roster, [{ studentId: '001', value: 0 }, { studentId: '002', value: ' 결시 ' }], 10), expected)
  const original = classroom()
  assert.deepEqual(addExam(original, info, scores).exams[0].results, expected.rows)
  assert.equal(original.exams.length, 0)
})

test('검산은 빈칸·누락·중복·미등록·수식·만점 초과를 구분하고 유효한 행만으로 등록하지 않는다', () => {
  const cases = [
    ['001\t\n002\t1', /빈칸/], ['001\t1', /누락/],
    ['001,1\n001,2\n002,3', /중복/], ['001,1\n999,3', /미등록/],
    ['001,=2+2\n002,1', /수식/], ['001,11\n002,1', /만점/],
    ['001,-1\n002,1', /만점/], ['001,0xA\n002,1', /만점/],
    ['001,2,10\n002,1', /두 열/],
  ]
  const state = classroom()
  for (const [text, reason] of cases) {
    assert.throws(() => addExam(state, info, text), reason)
    assert.equal(state.exams.length, 0)
  }
  assert.throws(() => addExam(emptyState(), info, ''), /명단/)
})

test('달력에 없는 날짜·잘못된 출처와 만점·없는 시험명과 과목을 거부한다', () => {
  for (const changes of [{ date: '2026-02-29' }, { source: '통합' }, { title: ' ' }, { subject: '' }, { max: 0 }, { max: '' }, { max: Infinity }]) {
    assert.throws(() => addExam(classroom(), { ...info, ...changes }, scores))
  }
  assert.equal(addExam(classroom(), { ...info, date: '2028-02-29', max: '10.5' }, '001,10.5\n002,결시').exams[0].max, 10.5)
})

test('지난 시험의 응시·결시 학생을 보존하고 나중에 등록된 학생의 과거 점수는 생성하지 않는다', () => {
  const state = firstExam()
  assert.throws(() => saveRoster(state, '001,가온'), /002/)
  assert.throws(() => saveRoster(state, '002,누리'), /001/)
  const expanded = saveRoster(state, names + '\n003\t하람')
  assert.equal(expanded.exams[0].results.length, 2)
  assert.deepEqual(restoreState(JSON.stringify(expanded)), expanded)
})

test('보완할 한 가지와 확인 날짜는 본인의 점수가 있는 시험에 연결한다', () => {
  const state = firstExam()
  const goal = { studentId: '001', examId: state.exams[0].id, action: '부호를 검산하기', dueDate: info.date }
  for (const changes of [{ studentId: '002' }, { studentId: '없는 번호' }, { action: '' }, { examId: '없는 시험' }, { dueDate: '2026-10-29' }]) {
    assert.throws(() => addGoal(state, { ...goal, ...changes }))
  }
  assert.equal(addGoal(state, goal).goals[0].action, goal.action)
})

test('학생 점수·시간 순서·출처·과목·만점·교사의 범위 확인이 모두 충족된 재시험만 연결한다', () => {
  let state = withGoal()
  const goal = state.goals[0]
  for (const changes of [{ date: info.date }, { date: '2026-10-01' }, { subject: '영어' }, { max: 100 }, { source: '학교 내신' }]) {
    state = secondExam(state, changes)
  }
  state = secondExam(state, {}, '001,결시\n002,10')
  assert.deepEqual(comparableExams(state, goal), [])
  state = secondExam(state)
  const exam = state.exams.at(-1)
  assert.deepEqual(comparableExams(state, goal), [exam])
  assert.throws(() => reviewGoal(state, goal.id, exam.id, 'true'), /범위/)
  assert.throws(() => reviewGoal(state, goal.id, state.exams[0].id, true), /다음 시험/)
  const reviewed = reviewGoal(state, goal.id, exam.id, true)
  assert.equal(reviewed.goals[0].reviewExamId, exam.id)
  assert.equal(state.goals[0].reviewExamId, null)
  assert.throws(() => reviewGoal(reviewed, goal.id, exam.id, true), /이미/)
  assert.deepEqual(restoreState(JSON.stringify(reviewed)), reviewed)
})

test('잘못된 백업·버전·배열·중복·점수·고립된 연결·비교 불가한 재시험은 복원되지 않는다', () => {
  for (const json of ['{!', 'null', '[]', '{"version":2}', '{"version":1}']) {
    assert.throws(() => restoreState(json))
  }
  const working = secondExam(withGoal())
  const mutations = [
    state => state.roster.push(state.roster[0]),
    state => { state.roster[0].name = '두\n줄' },
    state => state.exams.push(state.exams[0]),
    state => state.goals.push(state.goals[0]),
    state => { state.exams[0].results[1].studentId = '001' },
    state => { state.exams[0].results[1].studentId = '777' },
    state => { state.exams[0].results = [] },
    state => { state.exams[0].results[0].score = '0' },
    state => { state.exams[0].results[0].score = 150 },
    state => { state.goals[0].examId = '찾을 수 없는 ID' },
    state => { state.goals[0].reviewExamId = state.exams[0].id },
    state => { delete state.goals[0].reviewExamId },
  ]
  for (const mutate of mutations) {
    const damaged = structuredClone(working)
    mutate(damaged)
    assert.throws(() => restoreState(JSON.stringify(damaged)))
  }
  assert.deepEqual(restoreState(JSON.stringify(emptyState())), emptyState())
})

test('시험 점수 정정은 당시 명단에 같은 검산을 적용하고 저장된 시험과 상담의 연결을 유지한다', () => {
  let state = secondExam(withGoal())
  const [base, next] = state.exams
  state = reviewGoal(state, state.goals[0].id, next.id, true)
  state = saveRoster(state, names + '\n003\t하람')
  assert.throws(() => correctExamScores(state, '알 수 없는 시험', scores), /찾을 수/)
  assert.throws(() => correctExamScores(state, base.id, '001,4\n002,10\n003,4'), /미등록/)
  assert.throws(() => correctExamScores(state, base.id, '001,4'), /누락/)
  assert.throws(() => correctExamScores(state, next.id, '001,11\n002,10'), /만점/)
  for (const exam of [base, next]) {
    assert.throws(() => correctExamScores(state, exam.id, '001,결시\n002,7'), /상담 목표/)
  }
  const corrected = correctExamScores(state, base.id, [{ studentId: '001', value: 4 }, { studentId: '002', value: 2 }])
  const reviewed = correctExamScores(corrected, next.id, '001,8\n002,결시')
  assert.deepEqual(reviewed.goals, state.goals)
  const { examId, reviewExamId, studentId } = reviewed.goals[0]
  const lookup = id => reviewed.exams.find(item => item.id === id).results.find(row => row.studentId === studentId).score
  assert.equal(lookup(examId), 4)
  assert.equal(lookup(reviewExamId), 8)
  assert.equal(base.results[0].score, 0)
  assert.equal(next.results[0].score, 7.5)
  assert.deepEqual(restoreState(JSON.stringify(reviewed)), reviewed)
})

test('점수 오류는 실제 붙여넣은 줄과 잘못된 원생번호로 연결된다', () => {
  const { roster } = classroom()
  const result = previewScores(roster, '원생번호\t점수\n\n001\t12', 10)
  assert.deepEqual(result.issues.map(({line, studentId}) => [line, studentId]), [[3, '001'], [null, '002']])
  assert.deepEqual(result.errors, result.issues.map(issue => issue.message))
})
