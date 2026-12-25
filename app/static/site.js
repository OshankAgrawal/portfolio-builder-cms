const menu = document.querySelector('.toggle')
const nav = document.querySelector('#nav')
function openMenu(open) {
  if (!menu || !nav) return
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('open', open)
}
menu?.addEventListener('click', () => openMenu(!nav.classList.contains('open')))
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav?.classList.contains('open')) {
    openMenu(false)
    menu?.focus()
  }
})
document.addEventListener('click', e => {
  if (nav && menu && !nav.contains(e.target) && !menu.contains(e.target)) {
    openMenu(false)
  }
})
nav?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => openMenu(false))
})

// Scroll-spy for single-page landing sections
const sections = document.querySelectorAll('.scroll-section[id]')
const navLinks = document.querySelectorAll('#nav a[data-section]')
if (sections.length && navLinks.length && 'IntersectionObserver' in window) {
  const setActive = id => {
    navLinks.forEach(link => {
      const match = link.dataset.section === id
      link.classList.toggle('active', match)
      if (match) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    })
  }
  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id)
      })
    },
    { rootMargin: '-30% 0px -55% 0px', threshold: 0 }
  )
  sections.forEach(sec => observer.observe(sec))
}

// Concise project preview modal before opening dedicated case study page
const modal = document.getElementById('project-modal')
if (modal && typeof modal.showModal === 'function') {
  const mMeta = document.getElementById('modal-meta')
  const mImg = document.getElementById('modal-img')
  const mTitle = document.getElementById('modal-title')
  const mSummary = document.getElementById('modal-summary')
  const mProblem = document.getElementById('modal-problem')
  const mTags = document.getElementById('modal-tags')
  const mFull = document.getElementById('modal-full-link')
  const mDemo = document.getElementById('modal-demo-link')
  const mRepo = document.getElementById('modal-repo-link')
  let lastTrigger = null

  document.querySelectorAll('[data-project-preview]').forEach(card => {
    card.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
      event.preventDefault()
      lastTrigger = card
      const { slug, title, category, status, summary, problem, stack, repo, demo, image } = card.dataset
      const basePath = document.body.dataset.basePath || ''
      mMeta.textContent = `${category} · ${status}`
      mImg.src = image || `${basePath}/static/${slug}.svg`
      mImg.alt = `${title} architecture preview`
      mTitle.textContent = title
      mSummary.textContent = summary
      mProblem.textContent = problem
      mTags.innerHTML = ''
      ;(stack || '').split('|').filter(Boolean).forEach(tag => {
        const span = document.createElement('span')
        span.textContent = tag
        mTags.appendChild(span)
      })
      mFull.href = `/projects/${slug}`
      if (mDemo) {
        if (demo) {
          mDemo.href = demo
          mDemo.hidden = false
        } else {
          mDemo.hidden = true
        }
      }
      if (repo) {
        mRepo.href = repo
        mRepo.hidden = false
      } else {
        mRepo.hidden = true
      }
      modal.showModal()
    })
  })

  modal.querySelectorAll('[data-modal-close]').forEach(btn => {
    btn.addEventListener('click', () => modal.close())
  })
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close()
  })
  modal.addEventListener('close', () => {
    lastTrigger?.focus()
  })
}

// Prefill Resume request subject on inline contact form
const form = document.querySelector('form')
document.querySelectorAll('[data-prefill-subject]').forEach(btn => {
  btn.addEventListener('click', () => {
    if (!form) return
    form.elements.subject.value = btn.dataset.prefillSubject
    form.elements.name.focus()
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
  })
})

