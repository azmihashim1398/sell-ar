(()=>{const $=id=>document.getElementById(id),scene=$('scene'),anchor=$('anchor'),status=$('status'),start=$('start'),guide=$('guide'),launch=$('launch'),note=$('launch-note');let ready=false,started=false,found=false,cells=false,flow=true,timer=null;
function setStatus(s,good=false){status.textContent=s;status.classList.toggle('found',good)}
function fail(msg){clearTimeout(timer);launch.hidden=false;note.textContent=msg;start.disabled=false;start.textContent='Retry camera';started=false;ready=false;setStatus('Camera unavailable');$('view').disabled=$('flow').disabled=true;try{scene.systems['mindar-image-system'].stop()}catch(e){}}
function loaded(){start.disabled=false;note.textContent='Camera access is requested only when you tap Start.'}
if(!window.AFRAME||!window.MINDAR){note.textContent='AR libraries could not load. Check that all project files were uploaded.';return}
if(scene.hasLoaded)loaded();else scene.addEventListener('loaded',loaded,{once:true});
scene.addEventListener('arReady',()=>{clearTimeout(timer);ready=true;setStatus('Point camera at the printed target');guide.hidden=false});
scene.addEventListener('arError',()=>fail('Camera access failed. Allow permission and use Chrome or Safari over HTTPS. Reload if necessary.'));
anchor.addEventListener('targetFound',()=>{found=true;guide.hidden=true;setStatus('Target found · AR active',true);$('view').disabled=$('flow').disabled=false});
anchor.addEventListener('targetLost',()=>{found=false;guide.hidden=false;setStatus('Target lost · aim at the full artwork');$('view').disabled=$('flow').disabled=true});
start.addEventListener('click',async()=>{if(started)return;if(!navigator.mediaDevices?.getUserMedia){fail('Camera requires HTTPS (or localhost on a computer). Open the hosted HTTPS page in Chrome or Safari.');return}start.disabled=true;note.textContent='Checking compiled image target…';try{const r=await fetch('assets/facade.mind');if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error('Missing compiled target');started=true;launch.hidden=true;setStatus('Starting camera…');timer=setTimeout(()=>fail('Camera or tracking setup timed out. Try better lighting, close other camera apps, reload and allow camera access.'),45000);await scene.systems['mindar-image-system'].start()}catch(e){fail('Could not start AR: '+e.message+'. If the compiled target is missing, use compile.html as described in the guide.')}});
$('view').addEventListener('click',()=>{if(!found)return;cells=!cells;anchor.components['sell-model'].setCells(cells);$('view').textContent=cells?'Show printed façade':'Reveal solar cells'});
$('flow').addEventListener('click',()=>{if(!found)return;flow=!flow;anchor.components['sell-model'].setFlow(flow);$('flow').textContent=flow?'Pause flow':'Resume flow'});
$('info').addEventListener('click',()=>$('details').showModal());$('close').addEventListener('click',()=>$('details').close());
window.addEventListener('pagehide',()=>{if(started){try{scene.systems['mindar-image-system'].stop()}catch(e){}}});
})();
