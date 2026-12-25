'use strict';

const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const el=(tag,str='')=>{const x=document.createElement(tag);x.textContent=str;return x};
const toggle=$('.hamburger'),mobile=$('#mobileNav');
function menu(open){toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'收起导航':'打开导航');mobile.hidden=!open}
toggle.onclick=()=>menu(mobile.hidden);
document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!mobile.hidden){menu(false);toggle.focus()}});
const phone=matchMedia('(max-width:700px)'), slides=$$('.scenery picture'),bars=$$('.slides button');
let slide=0;
function scene(n){
 const names=phone.matches?['万宁 · 日月湾','三亚 · 海岸','海口 · 中山路']:['三亚 · 海岸','万宁 · 日月湾','海口 · 中山路'];
 slide=(n+slides.length)%slides.length;
 slides.forEach((p,i)=>{p.classList.toggle('on',i===slide);bars[i].setAttribute('aria-pressed',String(i===slide));bars[i].setAttribute('aria-label','查看'+names[i])});
 $('#scene-title').textContent=names[slide]
}
bars.forEach((b,i)=>b.onclick=()=>scene(i));
scene(0);phone.addEventListener?.('change',()=>scene(slide));
let start=null;
$('.hero').addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
$('.hero').addEventListener('touchend',e=>{if(!start)return;const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;if(Math.abs(dx)>55&&Math.abs(dx)>1.55*Math.abs(dy))scene(slide+(dx<0?1:-1));start=null},{passive:true});
function countdown(){
 const days=Math.floor(Date.UTC(2027,2,1)/86400000)-Math.floor((Date.now()+28800000)/86400000);
 $('#countdown').textContent=days>0?'再过 '+days+' 天，海棠湾见。':days===0?'今天，我们结婚啦！':'谢谢你陪我们走过这一天。'
}
countdown();setInterval(countdown,60000);document.addEventListener('visibilitychange',countdown);
const openDialog=d=>{if(d.showModal)d.showModal();else d.setAttribute('open','');d.scrollTop=0};
$$('[data-letter]').forEach(b=>b.onclick=()=>openDialog($('#letter')));
$$('dialog').forEach(d=>{
 const close=()=>d.close?d.close():d.removeAttribute('open');
 d.querySelector('.close').onclick=close;
 d.onclick=e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close()}
});
$('[data-open="photos"]').onclick=async()=>{
 openDialog($('#photos'));const box=$('#credits');if(box.children.length)return;
 try{const entries=await (await fetch('photos.json')).json();
 for(const p of entries){
 const row=el('p'),a=el('a',p.by),license=el('a',p.license.includes('creativecommons')?'CC0':'Unsplash');
 a.href=p.source;license.href=p.license;
 for(const link of [a,license]){link.rel='noreferrer';link.target='_blank'}
 row.append(el('span',p.place),a,license);box.append(row)
 }}catch{box.textContent='暂时无法读取，稍后请重新打开。'}
};
function notice(box,text='',error=false){box.textContent=text;box.classList.toggle('error',error)}
function newKey(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')}
function gatewayCode(payload){
 const k=payload?.error?.code||payload?.error?.Code||payload?.code||payload?.errCode||payload?.errcode||payload?.Error?.Code||payload?.Response?.Error?.Code||payload?.error
 return (typeof k==='string'||typeof k==='number')&&/^[A-Za-z0-9_.-]{1,56}$/.test(String(k))?String(k):''
}
async function sendRequest(endpoint,path,fields,policy,timeout){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout)
 const error=(status,msg)=>Object.assign(new Error(msg),{status})
 try{
  let res,payload
  try{
   res=await fetch(endpoint,{
    credentials:'omit',mode:'cors',method:'POST',cache:'no-store',redirect:'error',
    signal:ctrl.signal,referrerPolicy:policy,keepalive:path==='/desk/logout',
    headers:{'Content-Type':'application/json',Authorization:'Bearer eyJhbGciOiJSUzI1NiIsImtpZCI6IjkyZWM4YmY4LWNhMDMtNGJjYS1iODE3LTM5MzdmYjYwNTA1MCJ9.eyJpc3MiOiJodHRwczovL3BsYW5uZWQtd2FsbGFieS1kNGY2Nnp1azZkMWU5MDhjLmFwLXNoYW5naGFpLnRjYi1hcGkudGVuY2VudGNsb3VkYXBpLmNvbSIsInN1YiI6ImFub24iLCJhdWQiOiJwbGFubmVkLXdhbGxhYnktZDRmNjZ6dWs2ZDFlOTA4YyIsImV4cCI6NDEwMTY5MDIxNSwiaWF0IjoxNzk4MDA3MDE1LCJub25jZSI6IkdXVTFjWnVlUmptV3JDdUFYRkNlRXciLCJhdF9oYXNoIjoiR1dVMWNadWVSam1XckN1QVhGQ2VFdyIsIm5hbWUiOiJBbm9ueW1vdXMiLCJzY29wZSI6ImFub255bW91cyIsInByb2plY3RfaWQiOiJwbGFubmVkLXdhbGxhYnktZDRmNjZ6dWs2ZDFlOTA4YyIsIm1ldGEiOnsicGxhdGZvcm0iOiJQdWJsaXNoYWJsZUtleSJ9LCJyb2xlIjoiYW5vbiIsImlzX2Fub255bW91cyI6dHJ1ZSwiYXBwX21ldGFkYXRhIjp7InByb3ZpZGVyIjoiYW5vbnltb3VzIiwicHJvdmlkZXJzIjpbImFub255bW91cyJdfSwidXNlcl9tZXRhZGF0YSI6eyJuYW1lIjoiQW5vbnltb3VzIn0sInVzZXJfdHlwZSI6IiIsImNsaWVudF90eXBlIjoiY2xpZW50X3VzZXIiLCJpc19zeXN0ZW1fYWRtaW4iOmZhbHNlfQ.JECzzPLD7gLCxqBZTU3h4qzhvR8PaB3d7xgwiZAMsE9IcIv84StIFpZKXUKb7P8_uRpxNYhn_BAoIZW_DWQQsbLD9wQqPvwcehLiopndMM6iEnUtihcXjhAALIjhWyf8gfPq68nh3QJ1saQjCEtMZIjq84PhJh7Qx1Rc_u3ZCi3SDgZ8kDW3pzN_nU87t7wNY5Cu-G008n2EShucVPbdMraHClTtmGDHuMLPrbSTk4RJE1MMp9O7X90rcKh3fAqFZuYqZZO8tjSH9Lr5BNRXVQAzvB4z_DUFWc0OtYXtQn3RXjHSN8DjA9jr7bcuuelG-NhwZPq-Q2AAB34lvqzBV2VSrb--N12JPhQM70wBPYgVVLnc5ZuKaG4vJIw9ZvUuY0LqDx0MDOYOHLrxaO5VQk7g6Poh590DkZR1105kJc4r9uiN19Qodb5JVN9o_CNC-vwtFzsrYtdmCLSBy2rWyuc_Dp5YDNO5X5BQvcdSyWiL4REGkiYnJHHzcazztau3LcmShpyYpbELFJhoiT78-p5h76pQm1T_xOam3gY_ECbm_pGIVSDkTxtqh4sVldE7JZg0FeluqzeO0rfPl_u9xoGsfMLTc8Cx1drNwPkvXeInqjZMNrinPckSq16GRRTeGZRHgtmGPqQEngrRekFe0V8K8GG6N_zwepFHpW4dwHs'},
    body:JSON.stringify({path,fields})
   })
   payload=await res.json().catch(()=>null)
  }catch{
   throw Object.assign(error(0,ctrl.signal.aborted?'连接超时，请稍后重试。':'暂时无法连接海岛，请检查网络后重试。'),{unavailable:true})
  }
  if(!res.ok){
   const code=gatewayCode(payload),tag='HTTP '+res.status+(code?' · '+code:'')
   const message=res.status===403?'服务暂未允许这次访问，请联系新人。':res.status===429?'请求太频繁，请稍后再试。':'服务暂时无法处理请求，请稍后重试。'
   const e=error(res.status,message+'（'+tag+'）')
   const trace=payload?.requestId||payload?.request_id||payload?.error?.requestId||payload?.error?.request_id||payload?.RequestId||res.headers?.get('x-request-id')
   e.diagnostic=tag;e.gateway=true;
   if(typeof trace==='string'&&/^[0-9a-f-]{16,44}$/i.test(trace))e.trace=trace
   e.unavailable=[404,502,503,504].includes(res.status);throw e
  }
  let out=payload
  for(let n=0;n<4&&out?.ch0301!==1;n++){
   if(typeof out==='string'){try{out=JSON.parse(out)}catch{break}}
   else out=out?.result??out?.data??out?.body??out?.Result??out?.Response
  }
  if(out?.ch0301!==1||!Number.isInteger(out.status)||!out.data||typeof out.data!=='object')throw error(502,'未收到服务确认，请稍后重试。')
  if(out.status!==200)throw error(out.status,typeof out.data.error==='string'?out.data.error:'暂时无法完成请求，请稍后重试。')
  return out.data
 }finally{clearTimeout(timer)}
}
const weddingApiHosts=['https://planned-wallaby-d4f66zuk6d1e908c.api.tcloudbasegateway.com/v1/functions/ch0301-live','https://planned-wallaby-d4f66zuk6d1e908c.api.tcloudbasegateway.cn/v1/functions/ch0301-live']
let activeHost=0,checking,connected=false
async function checkHost(n,policy='origin'){
 const health=await sendRequest(weddingApiHosts[n],'/guest/health',{},policy,8000)
 if(!health.ok||health.database!==true||health.app!=='CH0301')throw Error('未能确认数据库连接。')
 return health
}
async function ensureHost(){
 if(connected)return activeHost
 if(!checking){
  const original=activeHost
  checking=checkHost(original).catch(async err=>{
   if(!err.unavailable)throw err
   const next=1-original
   await checkHost(next)
   activeHost=next
  }).then(()=>{connected=true}).finally(()=>{checking=null})
 }
 await checking
 return activeHost
}
async function callApi(path,fields={},policy='origin'){
 if(path==='/guest/health')return checkHost(0,policy)
 const read=path==='/guest/messages'&&!fields.key
 const index=read||path==='/desk/logout'?activeHost:await ensureHost()
 try{
  const value=await sendRequest(weddingApiHosts[index],path,fields,policy,read?9000:20000)
  if(read&&Array.isArray(value.posts)&&index===activeHost)connected=true
  return value
 }catch(err){
  if(!err.unavailable)throw err
  if(index===activeHost)connected=false
  if(!read)throw err
  const next=1-index
  const value=await sendRequest(weddingApiHosts[next],path,fields,policy,9000)
  if(Array.isArray(value.posts)){activeHost=next;connected=true}
  return value
 }
}

