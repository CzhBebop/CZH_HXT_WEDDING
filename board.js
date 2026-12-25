(() => {
 'use strict'
 const id = key => document.getElementById('ib-' + key)
 const frame = document.getElementById('board-frame'), compose = id('compose'), viewer = id('view')
 const jpeg = bytes => 'data:image/jpeg;base64,' + bytes
 // The first 11 board photos were flattened with a credit before upload.
 // Limit the display crop to that batch. Never modify stored or cached bytes.
 const firstBatchStart = Date.parse('2026-12-23T08:31:00Z')
 const firstBatchEnd = Date.parse('2026-12-23T09:23:06Z')
 const hasPrintedCredit = item => item.sent >= firstBatchStart && item.sent < firstBatchEnd
 async function withoutPrintedCredit(bytes, thumbnail = false) {
  const image = new Image()
  const url = bytes instanceof Blob ? URL.createObjectURL(bytes) : null
  const canvas = document.createElement('canvas')
  try {
   await new Promise((resolve,reject) => {
    image.onload = resolve
    image.onerror = () => reject(Error())
    image.src = url || jpeg(bytes)
   })
   const w = image.naturalWidth, h = image.naturalHeight
   // Margin and type size in the old uploader were relative to the long edge.
   const height = h - Math.ceil(Math.max(w,h) * .054)
   if (height < 1) throw Error()
   canvas.width = w
   canvas.height = height
   canvas.getContext('2d').drawImage(image,0,0)
   if (thumbnail) return canvas.toDataURL('image/jpeg',.98)
   return await new Promise((resolve,reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(Error()),'image/jpeg',.99)
   })
  } finally {
   if (url) URL.revokeObjectURL(url)
   canvas.width = 0
  }
 }
 const el = (tag, text = '') => {
  const node = document.createElement(tag)
  node.textContent = text
  return node
 }
 const show = dialog => {
  if (dialog.showModal) dialog.showModal()
  else dialog.setAttribute('open','')
  dialog.scrollTop = 0
 }
 const close = dialog => {
  if (dialog.close) dialog.close()
  else { dialog.removeAttribute('open'); dialog.dispatchEvent(new Event('close')) }
 }
 for (const dialog of [viewer, compose]) {
  dialog.querySelector('.close').addEventListener('click', () => { if(dialog.hasAttribute('open')) close(dialog) })
 }
 const say = (key, message = '', failed = false) => {
  id(key).textContent = message
  id(key).classList.toggle('error',failed)
 }
 const errorText = (error, fallback) => /[\u3400-\u9fff]/.test(error?.message || '') ? error.message.slice(0,130) : fallback
 let active = false, session = 0, listing = 0, looking = 0, busy = false
 let observer = null
 function stopObserving() {
  observer?.disconnect()
  observer = null
 }
 let page = 1, pages = 1, items = [], total = 0, index = 0
 const grid = id('grid')
 // A browser can change its own reaction without entering a name. Never reuse the RSVP key.
 const symbols = ['❤️','😂','😍','😮','👏','😭']
 const labels = ['喜欢','笑哭','心动','惊喜','鼓掌','感动']
 const visitor = (() => {
  const storageKey = 'ch.island.reactions.v1'
  const fresh = newKey()
  for (const name of ['localStorage','sessionStorage']) {
   try {
    const storage = window[name], value = storage.getItem(storageKey)
    if (/^[0-9a-f]{64}$/.test(value || '')) return value
    storage.setItem(storageKey,fresh)
    return fresh
   } catch {}
  }
  return fresh
 })()
 let sort = 'latest', interactive = false, opened = null, lookingAt = null
 const bar = el('div'), modes = [['latest','最新'],['hot','最热']]
 bar.id = 'ib-sort'
 bar.hidden = true
 bar.setAttribute('role','group')
 bar.setAttribute('aria-label','照片排序，最热按表情总数排列')
 const tip = id('meta').lastElementChild
 for (const [value,title] of modes) {
  const b = el('button',title)
  b.type = 'button'
  b.dataset.sort = value
  b.title = value === 'hot' ? '按收到的表情总数排序' : '按照片上传时间排序'
  b.onclick = () => list(1,'turn',value)
  bar.append(b)
 }
 id('meta').append(bar)
 function validVotes(data) {
  return Array.isArray(data.reactions) && data.reactions.length === symbols.length &&
   data.reactions.every(n => Number.isSafeInteger(n) && n >= 0) &&
   Number.isInteger(data.mine) && data.mine >= -1 && data.mine < symbols.length &&
   data.heat === data.reactions.reduce((sum,n) => sum+n,0)
 }
 function collapse(focus = false) {
  if (!opened) return
  opened.panel.hidden = true
  opened.toggle.setAttribute('aria-expanded','false')
  if (focus) opened.toggle.focus({preventScroll:true})
  opened = null
 }
 document.addEventListener('click',e => {
  if (opened && !opened.panel.contains(e.target) && !opened.toggle.contains(e.target)) collapse()
 })
 document.addEventListener('keydown',e => { if (e.key === 'Escape') collapse(true) })
 function picker(item, detail) {
  const panel = el('div'), row = el('div'), note = el('p')
  panel.className = 'ib-reactions'
  row.setAttribute('role','group')
  row.setAttribute('aria-label','给' + item.name + '的照片留个表情')
  note.setAttribute('role','status')
  symbols.forEach((icon,i) => {
   const b = el('button')
   b.type = 'button'
   b.dataset.reaction = i
   b.append(el('span',icon),el('small'))
   b.onclick = () => react(item,i)
   row.append(b)
  })
  panel.append(row,note)
  function update() {
   Array.from(row.children).forEach((b,i) => {
    const pressed = item.mine === i
    b.setAttribute('aria-pressed', String(pressed))
    b.setAttribute('aria-label', labels[i] + '，' + item.reactions[i] + ' 个' + (pressed ? '，再次点击取消' : ''))
    b.lastElementChild.textContent = item.reactions[i]
    b.disabled = busy || item.sending
   })
   const prompt = item.mine === -1 ? '选一个表情回应这张照片' : '再点一次取消，也可以换一个'
   note.textContent = item.sending ? '正在送出…' : item.problem || ((detail ? '热度 ' + item.heat + '　·　' : '') + prompt)
   note.classList.toggle('error',!!item.problem)
  }
  return {panel,item,update}
 }
 const cards = new Map()
 function addReactions(item,button,i) {
  const card = el('article'), toggle = el('button'), heat = el('span'), popular = el('span'), action = el('span')
  const menu = picker(item,false)
  card.className = 'ib-card'
  menu.panel.hidden = true
  menu.panel.id = 'ib-reactions-' + i
  toggle.type = 'button'
  toggle.className = 'ib-respond'
  toggle.setAttribute('aria-controls',menu.panel.id)
  toggle.setAttribute('aria-expanded','false')
  toggle.append(heat,popular,action)
  menu.toggle = toggle
  toggle.onclick = e => {
   if (opened === menu) { collapse(); return }
   collapse()
   opened = menu
   menu.panel.hidden = false
   toggle.setAttribute('aria-expanded','true')
   if (!e.detail) menu.panel.querySelector('button').focus({preventScroll:true})
  }
  card.append(button,toggle,menu.panel)
  grid.append(card)
  cards.set(item,() => {
   heat.textContent = '热度 ' + item.heat
   const top = symbols.map((_,n) => n).filter(n => item.reactions[n] && n !== item.mine)
    .sort((a,b) => item.reactions[b]-item.reactions[a]).slice(0,2)
   popular.textContent = top.map(n => symbols[n]).join('')
   action.textContent = item.mine === -1 ? '＋ 表情' : symbols[item.mine] + ' ✓'
   toggle.classList.toggle('ib-mine',item.mine !== -1)
   toggle.setAttribute('aria-label',item.name + '的照片，热度 ' + item.heat + '，' +
    (item.mine === -1 ? '留个表情' : '已选' + labels[item.mine] + '，更换或取消表情'))
   toggle.disabled = busy
   menu.update()
  })
 }
 function voting() { return items.some(item => item.sending) }
 async function react(item,i) {
  if (!active || busy || !interactive || item.sending || !items.includes(item)) return
  const reaction = item.mine === i ? -1 : i
  item.sending = true
  item.problem = ''
  paging()
  try {
   const answer = await window.weddingRequest('/guest/react',{id:item.id,visitor,reaction})
   if (!items.includes(item) || !active) return
   if (!answer.ok || !validVotes(answer)) throw Error()
   item.mine = answer.mine
   item.heat = answer.heat
   item.reactions = answer.reactions
   // Keep the current order while the guest is browsing. Sort on the next list request.
  } catch (error) {
   if (!items.includes(item) || !active) return
   if (error?.status === 404) {
    removePhoto()
    return
   }
   item.problem = errorText(error,'表情暂时没送到，请稍后再试。')
  } finally {
   item.sending = false
   if (items.includes(item)) paging()
  }
 }
 function removePhoto() {
  // Do not keep a hidden or deleted photo visible if the refresh itself fails.
  if (viewer.hasAttribute('open')) close(viewer)
  blankPhoto()
  items = []
  render()
  id('card').hidden = true
  list(page)
 }
 function paging() {
  const locked = busy || voting()
  id('before').disabled = locked || page <= 1
  id('after').disabled = locked || page >= pages
  id('refresh').disabled = locked || !active
  id('prev').disabled = busy || (index === 0 && (page === 1 || locked))
  id('next').disabled = busy || (index >= items.length - 1 && (page >= pages || locked))
  for (const button of bar.children) {
   button.disabled = locked
   button.setAttribute('aria-pressed',String(button.dataset.sort === sort))
  }
  for (const update of cards.values()) update()
  lookingAt?.update()
 }
 function render() {
  collapse()
  cards.clear()
  grid.replaceChildren()
  frame.classList.toggle('ib-empty', !items.length)
  id('card').hidden = !!items.length
  id('gallery').hidden = !items.length
  id('count').textContent = '共 ' + total + ' 张'
  bar.hidden = !interactive
  tip.hidden = interactive
  id('page').textContent = page + ' / ' + pages
  id('pager').hidden = pages <= 1
  items.forEach((item, i) => {
   const button = el('button'), img = el('img')
   button.type = 'button'
   button.className = 'ib-print'
   button.setAttribute('aria-label','查看' + item.name + '的照片，' + (item.caption || '第 ' + (i+1) + ' 张'))
   img.alt = ''
   img.draggable = false
   if (hasPrintedCredit(item)) {
    withoutPrintedCredit(item.thumb,true).then(src => { img.src = src })
     .catch(() => { img.alt = '轻点查看大图' })
   } else img.src = jpeg(item.thumb)
   button.append(img, el('span','摄影 · ' + item.name))
   button.onclick = () => {
    if (busy || !active) return
    collapse()
    show(viewer)
    viewPhoto(i)
   }
   if (interactive) addReactions(item,button,i)
   else grid.append(button)
  })
 }
 async function list(n, mode = '', order = sort) {
  if (!active || busy || voting()) return
  collapse()
  stopObserving()
  const ticket = ++listing
  busy = true
  paging()
  say('status','正在取回岛上见闻…')
  try {
   const data = await window.weddingRequest('/guest/gallery',{page:n,sort:order,visitor})
   if (ticket !== listing || !active) return
   if (!Array.isArray(data.items) || data.items.some(item => item.state !== 'published')) throw Error()
   items = data.items
   interactive = data.reactionsEnabled === true && items.every(validVotes)
   sort = interactive ? order : 'latest'
   page = data.page || 1
   pages = data.pages || 1
   total = data.total
   render()
   say('status')
   if (!items.length && viewer.hasAttribute('open')) close(viewer)
   else if (mode === 'turn' && items.length) {
    id('meta').focus({preventScroll:true})
    id('meta').scrollIntoView({block:'start'})
   } else if (mode && viewer.hasAttribute('open')) viewPhoto(mode === 'back' ? items.length-1 : 0)
  } catch (error) {
   if (ticket !== listing) return
   const msg = errorText(error,'暂时没取到照片，请稍后刷新展板。')
   say('status',msg,true)
   if (viewer.hasAttribute('open')) say('loading',msg,true)
  } finally {
   if (ticket === listing) { busy = false; paging() }
  }
 }
 id('refresh').onclick = () => list(1)
 id('before').onclick = () => list(page-1,'turn')
 id('after').onclick = () => list(page+1,'turn')
 const large = id('large'), download = id('download')
 let request, shareFile, objectURL
 // Save the same approved JPEG that is on display. The byline stays outside the image.
 const ios = /iP(hone|ad|od)/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
 const inWeChat = /MicroMessenger/i.test(navigator.userAgent)
 function shareablePhoto(bytes) {
  if ((ios || inWeChat) && navigator.canShare && navigator.share) {
   try {
    const file = new File([bytes],download.download,{type:'image/jpeg'})
    if (navigator.canShare({files:[file]})) return file
   } catch {}
  }
  return null
 }
 download.onclick = async event => {
  if (!active || !viewer.hasAttribute('open') || download.hidden || large.hidden) {
   event.preventDefault()
   return
  }
  // iOS lets the guest save to Photos via the native share sheet.
  if (shareFile) {
   const ticket = looking
   event.preventDefault()
   try {
    await navigator.share({files:[shareFile]})
    return
   } catch (error) {
    if (ticket !== looking || error.name === 'AbortError') return
   }
  }
  if (inWeChat || !('download' in HTMLAnchorElement.prototype)) event.preventDefault()
  if (event.defaultPrevented) say('save-tip','长按下方照片，选择「保存图片」。')
  else if (navigator.maxTouchPoints > 0) say('save-tip','也可以长按照片，选择「保存图片」。')
 }
 function blankPhoto() {
  ++looking
  request?.abort()
  request = shareFile = null
  lookingAt?.panel.remove()
  lookingAt = null
  download.hidden = true
  download.removeAttribute('href')
  say('save-tip')
  large.hidden = true
  large.removeAttribute('src')
  if (objectURL) URL.revokeObjectURL(objectURL)
  objectURL = null
  large.alt = ''
  id('reload').hidden = true
  for (const key of ['author','story','position','loading']) id(key).textContent = ''
 }
 viewer.addEventListener('close',blankPhoto)
 async function viewPhoto(i) {
  if (!active || !items[i]) return
  blankPhoto()
  index = i
  const ticket = looking, item = items[i]
  paging()
  id('position').textContent = ((page-1)*6+i+1) + ' / ' + total
  say('loading','正在加载照片…')
  try {
   request = new AbortController()
   const result = await window.weddingRequest('/guest/photo',{id:item.id,signal:request.signal})
   if (result.state !== 'published' || !result.photo) throw Error()
   if (ticket !== looking || !viewer.hasAttribute('open')) return
   if (hasPrintedCredit(item)) {
    result.photo = await withoutPrintedCredit(result.photo)
    if (ticket !== looking || !viewer.hasAttribute('open')) return
   }
   download.download = 'CH0301-' + item.id.replace(/[^a-z0-9]/gi,'').slice(0,12) + '.jpg'
   if (result.photo instanceof Blob) {
    shareFile = shareablePhoto(result.photo)
    if (inWeChat && !shareFile) {
     // Keep long-press save working in embedded browsers without native file sharing.
     const data = await new Promise((resolve,reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reader.onabort = () => reject(Error())
      reader.readAsDataURL(result.photo)
     })
     if (ticket !== looking || !viewer.hasAttribute('open')) return
     large.src = data
    } else {
     objectURL = URL.createObjectURL(result.photo)
     large.src = objectURL
    }
   } else {
    large.src = jpeg(result.photo)
    if ((ios || inWeChat) && navigator.canShare && navigator.share)
     shareFile = shareablePhoto(Uint8Array.from(atob(result.photo), char => char.charCodeAt(0)))
   }
   if (large.decode) await large.decode()
   if (ticket !== looking || !viewer.hasAttribute('open')) return
   large.alt = result.caption || result.name + '拍摄的照片'
   large.hidden = false
   download.href = large.src
   download.hidden = false
   id('author').textContent = '摄影 · ' + result.name
   id('story').textContent = result.caption || ''
   if (interactive) {
    lookingAt = picker(item,true)
    lookingAt.update()
    viewer.append(lookingAt.panel)
   }
   say('loading')
  } catch (error) {
   if (ticket !== looking) return
   say('loading',errorText(error,'暂时无法查看这张照片。'))
   id('reload').hidden = false
   if (error?.status === 404) removePhoto()
  }
 }
 function move(step) {
  if (!active || busy || id(step < 0 ? 'prev':'next').disabled) return
  const to = index + step
  if (items[to]) viewPhoto(to)
  else {
   blankPhoto()
   say('loading','正在翻页…')
   list(page + step, step < 0 ? 'back':'forward')
  }
 }
 id('reload').onclick = () => viewPhoto(index)
 id('prev').onclick = () => move(-1)
 id('next').onclick = () => move(1)
 viewer.addEventListener('keydown', event => {
  if (['ArrowLeft','ArrowRight'].includes(event.key)) {
   event.preventDefault()
   move(event.key === 'ArrowLeft' ? -1:1)
  }
 })
 let touch
 id('lightbox').addEventListener('touchstart', e => {touch = e.touches.length === 1 ? e.touches[0] : null}, {passive:true})
 id('lightbox').addEventListener('touchend', e => {
  if (!touch) return
  const end = e.changedTouches[0], dx = end.clientX - touch.clientX
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(end.clientY - touch.clientY)*1.5) move(dx < 0 ? 1:-1)
  touch = null
 }, {passive:true})

 const files = id('files'), name = id('name'), caption = id('caption')
 let batch = [], sending = false, started = false
 const key = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2,'0')).join('')
 function controls() {
  const left = batch.filter(entry => !entry.ok).length
  const complete = started && !left
  id('open').disabled = !active
  id('open').querySelector('span').textContent = sending ? '查看上传进度' : started && !complete ? '继续投稿' : '分享我的照片'
  name.readOnly = caption.readOnly = started
  id('add').hidden = started || batch.length >= 9
  id('add').textContent = batch.length ? '＋　继续添加（' + batch.length + '/9）' : '＋　选择照片'
  id('types').hidden = started
  id('reset').hidden = !started || sending
  id('submit').disabled = !batch.length || sending || !active
  id('submit').textContent = sending ? '正在上传…' : complete ? '完成' : started ? '重试未成功的 ' + left + ' 张' : batch.length ? '提交 ' + left + ' 张照片审核' : '提交审核'
  batch.forEach(entry => {entry.remove.hidden = started})
 }
 function reset() {
  batch.forEach(entry => URL.revokeObjectURL(entry.url))
  batch = []
  sending = started = false
  id('chosen').replaceChildren()
  files.value = caption.value = ''
  say('progress')
  controls()
 }
 id('open').onclick = () => { if (active) show(compose) }
 id('reset').onclick = () => { reset(); compose.scrollTop = 0 }
 id('add').onclick = () => { if (active && !started) files.click() }
 files.onchange = () => {
  if (!active || started) return
  let skipped = 0
  for (const file of files.files) {
   if (batch.length >= 9 || !file.size || file.size > 20*1024*1024 ||
       !(/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name))) {
    skipped++
    continue
   }
   const box = el('figure'), img = el('img'), remove = el('button','×'), status = el('figcaption')
   const entry = { file, key:key(), url:URL.createObjectURL(file), img, status, remove }
   batch.push(entry)
   img.alt = file.name
   img.onerror = () => {img.hidden=true; if(!started) status.textContent='已选择 · 待转换'}
   img.src = entry.url
   remove.type = 'button'
   remove.setAttribute('aria-label','移除 ' + file.name)
   remove.onclick = () => {
    if (started) return
    URL.revokeObjectURL(entry.url)
    batch = batch.filter(other => other !== entry)
    box.remove()
    say('progress')
    controls()
   }
   box.append(img,remove,status)
   id('chosen').append(box)
  }
  files.value = ''
  say('progress',skipped ? skipped + ' 张未添加，请检查照片数量、大小和格式。' : '',!!skipped)
  controls()
 }
 name.oninput = () => name.setCustomValidity('')
 id('form').onsubmit = async event => {
  event.preventDefault()
  if (sending || !active || !batch.length) return
  if (batch.every(entry => entry.ok)) { reset(); close(compose); return }
  const author = name.value.trim(), story = caption.value.trim()
  if (!author) { name.setCustomValidity('请填写摄影师姓名。'); name.reportValidity(); return }
  const ticket = session
  sending = started = true
  controls()
  for (const [i,entry] of batch.entries()) {
   if (entry.ok) continue
   say('progress','正在上传第 ' + (i+1) + ' / ' + batch.length + ' 张，请勿刷新或离开页面。')
   entry.status.className = ''
   entry.status.textContent = '处理中…'
   try {
    const {photo,thumb} = await window.prepareIslandPhoto(entry.file,'board')
    if (ticket !== session) return
    entry.img.src = jpeg(thumb); entry.img.hidden=false
    entry.status.textContent = '上传中…'
    const result = await window.weddingRequest('/guest/upload',{name:author,caption:story,photo,thumb,key:entry.key,onProgress:(n,count)=>{ entry.status.textContent = n===count?'保存中…':Math.round(n*100/count)+'%' }})
    if (ticket !== session) return
    if (!result.ok) throw Error()
    entry.ok = true
    entry.status.textContent = '已送审'
   } catch (error) {
    if (ticket !== session) return
    entry.status.className = 'ib-failed'
    entry.status.textContent = errorText(error,'未成功，请重试')
   }
  }
  sending = false
  const done = batch.filter(entry => entry.ok).length
  const left = batch.length - done
  say('progress',left ? done + ' 张已送审，' + left + ' 张未成功。可单独重试未成功的照片。' : '收到 ' + done + ' 张照片啦！等新人审核通过，就会出现在展板上。',!!left)
  controls()
 }
 function activate() {
  if (active) return
  active = true
  controls()
  paging()
  if (location.hash === '#board' || !window.IntersectionObserver) {
   list(1)
   return
  }
  observer = new IntersectionObserver((entries, source) => {
   if (source === observer && entries.some(entry => entry.isIntersecting)) list(1)
  }, {rootMargin:'500px'})
  observer.observe(frame)
 }
 window.addEventListener('island:open', activate)
 // A cached guest session may already be open by the time this script arrives.
 if (window.weddingRequest && !document.getElementById('wedding').hidden) activate()
 window.addEventListener('island:close', () => {
  stopObserving()
  active = busy = false
  ++session
  ++listing
  for (const dialog of [viewer,compose]) if (dialog.hasAttribute('open')) close(dialog)
  blankPhoto()
  name.value = ''
  name.setCustomValidity('')
  reset()
  items = []
  sort = 'latest'
  interactive = false
  page = pages = 1
  total = index = 0
  render()
  id('card').hidden = true
  frame.classList.remove('ib-empty')
  say('status')
  paging()
 })
})()
