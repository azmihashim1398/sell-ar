'use strict';
const $=id=>document.getElementById(id),canvas=$('view'),ctx=canvas.getContext('2d'),stage=$('stage'),video=$('camera');
const images={};for(const [key,file] of Object.entries({south:'ceiling.webp',north:'fcu-overview.webp','air-detail':'fcu-air.webp','water-detail':'fcu-water.webp'})){const im=new Image();im.src='assets/'+file;images[key]=im;}
let pipeSwap=true;
let source='photo',mode='all',photoFacing='south',stream=null,shot=null,calibrating=false,pending=[],component='duct',last=0,lastFrame=0,clock=0,opacity=.78,on=true,paused=false,speed=1,widthFactor=1,sourceRect={x:0,y:0,w:1,h:1};
const C={air:'#30d9a7',ret:'#ecbd72',fresh:'#a99afa',supply:'#22baff',water:'#ffad4b',inactive:'#8198a4'};
const photoDefaults={south:{},north:{},'air-detail':{},'water-detail':{}};
let cameraRegistration={}, photoRegistration=JSON.parse(JSON.stringify(photoDefaults));
try{const saved=JSON.parse(localStorage.getItem('sell-acmv-v13-photo')||'null');if(saved&&saved.south&&saved.north)photoRegistration={...photoDefaults,...saved};}catch(e){}
const prompts={
 duct:['D1 — diffuser nearest FCU','D2 — middle diffuser','D3 — diffuser farthest from FCU'],
 fcu:['FCU corner 1','FCU corner 2 (clockwise)','FCU corner 3','FCU corner 4'],
 water:['Supply pipe — away from FCU','Supply pipe — bend','Supply pipe — FCU connection','Return pipe — FCU connection','Return pipe — bend','Return pipe — away from FCU']
};
function registration(){return source==='photo'?photoRegistration[photoFacing]:cameraRegistration}
function savePhoto(){try{localStorage.setItem('sell-acmv-v13-photo',JSON.stringify(photoRegistration))}catch(e){}}
function Pn(x,y){return [sourceRect.x+x*sourceRect.w,sourceRect.y+y*sourceRect.h]}
function photoXY(x,y){return Pn(x/1600,y/720)}
function centre(p){return [p.reduce((s,x)=>s+x[0],0)/p.length,p.reduce((s,x)=>s+x[1],0)/p.length]}
function valid(kind,p){
 if(p.length!==prompts[kind].length)return false;
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 if(kind==='duct')return dist(p[0],p[1])>.025&&dist(p[1],p[2])>.025&&dist(p[0],p[2])>Math.max(dist(p[0],p[1]),dist(p[1],p[2]))*.7;
 if(kind==='water')return [0,1,3,4].every(i=>dist(p[i],p[i+1])>.008)&&dist(p[2],p[3])>.006;
 const cross=p.map((v,i)=>{let b=p[(i+1)%4],c=p[(i+2)%4];return (b[0]-v[0])*(c[1]-b[1])-(b[1]-v[1])*(c[0]-b[0])});
 return cross.every(v=>v>.0001)||cross.every(v=>v<-.0001);
}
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

