(() => {
 'use strict'
 const by=id=>document.getElementById(id)
 // Share island.js's gateway, timeout handling and host selection with the desk.
 // Only listed reads are safe to replay. A failed POST may already have committed.
 const reads=new Set(['/guest/health','/guest/session','/guest/gallery','/guest/photo',
  '/guest/recall','/desk/data','/desk/gallery','/desk/photo'])
 const transient=e=>(e.status===0&&e.unavailable)||(e.status>=500&&e.status<=599)
 const appBusy=e=>!e.gateway&&e.status===503
 async function transport(path,fields={},policy='origin'){
  const probe=path==='/guest/health'
  const read=reads.has(path)||(path==='/guest/messages'&&fields.key===undefined)
  // On a cold login, choose the reachable host with an anonymous read first.
  // Regular reads go directly to their endpoint without a blocking health check.
  if(!read&&!connected&&path!=='/desk/logout'){
   if(!checking)checking=transport('/guest/health').catch(e=>{
    // A feature-specific outage can make health fail even when login works.
    // A valid application 503 proves the gateway reached the function.
    if(!appBusy(e))throw e
   }).finally(()=>{checking=null})
   await checking
  }
  const first=activeHost
  for(let attempt=0;attempt<2;attempt++){
   const index=attempt?1-first:first
   try{
    const result=await sendRequest(weddingApiHosts[index],path,fields,policy,probe?7800:read?10000:20000)
    if(probe&&(!result.ok||result.database!==true||result.app!=='CH0301')){
     throw Object.assign(Error('未能确认数据库连接。'),{status:502})
    }
    // A late response from an earlier request must not undo a successful switch.
    if(index===activeHost||attempt){activeHost=index;connected=true}
    return result
   }catch(e){
    if(probe&&appBusy(e)){
     if(attempt)activeHost=index
     throw e
    }
    if(!transient(e))throw e
    if(index===activeHost)connected=false
    if(!read||attempt)throw e
   }
  }
 }
 window.callApi=transport
 if(window!==window.top && new URLSearchParams(location.search).get('channel')==='desk'){
  window.deskTransport=transport
  return
 }
 const entrance=by('arrival'),shell=by('wedding'),entry=by('entry'),code=by('invite'),info=by('entry-info'),go=by('go-island')
 const sessionKey='ch.guest.v1'
 let ticket=''
 const say=(field,msg,err=false)=>{field.textContent=msg;field.classList.toggle('error',err)}
 const forget=()=>{ticket='';try{sessionStorage.removeItem(sessionKey)}catch{}}
 const wait=(busy,msg='',err=false)=>{
  go.disabled=code.disabled=busy
  go.textContent=busy?'正在核对…':'登岛　→'
  say(info,msg,err)
 }
 function open(pass){
  ticket=pass
  try{sessionStorage.setItem(sessionKey,pass)}catch{}
  code.value=''
  entrance.hidden=true
  shell.hidden=false
  shell.removeAttribute('inert')
  window.dispatchEvent(new Event('island:open'))
  const section=location.hash.slice(1)
  const target=['stay','roam','rsvp','board','notes'].includes(section)?by(section):by('top')
  requestAnimationFrame(()=>target.scrollIntoView({behavior:'instant',block:'start'}))
 }
 function close(){
  forget()
  document.querySelectorAll('dialog[open]').forEach(d=>d.close())
  shell.hidden=true
  shell.setAttribute('inert','')
  window.dispatchEvent(new Event('island:close'))
  entrance.hidden=false
  wait(false,'邀请已过期，请重新输入邀请码。',true)
 }
 by('exit-island').onclick=()=>{forget();location.reload()}
 entry.onsubmit=async event=>{
  event.preventDefault()
  if(go.disabled||!code.reportValidity())return
  const value=code.value
  wait(true)
  try{
   const answer=await transport('/guest/enter',{code:value})
   if(!answer.ok||!answer.ticket)throw Error('未能确认邀请码，请再试一次。')
   open(answer.ticket)
  }catch(e){
   code.value=''
   wait(false,e.message,true)
   code.focus({preventScroll:true})
  }
 }
 async function resume(){
  let cached=''
  try{cached=sessionStorage.getItem(sessionKey)||''}catch{}
  if(!cached){wait(false);return}
  wait(true)
  try{
   const response=await transport('/guest/session',{ticket:cached})
   if(response.ok){open(cached);return}
   forget();wait(false)
  }catch(e){
   const expired=e.status===401&&!e.gateway
   if(expired)forget()
   wait(false,expired?'邀请已过期，请重新输入邀请码。':e.message,true)
  }
 }
 async function guest(path,fields={},policy){
  if(path==='/guest/health')return transport(path,{},policy)
  if(!ticket||!path.startsWith('/guest/'))throw Error('请先输入邀请码。')
  const current=ticket
  try{return await transport(path,{...fields,ticket:current},policy)}
  catch(e){if(ticket===current&&e.status===401&&!e.gateway)close();throw e}
 }
 window.weddingRequest=guest

 // Portrait files are never form fields. Submit the text first and let the guest retry just the photo.
 const box=by('portrait'),source=by('portrait-file'),pick=by('portrait-pick'),clear=by('portrait-clear')
 const preview=by('portrait-preview'),note=by('portrait-info'),receipt=by('portrait-result'),reply=by('reply')
 let saved=false,remove=false,job=null,generation=0
 function sync(){
  const coming=reply.elements.attendance.value==='yes'
  box.disabled=box.hidden=!coming
  by('portrait-warn').hidden=coming||!saved
  clear.hidden=!job&&!saved
  pick.textContent=job||saved&&!remove?'换一张照片':'＋　选择一张照片'
  clear.textContent=job?'取消选择':remove?'撤销移除':'移除'
  if(!job)say(note,saved?(remove?'更新回执后，将移除之前的个人照。':'已收到你的个人照。无需重复上传。'):'')
 }
 function reset(hasPhoto=false){
  ++generation
  saved=hasPhoto
  job=null
  remove=false
  source.value=''
  preview.hidden=true
  preview.removeAttribute('src')
  sync()
 }
 pick.onclick=()=>source.click()
 clear.onclick=()=>{
  if(job)reset(saved)
  else{remove=!remove;sync()}
 }
 source.onchange=()=>{
  const file=source.files[0]
  if(!file)return
  reset(saved)
  const current=generation
  say(note,'正在处理照片，可以先提交回执。')
  job=Promise.resolve().then(()=>window.prepareIslandPhoto(file,'portrait')).then(data=>{
   if(current===generation){
    preview.src='data:image/jpeg;base64,'+data.thumb
    preview.hidden=false
    say(note,'已选好，将随回执一起提交。')
   }
   return data
  }).catch(e=>{
   if(current===generation)say(note,e.message+' 仍可直接提交回执。',true)
   return null
  })
  sync()
 }
 reply.addEventListener('change',sync)
 reply.addEventListener('reset',()=>{reset();setTimeout(sync,0)})
 const request=async(path,fields,policy)=>{
  if(path==='/guest/recall'){
   const data=await guest(path,fields,policy)
   reset(data.hasPortrait===true)
   setTimeout(sync,0)
   return data
  }
  if(path!=='/guest/reply')return guest(path,fields,policy)
  const photoJob=fields.attendance==='yes'?job:null
  pick.disabled=clear.disabled=true
  try{
   const result=await guest(path,{...fields,removePortrait:remove&&!photoJob},policy)
   if(!result.ok)return result
   // Save the edit key before a slow photo conversion or upload can be interrupted.
   // island.js also checks storage when it renders the receipt.
   try{localStorage.setItem(keyname,fields.key)}catch{}
   say(receipt,'')
   if(photoJob){
    say(by('rsvp-status'),'回执已收到，正在提交个人照…')
    try{
     const picture=await photoJob
     if(!picture)throw Error('照片未能读取。')
     const response=await guest('/guest/portrait',{key:fields.key,...picture})
     if(!response.ok)throw Error('未收到照片确认。')
     say(receipt,'个人照也收到了，惊喜留到婚礼当天。')
    }catch(e){
     say(receipt,'回执已保存。'+e.message+' 这次的个人照未确认收到，稍后可点「修改回执」补传。',true)
    }
    say(by('rsvp-status'),'')
   }else if(result.hasPortrait)say(receipt,'已保留之前提交的个人照。')
   else if(saved)say(receipt,'之前的个人照已移除。')
   return result
  }finally{pick.disabled=clear.disabled=false}
 }
 window.callApi=request
 sync()
 resume()
})()
