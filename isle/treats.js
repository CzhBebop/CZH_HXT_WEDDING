// One stable random browser id for counting, one request key per intentional tap.
function makeTreats(onChange) {
 const api = parent.isleHost
 const makeKey = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2,'0')).join('')
 const visitor = (() => {
   const name = 'ch.zhazha.visitor'
   const id = makeKey()
   for (const store of ['localStorage','sessionStorage']) {
     try {
       const saved=window[store].getItem(name)
       if (/^[a-f0-9]{64}$/.test(saved||'')) return saved
       window[store].setItem(name,id)
       return id
     } catch {}
   }
   return id
 })()
 let running=false, poll=0, rollover=0, epoch=0, writing=false, retryKey='',retryDay=''
 let state={status:'pending'}, offset=0
 const day=()=>new Date(Date.now()+offset+28800000).toISOString().slice(0,10)
 // While the counting route is unavailable, keep same-day taps on this device.
 // A repeated key is safe to replay even if two tabs try to flush it together.
 const queueName='ch.zhazha.unsent.'+visitor
 let memory=[],draining=false
 function save(items) {
   memory=items
   try {
     if(items.length)localStorage.setItem(queueName,JSON.stringify(items))
     else localStorage.removeItem(queueName)
   }catch{}
 }
 function queued(today) {
   let rows=memory
   try {const raw=localStorage.getItem(queueName);if(raw)rows=JSON.parse(raw)}catch{}
   if(!Array.isArray(rows))return []
   const keep=rows.filter(r=>r?.day===today&&/^[a-f0-9]{64}$/.test(r.key))
   if(keep.length!==rows.length)save(keep)
   return keep
 }
 function local(tap=false){
   const today=day(),rows=queued(today)
   if(tap){rows.push({day:today,key:makeKey()});save(rows)}
   show('local',{day:today,count:rows.length})
   clearTimeout(rollover)
   if(running)rollover=setTimeout(()=>{if(running){local();sync()}},86400000-(Date.now()+offset+28800000)%86400000+40)
 }
 async function drain(today,n){
   if(draining)return
   draining=true
   try{
     for(const row of queued(today).slice(0,5)){
       if(!running||document.hidden||writing||n!==epoch||day()!==today)break
       const data=await api.treats({visitor,...row})
       if(!Number.isSafeInteger(data.count)||data.day!==today)break
       save(queued(today).filter(r=>r.key!==row.key))
       if(n===epoch)receive(data)
     }
   }catch{}finally{draining=false}
 }
 function show(status,data) {
   state={...(data||state),status}
   if(running)onChange(state)
 }
 function receive(data) {
   if(!Number.isSafeInteger(data?.count)||!Number.isSafeInteger(data?.people)||data.people<0||
      data.people>data.count||!/^\d{4}-\d\d-\d\d$/.test(data.day)||!Number.isSafeInteger(data.now))throw Error('counts')
   offset=data.now-Date.now()
   show('ready',data)
   if(!running)return
   clearTimeout(rollover)
   rollover=setTimeout(()=>{
     if(!running||document.hidden||writing)return
     show('pending');sync()
   },86400000-(data.now+28800000)%86400000+140)
 }
 async function sync() {
   if(!running||document.hidden||writing)return
   if(!state.day||state.day!==day())show('pending')
   const n=++epoch
   try {
     const data=await api.treats({})
     if(n===epoch){receive(data);drain(data.day,n)}
   }catch(e){
     if(n!==epoch)return
     if(e?.status===404&&!e.gateway)local()
     else show('offline')
   }
 }
 async function feed() {
   if(!writing&&state.status==='local'){local(true);return 'ok'}
   if(writing||state.status!=='ready')return 'busy'
   writing=true;epoch++;show('pending')
   if(!retryKey||retryDay!==day()){retryKey=makeKey();retryDay=day()}
   try{
     const row=await api.treats({visitor,key:retryKey})
     receive(row)
     retryKey=''
     return 'ok'
   }catch{show('offline');return 'offline'}
   finally{writing=false}
 }
 function enter() {
   if(!running){
     running=true
     document.addEventListener('visibilitychange',sync)
     window.addEventListener('pageshow',sync)
     window.addEventListener('online',sync)
     poll=setInterval(sync,30000)
   }
   return sync()
 }
 function leave() {
   running=false; epoch++; clearInterval(poll); clearTimeout(rollover)
   document.removeEventListener('visibilitychange',sync)
   window.removeEventListener('pageshow',sync)
   window.removeEventListener('online',sync)
 }
 return {enter,leave,feed,snapshot:()=>state}
}
