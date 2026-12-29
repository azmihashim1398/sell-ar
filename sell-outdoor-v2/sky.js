(()=>{'use strict';
const $=id=>document.getElementById(id),E=window.SolarEngine,cv=$('overlay'),g=cv.getContext('2d'),still=$('frozen-frame'),video=$('video'),R=Math.PI/180;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=v=>(v%360+360)%360,signed=v=>wrap(v+180)-180;
const profiles={eco:{label:'Eco',width:640,height:480,fps:15,overlay:12,dpr:1.25},balanced:{label:'Balanced',width:960,height:720,fps:24,overlay:24,dpr:1.75}};
let day=79,idx=108,heading=11.4,pitch=8,roll=0,offset=null,raw=null,mode='manual',source=null,stream=null,timer=null,sensorTimer=null,
 frozen=false,suspended=false,waiting=false,requestId=0,pending=false,profile='eco',frameAspect=4/3,expanded=false,nativeFull=false,drawTimer=null,raf=null,lastDraw=0,actualCamera='Camera off',captureStamp='';
const portrait=()=>!(window.screen?.orientation?.type?.startsWith('landscape')||Math.abs(window.orientation||0)===90);
const canShow=()=>mode==='manual'||((frozen||portrait())&&!waiting&&raw!==null&&(source==='absolute'||offset!==null));
const date=n=>new Date(Date.UTC(2025,0,n)),fmt=i=>String(Math.floor(i/12)).padStart(2,'0')+':'+String(i%12*5).padStart(2,'0');
const dateLabel=()=>date(day).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
const setText=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
function today(){const d=new Date(Date.now()+8*3600000),m=d.getUTCMonth(),n=d.getUTCDate(),t=d.getUTCHours()*12+Math.floor(d.getUTCMinutes()/5);return{day:Math.round((Date.UTC(2025,m,Math.min(n,m===1?28:31))-Date.UTC(2025,0,1))/86400000)+1,idx:t}}
function selectDay(n){day=n;$('date').value=date(n).toISOString().slice(0,10);draw()}
function selectTime(n){idx=n;$('time').value=n;$('quick-time').value=n;draw()}
function now(){pause();const t=today();day=t.day;idx=t.idx;$('date').value=date(day).toISOString().slice(0,10);draw()}
function setStatus(t){setText('status',t)}
function cameraReady(){return !!stream&&video.videoWidth>0&&video.videoHeight>0&&video.readyState>=2}
function controls(){
 $('startcam').disabled=pending||!!stream;
 $('startcam').textContent=pending?'Opening camera…':frozen?'Resume live':'Start rear camera';
 $('stopcam').disabled=!stream&&!frozen&&!pending;
 $('stopcam').textContent=frozen?'Clear freeze':'Stop camera';
 $('freeze').disabled=pending||!cameraReady()||!canShow()||frozen;
 $('save').disabled=!frozen||!canShow();
 $('sensor').disabled=frozen||pending;
 $('sensor').textContent=mode==='sensor'&&suspended?'Resume compass':'Enable phone compass';
 $('manual').disabled=frozen;
 $('calibrate').disabled=frozen||(mode==='sensor'&&(raw===null||waiting||suspended));
 $('flip').disabled=frozen||mode!=='sensor'||!canShow()||suspended;
 $('head').disabled=frozen||mode==='sensor';$('pitch').disabled=frozen||mode==='sensor';
 $('profile').disabled=pending; // changing profile releases the running camera; restart explicitly
}
function debug(){
 const id=mode==='manual'?'Manual':waiting?'Waiting for sensor':source==='absolute'?'Earth-referenced compass':source==='relative'?'Relative sensor (needs landmark)':'Waiting for sensor';
 setText('source-out',id+(suspended?' · paused':''));
 setText('raw-out',raw===null||mode==='manual'?'—':raw.toFixed(1)+'°');
 setText('offset-out',offset===null||mode==='manual'?'—':signed(offset).toFixed(1)+'°');
 setText('camera-heading',canShow()?heading.toFixed(1)+'° · '+pitch.toFixed(1)+'° elev.':'Heading not established');
 setText('performance-readout',frozen?'Frozen · camera and compass released':stream?actualCamera+' · overlay ≤ '+profiles[profile].overlay+' fps':profiles[profile].label+' mode · camera off');
 setText('viewinfo',frozen?'Frozen observation':mode==='manual'?'Manual view':suspended?'Compass paused':waiting?'Waiting for compass':offset!==null?'Phone · aligned':source==='absolute'?'Compass · approximate':'Phone · calibration required');
 controls();
}
function point(a,e){a*=R;e*=R;return{east:Math.sin(a)*Math.cos(e),north:Math.cos(a)*Math.cos(e),up:Math.sin(e)}}
// Cache solar vectors; these depend on date, not on phone pose. The V5 solar engine is unchanged.
const horizon=Array.from({length:181},(_,i)=>point(i*2,0)),cache=new Map();
function solarPath(n){if(cache.has(n))return cache.get(n);const pts=Array.from({length:289},(_,i)=>{const s=E.sun(n,i/12);return s.up>0?s:null});cache.set(n,pts);if(cache.size>9)cache.delete(cache.keys().next().value);return pts}
function projector(w,h){
 const a=heading*R,p=pitch*R,r=roll*R,ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(p),sp=Math.sin(p),cr=Math.cos(r),sr=Math.sin(r);
 // FOV is calibrated for the original 4:3 viewport. Account for the actual camera's
 // centre-crop scale when the viewport expands; retain the original formula at 4:3.
 const A=(stream||frozen)?frameAspect:4/3;
 const factor=Math.max(1,A*h/w)/Math.max(1,A/(4/3));
 const f=w/2/Math.tan(+$('fov').value*R/2)*factor;
 const camera=v=>{const x=v.east*ca-v.north*sa,y=-v.east*sa*sp-v.north*ca*sp+v.up*cp,z=v.east*sa*cp+v.north*ca*cp+v.up*sp;return[x*cr-y*sr,y*cr+x*sr,z]};
 const toScreen=q=>[w/2+f*q[0]/q[2],h/2-f*q[1]/q[2]];
 const project=v=>{if(!v)return null;const q=camera(v);return q[2]>.035?toScreen(q):null};
 // Clip 3D polygons before perspective division: near plane and four screen frustum planes.
 const planes=[q=>q[2]-.08,q=>q[2]*w/(2*f)+q[0],q=>q[2]*w/(2*f)-q[0],q=>q[2]*h/(2*f)+q[1],q=>q[2]*h/(2*f)-q[1]];
 project.polygon=vs=>{let poly=vs.map(camera);for(const test of planes){if(!poly.length)return [];let next=[],a=poly[poly.length-1],da=test(a);for(const b of poly){const db=test(b);if((da>=0)!==(db>=0)){const t=da/(da-db);next.push(a.map((x,i)=>x+(b[i]-x)*t))}if(db>=0)next.push(b);a=b;da=db}poly=next}return poly.map(toScreen)};
 return project;
}
// Model coordinates and station unchanged from the field-tested V1.
const stationEast=(101.727963-101.728031)*111320*Math.cos(3.250842*R),stationNorth=(3.250506-3.250842)*111320;
const modelFields=['model-east','model-north','model-up','model-yaw','model-opacity'];
const palette=[[22,73,194],[6,182,212],[34,197,94],[250,204,21],[239,68,68]];
function heat(poa){let x=clamp(poa/1000,0,1)*4,i=Math.min(3,Math.floor(x)),a=x-i;return 'rgb('+palette[i].map((v,j)=>Math.round(v+(palette[i+1][j]-v)*a)).join(',')+')'}
function transform(){const east=+$('model-east').value-stationEast,north=+$('model-north').value-stationNorth,up=+$('model-up').value+.38,a=+$('model-yaw').value*R,cs=Math.cos(a),sn=Math.sin(a);
 return (x,y,z)=>({east:x*cs-z*sn+east,north:-x*sn-z*cs+north,up:y+up})}
function hull(pts){const a=pts.slice().sort((u,v)=>u.east-v.east||u.north-v.north),cross=(o,p,q)=>(p.east-o.east)*(q.north-o.north)-(p.north-o.north)*(q.east-o.east);let l=[],u=[];for(const p of a){while(l.length>=2&&cross(l[l.length-2],l[l.length-1],p)<=0)l.pop();l.push(p)}for(const p of a.reverse()){while(u.length>=2&&cross(u[u.length-2],u[u.length-1],p)<=0)u.pop();u.push(p)}return l.slice(0,-1).concat(u.slice(0,-1))}
function polygonPath(p){if(p.length<3)return false;g.moveTo(...p[0]);for(const q of p.slice(1))g.lineTo(...q);g.closePath();return true}
function shadowInfo(sun){const ground=-1.98+.38+ +$('model-up').value,height=15.6-(-1.98),length=sun.up>0?height*Math.hypot(sun.east,sun.north)/sun.up:0;return {ground,length,bearing:wrap(sun.azimuth+180),day:sun.up>0}}
function modelOverlay(project,w,h,row){
 const geom=window.SELL_GEOMETRY;if(!geom)return;const T=transform(),opacity=+$('model-opacity').value/100,shadow=shadowInfo(row.sun);
 g.save();
 if($('layer-shadow').checked&&shadow.day){
  // A single approximate convex cast-shadow envelope of the roof and main building on level ground.
  const verts=geom.base.map(v=>T(...v)),s=row.sun,ground=shadow.ground;
  for(const v of geom.roofEnvelope){const p=T(...v),d=Math.min((p.up-ground)/s.up,100/Math.max(.0001,Math.hypot(s.east,s.north)));verts.push({east:p.east-s.east*d,north:p.north-s.north*d,up:ground})}
  const poly=project.polygon(hull(verts));g.beginPath();if(polygonPath(poly)){g.globalAlpha=.28;g.fillStyle='#14253c';g.fill();g.globalAlpha=.7;g.strokeStyle='#d6e9f3';g.lineWidth=1.5;g.setLineDash([6,4]);g.stroke();g.setLineDash([])}
 }
 if($('layer-building').checked){g.globalAlpha=opacity;g.beginPath();g.strokeStyle='#28e0ff';g.lineWidth=1.35;
  for(const v of geom.major){const p=project(T(...v.slice(0,3))),q=project(T(...v.slice(3,6)));if(!p||!q)continue;if((p[0]<0&&q[0]<0)||(p[0]>w&&q[0]>w)||(p[1]<0&&q[1]<0)||(p[1]>h&&q[1]>h))continue;if(Math.max(...p.map(Math.abs),...q.map(Math.abs))>Math.max(w,h)*15)continue;g.moveTo(...p);g.lineTo(...q)}g.stroke();
 }
 if($('layer-pv').checked){
  for(const [id,faces] of Object.entries(geom.surfaces)){
   // Draw all active PV faces as one path per array, limiting alpha overdraw.
   g.beginPath();let visible=false;for(const v of faces){const poly=project.polygon([T(...v.slice(0,3)),T(...v.slice(3,6)),T(...v.slice(6,9))]);if(polygonPath(poly))visible=true}
   if(visible){g.globalAlpha=opacity;g.fillStyle=heat(row.data[id].poa);g.fill()}
  }
 }
 g.restore()
}
function updateSimulation(row){
 const labels={roof:'Roof canopy',printed:'Printed PV · E',verticalNE:'BIPV tower · NE',verticalW:'BIPV tower · W'};
 for(const a of E.arrays){const v=row.data[a.id],el=$('poa-'+a.id);setText('poa-'+a.id,Math.round(v.poa)+' W/m²');el.style.borderLeftColor=heat(v.poa)}
 setText('sim-total','Estimated AC '+row.ac.toFixed(1)+' kW · '+Math.round(row.ac/E.arrays.reduce((s,a)=>s+a.peak,0)*100)+'% rated');
 const sh=shadowInfo(row.sun);setText('shadow-detail',sh.day?'Shadow from highest roof edge: '+(sh.length>100?' >100 m (overlay capped at 100 m)':sh.length.toFixed(1)+' m')+' · direction '+Math.round(sh.bearing)+'° true N.':'Shadow: sun below horizon.');
 // Rebuild only when the simulation date/time/weather changes, not every sensor frame.
 const key=day+'|'+idx+'|'+$('weather').value;if(updateSimulation.key!==key){updateSimulation.key=key;
  $('sim-details').innerHTML='<table><thead><tr><th>Array</th><th>POA<br>W/m²</th><th>AC<br>kW</th><th>Incidence</th><th>Rated</th></tr></thead><tbody>'+E.arrays.map(a=>{const v=row.data[a.id];return '<tr><td>'+labels[a.id]+'</td><td>'+Math.round(v.poa)+'</td><td>'+v.ac.toFixed(1)+'</td><td>'+(row.sun.up>0?v.incidence.toFixed(0)+'°':'—')+'</td><td>'+Math.round(v.normalized*100)+'%</td></tr>'}).join('')+'</tbody></table>';
 }
}
function cancelDraw(){if(drawTimer!==null)clearTimeout(drawTimer);if(raf!==null)cancelAnimationFrame(raf);drawTimer=null;raf=null}
function requestDraw(){
 if(document.hidden||drawTimer!==null||raf!==null)return;
 const delay=Math.max(0,1000/profiles[profile].overlay-(performance.now()-lastDraw));
 drawTimer=setTimeout(()=>{drawTimer=null;raf=requestAnimationFrame(()=>{raf=null;draw()})},delay)
}
function draw(){
 cancelDraw();if(document.hidden)return;
 let w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;lastDraw=performance.now();
 let d=Math.min(profiles[profile].dpr,devicePixelRatio||1);
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
 g.setTransform(cv.width/w,0,0,cv.height/h,0,0);g.clearRect(0,0,w,h);
 const project=projector(w,h);
 function line(points,color,width=2,dash=[]){g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);let open=false;for(const p of points){if(!p||Math.abs(p[0]-w/2)>w*3||Math.abs(p[1]-h/2)>h*3){open=false;continue}if(!open){g.moveTo(...p);open=true}else g.lineTo(...p)}g.stroke();g.setLineDash([])}
 function label(str,x,y,color){g.font='bold 12px system-ui';g.textAlign='center';g.strokeStyle='#102d42';g.lineWidth=3;g.strokeText(str,x,y);g.fillStyle=color;g.fillText(str,x,y)}
 const row=E.evaluate({day,cloud:+$('weather').value},(idx+.5)/12),sun=row.sun;
 if($('layer-daylight').checked){g.save();let e=sun.elevation;if(e<=0){g.fillStyle='rgba(15,29,62,.62)';g.fillRect(0,0,w,h)}else if(e<25){g.fillStyle='rgba(240,137,55,'+((25-e)/25*.19).toFixed(3)+')';g.fillRect(0,0,w,h)}g.restore()}
 updateSimulation(row);
 if(canShow()){
  modelOverlay(project,w,h,row);
  if($('layer-compass').checked){line(horizon.map(project),'#ffffffa0',1,[4,4]);
  for(const [name,a] of [['N',0],['NE',45],['E',90],['SE',135],['S',180],['SW',225],['W',270],['NW',315]]){const p=project(point(a,0));if(p&&p[0]>=-20&&p[0]<=w+20&&p[1]>=-20&&p[1]<=h+20)label(name,p[0],p[1]-8,'#fff')}}
  if($('layer-sun').checked){
  const path=(n,c,dash)=>line(solarPath(n).map(project),c,2.5,dash);
  if($('seasonal').checked){path(79,'#fff',[5,5]);path(172,'#62f5dc',[6,5]);path(355,'#ffc1f5',[6,5])}path(day,'#ffcf48',[]);
  const pts=solarPath(day);
  for(let hour=7;hour<=19;hour+=2){if(Math.abs(idx-hour*12)<2)continue;const p=project(pts[hour*12]);if(p&&p[0]>16&&p[0]<w-16&&p[1]>15&&p[1]<h-12){g.fillStyle='#ffcf48';g.beginPath();g.arc(...p,3,0,Math.PI*2);g.fill();label(hour+':00',p[0],p[1]-9,'#ffdb66')}}
  const sp=sun.up>0?project(sun):null;if(sp&&sp[0]>=0&&sp[0]<=w&&sp[1]>=0&&sp[1]<=h){g.fillStyle='#ffcf48';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(...sp,10,0,2*Math.PI);g.fill();g.stroke();label(fmt(idx),sp[0],Math.max(16,sp[1]-16),'#fff')}else if(sun.up>0){label('Sun outside view · '+sun.azimuth.toFixed(0)+'° / '+sun.elevation.toFixed(0)+'°',w/2,h-15,'#fff')}else label('Sun below horizon',w/2,h-15,'#fff');}
 }else{label(!portrait()&&!frozen?'Hold phone upright in portrait':'Establish a bearing to reveal the path',w/2,h-15,'#fff')}
 g.strokeStyle='#fff';g.lineWidth=1;g.beginPath();g.moveTo(w/2-10,h/2);g.lineTo(w/2+10,h/2);g.moveTo(w/2,h/2-10);g.lineTo(w/2,h/2+10);g.stroke();
 setText('az',sun.azimuth.toFixed(1)+'°');setText('el',sun.elevation.toFixed(1)+'°');setText('stamp',dateLabel()+' · '+fmt(idx));setText('quick-stamp',dateLabel()+' · '+fmt(idx)+' MYT');setText('time-out',fmt(idx));setText('head-out',heading.toFixed(0)+'°');setText('pitch-out',pitch.toFixed(0)+'°');setText('fov-out',$('fov').value+'°');$('head').value=wrap(Math.round(heading));$('pitch').value=clamp(Math.round(pitch),-30,89);$('time').value=idx;$('quick-time').value=idx;$('quick-seasonal').checked=$('seasonal').checked;debug()
}
function detachSensors(){window.removeEventListener('deviceorientation',orient);window.removeEventListener('deviceorientationabsolute',orient);clearTimeout(sensorTimer);if(mode==='sensor')suspended=true}
function manual(){detachSensors();mode='manual';source=null;raw=null;offset=null;roll=0;suspended=false;waiting=false;setText('calstatus','Manual view — enter a known bearing or adjust sliders.');draw()}
function orient(e){
 if(document.hidden||frozen||suspended||mode!=='sensor'||![e.alpha,e.beta,e.gamma].every(Number.isFinite))return;
 if(!portrait()){setStatus('Hold the phone upright in portrait for the compass overlay.');requestDraw();return}
 const next=(e.type==='deviceorientationabsolute'||e.absolute===true)?'absolute':'relative';
 // Same absolute/relative precedence and rear-camera axis as the field-tested V4/V5.
 if(source==='absolute'&&next==='relative'||source==='relative'&&next==='absolute'&&offset!==null)return;
 if(source!==next){source=next;offset=null;raw=null}
 const a=e.alpha*R,b=e.beta*R,c=e.gamma*R;
 const rot=(x,y,z)=>{const x1=Math.cos(c)*x+Math.sin(c)*z,z1=-Math.sin(c)*x+Math.cos(c)*z;const y2=Math.cos(b)*y-Math.sin(b)*z1,z2=Math.sin(b)*y+Math.cos(b)*z1;return{x:Math.cos(a)*x1-Math.sin(a)*y2,y:Math.sin(a)*x1+Math.cos(a)*y2,z:z2}};
 const f=rot(0,0,-1),u=rot(0,1,0);
 pitch=Math.asin(clamp(f.z,-1,1))/R;
 if(Math.hypot(f.x,f.y)>.04)raw=wrap(Math.atan2(f.x,f.y)/R);
 if(raw===null){setStatus('Hold the phone upright and point toward the horizon to establish a bearing.');requestDraw();return}
 waiting=false;clearTimeout(sensorTimer);heading=wrap(raw+(offset??0));const ar=raw*R,pr=pitch*R,right={x:Math.cos(ar),y:-Math.sin(ar)},up={x:-Math.sin(ar)*Math.sin(pr),y:-Math.cos(ar)*Math.sin(pr),z:Math.cos(pr)};
 roll=Math.atan2(u.x*right.x+u.y*right.y,u.x*up.x+u.y*up.y+u.z*up.z)/R;
 if(offset!==null){setStatus('Orientation active · aligned to your reference.');setText('calstatus','Bearing correction '+signed(offset).toFixed(1)+'°. Recalibrate if drift is observed.')}
 else if(source==='absolute'){setStatus('Earth-referenced compass detected. Verify against a known landmark.');setText('calstatus','Approximate compass bearing; calibrate to true north for better alignment.')}
 else{setStatus('Relative orientation detected, not a geographical compass. Align to a known bearing to unlock the overlay.');setText('calstatus','Relative sensor — calibration required. Point at a known landmark and enter its true bearing.')}
 requestDraw()
}
function attachSensors(reset){
 detachSensors();mode='sensor';suspended=false;waiting=true;raw=null;
 if(reset){offset=null;source=null}
 else{
  // An arbitrary relative frame may change after suspension. Prefer absolute anew.
  if(source==='relative'){offset=null;source=null}
  else if(source==='absolute'){/* preserve offset if new reading is absolute */ }
 }
 window.addEventListener('deviceorientationabsolute',orient);window.addEventListener('deviceorientation',orient);
 setStatus('Waiting for compass or orientation data…');setText('calstatus','Waiting for a reading.');draw();
 sensorTimer=setTimeout(()=>{if(mode==='sensor'&&waiting&&!suspended){manual();setStatus('No usable compass readings. Manual view is available.')}},5000)
}
$('sensor').onclick=async()=>{if(frozen)return;try{if(!window.DeviceOrientationEvent)throw Error('Orientation sensor unavailable');if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error('Permission denied');if(document.hidden||frozen)return;attachSensors(!suspended)}catch(e){manual();setStatus(e.message+' · use manual controls.')}};
$('calibrate').onclick=()=>{if(frozen)return;const b=Number($('bearing').value);if($('bearing').value===''||!Number.isFinite(b)||b<0||b>=360){setText('calstatus','Enter a bearing from 0 to less than 360.');return}if(mode==='sensor'&&raw!==null&&!waiting&&!suspended){offset=wrap(b-raw);heading=wrap(b);setText('calstatus','Bearing correction '+signed(offset).toFixed(1)+'°. Recalibrate if drift is observed.');setStatus('Orientation active · aligned to landmark.')}else if(mode==='manual'){heading=wrap(b);setText('calstatus','Manual view centred on '+b+'°.')}else{setText('calstatus','Wait for orientation data first.')}draw()};
$('flip').onclick=()=>{if(frozen||mode!=='sensor'||raw===null||waiting||suspended||!canShow())return;offset=wrap((offset??0)+180);heading=wrap(raw+offset);setText('calstatus','180° correction applied. Verify against a known landmark.');setStatus('Heading manually reversed · confirm against a known bearing.');draw()};
$('manual').onclick=()=>{if(!frozen){manual();setStatus('Manual bearing and elevation controls active.')}};
$('head').oninput=()=>{if(!frozen){heading=+$('head').value;draw()}};$('pitch').oninput=()=>{if(!frozen){pitch=+$('pitch').value;draw()}};$('fov').oninput=draw;
$('seasonal').onchange=draw;$('quick-seasonal').onchange=()=>{$('seasonal').checked=$('quick-seasonal').checked;draw()};
$('now').onclick=now;$('quick-now').onclick=now;
$('date').onchange=()=>{const d=new Date($('date').value+'T00:00:00Z');if(d.getUTCFullYear()===2025){pause();selectDay(Math.round((d-Date.UTC(2025,0,1))/86400000)+1)}};
document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{pause();selectDay(+b.dataset.day)});
document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>{pause();selectTime(+b.dataset.time)});
$('time').oninput=()=>{pause();selectTime(+$('time').value)};$('quick-time').oninput=()=>{pause();selectTime(+$('quick-time').value)};
let playbackPaused=false;
function playLabel(t){setText('play',t);setText('quick-play',t)}
function pause(reset=true){clearInterval(timer);timer=null;playbackPaused=!reset;playLabel(reset?'Play day':'Resume day')}
function playDay(){if(timer){pause(false);return}if(!playbackPaused||idx<72||idx>=240)selectTime(72);playbackPaused=false;playLabel('Pause day');timer=setInterval(()=>{if(idx>=240)pause();else selectTime(idx+1)},100)}
$('play').onclick=playDay;$('quick-play').onclick=playDay;
function releaseCamera(){
 requestId++;pending=false;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;$('sky').classList.remove('live');actualCamera='Camera off';
}
function clearFreeze(){frozen=false;$('sky').classList.remove('frozen');still.width=1;still.height=1}
function stop(discard=true){releaseCamera();detachSensors();pause();if(discard)clearFreeze();setText('tag',frozen?'Frozen observation · camera off':'Camera off · simulation');draw()}
async function start(){
 if(pending||stream||document.hidden)return;
 const ticket=++requestId;pending=true;controls();setStatus('Opening '+profiles[profile].label.toLowerCase()+' rear camera…');
 let incoming=null;
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera needs HTTPS or localhost');
  const p=profiles[profile];
  try{incoming=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:p.width,max:p.width},height:{ideal:p.height,max:p.height},frameRate:{ideal:p.fps,max:p.fps}},audio:false})}
  catch(e){if(e.name!=='OverconstrainedError'&&e.name!=='ConstraintNotSatisfiedError')throw e;if(ticket!==requestId||document.hidden)return;incoming=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})}
  if(ticket!==requestId||document.hidden){incoming.getTracks().forEach(t=>t.stop());return}
  stream=incoming;video.srcObject=stream;await video.play();
  if(ticket!==requestId||document.hidden){incoming.getTracks().forEach(t=>t.stop());return}
  const t=stream.getVideoTracks?.()[0];const s=t?.getSettings?.()||{};
  frameAspect=video.videoWidth&&video.videoHeight?video.videoWidth/video.videoHeight:4/3;
  actualCamera=(s.width||video.videoWidth)+' × '+(s.height||video.videoHeight)+(s.frameRate?' · '+Math.round(s.frameRate)+' fps':' · fps not reported');
  if(t)t.addEventListener?.('ended',()=>{if(stream===incoming){stop();setStatus('Camera disconnected. Start again to resume.')}});
  clearFreeze();pending=false;$('sky').classList.add('live');setText('tag','Rear camera · estimated overlay');
  setStatus('Camera active. Enable compass or align manually.');
  if(mode==='sensor'&&suspended)attachSensors(false);
  draw()
 }catch(e){if(incoming)incoming.getTracks().forEach(t=>t.stop());if(ticket===requestId){releaseCamera();setStatus('Camera unavailable: '+e.message+'. '+(frozen?'Frozen view retained.':'Use the simulated sky.'));draw()}}
}
$('startcam').onclick=start;
$('stopcam').onclick=()=>{stop();setStatus('Camera and compass paused. Simulation remains available.')};
video.addEventListener('loadedmetadata',()=>{if(stream&&video.videoWidth&&video.videoHeight){frameAspect=video.videoWidth/video.videoHeight;draw()}});
video.addEventListener('loadeddata',()=>{if(stream)draw()});
$('profile').onchange=()=>{profile=$('profile').value;if(stream||pending){stop(false);setStatus('Performance preset changed. Start the camera again to apply it.')}else{draw();setStatus(frozen?'Preset selected for next live session. Frozen view retained.':'Performance preset selected.')}};
$('freeze').onclick=()=>{
 if(pending||!cameraReady()||!canShow())return;
 try{
  pause();draw();const w=video.videoWidth,h=video.videoHeight,scale=Math.min(1,1280/Math.max(w,h));still.width=Math.round(w*scale);still.height=Math.round(h*scale);
  still.getContext('2d').drawImage(video,0,0,still.width,still.height);
  frameAspect=w/h;captureStamp=new Date().toLocaleString('en-GB',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});frozen=true;$('sky').classList.add('frozen');releaseCamera();detachSensors();setText('tag','Frozen observation · camera off');setStatus('Observation frozen. Change date or time to compare paths, or save the image.');draw();
 }catch(e){frozen=false;$('sky').classList.remove('frozen');setStatus('Unable to freeze this camera frame. Try again.');draw()}
};
$('save').onclick=()=>{
 if(!frozen||!canShow())return;
 try{
  draw();const w=cv.clientWidth,h=cv.clientHeight,scale=Math.min(2,1280/w,1280/h),ow=Math.round(w*scale),oh=Math.round(h*scale),out=document.createElement('canvas');out.width=ow;const font=Math.max(13,Math.round(ow/46)),footer=font*9.6;out.height=oh+Math.ceil(footer);const ctx=out.getContext('2d');
  // Reproduce exactly the visible centre crop, not an uncropped camera frame.
  const s=Math.max(ow/still.width,oh/still.height),sw=ow/s,sh=oh/s;ctx.drawImage(still,(still.width-sw)/2,(still.height-sh)/2,sw,sh,0,0,ow,oh);
  ctx.drawImage(cv,0,0,ow,oh);ctx.fillStyle='#102d42';ctx.fillRect(0,oh,ow,footer);
  ctx.font='bold '+font+'px system-ui';ctx.fillStyle='#fff';ctx.fillText('SELL · Outdoor AR observation',font,oh+font*1.2);
  ctx.font=font+'px system-ui';ctx.fillStyle='#d5e6ed';const sun=E.sun(day,(idx+.5)/12);
  const lines=[dateLabel()+' (representative year) · '+fmt(idx)+' MYT','Sun az '+sun.azimuth.toFixed(1)+'° · el '+sun.elevation.toFixed(1)+'°','View '+heading.toFixed(1)+'° / '+pitch.toFixed(1)+'° · '+(mode==='manual'?'manual':offset!==null?'aligned compass':'approx. compass'),'Captured '+captureStamp+' MYT','Model & solar overlay · not surveyed','POA model: roof '+$('poa-roof').textContent+'; E '+$('poa-printed').textContent,'NE '+$('poa-verticalNE').textContent+'; W '+$('poa-verticalW').textContent,$('sim-total').textContent+' · synthetic weather'];
  lines.forEach((l,i)=>ctx.fillText(l,font,oh+font*(2.2+i),ow-2*font));
  out.toBlob(blob=>{if(!blob){setStatus('Image export unavailable in this browser.');return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='SELL-outdoor-'+date(day).toISOString().slice(5,10)+'-'+fmt(idx).replace(':','')+'.jpg';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);setStatus('Observation image prepared for download. The file stays on your device.');},'image/jpeg',.9)
 }catch(e){setStatus('Unable to save image. You can use your phone screenshot function instead.')}
};
function expand(on){expanded=on;$('viewer-shell').classList.toggle('expanded',on);document.body.classList.toggle('viewer-expanded',on);$('fullscreen').setAttribute('aria-pressed',String(on));$('fullscreen').textContent=on?'Exit full screen':'Full screen';requestDraw()}
$('fullscreen').onclick=async()=>{
 if(expanded){if(document.fullscreenElement&&document.exitFullscreen){try{await document.exitFullscreen()}catch(e){}}nativeFull=false;expand(false);return}
 expand(true);if($('viewer-shell').requestFullscreen){try{await $('viewer-shell').requestFullscreen();nativeFull=true}catch(e){nativeFull=false}}
};
document.addEventListener('fullscreenchange',()=>{if(nativeFull&&!document.fullscreenElement){nativeFull=false;expand(false)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded&&!document.fullscreenElement)expand(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelDraw();releaseCamera();detachSensors();pause();setText('tag',frozen?'Frozen observation · camera off':'Camera off · simulation');setStatus('Camera and compass paused while page is hidden. Start camera or compass to resume.')}else{draw()}});
window.addEventListener('pagehide',()=>{cancelDraw();releaseCamera();detachSensors();pause()});
window.addEventListener('pageshow',()=>draw());window.addEventListener('orientationchange',requestDraw);
new ResizeObserver(requestDraw).observe(cv);
for(const id of ['layer-sun','layer-compass','layer-building','layer-pv','layer-shadow','layer-daylight','weather'])$(id).onchange=draw;
for(const id of modelFields)$(id).oninput=()=>{$(id+'-out').textContent=$(id).value;requestDraw()};
$('reset-model').onclick=()=>{for(const id of modelFields){$(id).value=id==='model-opacity'?45:0;$(id+'-out').textContent=$(id).value}draw()};
$('station-view').onclick=()=>{if(frozen)return;manual();heading=11.4;pitch=8;draw()};
function drawer(on){$('align-drawer').hidden=!on;$('open-align').setAttribute('aria-expanded',String(on))}
$('open-align').onclick=()=>drawer($('align-drawer').hidden);$('close-align').onclick=()=>drawer(false);
$('save-alignment').onclick=()=>{try{localStorage.setItem('SELL-outdoor-v2-alignment',JSON.stringify(Object.fromEntries(modelFields.map(id=>[id,+$(id).value]))));setText('align-status','Alignment saved on this device.')}catch(e){setText('align-status','Unable to save settings on this browser.')}};
try{const saved=JSON.parse(localStorage.getItem('SELL-outdoor-v2-alignment')||'null');if(saved)for(const id of modelFields){if(Number.isFinite(saved[id])){$(id).value=clamp(saved[id],+$(id).min,+$(id).max);setText(id+'-out',$(id).value)}}}catch(e){}
const originalReset=$('reset-model').onclick;$('reset-model').onclick=()=>{originalReset();try{localStorage.removeItem('SELL-outdoor-v2-alignment')}catch(e){}setText('align-status','Default station alignment restored.')};
selectDay(today().day);selectTime(today().idx)
})();
