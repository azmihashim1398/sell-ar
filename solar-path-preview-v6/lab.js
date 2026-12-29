(()=>{'use strict';
const $=id=>document.getElementById(id),E=window.SolarEngine,keys=Object.keys(E.defaults),A=E.arrays;let cfg={...E.defaults},sim=E.simulate(cfg),idx=156,focus='all',preset='clear',motion=true,playing=false,tracking=false,chartMode='specific',zoom=1,rotation=0,base=1,model,comp,gestures,clock=0,phase=0;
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
function sync(){const r=sim.rows[idx];set('time-label',hour(idx));if($('time'))$('time').value=idx;set('date-time',date(cfg.day)+' · '+hour(idx)+' MYT');set('sun-elev',r.sun.elevation>0?fmt(r.sun.elevation,1)+'°':'Below horizon');set('sun-az',r.sun.elevation>0?fmt(r.sun.azimuth)+'°':'—');set('ghi',fmt(r.weather.ghi)+' W/m²');set('total-ac',fmt(r.ac,2)+' kW');set('total-dc',fmt(r.dc,2)+' kW');set('daily-ac',fmt(sim.ac,1)+' kWh');set('ar-summary','AC '+fmt(r.ac,2)+' kW · day '+fmt(sim.ac,1)+' kWh');set('mode-note',focusText[focus]);set('play',playing?'Pause day':'Play day');set('motion',motion?'Hide solar effects':'Show solar effects');if($('date-picker'))$('date-picker').value=new Date(Date.UTC(2025,0,cfg.day)).toISOString().slice(0,10);
 for(const a of A){const q=r.data[a.id],t=sim.totals[a.id];set(a.id+'-ac',fmt(q.ac,2)+' kW');set(a.id+'-poa',fmt(q.poa)+' W/m²');set(a.id+'-daily',fmt(t.ac,1)+' kWh');set(a.id+'-yield',fmt(t.yield,2)+' kWh/kWp');set(a.id+'-norm',fmt(q.normalized,2)+' kW/kWp');set(a.id+'-temp',fmt(q.cell,1)+'°C');set(a.id+'-angle',r.sun.up>0?fmt(q.incidence)+'°':'—');if($(a.id+'-bar'))$(a.id+'-bar').style.width=(sim.ac?100*t.ac/sim.ac:0)+'%';set(a.id+'-share',sim.ac?fmt(100*t.ac/sim.ac,1)+'%':'0%')}
 for(const k of keys){if($(k))$(k).value=cfg[k];set(k+'-out',k==='day'?date(cfg.day):fmt(cfg[k])+' '+labels[k]);}
 document.querySelectorAll('[data-focus]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.focus===focus)));document.querySelectorAll('[data-preset]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.preset===preset)));document.querySelectorAll('[data-chart]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.chart===chartMode)));
 comp?.refresh(r);chart()
}
function recalc(){sim=E.simulate(cfg);sync()}
function move(){if(!model)return;model.object3D.scale.setScalar(base*zoom);model.object3D.rotation.y=rotation*Math.PI/180}
function bindGestures(){
 const surface=$('model-gesture-surface'),ar=document.body.classList.contains('ar-page'),quick=$('quick-reset');
 if(!surface||!window.SELLGestures)return;
 gestures=SELLGestures.attach(surface,{enabled:()=>!ar||tracking,rotate:delta=>{rotation+=delta;move()},zoom:factor=>{zoom=Math.max(.5,Math.min(1.65,zoom*factor));move()},reset:()=>$('reset').click()});
 if(quick)quick.onclick=()=>$('reset').click();
}
function jump(i){idx=Math.round(Math.max(0,Math.min(287,i)));clock=0;sync()}
function bind(){model=$('model');base=+model.dataset.scale;rotation=+model.dataset.rotation;if(!document.body.classList.contains('ar-page')){const q=new URLSearchParams(location.search),view={north:-143,east:-53,south:37,west:127,northeast:-98,southeast:-8,southwest:82};if(Object.hasOwn(view,q.get('view')))rotation=view[q.get('view')];if(A.some(a=>a.id===q.get('array')))focus=q.get('array')}model.addEventListener('loaded',move,{once:true});if(model.hasLoaded)move();
 keys.forEach(k=>$(k)?.addEventListener('input',()=>{cfg[k]=+$(k).value;preset='custom';recalc()}));
 document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{cfg.day=+b.dataset.day;recalc()});
 if($('date-picker'))$('date-picker').onchange=()=>{const d=new Date($('date-picker').value+'T00:00:00Z');if(d.getUTCFullYear()===2025){cfg.day=Math.round((d-Date.UTC(2025,0,1))/86400000)+1;if($('day'))$('day').value=cfg.day;recalc()}};
 const records=[];if($('record')){$('record').onclick=()=>{const r=sim.rows[idx];for(const a of A){const q=r.data[a.id];records.push([date(cfg.day),hour(idx),a.label,cfg[a.id+'Az'],a.id==='roof'?cfg.roofTilt:90,cfg.cloud,r.sun.azimuth.toFixed(1),r.sun.elevation.toFixed(1),q.poa.toFixed(1),q.ac.toFixed(3),sim.totals[a.id].yield.toFixed(3),'Simulated'])}set('records-status',records.length/A.length+' scenarios recorded.');};$('clear-records').onclick=()=>{records.length=0;set('records-status','No observations recorded.')};$('download').onclick=()=>{if(!records.length){set('records-status','Record a scenario first.');return}const csv=[['Date','MYT','Array','Azimuth deg','Tilt deg','Cloud %','Solar bearing deg','Elevation deg','POA W/m2','AC kW','Daily kWh/kWp','Data type'],...records].map(r=>r.join(',')).join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'})),a=document.createElement('a');a.href=url;a.download='SELL-solar-observations.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};}
 document.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{focus=b.dataset.focus;sync()});
 document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{preset=b.dataset.preset;cfg.cloud={clear:0,part:50,overcast:100}[preset];recalc()});
 document.querySelectorAll('[data-chart]').forEach(b=>b.onclick=()=>{chartMode=b.dataset.chart;chart();document.querySelectorAll('[data-chart]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.chart===chartMode)))});
 $('time').oninput=()=>{playing=false;jump(+$('time').value)};$('morning').onclick=()=>{playing=false;jump(108)};$('noon').onclick=()=>{playing=false;jump(156)};$('afternoon').onclick=()=>{playing=false;jump(204)};
 $('play').onclick=()=>{if(idx===287&&!playing)idx=0;playing=!playing;clock=0;sync()};$('motion').onclick=()=>{motion=!motion;sync()};
 $('left').onclick=()=>{rotation-=18;move()};$('right').onclick=()=>{rotation+=18;move()};$('minus').onclick=()=>{zoom=Math.max(.5,zoom/1.12);move()};$('plus').onclick=()=>{zoom=Math.min(1.65,zoom*1.12);move()};$('reset').onclick=()=>{rotation=+model.dataset.rotation;zoom=1;move()};$('reset-inputs').onclick=()=>{cfg={...E.defaults};preset='clear';playing=false;recalc()};
 bindGestures();if($('chart')&&window.ResizeObserver)new ResizeObserver(chart).observe($('chart'));sync();
}
const T=window.THREE;
if(window.AFRAME)AFRAME.registerComponent('solar-lab',{
 init(){comp=this;this.ready=false;this.groups=Object.fromEntries(A.map(a=>[a.id,[]]));this.fx=new T.Group();this.el.object3D.add(this.fx);this.rays=[];this.flows=[];this.cards=[];this.pathDay=-1;
 this.sunGroup=new T.Group();this.fx.add(this.sunGroup);
 this.sunBall=new T.Mesh(new T.SphereGeometry(2.0,20,12),new T.MeshBasicMaterial({color:0xffbd24}));this.sunGroup.add(this.sunBall);
 this.pathLine=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xe6a61c}));this.sunGroup.add(this.pathLine);
 const compass=[['N',0,-32],['E',32,0],['S',0,32],['W',-32,0]];
 for(const [letter,x,z] of compass){const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#102d42';ctx.beginPath();ctx.arc(64,64,46,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 66px system-ui';ctx.textAlign='center';ctx.fillText(letter,64,87);const tex=new T.CanvasTexture(c);const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true}));sp.position.set(x,1,z);sp.scale.set(4.5,4.5,1);this.sunGroup.add(sp)}
 
 const cardData=[['roof','A · Roof canopy',[-7,18.4,-1]],['printed','B · Printed PV',[29,9.6,7]],['verticalNE','C · BIPV NE',[28,9.6,-7]],['verticalW','D · BIPV W',[-29,11,-5]]];
 for(const [id,title,pos] of cardData){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=144;const ctx=canvas.getContext('2d');const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const o=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:false}));o.position.set(...pos);o.scale.set(13.5,3.796875,1);o.renderOrder=20;this.fx.add(o);this.cards.push({id,title,canvas,ctx,tex,o,last:''})}
 this.el.addEventListener('model-loaded',()=>{const mesh=this.el.getObject3D('mesh');mesh.traverse(o=>{if(!o.isMesh)return;let k=null;if(/^roof__PV.*(?:laminate|alternate)/i.test(o.name)||o.name.startsWith('roof__Translucent'))k='roof';else if(o.name.startsWith('sign__Printed'))k='printed';else if(o.name.startsWith('stairs__PV_NE_active'))k='verticalNE';else if(o.name.startsWith('stairs__PV_W_active'))k='verticalW';if(k){o.material=o.material.clone();o.userData.originalMap=o.material.map;o.userData.originalTransparent=o.material.transparent;o.userData.originalOpacity=o.material.opacity;o.userData.originalColor=o.material.color?.clone();o.userData.originalEmissive=o.material.emissive?.clone();o.userData.originalEmissiveIntensity=o.material.emissiveIntensity;if(k==='roof'&&o.material.roughness!==undefined){o.material.roughness=.7;o.material.metalness=.1}this.groups[k].push(o)}});this.ready=Object.values(this.groups).every(x=>x.length>0);set('model-status',this.ready?'Interactive 3D ready':'Model parts need review');this.refresh(sim.rows[idx])});
 this.el.addEventListener('model-error',()=>set('model-status','Model failed to load — check assets.'));
 },
 refresh(r){if(!this.ready)return;
 const vector=s=>new T.Vector3(s.east*36, 2+s.up*36, -s.north*36);
 this.sunGroup.visible=motion;
 if(this.pathDay!==cfg.day){const pts=[];for(let i=0;i<=288;i++){const sun=E.sun(cfg.day,i/12);if(sun.up>=0)pts.push(vector(sun))}this.pathLine.geometry.dispose();this.pathLine.geometry=new T.BufferGeometry().setFromPoints(pts);this.pathDay=cfg.day}
 this.sunBall.visible=r.sun.up>0;this.sunBall.position.copy(vector(r.sun));
 const colors=[0x1649c2,0x06b6d4,0x22c55e,0xfacc15,0xef4444];
 for(const a of A){const active=focus==='all'||focus===a.id,level=Math.min(1,r.data[a.id].poa/1000),v=level*4,i=Math.min(3,Math.floor(v)),heat=new T.Color(colors[i]).lerp(new T.Color(colors[i+1]),v-i);for(const o of this.groups[a.id]){const m=o.material;if(m.color)m.color.copy(motion?heat:o.userData.originalColor);if(m.emissive){m.emissive.copy(motion?heat:o.userData.originalEmissive);m.emissiveIntensity=motion?.42:o.userData.originalEmissiveIntensity}const map=motion?null:o.userData.originalMap,transparent=!active||(!motion&&o.userData.originalTransparent);if(m.map!==map||m.transparent!==transparent){m.map=map;m.transparent=transparent;m.needsUpdate=true}m.opacity=active?(motion?1:o.userData.originalOpacity):.25}
 for(const item of this.rays.filter(x=>x.id===a.id))item.o.visible=false;
 for(const item of this.flows.filter(x=>x.id===a.id)){item.dot.visible=false;item.tube.visible=false;}
 }
 for(const c of this.cards){const a=A.find(a=>a.id===c.id),text=fmt(r.data[c.id].poa)+' W/m²',active=focus==='all'||focus===c.id;c.o.visible=active&&motion;const key=text+' '+active;if(key!==c.last){c.last=key;c.ctx.clearRect(0,0,512,144);c.ctx.fillStyle=a.color;c.ctx.fillRect(0,0,512,144);c.ctx.fillStyle='#fff';c.ctx.font='bold 32px system-ui';c.ctx.fillText(c.title,20,48);c.ctx.font='bold 49px system-ui';c.ctx.fillText(text,20,111);c.tex.needsUpdate=true;}
 }
 },
 tick(t,dt){if(!this.ready)return;const active=!document.body.classList.contains('ar-page')||tracking;if(active&&motion)phase+=Math.min(dt,100)/1000;
 for(const x of this.rays){const k=1-((phase*.48+x.off)%1),r=sim.rows[idx],sun=r.sun,dir=r.data[x.id].direct>5?new T.Vector3(sun.east,sun.up,-sun.north):new T.Vector3(.12,1,.15);x.o.position.copy(x.target).addScaledVector(dir,7*k+.35);x.o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir.normalize())}
 for(const x of this.flows)x.dot.position.copy(x.path.getPointAt((phase*.26+x.off)%1))
 }
});
function targetsLength(id){return id==='roof'?6:3}
setInterval(()=>{if(playing&&!document.hidden){if(idx<287){idx++;sync()}else{playing=false;sync()}}},135);
window.LAB={setTracking:x=>{
 tracking=!!x;if(!tracking)gestures?.clear();
 const surface=$('model-gesture-surface'),quick=$('quick-reset');
 if(surface){surface.setAttribute('aria-disabled',String(!tracking));surface.tabIndex=tracking?0:-1}
 if(quick)quick.disabled=!tracking;
 },state:()=>({cfg,focus,idx,playing,motion,chartMode,sim})};document.addEventListener('DOMContentLoaded',bind);
})();
