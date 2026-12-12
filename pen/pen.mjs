import { recognizeLines } from './recognition.mjs'
import { checkSteps } from './math.mjs'
import { WIDTH, HEIGHT, MAX_POINTS, MAX_STROKES, MAX_LINES, MAX_FILE_BYTES, newProblem, exportFile, importFile, listProblems, loadProblem, saveProblem, deleteProblem, undoDelete } from './notebook.mjs'

const el = id => document.getElementById(id)
const create = (type, text) => Object.assign(document.createElement(type), { textContent: text })
const canvas = el('ink'), ctx = canvas.getContext('2d')
let draft = newProblem(), id = '', revision = 0, dirty = false, part = 'original'
let active = null, candidates = [], busy = false, totalPoints = 0
let tool = 'pen', lastDeleted = null
const edits = { original: null, revised: null }
const emptyHistory = () => ({ undo: [], redo: [] })
const layer = () => draft[part]
const say = text => { el('message').textContent = text }
const status = () => {
  el('saved-state').textContent = dirty ? '저장 전' : (id ? '기기에 저장됨' : '새 풀이')
  el('delete-problem').hidden = !id
}
function changed() { dirty = true; status(); say('') }
function leave() { return !dirty || window.confirm('저장하지 않은 변경이 있습니다. 이 풀이를 닫을까요?') }
window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = true } })

