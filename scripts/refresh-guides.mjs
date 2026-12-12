import { readFile, rename, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { schools } from '../student/admissions.mjs'
import { usableDocuments } from '../student/guide-snapshot.mjs'
import { scanOfficialBoard } from './admission-guide.mjs'

export async function refreshSnapshot(previous, { now = new Date(), fetchImpl = fetch } = {}) {
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(now)
  const year = Number(day.slice(0, 4))
  const window = [year - 1, year, year + 1, year + 2]
  const checkedAt = now.toISOString()
  const entries = await Promise.all(schools.map(async school => {
    const old = previous?.version === 1 ? previous.schools?.[school.id] : null
    const records = usableDocuments(school, old?.documents)
    try {
      const live = await scanOfficialBoard(school, window, fetchImpl)
      const documents = usableDocuments(school, [...records, ...live.map(item => ({ ...item, listedOn: day }))])
      return [school.id, { online: true, checkedAt, documents }]
    } catch {
      const lastSuccess = typeof old?.checkedAt === 'string' && Number.isFinite(Date.parse(old.checkedAt)) ? old.checkedAt : null
      return [school.id, { online: false, checkedAt: lastSuccess, documents: records }]
    }
  }))
  return { version: 1, refreshedAt: checkedAt, schools: Object.fromEntries(entries) }
}

async function main() {
  const destination = fileURLToPath(new URL('../student/guide-snapshot.json', import.meta.url))
  let previous
  try { previous = JSON.parse(await readFile(destination, 'utf8')) }
  catch (err) { if (err.code !== 'ENOENT') throw err }
  const snapshot = await refreshSnapshot(previous)
  const temp = destination + '.' + process.pid + '.tmp'
  await writeFile(temp, JSON.stringify(snapshot, null, 2) + '\n')
  await rename(temp, destination)
  for (const school of schools) {
    const entry = snapshot.schools[school.id]
    console.log(school.name, entry.online ? '공식 목록 판독' : '접속 실패 · 저장 자료 사용',
      entry.checkedAt ?? '공식 목록 조회 이력 없음', entry.documents.map(doc => doc.year).join('/'))
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
