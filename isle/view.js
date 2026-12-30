'use strict';
const stills=["../isle/home.webp", "../isle/house.webp", "../isle/pier.webp", "../isle/beach.webp", "../isle/pet.webp", "../isle/gram.webp", "../isle/p-home.webp", "../isle/p-house.webp", "../isle/p-pier.webp", "../isle/p-beach.webp", "../isle/p-pet.webp", "../isle/p-gram.webp"],textures={"amber.webp": "../isle/amber.webp", "breeze.webp": "../isle/breeze.webp", "ch.png": "../isle/ch.png", "evening.webp": "../isle/evening.webp", "fenjie.webp": "../assets/fenjie.webp", "lighthouse.webp": "../assets/lighthouse.webp", "pair.webp": "../isle/pair.webp", "palms.webp": "../assets/palms.webp", "summer.webp": "../isle/summer.webp", "together.webp": "../isle/together.webp", "zhazha.webp": "../assets/zhazha.webp"};
const views=[
 {name:'home',eye:[5.1,6.52,21.22],target:[0,3.24,.99],fov:32.2,w:1600,h:1000},
 {name:'house',eye:[.08,2.78,4.99],target:[0,1.896,-1.49],fov:53,w:1600,h:1000},
 {name:'pier',eye:[-.72,2.39,-2.1],target:[.38,1.433,6.52],fov:56,w:1600,h:1000},
 {name:'beach',eye:[-7.78,4.29,7.94],target:[-3.08,1.5,.28],fov:48,w:1600,h:1000}
 ,{name:'pet',eye:[1.25,1.273,4.76],target:[1.92,.899,2.94],fov:46,w:1600,h:1000}
 ,{name:'gram',eye:[-1.32,2.725,1.796],target:[-2.369,2.24,-.812],fov:46,w:1600,h:1000}
];
const places=[
 ['stay','婚礼邀请',[.095,3.276,-3.796],'envelope','客厅合照','日期、地点与穿搭'],
 ['music','留声机',[-2.46,2.18,-.84],'music','黑胶唱片','播放或暂停背景音乐'],
 ['board','岛上见闻',[2.466,2.134,-1.16],'board','照片展板','看看大家拍下的瞬间'],
 ['rsvp','填写回执',[1.98,1.984,1.21],'mail','珊瑚红信箱','出席、同伴与旅行问卷'],
 ['notes','留一句话',[-1.98,1.75,1.21],'pen','打字机','把祝福装进漂流瓶'],
 ['monday','婚礼当天',[-5.119,2.364,.807],'heart','花拱门','3 月 1 日 · 草坪上的约定'],
 ['sunday','入住指南',[5.162,2.43,1.14],'sun','遮阳伞','2 月 28 日 · 抵达海棠湾'],
 ['roam','一起环岛',[3.672,1.615,2.96],'map','冲浪板','婚礼后，再玩几天？'],
 ['letter','拆瓶中信',[-1.87,1.068,4.56],'bottle','栈桥边','捡起一封来自海上的信']
];
function start(){
 const T=THREE,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],V=(...p)=>new T.Vector3(...p),clamp=T.MathUtils.clamp
 const icons={
 paw:'M5 17c-.2-2.1 2.6-3.2 3.6-5.1 1.4-2.3 5.3-2.3 6.7 0C16.8 14 19 15 19 17c0 4.8-4.8 2.5-7 2.5S5 22 5 17z M5.6 10.3C5.5 7.1 1.7 6.4 2 9.2s3.8 4.3 3.6 1.1z M10.6 5.5c0-4-4-4-3.9-.7s3.9 4.7 3.9.7z M13.3 5.5c0-4 4-4 3.9-.7s-3.9 4.7-3.9.7z M18.3 10.3c.2-3.2 4-3.9 3.7-1.1s-3.9 4.3-3.7 1.1z',
 music:'M8 17.5V5l12-2v12 M8 9l12-2 M8 17.5a3.2 2.6 0 1 1-6.4 0a3.2 2.6 0 1 1 6.4 0 M20 15a3.2 2.6 0 1 1-6.4 0a3.2 2.6 0 1 1 6.4 0',
 play:'M7 4L20 12L7 20Z',
 pause:'M8 5h2v14H8z M15 5h2v14h-2z',
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 eye:'M2 12Q12 -2 22 12Q12 26 2 12Z M15.2 12a3.2 3.2 0 1 0-6.4 0a3.2 3.2 0 1 0 6.4 0',off:'M2 12Q12 -2 22 12Q12 26 2 12Z M4 3L20 21',
 heart:'M12 21C10 19 2 14 2 8.6C2 2.5 9 1 12 7C15 1 22 2.5 22 8.6C22 14 14 19 12 21Z',
 sun:'M3 16H21M6 19H18M9 22H15 M7 15a5 5 0 0 1 10 0 M12 2v4M3 6l3 3M21 6l-3 3M2 12l2 .5M22 12l-2 .5',
 envelope:'M2 5H22V19H2Z M3 6l9 7l9-7M3 18l6-7M21 18l-6-7',
 photo:'M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12H2V7a1 1 0 0 1 1-1 M16 12.5a4 4 0 1 1-8 0a4 4 0 1 1 8 0 M19 9h.1',
 mail:'M2 17V9a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v8z M6 5q4 0 4 5v7 M13 12V2h5v4h-5 M8 17v5M11 17v5M4 11h4',
 pen:'M15 4l5 5M4 15L17 2l5 5L9 20l-7 2z M4 15l5 5M13 21h9',
 board:'M2 4h20v14H2z M9 21l3-3l3 3M12 18v4 M4 15l5-5l3 3l3-2l5 4M17 8h.01',
 bottle:'M15 2l7 7 M15 3l-5 6q-2-1-4 1l-4 5q-1 1 0 2l5 5q1 1 2 0l5-4q2-2 1-4l6-5 M7 10l7 7M5 13l6 6',
 map:'M2 5l7-3l6 3l7-3v17l-7 3l-6-3l-7 3z M9 2v17M15 5v17',
 sea:'M2 14q2-2 5 0t5 0t5 0t5 0 M2 19q2-2 5 0t5 0t5 0t5 0 M5 10l7-8v8Z M15 5v5h4Z',
 isle:'M3 18q9-6 18 0M3 21h18M10 16q1-6-2-9M2 10q1-6 6-3q3-6 8 0q-4-1-6 1q4 0 4 4M8 7Q7 3 4 3M7 8q-2 2-1 4 M22 10a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0',
 home:'M2 11L12 3L22 11M5 9v12h14V9M10 21v-7h4v7',
 arrow:'M12 21V3M4 11l8-8l8 8',back:'M21 12H3M11 4l-8 8l8 8',x:'M5 5l14 14M5 19L19 5',plus:'M4 12h16M12 4v16',minus:'M4 12h16',reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',help:'M8 8c0-6 9-6 9-.4c0 4-5 3.7-5 7M12 19v.6'
 }
 const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
 $$('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
 const app=$('#app'),world=$('#world'),stage=$('#stage'),back=$('#back'),pins=$('#pins'),guide=$('#guide')
 const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
 const targets=Object.fromEntries(places.map(([key,label,p,k,object,about],i)=>{
  let b=document.createElement('button');b.className='pin';b.dataset.key=key;b.setAttribute('aria-label',label+' · '+object)
  b.innerHTML='<i></i><small></small><b>'+icon(k)+label+'</b>';pins.append(b)
  let l=document.createElement('button');l.dataset.key=key;l.innerHTML=icon(k)+'<span>'+label+'<small>'+about+'</small></span>';$('#links').append(l)
  return [key,{b,label,i,p:V(...p),line:b.firstChild,spot:b.children[1]}]
 }))
 const host=parent.isleHost
 let sounding=false,paused=false
 function uiMusic(on){const b=$('#music');b.setAttribute('aria-pressed',String(on));b.title=on?'暂停音乐':'播放音乐';b.setAttribute('aria-label',b.title)
  sounding=on
  const listen=$('#listen')
  listen.title=b.title;listen.setAttribute('aria-label',b.title);listen.setAttribute('aria-pressed',String(on))
  listen.querySelector('b').innerHTML=icon(on?'pause':'play')
  for(const el of $$('[data-key="music"]')){
   el.setAttribute('aria-label','留声机 · '+b.title)
   el.title=b.title;el.setAttribute('aria-pressed',String(on))
   if(el.classList.contains('pin'))el.querySelector('b').innerHTML=icon(on?'pause':'music')+'留声机'
   else el.querySelector('small').textContent=b.title
  }
  if(on){visited.add('music');targets.music.b.classList.add('visited')}
 }
 const toggle=()=>host.toggleMusic()
 $('#music').onclick=$('#listen').onclick=toggle
 function gesture(e){
   if(e.isTrusted&&!e.target.closest('#music,#listen,[data-key="music"]')&&!(world.contains(e.target)&&e.type==='pointerdown'&&hit(e.clientX,e.clientY)==='music'))host.gesture()
 }
 document.addEventListener('pointerdown',gesture,{capture:true,passive:true})
 document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.repeat)gesture(e)})
 let opening=false,timer=0,returnFocus=null,visited=new Set()
 function closePanel(){
   clearTimeout(timer);opening=false
   world.style.transform='';pins.style.opacity=''
   returnFocus?.focus({preventScroll:true});returnFocus=null
 }
 function openPanel(key,fromPin=false){
  if(key==='music'||key==='kitty'){
   if(guide.open)guide.close()
   if(key==='music'){toggle();if(idx!==5)go(5)}
   else if(idx===4)rub()
   else go(4)
   return
  }
  if(!targets[key]&&!['top','credits','gate'].includes(key)||opening||paused)return
  returnFocus=guide.open?$('#nav'):document.activeElement
  if(guide.open)guide.close()
  opening=true
  if(targets[key]){
   const t=targets[key];t.b.classList.add('visited');visited.add(key)
   if(fromPin&&!reduce){world.style.transformOrigin=t.x+'px '+t.y+'px';world.style.transition='transform .49s cubic-bezier(.2,.7,.1,1)';world.style.transform='scale(1.24)';pins.style.opacity='0'}
  }
  timer=setTimeout(()=>{
    opening=false
    host.open(key)
    world.style.transform='';pins.style.opacity=''
  },fromPin&&!reduce?345:0)
 }
 guide.onclick=e=>{if(e.target===guide){
   const r=guide.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close()
 }}
 $('#brand').onclick=()=>openPanel('top')
 $$('[data-key]').forEach(b=>b.onclick=()=>openPanel(b.dataset.key,b.classList.contains('pin')))
 $('.dismiss').onclick=()=>guide.close()
 $('#nav').onclick=$('#help').onclick=()=>{
  $('#how').textContent='已探索 '+visited.size+' / 10 处。'
  guide.showModal();guide.scrollTop=0
 }
 $('#eye').onclick=()=>{
  pins.hidden=!pins.hidden;const b=$('#eye')
  b.innerHTML=icon(pins.hidden?'off':'eye');b.title=pins.hidden?'显示互动提示':'隐藏互动提示';b.setAttribute('aria-label',b.title)
  $('#placard').hidden=$('#instructions').hidden=pins.hidden;arrange()
 }
 let live=false,renderer,scene,elapsed=0,petAt=-10,pendingPet=false
 const kittyButton=$('#kitSprite'),lightnotes=$('#lightnotes')
 let stroking=null,patCount=0,manner=0
 function followHand(e,press=false){
  if(!live||idx!==4||slide||reduce||interacting||serving)return
  const [x,y,scale]=projected(scene.kitty.anchor)
  if(scale>0)scene.kitty.watch((e.clientX-x)/M.max(45,.32*scale),(e.clientY-y)/M.max(45,.31*scale),press)
 }
 function rub(){
  if(interacting||serving||elapsed-petAt<.38)return
  manner=patCount++%3
  petAt=elapsed;visited.add('kitty');dirty=true
  if(live)scene.kitty.pet(elapsed,manner)
  else{
   kittyButton.classList.remove('loved')
   void kittyButton.offsetWidth
   kittyButton.classList.add('loved')
  }
  if(idx===4)$('#instructions').textContent=[live&&!reduce?'轻轻划过脸颊，喳喳会蹭蹭你的手':'喵～  再摸摸我吧','喳喳朝你伸出了小爪子','呼噜，呼噜……'][manner]
 }
 let liteTouch=null
 kittyButton.onpointerdown=e=>{
   if(live||idx!==4||reduce||interacting||serving||e.button>0)return
   kittyButton.setPointerCapture(e.pointerId);liteTouch=e.pointerId;rub()
 }
 kittyButton.onpointermove=e=>{
   if(e.pointerId!==liteTouch||interacting||serving)return
   const bounds=kittyButton.getBoundingClientRect()
   const sway=clamp((e.clientX-bounds.left)/bounds.width-.5,-.23,.23)
   kittyButton.style.setProperty('--lean',sway*20+'deg')
 }
 kittyButton.onpointercancel=kittyButton.onlostpointercapture=kittyButton.onpointerup=e=>{
   if(liteTouch===e.pointerId){liteTouch=null;kittyButton.style.removeProperty('--lean')}
 }
 kittyButton.onclick=e=>{if(!e.detail||idx!==4||reduce)openPanel('kitty')}
 const cam=new T.PerspectiveCamera(36,1,.046,225),ray=new T.Raycaster(),ldr=new T.TextureLoader()
 try{
  const opts={alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false}
  let ctx=stage.getContext('webgl2',opts)||stage.getContext('webgl',opts)
  if(ctx){
   renderer=new T.WebGLRenderer({...opts,canvas:stage,context:ctx})
   scene=buildScene(T,renderer,f=>{const m=ldr.load(textures[f],()=>{dirty=true});m.colorSpace=T.SRGBColorSpace;return m})
   live=true
  }
 }catch(e){console.warn('使用轻量视角',e)}
 let W,H,short,compact,vertical,idx=0,dirty=true,zoom=1,panX=0,panY=0,yaw=0,pitch=0,distance=0,focus=V(),walking=false,carve=0,slide
 let memory=0,pt=new Map(),from=0,downX,downY,dragged=false,held=0,keys=new Set(),touchDist=0
 const presets=$$('#views button'),M=Math
 const petCare=$('#petCare'),shake=$('#shake'),feed=$('#feed'),treatCount=$('#treatCount'),nextTreat=$('#nextTreat')
 let refreshClock=null,interacting=false,serving=false,inRoom=0,endPlay=0,trickStarted=0
 const treats=makeTreats(showTreats)
 function tell(text){
   if(idx===4)$('#instructions').textContent=text
 }
 function showTreats(s=treats.snapshot()){
   if(idx!==4)return
   const busy=!!slide||serving||interacting||pendingPet
   shake.disabled=busy
   feed.disabled=busy||s.status==='pending'
   feed.setAttribute('aria-disabled',String(feed.disabled))
   const label=s.status==='local'?'本机今日投喂 '+s.count+' 次':s.status==='offline'?'暂未连上':s.status==='pending'?(serving?'递小鱼中':'正在同步'):'今日 <b>'+s.people+'</b> 人投喂'
   const suffix=s.status==='local'?'待同步':s.status==='offline'?'点按重连':s.status==='pending'?'请稍等':'共 '+s.count+' 次'
   if(treatCount.innerHTML!==label)treatCount.innerHTML=label
   if(nextTreat.textContent!==suffix)nextTreat.textContent=suffix
   petCare.title='人数按浏览器去重，次数不限。每天北京时间零点重新统计。'
 }
 function endTrick(){
   interacting=false
   shake.classList.remove('pressed');feed.classList.remove('pressed')
   $('#pet').disabled=false
   if(idx===4)showTreats()
 }
 function playTrick(kind){
   if(interacting||slide||idx!==4)return
   pendingPet=false;stroking=null;liteTouch=null
   kittyButton.style.removeProperty('--lean');kittyButton.classList.remove('loved')
   manner=kind;petAt=elapsed;trickStarted=performance.now();endPlay=petAt+(kind===3?2.78:3.54)
   interacting=true
   ;(kind===3?shake:feed).classList.add('pressed')
   $('#pet').disabled=true
   visited.add('kitty');dirty=true
   if(live)scene.kitty.pet(elapsed,kind)
   tell(kind===3?'来，拉个钩。三月见！':'咔嚓，咔嚓……小鱼真香！')
   showTreats()
 }
 function chooseRoom(i){
   inRoom++
   clearInterval(refreshClock);refreshClock=null
   petCare.hidden=i!==4
   if(i!==4){
     treats.leave()
     if(interacting){
       if(live)scene.kitty.cancelTrick()
       petAt=-10;manner=0;endTrick()
     }
     return
   }
   treats.enter()
   showTreats()
   refreshClock=setInterval(()=>{if(!document.hidden)showTreats()},1000)
 }
 shake.onclick=()=>{
   if(idx===4&&!serving&&!interacting&&!pendingPet&&!slide)playTrick(3)
 }
 feed.onclick=async()=>{
   if(idx!==4||serving||interacting||pendingPet||slide)return
   const s=treats.snapshot()
   if(s.status==='offline'){
     tell('先核对一下喳喳吃了几份……')
     await treats.enter()
     tell(treats.snapshot().status==='ready'?'已经连上啦，再点一次喂零食吧。':'暂时连不上，先和我握握手吧。')
     return
   }
   if(s.status!=='ready'&&s.status!=='local')return
   const key=inRoom
   serving=true;showTreats()
   const result=await treats.feed()
   serving=false
   if(idx!==4)return
   if(inRoom!==key){showTreats();return}
   if(result==='ok')playTrick(4)
   else{
     tell(result==='offline'?'暂时没收到确认，先和我握握手吧。':'等一下，小鱼还在路上。')
     showTreats()
   }
 }

 const forward=()=>V(M.sin(yaw)*M.cos(pitch),M.sin(pitch),M.cos(yaw)*M.cos(pitch))
 const redraw=()=>{cam.updateMatrixWorld();dirty=true;arrange()}
 function setPose(){
  if(walking)cam.lookAt(cam.position.clone().add(forward()))
  else {cam.position.copy(focus).addScaledVector(forward(),distance);cam.lookAt(focus)}
 }
 const phoneRatios=[1.215,1.246,1.34,1.65,1.289,1.38]
 function frameBounds(){
  let base=vertical?W*phoneRatios[idx]:M.min(M.max(W,H*1.6),M.min(H*(idx===0?1.81:2.05),W*(idx===0?1.27:1.59)))
  if(!live)base*=zoom
  return [base,base/1.6]
 }
 function projection(){
  const [w,h]=frameBounds()
  const bw=vertical?w/phoneRatios[idx]:w,bh=vertical?bw*2.24:h
  panX=clamp(panX,-M.max(0,(bw-W)/2),M.max(0,(bw-W)/2))
  panY=clamp(panY,-M.max(0,(bh-H)/2),M.max(0,(bh-H)/2))
  cam.setViewOffset(w,h,(w-W)/2-panX,(h-H)/2-panY,W,H)
  if(!live){
   const source=idx+(vertical?views.length:0)
   if(back.dataset.source!==String(source)){back.src=stills[source];back.dataset.source=source}
   back.style.width=bw+'px';back.style.left=W/2+panX+'px';back.style.top=H/2+panY+'px'
   back.style.maskImage=bh<H-1?'linear-gradient(transparent,black 10% 90%,transparent)':w<W-1?'linear-gradient(90deg,transparent,black 10% 90%,transparent)':'none'
  }
  cam.zoom=live?zoom:1;cam.updateProjectionMatrix()
 }
 function resize(){
  if(!app.clientWidth||!app.clientHeight)return
  W=app.clientWidth;H=app.clientHeight;short=H<=560;compact=W<=740||short;vertical=W/H<.8
  if(live){renderer.setPixelRatio(M.min(devicePixelRatio||1,M.sqrt(2550000/(W*H)),2));renderer.setSize(W,H,false)}
  projection();redraw()
 }
 function go(i,instant=false){
  const old=cam.position.clone(),oldQ=cam.quaternion.clone(),oldF=cam.fov
  const previous=idx
  idx=i;app.dataset.view=i;const view=views[i];cam.position.set(...view.eye);focus.set(...view.target);cam.fov=view.fov
  stroking=null;pendingPet=i===4&&!instant
  if(i===4&&live){
   const here=scene.kitty.root.position
   // Keep pier posts, the bottle and the near edge of the tea table outside the portrait.
   const {x,z}=here
   const besideRail=z>2.5&&((x>-1.8&&x<-.3)||(x>.38&&x<1.65))
   const offset=besideRail?V(1.8,1.043,1.03):V(z<1&&x<-.6?.67:-.67,1.043,1.96)
   cam.position.copy(here).add(offset)
   focus.copy(here).add(V(0,.669,.14))
  }
  $('#pet span').textContent=i===4?'再摸摸':'摸喳喳'
  zoom=1;panX=panY=0;held=0;keys.clear();walking=i===1||i===2
  let dir=walking?focus.clone().sub(cam.position):cam.position.clone().sub(focus)
  yaw=M.atan2(dir.x,dir.z);pitch=M.asin(dir.y/dir.length());distance=dir.length()
  setPose()
  slide=null
  if(live&&!instant&&!reduce&&old.distanceTo(cam.position)>.12){
   const newEye=cam.position.clone(),newQ=cam.quaternion.clone(),newF=cam.fov
   const arc=i===2||previous===2
   const bend=arc?V(.18,2.44,3.71):null
   slide={old,oldQ,oldF,newEye,newQ,newF,bend,at:performance.now(),duration:i===4?790:arc?1220:880}
   cam.position.copy(old);cam.quaternion.copy(oldQ);cam.fov=oldF
  }
  if(!live){
   if(!instant&&!reduce&&back.animate)back.animate([{opacity:.3},{opacity:1}],{duration:390})
  }
  presets.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
  $('#dpad').hidden=!walking||!live
  $('#cue').textContent=['三月，海棠湾见。','欢迎来我们的小屋','坐在沙发上，望见海那边的灯塔','等你来一起合影','喳喳','转动的黑胶'][i]
  $('#greet').textContent=['Meet us in Hainan','Our little house','By the sea','The wedding','Zha Zha','Over the Rainbow'][i]
  $('#mode').textContent=live?'海棠湾':'轻量模式'
  $('#instructions').textContent=live?(walking?'拖动环顾 · 按住箭头行走 · 点标签打开':'拖动环顾 · 双指或滚轮缩放 · 点标签打开'):'切换视角 · 放大后拖动 · 点标签打开'
  if(i===4)$('#instructions').textContent='喳喳正在等你，摸摸它吧'
  projection();redraw()
  chooseRoom(i)
  if(!live)liteFX()
 } 
 function useStills(){
  slide=null;live=false;stage.hidden=true;back.hidden=false;resize();go(idx,true)
 }
 stage.addEventListener('webglcontextlost',e=>{e.preventDefault();useStills()})
 presets.forEach((b,i)=>b.onclick=()=>i===4&&idx===4?rub():go(i))
 $('#reset').onclick=()=>go(0)
 function magnify(s){zoom=clamp(zoom*s,live?.75:1,live?2.45:3.3);projection();redraw()}
 $('#plus').onclick=()=>magnify(1.22);$('#minus').onclick=()=>magnify(1/1.22)
 world.onwheel=e=>{e.preventDefault();magnify(M.exp(-e.deltaY*.00125))};world.oncontextmenu=e=>e.preventDefault()
 const aliases={'evening.webp':'board','summer.webp':'board','pair.webp':'board','breeze.webp':'board','amber.webp':'board','ch.png':'stay','zhazha.webp':'kitty','lighthouse.webp':'roam','palms.webp':'roam','fenjie.webp':'roam'}
 function hit(x,y){
  if(slide)return ''
  if(!live){
   // Fallback scene: target the horn and record even with labels hidden.
   if(idx===0||idx===1||idx===5){
    const [gx,gy,sz]=projected(V(-2.364,1.95,-.87))
    if(sz>0&&((x-gx)/M.max(12,.604*sz))**2+((y-gy)/M.max(12,.79*sz))**2<1)return 'music'
   }
   return ''
  }
  ray.setFromCamera({x:x*2/W-1,y:1-y*2/H},cam)
  const item=ray.intersectObjects(idx===4?scene.kitty.hit:scene.hit,false)[0],id=item?.object.name
  if(id==='together.webp')return item.point.x>1.3?'board':'stay'
  return aliases[id]||((targets[id]||id==='kitty')?id:'')
 }
 function span(){let [a,b]=[...pt.values()];return M.hypot(b.x-a.x,b.y-a.y)}
 world.onpointerdown=e=>{
  if(slide||opening||e.button>0)return
  world.setPointerCapture(e.pointerId);pt.set(e.pointerId,{x:e.clientX,y:e.clientY})
  downX=e.clientX;downY=e.clientY;dragged=pt.size>1;from=performance.now()
  if(pt.size===2){stroking=null;touchDist=span()}
  if(pt.size===1&&idx===4&&live&&hit(e.clientX,e.clientY)==='kitty'){
    stroking=e.pointerId;rub();followHand(e,true)
  }
 }
 world.onpointermove=e=>{
  let p=pt.get(e.pointerId)
  if(!p&&e.pointerType==='mouse'&&!pt.size)followHand(e)
  if(!p){if(e.pointerType==='mouse'&&performance.now()-memory>80){memory=performance.now();world.style.cursor=hit(e.clientX,e.clientY)?'pointer':'grab'}return}
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY
  if(pt.size===2){let d=span();if(touchDist>8&&d>8)magnify(d/touchDist);touchDist=d;return}
  if(e.pointerId===stroking){followHand(e,true);return}
  if(!dragged&&M.hypot(p.x-downX,p.y-downY)<4)return
  dragged=true
  if(!live){panX+=dx;panY+=dy;projection()}
  else{
   const speed=(walking?.0036:.0052)/zoom
   yaw+=dx*speed*(walking?1:-1);pitch=clamp(pitch+dy*speed,walking?-1.21:.09,walking?.79:1.39)
   setPose()
  }
  redraw()
 }
 world.onpointerup=e=>{
  if(!pt.has(e.pointerId))return
  pt.delete(e.pointerId)
  if(e.pointerId===stroking){stroking=null;return}
  if(!dragged&&!pt.size&&performance.now()-from<700){let key=hit(e.clientX,e.clientY);if(key&&(idx<4||key==='kitty'||key==='music')&&(!pins.hidden||key==='kitty'||key==='music'))openPanel(key,!pins.hidden)}
 }
 world.onlostpointercapture=world.onpointercancel=e=>{pt.delete(e.pointerId);if(e.pointerId===stroking)stroking=null}
 for(let [id,dir] of [['#forward',1],['#reverse',-1]]){
  const b=$(id);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held=dir};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>held=0
  b.onclick=e=>{if(e.detail===0)move(dir,0,.25)}
 }
 function move(f,s,dt){
  if(slide||!live||!walking)return
  let a=cam.position,b=a.clone(),k=dt*2.32
  b.x+=k*(sin(yaw)*f-cos(yaw)*s);b.z+=k*(cos(yaw)*f+sin(yaw)*s)
  b.z=clamp(b.z,-2.04,9.08)
  let span=b.z>3.78?.76:b.z>1.75?M.min(6.4,7.1*M.sqrt(1-(b.z/5.86)**2)):2.896
  if(b.z>3.78&&M.abs(b.x)>.92)b.z=3.78
  else if(b.z<1.75&&M.abs(b.x)>3.056)b.z=1.75
  else b.x=clamp(b.x,-span,span)
  if(b.z<1.62&&b.z>.5&&M.abs(b.x)>1.31&&M.abs(b.x)<2.611){if(a.z>=1.62)b.z=1.62;else if(a.z<=.5)b.z=.49;else b.x=M.sign(a.x)*(M.abs(a.x)<1.341?1.31:2.612)}
  b.y+=(1.947+.51*clamp((2.6-b.z)/1.2,0,1)+.145*clamp(b.z-3.76,0,1)-b.y)*M.min(1,dt*6)
  a.copy(b);setPose();redraw()
 }
 const {sin,cos}=M
 window.addEventListener('keydown',e=>{
  if(guide.open||paused)return
  if(e.key==='Escape'&&opening){closePanel();return}
  if(e.key==='Escape'||(e.code==='Space'&&!e.target.closest('button'))){e.preventDefault();go(0);return}
  if(!live||e.metaKey||e.altKey||e.ctrlKey||!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.code))return
  e.preventDefault();if(!walking)go(1);keys.add(e.code)
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',()=>{held=0;keys.clear();pt.clear();stroking=null})

 function arrange(){
  if(!W||pins.hidden||idx>=4)return
  const width=compact?81:106,height=short?26:compact?30:33
  const width2=width/2,height2=height/2
  const occupied=[]
  function occupy(x,y,w,h){occupied.push({x,y,w,h})}
  occupy(0,0,compact?200:310,short?59:compact?68:104)
  occupy(W-(compact?145:256),0,compact?145:256,short?61:compact?68:101)
  occupy(W/2-(compact?170:246),H-(short?55:compact?102:121),compact?340:492,132)
  occupy(W-(vertical?150:compact?59:88),H-(short?124:vertical?153:compact?235:173),150,235)
  occupy(0,H-(walking&&live?(short?155:253):short?55:compact?151:78),compact?60:150,253)
  if(idx===0&&!short){
   if(vertical)occupy(0,0,W,H*(H<=715?.115:.14)+clamp(.12*W,39,54)+(H<=715?19:27))
   else if(W>920)occupy(W/2-248,0,496,H*.038+clamp(.037*W,34,66)+8)
  }
  const home=[[0,-113],[-119,-71],[98,-87],[-15,76],[-74,51],[-88,-56],[84,-65],[60,78],[-85,62]]
  const portrait=[[0,-1.31],[-1.07,-.99],[1.07,-.99],[.46,.92],[-.46,.92],[-1.44,-.44],[1.44,-.44],[1.46,.39],[-1.46,.39]]
  const indoors=[[0,-77],[-31,-64],[4,-61],[-10,64],[8,64],[-52,-55],[56,-51],[27,64],[23,62]]
  // Project first. The nine positions around a portrait view belong to the
  // screen, not to specific objects, since their order reverses as we orbit.
  const visible=[],placed=[]
  for(const el of Object.values(targets)){
   const o=el.p.clone().project(cam),i=el.i,x=el.x=(o.x+1)*W/2,y=el.y=(1-o.y)*H/2
   el.b.hidden=slide||o.z>1||o.z< -1||x<3||y<4||x>W-3||y>H-4||
    (idx===1&&i>=5&&M.abs(yaw)>2.6&&cam.position.z<5.54)||
    (idx===2&&i<3&&M.abs(yaw)<.99)
   if(!el.b.hidden)visible.push(el)
  }
  const dist=(a,b)=>M.hypot(a.x-b.x,a.y-b.y)
  const shorter=(a,b,c,d)=>dist(a,d)+dist(c,b)<dist(a,b)+dist(c,d)
  // Segment AB against the label centred at C, including a small margin.
  function cuts(a,b,c){
   const x=b.x-a.x,y=b.y-a.y
   return M.abs(a.x+b.x-2*c.x)<M.abs(x)+width+4&&M.abs(a.y+b.y-2*c.y)<M.abs(y)+height+4&&
    M.abs(x*(c.y-a.y)-y*(c.x-a.x))<M.abs(x)*(height2+2)+M.abs(y)*(width2+2)
  }
  const left=(a,b,c)=>(b.x-a.x)*(c.y-a.y)>(b.y-a.y)*(c.x-a.x)
  const crosses=(a,b,c,d)=>left(a,b,c)!==left(a,b,d)&&left(c,d,a)!==left(c,d,b)
  const blocked=(a,b)=>placed.some(c=>c!==a&&(cuts(a,b,c.slot)||cuts(c,c.slot,b)||crosses(a,b,c,c.slot)))
  function position(el,dx,dy,repair=false){
   const {x,y}=el
   let best=Infinity,slot
   const steps=repair?24:12
   for(let n=-1;n<steps*8;n++){
    const a=n*2*M.PI/steps,r=M.floor(n/steps)-(repair&&vertical?.45:0)
    const X=clamp(x+(n<0?dx:cos(a)*(width*.69+23*r)),width2+7,W-width2-7)
    const Y=clamp(y+(n<0?dy:sin(a)*(height*1.34+24*r)),height2+6,H-height2-7)
    const p={x:M.round(X-width2)+width2,y:M.round(Y-height2)+height2}
    if(occupied.some(t=>p.x+width2+6>t.x&&p.x-width2-6<t.x+t.w&&p.y+height2+7>t.y&&p.y-height2-7<t.y+t.h)||
       placed.some(t=>t!==el&&M.abs(t.slot.x-p.x)<width+6&&M.abs(t.slot.y-p.y)<height+7))continue
    let cost=M.hypot(p.x-x-dx,p.y-y-dy)+.18*dist(p,el)
    if(visible.some(t=>M.abs(p.x-t.x)<width2+10&&M.abs(p.y-t.y)<height2+10))cost+=500
    if(cost>=best||repair&&(cost>=500||blocked(el,p)))continue
    best=cost;slot=p
    if(n<0&&cost<500)break
   }
   return slot
  }
  for(const el of visible){
   const {i,x,y}=el
   let [dx,dy]=idx===0?home[i]:indoors[i]
   if(i===1&&idx===1&&vertical){dx=-41;dy=-116}
   if(compact){dx*=.69;dy*=.688}
   if(vertical&&idx===0&&zoom<1.19){
    dx=W*.5+portrait[i][0]*M.max(W*.262,100)-x;dy=H*.5+portrait[i][1]*M.min(.152*H,.344*W)-y
   }
   el.slot=position(el,dx,dy)
   if(el.slot)placed.push(el)
   else el.b.hidden=true
  }
  // Uncross by exchanging label positions. Anchors and click targets stay paired.
  for(let pass=0;pass<placed.length;pass++){
   let changed=false
   for(const a of placed)for(const b of placed){
    if(a.i>=b.i)continue
    if(shorter(a,a.slot,b,b.slot)){
     const p=a.slot;a.slot=b.slot;b.slot=p;changed=true
    }
   }
   if(!changed)break
  }
  for(const a of placed)if(blocked(a,a.slot)){
   a.slot=position(a,a.slot.x-a.x,a.slot.y-a.y,true)||a.slot
  }
  for(const el of placed){
   const {x,y,b,slot:{x:bx,y:by}}=el
   b.style.transform='translate3d('+(bx-width2)+'px,'+(by-height2)+'px,0)'
   el.line.style.width=M.hypot(y-by,x-bx)+'px'
   el.line.style.transform='rotate('+M.atan2(y-by,x-bx)+'rad)'
   el.spot.style.transform='translate(-50%,-50%) translate('+(x-bx)+'px,'+(y-by)+'px)'
  }
 }
 // Project the paw and horn in precisely the same coordinate space as the rendered views.
 const melody=V(-2.31,2.50,-.66)
 function projected(v){
  const Z=-v.clone().applyMatrix4(cam.matrixWorldInverse).z,p=v.clone().project(cam)
  return [(p.x+1)*W*.5,(1-p.y)*H*.5,H*.5*cam.projectionMatrix.elements[5]/Z]
 }
 let wanderX=1.92,goal=-1.7,restUntil=3.3,heading=-1,gait=0,prevFrame=0
 const pats=[
  [0,11,12,13,13,14,14,14,14,15,15,15,12,11,0],
  [0,11,12,16,17,18,18,18,18,19,19,19,15,11,0],
  [0,11,20,21,22,22,22,22,22,22,23,23,15,11,0]
 ]
 function liteFX(){
  const dt=clamp(elapsed-prevFrame,0,.065)
  prevFrame=elapsed
  const [hx,hy,hs]=projected(melody)
  lightnotes.hidden=!(sounding&&hs>0&&idx!==4&&idx!==2&&hx>-4&&hx<W+4&&hy>0&&hy<H+30)
  if(!lightnotes.hidden){
   lightnotes.style.left=hx+'px';lightnotes.style.top=hy+'px'
   lightnotes.style.fontSize=clamp(hs*.21,16,51)+'px'
  }
  let moving=idx!==4&&!reduce&&elapsed>restUntil
  if(moving){
   const amt=clamp(goal-wanderX,-dt*.86,dt*.86)
   wanderX+=amt;heading=Math.sign(amt)||heading;gait+=Math.abs(amt)*14.7
   if(Math.abs(wanderX-goal)<.001){
    restUntil=elapsed+1.6+Math.random()*2.3
    goal=goal>0?-1.05-Math.random()*1.8:1.33+Math.random()*.89
    moving=false
   }
  }
  const foot=idx===4?V(1.92,.23,2.8):idx===1?V(wanderX*.39,.76,.253):idx===2?V(wanderX*.28,.39,5.85):idx===3?V(-1.8+wanderX*.45,.23,3.23):V(wanderX,.244,3.13+.36*Math.cos(wanderX))
  const [x,y,s]=projected(foot),ww=s*1.91
  kittyButton.hidden=idx===5||!(ww>0&&x>-ww*.36&&x<W+ww*.36&&y>-ww*.15&&y<H+ww*.67)
  if(kittyButton.hidden)return
  const hi=elapsed-petAt
  const blink=(elapsed+1.19)%4.77
  const cell=idx===4&&interacting?(manner===3?24+Math.min(17,Math.floor(hi/.145)):42+Math.min(21,Math.floor(hi/.15))):
    idx===4&&manner<3&&hi<2.05?pats[manner][Math.floor(hi*7.18)]:moving?3+Math.floor(gait)%8:blink<.26?(blink<.068||blink>.17?1:2):0
  const st=kittyButton.style
  st.left=x+'px';st.top=y+'px';st.width=st.height=ww+'px'
  const frame=kittyButton.firstElementChild
  frame.style.backgroundPosition=(cell%8)/7*100+'% '+Math.floor(cell/8)/7*100+'%'
  frame.style.transform='scaleX('+(moving&&heading*(idx===2?-1:1)<0?-1:1)+') rotate(var(--lean,0deg))'
  if(idx!==4)kittyButton.classList.remove('loved')
 }

 let last=0
 function animate(now){
  requestAnimationFrame(animate)
  if(document.hidden||paused||guide.open){last=now;held=0;keys.clear();return}
  const delta=(now-last)/1000
  if(!dirty&&!slide&&delta<.032)return
  let dt=M.min(.053,delta);last=now
  if(slide){
   const {old,oldQ,oldF,newEye,newQ,newF,bend,at,duration}=slide
   let t=clamp((now-at)/duration,0,1);t=t*t*(3-2*t)
   if(bend&&((old.z<1.5||newEye.z<1.5)&&(old.z>6||newEye.z>6))){
    const a=old.z<1.5?.37:.63
    if(t<a)cam.position.lerpVectors(old,bend,t/a);else cam.position.lerpVectors(bend,newEye,(t-a)/(1-a))
   }else cam.position.lerpVectors(old,newEye,t)
   cam.quaternion.slerpQuaternions(oldQ,newQ,t);cam.fov=oldF+(newF-oldF)*t
   if(t>=1)slide=null
   projection();redraw()
  }
  const has=(a,b)=>keys.has(a)||keys.has(b)?1:0
  const f=held||has('KeyW','ArrowUp')-has('KeyS','ArrowDown'),s=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')
  if(f||s)move(f,s,dt)
  // Keep movement steps bounded, but let the trick follow the real animation clock.
  if(interacting)elapsed=M.min(endPlay+.04,M.max(elapsed,petAt+(now-trickStarted)/1000))
  else if(!reduce||pendingPet||elapsed-petAt<2.5)elapsed+=dt
  if(pendingPet&&!slide){pendingPet=false;rub();showTreats()}
  if(interacting&&elapsed>=endPlay){
    endTrick();dirty=true
    const s=treats.snapshot()
    tell(manner===3?'握手成功！再摸摸我的脑袋吧。':'谢谢你的小鱼，呼噜呼噜……')
  }
  if(!live){if(dirty||!reduce||interacting||sounding!==previousMusic||elapsed-petAt<2.41)liteFX();dirty=false;previousMusic=sounding;return}
  if(reduce&&!dirty&&!interacting&&elapsed-petAt>2.41&&sounding===previousMusic)return
  previousMusic=sounding
  try{scene.update(elapsed,cam,sounding,idx===4);renderer.render(scene.sc,cam);dirty=false}
  catch(error){console.warn(error);useStills()}
 }
 window.addEventListener('resize',resize)
 let previousMusic=false
 uiMusic(false)
 if(live){back.hidden=true;resize();go(0,true)}else useStills()
 requestAnimationFrame(animate)
 host.ready({
   pause(stop){
     paused=stop
     if(stop){
       held=0;keys.clear();pt.clear();stroking=null
       if(idx===4)treats.leave()
     }else{
       closePanel();resize();dirty=true
       if(idx===4)treats.enter()
     }
   },
   music(state){
     uiMusic(state==='playing')
     const waiting=state==='loading'||state==='starting'
     $('#music').classList.toggle('buffering',waiting)
     if(waiting){
       for(const el of $$('#music,#listen,[data-key="music"]')){
         el.setAttribute('aria-label','正在准备音乐，点击停止');el.title='正在准备音乐，点击停止'
       }
     }
   }
 })
}
if(parent!==window&&parent.isleHost)start()
else if(window===top) location.replace('../')
