/* AR09 education model; no plant control, live data, or as-built ratings. */
(()=>{'use strict';
const $=id=>document.getElementById(id),E=window.SellEnergy,S=E.spec,CAP=S.capacity,MIN=S.minSOC,MAX=S.maxSOC,CHARGE=S.charge,DISCHARGE=S.discharge;
const scenarios={
 day:{...E.scenarios.charge,title:'Daytime · charge from surplus PV',short:'PV supplies loads first; AC surplus charges the battery up to the illustrative 60 kW limit.'},
 night:{...E.scenarios.night,title:'Night-time · battery discharge',short:'The battery supplies the load up to its rated 72 kW AC; the grid supplies any balance.'},
 grid:{...E.scenarios.peak,title:'Peak shaving · limit grid import',short:'The battery attempts to cap grid import at the selected target; the grid supplies the remaining deficit.'},
 island:{...E.scenarios.island,title:'Grid interruption · conceptual island',short:'Grid disconnected in an established island. PV and battery serve selected loads; any deficit is shown as unmet demand.'},
 standby:{...E.scenarios.direct,title:'Standby · battery idle',short:'Battery is idle; PV and grid supply the building.'}
};
function dispatch(pv,load,soc,s,dt=1/120,target=s.target){
 const d=E.dispatch({pv,load,soc,grid:s.grid,export:false,policy:s.policy,target},dt);
 return {...d,pv:d.usedPV,available:d.pv,battery:d.discharge-d.charge,grid:d.importKW,curtailed:d.curtail};
}
let mode='day',soc=scenarios.day.soc,available=scenarios.day.pv,load=scenarios.day.load,target=scenarios.day.target,playing=true,cut=true,tracked=false,elapsed=0,mt=0,rotation=-8,zoom=1,baseScale=1,model,component;
const state=(dt=1/120)=>dispatch(available,load,soc,scenarios[mode],dt,target);
function meter(){
 const d=state(),fmt=n=>Math.abs(n).toFixed(1).replace(/\.0$/,'')+' kW';
 if($('soc'))$('soc').textContent=soc.toFixed(1)+'%';
 if($('meter')){$('meter').style.width=soc+'%';$('meter').parentElement.setAttribute('aria-valuenow',soc.toFixed(1));}
 for(const [id,val] of [['pv-used',fmt(d.pv)],['grid-power',fmt(d.grid)],['battery-power',d.battery===0?'0 kW · idle':fmt(d.battery)+(d.battery>0?' out':' in')],['load-served',fmt(d.served)],['unmet',fmt(d.unmet)],['curtailed',fmt(d.curtailed)],['battery-dc',fmt(d.chargeDC||d.dischargeDC)+(d.charge?' in':d.discharge?' out':'')],['battery-loss',fmt(d.batteryLoss)]])if($(id))$(id).textContent=val;
 if($('grid-state'))$('grid-state').textContent=scenarios[mode].grid?'Connected':'Disconnected';
 if($('power-note')){$('power-note').textContent=d.unmet>0?'Unmet demand: '+fmt(d.unmet)+' · nonessential loads would need shedding.':d.curtailed>0?'PV curtailed: '+fmt(d.curtailed)+' · export disabled in this scenario.':d.battery===0?(soc<=MIN?'Battery reserve reached.':soc>=MAX?'Battery upper limit reached.':'Battery idle.'):'Power balance satisfied.';$('power-note').classList.toggle('alert',d.unmet>0)}
 if($('elapsed')){$('elapsed').textContent=Math.floor(elapsed*3/60)+' h '+Math.floor(elapsed*3%60)+' min'}
 if($('peak-out'))$('peak-out').textContent=target+' kW';if($('peak-input'))$('peak-input').hidden=mode!=='grid';if($('pv-out'))$('pv-out').textContent=available+' kW';if($('load-out'))$('load-out').textContent=load+' kW';
 if(component)component.refresh(d);
}
function sync(){
 const s=scenarios[mode];document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 $('mode-title').textContent=s.title;$('mode-desc').textContent=s.short;
 $('cut').textContent=cut?'Show cabinet doors':'Show cutaway';$('cut').setAttribute('aria-pressed',String(cut));$('pause').textContent=playing?'Pause':'Resume';
 if($('peak-slider'))$('peak-slider').value=target;if($('pv-slider'))$('pv-slider').value=available;if($('load-slider'))$('load-slider').value=load;meter();
}
function setMode(m){if(!scenarios[m])return;mode=m;available=scenarios[m].pv;load=scenarios[m].load;soc=scenarios[m].soc;target=scenarios[m].target;elapsed=0;sync();}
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
 
 if($('peak-slider'))$('peak-slider').oninput=()=>{target=+$('peak-slider').value;meter()};
 if($('pv-slider'))$('pv-slider').oninput=()=>{available=+$('pv-slider').value;meter()};if($('load-slider'))$('load-slider').oninput=()=>{load=+$('load-slider').value;meter()};
 model.addEventListener('loaded',transform,{once:true});if(model.hasLoaded)transform();sync();
}
function autonomy(start,reserve,eff,kw){const e=CAP*Math.max(0,start-reserve)/100*eff/100;return {e,h:kw>0?e/kw:0};}
function calc(){
 const ids=['start-soc','reserve','eff','demand'];if(!ids.every(id=>$(id)))return;
 const update=()=>{const [s,r,e,l]=ids.map(id=>+$(id).value),a=autonomy(s,r,e,l);
 $('start-soc-out').textContent=s+'%';$('reserve-out').textContent=r+'%';$('eff-out').textContent=e+'%';$('demand-out').textContent=l+' kW';$('energy').textContent=a.e.toFixed(1)+' kWh';$('duration').textContent=s>r&&l<=DISCHARGE?a.h.toFixed(2)+' h':'—';$('calc-note').textContent=s<=r?'Starting SOC must exceed reserve.':l>DISCHARGE?'Load exceeds the modelled 72 kW AC discharge limit. Energy alone does not establish supply feasibility.':'Ideal AC-side energy and duration; no concurrent PV, ageing, auxiliary loads or temperature effects.';};
 ids.forEach(id=>$(id).addEventListener('input',update));update();
}
if(window.AFRAME)AFRAME.registerComponent('bess-model',{
 init(){
 component=this;this.ready=false;this.doors=[];this.paths=[];this.flow=new THREE.Group();this.el.object3D.add(this.flow);
 const v=(x,y,z)=>new THREE.Vector3(x,y,z);
 const configs=[
 ['pv',0xe4a52e,[[-4.05,.1,-1],[-4.05,.1,-.68],[-2.30,.1,-.68],[-2.30,.1,-1.8],[-1.60,.1,-1.8]]],
 ['pv',0xe4a52e,[[-1.60,.1,-1.8],[-1.60,.1,-.52],[-1.60,.1,-.20],[0,.1,-.20],[0,.1,0]]],
 ['battery',0x07946e,[[0,.1,0],[0,.1,-.45],[4.39,.1,-.45]]],
 ...[1.3,2.33,3.36,4.39].flatMap(x=>[
  ['battery',0x07946e,[[x,.1,-.45],[x,.1,-.91]]],
  ['battery',0x07946e,[[x,.1,-.91],[x,.1,-1.85]]]
 ]),
 ['grid',0x9561cc,[[-4,.1,2],[-4,.1,0],[0,.1,0]]],
 ['load',0x2495fa,[[0,.1,0],[0,.1,.89],[3.42,.1,.89],[3.42,.1,2]]]];
 for(const [kind,color,pts] of configs){const path=pts.map(p=>v(...p)),lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+path[i].distanceTo(path[i-1]));const g=new THREE.SphereGeometry(.09,10,8),m=new THREE.MeshBasicMaterial({color});const count=Math.max(1,Math.min(5,Math.ceil(lengths.at(-1)/1.0)));for(let j=0;j<count;j++){const dot=new THREE.Mesh(g,m);this.flow.add(dot);this.paths.push({kind,dot,path,lengths,phase:j/count})}}
 this.el.addEventListener('model-loaded',()=>{this.el.getObject3D('mesh').traverse(o=>{if(o.name.startsWith('Cover'))this.doors.push(o)});this.ready=true;this.refresh(state());$('model-status').textContent='Interactive 3D ready'});
 this.el.addEventListener('model-error',()=>{$('model-status').textContent='Model failed to load · check assets folder'});
 },
 refresh(d){this.doors.forEach(o=>o.visible=!cut);for(const p of this.paths){const n=p.kind==='battery'?Math.abs(d.battery):p.kind==='pv'?d.pv:p.kind==='grid'?d.grid:d.served;p.dot.visible=this.ready&&n>0.01;}},
 tick(t,dt){if(!this.ready)return;let d=state();
 if(playing&&(!document.body.classList.contains('ar-page')||tracked)){const sec=Math.min(dt,100)/1000,hrs=sec/20;elapsed+=sec; // 1 second = 3 simulated minutes
 const step=state(hrs||1/120);if(hrs>0)soc=step.nextSOC;mt+=dt;if(mt>180){mt=0;meter();d=state();}}
 for(const p of this.paths){let f=(elapsed*.40+p.phase)%1;if(p.kind==='battery'&&d.battery>0)f=1-f;const dist=f*p.lengths.at(-1);let j=1;while(j<p.lengths.length-1&&dist>p.lengths[j])j++;const frac=(dist-p.lengths[j-1])/(p.lengths[j]-p.lengths[j-1]||1);p.dot.position.copy(p.path[j-1]).lerp(p.path[j],frac);p.dot.position.y+=.075;}
 }
});
window.BESS={setTracking:v=>{tracked=!!v},setMode,getState:()=>({mode,soc,playing,cut,available,load,target,...state()}),dispatch,autonomy,scenarios};
document.addEventListener('DOMContentLoaded',()=>{bind();calc()});
})();
