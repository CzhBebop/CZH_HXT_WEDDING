// Make both notes shareable, while keeping the same invitation gate as the album.
(() => {
  'use strict'
  const sheet = document.getElementById('day-note')
  const scroll = sheet.querySelector('.note-scroll')
  const plans = new Map(['sunday', 'monday'].map(day => ['#' + day, document.getElementById('plan-' + day)]))
  const shell = document.getElementById('wedding')
  const schedule = document.querySelector('#stay dl')

  function showDay() {
    if (shell.hidden) return
    const selected = plans.get(location.hash)
    if (!selected) {
      if (sheet.hasAttribute('open')) sheet.querySelector('.close').click()
      return
    }
    for (const plan of plans.values()) plan.hidden = plan !== selected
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
