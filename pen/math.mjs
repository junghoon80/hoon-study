// Coefficients are fractions, stored exactly so rounding never changes a verdict.
function fraction(n, d = 1n) {
  if (!d) throw new Error('0으로 나눈 식은 확인할 수 없어요.')
  if (n.toString().length + d.toString().length > 640) throw new Error('수가 너무 커서 확인할 수 없어요.')
  if (d < 0n) { n = -n; d = -d }
  let a = n < 0n ? -n : n
  let b = d
  while (b) [a, b] = [b, a % b]
  return { n: n / a, d: d / a }
}
const zero = fraction(0n)
const one = fraction(1n)
const add = (a, b) => fraction(a.n * b.d + b.n * a.d, a.d * b.d)
const minus = a => fraction(-a.n, a.d)
const mul = (a, b) => fraction(a.n * b.n, a.d * b.d)
const div = (a, b) => fraction(a.n * b.d, a.d * b.n)
const key = a => a.n + '/' + a.d

// Terms are 1, x, x² and y. Products containing xy, y² or x³ are outside the supported grammar.
const poly = (c = zero, x = zero, xx = zero, y = zero) => [c, x, xx, y]
const sum = (a, b) => a.map((v, i) => add(v, b[i]))
const scale = (a, k) => a.map(v => mul(v, k))
function product(a, b) {
  const out = poly()
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      if (!a[i].n || !b[j].n) continue
      const degree = i + j
      if (i && j && degree > 2) throw new Error('x의 이차식까지 확인할 수 있어요. xy·y²·세제곱 항은 직접 대조하세요.')
      out[degree] = add(out[degree], mul(a[i], b[j]))
    }
  }
  return out
}

function parseSide(source) {
  const tokens = source.match(/\d+(?:\.\d+)?|\.\d+|[xy()+*/^-]|[^\s]/g) ?? []
  let pos = 0
  function atom() {
    const t = tokens[pos++]
    if (t === 'x') return poly(zero, one)
    if (t === 'y') return poly(zero, zero, zero, one)
    if (t === '(') {
      const value = expression()
      if (tokens[pos++] !== ')') throw new Error('괄호의 짝을 확인해 주세요.')
      return value
    }
    if (t && /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(t)) {
      const [integer, decimal = ''] = t.split('.')
      return poly(fraction(BigInt(integer + decimal), 10n ** BigInt(decimal.length)))
    }
    throw new Error('숫자, x, y, 사칙연산, 괄호, 제곱으로 식을 적어 주세요.')
  }
  function power() {
    const base = atom()
    if (tokens[pos] !== '^') return base
    pos++
    if (tokens[pos++] !== '2') throw new Error('지수는 2만 확인할 수 있어요.')
    return product(base, base)
  }
  function signed() {
    if (tokens[pos] === '+' || tokens[pos] === '-') {
      const sign = tokens[pos++]
      const value = signed()
      return sign === '-' ? value.map(minus) : value
    }
    return power()
  }
  function term() {
    let value = signed()
    while (pos < tokens.length) {
      const op = tokens[pos]
      if (op === '*' || op === '/') pos++
      else if (!['x', 'y', '('].includes(op)) break
      const right = signed()
      if (op === '/') {
        if (right.slice(1).some(v => v.n)) throw new Error('문자가 들어 있는 분모는 정의역을 직접 확인해 주세요.')
        value = scale(value, div(one, right[0]))
      } else value = product(value, right)
    }
    return value
  }
  function expression() {
    let value = term()
    while (tokens[pos] === '+' || tokens[pos] === '-') {
      const op = tokens[pos++]
      const next = term()
      value = sum(value, op === '+' ? next : next.map(minus))
    }
    return value
  }
  const result = expression()
  if (pos < tokens.length) throw new Error('숫자와 문자 사이의 기호를 확인해 주세요. x의 제곱은 x², 두 배는 x×2로 적어요.')
  return result
}

function readLine(line) {
  if (typeof line !== 'string' || !line.trim() || line.length > 240) throw new Error('확인할 식 한 줄을 240자 이내로 적어 주세요.')
  const normalized = line.replaceAll('²', '^2').normalize('NFKC').toLowerCase()
    .replace(/[−–]/g, '-').replace(/[×·⋅]/g, '*').replace(/÷/g, '/')
  const sides = normalized.split('=')
  if (sides.length > 2) throw new Error('등호가 여러 개면 식을 줄별로 나눠 주세요.')
  const lhs = parseSide(sides[0])
  if (sides.length === 1) return { kind: 'expression', signature: lhs.map(key).join(',') }
  const [c, b, a, y] = sum(lhs, parseSide(sides[1]).map(minus))
  if (y.n) return { kind: 'equation', signature: 'graph:' + [c, b, a].map(v => key(div(v, y))).join(',') }
  let signature
  if (a.n) {
    const discriminant = add(mul(b, b), minus(mul(fraction(4n), mul(a, c))))
    if (discriminant.n < 0n) signature = 'empty'
    else if (discriminant.n === 0n) signature = 'linear:' + key(div(b, mul(fraction(2n), a)))
    else signature = 'quadratic:' + [b, c].map(v => key(div(v, a))).join(',')
  } else if (b.n) signature = 'linear:' + key(div(c, b))
  else signature = c.n ? 'empty' : 'all'
  return { kind: 'equation', signature }
}

function differenceHint(previous, current) {
  const compact = text => text.replace(/\s/g, '').replace(/[−–]/g, '-').replace(/[×*]/g, '').toLowerCase()
  const original = compact(previous)
  const expansion = /(-?\d+(?:\.\d+)?)\(x([+-])(\d+(?:\.\d+)?)\)/
  const match = original.match(expansion)
  // A specific hint requires evidence that this factor was applied to x alone.
  if (match && original.replace(expansion, '$1x$2$3') === compact(current)) {
    const sign = match[2] === '+' ? '+' : '−'
    const factor = match[1].replace('-', '−')
    return `괄호 안의 ${sign}${match[3]}에도 같은 수를 곱해 보세요. ${factor} × (${sign}${match[3]})은 얼마인가요?`
  }
  return '이 줄에서 식의 뜻이 달라졌어요. 옮긴 항의 부호, 나눈 수와 계산 순서를 다시 확인해 보세요.'
}

export function checkSteps(lines) {
  let previous
  return lines.map((line, index) => {
    let current
    try {
      current = readLine(line)
    } catch (error) {
      previous = undefined
      return { status: 'unsupported', hint: error.message }
    }
    const before = previous
    previous = current
    if (!index) return { status: 'start', hint: '첫 줄을 비교 기준으로 삼았어요.' }
    if (!before || before.kind !== current.kind) return { status: 'unsupported', hint: '앞줄과 같은 형식으로 적어야 두 줄을 비교할 수 있어요.' }
    if (before.signature !== current.signature) return { status: 'different', hint: differenceHint(lines[index - 1], line) }
    return { status: 'equivalent', hint: current.kind === 'equation' ? '앞줄과 현재 줄은 실수 범위에서 같은 해를 나타내요.' : '앞줄과 현재 줄은 같은 식이에요.' }
  })
}
