'use strict';
const service='https://planned-wallaby-d4f66zuk6d1e908c-1320583291.ap-shanghai.app.tcloudbase.com/ch0301/guest/';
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
 try{const entries=await (await fetch('../photos.json')).json();
 for(const p of entries){
 const row=el('p'),a=el('a',p.by),license=el('a',p.license.includes('creativecommons')?'CC0':'Unsplash');
 a.href=p.source;license.href=p.license;
 for(const link of [a,license]){link.rel='noreferrer';link.target='_blank'}
 row.append(el('span',p.place),a,license);box.append(row)
 }}catch{box.textContent='暂时无法读取，稍后请重新打开。'}
};
function notice(box,text='',error=false){box.textContent=text;box.classList.toggle('error',error)}
function newKey(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')}

 const status=$('#trial-health'),check=$('#trial-check');
 function serverMessage(code,response){
  if(code===401||code===403)return '试用服务拒绝访问，请确认已从试用页打开。';
  if(code===404)return '找不到试用接口，请联系新人检查地址。';
  if(code===429)return '请求过于频繁，请稍后再试。';
  if(code>=500)return '试用服务暂时不可用，请稍后再试。';
  return response && typeof response.error==='string' ? response.error : '试用服务未能处理请求。';
 }
 async function api(url,data){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);
  let r, result;
  try{
   try{
    r=await fetch(service+url,{
     method:data?'POST':'GET',credentials:'omit',mode:'cors',cache:'no-store',redirect:'error',signal:ctrl.signal,
     ...(data?{headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(data)}:{})
    });
   }catch{
    if(ctrl.signal.aborted)throw Error('连接超时，15 秒内未收到试用服务的响应。');
    if(navigator.onLine===false)throw Error('设备已离线，请联网后重试。');
    throw Error('无法连接试用服务，可能是网络不通或浏览器限制跨域访问。');
   }
   try{result=await r.json()}catch{
    if(ctrl.signal.aborted)throw Error('读取响应超时，请稍后再试。');
    if(r.ok)throw Error('收到的不是有效的接口数据，请检查是否出现了网页跳转提示。');
   }
   if(!r.ok)throw Error(serverMessage(r.status,result)+'（HTTP '+r.status+'）');
   if(!result||typeof result!=='object'||Array.isArray(result))throw Error('试用服务返回的数据格式异常。');
   if((url==='reply'||url==='messages'&&data)&&result.ok!==true){
    throw Error('尚未确认保存，请保留填写内容并稍后重试。');
   }
   if(!data&&url.startsWith('messages')&&!Array.isArray(result.posts))throw Error('未收到有效的留言列表。');
   if(url==='recall'&&(!result.form||!Array.isArray(result.form.companions)||!Array.isArray(result.form.activities)))throw Error('无法读取这份试用回执。');
   return result;
  }finally{clearTimeout(timer)}
 }
 async function health(){
  if(check.disabled)return;
  check.disabled=true;
  notice(status,'正在检查腾讯云连接…');
  try{
   const j=await api('health');
   if(j.app!=='CH0301')throw Error('响应与婚礼试用服务不匹配，请检查接口地址。');
   if(j.database!==true)throw Error('已收到服务器响应，数据库连接尚未确认。');
   if(j.ok!==true)throw Error('试用服务自检尚未通过，请稍后重试。');
   notice(status,'腾讯云与试用数据库连接正常，可以试填。');
  }catch(err){notice(status,err.message,true)}
  finally{check.disabled=false}
 }
 check.onclick=health;
 if('IntersectionObserver' in window){
  const watch=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){watch.disconnect();health()}
  });
  watch.observe($('#rsvp'));
 }else health();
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
function conditions(){
 going.disabled=going.hidden=fields.attendance.value==='no';
 vacation.disabled=vacation.hidden=going.disabled||!['yes','maybe'].includes(fields.leave.value);
 const selected=chosen();
 fields.ideas.hidden=fields.ideas.disabled=!selected.includes('其他');
 $$('#picks input').forEach(i=>{i.disabled=!i.checked&&selected.length>=3});
 $('#pick-count').textContent=selected.length?'已选 '+selected.length+' / 3 项':'可选 1–3 项'
}
const rstatus=$('#rsvp-status'),send=rsvp.querySelector('button[type=submit]'),my=$('.my-reply'),receipt=$('.receipt');
let saved='',token='';
const keyname='ch0301.trial.rsvp.edit.v1';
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
 saved=token='';rsvp.reset();conditions();my.hidden=receipt.hidden=forget.hidden=true;rsvp.hidden=false;send.textContent='提交试用回执';
 notice(rstatus,'此设备的凭证已清除。之前的回执已保留，无需重复提交。')
}
rsvp.addEventListener('change',conditions);conditions();
async function recall(){
 const k=saved||token;if(!k)return;
 try{
 forget.disabled=true;notice(rstatus,'正在取回回执…');const {form:f}=await api('recall',{key:k});
 fields.guest.value=f.name;fields.friends.value=f.companions.join('、');fields.attendance.value=f.attendance;
 fields.departure.value=f.departure;fields.leave.value=f.leave;fields.days.value=f.days;
 $$('#picks input').forEach(i=>i.checked=f.activities.includes(i.value));fields.ideas.value=f.ideas;
 token=k;conditions();rsvp.hidden=false;my.hidden=receipt.hidden=true;send.textContent='更新试用回执';notice(rstatus);
 rsvp.scrollIntoView({behavior:'instant',block:'start'})
 }catch(e){notice(rstatus,e.message,true)}finally{forget.disabled=false}
}
$('#recall').onclick=$('#revise').onclick=recall;
rsvp.onsubmit=async e=>{
 e.preventDefault();if(send.disabled)return;
 const f=new FormData(rsvp),data=Object.fromEntries(f);
 data.name=f.get('guest').trim();data.companions=(f.get('friends')||'').split(/[、,，;；/\n]/).map(s=>s.trim()).filter(Boolean);
 data.activities=f.getAll('activities');delete data.guest;delete data.friends;
 if(!data.name){notice(rstatus,'请填上你的姓名。',true);fields.guest.focus();return}
 if(!going.disabled&&!data.departure.trim()){notice(rstatus,'请写下出发的城市或机场。',true);fields.departure.focus();return}
 if(data.companions.length>10||data.companions.some(x=>x.length>32)){notice(rstatus,'一份回执最多填写 10 位同伴，每人姓名不超过 32 个字。',true);return}
 if(!vacation.disabled&&!data.activities.length){notice(rstatus,'请至少选一项想玩的活动。',true);$('#picks input').focus();return}
 if(!token)token=newKey();data.key=token;
 const old=send.textContent;send.disabled=true;send.textContent='正在提交…';notice(rstatus);
 try{
 const res=await api('reply',data);if(!res.ok)throw Error('未确认收到，请重试。')
 saved=token;let stored=false;try{localStorage.setItem(keyname,token);stored=true}catch{}
 receiptView();forget.hidden=false;$('.receipt h3').textContent=old==='更新试用回执'?'试用回执已更新。':'试用回执已保存。';
 $('.receipt p').textContent='本次填写不计入正式名单。'+(stored?'':'浏览器未保存修改凭证，离开本页后如有变化请联系新人。')
 rsvp.reset();conditions();receipt.scrollIntoView({behavior:'instant',block:'center'})
 }catch(err){notice(rstatus,'试用回执未确认保存。'+err.message,true)}
 finally{send.disabled=false;send.textContent=old}
};
const wall=$('#posts'),pstatus=$('#post-status'),reload=$('#reload'),more=$('#more');
let before=0,letterKey='',sequence=0;
async function loadBoard(append=false){
 const seq=++sequence;notice($('#board-status'));more.disabled=reload.disabled=true;
 if(!wall.children.length)wall.replaceChildren(el('p','正在收信…'));
 try{
 const j=await api('messages'+(append?'?before='+before:''));
 if(seq!==sequence)return;
 if(!append)wall.replaceChildren();
 if(!j.posts.length&&!append)wall.append(el('p','还没有留言，来写第一张明信片吧。'));
 for(const card of j.posts){
 const stamp=/^\d+$/.test(String(card.sent))?Number(card.sent):Date.parse(card.sent);
 const day=Number.isFinite(new Date(stamp).getTime())?new Date(stamp).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'}):'';
 const article=el('article'),head=el('header'),time=el('time',day);head.append(el('b',card.nickname),time);article.append(head,el('p',card.message));wall.append(article);
 before=Number.isSafeInteger(stamp)?stamp:0
 }
 more.hidden=!j.more||!before||!j.posts.length
 }catch(err){
 if(seq!==sequence)return;
 if(!append){before=0;more.hidden=true;wall.replaceChildren()}
 notice($('#board-status'),(append?'载入更多留言失败。':'加载留言失败。')+err.message,true)
 }finally{if(seq===sequence)more.disabled=reload.disabled=false}
}
reload.onclick=()=>loadBoard();more.onclick=()=>loadBoard(true);
if ('IntersectionObserver' in window){let observer=new IntersectionObserver(entries=>{if(entries.some(t=>t.isIntersecting)){observer.disconnect();loadBoard()}},{rootMargin:'500px'});observer.observe($('#notes'))}else loadBoard();
post.onsubmit=async e=>{
 e.preventDefault();const btn=post.querySelector('button[type=submit]');if(btn.disabled)return;
 const values=Object.fromEntries(new FormData(post));if(!values.message.trim()){notice(pstatus,'写点什么再寄出吧。',true);post.elements.message.focus();return}
 if(!letterKey)letterKey=newKey();btn.disabled=true;btn.textContent='正在寄出…';notice(pstatus);
 try{const res=await api('messages',{...values,key:letterKey});if(!res.ok)throw Error('未确认寄出，请重试。');
 letterKey='';post.reset();notice(pstatus,'试用留言已寄出。');await loadBoard();$('.wall').scrollTop=0}
 catch(error){notice(pstatus,'试用留言未确认保存。'+error.message,true)}
 finally{btn.disabled=false;btn.textContent='寄出试用留言'}
};

send.disabled=false;post.querySelector('button[type=submit]').disabled=false;
