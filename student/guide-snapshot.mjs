import { schools } from './admissions.mjs'

export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    new Date(value + 'T00:00:00Z').toJSON()?.slice(0, 10) === value
}

export function usableDocuments(school, entries) {
  const origins = new Set([school.noticeUrl, ...school.guides.map(doc => doc.url)].map(raw => new URL(raw).origin))
  const documents = new Map(school.guides.map(doc => [doc.year, {
    year: doc.year, title: doc.title, url: doc.url, listedOn: null,
  }]))
  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!Number.isInteger(entry?.year) || entry.year < 2000 || entry.year > 2199 ||
      typeof entry.title !== 'string' || !entry.title.trim() || entry.title.length > 220 ||
      !validDate(entry.listedOn)) continue
    let url
    try { url = new URL(entry.url) } catch { continue }
    if (!origins.has(url.origin) || url.protocol !== 'https:' || url.username || url.password) continue
    documents.set(entry.year, { year: entry.year, title: entry.title, url: url.href, listedOn: entry.listedOn })
  }
  return [...documents.values()].sort((a, b) => b.year - a.year)
}

function detail(school, entry) {
  if (!entry) return null
  const known = school.guides.find(doc => doc.year === entry.year && doc.url === entry.url)
  return known ? { ...known, listedOn: entry.listedOn } :
    { ...entry, kind: school.type === 'high' ? '고입' : '수시', facts: [] }
}

export function selectGuide(school, year, snapshot) {
  const coverage = snapshot?.version === 1 && snapshot.schools?.[school.id]
  const checkedAt = typeof coverage?.checkedAt === 'string' && Number.isFinite(Date.parse(coverage.checkedAt)) ?
    coverage.checkedAt : null
  const documents = usableDocuments(school, coverage?.documents)
  const document = detail(school, documents.find(doc => doc.year === year || doc.year === year - 1))
  const archived = detail(school, documents.find(doc => doc.year < year - 1))
  const status = document ? (document.year === year ? 'current' : 'previous') : 'missing'
  let note
  if (!coverage) note = '업데이트 목록을 읽을 수 없어 앱에 수록된 자료를 확인했어요.'
  else if (!coverage.online) note = '최근 업데이트 때 학교 게시판을 읽을 수 없어 이전에 확인한 자료를 사용해요.'
  else note = '공식 게시판에서 수집한 목록과 미리 확인한 자료를 대조했어요.'
  if (status === 'previous') note += ' ' + year + '학년도 요강은 수록되지 않아 ' + document.year + '학년도를 참고용으로 보여요.'
  if (status === 'missing') note += ' 지원학년도와 직전 학년도에 해당하는 자료가 없어요.'
  return { status, document, archived, note, checkedAt }
}

export async function admissionFor(schoolId, targetYear, fetchImpl = fetch) {
  const school = schools.find(candidate => candidate.id === schoolId)
  const year = Number(targetYear)
  if (!school || !Number.isInteger(year) || year < 2000 || year > 2199) {
    return { status: 'unavailable', document: null, archived: null, note: '등록된 학교와 지원학년도를 선택해 주세요.' }
  }
  let snapshot
  try {
    // A single same-origin asset for everyone. No profile, school or year in the URL or headers.
    const response = await fetchImpl(new URL('./guide-snapshot.json', import.meta.url), {
      cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer',
    })
    if (response.ok) snapshot = await response.json()
  } catch { /* The built-in catalog also works if this asset is temporarily unavailable. */ }
  return selectGuide(school, year, snapshot)
}
