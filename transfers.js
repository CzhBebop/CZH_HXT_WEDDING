// Authorize every view through the existing invitation / desk sessions.
// Keep uploads and compatibility reads below the JSON gateway limit.
(() => {
 'use strict'
 const partBytes = 672 * 1024, maxBytes = 10000000
 const encode = async blob => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result.split(',')[1])
  reader.onerror = reader.onabort = () => reject(Error('照片读取失败，请重新选择。'))
  reader.readAsDataURL(blob)
 })
 const blobFor = text => {
  const pieces = []
  for(let start=0; start<text.length; start+=65536){
   const chars = atob(text.slice(start,start+65536)), out = new Uint8Array(chars.length)
   for(let k=0; k<chars.length; k++) out[k] = chars.charCodeAt(k)
   pieces.push(out)
  }
  return new Blob(pieces,{type:'image/jpeg'})
 }
 // Multi-person replies should not hold eleven large data URLs in the JS heap.
 window.packPortrait = picture => ({thumb:picture.thumb, photo:blobFor(picture.photo)})
 async function digest(blob) {
  const result = await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
  return Array.from(new Uint8Array(result),n=>n.toString(16).padStart(2,'0')).join('')
 }
 async function parts(count, first, action) {
  let cursor=first, failure
  await Promise.all(Array.from({length:Math.min(3,count-first)},async()=>{
   while(!failure && cursor<count){
    const i=cursor++
    try { await action(i) } catch(e) { failure=e }
   }
  }))
  if(failure) throw failure
 }
 const failed = () => Error('照片传输未完成，请重试。')
 async function send(raw,path,fields,policy) {
  const {photo,thumb,onProgress,...meta} = fields
  const blob = photo instanceof Blob ? photo : blobFor(photo)
  if(!blob.size || blob.size>maxBytes) throw Error('处理后的照片不能超过 10 MB。')
  if(blob.size<=partBytes) return raw(path,{...meta,photo:typeof photo==='string'?photo:await encode(blob),thumb},policy)
  const bytes=blob.size, sha=await digest(blob), count=Math.ceil(bytes/partBytes)
  const start=await raw(path,{...meta,phase:'start',bytes,sha},policy)
  if(!start.ok || !start.transfer) throw failed()
  const job={...meta,transfer:start.transfer,bytes,sha}
  let done=0
  await parts(count,0,async i=>{
   const data=await encode(blob.slice(i*partBytes,(i+1)*partBytes))
   // The same index is immutable. Only repeat an identical part on a transport failure.
   for(let trial=0;trial<2;trial++){
    try{
     const result=await raw(path,{...job,phase:'part',part:i,data},policy)
     if(!result.ok) throw failed()
     break
    }catch(e){
     if(trial || !(e.unavailable || e.status>=500)) throw e
     await new Promise(resolve=>setTimeout(resolve,450))
    }
   }
   done++
   if(onProgress) onProgress(done,count)
  })
  return raw(path,{...job,phase:'finish',thumb},policy)
 }
 async function receive(raw,path,fields,policy,first,signal) {
  if(!first) first=await raw(path,{...fields,part:0},policy)
  if(!first.segmented) return first
  const {bytes,sha}=first
  if(!Number.isInteger(bytes) || bytes<=partBytes || bytes>maxBytes || !/^[0-9a-f]{64}$/.test(sha)) throw failed()
  const buffers=[first.photo]
  const count=Math.ceil(bytes/partBytes)
  await parts(count,1,async part=>{
   if(signal?.aborted) throw failed()
   const r=await raw(path,{...fields,part},policy)
   if(!r.segmented || r.part!==part || r.bytes!==bytes || r.sha!==sha || r.state!==first.state) throw failed()
   buffers[part]=r.photo
  })
  const photo=buffers.join(''), blob=blobFor(photo)
  if(blob.size!==bytes || await digest(blob)!==sha) throw failed()
  return {...first,photo}
 }
 // Only the approved board JPEG may use a temporary link. Never save the URL,
 // portrait files or permission responses. Re-check publication even on cache hits.
 const host='https://planned-wallaby-d4f66zuk6d1e908c.api.tcloudbasegateway.cn'
 const signedPhoto=/^\/v1\/storages\/object\/sign\/ch0301-board\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}-photo\.jpg\?token=[a-zA-Z0-9_.%~-]+$/
 const recent=new Map()
 let used=0
 window.addEventListener('island:close',()=>{ recent.clear(); used=0 })
 function remember(sha,blob) {
  used-=recent.get(sha)?.size || 0
  recent.delete(sha)
  recent.set(sha,blob)
  used+=blob.size
  while(recent.size>6 || used>24000000) {
   const key=recent.keys().next().value
   used-=recent.get(key).size
   recent.delete(key)
  }
 }
 async function download(path,bytes,signal) {
  const ctrl=new AbortController(), abort=()=>ctrl.abort()
  signal?.addEventListener('abort',abort,{once:true})
  let timer
  const idle=(ms=15000)=>{clearTimeout(timer);timer=setTimeout(abort,ms)}
  try {
   idle()
   const res=await fetch(host+path,{signal:ctrl.signal,credentials:'omit',
    redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'})
   const size=res.headers.get('content-length')
   if(res.status!==200 || (size!==null && Number(size)!==bytes)) {
    ctrl.abort()
    throw failed()
   }
   if(!res.body?.getReader){
    idle(150000)
    const blob=await res.blob()
    return blob.slice(0,blob.size,'image/jpeg')
   }
   const reader=res.body.getReader(), parts=[]
   let received=0
   while(true) {
    const {done,value}=await reader.read()
    if(done) break
    received+=value.byteLength
    if(received>bytes) {ctrl.abort();throw failed()}
    parts.push(value)
    idle()
   }
   return new Blob(parts,{type:'image/jpeg'})
  } finally {
   clearTimeout(timer)
   signal?.removeEventListener('abort',abort)
  }
 }
 async function boardPhoto(raw,{id,ticket,signal},policy) {
  const api='/guest/photo', fields={id,ticket}
  if(!window.crypto?.subtle) return receive(raw,api,fields,policy,null,signal)
  const first=await raw(api,{...fields,part:0,direct:true},policy)
  const {name,caption,state,bytes,sha,path}=first
  if(signal?.aborted || state!=='published') throw failed()
  if(!path) return receive(raw,api,fields,policy,first,signal)
  try {
   if(!Number.isSafeInteger(bytes) || bytes<1 || bytes>maxBytes ||
     !/^[0-9a-f]{64}$/.test(sha) || typeof path!=='string' || !signedPhoto.test(path)) throw failed()
   let photo=recent.get(sha)
   if(!photo) {
    photo=await download(path,bytes,signal)
    if(photo.size!==bytes || await digest(photo)!==sha) throw failed()
   }
   if(signal?.aborted || photo.size!==bytes) throw failed()
   remember(sha,photo)
   return {name,caption,state,photo}
  } catch(error) {
   if(signal?.aborted) throw error
   // If storage is unreachable, expired or damaged, let the server authorize
   // the old transfer again. Function denials never enter this catch block.
   return receive(raw,api,fields,policy,null,signal)
  }
 }
 window.mediaTransport = raw => async (path,fields={},policy)=>{
  if(path==='/guest/portrait'||path==='/guest/upload') return send(raw,path,fields,policy)
  if(path==='/guest/photo') return boardPhoto(raw,fields,policy)
  if(path==='/desk/photo') return receive(raw,path,fields,policy)
  const result=await raw(path,fields,policy)
  if(path==='/guest/enter'||path==='/guest/session') window.islandHD=result.hd===true && !!window.crypto?.subtle
  return result
 }
})()
