(()=>{'use strict';
const $=id=>document.getElementById(id),E=window.SolarEngine,cv=$('overlay'),g=cv.getContext('2d'),R=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=v=>(v%360+360)%360;
let day=79,idx=108,heading=90,pitch=30,roll=0,offset=null,raw=null,mode='manual',source=null,stream=null,timer=null,sensorTimer=null;
const signed=v=>wrap(v+180)-180;
const canShow=()=>mode==='manual'||(raw!==null&&(source==='absolute'||offset!==null));
function today(){const d=new Date(Date.now()+8*3600000),m=d.getUTCMonth(),n=d.getUTCDate(),t=d.getUTCHours()*12+Math.floor(d.getUTCMinutes()/5);return{day:Math.round((Date.UTC(2025,m,Math.min(n,m===1?28:31))-Date.UTC(2025,0,1))/86400000)+1,idx:t}}
function debug(){const id=mode==='manual'?'Manual':source==='absolute'?'Earth-referenced compass':source==='relative'?'Relative sensor (needs landmark)':'Waiting for sensor';$('source-out').textContent=id;$('raw-out').textContent=raw===null||mode==='manual'?'—':raw.toFixed(1)+'°';$('offset-out').textContent=offset===null||mode==='manual'?'—':signed(offset).toFixed(1)+'°';$('camera-heading').textContent=canShow()?heading.toFixed(1)+'° · '+pitch.toFixed(1)+'° elev.':'Heading not established';$('flip').disabled=mode!=='sensor'||raw===null||!canShow();$('calibrate').disabled=mode==='sensor'&&raw===null;}

const date=n=>new Date(Date.UTC(2025,0,n)),fmt=i=>String(Math.floor(i/12)).padStart(2,'0')+':'+String(i%12*5).padStart(2,'0');
function selectDay(n){day=n;$('date').value=date(n).toISOString().slice(0,10);draw()}
function selectTime(n){idx=n;$('time').value=n;draw()}
function proj(v,w,h){const a=heading*R,p=pitch*R,r=roll*R;const x=v.east*Math.cos(a)-v.north*Math.sin(a), y=-v.east*Math.sin(a)*Math.sin(p)-v.north*Math.cos(a)*Math.sin(p)+v.up*Math.cos(p),z=v.east*Math.sin(a)*Math.cos(p)+v.north*Math.cos(a)*Math.cos(p)+v.up*Math.sin(p);if(z<=.035)return null;const f=w/2/Math.tan(+$('fov').value*R/2);return [w/2+f*(x*Math.cos(r)-y*Math.sin(r))/z,h/2-f*(y*Math.cos(r)+x*Math.sin(r))/z]}
function point(a,e){a*=R;e*=R;return{east:Math.sin(a)*Math.cos(e),north:Math.cos(a)*Math.cos(e),up:Math.sin(e)}}
function draw(){let w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;let d=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
function line(points,color,width=2,dash=[]){g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);let open=false;for(const p of points){if(!p||Math.abs(p[0]-w/2)>w*3||Math.abs(p[1]-h/2)>h*3){open=false;continue}if(!open){g.moveTo(...p);open=true}else g.lineTo(...p)}g.stroke();g.setLineDash([])}
function label(str,x,y,color){g.font='bold 12px system-ui';g.textAlign='center';g.strokeStyle='#102d42';g.lineWidth=3;g.strokeText(str,x,y);g.fillStyle=color;g.fillText(str,x,y)}
if(canShow()){
const horizon=[];for(let a=0;a<=360;a+=2)horizon.push(proj(point(a,0),w,h));line(horizon,'#ffffffa0',1,[4,4]);
for(const [name,a] of [['N',0],['NE',45],['E',90],['SE',135],['S',180],['SW',225],['W',270],['NW',315]]){const p=proj(point(a,0),w,h);if(p)label(name,p[0],p[1]-8,'#fff')}
function path(n,c,dash){const pts=[];for(let i=0;i<=288;i++){const s=E.sun(n,i/12);pts.push(s.up>0?proj(s,w,h):null)}line(pts,c,2.5,dash)}
if($('seasonal').checked){path(79,'#fff',[5,5]);path(172,'#62f5dc',[6,5]);path(355,'#ffc1f5',[6,5])}path(day,'#ffcf48',[]);
for(let hour=7;hour<=19;hour+=2){const s=E.sun(day,hour);if(s.up>0){const p=proj(s,w,h);if(p&&p[0]>16&&p[0]<w-16&&p[1]>15&&p[1]<h-12){g.fillStyle='#ffcf48';g.beginPath();g.arc(...p,3,0,Math.PI*2);g.fill();label(hour+':00',p[0],p[1]-9,'#ffdb66')}}}
const sun=E.sun(day,(idx+.5)/12),sp=sun.up>0?proj(sun,w,h):null;if(sp&&sp[0]>=0&&sp[0]<=w&&sp[1]>=0&&sp[1]<=h){g.fillStyle='#ffcf48';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(...sp,10,0,2*Math.PI);g.fill();g.stroke();label(fmt(idx),sp[0],sp[1]-16,'#fff')}else if(sun.up>0){label('Sun outside view · '+sun.azimuth.toFixed(0)+'° / '+sun.elevation.toFixed(0)+'°',w/2,h-15,'#fff')}else label('Sun below horizon',w/2,h-15,'#fff');
}else{label('Calibrate to a known bearing to reveal the path',w/2,h-15,'#fff')}
const sun=E.sun(day,(idx+.5)/12);
g.strokeStyle='#fff';g.lineWidth=1;g.beginPath();g.moveTo(w/2-10,h/2);g.lineTo(w/2+10,h/2);g.moveTo(w/2,h/2-10);g.lineTo(w/2,h/2+10);g.stroke();
$('az').textContent=sun.azimuth.toFixed(1)+'°';$('el').textContent=sun.elevation.toFixed(1)+'°';$('stamp').textContent=date(day).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})+' · '+fmt(idx);$('time-out').textContent=fmt(idx);$('head-out').textContent=heading.toFixed(0)+'°';$('pitch-out').textContent=pitch.toFixed(0)+'°';$('fov-out').textContent=$('fov').value+'°';$('viewinfo').textContent=mode==='manual'?'Manual view':offset!==null?'Phone · aligned':source==='absolute'?'Compass · approximate':'Phone · calibration required';$('head').value=wrap(Math.round(heading));$('pitch').value=clamp(Math.round(pitch),-30,89);debug()}
function setStatus(t){$('status').textContent=t}
function manual(){mode='manual';source=null;raw=null;offset=null;roll=0;clearTimeout(sensorTimer);$('head').disabled=false;$('pitch').disabled=false;$('calstatus').textContent='Manual view — enter a known bearing or adjust sliders.';draw()}
function orient(e){
 if(document.hidden||mode!=='sensor'||![e.alpha,e.beta,e.gamma].every(Number.isFinite))return;
 const next=(e.type==='deviceorientationabsolute'||e.absolute===true)?'absolute':'relative';
 // Prefer Earth-referenced orientation; never allow ordinary relative events to override it.
 // If a relative frame has already been deliberately aligned, preserve it until the user restarts.
 if(source==='absolute'&&next==='relative'||source==='relative'&&next==='absolute'&&offset!==null)return;
 if(source!==next){source=next;offset=null;raw=null}
 clearTimeout(sensorTimer);
 const a=e.alpha*R,b=e.beta*R,c=e.gamma*R;
 // W3C Z-X'-Y'' rotation, earth axes east,north,up. Rear optical axis = device -Z.
 const rot=(x,y,z)=>{const x1=Math.cos(c)*x+Math.sin(c)*z,z1=-Math.sin(c)*x+Math.cos(c)*z;const y2=Math.cos(b)*y-Math.sin(b)*z1,z2=Math.sin(b)*y+Math.cos(b)*z1;return{x:Math.cos(a)*x1-Math.sin(a)*y2,y:Math.sin(a)*x1+Math.cos(a)*y2,z:z2}};
 const f=rot(0,0,-1),u=rot(0,1,0);
 pitch=Math.asin(clamp(f.z,-1,1))/R;
 if(Math.hypot(f.x,f.y)>.04)raw=wrap(Math.atan2(f.x,f.y)/R);
 if(raw===null){setStatus('Hold the phone upright and point toward the horizon to establish a bearing.');draw();return}
 heading=wrap(raw+(offset??0));const ar=raw*R,pr=pitch*R,right={x:Math.cos(ar),y:-Math.sin(ar)},up={x:-Math.sin(ar)*Math.sin(pr),y:-Math.cos(ar)*Math.sin(pr),z:Math.cos(pr)};
 roll=Math.atan2(u.x*right.x+u.y*right.y,u.x*up.x+u.y*up.y+u.z*up.z)/R;
 if(offset!==null){setStatus('Orientation active · aligned to your reference.');$('calstatus').textContent='Bearing correction '+signed(offset).toFixed(1)+'°. Recalibrate if drift is observed.'}
 else if(source==='absolute'){setStatus('Earth-referenced compass detected. Verify against a known landmark.');$('calstatus').textContent='Approximate compass bearing; calibrate to true north for better alignment.'}
 else{setStatus('Relative orientation detected, not a geographical compass. Align to a known bearing to unlock the overlay.');$('calstatus').textContent='Relative sensor — calibration required. Point at a known landmark and enter its true bearing.'}
 $('head').disabled=true;$('pitch').disabled=true;draw()
}
$('sensor').onclick=async()=>{try{
 if(!window.DeviceOrientationEvent)throw Error('Orientation sensor unavailable');
 if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error('Permission denied');
 mode='sensor';offset=null;raw=null;source=null;window.addEventListener('deviceorientationabsolute',orient);window.addEventListener('deviceorientation',orient);$('head').disabled=true;$('pitch').disabled=true;setStatus('Waiting for compass or orientation data…');$('calstatus').textContent='Waiting for a reading.';draw();clearTimeout(sensorTimer);sensorTimer=setTimeout(()=>{if(mode==='sensor'&&source===null){manual();setStatus('No sensor readings. Manual view is available.')}},5000)
 }catch(e){manual();setStatus(e.message+' · use manual controls.')}};
