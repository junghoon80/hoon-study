const steps = [
  {
    page: 'home', title: '오늘 할 공부 확인하기',
    description: '홈에서 다음 수업과 다시 볼 오답을 확인해요. 오늘 먼저 할 공부 하나를 골라 보세요.',
    targets: ['[data-tour="readiness"]', '[data-tour="today"]', '.feedExamTitle', '.feedEmpty h1']
  },
  {
    page: 'home', title: '사진 한 장으로 기록하기',
    description: '오른쪽 위 카메라 아이콘을 누르면 성적표, 오답, 학원 수업 중 하나를 골라 사진을 올릴 수 있어요.',
    targets: ['[data-tour="capture"]', 'header [data-act="feedCapture"]', '[data-act="feedCapture"]']
  },
  {
    page: 'plan', title: '이번 주 계획 펼쳐보기',
    description: '학년과 수준, 목표 학교를 고르면 4주 계획이 생겨요. 주차를 눌러 할 일과 확인 기준을 읽어보세요.',
    targets: ['[data-tour="plan"]', '.planWeek summary', '.planSetup h1', '.planColumn h1']
  }
]

function visibleTarget(selectors) {
  for (const selector of selectors) {
    for (const element of document.querySelectorAll(selector)) {
      const box = element.getBoundingClientRect()
      if (box.width && box.height && getComputedStyle(element).visibility !== 'hidden') return element
    }
  }
  return null
}