async function run(operation) {
  if (busy) return
  busy = true
  document.querySelector('main').inert = true
  try { await operation() } catch (error) {
    if (error.name === 'QuotaExceededError') say('브라우저 저장 공간이 부족합니다. 문제 파일을 내보내서 풀이를 보관하세요.')
    else say(error.message || '요청을 마치지 못했습니다. 다시 시도하세요.')
  } finally { document.querySelector('main').inert = false; busy = false }
}
async function refreshLibrary() {
  const items = await listProblems()
  const library = el('library')
  library.replaceChildren(new Option(location.hash === '#example' ? '예제 풀이' : '새 풀이', ''))
  for (const item of items) library.add(new Option(item.title || '이름 없는 문제', item.id))
  library.value = id
}
function updateLink() {
  const url = new URL(location.href)
  url.hash = id ? new URLSearchParams({problem: id}).toString() : ''
  history.replaceState(null, '', url)
}
function openDraft(record, isImported = false) {
  draft = record?.problem || newProblem(); id = record?.id || ''; revision = record?.revision || 0
  edits.original = emptyHistory(); edits.revised = emptyHistory(); tool = 'pen'
  el('setup').open = !record || !draft.base
  part = 'original'; dirty = isImported; candidates = []; active = null; el('library').value = id
  updateLink()
  el('library').options[0].text = isImported ? '불러온 풀이' : '새 풀이'
  el('title').value = draft.title; el('base').value = draft.base
  updateReference(); updatePhoto(); status(); renderLayer(); say(isImported ? '문제 파일을 열었습니다. 이 기기에 저장할 수 있어요.' : '')
}
function updateReference() {
  el('problem-name').textContent = draft.title.trim() || '문제 원문'
  el('reference').textContent = draft.base
  el('reference').parentElement.hidden = !draft.base.trim()
}
function updatePhoto() {
  const photo = el('photo')
  if (draft.photo) photo.src = draft.photo
  else photo.removeAttribute('src')
  photo.hidden = !draft.photo; el('photo-empty').hidden = !!draft.photo
  el('expand-photo').hidden = el('quick-photo').hidden = el('photo-button').hidden = !draft.photo
}
for (const field of ['title','base']) {
  el(field).addEventListener('input', event => {
    draft[field] = event.target.value; changed(); updateReference()
    if (field === 'base') {
      draft.original.checked = false; draft.revised.checked = false; resetCheck()
    }
  })
}
let photoTrigger = null
function openPhoto(event) {
  if (!draft.photo) return
  photoTrigger = event.currentTarget
  el('zoom-image').src = draft.photo; el('zoom-image').classList.remove('actual-size')
  el('zoom-toggle').setAttribute('aria-pressed', 'false')
  el('zoom-title').textContent = draft.title || '문제 원문'; el('zoom-base').textContent = draft.base
  el('photo-dialog').showModal()
}
el('expand-photo').onclick = el('quick-photo').onclick = el('photo-button').onclick = openPhoto
el('close-photo').onclick = () => { el('photo-dialog').close(); photoTrigger?.focus({preventScroll:true}) }
el('photo-dialog').onclose = () => { photoTrigger?.focus({preventScroll:true}); photoTrigger = null }
el('zoom-toggle').onclick = () => el('zoom-toggle').setAttribute('aria-pressed', String(el('zoom-image').classList.toggle('actual-size')))
el('delete-problem').onclick = () => run(async () => {
  if (!id || !window.confirm(`‘${draft.title || '이름 없는 문제'}’의 저장 기록을 삭제할까요?`)) return
  const stored = await deleteProblem(id, revision)
  lastDeleted = { stored, pending: dirty ? draft : null }
  openDraft(null); el('recovery').hidden = false; await refreshLibrary()
})
el('restore-deleted').onclick = () => run(async () => {
  if (!lastDeleted || !leave()) return
  const record = await undoDelete(lastDeleted.stored), pending = lastDeleted.pending
  lastDeleted = null; el('recovery').hidden = true; await refreshLibrary()
  openDraft(record)
  if (pending) { openDraft({ ...record, problem: pending },true) }
  say('삭제한 문제를 되돌렸습니다.')
})
el('new').onclick = () => { if (leave()) openDraft(null) }
el('library').onchange = event => {
  const next = event.target.value
  event.target.value = id
  if (!leave()) return
  run(async () => openDraft(next ? await loadProblem(next) : null))
}
function hasContent() {
  return draft.title.trim() || draft.base.trim() || draft.photo || [draft.original,draft.revised].some(l => l.strokes.length || l.lines.some(line => line.trim()))
}
el('save').onclick = () => run(async () => {
  if (!hasContent()) throw new Error('문제 사진, 식 또는 풀이를 먼저 추가하세요.')
  const record = await saveProblem(id || crypto.randomUUID(), revision, draft)
  id = record.id; revision = record.revision; dirty = false; updateLink(); status()
  await refreshLibrary(); say('현재 브라우저의 오답 노트에 저장했습니다.')
})
async function choosePhoto(input) {
  const file = input.files[0]; input.value = ''
  if (!file) return
  await run(async () => {
    if (file.size > 30 * 1024 * 1024) throw new Error('30MB 이하 사진을 선택하세요.')
    const url = URL.createObjectURL(file)
    try {
      const img = new Image(); img.src = url
      try { await img.decode() } catch { throw new Error('이 사진을 열 수 없습니다. JPG 또는 PNG로 저장해 다시 선택하세요.') }
      const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight))
      const scaled = document.createElement('canvas')
      scaled.width = Math.max(1, Math.round(img.naturalWidth * scale)); scaled.height = Math.max(1, Math.round(img.naturalHeight * scale))
      const brush = scaled.getContext('2d'); brush.fillStyle = '#fff'; brush.fillRect(0,0,scaled.width,scaled.height)
      brush.drawImage(img,0,0,scaled.width,scaled.height)
      const photo = scaled.toDataURL('image/jpeg', .84)
      if (!photo.startsWith('data:image/jpeg;') || photo.length > 5 * 1024 * 1024) throw new Error('사진 영역을 한 문제로 잘라 다시 시도하세요.')
      draft.photo = photo; draft.original.checked = false; draft.revised.checked = false
      updatePhoto(); resetCheck(); changed()
    } finally { URL.revokeObjectURL(url) }
  })
}
for (const selector of ['image-file','camera-file']) el(selector).onchange = event => choosePhoto(event.target)

