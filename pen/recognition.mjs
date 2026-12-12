// Small, offline shape vocabulary for separated handwritten equations. Compare the ink
// geometry with several writing variants in either stroke direction. Every result is editable.
const alphabet = {
  '0': ['4,0 2,0 0,2 0,6 1,9 3,10 5,9 6,7 6,3 5,1 4,0', '3,0 1,2 0,7 1,10 4,9 6,5 6,1 3,0'],
  '1': ['0,2 2,0 2,10', '0,0 0,10', '0,2 2,0 2,10|0,10 4,10', '0,3 3,0 2,10'],
  '2': ['0,3 1,1 3,0 5,0 7,2 6,4 0,10 7,10', '0,2 2,0 5,0 6,2 6,4 4,6 0,10 6,10'],
  '3': ['0,1 3,0 5,0 6,2 5,4 3,5 5,5 7,7 6,9 4,10 1,10 0,9', '0,0 6,0 2,5 5,5 6,7 5,9 2,10 0,9'],
  '4': ['5,0 0,7 7,7|5,0 5,10', '0,0 0,6 6,6|5,1 5,10', '6,10 6,0 0,7 8,7'],
  '5': ['6,0 1,0 0,5 2,4 5,4 7,6 7,8 5,10 2,10 0,9', '1,0 0,5 3,4 6,5 6,8 4,10 1,10 0,9|1,0 6,0'],
  '6': ['5,0 3,1 1,4 0,7 1,9 3,10 5,9 6,7 5,5 3,5 1,6 0,7'],
  '7': ['0,0 7,0 2,10', '0,0 7,0 2,10|2,5 6,5'],
  '8': ['3,5 0,3 1,1 3,0 5,0 6,2 5,4 1,6 0,8 2,10 4,10 6,9 6,7 3,5', '3,5 1,4 0,2 2,0 4,0 6,2 5,4 3,5|3,5 1,6 0,8 2,10 4,10 6,8 5,6 3,5'],
  '9': ['6,3 5,1 3,0 1,1 0,3 0,5 2,6 4,6 6,4 6,0 6,7 5,10', '6,1 3,0 1,1 0,3 1,5 3,6 5,5 6,1 4,10'],
  'x': ['0,0 7,8|7,0 0,8', '0,0 2,1 5,7 7,8|7,0 6,1 1,7 0,8', '0,1 1,0 3,1 4,5 6,7 8,6|8,0 6,1 3,6 0,7'],
  'y': ['0,0 1,3 3,5 6,0 3,7 1,10', '0,0 4,5|7,0 2,10', '0,0 0,3 1,5 3,5 6,1 4,7 2,10 0,9'],
  '+': ['0,5 9,5|4.5,0 4.5,10'],
  '−': ['0,0 10,0'],
  '=': ['0,0 10,0|0,3 10,3', '0,0 10,0|0,5 10,5'],
  '(': ['3,0 1,2 0,5 1,8 3,10', '2,0 0,4 0,6 2,10'],
  ')': ['0,0 2,2 3,5 2,8 0,10', '0,0 2,4 2,6 0,10'],
  '/': ['5,0 0,10', '9,0 0,10'],
  '÷': ['0,4 10,4|5,0 5.2,0|5,8 5.2,8'],
}

function box(points) {
  let x = Infinity, y = Infinity, right = -Infinity, bottom = -Infinity
  for (const p of points) {
    x = Math.min(x, p.x); y = Math.min(y, p.y)
    right = Math.max(right, p.x); bottom = Math.max(bottom, p.y)
  }
  return { x, y, width: right - x, height: bottom - y }
}
function combined(a, b) {
  return box([{ x: a.x, y: a.y }, { x: b.x, y: b.y },
    { x: a.x + a.width, y: a.y + a.height }, { x: b.x + b.width, y: b.y + b.height }])
}

function geometry(strokes) {
  const bounds = box(strokes.flat())
  const size = Math.max(bounds.width, bounds.height, 0.001)
  const cloud = []
  for (const path of strokes) {
    const length = [0]
    for (let i = 1; i < path.length; i++) {
      length.push(length[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y))
    }
    const total = length.at(-1)
    const steps = Math.max(1, Math.min(32, Math.ceil(total / size * 12)))
    let end = 1
    for (let t = 0; t <= steps; t++) {
      const arc = total * t / steps
      while (end < path.length - 1 && length[end] < arc) end++
      const a = path[end - 1], b = path[end] ?? a
      const u = (arc - length[end - 1]) / (length[end] - length[end - 1] || 1)
      cloud.push({ x: (a.x + u * (b.x - a.x) - bounds.x - bounds.width / 2) / size,
        y: (a.y + u * (b.y - a.y) - bounds.y - bounds.height / 2) / size })
    }
  }
  return { cloud, aspect: bounds.width / size - bounds.height / size, count: strokes.length }
}

