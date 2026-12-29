/* SELL-AR V2: local A-Frame + Three.js. All routes are conceptual, not simulation output. */
(() => {
'use strict';
const T=AFRAME.THREE;
const data={
 architecture:{kicker:'FULL BUILDING',title:'A living laboratory',category:'ARCHITECTURE',description:'Explore the drawing-based massing of the Sustainable Energy Living Lab, from its ground floor to the raised solar canopy and angled glazed stair tower.',facts:[['46.8 × 20.4 m','Structural grid dimensions'],['15.6 m','Ground floor datum to high canopy level']],steps:['Rotate the model to inspect both long elevations.','Identify the solar roof, printed façade, windows and sheltered terrace.','Choose any energy system for a focused explanation.'],evidence:'Architectural tender drawings KD02–KD11 and WS01, August 2020. Dimensions are design values; façade details and ground-floor layout are approximate.',legend:[['#2c526d','Drawing-based geometry']]},
 solar:{kicker:'RENEWABLE GENERATION',title:'Solar canopy',category:'SOLAR PV',description:'The elevated building-integrated photovoltaic canopy collects sunlight, generates DC electricity and provides shelter. Inverters convert DC electricity into usable AC for the building.',facts:[['167.6 kWp','Reported canopy design capacity'],['8°','Roof fall in drawing KD08']],steps:['Sunlight reaches the photovoltaic cells.','Solar cells convert radiation into DC electricity.','The inverter converts DC to AC for building loads.'],evidence:'Reported design: 453 modules, approximately 950 m². Model panel grid is schematic. Arrows represent conceptual energy flow; equipment location and wiring are not surveyed.',legend:[['#f5a900','Sunlight'],['#009f7c','Electrical path']],capacity:167.6},
 facade:{kicker:'BUILDING-INTEGRATED PV',title:'Printed photovoltaic façade',category:'SOLAR PV',description:'The solar façade serves as an architectural sign and generates electricity. Printing on the solar module surface changes appearance while retaining its photovoltaic function.',facts:[['4.5 kWp','Reported design capacity'],['45 m²','Drawing wall area: 9 m × 5 m']],steps:['Sunlight falls on the vertical printed modules.','Cells produce DC power; orientation and shading influence output.','An inverter converts electricity for AC loads.'],evidence:'Project presentation and KD11 right elevation; 18 modules reported in the design. The displayed artwork is a supplied design reference, not a verified photo of the installed sign.',legend:[['#f5a900','Sunlight'],['#009f7c','Electrical path']],capacity:4.5,related:['https://azmihashim1398.github.io/sell-ar/station01.html','Explore Station 01 ↗']},
 daylight:{kicker:'PASSIVE DESIGN',title:'Daylight & solar shading',category:'THERMAL / LIGHTING',description:'Glazing admits useful daylight. Horizontal light shelves can redirect light toward the ceiling while shading part of the opening. External shading can reduce direct solar gain, lowering the cooling load.',facts:[['North / south','Long façades per project documents'],['Passive','Conceptual control of light and heat']],steps:['Daylight enters the window opening.','Light shelves help redirect daylight deeper into the interior.','Shade can reduce direct gain; controlled electric lighting may use less energy.'],evidence:'Envelope and shelf arrangement based on elevations and WS01 wall section. Rays are schematic; no measured lux, temperature, cooling saving or daylight simulation.',legend:[['#e7ad13','Useful daylight'],['#df6b34','Solar heat intercepted']]},
 xray:{kicker:'CONCEALED COOLING',title:'TABS slab cooling',category:'ACTIVE COOLING / X-RAY',description:'Thermally activated building systems circulate cooled water through embedded pipes. Heat moves from occupied spaces into the slab and is carried away in the water.',facts:[['Radiant + convective','Room-to-slab heat exchange'],['Water loop','Illustrative supply and return']],steps:['Heat transfers from the room to the cooler slab.','Embedded water pipes absorb heat from the concrete.','Warmer return water carries heat back to the cooling plant.'],evidence:'The building-specific model does not contain verified pipe routes. Cyan and orange loops, flow direction and heat arrows are illustrative; no flow rate or cooling capacity is inferred.',legend:[['#008fcf','Cool water / circulation'],['#e76929','Room heat / warmer return']],related:['https://azmihashim1398.github.io/sell-ar/station02/','Explore Station 02 ↗']},
 ventilation:{kicker:'PASSIVE DESIGN',title:'Ventilated canopy',category:'ROOF VENTILATION',description:'The raised canopy shelters the open upper terrace and permits outdoor air to pass beneath the roof, helping limit heat build-up in the shaded space.',facts:[['85.00 m','Second-floor design level'],['92.80 m','Highest roof design level']],steps:['The canopy intercepts direct sunlight.','The air gap permits air movement under the roof.','Openings allow air to enter and leave; the direction varies with weather.'],evidence:'Roof section KD08; airflow paths are conceptual only. No wind speed, ventilation rate or temperature reduction is calculated.',legend:[['#17a5ac','Possible air movement']]},
 exploded:{kicker:'LAYER INSPECTION',title:'Exploded building',category:'SYSTEMS & STRUCTURE',description:'Separate the functional layers to see the relationship between the solar canopy, steel support, plant spaces, open terrace, occupied levels and envelope.',facts:[['+4.0 m','First floor relative to ground'],['+7.8 m','Second floor relative to ground'],['+10.8 m','Plant level relative to ground']],steps:['Move the layer separation slider.','Rotate the model to inspect the different parts.','Return the slider to zero to reassemble the building.'],evidence:'Functional separation is an educational visualisation, not construction or disassembly sequencing. Columns, stair towers and facade are moved separately to expose internal spaces.',legend:[['#204a6c','PV canopy'],['#7c9ba8','Steel and structural layers'],['#d3a057','Tower / façade']]},
 performance:{kicker:'ANNUAL DESIGN BALANCE',title:'Net zero energy target',category:'ENERGY PERFORMANCE',description:'The project combines energy-efficient measures with on-site PV generation. The reported annual design generation exceeds the estimated annual building electricity consumption.',facts:[['181 kWp','Reported total PV design capacity'],['2.08×','Design generation / consumption ratio']],steps:['Reduce the building energy demand through efficient design.','Generate renewable electricity on site.','Compare annual generation and consumption using verified meter data when available.'],evidence:'220 MWh/year generation and 106 MWh/year consumption are design estimates from the UniKL project presentation, not measurements. No live data is connected.',legend:[['#009f7c','Generation (conceptual)'],['#477ea7','Building demand (conceptual)']]}
};
const offsets={site:[0,0,0],ground:[0,0,0],envelope0:[0,0,0],first:[0,5,0],envelope1:[0,5,0],interior:[0,5,0],terrace:[0,11,0],plant:[0,15,0],steel:[0,21,0],roof:[0,26,0],columns:[-8,2,0],stairs:[7,2,-5],sign:[9,5,2],shelves:[0,4,6]};
const focusGroups={solar:['roof'],facade:['sign'],daylight:['shelves','envelope0','envelope1'],ventilation:['roof','steel','terrace'],performance:['roof','sign']};
const SUN=0xffb21a, ELEC=0x009d76, WATER=0x00a1da, HEAT=0xef7038, AIR=0x12aab4, DEMAND=0x477ea7;
AFRAME.registerComponent('explorer-model',{
 init(){this.mode='architecture';this.running=true;this.separation=.7;this.time=0;this.rate=1;this.records=[];this.paths=[];this.effects=new T.Group();this.effects.name='Illustrative energy paths';this.el.object3D.add(this.effects);this.el.addEventListener('model-loaded',()=>{const model=this.el.getObject3D('mesh');model.traverse(o=>{if(!o.isMesh)return;const g=o.name.split('__')[0];o.material=o.material.clone();this.records.push({o,g,base:o.material.clone(),origin:o.position.clone(),target:o.position.clone()})});this.setMode(this.mode);this.el.emit('explorer-ready',{meshes:this.records.length})})},
 clear(){for(const child of [...this.effects.children]){child.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});this.effects.remove(child)}this.paths=[]},
 route(points,color,r=.13,speed=.3,count=3,head=true){const vs=points.map(p=>new T.Vector3(...p));const curve=new T.CurvePath();for(let i=1;i<vs.length;i++)curve.add(new T.LineCurve3(vs[i-1],vs[i]));const line=new T.Mesh(new T.TubeGeometry(curve,Math.max(20,vs.length*8),r,6,false),new T.MeshBasicMaterial({color,transparent:true,opacity:.82}));this.effects.add(line);if(head){const dir=vs.at(-1).clone().sub(vs.at(-2)).normalize();const arrow=new T.Mesh(new T.ConeGeometry(r*3.5,r*6,10),new T.MeshBasicMaterial({color}));arrow.position.copy(vs.at(-1)).addScaledVector(dir,-r*2.5);arrow.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);this.effects.add(arrow)}const dots=[];for(let i=0;i<count;i++){const d=new T.Mesh(new T.SphereGeometry(r*2.6,8,6),new T.MeshBasicMaterial({color}));this.effects.add(d);dots.push(d)}this.paths.push({curve,dots,speed})},
 setMode(mode){this.mode=mode;this.rate=1;this.effects.visible=true;this.clear();const focus=focusGroups[mode]||[];
  for(const r of this.records){const {o,g,base}=r,m=o.material; o.visible=true;m.color.copy(base.color);m.emissive.copy(base.emissive);m.emissiveIntensity=base.emissiveIntensity;m.transparent=base.transparent;m.opacity=base.opacity;m.depthWrite=base.depthWrite;
   if(mode==='xray'){
    if(['roof','steel','plant','sign','stairs','shelves'].includes(g))o.visible=false;
    if(['envelope0','envelope1','columns','interior','terrace','first'].includes(g)){m.transparent=true;m.opacity=g==='first'?.22:.12;m.depthWrite=false}
   }else if(mode==='ventilation'&&g==='roof'){m.transparent=true;m.opacity=.30;m.depthWrite=false}
   else if(mode==='daylight'&&['roof','steel','terrace','envelope1'].includes(g)){m.transparent=true;m.opacity=g==='envelope1'?.34:.18;m.depthWrite=false}
   else if(focus.length&&!focus.includes(g)&&g!=='site'){m.color.multiplyScalar(.52)}
   if(focus.includes(g)&&mode!=='daylight'&&mode!=='ventilation'){m.emissive.setHex(0x086c58);m.emissiveIntensity=.12}
   m.needsUpdate=true;
  }
  this.setSeparation(this.separation);
  const P=(p,c,r=.15,s=.35,n=3,h=true)=>this.route(p,c,r,s,n,h);
  if(mode==='solar'||mode==='performance'){
   for(const x of [-14,-2,11]) for(const z of [-5,4]) {const y=15.6-(z+12.33)*Math.tan(8*Math.PI/180);P([[x+4,y+8,z-3],[x,y+.20,z]],SUN,.19,.32,2)}
   P([[5,14.0,-3],[5,14.0,11],[5,10.0,11],[5,6.0,11],[11,6,11]],ELEC,.20,.28,4);
   if(mode==='performance')P([[11,6,11],[11,3.1,11],[0,3.1,11],[-10,3.1,11]],DEMAND,.18,.28,4)
  }
  if(mode==='facade'){
   for(const z of [3,6,9])P([[31,12,z],[22.2,6.4,z]],SUN,.19,.3,2);
   P([[22.2,5.1,6],[22.2,3.1,6],[22.2,2,10],[18,2,10]],ELEC,.19,.3,3)
  }
  if(mode==='daylight'){
   for(const x of [-12,-4,4,12]){P([[x,8.1,17],[x,6.0,10.7],[x,7.1,8],[x,7.2,4]],SUN,.16,.28,3);P([[x+2,13,18],[x+2,6.0,11]],HEAT,.16,.30,2)}
  }
  if(mode==='xray'){
   for(let i=0;i<4;i++){const x=-18+i*10;let p=[];for(let j=0;j<6;j++){const z=3+j*1.15;p.push([x+(j%2?7.5:0),3.86,z],[x+(j%2?0:7.5),3.86,z])}P(p,WATER,.12,.17,5,false);P([p.at(-1),[x,3.86,10.7],[x,3.5,10.7]],HEAT,.14,.45,2);for(const z of [4.5,7.7])P([[x+3.7,.65,z],[x+3.7,3.66,z]],HEAT,.17,.36,2)}
  }
  if(mode==='ventilation'){for(const x of [-14,-5,4,13])P([[x,9.6,14],[x,9.8,6],[x,10.1,-4],[x,10.2,-13]],AIR,.22,.28,4)}
  this.updateDots()
 },
 setIrradiance(G){this.rate=G/1000;this.effects.visible=G>0},
 setSeparation(v){this.separation=v;for(const r of this.records){const q=this.mode==='exploded'?(offsets[r.g]||[0,0,0]):[0,0,0];r.target.copy(r.origin).addScaledVector(new T.Vector3(...q),v)}},
 updateDots(){for(const p of this.paths)p.dots.forEach((d,i)=>d.position.copy(p.curve.getPointAt((this.time*p.speed+i/p.dots.length)%1)))},
 tick(t,dt){const delta=Math.min(dt||0,100);for(const r of this.records)r.o.position.lerp(r.target,1-Math.exp(-delta/140));if(this.running){this.time+=delta/1000*this.rate;this.updateDots()}}
});
document.addEventListener('DOMContentLoaded',()=>{
 const $=id=>document.getElementById(id),model=$('model'),stage=$('stage'),camera=$('camera'),ar=document.body.classList.contains('ar-v2');
 let mode='architecture',running=true,ready=false,theta=.82,elev=.46,zoom=1,sep=.7;
 const comp=()=>model.components['explorer-model'];
 function cameraView(){if(ar){const spread=mode==='exploded'?sep:0;const scale=.0100*zoom/(1+.28*spread);model.object3D.scale.setScalar(scale);model.object3D.rotation.set(Math.max(.12,Math.min(1.25,1.0-elev)),-theta,0,'YXZ');model.object3D.position.set(0,-.04-spread*.055,.05);return}let aspect=Math.max(.5,stage.clientWidth/Math.max(1,stage.clientHeight));let spread=mode==='exploded'?sep:0;let distance=(aspect>=1.15?100:112)*Math.max(1,1/aspect)*(1+spread*.26)/zoom;const center=new T.Vector3(mode==='facade'?3:0,4.5+spread*14,0);const p=new T.Vector3(Math.sin(theta)*Math.cos(elev)*distance,Math.sin(elev)*distance,Math.cos(theta)*Math.cos(elev)*distance).add(center);camera.object3D.position.copy(p);camera.object3D.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(p,center,new T.Vector3(0,1,0)))}
 function updatePower(){const f=data[mode];if(!f.capacity)return;let G=Number($('irradiance').value);$('irradiance-value').textContent=G+' W/m²';$('power-value').textContent=(f.capacity*G/1000).toFixed(2)+' kW';comp()?.setIrradiance(G)}
 function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
 function select(k){mode=k;const f=data[k];window.SELLNarration?.setMode(k,f);document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===k)));$('view-kicker').textContent=f.kicker;$('view-title').textContent=k==='architecture'?'Architectural view':f.title;$('category').textContent=f.category;$('feature-title').textContent=f.title;$('description').textContent=f.description;$('evidence').textContent=f.evidence;$('facts').replaceChildren(...f.facts.map(([n,l])=>{const d=el('div',null,'fact');d.append(el('b',n),el('span',l));return d}));$('steps').replaceChildren(...f.steps.map(s=>el('li',s)));$('legend').replaceChildren(...f.legend.map(([c,s])=>{const d=el('span'),dot=el('i');dot.style.background=c;d.append(dot,document.createTextNode(s));return d}));$('calculator').hidden=!f.capacity;$('balance').hidden=k!=='performance';$('explode-control').hidden=k!=='exploded';$('related').hidden=!f.related;if(f.related){$('related').href=f.related[0];$('related').textContent=f.related[1]}$('pause').disabled=['architecture','exploded'].includes(k);$('pause').textContent=running?'Ⅱ Pause animation':'▶ Resume animation';comp()?.setMode(k);updatePower();if(comp())comp().running=running;
   if(k==='facade'){theta=1.02;elev=.30;zoom=1.1}else if(k==='xray'){theta=.57;elev=.68;zoom=1.08}else if(k==='exploded'){theta=.82;elev=.37;zoom=.96}else if(k==='daylight'){theta=.44;elev=.38;zoom=1}else{theta=.82;elev=.46;zoom=1}cameraView();document.body.dataset.mode=k;
 }
 model.addEventListener('explorer-ready',e=>{ready=true;if($('poster'))$('poster').hidden=true;$('load-status').textContent='Interactive 3D ready';document.body.dataset.modelReady='true';document.body.dataset.meshes=String(e.detail.meshes);select(mode)});
 model.addEventListener('model-error',()=>{$('load-status').textContent='3D unavailable · preview only';if($('poster'))$('poster').hidden=false;document.body.dataset.modelReady='error'});
 setTimeout(()=>{if(!ready&&document.body.dataset.modelReady!=='error')$('load-status').textContent='Still loading · check WebGL / network'},15000);
 document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.mode)));
 $('irradiance').addEventListener('input',updatePower);
 $('explode').addEventListener('input',()=>{sep=Number($('explode').value)/100;$('explode-value').textContent=Math.round(sep*100)+'%';comp()?.setSeparation(sep);cameraView()});
 $('pause').onclick=()=>{running=!running;if(comp())comp().running=running;$('pause').textContent=running?'Ⅱ Pause animation':'▶ Resume animation';$('pause').setAttribute('aria-pressed',String(!running))};
 function changeZoom(v){zoom=Math.max(.62,Math.min(1.9,v));cameraView()}
 $('rotate-left').onclick=()=>{theta-=.32;cameraView()};$('rotate-right').onclick=()=>{theta+=.32;cameraView()};$('zoom-in').onclick=()=>changeZoom(zoom*1.13);$('zoom-out').onclick=()=>changeZoom(zoom/1.13);$('reset').onclick=()=>select(mode);
 // Keep the architectural viewer's original orbit, including vertical tilt.
 const interactive=e=>!!e.target?.closest?.('button,a,select,input,textarea,label,[role="button"],.hotspot-panel,.hotspot-tools');
 if(window.SELLGestures){
  const control=SELLGestures.attach(stage,{
   ignore:interactive,
   enabled:()=>!ar||$('tracking-status')?.dataset.found==='true',
   rotate:(dx,dy=0)=>{theta-=dx*.009/.55;elev=Math.max(.1,Math.min(1.42,elev+dy*.007));cameraView()},
   keyRotate:delta=>{theta+=delta*Math.PI/180;cameraView()},
   zoom:factor=>changeZoom(zoom*factor),reset:()=>select(mode)
  });
  if(ar){$('anchor')?.addEventListener('targetLost',control.clear);$('stop-camera')?.addEventListener('click',control.clear)}
 }
 new ResizeObserver(cameraView).observe(stage);
 const requested=new URLSearchParams(location.search).get('mode');select(data[requested]?requested:mode);cameraView();
 document.querySelectorAll('[data-switch]').forEach(a=>a.addEventListener('click',()=>{a.href=a.getAttribute('data-switch')+'?mode='+mode}));
});
})();
