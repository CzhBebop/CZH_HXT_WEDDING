(() => {
 'use strict'
 const by=id=>document.getElementById(id)
 // The desk uses the existing same-origin network client, with separate administrator authentication.
 if(window!==window.top && new URLSearchParams(location.search).get('channel')==='desk')return
 const transport=window.callApi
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
   if(e.status===401)forget()
   wait(false,e.status===401?'邀请已过期，请重新输入邀请码。':e.message,true)
  }
 }
 async function guest(path,fields={},policy){
  if(path==='/guest/health')return transport(path,{},policy)
  if(!ticket||!path.startsWith('/guest/'))throw Error('请先输入邀请码。')
  try{return await transport(path,{...fields,ticket},policy)}
  catch(e){if(e.status===401&&!e.gateway)close();throw e}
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
