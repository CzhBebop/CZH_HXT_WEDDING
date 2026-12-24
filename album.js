// The existing site handles swipes, direct slide selection and the responsive cover.
// Treat its pressed button as the single source of truth for the album.
(() => {
 'use strict'
 const find=s=>document.querySelector(s)
 const hero=find('.hero'), controls=find('.slides'), play=find('#play-scenes')
 const pictures=Array.from(hero.querySelectorAll('.scenery picture'))
 const images=pictures.map(p=>p.querySelector('img'))
 const buttons=Array.from(controls.querySelectorAll('button'))
 const phone=matchMedia('(max-width:700px)'), motion=matchMedia('(prefers-reduced-motion:reduce)')
 const two=n=>String(n).padStart(2,'0')
 const selected=()=>buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
 const go=offset=>buttons[(selected()+offset+buttons.length)%buttons.length].click()
 let timer,ahead,shown=0,playing=!motion.matches,visible=true,touching=false
 // Restore the responsive source before the fallback, avoiding a redundant mobile download.
 function prepare(i){
  const img=images[i]
  if(!img.dataset.src || (img.hasAttribute('src')&&(!img.complete||img.naturalWidth)))return
  img.loading='eager'
  img.fetchPriority='low'
  const source=pictures[i].querySelector('source[data-srcset]')
  if(source)source.srcset=source.dataset.srcset
  img.src=img.dataset.src
 }
 function schedule(){
  clearTimeout(timer)
  clearTimeout(ahead)
  play.dataset.state=playing?'pause':'play'
  play.setAttribute('aria-label',playing?'暂停轮播':'播放轮播')
  const n=selected()
  if(playing&&visible&&!touching&&!document.hidden&&!find('#wedding').hidden&&!find('dialog[open]')&&images[n]?.complete){
   // Give the cover and soundtrack a head start. Only warm the next slide.
   ahead=setTimeout(()=>prepare((n+1)%pictures.length),n===0?2000:900)
   timer=setTimeout(()=>go(1),n===0?6200:5100)
  }
 }
 function update(){
  const n=selected()
  if(n<0)return
  prepare(n)
  // A slow or failed request keeps the previous photograph and its caption together.
  if(images[n].complete&&images[n].naturalWidth)shown=n
  pictures.forEach((p,i)=>p.classList.toggle('on',i===shown))
  const current=pictures[shown]
  const label=p=>(phone.matches&&p.dataset.phone)||p.dataset.place
  hero.classList.toggle('is-memory',current.hasAttribute('data-memory'))
  buttons.forEach((b,i)=>b.setAttribute('aria-label','查看'+label(pictures[i])))
  find('#scene-title').textContent=label(current)
  find('#scene-index b').textContent=two(shown+1)
  find('#scene-index span').textContent=two(pictures.length)
  find('#scene-description').textContent=label(current)+'，'+(phone.matches&&current.dataset.phoneDesc||current.dataset.desc)
  schedule()
 }
 images.forEach((img,i)=>{
  img.addEventListener('load',()=>{if(selected()===i)update()})
  img.addEventListener('error',()=>{if(selected()===i)schedule()})
 })
 window.addEventListener('island:open',update)
 window.addEventListener('island:close',schedule)
 find('#scene-prev').onclick=()=>go(-1)
 find('#scene-next').onclick=()=>go(1)
 play.onclick=()=>{playing=!playing;schedule()}
 find('.scene-controls').addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(e.key==='ArrowRight'?1:-1)}
 })
 for(const event of ['touchstart','touchend','touchcancel'])hero.addEventListener(event,e=>{
  touching=e.touches.length>0;schedule()
 },{passive:true})
 const track=new MutationObserver(update)
 track.observe(controls,{attributes:true,attributeFilter:['aria-pressed'],subtree:true})
 motion.addEventListener?.('change',()=>{playing=!motion.matches;schedule()})
 document.addEventListener('visibilitychange',schedule)
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()})
  observer.observe(hero)
 }
 const dialogs=new MutationObserver(schedule)
 for(const dialog of document.querySelectorAll('dialog'))dialogs.observe(dialog,{attributes:true,attributeFilter:['open']})
 update()
})()
