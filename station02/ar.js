(()=>{const $=id=>document.getElementById(id),scene=$('scene'),anchor=$('anchor'),model=$('model'),start=$('start'),note=$('launch-note'),launch=$('launch'),guide=$('guide'),status=$('status');let started=false,found=false,loaded=false,timer;
function setStatus(s,ok=false){status.textContent=s;status.classList.toggle('found',ok)}
function controls(){['xray','pause','heat'].forEach(id=>$(id).disabled=!(loaded&&found))}
function fail(s){clearTimeout(timer);try{scene.systems['mindar-image-system'].stop()}catch(e){}started=false;found=false;launch.hidden=false;note.textContent=s;start.disabled=false;start.textContent='Retry camera';setStatus('Camera unavailable');controls()}
if(!window.AFRAME||!window.MINDAR){note.textContent='AR libraries not found. Ensure Station 01 vendor folder remains intact.';return}
bindTABS(model);bindCalc($('details'));model.addEventListener('tabs-ready',()=>{loaded=true;controls()});
if(model.components?.['tabs-model']?.mesh)loaded=true;
function sceneReady(){start.disabled=false;note.textContent='Camera access is requested only after tapping Start.'}
if(scene.hasLoaded)sceneReady();else scene.addEventListener('loaded',sceneReady,{once:true});
scene.addEventListener('arReady',()=>{clearTimeout(timer);setStatus('Point camera at construction photo')});
scene.addEventListener('arError',()=>fail('Camera access failed. Allow camera permission and open the HTTPS page in Chrome or Safari.'));
anchor.addEventListener('targetFound',()=>{found=true;guide.hidden=true;setStatus('Target found · TABS AR active',true);controls()});
anchor.addEventListener('targetLost',()=>{found=false;guide.hidden=false;setStatus('Target lost · aim at the complete photograph');controls()});
start.onclick=async()=>{if(started)return;if(!navigator.mediaDevices?.getUserMedia){fail('Camera access requires HTTPS or localhost.');return}start.disabled=true;note.textContent='Checking compiled target…';try{let r=await fetch('assets/tabs.mind');if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error('missing tabs.mind');started=true;launch.hidden=true;setStatus('Starting camera…');timer=setTimeout(()=>fail('Tracking setup timed out. Reload, ensure camera permission and try again.'),45000);await scene.systems['mindar-image-system'].start()}catch(e){fail('AR startup failed: '+e.message)}};
$('info').onclick=()=>$('details').showModal();$('close').onclick=()=>$('details').close();window.addEventListener('pagehide',()=>{if(started)try{scene.systems['mindar-image-system'].stop()}catch(e){}});
})();
