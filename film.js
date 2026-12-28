'use strict';
// Shared components for the public portfolio.
const networkLabels={instagram:'Instagram',youtube:'YouTube',telegram:'Telegram',vimeo:'Vimeo',linkedin:'LinkedIn',custom:'Website'};
const socialGlyph={
  instagram:'<rect x="2.4" y="2.4" width="19.2" height="19.2" rx="5.6"/><circle cx="12" cy="12" r="4.55"/><circle cx="17.9" cy="6.3" r="1.27" fill="currentColor" stroke="none"/>',
  youtube:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 4C3 4 1.8 4.4 1.1 7.5a26 26 0 0 0 0 9C1.8 19.6 3 20 12 20s10.3-.4 10.9-3.5a27 27 0 0 0 0-9C22.3 4.4 21 4 12 4ZM10 8.3v7.4l6.4-3.7Z"/>',
  telegram:'<path fill="currentColor" stroke="none" d="M2.04 10.84 20.9 3.36c1.18-.48 1.89.28 1.63 1.65l-3.3 15.01c-.24 1.15-.95 1.4-1.87.76l-5.14-3.82-2.35 2.22c-.25.23-.46.4-.8.4l.36-5.07 9.2-8.33c.4-.36-.12-.55-.51-.29L6.74 12.98l-4.88-1.46c-.74-.25-.64-.36.18-.68Z"/>',
  vimeo:'<path fill="currentColor" stroke="none" d="m1 8 1.1 1.5c1.8-1.4 2.4-1.3 2.9.7l2.6 8Q9 23 12 21c3-2 9-9 10-13 1-5-3-7-6-5q-2 1.4-3 4 6-2 2 5-2.8 5-3.7 1L10 6Q9 0 5 4Z"/>',
  linkedin:'<rect x="2" y="2" width="20" height="20" rx="4"/><path d="M7 10v7m0-10v.1M11 17v-7m0 3c0-4 6-4 6 0v4"/>'
};
const glyph=k=>socialGlyph[k]?`<svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" fill="none" aria-hidden="true">${socialGlyph[k]}</svg>`:ico('globe',21);
const enabled=(key,d=data)=>d['on_'+key]!==false;
const targetHref=v=>web(v)||(/^#[a-z][a-z0-9_/-]*$/i.test(v||'')?v:'');
function anchor(href,body,classes='',attrs=''){
 return `<a class="${classes}" href="${esc(href)}" ${href.startsWith('#')?'':'target="_blank" rel="noopener noreferrer"'} ${attrs}>${body}</a>`
}
function control(key,op,body,classes,attrs=''){
 if(!enabled(key))return '';
 let href=targetHref(data['to_'+key]);
 if(key==='contact'&&!href&&!endpoint()&&!email(data.email)){
   href=enabled('instagram')&&web(data.instagram)||enabled('telegram')&&web(data.telegram);
   if(!href)return '';
 }
 return href?anchor(href,body,classes,attrs):act(op,body,classes,attrs)
}
function socialStrip(){
 if(!enabled('social'))return '';
 const items=Object.keys(networkLabels).filter(k=>enabled(k)&&web(data[k]));
 if(!items.length)return '';
 return '<div class="networkStrip'+(items.length>3?' compact':'')+'" dir="ltr">'+items.map(k=>{
   const name=esc(k==='custom'?data.customName||'Website':networkLabels[k]);
   const body=glyph(k)+'<span>'+name+'</span>';
   return anchor(web(data[k]),body,'network','aria-label="'+name+'"')
 }).join('<span class="hair" aria-hidden="true"></span>')+'</div>'
}
function introLine(){
 const strip=socialStrip();
 return strip?'<div class="wrap heroBase">'+strip+'</div>':''
}

function collaborations(){
 if(!enabled('collaborations'))return '';
 const profiles=(data.collaborations||[]).filter(x=>!x.hidden&&web(x.link));
 if(!profiles.length)return '';
 const cards=profiles.map(p=>{
   const link=web(p.link),url=new URL(link);
   const handle=/^(www\.)?instagram\.com$/i.test(url.hostname)?url.pathname.split('/').filter(Boolean)[0]:null;
   const id=handle?'@'+handle:url.hostname;
   const mark=p.mark||tx(p.name).slice(0,2);
   const alt=txt(p.name)+' · '+esc(id);
   const avatar=asset(p.avatar),header=asset(p.header);
   const body=header?
     `<img class="profileShot" src="${esc(header)}" loading="lazy" alt="${alt}">`:
     `<span class="profileBar" dir="ltr">${handle?glyph('instagram'):ico('globe',17)}<bdi>${esc(id)}</bdi><svg aria-hidden="true" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
      <span class="profileBody" dir="ltr"><span class="profileAvatar" aria-hidden="true">${avatar?'<img loading="lazy" alt="" src="'+esc(avatar)+'">':'<b>'+esc(mark)+'</b>'}</span>
      <span class="profileCopy"><strong dir="auto">${txt(p.name)}</strong>${tx(p.desc)?'<small dir="auto">'+txt(p.desc)+'</small>':''}</span></span>`;
   return anchor(link,body,'profileLink'+(header?' hasShot':''),'aria-label="'+alt+'"')
 }).join('');
 return `<section id="collaborations" class="wrap section collaborators" aria-labelledby="collabTitle">
   <h2 class="heading" id="collabTitle">${tr('همکاری‌ها','Collaborations')}</h2>
   <div class="profileGrid">${cards}</div>
 </section>`
}
function notes(){
 if(!enabled('notes')||!data.notes?.length)return '';
 return `<section id="notes" class="wrap section tips">${heading(tr('نکته‌های تدوین','Editing notes'))}<div class="noteGrid">${data.notes.map((o,i)=>`<article><span dir="ltr">${String(i+1).padStart(2,'0')}</span><h3>${txt(o.name)}</h3><p>${txt(o.desc)}</p></article>`).join('')}</div></section>`
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-act]');if(!b)return;
 switch(b.dataset.act){
   case 'zoomPhoto':$('#modal .media').classList.toggle('zoomed');b.setAttribute('aria-pressed',String($('#modal .media').classList.contains('zoomed')));break;
 }
});
function wireContact(){
 const form=$('#brief');if(!form)return;
 const on=!!endpoint();
 if(on){
   $('.help',form).textContent=tr('این پیام با نام و ایمیل شما از طریق Formspree ارسال می‌شه.','Your message, name and email will be sent via Formspree.');
   $('button[type=submit],.primary',form).innerHTML=ico('send',17)+tr('ارسال درخواست','Send request');
   form.onsubmit=async ev=>{ev.preventDefault();const [subject,body]=briefText();await submitEndpoint(form,subject,body)}
 }
 if(web(data.telegram)&&enabled('telegram')&&enabled('social')){
   form.insertAdjacentHTML('beforeend','<div class="altContact">'+anchor(web(data.telegram),glyph('telegram')+tr('گفتگو در تلگرام','Chat on Telegram'),'network')+'</div>')
 }
}
const endpoint=()=>enabled('endpoint')&&/^[A-Za-z0-9_-]{4,60}$/.test(data.formId||'')?'https://formspree.io/f/'+data.formId:'';
async function submitEndpoint(form,subject,body){
 const btn=$('.primary',form);btn.disabled=true;
 let status=$('[role=status]',form);
 if(!status){status=document.createElement('p');status.className='help';status.role='status';form.append(status)}
 status.textContent=tr('در حال ارسال…','Sending…');
 const fields=new FormData(form);fields.set('subject',subject);fields.set('message',body);
 try{
   const r=await fetch(endpoint(),{method:'POST',body:fields,headers:{Accept:'application/json'}});
   if(!r.ok)throw Error();
   if(form.isConnected)form.innerHTML=`<h2>${tr('درخواست ارسال شد','Request sent')}</h2><p class="help">${tr('برای هماهنگی بیشتر به ایمیل شما پاسخ می‌دم.','I’ll follow up by email.')}</p>${act('close',tr('بستن','Close'),'pill glass')}`;
   return true
 }catch{
   status.textContent=tr('ارسال تأیید نشد. متن رو کپی کن یا دوباره امتحان کن.','Could not confirm delivery. Copy the text or retry.');
   btn.disabled=false;return false
 }
}