const templates = Object.entries(alphabet).flatMap(([text, shapes]) => shapes.map(shape => {
  const strokes = shape.split('|').map(s => s.split(' ').map(pair => {
    const [x, y] = pair.split(',').map(Number)
    return { x, y }
  }))
  return { text, ...geometry(strokes) }
}))

function avgDistance(points, comparison) {
  let total = 0
  for (const a of points) {
    let nearest = Infinity
    for (const b of comparison) {
      const dx = a.x - b.x, dy = a.y - b.y
      nearest = Math.min(nearest, dx * dx + dy * dy)
    }
    total += Math.sqrt(nearest)
  }
  return total / points.length
}
function recognizeGlyph(group, lineSize) {
  const { bounds, paths } = group
  if (Math.max(bounds.width, bounds.height) < Math.max(2, lineSize * 0.13)) {
    return { text: '.', candidates: ['.', '·'], bounds }
  }
  const input = geometry(paths)
  const scores = new Map()
  for (const template of templates) {
    const distance = (avgDistance(input.cloud, template.cloud) + avgDistance(template.cloud, input.cloud)) / 2
    const score = distance + 0.06 * Math.abs(input.aspect - template.aspect) +
      Math.min(0.03, 0.012 * Math.abs(input.count - template.count))
    scores.set(template.text, Math.min(scores.get(template.text) ?? Infinity, score))
  }
  const ranked = [...scores].sort((a, b) => a[1] - b[1])
  const candidates = ranked.slice(0, 3).map(([text]) => text)
  if (candidates[0] === 'x') candidates.splice(1, 0, '×')
  // Unknown shapes remain visible for review, including those closest to a known template.
  if (ranked[0][1] > 0.145) candidates.unshift('?')
  return { text: candidates[0], candidates, bounds }
}
function median(values) {
  return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 1
}
function groupRows(paths, size) {
  const rows = []
  const center = b => b.y + b.height / 2
  for (const stroke of paths.sort((a, b) => center(a.bounds) - center(b.bounds))) {
    const middle = center(stroke.bounds)
    // Compare against a fixed line scale; chain-merging adjacent rows corrupts stacked work.
    const row = rows.reduce((closest, current) =>
      !closest || Math.abs(middle - current.mid) < Math.abs(middle - closest.mid) ? current : closest, null)
    if (row && Math.abs(middle - row.mid) <= size * 0.75) {
      row.items.push(stroke)
      row.bounds = combined(row.bounds, stroke.bounds)
      row.mid = center(row.bounds)
    } else rows.push({ items: [stroke], bounds: stroke.bounds, mid: middle })
  }
  return rows.sort((a, b) => a.mid - b.mid)
}
function sameGlyph(a, b, size) {
  const horizontal = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
  const verticalGap = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height))
  return horizontal >= Math.min(a.width, b.width) * 0.28 - size * 0.03 && verticalGap < size * 0.7
}
function groupGlyphs(row, size) {
  const groups = []
  for (const { path, bounds } of row.items.sort((a, b) => a.bounds.x - b.bounds.x)) {
    const last = groups.at(-1)
    if (last && sameGlyph(last.bounds, bounds, size)) {
      last.paths.push(path)
      last.bounds = combined(last.bounds, bounds)
    } else groups.push({ bounds, paths: [path] })
  }
  return groups
}
function possiblePower(symbols) {
  for (let i = 1; i < symbols.length; i++) {
    const symbol = symbols[i], before = symbols[i - 1]
    if (!/[xy)\d]/.test(before.text)) continue
    const raised = symbol.bounds.height < before.bounds.height * 0.8 &&
      symbol.bounds.y + symbol.bounds.height <= before.bounds.y + before.bounds.height * 0.63
    if (raised && /^\d$/.test(symbol.text)) {
      symbol.text = '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(symbol.text)]
      symbol.candidates.unshift(symbol.text)
    } else if (symbol.candidates.includes('2')) symbol.candidates.push('²')
  }
}

export function recognizeLines(strokes) {
  const paths = []
  for (const stroke of Array.isArray(strokes) ? strokes : []) {
    const points = Array.isArray(stroke) ? stroke : stroke?.points
    if (!Array.isArray(points)) continue
    const path = points.filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.y))
    if (path.length) paths.push({ path, bounds: box(path) })
  }
  if (!paths.length) return []
  const heights = paths.map(item => item.bounds.height).filter(h => h > 2)
  const typical = median(heights.length ? heights : paths.map(item => Math.max(4, item.bounds.width)))
  return groupRows(paths, typical).map(row => {
    const symbols = groupGlyphs(row, typical).map(group => recognizeGlyph(group, typical))
    possiblePower(symbols)
    return { text: symbols.map(s => s.text).join(''), symbols, bounds: row.bounds }
  })
}