function path(P,verts,color,w=3,arrows=true,spacing=65){
 const route=makeRoute(verts),v=verts.map(a=>P(...a));line(v,'#062333',w+2.5);line(v,on?color:C.inactive,w);
 if(arrows&&on)flowArrows(ctx,route,P,11,spacing,clock*spacing*.72);
}
function visible(p){return p&&p[0]>=sourceRect.x+12&&p[0]<=sourceRect.x+sourceRect.w-12&&p[1]>=sourceRect.y+12&&p[1]<=sourceRect.y+sourceRect.h-12;}
function callout(p,text,dx=0,dy=0){
 if(!visible(p))return;let x=p[0]+dx,y=Math.max(sourceRect.y+16,Math.min(sourceRect.y+sourceRect.h-16,p[1]+dy));
 ctx.save();ctx.font='600 12px system-ui';let w=ctx.measureText(text).width+12;x=Math.max(sourceRect.x+w/2+2,Math.min(sourceRect.x+sourceRect.w-w/2-2,x));line([p,[x,y]],'#e6f7fa',1);label([x,y],text,.8);ctx.restore();
}
const I=(x,y)=>[x,y];
function flow(v,color,w=3){path(I,v,color,w,true,Math.max(36,sourceRect.w*.105))}
function diffuserQuad(q,n){
 poly(q,on?'#56efd03b':'#a5b9bc33','#bcffe9',1.8);
 for(let i=1;i<5;i++){const f=i/5,m=(a,b)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];line([m(q[0],q[1]),m(q[3],q[2])],'#caf8ef',.8)}
 const p=centre(q);if(!visible(p))return;
 if(on)for(let k=-1;k<=1;k++){const v=8+(clock*13)%12,a=[p[0]+k*4,p[1]+3],b=[p[0]+k*v*.65,p[1]+v];line([a,b],'#77ffe0',1.5);arrow(ctx,a,b,7)}
 callout(p,n===null?'Supply grille':'D'+n,35,5);
}
const southOutline=[[669,0],[1194,0],[1134,116],[1116,163],[1004,322],[984,343],[937,411],[910,420],[866,459],[838,508],[836,530],[785,532],[784,508],[801,478],[777,422],[777,375],[803,334],[830,286],[851,207],[843,160],[870,117]];
const southDiff=[[[918,239],[1017,239],[984,303],[889,303]],[[847,416],[908,416],[885,445],[826,445]],[[790,532],[835,532],[828,544],[783,544]]];
const southRoute=[[1080,0],[1032,112],[953,271],[866,430],[809,538]];
// New 1536 × 691 reference photographs: traced visible physical boundaries;
// hidden routes are intentionally drawn dashed, not as surveyed components.
const ref13={
 north:{
  fcu:[[272,326],[704,160],[930,276],[965,320],[850,376],[565,412],[423,383]],
  grille:[[530,363],[752,306],[839,348],[617,397]],
  duct:[[0,0],[354,0],[704,146],[691,171],[279,320],[223,281],[0,189]],
  air:[[385,274],[222,213],[65,132],[0,107]],
  // A = rear/valve-side branch; B = front/strainer-side branch.
  // Each segment runs wall-to-FCU, with deliberate gaps at occlusions.
  a:[[[1195,296],[1139,262],[1080,226],[1034,202],[1008,188],[972,166],[950,152],[934,141]],[[940,74],[929,57],[915,43],[902,45],[849,64],[792,84],[748,98],[719,109]]],
  b:[[[1258,298],[1200,260],[1137,221],[1092,188],[1070,170],[1030,137],[1001,112],[978,90],[966,79],[949,84],[898,99],[843,116],[785,131],[749,142],[728,147]]],
  aLabel:[1102,240],bLabel:[1032,137],concealed:[722,126],
  intake:[[681,463],[681,418],[681,353]],
  hidden:[[681,353],[576,310],[385,274]]
 },
 'air-detail':{
  fcu:[[70,52],[496,103],[635,130],[791,240],[566,611],[375,622],[390,577],[125,594]],
  grille:[[147,325],[405,330],[352,536],[155,536]],
  duct:[[791,240],[1040,168],[1086,163],[1140,180],[1180,195],[1408,207],[1460,220],[1536,232],[1536,398],[1314,380],[1245,407],[1121,397],[1047,389],[960,402],[794,470],[620,533]],
  air:[[695,426],[910,326],[1076,311],[1192,373],[1400,303],[1536,301]],
  intake:[[275,650],[275,567],[275,429]],
  hidden:[[275,429],[450,429],[570,434],[695,426]],
  diff:[[[1171,349],[1300,356],[1235,400],[1110,402]]]
 },
 'water-detail':{
  fcu:[[747,0],[1354,0],[1344,227],[798,250]],
  // Same branches viewed from underneath: A upper run, B lower run.
  // Do not trace the black pipes crossing or entering the drain-pan area.
  a:[[[126,387],[197,386],[235,386]],[[294,387],[350,389],[455,388],[600,389],[675,390],[713,391],[750,391]],[[846,386],[870,389]],[[1080,372],[1094,354],[1109,340],[1128,331],[1141,317],[1142,281],[1141,239]]],
  b:[[[164,454],[215,454],[278,459]],[[356,472],[448,479],[567,481],[666,484],[750,486],[848,489],[902,491],[984,497]],[[1057,472],[1100,473],[1151,473]],[[1228,454],[1229,399],[1229,345],[1229,288],[1229,235]]],
  aLabel:[540,389],bLabel:[630,483],concealed:[1200,235],waterCloseup:true

 }
};
const px13=v=>Pn(v[0]/1536,v[1]/691);
function dashPath(v,color,w=2){ctx.save();ctx.setLineDash([7,5]);line(v,color,w);ctx.restore()}
function localFlow(v,color,w=3){path(I,v,color,w,true,Math.max(25,sourceRect.w*.085))}
function drawReferenceFCU(data,showAir,showWater,showFcu,custom){
 const q=custom.fcu?custom.fcu.map(v=>Pn(...v)):data.fcu.map(px13);
 if(showFcu){poly(q,'#26baff22','#a9eaff',2);callout(centre(q),data.waterCloseup?'FCU / pan area':'FCU assembly',-8,-30)}
 if(showAir&&data.duct){
   poly(data.duct.map(px13),'#28dca62a','#78f3cd',2);
   localFlow(data.air.map(px13),C.air,3.5);
   if(data.diff)data.diff.forEach(g=>diffuserQuad(g.map(px13),null));
   callout(px13(data.air[1]),'Supply duct',0,-24);
 }
 if(showAir&&data.grille){
   const g=data.grille.map(px13);poly(g,'#ecbd7240','#ffe1a0',2);
   const intake=data.intake.map(px13);
   localFlow(intake,C.ret,3.5);
   callout(centre(g),'Return-air grille',0,23);
   if(showFcu){let hidden=data.hidden.map(px13);dashPath(hidden,on?C.ret:C.inactive,2.5);if(on)flowArrows(ctx,makeRoute(hidden),I,10,Math.max(30,sourceRect.w*.10),clock*45);}
 }
 if(showWater){
   if(custom.water)drawWater(custom.water.slice(0,3).map(v=>Pn(...v)),custom.water.slice(3).map(v=>Pn(...v)),q);
   else if(data.a&&data.b)drawPipePair(data);
 }
}
function drawPipePair(data){
 // Draw arrows only on visible metal-clad portions. No line or arrow across
 // intervening black insulated services or inside the unit.
 for(const [key,segments,anchor,dy] of [['A',data.a,data.aLabel,-28],['B',data.b,data.bLabel,28]]){
   const isSupply=key==='A'?!pipeSwap:pipeSwap,color=isSupply?C.supply:C.water;
   for(const segment of segments){
     const points=segment.map(px13);
     localFlow(isSupply?points:points.slice().reverse(),color,3.5);
   }
   callout(px13(anchor),key+(isSupply?' · supply*':' · return*'),0,data.waterCloseup?dy:-dy);
 }
 callout(px13(data.concealed),'Connection obscured',data.waterCloseup?0:-26,data.waterCloseup?-35:-35);
}
function drawPhotoDuct(custom){
 let south=true,transform=v=>photoXY(...v);
 if(custom&&south){
   // On this known image, preserve the traced geometry rather than replacing it
   // with an inferred strip. Each selected grille centre gets its own displacement.
   const refs=southDiff.map(q=>centre(q)),dst=custom.map(p=>Pn(...p)),src=refs.map(v=>photoXY(...v));
   const delta=src.map((p,i)=>[dst[i][0]-p[0],dst[i][1]-p[1]]);
   transform=v=>{let q=photoXY(...v),i=v[1]<refs[1][1]?0:1;
     const f=Math.max(0,Math.min(1,(v[1]-refs[i][1])/(refs[i+1][1]-refs[i][1])));
     const shift=delta[i].map((a,k)=>a+(delta[i+1][k]-a)*f);
     const axis=src[i][0]+(src[i+1][0]-src[i][0])*f;
     return [q[0]+shift[0]+(q[0]-axis)*(widthFactor-1),q[1]+shift[1]];
   };
 }
 let q=southOutline.map(transform);
 poly(q,on?'#28dca62a':'#74878b25','#78f3cd',2);
 flow(southRoute.map(transform),C.air);
 southDiff.forEach((v,i)=>diffuserQuad(v.map(transform),i+1));
 callout(transform(south?[920,352]:[600,352]),'Supply duct',-57,-15);
}
function manualDuct(points){
 let p=points.map(v=>Pn(...v)),dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),unit=(a,b)=>{let l=dist(a,b)||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l]};
 let d1=dist(p[0],p[1]),d2=dist(p[1],p[2]),t0=unit(p[0],p[1]),t1=unit(p[1],p[2]);
 let t=[t0,unit(p[0],p[2]),t1],base=Math.max(6,Math.min(sourceRect.w*.13,(d1+d2)*.14))*widthFactor;
 let widths=[base*1.15,base,base*.53];
 // Fixed-view strip follows taps exactly. Widths are inferred, not surveyed.
 let ends=[ [p[0][0]-t0[0]*d1*.8,p[0][1]-t0[1]*d1*.8],...p,[p[2][0]+t1[0]*d2*.12,p[2][1]+t1[1]*d2*.12] ];
 let tang=[t0,...t,t1],w=[widths[0]*1.5,...widths,widths[2]*.85];
 const edge=k=>ends.map((v,i)=>[v[0]-tang[i][1]*w[i]*k,v[1]+tang[i][0]*w[i]*k]);
 poly([...edge(1),...edge(-1).reverse()],on?'#28dca62a':'#74878b25','#78f3cd',2);
 flow(ends,C.air);
 p.forEach((v,i)=>{let a=t[i],ww=widths[i]*.68,hh=ww*.36;let q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,z])=>[v[0]-a[1]*u*ww+a[0]*z*hh,v[1]+a[0]*u*ww+a[1]*z*hh]);diffuserQuad(q,i+1)});
}
function drawFCU(q){
 poly(q,'#26baff24','#d7f5ff',2);let mid=centre(q);
 callout(mid,'FCU · coil + fan',0,32);
}
function drawWater(s,r,q){
 flow(s,C.supply,3.5);flow(r,C.water,3.5);
 // Show conceptual connection inside the coil only, not as a verified hidden pipe.
 if(q){const c=centre(q);dashPath([s.at(-1),c,r[0]],'#f2f4f6aa',1.5);callout(c,'Coil link (illustrative)',0,-22)}
 callout(s[1],'CHWS 7.5°C*',-35,-28);callout(r[1],'CHWR 13°C*',45,22);
}
function drawOverlay(){
 const a={...registration()};if(calibrating&&valid(component,pending))a[component]=pending;
 const photo=source==='photo',data=photo?ref13[photoFacing]:null;
 ctx.save();ctx.globalAlpha=opacity;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();ctx.rect(sourceRect.x,sourceRect.y,sourceRect.w,sourceRect.h);ctx.clip();
 const ready=!calibrating||valid(component,pending);
 const showD=calibrating?component==='duct':mode!=='water',showF=calibrating?component==='fcu':true,showW=calibrating?component==='water':mode!=='air';
 if(ready){
  if(data){
    drawReferenceFCU(data,showD&&!a.duct,showW,showF,a);
    if(showD&&a.duct)manualDuct(a.duct);
  }else{
    if(showD){if(a.duct&&photo&&photoFacing==='south')drawPhotoDuct(a.duct);else if(a.duct)manualDuct(a.duct);else if(photo)drawPhotoDuct();}
    let q=a.fcu?a.fcu.map(v=>Pn(...v)):null;
    if(showF&&q)drawFCU(q);
    if(showW&&a.water)drawWater(a.water.slice(0,3).map(v=>Pn(...v)),a.water.slice(3).map(v=>Pn(...v)),q);
  }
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
 route2(ctx,[[8,118],[56,118],[119,118]],C.ret,on,35);route2(ctx,[[188,118],[212,118]],C.air,on,30);route2(ctx,[[274,118],[390,118]],C.air,on,50);

 text(ctx,'7.5°C',114,31,C.supply,10);text(ctx,'13°C',185,31,C.water,10);text(ctx,'Return',30,98,C.ret,10);text(ctx,'Supply',368,98,C.air,10);
 text(ctx,'Filter',83,185,'#d1b97e',11);text(ctx,'Cooling coil',148,185,'#a1e7ff',11);text(ctx,'Fan',244,185,'#92e9d6',11);text(ctx,'Air loses heat to chilled water at the coil',200,214,'#e7f5fa',12);ctx.restore();
}
function drawCalibration(){if(!calibrating)return;ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#f8d666';ctx.fillStyle='#f8d666';pending.forEach((p,i)=>{let x=sourceRect.x+p[0]*sourceRect.w,y=sourceRect.y+p[1]*sourceRect.h;ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.stroke();label([x,y-20],String(i+1),.8)});ctx.restore()}
function resize(){let r=stage.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.5),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}}

