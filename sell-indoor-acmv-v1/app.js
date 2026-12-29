'use strict';
const $=id=>document.getElementById(id),canvas=$('view'),ctx=canvas.getContext('2d'),stage=$('stage'),video=$('camera');
const ROOM={width:6.8,depth:9,height:3.595};
const refs=[[1.2,2.0],[5.6,2.0],[5.6,6.9],[1.2,6.9]];
const photoPoints=[[309/1600,242/720],[1176/1600,258/720],[1020/1600,441/720],[443/1600,436/720]];
const names=['1 · nearer LEFT light','2 · nearer RIGHT light','3 · farther RIGHT light','4 · farther LEFT light'];
const still=new Image(),entry=new Image();still.src='assets/ceiling.webp';entry.src='assets/entrance.webp';
let source='photo',mode='all',photoFacing='south',photoPreset=true,direction='south',stream=null,shot=null,points=photoPoints.map(p=>p.slice()),aligned=true,calibrating=false,pending=[],previous=null,last=0,lastFrame=0,clock=0,opacity=.85,on=true,paused=false,speed=1,ductShift=.3,ductDrop=.45,sourceRect={x:0,y:0,w:1,h:1};
const C={air:'#30d9a7',ret:'#ecbd72',fresh:'#a99afa',supply:'#22baff',water:'#ffad4b',inactive:'#8198a4'};
function canonical(p){return direction==='north'&&p.length===4?[p[2],p[3],p[0],p[1]]:p;}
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
function makeRoute(verts){
 let distances=[0];for(let i=1;i<verts.length;i++)distances.push(distances.at(-1)+Math.hypot(verts[i][0]-verts[i-1][0],verts[i][1]-verts[i-1][1]));
 return {verts,distances,length:distances.at(-1)};
}
function routePoint(r,d){
 d=Math.max(0,Math.min(r.length,d));let i=1;
 while(i<r.distances.length-1&&r.distances[i]<d)i++;
 let a=r.verts[i-1],b=r.verts[i],f=(d-r.distances[i-1])/(r.distances[i]-r.distances[i-1]||1);
 return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
}