function dot(point) {
  ctx.fillStyle = part === 'original' ? '#2f3052' : '#275b6c'
  ctx.beginPath(); ctx.arc(point.x, point.y, 1.6, 0, Math.PI * 2); ctx.fill()
}
function segment(points) {
  if (!points.length) return
  if (points.length === 1) return dot(points[0])
  ctx.strokeStyle = part === 'original' ? '#2f3052' : '#275b6c'; ctx.lineWidth = 3.2
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(points[0].x,points[0].y)
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x,points[i].y)
  ctx.stroke()
}
function paint() {
  const scale = Math.min(2, window.devicePixelRatio || 1)
  const width = Math.max(1, Math.round(canvas.clientWidth * scale)), height = Math.round(width * HEIGHT / WIDTH)
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
  ctx.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0); ctx.clearRect(0,0,WIDTH,HEIGHT)
  ctx.strokeStyle = '#e0dce8'; ctx.lineWidth = 1
  for (let y = 58; y < HEIGHT; y += 60) { ctx.beginPath(); ctx.moveTo(0,y);ctx.lineTo(WIDTH,y);ctx.stroke() }
  for (const stroke of layer().strokes) segment(stroke.points)
}
new ResizeObserver(paint).observe(canvas)
function coords(event, rect) {
  return { x: Math.round(Math.max(0, Math.min(WIDTH, (event.clientX - rect.left) * WIDTH / rect.width))), y: Math.round(Math.max(0, Math.min(HEIGHT, (event.clientY - rect.top) * HEIGHT / rect.height))) }
}
function updateInkTools() {
  el('pen-tool').setAttribute('aria-pressed', String(tool === 'pen'))
  el('eraser').setAttribute('aria-pressed', String(tool === 'eraser'))
  el('draw-hint').textContent = tool === 'pen' ? '한 줄에 한 식씩 써 주세요.' : '지울 획을 탭하세요.'
  el('undo').disabled = !edits[part].undo.length && !layer().strokes.length
  el('redo').disabled = !edits[part].redo.length
}
function renderLayer() {
  for (const tab of document.querySelectorAll('[data-layer]')) tab.setAttribute('aria-pressed', String(tab.dataset.layer === part))
  totalPoints = layer().strokes.reduce((sum,s) => sum+s.points.length,0)
  updateInkTools(); paint(); renderLines()
}
function switchLayer(next) {
  if (active || next === part) return
  part = next; tool = 'pen'; candidates = []; say(''); renderLayer()
}
for (const tab of document.querySelectorAll('[data-layer]')) tab.onclick = () => switchLayer(tab.dataset.layer)
el('pen-tool').onclick = () => { tool = 'pen'; updateInkTools() }
el('eraser').onclick = () => { tool = 'eraser'; updateInkTools() }
function storeEdit(change) {
  const history = edits[part]
  history.redo.length = 0; history.undo.push(change)
  if (history.undo.length > 100) history.undo.shift()
}
function inkChanged() {
  layer().checked = false; changed(); resetCheck()
  // Do not replace the transcription inputs on every pointerdown.
  if (candidates.length) { candidates = []; renderLines() }
  updateInkTools()
}
function nearestStroke(point, radius) {
  let selected = -1, minimum = radius * radius
  for (const [index, stroke] of layer().strokes.entries()) {
    let from = stroke.points[0]
    for (const to of stroke.points) {
      const dx = to.x - from.x, dy = to.y - from.y, length = dx * dx + dy * dy
      const t = length ? Math.min(1, Math.max(0, ((point.x - from.x) * dx + (point.y - from.y) * dy) / length)) : 0
      const distance = (point.x - from.x - t * dx) ** 2 + (point.y - from.y - t * dy) ** 2
      if (distance <= minimum) { selected = index; minimum = distance }
      from = to
    }
  }
  return selected
}
canvas.onpointerdown = event => {
  if (active || event.button !== 0 || !event.isPrimary) return
  event.preventDefault()
  const rect = canvas.getBoundingClientRect(), point = coords(event, rect)
  if (tool === 'eraser') {
    const index = nearestStroke(point, 10 * WIDTH / rect.width)
    if (index < 0) return
    const [stroke] = layer().strokes.splice(index,1)
    totalPoints -= stroke.points.length; storeEdit({ added:false,index,stroke }); inkChanged(); paint(); return
  }
  if (totalPoints >= MAX_POINTS || layer().strokes.length >= MAX_STROKES) return say('이 풀이의 필기 공간을 모두 사용했습니다. 식 직접 입력을 이용하세요.')
  canvas.setPointerCapture(event.pointerId)
  const stroke = { points:[point] }, index = layer().strokes.length
  active = { id:event.pointerId, points:stroke.points, rect }; layer().strokes.push(stroke); totalPoints++
  storeEdit({added:true,index,stroke}); inkChanged(); dot(point)
}
function move(event) {
  if (!active || active.id !== event.pointerId || totalPoints >= MAX_POINTS) return
  const frame = event.getCoalescedEvents?.() || [], added = [active.points.at(-1)]
  for (const sample of frame.length ? frame : [event]) {
    if (totalPoints >= MAX_POINTS) break
    const point = coords(sample, active.rect), last = added.at(-1)
    if (point.x === last.x && point.y === last.y) continue
    added.push(point); active.points.push(point); totalPoints++
  }
  if (added.length > 1) segment(added)
}
canvas.onpointermove = move
canvas.onpointerup = event => { if (active?.id === event.pointerId) { move(event); active = null } }
canvas.onlostpointercapture = canvas.onpointercancel = event => { if (active?.id === event.pointerId) active = null }
function editHistory(forward) {
  if (active) return
  const history = edits[part], strokes = layer().strokes
  const stack = forward ? history.redo : history.undo
  const change = stack.pop() || (!forward && strokes.length ? {added:true,index:strokes.length-1,stroke:strokes.at(-1)} : null)
  if (!change) return
  if (change.added === forward) { strokes.splice(change.index,0,change.stroke); totalPoints += change.stroke.points.length }
  else { strokes.splice(change.index,1); totalPoints -= change.stroke.points.length }
  const opposite = forward ? history.undo : history.redo
  opposite.push(change)
  inkChanged(); paint()
}
el('undo').onclick = () => editHistory(false)
el('redo').onclick = () => editHistory(true)

