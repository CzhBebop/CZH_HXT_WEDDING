// The original invitation owns the guest ticket, music, forms and uploads.
;(() => {
 'use strict'
 const params=new URLSearchParams(location.search)
 if(window.isleHost||params.get('channel')==='desk'||params.has('check')||params.get('view')==='classic')return
 const by=id=>document.getElementById(id)
 const site=by('wedding'),area=by('isle-window'),bar=by('isle-return'),wait=by('isle-wait')
 const loader=window.islandLoader
 if(!site||!area||!bar||!window.weddingRequest)return
 const names={stay:'婚礼邀请',roam:'玩转海南',board:'岛上见闻',rsvp:'填写回执',notes:'留一句话'}
 const music=document.querySelector('.mast .music-toggle')
 const valid=key=>Object.prototype.hasOwnProperty.call(names,key)
 let frame=null,controls=null,section='',book=false,active=false
 const playing=()=>controls?.music(music?.classList.contains('music-on')?'playing':music?.classList.contains('music-loading')?'loading':'idle')
 if(music)new MutationObserver(playing).observe(music,{attributes:true,attributeFilter:['class']})
 const pause=()=>controls?.pause(area.hidden||document.hidden||!!site.querySelector('dialog[open]'))
 document.addEventListener('visibilitychange',pause)
 function discard(){
   frame?.remove()
   frame=controls=null
 }
 // Count the island document, its CSS/scripts, scene setup, backdrop and
 // first paint. Observe the browser's own downloads, including cache hits.
 const resources=doc=>[...doc.querySelectorAll('link[rel="stylesheet"],script[src]')]
 function downloaded(){
   const doc=frame?.contentDocument
   if(controls||!doc||doc.readyState==='loading'||!doc.getElementById('app'))return
   const files=resources(doc)
   const entries=doc.defaultView.performance.getEntriesByType?.('resource')||[]
   const loaded=new Set(entries.filter(e=>!e.responseStatus||e.responseStatus<400).map(e=>e.name))
   const count=files.filter(el=>loaded.has(el.src||el.href)).length
   loader.progress(Math.round(100*(1+count)/(files.length+4)))
 }
 function mount(){
   if(frame)return
   wait.hidden=false
   loader.run((n,failed)=>{
     discard()
     const current=frame=document.createElement('iframe')
     current.inert=true
     current.title='三月，海棠湾见 · 互动海岛'
     current.id='isle-frame'
     current.allow='autoplay; fullscreen'
     current.src='isle/view.html?v=2'+(n?'&retry='+n:'')
     current.onerror=failed
     // Browsers can fire load even for an error document. The view normally
     // calls ready() from its deferred script, before this event.
     current.onload=()=>{if(current===frame&&!controls)failed()}
     area.prepend(current)
   },20000,downloaded)
 }
 function reveal(current){
   if(!active||frame!==current)return
   current.inert=false
   if(wait.contains(document.activeElement))current.focus({preventScroll:true})
   wait.hidden=true
 }
 function clear(){
   site.classList.remove('isle-on','isle-single','isle-book')
   if(section)by(section)?.classList.remove('isle-selected')
   section=''
 }
 function render(key,full=false){
   if(!active)return
   clear()
   const scene=key==='isle'
   book=full||key==='top'
   area.hidden=!scene
   bar.hidden=scene
   if(scene){
     site.classList.add('isle-on')
     mount()
   }else{
     if(!wait.hidden){loader.stop();discard()}
     site.classList.add(book?'isle-book':'isle-single')
     if(valid(key)){
       section=key
       by(key).classList.add('isle-selected')
     }
     by('to-book').hidden=book
     by('isle-title').textContent=book?'海棠湾 · 2027.03.01':names[key]
     by('to-house').focus({preventScroll:true})
   }
   pause()
   if(book&&section)by(section).scrollIntoView({block:'start',behavior:'instant'})
   else window.scrollTo({top:0,behavior:'instant'})
 }
 function open(key,replace=false){
   if(!active)return
   if(key==='gate')return by('exit-island').click()
   if(key==='letter'||key==='credits'){
     const btn=document.querySelector(key==='letter'?'[data-letter]':'[data-open="photos"]')
     btn?.click()
     pause()
     return
   }
   if(key==='sunday'||key==='monday'){location.hash=key;return}
   if(key!=='top'&&key!=='isle'&&!valid(key))return
   history[replace?'replaceState':'pushState']({isleBook:key==='top'},'',key==='isle'?location.pathname+location.search:'#'+key)
   render(key)
 }
 function route(){
   if(!active)return
   const id=location.hash.slice(1)
   if(id==='sunday'||id==='monday'){
     if(section!=='stay')render('stay',book)
     return
   }
   // Only an explicit in-page choice opens the full invitation. Shared
   // links may carry an unrelated fragment, or a stale bookmark for #top.
   if(valid(id))return render(id,!!history.state?.isleBook)
   if(id==='top'&&frame&&history.state?.isleBook)return render('top')
   render('isle')
 }
 for(const id of ['letter','photos','day-note']){
   by(id)?.addEventListener('close',()=>{if(active)pause()})
 }
 window.isleHost={
   open,ready(c,sky){
     if(!frame||!active)return
     controls=c
     playing()
     pause()
     const current=frame,back=current.contentDocument.getElementById('back')
     const total=resources(current.contentDocument).length+4
     loader.progress(Math.round(100*(total-2)/total))
     const painted=()=>{
       if(frame!==current)return
       loader.progress(Math.round(100*(total-1)/total))
       requestAnimationFrame(()=>requestAnimationFrame(()=>{
         if(frame!==current)return
         loader.stop()
         loader.progress(100)
         setTimeout(()=>reveal(current),160)
       }))
     }
     if(back?.hidden&&sky)return sky.then(painted)
     if(!back||back.hidden||back.naturalWidth)return painted()
     if(back.complete)return current.onerror()
     back.addEventListener('load',painted,{once:true})
     back.addEventListener('error',current.onerror,{once:true})
   },
   gesture(){window.dispatchEvent(new Event('isle:gesture'))},
   toggleMusic(){music?.click()},
   treats(fields){return window.weddingRequest('/guest/treats',fields)}
 }
 by('to-house').onclick=()=>open('isle',true)
 by('to-book').onclick=()=>open('top')
 // Let the day-note script handle its own history and modal transitions.
 site.addEventListener('click',e=>{
   const link=e.target.closest('a[href^="#"]')
   if(!link||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
   const key=link.hash.slice(1)
   if(!valid(key)&&key!=='top')return
   e.preventDefault()
   history.pushState({isleBook:book||key==='top'},'',link.hash)
   render(key,book)
 })
 window.addEventListener('hashchange',route)
 function enter(){active=true;route()}
 window.addEventListener('island:open',enter)
 window.addEventListener('island:close',()=>{
   active=false
   controls?.pause(true)
   discard()
   area.hidden=bar.hidden=true
   clear()
 })
 if(!site.hidden)enter()
})()
