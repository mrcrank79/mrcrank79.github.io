'use strict';
const stock=()=>enabled('shop')?(data.products||[]).filter(p=>!p.hidden):[];
const idStore=()=>storageKey+(preview?'preview:':'')+'cart';
const getCart=()=>{const raw=get(idStore(),{});return stock().filter(x=>Number(raw[x.id])>0).map(x=>({...x,count:Math.min(limit(x),Math.max(1,parseInt(raw[x.id],10)||1))}))};
const limit=p=>Number(p.price)===0?1:20;
const iso=d=>['IRT','USD','EUR','GBP','TRY','AED','IRR'].includes(d.currency)?d.currency:'IRT';
function money(price,d=data){
 const code=iso(d);
 if(Number(price)===0)return tr('رایگان','Free');
 const n=Number(price).toLocaleString(tr('fa-IR','en-US'),{maximumFractionDigits:2});
 return n+' '+(code==='IRT'?tr('تومان','Toman'):code);
}
const cartIcon=()=>stock().length&&enabled('cart')?control('cart','cart',ico('shopping-bag',21)+'<span class="bagCount"></span>','icon cartBtn','aria-label="'+tr('سبد خرید','Shopping bag')+'"'):'';
function cartBadges(){
 const n=getCart().reduce((a,p)=>a+p.count,0);
 $$('.bagCount').forEach(el=>{el.textContent=n?n.toLocaleString(tr('fa-IR','en-US')):''});
 $$('.shopAdd').forEach(el=>{
   const added=getCart().some(p=>p.id===el.dataset.id);
   el.innerHTML=ico(added?'check':'plus',17)+tr(added?'مشاهده سبد':'افزودن به سبد',added?'View bag':'Add to bag');
 })
}
function productAction(p){
 const key=esc(p.id);
 const buy=enabled('cart')?targetHref(data.to_cart)?anchor(targetHref(data.to_cart),ico('shopping-bag',16)+tr('سفارش','Order'),'pill glass'):act('addProduct',ico('plus',16)+tr('افزودن به سبد','Add to bag'),'shopAdd pill glass','data-id="'+key+'"'):'';
 const external=web(p.external)?anchor(web(p.external),tr('صفحه محصول','Product page'),'pill glass'):'';
 const file=!Number(p.price)&&asset(p.file)?`<a download="${key}.zip" class="pill glass" href="${esc(asset(p.file))}" target="_blank" rel="noopener">${ico('download',16)}${tr('دانلود','Download')}</a>`:'';
 return buy+(external||file)
}
function storefront(){
 if(!stock().length)return '';
 return `<section id="shop" class="wrap section shop">
   <div class="line">${heading(txt(data.shopTitle))}${enabled('cart')?control('cart','cart',ico('shopping-bag',18)+tr('سبد خرید','Shopping bag')+'<span class="bagCount"></span>','pill glass'):''}</div>
   <div class="goods">${stock().map(p=>`<article class="product">
     <button type="button" data-act="product" data-id="${p.id}" class="shopImage" aria-label="${txt(p.name)}">
      <img alt="" src="${esc(asset(p.cover))}" loading="lazy">
      <span class="format">${esc(p.format)}</span>
     </button>
     <div class="cap"><h3>${txt(p.name)}</h3><bdi>${money(p.price)}</bdi></div>
     <p>${txt(p.desc)}</p>
     <div class="productActions">${productAction(p)}</div>
   </article>`).join('')}</div>
   ${data.demo&&stock().some(p=>Number(p.price)>0)?'<p class="storeHint">'+tr('محصولات قیمت‌دار نمایشی‌اند. فایل‌های رایگان رو می‌تونی دانلود و در تدوین استفاده کنی.','Priced items are examples. The free downloads are ready to use in your edits.')+'</p>':''}
 </section>`
}
function showProduct(p){
 pop(`<img class="shopCover" src="${esc(asset(p.cover))}" alt=""><div class="details"><div class="line"><h2>${txt(p.name)}</h2><bdi>${money(p.price)}</bdi></div><p>${txt(p.desc)}</p><div class="productActions">${productAction(p)}</div></div>`,'productViewer',tx(p.name));
 cartBadges()
}
function changeCart(id,n){
 const p=stock().find(x=>x.id===id);if(!p)return;
 const c=Object.fromEntries(getCart().map(y=>[y.id,y.count]));
 const sum=(c[id]||0)+n;
 if(sum<=0)delete c[id];else c[id]=Math.min(sum,limit(p));
 put(idStore(),c);cartBadges()
}
const total=items=>items.reduce((a,p)=>a+Math.round(Number(p.price)*100)*p.count,0)/100;
const amount=items=>`<div class="line total"><b>${tr('مجموع','Subtotal')}</b><bdi>${money(total(items))}</bdi></div>`;
function cartRows(items,editing){
 return items.map(p=>`<div class="cartItem"><img src="${esc(asset(p.cover))}" alt=""><div><b>${txt(p.name)}</b><small>${esc(p.format)} · ${money(p.price*p.count)}</small></div>
   ${editing?`<div dir="ltr" class="qty">
    ${tool('removeProduct','trash-2',tr('حذف','Remove'),'','data-id="'+p.id+'"')}
    ${limit(p)>1?tool('lessProduct','minus',tr('کاهش تعداد','Decrease quantity'),'','data-id="'+p.id+'" '+(p.count===1?'disabled':''))+'<span>'+p.count+'</span>'+tool('moreProduct','plus',tr('افزایش تعداد','Increase quantity'),'','data-id="'+p.id+'" '+(p.count>=limit(p)?'disabled':'')):''}
    </div>`:'<bdi>× '+p.count+'</bdi>'}
   </div>`).join('')
}
function showCart(){
 const items=getCart(),title=tr('سبد خرید','Shopping bag');
 const panel=items.length?cartRows(items,true)+amount(items)+
  act('checkout',tr('ادامه سفارش','Continue to checkout'),'pill primary'):'<p class="help">'+tr('هنوز چیزی به سبد اضافه نکردی.','Your bag is empty.')+'</p>';
 pop(`<h2>${title}</h2>${panel}${act('browse',tr('بازگشت به فروشگاه','Back to store'),'pill glass')}`,'brief basket',title);
}
function checkoutUrl(items){
 const shop=(data.shopDomain||'').trim();
 if(!enabled('shopify')||!/^([a-z0-9-]+\.)+myshopify\.com$/i.test(shop)||!items.length||!items.every(p=>/^[1-9][0-9]{4,21}$/.test(p.variant)))return '';
 return 'https://'+shop+'/cart/'+items.map(p=>p.variant+':'+p.count).join(',')
}
function orderText(){
 const f=new FormData($('#orderForm')),items=getCart();
 return [tr('درخواست سفارش','Order inquiry'),f.get('client'),f.get('email'),...items.map(p=>tx(p.name)+' × '+p.count+' — '+money(p.price*p.count)),tr('مجموع ','Subtotal ')+money(total(items)),f.get('note')].filter(Boolean).join('\n')
}
function showCheckout(){
 const items=getCart();if(!items.length)return showCart();
 const title=tr('بررسی سفارش','Review order');
 const paid=items.filter(p=>Number(p.price)>0);
 const free=items.filter(p=>Number(p.price)===0);
 const provider=checkoutUrl(paid);
 const downloads=free.length?`<div class="freeFiles"><h3>${tr('دریافت فایل‌های رایگان','Free downloads')}</h3>${free.map(p=>`<a class="network" href="${esc(asset(p.file))}" download="${p.id}.zip" target="_blank" rel="noopener">${ico('download',18)}${txt(p.name)}</a>`).join('')}</div>`:'';
 let finish='';
 if(!paid.length)finish=act('finishCart',tr('اتمام و خالی کردن سبد','Finish and empty bag'),'pill primary');
 else if(provider&&!data.demo){
   finish=`<p class="help">${tr('قیمت و پرداخت نهایی در فروشگاه متصل بررسی می‌شن. فایل‌های رایگان را از همین‌جا بگیر.','Final pricing and payment are handled by the connected store. Collect free items here.')}</p>${anchor(provider,tr('پرداخت در Shopify','Checkout with Shopify'),'pill primary')}`
 }else{
   const demo=data.demo||(!endpoint()&&(!email(data.email)||/@example\.com$/i.test(data.email)));
   const label=demo?tr('دانلود سفارش آزمایشی','Download sample order'):endpoint()?tr('ارسال درخواست','Submit inquiry'):tr('باز کردن ایمیل سفارش','Open order email');
   const hint=demo?tr('نسخه آزمایشی است. یک فایل متنی از سفارش می‌گیری. مبلغی کسر و پیامی ارسال نمی‌شه.','Demo checkout creates a text file on this device. No payment or message will be sent.'):tr('برای هماهنگی قیمت و پرداخت، درخواست سفارش بفرست.','Send a request to confirm pricing and arrange payment.');
   finish=`<form id="orderForm"><p class="help">${hint}</p>
      <label>${tr('نام','Name')}<input name="client" maxlength="80" autocomplete="name" required></label>
      <label>${tr('ایمیل','Email')}<input name="email" type="email" dir="ltr" required autocomplete="email" maxlength="160"></label>
      <label>${tr('یادداشت (اختیاری)','Note (optional)')}<textarea rows="2" name="note" maxlength="400"></textarea></label>
      <button class="pill primary" type="submit">${label}</button>${act('copyOrder',ico('copy',16)+tr('کپی سفارش','Copy order'),'pill glass')}
    </form>`
 }
 pop(`<h2>${title}</h2>${cartRows(items,false)}${amount(items)}${downloads}${finish}${act('cart',tr('ویرایش سبد','Edit bag'),'editBag')}`,'brief basket',title);
 const f=$('#orderForm');if(!f)return;
 f.onsubmit=async e=>{
   e.preventDefault();
   const body=orderText(),subject=tr('درخواست سفارش','Order inquiry');
   if(data.demo||(!endpoint()&&(!email(data.email)||/@example\.com$/i.test(data.email)))){
     textFile(body,'sample-order.txt');f.innerHTML='<h3>'+tr('سفارش آزمایشی آماده شد','Demo order ready')+'</h3><p class="help">'+tr('فایل متنی را در دانلودها ببین. سفارش واقعی ثبت نشده.','Check your downloads. No order was placed.')+'</p>'+act('finishCart',tr('خالی کردن سبد','Empty bag'),'pill glass')
   }else if(endpoint()){
     if(await submitEndpoint(f,subject,body)){put(idStore(),{});cartBadges();$('.editBag',modal)?.remove()}
   }else location.href='mailto:'+email(data.email)+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const {act:op,id}=b.dataset;
 switch(op){
   case 'addProduct':if(!getCart().some(p=>p.id===id))changeCart(id,1);showCart();break;
   case 'product':showProduct(stock().find(p=>p.id===id));break;
   case 'removeProduct':case 'lessProduct':case 'moreProduct':
     changeCart(id,op==='removeProduct'?-999:op==='lessProduct'?-1:1);showCart();break;
   case 'cart':showCart();break;
   case 'checkout':showCheckout();break;
   case 'copyOrder':copy(orderText());break;
   case 'finishCart':put(idStore(),{});cartBadges();modal.close();break;
   case 'browse':modal.close();$('#shop')?.scrollIntoView();break;
 }
});
