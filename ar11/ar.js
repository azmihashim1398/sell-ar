(()=>{'use strict';
const $=id=>document.getElementById(id),scene=$('scene'),anchor=$('anchor'),note=$('launch-note'),start=$('start'),launch=$('launch'),stop=$('stop'),status=$('status'),guide=$('guide');let started=false,timer;
function say(s,found=false){status.textContent=s;status.classList.toggle('found',found)}
function halt(message){clearTimeout(timer);try{scene.systems['mindar-image-system'].stop()}catch(e){}started=false;ENERGY.setTracking(false);stop.disabled=true;start.disabled=false;launch.hidden=false;guide.hidden=true;note.textContent=message;say('Camera stopped');}
if(!window.AFRAME||!window.MINDAR){note.textContent='AR libraries missing. Check the ar11/vendor folder.';return}
function ready(){start.disabled=false;note.textContent='Camera permission is requested after tapping Start.'}
if(scene.hasLoaded)ready();else scene.addEventListener('loaded',ready,{once:true});
scene.addEventListener('arReady',()=>{if(!started)return;clearTimeout(timer);say('Point camera at the complete AR11 target');guide.hidden=false;stop.disabled=false;});
scene.addEventListener('arError',()=>{if(started)halt('Camera access failed. Allow camera permission and use HTTPS in Chrome or Safari.')});
anchor.addEventListener('targetFound',()=>{if(started){ENERGY.setTracking(true);say('Target found · ENERGY AR active',true);guide.hidden=true;}});
anchor.addEventListener('targetLost',()=>{if(started){ENERGY.setTracking(false);say('Target lost · aim at the whole marker');guide.hidden=false;}});
start.onclick=async()=>{if(started)return;if(!navigator.mediaDevices?.getUserMedia){note.textContent='Camera requires HTTPS or localhost.';return}start.disabled=true;note.textContent='Checking tracking data…';try{
const r=await fetch('assets/energy.mind');if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error('Missing assets/energy.mind');
started=true;launch.hidden=true;say('Starting camera…');timer=setTimeout(()=>halt('Camera startup timed out. Check permission and try again.'),45000);
await scene.systems['mindar-image-system'].start();
}catch(e){halt('AR startup failed: '+e.message)}};
stop.onclick=()=>halt('Camera stopped. Tap Start to scan again.');
$('expand').onclick=()=>{const b=$('ar-control-body'),hidden=!b.hidden;b.hidden=hidden;$('expand').textContent=hidden?'Show controls':'Expand view';$('expand').setAttribute('aria-expanded',String(!hidden));};
$('info').onclick=()=>{$('details').showModal();window.dispatchEvent(new Event('resize'))};$('close').onclick=()=>$('details').close();
window.addEventListener('pagehide',()=>{if(started)try{scene.systems['mindar-image-system'].stop()}catch(e){}});
})();
