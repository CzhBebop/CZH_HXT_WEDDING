;(() => {
'use strict';
const by = id => document.getElementById('pd-' + id);
const root = document.getElementById('photo-desk');
const tabs = Array.from(root.querySelectorAll('[data-state]'));
const titles = {pending:'待审核', published:'已公开', hidden:'已隐藏', private:'私密回执'};
const help = {
  pending:'宾客上传的照片通过审核后才会出现在照片墙。请先点开照片，核对内容与公开意愿。',
  published:'受邀的朋友可以查看和下载这些照片。隐藏后可随时恢复，已经下载的副本会保留。',
  hidden:'这些照片仅管理员可见。确认适合展示后，可重新公开到照片墙。',
  private:'回执照片仅管理员可见，无法发布到照片墙。点开照片可单独保存，请妥善保管。'
};
const empty = {pending:'暂无待审核照片', published:'暂时没有公开的照片', hidden:'暂无隐藏照片', private:'暂时没有宾客提交回执照片'};
const available = {pending:['publish','hide','delete'], published:['hide','delete'], hidden:['publish','delete'], private:['delete']};
let live=false, version=0, preview=0, state='pending', page=1, items=[], selected=new Set();
let busy=false, pending=null, timer, index=-1, external=false;
const valid = n => live && n===version;
const jpeg = value => 'data:image/jpeg;base64,'+value;
const element = (tag,text='',cls='') => {
  const el=document.createElement(tag);
  el.textContent=text;
  if(cls)el.className=cls;
  return el;
};
function timestamp(t){
  const date=new Date(/^\d+$/.test(String(t))?Number(t):t);
  if(!Number.isFinite(+date))return '';
  return date.toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
}
function say(text='',error=false){
  by('notice').textContent=text;
  by('notice').classList.toggle('pd-error',error);
}
function show(dialog){
  if(dialog.hasAttribute('open'))return;
  if(dialog.showModal)dialog.showModal();
  else {
    dialog.classList.add('pd-fallback');
    dialog.setAttribute('open','');
    dialog.querySelector('[autofocus]').focus();
  }
}
function dismiss(dialog){
  if(dialog.close)dialog.close();
  else dialog.removeAttribute('open');
}
function cancel(){
  pending=null;
  dismiss(by('check'));
  by('question').textContent=by('warning').textContent='';
}
function closePreview(){
  cancel();
  ++preview;
  index=-1;
  dismiss(by('view'));
  by('large').removeAttribute('src');
  by('large').hidden=true;
  for(const id of ['one','name','caption','date','state','loading'])by(id).replaceChildren();
}
function dropList(){
  closePreview();
  items=[];
  selected.clear();
  by('grid').replaceChildren();
  by('actions').replaceChildren();
  by('bulk').hidden=by('pages').hidden=true;
  by('count').textContent=by('page').textContent='';
  by('all').indeterminate=by('all').checked=false;
}
function lock(value){
  busy=value;
  for(const el of [...tabs,by('search'),by('refresh')])el.disabled=value;
}
function clear(){
  live=false;
  external=false;
  ++version;
  clearTimeout(timer);
  dropList();
  lock(false);
  state='pending';
  page=1;
  by('search').value='';
  by('storage').replaceChildren();
  for(const tab of tabs)tab.querySelector('span').textContent='—';
  updateTabs();
  say();
}
function storage(counts){
  const box=by('storage');
  box.replaceChildren();
  for(const [title,bytes,max] of [['照片墙',counts.boardBytes,external?5120:300],['私密回执',counts.portraitBytes,external?2048:200]]){
    if(!Number.isFinite(bytes)||bytes<0)continue;
    const used=bytes/1048576;
    const shown=external?bytes/1000000:used;
    const amount=shown>0&&shown<0.1?'<0.1':Number(shown.toFixed(1));
    const display=external?amount+' MB / '+(max/1024)+' GiB':amount+' / '+max+' MiB';
    box.append(element('small',title+'已用 '+display,used>=max*.9?'pd-full':''));
  }
}
function updateTabs(){
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(state===tab.dataset.state));
  root.classList.toggle('pd-private',state==='private');
  by('help').textContent=help[state];
}
function label(action){
  return action==='delete'?'删除':action==='hide'?'隐藏':state==='pending'?'通过并公开':'重新公开';
}
function actions(container, single){
  container.replaceChildren();
  for(const action of available[state]){
    const button=element('button',label(action),action==='delete'?'pd-danger':action==='publish'?'main':'');
    button.type='button';
    button.onclick=()=>ask(action,single);
    container.append(button);
  }
}
function ask(action,single){
  if(!live||busy||pending||!available[state].includes(action))return;
  const picked=single?[items[index]]:items.filter(row=>selected.has(row.id));
  if(!picked.length||picked.some(item=>!item||item.state!==state))return;
  pending={action,ids:picked.map(item=>item.id),state};
  const count=picked.length;
  const who=count===1?'「'+(picked[0].name||'宾客')+'」的照片':count+' 张照片';
  by('question').textContent='确认'+label(action)+(state==='private'?count+' 张私密回执照片':who)+'？';
  by('warning').textContent=action==='publish'?'受邀的朋友可以查看和下载照片，摄影师姓名和说明会显示在照片下方。':
    action==='hide'?'隐藏后，照片仅管理员可见。之后可以重新公开。':
    state==='private'?'将永久删除回执照片，无法恢复。请先确认已保存所需照片。':
    '将永久删除所选照片和说明，无法恢复。';
  by('confirm').className=action==='delete'?'pd-danger':'main';
  by('confirm').textContent=action==='delete'?'永久删除':'确认'+label(action);
  show(by('check'));
  by('cancel').focus();
}
async function submit(){
  if(!live||busy||!pending||pending.state!==state)return;
  const job=pending, n=++version;
  lock(true);
  dropList();
  say('正在处理 '+job.ids.length+' 张照片…');
  let note,warning=false;
  try{
    const result=await window.photoDeskRequest('/desk/photos',job);
    if(!valid(n))return;
    if(!result.ok||!Number.isInteger(result.changed))throw Error();
    const done={publish:'公开',hide:'隐藏',delete:'删除'}[job.action];
    note='已'+done+' '+result.changed+' 张照片。';
    if(result.changed!==job.ids.length){
      note+='部分照片的状态可能已变更，请核对。';
      warning=true;
    }
  }catch{
    if(!valid(n))return;
    note='未能确认操作结果，请核对照片状态后再试。';
    warning=true;
  }
  lock(false);
  load(page,note,warning);
}
async function openPhoto(i){
  if(!live||busy||pending||!items[i])return;
  const item=items[i], seq=++preview;
  index=i;
  const current=()=>live&&seq===preview&&index===i;
  by('name').textContent=item.name||'宾客';
  by('date').textContent=timestamp(item.sent);
  by('caption').textContent=item.caption||'';
  by('state').textContent=titles[state]+'　'+(i+1)+' / '+items.length;
  by('back').disabled=i===0;
  by('forward').disabled=i===items.length-1;
  by('one').replaceChildren();
  by('loading').textContent='正在读取照片…';
  by('loading').hidden=false;
  by('large').removeAttribute('src');
  by('large').hidden=true;
  show(by('view'));
  by('view').scrollTop=0;
  try{
    const data=await window.photoDeskRequest('/desk/photo',{id:item.id});
    if(!current())return;
    if(!data.photo||data.state!==state)throw Error();
    const src=jpeg(data.photo);
    const image=new Image();
    image.src=src;
    if(image.decode)await image.decode();
    if(!current())return;
    by('name').textContent=data.name||item.name||'宾客';
    by('caption').textContent=data.caption||'';
    by('large').src=src;
    by('large').hidden=false;
    by('loading').hidden=true;
    actions(by('one'),true);
    if(state==='private'){
      const save=element('a','保存回执照片');
      save.href=src;
      const label=(data.name||item.name||'宾客').replace(/[^\p{L}\p{N} _-]/gu,'_').trim()||'宾客';
      save.download='CH0301-回执照片-'+label+'-'+String(item.id).replace(/[^a-z0-9-]/ig,'')+'.jpg';
      by('one').prepend(save);
    }
  }catch{
    if(current())by('loading').textContent='照片读取失败或状态已变更，请关闭后刷新照片。';
  }
}
function sync(){
  const size=selected.size;
  by('all').checked=size===items.length&&size>0;
  by('all').indeterminate=size>0&&size<items.length;
  by('count').textContent='已选 '+size+' / '+items.length+' 张';
  for(const button of by('actions').children)button.disabled=!size;
  Array.from(by('grid').children).forEach((card,i)=>{
    const checked=selected.has(items[i].id);
    card.querySelector('input').checked=checked;
    card.classList.toggle('pd-selected',checked);
  });
}
function card(row,i){
  const box=element('article','','pd-card'), btn=element('button'), image=element('img');
  btn.type='button';
  btn.setAttribute('aria-label','预览'+(row.name||'宾客')+'的照片');
  btn.onclick=()=>openPhoto(i);
  image.alt='照片缩略图';
  image.draggable=false;
  image.src=jpeg(row.thumb);
  btn.append(image,element('span','预览'));
  const label=element('label'), check=element('input');
  check.type='checkbox';
  check.onchange=()=>{
    if(check.checked)selected.add(row.id);
    else selected.delete(row.id);
    sync();
  };
  label.append(check,element('bdi',row.name||'宾客'));
  box.append(btn,label);
  if(row.caption)box.append(element('p',row.caption));
  box.append(element('small',timestamp(row.sent)));
  return box;
}
async function load(target=1,note='',warning=false,delay=0){
  if(!live||busy)return;
  clearTimeout(timer);
  const n=++version, q=by('search').value.trim();
  page=target;
  dropList();
  updateTabs();
  say(note,warning);
  by('grid').append(element('p','正在读取照片…','pd-empty'));
  if(delay){
    timer=setTimeout(()=>{if(valid(n))load(1)},delay);
    return;
  }
  try{
    const data=await window.photoDeskRequest('/desk/gallery',{state,page,q});
    if(!valid(n))return;
    if(!Array.isArray(data.items)||!data.counts||data.items.some(row=>!row.id||row.state!==state))throw Error();
    storage(data.counts);
    for(const tab of tabs)tab.querySelector('span').textContent=String(data.counts[tab.dataset.state]||0);
    const pages=Math.max(1,Number(data.pages)||1);
    page=Math.max(1,Number(data.page)||1);
    if(target>pages&&!data.items.length)return load(pages,note,warning);
    by('grid').replaceChildren();
    items=data.items;
    if(!items.length){
      by('grid').append(element('p',q?'本分类中没有匹配的照片，请更换关键词或清空搜索。':empty[state],'pd-empty'));
      return;
    }
    by('grid').append(...items.map(card));
    actions(by('actions'),false);
    by('bulk').hidden=false;
    by('pages').hidden=pages===1;
    by('page').textContent=page+' / '+pages+' 页 · '+data.total+' 张';
    by('prev').disabled=page<=1;
    by('next').disabled=page>=pages;
    sync();
  }catch{
    if(!valid(n))return;
    dropList();
    say(note+'未能读取照片，请稍后点「刷新照片」重试。',true);
  }
}
for(const tab of tabs)tab.onclick=()=>{
  if(!live||busy||state===tab.dataset.state)return;
  state=tab.dataset.state;
  by('search').value='';
  load(1);
};
by('search').oninput=()=>load(1,'',false,300);
by('search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)load(1)};
by('refresh').onclick=()=>load(page);
by('all').onchange=()=>{
  selected=new Set(by('all').checked?items.map(row=>row.id):[]);
  sync();
};
function jump(delta){
  load(page+delta);
  root.scrollIntoView({block:'start'});
}
by('prev').onclick=()=>jump(-1);
by('next').onclick=()=>jump(1);
by('back').onclick=()=>openPhoto(index-1);
by('forward').onclick=()=>openPhoto(index+1);
by('close').onclick=closePreview;
by('cancel').onclick=cancel;
by('confirm').onclick=submit;
by('view').oncancel=e=>{e.preventDefault();closePreview()};
by('check').oncancel=e=>{e.preventDefault();cancel()};
by('view').onkeydown=e=>{
  if(pending)return;
  if(e.key==='ArrowLeft')openPhoto(index-1);
  if(e.key==='ArrowRight')openPhoto(index+1);
};
root.oncontextmenu=e=>{if(e.target.tagName==='IMG')e.preventDefault()};
window.addEventListener('desk:clear',clear);
window.addEventListener('desk:ready',event=>{external=!!event.detail?.external;live=true;load(page)});
window.addEventListener('pagehide',clear);
})();
