'use strict';
const toggleField=(k,label,d=draft)=>checkField('on_'+k,label,enabled(k,d));
function switchGroup(entries){return '<div class="switchGroup">'+Object.entries(entries).map(([k,label])=>toggleField(k,label)).join('')+'</div>'}
function linkRow(k,label,placeholder){
  return `<div class="linkRow">${toggleField(k,label)}${input('to_'+k,'لینک دلخواه',draft['to_'+k]||'',{ltr:true,max:1700,hint:placeholder})}</div>`
}
function networkSettings(){
 const d=draft;
 return box('فرم تماس و سفارش',input('email','ایمیل دریافت درخواست‌ها',d.email,{type:'email',ltr:true})+
    toggleField('endpoint','ارسال مستقیم از طریق Formspree')+
    input('formId','شناسه عمومی فرم Formspree',d.formId||'',{ltr:true,hint:'Form ID'})+
    '<p class="help">فقط شناسه‌ی عمومی بعد از ‎/f/ را وارد کن. در حالت فعال، فرم تماس و درخواست سفارش به این مقصد ارسال می‌شن. در حالت غیرفعال، برنامه‌ی ایمیل بازدیدکننده باز می‌شه.</p>')+
    box('شبکه‌های اجتماعی',toggleField('social','نمایش ردیف آیکون‌ها')+
    '<p class="help">لینک کامل HTTPS را وارد کن. برای تلگرام، اینستاگرام و یوتیوب می‌تونی آیدی را هم با @ وارد کنی. آیکون‌های بدون لینک فقط در نسخه‌ی نمایشی دیده می‌شن.</p>'+
    Object.keys(networkLabels).map(k=>`<div class="linkRow">${checkField('on_'+k,glyph(k)+networkLabels[k],enabled(k,d))}
      ${input(k,'لینک '+networkLabels[k],d[k]||'',{ltr:true,hint:k==='telegram'?'https://t.me/username':'https://…',max:1700})}</div>`).join('')+
    input('customName','عنوان لینک دلخواه',d.customName||'',{max:35}))
}
function effectsPanel(){
 const d=draft;
 const slider=(k,name,min,max,unit)=>`<label class="sliderLabel">${name}<output dir="ltr">${Number(d[k])}${unit}</output><input dir="ltr" type="range" aria-label="${name}" data-field="${k}" min="${min}" max="${max}" step="1" value="${Number(d[k])}" data-unit="${unit}"></label>`;
 return box('بافت متحرک فیلم',toggleField('grain','نویز تلویزیونی')+
    slider('grainStrength','شدت دانه‌ها',1,12,'%')+slider('grainRate','سرعت تغییر بافت',4,20,' fps')+
    '<p class="help">بافت روی صفحه اصلی دیده می‌شه. موقع تماشای شوریل و باز کردن گالری، تصویر ویدیو بدون نویز باقی می‌مونه.</p>')+
  box('ویدیوی پس‌زمینه',toggleField('background','پخش خودکار و بی‌صدا')+uploadField(d,'background','کلیپ تکرارشونده · MP4 یا WebM','video')+
    '<p class="help">یک ویدیوی کوتاه یا لینک مستقیم انتخاب کن. عکس اصلی هنگام بارگذاری یا غیرفعال بودن پخش، جایگزین ویدیو می‌شه.</p>')+
  box('جزئیات بصری',switchGroup({rules:'خطوط ظریف',transitions:'حرکت نرم بخش‌ها',tilt:'چرخش سه‌بعدی با ماوس',lightbox:'پخش عکس و فیلم در لایت‌باکس'}))
}
const navTitles={home:'خانه',work:'نمونه‌کارها',about:'درباره من',services:'خدمات',shop:'فروشگاه',faq:'سوالات متداول'};
function displayPanel(){
 return box('اجزای صفحه',switchGroup({intro:'متن معرفی',available:'وضعیت همکاری',lang:'تغییر زبان',social:'ردیف شبکه‌های اجتماعی',city:'محل فعالیت',email:'دکمه کپی ایمیل',work:'نمونه‌کارها',filters:'فیلتر دسته‌ها',search:'جست‌وجو',saved:'ذخیره پروژه‌ها',about:'درباره من',experience:'سوابق کاری',services:'خدمات',grade:'مقایسه رنگ',shop:'فروشگاه',cart:'سبد و ثبت سفارش',faq:'سؤالات متداول',footer:'بخش تماس پایانی'})+
   '<p class="help">این کلیدها فقط نمایش را تغییر می‌دن. برای حذف یک پروژه یا محصول از فایل انتشار، آن را از فهرست مربوطه مخفی کن.</p>')+
 box('دکمه‌ها و مقصدها','<p class="help">وقتی فیلد خالی باشه، دکمه عملکرد اصلی خودش رو داره. با وارد کردن لینک https یا نشانی داخلی مثل ‎#work مقصد رو عوض کن.</p>'+
   linkRow('contact','تماس و شروع همکاری','فرم تماس')+linkRow('cv','رزومه','دانلود PDF')+linkRow('reel','شوریل','پخش ویدیو')+linkRow('cart','دکمه سبد','سبد داخلی')+
   input('homeUrl','لینک لوگو',draft.homeUrl||'',{ltr:true,hint:'#home',max:1700}))+
 box('منوی سایت',Object.keys(navTitles).map(k=>linkRow('nav_'+k,navTitles[k],'#'+k)).join(''))+
 box('صفحه پیدا نشد',toggleField('lost','صفحه سفارشی ۴۰۴')+pair(draft,'lostTitle','پیام ۴۰۴')+
   input('lostUrl','نشانی دکمه بازگشت به خانه',draft.lostUrl||'',{ltr:true,hint:'https://username.github.io/project/',max:1700})+
   '<p class="help">پیشنهاد می‌شه نشانی کامل سایت رو وارد کنی. تغییر صفحه ۴۰۴ همراه خروجی کامل منتشر می‌شه.</p>')
}
function productOptions(){
 const d=draft;
 return box('تنظیمات سفارش',switchGroup({shop:'نمایش فروشگاه',cart:'سبد خرید و سفارش'})+
  pair(d,'shopTitle','عنوان فروشگاه')+
  `<label>واحد قیمت<select data-field="currency">${Object.entries({IRT:'تومان',IRR:'ریال',USD:'دلار',EUR:'یورو',GBP:'پوند',TRY:'لیر ترکیه',AED:'درهم'}).map(([k,t])=>'<option value="'+k+'" '+(d.currency===k?'selected':'')+'>'+t+'</option>').join('')}</select></label>`+
  toggleField('shopify','پرداخت در فروشگاه Shopify')+
  input('shopDomain','دامنه فروشگاه',d.shopDomain||'',{ltr:true,hint:'yourname.myshopify.com'})+
  '<p class="help">در حالت نمایشی، فقط فایل سفارش آزمایشی می‌سازی. برای پرداخت زنده، حالت نمونه را در «ظاهر و شوریل» خاموش کن، دامنه و شناسه هر واریانت را ثبت کن. در غیر این صورت، سفارش از طریق فرم یا برنامه ایمیل پیگیری می‌شه. روی GitHub Pages فروشگاه تجاری راه‌اندازی نکن.</p>')
}
function productEditor(p){
 return box('ویرایش محصول',pair(p,'name','نام محصول')+pair(p,'desc','توضیحات',3,500)+
 '<div class="fields">'+input('price','قیمت · صفر برای دانلود رایگان',p.price,{ltr:true,max:14})+
 input('format','نوع یا فرمت',p.format,{ltr:true,max:32,hint:'LUT / CUBE'})+'</div>'+
 uploadField(p,'cover','تصویر محصول')+uploadField(p,'file','فایل ZIP عمومی برای محصول رایگان','zip')+
 '<p class="help">فقط فایل‌های رایگان را به سایت اضافه کن. تحویل محصول پولی باید در فروشگاه جدا انجام بشه.</p>'+
 input('external','لینک اختصاصی محصول · اختیاری',p.external,{ltr:true,max:1700,hint:'https://…'})+
 input('variant','شناسه واریانت در Shopify · اختیاری',p.variant,{ltr:true,max:22})+
 checkField('hidden','مخفی از سایت و بسته‌ی انتشار',p.hidden)+
 '<div class="editDone">'+adm('done','بازگشت به فهرست','check','pill primary')+'</div>',adm('done','فهرست','list-video'))
}
function upgradeDraft(d){
 const updated={...duplicate(original),...d};
 if(d.products===undefined&&!d.demo){updated.products=[];updated.on_shop=false}
 if(d.background===undefined&&(!d.demo||d.cover!=='assets/orbit.webp')){updated.background='';updated.on_background=false}
 return updated
}
function checkOptions(d){
 if(d.homeUrl&&!targetHref(d.homeUrl)||d.lostUrl&&!web(d.lostUrl))return 'لینک لوگو یا صفحه ۴۰۴ را بررسی کن.';
 if(Object.entries(d).some(([k,v])=>k.startsWith('to_')&&v&&!targetHref(v)))return 'مقصد دکمه‌ها و منو باید لینک https یا مسیر # باشد.';
 if(!fileOk(d.background,'video')||reelUrl(d.background))return 'برای پس‌زمینه از فایل یا لینک مستقیم ویدیو استفاده کن.';
 if(enabled('endpoint',d)&&!/^[a-zA-Z0-9_-]{4,60}$/.test(d.formId))return 'شناسه عمومی Formspree رو وارد کن یا ارسال مستقیم را غیرفعال کن.';
 if(enabled('shopify',d)&&!/^([a-z0-9-]+\.)+myshopify\.com$/i.test(d.shopDomain))return 'دامنه معتبر Shopify را بدون https وارد کن.';
 if(!validPair(d.shopTitle)||!validPair(d.lostTitle))return 'عنوان فروشگاه یا پیام ۴۰۴ را بررسی کن.';
 for(const p of d.projects)if(p.external&&!web(p.external))return 'نشانی ویژه پروژه را با https وارد کن.';
 for(const p of d.products){
   if(!/^\d{1,11}(\.\d{1,2})?$/.test(p.price))return 'قیمت را به عدد مثبت یا صفر وارد کن.';
   if(!p.cover||!fileOk(p.cover,'image')||(p.external&&!web(p.external)))return 'کاور و لینک محصول را بررسی کن.';
   if(+p.price===0&&(!p.file||!fileOk(p.file,'zip')))return 'برای محصول رایگان لینک دانلود یا فایل ZIP انتخاب کن.';
   if(enabled('shopify',d)&&+p.price>0&&!/^[1-9][0-9]{4,21}$/.test(p.variant))return 'شناسه واریانت محصول پولی را وارد کن.';
 }
 return ''
}
function handleExtraField(el){
 const k=el.dataset.field;
 if(el.type==='range'){const n=Number(el.value);el.parentNode.querySelector('output').textContent=n+el.dataset.unit;draft[k]=n}
 if(k==='price'){currentObject().price=el.value.replace(/[۰-۹٠-٩]/g,a=>String(a.charCodeAt(0)%16)).replace(/[,٬]/g,'').replace('٫','.')}
 if(['telegram','instagram','youtube'].includes(k)){
   const s=el.value.trim();
   const root={telegram:'https://t.me/',instagram:'https://www.instagram.com/',youtube:'https://www.youtube.com/@'}[k];
   draft[k]=/^@[\w.-]+$/.test(s)?root+s.slice(1):s
 }
}
function personalize404(html,d){
 const doc=new DOMParser().parseFromString(html,'text/html');
 doc.getElementById('fa404').textContent=d.lostTitle[0]||d.lostTitle[1];
 doc.getElementById('en404').textContent=d.lostTitle[1]||d.lostTitle[0];
 doc.getElementById('back404').dataset.home=web(d.lostUrl);
 doc.documentElement.lang=d.language;doc.documentElement.dir=d.language==='fa'?'rtl':'ltr';
 doc.documentElement.style.setProperty('--accent',d.accent);
 doc.body.classList.toggle('noGrain',!enabled('grain',d));
 doc.body.dataset.grain=String(d.grainStrength);
 doc.body.dataset.rate=String(d.grainRate);
 return '<!doctype html>\n'+doc.documentElement.outerHTML
}
