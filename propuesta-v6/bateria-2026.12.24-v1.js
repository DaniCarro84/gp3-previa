(() => {
  const duration = 10
  const batteryTransfer = 5
  const svgNamespace = 'http://www.w3.org/2000/svg'
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const scenes = new Map()
  window.gpScenes = scenes

  function createScene(element) {
    const svg = element.querySelector('svg')
    const controls = element.querySelector('.gp-controls')
    const select = controls.querySelector('select')
    const button = controls.querySelector('button')
    let state = 0
    let time = 0
    let requested = !reduced.matches
    let visible = false
    let lastFrame
    let frameId

    const flows = Array.from(svg.querySelectorAll('path[data-flow]'), path => {
      const count = Number(path.dataset.count || 4)
      const readColors = value => value.split(',').map(color =>
        [0, 2, 4].map(index => parseInt(color.slice(index, index + 2), 16)))
      const colors = readColors(path.dataset.flow)
      const alternate = path.dataset.colorsAlt ? readColors(path.dataset.colorsAlt) : colors
      const group = document.createElementNS(svgNamespace, 'g')
      const mode = path.closest('[data-state-only]')
      if (mode) group.dataset.stateOnly = mode.dataset.stateOnly
      group.setAttribute('aria-hidden', 'true')
      const particles = Array.from({length: count}, () => {
        const circle = document.createElementNS(svgNamespace, 'circle')
        circle.setAttribute('r', path.dataset.radius || '6')
        circle.setAttribute('stroke', '#fffdf5')
        circle.setAttribute('stroke-width', '1.4')
        group.append(circle)
        return circle
      })
      svg.querySelector('[data-particles]').append(group)
      return {path, particles, colors, alternate, group,
        offset: Number(path.dataset.offset || 0),
        cycles: Number(path.dataset.cycles || 1)}
    })

    const meters = Array.from(svg.querySelectorAll('[data-meter]'), meter => ({
      node: meter,
      x: Number(meter.getAttribute('x')),
      y: Number(meter.getAttribute('y')),
      height: Number(meter.getAttribute('height')),
      width: Number(meter.getAttribute('width')),
      mode: meter.dataset.meter,
    }))

    const taxi = svg.querySelector('[data-taxi]')
    const batteryLabels = svg.querySelectorAll('[data-battery-label]')
    const batteryArrows = svg.querySelectorAll('[data-battery-arrow]')
    const batteryEndpoint = svg.querySelector('[data-battery-endpoint]')
    let activeBatteryRoute
    let rendered = false
    function render() {
      if (!rendered) {
        svg.querySelector('[data-meter-fallback]')?.remove()
        for (const meter of meters) meter.node.removeAttribute('visibility')
        rendered = true
      }
      const transfer = Math.min(time / batteryTransfer, 1)
      const batteryRoute = state
        ? (transfer < 1 ? 'discharge' : 'import')
        : (transfer < 1 ? 'charge' : 'export')
      if (batteryRoute !== activeBatteryRoute) {
        activeBatteryRoute = batteryRoute
        for (const flow of flows) {
          const route = flow.path.dataset.batteryRoute
          if (!route) continue
          const visibility = route === batteryRoute ? 'visible' : 'hidden'
          flow.path.setAttribute('visibility', visibility)
          flow.group.setAttribute('visibility', visibility)
        }
        for (const label of batteryLabels) {
          label.setAttribute('visibility', label.dataset.batteryLabel === batteryRoute ? 'visible' : 'hidden')
        }
        for (const arrow of batteryArrows) {
          arrow.setAttribute('visibility', arrow.dataset.batteryArrow === batteryRoute ? 'visible' : 'hidden')
        }
        batteryEndpoint?.setAttribute('visibility', transfer === 1 ? 'visible' : 'hidden')
      }
      for (const flow of flows) {
        if (flow.path.dataset.batteryRoute && flow.path.dataset.batteryRoute !== batteryRoute) continue
        if (flow.group.dataset.stateOnly !== undefined &&
            Number(flow.group.dataset.stateOnly) !== state) continue
        if (!flow.points) {
          const length = flow.path.getTotalLength()
          flow.points = Array.from({length: 129}, (_, index) =>
            flow.path.getPointAtLength(length * index / 128))
        }
        const colors = state === 1 ? flow.alternate : flow.colors
        flow.particles.forEach((circle, index) => {
          const fraction = (time / duration * flow.cycles + index / flow.particles.length + flow.offset) % 1
          const pointIndex = fraction * 128
          const a = flow.points[Math.floor(pointIndex)]
          const b = flow.points[Math.ceil(pointIndex)]
          const blend = pointIndex % 1
          circle.setAttribute('cx', (a.x + (b.x - a.x) * blend).toFixed(2))
          circle.setAttribute('cy', (a.y + (b.y - a.y) * blend).toFixed(2))
          const colorIndex = fraction * (colors.length - 1)
          const cold = colors[Math.floor(colorIndex)]
          const warm = colors[Math.ceil(colorIndex)]
          const color = cold.map((channel, i) => Math.round(channel + (warm[i] - channel) * (colorIndex % 1)))
          circle.setAttribute('fill', `rgb(${color.join(',')})`)
          circle.setAttribute('opacity', Math.min(1, fraction * 28, (1 - fraction) * 28).toFixed(2))
        })
      }
      const progress = time / duration
      if (taxi) {
        const distance = state ? 361 : 143
        taxi.setAttribute('transform', `translate(${distance * progress} 0)`)
      }
      for (const meter of meters) {
        if (meter.mode === 'receipt') {
          meter.node.setAttribute('width', meter.width * progress * (state ? .95 : .39))
        } else {
          const battery = state ? 1 - transfer : transfer
          meter.node.setAttribute('height', meter.height * battery)
          meter.node.setAttribute('y', meter.y + meter.height * (1 - battery))
        }
      }
    }

    function tick(timestamp) {
      frameId = undefined
      if (lastFrame !== undefined) time = (time + Math.min(timestamp - lastFrame, 50) / 1000) % duration
      lastFrame = timestamp
      render()
      sync()
    }

    function sync() {
      const label = requested ? 'Pausar' : 'Reproducir'
      if (button.textContent !== label) button.textContent = label
      if (requested && visible && !document.hidden) {
        if (frameId === undefined) frameId = requestAnimationFrame(tick)
      } else {
        cancelAnimationFrame(frameId)
        frameId = undefined
        lastFrame = undefined
      }
    }

    const player = {
      element,
      duration,
      get time() { return time },
      get state() { return state },
      pause() { requested = false; sync() },
      play() { requested = true; sync() },
      seek(seconds) {
        if (!Number.isFinite(seconds)) return
        player.pause()
        time = ((seconds % duration) + duration) % duration
        render()
      },
      setState(value) {
        if (value !== 0 && value !== 1) return
        if (state !== value) time = 0
        state = value
        element.dataset.state = String(state)
        select.value = String(state)
        render()
      },
      setVisible(value) { visible = value; sync() },
      sync,
    }

    button.addEventListener('click', () => requested ? player.pause() : player.play())
    select.addEventListener('change', () => player.setState(Number(select.value)))
    reduced.addEventListener('change', () => reduced.matches ? player.pause() : player.play())
    controls.hidden = false
    render()
    sync()
    return player
  }

  const byElement = new Map()
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) byElement.get(entry.target).setVisible(entry.isIntersecting)
  }, {threshold: .05}) : null
  for (const element of document.querySelectorAll('[data-gp-scene]')) {
    const player = createScene(element)
    byElement.set(element, player)
    scenes.set(element.dataset.gpScene, player)
    if (observer) observer.observe(element)
    else player.setVisible(true)
  }
  document.addEventListener('visibilitychange', () => {
    for (const player of byElement.values()) player.sync()
  })
})()
