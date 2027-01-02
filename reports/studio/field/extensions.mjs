import {sources} from './validate.mjs'
import {readFileSync} from 'node:fs'
const notes=Object.fromEntries(readFileSync(new URL('../../field/notes.psv',import.meta.url),'utf8').trim().split('\n').map(l=>l.split('|')))
const slope='직선 위치–시간 그래프에서 속도는 위치 변화량을 걸린 시간으로 나눈 값이다.'
const distance='등속 운동의 이동 거리는 속도의 절댓값과 시간의 곱이다.'
const area='일정한 속도에서 변위는 속도와 시간의 곱이다.'
const tasks=[
 ['30-2143','서술형',-3,5,'이동 거리가 양수인 이유와 계산 과정을 쓰세요.','−15 m'],
 ['30-1325','서술형',4,6,'변위를 구하고 적용한 식과 단위를 설명하세요.','10 m'],
 ['30-592','그래프',2,14,'직선 그래프에서 물체의 속도를 구하세요.','7 m/s'],
 ['30-1748','그래프',9,3,'위치가 감소하는 구간의 속도는 얼마인가요?','3 m/s'],
 ['30-253','그림',3,4,'화살표 방향으로 등속 운동한 물체의 변위는 얼마인가요?','7 m'],
 ['30-2143','그림',-2,6,'왼쪽으로 움직인 물체의 이동 거리는 얼마인가요?','−12 m']
]
export const additions=tasks.map(([key,type,x,y,prompt,b],i)=>{
 const id=181+i,graph=type==='그래프',absolute=[0,5].includes(i)
 const alt=graph?'시간 0초에 '+x+' m, 2초에 '+y+' m를 잇는 직선.':'오른쪽이 양의 방향. 속도 '+x+' m/s로 '+y+'초 동안 일정하게 운동한다.'
 const rule=graph?slope:absolute?distance:area
 const a=graph?(y-x)/2+' m/s':(absolute?Math.abs(x):x)*y+' m'
 const why=rule+' '+(graph?'('+y+' − '+x+') ÷ 2':(absolute?'|'+x+'|':x)+' × '+y)+' = '+a
 return {id,key,lecture:'30',note:notes[key],start:sources['30'].frames[key][0],q:prompt,type,x,y,alt,rule,a,b,why,errors:[]}
})
export function input(t){
 return {id:String(t.id),material:t.rule+' '+t.alt,question:t.q+' 결과값을 판정하세요.',choices:t.id%2?[t.a,t.b]:[t.b,t.a]}
}
