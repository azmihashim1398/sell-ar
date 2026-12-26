/* Global navigation only. Native links remain functional if JavaScript is disabled. */
(() => {
 'use strict';
 function update(){
  let lang=document.documentElement.lang==='ms'?'ms':'en';
  if(!document.querySelector('.sellnav-portal')&&!document.getElementById('main-link')){
    try{if(localStorage.getItem('sellLang')==='ms')lang='ms'}catch{}
  }
  document.querySelectorAll('[data-nav-en]').forEach(el=>{el.textContent=lang==='ms'?el.dataset.navMs:el.dataset.navEn});
 }
 update();
 new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const menus=[...document.querySelectorAll('.sellnav-menu')];
 document.addEventListener('click',e=>{menus.forEach(m=>{if(m.open&&!m.contains(e.target))m.open=false})});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menus.forEach(m=>{if(m.open){m.open=false;m.querySelector('summary').focus()}})});
 window.addEventListener('pageshow',()=>{menus.forEach(m=>m.open=false);update()});
})();