function render(t){requestAnimationFrame(render);if(!last)last=t;let dt=Math.min(.12,(t-last)/1000);last=t;if(on&&!paused)clock+=dt*speed;if(t-lastFrame<65)return;lastFrame=t;resize();ctx.fillStyle='#0b1821';ctx.fillRect(0,0,canvas.width,canvas.height);
 if(mode==='section'&&!calibrating){drawSection();drawSystem();return}
 let im=source==='live'?video:source==='frozen'?shot:images[photoFacing];
 if(im&&(source==='live'?video.readyState>=2:source==='photo'?im.complete&&im.naturalWidth:shot))fitImage(im);
 drawOverlay();drawCalibration();if(!calibrating)drawSystem();
}
function updateMetrics(){$('phase').textContent=on?'FCU ON · simulation':'FCU OFF · simulation';$('power').textContent=on?'FCU ON':'FCU OFF';$('power').classList.toggle('primary',on);$('air-value').textContent=on?'1,412 CFM':'0 · demo';$('water-value').textContent=on?'9.82 GPM':'0 · demo';$('pause').disabled=!on;}
function updateSource(){
 stage.classList.toggle('live',source!=='photo');$('status').textContent=source==='live'?'Live · fixed view':source==='frozen'?'Frozen observation':'Site photo · pre-aligned';
 $('tag').textContent=source==='photo'?'Actual lab photo · registered reference':source==='frozen'?'Frozen view · manual alignment':'Rear camera · align components';
 $('start').textContent=source==='live'?'Stop camera':source==='frozen'?'Resume camera':'Start rear camera';
 $('align').disabled=false;$('freeze').disabled=source!=='live';$('freeze-align').disabled=source!=='live';$('freeze-during').hidden=source!=='live';
 $('align-source').textContent=source==='live'?'Live camera · hold still':source==='frozen'?'Frozen frame · lower your phone':'Site photo · practice';
 $('reset-photo').disabled=source!=='photo';
 const names=Object.keys(registration());$('registration-status').textContent=source==='photo'?(names.length?'Custom: '+names.join(', '):'Reference alignment ready'):(names.length?'Aligned: '+names.join(', '):'No components aligned');
 document.querySelectorAll('[data-photo]').forEach(b=>b.classList.toggle('selected',source==='photo'&&b.dataset.photo===photoFacing));
 const showPipe=source==='photo'&&['north','water-detail'].includes(photoFacing)&&mode!=='air'&&mode!=='section'&&!registration().water;
 $('pipe-controls').hidden=!showPipe;$('assignment-note').hidden=!showPipe;
 $('pipe-mapping').textContent=pipeSwap?'A = return · B = supply':'A = supply · B = return';
 $('help').textContent=source==='live'?'Hold phone still, or use Freeze & align. Re-align after any movement.':source==='frozen'?'Camera released. Align components independently on this fixed image.':({south:'Pre-aligned supply duct and three diffusers. Select FCU overview for the full assembly.',north:'Re-traced metal-clad chilled-water branches. Gaps indicate obscured sections; pipe assignment is provisional.','air-detail':'Return grille and supply duct. Dashed arrows indicate concealed airflow through the unit.','water-detail':'Arrows follow only visible metal-clad sections. Black pipes are not classified here. A/B roles are provisional.'})[photoFacing];
}
function stopStream(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.srcObject=null}
let alignScroll=0;
function closeAlignment(){if(calibrating){calibrating=false;$('camera-workspace').classList.remove('aligning');document.body.classList.remove('aligning');$('camera-slot').style.minHeight='';$('calibration').hidden=true;window.scrollTo(0,alignScroll);}pending=[];updateSource();}
function cancelAlignment(){closeAlignment()}
function photoMode(facing='south'){stopStream();cancelAlignment();source='photo';photoFacing=facing;shot=null;if(facing==='water-detail')setMode('water');else if(facing==='air-detail')setMode('air');else setMode('all');updateSource()}
async function startCamera(){
 if(source==='live'){photoMode();return}
 if(!navigator.mediaDevices?.getUserMedia){$('help').textContent='Rear camera requires HTTPS and camera permission.';return}
 $('start').disabled=true;
 try{let s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:960},height:{ideal:720},frameRate:{ideal:15,max:20}},audio:false});stopStream();stream=s;video.srcObject=s;await video.play();cancelAlignment();source='live';cameraRegistration={};setMode('all');updateSource();}
 catch(e){stopStream();$('help').textContent='Camera unavailable: '+(e.message||e.name)+'. Try the site photo or allow camera access.';}finally{$('start').disabled=false}
}
function freeze(){
 if(source!=='live'||video.readyState<2)return false;
 shot=document.createElement('canvas');shot.width=video.videoWidth;shot.height=video.videoHeight;shot.getContext('2d').drawImage(video,0,0);stopStream();source='frozen';cameraRegistration={};pending=[];if(calibrating)updateGuide();updateSource();return true;
}
function freezeAndAlign(){if(freeze())startAlignment()}
function setMode(m){
 mode=m;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===m));
 if(source==='photo'&&m==='water'&&!['north','water-detail'].includes(photoFacing)&&!registration().water){photoFacing='water-detail';}if(source==='photo'&&m==='air'&&photoFacing==='water-detail'){photoFacing='air-detail';}updateSource();
 $('explain').textContent=m==='water'?'Chilled-water supply absorbs heat at the coil, then returns to the central plant. Pipe identities and concealed connection are illustrative.':m==='air'?'The fan moves cooled air through the duct and diffusers. Room air returns to the FCU.':m==='section'?'Conceptual FCU internals, not a manufacturer-specific cutaway.':'Chilled water absorbs heat at the coil; the fan supplies cooled air through the duct.';
 if(calibrating&&m==='section')cancelAlignment();
}
$('swap-pipes').onclick=()=>{pipeSwap=!pipeSwap;updateSource()};
$('power').onclick=()=>{on=!on;updateMetrics()};$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume arrows':'Pause arrows'};
$('speed').onchange=e=>speed=+e.target.value;
$('duct-width').oninput=e=>{widthFactor=+e.target.value/100;$('width-text').textContent=e.target.value+'%'};
$('reset-photo').onclick=()=>{if(source!=='photo')return;photoRegistration[photoFacing]={};savePhoto();updateSource()};
function startAlignment(){
 if(mode==='section')setMode('all');if(calibrating)return;
 if(source==='photo')component=photoFacing==='water-detail'?'water':photoFacing==='south'?'duct':'fcu';
 else component=mode==='water'?'water':'duct';
 $('component').value=component;alignScroll=window.scrollY||0;$('camera-slot').style.minHeight=$('camera-slot').getBoundingClientRect().height+'px';
 calibrating=true;pending=[];$('camera-workspace').classList.add('aligning');document.body.classList.add('aligning');$('calibration').hidden=false;updateSource();updateGuide();lastFrame=0;
}
function updateGuide(){
 const n=pending.length,arr=prompts[component],complete=n===arr.length,ok=valid(component,pending),guide=$('guide');
 $('instructions').textContent=component==='duct'?'Tap D1 nearest the FCU, then D2 and D3 towards the far end. All three must be visible.':component==='fcu'?'Tap the four visible FCU corners in order around its outline.':'Tap three points along each visible chilled-water pipe, starting from the supply away from the FCU. Avoid separate black pipes and obscured connections; verify pipe identity on site.';
 guide.textContent=complete?(ok?'Preview ready · Apply alignment.':'Points too close or invalid. Undo and retry.'):'Tap '+(n+1)+' of '+arr.length+' · '+arr[n];
 guide.classList.toggle('error',complete&&!ok);$('apply').disabled=!ok;$('undo').disabled=n===0;
 $('steps').innerHTML=arr.map((v,i)=>'<span class="'+(i<n?'done':i===n?'current':'')+'">'+(i+1)+'</span>').join('');
}
canvas.addEventListener('pointerdown',e=>{if(!calibrating||pending.length===prompts[component].length)return;let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height,u=(x-sourceRect.x)/sourceRect.w,v=(y-sourceRect.y)/sourceRect.h;if(u<0||u>1||v<0||v>1)return;pending.push([u,v]);updateGuide()});
$('apply').onclick=()=>{if(!valid(component,pending))return;registration()[component]=pending.map(p=>p.slice());if(source==='photo')savePhoto();mode=component==='water'?'water':'all';setMode(mode);closeAlignment()};
$('undo').onclick=()=>{pending.pop();updateGuide()};$('cancel').onclick=cancelAlignment;$('reset').onclick=()=>{pending=[];updateGuide()};
$('align').onclick=startAlignment;$('start').onclick=startCamera;$('freeze').onclick=freeze;document.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>photoMode(b.dataset.photo));$('freeze-align').onclick=freezeAndAlign;$('freeze-during').onclick=freeze;
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('component').onchange=e=>{component=e.target.value;pending=[];updateGuide()};
$('opacity').oninput=e=>{opacity=+e.target.value/100;$('opacityText').textContent=e.target.value+'%'};
$('save').onclick=()=>{const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height+80;const c=out.getContext('2d');c.fillStyle='#102c3b';c.fillRect(0,0,out.width,out.height);c.drawImage(canvas,0,0);c.fillStyle='#fff';c.font='bold 14px system-ui';c.fillText('SELL–AR ACMV · '+mode.toUpperCase()+' · '+(on?'ON':'OFF'),10,canvas.height+22);c.font='12px system-ui';c.fillText('Fixed-view illustration · simulated flow · not as-built survey',10,canvas.height+44);if(source==='photo'&&['north','water-detail'].includes(photoFacing)&&mode!=='air'&&mode!=='section'&&!registration().water)c.fillText('Unverified pipe assignment: '+(pipeSwap?'A return / B supply':'A supply / B return'),10,canvas.height+64);out.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='SELL-ACMV-'+mode+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)},'image/png')};
window.addEventListener('pagehide',stopStream);document.addEventListener('visibilitychange',()=>{if(document.hidden&&source==='live')freeze()});
window.addEventListener('orientationchange',()=>{if(source==='live'){cameraRegistration={};pending=[];if(calibrating)updateGuide();updateSource();}lastFrame=0;});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&calibrating)cancelAlignment()});
updateMetrics();updateSource();setMode('all');requestAnimationFrame(render);
