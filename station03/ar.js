(()=>{const scene=document.getElementById('scene'),anchor=document.getElementById('anchor'),stage=document.querySelector('#stage'),status=document.getElementById('status'),start=document.getElementById('start'),note=document.getElementById('launch-note'),launch=document.getElementById('launch'),guide=document.getElementById('guide');let running=false;
function ready(){const system=scene.systems['mindar-image-system'];if(!system){note.textContent='AR engine is unavailable. Open the camera-free viewer.';return}start.disabled=false;note.textContent='Ready. Camera access is required; use a compatible HTTPS browser.'}
 if(scene.hasLoaded)ready();else scene.addEventListener('loaded',ready);
 anchor.addEventListener('targetFound',()=>{status.textContent='Target found · AR active';guide.hidden=true;status.style.background='#087d65'});
 anchor.addEventListener('targetLost',()=>{status.textContent='Find the complete target photo';guide.hidden=false;status.style.background='#103445ec'});
 scene.addEventListener('arReady',()=>{running=true;launch.hidden=true;status.textContent='Aim at the complete target photo';guide.hidden=false});
 function fail(err){running=false;start.disabled=false;launch.hidden=false;guide.hidden=true;status.textContent='Camera unavailable';note.textContent='Could not start camera. Allow camera permission, close other camera apps, refresh, or use the camera-free viewer.';console.warn(err)}
 scene.addEventListener('arError',fail);start.addEventListener('click',async()=>{if(running)return;start.disabled=true;note.textContent='Starting camera…';status.textContent='Starting camera…';try{await scene.systems['mindar-image-system'].start()}catch(e){fail(e)}});
 // MindAR injects video into the scene container. It must stay behind the canvas.
 window.addEventListener('pagehide',()=>{try{scene.systems['mindar-image-system']?.stop()}catch{}});
})();
