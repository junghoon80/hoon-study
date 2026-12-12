export const SOURCE_VALUES = Object.freeze(['학원 시험', '학교 내신', '모의고사'])

export function emptyState() {
  return { version: 1, roster: [], exams: [], goals: [] }
}

function ensure(condition, message) {
  if (!condition) throw new Error(message)
}

function requiredText(value, label) {
  ensure(typeof value === 'string' && value.trim(), `${label} 항목을 입력해 주세요.`)
  return value.trim()
}

function dateValue(value, label) {
  const message = `${label} 항목에 올바른 날짜를 입력해 주세요.`
  ensure(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !value.startsWith('0000'), message)
  const date = new Date(value + 'T00:00:00Z')
  ensure(Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value, message)
  return value
}

// Number('') is zero and Number('0x10') is sixteen. Neither is a valid score entry.
function pointValue(value) {
  if (typeof value === 'number') return value
  if (typeof value !== 'string' || !/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value.trim())) return NaN
  return Number(value.trim())
}

function maximum(value) {
  const max = pointValue(value)
  ensure(Number.isFinite(max) && max > 0 && max <= Number.MAX_SAFE_INTEGER, '만점에는 0보다 큰 숫자를 입력해 주세요.')
  return max
}

function metadata(input) {
  const title = requiredText(input?.title, '시험명')
  const subject = requiredText(input?.subject, '과목')
  const date = dateValue(input.date, '시험일')
  ensure(SOURCE_VALUES.includes(input.source), '시험 출처를 선택해 주세요.')
  return { title, date, source: input.source, subject, max: maximum(input.max) }
}

const idHeaders = new Set(['원생번호', '원생 번호', '학생번호', '학생 번호'])
const nameHeaders = new Set(['이름', '학생명', '학생 이름', '성명'])
const scoreHeaders = new Set(['점수', '원점수', '성적'])

function pastedLines(text, secondHeaders) {
  const entries = []
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)
  let first = true
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue
    const cells = line.split(line.includes('\t') ? '\t' : ',').map(cell => cell.trim())
    if (first && cells.length === 2 && idHeaders.has(cells[0]) && secondHeaders.has(cells[1])) {
      first = false
      continue
    }
    first = false
    entries.push({ line: index + 1, cells })
  }
  return entries
}

export function parseRoster(text) {
  const errors = []
  const rows = []
  const seen = new Set()
  if (typeof text !== 'string') return { rows, errors: ['명단을 입력해 주세요.'] }
  for (const { line, cells } of pastedLines(text, nameHeaders)) {
    const [id, name] = cells
    if (cells.length !== 2 || !id || !name) errors.push(`${line}행 · 원생번호와 이름을 두 열로 입력해 주세요.`)
    else if (/^[=+@]/.test(id) || /^[=+@]/.test(name)) errors.push(`${line}행 · 수식은 값으로 바꿔 주세요.`)
    else if (seen.has(id)) errors.push(`${line}행 · 중복 원생번호 ${id}`)
    else {
      seen.add(id)
      rows.push({ id, name })
    }
  }
  if (!rows.length && !errors.length) errors.push('학생을 한 명 이상 입력해 주세요.')
  return { rows, errors }
}

export function saveRoster(state, text) {
  const { rows, errors } = parseRoster(text)
  ensure(!errors.length, errors.join('\n'))
  const ids = new Set(rows.map(student => student.id))
  for (const exam of state.exams) {
    const removed = exam.results.find(result => !ids.has(result.studentId))
    ensure(!removed, `시험 기록이 있는 원생번호 ${removed?.studentId}를 명단에 유지해 주세요.`)
  }
  return { ...state, roster: rows }
}

