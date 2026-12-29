'use strict';
const $=id=>document.getElementById(id), canvas=$('view'), ctx=canvas.getContext('2d'), stage=$('stage'), video=$('camera');
const ROOM={width:6.8,depth:9,height:3.595,spacing:.15,slab:.15,supply:14,return:19};
// Looking south: screen-left is east; the design manifold is on the west side near entrance.
// Light centres are approximate model references, not surveyed coordinates.
const refs=[[1.2,2.0],[5.6,2.0],[5.6,6.9],[1.2,6.9]];
const photoPoints=[[309/1600,242/720],[1176/1600,258/720],[1020/1600,441/720],[443/1600,436/720]];
const names=['1 · nearer LEFT light','2 · nearer RIGHT light','3 · farther RIGHT light','4 · farther LEFT light'];
const still=new Image(); still.src='assets/ceiling.webp';
let source='photo',mode='xray',stream=null,shot=null,points=photoPoints.map(p=>p.slice()),aligned=true,calibrating=false,pending=[],previous=null,hour=0,playing=false,last=0,clock=0,lastFrame=0,opacity=.82,sourceRect={x:0,y:0,w:1,h:1};
function solve(a,b){
 const n=b.length; a=a.map((r,i)=>[...r,b[i]]);
 for(let c=0;c<n;c++){let k=c;for(let r=c+1;r<n;r++)if(Math.abs(a[r][c])>Math.abs(a[k][c]))k=r;
 if(Math.abs(a[k][c])<1e-10)return null;[a[k],a[c]]=[a[c],a[k]];
 let v=a[c][c];for(let j=c;j<=n;j++)a[c][j]/=v;
 for(let r=0;r<n;r++)if(r!==c){v=a[r][c];for(let j=c;j<=n;j++)a[r][j]-=v*a[c][j];}}
 return a.map(r=>r[n]);
}
function homography(p){
 const a=[],b=[];for(let i=0;i<4;i++){const [x,y]=refs[i],[u,v]=p[i];a.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]);b.push(u,v)}
 return solve(a,b);
}
function validQuad(p){
 if(p.length!==4)return false;
 let cross=[];for(let i=0;i<4;i++){let a=p[i],b=p[(i+1)%4],c=p[(i+2)%4];cross.push((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]));}
 if(!cross.every(v=>v>.0005)&&!cross.every(v=>v<-.0005))return false;
 let h=homography(p);if(!h)return false;
 const denominators=[[0,0],[6.8,0],[6.8,9],[0,9]].map(([x,y])=>h[6]*x+h[7]*y+1);
 // Reject a vanishing line inside the model; align from farther back or use photo mode.
 return denominators.every(v=>v>.025)||denominators.every(v=>v<-.025);
}
function projector(h){return (x,y)=>{let d=h[6]*x+h[7]*y+1;if(Math.abs(d)<.018)return null;
 let u=(h[0]*x+h[1]*y+h[2])/d,v=(h[3]*x+h[4]*y+h[5])/d;
 if(!Number.isFinite(u+v)||Math.abs(u)>15||Math.abs(v)>15)return null;
 return [sourceRect.x+u*sourceRect.w,sourceRect.y+v*sourceRect.h];
}}
function makeLoops(){
 let loops=[];for(let k=0;k<3;k++){
 let x0=.34+k*2.06,y0=.69,y1=8.48,N=14,verts=[];
 // West-side header; three independent circuits use even runs and return near entrance.
 verts.push([6.33,.20+k*.10],[x0,.20+k*.10],[x0,y0]);
 for(let i=0;i<N;i++){let x=x0+i*ROOM.spacing, down=i%2===0;verts.push([x,down?y1:y0]);if(i<N-1)verts.push([x+ROOM.spacing,down?y1:y0]);}
 verts.push([x0+(N-1)*ROOM.spacing,.50+k*.07],[6.33,.50+k*.07]);
 let dense=[];for(let i=0;i<verts.length-1;i++){let a=verts[i],b=verts[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.08));for(let j=0;j<n;j++){let f=j/n;dense.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);}}dense.push(verts.at(-1));loops.push({verts,dense});
 }return loops;
}
const loops=makeLoops();
function thermal(h){return h<=6?20+8*Math.exp(-h/2.2):28-(28-(20+8*Math.exp(-6/2.2)))*Math.exp(-(h-6)/5);}
function color(t){const a=[38,184,255],b=[242,187,82],q=Math.max(0,Math.min(1,t));return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*q)).join(',')+')';}
function poly(p,fill,stroke,width=1){if(p.some(x=>!x))return;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(p,stroke,w=1){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.beginPath();let open=false;p.forEach(v=>{if(!v){open=false;return}if(!open){ctx.moveTo(...v);open=true}else ctx.lineTo(...v)});ctx.stroke()}
function fitImage(im){
 const sw=im.videoWidth||im.naturalWidth||im.width,sh=im.videoHeight||im.naturalHeight||im.height;
 if(!sw||!sh)return;
 const ratio=Math.min(canvas.width/sw,canvas.height/sh),w=sw*ratio,h=sh*ratio,x=(canvas.width-w)/2,y=(canvas.height-h)/2;
 sourceRect={x,y,w,h};ctx.drawImage(im,x,y,w,h);
}
function drawOverlay(){
 const h=homography(points);if(!h)return;const P=projector(h),s=Math.min(canvas.width,canvas.height)/600;
 ctx.save();ctx.globalAlpha=opacity;ctx.lineJoin='round';ctx.lineCap='round';
 const slabT=thermal(hour);
 if(mode==='thermal'){
 for(let k=0;k<3;k++){let x=.25+k*2.08;
 ctx.globalAlpha=opacity*.58;poly([P(x,.55),P(x+2.03,.55),P(x+2.03,8.65),P(x,8.65)],color((slabT-20)/8),'#9be8ef',1.5*s);}
 ctx.globalAlpha=opacity;
 }
 if(mode==='xray'||mode==='flow'||mode==='thermal'){
 for(let k=0;k<3;k++){let l=loops[k],verts=l.verts.map(v=>P(...v));
 line(verts,'rgba(2,29,46,.82)',4.4*s);line(verts,mode==='thermal'?'#d2f5ff':hour>=6?'#8bc3db':['#2bc1ff','#66e5ff','#46cfff'][k],2.2*s);
 if(mode==='flow'&&hour<6){
 const n=l.dense.length;for(let j=0;j<13;j++){let f=(clock*.13+j/13+k*.03)%1;let loc=P(...l.dense[Math.floor(f*(n-1))]);if(!loc)continue;ctx.beginPath();ctx.fillStyle=color(f);ctx.arc(...loc,4.6*s,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#062838';ctx.lineWidth=1*s;ctx.stroke();}
 }
 }
 const m=P(6.33,.35);if(m){ctx.fillStyle='#f4e5a2';ctx.strokeStyle='#0b2636';ctx.lineWidth=2*s;ctx.beginPath();ctx.arc(...m,7*s,0,Math.PI*2);ctx.fill();ctx.stroke();}
 }
 if(mode==='thermal'){
 const p=P(3.4,5.2);if(p)label(p,slabT.toFixed(1)+'°C · slab',s);
 }
 ctx.restore();
}
function label(p,text,s=1){ctx.save();ctx.font='600 '+Math.max(12,16*s)+'px system-ui';let w=ctx.measureText(text).width;ctx.fillStyle='#092537e8';ctx.fillRect(p[0]-w/2-6,p[1]-13*s,w+12,25*s);ctx.fillStyle='#eafcff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,p[0],p[1]);ctx.restore()}
function drawSection(){
 let W=canvas.width,H=canvas.height;ctx.fillStyle='#0c2534';ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(W*.08,H*.10);
 let w=W*.66,y=H*.13,sl=H*.32,sc=sl*.3,tile=sl/15,sz=Math.max(10,Math.min(W/35,H/22));
 ctx.font='bold '+sz*1.25+'px system-ui';ctx.fillStyle='#e7f5f7';ctx.fillText('Slab construction · design section',0,sz);
 ctx.fillStyle='#dce7eb';ctx.fillRect(0,y,w,tile);ctx.fillStyle='#a6a5a0';ctx.fillRect(0,y+tile,w,sc);ctx.fillStyle=color((thermal(hour)-20)/8);ctx.fillRect(0,y+tile+sc,w,sl);
 ctx.globalAlpha=.42;ctx.fillStyle='#d4dadd';ctx.fillRect(0,y+tile+sc,w,sl);ctx.globalAlpha=1;
 for(let i=0;i<7;i++){let x=w*(i+.5)/7,cy=y+tile+sc+sl/2,r=sl/15;ctx.beginPath();ctx.arc(x,cy,r,0,Math.PI*2);ctx.fillStyle='#073d63';ctx.fill();ctx.beginPath();ctx.arc(x,cy,r*.8,0,Math.PI*2);ctx.fillStyle=hour<6?'#37d0ff':'#7198ad';ctx.fill();ctx.beginPath();ctx.moveTo(x,cy+sl*.93);ctx.lineTo(x,cy+sl*.55);ctx.lineTo(x-r*.6,cy+sl*.65);ctx.moveTo(x,cy+sl*.55);ctx.lineTo(x+r*.6,cy+sl*.65);ctx.strokeStyle='#75eaff';ctx.lineWidth=2;ctx.stroke();}
 ctx.font=sz+'px system-ui';ctx.fillStyle='#eaf9fb';ctx.fillText('10 mm tile',w+8,y+sz*.5);ctx.fillText('45 mm screed',w+8,y+tile+sc*.65);ctx.fillText('150 mm slab',w+8,y+tile+sc+sl*.3);ctx.fillText('Ø20 PEX-a',w+8,y+tile+sc+sl*.65);ctx.fillText('75 mm to pipe centre',0,y+tile+sc+sl+H*.19);ctx.fillStyle='#98dce7';ctx.fillText('Heat transfer from room into slab',0,y+tile+sc+sl+H*.115);
 ctx.restore();
}
function drawCalibration(){if(!calibrating)return;ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#f8d666';ctx.fillStyle='#f8d666';pending.forEach((p,i)=>{let x=sourceRect.x+p[0]*sourceRect.w,y=sourceRect.y+p[1]*sourceRect.h;ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.stroke();label([x,y-20],String(i+1),.8)});ctx.restore()}
function resize(){let r=stage.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.5),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}}
function render(t){requestAnimationFrame(render);if(!last)last=t;let dt=Math.min(.1,(t-last)/1000);last=t;clock+=dt;if(playing){hour=Math.min(12,hour+dt*.6);if(hour>=12){playing=false;$('play').textContent='Play cycle'}updateMetrics();}
 if(t-lastFrame<70)return;lastFrame=t;resize();ctx.fillStyle='#0b1821';ctx.fillRect(0,0,canvas.width,canvas.height);
 if(mode==='section'&&!calibrating){drawSection();return}
 let im=source==='live'?video:source==='frozen'?shot:still;
 if(im&&(source==='live'?video.readyState>=2:source==='photo'?still.complete&&still.naturalWidth:shot))fitImage(im);
 if(aligned&&!calibrating)drawOverlay();drawCalibration();
}
function updateMetrics(){$('time').value=hour;$('elapsed').textContent=hour.toFixed(1)+' h';$('slab').textContent=thermal(hour).toFixed(1)+'°C';$('water').textContent=hour<6?'14 / 19°C':'OFF';$('phase').textContent=hour<6?'TABS ON':'TABS OFF · thermal storage'}
function updateSource(){
 stage.classList.toggle('live',source!=='photo');$('status').textContent=source==='live'?'Live · fixed view':source==='frozen'?'Frozen observation':'Site photo · preview';
 $('tag').textContent=source==='live'?(aligned?'Rear camera · approximate overlay':'Rear camera · align required'):source==='frozen'?(aligned?'Frozen · design overlay':'Frozen · align required'):'Actual lab photo · design overlay';
 $('start').textContent=source==='live'?'Stop camera':source==='frozen'?'Resume camera':'Start rear camera';
 $('freeze').disabled=source!=='live';$('help').textContent=source==='live'?'Hold phone still after alignment. Re-align after any movement. No continuous tracking.':source==='frozen'?'Camera released. Adjust the model and play the cooling cycle without moving the phone.':'Pre-aligned site photo. For live testing, face the south windows and align four lights.';
}
function stopStream(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.srcObject=null}
function cancelAlignment(){calibrating=false;pending=[];$('calibration').hidden=true;$('guide').hidden=true; if(previous){points=previous.points;aligned=previous.aligned;previous=null;}updateSource()}
function photoMode(){stopStream();cancelAlignment();source='photo';points=photoPoints.map(p=>p.slice());aligned=true;shot=null;updateSource()}
async function startCamera(){
 if(source==='live'){photoMode();return}
 if(!navigator.mediaDevices?.getUserMedia){$('help').textContent='Rear camera requires HTTPS (GitHub Pages) and camera permission.';return}
 $('start').disabled=true;
 try{
 let s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:960},height:{ideal:720},frameRate:{ideal:15,max:20}},audio:false});stopStream();stream=s;video.srcObject=s;await video.play();cancelAlignment();source='live';aligned=false;mode='xray';setMode(mode);updateSource();
 }catch(e){stopStream();$('help').textContent='Camera unavailable: '+(e.message||e.name)+'. Try the site photo or allow camera access.';}
 finally{$('start').disabled=false}
}
function freeze(){if(source!=='live'||video.readyState<2)return;shot=document.createElement('canvas');shot.width=video.videoWidth;shot.height=video.videoHeight;shot.getContext('2d').drawImage(video,0,0);stopStream();source='frozen';updateSource()}
function setMode(m){mode=m;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===m));if(calibrating&&m==='section')cancelAlignment()}
function startAlignment(){if(mode==='section')setMode('xray');if(calibrating)return;previous={points:points.map(p=>p.slice()),aligned};calibrating=true;pending=[];$('calibration').hidden=false;$('guide').hidden=false;updateGuide()}
function updateGuide(){$('guide').textContent=pending.length<4?'Tap '+names[pending.length]:'Four points selected · Apply alignment';$('apply').disabled=pending.length!==4;$('undo').disabled=pending.length===0;}
canvas.addEventListener('pointerdown',e=>{if(!calibrating||pending.length===4)return;let r=canvas.getBoundingClientRect();let x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height,u=(x-sourceRect.x)/sourceRect.w,v=(y-sourceRect.y)/sourceRect.h;if(u<0||u>1||v<0||v>1)return;pending.push([u,v]);updateGuide()});
$('apply').onclick=()=>{if(!validQuad(pending)){$('guide').textContent='Alignment rejected: choose four lights in order; try a less steep viewing angle.';return}points=pending.map(p=>p.slice());aligned=true;previous=null;calibrating=false;$('calibration').hidden=true;$('guide').hidden=true;updateSource()};
$('undo').onclick=()=>{pending.pop();updateGuide()};$('cancel').onclick=cancelAlignment;$('reset').onclick=()=>{cancelAlignment();aligned=source==='photo';points=photoPoints.map(p=>p.slice());updateSource()};
$('align').onclick=startAlignment;$('start').onclick=startCamera;$('freeze').onclick=freeze;$('photo').onclick=photoMode;
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('opacity').oninput=e=>{opacity=+e.target.value/100;$('opacityText').textContent=e.target.value+'%'};
$('time').oninput=e=>{hour=+e.target.value;playing=false;$('play').textContent='Play cycle';updateMetrics()};
$('play').onclick=()=>{if(playing){playing=false;$('play').textContent='Resume cycle'}else{if(hour>=12)hour=0;playing=true;$('play').textContent='Pause cycle'}updateMetrics()};
$('save').onclick=()=>{const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height+90;const c=out.getContext('2d');c.fillStyle='#102c3b';c.fillRect(0,0,out.width,out.height);c.drawImage(canvas,0,0);c.fillStyle='#fff';c.font='bold 14px system-ui';c.fillText('SELL–AR · Sustainable Energy Lab · '+mode.toUpperCase(),10,canvas.height+21);c.font='12px system-ui';c.fillText('Simulated: '+hour.toFixed(1)+' h · slab '+thermal(hour).toFixed(1)+'°C · '+(hour<6?'TABS ON':'TABS OFF'),10,canvas.height+42);c.fillText('Design-based approximation · not for construction or drilling',10,canvas.height+63);out.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='SELL-TABS-'+mode+'-'+hour.toFixed(1)+'h.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)},'image/png')};
window.addEventListener('pagehide',stopStream);document.addEventListener('visibilitychange',()=>{if(document.hidden&&source==='live')freeze()});
window.addEventListener('orientationchange',()=>{if(source==='live'){aligned=false;cancelAlignment();aligned=false;updateSource()}});
updateMetrics();updateSource();requestAnimationFrame(render);