if (form) {
  const button = form.querySelector('button')
  const status = form.querySelector('[role=status]')
  button.disabled = false
  form.onsubmit = async event => {
    event.preventDefault()
    const isStatic = document.body.dataset.staticSite === 'true'
    const staticEndpoint = document.body.dataset.formEndpoint || ''
    const data = Object.fromEntries(new FormData(form))
    if (!data.subject?.trim()) delete data.subject
    form.querySelectorAll('label span').forEach(el => (el.textContent = ''))
    form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'))

    if (isStatic && !staticEndpoint) {
      status.textContent = 'Direct form delivery isn’t connected yet — please click LinkedIn, GitHub, or Email above to reach me directly.'
      return
    }

    button.disabled = true
    status.textContent = 'Sending…'
    try {
      const targetUrl = isStatic ? staticEndpoint : form.action
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await response.json().catch(() => ({}))
      if (response.ok && (isStatic || result.success)) {
        form.reset()
        status.textContent = result.message || 'Thanks! Your message has been sent.'
      } else {
        status.textContent = result.error?.message || 'Unable to send your message right now. Please use LinkedIn, GitHub, or Email below.'
        for (const [field, hint] of Object.entries(result.error?.fields || {})) {
          document.getElementById(field + '-error').textContent = hint
          form.elements[field].setAttribute('aria-invalid', 'true')
        }
        form.querySelector('[aria-invalid]')?.focus()
      }
    } catch {
      status.textContent = 'Couldn’t confirm delivery. Check your connection and try again.'
    } finally {
      button.disabled = false
    }
  }
}

const canvas = document.querySelector('canvas')
if (canvas) {
  const ctx = canvas.getContext('2d')
  const motion = document.querySelector('.motion')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let width, height, frame, last = 0, phase = 0, paused = reduced.matches
  const { sin, cos, PI } = Math
  function draw() {
    ctx.clearRect(0, 0, width, height)
    const mobile = innerWidth <= 680
    const scale = Math.min(width / 790, 1.4)
    ctx.fillStyle = 'rgba(100, 116, 139, 0.28)'
    for (let x = 0; x < width; x += 28) for (let y = 10; y < height; y += 28) ctx.fillRect(x, y, 1.5, 1.5)
    for (const [a, b] of [[0.31, 0.22], [0.87, 0.21], [0.43, 0.82], [0.91, 0.69]]) {
      ctx.fillStyle = 'rgba(234, 88, 12, 0.5)'
      ctx.fillRect(a * width - 5, b * height, 11, 1.4)
      ctx.fillRect(a * width, b * height - 5, 1.4, 11)
    }
    const cols = Math.min(210, Math.floor(width / 3.8))
    for (let row = 0; row < 76; row++) {
      const z = row / 75
      const warm = z > 0.34
      ctx.fillStyle = warm
        ? z > 0.76
          ? 'rgba(249, 115, 22, 0.68)'
          : z > 0.54
            ? 'rgba(234, 88, 12, 0.54)'
            : 'rgba(194, 65, 12, 0.38)'
        : 'rgba(71, 85, 105, 0.42)'
      const pulse = sin(phase + z * 4) * 0.036
      const twist = cos(phase * 0.65 + z * 5) * 0.045
      for (let i = 0; i < cols; i++) {
        const x = i / cols
        const u = mobile ? 0.16 + x * 0.84 : x
        const wave = sin(u * 8.7 + z * 3.9 - 1.85 + pulse * 7)
        const y =
          0.52 +
          (z - 0.5) * 0.28 +
          (0.135 + 0.1 * sin(z * PI)) * wave +
          0.088 * cos(13 * u - 5 * z + phase * 0.48) +
          twist
        const light = 0.5 + 0.5 * cos(z * 16 + u * 5 + phase)
        const size = (1.1 + light * 0.9 + z * 0.75) * (mobile ? 0.78 : scale)
        ctx.globalAlpha = (warm ? 0.72 : 0.54) * (0.6 + light * 0.5)
        ctx.fillRect(x * width, y * height, size, size)
      }
    }
    ctx.globalAlpha = 1
  }
  function animate(now) {
    if (now - last > 45) {
      phase += Math.min(now - last, 100) * 0.00042
      draw()
      last = now
    }
    frame = requestAnimationFrame(animate)
  }
  function update() {
    cancelAnimationFrame(frame)
    motion.hidden = reduced.matches
    motion.textContent = paused ? '▶' : 'Ⅱ'
    motion.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation')
    if (!paused && !document.hidden) frame = requestAnimationFrame(animate)
  }
  new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    draw()
  }).observe(canvas)
  motion.onclick = () => {
    paused = !paused
    update()
  }
  reduced.onchange = () => {
    paused = reduced.matches
    update()
  }
  document.addEventListener('visibilitychange', update)
  update()
}
