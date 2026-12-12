import { emptyState, saveRoster, addExam, correctExamScores, previewScores, addGoal, reviewGoal, restoreState } from './model.mjs';
import { loadClassroom, saveClassroom } from './storage.mjs';
import { sections, icon, esc, action, homeView, rosterView, examsView, examResultsView, newExamView, counselView, backupView, printView, previewView, datestring } from './views.mjs';

const shell = document.querySelector('#shell');
const workspace = document.querySelector('#workspace');
const navigation = document.querySelector('#nav');
const printArea = document.querySelector('#print-area');
const notice = document.querySelector('#notice');
const pageViews = {home:homeView, roster:rosterView, exams:examsView, counsel:counselView, backup:backupView};

let saved = {state:emptyState(), revision:0};
let example = null;
let page = 'home';
let studentId = '';
let editingExam = null;
let creatingExam = false;
let validatedExam = null;
let restoreCandidate = null;
let fileRequest = 0;
let busy = false;
let storageIssue = '';
let noticeTimer;

const state = () => example ?? saved.state;

function relativeDate(offset) {
  const date = new Date();
  date.setDate(date.getDate()+offset);
  return datestring(date);
}

function makeExample() {
  let data = saveRoster(emptyState(),'001\t김하늘\n002\t이로운\n003\t한여름\n004\t박시온');
  const meta = {source:'학원 시험',subject:'수학',max:10};
  data = addExam(data, {...meta,title:'일차함수 단원평가',date:relativeDate(-18)},'001\t4\n002\t8\n003\t6\n004\t결시');
  data = addGoal(data,{studentId:'001',examId:data.exams[0].id,action:'함수 그래프를 그리고 기울기의 부호를 확인하기',dueDate:relativeDate(2)});
  data = addExam(data,{...meta,title:'일차함수 재시험',date:relativeDate(-1)},'001\t7\n002\t9\n003\t8\n004\t6');
  return data;
}

function announce(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(()=>{notice.textContent='';},4500);
}

function feedback(element, messages, error=true) {
  if (!element) {
    announce(messages.join(' '));
    return;
  }
  const lines = messages.flatMap(message=>String(message).split('\n'));
  element.innerHTML = `<div class="alert ${error?'error':''}" role="${error?'alert':'status'}">${lines.map(line=>`<p>${esc(line)}</p>`).join('')}</div>`;
}

function storageNotice() {
  if (!storageIssue || example) return '';
  return `<div id="storage-warning" class="alert error" role="alert"><p>${esc(storageIssue)}</p>${action('reload','최신 기록 불러오기','text')}</div>`;
}

function showStorageIssue(message) {
  storageIssue = message;
  document.querySelector('#storage-warning')?.remove();
  workspace.insertAdjacentHTML('afterbegin',storageNotice());
}

