// Private wedding media travels through the existing invitation / desk sessions.
// Keep every call below the gateway limit, including base64 and the JSON envelope.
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
 async function receive(raw,path,fields,policy) {
  const first=await raw(path,{...fields,part:0},policy)
  if(!first.segmented) return first
  const {bytes,sha}=first
  if(!Number.isInteger(bytes) || bytes<=partBytes || bytes>maxBytes || !/^[0-9a-f]{64}$/.test(sha)) throw failed()
  const buffers=[first.photo]
  const count=Math.ceil(bytes/partBytes)
  await parts(count,1,async part=>{
   const r=await raw(path,{...fields,part},policy)
   if(!r.segmented || r.part!==part || r.bytes!==bytes || r.sha!==sha || r.state!==first.state) throw failed()
   buffers[part]=r.photo
  })
  const photo=buffers.join(''), blob=blobFor(photo)
  if(blob.size!==bytes || await digest(blob)!==sha) throw failed()
  return {...first,photo}
 }
 window.mediaTransport = raw => async (path,fields={},policy)=>{
  if(path==='/guest/portrait'||path==='/guest/upload') return send(raw,path,fields,policy)
  if(path==='/guest/photo'||path==='/desk/photo') return receive(raw,path,fields,policy)
  const result=await raw(path,fields,policy)
  if(path==='/guest/enter'||path==='/guest/session') window.islandHD=result.hd===true && !!window.crypto?.subtle
  return result
 }
})()
