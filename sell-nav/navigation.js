/* Global navigation and the shared UniKL identity for non-camera pages. Native navigation links remain functional without JavaScript. */
(() => {
 'use strict';
 const navScript=document.currentScript;
 function addInstitutionalIdentity(){
  // Only standard visitor pages contain these navigation bars. Camera AR has
  // a separate menu/launch layout; it must remain untouched.
  if(!document.querySelector('.sellnav-bar,.sellnav-portal')||
     !document.querySelector('main')||
     /(?:^|\/)ar(?:\.html)?\/?$/i.test(location.pathname)||
     ['ar','ar-body','ar-page','ar-v2'].some(c=>document.body.classList.contains(c)))return;
  if(document.getElementById('sell-institution-masthead'))return;
  const script=navScript||document.querySelector('script[src*="sell-nav/navigation.js"]');
  if(!script||!script.src)return;
  const assetBase=new URL('./',script.src);
  const link=document.createElement('link');
  link.rel='stylesheet';link.href=new URL('institution.css?v=1',assetBase).href;
  link.id='sell-institution-style';document.head.append(link);

  const mast=document.createElement('div');
  mast.id='sell-institution-masthead';
  // The supplied crest and wordmark are one unchanged image, not recreated.
  mast.innerHTML='<div class="sell-inst-inner"><a class="sell-inst-logo-link" aria-label="Universiti Kuala Lumpur – SELL–AR home"><img class="sell-inst-logo" alt="Universiti Kuala Lumpur (UniKL)" width="220" height="98"></a></div>';
  mast.querySelector('a').href=new URL('../',assetBase).href;
  mast.querySelector('img').src=new URL('unikl-logo.webp',assetBase).href;
  const oldHeader=document.querySelector('body > header');
  if(oldHeader)oldHeader.before(mast);else document.body.prepend(mast);

  const contact=document.createElement('div');
  contact.id='sell-institution-footer';
  contact.setAttribute('role','region');
  contact.setAttribute('aria-label','UniKL British Malaysian Institute contact information');
  contact.innerHTML=`<div class="sell-inst-inner">
   <div class="sell-inst-block">
    <h2 class="sell-inst-heading">Universiti Kuala Lumpur</h2>
    <address><strong>British Malaysian Institute</strong><br>Bt. 8, Jalan Sungai Pusu<br>53100 Gombak<br>Selangor Darul Ehsan</address>
    <p class="sell-inst-registration"><span data-nav-en="MOHE Registration Certification Number:" data-nav-ms="Nombor Sijil Pendaftaran KPT:">MOHE Registration Certification Number:</span> <strong>DU011(W)</strong></p>
   </div>
   <div class="sell-inst-block">
    <h2 class="sell-inst-heading" data-nav-en="Contact" data-nav-ms="Hubungi kami">Contact</h2>
    <div class="sell-inst-contact">
     <div class="sell-inst-row"><span class="sell-inst-label" data-nav-en="Telephone" data-nav-ms="Telefon">Telephone</span><a class="sell-inst-value" href="tel:+60361841000">+603-6184 1000</a></div>
     <div class="sell-inst-row"><span class="sell-inst-label" data-nav-en="Fax" data-nav-ms="Faks">Fax</span><span class="sell-inst-value">+603-6186 4040</span></div>
     <div class="sell-inst-row"><span class="sell-inst-label" data-nav-en="Admission and Registration" data-nav-ms="Kemasukan dan Pendaftaran">Admission and Registration</span><a class="sell-inst-value" href="mailto:admission.bmi@unikl.edu.my">admission.bmi@unikl.edu.my</a></div>
     <div class="sell-inst-row"><span class="sell-inst-label" data-nav-en="General Enquiries" data-nav-ms="Pertanyaan Umum">General Enquiries</span><a class="sell-inst-value" href="mailto:enquiries.bmi@unikl.edu.my">enquiries.bmi@unikl.edu.my</a></div>
    </div>
   </div>
  </div>`;
  const oldFooter=document.querySelector('body > footer');
  if(oldFooter)oldFooter.after(contact);else document.body.append(contact);
 }
 addInstitutionalIdentity();
 function update(){
  let lang=document.documentElement.lang==='ms'?'ms':'en';
  if(!document.querySelector('.sellnav-portal')&&!document.getElementById('main-link')){
    try{if(localStorage.getItem('sellLang')==='ms')lang='ms'}catch{}
  }
  document.querySelectorAll('[data-nav-en]').forEach(el=>{el.textContent=lang==='ms'?el.dataset.navMs:el.dataset.navEn});
  const institution=document.getElementById('sell-institution-footer');
  if(institution)institution.setAttribute('aria-label',lang==='ms'?'Maklumat hubungan UniKL British Malaysian Institute':'UniKL British Malaysian Institute contact information');
 }
 update();
 new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const menus=[...document.querySelectorAll('.sellnav-menu')];
 document.addEventListener('click',e=>{menus.forEach(m=>{if(m.open&&!m.contains(e.target))m.open=false})});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menus.forEach(m=>{if(m.open){m.open=false;m.querySelector('summary').focus()}})});
 window.addEventListener('pageshow',()=>{menus.forEach(m=>m.open=false);update()});
})();
