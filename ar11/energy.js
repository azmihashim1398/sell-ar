/* Interactive rendering of deterministic AR11 teaching simulation. */
(()=>{'use strict';
const $=id=>document.getElementById(id),E=window.EnergyEngine, T=window.AFRAME?.THREE;
const presets={
 sunny:{weather:100,electric:45,cooling:65,battery:60,thermal:50,grid:true},
 cloudy:{weather:30,electric:45,cooling:65,battery:60,thermal:50,grid:true},
 peak:{weather:65,electric:100,cooling:110,battery:60,thermal:50,grid:true},
 island:{weather:25,electric:60,cooling:75,battery:45,thermal:40,grid:false}
};
let cfg={...presets.sunny},sim=E.simulate(cfg),index=108,playing=false,tracked=false,comp,model,rotation=-8,zoom=1,baseScale=1,frameTime=0,elapsed=0,preset='sunny';
const fmt=x=>Math.abs(x).toFixed(1), clock=i=>String(Math.floor(i/12)).padStart(2,'0')+':'+String((i%12)*5).padStart(2,'0');
function render(){
 const r=sim.rows[index], t=sim.totals;
 $('time-label').textContent=clock(index);$('time').value=index;
 $('play').textContent=playing?'Pause day':'Play day';
 const vals={'pv':fmt(r.pvAvail)+' / '+fmt(r.pv)+' kW','base':fmt(r.baseServed)+' / '+fmt(r.base)+' kW','battery-flow':fmt(r.bat)+' kW '+(r.bat>0.01?'out':r.bat<-.01?'in':'idle'),grid:fmt(r.grid)+' kW','chiller':fmt(r.chillerElectric)+' kW','cooling':fmt(r.coolServed)+' / '+fmt(r.cool)+' kWₜₕ','thermal-flow':fmt(r.tesOut||r.tesIn)+' kWₜₕ '+(r.tesOut>.01?'out':r.tesIn>.01?'in':'idle'),curtailed:fmt(r.curtailed)+' kW','battery-soc':fmt(r.batSOC)+'%','thermal-soc':fmt(r.tesSOC)+'%','grid-state':cfg.grid?'Connected':'Isolated','weather-out':cfg.weather+'%','electric-out':cfg.electric+' kW','cooling-out':cfg.cooling+' kWₜₕ','battery-out':cfg.battery+'%','thermal-out':cfg.thermal+'%'};
 for(const [id,v] of Object.entries(vals))if($(id))$(id).textContent=v;
 for(const [id,v] of [['battery-meter',r.batSOC],['thermal-meter',r.tesSOC]])if($(id)){$(id).style.width=v+'%';$(id).parentElement.setAttribute('aria-valuenow',v.toFixed(1))}
 if($('power-note')){const u=r.elecUnmet+r.coolUnmet>0.001;$('power-note').classList.toggle('alert',u);$('power-note').textContent=u?'Unmet demand: '+fmt(r.elecUnmet)+' kW electrical + '+fmt(r.coolUnmet)+' kWₜₕ cooling.':r.curtailed>.01?'Surplus PV curtailed (zero-export teaching assumption).':'Electrical and thermal demand served in this interval.'}
 for(const [id,k,unit] of [['day-pv','pv','kWh'],['day-grid','grid','kWh'],['day-curtailed','curtailed','kWh'],['day-electric','elecServed','kWh'],['day-unmet-elec','elecUnmet','kWh'],['day-unmet-cool','coolUnmet','kWhₜₕ'],['day-cooling','coolServed','kWhₜₕ']])if($(id))$(id).textContent=fmt(t[k])+' '+unit;
 if($('day-end'))$('day-end').textContent=fmt(t.bEnd/E.C.batt*100)+'% battery · '+fmt(t.tEnd/E.C.tes*100)+'% TES';
 if(comp)comp.refresh(r);drawChart();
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
 
 $('cut').onclick=()=>{if(comp){comp.cut=!comp.cut;comp.refresh(sim.rows[index]);$('cut').textContent=comp.cut?'Show roof':'Hide roof'}};
 window.addEventListener('resize',drawChart);render();
}
if(T)AFRAME.registerComponent('energy-model',{
 init(){comp=this;this.ready=false;this.cut=false;this.roof=[];this.routes=[];this.nodes=[];this.effects=new T.Group();this.el.object3D.add(this.effects);
 const colors={solar:0xe9b741,elec:0x23c5b0,grid:0xb995f0,cool:0x32b4fa};
 const v=p=>new T.Vector3(...p);
 function mat(c){return new T.MeshBasicMaterial({color:c})}
 const node=(p,label,color)=>{
  const box=new T.Mesh(new T.BoxGeometry(5.5,2.5,3.6),new T.MeshStandardMaterial({color,roughness:.62}));box.position.copy(v(p));this.effects.add(box);
  // Canvas labels are local, camera-facing; no fonts downloaded.
  const can=document.createElement('canvas');can.width=512;can.height=128;const ctx=can.getContext('2d');ctx.fillStyle='#102d42';ctx.fillRect(0,0,512,128);ctx.fillStyle='white';ctx.font='bold 54px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,65);const tex=new T.CanvasTexture(can);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:false}));sprite.scale.set(8.2,2.05,1);sprite.position.copy(v(p)).add(new T.Vector3(0,2.7,0));sprite.renderOrder=15;this.effects.add(sprite);
 };
 node([-23,1.5,17],'GRID',colors.grid);node([-12,1.5,17],'BESS',colors.elec);node([0,1.5,17],'AC BUS',0x527b91);node([12,1.5,17],'CHILLER',0x8097a2);node([23,1.5,17],'TES',colors.cool);
 node([0,4.9,12],'LOADS',colors.elec);node([14,5.1,12],'TABS',colors.cool);
 const add=(key,points,color)=>{
  let curve=new T.CurvePath();for(let i=1;i<points.length;i++)curve.add(new T.LineCurve3(v(points[i-1]),v(points[i])));
  const path=new T.Mesh(new T.TubeGeometry(curve,32,.17,6,false),new T.MeshBasicMaterial({color,transparent:true,opacity:.7}));this.effects.add(path);
  const dots=[];for(let j=0;j<5;j++){let d=new T.Mesh(new T.SphereGeometry(.38,8,6),mat(color));this.effects.add(d);dots.push(d)}
  let arrow=new T.Mesh(new T.ConeGeometry(.42,1.1,8),mat(color));this.effects.add(arrow);this.routes.push({key,curve,path,dots,arrow,dir:1,active:false});
 };
 add('pv',[[2,15,1],[2,13.5,12],[2,2.8,17],[0,2.8,17]],colors.solar);
 add('grid',[[-23,2.8,17],[-23,3,21],[0,3,21],[0,2.8,17]],colors.grid);
 add('bat',[[0,2.8,17],[-12,2.8,17]],colors.elec);
 add('load',[[0,2.8,17],[0,5,12]],colors.elec);
 add('chiller',[[0,2.8,17],[12,2.8,17]],colors.elec);
 add('direct',[[12,3.3,17],[14,3.3,15],[14,5.1,12]],colors.cool);
 add('tesCharge',[[12,3.3,17],[23,3.3,17]],colors.cool);
 add('tesOut',[[23,3.3,17],[23,4.3,13],[14,5.1,12]],colors.cool);
 this.el.addEventListener('model-loaded',()=>{this.el.getObject3D('mesh').traverse(o=>{if(o.name.startsWith('roof__')||o.name.startsWith('steel__')){this.roof.push(o);if(o.isMesh&&o.material&&o.material.roughness!==undefined){o.material.roughness=.65;o.material.metalness=.1}}});this.ready=true;$('model-status').textContent='Interactive 3D ready';this.refresh(sim.rows[index])});
 this.el.addEventListener('model-error',()=>{$('model-status').textContent='Model failed to load · check assets folder'});
 },
 refresh(r){for(const o of this.roof)o.visible=!this.cut;const values={pv:r.pv,grid:r.grid,bat:r.bat,load:r.baseServed,chiller:r.chillerElectric,direct:r.chillerDirect,tesCharge:r.tesIn,tesOut:r.tesOut};for(const p of this.routes){p.active=Math.abs(values[p.key])>.05;p.dir=p.key==='bat'&&r.bat>0?-1:1;p.path.visible=true;p.path.material.opacity=p.active?.72:.09;p.arrow.visible=p.active;for(const d of p.dots)d.visible=p.active;const f=p.dir>0?.88:.12,position=p.curve.getPointAt(f),tangent=p.curve.getTangentAt(f).multiplyScalar(p.dir);p.arrow.position.copy(position);p.arrow.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tangent.normalize())}},
 tick(t,dt){if(!this.ready)return;if(!document.body.classList.contains('ar-page')||tracked){elapsed+=Math.min(dt,100)/1000;if(playing){frameTime+=dt;if(frameTime>=300){frameTime=0;index=Math.min(287,index+1);if(index===287)playing=false;render()}}}
 for(const p of this.routes)if(p.active)for(let i=0;i<p.dots.length;i++){let f=(elapsed*.30+i/p.dots.length)%1;if(p.dir<0)f=1-f;p.dots[i].position.copy(p.curve.getPointAt(f))}
 }
});
window.ENERGY={setTracking:v=>{tracked=!!v},getState:()=>({index,playing,preset,cfg,record:sim.rows[index],totals:sim.totals}),changePreset};
document.addEventListener('DOMContentLoaded',bind);
})();
