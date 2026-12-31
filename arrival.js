(() => {
 'use strict'
 const by=id=>document.getElementById(id)
 // Share island.js's gateway, timeout handling and host selection with the desk.
 // Only listed reads are safe to replay. A failed POST may already have committed.
 const reads=new Set(['/guest/health','/guest/session','/guest/gallery','/guest/photo',
  '/guest/recall','/desk/data','/desk/gallery','/desk/photo'])
 const transient=e=>(e.status===0&&e.unavailable)||(e.status>=500&&e.status<=599)
 const appBusy=e=>!e.gateway&&e.status===503
 async function rawTransport(path,fields={},policy='origin'){
  const probe=path==='/guest/health'
  const read=reads.has(path)||((path==='/guest/messages'||path==='/guest/treats')&&fields.key===undefined)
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
    // Leave room for the first domestic connection on slow networks. Keep failover and writes unchanged.
    const probeWait=!connected&&index===1&&window===window.top?16000:7800
    const result=await sendRequest(weddingApiHosts[index],path,fields,policy,probe?probeWait:read?10000:20000)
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
 // Prefer the same domestic host as the existing gallery. Keep the other for failover.
 if(!connected&&weddingApiHosts[1]?.includes('.tcloudbasegateway.cn/'))activeHost=1
 const transport=window.mediaTransport?window.mediaTransport(rawTransport):rawTransport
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
 // Share the retry budget across the entry script and the 3D view. Never
 // replay login or form requests. A late event cannot restart an old attempt.
 const retry=by('isle-retry'),fallback=by('isle-fallback'),line=by('voyage-line')
 const meter=by('sea-progress'),maxRetries=3
 let timer,sampler,turn=0,reconnects=0
 function progress(value){
  if(meter.getAttribute('aria-valuenow')===String(value))return
  meter.setAttribute('aria-valuenow',value)
  meter.style.setProperty('--loaded',value+'%')
 }
 function cancel(){clearTimeout(timer);clearInterval(sampler);turn++}
 function stop(){cancel();reconnects=0}
 function run(connect,firstWait=20000,sample){
  function attempt(){
   cancel()
   const current=turn,deadline=reconnects?15000:firstWait
   const earliest=performance.now()+Math.min(deadline,6000)
   retry.hidden=fallback.hidden=true
   meter.hidden=false
   progress(0)
   line.nextElementSibling.hidden=false
   line.textContent=reconnects?'正在重连 · '+reconnects+' / '+maxRetries:'正在乘风登岛'
   const failed=()=>{
    if(current!==turn)return
    cancel()
    // Space out explicit network errors. Slow connections get the full timeout.
    timer=setTimeout(()=>{
     if(reconnects<maxRetries){reconnects++;attempt();return}
     line.textContent='暂时没能登岛'
     meter.hidden=true
     line.nextElementSibling.hidden=true
     retry.hidden=fallback.hidden=false
    },Math.max(0,earliest-performance.now()))
   }
   timer=setTimeout(failed,deadline)
   if(sample)sampler=setInterval(sample,120)
   connect(reconnects,failed)
  }
  retry.onclick=()=>{stop();attempt()}
  attempt()
 }
 window.islandLoader={run,stop,progress}
 window.addEventListener('island:close',stop)
 function prepareIsland(){
  const src=by('isle-router')?.src,params=new URLSearchParams(location.search)
  if(!src||window.isleHost||params.has('check')||params.get('view')==='classic'||params.get('channel')==='desk')return
  shell.classList.add('isle-on')
  by('isle-window').hidden=false
  let first=true
  run((n,failed)=>{
   if(first){first=false;return} // The page already requested the original script.
   const script=document.createElement('script')
   script.src=src+'&retry='+n
   script.onerror=failed
   document.head.append(script)
  },1200)
 }
 function open(pass){
  ticket=pass
  try{sessionStorage.setItem(sessionKey,pass)}catch{}
  code.value=''
  entrance.hidden=true
  prepareIsland()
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

 // Portrait files are never form fields. Save the RSVP before sending each private portrait.
 const box=by('portrait'),list=by('portrait-list'),reply=by('reply'),receipt=by('portrait-result')
 const warning=by('portrait-warn'),hint=by('portrait-hint'),status=by('rsvp-status')
 let pool=[],active=[],queue=Promise.resolve()
 const names=()=>reply.elements.friends.value.split(/[、,，;；/\n]/).map(s=>s.trim()).filter(Boolean)
 const alias=p=>p.label.value.trim()
 const caption=p=>alias(p)&&alias(p)!==p.name?p.name+'（'+alias(p)+'）':p.name+(p.ordinal>1?'（第 '+p.ordinal+' 位）':'')
 function draw(p){
  const selected=!!p.job
  p.edit.hidden=!selected&&!p.saved
  p.label.disabled=p.remove
  p.clear.textContent=selected?'取消选择':p.remove?'撤销移除':'移除'
  p.pick.textContent=selected||p.saved&&!p.remove?'换一张':'＋ 选照片'
  if(!selected){
   p.preview.hidden=true
   p.preview.removeAttribute('src')
   say(p.info,!p.saved?'':p.remove?'更新回执后会移除这张照片。':'已收到，保留这张就好。')
  }
 }
 function person(id,name,stored){
  const row=by('portrait-template').content.firstElementChild.cloneNode(true)
  row.dataset.id=id
  const p={id,name,row,original:name,saved:!!stored?.hasPortrait,stored:!!stored,job:null,remove:false}
  for(const key of ['file','pick','preview','clear','info','label','edit']){
   p[key]=row.querySelector('.portrait-'+key)
   if(id==='self')p[key].id='portrait-'+key
  }
  p.label.value=stored?.label||name
  p.pick.onclick=()=>p.file.click()
  p.clear.onclick=()=>{
   if(p.job)p.job=null
   else p.remove=!p.remove
   draw(p)
   warn()
  }
  p.file.onchange=()=>{
   const file=p.file.files[0]
   if(!file)return
   p.file.value=''
   p.remove=false
   p.preview.hidden=true
   p.preview.removeAttribute('src')
   say(p.info,'正在处理照片，可以先提交回执。')
   // Serialize decodes so that large phone photos never compete for the same canvas memory.
   const job=queue.then(async()=>{
    if(p.job!==job)return null
    try{
     const picture=await window.prepareIslandPhoto(file,'portrait')
     if(p.job!==job)return null
     p.preview.src='data:image/jpeg;base64,'+picture.thumb
     p.preview.hidden=false
     say(p.info,p.saved?'更新回执后换成这张。':'选好了，随回执一起提交。')
     return window.islandHD&&window.packPortrait?window.packPortrait(picture):picture
    }catch(e){
     if(p.job===job)say(p.info,e.message+' 仍可直接提交回执。',true)
     return null
    }
   })
   queue=job.then(()=>{})
   p.job=job
   draw(p)
   warn()
  }
  draw(p)
  return p
 }
 // Match by exact name and occurrence, never by row number. Keep removed entries until
 // submission so that cutting, reordering and retyping names does not lose an upload.
 function sync(){
  const coming=reply.elements.attendance.value==='yes'
  box.disabled=box.hidden=!coming
  const friends=names()
  const next=[reply.elements.guest.value.trim(),...friends.slice(0,10)].map((name,index,all)=>{
   const ordinal=index?all.slice(1,index+1).filter(n=>n===name).length:1
   let p=pool.find(x=>index?x.id!=='self'&&x.name===name&&x.ordinal===ordinal:x.id==='self')
   if(!p){
    p=person(index?newKey().slice(0,32):'self',name)
    pool.push(p)
   }
   if(!alias(p)||alias(p)===p.name)p.label.value=name
   p.name=name
   p.ordinal=ordinal
   const role=index?'同伴 '+String(index).padStart(2,'0'):'本人'
   p.row.querySelector('small').textContent=role
   p.row.querySelector('strong').textContent=name||'你的照片'
   p.row.setAttribute('aria-label',role+' '+name+' 的照片')
   p.file.setAttribute('aria-label','选择'+(name||'你')+'的照片')
   p.pick.setAttribute('aria-label',role+' '+(name||'你')+'，选择或更换照片')
   p.label.setAttribute('aria-label',role+' '+(name||'你')+'的照片名')
   p.preview.alt=(name||'你')+'的照片预览'
   return p
  })
  if(next.length!==active.length||next.some((p,i)=>p!==active[i]))list.replaceChildren(...next.map(p=>p.row))
  active=next
  pool=pool.filter(p=>active.includes(p)||p.stored||p.job||alias(p)!==p.name)
  const repeated=new Set(next.map(p=>p.name)).size<next.length
  say(hint,friends.length>10?'一份回执最多填写 10 位同伴。':repeated?'重名的朋友按填写顺序排列，记得给照片取不同的名字。':'',friends.length>10)
  warn()
 }
 function removed(){
  return pool.filter(p=>p.saved&&(box.hidden||!active.includes(p)||p.remove))
 }
 function warn(){
  const deleting=removed()
  warning.hidden=!deleting.length
  say(warning,deleting.length?'提交后会移除这些朋友的照片（'+deleting.map(caption).join('、')+'）。':'')
 }
 function reset(data={}){
  for(const p of pool)p.job=null
  active=[]
  pool=[]
  const form=data.form
  if(form?.attendance==='yes'){
   const records=data.people||[{id:'self',name:form.name,hasPortrait:data.hasPortrait}]
   for(const record of records){
    const p=person(record.id,record.name,record)
    p.ordinal=1+pool.filter(x=>x.id!=='self'&&x.name===p.name).length
    pool.push(p)
   }
  }
  // island.js fills (or resets) the text inputs immediately after this handler.
  setTimeout(sync,0)
 }
 reply.addEventListener('input',e=>{
  if(e.target.name==='friends'||e.target.name==='guest')sync()
  else if(e.target.matches('.portrait-label'))warn()
 })
 reply.addEventListener('change',e=>{if(['friends','guest','attendance'].includes(e.target.name))sync()})
 reply.addEventListener('reset',()=>reset())
 async function upload(fields,rows,result,deleting){
  const sent=[],kept=[],failed=[],selected=rows.filter(p=>p.job)
  for(const p of rows)if(p.saved&&!p.remove&&!p.job)kept.push(caption(p))
  for(const [i,p] of selected.entries()){
   say(status,'回执已收到，正在提交'+caption(p)+'的照片（'+(i+1)+' / '+selected.length+'），请先别关闭页面。')
   try{
    const picture=await p.job
    if(!picture)throw Error()
    // A server without per-person support can only receive the primary guest's photo.
    if(result.people?!result.people.some(x=>x.id===p.id&&x.name===p.name):p.id!=='self')throw Error()
    const response=await guest('/guest/portrait',{key:fields.key,personId:p.id,personName:p.name,photo:picture.photo,thumb:picture.thumb})
    if(!response.ok)throw Error()
    sent.push(caption(p))
   }catch{failed.push(caption(p))}finally{p.job=null}
  }
  const lines=[]
  if(failed.length)lines.push('回执已保存。')
  if(sent.length)lines.push(sent.join('、')+'的个人照也收到了。')
  if(kept.length)lines.push('已保留'+kept.join('、')+'的照片。')
  if(deleting.length)lines.push('已移除'+deleting.map(caption).join('、')+'的照片。')
  if(failed.length)lines.push(failed.join('、')+'的照片未确认收到，请点「修改回执」查看或补传。')
  say(receipt,lines.join(''),!!failed.length)
  say(status,'')
 }
 window.callApi=async(path,fields,policy)=>{
  if(path==='/guest/recall'){
   const data=await guest(path,fields,policy)
   if(data.form)reset(data)
   return data
  }
  if(path!=='/guest/reply')return guest(path,fields,policy)
  sync()
  const rows=fields.attendance==='yes'?active:[]
  const deleting=removed()
  const dropped=pool.filter(p=>p.job&&!rows.includes(p))
  const check=[]
  if(deleting.length)check.push('将移除'+deleting.map(caption).join('、')+'已上传的照片。')
  if(dropped.length)check.push(dropped.map(caption).join('、')+'新选的照片不会提交。')
  if(rows.length&&rows[0].saved&&rows[0].name!==rows[0].original&&!rows[0].remove&&!rows[0].job)
   check.push('将把'+rows[0].original+'的照片保留给'+rows[0].name+'。')
  if(check.length&&!confirm(check.join('\n')+'\n确定更新回执吗？'))throw Error('已取消更新，原回执和照片都还在。')
  const data={...fields,removePortrait:!!rows[0]?.remove}
  if(rows.length)data.people=rows.map(p=>({id:p.id,name:p.name,label:alias(p)===p.name?'':alias(p),remove:p.remove}))
  reply.setAttribute('inert','')
  try{
   const result=await guest(path,data,policy)
   if(!result.ok)return result
   try{localStorage.setItem(keyname,fields.key)}catch{}
   await upload(fields,rows,result,deleting)
   return result
  }finally{reply.removeAttribute('inert')}
 }
 sync()
 resume()
})()
