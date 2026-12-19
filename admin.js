'use strict';
// The editor only writes to browser storage. Publishing requires repository access.
const sections={
  overview:['پیشخوان','layout-dashboard'],profile:['پروفایل و رزومه','user-round'],
  display:['نمایش و لینک‌ها','panel-top'],effects:['حرکت و افکت‌ها','sliders-horizontal'],
  products:['محصولات و سفارش','shopping-bag'],
  projects:['نمونه‌کارها','clapperboard'],experience:['سوابق کاری','briefcase-business'],
  services:['خدمات','layers-3'],faq:['سوالات متداول','circle-help'],brand:['ظاهر و شوریل','palette'],
  contact:['راه‌های ارتباط','send'],publish:['خروجی و پشتیبان','archive']
};
const listSections=['projects','experience','services','faq','products'];
let draft,files={},db,dirty=false,section='overview',editIndex=-1,persistedAt=0,saveVersion=0;
let adminMode=false,loadingDraft=null,routeSeq=0;
const duplicate=o=>JSON.parse(JSON.stringify(o));
function published(d){
  const projects=d.projects.filter(p=>!p.hidden);
  const grade=projects.some(p=>p.id===d.grade)?d.grade:'';
  const products=d.products.filter(p=>!p.hidden).map(p=>({...p,file:+p.price>0?'':p.file}));
  return {...d,products,projects,grade,raw:grade?d.raw:''}
}
const mediaPaths=d=>[d.background,...d.products.flatMap(p=>[p.cover,p.file]),d.raw,d.logo,d.reel,d.portrait,d.cover,d.cv,...d.projects.flatMap(p=>[p.cover,p.video])].filter(safePath);
const usedFiles=d=>Object.fromEntries([...new Set(mediaPaths(d))].filter(k=>files[k]).map(k=>[k,files[k]]));
const bindFiles=()=>{for(const v of localFiles.values())URL.revokeObjectURL(v);localFiles.clear();for(const [k,file] of Object.entries(files))localFiles.set(k,URL.createObjectURL(file))};
async function loadDraft(){
  if(draft)return;
  if(!loadingDraft)loadingDraft=(async()=>{
    try{
      db=await new Promise((ok,no)=>{const req=indexedDB.open('editor-portfolio-1',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('drafts');req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)});
      const old=await new Promise((ok,no)=>{const r=db.transaction('drafts').objectStore('drafts').get(storageKey);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
      if(old){draft=upgradeDraft(old.draft);files=old.files||{};persistedAt=old.at;bindFiles()}
    }catch{db=null}
    draft??=duplicate(original);
  })();
  return loadingDraft
}
function markDirty(){dirty=true;saveVersion++;statusLine()}
function statusLine(){const el=$('#draftStatus');if(!el)return;
  el.textContent=dirty?'تغییرات ذخیره‌نشده':!db?'ذخیره محلی در دسترس نیست':persistedAt?'ذخیره شده در این مرورگر · '+new Date(persistedAt).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'}):'نسخه فعلی سایت';
  el.classList.toggle('changed',dirty||!db)}
async function saveDraft(){
  const n=saveVersion,at=Date.now();
  if(!db){toast('مرورگر اجازه ذخیره نداد. فایل پشتیبان بگیر.');return false}
  try{
    await new Promise((ok,no)=>{const t=db.transaction('drafts','readwrite');t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error);
      t.objectStore('drafts').put({draft,files:usedFiles(draft),at},storageKey)});
    if(n===saveVersion){dirty=false;persistedAt=at;statusLine();toast('پیش‌نویس در این مرورگر ذخیره شد')}
    return true
  }catch{toast('ذخیره انجام نشد. فضای مرورگر را بررسی کن یا پشتیبان بگیر.');return false}
}
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
const adm=(op,label,icon='',cls='pill glass',params='')=>`<button type="button" data-op="${op}" class="${cls}" ${params}>${icon?ico(icon,18):''}${esc(label)}</button>`;
const mini=(op,icon,label,i)=>adm(op,'',icon,'icon','title="'+label+'" aria-label="'+label+'" data-index="'+i+'"');
const tabBtn=(k,title,icon,cls='pill glass')=>adm('tab',title,icon,cls,'data-section="'+k+'"');
const checkField=(key,label,yes)=>`<label class="check"><input type="checkbox" data-field="${key}" ${yes?'checked':''}>${label}</label>`;
function input(key,label,value,options={}){
  const {ltr=false,area=false,type='text',max=300,hint=''}=options;
  const attr=`data-field="${key}" maxlength="${max}" ${ltr?'dir="ltr"':''} placeholder="${esc(hint)}"`;
  return `<label>${esc(label)}${area?`<textarea ${attr} rows="${area}">${esc(value)}</textarea>`:`<input type="${type}" ${attr} value="${esc(value)}">`}</label>`
}
function pair(obj,key,label,area=0,max=170){return `<div class="fields">${input(key+'.0',label,obj[key][0],{area,max})}${input(key+'.1',label+' · انگلیسی',obj[key][1],{ltr:true,area,max})}</div>`}
const fileTypes={image:'.webp,.png,.jpeg,.jpg,.avif',video:'.mp4,.webm',pdf:'.pdf',zip:'.zip'};
function uploadField(obj,k,label,type='image'){
  const path=obj[k]||'';
  return `<div class="fileRow">
    ${type==='image'&&asset(path)?`<img class="thumb" src="${esc(asset(path))}" alt="">`:`<div class="thumb">${ico(type==='pdf'?'file-text':type,25)}</div>`}
    ${input(k,label,path,{ltr:true,max:1800,hint:'https://…'})}
    <label class="pick pill glass">${ico('upload',16)}انتخاب فایل<input type="file" data-file="${k}" accept="${fileTypes[type]}" data-type="${type}"></label>
  </div>`
}
function drawAdmin(){
  stopFilm();document.body.className='admin';document.documentElement.lang='fa';document.documentElement.dir='rtl';
  document.title='مدیریت پورتفولیو | '+draft.name[0];
  document.documentElement.style.setProperty('--hot',draft.accent);
  app.innerHTML=`<div class="studio">
    <aside class="side glass">
      <div class="identity"><img src="${esc(asset(draft.logo)||'assets/logo.svg')}" alt=""><div><b>پنل مدیریت</b><small>${esc(draft.name[0])}</small></div></div>
      <nav>${Object.entries(sections).map(([k,[label,icon]])=>tabBtn(k,label,icon,k===section?'selected':'')).join('')}</nav>
      <a href="#home" class="return">${ico('house',19)}بازگشت به سایت</a>
    </aside>
    <div class="desk">
      <div class="topbar line"><div><h1>${sections[section][0]}</h1><span id="draftStatus"></span></div>
        <div class="group">${adm('preview','پیش‌نمایش','eye')}${adm('save','ذخیره پیش‌نویس','save','pill primary')}</div>
      </div>
      <div id="pane">${renderPane()}</div>
      <p class="help adminnote">${ico('info',18)}این ویرایشگر محلی است. فقط با بارگذاری فایل‌های خروجی در مخزن خودت، تغییرات برای دیگران منتشر می‌شه.</p>
    </div>
  </div>`;
  statusLine();$('.side .selected')?.scrollIntoView({behavior:'instant',inline:'nearest',block:'nearest'})
}
const box=(title,inside,extra='')=>`<section class="box glass"><div class="line"><h2>${title}</h2>${extra}</div>${inside}</section>`;
function renderPane(){
  const d=draft, live=published(d).projects.length;
  if(section==='overview')return `
    <section class="welcome">
      <img src="${esc(asset(d.cover))}" alt="">
      <div><span>پورتفولیوی ${esc(d.name[0])}</span><h2>${esc(d.role[0])}</h2>
      ${tabBtn('profile','ویرایش پروفایل','pencil')}</div>
    </section>
    <div class="summary">${[['پروژه قابل نمایش',live,'film','projects'],['پروژه مخفی',d.projects.length-live,'eye-off','projects'],['خدمات',d.services.length,'layers-3','services']].map(([t,n,i,k])=>`<button data-op="tab" data-section="${k}" class="glass stat">${ico(i,24)}<b>${n.toLocaleString('fa-IR')}</b>${t}</button>`).join('')}</div>
    ${box('پروژه‌های اول گالری',d.projects.slice(0,3).map((p,i)=>item(p,i,true)).join('')||'<p class="help">با افزودن اولین پروژه شروع کن.</p>',tabBtn('projects','مدیریت همه','clapperboard'))}
    ${box('آماده انتشار؟','<p class="help">اطلاعات، فایل‌های نمونه و آدرس ایمیل را عوض کن. بعد از بررسی پیش‌نمایش، خروجی سایت را برای GitHub Pages بگیر.</p>',tabBtn('publish','گرفتن خروجی','archive','pill primary'))}`;
  if(section==='profile')return box('مشخصات فردی',pair(d,'name','نام و نام خانوادگی',0,55)+pair(d,'role','عنوان شغلی',0,90)+pair(d,'intro','معرفی کوتاه',2,210)+pair(d,'bio','درباره من',6,1400)+pair(d,'city','محل فعالیت')+input('tools','نرم‌افزارها با جداکننده ویرگول',d.tools,{ltr:true})+checkField('available','آماده همکاری هستم',d.available))+
    box('تصویر و رزومه',uploadField(d,'portrait','تصویر درباره من')+uploadField(d,'cv','فایل رزومه · اختیاری','pdf')+'<p class="help">اگر فیلد رزومه خالی باشه، سایت با مشخصات فعلی یک رزومه PDF به زبان انتخابی می‌سازه.</p>');
  if(section==='contact')return networkSettings();
  if(section==='display')return displayPanel();
  if(section==='effects')return effectsPanel();
  if(section==='brand')return box('رسانه‌های صفحه اصلی',uploadField(d,'cover','تصویر اصلی · ترجیحاً عریض')+uploadField(d,'reel','ویدیوی شوریل','video')+uploadField(d,'logo','لوگوی شخصی · اختیاری')+
    '<p class="help">کاور عریض با سوژه در سمت چپ بهترین نتیجه رو می‌ده. برای تایم‌لاین از فایل MP4 یا WebM استفاده کن. لینک YouTube و Vimeo در پخش‌کننده جداگانه باز می‌شه. لوگوی خالی، نشان AR را نمایش می‌ده.</p>')+
    box('مقایسه رنگ',`<label>پروژه برای مقایسه<select data-field="grade"><option value="">غیرفعال</option>${d.projects.map(p=>'<option value="'+p.id+'" '+(p.id===d.grade?'selected':'')+'>'+esc(p.name[0]||p.name[1])+'</option>').join('')}</select></label>
    ${uploadField(d,'raw','تصویر قبل از اصلاح رنگ')}
    <p class="help">برای نتیجه نهایی از کاور پروژه استفاده می‌شه. فریم خام با همان کادر را انتخاب کن. اگر فریم خام وارد نکنی، فقط در حالت نمونه تصویر قبل شبیه‌سازی می‌شه. پروژه مخفی نمایش داده نمی‌شه.</p>`)+
    box('تنظیمات سایت',`<div class="fields">${input('accent','رنگ اصلی',d.accent,{type:'color'})}<label>زبان پیش‌فرض<select data-field="language"><option value="fa">فارسی</option><option value="en" ${d.language==='en'?'selected':''}>English</option></select></label></div>
    ${checkField('showAdmin','نمایش لینک مدیریت در پایین سایت (ورود مستقیم با ‎#admin در هر حال ممکن است)',d.showAdmin!==false)}
    ${checkField('demo','نمایش برچسب نمونه در سایت و رزومه',d.demo)}
    <p class="help">پس از جایگزینی مشخصات و پروژه‌های فرضی، برچسب نمونه را غیرفعال کن.</p>`);
  if(section==='publish')return exportPanel();
  if(listSections.includes(section)){
    if(editIndex!==-1)return editPanel();
    return box(sections[section][0],`<p class="help">ترتیب این فهرست، ترتیب نمایش در سایت است. ${section==='projects'?'پروژه‌های مخفی از خروجی انتشار حذف می‌شن.':''}</p>`+
      (d[section].map((o,i)=>item(o,i)).join('')||'<p class="help">موردی ثبت نشده.</p>'),adm('add','افزودن','plus','pill primary'))+(section==='products'?productOptions():'')
  }
}
function item(o,i,compact=false){
  const product=section==='products',project=compact||section==='projects'||product,vis=o.hidden?'مخفی':'قابل نمایش';
  return `<div class="record">
    ${project?`<img class="thumb" alt="" src="${esc(asset(o.cover))}">`:''}
    <div class="recTitle"><b>${esc(o.name[0]||o.name[1]||'بدون عنوان')}</b>
    <small>${product?esc(o.format)+' · '+money(o.price,draft)+' · '+vis:project?esc(cats[o.cat]?.[0])+' · '+esc(o.year)+' · '+vis:esc(o.desc[0])}</small></div>
    <div class="group">
      ${compact?'':(i>0?mini('up','chevron-up','بالاتر',i):'')+(i<draft[section].length-1?mini('down','chevron-down','پایین‌تر',i):'')+(project?mini('hide',o.hidden?'eye-off':'eye',o.hidden?'نمایش':'مخفی کردن',i):'')}
      ${mini('edit','pencil','ویرایش',i)}
      ${compact?'':mini('remove','trash-2','حذف',i)}
    </div>
  </div>`
}
function editPanel(){
  const o=draft[section][editIndex];
  if(section==='products')return productEditor(o);
  const project=section==='projects';
  return box('ویرایش '+sections[section][0],pair(o,'name',section==='faq'?'پرسش':'عنوان')+pair(o,'desc',section==='faq'?'پاسخ':'توضیحات',4,1200)+(section==='experience'?pair(o,'date','بازه زمانی'):'')+
   (project?`<div class="fields"><label>دسته‌بندی<select data-field="cat">${Object.keys(cats).filter(k=>k!=='all').map(k=>`<option value="${k}" ${o.cat===k?'selected':''}>${cats[k][0]}</option>`).join('')}</select></label>
     ${input('year','سال',o.year,{ltr:true,max:10})}${input('tools','ابزارها',o.tools,{ltr:true})}${input('duration','مدت ویدیو',o.duration,{ltr:true,hint:'01:24',max:8})}</div>
     ${uploadField(o,'cover','تصویر کاور')}${uploadField(o,'video','لینک یا فایل ویدیو','video')}
     <p class="help">فایل MP4 یا WebM، لینک مستقیم https، یوتیوب و ویمئو پشتیبانی می‌شن. اگر فیلد ویدیو خالی باشه فقط عکس نمایش داده می‌شه.</p>
     ${input('external','باز کردن لینک دلخواه به‌جای پخش‌کننده · اختیاری',o.external||'',{ltr:true,max:1700,hint:'https://…'})}
     ${checkField('hidden','در سایت نمایش داده نشود',o.hidden)}`:'')+
     '<div class="editDone">'+adm('done','تأیید و بازگشت به فهرست','check','pill primary')+'</div>',adm('done','فهرست','list-video'))
}
function exportPanel(){return box('انتشار در GitHub Pages',`
  <p class="help">خروجی کامل شامل صفحه، کد، فونت‌ها، اطلاعات و رسانه‌های قابل نمایش است. نشانی‌های اینترنتی به همان شکل باقی می‌مونن.</p>
  ${draft.demo||draft.email.endsWith('@example.com')?'<div class="warning">نسخه‌ی نمایشی یا ایمیل نمونه هنوز فعاله. قبل از انتشار عمومی بررسی کن.</div>':''}
  ${enabled('shop',draft)&&draft.products.some(p=>+p.price>0&&!p.hidden)?'<p class="help">برای پورتفولیو روی GitHub Pages می‌تونی «فروشگاه» را خاموش کنی. برای فروش تجاری از میزبان مناسب و فروشگاه متصل استفاده کن.</p>':''}
  <div class="exportRow">${adm('export','دانلود سایت (ZIP)','download','pill primary')}${adm('content','فقط فایل محتوا','file-text')}</div>
  <div id="progress" role="status"></div>
  <ol><li>ZIP را از حالت فشرده خارج کن.</li><li>محتویاتش رو در ریشه‌ی شاخه‌ی <bdi>main</bdi> یک مخزن عمومی قرار بده. فایل <bdi>index.html</bdi> باید در ریشه باشه.</li><li>در <bdi>Settings → Pages</bdi> گزینه‌ی <bdi>Deploy from a branch</bdi> و بعد <bdi>main / (root)</bdi> را انتخاب و ذخیره کن.</li></ol>
  <p class="help">اگر فقط متن و لینک‌ها رو تغییر دادی، جایگزینی <bdi>content.js</bdi> در مخزن کافیه. برای فایل‌های تازه، خروجی کامل را بگیر. فایل‌هایی که قبلاً روی گیت‌هاب گذاشتی باید جداگانه از مخزن حذف بشن.</p>
  ${location.protocol==='file:'?'<label>برای ساخت ZIP در حالت آفلاین، ابتدا فایل ZIP اصلی سایت را انتخاب کن.<input type="file" id="baseZip" accept=".zip"></label>':''}
  <a class="docs" href="https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site" target="_blank" rel="noreferrer">راهنمای رسمی GitHub Pages</a>
  `)+box('پشتیبان شخصی',`
  <p class="help">پشتیبان شامل اطلاعات و فایل‌های اضافه‌شده در این مرورگر، از جمله پروژه‌های مخفی است. نسخه اصلی سایت را هم نگه دار و پشتیبان را داخل مخزن عمومی نگذار.</p>
  <div class="exportRow">${adm('backup','دریافت پشتیبان','archive')}<label class="pick pill glass">${ico('upload',17)}بازیابی پشتیبان<input type="file" id="restore" accept=".json"></label></div>`)+
  box('بازنشانی','<p class="help">اطلاعات نسخه فعلی سایت جایگزین پیش‌نویس محلی می‌شه. تا وقتی ذخیره نکنی، نسخه ذخیره‌شده در مرورگر تغییری نمی‌کنه.</p>',adm('resetDraft','بازنشانی','list-restart'))}
const currentObject=()=>editIndex<0?draft:draft[section][editIndex];
function editField(el){
  const [key,idx]=el.dataset.field.split('.'),val=el.type==='checkbox'?el.checked:el.value;
  const o=currentObject();if(idx===undefined)o[key]=val;else o[key][Number(idx)]=val;
  handleExtraField(el);
  if(key==='accent')document.documentElement.style.setProperty('--hot',val);
  markDirty()
}
function changed(redraw=true){markDirty();if(redraw)drawAdmin()}
function goPane(key,i=-1){section=key;editIndex=i;
  history.replaceState(null,'','#admin/'+key);drawAdmin();scrollTo({top:0,behavior:'instant'})}
function newItem(){
  const row={name:['',''],desc:['','']};
  if(section==='projects')Object.assign(row,{id:'v'+Date.now().toString(36),cat:'ad',year:String(new Date().getFullYear()),tools:'',video:'',duration:'',cover:draft.cover,hidden:false});
  if(section==='products')Object.assign(row,{id:'item'+Date.now().toString(36),format:'',price:'0',cover:draft.cover,file:'',variant:'',external:'',hidden:false});
  if(section==='experience')row.date=['',''];
  draft[section].unshift(row);markDirty();goPane(section,0)
}
function fileOk(v,type){if(!v)return true;if(web(v))return true;return safePath(v)&&fileTypes[type].split(',').some(ext=>v.toLowerCase().endsWith(ext))}
function validate(d){
  const problem=checkOptions(d);if(problem)return problem;
  if(!d.name.some(s=>s.trim())||!d.role.some(s=>s.trim()))return 'در پروفایل، نام و عنوان شغلی را وارد کن.';
  if(!email(d.email))return 'نشانی ایمیل را در بخش ارتباط بررسی کن.';
  for(const k of Object.keys(networks))if(d[k]&&!web(d[k]))return 'لینک '+networks[k]+' باید با https شروع بشه.';
  if(!d.cover||!d.portrait||![d.cover,d.portrait,d.logo].every(s=>fileOk(s,'image'))||!fileOk(d.raw,'image')||!fileOk(d.cv,'pdf')||!fileOk(d.reel,'video'))return 'کاور اصلی، تصویر پروفایل، رزومه و شوریل را بررسی کن.';
  for(const s of listSections){
    for(const [i,o] of d[s].entries()){
      if(!o.name.some(t=>t.trim()))return sections[s][0]+'، مورد '+(i+1)+' عنوان نداره.';
      if(s==='projects'&&(!o.cover||!fileOk(o.cover,'image')||!fileOk(o.video,'video')))return 'کاور یا ویدیوی پروژه '+(i+1)+' را بررسی کن.';
    }
  }
  return ''
}
function checkPublish(){const err=validate(published(draft));if(err)toast(err);return !err}
function contentText(d){return 'window.PORTFOLIO = '+JSON.stringify(d,null,2)+';\n'}
function textFile(content,name){download(new Blob([content],{type:'text/plain;charset=utf-8'}),name)}
function customize(html,d){
  const doc=new DOMParser().parseFromString(html,'text/html'),j=d.language==='en'?1:0;
  const title=(d.name[j]||d.name[1-j])+' | '+(d.role[j]||d.role[1-j]),desc=d.intro[j]||d.intro[1-j];
  doc.documentElement.lang=d.language;doc.documentElement.dir=j?'ltr':'rtl';doc.title=title;
  const base=doc.querySelector('meta[property="og:url"]')?.content;
  const shareImage=base&&d.cover&&!d.cover.startsWith('data:')?new URL(d.cover,base).href:d.cover;
  for(const [key,val] of [['og:title',title],['og:description',desc],['og:image',shareImage]])doc.querySelector('meta[property="'+key+'"]').content=val;
  doc.querySelector('meta[name="description"]').content=desc;doc.querySelector('link[rel="icon"]').setAttribute('href',d.logo||'assets/logo.svg');
  return '<!doctype html>\n'+doc.documentElement.outerHTML
}
async function exportZip(el){
  if(!checkPublish())return;
  const msg=$('#progress'),d=duplicate(published(draft)),uploaded=usedFiles(draft);
  el.disabled=true;
  try{
    const list=['index.html','assets/lost.html','film.js','store.js','settings.js','cinema.css','assets/mono.woff2','style.css','admin.css','admin.js','app.js','icons.js','assets/logo.svg','assets/licenses.txt','assets/zip.js','assets/vazir.woff2','assets/manrope.woff2','README.md',...new Set(mediaPaths(d))];
    let base=null;
    if(location.protocol==='file:'){
      const f=$('#baseZip')?.files[0];if(!f)throw Error('فایل ZIP اصلی سایت را انتخاب کن.');
      base=fflate.unzipSync(new Uint8Array(await f.arrayBuffer()),{filter:entry=>list.includes(entry.name)&&entry.originalSize<150000000})
    }
    const out={'content.js':fflate.strToU8(contentText(d)),'.nojekyll':fflate.strToU8('\n')};
    let n=0;
    const queue=[...list];
    const worker=async()=>{while(queue.length){
      const path=queue.shift();
      msg.textContent='آماده‌سازی فایل '+(++n)+' از '+list.length;
      if(uploaded[path])out[path]=new Uint8Array(await uploaded[path].arrayBuffer());
      else if(base)out[path]=base[path];
      else{
        const r=await fetch(path,{cache:'no-store'});if(!r.ok||(!path.endsWith('.html')&&r.headers.get('content-type')?.includes('text/html'))){
          if(path==='README.md'){out[path]=fflate.strToU8('Portfolio · GitHub Pages · #admin');continue}
          throw Error('فایل پیدا نشد '+path)
        }
        out[path]=new Uint8Array(await r.arrayBuffer())
      }
      if(!out[path]?.length)throw Error('فایل مورد نیاز در دسترس نیست '+path)
    }};
    await Promise.all([worker(),worker(),worker(),worker()]);
    out['index.html']=fflate.strToU8(customize(fflate.strFromU8(out['index.html']),d));
    if(enabled('lost',d))out['404.html']=fflate.strToU8(personalize404(fflate.strFromU8(out['assets/lost.html']),d));
    const zipped=fflate.zipSync(out,{level:0});
    download(new Blob([zipped],{type:'application/zip'}),'Portfolio-GitHub.zip');
    msg.textContent='خروجی آماده شد · '+(zipped.length/1048576).toFixed(1)+' MB';toast('دانلود خروجی سایت شروع شد')
  }catch(err){msg.textContent='ساخت خروجی متوقف شد. '+err.message;toast('خروجی کامل نشد. پیام بخش انتشار رو بررسی کن.')}
  finally{el.disabled=false}
}
function read64(file){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>ok(String(r.result).split(',')[1]);r.readAsDataURL(file)})}
async function backup(el){
  el.disabled=true;
  try{const snap={version:1,draft:duplicate(draft),assets:{}};
    for(const [k,f] of Object.entries(usedFiles(draft)))snap.assets[k]=await read64(f);
    textFile(JSON.stringify(snap),'Portfolio-private-backup.json')
  }catch{toast('پشتیبان ساخته نشد. حجم رسانه‌ها را بررسی کن.')}finally{el.disabled=false}
}
const validPair=a=>Array.isArray(a)&&a.length===2&&a.every(t=>typeof t==='string');
function validData(d){
  if(!d||!['fa','en'].includes(d.language)||!/^#[0-9a-f]{6}$/i.test(d.accent))return false;
  if(!['demo','available'].every(k=>typeof d[k]==='boolean'))return false;
  if(!['name','role','intro','bio','city'].every(k=>validPair(d[k])))return false;
  if(!['tools','email','grade','raw','logo','portrait','cover','cv','reel',...Object.keys(networks)].every(k=>typeof d[k]==='string'))return false;
  if(!listSections.every(k=>Array.isArray(d[k])&&d[k].every(o=>validPair(o.name)&&validPair(o.desc))))return false;
  if(new Set(d.products.map(p=>p.id)).size!==d.products.length||!d.products.every(p=>['id','cover','format','price','file','variant','external'].every(k=>typeof p[k]==='string')&&/^[a-z0-9_-]+$/i.test(p.id)))return false;
  if(!validPair(d.lostTitle)||!validPair(d.shopTitle))return false;
  if(!d.experience.every(o=>validPair(o.date)))return false;
  return d.projects.every(p=>['id','cat','year','tools','cover','video','duration'].every(k=>typeof p[k]==='string')&&/^[\w-]+$/.test(p.id)&&Object.keys(cats).slice(1).includes(p.cat))&&new Set(d.projects.map(x=>x.id)).size===d.projects.length
}
const mime={png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',avif:'image/avif',mp4:'video/mp4',webm:'video/webm',pdf:'application/pdf',zip:'application/zip'};
async function restore(f){
  try{
    const snap=JSON.parse(await f.text());
    snap.draft=upgradeDraft(snap.draft);
    if(snap.version!==1||!validData(snap.draft))throw Error();
    const old={};
    for(const [key,s] of Object.entries(snap.assets)){
      if(!safePath(key)||!mediaPaths(snap.draft).includes(key)||typeof s!=='string')throw Error();
      old[key]=new Blob([Uint8Array.from(atob(s),x=>x.charCodeAt(0))],{type:mime[key.split('.').pop()]})
    }
    if(!confirm('محتوای فایل پشتیبان جایگزین تغییرات فعلی شود؟'))return;
    draft=snap.draft;files=old;bindFiles();changed();toast('پشتیبان بازیابی شد. برای نگهداری، پیش‌نویس را ذخیره کن.')
  }catch{toast('فایل پشتیبان معتبر نیست.')}
}
function upload(el,f){
  const {file:key,type}=el.dataset,ext=f.name.split('.').pop().toLowerCase();
  if(!fileTypes[type].split(',').includes('.'+ext)||!f.size){toast('نوع یا اندازه فایل مناسب نیست.');return}
  if(f.size>24*1024*1024){toast('برای فایل بزرگ‌تر از ۲۴ مگابایت، لینک ویدیو یا نسخه سبک‌تر بگذار.');return}
  const path='assets/media-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
  files[path]=f;localFiles.set(path,URL.createObjectURL(f));
  const obj=currentObject();obj[key]=path;changed();
  if(key==='video'){
    const v=document.createElement('video');v.preload='metadata';
    v.onloadedmetadata=()=>{if(obj.video===path&&Number.isFinite(v.duration)){obj.duration=dur(Math.round(v.duration));if(currentObject()===obj&&$('[data-field=duration]'))$('[data-field=duration]').value=obj.duration;markDirty()}v.removeAttribute('src')};
    v.src=asset(path)
  }
  toast('فایل به پیش‌نویس اضافه شد')
}
app.addEventListener('input',e=>{if(adminMode&&e.target.dataset.field)editField(e.target)});
app.addEventListener('change',e=>{
  const el=e.target,f=el.files?.[0];if(!adminMode||!f)return;
  if(el.id==='restore')restore(f);else if(el.dataset.file)upload(el,f);
});
app.addEventListener('click',e=>{
  const el=e.target.closest('[data-op]');if(!adminMode||!el)return;
  const i=Number(el.dataset.index),op=el.dataset.op,arr=draft[section];
  switch(op){
    case 'tab':goPane(el.dataset.section);break;
    case 'add':newItem();break;
    case 'edit':goPane(section==='overview'?'projects':section,i);break;
    case 'done':goPane(section);break;
    case 'remove':if(confirm('این مورد از پیش‌نویس حذف شود؟')){arr.splice(i,1);changed()}break;
    case 'up':case 'down':{const other=i+(op==='up'?-1:1);[arr[i],arr[other]]=[arr[other],arr[i]];changed();break}
    case 'hide':arr[i].hidden=!arr[i].hidden;changed();break;
    case 'save':saveDraft();break;
    case 'preview':if(checkPublish())location.hash='preview';break;
    case 'export':exportZip(el);break;
    case 'content':if(checkPublish()){
      if(Object.keys(usedFiles(published(draft))).length&&!confirm('این خروجی فقط متن و آدرس‌هاست. فایل‌های جدید را همراه ZIP منتشر کن. ادامه می‌دهی؟'))return;
      textFile(contentText(published(draft)),'content.js')
    }break;
    case 'backup':backup(el);break;
    case 'resetDraft':if(confirm('نسخه فعلی سایت جایگزین پیش‌نویس محلی شود؟')){draft=duplicate(original);files={};bindFiles();changed()}break;
  }
});
async function route(){
  const hash=location.hash,seq=++routeSeq;
  if(modal.open)modal.close();
  const tabName=hash.startsWith('#admin/')?hash.slice(7):'';
  const openPanel=hash==='#admin'||Object.hasOwn(sections,tabName);
  if(openPanel||hash==='#preview'){
    await loadDraft();if(seq!==routeSeq)return;
    adminMode=openPanel;preview=!adminMode;
    if(adminMode){
      lang=0;
      const next=tabName||'overview';
      if(section!==next){editIndex=-1;section=next}
      drawAdmin()
    }
    else{data=published(draft);lang=draft.language==='en'?1:0;filter='all';query='';savedOnly=false;expanded=false;render()}
    scrollTo({top:0,behavior:'instant'});return
  }
  const menuLink=['#home','#work','#about','#services','#color','#shop','#faq','#contact'].includes(hash);
  if(preview&&menuLink&&!adminMode){document.getElementById(hash.slice(1))?.scrollIntoView();return}
  if(adminMode||preview||!$('.mast')){
    adminMode=false;preview=false;data=original;lang=(enabled('lang')?get(storageKey+'lang',data.language):data.language)==='en'?1:0;filter='all';query='';savedOnly=false;expanded=false;render();
    if(menuLink)document.getElementById(hash.slice(1))?.scrollIntoView({behavior:'instant'})
  }
  if(hash.startsWith('#p/')&&enabled('work')){
    const p=data.projects.find(p=>p.id===hash.slice(3));
    if(p&&enabled('lightbox')&&!web(p.external))watch(p);
    else if(p)$('#work')?.scrollIntoView({behavior:'instant'})
  }
}
addEventListener('hashchange',route);
route();
