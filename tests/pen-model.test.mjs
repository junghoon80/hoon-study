import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recognizeLines } from '../pen/recognition.mjs'
import { checkSteps } from '../pen/math.mjs'

const statuses = lines => checkSteps(lines).map(row => row.status)
function ink(path, dx = 0, dy = 0, scale = 1) {
  return { points: path.map(([x, y]) => ({ x: x * scale + dx, y: y * scale + dy })) }
}
// Discrete pointer samples. Stroke order, size, position, slant and direction vary independently.
function handwrittenX(dx, dy) {
  return [ink([[12,1],[6,7],[0,14]], dx, dy), ink([[1,0],[7,7],[13,14]], dx, dy)]
}
const two = [[0,4],[1,2],[3,0],[6,0],[8,1],[9,3],[8,6],[3,11],[0,14],[5,14],[10,14]]
test('제각각 쓴 획을 두 줄로 나누고 x=2와 x²의 기호·높이·수정 후보를 반환한다', () => {
  const lines = recognizeLines([
    ink(two, 48, 4), ink([[0,0],[12,0]], 30, 13), ...handwrittenX(7,4),
    ink([[13,0],[0,0]], 30, 8), ink(two, 24, 40, 0.5), ...handwrittenX(7,40),
  ])
  assert.deepEqual(lines.map(row => row.text), ['x=2', 'x²'])
  assert.deepEqual(lines[0].symbols.map(s => s.text), ['x', '=', '2'])
  assert.ok(lines[0].symbols[0].candidates.includes('×'))
  assert.ok(lines[1].symbols[1].candidates.includes('2'))
  assert.ok(lines[1].symbols[1].bounds.width > 0)
})

test('기준선에 쓴 x2는 제곱으로 확정하지 않고 수정 후보를 함께 준다', () => {
  const [row] = recognizeLines([...handwrittenX(0, 0), ink(two, 23, 0)])
  assert.equal(row.text, 'x2')
  assert.ok(row.symbols[1].candidates.includes('²'))
  assert.equal(checkSteps([row.text])[0].status, 'unsupported')
})

test('빈 획·잘못된 좌표·한 점을 처리하고 원본 좌표를 보존한다', () => {
  assert.deepEqual(recognizeLines([{}, [], [{x:NaN,y:10}], null]), [])
  const original = [ink([[1,2]])]
  assert.equal(recognizeLines(original)[0].text, '.')
  assert.deepEqual(original[0].points, [{ x:1, y:2 }])
})

test('배분 누락 줄을 찾고 올바르게 고친 풀이와 항등 전개를 구분한다', () => {
  const wrong = checkSteps(['2(x−3)=8', '2x−3=8'])
  assert.equal(wrong[1].status, 'different')
  assert.match(wrong[1].hint, /2 × \(−3\)/)
  assert.match(checkSteps(['−2(x−3)=8', '−2x−3=8'])[1].hint, /−2 × \(−3\)/)
  assert.deepEqual(statuses(['2(x−3)=8', '2x−6=8', '2x=14', 'x=7']), ['start','equivalent','equivalent','equivalent'])
  assert.deepEqual(statuses(['(x+1)(x-1)', 'x²−1', 'x²+1']), ['start','equivalent','different'])
})

test('일차·이차함수의 그래프를 정확한 유리수 계수로 비교한다', () => {
  assert.deepEqual(statuses(['y=(x-1)²+2', '2y=2x²−4x+6', 'y=x²-2x+1']), ['start','equivalent','different'])
  assert.deepEqual(statuses(['y=-x²', 'y=(-x)^2']), ['start','different'])
  assert.deepEqual(statuses(['y=0.1x+0.2x', 'y=3x/10', 'y=.30000000000000001x']), ['start','equivalent','different'])
})

test('방정식의 해집합을 비교해 중근·실근 없음·가짜 해를 구분한다', () => {
  assert.deepEqual(statuses(['(x-1)²=0', 'x=1', 'x²=1']), ['start','equivalent','different'])
  assert.deepEqual(statuses(['x²+1=0', '0=1', '0=0']), ['start','equivalent','different'])
  assert.deepEqual(statuses(['x²-1=0', '(1-x)(1+x)=0']), ['start','equivalent'])
  assert.deepEqual(statuses(['x²=x', 'x=1']), ['start','different'])
})

test('지원 밖 풀이·없는 정의역·등호 누락·문자 뒤 숫자를 틀린 풀이로 기록하지 않는다', () => {
  for (const line of ['x/x=1','1/0=1','x³=1','x2=1','x²y=0','2=2=2','(x+=1','sin(x)=0','x<2','x=','']) {
    assert.equal(checkSteps([line])[0].status, 'unsupported', line)
  }
  assert.deepEqual(statuses(['x=1', '안 읽힌 줄', '2x=2', 'x=1']), ['start','unsupported','unsupported','equivalent'])
  assert.deepEqual(statuses(['x=1', 'x+1']), ['start','unsupported'])
})
