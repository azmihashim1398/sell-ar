(()=>{'use strict';
const $=id=>document.getElementById(id),E=window.SolarEngine,keys=Object.keys(E.defaults),A=E.arrays;let cfg={...E.defaults},sim=E.simulate(cfg),idx=156,focus='all',preset='clear',motion=true,playing=false,tracking=false,chartMode='specific',zoom=1,rotation=0,base=1,model,comp,clock=0,phase=0;
const set=(id,x)=>{if($(id))$(id).textContent=x},fmt=(x,d=0)=>x.toLocaleString('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d}),hour=i=>String(Math.floor(i/12)).padStart(2,'0')+':'+String(i%12*5).padStart(2,'0'),date=n=>new Date(Date.UTC(2025,0,n)).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
const labels={day:'',cloud:'%',ambient:'°C',roofAz:'°',printedAz:'°',verticalNEAz:'°',verticalWAz:'°',roofTilt:'°',eff:'%',albedo:'%',noct:'°C'};
const focusText={all:'Four arrays under the same simulated weather. Compare absolute power and capacity-normalised yield.',roof:'Canopy: 167.6 kWp · 453 modules · 950 m². Low tilt and large installed capacity drive its absolute energy contribution.',printed:'Printed façade: 4.5 kWp · 18 modules · 45 m². The supplied artwork is a design reference; vertical orientation changes irradiance throughout the day.',verticalNE:'Tower 1: northeast-facing vertical BIPV, nominal 45° (pending field verification), 12 modules; provisional 4.45 kWp. Compare its morning irradiance with the west tower.',verticalW:'Tower 2: west-facing vertical BIPV, nominal 270°, 12 modules; provisional 4.45 kWp. Compare its afternoon irradiance with the northeast tower.'};
function chart(){const c=$('chart');if(!c||!c.clientWidth||!c.clientHeight)return;const w=c.clientWidth,h=c.clientHeight,d=Math.min(2,devicePixelRatio||1);c.width=w*d;c.height=h*d;const g=c.getContext('2d');g.scale(d,d);const left=43,right=w-12,top=18,bottom=h-32;
 const specific=chartMode==='specific',val=(r,a)=>specific?r.data[a.id].normalized:r.data[a.id].ac;
 const maximum=Math.max(.01,...sim.rows.flatMap(r=>A.map(a=>val(r,a))));
 const max=specific?Math.max(1,Math.ceil(maximum*4)/4):Math.max(20,Math.ceil(maximum/20)*20);const X=i=>left+(right-left)*i/287,Y=y=>bottom-(bottom-top)*y/max;
 g.font='11px system-ui';g.textAlign='right';g.fillStyle='#526c73';
 for(let i=0;i<=4;i++){const v=i*max/4,y=Y(v);g.strokeStyle='#d9e5e5';g.beginPath();g.moveTo(left,y);g.lineTo(right,y);g.stroke();g.fillText(specific?v.toFixed(2):fmt(v),left-6,y+4)}
 g.font='10px system-ui';g.textAlign='center';for(let h0 of [0,6,12,18,24])g.fillText(String(h0).padStart(2,'0')+':00',X(Math.min(287,h0*12)),bottom+18);
 // Dashed printed trace stays distinguishable if both façade curves coincide.
 for(const a of [...A].reverse()){g.beginPath();g.strokeStyle=a.color;g.lineWidth=focus==='all'||focus===a.id?2.5:1.4;g.globalAlpha=focus==='all'||focus===a.id?1:.42;g.setLineDash(a.id==='printed'?[7,5]:a.id==='verticalW'?[2,4]:[]);sim.rows.forEach((r,i)=>{const x=X(i),y=Y(val(r,a));if(i===0)g.moveTo(x,y);else g.lineTo(x,y)});g.stroke()}
 g.globalAlpha=1;g.setLineDash([3,4]);g.strokeStyle='#344f60';g.beginPath();g.moveTo(X(idx),top);g.lineTo(X(idx),bottom);g.stroke();g.setLineDash([]);
 for(const a of A){g.fillStyle=a.color;g.beginPath();g.arc(X(idx),Y(val(sim.rows[idx],a)),3.5,0,Math.PI*2);g.fill()}
 set('chart-unit',specific?'AC power per rated kWp (kW/kWp)':'Estimated AC power (kW)');
}
function sync(){const r=sim.rows[idx];set('time-label',hour(idx));if($('time'))$('time').value=idx;set('date-time',date(cfg.day)+' · '+hour(idx)+' MYT');set('sun-elev',r.sun.elevation>0?fmt(r.sun.elevation,1)+'°':'Below horizon');set('sun-az',r.sun.elevation>0?fmt(r.sun.azimuth)+'°':'—');set('ghi',fmt(r.weather.ghi)+' W/m²');set('total-ac',fmt(r.ac,2)+' kW');set('total-dc',fmt(r.dc,2)+' kW');set('daily-ac',fmt(sim.ac,1)+' kWh');set('ar-summary','AC '+fmt(r.ac,2)+' kW · day '+fmt(sim.ac,1)+' kWh');set('mode-note',focusText[focus]);set('play',playing?'Pause day':'Play day');set('motion',motion?'Pause flows':'Resume flows');
 for(const a of A){const q=r.data[a.id],t=sim.totals[a.id];set(a.id+'-ac',fmt(q.ac,2)+' kW');set(a.id+'-poa',fmt(q.poa)+' W/m²');set(a.id+'-daily',fmt(t.ac,1)+' kWh');set(a.id+'-yield',fmt(t.yield,2)+' kWh/kWp');set(a.id+'-norm',fmt(q.normalized,2)+' kW/kWp');set(a.id+'-temp',fmt(q.cell,1)+'°C');set(a.id+'-angle',r.sun.up>0?fmt(q.incidence)+'°':'—');if($(a.id+'-bar'))$(a.id+'-bar').style.width=(sim.ac?100*t.ac/sim.ac:0)+'%';set(a.id+'-share',sim.ac?fmt(100*t.ac/sim.ac,1)+'%':'0%')}
 for(const k of keys){if($(k))$(k).value=cfg[k];set(k+'-out',k==='day'?date(cfg.day):fmt(cfg[k])+' '+labels[k]);}
 document.querySelectorAll('[data-focus]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.focus===focus)));document.querySelectorAll('[data-preset]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.preset===preset)));document.querySelectorAll('[data-chart]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.chart===chartMode)));
 comp?.refresh(r);chart()
}
function recalc(){sim=E.simulate(cfg);sync()}
function move(){if(!model)return;model.object3D.scale.setScalar(base*zoom);model.object3D.rotation.y=rotation*Math.PI/180}
function jump(i){idx=Math.round(Math.max(0,Math.min(287,i)));clock=0;sync()}
function bind(){model=$('model');base=+model.dataset.scale;rotation=+model.dataset.rotation;model.addEventListener('loaded',move,{once:true});if(model.hasLoaded)move();
 keys.forEach(k=>$(k).addEventListener('input',()=>{cfg[k]=+$(k).value;preset='custom';recalc()}));
 document.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{focus=b.dataset.focus;if(!document.body.classList.contains('ar-page')){if(focus==='verticalNE')rotation=-98;else if(focus==='verticalW')rotation=127;move()}sync()});
 document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{preset=b.dataset.preset;cfg.cloud={clear:0,part:50,overcast:100}[preset];recalc()});
 document.querySelectorAll('[data-chart]').forEach(b=>b.onclick=()=>{chartMode=b.dataset.chart;chart();document.querySelectorAll('[data-chart]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.chart===chartMode)))});
 $('time').oninput=()=>{playing=false;jump(+$('time').value)};$('morning').onclick=()=>{playing=false;jump(108)};$('noon').onclick=()=>{playing=false;jump(156)};$('afternoon').onclick=()=>{playing=false;jump(204)};
 $('play').onclick=()=>{if(idx===287&&!playing)idx=0;playing=!playing;clock=0;sync()};$('motion').onclick=()=>{motion=!motion;sync()};
 $('left').onclick=()=>{rotation-=18;move()};$('right').onclick=()=>{rotation+=18;move()};$('minus').onclick=()=>{zoom=Math.max(.5,zoom/1.12);move()};$('plus').onclick=()=>{zoom=Math.min(1.65,zoom*1.12);move()};$('reset').onclick=()=>{rotation=+model.dataset.rotation;zoom=1;move()};
 const gs=$('model-gesture-surface'),isAR=document.body.classList.contains('ar-page'),qr=$('quick-reset');
 if(gs&&window.SELLGestures){
  const control=SELLGestures.attach(gs,{enabled:()=>!isAR||tracking,rotate:d=>{rotation+=d;move()},zoom:f=>{zoom=Math.max(0.5,Math.min(1.65,zoom*f));move()},reset:()=>$('reset').click()});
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
 $('reset-inputs').onclick=()=>{cfg={...E.defaults};preset='clear';playing=false;recalc()};
 if($('chart')&&window.ResizeObserver)new ResizeObserver(chart).observe($('chart'));sync();
}
const T=window.THREE;
if(window.AFRAME)AFRAME.registerComponent('solar-lab',{
 init(){comp=this;this.ready=false;this.groups=Object.fromEntries(A.map(a=>[a.id,[]]));this.fx=new T.Group();this.el.object3D.add(this.fx);this.rays=[];this.flows=[];this.cards=[];
 const raygeo=new T.BoxGeometry(.13,.13,1.5),gold=new T.MeshBasicMaterial({color:0xffbf40}),sphere=new T.SphereGeometry(.24,8,6);
 const palette={roof:0x14d1bd,printed:0xf8b23a,verticalNE:0x76baff,verticalW:0xbd88e9};
 const targets={roof:[[ -17,14,0],[-9,14.5,5],[0,14.8,0],[9,15,-4],[18,15,5],[23,14,0]],printed:[[22.1,5,2.5],[22.1,7.5,4.8],[22.1,5.2,8.8]],verticalNE:[[22.8,4.2,-10.34],[23.84,6,-9.30],[24.85,7.7,-8.29]],verticalW:[[-25.14,4.2,-7],[-25.14,6,-5.65],[-25.14,7.7,-4.2]]};
 for(const a of A){const points=targets[a.id],material=new T.MeshBasicMaterial({color:palette[a.id]});
  for(let i=0;i<points.length*4;i++){const target=new T.Vector3(...points[i%points.length]),o=new T.Mesh(raygeo,gold);this.fx.add(o);this.rays.push({id:a.id,target,o,off:(i*.183)%1,j:i})}
  const start=new T.Vector3(...points[Math.floor(points.length/2)]),end=new T.Vector3(17,2.8,12),middle=new T.Vector3(start.x,2.8,start.z);const path=new T.CatmullRomCurve3([start,middle,end]);const tube=new T.Mesh(new T.TubeGeometry(path,20,.075,4,false),new T.MeshBasicMaterial({color:palette[a.id],transparent:true,opacity:.65}));this.fx.add(tube);
  for(let i=0;i<7;i++){const dot=new T.Mesh(sphere,material);this.fx.add(dot);this.flows.push({id:a.id,path,dot,off:i/7,tube})}
 }
 const cardData=[['roof','A · Roof canopy',[-7,18.4,-1]],['printed','B · Printed PV',[28,7,9]],['verticalNE','C1 · BIPV NE',[28,11,-10]],['verticalW','C2 · BIPV W',[-29,10,-6]]];
 for(const [id,title,pos] of cardData){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=144;const ctx=canvas.getContext('2d');const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const o=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:false}));o.position.set(...pos);o.scale.set(12.5,3.515625,1);o.renderOrder=20;this.fx.add(o);this.cards.push({id,title,canvas,ctx,tex,o,last:''})}
 this.el.addEventListener('model-loaded',()=>{const mesh=this.el.getObject3D('mesh');mesh.traverse(o=>{if(!o.isMesh)return;let k=null;if(/^roof__PV.*(?:laminate|alternate)/i.test(o.name)||o.name.startsWith('roof__Translucent'))k='roof';else if(o.name.startsWith('sign__Printed'))k='printed';else if(o.name.startsWith('stairs__PV_NE_active'))k='verticalNE';else if(o.name.startsWith('stairs__PV_W_active'))k='verticalW';if(k){o.material=o.material.clone();o.userData.originalMap=o.material.map;o.userData.originalTransparent=o.material.transparent;o.userData.originalOpacity=o.material.opacity;o.userData.originalColor=o.material.color?.clone();o.userData.originalEmissive=o.material.emissive?.clone();o.userData.originalEmissiveIntensity=o.material.emissiveIntensity;if(k==='roof'&&o.material.roughness!==undefined){o.material.roughness=.7;o.material.metalness=.1}this.groups[k].push(o)}});this.ready=Object.values(this.groups).every(x=>x.length>0);set('model-status',this.ready?'Interactive 3D ready':'Model parts need review');this.refresh(sim.rows[idx])});
 this.el.addEventListener('model-error',()=>set('model-status','Model failed to load — check assets.'));
 },
 refresh(r){if(!this.ready)return;
 for(const a of A){const active=focus==='all'||focus===a.id,level=Math.min(1,r.data[a.id].poa/1000);for(const o of this.groups[a.id]){const m=o.material;if(m.emissive){if(focus===a.id)m.emissive.setHex(paletteColor(a.id));else m.emissive.copy(o.userData.originalEmissive);m.emissiveIntensity=focus===a.id?.30:o.userData.originalEmissiveIntensity}const transparent=!active||o.userData.originalTransparent;if(m.transparent!==transparent){m.transparent=transparent;m.needsUpdate=true}m.opacity=active?o.userData.originalOpacity:.25;}
 for(const item of this.rays.filter(x=>x.id===a.id))item.o.visible=active&&item.j<Math.ceil(level*targetsLength(a.id)*4)&&level>.01;
 for(const item of this.flows.filter(x=>x.id===a.id)){item.dot.visible=active&&r.data[a.id].ac>.015;item.tube.visible=active&&r.data[a.id].ac>.015;}
 }
 for(const c of this.cards){const a=A.find(a=>a.id===c.id),text=fmt(r.data[c.id].ac,2)+' kW AC',active=focus==='all'||focus===c.id;c.o.visible=active;const key=text+' '+active;if(key!==c.last){c.last=key;c.ctx.clearRect(0,0,512,144);c.ctx.fillStyle=a.color;c.ctx.fillRect(0,0,512,144);c.ctx.fillStyle='#fff';c.ctx.font='bold 32px system-ui';c.ctx.fillText(c.title,20,48);c.ctx.font='bold 49px system-ui';c.ctx.fillText(text,20,111);c.tex.needsUpdate=true;}
 }
 },
 tick(t,dt){if(!this.ready)return;const active=!document.body.classList.contains('ar-page')||tracking;if(active&&playing){clock+=Math.min(dt,100);if(clock>=135){clock=0;if(idx<287){idx++;sync()}else{playing=false;sync()}}}if(active&&motion)phase+=Math.min(dt,100)/1000;
 for(const x of this.rays){const k=1-((phase*.48+x.off)%1),r=sim.rows[idx],sun=r.sun,dir=r.data[x.id].direct>5?new T.Vector3(sun.east,sun.up,-sun.north):new T.Vector3(.12,1,.15);x.o.position.copy(x.target).addScaledVector(dir,7*k+.35);x.o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir.normalize())}
 for(const x of this.flows)x.dot.position.copy(x.path.getPointAt((phase*.26+x.off)%1))
 }
});
function paletteColor(id){return {roof:0x14d1bd,printed:0xf8b23a,verticalNE:0x76baff,verticalW:0xbd88e9}[id]}
function targetsLength(id){return id==='roof'?6:3}
window.LAB={setTracking:x=>tracking=!!x,state:()=>({cfg,focus,idx,playing,motion,chartMode,sim})};document.addEventListener('DOMContentLoaded',bind);
})();
