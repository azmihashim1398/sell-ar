/* AR09 education model; no plant control, live data, or as-built ratings. */
(()=>{'use strict';
const $=id=>document.getElementById(id),CAP=384,MIN=20,MAX=90,LIMIT=60,EFF=.95;
const scenarios={
 day:{title:'Daytime · charge from surplus PV',short:'PV supplies loads first; surplus charges the battery.',pv:120,load:60,island:false,battery:true},
 night:{title:'Night-time · battery discharge',short:'Battery supplies the load until its reserve is reached; grid then assists.',pv:0,load:45,island:false,battery:true},
 grid:{title:'Grid connected · shared supply',short:'Solar, battery and grid meet demand together.',pv:15,load:80,island:false,battery:true},
 island:{title:'Stand-alone · isolated grid',short:'Grid disconnected. Unmet load is shown if PV and battery are insufficient.',pv:10,load:90,island:true,battery:true},
 standby:{title:'Standby · battery idle',short:'Battery is idle; PV and grid supply the load.',pv:40,load:60,island:false,battery:false}
};
// AC-equivalent powers, kW. Battery power positive = discharge, negative = charge.
// No export in this teaching model: surplus beyond battery capability is curtailed.
function dispatch(pv,load,soc,s){
 let bat=0;
 if(s.battery&&pv>load&&soc<MAX)bat=-Math.min(LIMIT,pv-load);
 if(s.battery&&pv<load&&soc>MIN)bat=Math.min(LIMIT,load-pv);
 const grid=s.island?0:Math.max(0,load-pv-bat);
 const unmet=Math.max(0,load-pv-bat-grid);
 const curtailed=Math.max(0,pv+bat+grid-load);
 return {pv:pv-curtailed,available:pv,load,battery:bat,grid,unmet,curtailed,served:load-unmet};
}
let mode='day',soc=60,available=120,load=60,playing=true,cut=true,tracked=false,elapsed=0,mt=0,rotation=-8,zoom=1,baseScale=1,model,component;
const state=()=>dispatch(available,load,soc,scenarios[mode]);
function meter(){
 const d=state(),fmt=n=>Math.abs(n).toFixed(0)+' kW';
 if($('soc'))$('soc').textContent=soc.toFixed(1)+'%';
 if($('meter')){$('meter').style.width=soc+'%';$('meter').parentElement.setAttribute('aria-valuenow',soc.toFixed(1));}
 for(const [id,val] of [['pv-used',fmt(d.pv)],['grid-power',fmt(d.grid)],['battery-power',d.battery===0?'0 kW · idle':fmt(d.battery)+(d.battery>0?' out':' in')],['load-served',fmt(d.served)],['unmet',fmt(d.unmet)],['curtailed',fmt(d.curtailed)]])if($(id))$(id).textContent=val;
 if($('grid-state'))$('grid-state').textContent=scenarios[mode].island?'Disconnected':'Connected';
 if($('power-note')){$('power-note').textContent=d.unmet>0?'Unmet demand: '+fmt(d.unmet)+' · nonessential loads would need shedding.':d.curtailed>0?'PV curtailed: '+fmt(d.curtailed)+' · export disabled in this scenario.':d.battery===0?(soc<=MIN?'Battery reserve reached.':soc>=MAX?'Battery upper limit reached.':'Battery idle.'):'Power balance satisfied.';$('power-note').classList.toggle('alert',d.unmet>0)}
 if($('pv-out'))$('pv-out').textContent=available+' kW';if($('load-out'))$('load-out').textContent=load+' kW';
 if(component)component.refresh(d);
}
function sync(){
 const s=scenarios[mode];document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 $('mode-title').textContent=s.title;$('mode-desc').textContent=s.short;
 $('cut').textContent=cut?'Show cabinet doors':'Show cutaway';$('cut').setAttribute('aria-pressed',String(cut));$('pause').textContent=playing?'Pause':'Resume';
 if($('pv-slider'))$('pv-slider').value=available;if($('load-slider'))$('load-slider').value=load;meter();
}
function setMode(m){if(!scenarios[m])return;mode=m;available=scenarios[m].pv;load=scenarios[m].load;sync();}
function transform(){if(!model)return;model.object3D.rotation.y=rotation*Math.PI/180;model.object3D.scale.setScalar(baseScale*zoom)}
function bind(){
 model=$('model');if(!model)return;baseScale=+model.dataset.scale||1;rotation=+model.dataset.rotation||0;
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>setMode(b.dataset.mode);
 $('cut').onclick=()=>{cut=!cut;sync()};$('pause').onclick=()=>{playing=!playing;sync()};$('reset-soc').onclick=()=>{soc=60;elapsed=0;sync()};
 for(const [id,d] of [['left',-20],['right',20]])$(id).onclick=()=>{rotation+=d;transform()};
 $('plus').onclick=()=>{zoom=Math.min(1.65,zoom*1.14);transform()};$('minus').onclick=()=>{zoom=Math.max(.5,zoom/1.14);transform()};$('reset').onclick=()=>{zoom=1;rotation=+model.dataset.rotation||0;transform()};
 const gs=$('model-gesture-surface'),isAR=document.body.classList.contains('ar-page'),qr=$('quick-reset');
 if(gs&&window.SELLGestures){
  const control=SELLGestures.attach(gs,{enabled:()=>!isAR||tracked,rotate:d=>{rotation+=d;transform()},zoom:f=>{zoom=Math.max(0.5,Math.min(1.65,zoom*f));transform()},reset:()=>$('reset').click()});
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
 
 if($('pv-slider'))$('pv-slider').oninput=()=>{available=+$('pv-slider').value;meter()};if($('load-slider'))$('load-slider').oninput=()=>{load=+$('load-slider').value;meter()};
 model.addEventListener('loaded',transform,{once:true});if(model.hasLoaded)transform();sync();
}
function autonomy(start,reserve,eff,kw){const e=CAP*Math.max(0,start-reserve)/100*eff/100;return {e,h:kw>0?e/kw:0};}
function calc(){
 const ids=['start-soc','reserve','eff','demand'];if(!ids.every(id=>$(id)))return;
 const update=()=>{const [s,r,e,l]=ids.map(id=>+$(id).value),a=autonomy(s,r,e,l);
 $('start-soc-out').textContent=s+'%';$('reserve-out').textContent=r+'%';$('eff-out').textContent=e+'%';$('demand-out').textContent=l+' kW';$('energy').textContent=a.e.toFixed(1)+' kWh';$('duration').textContent=s>r&&l<=LIMIT?a.h.toFixed(2)+' h':'—';$('calc-note').textContent=s<=r?'Starting SOC must exceed reserve.':l>LIMIT?'Load exceeds the illustrative 60 kW discharge limit. Energy alone does not establish supply feasibility.':'Ideal AC-side energy and duration; no concurrent PV, ageing, auxiliary loads or temperature effects.';};
 ids.forEach(id=>$(id).addEventListener('input',update));update();
}
if(window.AFRAME)AFRAME.registerComponent('bess-model',{
 init(){
 component=this;this.ready=false;this.doors=[];this.paths=[];this.flow=new THREE.Group();this.el.object3D.add(this.flow);
 const v=(x,y,z)=>new THREE.Vector3(x,y,z);
 const configs=[
 ['pv',0xffcf70,[[-4.05,.1,-1],[-4.05,.1,-.55],[-1.6,.1,-.55],[-1.6,.1,-1.8]]],
 ['pv',0xffcf70,[[-1.6,.1,-1.8],[-1.6,.1,0],[0,.1,0]]],
 ['battery',0x75ffd1,[[0,.1,0],[.06,.1,0],[.06,.1,-1.8]]],
 ['battery',0x75ffd1,[[.06,.1,-1.8],[.06,.1,-2.65],[4.39,.1,-2.65],[4.39,.1,-1.85]]],
 ...[1.3,2.33,3.36].map(x=>['battery',0x75ffd1,[[x,.1,-2.65],[x,.1,-1.85]]]),
 ['grid',0xe8c5ff,[[-4,.1,2],[-4,.1,0],[0,.1,0]]],
 ['load',0x84e4ff,[[0,.1,0],[3.42,.1,0],[3.42,.1,2]]]];
 for(const [kind,color,pts] of configs){const path=pts.map(p=>v(...p)),lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+path[i].distanceTo(path[i-1]));const g=new THREE.SphereGeometry(.09,10,8),m=new THREE.MeshBasicMaterial({color});for(let j=0;j<5;j++){const dot=new THREE.Mesh(g,m);this.flow.add(dot);this.paths.push({kind,dot,path,lengths,phase:j/5})}}
 this.el.addEventListener('model-loaded',()=>{this.el.getObject3D('mesh').traverse(o=>{if(o.name.startsWith('Cover'))this.doors.push(o)});this.ready=true;this.refresh(state());$('model-status').textContent='Interactive 3D ready'});
 this.el.addEventListener('model-error',()=>{$('model-status').textContent='Model failed to load · check assets folder'});
 },
 refresh(d){this.doors.forEach(o=>o.visible=!cut);for(const p of this.paths){const n=p.kind==='battery'?Math.abs(d.battery):p.kind==='pv'?d.pv:p.kind==='grid'?d.grid:d.served;p.dot.visible=this.ready&&n>0.01;}},
 tick(t,dt){if(!this.ready)return;let d=state();
 if(playing&&(!document.body.classList.contains('ar-page')||tracked)){const sec=Math.min(dt,100)/1000,hrs=sec/20;elapsed+=sec; // 1 second = 3 simulated minutes
 const e=d.battery>0?-d.battery/EFF:d.battery<0?-d.battery*EFF:0;
 soc=Math.max(MIN,Math.min(MAX,soc+e*hrs/CAP*100));mt+=dt;if(mt>180){mt=0;meter();d=state();}}
 for(const p of this.paths){let f=(elapsed*.40+p.phase)%1;if(p.kind==='battery'&&d.battery>0)f=1-f;const dist=f*p.lengths.at(-1);let j=1;while(j<p.lengths.length-1&&dist>p.lengths[j])j++;const frac=(dist-p.lengths[j-1])/(p.lengths[j]-p.lengths[j-1]||1);p.dot.position.copy(p.path[j-1]).lerp(p.path[j],frac);p.dot.position.y+=.075;}
 }
});
window.BESS={setTracking:v=>{tracked=!!v},setMode,getState:()=>({mode,soc,playing,cut,available,load,...state()}),dispatch,autonomy,scenarios};
document.addEventListener('DOMContentLoaded',()=>{bind();calc()});
})();