export function createStudyTour({navigate, openCapture, onClose}) {
  let dialog, card, ring, index, opener, openerAction, openerKey
  let frame = 0, mutation, resize, watched, events

  function stop(reason = 'stop') {
    if (!dialog) return
    events.abort()
    mutation.disconnect()
    resize.disconnect()
    cancelAnimationFrame(frame)
    frame = 0
    watched = null
    dialog.close()
    dialog.remove()
    dialog = null
    onClose?.(reason)
    let origin = opener?.isConnected && opener !== document.body ? opener : null
    if (!origin && openerAction) {
      origin = [...document.querySelectorAll('[data-act]')].find(element =>
        element.dataset.act === openerAction && element.dataset.id === openerKey && element.getClientRects().length)
    }
    const returnTarget = origin || document.querySelector('#main-content')
    returnTarget?.focus({preventScroll:true})
  }

  function place() {
    frame = 0
    if (!dialog?.open) return
    const w = dialog.clientWidth, h = dialog.clientHeight
    const padding = getComputedStyle(dialog)
    const leftLimit = parseFloat(padding.paddingLeft), rightLimit = w - parseFloat(padding.paddingRight)
    const topLimit = parseFloat(padding.paddingTop), bottomLimit = h - parseFloat(padding.paddingBottom)
    const target = visibleTarget(steps[index].targets)
    if (target !== watched) {
      if (watched) resize.unobserve(watched)
      watched = target
      if (watched) resize.observe(watched)
    }
    const rect = target?.getBoundingClientRect()
    const hasTarget = rect && rect.right > 0 && rect.left < w && rect.bottom > 0 && rect.top < h
    ring.hidden = !hasTarget
    dialog.classList.toggle('tourNoTarget', !hasTarget)
    const width = card.offsetWidth, height = card.offsetHeight
    let x = (w - width) / 2, y = (h - height) / 2
    if (hasTarget) {
      const top = Math.max(2, rect.top - 4), bottom = Math.min(h - 2, rect.bottom + 4)
      const left = Math.max(2, rect.left - 4), right = Math.min(w - 2, rect.right + 4)
      Object.assign(ring.style, {left:left+'px', top:top+'px', width:(right-left)+'px', height:(bottom-top)+'px'})
      const gap = 12, below = bottomLimit - bottom - gap, above = top - topLimit - gap
      x = left
      if (below >= height || (above < height && below >= above)) y = bottom + gap
      else y = top - gap - height
      if (below < height && above < height && rightLimit - right >= width + gap) {
        x = right + gap
        y = top
      }
    }
    card.style.left = Math.max(leftLimit, Math.min(x, rightLimit - width)) + 'px'
    card.style.top = Math.max(topLimit, Math.min(y, bottomLimit - height)) + 'px'
  }

  function queuePlace() {
    if (!frame) frame = requestAnimationFrame(place)
  }

  function show(nextIndex) {
    const previousPage = steps[index]?.page
    index = nextIndex
    const step = steps[index]
    if (previousPage !== step.page) navigate(step.page)
    dialog.querySelector('.tourCount').textContent = '사용법 · ' + (index+1) + ' / ' + steps.length
    dialog.querySelector('h2').textContent = step.title
    dialog.querySelector('.tourCopy').textContent = step.description
    dialog.querySelector('[data-tour-action="previous"]').hidden = index === 0
    dialog.querySelector('[data-tour-action="capture"]').hidden = index !== 1 || !openCapture
    dialog.querySelector('[data-tour-action="next"]').textContent = index === steps.length - 1 ? '완료' : '다음'
    const target = visibleTarget(step.targets)
    if (target) {
      const box = target.getBoundingClientRect()
      if (box.top < 8 || box.bottom > innerHeight - 8 || box.left < 0 || box.right > innerWidth) {
        target.scrollIntoView({block:'center', inline:'nearest', behavior:'instant'})
      }
    }
    place()
    dialog.querySelector('h2').focus({preventScroll:true})
  }

  function start() {
    if (dialog?.open || document.querySelector('dialog[open]')) return false
    opener = document.activeElement
    openerAction = opener?.dataset.act
    openerKey = opener?.dataset.id
    index = -1
    events = new AbortController()
    dialog = document.createElement('dialog')
    dialog.className = 'studyTour'
    dialog.setAttribute('aria-labelledby', 'hoon-tour-title')
    dialog.setAttribute('aria-describedby', 'hoon-tour-copy')
    dialog.innerHTML = '<div class="tourRing" aria-hidden="true"></div><div class="tourCard">'+
      '<div class="tourTop"><span id="hoon-tour-progress" class="tourCount"></span><button type="button" data-tour-action="skip">건너뛰기</button></div>'+
      '<h2 id="hoon-tour-title" tabindex="-1" aria-describedby="hoon-tour-progress hoon-tour-copy"></h2><p id="hoon-tour-copy" class="tourCopy"></p>'+
      '<div class="tourControls"><button type="button" data-tour-action="previous">이전</button>'+
      '<button type="button" data-tour-action="capture">기록 메뉴 열기</button>'+
      '<button type="button" data-tour-action="next"></button></div></div>'
    card = dialog.querySelector('.tourCard')
    ring = dialog.querySelector('.tourRing')
    document.body.append(dialog)
    const options = {signal:events.signal}
    dialog.addEventListener('click', event => {
      const action = event.target.closest('button')?.dataset.tourAction
      if (action === 'previous' && index > 0) show(index-1)
      if (action === 'next') {
        if (index < steps.length-1) show(index+1)
        else stop('complete')
      }
      if (action === 'skip') stop('skip')
      if (action === 'capture') {
        stop('capture')
        openCapture()
      }
    }, options)
    dialog.addEventListener('cancel', event => {event.preventDefault();stop('skip')}, options)
    window.addEventListener('resize', queuePlace, options)
    window.addEventListener('scroll', queuePlace, {...options, capture:true, passive:true})
    window.visualViewport?.addEventListener('resize', queuePlace, options)
    window.visualViewport?.addEventListener('scroll', queuePlace, options)
    resize = new ResizeObserver(queuePlace)
    resize.observe(card)
    mutation = new MutationObserver(queuePlace)
    const app = document.getElementById('app')
    if (app) mutation.observe(app, {childList:true, subtree:true})
    dialog.showModal()
    show(0)
    return true
  }

  return {start, stop}
}
