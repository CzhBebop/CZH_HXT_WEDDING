(() => {
  'use strict'
  // The admin desk embeds this page solely for its API transport.
  if (window !== window.top || new URLSearchParams(location.search).get('channel') === 'desk') return
  const entry = document.getElementById('entry')
  const wedding = document.getElementById('wedding')
  const brand = document.querySelector('.mast .brand')
  if (!entry || !wedding || !brand) return

  const audio = document.createElement('audio')
  audio.id = 'island-music'
  audio.preload = 'none'
  audio.loop = true
  audio.src = 'assets/over-the-rainbow.mp3'
  audio.volume = 0.4
  document.body.append(audio)

  const choice = 'ch.music.off.v1'
  let automatic = true
  try { automatic = sessionStorage.getItem(choice) !== 'yes' } catch {}
  let attempt = 0

  function control(gate) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'music-toggle'
    button.setAttribute('aria-controls', audio.id)
    button.innerHTML = '<span class="music-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
      (gate ? '<em lang="en">Over the Rainbow</em>' : '') + '<span class="music-action"></span>'
    button.addEventListener('click', () => {
      const stop = !audio.paused && !audio.error
      automatic = false
      try {
        if (stop) sessionStorage.setItem(choice, 'yes')
        else sessionStorage.removeItem(choice)
      } catch {}
      if (stop) {
        ++attempt
        audio.pause()
        audio.currentTime = 0
        render()
      } else {
        start()
      }
    })
    return button
  }

  const gate = control(true)
  const site = control(false)
  entry.append(gate)
  brand.after(site)

  function render() {
    const active = !audio.paused && !audio.error
    const action = active ? '停止' : audio.error ? '重试' : '播放'
    for (const button of [gate, site]) {
      button.classList.toggle('music-on', active)
      button.querySelector('.music-action').textContent = action
      button.title = action + '背景音乐 · Over the Rainbow'
      button.setAttribute('aria-label', button.title)
    }
  }

  async function start() {
    const id = ++attempt
    try {
      if (audio.error) audio.load()
      const playing = audio.play()
      render()
      await playing
      if (id === attempt) automatic = false
    } catch {
      // A locked browser can retry synchronously on the next genuine gesture.
      if (id === attempt) render()
    }
  }

  function unlock(event) {
    if (automatic && audio.paused && !audio.error && !site.contains(event.target)) start()
  }
  audio.addEventListener('play', render)
  audio.addEventListener('playing', () => {
    automatic = false
    render()
  })
  audio.addEventListener('pause', render)
  audio.addEventListener('error', render)
  // Run before the asynchronous invitation check consumes user activation.
  entry.addEventListener('submit', unlock, true)
  wedding.addEventListener('click', unlock, true)
  wedding.addEventListener('touchend', unlock, {capture: true, passive: true})

  // Keep the header controls in place until the carousel has scrolled away.
  const hero = wedding.querySelector('.hero')
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(([view]) => {
      site.classList.toggle('music-floating', !view.isIntersecting && view.boundingClientRect.bottom <= 36)
    }, {rootMargin: '-36px 0px 0px'}).observe(hero)
  }
  render()
  if (automatic) start()
})()