// Random grain is sampled just once, then shifted in discrete steps by the compositor.
let televisionTexture;
function grainSettings(state){
 const read=(key,fallback,min,max)=>{
   const value=Number(state[key]??fallback);
   return Number.isFinite(value)?Math.min(max,Math.max(min,Math.round(value))):fallback
 };
 const page=read('noiseLevel',12,0,40);
 return {
   page,cover:enabled('linkNoise',state)?page:read('noiseCoverLevel',page,0,40),
   fps:read('noiseFps',14,4,24)
 }
}
// Only these six cosmetic properties may leave an encrypted local draft.
// Keep them separate from original, which is also the source for exports.
const grainKey='montajara:grain:1:'+location.pathname.replace(/index\.html$/,'');
function grainSnapshot(state){
 const {page,cover,fps}=grainSettings(state);
 return {on_noise:enabled('noise',state),on_coverNoise:enabled('coverNoise',state),
   on_linkNoise:enabled('linkNoise',state),noiseLevel:page,noiseCoverLevel:cover,noiseFps:fps}
}
const grainStamp=state=>JSON.stringify(grainSnapshot(state));
function localGrain(){
 const record=get(grainKey,null);
 // A different published setting supersedes an older local preview.
 if(record?.base!==grainStamp(original)||!record.settings||typeof record.settings!=='object')return null;
 const settings=grainSnapshot(record.settings);
 if(grainStamp(settings)===record.base)return null;
 return settings
}
function saveLocalGrain(source){
 const base=grainStamp(original),settings=grainSnapshot(source);
 try{
   localStorage.setItem(grainKey,JSON.stringify({base,settings}));
   return true
 }catch{return false}
}
function refreshPublicGrain(){
 if(!preview&&data===original&&$('#home .heroArt'))applyTexture()
}
addEventListener('storage',e=>{if(!e.key||e.key===grainKey)refreshPublicGrain()});
addEventListener('pageshow',e=>{if(e.persisted)refreshPublicGrain()});
function applyTexture(state=data,root=app){
 if(root===app&&!preview&&state===original&&!new URLSearchParams(location.search).has('published')){
   state=localGrain()||state
 }
 const layers=root.querySelectorAll('.grainLayer');
 if(!layers.length)return;
 if(!enabled('noise',state)){
   for(const layer of layers)layer.hidden=true;
   return
 }
 if(!televisionTexture){
   const tile=document.createElement('canvas');
   tile.width=tile.height=251;
   const ctx=tile.getContext('2d');
   if(!ctx)return;
   const samples=ctx.createImageData(tile.width,tile.height);
   for(let i=0;i<samples.data.length;i+=4){
     const light=255*Math.random()**3;
     samples.data[i]=samples.data[i+1]=samples.data[i+2]=light;
     samples.data[i+3]=255;
   }
   ctx.putImageData(samples,0,0);
   televisionTexture='url('+tile.toDataURL()+')'
 }
 const settings=grainSettings(state);
 for(const layer of layers){
   const cover=layer.dataset.grain==='cover';
   const level=cover?settings.cover:settings.page;
   layer.hidden=(cover&&!enabled('coverNoise',state))||level===0;
   if(!layer.style.backgroundImage)layer.style.backgroundImage=televisionTexture;
   layer.style.opacity=String(level/100);
   layer.style.setProperty('--noise-period',10/settings.fps+'s')
 }
}
