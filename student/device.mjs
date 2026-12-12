import { blank, validate, tutor } from './core.mjs'
import { admissionFor } from './guide-snapshot.mjs'

let connection
function connect() {
  if (connection) return connection
  connection = new Promise((resolve, reject) => {
    const request = indexedDB.open('hoon-study-records', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('student')
    request.onerror = () => reject(Error('기기 저장소를 열 수 없어요. 브라우저의 사이트 데이터 설정을 확인해 주세요.'))
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => { db.close(); connection = null }
      db.onclose = () => { connection = null }
      resolve(db)
    }
  }).catch(error => { connection = null; throw error })
  return connection
}

// The separate revision key lets idle tabs check for changes without reading photos.
async function records(action, input) {
  const db = await connect()
  return new Promise((resolve, reject) => {
    const write = action === 'save'
    const tx = db.transaction('student', write ? 'readwrite' : 'readonly')
    const store = tx.objectStore('student')
    const revRequest = store.get('revision')
    const dataRequest = action === 'state' ? store.get('data') : null
    let rev, failure
    revRequest.onsuccess = () => {
      rev = revRequest.result ?? 0
      if (!write) return
      if (input.rev !== rev) {
        failure = Object.assign(Error('다른 탭에서 기록을 먼저 저장했어요.'), { status: 409 })
        tx.abort()
        return
      }
      rev += 1
      store.put(rev, 'revision')
      store.put(input.data, 'data')
    }
    tx.oncomplete = () => resolve(dataRequest ? {rev, data: dataRequest.result ?? blank()} : {rev})
    tx.onabort = () => reject(failure ?? Error('기기에 기록을 저장하거나 읽을 수 없어요. 브라우저 저장 공간과 권한을 확인해 주세요.'))
  })
}

export async function deviceAction(name, input = {}) {
  if (name === 'save') return records('save', { rev: input.rev, data: validate(input.data) })
  if (name === 'rev' || name === 'state') return records(name)
  if (name === 'ocr') {
    const { readPhoto } = await import('./ocr.mjs')
    return readPhoto(input)
  }
  if (name === 'explain') {
    const explanation = tutor(input.text)
    if (!explanation) throw Error('이 유형의 자동 풀이를 아직 지원하지 않아요. 오답 노트에 남기거나 펜슬 풀이 노트에서 중간 식을 확인해 보세요.')
    return { explanation, source: '수식 검산' }
  }
  if (name === 'admission') return admissionFor(input.schoolId, input.year)
  throw Error('이 기기에서 처리할 수 없는 요청이에요.')
}
