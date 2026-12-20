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
  async function verified(payload){
    const digest=await crypto.subtle.digest('SHA-256',encode(payload.code+'\n'+payload.style));
    const value=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    return value===releaseDigest||value===versionFive||value===previousDigest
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
        if(!await verified(payload)){message.textContent='برای این نسخه، فایل Montaj-Ara-Studio-v6.json را انتخاب کن.';return}
        if(!form.isConnected||!wantsStudio())return;
        if(file){
          try{localStorage.setItem(activationName,JSON.stringify(box))}
          catch{toast('برای ورود بعدی، فایل فعال‌سازی را دوباره انتخاب کن.')}
        }
        pass.value='';showPass(false);
        const vaultKey=await crypto.subtle.importKey('raw',bytes(payload.draftKey),'AES-GCM',false,['encrypt','decrypt']);
        if(!window.fflate)await load('assets/zip.js');
        const src=URL.createObjectURL(new Blob([payload.code],{type:'text/javascript'}));
        try{
          const editor=await import(src);
          if(!form.isConnected||!wantsStudio())return;
          const style=document.createElement('style');style.textContent=payload.style;document.head.append(style);
          const studio=editor.default(vaultKey,lock);privateRoute=studio.route;detach=studio.detach;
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