$('calibrate').onclick=()=>{const b=Number($('bearing').value);if($('bearing').value===''||!Number.isFinite(b)||b<0||b>=360){$('calstatus').textContent='Enter a bearing from 0 to less than 360.';return}
 if(mode==='sensor'&&raw!==null){offset=wrap(b-raw);heading=wrap(b);$('calstatus').textContent='Bearing correction '+signed(offset).toFixed(1)+'°. Recalibrate if drift is observed.';setStatus('Orientation active · aligned to landmark.')}
 else if(mode==='manual'){heading=wrap(b);$('calstatus').textContent='Manual view centred on '+b+'°.'}
 else{$('calstatus').textContent='Wait for orientation data first.'}draw()};
$('flip').onclick=()=>{if(mode!=='sensor'||raw===null||!canShow())return;offset=wrap((offset??0)+180);heading=wrap(raw+offset);$('calstatus').textContent='180° correction applied. Verify against a known landmark.';setStatus('Heading manually reversed · confirm against a known bearing.');draw()};
$('manual').onclick=()=>{manual();setStatus('Manual bearing and elevation controls active.')};$('head').oninput=()=>{heading=+$('head').value;draw()};$('pitch').oninput=()=>{pitch=+$('pitch').value;draw()};$('fov').oninput=draw;$('seasonal').onchange=draw;
$('now').onclick=()=>{pause();const t=today();selectDay(t.day);selectTime(t.idx)};$('date').onchange=()=>{const d=new Date($('date').value+'T00:00:00Z');if(d.getUTCFullYear()===2025)selectDay(Math.round((d-Date.UTC(2025,0,1))/86400000)+1)};document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>selectDay(+b.dataset.day));document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>{pause();selectTime(+b.dataset.time)});$('time').oninput=()=>{pause();selectTime(+$('time').value)};
function pause(){clearInterval(timer);timer=null;$('play').textContent='Play day'}$('play').onclick=()=>{if(timer){pause();return}if(idx>=287)selectTime(0);$('play').textContent='Pause day';timer=setInterval(()=>{if(idx>=287)pause();else selectTime(idx+1)},100)};
function stop(){stream?.getTracks().forEach(t=>t.stop());stream=null;$('video').srcObject=null;$('sky').classList.remove('live');$('tag').textContent='Camera off · simulation';$('startcam').disabled=false;$('stopcam').disabled=true}
$('startcam').onclick=async()=>{try{$('startcam').disabled=true;if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera needs HTTPS or localhost');stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});$('video').srcObject=stream;await $('video').play();$('sky').classList.add('live');$('tag').textContent='Rear camera · estimated overlay';$('stopcam').disabled=false;setStatus('Camera active. Enable orientation or align manually.')}catch(e){stop();setStatus('Camera unavailable: '+e.message+'. Use the simulated sky.')}};$('stopcam').onclick=()=>{stop();setStatus('Camera stopped. Simulated sky remains available.')};document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(stream){stop();setStatus('Camera stopped while this page was hidden to conserve battery. Start rear camera to resume.')}}else{draw()}});window.addEventListener('pagehide',()=>{stop();pause();window.removeEventListener('deviceorientation',orient);window.removeEventListener('deviceorientationabsolute',orient);clearTimeout(sensorTimer)});new ResizeObserver(draw).observe(cv);selectDay(today().day);selectTime(idx);
})();
