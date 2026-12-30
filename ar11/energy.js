/* Interactive rendering of deterministic AR11 teaching simulation. */
(()=>{'use strict';
const $=id=>document.getElementById(id),E=window.EnergyEngine, T=window.AFRAME?.THREE;
const presets={
 sunny:{weather:100,electric:45,cooling:65,battery:60,thermal:50,grid:true},
 cloudy:{weather:30,electric:45,cooling:65,battery:60,thermal:50,grid:true},
 peak:{weather:65,electric:100,cooling:110,battery:60,thermal:50,grid:true},
 island:{weather:25,electric:60,cooling:75,battery:45,thermal:40,grid:false}
};
let highlight=false,dynamic=true;let cfg={...presets.sunny},sim=E.simulate(cfg),index=108,playing=false,tracked=false,comp,model,rotation=-8,zoom=1,baseScale=1,frameTime=0,elapsed=0,preset='sunny';
const fmt=x=>Math.abs(x).toFixed(1), clock=i=>String(Math.floor(i/12)).padStart(2,'0')+':'+String((i%12)*5).padStart(2,'0');
function render(){
 const r=sim.rows[index], t=sim.totals, visual=window.SellBuilding.state(r,cfg);
 const phase=dynamic?(highlight?'Identifying all PV surfaces':visual.sun):'Plain architectural view';
 for(const id of ['visual-phase','stage-phase'])if($(id))$(id).textContent=phase;
 if($('visual-service')){$('visual-service').textContent=fmt(visual.served*100)+'% base demand served · '+fmt(r.coolServed)+' / '+fmt(r.cool)+' kWₜₕ cooling';$('visual-service').parentElement.classList?.toggle('short',visual.electricShort||visual.coolingShort)}
 document.querySelectorAll('[data-jump]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.jump===index)));
 $('time-label').textContent=clock(index);$('time').value=index;
 $('play').textContent=playing?'Pause day':'Play day';
 const vals={'pv':fmt(r.pvAvail)+' / '+fmt(r.pv)+' kW','base':fmt(r.baseServed)+' / '+fmt(r.base)+' kW','battery-flow':fmt(r.bat)+' kW '+(r.bat>0.01?'out':r.bat<-.01?'in':'idle'),grid:fmt(r.grid)+' kW','chiller':fmt(r.chillerElectric)+' kW','cooling':fmt(r.coolServed)+' / '+fmt(r.cool)+' kWₜₕ','thermal-flow':fmt(r.tesOut||r.tesIn)+' kWₜₕ '+(r.tesOut>.01?'out':r.tesIn>.01?'in':'idle'),curtailed:fmt(r.curtailed)+' kW','battery-soc':fmt(r.batSOC)+'%','thermal-soc':fmt(r.tesSOC)+'%','grid-state':cfg.grid?'Connected':'Isolated','weather-out':cfg.weather+'%','electric-out':cfg.electric+' kW','cooling-out':cfg.cooling+' kWₜₕ','battery-out':cfg.battery+'%','thermal-out':cfg.thermal+'%'};
 for(const [id,v] of Object.entries(vals))if($(id))$(id).textContent=v;
 for(const [id,v] of [['battery-meter',r.batSOC],['thermal-meter',r.tesSOC]])if($(id)){$(id).style.width=v+'%';$(id).parentElement.setAttribute('aria-valuenow',v.toFixed(1))}
 if($('power-note')){const u=r.elecUnmet+r.coolUnmet>0.001;$('power-note').classList.toggle('alert',u);$('power-note').textContent=u?'Unmet demand: '+fmt(r.elecUnmet)+' kW electrical + '+fmt(r.coolUnmet)+' kWₜₕ cooling.':r.curtailed>.01?'Surplus PV curtailed (zero-export teaching assumption).':'Electrical and thermal demand served in this interval.'}
 for(const [id,k,unit] of [['day-pv','pv','kWh'],['day-grid','grid','kWh'],['day-curtailed','curtailed','kWh'],['day-electric','elecServed','kWh'],['day-unmet-elec','elecUnmet','kWh'],['day-unmet-cool','coolUnmet','kWhₜₕ'],['day-cooling','coolServed','kWhₜₕ']])if($(id))$(id).textContent=fmt(t[k])+' '+unit;
 if($('day-end'))$('day-end').textContent=fmt(t.bEnd/E.C.batt*100)+'% battery · '+fmt(t.tEnd/E.C.tes*100)+'% TES';
 if(comp)comp.refresh(r);if($('flow-diagram'))$('flow-diagram').innerHTML=window.SellFlow.draw(r);drawChart();
}
function recompute(){sim=E.simulate(cfg);render();}
function changePreset(k){if(!presets[k])return;preset=k;cfg={...presets[k]};for(const key of ['weather','electric','cooling','battery','thermal'])if($(key+'-slider'))$(key+'-slider').value=cfg[key];if($('grid-toggle'))$('grid-toggle').checked=cfg.grid;document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===k)));recompute();}
function drawChart(){
 const cv=$('chart');if(!cv)return;const w=cv.clientWidth;if(!w)return;const h=190,dpr=Math.min(2,window.devicePixelRatio||1);cv.width=w*dpr;cv.height=h*dpr;const c=cv.getContext('2d');c.scale(dpr,dpr);
 const L=34,R=w-12,top=12,bottom=h-26,peak=Math.max(50,Math.ceil(Math.max(...sim.rows.map(r=>Math.max(r.pvAvail,r.base+r.chillerElectric,r.grid)))/50)*50);
 c.clearRect(0,0,w,h);c.font='11px system-ui';c.fillStyle='#526c73';c.strokeStyle='#d7e4e1';c.lineWidth=1;
 for(let i=0;i<=4;i++){let y=bottom-(bottom-top)*i/4;c.beginPath();c.moveTo(L,y);c.lineTo(R,y);c.stroke();c.textAlign='right';c.fillText((peak*i/4).toFixed(0),L-5,y+3)}
 for(let i=0;i<=4;i++){const x=L+(R-L)*i/4;c.fillText(String(i*6).padStart(2,'0')+':00',Math.min(w-3,x+14),h-6)}
 for(const [color,key] of [['#d69d3d','pvAvail'],['#167e83','elecServed'],['#9465af','grid']]){c.strokeStyle=color;c.lineWidth=2;c.beginPath();for(let i=0;i<288;i++){const x=L+i/287*(R-L),y=bottom-sim.rows[i][key]/peak*(bottom-top);if(!i)c.moveTo(x,y);else c.lineTo(x,y)}c.stroke()}
 const x=L+index/287*(R-L);c.strokeStyle='#173447';c.setLineDash([4,4]);c.beginPath();c.moveTo(x,top);c.lineTo(x,bottom);c.stroke();c.setLineDash([]);
}
function transform(){if(!model)return;model.object3D.rotation.y=rotation*Math.PI/180;model.object3D.scale.setScalar(baseScale*zoom)}
function bind(){
 model=$('model');baseScale=+model.dataset.scale;rotation=+model.dataset.rotation;model.addEventListener('loaded',transform,{once:true});if(model.hasLoaded)transform();
 $('time').oninput=()=>{index=+$('time').value;render()};$('play').onclick=()=>{if(index===287&&!playing)index=0;playing=!playing;frameTime=0;render()};$('reset-day').onclick=()=>{playing=false;index=0;render()};
 document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>changePreset(b.dataset.preset));
 for(const key of ['weather','electric','cooling','battery','thermal'])if($(key+'-slider'))$(key+'-slider').oninput=()=>{cfg[key]=+$(key+'-slider').value;preset='custom';document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed','false'));recompute()};
 if($('grid-toggle'))$('grid-toggle').onchange=()=>{cfg.grid=$('grid-toggle').checked;preset='custom';document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed','false'));recompute()};
 for(const [id,d] of [['left',-20],['right',20]])$(id).onclick=()=>{rotation+=d;transform()};
 $('plus').onclick=()=>{zoom=Math.min(1.7,zoom*1.13);transform()};$('minus').onclick=()=>{zoom=Math.max(.55,zoom/1.13);transform()};$('reset').onclick=()=>{zoom=1;rotation=+model.dataset.rotation;transform()};
 const gs=$('model-gesture-surface'),isAR=document.body.classList.contains('ar-page'),qr=$('quick-reset');
 if(gs&&window.SELLGestures){
  const control=SELLGestures.attach(gs,{enabled:()=>!isAR||tracked,rotate:d=>{rotation+=d;transform()},zoom:f=>{zoom=Math.max(0.55,Math.min(1.7,zoom*f));transform()},reset:()=>$('reset').click()});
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
 
 document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{playing=false;index=+b.dataset.jump;render()});
 $('dynamic').onclick=()=>{dynamic=!dynamic;if(!dynamic)highlight=false;$('dynamic').setAttribute('aria-pressed',String(dynamic));$('dynamic').textContent=dynamic?'Dynamic view':'Plain view';$('highlight').setAttribute('aria-pressed',String(highlight));$('highlight').textContent=highlight?'Clear PV identification':'Identify PV';render()};
 $('cut').onclick=()=>{if(comp){comp.cut=!comp.cut;comp.refresh(sim.rows[index]);$('cut').textContent=comp.cut?'Show roof':'Hide roof'}};
 $('highlight').onclick=()=>{highlight=!highlight;if(highlight&&!dynamic){dynamic=true;$('dynamic').setAttribute('aria-pressed','true');$('dynamic').textContent='Dynamic view'}$('highlight').setAttribute('aria-pressed',String(highlight));$('highlight').textContent=highlight?'Clear PV identification':'Identify PV';render()};
 window.addEventListener('resize',drawChart);render();
}
if(T)AFRAME.registerComponent('energy-model',{
 init(){comp=this;this.ready=false;this.cut=false;this.roof=[];this.groups={roof:[],printed:[],verticalNE:[],verticalW:[],slab:[],windows:[]};
 this.el.addEventListener('model-loaded',()=>{
  this.el.getObject3D('mesh').traverse(o=>{
   const n=o.name||'';
   if(n.startsWith('roof__')||n.startsWith('steel__'))this.roof.push(o);
   if(!o.isMesh)return;
   let k=null;
   if(/^roof__PV.*(?:laminate|alternate)/i.test(n))k='roof';
   else if(n.startsWith('sign__Printed'))k='printed';
   else if(n.startsWith('stairs__PV_NE_active'))k='verticalNE';
   else if(n.startsWith('stairs__PV_W_active'))k='verticalW';
   else if(n.startsWith('slab__Concrete slab'))k='slab';
   else if(n.startsWith('walls__Glazing'))k='windows';
   if(k){
    const mats=Array.isArray(o.material)?o.material:[o.material];const clones=mats.map(m=>m.clone());o.material=Array.isArray(o.material)?clones:clones[0];
    for(const m of clones)if(m.emissive&&m.color)this.groups[k].push({m,e:m.emissive.clone(),c:m.color.clone(),i:m.emissiveIntensity});
   }
  });
  // The light lives with the model: orbiting it does not rotate the sun relative to the building.
  this.solar=new T.DirectionalLight(0xffe5b0,0.8);
  this.solar.target.position.set(0,0,0);this.el.object3D.add(this.solar,this.solar.target);
  this.ready=true;$('model-status').textContent='Interactive 3D ready';this.refresh(sim.rows[index])
 });
 this.el.addEventListener('model-error',()=>{$('model-status').textContent='Model failed to load · check assets folder'});
 },
 refresh(r){
  if(!this.ready)return;
  const v=window.SellBuilding.state(r,cfg),d=dynamic?v.day:1;
  for(const o of this.roof)o.visible=!this.cut;
  const ambient=$('ambient-light'),fill=$('fill-light');
  if(ambient)ambient.setAttribute('light','intensity',dynamic ? .38+.40*d : .78);
  if(fill)fill.setAttribute('light','intensity',dynamic ? .19+.08*(1-d) : .35);
  this.solar.position.set(dynamic?v.east*40:20,dynamic?Math.max(.6,v.up*40):40, dynamic?0:30);
  this.solar.intensity=dynamic?d*(.20+.68*v.weather):.8;
  if(!document.body.classList.contains('ar-page')){
   const scene=this.el.sceneEl;
   if(scene){const night=new T.Color(0x243849),day=new T.Color(0xdce9eb);night.lerp(day,d);scene.setAttribute('background','color','#'+night.getHexString())}
  }
  const apply=(items,amount,hex,colourMix=0)=>{
   for(const {m,e,c,i} of items){
    m.color.copy(c);m.emissive.copy(e);m.emissiveIntensity=i;
    if(amount>.001){
     m.emissive.setHex(hex);m.emissiveIntensity=amount;
     if(colourMix)m.color.lerp(new T.Color(hex),Math.min(1,colourMix*amount));
    }
   }
  };
  for(const k of ['roof','printed','verticalNE','verticalW']){
   const x=highlight ? .85 : dynamic ? v.exposure[k]*.70 : 0;
   apply(this.groups[k],x,0xe6a332,.12);
  }
  // Structural slabs are a building-wide cooling indicator, not a per-room temperature map.
  apply(this.groups.slab,dynamic&&v.cooling>0 ? .16+.54*v.cooling : 0,0x168edb,.45);
  // At night, windows represent proportion of base electrical demand served (not actual lighting circuits).
  apply(this.groups.windows,dynamic?v.windowGlow*.75:0,0xffd38a,.55);
 },
 tick(t,dt){if(!this.ready)return;if(!document.body.classList.contains('ar-page')||tracked){if(playing){frameTime+=Math.min(dt,100);if(frameTime>=300){frameTime-=300;index=Math.min(287,index+1);if(index===287)playing=false;render()}}}}
});
window.ENERGY={setTracking:v=>{tracked=!!v},getState:()=>({index,playing,preset,cfg,dynamic,highlight,visual:window.SellBuilding.state(sim.rows[index],cfg),record:sim.rows[index],totals:sim.totals}),changePreset};
document.addEventListener('DOMContentLoaded',bind);
})();
