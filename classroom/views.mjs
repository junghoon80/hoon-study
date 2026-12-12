import { comparableExams, SOURCE_VALUES } from './model.mjs';

const paths = {
  home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
  roster: '<circle cx="9" cy="8" r="3"/><path d="M2 20v-2c0-3 3-5 7-5s7 2 7 5v2M16 5a3 3 0 0 1 0 6m2 3c3 1 4 3 4 6"/>',
  exams: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6m-6 4h4"/>',
  counsel: '<path d="M3 5h18v12H10l-5 4v-4H3z"/><path d="M7 9h10M7 13h6"/>',
  backup: '<path d="M4 13v7h16v-7M12 15V3m-4 4 4-4 4 4"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>'
};
export const sections = {home:'반 현황', roster:'반 명단', exams:'시험 기록', counsel:'학생 상담', backup:'백업·복원'};

export function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths[name] || ''}</svg>`;
}
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
}
export function action(name, label, type='', graphic='') {
  return `<button type="button" class="button ${type}" data-action="${name}">${graphic ? icon(graphic) : ''}${esc(label)}</button>`;
}
export function pageHead(title, description, controls='') {
  return `<div class="page-head"><div><h1>${esc(title)}</h1>${description ? `<p>${esc(description)}</p>` : ''}</div>${controls}</div>`;
}
export function datestring(date=new Date()) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function table(headers, body) {
  return `<div class="table-wrap"><table><thead><tr>${headers.map(label=>`<th scope="col">${esc(label)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
}
function empty(message) {
  return `<p class="empty">${esc(message)}</p>`;
}
export function recentExams(state) {
  return [...state.exams].reverse().sort((a,b)=>b.date.localeCompare(a.date));
}
export function getScore(exam, studentId) {
  return exam?.results.find(result=>result.studentId === studentId)?.score;
}
function scoreLabel(value, max) {
  if (value === undefined) return '미등록';
  return value === null ? '결시' : `${value} / ${max}`;
}
function selectOptions(exams, studentId) {
  return exams.map(exam=>`<option value="${esc(exam.id)}">${esc(exam.date)} · ${esc(exam.subject)} · ${esc(exam.title)} (${esc(scoreLabel(getScore(exam,studentId),exam.max))})</option>`).join('');
}
function dueGoals(state) {
  return state.goals.filter(g=>!g.reviewExamId).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
}
function examRow(exam) {
  return `<div class="item"><div><h3>${esc(exam.title)}</h3><div class="sub">${esc(exam.subject)} · ${esc(exam.date)}</div></div><span class="chip">${esc(exam.source)}</span></div>`;
}
export function homeView(state, sample) {
  const open = dueGoals(state);
  let title = '우리 반 명단을 등록하세요';
  let detail = '원생번호와 이름을 등록하면 시험 점수를 입력하고 학생별 상담표를 만들 수 있어요.';
  let primary = action('roster-open','명단 등록','lime','plus');
  if (state.roster.length) {
    title = state.exams.length ? '학생별 상담을 준비하세요' : '첫 시험을 기록하세요';
    detail = state.exams.length ? '시험 결과에서 상담의 근거를 찾고, 보완할 한 가지와 다시 확인할 날짜를 정해 보세요.' : '과목과 만점을 정한 뒤 학생별 점수를 입력하거나 엑셀에서 붙여넣으세요.';
    primary = state.exams.length ? action('counsel-open','학생 상담 열기','lime','arrow') : action('exam-new','시험 등록','lime','plus');
  }
  if (open.length) {
    const next = open[0];
    const student = state.roster.find(s => s.id === next.studentId);
    title = student.name + ' 학생의 다음 상담';
    detail = next.dueDate + ' 점검 · ' + next.action;
    primary = `<button class="button lime" type="button" data-student="${esc(next.studentId)}">${icon('arrow')}상담표 열기</button>`;
  }
  const metrics = [['등록 학생',state.roster.length,'명','roster'],['기록한 시험',state.exams.length,'회','exams'],['점검할 목표',open.length,'건','counsel']];
  const nextGoals = open.slice(0,3).map(goal=>{
    const student=state.roster.find(s=>s.id === goal.studentId);
    return `<div class="item"><div><h3>${esc(student?.name)} · ${esc(goal.action)}</h3><div class="sub">점검 예정 ${esc(goal.dueDate)}</div></div><button class="button text" type="button" data-student="${esc(goal.studentId)}" aria-label="${esc(student?.name)} 상담 열기">열기</button></div>`;
  }).join('');
  return pageHead('반 현황','')
    + `<section class="hero"><div class="hero-copy"><h2>${esc(title)}</h2><p>${esc(detail)}</p><div class="buttons">${primary}${sample ? '' : action('sample-open','예시 반 체험','ghost')}</div></div><div class="paper-art" aria-hidden="true"><i class="paper-tab"></i></div></section>
    <section class="metrics" aria-label="반 요약">${metrics.map(([label,n,unit,graphic])=>`<div class="metric"><div class="row"><span>${label}</span>${icon(graphic)}</div><b>${n}</b><small>${unit}</small></div>`).join('')}</section>
    <div class="two-col"><section class="panel"><div class="heading-row"><h2>최근 시험</h2>${action('exams-open','전체 보기','text')}</div>${state.exams.length ? '<div class="item-list">'+recentExams(state).slice(0,3).map(examRow).join('')+'</div>' : empty('첫 시험을 등록하면 시험명과 시행일이 여기에 표시됩니다.')}</section>
    <section class="panel"><div class="heading-row"><h2>다음 상담</h2>${action('counsel-open','상담 열기','text')}</div>${nextGoals || empty('학생 상담에서 점검할 날짜를 정하면 이곳에 모입니다.')}</section></div>`;
}
export function rosterView(state) {
  const rosterText = state.roster.map(s=>s.id+'\t'+s.name).join('\n');
  return pageHead('반 명단','원생번호를 기준으로 시험과 상담 기록을 연결합니다.')
  + `<div class="two-col"><section class="panel"><h2>명단 입력</h2><form id="roster-form"><div class="form-section"><label>원생번호와 이름<textarea name="roster" rows="8" required placeholder="001&#9;김하늘&#10;002&#9;박바다">${esc(rosterText)}</textarea></label><p class="hint">한 줄에 한 학생씩 입력하세요. 번호와 이름은 탭 또는 쉼표로 구분합니다. 엑셀 두 열도 붙여넣을 수 있어요.</p></div><div class="form-feedback"></div><button class="button primary">명단 저장</button></form></section>
    <section class="panel"><div class="heading-row"><h2>등록한 학생</h2><span class="chip">${state.roster.length}명</span></div>${!state.roster.length ? empty('등록한 학생이 없습니다.') : '<div class="item-list">'+table(['원생번호','이름'],state.roster.map(s=>`<tr><td>${esc(s.id)}</td><td>${esc(s.name)}</td></tr>`).join(''))+'</div>'}</section></div>`;
}
export function examsView(state) {
  const exams = recentExams(state);
  const summaries = exams.map(exam => `<details class="exam-detail" data-exam="${esc(exam.id)}">
    <summary><span><strong>${esc(exam.title)}</strong><span class="sub">${esc(exam.date)} · ${esc(exam.subject)} · ${esc(exam.source)}</span></span></summary>
    <div class="exam-results"></div></details>`).join('');
  return pageHead('시험 기록','시험을 열어 학생별 점수를 확인하거나 수정하세요.',action('exam-new','시험 등록','primary','plus'))
    + `<section class="panel"><div class="heading-row"><h2>시험 목록</h2><span class="chip">${exams.length}회</span></div>${summaries || empty('아직 기록한 시험이 없습니다.')}</section>`;
}
export function examResultsView(exam,roster) {
  const names = new Map(roster.map(student=>[student.id,student.name]));
  const rows = exam.results.map(r=>`<tr><td>${esc(r.studentId)}</td><td>${esc(names.get(r.studentId))}</td><td>${esc(scoreLabel(r.score,exam.max))}</td></tr>`).join('');
  return `<div class="heading-row"><p class="hint">만점 ${esc(exam.max)}점</p><button type="button" class="button edit-scores" data-edit-exam="${esc(exam.id)}">점수 수정</button></div>${table(['원생번호','학생','점수'],rows)}`;
}
export function newExamView(state, editing) {
  if (!state.roster.length) return pageHead('시험 등록','')+`<section class="panel"><h2>먼저 반 명단을 등록하세요</h2><p class="hint">원생번호가 있어야 점수를 학생에게 연결할 수 있어요.</p>${action('roster-open','명단 등록','primary')}</section>`;
  const scoreRows = state.roster.map((student,index)=>`<tr>
    <td>${esc(student.id)}</td><td>${esc(student.name)}</td><td><div class="score-cell">
    <input type="text" inputmode="decimal" enterkeyhint="next" data-score-id="${esc(student.id)}" aria-label="${esc(student.name)} (${esc(student.id)}) 점수" autocomplete="off">
    <button type="button" class="absent" data-absent aria-pressed="false" aria-label="${esc(student.name)} (${esc(student.id)}) 결시">결시</button></div>
    <small id="score-error-${index}" class="score-error" hidden></small></td></tr>`).join('');
  return pageHead(editing ? '점수 수정' : '시험 등록',editing ? '수정할 점수를 입력하고 원본과 대조한 뒤 저장하세요.' : '시험 정보를 입력하고 점수를 검산한 뒤 저장하세요.',action('exams-open','목록으로'))
  + `<form id="exam-form" class="panel"><h2>시험 정보</h2><div class="form-grid"><label class="wide">시험명<input name="title" required placeholder="예) 2학기 함수 단원평가"></label><label>시행일<input type="date" name="date" value="${datestring()}" required></label><label>시험 구분<select name="source">${SOURCE_VALUES.map(v=>`<option>${esc(v)}</option>`).join('')}</select></label><label>과목<input name="subject" required placeholder="예) 수학"></label><label>만점<input type="number" min="0.01" step="any" name="max" required value="100"></label></div>
    <div class="form-section"><h2>학생별 점수</h2><div class="segmented" aria-label="점수 입력 방식"><button type="button" data-mode="direct" aria-pressed="true">직접 입력</button><button type="button" data-mode="paste" aria-pressed="false">엑셀 붙여넣기</button></div>
    <div id="direct-panel"><div class="entry-hint"><p class="hint">점수 입력 후 Enter를 누르면 다음 학생으로 이동합니다. 결시는 버튼으로 표시하세요.</p><span id="entered-count" class="chip">작성 0 / ${state.roster.length}</span></div>${table(['원생번호','이름','점수'],scoreRows)}</div>
    <div id="paste-panel" hidden><label>원생번호와 점수<textarea name="paste" rows="6" placeholder="001&#9;82&#10;002&#9;결시"></textarea></label><p class="hint">엑셀에서 원생번호와 점수 두 열을 복사하세요. 수식은 계산된 값으로 바꿔 입력하세요.</p></div></div>
    <div class="form-feedback" aria-live="polite"></div><div id="preview-area" aria-live="polite"></div><div class="buttons"><button class="button primary" type="submit">입력값 검산</button><button class="button" type="button" data-action="exam-save" disabled>시험 저장</button></div></form>`;
}

export function previewView(rows, roster, max) {
  const names = new Map(roster.map(student=>[student.id,student.name]));
  const absent = rows.filter(r=>r.score === null).length;
  return `<section class="panel preview"><h3>검산 결과 · 응시 ${rows.length-absent}명 / 결시 ${absent}명</h3><p class="hint">이름과 점수를 원본과 대조하고 시험을 저장하세요.</p>${table(['원생번호','이름','점수'],rows.map(r=>`<tr><td>${esc(r.studentId)}</td><td>${esc(names.get(r.studentId))}</td><td>${esc(scoreLabel(r.score,max))}</td></tr>`).join(''))}</section>`;
}
function studentHistory(state, studentId) {
  const exams = recentExams(state).filter(e=>getScore(e,studentId) !== undefined);
  return exams.length ? table(['시행일','구분·과목','시험명','점수 / 만점'],exams.map(e=>`<tr><td>${esc(e.date)}</td><td>${esc(e.source)} · ${esc(e.subject)}</td><td>${esc(e.title)}</td><td>${esc(scoreLabel(getScore(e,studentId),e.max))}</td></tr>`).join('')) : empty('이 학생에게 연결된 시험이 없습니다.');
}
function studentGoals(state, studentId, printable=false) {
  const goals = state.goals.filter(g=>g.studentId===studentId).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  if (!goals.length) return empty('아직 등록한 상담 목표가 없습니다.');
  return goals.map(goal=>{
    const base=state.exams.find(e=>e.id===goal.examId);
    const later=state.exams.find(e=>e.id===goal.reviewExamId);
    const curr=getScore(base,studentId);
    let review='';
    if (later) {
      const score=getScore(later,studentId);
      const change=Number((score-curr).toFixed(8));
      review=`<p><strong>점검 결과</strong> · ${esc(later.date)} ${esc(later.title)} · ${esc(scoreLabel(score,later.max))}점 (기준 대비 ${change>0?'+':''}${change}점)</p>`;
    } else if (!printable) {
      const options=comparableExams(state,goal);
      review=options.length ? `<form class="review-form" data-goal-id="${esc(goal.id)}"><label>점검할 시험<select name="examId" required>${selectOptions(options,studentId)}</select></label><label class="check"><input name="comparable" type="checkbox" required>두 시험의 범위와 난이도가 비슷함을 확인했습니다.</label><div class="form-feedback"></div><button class="button">점검 결과 저장</button></form>` : '<p class="hint">같은 구분·과목·만점의 후속 시험 점수가 등록되면 점검할 수 있어요.</p>';
    }
    return `<article class="goal"><span class="chip">${later?'점검 완료':'점검 예정'}</span><h3 class="goal-title">${esc(goal.action)}</h3><p class="sub">근거 시험 · ${esc(base.date)} ${esc(base.title)} (${esc(base.source)} · ${esc(base.subject)} · ${esc(scoreLabel(curr,base.max))}점)</p><p>다시 확인할 날짜 · ${esc(goal.dueDate)}</p>${review}</article>`;
  }).join('');
}
export function counselView(state,studentId) {
  const student=state.roster.find(s=>s.id===studentId);
  const header=pageHead('학생 상담','한 학생의 시험 이력과 상담 목표를 함께 확인하세요.',student ? action('print','인쇄 / PDF') : '');
  if (!student) return header+`<section class="panel"><h2>상담할 학생이 없습니다</h2><p class="hint">반 명단을 등록한 뒤 학생을 선택하세요.</p>${action('roster-open','명단 등록','primary')}</section>`;
  const graded=recentExams(state).filter(e=>Number.isFinite(getScore(e,studentId)));
  const finder = state.roster.length > 8 ? `<label>학생 찾기<input id="student-search" type="search" placeholder="이름 또는 원생번호" autocomplete="off"></label><div id="student-matches" aria-live="polite"></div>` : '';
  return header+`<div class="section-stack"><section class="panel student-picker">${finder}<label>상담할 학생<select id="student-select">${state.roster.map(s=>`<option value="${esc(s.id)}" ${s.id===studentId?'selected':''}>${esc(s.name)} · ${esc(s.id)}</option>`).join('')}</select></label></section>
    <div class="two-col"><div class="section-stack"><section class="panel"><h2>${esc(student.name)} 학생의 시험 이력</h2><div class="item-list">${studentHistory(state,studentId)}</div></section><section class="panel"><h2>상담 목표와 점검</h2>${studentGoals(state,studentId)}</section></div>
    <section class="panel"><h2>목표 추가</h2>${graded.length ? `<form id="goal-form" class="stack-form"><label>근거 시험<select name="examId">${selectOptions(graded,studentId)}</select></label><label>보완할 한 가지<textarea name="action" rows="3" required placeholder="예) 틀린 함수 문제 세 개를 그래프로 다시 풀기"></textarea></label><label>다시 확인할 날짜<input type="date" name="dueDate" required></label><div class="form-feedback"></div><button class="button primary">상담 목표 저장</button></form>` : '<p class="hint">응시한 시험 점수를 먼저 등록하세요.</p>'+action('exam-new','시험 등록')}</section></div></div>`;
}
export function printView(state,studentId,sample) {
  const student=state.roster.find(s=>s.id===studentId);
  if (!student) return '';
  return `<h1>${esc(student.name)} 학생 상담표</h1><p class="print-meta">Hoon 클래스룸 · 원생번호 ${esc(student.id)} · 출력일 ${datestring()}${sample?' · 가상 예시':''}</p><h2>시험 이력</h2>${studentHistory(state,studentId)}<h2>상담 목표와 점검</h2>${studentGoals(state,studentId,true)}`;
}
export function backupView(state) {
  return pageHead('백업·복원','브라우저를 바꾸거나 기록을 옮길 때 사용하는 JSON 파일입니다.')
  + `<div class="two-col"><section class="panel"><h2>백업 내보내기</h2><p class="hint">명단 ${state.roster.length}명, 시험 ${state.exams.length}회, 상담 목표 ${state.goals.length}건을 담습니다. 파일에는 이름과 성적이 평문으로 들어가므로 개인 보관함에 저장하세요.</p>${action('export','백업 파일 내려받기','primary')}</section>
    <section class="panel"><h2>백업 복원</h2><label class="file-label">백업 파일 선택<input id="restore-file" type="file" accept=".json,application/json"></label><p class="hint">파일을 확인한 뒤 복원을 누르면 현재 반 기록 전체가 교체됩니다.</p><div id="restore-preview" aria-live="polite"></div></section></div>`;
}
