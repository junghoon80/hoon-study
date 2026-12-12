import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tutor} from '../../student/core.mjs'
test('x 대신 물은 식의 값과 검산을 함께 설명',()=>{
  assert.match(tutor('2x + 3 = 11일 때, x + 1의 값을 구하시오.'),/^답은 x \+ 1 = 5/)
  assert.match(tutor('−3x + 2 = 9일 때 2x - 1의 값은?'),/^답은 2x − 1 = -17\/3/)
  assert.match(tutor('2x + 3 = x + 7'),/^답은 x = 4/)
  assert.match(tutor('2x+3=x+7'),/양쪽 모두 11/)
  assert.match(tutor('문제 12. 다음 방정식을 풀어라.\n−x = 2x + 7'),/^답은 x = -7\/3/)
})
test('조건·목표·문항이 더 있거나 식이 끊겼으면 검산 답 보류',()=>{
  for(const s of ['2x+3=11일 때 x²의 값은?','2x+3=11일 때 x+1의 값과 그래프를 구하시오',
    '자연수 x에 대하여 2x = 3','다음 중 2x+3=11의 해가 아닌 것은?','2x=4와 x+1=5 중 어느 식인가?',
    '2x=7/2','12.3x=4','x=3 2','x=2에서 x+1과 x+2의 차를 구하시오','x=(3+2','5*x+3=5y','2x= -0.5']){
    assert.equal(tutor(s),null,s)
  }
})
test('이차함수의 일반형 및 분수 꼭짓점, 꼭짓점형의 긴 정수',()=>{
  assert.match(tutor('이차함수 y=x²−4x+7의 꼭짓점을 구하시오.'),/^꼭짓점은 \(2, 3\)/)
  assert.match(tutor('함수 f(x)=-2x²+2x+1의 그래프의 꼭짓점의 좌표는?'),/^꼭짓점은 \(1\/2, 3\/2\)/)
  assert.match(tutor('y=(x-2)^2+12345의 꼭짓점'),/^꼭짓점은 \(2, 12345\)/)
  assert.match(tutor('y=(x+3)²-2의 꼭지점'),/^꼭짓점은 \(-3, -2\)/)
  assert.match(tutor('y=x^2의 꼭짓점'),/^꼭짓점은 \(0, 0\)/)
})
test('퇴화한 식, 추가 항, 잘린 숫자와 다른 질문에 꼭짓점 단정 금지',()=>{
 for(const s of ['y=-0(x-2)^2+3의 꼭짓점','y=+00(x+4)^2의 꼭짓점','y=(x+1)^2+123456의 꼭짓점',
   '2y=(x-2)^2+3의 꼭짓점','y=(x-2)^2+3x의 꼭짓점','y=(x-2)^2+3과 y=x의 교점을 꼭짓점과 비교하시오',
   'y=+*(x-2)^2의 꼭짓점','y=x^2+3의 꼭짓점과 x절편을 구하시오','y=0x²+x+3의 꼭짓점']){
   assert.equal(tutor(s),null,s)
 }
})