export function previewScores(roster, input, maxInput) {
  const rows = []
  const issues = []
  let max
  try {
    max = maximum(maxInput)
  } catch (error) {
    return { rows, errors: [error.message], issues }
  }
  if (!roster.length) return { rows, errors: ['먼저 반 명단을 등록해 주세요.'], issues }
  let entries
  if (typeof input === 'string') entries = pastedLines(input, scoreHeaders)
  else if (Array.isArray(input)) {
    entries = input.map((row, index) => ({ line: index + 1, cells: [row?.studentId, row?.value] }))
  } else return { rows, errors: ['점수를 입력해 주세요.'], issues }

  const ids = new Set(roster.map(student => student.id))
  const seen = new Set()
  for (const { line, cells } of entries) {
    const id = typeof cells[0] === 'string' ? cells[0].trim() : ''
    const value = typeof cells[1] === 'string' ? cells[1].trim() : cells[1]
    const rowLabel = `${line}행 · ${id || '번호 없음'}`
    const reject = message => issues.push({ line, studentId: id, message: rowLabel+' · '+message })
    if (cells.length !== 2) reject(`원생번호와 점수 두 열을 확인해 주세요.`)
    else if (!ids.has(id)) reject(`미등록 원생번호입니다.`)
    else if (seen.has(id)) reject(`중복 원생번호입니다.`)
    else {
      seen.add(id)
      if (value === '' || value == null) reject(`빈칸에 점수 또는 ‘결시’를 입력해 주세요.`)
      else if (value === '결시') rows.push({ studentId: id, score: null })
      else if (typeof value === 'string' && /^[=+@]/.test(value)) reject(`수식 대신 계산된 점수를 확인해 입력해 주세요.`)
      else {
        const score = pointValue(value)
        if (!Number.isFinite(score) || score < 0 || score > max) reject(`0부터 만점 ${max} 사이의 점수를 입력해 주세요.`)
        else rows.push({ studentId: id, score })
      }
    }
  }
  for (const student of roster) {
    if (!seen.has(student.id)) issues.push({ line: null, studentId: student.id, message: `${student.id} ${student.name} · 점수 행이 누락됐습니다.` })
  }
  return { rows, errors: issues.map(issue => issue.message), issues }
}

export function addExam(state, input, scores) {
  const exam = metadata(input)
  const { rows, errors } = previewScores(state.roster, scores, exam.max)
  ensure(!errors.length, errors.join('\n'))
  return { ...state, exams: [...state.exams, { id: crypto.randomUUID(), ...exam, results: rows }] }
}

export function correctExamScores(state, examId, input) {
  const exam = state.exams.find(item => item.id === examId)
  ensure(exam, '수정할 시험을 찾을 수 없습니다.')
  const enrolled = new Set(exam.results.map(result => result.studentId))
  const roster = state.roster.filter(student => enrolled.has(student.id))
  const { rows, errors } = previewScores(roster, input, exam.max)
  ensure(!errors.length, errors.join('\n'))

  const absent = new Set(rows.filter(result => result.score === null).map(result => result.studentId))
  const linkedGoal = state.goals.find(goal => absent.has(goal.studentId) &&
    (goal.examId === examId || goal.reviewExamId === examId))
  ensure(!linkedGoal, `원생번호 ${linkedGoal?.studentId}의 점수는 상담 목표에 연결되어 있어 결시로 바꿀 수 없습니다.`)
  return { ...state, exams: state.exams.map(item => item === exam ? { ...item, results: rows } : item) }
}

function hasScore(exam, studentId) {
  return exam?.results.some(result => result.studentId === studentId && Number.isFinite(result.score))
}

function goalData(state, input) {
  const studentId = requiredText(input?.studentId, '원생번호')
  const examId = requiredText(input?.examId, '근거 시험')
  const exam = state.exams.find(item => item.id === examId)
  ensure(hasScore(exam, studentId), '해당 학생의 점수가 있는 시험을 근거로 선택해 주세요.')
  const action = requiredText(input.action, '보완할 한 가지')
  const dueDate = dateValue(input.dueDate, '다시 확인할 날짜')
  ensure(dueDate >= exam.date, '다시 확인할 날짜를 근거 시험일 또는 그 이후로 정해 주세요.')
  return { studentId, examId, action, dueDate }
}

