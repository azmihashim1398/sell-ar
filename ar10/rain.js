(()=>{'use strict';
const $=id=>document.getElementById(id),E=window.RainEngine,keys=Object.keys(E.defaults);let cfg={...E.defaults},sim=E.simulate(cfg),idx=99,cut=true,motion=true,playing=false,tracking=false,preset='shower',rotation=0,zoom=1,baseScale=1,model,component,phase=0,clock=0;
const L=n=>Math.round(n).toLocaleString('en-GB')+' L',set=(id,v)=>{if($(id))$(id).textContent=v},hour=n=>String(Math.floor(n/12)).padStart(2,'0')+':'+String((n%12)*5).padStart(2,'0');
function recalc(){sim=E.simulate(cfg);sync()}
function chart(){const c=$('chart');if(!c)return;const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const d=Math.min(2,devicePixelRatio||1);c.width=w*d;c.height=h*d;const g=c.getContext('2d');g.scale(d,d);const left=52,right=w-12,top=15,bottom=h-31,cap=cfg.capacity,X=i=>left+(right-left)*i/287,Y=s=>bottom-(bottom-top)*s/cap;g.font='11px system-ui';g.textAlign='right';g.fillStyle='#526c73';for(let i=0;i<=4;i++){const v=cap*i/4,y=Y(v);g.strokeStyle='#d8e5e3';g.beginPath();g.moveTo(left,y);g.lineTo(right,y);g.stroke();g.fillText(Math.round(v).toLocaleString('en-GB'),left-6,y+4)}
 g.textAlign='center';for(let h0 of [0,6,12,18,24])g.fillText(String(h0).padStart(2,'0')+':00',X(Math.min(287,h0*12)),bottom+18);
 g.fillStyle='#b18be2';sim.rows.forEach((r,i)=>{if(r.overflow>1e-7)g.fillRect(X(i),top,Math.max(1,(right-left)/288),5)});g.strokeStyle='#087b6d';g.lineWidth=2.5;g.beginPath();sim.rows.forEach((r,i)=>{if(i===0)g.moveTo(X(i),Y(r.storage));else g.lineTo(X(i),Y(r.storage))});g.stroke();g.strokeStyle='#173447';g.lineWidth=1;g.setLineDash([4,4]);g.beginPath();g.moveTo(X(idx),top);g.lineTo(X(idx),bottom);g.stroke();g.setLineDash([]);g.fillStyle='#087b6d';g.beginPath();g.arc(X(idx),Y(sim.rows[idx].storage),4,0,Math.PI*2);g.fill()
}
function sync(){const r=sim.rows[idx],t=sim.totals;set('time-label',hour(idx));if($('time'))$('time').value=idx;
 set('level',L(r.storage)+' / '+L(cfg.capacity)+' · '+Math.round(r.fill)+'%');if($('meter')){$('meter').style.width=r.fill+'%';$('meter').parentElement.setAttribute('aria-valuenow',r.fill.toFixed(1))}
 const map={rain:r.rain,'flush-flow':r.flush,inflow:r.inflow,overflow:r.overflow,served:r.served,unmet:r.unmet,'day-rain':t.rain,'day-loss':t.loss,'day-flush':t.flush,'day-inflow':t.inflow,'day-overflow':t.overflow,'day-served':t.served,'day-unmet':t.unmet,'day-final':t.final};Object.entries(map).forEach(([k,v])=>set(k,L(v)));
 set('offset',t.demand>0?L(t.served)+' ('+Math.round(t.offset)+'% of selected demand)':'No selected demand');set('offset-note','This is potential substitution of the selected non-potable demand, not whole-building savings. Unmet demand: '+L(t.unmet)+'.');
 set('balance-note','Midnight stored '+L(t.initial)+' + collected '+L(t.inflow)+' − overflow '+L(t.overflow)+' − supplied '+L(t.served)+' = closing '+L(t.final)+'. Stored water at start may come from an earlier storm.');
 const messages=[];if(r.raining)messages.push('Rain on canopy');if(r.flush>1e-8)messages.push('First flush diverted');if(r.inflow>1e-8)messages.push('Tank receiving runoff');if(r.overflow>1e-8)messages.push('Tank overflow to drain');if(r.served>1e-8)messages.push('Stored rainwater supplying selected uses');if(r.unmet>1e-8)messages.push('Some demand needs another water source');set('mode-note',messages.join(' · ')||'No rainfall or selected demand during this interval.');
 document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===preset)));set('play',playing?'Pause day':'Play day');set('cut',cut?'Solid tank':'Cutaway tank');$('cut').setAttribute('aria-pressed',String(cut));set('motion',motion?'Pause motion':'Resume motion');$('motion').setAttribute('aria-pressed',String(!motion));
 const units={area:'m²',intensity:'mm/h',duration:'h',coefficient:'',flush:'mm',capacity:'L',initial:'%',demand:'L/day'};
 for(const k of keys){if($(k)){ $(k).value=cfg[k];set(k+'-out',cfg[k].toLocaleString('en-GB',{maximumFractionDigits:2})+' '+units[k]);}}
 if(component)component.apply();chart()
}
function move(){if(!model)return;model.object3D.rotation.y=rotation*Math.PI/180;model.object3D.scale.setScalar(baseScale*zoom)}
function jump(i){idx=Math.round(Math.min(287,Math.max(0,i)));clock=0;sync()}
function bind(){model=$('model');baseScale=+model.dataset.scale||1;rotation=+model.dataset.rotation||0;model.addEventListener('loaded',move,{once:true});if(model.hasLoaded)move();
 document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{preset=b.dataset.preset;cfg={...E.presets[preset]};idx=preset==='dry'?216:99;playing=false;clock=0;recalc()});
 keys.forEach(k=>$(k).addEventListener('input',()=>{cfg[k]=+$(k).value;preset='custom';recalc()}));
 $('time').oninput=()=>{playing=false;jump(+$('time').value)};$('first').onclick=()=>{playing=false;jump(96)};$('evening').onclick=()=>{playing=false;jump(216)};
 $('play').onclick=()=>{if(idx===287&&!playing)idx=0;playing=!playing;clock=0;sync()};
 $('cut').onclick=()=>{cut=!cut;sync()};$('motion').onclick=()=>{motion=!motion;sync()};
 $('left').onclick=()=>{rotation-=20;move()};$('right').onclick=()=>{rotation+=20;move()};$('plus').onclick=()=>{zoom=Math.min(1.65,zoom*1.13);move()};$('minus').onclick=()=>{zoom=Math.max(.5,zoom/1.13);move()};$('reset').onclick=()=>{rotation=+model.dataset.rotation||0;zoom=1;move()};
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
 
 if($('chart')&&window.ResizeObserver)new ResizeObserver(chart).observe($('chart'));sync();
}
const v=(x,y,z)=>new THREE.Vector3(x,z,-y);
const routes=[
 ['runoff',0x47c9ff,[[-6.7,-2.85,5.04],[2.1,-2.85,5.04],[2.1,-2.85,2.64]]],
 ['flush',0xffbb51,[[2.1,-2.85,2.64],[2.1,-2.85,.38],[2.1,-3.65,.38]]],
 ['inflow',0x8ee6ff,[[2.1,-2.85,2.64],[2.1,-.45,2.64],[4.5,-.45,2.64]]],
 ['overflow',0xd8b4ff,[[5.77,-.45,2.46],[6.45,-.45,2.46],[6.45,-.45,.32],[6.45,-2.2,.32]]],
 ['served',0x7af4b8,[[4.5,-1.72,.49],[4.5,-2.3,.49],[4.5,-2.3,.24],[2.9,-2.3,.24],[2.9,-3.4,.24]]],
 ['served',0x7af4b8,[[4.5,-1.72,.49],[4.5,-2.3,.49],[4.5,-2.3,.24],[5.8,-2.3,.24],[5.8,-3.15,.24]]]
];
if(window.AFRAME){
 AFRAME.registerComponent('aim-camera',{init(){this.el.object3D.lookAt(new THREE.Vector3(0,2.1,0))}});
 AFRAME.registerComponent('rain-model',{
 init(){component=this;this.flow=new THREE.Group();this.el.object3D.add(this.flow);this.particles=[];this.drops=[];this.shell=[];this.ready=false;
 const geometry=new THREE.SphereGeometry(.115,9,7);
 for(const [kind,color,points] of routes){const path=points.map(p=>v(...p)),lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+path[i].distanceTo(path[i-1]));const mat=new THREE.MeshBasicMaterial({color});
 for(let j=0;j<5;j++){const dot=new THREE.Mesh(geometry,mat);this.flow.add(dot);this.particles.push({kind,path,lengths,dot,offset:j/5})}}
 const dropgeo=new THREE.BoxGeometry(.045,.30,.045);const dropmat=new THREE.MeshBasicMaterial({color:0x26b5f3,transparent:true,opacity:.8});
 for(let i=0;i<77;i++){let mesh=new THREE.Mesh(dropgeo,dropmat),x=-6.4+8.0*((i*0.61803399)%1),y=-2.55+5.2*((i*0.381966+.1)%1),offset=(i*0.271828)%1;this.flow.add(mesh);this.drops.push({mesh,x,y,offset})}
 // Small callouts remain facing the camera; physical pipe locations are conceptual.
 const labels=[['PV canopy',[-3,0,6.1],0x102d42],['First flush',[2.2,-3.15,1.85],0x9a470d],['Storage tank',[4.5,-.45,3.15],0x14516b],['Overflow',[6.4,-.4,2.9],0x6541a3],['Reuse',[4.5,-3.65,1.07],0x05654c]];
 for(const [name,pos,color] of labels){const canvas=document.createElement('canvas');canvas.width=320;canvas.height=96;const g=canvas.getContext('2d');g.fillStyle='#'+color.toString(16).padStart(6,'0');g.fillRect(0,10,320,76);g.font='bold 36px system-ui';g.fillStyle='white';g.textAlign='center';g.textBaseline='middle';g.fillText(name,160,48);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false,transparent:true}));sprite.position.copy(v(...pos));sprite.scale.set(1.95,.59,1);sprite.renderOrder=10;this.flow.add(sprite)}
 this.el.addEventListener('model-loaded',()=>{this.el.getObject3D('mesh').traverse(o=>{if(o.name==='Tank_shell'||o.name==='Tank_lid')this.shell.push(o);if(o.name==='Tank_water')this.water=o});this.ready=true;set('model-status','Interactive 3D ready');this.apply()});
 this.el.addEventListener('model-error',()=>set('model-status','Model failed to load — reload and check assets.'));
 },
 apply(){if(!this.ready)return;const r=sim.rows[idx];this.shell.forEach(o=>o.visible=!cut);
 if(this.water){const f=r.fill/100;this.water.visible=cut&&f>.00001;this.water.scale.y=f;this.water.position.y=.38+1.025*f}
 this.particles.forEach(p=>p.dot.visible=r[p.kind]>1e-8);
 this.drops.forEach((p,i)=>p.mesh.visible=r.raining&&i<Math.min(77,20+cfg.intensity));
 },
 tick(t,dt){if(!this.ready)return;const active=!document.body.classList.contains('ar-page')||tracking;
 if(active&&playing){clock+=Math.min(dt,100);if(clock>=140){clock=0;if(idx<287){idx++;sync()}else{playing=false;sync()}}}
 if(active&&motion)phase+=Math.min(dt,100)/1000;
 for(const p of this.particles){const s=((phase*.38+p.offset)%1)*p.lengths[p.lengths.length-1];let j=1;while(j<p.lengths.length-1&&s>p.lengths[j])j++;p.dot.position.copy(p.path[j-1]).lerp(p.path[j],(s-p.lengths[j-1])/(p.lengths[j]-p.lengths[j-1]||1))}
 for(const p of this.drops){const z=5.2+.09*(p.y+2.75)+2.8*(1-(phase*.85+p.offset)%1);p.mesh.position.copy(v(p.x,p.y,z))}
 }
 });
}
window.RAIN={setTracking:v0=>tracking=!!v0,getState:()=>({cfg,idx,sim,cut,motion,playing,preset})};document.addEventListener('DOMContentLoaded',bind);
})();
