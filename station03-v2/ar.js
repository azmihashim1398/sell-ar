/* Camera lifecycle. Camera starts only on a user tap. */
(()=>{
 const $=id=>document.getElementById(id),scene=$('scene'),anchor=$('anchor'),status=$('tracking-status'),start=$('start'),note=$('launch-note'),launch=$('launch'),guide=$('guide'),stop=$('stop-camera');
 let running=false,starting=false,timer;
 const system=()=>scene.systems['mindar-image-system'];
 function ready(){if(!system()){note.textContent='AR engine unavailable. Use the 3D explorer.';return}if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){note.textContent='Camera access requires HTTPS or localhost on this device. Open the published GitHub Pages link on your phone.';return}start.disabled=false;note.textContent='Ready. Camera access is required.'}
 function tracking(found,label){status.textContent=label;status.dataset.found=String(found);guide.hidden=found||!running}
 function cleanup(){clearTimeout(timer);try{system()?.stop()}catch{}running=false;starting=false;window.SELLNarration?.stop();stop.hidden=true;start.disabled=false;guide.hidden=true;status.dataset.found='false';document.body.dataset.arReady='false';}
 function fail(e){cleanup();launch.hidden=false;status.textContent='Camera unavailable';note.textContent='Camera could not start. Allow camera access, check HTTPS, close other camera apps, then try again or use the 3D explorer.';console.warn('AR start issue',e)}
 if(scene.hasLoaded)ready();else scene.addEventListener('loaded',ready);
 anchor.addEventListener('targetFound',()=>tracking(true,'Target found · AR active'));
 anchor.addEventListener('targetLost',()=>tracking(false,'Find the complete target photo'));
 scene.addEventListener('arReady',()=>{clearTimeout(timer);running=true;starting=false;launch.hidden=true;stop.hidden=false;tracking(false,'Aim at the complete target photo');document.body.dataset.arReady='true'});
 scene.addEventListener('arError',fail);
 start.onclick=async()=>{if(running||starting)return;starting=true;start.disabled=true;note.textContent='Starting camera…';status.textContent='Starting camera…';timer=setTimeout(()=>{if(starting)fail('Camera startup timed out')},35000);try{await system().start()}catch(e){fail(e)}};
 stop.onclick=()=>{cleanup();launch.hidden=false;note.textContent='Camera stopped. You can start again or use the 3D explorer.';status.textContent='Camera stopped';document.body.dataset.arReady='false'};
 window.addEventListener('pagehide',cleanup);
})();

/* Immersive viewport: keep the original MindAR scene and target alive. */
(()=>{
 const $=id=>document.getElementById(id),body=document.body,expand=$('expand-camera'),mode=$('immersive-mode'),pause=$('pause'),quickPause=$('immersive-pause');
 let open=false,previousScroll=0,resizeTimer;
 function resync(){
   mode.value=body.dataset.mode||'architecture';
   quickPause.disabled=pause.disabled;
   const paused=pause.getAttribute('aria-pressed')==='true';
   quickPause.textContent=paused?'▶ Play':'Ⅱ Pause';
   quickPause.setAttribute('aria-label',paused?'Resume animation':'Pause animation');
   quickPause.setAttribute('aria-pressed',String(paused));
 }
 function resizeAR(){
   // MindAR and A-Frame listen for window resize. Wait until CSS has laid out the stage.
   requestAnimationFrame(()=>requestAnimationFrame(()=>window.dispatchEvent(new Event('resize'))));
   clearTimeout(resizeTimer);
   resizeTimer=setTimeout(()=>window.dispatchEvent(new Event('resize')),180);
 }
 function toggle(next){
   if(next===open)return;
   if(next)previousScroll=window.scrollY;
   open=next;
   body.classList.toggle('immersive',open);
   expand.textContent=open?'✕ Exit':'⛶ Expand';
   expand.setAttribute('aria-pressed',String(open));
   expand.setAttribute('aria-label',open?'Exit expanded camera view':'Expand camera view');
   expand.title=open?'Exit expanded camera view':'Expand camera view';
   if(!open)window.scrollTo(0,previousScroll);
   resync();
   resizeAR();
 }
 expand.addEventListener('click',()=>toggle(!open));
 mode.addEventListener('change',()=>document.querySelector('.modes button[data-mode="'+mode.value+'"]')?.click());
 // Prevent the model's drag handler capturing the native select.
 mode.addEventListener('pointerdown',e=>e.stopPropagation());
 mode.addEventListener('wheel',e=>e.stopPropagation());
 quickPause.addEventListener('click',()=>pause.click());
 new MutationObserver(()=>{resync();if(body.dataset.arReady==='false'&&open)toggle(false)}).observe(body,{attributes:true,attributeFilter:['data-mode','data-ar-ready']});
 new MutationObserver(resync).observe(pause,{attributes:true,childList:true,attributeFilter:['disabled','aria-pressed']});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open)toggle(false)});
 resync();
})();
