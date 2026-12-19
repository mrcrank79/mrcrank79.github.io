'use strict';
// Shared components and motion preferences, independent of the editor.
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
 const items=Object.keys(networkLabels).filter(k=>enabled(k)&&(web(data[k])||(data.demo&&['telegram','youtube','instagram'].includes(k))));
 if(!items.length)return '';
 return '<div class="networkStrip'+(items.length>3?' compact':'')+'" dir="ltr">'+items.map(k=>{
   const name=esc(k==='custom'?data.customName||'Website':networkLabels[k]);
   const body=glyph(k)+'<span>'+name+'</span>';
   return web(data[k])?anchor(web(data[k]),body,'network','aria-label="'+name+'"'):act('unlinked',body,'network','aria-label="'+name+'" title="'+tr('لینک نمونه','Demo link')+'"')
 }).join('<span class="hair" aria-hidden="true"></span>')+'</div>'
}
function introLine(){
 return `<div class="wrap heroBase">${socialStrip()}<div class="movieControls">
 ${enabled('grain')||enabled('background')&&asset(data.background)||enabled('tilt')||enabled('transitions')?act('motion','','motionToggle','dir="ltr"'):''}
 </div></div>`
}
function bgMovie(){
 if(!enabled('background')||!asset(data.background))return '';
 return `<video id="ambient" class="backdrop" muted loop playsinline preload="none" data-src="${esc(asset(data.background))}" aria-hidden="true" tabindex="-1" disablepictureinpicture></video>`
}
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
let running=get(storageKey+'motion',!reduceMotion.matches&&!navigator.connection?.saveData);
let grainTimer,observer,watchHero,transitionWatch;
function stopFilm(){
 clearInterval(grainTimer);
 observer?.disconnect();transitionWatch?.disconnect();watchHero?.disconnect();
 $('#ambient')?.pause();$('#grain')?.remove();
 document.body.classList.remove('freeze');
}
// Use a small repeating alpha texture. The canvas stays at a fixed resolution on 4K displays.
function createNoise(strength){
 const c=document.createElement('canvas');c.width=244;c.height=244;
 const ctx=c.getContext('2d'),im=ctx.createImageData(244,244);
 const pixels=new Uint32Array(im.data.buffer);
 for(let i=0;i<pixels.length;i++){
    const v=Math.round(255*Math.random());pixels[i]=0xff000000|v*65793
 }
 ctx.putImageData(im,0,0);
 const layer=document.createElement('div');layer.id='grain';layer.setAttribute('aria-hidden','true');
 layer.style.backgroundImage='url('+c.toDataURL()+')';layer.style.opacity=String(Math.max(0,Math.min(12,strength))/100);
 document.body.append(layer);
 return layer
}
function refreshMotion(){
 const btn=$('.motionToggle');document.body.classList.toggle('freeze',!running);
 if(btn){
   btn.innerHTML=`<span class="motionDisc">${ico(running?'pause':'play',13)}</span><span>${running?'MOTION ON':'MOTION OFF'}</span>`;
   btn.title=running?tr('توقف حرکت و نویز','Pause motion'):tr('فعال کردن حرکت و نویز','Enable motion');
   btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',String(running));
 }
 const layer=$('#grain'),hero=$('.hero'),video=$('#ambient');
 clearInterval(grainTimer);
 if(!hero)return;
 const show=running&&!document.hidden&&!modal.open&&!hero.classList.contains('playing');
 if(layer&&show){
   const rate=Math.min(20,Math.max(4,Number(data.grainRate)||12));
   grainTimer=setInterval(()=>{layer.style.backgroundPosition=(Math.random()*244|0)+'px '+(Math.random()*244|0)+'px'},1000/rate)
 }
 if(!video)return;
 if(show&&hero.getBoundingClientRect().bottom>0){
   if(!video.getAttribute('src'))video.src=video.dataset.src;
   video.muted=true;video.play().catch(()=>{});
 }else video.pause()
}
function initFilm(){
 if(enabled('grain'))createNoise(Number(data.grainStrength??6));
 const v=$('#ambient');
 if(v){v.onplaying=()=>v.classList.add('ready');v.onerror=()=>v.classList.remove('ready')}
 const hero=$('.hero');
 observer=new IntersectionObserver(refreshMotion);observer.observe(hero);
 watchHero=new MutationObserver(refreshMotion);watchHero.observe(hero,{attributes:true,attributeFilter:['class']});watchHero.observe(modal,{attributes:true,attributeFilter:['open']});
 refreshMotion();
 if(running&&enabled('transitions')&&'IntersectionObserver' in window){
    transitionWatch=new IntersectionObserver(entries=>entries.forEach(({isIntersecting,target})=>{if(isIntersecting){target.classList.add('entered');transitionWatch.unobserve(target)}}),{rootMargin:'0px 0px 60px'});
    $$('.section:not(#work)').forEach(el=>{if(el.getBoundingClientRect().top>innerHeight){el.classList.add('await');transitionWatch.observe(el)}})
 }
}
document.addEventListener('visibilitychange',()=>{if($('.hero'))refreshMotion()});
reduceMotion.addEventListener('change',e=>{if(e.matches){running=false;if($('.hero'))refreshMotion()}});
function tiltEvent(e){
 if(!running||!enabled('tilt')||e.pointerType!=='mouse')return;
 const card=e.target.closest('.poster,.shopImage,.portrait');if(!card)return;
 const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
 card.style.transform='perspective(900px) rotateX('+(-8*y).toFixed(2)+'deg) rotateY('+(8*x).toFixed(2)+'deg) translateZ(5px)';
 card.style.setProperty('--mx',(x+.5)*100+'%');card.style.setProperty('--my',(y+.5)*100+'%');
 if(!card.classList.contains('tilting')){
   card.classList.add('tilting');card.addEventListener('pointerleave',()=>{card.style.removeProperty('transform');card.classList.remove('tilting')},{once:true})
 }
}
app.addEventListener('pointermove',tiltEvent,{passive:true});
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-act]');if(!b)return;
 switch(b.dataset.act){
   case 'motion':running=!running;put(storageKey+'motion',running);refreshMotion();break;
   case 'unlinked':toast(tr('در نسخه نمایشی لینک تنظیم نشده. از مدیریت، بخش راه‌های ارتباط را باز کن.','Demo link. Add a URL in Admin → Contact.'));break;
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