function resetCheck() {
  el('confirmed').checked = false; el('check').disabled = true; el('hints').hidden = true; el('hint-list').replaceChildren()
}
function renderHints() {
  const results = checkSteps([draft.base, ...layer().lines])
  const items = results.slice(1).map((result,index) => {
    const li = create('li', `${layer().lines[index]} · ${result.hint}`); li.dataset.status = result.status; return li
  })
  el('hint-list').replaceChildren(...items); el('hints').hidden = !items.length
  el('revise').hidden = part !== 'original' || !results.some(row => row.status === 'different')
  el('revise').textContent = draft.revised.lines.length || draft.revised.strokes.length ? '고친 풀이와 비교' : '원래 풀이를 복사해 고치기'
}
el('revise').onclick = () => {
  if (!draft.revised.strokes.length && !draft.revised.lines.length) {
    draft.revised = structuredClone(draft.original); draft.revised.checked = false; edits.revised = emptyHistory(); changed()
  }
  switchLayer('revised'); el('ink').scrollIntoView({block:'center'})
}
function renderLines() {
  const nodes = layer().lines.map((line,index) => {
    const row = create('div',''); row.className = 'line-editor'
    const entry = create('div',''); entry.className = 'entry'
    const label = create('label', `${index+1}번째 줄`), input = create('input','')
    input.value = line; input.maxLength = 250; input.autocomplete = 'off'; input.spellcheck = false
    input.oninput = () => {
      layer().lines[index] = input.value; layer().checked = false; candidates[index] = null
      row.querySelector('.candidates')?.remove(); changed(); resetCheck()
    }
    label.append(input); entry.append(label)
    const remove = create('button','삭제'); remove.type = 'button'; remove.setAttribute('aria-label',`${index+1}번째 줄 삭제`)
    remove.onclick = () => { layer().lines.splice(index,1); candidates.splice(index,1); layer().checked=false; changed(); renderLines() }
    entry.append(remove); row.append(entry)
    const symbols = candidates[index]?.symbols
    if (symbols?.length) {
      const choices = create('div',''); choices.className = 'candidates'
      const positions = symbols.map((symbol,position) => ({symbol,position})).filter(({symbol}) => symbol.candidates.some(value => value !== symbol.text))
      const alternatives = create('div',''); alternatives.className = 'candidate-options'
      let select
      function showOptions() {
        alternatives.replaceChildren()
        const selected = select ? positions.filter(item => item.position === Number(select.value)) : positions
        for (const {symbol,position} of selected) {
          for (const alternative of symbol.candidates.filter(text => text !== symbol.text)) {
            const button = create('button',`${position+1}번째 ${symbol.text} → ${alternative}`)
            button.type = 'button'
            button.onclick = () => {
              symbol.text = alternative; layer().lines[index] = symbols.map(s=>s.text).join(''); input.value = layer().lines[index]
              if (select) select.selectedOptions[0].textContent = `${position+1}번째 · ${alternative}`
              layer().checked = false; changed(); resetCheck(); showOptions(); (select || input).focus({preventScroll:true})
            }
            alternatives.append(button)
          }
        }
      }
      if (positions.length > 2) {
        const label = create('label','수정할 기호'); select = create('select','')
        for (const {symbol,position} of positions) select.add(new Option(`${position+1}번째 · ${symbol.text}`,position))
        select.onchange = showOptions; label.append(select); choices.append(label)
      }
      showOptions(); choices.append(alternatives)
      row.append(choices)
    }
    return row
  })
  el('lines').replaceChildren(...nodes); el('reading').hidden = !nodes.length; resetCheck()
  if (layer().checked) { el('confirmed').checked=true; el('check').disabled=false; renderHints() }
}
el('read').onclick = () => {
  if (!layer().strokes.length) return say('먼저 한 줄을 필기하거나 식 직접 입력을 누르세요.')
  if (layer().lines.some(line=>line.trim()) && !window.confirm('현재 적힌 식을 새로 읽은 필기 후보로 교체할까요?')) return
  const read = recognizeLines(layer().strokes)
  if (!read.length || read.length > MAX_LINES || read.some(row=>row.text.length>250)) return say('한 줄씩 간격을 두어 다시 쓰거나 식을 직접 입력하세요.')
  candidates=read; layer().lines=read.map(row=>row.text); layer().checked=false; changed(); renderLines()
  el('reading').scrollIntoView({block:'nearest'})
}
function addLine() {
  if (layer().lines.length >= MAX_LINES) return say(`한 풀이에 최대 ${MAX_LINES}줄을 기록할 수 있어요.`)
  layer().lines.push(''); layer().checked=false; changed(); renderLines(); el('lines').querySelector('.line-editor:last-child input').focus()
}
el('manual').onclick = el('add-line').onclick = addLine
el('confirmed').onchange = event => { el('check').disabled=!event.target.checked; if (!event.target.checked) { layer().checked=false; changed(); resetCheck() } }
el('check').onclick = () => {
  if (!el('confirmed').checked) return
  if (!draft.base.trim()) { say('문제의 출발식을 입력하고 원문과 대조하세요.'); el('setup').open = true; el('base').focus(); return }
  if (layer().lines.some(line=>!line.trim())) return say('빈 줄에 식을 입력하거나 줄을 삭제하세요.')
  layer().checked=true; changed(); renderHints()
}
el('export').onclick = () => run(async () => {
  if (!hasContent()) throw new Error('파일에 담을 풀이를 먼저 추가하세요.')
  const file = new Blob([exportFile(draft)],{type:'application/json'}), url = URL.createObjectURL(file)
  const anchor = document.createElement('a'); anchor.href=url; anchor.download=`Hoon-풀이-${(draft.title||'문제').replace(/[^가-힣\w -]/gu,'').slice(0,60)}.json`
  document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(()=>URL.revokeObjectURL(url),30000)
  say('사진과 원래 풀이, 고쳐 쓴 풀이를 파일에 담았습니다.')
})
el('import').onchange = event => {
  const file=event.target.files[0]; event.target.value=''
  if (!file) return
  run(async () => {
    if (file.size>MAX_FILE_BYTES) throw new Error('문제 파일이 너무 큽니다. 펜 노트에서 내보낸 문제 한 개를 선택하세요.')
    const problem=importFile(await file.text())
    if (leave()) openDraft({problem},true)
  })
}
const requestedProblem = new URLSearchParams(location.hash.slice(1)).get('problem')
const requestedExample = location.hash === '#example'
openDraft(null)
run(async () => {
  await refreshLibrary()
  if (requestedProblem) openDraft(await loadProblem(requestedProblem))
  else if (requestedExample) openExample()
})

