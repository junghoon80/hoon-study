import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blank,validate,mergeChanges} from '../../student/core.mjs'
const exam=(id,score=70,title='수학 테스트')=>({id,title,date:'2026-12-10',type:'학원 시험',unit:'점',max:100,rows:[{subject:'수학',score}]})
const data=(exams=[],goals=[])=>validate({...blank(),exams,goals})
const goal={id:'g',base:'e',result:null,subject:'수학',title:'개념 복습',due:'2026-12-20',target:80}
test('서로 다른 시험 변경을 보관하고 원본 세 개를 변경하지 않는다',()=>{
 const base=data([exam('x'),exam('y',80,'영어')]),mine=structuredClone(base),latest=structuredClone(base)
 mine.exams[0].rows[0].score=75;latest.exams[1].rows[0].score=86
 const copies=structuredClone([base,mine,latest])
 assert.deepEqual(mergeChanges(base,mine,latest).exams.map(e=>e.rows[0].score),[75,86])
 assert.deepEqual([base,mine,latest],copies)
})
test('삭제·수정 충돌은 되살리거나 지우지 않는다',()=>{
 const base=data([exam('e')]),deleted=data(),updated=data([exam('e',88)])
 assert.throws(()=>mergeChanges(base,updated,deleted),/이미 삭제/)
 assert.throws(()=>mergeChanges(base,deleted,updated),/같은 기록/)
 assert.deepEqual(mergeChanges(base,deleted,deleted),deleted)
})
test('서로 다른 번호로 같은 시험을 동시 등록할 때 중복 방지',()=>{
 assert.throws(()=>mergeChanges(data(),data([exam('x')]),data([exam('y')])),/중복/)
})
test('새 목표의 기준 시험이 함께 바뀌면 연결을 확인해야 한다',()=>{
 const base=data([exam('e')]),mine=data([exam('e')],[goal]),latest=data([exam('e',40)])
 assert.throws(()=>mergeChanges(base,mine,latest),/연결한 시험/)
})
test('목표가 새로 연결된 기준 시험을 지워도 연결을 잃지 않는다',()=>{
 const base=data([exam('e')]),mine=data(),latest=data([exam('e')],[goal])
 assert.throws(()=>mergeChanges(base,mine,latest),/연결된 목표/)
})
test('프로필과 시험은 각각 병합하고 두 기기의 서로 다른 프로필 편집은 충돌로 표시한다',()=>{
 const profile={grade:'중3',level:'기본',targetType:'high',schoolId:'hana',schoolName:'하나고등학교',major:'',field:'인문',year:2027}
 const base=validate({...blank(),profile}),mine=validate({...base,profile:{...profile,level:'심화'}})
 const remote=validate({...base,exams:[exam('x')]})
 const merged=mergeChanges(base,mine,remote)
 assert.equal(merged.profile.level,'심화')
 assert.equal(merged.exams.length,1)
 assert.throws(()=>mergeChanges(base,mine,validate({...base,profile:{...profile,level:'기초'}})),/학습 목표/)
})
