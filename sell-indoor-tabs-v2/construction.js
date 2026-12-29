'use strict';
// Authentic construction archive: coordinates are relative to the uncropped image.
const archiveData=[
 {title:'Pipe bends and insulated penetrations',view:'Above slab · second floor',points:[[.30,.62,'Rounded pipe bends','Continuous white pipe is turned back through a curved U-bend. The pipes will be embedded in the concrete.'],[.61,.68,'Insulated penetration','Black insulation surrounds the pipe near its exit from the slab; the active embedded runs remain exposed to concrete.'],[.77,.26,'Steel reinforcement','The pipes are integrated between the reinforcement layers.']]},
 {title:'Pipe installation between reinforcement',view:'Above slab · 29 April 2023',points:[[.55,.69,'Embedded pipe','White pipe runs below the upper reinforcing bars.'],[.33,.53,'Insulated connection','Insulated portions near the slab penetration are visible.'],[.72,.27,'Upper reinforcement','Steel reinforcement remains above the cooling pipes.']]},
 {title:'Pipe tails beneath formwork',view:'First floor · looking up · 29 April 2023',points:[[.59,.35,'Pipe tails','The white circuit tails emerge through the formwork.'],[.56,.49,'Manifold','The paired headers connect circuit tails on the underside.'],[.25,.39,'Formwork support','Temporary support structure beneath the slab prior to completion.']]},
 {title:'Board installation',view:'Second floor · construction',points:[[.52,.48,'Board layer','Pink boards appear to be insulation. Their exact material, thickness and final assembly require confirmation.'],[.41,.91,'Floor edge','The photograph shows a board layer adjacent to the concrete edge.']]},
 {title:'Manifold and apparent pressure test',view:'First floor · looking up',points:[[.63,.56,'Manifold','The manifold connects the individual circuit tails.'],[.76,.80,'Test equipment','Hose, gauge and pump-like equipment suggest pressure testing; the actual test pressure and results are not documented here.'],[.62,.28,'Circuit tails','Separate white pipe tails are tagged for identification.']]},
 {title:'Supply/return pipe penetrations',view:'Above slab · second floor',points:[[.45,.47,'Insulated tails','Black insulation around pipe bends near the penetration.'],[.55,.67,'Supply marking','A handwritten supply marking is visible on the formwork; exact circuit pairing remains unverified.'],[.68,.91,'Return marking','A handwritten return marking is visible on the formwork.']]},
 {title:'Installation across laboratory slab',view:'Above slab · second floor',points:[[.44,.74,'Parallel pipe runs','Multiple closely spaced pipe runs form the radiant cooling zones.'],[.32,.54,'Reinforcement','Steel reinforcement crosses the embedded circuits.'],[.67,.33,'Installation area','Several slab zones are visible; individual lab identity is not established.']]},
 {title:'Multiple radiant cooling zones',view:'Above slab · second floor',points:[[.19,.61,'Serpentine zone','A separate serpentine field is visible beside the larger parallel runs.'],[.68,.59,'Adjacent zone','Large parallel pipe field, separated from the adjacent section.'],[.52,.72,'Beam band','Dense reinforcement marks a structural separation between fields.']]},
 {title:'Manifold close-up',view:'First floor · looking up',points:[[.69,.61,'Upper header','The manifold appears to have flow-indicating components and individual circuit connections; flow roles should be checked against labels.'],[.72,.83,'Lower header','Paired manifold with valves for individual circuits.'],[.60,.73,'Gauge and hose','Apparent temporary test arrangement.'],[.77,.35,'Identification tags','Red and yellow tags identify pipe tails during installation.']]}
];
let archiveIndex=0,archiveSelected=0,archiveLabels=true,archiveImages=[];
let modelOperating=false,modelYaw=-.60,modelPitch=.72,modelZoom=1,modelExplode=.7,modelLayers={concrete:true,rebar:true,pipes:true,finish:true,form:true};
let touches=new Map(),pinchBase=null;
function initConstruction(){
 archiveImages=archiveData.map((a,i)=>{let im=new Image();im.src='assets/construction/photo-'+(i+1)+'.webp';return im});
 $('archive-select').innerHTML=archiveData.map((a,i)=>'<option value="'+i+'">'+(i+1)+' / '+archiveData.length+' · '+a.title+'</option>').join('');
 $('archive-select').onchange=e=>chooseArchive(+e.target.value);$('archive-prev').onclick=()=>chooseArchive(archiveIndex-1);$('archive-next').onclick=()=>chooseArchive(archiveIndex+1);
 $('archive-toggle').onclick=()=>{archiveLabels=!archiveLabels;$('archive-toggle').textContent=archiveLabels?'Hide labels':'Show labels';$('archive-toggle').setAttribute('aria-pressed',String(archiveLabels));};
 $('model-reset').onclick=()=>{modelYaw=-.60;modelPitch=.72;modelZoom=1;modelExplode=.7;$('explode').value=70;$('explode-value').textContent='70%';};
 $('model-build').onclick=()=>{modelOperating=false;syncModel()};$('model-run').onclick=()=>{modelOperating=true;syncModel()};
 $('explode').oninput=e=>{modelExplode=+e.target.value/100;$('explode-value').textContent=e.target.value+'%';};
 for(let key of Object.keys(modelLayers))$('layer-'+key).onchange=e=>modelLayers[key]=e.target.checked;
 canvas.addEventListener('pointerdown',e=>{
  if(mode==='construction'&&archiveLabels){let rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*canvas.width/rect.width,y=(e.clientY-rect.top)*canvas.height/rect.height;let ps=archiveData[archiveIndex].points;let d=ps.map(p=>Math.hypot(sourceRect.x+p[0]*sourceRect.w-x,sourceRect.y+p[1]*sourceRect.h-y));let k=d.indexOf(Math.min(...d));if(d[k]<28*(window.devicePixelRatio||1))selectPoint(k);return}
  if(mode!=='model')return;canvas.setPointerCapture?.(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);pinchBase=null;
 });
 canvas.addEventListener('pointermove',e=>{
  if(mode!=='model'||!touches.has(e.pointerId))return;
  let old=touches.get(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);
  if(touches.size===1){modelYaw+=(e.clientX-old[0])*.009;modelPitch=Math.max(.22,Math.min(1.48,modelPitch+(e.clientY-old[1])*.009))}
  else if(touches.size===2){let [a,b]=[...touches.values()],dist=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinchBase&&pinchBase>0)modelZoom=Math.max(.55,Math.min(3,modelZoom*dist/pinchBase));pinchBase=dist}
 });
 const end=e=>{touches.delete(e.pointerId);pinchBase=null};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
 canvas.addEventListener('wheel',e=>{if(mode!=='model')return;e.preventDefault();modelZoom=Math.max(.55,Math.min(3,modelZoom*Math.exp(-e.deltaY*.0015)))},{passive:false});
 updateArchive();syncModel();
}
function syncModel(){
 $('model-build').classList.toggle('selected',!modelOperating);$('model-run').classList.toggle('selected',modelOperating);
 if(mode==='model')$('legend').hidden=!modelOperating;
}
function chooseArchive(i){archiveIndex=(i+archiveData.length)%archiveData.length;archiveSelected=0;updateArchive()}
function selectPoint(i){archiveSelected=i;updateArchive()}
function updateArchive(){
 let a=archiveData[archiveIndex];$('archive-title').textContent=a.title;$('archive-view').textContent=a.view;$('archive-select').value=archiveIndex;
 $('archive-points').replaceChildren(...a.points.map((p,i)=>{const b=document.createElement('button');b.className=i===archiveSelected?'selected':'';b.textContent=(i+1)+' · '+p[2];b.onclick=()=>selectPoint(i);return b}));
 $('archive-caption').textContent=a.points[archiveSelected][3];
 if(mode==='construction'){$('tag').textContent='Construction archive · '+(archiveIndex+1)+' / '+archiveData.length;$('status').textContent='Actual site photographs'}
}
function drawArchive(){
 let im=archiveImages[archiveIndex];if(!im?.complete||!im.naturalWidth)return;fitImage(im);
 if(!archiveLabels)return;const r=Math.max(11,Math.min(canvas.width,canvas.height)*.027);
 archiveData[archiveIndex].points.forEach((p,i)=>{let x=sourceRect.x+p[0]*sourceRect.w,y=sourceRect.y+p[1]*sourceRect.h;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=i===archiveSelected?'#f5c55b':'#123748';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke();ctx.font='bold '+r+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=i===archiveSelected?'#102c3b':'white';ctx.fillText(i+1,x,y);});
}
function drawModel(){
 const W=canvas.width,H=canvas.height;ctx.fillStyle='#0a2635';ctx.fillRect(0,0,W,H);ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 const yaw=modelYaw,pitch=modelPitch,cy=Math.cos(yaw),sy=Math.sin(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch),sep=modelExplode*1.2;
 const scale=Math.min(W/12.8,H/10.8)*modelZoom;
 function P(x,y,z){let u=x-ROOM.width/2,v=y-ROOM.depth/2;return [W*.50+(u*cy-v*sy)*scale,H*.52+((u*sy+v*cy)*sp-z*cp)*scale]}
 const point=(z)=>(x,y)=>P(x,y,z);
 function surface(z,fill,outline){poly([P(0,0,z),P(ROOM.width,0,z),P(ROOM.width,ROOM.depth,z),P(0,ROOM.depth,z)],fill,outline,1.2)}
 function cuboid(z,t,fill,side,outline){let bot=[[0,0,z],[ROOM.width,0,z],[ROOM.width,ROOM.depth,z],[0,ROOM.depth,z]],top=bot.map(([x,y,z])=>[x,y,z+t]);const faces=[0,1,2,3].map(i=>[bot[i],bot[(i+1)%4],top[(i+1)%4],top[i]]).sort((a,b)=>a.reduce((s,p)=>s+P(...p)[1],0)-b.reduce((s,p)=>s+P(...p)[1],0));faces.forEach(f=>poly(f.map(p=>P(...p)),side,outline,1));surface(z+t,fill,outline)}
 function mesh(z){for(let x=.16;x<ROOM.width;x+=.43)line([P(x,.10,z),P(x,ROOM.depth-.1,z)],'#a4513c',Math.max(1,scale*.025));for(let y=.16;y<ROOM.depth;y+=.43)line([P(.1,y,z),P(ROOM.width-.1,y,z)],'#b86044',Math.max(1,scale*.025))}

 const base=-sep*1.5-.075,lower=-sep*.70-.055,pipe=0,upper=sep*.70+.055,finish=sep*1.65+.075;
 if(modelLayers.form&&!modelOperating){cuboid(base-.055,.045,'#a87c50','#644e38','#d5b28d');for(let x=0;x<6.8;x+=1.2)line([P(x,0,base-.01),P(x,9,base-.01)],'#76573b',1)}
 if(modelLayers.concrete) cuboid(base,.15,modelOperating?'#6099ae55':'#a0afb745','#6b889b55','#94afb9');
 if(modelLayers.rebar)mesh(lower);
 if(modelLayers.pipes){
  for(let k=0;k<3;k++){
   const r=loops[k].route,p=point(pipe),w=Math.max(2,Math.min(7,scale*.044));
   if(modelOperating){coloredRoute(r,p,w/2.75,true);if(hour<6)flowArrows(ctx,r,p,Math.max(7,scale*.14),8.4,flowClock*4+k*2.3)}
   else{line(r.verts.map(v=>p(...v)),'#253e4a',w+2);line(r.verts.map(v=>p(...v)),'#f6f7f5',w)}
   const from=r.verts[0],to=r.verts.at(-1),z=-.30-sep*.65;
   line([P(...from,pipe),P(...from,z),P(6.55,.16+k*.18,z)],modelOperating&&hour<6?'#11b4ff':'#263237',Math.max(3,w*1.3));
   line([P(...to,pipe),P(...to,z),P(6.8,.16+k*.18,z)],modelOperating&&hour<6?'#ff9f3b':'#263237',Math.max(3,w*1.3));
  }
  let z=-.30-sep*.65;for(let [x,col] of [[6.55,modelOperating&&hour<6?'#11b4ff':'#b4c7cc'],[6.8,modelOperating&&hour<6?'#ff9f3b':'#b4c7cc']])line([P(x,.05,z),P(x,.67,z)],col,Math.max(5,scale*.09));
 }
 if(modelLayers.rebar)mesh(upper);
 if(modelLayers.finish){cuboid(finish,.045,'#a7a49a35','#8d8d8135','#c1c4bc');cuboid(finish+.045,.01,'#dce7ea35','#a9b2b535','#d0d8d8');for(let x=0;x<6.8;x+=1.0)line([P(x,0,finish+.055),P(x,9,finish+.055)],'#c2d0d175',1)}
 ctx.restore();
}
