// The couple's six prints are independent of guest submissions, reactions and paging.
(() => {
  'use strict'
  const board = document.getElementById('board')
  const shell = document.getElementById('wedding')
  if (!board || !shell || new URLSearchParams(location.search).get('channel') === 'desk') return
  const photos = [
    ['evening', '云朵烧成了橘子色', '暮色里的火烧云和海湾'],
    ['summer', '海风和一杯冰饮', '捧着冰饮，在沙滩前看海'],
    ['together', '一起站在浪花里', '子豪和馨恬手牵手站在浪花里'],
    ['pair', '从晚霞到晴天', '黄昏的独角兽和晴天的敞篷车，两张海边合影'],
    ['breeze', '追着海浪跑', '海风吹起裙角，赤脚追着浪花跑'],
    ['amber', '落日里的侧影', '橙色晚霞前的侧影']
  ]
  const url = key => 'isle/' + key + '.webp'
  let strip, viewer
  function mount() {
    if (strip || shell.hidden) return
    strip = document.createElement('aside')
    strip.id = 'isle-picks'
    strip.setAttribute('aria-labelledby', 'picks-title')
    strip.innerHTML = `<div class="picks-line"><h3 id="picks-title">我们的海岛片段</h3>
      <span aria-hidden="true">C &amp; H</span><small>轻点照片看大图</small></div>
      <div class="picks-row"></div>`
    viewer = document.createElement('dialog')
    viewer.id = 'picks-view'
    viewer.setAttribute('aria-label', '我们的海岛片段')
    viewer.innerHTML = `<div class="ib-topline"><span class="picks-counter"></span>
      <a download>下载照片</a><button type="button" class="close" aria-label="关闭海岛片段">×</button></div>
      <div class="picks-photo"><img alt="" draggable="false"><button type="button" hidden>照片没能打开，点这里重试</button></div>
      <div class="ib-byline"><button type="button" aria-label="上一张海岛片段">←</button>
      <div aria-live="polite"><small>子豪和馨恬</small><p></p></div>
      <button type="button" aria-label="下一张海岛片段">→</button></div>`
    board.querySelector('#ib-card').before(strip)
    board.append(viewer)

    const row = strip.querySelector('.picks-row')
    const download = viewer.querySelector('a')
    const image = viewer.querySelector('img')
    const retry = viewer.querySelector('.picks-photo button')
    const [prev, next] = viewer.querySelectorAll('.ib-byline button')
    let selected = 0, start
    function show(index) {
      selected = (index + photos.length) % photos.length
      const [key, caption, description] = photos[selected]
      viewer.querySelector('.picks-counter').textContent = (selected + 1) + ' / ' + photos.length
      viewer.querySelector('p').textContent = caption
      image.hidden = false
      retry.hidden = true
      image.alt = description
      image.src = download.href = url(key)
      download.download = 'CH0301-' + key + '.webp'
    }
    function close() {
      if (viewer.close) viewer.close()
      else viewer.removeAttribute('open')
    }
    image.onerror = () => { image.hidden = true; retry.hidden = false }
    retry.onclick = () => show(selected)
    viewer.querySelector('.close').onclick = close
    viewer.onclick = e => { if (e.target === viewer) close() }
    prev.onclick = () => show(selected - 1)
    next.onclick = () => show(selected + 1)
    viewer.onkeydown = e => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowLeft') prev.click()
      else if (e.key === 'ArrowRight') next.click()
      else return
      e.preventDefault()
      e.stopPropagation()
    }
    image.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null
    }, { passive: true })
    image.addEventListener('touchcancel', () => { start = null }, { passive: true })
    image.addEventListener('touchend', e => {
      if (!start) return
      const dx = e.changedTouches[0].clientX - start.clientX
      const dy = e.changedTouches[0].clientY - start.clientY
      start = null
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(selected + (dx < 0 ? 1 : -1))
    }, { passive: true })
    photos.forEach(([key, caption], i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-haspopup', 'dialog')
      button.setAttribute('aria-label', '查看海岛片段，' + caption)
      const thumb = document.createElement('img')
      thumb.loading = 'lazy'
      thumb.decoding = 'async'
      thumb.alt = caption
      thumb.src = url(key)
      button.append(thumb)
      button.onclick = () => {
        if (shell.hidden) return
        show(i)
        if (viewer.showModal) viewer.showModal()
        else viewer.setAttribute('open', '')
      }
      row.append(button)
    })
  }
  window.addEventListener('island:open', mount)
  window.addEventListener('island:close', () => {
    if (!strip) return
    if (viewer.hasAttribute('open')) viewer.close?.()
    viewer.remove()
    strip.remove()
    viewer = strip = null
  })
  if (window.weddingRequest && !shell.hidden) mount()
})()
