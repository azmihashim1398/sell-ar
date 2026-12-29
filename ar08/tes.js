/* SELL-AR AR08: shared offline model + educational interaction.
   All flow rates, SOC and calculator inputs are simulated, not BMS data. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const modes={
 charge:{title:'Charge · store cooling',desc:'The chiller supplies cold water to the lower manifold. Warmer water leaves the upper manifold and returns to the chiller.',short:'Cold enters below; warmer water returns to chiller.'},
 discharge:{title:'Discharge · supply the building',desc:'Cold water leaves the lower manifold for the cooling load. Warmer return water enters the upper manifold.',short:'Cold leaves below; warm return enters above.'},
 standby:{title:'Standby · retain stored cooling',desc:'No circulation is shown. Insulation reduces heat gain; losses are not included in this idealised simulation.',short:'No circulation; insulation limits heat gain.'}
};
let tracked=false,mode='charge',cut=true,playing=true,soc=50,rotation=0,zoom=1,baseScale=1,elapsed=0,meterTime=0,model,component;
function sync(){
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 if($('mode-title'))$('mode-title').textContent=modes[mode].title;
 if($('mode-desc'))$('mode-desc').textContent=document.body.classList.contains('ar-page')?modes[mode].short:modes[mode].desc;
 if($('cut')){$('cut').textContent=cut?'Solid jacket':'Cutaway';$('cut').setAttribute('aria-pressed',String(cut))}
 if($('pause'))$('pause').textContent=playing?'Pause':'Resume';
 updateMeter();
 if(component)component.updateVisibility();
}
function updateMeter(){
 if($('soc'))$('soc').textContent=Math.round(soc)+'%';
 if($('meter')){$('meter').style.width=soc+'%';$('meter').parentElement.setAttribute('aria-valuenow',Math.round(soc))}
}
function modeSet(m){mode=m;sync()}
function modelTransform(){
 if(!model)return;
 let a=model.object3D; a.rotation.y=rotation*Math.PI/180; a.scale.setScalar(baseScale*zoom);
}
function bind(){
 model=$('model');if(!model)return;
 baseScale=Number(model.dataset.scale)||1;rotation=Number(model.dataset.rotation)||0;
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>modeSet(b.dataset.mode));
 $('cut').onclick=()=>{cut=!cut;sync()};$('pause').onclick=()=>{playing=!playing;sync()};
 if($('reset-soc'))$('reset-soc').onclick=()=>{soc=50;elapsed=0;sync()};
 for(const [id,delta] of [['left',-20],['right',20]])if($(id))$(id).onclick=()=>{rotation+=delta;modelTransform()};
 if($('plus'))$('plus').onclick=()=>{zoom=Math.min(1.6,zoom*1.13);modelTransform()};
 if($('minus'))$('minus').onclick=()=>{zoom=Math.max(.55,zoom/1.13);modelTransform()};
 if($('reset'))$('reset').onclick=()=>{zoom=1;rotation=Number(model.dataset.rotation)||0;modelTransform()};
 const gs=$('model-gesture-surface'),isAR=document.body.classList.contains('ar-page'),qr=$('quick-reset');
 if(gs&&window.SELLGestures){
  const control=SELLGestures.attach(gs,{enabled:()=>!isAR||tracked,rotate:d=>{rotation+=d;modelTransform()},zoom:f=>{zoom=Math.max(0.55,Math.min(1.6,zoom*f));modelTransform()},reset:()=>$('reset').click()});
  if(qr)qr.onclick=()=>$('reset').click();
  if(isAR){
   const anchor=$('anchor');
   const availability=found=>{if(!found)control.clear();gs.setAttribute('aria-disabled',String(!found));gs.tabIndex=found?0:-1;if(qr)qr.disabled=!found};
   availability(false);
   anchor?.addEventListener('targetFound',()=>availability(true));
   anchor?.addEventListener('targetLost',()=>availability(false));
   // Stopping the camera may not emit targetLost.
   for(const id of ['stop','stop-camera'])$(id)?.addEventListener('click',()=>availability(false));
  }
 }
 
 model.addEventListener('loaded',modelTransform,{once:true});if(model.hasLoaded)modelTransform();
 sync();
}
function calc(){
 const ids=['volume','cold','warm','load'];if(!ids.every(id=>$(id)))return;
 const update=()=>{const [v,c,w,l]=ids.map(id=>+$(id).value),dt=w-c,E=v*1000*4.186*Math.max(dt,0)/3600;
 $('volume-out').textContent=v.toFixed(0)+' m³';$('cold-out').textContent=c.toFixed(0)+' °C';$('warm-out').textContent=w.toFixed(0)+' °C';$('load-out').textContent=l.toFixed(0)+' kWₜₕ';$('energy').textContent=E.toFixed(1)+' kWhₜₕ';$('duration').textContent=dt>0?(E/l).toFixed(2)+' h':'—';$('calc-note').textContent=dt<=0?'Warm return must be above cold supply temperature.':'ΔT = '+dt.toFixed(0)+' K · ideal sensible cooling, ignoring losses.';};
 ids.forEach(id=>$(id).addEventListener('input',update));update();
}
if(window.AFRAME){
 AFRAME.registerComponent('tes-model',{
 init(){component=this;this.parts=[];this.flow=new THREE.Group();this.el.object3D.add(this.flow);this.shell=[];this.layers=[];this.ready=false;
 const ys=[-4.2,-1.4,1.4,4.2];
 // Blender Z-up coordinates converted to glTF Y-up: (x,z,-y).
 const v=(x,y,z)=>new THREE.Vector3(x,z,-y);
 for(const y of ys)for(const kind of ['cold','warm']){
  const x=kind==='cold'?5:4.55,z=kind==='cold'?.55:2.15;
  const path=[v(x,-5.3,z),v(x,y,z),v(3.1,y,z),v(-2.95,y,z)];
  const lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+path[i].distanceTo(path[i-1]));
  const geo=new THREE.SphereGeometry(.14,10,8),mat=new THREE.MeshBasicMaterial({color:kind==='cold'?0xa8f2ff:0xffdb7a});
  for(let j=0;j<5;j++){let dot=new THREE.Mesh(geo,mat);this.flow.add(dot);this.parts.push({dot,path,lengths,kind,phase:j/5});}
 }
 this.el.addEventListener('model-loaded',()=>{const mesh=this.el.getObject3D('mesh');mesh.traverse(o=>{if(o.name.startsWith('Jacket_'))this.shell.push(o);if(/^(ColdLayer|WarmLayer|Thermocline|InternalCold|InternalWarm)_/.test(o.name))this.layers.push(o)});this.ready=true;this.updateVisibility();if($('model-status'))$('model-status').textContent='Interactive 3D ready';});
 this.el.addEventListener('model-error',()=>{if($('model-status'))$('model-status').textContent='Model failed to load — reload and check assets folder';});
 },
 updateVisibility(){this.shell.forEach(o=>o.visible=!cut);this.layers.forEach(o=>o.visible=cut);this.flow.visible=this.ready&&mode!=='standby'&&((mode==='charge'&&soc<100)||(mode==='discharge'&&soc>0));},
 tick(t,dt){if(!this.ready)return; const active=(!document.body.classList.contains('ar-page')||tracked)&&mode!=='standby'&&playing&&((mode==='charge'&&soc<100)||(mode==='discharge'&&soc>0));if(active){
 elapsed+=Math.min(dt,100)/1000; soc=Math.max(0,Math.min(100,soc+(mode==='charge'?1:-1)*Math.min(dt,100)/1000*2));meterTime+=dt;if(meterTime>200||soc===0||soc===100){meterTime=0;updateMeter();this.updateVisibility();}
 }
 for(const p of this.parts){const forward=(mode==='charge'&&p.kind==='cold')||(mode==='discharge'&&p.kind==='warm');let phase=(elapsed*.20+p.phase)%1;if(!forward)phase=1-phase;
 const d=phase*p.lengths[p.lengths.length-1];let j=1;while(j<p.lengths.length-1&&d>p.lengths[j])j++;const f=(d-p.lengths[j-1])/(p.lengths[j]-p.lengths[j-1]||1);p.dot.position.copy(p.path[j-1]).lerp(p.path[j],f);
 // Avoid beads appearing inside opaque jacket.
 p.dot.visible=cut||p.dot.position.x>3.9;
 }
 }
 });
 AFRAME.registerComponent('aim-camera',{init(){this.el.object3D.lookAt(new THREE.Vector3(0,.08,0))}});
}
window.TES={bind,calc,setMode:modeSet,setTracking:v=>{tracked=!!v;},getState:()=>({mode,cut,playing,soc,rotation,zoom})};
document.addEventListener('DOMContentLoaded',()=>{bind();calc()});
})();
