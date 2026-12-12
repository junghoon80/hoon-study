export const WIDTH = 800
export const HEIGHT = 440
export const MAX_POINTS = 60000
export const MAX_STROKES = 1400
export const MAX_LINES = 40
export const MAX_FILE_BYTES = 14 * 1024 * 1024
const format = 'hoon-pen-problem'
const invalid = () => { throw new Error('문제 파일의 사진, 식 또는 획 형식을 확인해 주세요.') }
const cleanText = (value, limit) => typeof value === 'string' && value.length <= limit ? value : invalid()
const emptyLayer = () => ({ strokes: [], lines: [], checked: false })
export const newProblem = () => ({ title: '', base: '', photo: '', original: emptyLayer(), revised: emptyLayer() })

function readLayer(layer) {
  if (!Array.isArray(layer?.strokes) || layer.strokes.length > MAX_STROKES || !Array.isArray(layer.lines) || layer.lines.length > MAX_LINES || typeof layer.checked !== 'boolean') invalid()
  let count = 0
  const strokes = layer.strokes.map(stroke => {
    if (!Array.isArray(stroke?.points) || !stroke.points.length) invalid()
    count += stroke.points.length
    if (count > MAX_POINTS) invalid()
    return { points: stroke.points.map(point => {
      if (!point || !Number.isInteger(point.x) || point.x < 0 || point.x > WIDTH || !Number.isInteger(point.y) || point.y < 0 || point.y > HEIGHT) invalid()
      return { x: point.x, y: point.y }
    }) }
  })
  const lines = layer.lines.map(line => cleanText(line, 250))
  if (layer.checked && (!lines.length || lines.some(line => !line.trim()))) invalid()
  return { strokes, lines, checked: layer.checked }
}

function readProblem(data) {
  if (!data || typeof data !== 'object') invalid()
  const title = cleanText(data.title, 150), base = cleanText(data.base, 250)
  const photo = cleanText(data.photo, 5 * 1024 * 1024)
  if (photo && !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(photo)) invalid()
  const original = readLayer(data.original), revised = readLayer(data.revised)
  if (!base.trim() && (original.checked || revised.checked)) invalid()
  return { title, base, photo, original, revised }
}
export function exportFile(problem) {
  return JSON.stringify({ format, version: 1, problem: readProblem(problem) })
}
export function importFile(json) {
  let data
  try { data = JSON.parse(json) } catch { throw new Error('JSON 문제 파일을 읽을 수 없습니다.') }
  if (data?.format !== format || data.version !== 1) throw new Error('펜 풀이 노트에서 내보낸 버전 1 문제 파일을 선택해 주세요.')
  return readProblem(data.problem)
}

async function database() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('hoon-pen-notebook-v1', 2)
    let blocked = false
    req.onupgradeneeded = event => {
      const store = event.oldVersion === 0 ? req.result.createObjectStore('problems', { keyPath: 'id' }) : req.transaction.objectStore('problems')
      store.createIndex('library', ['date', 'problem.title', 'id'])
    }
    req.onerror = () => reject(req.error)
    req.onblocked = () => { blocked = true; reject(new Error('펜 노트를 연 다른 탭을 닫고 다시 시도하세요.')) }
    req.onsuccess = () => {
      if (blocked) return req.result.close()
      req.result.onversionchange = () => req.result.close()
      resolve(req.result)
    }
  })
}
async function transact(mode, action) {
  const db = await database()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('problems', mode)
      let result, failure
      transaction.oncomplete = () => resolve(result)
      transaction.onabort = () => reject(failure || transaction.error || new Error('저장 요청이 중단되었습니다.'))
      action(transaction.objectStore('problems'), value => { result = value }, error => { failure = error; transaction.abort() })
    })
  } finally { db.close() }
}
export function listProblems() {
  return transact('readonly', (store, finish) => {
    // Listing the notebook reads index keys only, including entries created before this index.
    const records = [], req = store.index('library').openKeyCursor(null, 'prev')
    req.onsuccess = () => {
      const cursor = req.result
      if (!cursor) return finish(records)
      const [date, title, id] = cursor.key
      records.push({ id, date, title })
      cursor.continue()
    }
  })
}
export function loadProblem(id) {
  return transact('readonly', (store, finish, abort) => {
    const req = store.get(id)
    req.onsuccess = () => {
      if (!req.result) return abort(new Error('저장한 문제를 찾을 수 없습니다.'))
      try { finish({ ...req.result, problem: readProblem(req.result.problem) }) } catch (error) { abort(error) }
    }
  })
}
export function saveProblem(id, revision, draft) {
  const problem = readProblem(draft)
  return transact('readwrite', (store, finish, abort) => {
    const req = store.get(id)
    req.onsuccess = () => {
      if ((req.result?.revision ?? 0) !== revision) return abort(new Error('다른 탭에서 먼저 수정했습니다. 지금 풀이를 파일로 내보낸 뒤 최신 기록을 여세요.'))
      const record = { id, revision: revision + 1, date: Date.now(), problem }
      store.put(record)
      finish(record)
    }
  })
}

export function deleteProblem(id, revision) {
  return transact('readwrite', (store, finish, abort) => {
    const req = store.get(id)
    req.onsuccess = () => {
      if (req.result?.revision !== revision) return abort(new Error('다른 탭에서 기록이 바뀌었습니다. 최신 문제를 확인한 뒤 삭제하세요.'))
      store.delete(id)
      finish(req.result)
    }
  })
}
export function undoDelete(record) {
  return transact('readwrite', (store, finish, abort) => {
    const req = store.getKey(record.id)
    req.onsuccess = () => {
      if (req.result !== undefined) return abort(new Error('같은 문제의 기록이 이미 있습니다. 목록에서 다시 여세요.'))
      const restored = { ...record, revision:record.revision + 1 }
      store.add(restored)
      finish(restored)
    }
  })
}
