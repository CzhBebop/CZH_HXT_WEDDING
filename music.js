(() => {
  'use strict'
  // The admin desk embeds this page solely for its API transport.
  if (window !== window.top || new URLSearchParams(location.search).get('channel') === 'desk') return
  const entry = document.getElementById('entry')
  const wedding = document.getElementById('wedding')
  const brand = document.querySelector('.mast .brand')
  if (!entry || !wedding || !brand) return

  // The same bytes on both hosts. Never cache a partial response or a signed URL.
  const file = 'assets/over-the-rainbow.mp3'
  const bytes = 3382124
  const sha = 'fd410f04b3ecb9e12ea3c6107207881344fb9c126ab0b3538ecfc8b1011d0264'
  const signedPath = '/v1/storages/object/sign/ch0301-music/rainbow-' + sha.slice(0, 12) + '.mp3?token='
  const storage = 'https://planned-wallaby-d4f66zuk6d1e908c.api.tcloudbasegateway.cn'
  const cacheName = 'ch0301-track-v1'
  const key = new URL(file + '?sha=' + sha, location.href).href
  const choice = 'ch.music.off.v1'
  const audio = document.createElement('audio')
  audio.id = 'island-music'
  audio.loop = true
  document.body.append(audio)
  let wanted = true
  try { wanted = sessionStorage.getItem(choice) !== 'yes' } catch {}
  let state = 'idle', job, localURL, generation = 0
  let context, gain, resuming, fadeTimer, pauseTimer

  async function verify(blob) {
    if (blob.size !== bytes) throw Error('Incomplete track')
    if (window.crypto?.subtle) {
      const sum = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
      if (Array.from(new Uint8Array(sum), x => x.toString(16).padStart(2, '0')).join('') !== sha)
        throw Error('Unexpected track')
    }
    return blob.slice(0, bytes, 'audio/mpeg')
  }
  async function cached() {
    try {
      const cache = await caches.open(cacheName)
      const result = await cache.match(key)
      if (result) {
        try { return await verify(await result.blob()) }
        catch { await cache.delete(key) }
      }
    } catch {} // Private browsing may disable persistent storage.
  }
  async function save(blob) {
    try {
      const cache = await caches.open(cacheName)
      await cache.put(key, new Response(blob))
      for (const item of await cache.keys()) if (item.url !== key) await cache.delete(item)
    } catch {} // A full cache must not prevent playback.
  }
  async function download(url, signal) {
    // Limit idle time, not total time. A slow, progressing download is still useful.
    const request = new AbortController()
    const abort = () => request.abort()
    if (signal.aborted) throw Error('Stopped')
    signal.addEventListener('abort', abort, {once:true})
    let timeout
    const keepAlive = () => {
      clearTimeout(timeout)
      timeout = setTimeout(abort, 18000)
    }
    try {
      keepAlive()
      const response = await fetch(url, {
        signal:request.signal, credentials:'omit', referrerPolicy:'no-referrer'
      })
      if (response.status !== 200) throw Error('Unavailable track')
      if (!response.body?.getReader) {
        clearTimeout(timeout)
        timeout = setTimeout(abort, 180000)
        return await verify(await response.blob())
      }
      const reader = response.body.getReader(), pieces = []
      let length = 0
      for (;;) {
        const {done, value} = await reader.read()
        if (done) break
        length += value.length
        if (length > bytes) { abort(); throw Error('Oversized track') }
        pieces.push(value)
        keepAlive()
      }
      return await verify(new Blob(pieces))
    } finally {
      clearTimeout(timeout)
      signal.removeEventListener('abort', abort)
    }
  }
  async function fetchTrack(signal) {
    // Only ask the private bucket for a link after the normal invitation check.
    // The existing play button on the invitation screen still works independently.
    if (!wedding.hidden) {
      let timer
      try {
        const link = await Promise.race([
          window.weddingRequest('/guest/music'),
          new Promise((_, reject) => { timer = setTimeout(() => reject(Error('Link timeout')), 6000) })
        ])
        clearTimeout(timer)
        if (link?.path?.startsWith(signedPath)) return await download(storage + link.path, signal)
      } catch {
        // A gateway or storage failure should not interrupt the rest of the page.
      } finally { clearTimeout(timer) }
    }
    return download(file, signal)
  }

  // Reuse one media element and its local URL for every loop. No networked audio src.
  let cacheRead
  entry.addEventListener('input', () => {
    if (wanted && !localURL && !job && !cacheRead) cacheRead = cached()
  })
  async function prepare() {
    if (job || localURL || !wanted) return
    const task = new AbortController()
    job = task
    render('loading')
    try {
      let blob = await (cacheRead || cached())
      cacheRead = null
      if (!blob && !task.signal.aborted) {
        blob = await fetchTrack(task.signal)
        if (!task.signal.aborted) save(blob)
      }
      if (task.signal.aborted) return
      localURL = URL.createObjectURL(blob)
      audio.src = localURL
      play()
    } catch {
      if (!task.signal.aborted) render('retry')
    } finally {
      if (job === task) job = null
    }
  }

  // Use a gain node where available (including phones with read-only element volume).
  // The element streams from memory without decoding the entire song into a PCM buffer.
  function unlock() {
    if (!wanted) return
    const Audio = window.AudioContext || window.webkitAudioContext
    if (Audio && !context && audio.paused) {
      try {
        context = new Audio()
        const level = context.createGain()
        level.gain.value = 0
        level.connect(context.destination)
        context.createMediaElementSource(audio).connect(level)
        audio.volume = 1
        gain = level.gain
      } catch {}
    }
    if (gain && context.state !== 'running') resuming = context.resume().catch(() => {})
  }
  function fade(target, seconds) {
    clearInterval(fadeTimer)
    if (gain) {
      const now = context.currentTime
      const from = gain.value
      gain.cancelScheduledValues(now)
      gain.setValueAtTime(from, now)
      gain.linearRampToValueAtTime(target, now + seconds)
    } else {
      const from = audio.volume, start = performance.now()
      fadeTimer = setInterval(() => {
        const f = Math.min(1, (performance.now() - start) / (seconds * 1000))
        audio.volume = from + (target - from) * f
        if (f === 1) clearInterval(fadeTimer)
      }, 32)
    }
  }
  async function play() {
    if (!wanted || !localURL) return
    const id = ++generation
    clearTimeout(pauseTimer)
    if (audio.paused && !gain) audio.volume = 0
    render('starting')
    try {
      if (audio.error) audio.load()
      await audio.play()
      if (gain && context.state !== 'running' && resuming) {
        await Promise.race([resuming, new Promise(resolve => setTimeout(resolve, 1100))])
      }
      if (id !== generation) return
      if (gain && context.state !== 'running') {
        audio.pause()
        audio.currentTime = 0
        render('ready')
        return
      }
      fade(.4, 2.3)
      render('playing')
    } catch (e) {
      if (id === generation) render(e.name === 'NotAllowedError' ? 'ready' : 'retry')
    }
  }
  function stop() {
    generation++
    job?.abort()
    job = null
    clearTimeout(pauseTimer)
    render('idle')
    if (!audio.paused) {
      fade(0, .6)
      pauseTimer = setTimeout(() => {
        audio.pause()
        audio.currentTime = 0
      }, 620)
    }
  }
  function control(gate) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'music-toggle'
    button.setAttribute('aria-controls', audio.id)
    button.innerHTML = '<span class="music-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
      (gate ? '<em lang="en">Over the Rainbow</em>' : '') + '<span class="music-action"></span>'
    button.addEventListener('click', () => {
      wanted = !['loading','starting','playing'].includes(state)
      try {
        if (wanted) sessionStorage.removeItem(choice)
        else sessionStorage.setItem(choice, 'yes')
      } catch {}
      if (!wanted) return stop()
      unlock()
      if (localURL) play()
      else prepare()
    })
    return button
  }
  const gate = control(true)
  const site = control(false)
  entry.append(gate)
  brand.after(site)

  function render(next) {
    state = next
    const busy = state === 'loading' || state === 'starting'
    const action = busy || state === 'playing' ? '停止' : state === 'retry' ? '重试' : '播放'
    for (const button of [gate,site]) {
      button.classList.toggle('music-on', state === 'playing')
      button.classList.toggle('music-loading', busy)
      button.querySelector('.music-action').textContent = action
      button.title = busy ? '正在准备音乐，点击停止' : action + '背景音乐 · Over the Rainbow'
      button.setAttribute('aria-label', button.title)
    }
  }
  function gesture(event) {
    if (!event.isTrusted || !wanted || site.contains(event.target) || gate.contains(event.target)) return
    unlock()
    if (state === 'ready') play()
  }
  window.addEventListener('isle:gesture', () => {
    if (!wanted) return
    unlock()
    if (state === 'ready') play()
  })
  entry.addEventListener('submit', gesture, true)
  wedding.addEventListener('click', gesture, true)
  wedding.addEventListener('touchend', gesture, {capture:true, passive:true})
  window.addEventListener('island:open', () => {
    if (localURL && state === 'idle') play()
    else prepare()
  })
  window.addEventListener('island:close', stop)
  window.addEventListener('online', () => {
    if (wanted && state === 'retry' && !wedding.hidden && !localURL) prepare()
  })
  audio.addEventListener('pause', () => {
    if (state === 'playing' && audio.paused) {
      wanted = false
      render('idle')
    }
  })
  audio.addEventListener('error', () => { if (wanted) render('retry') })

  // Keep the header controls in place until the carousel has scrolled away.
  const hero = wedding.querySelector('.hero')
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(([view]) => {
      site.classList.toggle('music-floating', !view.isIntersecting && view.boundingClientRect.bottom <= 36)
    }, {rootMargin: '-36px 0px 0px'}).observe(hero)
  }
  render('idle')
  if (!wedding.hidden) prepare()
})()