// A fictional notebook page with actual editable pen strokes in both attempts.
function exampleProblem() {
  const glyphs = {
    '2': [[[0,3],[1,1],[3,0],[5,0],[7,2],[6,4],[0,10],[7,10]]],
    '3': [[[0,1],[3,0],[5,0],[6,2],[5,4],[3,5],[5,5],[7,7],[6,9],[4,10],[1,10],[0,9]]],
    '4': [[[5,0],[0,7],[7,7]],[[5,0],[5,10]]],
    '6': [[[5,0],[3,1],[1,4],[0,7],[1,9],[3,10],[5,9],[6,7],[5,5],[3,5],[1,6],[0,7]]],
    '7': [[[0,0],[7,0],[2,10]]],
    '8': [[[3,5],[0,3],[1,1],[3,0],[5,0],[6,2],[5,4],[1,6],[0,8],[2,10],[4,10],[6,9],[6,7],[3,5]]],
    '1': [[[0,2],[2,0],[2,10]]], 'x': [[[0,2],[7,10]],[[7,2],[0,10]]],
    '−': [[[0,5],[8,5]]], '=': [[[0,4],[8,4]],[[0,7],[8,7]]],
  }
  function sampleLayer(lines) {
    const strokes=[]
    lines.forEach((line,row)=>[...line].forEach((glyph,column)=>{
      for (const path of glyphs[glyph]) strokes.push({points: path.map(([x,y])=>({x:45+column*47+x*4, y:31+row*90+y*4}))})
    }))
    return {strokes,lines,checked:false}
  }
  const image=document.createElement('canvas'); image.width=800; image.height=380
  const g=image.getContext('2d'); g.fillStyle='#fffcf4'; g.fillRect(0,0,800,380)
  g.fillStyle='#645d72'; g.font='27px sans-serif'; g.fillText('분배법칙 연습',48,75)
  g.fillStyle='#25243d'; g.font='56px serif'; g.fillText('2(x − 3) = 8',48,177)
  g.font='32px sans-serif'; g.fillText('방정식을 만족하는 x의 값을 구하세요.',48,280)
  return {title:'분배법칙 연습',base:'2(x−3)=8',photo:image.toDataURL('image/jpeg',.9),original:sampleLayer(['2x−3=8']),revised:sampleLayer(['2x−6=8','2x=14','x=7'])}
}
function openExample() {
  openDraft({problem:exampleProblem()})
  history.replaceState(null, '', '#example')
  el('library').options[0].text = '예제 풀이'
  el('saved-state').textContent = ''
}
el('example').onclick=()=>{if(leave()) openExample()}