export function addGoal(state, input) {
  const goal = goalData(state, input)
  return { ...state, goals: [...state.goals, { id: crypto.randomUUID(), ...goal, reviewExamId: null }] }
}

export function comparableExams(state, goal) {
  const base = state.exams.find(exam => exam.id === goal.examId)
  if (!base) return []
  return state.exams.filter(exam => exam.date > base.date && exam.source === base.source &&
    exam.subject === base.subject && exam.max === base.max && hasScore(exam, goal.studentId))
}

export function reviewGoal(state, goalId, examId, comparable) {
  const goal = state.goals.find(item => item.id === goalId)
  ensure(goal, '상담 목표를 찾을 수 없습니다.')
  ensure(!goal.reviewExamId, '이미 점검을 마친 목표입니다.')
  ensure(comparable === true, '재시험의 범위와 난이도가 비슷한지 확인해 주세요.')
  ensure(comparableExams(state, goal).some(exam => exam.id === examId), '비교할 수 있는 다음 시험을 선택해 주세요.')
  return { ...state, goals: state.goals.map(item => item === goal ? { ...item, reviewExamId: examId } : item) }
}

function uniqueRecords(records, label) {
  ensure(Array.isArray(records), `${label} 목록을 확인해 주세요.`)
  const ids = new Set()
  for (const item of records) {
    const id = requiredText(item?.id, `${label} 번호`)
    ensure(id === item.id && !ids.has(id), `${label} 번호의 중복 또는 공백을 확인해 주세요.`)
    ids.add(id)
  }
  return ids
}

export function restoreState(json) {
  let data
  try {
    data = JSON.parse(json)
  } catch {
    throw new Error('JSON 백업 파일을 읽을 수 없습니다.')
  }
  ensure(data?.version === 1, '지원하는 교실 백업 형식(버전 1)을 선택해 주세요.')
  const ids = uniqueRecords(data.roster, '원생')
  uniqueRecords(data.exams, '시험')
  uniqueRecords(data.goals, '목표')
  const roster = data.roster.map(({ id, name }) => {
    const cleanName = requiredText(name, '이름')
    // Every restored roster entry must round-trip through the editable two-column format.
    const check = parseRoster(`${id}\t${cleanName}`)
    ensure(check.rows.length === 1 && !check.errors.length &&
      check.rows[0].id === id && check.rows[0].name === cleanName, '원생번호와 이름 형식을 확인해 주세요.')
    return { id, name: cleanName }
  })
  const exams = data.exams.map(item => {
    const exam = metadata(item)
    ensure(typeof item.max === 'number', '백업의 만점 형식을 확인해 주세요.')
    ensure(Array.isArray(item.results) && item.results.length, '시험별 점수 목록을 확인해 주세요.')
    const seen = new Set()
    const results = item.results.map(result => {
      const studentId = result?.studentId
      ensure(ids.has(studentId) && !seen.has(studentId), '시험 결과의 미등록 또는 중복 원생번호를 확인해 주세요.')
      seen.add(studentId)
      const score = result.score
      ensure(score === null || (Number.isFinite(score) && score >= 0 && score <= exam.max), '백업 점수의 범위와 결시 표기를 확인해 주세요.')
      return { studentId, score }
    })
    return { id: item.id, ...exam, results }
  })
  const state = { version: 1, roster, exams, goals: [] }
  state.goals = data.goals.map(item => {
    const goal = goalData(state, item)
    if (item.reviewExamId !== null) {
      ensure(comparableExams(state, goal).some(exam => exam.id === item.reviewExamId), '상담 목표에 연결된 재시험을 확인해 주세요.')
    }
    return { id: item.id, ...goal, reviewExamId: item.reviewExamId }
  })
  return state
}
