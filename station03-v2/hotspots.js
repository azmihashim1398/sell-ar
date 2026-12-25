/* SELL-AR: project real model-space anchors into the camera canvas. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),T=AFRAME.THREE,scene=$('scene'),model=$('model'),stage=$('stage'),layer=$('hotspot-layer'),panel=$('hotspot-panel'),tools=$('hotspot-tools'),body=document.body;
const definitions=[
 {mode:'solar',name:'Solar canopy',short:'PV roof',point:[-7,15.25,-8],summary:'Sunlight is converted to DC electricity by the photovoltaic canopy, then to AC by an inverter.'},
 {mode:'facade',name:'Printed PV façade',short:'PV façade',point:[22.05,6.6,6],summary:'The printed solar sign generates electricity as well as displaying the lab identity.'},
 {mode:'xray',name:'TABS slab cooling',short:'TABS',point:[-12,3.89,10.55],back:[-12,3.89,-9.4],summary:'Cooled water in embedded pipes removes heat from the concrete slab. The blue and orange paths illustrate circulation and heat transfer.'},
 {mode:'daylight',name:'Daylight & shading',short:'Daylight',point:[5,6.1,10.9],back:[5,6.1,-9.8],summary:'Glazing and light shelves admit useful daylight and help reduce direct solar gain.'},
 {mode:'ventilation',name:'Ventilated canopy',short:'Airflow',point:[12,10.4,10.3],back:[12,10.4,-9.4],summary:'The raised roof shades the upper terrace while allowing outdoor air to move beneath it.'}
];
const byMode=Object.fromEntries(definitions.map(d=>[d.mode,d]));
let selected=null,showPanel=false,lastMode=null,frame=0;
const vec=new T.Vector3(),localCamera=new T.Vector3(),world=new T.Vector3(),ray=new T.Raycaster(),ndc=new T.Vector2();
const chooseMode=k=>document.querySelector('.modes button[data-mode="'+k+'"]')?.click();
for(const [i,d] of definitions.entries()){
 const line=document.createElement('span');line.className='hotspot-leader';line.hidden=true;layer.append(line);d.line=line;
 const pin=document.createElement('button');pin.type='button';pin.className='hotspot-pin';pin.dataset.hotspot=d.mode;pin.setAttribute('aria-label','Explore '+d.name);pin.title=d.name;pin.innerHTML='<b>'+ (i+1) +'</b><span></span>';pin.lastChild.textContent=d.short;pin.hidden=true;layer.append(pin);d.pin=pin;pin.addEventListener('click',()=>openFeature(d.mode));
}
const tracked=()=>body.dataset.arReady==='true'&&body.dataset.modelReady==='true'&&$('tracking-status').dataset.found==='true';
function updateVisibility(){
 const active=tracked(),arch=body.dataset.mode==='architecture';
 tools.hidden=!active;layer.hidden=!(active&&arch);panel.hidden=!(active&&showPanel&&selected===body.dataset.mode);
 $('hotspot-hint').hidden=!arch;
}
function openFeature(k){
 if(!byMode[k]||!tracked())return;
 chooseMode(k);
 // Re-use the established V2 scene modes and narration; ensure animation is playing.
 if($('pause').getAttribute('aria-pressed')==='true'&&!$('pause').disabled)$('pause').click();
 selected=k;showPanel=true;
 $('hotspot-title').textContent=byMode[k].name;
 $('hotspot-description').textContent=byMode[k].summary;
 const fact=$('facts').querySelector('.fact');
 $('hotspot-fact').textContent=fact?[...fact.children].map(x=>x.textContent).join(' · '):'';
 $('hotspot-language').value=$('language').value;
 syncSpeech();updateVisibility();
}
function dismiss(){showPanel=false;updateVisibility();window.SELLNarration?.stop()}
$('hotspot-close').onclick=dismiss;
$('hotspot-home').onclick=()=>{dismiss();selected=null;chooseMode('architecture');updateVisibility()};
$('hotspot-listen').onclick=()=>{$('listen').click();syncSpeech()};
$('hotspot-language').onchange=()=>{$('language').value=$('hotspot-language').value;$('language').dispatchEvent(new Event('change'));syncSpeech()};
$('hotspot-detail').onclick=()=>{showPanel=false;updateVisibility();if(body.classList.contains('immersive'))$('expand-camera').click();$('voice-text').open=true;document.querySelector('.information').scrollIntoView({behavior:'smooth',block:'start'})};
function syncSpeech(){$('hotspot-listen').textContent=$('listen').getAttribute('aria-pressed')==='true'?'■ Stop':'▶ Listen';$('hotspot-speech').textContent=$('narration-status').textContent}
new MutationObserver(syncSpeech).observe($('listen'),{attributes:true,childList:true,subtree:true});
new MutationObserver(syncSpeech).observe($('narration-status'),{childList:true,subtree:true,characterData:true});
new MutationObserver(()=>{if(lastMode!==body.dataset.mode){lastMode=body.dataset.mode;if(lastMode!==selected)showPanel=false}updateVisibility()}).observe(body,{attributes:true,attributeFilter:['data-mode','data-model-ready','data-ar-ready']});
new MutationObserver(updateVisibility).observe($('tracking-status'),{attributes:true,attributeFilter:['data-found']});
panel.addEventListener('pointerdown',e=>e.stopPropagation());panel.addEventListener('wheel',e=>e.stopPropagation());
function geometry(){
 const canvas=scene.canvas,camera=scene.camera;if(!canvas||!camera)return null;
 const c=canvas.getBoundingClientRect(),s=stage.getBoundingClientRect();if(!c.width||!s.width)return null;
 return {camera,c,s};
}
function hidePin(d){d.pin.hidden=true;d.line.hidden=true}
function render(){
 frame=requestAnimationFrame(render);
 if(layer.hidden)return;
 const g=geometry();if(!g)return;const {camera,c,s}=g;
 model.object3D.updateWorldMatrix(true,false);camera.updateWorldMatrix(true,false);
 camera.getWorldPosition(localCamera);model.object3D.worldToLocal(localCamera);
 const placed=[],minX=36,maxX=s.width-36,minY=104,maxY=s.height-(body.classList.contains('immersive')?146:83);
 if(maxY<minY){definitions.forEach(hidePin);return}
 for(const d of definitions){
  const p=d.back&&localCamera.z<0?d.back:d.point;
  vec.set(...p);model.object3D.localToWorld(vec);world.copy(vec);world.applyMatrix4(camera.matrixWorldInverse);vec.project(camera);
  const x=(vec.x+1)*c.width/2+c.left-s.left,y=(1-vec.y)*c.height/2+c.top-s.top;
  if(world.z>=0||vec.z<-1||vec.z>1||x<0||x>s.width||y<0||y>s.height){hidePin(d);continue}
  // Short leader lines maintain the actual 3D anchor when compact labels need spacing.
  let best=null;
  for(const [dx,dy] of [[0,0],[0,-48],[0,48],[-78,0],[78,0],[-78,-48],[78,-48],[-78,48],[78,48],[0,-96],[0,96]]){
   const px=Math.max(minX,Math.min(maxX,x+dx)),py=Math.max(minY,Math.min(maxY,y+dy));
   const overlap=placed.reduce((v,o)=>v+Math.max(0,72-Math.abs(px-o.x))*Math.max(0,48-Math.abs(py-o.y)),0);
   const score=overlap*10+Math.hypot(px-x,py-y);
   if(!best||score<best.score)best={x:px,y:py,score};
  }
  if(!best){hidePin(d);continue}
  const px=best.x,py=best.y;placed.push(best);d.pin.style.left=px+'px';d.pin.style.top=py+'px';d.pin.hidden=false;
  const dist=Math.hypot(px-x,py-y);d.line.hidden=dist<16;
  if(!d.line.hidden){d.line.style.left=x+'px';d.line.style.top=y+'px';d.line.style.width=dist+'px';d.line.style.transform='rotate('+Math.atan2(py-y,px-x)+'rad)'}
 }
}
// Tap visible mesh surfaces as well as numbered pins. A drag or pinch is never a tap.
let pointers=new Map(),multi=false;
stage.addEventListener('pointerdown',e=>{if(e.target.closest('button,select,input,.hotspot-panel'))return;if(!pointers.size)multi=false;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>1)multi=true},true);
stage.addEventListener('pointercancel',e=>pointers.delete(e.pointerId),true);
stage.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId),true);
stage.addEventListener('pointerup',e=>{
 const start=pointers.get(e.pointerId);pointers.delete(e.pointerId);if(!start||multi||Math.hypot(e.clientX-start.x,e.clientY-start.y)>9||!tracked()||body.dataset.mode!=='architecture')return;
 const g=geometry(),mesh=model.getObject3D('mesh');if(!g||!mesh)return;
 ndc.set((e.clientX-g.c.left)/g.c.width*2-1,1-(e.clientY-g.c.top)/g.c.height*2);ray.setFromCamera(ndc,g.camera);
 const hit=ray.intersectObject(mesh,true).find(h=>h.object.visible);
 if(!hit)return;const name=hit.object.name,group=name.split('__')[0];
 let k=({roof:'solar',sign:'facade',first:'xray',shelves:'daylight',steel:'ventilation',terrace:'ventilation'})[group];
 if(['envelope0','envelope1'].includes(group)&&/Glazing/.test(name))k='daylight';
 if(k)openFeature(k);
},true);
window.addEventListener('pagehide',()=>cancelAnimationFrame(frame));
updateVisibility();render();
})();
