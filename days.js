// Make both notes shareable, while keeping the same invitation gate as the album.
(() => {
  'use strict'
  const sheet = document.getElementById('day-note')
  const scroll = sheet.querySelector('.note-scroll')
  const plans = new Map(['sunday', 'monday'].map(day => ['#' + day, document.getElementById('plan-' + day)]))
  const shell = document.getElementById('wedding')
  const schedule = document.querySelector('#stay dl')
  const prepared = new WeakSet()

  // Keep each pet's shuffle separate. Only fetch alternate portraits on opening its note.
  function preparePet(button) {
    if (!button) return
    button.classList.remove('is-popping')
    if (prepared.has(button)) return
    prepared.add(button)
    const portrait = button.querySelector('svg')
    const image = portrait.querySelector('image')
    const edge = portrait.querySelector('path[id]')
    const name = button.querySelector('.pet-name').textContent
    const photos = Array.from(portrait.querySelectorAll('path[data-photo]'), path => ({
      src: path.dataset.photo, alt: path.dataset.alt, outline: path.getAttribute('d')
    }))
    let remaining = photos.slice()
    let current = {src: image.getAttribute('href'), alt: portrait.getAttribute('aria-label'), outline: edge.getAttribute('d')}
    photos.push(current)
    for (const photo of photos) {
      photo.preview = new Image()
      photo.preview.src = photo.src
    }

    let loading = false
    button.addEventListener('click', async () => {
      if (loading) return
      loading = true
      try {
        if (!remaining.length) remaining = photos.slice()
        while (remaining.length) {
          const choices = remaining.filter(p => p !== current)
          if (!choices.length) {
            remaining = []
            break
          }
          const next = choices[Math.floor(Math.random() * choices.length)]
          remaining.splice(remaining.indexOf(next), 1)
          // Keep the previous sticker visible if a file is slow or temporarily unavailable.
          try {
            if (next.preview.complete && !next.preview.naturalWidth) next.preview.src = next.src
            await next.preview.decode()
          } catch { continue }
          current = next
          edge.setAttribute('d', next.outline)
          image.setAttribute('href', next.src)
          portrait.setAttribute('aria-label', next.alt)
          button.setAttribute('aria-label', '换一张' + name + '的照片，当前是' + next.alt)
          button.classList.remove('is-popping')
          void button.offsetWidth
          button.classList.add('is-popping')
          break
        }
      } finally { loading = false }
    })
  }

  function showDay() {
    if (shell.hidden) return
    const selected = plans.get(location.hash)
    if (!selected) {
      if (sheet.hasAttribute('open')) sheet.querySelector('.close').click()
      return
    }
    for (const plan of plans.values()) plan.hidden = plan !== selected
    preparePet(selected.querySelector('.day-pet'))
    sheet.setAttribute('aria-labelledby', selected.getAttribute('aria-labelledby'))
    if (!sheet.hasAttribute('open')) {
      if (sheet.showModal) sheet.showModal()
      else sheet.setAttribute('open', '')
    }
    scroll.scrollTop = 0
    selected.querySelector('h3').focus({preventScroll: true})
  }

  // Flipping a note should not add a second Back step on a phone.
  sheet.querySelectorAll('.day-turn a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
      event.preventDefault()
      history.replaceState(history.state, '', link.hash)
      showDay()
    })
  })
  function onClose() {
    if (!sheet.hasAttribute('open') && plans.has(location.hash)) {
      history.replaceState(history.state, '', '#stay')
    }
  }
  sheet.addEventListener('close', onClose)
  if (!sheet.close) sheet.addEventListener('click', onClose)
  window.addEventListener('hashchange', showDay)

  function onEntry() {
    if (!plans.has(location.hash)) return
    // Let the invitation finish positioning the page before opening a direct link.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (shell.hidden || !plans.has(location.hash)) return
      schedule.scrollIntoView({block: 'center', behavior: 'instant'})
      showDay()
    }))
  }
  window.addEventListener('island:open', onEntry)
  if (!shell.hidden) onEntry()
})()
