{
  const stage = document.querySelector('.house-stage')
  const frame = stage.querySelector('.house-frame')
  const exterior = stage.querySelector('.house-exterior')
  const layer = stage.querySelector('.house-interior')
  const light = stage.querySelector('.house-light')
  const grip = stage.querySelector('.house-grip')
  const slider = stage.querySelector('input[type="range"]')
  const pause = stage.querySelector('.house-pause')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const tilt = Math.tan(4 * Math.PI / 180)
  const closed = 1.035
  let open = .46
  // Leave the light and its feather to the left of the living-room pillar.
  const rest = .527
  const clamp = (number, low, high) => Math.min(high, Math.max(low, number))
  const ease = t => (1 - Math.cos(Math.PI * clamp(t, 0, 1))) / 2
  const between = (from, to, amount) => from + (to - from) * amount
  const points = Array.from(stage.querySelectorAll('.house-link[data-x]'), link => ({
    link, side: link.dataset.side, x: Number(link.dataset.x), y: Number(link.dataset.y)
  }))

  let visible = false
  let ready = false
  let paused = false
  let frameWidth = 0
  let frameHeight = 0
  let stageWidth = 0
  let cut = closed
  let target = closed
  let elapsed = 0
  let lastTime = 0
  let pending = 0
  let hover = false
  let touch = null
  let holdUntil = 0
  let lastValue = -1

  function readGeometry() {
    frameWidth = frame.offsetWidth
    frameHeight = frame.offsetHeight
    stageWidth = stage.clientWidth
    const copy = document.querySelector('.heroCopy')
    const frameBox = frame.getBoundingClientRect()
    open = .46
    if (stageWidth > 1180) {
      for (const element of copy.querySelectorAll('h1, p, a')) {
        const range = document.createRange()
        range.selectNodeContents(element)
        const boxes = element.matches('a') ? [element.getBoundingClientRect()] : range.getClientRects()
        for (const box of boxes) {
          const safe = (box.right - frameBox.left + 18 - (box.top - frameBox.top - frameHeight / 2) * tilt) / frameWidth
          open = Math.max(open, safe)
        }
      }
    }
    cut = Math.max(cut, open)
    target = Math.max(target, open)
  }

  function draw() {
    const x = cut * frameWidth
    const visibleLeft = frameWidth - stageWidth
    const gripShift = clamp(x, visibleLeft + 25, frameWidth - 25) - x
    light.style.setProperty('--cut', `${x}px`)
    layer.style.setProperty('--mask-x', `${x - 1.2 * frameWidth}px`)
    grip.style.setProperty('--grip-shift', `${gripShift}px`)

    const value = Math.round(100 * (closed - cut) / (closed - open))
    if (value !== lastValue) {
      slider.value = value
      slider.setAttribute('aria-valuetext', value === 0 ? 'Cerrada' : value === 100 ? 'Abierta' : `Abierta al ${value} %`)
      lastValue = value
    }

    for (const {link, side, x: anchor, y} of points) {
      if (side === 'always') continue
      const edge = x + (y - .5) * frameHeight * tilt
      const distance = anchor * frameWidth - edge
      const hidden = side === 'in' ? distance < 8 : distance > -8
      if (link.hidden !== hidden) link.hidden = hidden
    }
  }

  function autoPosition() {
    if (elapsed < 250) return closed
    if (elapsed < 1950) return between(closed, open, ease((elapsed - 250) / 1700))
    if (elapsed < 2350) return open
    if (elapsed < 4650) return between(open, rest, ease((elapsed - 2350) / 2300))

    // Let the first resting view linger, then reveal the charger on each return.
    const phase = (elapsed - 4650) % 12000
    if (phase < 3100) return rest
    if (phase < 6100) return between(rest, .60, ease((phase - 3100) / 3000))
    if (phase < 9300) return between(.60, .94, ease((phase - 6100) / 3200))
    if (phase < 10000) return .94
    return between(.94, rest, ease((phase - 10000) / 2000))
  }

  function active() {
    return ready && visible && !document.hidden
  }

  function focusedControl() {
    const focus = document.activeElement
    return focus === slider || points.some(({link}) => link === focus)
  }

  function schedule() {
    if (active() && !pending) pending = requestAnimationFrame(tick)
  }

  function stop() {
    cancelAnimationFrame(pending)
    pending = 0
    lastTime = 0
  }

  function tick(now) {
    pending = 0
    if (!active()) return
    const dt = lastTime ? Math.min(now - lastTime, 60) : 0
    lastTime = now
    const manual = hover || touch?.dragging
    const hold = focusedControl() || now < holdUntil
    const automatic = !paused && !motion.matches

    if (automatic && !manual && !hold) {
      elapsed += dt
      target = Math.max(open, autoPosition())
    }
    if (Math.abs(target - cut) > .00025) {
      cut = motion.matches ? target : between(cut, target, 1 - Math.exp(-dt / (manual ? 93 : 125)))
      draw()
    }
    if ((automatic && !hold) || Math.abs(target - cut) > .00025) schedule()
    else lastTime = 0
  }

  function locate(event) {
    const rect = frame.getBoundingClientRect()
    return (event.clientX - rect.left - (event.clientY - rect.top - rect.height / 2) * tilt) / rect.width
  }

  function move(value) {
    target = clamp(value, open, closed)
    if (motion.matches) {
      cut = target
      draw()
    } else schedule()
  }

  stage.addEventListener('pointermove', event => {
    if (!ready) return
    if (event.pointerType === 'mouse') {
      if (focusedControl()) return
      const value = locate(event)
      hover = value >= open && !event.target.closest('button, a')
      if (hover) move(value)
      else schedule()
      return
    }
    if (event.pointerId !== touch?.id) return
    if (!touch.dragging) {
      const dx = Math.abs(event.clientX - touch.x)
      if (dx < 8 || dx <= Math.abs(event.clientY - touch.y)) return
      touch.dragging = true
      stage.setPointerCapture(event.pointerId)
    }
    move(locate(event))
  })

  stage.addEventListener('pointerleave', () => {
    hover = false
    schedule()
  })

  stage.addEventListener('pointerdown', event => {
    if (!ready || event.pointerType === 'mouse' || event.target.closest('button, a')) return
    touch = {id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false}
  })

  function finishTouch(event) {
    if (event.pointerId !== touch?.id) return
    if (touch.dragging) holdUntil = performance.now() + 1800
    touch = null
    schedule()
  }

  stage.addEventListener('pointerup', finishTouch)
  stage.addEventListener('pointercancel', finishTouch)
  stage.addEventListener('lostpointercapture', event => {
    if (event.target === stage) finishTouch(event)
  })
  slider.addEventListener('input', () => {
    hover = false
    // Keep the native control's value in step with rapid key repeats.
    cut = target = between(closed, open, Number(slider.value) / 100)
    draw()
  })
  stage.addEventListener('focusin', () => { hover = false })
  stage.addEventListener('focusout', schedule)

  pause.addEventListener('click', () => {
    paused = !paused
    pause.toggleAttribute('data-paused', paused)
    pause.setAttribute('aria-label', paused ? 'Reanudar el movimiento de la casa' : 'Pausar el movimiento de la casa')
    if (paused) {
      target = cut
      stop()
    } else schedule()
  })

  function setMotionPreference() {
    pause.hidden = motion.matches
    if (motion.matches) {
      stop()
      cut = target = Math.max(open, rest)
      elapsed = 4650
      draw()
    } else schedule()
  }

  const geometry = new ResizeObserver(() => {
    readGeometry()
    if (ready) draw()
  })
  geometry.observe(frame)
  geometry.observe(document.querySelector('.heroCopy'))

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) schedule()
    else stop()
  }).observe(stage)

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
    else schedule()
  })

  motion.addEventListener('change', () => {
    if (ready) setMotionPreference()
  })

  async function loadInterior() {
    const interior = new Image(1860, 846)
    interior.alt = ''
    interior.decoding = 'async'
    interior.fetchPriority = 'low'
    interior.sizes = exterior.sizes
    interior.srcset = './corte-1024-2026.12.24-v11.webp 1024w, ./corte-1860-2026.12.24-v11.webp 1860w'
    interior.src = './corte-1860-2026.12.24-v11.webp'
    try {
      await interior.decode()
    } catch {
      return
    }
    readGeometry()
    setMotionPreference()
    draw()
    layer.append(interior)
    light.hidden = false
    ready = true
    schedule()
  }

  // Keep the exterior's request and initial paint ahead of the second image.
  exterior.decode().then(() => requestAnimationFrame(() => requestAnimationFrame(loadInterior)), () => {})
}
