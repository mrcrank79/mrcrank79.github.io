'use strict';
// Only authenticated code can mount the studio. No session tokens or passwords are persisted.
(() => {
  const wantsStudio=()=>/^#(?:admin(?:\/.*)?|preview(?:\/.*)?)$/.test(location.hash);
  let privateRoute=null,detach=null,active=false,timer,deadline=0;
  const bytes=str=>Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
  const encode=str=>new TextEncoder().encode(str);
  const load=(path)=>new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src=path;s.onload=()=>resolve();s.onerror=()=>{s.remove();reject(new Error('Resource unavailable'))};
    document.head.append(s);
  });
  const releaseDigest='10aa62c45c024a8d6d478ab94c63d43e867e5fb21ba41bf3dbca9e4941815b1f';
  // Accept only this editor build or one of the two published legacy builds.
  const versionFive='228675fce890c5be54cbfd3eb01d9679ec65156f54601be97c85e21a6e020bd3';
  const previousDigest='80b2633675580e16f83a5c793281483035c4585d0eca2daaad69115acbd0eaac';
  const activationName='montajara-studio:'+releaseDigest;
  const keys=[activationName,'montajara-studio:'+versionFive,'montajara-studio:'+previousDigest];
  function packageData(raw){
    if(raw.length>1024*1024)return null;
    try{
      const box=JSON.parse(raw);
      return box.format==='montajara-1'&&typeof box.ciphertext==='string'&&
        bytes(box.salt).length===16&&bytes(box.iv).length===12&&bytes(box.ciphertext).length>16?box:null;
    }catch{return null}
  }
  async function verifiedBuild(payload){
    const digest=await crypto.subtle.digest('SHA-256',encode(payload.code+'\n'+payload.style));
    const value=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    return [releaseDigest,versionFive,previousDigest].includes(value)?value:null
  }
  async function unlock(box,username,password){
    const base=await crypto.subtle.importKey('raw',encode(password),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes(box.salt),iterations:600000,hash:'SHA-256'},base,
      {name:'AES-GCM',length:256},false,['decrypt']);
    const result=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(box.iv),additionalData:encode('montajara/studio/1/'+username.trim())},
      key,bytes(box.ciphertext));
    return JSON.parse(new TextDecoder().decode(result));
  }
  function lock(target='#admin'){
    if(!active)return;
    active=false;privateRoute=null;clearTimeout(timer);detach?.();
    modal.close();modal.replaceChildren();app.replaceChildren();
    history.replaceState(null,'',location.pathname+target);
    location.reload();
  }
  function refreshDeadline(){
    if(!active)return;
    if(deadline && Date.now()>=deadline){lock();return}
    deadline=Date.now()+15*60*1000;
    clearTimeout(timer);timer=setTimeout(()=>lock(),15*60*1000);
  }
  // v5 and v6 predate save notifications. Add the hooks only after verifying the
  // unmodified editor. No draft key, file or other editor field goes to the UI.
  function connectGrain(code,build){
    if(build!==releaseDigest&&build!==versionFive)return code;
    const hooks=[
      ['function mount(vaultKey,lock){','function mount(vaultKey,lock,grainUI){'],
      ['draft??=duplicate(original);','$& if(persistedAt)grainUI.restore(grainSnapshot(draft));'],
      ["toast('پیش‌نویس در این مرورگر ذخیره شد')","grainUI.saved(grainSnapshot(draft))"],
      ["statusLine();$('.side .selected')",
        "if(section==='effects')grainUI.mount(()=>grainSnapshot(draft),()=>{Object.assign(draft,grainSnapshot(original));changed()}); $&"]
    ];
    for(const [from,to] of hooks){
      if(code.split(from).length!==2)throw Error('Studio integration mismatch');
      code=code.replace(from,to)
    }
    return code
  }
  function grainDescription(settings){
    if(!enabled('noise',settings))return 'خاموش';
    const {page,cover,fps}=grainSettings(settings);
    const pct=v=>v.toLocaleString('fa-IR')+'٪';
    return 'پس‌زمینه '+pct(page)+' · کاور '+(enabled('coverNoise',settings)?pct(cover):'خاموش')+' · سرعت '+fps.toLocaleString('fa-IR')
  }
  function updateGrainStatus(){
    const node=$('#savedGrain');
    if(node)node.textContent=grainDescription(localGrain()||original)
  }
  const grainUI={
    restore(settings){
      // Migrate a draft saved before the live preview was added, once per browser.
      if(!get(grainKey,null))saveLocalGrain(settings)
    },
    saved(settings){
      const changed=grainStamp(settings)!==grainStamp(localGrain()||original);
      if(!saveLocalGrain(settings)){
        toast('پیش‌نویس ذخیره شد ولی مرورگر اجازهٔ اعمال گرین رو نداد.');return
      }
      updateGrainStatus();
      toast(changed?'گرین روی سایت در همین مرورگر اعمال شد.':'پیش‌نویس در این مرورگر ذخیره شد.')
    },
    mount(current,reset){
      const box=$('[data-field=noiseLevel]')?.closest('.box');
      if(!box)return;
      box.insertAdjacentHTML('beforeend',`<div class="grainSync">
        <p>با «ذخیره پیش‌نویس»، گرین سایت در همین مرورگر تغییر می‌کنه. برای نمایش به همه، تغییر رو در گیت‌هاب ثبت کن.</p>
        <div class="grainStates">
          <a target="_blank" rel="noopener" href="./index.html?v=ma9#home"><b>این مرورگر ${ico('external-link',15)}</b><span id="savedGrain" aria-live="polite"></span></a>
          <a target="_blank" rel="noopener" href="./index.html?v=ma9&published=1#home"><b>نسخهٔ عمومی ${ico('external-link',15)}</b><span>${grainDescription(original)}</span></a>
        </div>
        <div class="grainButtons">
          <button type="button" class="pill primary" id="publishGrain">${ico('upload',16)}انتشار گرین برای همه</button>
          <button type="button" class="pill glass" id="copyGrain">کپی تنظیمات گرین</button>
          <button type="button" class="pill glass" id="resetPublicGrain">استفاده از مقدار عمومی</button>
        </div>
      </div>`);
      updateGrainStatus();
      $('#copyGrain').onclick=()=>{
        const s=current(),flag=v=>v?'روشن':'خاموش';
        copy('گرین مونتاج آرا '+flag(s.on_noise)+'، پس‌زمینه '+s.noiseLevel+'٪، کاور '+flag(s.on_coverNoise)+
          ' با شدت '+s.noiseCoverLevel+'٪، شدت یکسان '+flag(s.on_linkNoise)+'، سرعت '+s.noiseFps+' تغییر در ثانیه')
      };
      $('#resetPublicGrain').onclick=()=>{
        if(grainStamp(current())!==grainStamp(original))reset();
        toast('برای اعمال مقدار عمومی در این مرورگر، پیش‌نویس رو ذخیره کن.')
      };
      $('#publishGrain').onclick=()=>{
        const settings=current();
        if(grainStamp(settings)!==grainStamp(localGrain()||original)){
          toast('اول «ذخیره پیش‌نویس» رو بزن تا تنظیم فعلی روی سایتت اعمال بشه.');return
        }
        prepareGrain(settings)
      }
    }
  };
  addEventListener('storage',e=>{if(active&&(!e.key||e.key===grainKey))updateGrainStatus()});

  // Merge onto the current public file, never onto the private portfolio draft.
  // GitHub handles authentication and the final commit on its own domain.
  async function prepareGrain(settings){
    const repo='mrcrank79/mrcrank79.github.io';
    const title='انتشار گرین برای همه';
    const hosted=location.origin==='https://mrcrank79.github.io'&&['/','/index.html'].includes(location.pathname);
    pop(`<h2>${title}</h2><p class="grainSummary">${grainDescription(settings)}</p>
      <p role="status" id="grainProgress">در حال بررسی نسخهٔ عمومی…</p>
      <div id="grainSteps" hidden>
        <ol><li>فایل <bdi>content.js</bdi> رو دریافت کن.</li>
          <li>در گیت‌هاب همین فایل رو با نام اصلی به مخزن اضافه کن.</li>
          <li>تغییرات رو بررسی کن و <bdi>Commit changes</bdi> رو بزن. بعد از انتشار سایت، گرین برای همه تغییر می‌کنه.</li></ol>
        <div class="grainButtons"><button id="grainDownload" class="pill primary" type="button">۱. دریافت content.js</button>
        ${hosted?'<a href="https://github.com/'+repo+'/upload/main" class="pill glass" rel="noopener noreferrer" target="_blank">۲. بارگذاری در گیت‌هاب</a>':''}</div>
      </div>`,'brief grainPublish',title);
    const message=$('#grainProgress'),steps=$('#grainSteps');
    try{
      let current=original;
      if(hosted){
        const res=await fetch('https://api.github.com/repos/'+repo+'/contents/content.js?ref=main',
          {cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
        if(!res.ok)throw Error();
        const file=await res.json();
        if(file.encoding!=='base64')throw Error();
        const source=new TextDecoder('utf-8',{fatal:true}).decode(bytes(file.content));
        const match=source.match(/^\s*window\.PORTFOLIO\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
        if(!match)throw Error();
        current=JSON.parse(match[1]);
        if(!Array.isArray(current.projects)||!Array.isArray(current.name))throw Error()
      }
      if(!active||!message.isConnected)return;
      if(grainStamp(settings)===grainStamp(current)){
        message.textContent='گرین نسخهٔ عمومی و تنظیم ذخیره‌شده یکسان‌اند. نیازی به بارگذاری نیست.';return
      }
      if(grainStamp(current)!==grainStamp(original)){
        message.textContent='گرین مخزن تغییر کرده. بعد از پایان انتشار، صفحه رو تازه کن و دوباره بررسی کن.';return
      }
      const merged={...current,...grainSnapshot(settings)};
      const content='window.PORTFOLIO = '+JSON.stringify(merged,null,2)+';\n';
      message.textContent='در این فایل فقط تنظیمات گرین نسخهٔ عمومی تغییر می‌کنه. بقیهٔ پیش‌نویس خصوصی می‌مونه.';
      steps.hidden=false;
      $('#grainDownload',steps).onclick=()=>textFile(content,'content.js')
    }catch{
      message.textContent='دریافت نسخهٔ گیت‌هاب ممکن نشد. کمی بعد دوباره امتحان کن. تنظیم این مرورگر محفوظ می‌مونه.'
    }
  }
  function login(){
    if($('#studioLogin'))return;
    if(modal.open)modal.close();

    document.documentElement.lang='fa';document.documentElement.dir='rtl';
    document.title='ورود به مدیریت | '+original.name[0];
    document.body.className='locked';
    const logo=asset(original.logo)||'assets/logo.svg?v=ma3';
    app.innerHTML=`<section class="signin">
      <div class="authPanel glass">
        <header><a href="#home" aria-label="بازگشت به سایت"><img src="${esc(logo)}" alt="${esc(original.name[0])}"></a>
          <span dir="ltr">PRIVATE STUDIO</span></header>
        <h1>ورود به مدیریت</h1>
        <p>برای ویرایش سایت ${esc(original.name[0])} وارد شو.</p>
        <form id="studioLogin" method="post" autocomplete="on">
          <div class="activate">
            <label for="studioFile" id="filePrompt">${ico('archive',16)}<span>انتخاب فایل فعال‌سازی</span></label>
            <input id="studioFile" type="file" accept=".json,application/json" aria-describedby="fileNote">
            <small id="fileNote">بار اول در این مرورگر، فایل خصوصی پنل را انتخاب کن. برای تنظیم جداگانهٔ گرین کاور، نسخهٔ ۶ را انتخاب کن.</small>
          </div>
          <label for="studioUser">نام کاربری</label>
          <input id="studioUser" type="text" name="username" dir="ltr" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="100" required>
          <label for="studioPassword">رمز عبور</label>
          <div class="passwordBox"><input id="studioPassword" dir="ltr" type="password" name="password" required autocomplete="current-password" maxlength="512">
            <button type="button" class="viewPass" aria-label="نمایش رمز عبور" aria-pressed="false">${ico('eye',19)}</button>
          </div>
          <div id="authAlert" role="alert"></div>
          <button type="submit" class="loginSubmit">ورود به پنل</button>
        </form>
        <a class="exitAuth" href="#home">${ico('house',16)}بازگشت به سایت</a>
      </div>
    </section>`;
    scrollTo({top:0,behavior:'instant'});
    const form=$('#studioLogin'),user=$('#studioUser'),pass=$('#studioPassword'),view=$('.viewPass'),
          message=$('#authAlert'),submit=$('.loginSubmit');
    const picker=$('#studioFile'),note=$('#fileNote'),prompt=$('#filePrompt span');
    let cached=null;
    try{for(const key of keys){cached=packageData(localStorage.getItem(key)||'');if(cached)break}}catch{}
    if(cached){
      $('.activate').classList.add('known');prompt.textContent='تغییر فایل فعال‌سازی';note.textContent='فایل پنل روی این دستگاه آماده است.';
    }
    picker.onchange=()=>{
      if(!picker.files[0])return;
      message.textContent='';note.textContent='فایل انتخاب‌شده فقط در همین مرورگر خوانده می‌شود.';
      prompt.textContent=picker.files[0].name;
    };
    function showPass(show){
      pass.type=show?'text':'password';
      view.setAttribute('aria-pressed',String(show));view.setAttribute('aria-label',show?'پنهان کردن رمز عبور':'نمایش رمز عبور');
      view.innerHTML=ico(show?'eye-off':'eye',19);
    }
    view.onclick=()=>showPass(pass.type==='password');
    form.onsubmit=async ev=>{
      ev.preventDefault();if(submit.disabled)return;
      if(!window.isSecureContext||!crypto.subtle){message.textContent='صفحه را با اتصال امن HTTPS باز کن.';return}
      submit.disabled=true;submit.textContent='در حال بررسی…';message.textContent='';
      let invalid=false;
      try{
        const file=picker.files[0];
        const box=file?(file.size<1048576?packageData(await file.text()):null):cached;
        if(!box){
          message.textContent=file?'فایل فعال‌سازی معتبر نیست. فایل JSON پنل را انتخاب کن.':'فایل فعال‌سازی پنل را انتخاب کن.';
          picker.focus();return
        }
        if(!form.isConnected)return;
        invalid=true;
        const payload=await unlock(box,user.value,pass.value);
        invalid=false;
        const build=await verifiedBuild(payload);
        if(!build){message.textContent='برای این نسخه، فایل Montaj-Ara-Studio-v6.json را انتخاب کن.';return}
        if(!form.isConnected||!wantsStudio())return;
        if(file){
          try{localStorage.setItem(activationName,JSON.stringify(box))}
          catch{toast('برای ورود بعدی، فایل فعال‌سازی را دوباره انتخاب کن.')}
        }
        pass.value='';showPass(false);
        const vaultKey=await crypto.subtle.importKey('raw',bytes(payload.draftKey),'AES-GCM',false,['encrypt','decrypt']);
        if(!window.fflate)await load('assets/zip.js');
        const src=URL.createObjectURL(new Blob([connectGrain(payload.code,build)],{type:'text/javascript'}));
        try{
          const editor=await import(src);
          if(!form.isConnected||!wantsStudio())return;
          const style=document.createElement('style');style.textContent=payload.style;document.head.append(style);
          const studio=editor.default(vaultKey,lock,grainUI);privateRoute=studio.route;detach=studio.detach;
          active=true;
          refreshDeadline();
          for(const event of ['pointerdown','keydown','input','wheel','touchstart'])
            addEventListener(event,refreshDeadline,{passive:true,capture:true});
          document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()>=deadline)lock()});
          addEventListener('pagehide',()=>{if(active){app.replaceChildren();modal.replaceChildren()}});
          addEventListener('pageshow',ev=>{if(ev.persisted&&active)lock()});
          await privateRoute();
        }finally{URL.revokeObjectURL(src)}
      }catch{
        if(active){lock();return}
        message.textContent=invalid?'نام کاربری یا رمز عبور درست نیست.':'فایل پنل بارگذاری نشد. صفحه را تازه کن و دوباره وارد شو.';
        pass.value='';showPass(false);pass.focus();
      }finally{submit.disabled=false;submit.textContent='ورود به پنل'}
    };
  }
  function navigate(){
    if(privateRoute)return privateRoute();
    if(wantsStudio())return login();
    if(modal.open)modal.close();
    if(!$('.mast')){
      data=original;preview=false;
      lang=(enabled('lang')?get(storageKey+'lang',data.language):data.language)==='en'?1:0;
      filter='all';query='';savedOnly=false;expanded=false;render();
      if(['#home','#collaborations','#notes','#work','#about','#services','#color','#shop','#faq','#contact'].includes(location.hash))
        document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
    }
    if(location.hash.startsWith('#p/')&&enabled('work')){
      const project=data.projects.find(p=>p.id===location.hash.slice(3));
      if(project&&enabled('lightbox')&&!web(project.external))watch(project);
      else if(project)$('#work')?.scrollIntoView({behavior:'instant'});
    }
  }
  addEventListener('hashchange',navigate);navigate();
})();
