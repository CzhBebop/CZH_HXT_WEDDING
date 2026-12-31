
'use strict';
(() => {
// Share the same-origin transport with the invitation. No admin credential in page storage.
const wire = document.getElementById('desk-wire')
async function callApi(path, fields) {
 if (!path.startsWith('/desk/')) throw Error('请求无效。')
 const deadline=Date.now()+15000
 while(Date.now()<deadline) {
   const api=wire.contentWindow
   if(api?.location.origin===location.origin){
    if(typeof api.deskTransport==='function')return api.deskTransport(path,fields)
    // Compatibility while a cached copy of the invitation is being replaced.
    if(api.document.readyState==='complete'&&typeof api.callApi==='function')return api.callApi(path,fields)
   }
   await new Promise(resolve=>setTimeout(resolve,120))
 }
 throw Error('婚礼服务尚未就绪，请刷新后重试。')
}
window.photoDeskRequest=async(path,fields)=>{
 const current=session
 if(!active(current))throw Error('请先登录。')
 try{
  const result=await callApi(path,{...fields,token})
  if(!active(current))throw Error('登录已过期。')
  return result
 }catch(e){if(current===session)unauthorized(e);throw e}
}
let token='',expires=0,session=0,loadVersion=0,expiryTimer;
const blobs=new Set();

const el=id=>document.getElementById(id),node=(tag,str,cls)=>{let n=document.createElement(tag);n.textContent=str||'';if(cls)n.className=cls;return n}
const when=n=>new Date(/^\d+$/.test(String(n))?Number(n):n).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})
const tripColumns=[
 ['drive','结伴自驾'],['driver','持证司机'],['drivers','愿意开车的人'],
 ['rental','租车（元/人/天）'],['car','偏好车型'],['otherCar','其他车型或品牌'],
 ['hotel','双人间（元/间/晚）']
]
const joining=r=>r.leave==='yes'&&r.attendance!=='no'
function preferences(r){
 if(!joining(r)||!r.tripPrefs)return {}
 const p=r.tripPrefs
 const values={drive:({yes:'接受',maybe:'待定',no:'不接受'})[p.drive],hotel:p.hotel}
 if(p.drive==='yes'){
  values.driver=({yes:'有人愿意开',licensed:'有驾照，不便开',no:'没人能开',maybe:'待定'})[p.driver]
  if(p.driver==='yes'&&Array.isArray(p.drivers))values.drivers=p.drivers.join('、')
  values.rental=p.rental
  values.car=p.car
  if(p.car==='其他')values.otherCar=p.otherCar
 }
 return values
}
const heads=['姓名','同伴','出席','出发地','婚礼后同行','可玩天数','想玩项目','其他项目','更新时间',...tripColumns.map(([,label])=>label)]
function text(r){
 const prefs=preferences(r)
 return [r.name,r.companions.join('、'),{yes:'确定',no:'无法参加',maybe:'待定'}[r.attendance],r.departure,{yes:'能请假',maybe:'协调中',no:'不同行',na:'—'}[r.leave],r.days,r.activities.join('、'),r.ideas,when(r.updated),...tripColumns.map(([key])=>prefs[key]||'')]
}
heads.forEach(k=>el('labels').append(node('th',k)))
let forms=[],posts=[]
let clearRevision='',clearing=false
const clearButton=el('clear-rsvps'),check=el('clear-check'),outcome=el('clear-status')
function clearNotice(message='',error=false){
 outcome.textContent=message
 outcome.classList.toggle('error',error)
}
function lockClear(){
 if(check.open)check.close()
 clearButton.disabled=true
 clearRevision=''
}
clearButton.onclick=()=>{
 if(!active()||clearing||clearButton.disabled||!forms.length||!clearRevision)return
 const message='将永久删除全部 '+forms.length+' 份回执和对应的婚后旅行问卷，包括筛选后未显示的回执。'
 el('clear-scope').textContent=message
 if(check.showModal)check.showModal()
 else if(window.confirm(message+'\n'+el('clear-note').textContent))clearAll()
}
el('clear-cancel').onclick=()=>check.close()
el('clear-confirm').onclick=()=>{if(check.open)clearAll()}
async function clearAll(){
 if(!active()||clearing||clearButton.disabled||!clearRevision||!forms.length)return
 const current=session,revision=clearRevision,count=forms.length
 clearing=true
 lockClear()
 el('reload').disabled=el('export').disabled=true
 clearNotice('正在清空回执…')
 try{
  const data=await callApi('/desk/clear-rsvps',{token,revision,confirm:'清空回执'})
  if(!active(current))return
  if(!data.ok||data.removed!==count)throw Error()
  forms=[]
  for(const id of ['find','att','trip'])el(id).value=''
  stats();charts();tripCharts();rows()
  clearNotice('已清空 '+count+' 份回执及对应问卷。照片和留言均已保留。')
 }catch(err){
  if(!active(current)||unauthorized(err))return
  clearNotice(err.status===409?'回执有变化，本次未清空。请刷新名单后再确认。':'未能确认清空结果，请先刷新名单核对。',true)
  clearing=false
  el('reload').disabled=false
  return
 }
 clearing=false
 await load()
}
const people=list=>list.reduce((n,r)=>n+1+r.companions.length,0)
function capacity(storage){
 const box=el('capacity')
 box.hidden=true
 box.replaceChildren()
 if(!storage)return
 const {usedMB,photoMB,limitMB,paused,external,migrated,total,queued,privateCount}=storage
 if(![usedMB,photoMB,limitMB].every(n=>Number.isFinite(n)&&n>=0)||!limitMB)return
 const usage='数据库总占用 '+usedMB.toFixed(1)+' / '+limitMB+' MB'
 if(external){
  const counts=Number.isSafeInteger(total)&&Number.isSafeInteger(privateCount)&&total>=privateCount
    ? '照片墙 '+(total-privateCount)+' 张 · 私密回执 '+privateCount+' 张' : ''
  const progress=Number.isSafeInteger(migrated)&&Number.isSafeInteger(total)&&total>0
   ? '已存入云存储 '+migrated+' / '+total+' 张' : ''
  for(const item of [usage+'（含系统数据）','照片及缩略图 '+photoMB.toFixed(1)+' MB',counts,progress]){
   if(item)box.append(node('small',item))
  }
  if(Number.isSafeInteger(queued)&&queued>0)box.append(node('strong','　待清理 '+queued+' 项'))
 }else{
  box.append(node('small',usage+'，其中照片约 '+photoMB.toFixed(1)+' MB。'))
 }
 if(paused)box.append(node('strong',' 已暂停接收新照片，回执仍可提交。'))
 else if(usedMB>=limitMB*.8)box.append(node('strong',' 容量接近上限，请及时检查存储用量。'))
 box.hidden=false
}
function stats(){
 let list=el('stats');list.replaceChildren()
 for(const [label,n] of [['回执 / 份',forms.length],['确定出席 / 人',people(forms.filter(r=>r.attendance==='yes'))],['出席待定 / 人',people(forms.filter(r=>r.attendance==='maybe'))],['无法出席 / 份',forms.filter(r=>r.attendance==='no').length],['可请假同行 / 组',forms.filter(r=>r.leave==='yes').length],['请假待定 / 组',forms.filter(r=>r.leave==='maybe').length]]){
  let box=node('div');box.append(node('small',label),node('strong',String(n)));list.append(box)
 }
}
function chart(box,items,unit){
 let total=new Map();box.replaceChildren()
 for(const [place,n]of items)total.set(place,(total.get(place)||0)+n)
 let list=[...total].sort((a,b)=>b[1]-a[1])
 if(!list.length)box.append(node('p','暂无数据','empty'))
 for(const [label,n] of list){let line=node('div'),bar=node('i');bar.style.width=(100*n/list[0][1])+'%';line.append(node('span',label),node('strong',n+' '+unit));box.append(line,bar)}
}
function charts(){
 const v=el('trip').value
 chart(el('picks'),forms.filter(r=>v?r.leave===v:['yes','maybe'].includes(r.leave)).flatMap(r=>r.activities.map(a=>[a,1])),'票')
 chart(el('places'),forms.filter(r=>r.attendance==='yes').map(r=>[r.departure,1+r.companions.length]),'人')
}
function tripCharts(){
 const groups=forms.filter(joining)
 const answered=groups.map(preferences).filter(p=>p.drive||p.hotel)
 const n=groups.filter(r=>r.tripPrefs?.drive==='yes'&&r.tripPrefs.driver==='yes').length
 el('trip-count').textContent='已填 '+answered.length+' / '+groups.length+' 组 · '+n+' 组有人愿意开车'
 const root=el('trip-charts');root.replaceChildren()
 if(!answered.length)return
 for(const [key,label] of tripColumns){
  if(key==='drivers'||key==='otherCar')continue
  const part=node('div'),bars=node('div','','chart')
  chart(bars,answered.filter(p=>p[key]).map(p=>[p[key],1]),'组')
  part.append(node('h3',label),bars)
  root.append(part)
 }
}
function rows(){
 let root=el('records'),term=el('find').value.trim().toLowerCase(),att=el('att').value;root.replaceChildren()
 let found=forms.filter(r=>(!att||att===r.attendance)&&text(r).join(' ').toLowerCase().includes(term))
 el('count').textContent='显示 '+found.length+' 份回执，其中确定到场 '+people(found.filter(r=>r.attendance==='yes'))+' 人'
 found.forEach(r=>{let tr=node('tr');text(r).forEach(v=>tr.append(node('td',v||'—')));root.append(tr)})
}
function board(){
 const root=el('posts');root.replaceChildren()
 if(!posts.length)root.append(node('p','还没有留言','empty'))
 posts.forEach(p=>{let line=node('div','','row'+(p.hidden?' muted':'')),left=node('div'),btn=node('button',p.hidden?'恢复公开':'隐藏留言')
 left.append(node('strong',p.nickname),node('small','　'+when(p.sent)),node('p',p.message));line.append(left,btn);root.append(line)
 btn.onclick=async()=>{
  if(!active()||btn.disabled)return;
  const current=session;
  btn.disabled=true;
  el('mod-status').textContent='';
  try{
   await callApi('/desk/moderate',{token,id:p.id,hidden:!p.hidden});
   if(active(current))await load();
  }catch(err){
   if(!active(current)||unauthorized(err))return;
   btn.disabled=false;
   el('mod-status').textContent='未能确认留言状态，请刷新后再试。';
  }
 }
 })
}
function clearSession(reason=''){
 lockClear();clearNotice();clearing=false;
 window.dispatchEvent(new Event('desk:clear'));
 ++session;
 ++loadVersion;
 clearTimeout(expiryTimer);
 const oldToken=token;
 token='';expires=0;forms=[];posts=[];
 for(const url of blobs)URL.revokeObjectURL(url);
 blobs.clear();
 el('dashboard').hidden=true;
 el('dashboard-content').hidden=true;
 capacity();
 el('trip-plan').open=false;
 for(const id of ['stats','places','picks','trip-count','trip-charts','posts','records','status','count','mod-status'])el(id).replaceChildren();
 for(const id of ['find','trip','att','username','password'])el(id).value='';
 el('export').disabled=true;
 el('reload').disabled=false;
 el('unlock').hidden=false;
 el('problem').textContent=reason;
 el('enter').disabled=false;
 el('enter').textContent='登录';
 return oldToken;
}
function revoke(oldToken){
 if(oldToken)callApi('/desk/logout',{token:oldToken}).catch(()=>{});
}
function leave(){revoke(clearSession())}
function expired(){clearSession('登录已过期，请重新登录。')}
function active(current=session){
 if(current!==session||!token)return false;
 if(Date.now()>=expires){expired();return false}
 return true;
}
function scheduleExpiration(){
 clearTimeout(expiryTimer);
 if(!active())return;
 expiryTimer=setTimeout(scheduleExpiration,Math.min(2147483600,Math.max(1,expires-Date.now())));
}
function unauthorized(err){
 if(err&&!err.gateway&&(err.status===401||err.status===403)){
  clearSession('登录已失效，请重新登录。');
  return true;
 }
 return false;
}
async function load(){
 if(!active()||clearing)return;
 lockClear();
 if(outcome.classList.contains('error')||forms.length)clearNotice();
 const current=session,version=++loadVersion;
 el('reload').disabled=el('export').disabled=true;
 el('status').classList.remove('error');
 el('status').textContent='正在读取回执…';
 try{
  const data=await callApi('/desk/data',{token});
  if(!active(current)||version!==loadVersion)return;
  if(!Array.isArray(data.forms)||!Array.isArray(data.posts))throw Error();
  forms=data.forms;posts=data.posts;
  if(forms.length&&/^[a-f0-9]{64}$/.test(data.clearRevision)){
   clearRevision=data.clearRevision;
   clearButton.disabled=false;
  }
  stats();charts();tripCharts();rows();board();capacity(data.storage);
  el('unlock').hidden=true;
  el('dashboard').hidden=false;
  el('dashboard-content').hidden=false;
  window.dispatchEvent(new CustomEvent('desk:ready',{detail:{external:data.storage?.external===true}}));
  el('status').textContent='更新于 '+when(Date.now());
  el('mod-status').textContent='';
  el('export').disabled=!forms.length;
 }catch(err){
  if(!active(current)||version!==loadVersion||unauthorized(err))return;
  el('unlock').hidden=true;
  el('dashboard').hidden=false;
  el('status').classList.add('error');
  el('status').textContent=el('dashboard-content').hidden?
   '暂时无法读取回执，请检查网络后点击「刷新」。':'更新失败，当前为上次读取的结果，请稍后刷新。';
 }finally{
  if(current===session&&version===loadVersion)el('reload').disabled=false;
 }
}
el('sign').onsubmit=async event=>{
 event.preventDefault();
 if(el('enter').disabled||token)return;
 const username=el('username').value.trim();
 if(!username||!el('password').value){
  el('problem').textContent='请输入账号与密码。';return;
 }
 const current=++session;
 el('enter').disabled=true;el('enter').textContent='正在登录…';el('problem').textContent='';
 try{
  const request=callApi('/desk/login',{username,password:el('password').value});
  el('password').value='';
  const login=await request;
  if(current!==session){revoke(login&&login.token);return}
  if(!login||typeof login.token!=='string'||!login.token||!Number.isSafeInteger(login.expires)||login.expires<=Date.now()){
   throw Error();
  }
  el('username').value='';
  token=login.token;expires=login.expires;
  scheduleExpiration();
  await load();
 }catch(err){
  if(current!==session)return;
  const status=err&&err.status;
  el('password').value='';
  el('problem').textContent=err?.gateway?err.message:status===401||status===403||status===400?'账号或密码不正确，请重新输入。':
   status===429?'尝试次数过多，请稍后再试。':'暂时无法登录，请检查网络后重试。';
  el('enter').disabled=false;el('enter').textContent='登录';
 }
};
el('logout').onclick=async()=>{
 const oldToken=clearSession(),current=session;
 if(!oldToken)return;
 try{
  await callApi('/desk/logout',{token:oldToken});
 }catch(err){
  if(current===session&&(err.gateway||err.status!==401&&err.status!==403))el('problem').textContent='本页数据已清除，服务器未确认退出。';
 }
};
window.addEventListener('pagehide',leave);
window.addEventListener('pageshow',e=>{if(e.persisted)leave()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&token)scheduleExpiration()});
const csv=v=>{let t=String(v);if(/^[\s\uFEFF]*[=+@\-＝＋－＠]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'}
el('export').onclick=()=>{
 if(!active()||!forms.length||el('export').disabled)return;
 const a=node('a'),data=[heads,...forms.map(text)].map(r=>r.map(csv).join(',')).join('\r\n')
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+data],{type:'text/csv;charset=utf-8'}));a.download='CH0301-宾客回执.csv';blobs.add(a.href);a.click();setTimeout(()=>{if(blobs.delete(a.href))URL.revokeObjectURL(a.href)},3000)
}
el('reload').onclick=load;el('att').onchange=rows;el('find').oninput=rows;el('trip').onchange=charts;
el('export').disabled=true;
el('enter').disabled=false;
})();

