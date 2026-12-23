// The existing site handles swipes, direct slide selection and the responsive cover.
// Treat its pressed button as the single source of truth for the album.
(() => {
 'use strict'
 const find=s=>document.querySelector(s)
 const hero=find('.hero'), controls=find('.slides'), play=find('#play-scenes')
 const pictures=Array.from(hero.querySelectorAll('.scenery picture'))
 const buttons=Array.from(controls.querySelectorAll('button'))
 const phone=matchMedia('(max-width:700px)'), motion=matchMedia('(prefers-reduced-motion:reduce)')
 const two=n=>String(n).padStart(2,'0')
 const selected=()=>buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
 const go=offset=>buttons[(selected()+offset+buttons.length)%buttons.length].click()
 let timer,playing=!motion.matches,visible=true,touching=false
 function schedule(){
  clearTimeout(timer)
  play.dataset.state=playing?'pause':'play'
  play.setAttribute('aria-label',playing?'暂停轮播':'播放轮播')
  if(playing&&visible&&!touching&&!document.hidden&&!find('dialog[open]')){
   timer=setTimeout(()=>go(1),selected()===0?6200:5100)
  }
 }
 function update(){
  const n=selected()
  if(n<0)return
  const current=pictures[n]
  const label=p=>(phone.matches&&p.dataset.phone)||p.dataset.place
  hero.classList.toggle('is-memory',current.hasAttribute('data-memory'))
  buttons.forEach((b,i)=>b.setAttribute('aria-label','查看'+label(pictures[i])))
  find('#scene-title').textContent=label(current)
  find('#scene-index b').textContent=two(n+1)
  find('#scene-index span').textContent=two(pictures.length)
  find('#scene-description').textContent=label(current)+'，'+(phone.matches&&current.dataset.phoneDesc||current.dataset.desc)
  schedule()
 }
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
