'use strict';
const $=(q,root=document)=>root.querySelector(q), $$=(q,root=document)=>[...root.querySelectorAll(q)];
const app=$('#app'), modal=$('#modal'), original=window.PORTFOLIO;
const esc=v=>String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const ico=(n,s=21)=>`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${['play','pause'].includes(n)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[n]||''}</svg>`;
const get=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)??'null')??f}catch{return f}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const storageKey='filmfolio:'+location.pathname+':';
let data=original,lang=get(storageKey+'lang',data.language)==='en'?1:0,preview=false;
const tr=(fa,en)=>lang?en:fa, tx=p=>Array.isArray(p)?p[lang]||p[0]||p[1]||'':p||'', txt=p=>esc(tx(p));
const cats={all:['همه','All'],ad:['تبلیغاتی','Commercial'],motion:['موشن گرافیک','Motion graphics'],health:['پزشکی','Healthcare'],music:['موزیک ویدیو','Music video'],film:['سینمایی','Film'],doc:['مستند','Documentary']};
const networks={instagram:'Instagram',youtube:'YouTube',telegram:'Telegram',vimeo:'Vimeo',linkedin:'LinkedIn',custom:'Website'};
const localFiles=new Map();
const safePath=v=>typeof v==='string'&&/^assets\/[A-Za-z\d_-]+\.(?:webp|jpg|jpeg|avif|png|mp4|webm|pdf|zip)$/i.test(v);
function web(v){try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}return ''}
const asset=v=>localFiles.get(v)||(safePath(v)?v:web(v));
const isVertical=p=>p?.format==='vertical'||/^assets\/reel-[a-z]+\.mp4$/.test(p?.video||'');
const reelList=()=>data.projects.filter(p=>isVertical(p)&&asset(p.video)&&!web(p.external));
const email=v=>/^[^\s@?<>#&]+@[^\s@?<>#&]+\.[^\s@?<>#&]+$/.test(v)?v:'';
const reelUrl=v=>{try{const url=new URL(web(v)),host=url.hostname.replace(/^(www\.|m\.)/,'');
if(['youtube.com','youtu.be','youtube-nocookie.com'].includes(host)){
const id=url.searchParams.get('v')||url.pathname.split('/').filter(Boolean).pop();
if(/^[\w-]{11}$/.test(id))return 'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0'}
if(['vimeo.com','player.vimeo.com'].includes(host)){const id=url.pathname.split('/').filter(Boolean).pop();if(/^\d+$/.test(id))return 'https://player.vimeo.com/video/'+id+'?autoplay=1'}
}catch{}return ''};
const act=(a,inner,cls='',attrs='')=>`<button type="button" class="${cls}" data-act="${a}" ${attrs}>${inner}</button>`;
const tool=(a,i,n,cls='',attrs='')=>act(a,ico(i),`icon ${cls}`,`aria-label="${esc(n)}" title="${esc(n)}" ${attrs}`);
const heading=t=>`<h2 class="heading">${t}</h2>`;
const dur=s=>Number.isFinite(s)?[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':'):'00:00';
let to;
function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('on');clearTimeout(to);to=setTimeout(()=>el.classList.remove('on'),4000)}
function textFile(content,name){download(new Blob([content],{type:'text/plain;charset=utf-8'}),name)}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
async function copy(s){try{await navigator.clipboard.writeText(s);toast(tr('کپی شد','Copied'))}catch{prompt(tr('متن رو کپی کن','Copy this text'),s)}}
let filter='all',query='',expanded=false,bookmarks=new Set(get(storageKey+'saves',[])),savedOnly=false;
function brand(){return `<a class="brand" href="${esc(targetHref(data.homeUrl)||'#home')}" aria-label="${txt(data.name)}"><img src="${esc(asset(data.logo)||'assets/logo.svg?v=ma3')}" width="74" height="28" alt=""></a>`}
function gradeComparison(){
  if(!enabled('grade')||!enabled('work'))return '';
  const p=data.projects.find(p=>p.id===data.grade);
  if(!p||!asset(p.cover)||(!asset(data.raw)&&!data.demo))return '';
  const real=!!asset(data.raw);
  const caption=real?tr('خط وسط تصویر رو بکش تا تغییر نور و رنگ رو ببینی.','Drag the divider to compare light and color.'):tr('خط روی تصویر رو بکش و به رنگ پوست و نورهای پشت شیشه دقت کن. در این دمو، نسخه‌ی قبل با فیلتر شبیه‌سازی شده.','Drag across the image and watch the skin tones and reflections. The before view in this demo uses a simulated flat look.');
  return `<section id="color" class="wrap section grade">
    <div>${heading(tr('قبل و بعد از اصلاح رنگ','Before and after grading'))}
      <p>${caption}</p>
      ${act('project',ico(p.video?'play':'image',17)+txt(p.name),'pill glass','data-id="'+p.id+'"')}
    </div>
    <div class="compare" dir="ltr">
      <img alt="${txt(p.name)}" src="${esc(asset(p.cover))}" loading="lazy">
      <img alt="" class="before${real?'':' flat'}" src="${esc(asset(data.raw)||asset(p.cover))}" loading="lazy">
      <span class="glass">${tr('قبل','Before')}</span><span class="glass">${tr('بعد','After')}</span>
      <div class="seam"><b class="glass">${ico('chevron-left',17)}${ico('chevron-right',17)}</b></div>
      <input type="range" value="44" min="0" max="100" aria-label="${tr('مقایسه رنگ','Compare color grades')}">
    </div>
  </section>`
}
function render(){
  document.body.className=preview?'preview':'';
  document.body.classList.toggle('noRules',!enabled('rules'));
  document.body.classList.toggle('noTransitions',!enabled('transitions'));
  document.documentElement.lang=tr('fa','en');document.documentElement.dir=tr('rtl','ltr');
  document.documentElement.style.setProperty('--hot',/^#[0-9a-f]{6}$/i.test(data.accent)?data.accent:'#ff562a');
  $('link[rel=icon]').href=asset(data.logo)||'assets/favicon.svg';
  document.title=tx(data.name)+' | '+tx(data.role);
  $('meta[name=description]').content=tx(data.intro);
  const nav={home:['خانه','Home'],collaborations:['همکاری‌ها','Clients'],work:['نمونه‌کارها','Work'],about:['درباره من','About'],services:['خدمات','Services'],shop:stock().some(p=>Number(p.price)>0)?['فروشگاه','Store']:['فایل‌ها','Files'],notes:['نکته‌های تدوین','Notes'],faq:['سوالات متداول','FAQ']};
  const visible=Object.keys(nav).filter(k=>enabled('nav_'+k)&&(targetHref(data['to_nav_'+k])||enabled(k)&&(k==='work'?data.projects.length:k==='shop'?stock().length:!Array.isArray(data[k])||data[k].length)));
  const links=visible.map(k=>anchor(targetHref(data['to_nav_'+k])||'#'+k,txt(nav[k]))).join('');
  const cta=control('contact','brief',tr('تماس با من','Contact'),'pill contactBtn');
  const cv=()=>control('cv','cv',ico('download',20)+tr('دانلود رزومه','Download CV'),'pill glass');
  const playable=!!asset(data.reel)&&!reelUrl(data.reel);
  const playlist=!asset(data.reel)&&!targetHref(data.to_reel)&&enabled('work')&&enabled('lightbox')&&reelList().length>0;
  const availability=data.available?tr('آماده همکاری','Available for work'):tr('ظرفیت تکمیل است','Currently booked');
  const demo=data.demo?txt(data.name)+tr(' · نسخهٔ نمایشی با پروژه‌های نمونه',' · Demo portfolio with sample projects'):'';
  app.innerHTML=`
    ${enabled('noise')?'<div id="staticNoise" class="grainLayer" data-grain="page" aria-hidden="true"></div>':''}
    <header class="wrap mast glass">
      ${brand()}
      <nav id="menu">${links}</nav>
      <div class="actions">${cta}${cartIcon()}${enabled("lang")?act('lang',ico('globe',19)+tr('EN','فا'),'lang','aria-label="'+tr('English','فارسی')+'"'):''}${tool('menu','menu',tr('منو','Menu'),'burger','aria-controls="menu" aria-expanded="false"')}</div>
    </header>
    <section id="home" class="hero">
      <div class="heroArt" aria-hidden="true">
        <img class="backdrop" src="${esc(data.cover==="assets/montajara-cover.webp"?data.cover+"?v=ma5":asset(data.cover))}" alt="" fetchpriority="high">
        <div class="shading"></div>
        ${enabled('noise')&&enabled('coverNoise')?'<div id="coverNoise" class="grainLayer" data-grain="cover"></div>':''}
      </div>
      ${playable?'<video id="inline" playsinline preload="none" src="'+esc(asset(data.reel))+'"></video>':''}
      <div class="wrap stage"><div class="intro">
        <div ${enabled('available')?'':'hidden'} class="status ${data.available?'':'busy'}">${availability}</div>
        <h1 class="${tx(data.name).length>12?'long':''}">${txt(data.name)}<i></i></h1>
        <p class="role">${txt(data.role)}</p>
        <p class="sub" ${enabled('intro')?'':'hidden'}>${txt(data.intro)}</p>
        <div class="heroBtns">${playlist?control('reel','playlist',ico('play',20)+tr('پخش کارها','Play work'),'pill primary'):asset(data.reel)||targetHref(data.to_reel)?control('reel','reel',ico('play',20)+tr('پخش شوریل','Play showreel'),'pill primary'):''}${cv()}</div>
      </div></div>
      ${introLine()}
      ${playable?`<div class="wrap transport"  dir="ltr">
         ${tool('exitInline','x',tr('بستن پخش','Close player'),'exitInline')}
         ${tool('play','play',tr('پخش','Play'),'inlinePlay')}
         <span class="time" id="elapsed">00:00</span>
         <div class="timeline"><div class="ticks"></div><div class="progress"></div><i></i><input type="range" min="0" max="1000" value="0" aria-label="${tr('زمان ویدیو','Seek')}"></div>
         <span class="time" id="duration">--:--</span>
         ${tool('mute','volume-x',tr('روشن کردن صدا','Unmute'))}${tool('expand','maximize',tr('تمام صفحه','Fullscreen'))}
      </div>`:''}
    </section>
    ${collaborations()}
    ${enabled('work')&&data.projects.length?`<section id="work" class="wrap section">
      <div class="worktop">${heading(tr('منتخب کارها','Selected work'))}
        <div class="workTools"><div class="filters" ${enabled('filters')?'':'hidden'}>${Object.keys(cats).filter(k=>k==='all'||data.projects.some(p=>p.cat===k)).map(k=>act('filter',txt(cats[k]),'chip','data-key="'+k+'"')).join('')}</div>
        <div class="quick">${tool('search','search',tr('جستجو','Search'),'circle',enabled('search')?'':'hidden')}${tool('saved','bookmark',tr('ذخیره‌شده‌ها','Saved'),'circle',enabled('saved')?'':'hidden')}</div></div>
      </div>
      <div class="searchbox" ${query?'':'hidden'}>${ico('search')}<input type="search" value="${esc(query)}" aria-label="${tr('جستجو در پروژه‌ها','Search projects')}" placeholder="${tr('جستجو بر اساس اسم، سال یا نرم‌افزار…','Search by project, year or software…')}">${tool('search','x',tr('بستن','Close'))}</div>
      <div class="grid${data.projects.every(isVertical)?' reelGrid':''}" id="cards"></div>
      <div class="more"></div>
    </section>`:''}
    ${enabled('about')?`<section id="about"  class="wrap section split">
      <div class="portrait"><img src="${esc(asset(data.portrait))}" loading="lazy" alt="${txt(data.name)}"><span class="glass" ${enabled('city')&&tx(data.city)?'':'hidden'}>${ico('map-pin',17)}${txt(data.city)}</span></div>
      <div class="aboutcopy">
        ${heading(tr('درباره من','About me'))}<p>${txt(data.bio)}</p>
        <div class="tags" dir="ltr">${data.tools.split(/[,،]/).filter(Boolean).map(t=>'<span>'+esc(t.trim())+'</span>').join('')}</div>
        <div class="experience" ${enabled('experience')?'':'hidden'}>${data.experience.map(x=>`<div><b>${txt(x.name)}</b><small>${txt(x.date)}</small><p>${txt(x.desc)}</p></div>`).join('')}</div>
        ${cv()}
      </div>
    </section>`:''}
    ${enabled('services')&&data.services.length?`<section id="services" class="wrap section">${heading(tr('خدمات من','Services'))}<div class="services">${data.services.map((x,i)=>`<article class="glass">${ico(['clapperboard','layers-3','palette','audio-lines'][i%4],32)}<h3>${txt(x.name)}</h3><p>${txt(x.desc)}</p></article>`).join('')}</div></section>`:''}
    ${gradeComparison()}
    ${storefront()}
    ${notes()}
    ${enabled('faq')&&data.faq.length?`<section id="faq" class="wrap section faq">${heading(tr('سوالات متداول','FAQ'))}<div>${data.faq.map(x=>`<details><summary>${txt(x.name)}${ico('plus')}</summary><p>${txt(x.desc)}</p></details>`).join('')}</div></section>`:''}
    ${enabled('footer')?`<section id="contact" class="wrap section end">
      <h2>${tr('پروژه‌ای توی ذهنته؟','Have a project in mind?')}</h2>
      <div class="contactRow">${control('contact','brief',ico('send',18)+tr('شروع همکاری','Start a project'),'pill primary')}${enabled('email')&&email(data.email)?act('email',ico('mail',19)+esc(email(data.email)),'contactCopy','dir="ltr"'):''}${enabled('city')&&tx(data.city)?`<span>${ico('map-pin',18)}${txt(data.city)}</span>`:''}</div>
      ${socialStrip()}
    </section>`:''}
    <footer class="wrap">${brand()}<span>${demo||'© '+new Date().getFullYear()+' '+txt(data.name)}</span>${data.showAdmin!==false?`<a href="#admin">${ico('settings',17)}${tr('مدیریت','Admin')}</a>`:''}</footer>
    ${preview?act('backAdmin',ico('pencil',18)+tr('پیش‌نمایش · بازگشت به پنل','Preview · Back to admin'),'pill primary backAdmin','data-section="'+esc(app.dataset.pane||'overview')+'"'):''}
  `;
  applyTexture();
  if(playable)initHero();
  cartBadges();
  const compare=$('.compare input');if(compare)compare.oninput=()=>compare.parentElement.style.setProperty('--split',compare.value+'%');
  if($('#cards')){renderCards();$('.searchbox input').oninput=e=>{query=e.target.value;expanded=false;renderCards()}}
  scrollState();
}
function renderCards(){
  const matches=data.projects.filter(p=>(!savedOnly||bookmarks.has(p.id))&&(filter==='all'||p.cat===filter)&&[...p.name,...(cats[p.cat]||[]),p.year,p.tools].join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const limit=$('#cards').classList.contains('reelGrid')?8:6;
  $$('.chip').forEach(el=>el.setAttribute('aria-pressed',el.dataset.key===filter));
  $('[data-act="saved"]').setAttribute('aria-pressed',savedOnly);
  $('#cards').innerHTML=matches.length?matches.slice(0,expanded?undefined:limit).map(p=>`
    <article class="card${isVertical(p)?' verticalCard':''}">
      <button class="project" data-act="project" data-id="${p.id}" aria-label="${txt(p.name)}">
        <span class="poster"><img src="${esc(asset(p.cover))}" loading="lazy" alt=""><span class="play glass">${ico(p.video?'play':'image',19)}</span>${p.duration?'<span class="runtime" dir="ltr">'+esc(p.duration)+'</span>':''}</span>
        <span class="cap"><strong>${txt(p.name)}</strong><span>${txt(cats[p.cat])} <em>·</em> ${esc(p.year)}</span></span>
      </button>
      ${enabled('saved')?tool('mark','bookmark',tr('ذخیره پروژه','Save project'),'save glass','data-id="'+p.id+'" aria-pressed="'+bookmarks.has(p.id)+'"'):''}
    </article>`).join(''):`<div class="empty"><p>${savedOnly?tr('در این دسته هنوز کاری ذخیره نکردی.','No saved projects in this category.'):tr('پروژه‌ای پیدا نشد.','No results.')}</p>${act('reset',tr('همه پروژه‌ها','All projects'),'pill glass')}</div>`;
  $('.more').innerHTML=matches.length>limit?act('more',(expanded?tr('نمایش کمتر','Show less'):tr('نمایش همه کارها','View all work'))+ico(expanded?'chevron-up':'chevron-down',18),'pill glass'):'';
}
function initHero(){
  const v=$('#inline'),h=$('.hero'),r=$('.timeline input'),b=$('[data-act=play]');
  v.muted=false;
  const refresh=()=>{if(!v.isConnected)return;$('#elapsed').textContent=dur(v.currentTime);$('#duration').textContent=dur(v.duration);
    const percent=v.duration?v.currentTime/v.duration:0;r.value=Math.round(percent*1000);
    r.setAttribute('aria-valuetext',dur(v.currentTime));r.parentNode.style.setProperty('--pos',percent*100+'%')};
  v.onloadedmetadata=v.ontimeupdate=v.ondurationchange=refresh;
  v.onplay=v.onpause=()=>{b.innerHTML=ico(v.paused?'play':'pause');b.title=v.paused?tr('پخش','Play'):tr('توقف','Pause');b.setAttribute('aria-label',b.title);h.classList.toggle('playing',!v.paused||v.currentTime>0)};
  v.onended=()=>{v.currentTime=0;h.classList.remove('playing')};
  v.onvolumechange=()=>{if(!v.isConnected)return;const m=$('[data-act=mute]');if(!m)return;m.innerHTML=ico(v.muted?'volume-x':'volume-2');m.title=v.muted?tr('روشن کردن صدا','Unmute'):tr('قطع صدا','Mute');m.setAttribute('aria-label',m.title)};
  v.onerror=()=>{if(v.isConnected&&$('.hero.playing'))$('.hero').classList.remove('playing')};
  v.onvolumechange();
  v.onclick=()=>v.paused?startVideo(v):v.pause();
  r.oninput=()=>{if(Number.isFinite(v.duration)){v.currentTime=r.value/1000*v.duration;refresh();if(v.paused)startVideo(v)}};
}
function startVideo(v){v.play().catch(err=>{if(err.name!=='AbortError')toast(tr('پخش ممکن نشد. نشانی فایل رو بررسی کن.','Playback failed. Check the media URL.'))})}
function scrollState(){
 const mast=$('.mast');if(!mast)return;
 mast.classList.toggle('scroll',scrollY>45);
 let active='home';for(const el of $$('#app > section'))if(el.getBoundingClientRect().top<=innerHeight*.35)active=el.id;
 $$('.mast nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+(active==='color'?'services':active)));
 const v=$('#inline');if(v&&scrollY>$('.hero').offsetHeight*.76&&!document.fullscreenElement&&$('.hero.playing')){v.pause();v.currentTime=0;$('.hero').classList.remove('playing')}
}
addEventListener('scroll',scrollState,{passive:true});
function pop(content,cls,title){
  $('#inline')?.pause();modal.className=cls;modal.setAttribute('aria-label',title);
  $('video',modal)?.pause();
  modal.innerHTML=tool('close','x',tr('بستن','Close'),'close glass')+content;
  if(!modal.open)modal.showModal();modal.scrollTop=0;
}
modal.onclose=()=>{if(modal.open)return;modal.innerHTML='';if(location.hash.startsWith('#p/')&&!modal.open)history.replaceState(null,'',location.pathname+location.search+'#work')};
modal.onclick=e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}};
function watch(p,playlist=false){
  const url=asset(p?p.video:data.reel),embed=reelUrl(url),name=p?tx(p.name):tr('شوریل','Showreel');
  let media=embed?`<iframe src="${esc(embed)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(name)}"></iframe>`:url?`<video controls playsinline autoplay controlslist="nodownload" poster="${esc(asset(p?p.cover:data.cover))}" src="${esc(url)}"></video>`:`<img src="${esc(asset(p.cover))}" alt="">`;
  const items=playlist?reelList():data.projects,idx=items.indexOf(p);
  const next=items[(idx+1)%items.length],prev=items[(idx+items.length-1)%items.length];
  const vertical=isVertical(p);
  const post=enabled('instagram')&&/^[\w-]{8,20}$/.test(p?.instagramPost||'')?
    anchor('https://www.instagram.com/montajara/reel/'+p.instagramPost+'/',glyph('instagram')+tr('دیدن در اینستاگرام','View on Instagram'),'reelSource'):'';
  const navButton=(item,label,icon)=>tool('project',icon,label,'circle','data-id="'+esc(item.id)+'"'+(playlist?' data-playlist="1"':''));
  const steps=vertical&&items.length>1?`<div class="reelNav">
    ${navButton(prev,tr('کار قبلی','Previous project'),lang?'chevron-left':'chevron-right')}
    <span dir="ltr">${String(idx+1).padStart(2,'0')} / ${String(items.length).padStart(2,'0')}</span>
    ${navButton(next,tr('کار بعدی','Next project'),lang?'chevron-right':'chevron-left')}
  </div>`:'';
  pop(`<div class="media">${media}</div><div class="details">
    <div class="line"><h2>${esc(name)}</h2>${p?tool('share','link-2',tr('کپی لینک','Copy link'),'circle','data-id="'+esc(p.id)+'"'):''}</div>
    ${p?`<small>${txt(cats[p.cat])} · ${esc(p.year)}${p.tools?' &nbsp; <bdi>'+esc(p.tools)+'</bdi>':''}</small>`:''}
    ${p&&tx(p.desc)?'<p>'+txt(p.desc)+'</p>':''}
    ${post}
    <div class="line">${data.demo?'<small>'+tr('نمونه‌ی نمایشی با تصاویر و موسیقی ساخته‌شده','Demo using generated stills and original audio')+'</small>':''}
    ${steps||(p&&items.length>1?act('project',tr('پروژه بعدی','Next project'),'pill glass','data-id="'+esc(next.id)+'"'):'')}</div></div>`,vertical?'viewer reelViewer':'viewer',name);
  const video=$('video',modal);
  if(vertical&&video){
    video.play().catch(err=>{
      if(err.name!=='NotAllowedError'||!video.isConnected||!video.paused)return;
      const coverButton=document.createElement('button');
      coverButton.type='button';
      coverButton.className='startReel glass';
      coverButton.setAttribute('aria-label',tr('پخش ویدیو','Play video'));
      coverButton.innerHTML=ico('play',27);
      coverButton.onclick=()=>startVideo(video);
      video.addEventListener('play',()=>coverButton.remove(),{once:true});
      video.after(coverButton)
    })
  }
  if(playlist&&video&&idx<items.length-1)video.onended=()=>{
    if(modal.open&&video.isConnected)openProject(next,true);
  };
  if(!url&&p){
    const still=$('.media img',modal);still.onclick=()=>$('.zoomBtn',modal)?.click();still.onpointermove=e=>{const b=still.parentElement.getBoundingClientRect();still.style.transformOrigin=((e.clientX-b.left)/b.width*100)+'% '+((e.clientY-b.top)/b.height*100)+'%'};
    $('.media',modal).insertAdjacentHTML('beforeend',tool('zoomPhoto','zoom-in',tr('بزرگ‌نمایی','Zoom'),'zoomBtn glass','aria-pressed="false"'))
  }
  if(video)video.onerror=()=>{const a=document.createElement('a');a.href=url;a.textContent=tr('پخش در مرورگر ممکن نیست. باز کردن فایل','Playback unavailable. Open media file');a.className='pill glass';video.parentElement?.replaceChildren(a)};
}
function openProject(p,playlist=false){
  if(!p)return;
  if(web(p.external)){window.open(web(p.external),'_blank','noopener');return}
  if(!enabled('lightbox')){const url=asset(p.video)||asset(p.cover);if(url)window.open(url,'_blank','noopener');return}
  if(!preview)history.replaceState(null,'','#p/'+p.id);
  watch(p,playlist)
}
function brief(){
  const title=tr('درباره پروژه بگو','Tell me about your project');
  pop(`<form id="brief"><h2>${title}</h2>
    <label>${tr('نام','Name')}<input required maxlength="70" name="client" autocomplete="name"></label>
    <label>${tr('ایمیل','Email')}<input required dir="ltr" type="email" name="email" maxlength="150" autocomplete="email"></label>
    <label>${tr('نوع پروژه','Service')}<select name="type">${(enabled('services')?data.services:[]).map(s=>'<option>'+txt(s.name)+'</option>').join('')}<option>${tr('سایر','Other')}</option></select></label>
    <label>${tr('توضیح پروژه، زمان و بودجه','Brief, timeline and budget')}<textarea name="brief" rows="4" maxlength="600" required></textarea></label>
    <p class="help">${data.email.endsWith('@example.com')?tr('این آدرس نمونه است. پیش از انتشار، ایمیل واقعی خودت را در پنل جایگزین کن.','Demo address. Replace it in the admin panel before publishing.'):tr('ارسال نهایی در برنامه ایمیل شما انجام می‌شه.','You’ll send the message in your email app.')} <bdi>${esc(data.email)}</bdi></p>
    <div class="line"><button class="pill primary">${ico('mail',18)}${tr('باز کردن ایمیل','Open email app')}</button>${act('copyBrief',ico('copy',17)+tr('کپی متن','Copy brief'),'pill glass')}</div>
  </form>`,'brief',title);
  $('#brief').onsubmit=e=>{e.preventDefault();const [s,b]=briefText();location.href='mailto:'+email(data.email)+'?subject='+encodeURIComponent(s)+'&body='+encodeURIComponent(b)};
  wireContact();
}
function briefText(){const f=new FormData($('#brief'));return [f.get('type')+' — '+f.get('client'),[f.get('client'),f.get('email'),f.get('type'),f.get('brief')].join('\n\n')]}
async function resume(){
  if(asset(data.cv)){
    const a=document.createElement('a');a.href=asset(data.cv);a.download='CV.pdf';a.target='_blank';a.rel='noopener';a.click();return
  }
  await document.fonts.ready;
  const cv=document.createElement('canvas');cv.width=1240;cv.height=1754;
  const c=cv.getContext('2d'),blocks=[];let page;
  function addPage(){
    if(page)blocks.push(cv.toDataURL('image/jpeg',.94).split(',')[1]);
    c.fillStyle='white';c.fillRect(0,0,1240,1754);c.fillStyle=data.accent;c.fillRect(0,0,1240,20);page=105
  }
  function line(s,size=30,weight=450,ink='#24232a',left=false){
    if(!s)return;
    c.fillStyle=ink;c.font=weight+' '+size+'px Manrope,Vazir,sans-serif';
    c.direction=left||lang?'ltr':'rtl';c.textAlign=left||lang?'left':'right';
    const words=s.split(/\s+/);let row='';
    function paint(){if(page+size*1.6>1690){addPage();c.fillStyle=ink}
      c.fillText(row,left||lang?85:1155,page,1070);page+=size*1.6}
    for(const w of words){if(row&&c.measureText(row+' '+w).width>1070){paint();row=w}else row=row?row+' '+w:w}
    if(row)paint()
  }
  addPage();page=142;line(tx(data.name),66,900);line(tx(data.role),38,700);line([enabled('city')?tx(data.city):'',enabled('email')?data.email:''].filter(Boolean).join('  ·  '),28);page+=24;
  line(tx(data.bio),29);page+=25;
  function group(title){if(page>1510)addPage();line(title,35,900,'#b63a1c')}
  if(enabled('experience')&&data.experience.length){group(tr('سوابق کاری','Experience'));for(const x of data.experience){if(page>1550)addPage();line(tx(x.name)+'    |    '+tx(x.date),31,800);line(tx(x.desc),27);page+=16}}
  if(enabled('collaborations')&&data.collaborations?.some(o=>!o.hidden)){group(tr('همکاری‌ها','Collaborations'));line(data.collaborations.filter(o=>!o.hidden).map(o=>tx(o.name)).join('    ·    '),27);page+=24}
  group(tr('مهارت‌ها و ابزارها','Skills and software'));if(enabled('services'))line(data.services.map(x=>tx(x.name)).join(tr('، ', ', ')),29);line(data.tools,26);page+=24;
  if(enabled('work')&&data.projects.length){group(tr('نمونه‌کارها','Selected projects'));line(data.projects.slice(0,6).map(p=>tx(p.name)+' ('+p.year+')').join('    ·    '),26)}
  for(const [key,label] of Object.entries(networks))if(enabled('social')&&enabled(key)&&web(data[key]))line(label+'   '+web(data[key]),23,550,'#44444a',true);
  if(data.demo)line(tr('نمونه‌کارهای این نسخه نمایشی‌اند.','This CV contains sample projects.'),22,600,'#855244');
  addPage();
  const chunks=[],pos=[0];let count=0;
  function push(b){if(typeof b==='string')b=new TextEncoder().encode(b);count+=b.length;chunks.push(b)}
  function obj(n,body,stream){pos[n]=count;push(n+' 0 obj\n'+body+'\n');if(stream){push('stream\n');push(stream);push('\nendstream\n')}push('endobj\n')}
  push('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Kids ['+blocks.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] /Count '+blocks.length+' >>');
  blocks.forEach((b,i)=>{const n=3+i*3,bytes=Uint8Array.from(atob(b),ch=>ch.charCodeAt(0)),draw='q 595 0 0 842 0 0 cm /Img Do Q';
    obj(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Img ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`);
    obj(n+1,`<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>`,bytes);
    obj(n+2,'<< /Length '+draw.length+' >>',draw)});
  const x=count;push('xref\n0 '+pos.length+'\n0000000000 65535 f \n');
  pos.slice(1).forEach(off=>push(String(off).padStart(10,'0')+' 00000 n \n'));
  push('trailer\n<< /Size '+pos.length+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF');
  download(new Blob(chunks,{type:'application/pdf'}),'CV-'+tx(data.name)+'.pdf');
}
function toggleMenu(open){$('.mast').classList.toggle('open',open);const b=$('.burger');b.setAttribute('aria-expanded',open);b.innerHTML=ico(open?'x':'menu')}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]'),v=$('#inline');
  if($('.mast.open')&&!e.target.closest('.burger'))toggleMenu(false);
  if(!b)return;
  const k=b.dataset.act,id=b.dataset.id;
  switch(k){
    case 'backAdmin':location.hash='admin/'+(b.dataset.section||'overview');break;
    case 'menu':toggleMenu(!$('.mast.open'));break;
    case 'lang':lang=1-lang;put(storageKey+'lang',lang);render();break;
    case 'cv':resume();break;
    case 'exitInline':v.pause();v.currentTime=0;$('.hero').classList.remove('playing');break;
    case 'play':if(v.paused)startVideo(v);else v.pause();break;
    case 'mute':v.muted=!v.muted;break;
    case 'expand':if(v.requestFullscreen){v.controls=true;v.requestFullscreen().catch(()=>{v.controls=false;watch()});if(v.paused)startVideo(v)}
      else if(v.webkitEnterFullscreen){v.webkitEnterFullscreen()}else watch();break;
    case 'reel':if(v){scrollTo({top:0,behavior:'instant'});v.muted=false;startVideo(v)}else watch();break;
    case 'playlist':openProject(reelList()[0],true);break;
    case 'filter':filter=b.dataset.key;expanded=false;renderCards();break;
    case 'mark':bookmarks.has(id)?bookmarks.delete(id):bookmarks.add(id);put(storageKey+'saves',[...bookmarks]);if(savedOnly)renderCards();else b.setAttribute('aria-pressed',bookmarks.has(id));toast(bookmarks.has(id)?tr('در این مرورگر ذخیره شد','Saved in this browser'):tr('از ذخیره‌شده‌ها حذف شد','Removed from saved'));break;
    case 'saved':savedOnly=!savedOnly;expanded=false;renderCards();break;
    case 'search':{const box=$('.searchbox');box.hidden=!box.hidden;box.querySelector('input').focus();if(box.hidden){query='';$('input',box).value='';renderCards()}break}
    case 'more':expanded=!expanded;renderCards();if(!expanded)$('#work').scrollIntoView();break;
    case 'reset':savedOnly=false;filter='all';query='';$('.searchbox input').value='';expanded=false;renderCards();break;
    case 'close':modal.close();break;
    case 'project':openProject(data.projects.find(x=>x.id===id),b.dataset.playlist==='1');break;
    case 'share':copy(location.href.split('#')[0]+'#p/'+id);break;
    case 'brief':brief();break;
    case 'copyBrief':copy(briefText()[1]);break;
    case 'email':copy(data.email);break;
  }
});
addEventListener('fullscreenchange',()=>{const v=$('#inline');if(!document.fullscreenElement&&v){v.controls=false;v.pause()}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('.mast.open'))toggleMenu(false);else if(e.key==='Escape'&&$('.hero.playing')&&!modal.open&&!document.fullscreenElement)$('.exitInline').click()});