function arrow(c,a,b,size){
 if(!a||!b)return false;let dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy);if(m<.1)return false;
 let ux=dx/m,uy=dy/m,x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,tip=[x+ux*size*.5,y+uy*size*.5],tail=[x-ux*size*.65,y-uy*size*.65];
 let wings=[[tip[0]-ux*size*.47-uy*size*.30,tip[1]-uy*size*.47+ux*size*.30],[tip[0]-ux*size*.47+uy*size*.30,tip[1]-uy*size*.47-ux*size*.30]];
 const path=()=>{c.beginPath();c.moveTo(...tail);c.lineTo(...tip);c.moveTo(...wings[0]);c.lineTo(...tip);c.lineTo(...wings[1]);};
 c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle='#062333';c.lineWidth=Math.max(2.6,size*.35);path();c.stroke();c.strokeStyle='#fff';c.lineWidth=Math.max(1.5,size*.18);path();c.stroke();c.restore();return true;
}
function flowArrows(c,r,P,size,spacing,position){
 // A staggered train of arrows, each independently tangent to the same route.
 // Arrows are not drawn across corners or pipe gaps: the head turns with the route.
 let step=position%spacing;
 for(let d=step;d<r.length;d+=spacing){
  if(d<.16||d>r.length-.16)continue;
  let e=Math.max(.13,spacing*.05),a=P(...routePoint(r,d-e)),b=P(...routePoint(r,d+e));
  arrow(c,a,b,size);
 }
}
function poly(p,fill,stroke,width=1){if(p.some(x=>!x))return;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(p,stroke,w=1){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.beginPath();let open=false;p.forEach(v=>{if(!v){open=false;return}if(!open){ctx.moveTo(...v);open=true}else ctx.lineTo(...v)});ctx.stroke()}
function fitImage(im){
 const sw=im.videoWidth||im.naturalWidth||im.width,sh=im.videoHeight||im.naturalHeight||im.height;
 if(!sw||!sh)return;
 const ratio=Math.min(canvas.width/sw,canvas.height/sh),w=sw*ratio,h=sh*ratio,x=(canvas.width-w)/2,y=(canvas.height-h)/2;
 sourceRect={x,y,w,h};ctx.drawImage(im,x,y,w,h);
}
function label(p,text,s=1){ctx.save();ctx.font='600 '+Math.max(12,16*s)+'px system-ui';let w=ctx.measureText(text).width;ctx.fillStyle='#092537e8';ctx.fillRect(p[0]-w/2-6,p[1]-13*s,w+12,25*s);ctx.fillStyle='#eafcff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,p[0],p[1]);ctx.restore()}

// Approximate reconstruction of slab-normal projection using the calibrated plane
// and a nominal camera FOV. Lower duct geometry is approximate, not surveyed.
function lowered(h,drop){
 const f=.8,fy=f*sourceRect.w/sourceRect.h;
 const ik=(a,b,c)=>[(a-.5*c)/f,(b-.5*c)/fy,c];
 const a=ik(h[0],h[3],h[6]),b=ik(h[1],h[4],h[7]);
 let z=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],n=Math.hypot(...z);
 if(!n)return h;const scale=(Math.hypot(...a)+Math.hypot(...b))/2;z=z.map(x=>x/n*scale*drop);
 const k=[f*z[0]+.5*z[2],fy*z[1]+.5*z[2],z[2]];
 const den=1-k[2];if(Math.abs(den)<.1)return h;
 const result=[h[0],h[1],h[2]-k[0],h[3],h[4],h[5]-k[1],h[6],h[7]-k[2]].map(v=>v/den);
 return result.every(Number.isFinite)?result:h;
}
function rect(P,x,y,w,d,fill,stroke){poly([P(x,y),P(x+w,y),P(x+w,y+d),P(x,y+d)],fill,stroke,2);}
function path(P,verts,color,w=3,arrows=true,spacing=1.3){
 const route=makeRoute(verts),v=verts.map(a=>P(...a));line(v,'#062333',w+3);line(v,on?color:C.inactive,w);
 if(arrows&&on)flowArrows(ctx,route,P,11,spacing,clock*spacing*.72);
}
function visible(p){return p&&p[0]>=sourceRect.x+12&&p[0]<=sourceRect.x+sourceRect.w-12&&p[1]>=sourceRect.y+12&&p[1]<=sourceRect.y+sourceRect.h-12;}
function callout(p,text,dx=0,dy=0){
 if(!visible(p))return;let x=Math.max(sourceRect.x+10,Math.min(sourceRect.x+sourceRect.w-10,p[0]+dx)),y=Math.max(sourceRect.y+16,Math.min(sourceRect.y+sourceRect.h-16,p[1]+dy));
 ctx.save();ctx.font='600 12px system-ui';let w=ctx.measureText(text).width+12;x=Math.max(sourceRect.x+w/2+2,Math.min(sourceRect.x+sourceRect.w-w/2-2,x));line([p,[x,y]],'#e6f7fa',1);label([x,y],text,.8);ctx.restore();
}
function diffuser(P,x,y,num){
 rect(P,x-.2,y-.125,.4,.25,on?'#55e4c6b3':'#a5b9bc66','#d9fff5');
 for(let i=1;i<5;i++)line([P(x-.2+i*.08,y-.125),P(x-.2+i*.08,y+.125)],'#e8fff2',1);
 const p=P(x,y);if(!visible(p))return;
 if(on){
  // Symbolic air discharge jets, not airflow CFD.
  let v=6+(clock*18)%18;
  for(let k=-1;k<=1;k++){const a=[p[0]+k*4,p[1]+3],b=[p[0]+k*v*.7,p[1]+v];line([a,b],'#77ffe0',2);arrow(ctx,a,b,8);}
 }
 callout(p,'D'+num,29,3);
}
function duct(P,withSupply=true){
 const xs=3.9;
 poly([P(xs-.30,1.25),P(xs+.30,1.25),P(xs+.30,5.5),P(xs+.125,6.0),P(xs+.125,8.15),P(xs-.125,8.15),P(xs-.125,6.0),P(xs-.30,5.5)],on?'#1dd8a638':'#63778044','#87f5d4',2.4);
 if(withSupply)path(P,[[xs,1.28],[xs,8.02]],C.air,3.5,true,1.0);
 [2.9,4.8,7.5].forEach((y,i)=>diffuser(P,xs,y,i+1));
 callout(P(xs,3.7),'Supply duct',-62,-7);
}
function water(P){
 // Drawn design route at north/corridor end. Branch placement is illustrative.
 path(P,[[.15,.20],[2.55,.20],[2.55,.72],[3.0,.72]],C.supply,3.5,true,1.05);
 path(P,[[3.0,.92],[2.75,.92],[2.75,.43],[.15,.43]],C.water,3.5,true,1.05);
 callout(P(1.5,.20),'CHWS 7.5°C',0,-23);callout(P(1.5,.43),'CHWR 13°C',0,22);
}
function unit(P){
 rect(P,2.9,.58,2.5,.85,'#102e3d9a','#d6e9f2');
 rect(P,3.05,.69,.36,.62,on?'#26baff88':'#8c9ea6aa','#63d7ff');
 for(let i=0;i<3;i++)line([P(3.1+i*.1,.70),P(3.1+i*.1,1.28)],'#c8f6ff',1.5);
 const p=P(4.0,1.0);if(visible(p))callout(p,'FCU · coil + fan',0,-25);
}
function airConnections(P){
 path(P,[[6.20,.94],[5.45,.94],[4.75,.94],[4.1,1.0]],C.ret,3,true,.8);
 path(P,[[1.65,.10],[1.65,.50],[2.9,.50],[2.9,.95]],C.fresh,2.5,true,.8);
 callout(P(5.9,.94),'Return air',-15,19);callout(P(1.8,.50),'Fresh air (design)',-10,22);
}
// Pre-aligned photograph: digitised visible diffuser centres and duct boundaries,
// rather than claiming calibrated 3D alignment for the historic site photo.
function photoDuct(x,y){
 const anchors=[[1.25,1060,-50,430],[2.9,953,270,250],[4.8,866,430,205],[7.5,806,534,100],[8.15,802,545,92]];
 let i=0;while(i<anchors.length-2&&y>anchors[i+1][0])i++;
 let a=anchors[i],b=anchors[i+1],u=(y-a[0])/(b[0]-a[0]);
 let px=a[1]+(b[1]-a[1])*u+(x-3.9)*(a[3]+(b[3]-a[3])*u),py=a[2]+(b[2]-a[2])*u;
 return [sourceRect.x+px/1600*sourceRect.w,sourceRect.y+py/720*sourceRect.h];
}
function photoXY(x,y){return [sourceRect.x+x/1600*sourceRect.w,sourceRect.y+y/720*sourceRect.h]}
function entryAnnotation(){
 const P=photoXY;
 // Actual photograph: identify equipment; the two pipes are shown as a conceptual
 // pair, not asserted to be the photographed supply/return identities.
 const f=P(915,463);poly([P(748,441),P(1052,424),P(1078,470),P(815,485)],'#26baff28','#d7f5ff',2);
 callout(f,'FCU · design position',-25,35);
 if(mode!=='water'){
  path(P,[[920,400],[790,380],[680,320],[490,245],[280,179],[35,85]],C.air,3.5,true,175);
  callout(P(500,245),'Supply air',15,-20);
 }
 if(mode!=='air'){
  path(P,[[1160,453],[1110,418],[1065,419],[1010,410],[965,441]],C.supply,3.5,true,110);
  path(P,[[965,452],[1025,429],[1080,435],[1130,446],[1170,465]],C.water,3.5,true,110);
  callout(P(1100,431),'CHW branch (illustrative)',-10,-38);
 }
}
function drawOverlay(projectionPoints=points){
 const h=homography(projectionPoints);if(!h)return;
 ctx.save();ctx.globalAlpha=opacity;ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();ctx.rect(sourceRect.x,sourceRect.y,sourceRect.w,sourceRect.h);ctx.clip();
 if(source==='photo'&&photoPreset&&!calibrating){
  if(photoFacing==='north')entryAnnotation();
  else if(mode!=='water')duct(photoDuct);else label([sourceRect.x+sourceRect.w/2,sourceRect.y+sourceRect.h*.50],'CHW branch at entrance · use Entrance photo',.8);
 }else{
  const P=projector(h),base=projector(lowered(h,ductDrop)),D=(x,y)=>base(x+ductShift,y);
  if(mode!=='water'){duct(D);airConnections(D);}
  unit(D);if(mode!=='air')water(P);
 }
 ctx.restore();
}
function text(c,s,x,y,color='#e9f5fa',size=13,align='center'){c.save();c.font='600 '+size+'px system-ui';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.restore()}
function box(c,x,y,w,h,title,fill='#173c4b',stroke='#5e8899'){c.fillStyle=fill;c.fillRect(x,y,w,h);c.strokeStyle=stroke;c.lineWidth=2;c.strokeRect(x,y,w,h);if(title)text(c,title,x+w/2,y+h/2);}
function route2(c,v,color,active=true,spacing=65){
 const r=makeRoute(v);c.save();c.beginPath();v.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=active?color:C.inactive;c.lineWidth=3.3;c.lineCap='round';c.lineJoin='round';c.stroke();if(active)flowArrows(c,r,(x,y)=>[x,y],10,spacing,clock*45);c.restore();
}
function drawSystem(){
 const el=$('system-plan'),r=el.getBoundingClientRect(),dpi=Math.min(window.devicePixelRatio||1,1.5),w=Math.max(1,Math.round(r.width*dpi)),h=Math.max(1,Math.round(r.height*dpi));if(el.width!==w||el.height!==h){el.width=w;el.height=h;}
 let c=el.getContext('2d');c.fillStyle='#0a2635';c.fillRect(0,0,w,h);c.save();
 // Use normalized logical layout, fitted without distortion (mobile and tablet).
 const W=400,H=260,sc=Math.min(w/W,h/H);c.translate((w-W*sc)/2,(h-H*sc)/2);c.scale(sc,sc);
 text(c,'CENTRAL CHILLED WATER',200,14,'#accbd5',11);
 box(c,12,26,113,49,'Chiller / plant');box(c,259,26,128,49,'FCU cooling coil');
 route2(c,[[125,39],[259,39]],C.supply,on,55);route2(c,[[259,62],[125,62]],C.water,on,55);
 text(c,'7.5°C',191,28,C.supply,11);text(c,'13°C',191,74,C.water,11);
 box(c,259,105,128,36,'FCU fan');route2(c,[[323,75],[323,105]],C.air,on,32);
 box(c,12,105,111,36,'Room return air');route2(c,[[123,123],[171,123],[171,86],[297,86],[297,75]],C.ret,on,56);
 text(c,'Heat extracted',83,90,C.ret,10);
 route2(c,[[323,141],[323,160],[52,160]],C.air,on,60);
 for(let i=0;i<3;i++){let x=66+i*133;route2(c,[[x,160],[x,185]],C.air,on,35);box(c,x-31,185,62,27,'D'+(i+1),'#1c514c','#78d3bb');route2(c,[[x,212],[x,233]],C.air,on,25);}
 text(c,'Cooling delivered to the room',200,246,'#c2f6e8',12);c.restore();
}
function drawSection(){
 const W=canvas.width,H=canvas.height;ctx.fillStyle='#0a2635';ctx.fillRect(0,0,W,H);ctx.save();const sc=Math.min(W/400,H/235);ctx.translate((W-400*sc)/2,(H-235*sc)/2);ctx.scale(sc,sc);
 text(ctx,'DUCTED FAN COIL UNIT · CONCEPTUAL CUTAWAY',200,17,'#c5e7f1',11);
 box(ctx,56,66,285,105,'','#183c4b','#82a6b3');
 // Filter, chilled-water coil, fan and discharge direction.
 for(let i=0;i<6;i++){ctx.strokeStyle='#d1b97e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(75+i*4,75);ctx.lineTo(75+i*4,160);ctx.stroke();}
 route2(ctx,[[133,35],[133,78],[168,78],[168,95],[128,95],[128,112],[168,112]],C.supply,on,31);
 route2(ctx,[[168,112],[168,129],[128,129],[128,146],[181,146],[181,67],[163,67],[163,35]],C.water,on,31);
 ctx.beginPath();ctx.arc(244,118,31,0,Math.PI*2);ctx.fillStyle='#0e2533';ctx.fill();ctx.strokeStyle='#8dc5c8';ctx.stroke();
 ctx.save();ctx.translate(244,118);ctx.rotate(on?clock*4:0);for(let k=0;k<4;k++){ctx.rotate(Math.PI/2);ctx.fillStyle='#77dfd3';ctx.beginPath();ctx.ellipse(12,0,19,6,0,0,Math.PI*2);ctx.fill();}ctx.restore();
 route2(ctx,[[8,118],[56,118]],C.ret,on,35);route2(ctx,[[274,118],[390,118]],C.air,on,50);

 text(ctx,'7.5°C',114,31,C.supply,10);text(ctx,'13°C',185,31,C.water,10);text(ctx,'Return',30,98,C.ret,10);text(ctx,'Supply',368,98,C.air,10);
 text(ctx,'Filter',83,185,'#d1b97e',11);text(ctx,'Cooling coil',148,185,'#a1e7ff',11);text(ctx,'Fan',244,185,'#92e9d6',11);text(ctx,'Air loses heat to chilled water at the coil',200,214,'#e7f5fa',12);ctx.restore();
}
function drawCalibration(){if(!calibrating)return;ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#f8d666';ctx.fillStyle='#f8d666';pending.forEach((p,i)=>{let x=sourceRect.x+p[0]*sourceRect.w,y=sourceRect.y+p[1]*sourceRect.h;ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.stroke();label([x,y-20],String(i+1),.8)});ctx.restore()}
function resize(){let r=stage.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.5),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}}

function render(t){requestAnimationFrame(render);if(!last)last=t;let dt=Math.min(.12,(t-last)/1000);last=t;if(on&&!paused)clock+=dt*speed;if(t-lastFrame<65)return;lastFrame=t;resize();ctx.fillStyle='#0b1821';ctx.fillRect(0,0,canvas.width,canvas.height);
 if(mode==='section'&&!calibrating){drawSection();drawSystem();return}
 let im=source==='live'?video:source==='frozen'?shot:photoFacing==='north'?entry:still;
 if(im&&(source==='live'?video.readyState>=2:source==='photo'?im.complete&&im.naturalWidth:shot))fitImage(im);
 if(aligned&&!calibrating)drawOverlay();if(calibrating&&pending.length===4&&validQuad(canonical(pending)))drawOverlay(canonical(pending));drawCalibration();if(!calibrating)drawSystem();
}
function updateMetrics(){$('phase').textContent=on?'FCU ON · simulation':'FCU OFF · simulation';$('power').textContent=on?'FCU ON':'FCU OFF';$('power').classList.toggle('primary',on);$('air-value').textContent=on?'1,412 CFM':'0 · demo';$('water-value').textContent=on?'9.82 GPM':'0 · demo';$('pause').disabled=!on;}
function updateSource(){
 stage.classList.toggle('live',source!=='photo');$('status').textContent=source==='live'?'Live · fixed view':source==='frozen'?'Frozen observation':'Site photo · preview';
 $('tag').textContent=source==='live'?(aligned?'Rear camera · approximate overlay':'Rear camera · align required'):source==='frozen'?(aligned?'Frozen · design overlay':'Frozen · align required'):'Actual lab photo · approximate annotation';
 $('start').textContent=source==='live'?'Stop camera':source==='frozen'?'Resume camera':'Start rear camera';
 $('align').disabled=source==='photo'&&photoFacing==='north';$('freeze').disabled=source!=='live';$('freeze-align').disabled=source!=='live';$('freeze-during').hidden=source!=='live';$('align-source').textContent=source==='live'?'Live camera · hold still':source==='frozen'?'Frozen frame · lower your phone':'Site photo · practice';$('help').textContent=source==='live'?'Hold phone still after alignment. Re-align after any movement. No continuous tracking.':source==='frozen'?'Camera released. Explore the ACMV modes without holding your phone up.':'Photo preview. For the FCU near the entrance, use Entrance photo or align live facing north.';
}
function stopStream(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.srcObject=null}
let alignScroll=0;
function closeAlignment(){
 if(calibrating){calibrating=false;$('camera-workspace').classList.remove('aligning');document.body.classList.remove('aligning');$('camera-slot').style.minHeight='';$('calibration').hidden=true;window.scrollTo(0,alignScroll);}
 $('guide').classList.remove('error');pending=[];updateSource();
}
function cancelAlignment(){if(previous){points=previous.points;aligned=previous.aligned;previous=null;}closeAlignment()}
function photoMode(facing='south'){stopStream();cancelAlignment();source='photo';photoFacing=facing;photoPreset=true;direction='south';$('direction').value='south';points=photoPoints.map(p=>p.slice());aligned=true;shot=null;updateSource()}
async function startCamera(){
 if(source==='live'){photoMode();return}
 if(!navigator.mediaDevices?.getUserMedia){$('help').textContent='Rear camera requires HTTPS (GitHub Pages) and camera permission.';return}
 $('start').disabled=true;
 try{
 let s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:960},height:{ideal:720},frameRate:{ideal:15,max:20}},audio:false});stopStream();stream=s;video.srcObject=s;await video.play();cancelAlignment();source='live';aligned=false;photoPreset=false;setMode('all');updateSource();
 }catch(e){stopStream();$('help').textContent='Camera unavailable: '+(e.message||e.name)+'. Try the site photo or allow camera access.';}
 finally{$('start').disabled=false}
}
function freeze(){
 if(source!=='live'||video.readyState<2)return false;
 shot=document.createElement('canvas');shot.width=video.videoWidth;shot.height=video.videoHeight;shot.getContext('2d').drawImage(video,0,0);
 stopStream();source='frozen';
 // A new captured frame can differ from the live frame used for the taps.
 if(calibrating){pending=[];aligned=false;previous={points:points.map(p=>p.slice()),aligned:false};updateGuide();}
 updateSource();return true;
}
function freezeAndAlign(){if(!freeze())return;aligned=false;startAlignment();}