async function api(url,data){
 const [action,q]=url.split('?')
 const info=await callApi('/guest/'+action,data||Object.fromEntries(new URLSearchParams(q)))
 if(action==='messages'&&!data&&!Array.isArray(info.posts))throw Error('留言暂时无法显示，请刷新。')
 if(action==='recall'&&!info.form)throw Error('暂时无法读取回执。')
 return info
}
const rsvp=$('#reply'),fields=rsvp.elements,post=$('#post'),going=$('#going'),vacation=$('#vacation');
const picks=['海边散步看日落','冲浪体验','浮潜或潜水','出海看海岛','雨林徒步','环岛自驾','逛老街吃小吃','酒店躺平','其他'];
function group(container,type,name,items){
 for(const item of items){
 const l=el('label'),input=el('input');input.name=name;input.value=item;input.type=type;if(type==='radio')input.required=true;
 l.append(input,el('span',item));$(container).append(l)
 }}
group('#days','radio','days',['1 天','2 天','3 天','4 天及以上','待定']);
group('#picks','checkbox','activities',picks);
const chosen=()=>$$('#picks input:checked').map(x=>x.value);
// One answer per travelling group. Never submit answers from hidden branches.
const tripPlan=$('#trip-plan'),motoring=$('#trip-motoring'),driverList=$('#trip-drivers');
// Ctrip, SYX T1, 2–6 March 2027 at 10:00. Listed 4-day totals are independent
// of the displayed daily rates. Only compare cars with the stated seat count.
const tripModels=[
 ['舒适轿车',[
  ['大众帕萨特',64,431],['奥迪 A3L',64,431],['大众 ID.7 VIZZION',118,648,false],['小米 SU7',135,547]
 ]],
 ['豪华轿车',[
  ['宝马 3 系（24 款及以前）',155,827],['奥迪 A6L（24 款及以前）',157,982],['奔驰 C 级',200,838],['雷克萨斯 ES',216,1058,false]
 ]],
 ['SUV',[
  ['大众与众 06',100,533],['理想 L8',125,653],['小米 YU7 四驱（25 款）',158,781]
 ]],
 ['七座商务车',[
  ['别克 GL8（23–25 款）',131,704],['丰田格瑞维亚（24 款）',189,929],['岚图梦想家（24 款及以前）',226,1077]
 ]],
 ['四座敞篷车',[
  ['奔驰 E 级进口敞篷版',185,1015],['宝马 4 系敞篷版',220,1007]
 ]],
 ['双座敞篷跑车',[
  ['保时捷 718 Boxster',158,906],['宝马 Z4',166,899]
 ]]
];
const modelFloor=new Map(),tripRows=document.createDocumentFragment();
for(const [category,models] of tripModels){
 modelFloor.set(category,Math.min(...models.map(([,daily])=>daily)));
 const groupRow=el('tr'),heading=el('th',category);
 heading.colSpan=3;groupRow.className='rate-group';groupRow.append(heading);
 tripRows.append(groupRow);
 for(const [model,daily,total,from=true] of models){
  const row=el('tr'),title=el('th',model);title.scope='row';
  row.append(title,el('td','¥'+daily+(from?' 起':'')),el('td','¥'+total));
  tripRows.append(row)
 }
}
$('#trip-models')?.append(tripRows);
const tripOptions={
 drive:[['yes','愿意自驾'],['maybe','再商量'],['no','不想自驾']],
 driver:[['yes','愿意开车'],['licensed','有驾照，不便开'],['no','没人能开'],['maybe','还没确定']],
 car:[
  ['经济轿车','经济轿车',37],['电动小车','电动小车',37],['SUV','SUV',47],
  ['七座商务车','七座商务车',modelFloor.get('七座商务车')],
  ['敞篷车','四座敞篷车',modelFloor.get('四座敞篷车')],
  ['双座敞篷跑车','双座敞篷跑车',modelFloor.get('双座敞篷跑车')],
  ['不限','都可以'],['其他','其他车型或品牌']
 ],
 rental:[['≤50','50 元以内'],['51–100','51–100 元'],['101–150','101–150 元'],['151–200','151–200 元'],['201+','超过 200 元'],['不限','都可以']],
 hotel:[['≤200','200 元以内'],['201–300','201–300 元'],['301–400','301–400 元'],['401–600','401–600 元'],['601+','超过 600 元'],['不限','都可以']]
};
function tripChoice(container,name,value,label,price){
 const tag=el('label'),input=el('input'),caption=el('span',label);
 input.type=name==='drivers'?'checkbox':'radio';input.required=input.type==='radio';
 input.name=name;input.value=value;
 if(price)caption.append(el('small',(value==='电动小车'?'新能源类 ':'')+'¥'+price+' 起'));
 tag.append(input,caption);container.append(tag);return input
}
for(const [name,items] of Object.entries(tripOptions)){
 for(const item of items)tripChoice($('#trip-'+name),name,...item)
}
const companionNames=s=>s.split(/[、,，;；/\n]/).map(x=>x.trim()).filter(Boolean);
function availableDrivers(){
 const names=[fields.guest.value.trim(),...companionNames(fields.friends.value)].filter(Boolean);
 if(new Set(names).size===names.length)return names;
 return names.map((n,i)=>n+(i?'（同伴 '+i+'）':'（本人）'))
}
function syncDrivers(selected){
 const people=availableDrivers(),old=[...driverList.querySelectorAll('input')];
 const hide=motoring.disabled||fields.driver.value!=='yes'||people.length<2;
 $('#trip-names').hidden=$('#trip-names').disabled=hide;
 if(selected===undefined&&old.length===people.length&&old.every((x,i)=>x.value===people[i]))return;
 const keep=selected??old.filter(x=>x.checked).map(x=>x.value);
 driverList.replaceChildren();
 for(const name of people)tripChoice(driverList,'drivers',name,name).checked=keep.includes(name)
}
function tripConditions(){
 tripPlan.disabled=tripPlan.hidden=vacation.disabled||fields.leave.value!=='yes';
 motoring.disabled=motoring.hidden=tripPlan.disabled||fields.drive.value!=='yes';
 fields.otherCar.disabled=fields.otherCar.hidden=motoring.disabled||fields.car.value!=='其他';
 syncDrivers();
 const car=fields.car.value;
 const price=tripOptions.car.find(([value])=>value===car)?.[2];
 const share=$('#trip-share');
 if(!price){
  share.textContent='只算租金，先按每辆车坐 2–4 人来估，双座跑车按 2 人算。';
 }else if(car==='双座敞篷跑车'){
  share.textContent='按每天 ¥'+price+' 的租金算，双座车两人平摊，每人每天 ¥'+price/2+'。';
 }else{
  const amounts=el('span');amounts.className='trip-split';
  for(const n of [2,3,4])amounts.append(el('span',n+' 人同行'),el('span','¥'+Number((price/n).toFixed(2))));
  share.replaceChildren('按整车日租 ¥'+price+' 估算，每人每天约付',amounts)
 }
}
function recallTrip(p={}){
 for(const name of Object.keys(tripOptions)){
  for(const item of fields[name])item.checked=item.value===p[name]
 }
 fields.otherCar.value=p.otherCar||'';
 syncDrivers(p.drivers||[])
}
function collectTrip(data,form){
 for(const name of [...Object.keys(tripOptions),'drivers','otherCar'])delete data[name];
 if(tripPlan.disabled)return true;
 const prefs=data.tripPrefs={drive:form.get('drive'),hotel:form.get('hotel')};
 if(prefs.drive!=='yes')return true;
 for(const name of ['driver','rental','car'])prefs[name]=form.get(name);
 if(prefs.driver==='yes'){
  const people=availableDrivers();
  prefs.drivers=people.length===1?people:form.getAll('drivers').filter(name=>people.includes(name));
  if(!prefs.drivers.length){
   notice(rstatus,'请选一下愿意开车的朋友。',true);
   driverList.querySelector('input')?.focus();return false
  }
 }
 if(prefs.car==='其他'){
  prefs.otherCar=form.get('otherCar').trim();
  if(!prefs.otherCar){
   notice(rstatus,'请写下你喜欢的车型或品牌。',true);
   fields.otherCar.focus();return false
  }
 }
 return true
}
function conditions(){
 going.disabled=going.hidden=fields.attendance.value==='no';
 vacation.disabled=vacation.hidden=going.disabled||!['yes','maybe'].includes(fields.leave.value);
 tripConditions();
 const selected=chosen();
 fields.ideas.hidden=fields.ideas.disabled=!selected.includes('其他');
 $$('#picks input').forEach(i=>{i.disabled=!i.checked&&selected.length>=3});
 $('#pick-count').textContent=selected.length?'已选 '+selected.length+' / 3 项':'可选 1–3 项'
}
const rstatus=$('#rsvp-status'),send=rsvp.querySelector('button[type=submit]'),my=$('.my-reply'),receipt=$('.receipt');
let saved='',token='';
const keyname='ch0301.rsvp.edit.v1';
try{saved=localStorage.getItem(keyname)||''}catch{}
function receiptView(){
 my.hidden=true;receipt.hidden=false;rsvp.hidden=true;
 $('.receipt p').textContent='想调整行程？在本设备上可以更新这份回执。'
}
const forget=$('#forget');
if(saved){my.hidden=false;rsvp.hidden=true;forget.hidden=false}
forget.onclick=()=>{
 if(send.disabled||!confirm('已提交的回执会保留。清除后，这台设备将无法再查看或修改这份回执。确定清除吗？'))return;
 try{localStorage.removeItem(keyname)}catch{if(saved!==token){notice(rstatus,'请在浏览器设置中清除此网站的数据。',true);return}}
 saved=token='';rsvp.reset();conditions();my.hidden=receipt.hidden=forget.hidden=true;rsvp.hidden=false;send.textContent='提交回执';
 notice(rstatus,'此设备的凭证已清除。之前的回执已保留，无需重复提交。')
}
rsvp.addEventListener('input',e=>{if(e.target===fields.guest||e.target===fields.friends)syncDrivers()});
rsvp.addEventListener('change',conditions);conditions();
async function recall(){
 const k=saved||token;if(!k)return;
 try{
 forget.disabled=true;notice(rstatus,'正在取回回执…');const {form:f}=await api('recall',{key:k});
 fields.guest.value=f.name;fields.friends.value=f.companions.join('、');fields.attendance.value=f.attendance;
 fields.departure.value=f.departure;fields.leave.value=f.leave;fields.days.value=f.days;
 $$('#picks input').forEach(i=>i.checked=f.activities.includes(i.value));fields.ideas.value=f.ideas;
 recallTrip(f.tripPrefs||{});
 token=k;conditions();rsvp.hidden=false;my.hidden=receipt.hidden=true;send.textContent='更新回执';notice(rstatus);
 rsvp.scrollIntoView({behavior:'instant',block:'start'})
 }catch(e){notice(rstatus,e.message,true)}finally{forget.disabled=false}
}
$('#recall').onclick=$('#revise').onclick=recall;
rsvp.onsubmit=async e=>{
 e.preventDefault();if(send.disabled)return;
 const f=new FormData(rsvp),data=Object.fromEntries(f);
 data.name=f.get('guest').trim();data.companions=companionNames(f.get('friends')||'');
 data.activities=f.getAll('activities');delete data.guest;delete data.friends;
 if(!data.name){notice(rstatus,'请填上你的姓名。',true);fields.guest.focus();return}
 if(!going.disabled&&!data.departure.trim()){notice(rstatus,'请写下出发的城市或机场。',true);fields.departure.focus();return}
 if(data.companions.length>10||data.companions.some(x=>x.length>32)){notice(rstatus,'一份回执最多填写 10 位同伴，每人姓名不超过 32 个字。',true);return}
 if(!vacation.disabled&&!data.activities.length){notice(rstatus,'请至少选一项想玩的活动。',true);$('#picks input').focus();return}
 if(!collectTrip(data,f))return;
 if(!token)token=newKey();data.key=token;
 const old=send.textContent;send.disabled=true;send.textContent='正在提交…';notice(rstatus);
 try{
 const res=await api('reply',data);if(!res.ok)throw Error('未确认收到，请重试。')
 saved=token;let stored=false;try{localStorage.setItem(keyname,token);stored=true}catch{}
 receiptView();forget.hidden=false;$('.receipt h3').textContent=old==='更新回执'?'回执已更新。':'收到你的回信了。';
 $('.receipt p').textContent=({yes:'到时候，海边见！',maybe:'等你的好消息，确定后可以回来修改。',no:'谢谢你告诉我们，期待下一次相聚。'})[data.attendance]+(stored?'':'浏览器未保存修改凭证，离开本页后如有变化请联系新人。')
 rsvp.reset();conditions();receipt.scrollIntoView({behavior:'instant',block:'center'})
 }catch(err){notice(rstatus,err.message,true)}
 finally{send.disabled=false;send.textContent=old}
};
const wall=$('#posts'),pstatus=$('#post-status'),reload=$('#reload'),more=$('#more');
let before=0,letterKey='',sequence=0;
async function loadBoard(append=false){
 const seq=++sequence;more.disabled=reload.disabled=true;
 if(!wall.children.length)wall.replaceChildren(el('p','正在收信…'));
 try{
 const j=await api('messages'+(append?'?before='+before:''));
 if(seq!==sequence)return;
 if(!append)wall.replaceChildren();if(pstatus.textContent==='未能载入更多留言，请重试。')notice(pstatus);
 if(!j.posts.length&&!append)wall.append(el('p','还没有留言，来写第一张明信片吧。'));
 for(const card of j.posts){
 const article=el('article'),head=el('header'),time=el('time',new Date(card.sent).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'}));head.append(el('b',card.nickname),time);article.append(head,el('p',card.message));wall.append(article);
 before=card.sent
 }
 more.hidden=!j.more
 }catch(err){
 if(seq!==sequence)return;
 if(!append){more.hidden=true;before=0;wall.replaceChildren(el('p','留言暂时没能加载，请稍后刷新。'))}else notice(pstatus,'未能载入更多留言，请重试。',true)
 }finally{if(seq===sequence)more.disabled=reload.disabled=false}
}
reload.onclick=()=>loadBoard();more.onclick=()=>loadBoard(true);
if ('IntersectionObserver' in window){let observer=new IntersectionObserver(entries=>{if(entries.some(t=>t.isIntersecting)){observer.disconnect();loadBoard()}},{rootMargin:'500px'});observer.observe($('#notes'))}else loadBoard();
post.onsubmit=async e=>{
 e.preventDefault();const btn=post.querySelector('button[type=submit]');if(btn.disabled)return;
 const values=Object.fromEntries(new FormData(post));if(!values.message.trim()){notice(pstatus,'写点什么再寄出吧。',true);post.elements.message.focus();return}
 if(!letterKey)letterKey=newKey();btn.disabled=true;btn.textContent='正在寄出…';notice(pstatus);
 try{const res=await api('messages',{...values,key:letterKey});if(!res.ok)throw Error('未确认寄出，请重试。');
 letterKey='';post.reset();notice(pstatus,'已寄出，谢谢你留给我们的这句话。');await loadBoard();$('.wall').scrollTop=0}
 catch(error){notice(pstatus,error.message,true)}
 finally{btn.disabled=false;btn.textContent='寄出留言'}
};

send.disabled=false;post.querySelector('button[type=submit]').disabled=false;

if(new URLSearchParams(location.search).has('check')){
 const area=el('div'),result=el('p'),test=el('button','重新检测')
 test.type='button';test.className='link';result.setAttribute('role','status')
 area.className='row';area.append(el('strong','海岛连接检测'),result,test)
 $('#post').prepend(area)
 test.onclick=async()=>{
  if(test.disabled)return
  test.disabled=true
  const lines=[];let trace='',tryBackup=false
  const probe=async(label,index,policy)=>{
   lines.push(label+'检测中…')
   const i=lines.length-1
   result.textContent=lines.join('　')
   try{
    await checkHost(index,policy)
    lines[i]=label+'正常'
    return true
    }catch(e){
    if(index===0&&policy==='origin'){trace=e.trace||'';tryBackup=!!e.unavailable}
    lines[i]=label+' '+(e.diagnostic||e.message)
    return false
   }
   finally{result.textContent=lines.join('　')}
  }
  try{
   const [ok]=await Promise.all([probe('连接',0,'origin'),probe('对照',0,'no-referrer')])
   if(!ok&&tryBackup)await probe('备用',1,'origin')
   if(trace){result.style.overflowWrap='anywhere';result.textContent+='　请求编号 '+trace}
  }finally{test.disabled=false}
 }
 test.onclick()
}