function selectPage(next, {form=false, edit=null, focus=true}={}) {
  page = next;
  creatingExam = form;
  editingExam = edit;
  validatedExam = null;
  restoreCandidate = null;
  fileRequest++;
  render();
  if (focus) {
    document.querySelector('#content').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}

function examRoster() {
  if (!editingExam) return state().roster;
  const ids = new Set(editingExam.results.map(result=>result.studentId));
  return state().roster.filter(student=>ids.has(student.id));
}

function render() {
  const data = state();
  if (!data.roster.some(s=>s.id===studentId)) studentId=data.roster[0]?.id ?? '';
  const label = creatingExam ? (editingExam ? '점수 수정' : '시험 등록') : sections[page];
  document.querySelector('#crumb').textContent = label;
  document.title = label+' · Hoon 클래스룸';
  navigation.innerHTML = Object.entries(sections).map(([key,name])=>`<button type="button" data-page="${key}" ${key===page?'aria-current="page"':''}>${icon(key)}${name}</button>`).join('');
  const ribbon = example ? `<div class="sample-bar"><span><strong>가상 예시 반</strong> · 변경사항은 예시를 닫으면 사라집니다.</span>${action('sample-close','내 반으로','text')}</div>` : '';
  let view;
  if (creatingExam) {
    view = newExamView({...data,roster:examRoster()},editingExam);
  } else if (page==='counsel') {
    view = counselView(data,studentId);
  } else {
    view = pageViews[page](data,Boolean(example));
  }
  workspace.innerHTML = storageNotice()+ribbon+view;
  printArea.innerHTML = page==='counsel' ? printView(data,studentId,Boolean(example)) : '';
  if (editingExam) {
    const editor=document.querySelector('#exam-form');
    for (const field of ['title','date','source','subject','max']) {
      editor.elements[field].value=editingExam[field];
      editor.elements[field].disabled=true;
    }
    const scores=new Map(editingExam.results.map(r=>[r.studentId,r.score]));
    for (const input of editor.querySelectorAll('[data-score-id]')) {
      input.value=scores.get(input.dataset.scoreId) ?? '결시';
      syncAbsent(input);
    }
    updateEntryCount(editor);
    editor.querySelector('[data-action=exam-save]').textContent='수정 저장';
  }
}

async function commit(next, after, message) {
  if (busy) return;
  busy=true;
  shell.inert=true;
  try {
    if (example) example=next;
    else {
      const revision=await saveClassroom(next,saved.revision);
      saved={state:next,revision};
      storageIssue='';
    }
    shell.inert=false;
    after();
    announce(message);
  } catch (error) {
    shell.inert=false;
    showStorageIssue(error.message);
    document.querySelector('#storage-warning button')?.focus();
  } finally {
    shell.inert=false;
    busy=false;
  }
}

function examData(form) {
  const direct=form.querySelector('[data-mode=direct]').getAttribute('aria-pressed')==='true';
  const scores=direct ? [...form.querySelectorAll('[data-score-id]')].map(input=>({studentId:input.dataset.scoreId,value:input.value})) : form.elements.paste.value;
  const meta=Object.fromEntries(['title','date','source','subject','max'].map(key=>[key,form.elements[key].value]));
  return {scores,meta};
}

function clearPreview(form) {
  validatedExam=null;
  form.querySelector('[data-action=exam-save]').disabled=true;
  form.querySelector('#preview-area').replaceChildren();
  form.querySelector('.form-feedback').replaceChildren();
}

function syncAbsent(input) {
  input.parentElement.querySelector('[data-absent]').setAttribute('aria-pressed',String(input.value.trim()==='결시'));
}

function updateEntryCount(form) {
  const inputs=form.querySelectorAll('[data-score-id]');
  const filled=Array.from(inputs).filter(input=>input.value.trim()).length;
  form.querySelector('#entered-count').textContent=`작성 ${filled} / ${inputs.length}`;
}

function clearFieldError(input) {
  input.removeAttribute('aria-invalid');
  input.removeAttribute('aria-describedby');
  input.closest('td').querySelector('.score-error').hidden=true;
}

function showScoreErrors(form,result,pasted) {
  const box=form.querySelector('.form-feedback');
  if (pasted) {
    feedback(box,result.errors);
    const textarea=form.elements.paste;
    const first=result.issues[0]?.line;
    const lines=textarea.value.split('\n');
    const offset=first ? lines.slice(0,first-1).reduce((n,line)=>n+line.length+1,0) : textarea.value.length;
    textarea.focus();
    textarea.setSelectionRange(offset,offset+(first ? lines[first-1].length : 0));
    return;
  }
  const inputs=form.querySelectorAll('[data-score-id]');
  let firstInput;
  for (const issue of result.issues) {
    const input=inputs[issue.line-1];
    if (!input || input.dataset.scoreId!==issue.studentId) continue;
    const help=input.closest('td').querySelector('.score-error');
    help.textContent=issue.message;
    help.hidden=false;
    input.setAttribute('aria-invalid','true');
    input.setAttribute('aria-describedby',help.id);
    firstInput ??= input;
  }
  feedback(box, firstInput ? [`점수 ${result.issues.length}건을 수정한 뒤 다시 검산하세요.`] : result.errors);
  firstInput?.focus();
  firstInput?.select();
}

function previewExam(form) {
  clearPreview(form);
  for (const input of form.querySelectorAll('[aria-invalid=true]')) clearFieldError(input);
  const {scores,meta}=examData(form);
  const roster=examRoster();
  const result=previewScores(roster,scores,meta.max);
  if (result.errors.length) {
    showScoreErrors(form,result,typeof scores==='string');
    return;
  }
  validatedExam=editingExam ? correctExamScores(state(),editingExam.id,scores) : addExam(state(),meta,scores);
  form.querySelector('#preview-area').innerHTML=previewView(result.rows,roster,meta.max);
  form.querySelector('[data-action=exam-save]').disabled=false;
}

async function exportBackup() {
  if (!example) {
    try {
      const latest=await loadClassroom();
      const changed=latest.revision!==saved.revision || Boolean(storageIssue);
      saved=latest;
      storageIssue='';
      if (changed && page==='backup' && !example) {
        selectPage('backup',{focus:false});
        document.querySelector('[data-action=export]').focus({preventScroll:true});
      }
    } catch (error) {
      showStorageIssue(error.message);
      return;
    }
  }
  const blob=new Blob([JSON.stringify(state(),null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=`hoon-${example?'example':'classroom'}-${datestring()}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

async function readBackup(input) {
  const request=++fileRequest;
  restoreCandidate=null;
  const preview=document.querySelector('#restore-preview');
  preview.replaceChildren();
  const file=input.files[0];
  if (!file) return;
  try {
    const parsed=restoreState(await file.text());
    if (request!==fileRequest) return;
    restoreCandidate=parsed;
    preview.innerHTML=`<div class="alert"><strong>복원할 파일 · ${esc(file.name)}</strong><p>학생 ${parsed.roster.length}명 · 시험 ${parsed.exams.length}회 · 목표 ${parsed.goals.length}건</p><p>현재 ${example?'예시 반':'반'}의 기록을 이 파일로 교체합니다.</p>${action('restore-confirm','현재 기록 교체하고 복원')}</div>`;
  } catch (error) {
    if (request===fileRequest) feedback(preview,[error.message]);
  }
}

async function reloadRecords() {
  if (busy) return;
  busy=true;
  shell.inert=true;
  try {
    saved=await loadClassroom();
    storageIssue='';
    shell.inert=false;
    selectPage('home');
    announce('최신 반 기록을 불러왔습니다.');
  } catch (error) {
    shell.inert=false;
    showStorageIssue(error.message);
    document.querySelector('#storage-warning button')?.focus();
  } finally {
    busy=false;
    shell.inert=false;
  }
}

document.addEventListener('toggle',event=>{
  const detail=event.target;
  if (!detail.matches?.('.exam-detail')) return;
  const container=detail.querySelector('.exam-results');
  const exam=state().exams.find(item=>item.id===detail.dataset.exam);
  container.innerHTML=detail.open && exam ? examResultsView(exam,state().roster) : '';
},true);

document.addEventListener('keydown',event=>{
  const input=event.target;
  if (event.key!=='Enter' || event.isComposing || !input.matches('[data-score-id]')) return;
  event.preventDefault();
  const row=input.closest('tr');
  const next=event.shiftKey ? row.previousElementSibling : row.nextElementSibling;
  const target=next?.querySelector('[data-score-id]') ?? (event.shiftKey ? input : input.form.querySelector('[type=submit]'));
  target.focus();
  target.select?.();
});

document.addEventListener('click',async event=>{
  const button=event.target.closest('button');
  if (!button || busy) return;
  if (button.dataset.page) {
    selectPage(button.dataset.page);
    return;
  }
  if (button.hasAttribute('data-student')) {
    studentId=button.dataset.student;
    selectPage('counsel');
    return;
  }
  if (button.hasAttribute('data-edit-exam')) {
    const exam=state().exams.find(item=>item.id===button.dataset.editExam);
    selectPage('exams',{form:true,edit:exam});
    return;
  }
  if (button.hasAttribute('data-absent')) {
    const input=button.parentElement.querySelector('[data-score-id]');
    if (input.value.trim()==='결시') {
      input.value=input.dataset.previousScore ?? '';
      delete input.dataset.previousScore;
    } else {
      input.dataset.previousScore=input.value;
      input.value='결시';
    }
    input.dispatchEvent(new Event('input',{bubbles:true}));
    return;
  }
  if (button.dataset.mode) {
    const form=button.form;
    for (const tab of form.querySelectorAll('[data-mode]')) tab.setAttribute('aria-pressed',String(tab===button));
    form.querySelector('#direct-panel').hidden=button.dataset.mode!=='direct';
    form.querySelector('#paste-panel').hidden=button.dataset.mode!=='paste';
    clearPreview(form);
    return;
  }
  switch (button.dataset.action) {
    case 'sample-open': example=makeExample(); selectPage('home'); break;
    case 'sample-close': example=null; selectPage('home'); break;
    case 'roster-open': selectPage('roster'); break;
    case 'exams-open': selectPage('exams'); break;
    case 'counsel-open': selectPage('counsel'); break;
    case 'exam-new': selectPage('exams',{form:true}); break;
    case 'exam-save':
      if (validatedExam) await commit(validatedExam,()=>selectPage('exams'),editingExam?'수정한 점수를 저장했습니다.':'시험을 저장했습니다.');
      break;
    case 'print': window.print(); break;
    case 'export': await exportBackup(); break;
    case 'restore-confirm':
      if (restoreCandidate) await commit(restoreCandidate,()=>selectPage('backup'),'백업 파일에서 기록을 복원했습니다.');
      break;
    case 'reload': await reloadRecords(); break;
  }
});

document.addEventListener('input',event=>{
  const input=event.target;
  if (input.id==='student-search') {
    const query=input.value.trim().toLocaleLowerCase();
    const results=document.querySelector('#student-matches');
    if (!query) { results.replaceChildren(); return; }
    const matches=state().roster.filter(s=>[s.name,s.id].some(value=>value.toLocaleLowerCase().includes(query)));
    const buttons=matches.slice(0,8).map(s=>`<button class="button" type="button" data-student="${esc(s.id)}">${esc(s.name)} · ${esc(s.id)}</button>`).join('');
    results.innerHTML=`<p class="hint">검색 결과 ${matches.length}명${matches.length>8?' · 이름이나 번호를 더 입력하면 범위를 좁힐 수 있어요.':''}</p><div class="buttons">${buttons}</div>`;
    return;
  }
  if (input.form?.id!=='exam-form') return;
  if (input.matches('[data-score-id]')) {
    syncAbsent(input);
    clearFieldError(input);
    updateEntryCount(input.form);
  }
  clearPreview(input.form);
});
document.addEventListener('change',async event=>{
  if (event.target.form?.id==='exam-form') clearPreview(event.target.form);
  if (event.target.id==='student-select') {
    studentId=event.target.value;
    render();
    document.querySelector('#student-select').focus();
  } else if (event.target.id==='restore-file') await readBackup(event.target);
});
document.addEventListener('submit',async event=>{
  event.preventDefault();
  if (busy) return;
  const form=event.target;
  const fields=Object.fromEntries(new FormData(form));
  try {
    if (form.id==='exam-form') {
      previewExam(form);
    } else if (form.id==='roster-form') {
      const next=saveRoster(state(),fields.roster);
      await commit(next,()=>selectPage('roster'),'반 명단을 저장했습니다.');
    } else if (form.id==='goal-form') {
      const next=addGoal(state(),{...fields,studentId});
      await commit(next,()=>selectPage('counsel'),'상담 목표를 저장했습니다.');
    } else if (form.matches('.review-form')) {
      const next=reviewGoal(state(),form.dataset.goalId,fields.examId,form.elements.comparable.checked);
      await commit(next,()=>selectPage('counsel'),'점검 결과를 저장했습니다.');
    }
  } catch (error) {
    feedback(form.querySelector('.form-feedback'),[error.message]);
  }
});

document.querySelector('#today').textContent=new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'short'}).format(new Date());
try {
  saved=await loadClassroom();
} catch (error) {
  storageIssue=error.message;
}
selectPage('home',{focus:false});