function setMode(m){
 mode=m;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===m));
 if(source==='photo'&&photoPreset&&m==='water'&&photoFacing==='south'){photoFacing='north';updateSource();}
 $('explain').textContent=m==='water'?'The 7.5°C chilled-water design supply absorbs heat through the coil, then returns at 13°C. In the entrance photograph the branch pair is illustrated; actual supply/return identity has not been verified.':m==='air'?'The fan moves cooled air through the supply duct and three diffusers. Room air returns to the FCU; fresh-air admission is shown as a design connection.':m==='section'?'The filter, cooling coil and fan are conceptual internals of a ducted FCU, not a manufacturer-specific cutaway.':'Chilled water absorbs heat at the coil; the fan delivers cooled air to the three diffusers. Return air completes the local air circuit.';
 if(calibrating&&m==='section')cancelAlignment();
}
$('power').onclick=()=>{on=!on;updateMetrics()};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume arrows':'Pause arrows'};
$('speed').onchange=e=>speed=+e.target.value;
$('duct-shift').oninput=e=>{ductShift=+e.target.value;$('shift-text').textContent=(ductShift>=0?'+':'')+ductShift.toFixed(2)+' m'};
$('duct-drop').oninput=e=>{ductDrop=+e.target.value;$('drop-text').textContent=ductDrop.toFixed(2)+' m'};
function startAlignment(){
 if(mode==='section')setMode('all');if(calibrating||source==='photo'&&photoFacing==='north')return;
 previous={points:points.map(p=>p.slice()),aligned};alignScroll=window.scrollY||0;
 $('camera-slot').style.minHeight=$('camera-slot').getBoundingClientRect().height+'px';
 calibrating=true;pending=[];$('camera-workspace').classList.add('aligning');document.body.classList.add('aligning');
 $('calibration').hidden=false;updateSource();updateGuide();
 // Force immediate redraw after changing the stage dimensions; taps use the
 // image bounds, not CSS viewport bounds, so letterboxing remains correct.
 lastFrame=0;
}
function updateGuide(){
 const n=pending.length,valid=n===4&&validQuad(canonical(pending)),guide=$('guide');
 guide.textContent=n<4?'Tap '+names[n]:(valid?'4/4 · Preview ready. Apply alignment.':'Points do not form a valid layout. Undo or start over.');
 guide.classList.toggle('error',n===4&&!valid);
 $('apply').disabled=!valid;$('undo').disabled=n===0;
 document.querySelectorAll('[data-step]').forEach(e=>{let i=+e.dataset.step;e.classList.toggle('current',i===n);e.classList.toggle('done',i<n)});
}
canvas.addEventListener('pointerdown',e=>{if(!calibrating||pending.length===4)return;let r=canvas.getBoundingClientRect();let x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height,u=(x-sourceRect.x)/sourceRect.w,v=(y-sourceRect.y)/sourceRect.h;if(u<0||u>1||v<0||v>1)return;pending.push([u,v]);updateGuide()});
$('apply').onclick=()=>{if(!validQuad(canonical(pending)))return;points=canonical(pending).map(p=>p.slice());photoPreset=false;aligned=true;previous=null;closeAlignment()};
$('undo').onclick=()=>{pending.pop();updateGuide()};$('cancel').onclick=cancelAlignment;$('reset').onclick=()=>{pending=[];updateGuide()};
$('align').onclick=startAlignment;$('start').onclick=startCamera;$('freeze').onclick=freeze;$('photo').onclick=()=>photoMode('south');$('entry-photo').onclick=()=>photoMode('north');$('freeze-align').onclick=freezeAndAlign;$('freeze-during').onclick=freeze;
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('direction').onchange=e=>{direction=e.target.value;pending=[];updateGuide()};
$('opacity').oninput=e=>{opacity=+e.target.value/100;$('opacityText').textContent=e.target.value+'%'};

$('save').onclick=()=>{const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height+80;const c=out.getContext('2d');c.fillStyle='#102c3b';c.fillRect(0,0,out.width,out.height);c.drawImage(canvas,0,0);c.fillStyle='#fff';c.font='bold 14px system-ui';c.fillText('SELL–AR ACMV · '+mode.toUpperCase()+' · '+(on?'ON':'OFF'),10,canvas.height+22);c.font='12px system-ui';c.fillText('Design approximation · simulated flow · not as-built survey',10,canvas.height+44);out.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='SELL-ACMV-'+mode+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)},'image/png')};
window.addEventListener('pagehide',stopStream);document.addEventListener('visibilitychange',()=>{if(document.hidden&&source==='live')freeze()});
window.addEventListener('orientationchange',()=>{if(source==='live'){
 aligned=false;
 if(calibrating){pending=[];previous={points:points.map(p=>p.slice()),aligned:false};updateGuide();}
 updateSource();
 }lastFrame=0;});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&calibrating)cancelAlignment()});
updateMetrics();updateSource();setMode('all');requestAnimationFrame(render);
