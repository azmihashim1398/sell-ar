(()=>{'use strict';
const $=id=>document.getElementById(id),E=window.PVEngine,keys=Object.keys(E.defaults);let cfg={...E.defaults},mode='generation',selected='ne',preset='sun',motion=true,tracking=false,zoom=1,rotation=-14,phase=0,model,component;
const fmt=(n,d=0)=>n.toLocaleString('en-GB',{maximumFractionDigits:d,minimumFractionDigits:d}),set=(id,t)=>{if($(id))$(id).textContent=t};
const units={beam:'W/m²',bearing:'°',elevation:'°',vlt:'%',shgc:'%',diffuse:'W/m²',temp:'°C',lux:'lx',efficiency:'%'};
const modes={generation:['Electricity from the façade','Direct and diffuse sunlight reaches the PV cells. Green beads move along the three active PV rows, join the side collector and descend to the conceptual inverter. The upper and lower architectural glazing does not generate electricity.'],daylight:['Light through the glazing','The reported 14% visible light transmission allows some visible light through the PV laminate. Blue streaks illustrate visible light passing through the active PV glazing; indoor illuminance depends on geometry and other factors.'],layers:['Inside a BIPV laminate','Exploded glass / encapsulant / PV cell / encapsulant / glass. Layer thickness and spacing are exaggerated; the precise manufacturer laminate stack is not verified.']};
function sync(){const r=E.calculate(cfg,selected),t=E.towers[selected],ne=E.calculate(cfg,'ne'),west=E.calculate(cfg,'west');
 set('tower-name',t.name+' · '+t.bearing+'°');set('tower-stage',t.name+' · conceptual stairwell');set('incidence',fmt(r.incidence,1)+'°');set('ne-ac',fmt(ne.ac,2)+' kW');set('west-ac',fmt(west.ac,2)+' kW');set('combined-ac',fmt(ne.ac+west.ac,2)+' kW');
 set('trial-peak',fmt(r.trialPeak,2)+' kWp');set('trial-ac',fmt(r.trialAC,2)+' kW');set('trial-lux',fmt(r.trialLux)+' lx');set('trial-heat',fmt(r.trialHeat,2)+' kW');set('ref-ac',fmt(r.ac,2)+' kW');set('ref-lux',fmt(r.transmitted)+' lx');
 document.querySelectorAll('[data-legend-mode]').forEach(x=>x.hidden=x.dataset.legendMode!==mode);
 document.querySelectorAll('[data-tower]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.tower===selected)));
 for(const k of keys){if($(k))$(k).value=cfg[k];set(k+'-out',fmt(cfg[k])+' '+units[k])}
 set('ar-summary',t.name+' · DC '+fmt(r.dc,2)+' kW · Light at glass '+fmt(r.transmitted)+' lx');set('dc',fmt(r.dc,2)+' kW');set('ac',fmt(r.ac,2)+' kW');set('poa',fmt(r.poa)+' W/m²');set('transmitted',fmt(r.transmitted)+' lx');set('per-module',fmt(r.perModule)+' W');set('temp-factor',fmt(r.temperatureFactor*100,1)+'%');set('direct',fmt(r.direct)+' W/m²');set('mode-title',modes[mode][0]);set('mode-note',modes[mode][1]);set('motion',motion?'Pause animation':'Resume animation');
 document.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===mode)));document.querySelectorAll('[data-preset]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.preset===preset)));
 if($('meter')){$('meter').style.width=Math.min(100,r.dc/t.peak*100)+'%';$('meter').parentElement.setAttribute('aria-valuenow',Math.round(Math.min(100,r.dc/t.peak*100)))}
 component?.apply();
}
function move(){if(!model)return;const s=Number(model.dataset.scale)||1;model.object3D.scale.setScalar(s*zoom);model.object3D.rotation.y=rotation*Math.PI/180}
function bind(){model=$('model');rotation=+model.dataset.rotation;model.addEventListener('loaded',move,{once:true});if(model.hasLoaded)move();
 keys.forEach(k=>$(k).addEventListener('input',()=>{cfg[k]=+$(k).value;preset='custom';sync()}));
 document.querySelectorAll('[data-tower]').forEach(x=>x.onclick=()=>{selected=x.dataset.tower;sync()});
 $('reset-design').onclick=()=>{cfg.vlt=14;cfg.shgc=40;sync()};
 document.querySelectorAll('[data-mode]').forEach(x=>x.onclick=()=>{mode=x.dataset.mode;rotation=mode==='layers'?-52:mode==='daylight'?-32:+model.dataset.rotation;move();sync()});
 document.querySelectorAll('[data-preset]').forEach(x=>x.onclick=()=>{cfg={...E.presets[x.dataset.preset],vlt:cfg.vlt,shgc:cfg.shgc};preset=x.dataset.preset;sync()});
 $('motion').onclick=()=>{motion=!motion;sync()};$('left').onclick=()=>{rotation-=20;move()};$('right').onclick=()=>{rotation+=20;move()};$('minus').onclick=()=>{zoom=Math.max(.5,zoom/1.15);move()};$('plus').onclick=()=>{zoom=Math.min(1.8,zoom*1.15);move()};$('reset').onclick=()=>{zoom=1;rotation=mode==='layers'?-52:mode==='daylight'?-32:+model.dataset.rotation;move()};
 const gs=$('model-gesture-surface'),isAR=document.body.classList.contains('ar-page'),qr=$('quick-reset');
 if(gs&&window.SELLGestures){
  const control=SELLGestures.attach(gs,{enabled:()=>!isAR||tracking,rotate:d=>{rotation+=d;move()},zoom:f=>{zoom=Math.max(0.5,Math.min(1.8,zoom*f));move()},reset:()=>$('reset').click()});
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
 sync()}
const v=(x,y,z)=>new THREE.Vector3(x,z,-y);
if(window.AFRAME)AFRAME.registerComponent('pv-model',{
 init(){component=this;this.ready=false;this.fx=new THREE.Group();this.el.object3D.add(this.fx);this.dots=[];this.sun=[];this.light=[];this.labels=[];
 const sphere=new THREE.SphereGeometry(.095,9,7),gold=new THREE.MeshBasicMaterial({color:0xf4ad37}),greenDC=new THREE.MeshBasicMaterial({color:0x07946e}),blueLight=new THREE.MeshBasicMaterial({color:0x1b8de3,transparent:true,opacity:.90});
 const stick=new THREE.BoxGeometry(.065,.065,.39);
 for(let i=0;i<32;i++){let o=new THREE.Mesh(stick,gold);this.fx.add(o);this.sun.push({o,x:-2.1+4.2*((i*.618)%1),y:-1.32+4.02*((i*.3819)%1),off:(i*.127)%1})}
 for(let i=0;i<20;i++){const o=new THREE.Mesh(stick,blueLight);this.fx.add(o);this.light.push({o,x:-1.6+3.2*((i*.618)%1),y:-1.24+3.88*((i*.3819)%1),off:(i*.23)%1})}
 const rowHeights=[-1.30,.07,1.44],routes=rowHeights.map(z=>{
  const points=[v(-2.35,-1.50,z),v(2.64,-1.50,z),v(2.64,-1.50,-3.35),v(3.08,-.40,-3.35)];
  const lens=[0];points.slice(1).forEach((p,i)=>lens.push(lens[i]+p.distanceTo(points[i])));return {points,lens};
 });
 for(let i=0;i<18;i++){const o=new THREE.Mesh(sphere,greenDC);this.fx.add(o);this.dots.push({o,route:routes[i%3],off:((Math.floor(i/3)/6)+(i%3)*.11)%1})}
 const labelDefs=[['12 PV modules',v(-.25,-1.6,4.60),'#10394d','generation'],['DC → inverter',v(3.0,-.65,-2.65),'#08786b','generation'],['14% VLT at PV',v(-.15,-1.6,4.60),'#16576e','daylight'],['Stairwell',v(0,.6,-.8),'#16576e','daylight'],['Front glass',v(-2.0,-1.54,3.50),'#166171','layers'],['PV cells',v(0,-.08,3.97),'#0c3652','layers'],['Rear glass',v(2.02,1.45,3.55),'#166171','layers']];
 for(const [s,pos,col,m] of labelDefs){const cn=document.createElement('canvas');cn.width=384;cn.height=100;const g=cn.getContext('2d');g.fillStyle=col;g.fillRect(0,9,384,82);g.font='bold 36px system-ui';g.fillStyle='white';g.textAlign='center';g.textBaseline='middle';g.fillText(s,192,50);const tex=new THREE.CanvasTexture(cn);tex.colorSpace=THREE.SRGBColorSpace;const o=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));o.scale.set(2.65,.69,1);o.position.copy(pos);o.renderOrder=20;this.fx.add(o);this.labels.push({o,m})}
 this.el.addEventListener('model-loaded',()=>{const mesh=this.el.getObject3D('mesh');this.tower=mesh.getObjectByName('Tower');this.laminate=mesh.getObjectByName('Laminate');this.ready=!!this.tower&&!!this.laminate;set('model-status',this.ready?'Interactive 3D ready':'Model groups missing');this.apply()});
 this.el.addEventListener('model-error',()=>set('model-status','Model failed to load — check assets.'));
 },
 apply(){if(!this.ready)return;const r=E.calculate(cfg,selected);this.tower.visible=mode!=='layers';this.laminate.visible=mode==='layers';
 this.labels.forEach(x=>x.o.visible=x.m===mode);this.sun.forEach((x,i)=>x.o.visible=mode==='generation'&&r.direct>1&&i<Math.ceil(r.direct/25));this.dots.forEach((x,i)=>x.o.visible=mode==='generation'&&r.dc>.01&&i<Math.max(3,Math.ceil(r.dc*2.4)));this.light.forEach((x,i)=>x.o.visible=mode==='daylight'&&r.transmitted>0&&i<Math.min(20,Math.ceil(cfg.lux/2500)));},
 tick(t,dt){if(!this.ready)return;const active=!document.body.classList.contains('ar-page')||tracking;if(active&&motion)phase+=Math.min(dt,100)/1000;
 const theta=(cfg.bearing-E.towers[selected].bearing)*Math.PI/180,e=cfg.elevation*Math.PI/180,dir=new THREE.Vector3(Math.sin(theta)*Math.cos(e),Math.sin(e),Math.cos(theta)*Math.cos(e));for(const x of this.sun){let k=1-((phase*.45+x.off)%1);x.o.position.set(x.x+2.4*k*dir.x,x.y+2.4*k*dir.y,1.43+2.4*k*dir.z);x.o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir)}
 for(const x of this.light){const k=(phase*.36+x.off)%1;x.o.position.set(x.x,x.y,1.38-k*2.55)}
 for(const x of this.dots){const {points,lens}=x.route,len=lens.at(-1),dist=(phase*2.5+x.off*len)%len;let i=1;while(i<lens.length-1&&dist>lens[i])i++;x.o.position.copy(points[i-1]).lerp(points[i],(dist-lens[i-1])/(lens[i]-lens[i-1]))}
 }
});
window.PV={setTracking:x=>{tracking=!!x},state:()=>({cfg,mode,selected,preset,motion,results:E.calculate(cfg,selected)})};document.addEventListener('DOMContentLoaded',bind);
})();
