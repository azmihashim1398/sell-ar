'use strict';
const $=id=>document.getElementById(id),canvas=$('model'),ctx=canvas.getContext('2d');
const C={s:'#43b8ff',r:'#ff9f63',cs:'#54dfb6',cr:'#eac466',rs:'#ba9dff',rr:'#e7b2ef',heat:'#ffd18c',power:'#f68fc9',off:'#748894'};
const feet={gf:0,l1:4,l2:7.8,ct:10.8};
const levels={
 gf:{title:'Ground floor',desc:'FCU: battery room, IT room, meeting room, seminar rooms, HOD, admin, lecturer workstations, professor and security rooms.',source:'ACMV/02',eq:'gf'},
 l1:{title:'First floor · five labs',desc:'Five lab FCU groups; also adiabatic lab, technician room and three researcher rooms. Four lab TABS branches; three panel branches.',source:'ACMV/03 + updated radiant drawing',eq:'l1'},
 l2:{title:'Second floor · plant',desc:'CH-1, two FRP thermal storage assemblies, CHWP/CWP duty–standby pairs; PV mock-up demo FCUs installed at L2.',source:'ACMV/04 & 09',eq:'ch'},
 ct:{title:'Chiller plant level · cooling tower',desc:'CT-1 and makeup water tank area above the chiller plant. Future tower position is not shown as active.',source:'ACMV/05–06',eq:'ct'}
};
const labs=[{n:'Sustainable Energy',t:2.265,p:0},{n:'Smart Home Automation',t:2.265,p:0},{n:'Grid Connected PV',t:2.265,p:2.428},{n:'PV Monitoring 1',t:2.265,p:7.284},{n:'PV Monitoring 2',t:0,p:2.428}];
const E={
 ch:{n:'CH-1 · Haier chiller',short:'CH-1',desc:'Transfers heat from chilled water to the separate condenser-water circuit via the refrigerant system. Magnetic-bearing oil-free centrifugal compressor.',metrics:['281.4 kW rated cooling','48.5 kW rated input','Rated COP 5.80'],link:'../sell-chiller-plant-v2/',linkText:'Open plant X-ray',level:'l2'},
 tes:{n:'Thermal energy storage',short:'TES',desc:'Two FRP tank assemblies with four design zones. Store cooling in water; in Mode 4 the tank bank supplies the cooling demand while the chiller is off.',metrics:['52 m³ stated total','7.5°C charge stop','Restart above 8.5°C'],link:'../sell-chiller-plant-v2/',linkText:'Open storage capacity calculator',level:'l2'},
 ct:{n:'CT-1 · Genius cooling tower',short:'CT-1',desc:'Rejects condenser heat to outdoor air, using evaporation and airflow. Makeup water replaces losses; it is not the main condenser-water circuit.',metrics:['GPT125','125 RT design','2.2 kW fan motor'],link:'../sell-chiller-plant-v2/photo.html',linkText:'See tower photographs',level:'ct'},
 chwp:{n:'Chilled-water pumps',short:'CHWP',desc:'Duty/standby circulation serves the FCUs and supplies primary chilled water to the radiant mixing circuits. The duty CHWP remains on in storage-only mode.',metrics:['Duty / standby','5.5 kW each (drawing)','Physical pump ID to verify'],link:'../sell-chiller-plant-v2/',linkText:'Open plant flow diagram',level:'l2'},
 cwp:{n:'Condenser-water pumps',short:'CWP',desc:'Move cooled tower water to the condenser, where it absorbs heat, then returns warmer to the tower. Off when CH-1 is off in the demonstrated storage-only mode.',metrics:['Duty / standby','5.5 kW each (drawing)','Physical pump ID to verify'],link:'../sell-chiller-plant-v2/',linkText:'Open plant flow diagram',level:'l2'},
 gf:{n:'Ground floor · FCU cooling',short:'GF FCU',desc:levels.gf.desc+' Representative group markers, not each physical unit or exact location.',metrics:['BAS 7.5 / 13°C','Drawing ACMV/02'],link:'../sell-indoor-acmv-v13/',linkText:'Explore FCU X-ray',level:'gf'},
 l1:{n:'First floor · FCU and labs',short:'L1 FCU',desc:levels.l1.desc+' Five lab groups are shown; additional FCUs are grouped separately.',metrics:['5 lab groups','FCU BAS 7.5 / 13°C','4 TABS + 3 panel branches'],link:'../sell-radiant-network-v2/',linkText:'Open detailed lab network',level:'l1'},
 l2:{n:'Second floor · PV mock-up FCUs',short:'L2 FCU',desc:'ACMV/04 schedules two ducted units for PV mock-up demo, installed at this level. Marker indicates the serving group rather than the exact discharge geometry.',metrics:['2 scheduled FCUs','Drawing ACMV/04'],link:'../sell-indoor-acmv-v13/',linkText:'Explore FCU X-ray',level:'l2'},
 tabs:{n:'TABS · slab radiant cooling',short:'TABS',desc:'A separate injection mixing valve and pump recirculate warmer water through embedded slab pipes. Four first-floor labs served.',metrics:['9.06 kW injection rating','15/18°C injection labels','14/17°C terminal drawing'],link:'../sell-indoor-tabs-v2/',linkText:'Open slab X-ray',level:'l1'},
 panels:{n:'Radiant ceiling panels',short:'Panels',desc:'Separate mixing and recirculation circuit serving Grid Connected PV and PV Monitoring Labs 1 and 2.',metrics:['14.75 kW injection rating','14/17°C pipe label basis','3 terminal branches'],link:'../sell-radiant-network-v2/',linkText:'Explore mixing valve and lab details',level:'l1'},
 mxv:{n:'Radiant mixing valves (2 circuits)',short:'2 MXVs',desc:'Primary chilled water mixes with each circuit’s warm recirculating return. The mixed secondary water is not the same temperature as the primary CHW. Actual valve position is not shown.',metrics:['TABS + panel circuits','Separate injection pumps','Drawing-based temperatures'],link:'../sell-radiant-network-v2/',linkText:'Try mixing valve simulator',level:'l2'}
};
let mode=2,temp=7.5,charge=false,restart=false,view='building',floor='all',selected='ch',shell=true,water=true,heat=false,power=false,paused=false,phase=0,last=0,W=0,H=0,D=1,yaw=-.28,pitch=.68,zoom=1,dirty=true,hit=[],proj=null,first=true;
const states=()=>({ch:mode!==4||restart,charge:mode===3&&charge||mode===4&&restart,discharge:mode===4&&!restart,rad:mode!==1,chwp:true,cwp:mode!==4||restart});
function setMode(m){mode=m;charge=false;restart=false;temp=m===3?9:7.5;$('temp').value=temp;update()}
function press(x,b){x.setAttribute('aria-pressed',String(b))}
function active(id,s=states()){return id==='tes'?s.charge||s.discharge:['ch','ct','cwp'].includes(id)?s.ch:['tabs','panels','mxv'].includes(id)?s.rad:true}
function update(){
 if(temp<=7.5+1e-7){charge=false;restart=false}else if(temp>8.5+1e-7){if(mode===3)charge=true;if(mode===4)restart=true}
 const s=states(), desc={1:'CH-1 supplies FCUs; radiant circuits and storage are isolated.',2:'CH-1 supplies FCUs and two radiant injection circuits; storage held.',3:s.charge?'Chiller supplies cooling while charging the storage bank.':'Cooling continues; charge held at target until restart threshold.',4:s.discharge?'Stored chilled water supplies loads; CH-1, CWP and tower are off.':'Storage temperature above threshold: CH-1 restarts; recharge shown conceptually.'};
 $('modeDescription').textContent=desc[mode];$('tempValue').textContent=temp.toFixed(1)+'°C';
 $('logic').textContent=mode===3||mode===4?'7.5°C charge stop · above 8.5°C restart demand (legacy BAS reference; actual temperature not measured).':'Storage temperature control is not active in this teaching scenario.';
 $('states').innerHTML=[['Chiller',s.ch?'ON':'OFF',s.ch],['CHWP','ON',true],['CWP + tower',s.cwp?'ON':'OFF',s.cwp],['Radiant',s.rad?'ON':'OFF',s.rad],['Storage',s.charge?'Charging':s.discharge?'Supplying':'Held',s.charge||s.discharge]].map(([k,v,b])=>'<div>'+k+'<strong class="'+(b?'on':'')+'">'+v+'</strong></div>').join('');
 document.querySelectorAll('[data-mode]').forEach(b=>press(b,+b.dataset.mode===mode));document.querySelectorAll('[data-view]').forEach(b=>press(b,b.dataset.view===view));document.querySelectorAll('[data-eq]').forEach(b=>press(b,b.dataset.eq===selected));document.querySelectorAll('[data-floor]').forEach(b=>press(b,b.dataset.floor===floor));
 $('floor').value=floor;$('floor').disabled=view==='schematic';$('shellGroup').hidden=view==='schematic';$('pause').textContent=paused?'Resume motion':'Pause motion';press($('pause'),paused);
 $('gesture').textContent=view==='building'?'Drag to rotate · pinch or scroll to zoom · tap equipment':'Functional water routes · tap an equipment symbol';
 $('modelNote').textContent=view==='building'?'Building shell from the existing SELL model. All-level view shows representative group routes; select a floor for more detail. Grey = inactive. Concealed pipe locations are approximate.':'Functional diagram, not a valve-by-valve P&ID. Mode 4 recharge transition is conceptual; radiant branches mix separately.';
 const d=E[selected];$('detail').innerHTML='<h3>'+d.n+'</h3><p>'+d.desc+'</p><div class="metrics"><span>'+(active(selected,s)?'Active in this scenario':'Held / off in this scenario')+'</span>'+d.metrics.map(v=>'<span>'+v+'</span>').join('')+'</div><a href="'+d.link+'">'+d.linkText+' →</a>';
 if(selected==='l1')$('detail').innerHTML+='<div style="margin-top:10px;display:grid;gap:5px">'+labs.map(l=>'<small>'+l.n+' · FCU'+(l.t?' · TABS '+l.t.toFixed(3)+' kW':'')+(l.p?' · panels '+l.p.toFixed(3)+' kW':'')+'</small>').join('')+'</div>';
 dirty=true;
}
function chooseFloor(f){floor=f;if(f!=='all'){selected=levels[f].eq;view='building'}resetCamera();update()}
for(const [id,e] of Object.entries(E)){const b=document.createElement('button');b.dataset.eq=id;b.textContent=e.short;$('equipment').appendChild(b)}
for(const [id,l] of Object.entries(levels)){const b=document.createElement('button');b.dataset.floor=id;b.innerHTML='<b>'+l.title+'</b><small>'+l.desc+'</small><small>'+l.source+'</small>';$('floorList').appendChild(b)}
$('equipment').onclick=e=>{let b=e.target.closest('[data-eq]');if(b){selected=b.dataset.eq;update()}};$('floorList').onclick=e=>{let b=e.target.closest('[data-floor]');if(b)chooseFloor(b.dataset.floor)};
$('modes').onclick=e=>{let b=e.target.closest('[data-mode]');if(b)setMode(+b.dataset.mode)};$('views').onclick=e=>{let b=e.target.closest('[data-view]');if(b){view=b.dataset.view;update()}};
$('floor').onchange=e=>chooseFloor(e.target.value);$('temp').oninput=e=>{temp=+e.target.value;update()};$('resetTemp').onclick=()=>{temp=7.5;$('temp').value=temp;update()};
for(const id of ['shell','water','heat','power'])$(id).onchange=e=>{if(id==='shell')shell=e.target.checked;if(id==='water')water=e.target.checked;if(id==='heat')heat=e.target.checked;if(id==='power')power=e.target.checked;dirty=true};
$('pause').onclick=()=>{paused=!paused;update()};$('reset').onclick=()=>{resetCamera();update()};
function resetCamera(){yaw=W<600?.68:-.32;pitch=W<600?.48:.68;zoom=W<600?1.12:1;dirty=true}
function resize(){let r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;D=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);if(first){resetCamera();first=false}dirty=true}
function raw([x,y,z]){let u=x*Math.cos(yaw)-z*Math.sin(yaw),v=x*Math.sin(yaw)+z*Math.cos(yaw);return [u,v*Math.sin(pitch)-y*Math.cos(pitch)]}
function setup(){let ps=[];let ya=floor==='all'?-2:Math.max(-2,feet[floor]-1.2),yb=floor==='all'?16:feet[floor]+4.6;
 for(let x of [-26,28])for(let y of [ya,yb])for(let z of [-12.4,13.3])ps.push(raw([x,y,z]));const lo=[Math.min(...ps.map(p=>p[0])),Math.min(...ps.map(p=>p[1]))],hi=[Math.max(...ps.map(p=>p[0])),Math.max(...ps.map(p=>p[1]))],s=Math.min((W-26)/(hi[0]-lo[0]),(H-76)/(hi[1]-lo[1]))*zoom;
 proj={s,x:W/2-(lo[0]+hi[0])*s/2,y:(H-14)/2-(lo[1]+hi[1])*s/2};
}
function P(p){let q=raw(p);return [proj.x+q[0]*proj.s,proj.y+q[1]*proj.s]}
function line(p,c,w=1,a=1,d=[]){if(p.length<2)return;ctx.globalAlpha=a;ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(d);ctx.beginPath();ctx.moveTo(...p[0]);p.slice(1).forEach(v=>ctx.lineTo(...v));ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1}
function poly(p,c,e,a=1){ctx.globalAlpha=a;ctx.beginPath();ctx.moveTo(...p[0]);p.slice(1).forEach(v=>ctx.lineTo(...v));ctx.closePath();if(c){ctx.fillStyle=c;ctx.fill()}if(e){ctx.strokeStyle=e;ctx.lineWidth=1;ctx.stroke()}ctx.globalAlpha=1}
function txt(x,y,t,size=11,c='#e5f3f8',bg=null,align='center',bold=true){ctx.font=(bold?'700 ':'500 ')+size+'px system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';let w=ctx.measureText(t).width;if(bg){ctx.fillStyle=bg;ctx.fillRect(align==='center'?x-w/2-4:align==='left'?x-4:x-w-4,y-size/2-3,w+8,size+6)}ctx.fillStyle=c;ctx.fillText(t,x,y);return w}
function path(p,key,on,kind='water',alpha=1){let color=on?C[key]:C.off,thick=W<500?2.2:3.2;
 if(kind==='water'){line(p,'#071922',thick+2,alpha);line(p,color,thick,on?alpha:alpha*.42,on?[]:[4,5])}
 else line(p,color,kind==='heat'?2.4:2,alpha,kind==='heat'?[7,5]:[2,5]);
 if(!on||kind==='power')return;
 for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<16)continue;
 const size=W<500?3.5:4.6,n=Math.max(1,Math.floor(l/105)),inset=size+4;
 for(let j=0;j<n;j++){let f=(inset+Math.max(0,l-2*inset)*((j+.28+phase*.23)%n)/n)/l,x=a[0]+dx*f,y=a[1]+dy*f,ux=dx/l,uy=dy/l;
 const hd=[[x-ux*size-uy*size*.65,y-uy*size+ux*size*.65],[x+ux*size,y+uy*size],[x-ux*size+uy*size*.65,y-uy*size-ux*size*.65]];
 line(hd,'#091d28',3,alpha);line(hd,kind==='heat'?C.heat:'#fff',1.5,alpha)}
 }
}
function path3(p,k,on,kind='water',a=1){path(p.map(P),k,on,kind,a)}
function box(x,y,z,w,h,d,on,col='#6fa3b7',alpha=1){let a=[x,y,z],b=[x+w,y,z],c=[x+w,y,z+d],e=[x,y,z+d],A=[x,y+h,z],B=[x+w,y+h,z],Cc=[x+w,y+h,z+d],E=[x,y+h,z+d];const f=on?col:'#536d7a';poly([a,b,B,A].map(P),'#234652','#7795a1',alpha);poly([b,c,Cc,B].map(P),'#315a66','#7795a1',alpha);poly([c,e,E,Cc].map(P),'#315a66','#7795a1',alpha);poly([e,a,A,E].map(P),'#234652','#7795a1',alpha);poly([A,B,Cc,E].map(P),f,'#b2c7d0',alpha)}
function tag(id,p,label,dy=0){let [x,y]=P(p);if(x<0||x>W||y<0||y>H)return;const w=txt(x,y+dy,label,W<500?9:11,selected===id?'#a8ffdc':'#eff8fa','#0b2836');hit.push({id,x,y:y+dy,w:w+12,h:23})}
function floorVisible(l){return floor==='all'||floor===l}
function powerMark(p){let [x,y]=P(p);ctx.strokeStyle=C.power;ctx.lineWidth=2;ctx.setLineDash([2,4]);ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);txt(x,y,'P',10,C.power,'#0b2330')}
const group={gf:[[-12,1.25,-5],[-2,1.25,-5],[8,1.25,5],[18,1.25,5]],l1:[[-9.5,5.3,5.8],[-2.5,5.3,5.8],[4.4,5.3,5.8],[11.4,5.3,5.8],[18.3,5.3,5.8],[-10,5.3,-5]],l2:[[-10,9.0,-5],[-5.8,9.0,-5]]};
const plant={ch:[12.1,8.0,-6.6],tes:[.2,8.0,-7.2],ct:[6.5,10.85,-6.7],chwp:[11.5,8.0,-1.9],cwp:[14.4,8.0,-4.0],mxv:[8.2,8.0,-1.8]};
function building(){
 setup();const s=states(),g=window.SELL_GEOMETRY;hit=[];
 // The major edges are exported from the existing SELL building geometry.
 const slabs=[{l:'gf',y:-.30,rects:[[-19.7,-9.2,21.8,1.4],[-5.7,1.4,21.8,10.4]]},{l:'l1',y:3.77,rects:[[-19.7,1.4,21.8,10.4],[-16.75,-9.2,15.2,-2.2],[-14.5,-.9,21.8,1.4]]},{l:'l2',y:7.57,rects:[[-19.7,1.4,21.8,10.4],[-2.2,-9.2,15.2,-2.2],[8.3,-2.2,21.8,1.4]]},{l:'ct',y:10.57,rects:[[-2.2,-9.2,15.2,-2.2]]}];
 if(shell){for(const slab of slabs){if(!floorVisible(slab.l))continue;for(const [x,z,X,Z] of slab.rects)poly([[x,slab.y,z],[X,slab.y,z],[X,slab.y,Z],[x,slab.y,Z]].map(P),'#50788a','#7b9cac',.27)}
 if(floor==='all'){poly(g.roofEnvelope.map(P),null,'#87a9bc',.22)}
 for(const l of g.major){const y=(l[1]+l[4])/2;if(floor!=='all'&&(y<feet[floor]-1.15||y>feet[floor]+3.6))continue;line([P(l.slice(0,3)),P(l.slice(3,6))],'#8cabb8',W<500?.65:.9,y>11?.26:.40)}}
 // Individual equipment positions are approximate, based on their drawing level.
 if(floorVisible('l2')){
  box(...plant.ch,2.8,1.65,2.15,s.ch,'#729fb4');box(...plant.tes,4.65,1.5,3.7,s.charge||s.discharge,'#648b9d');box(5.0,8,-7.2,4.65,1.5,3.7,s.charge||s.discharge,'#648b9d');
  box(...plant.chwp,1.35,.7,.72,true,'#54c5b3');box(13.0,8,-1.9,1.0,.6,.72,false);box(...plant.cwp,1.1,.7,.72,s.cwp,'#54c5b3');box(14.4,8,-2.8,1.0,.6,.72,false);
  box(...plant.mxv,1.1,.95,.8,s.rad,'#a99bd1');box(6.8,8,-1.8,1.1,.95,.8,s.rad,'#a99bd1');
 }
 if(floorVisible('ct')){box(...plant.ct,2.9,2.05,2.9,s.cwp,'#6d9ca0');}
 for(const [l,pts] of Object.entries(group)){if(!floorVisible(l))continue;for(const [x,y,z] of pts)box(x-.62,y-.3,z-.35,1.24,.55,.7,true,'#5895bd',.96)}
 // Five lab bays in the existing front wing. Symbolic slab and panel overlays.
 if(floorVisible('l1'))for(let i=0;i<5;i++){const x=group.l1[i][0];if(labs[i].t)poly([[x-2.4,3.96,3],[x+2.4,3.96,3],[x+2.4,3.96,9.3],[x-2.4,3.96,9.3]].map(P),s.rad?'#816cba':'#5e6b79','#bdabea',s.rad?.43:.18);if(labs[i].p)poly([[x-2.1,6.92,3.3],[x+2.1,6.92,3.3],[x+2.1,6.92,9],[x-2.1,6.92,9]].map(P),s.rad?'#c084bc':'#5e6b79','#f5b6df',s.rad?.32:.12)}
 if(water){
  // Main riser pair; primary circulation to all FCU groups. Flow always uses the active source.
  const rS=[15.8,9.0,.0],rR=[17.25,9.0,1.1];
  if(floorVisible('l2')){
   const chOut=[12.1,8.95,-6.0],chIn=[12.1,8.55,-4.75],tOut=[9.65,9.1,-6.6],tIn=[9.65,8.55,-3.7],pIn=[11.5,8.4,-1.55],pOut=[12.85,8.4,-1.55];
   path3([chOut,[10.45,8.95,-6.0],[10.45,8.95,-2.9],[15.8,8.95,-2.9],rS],'s',s.ch);
   path3([rR,[17.25,8.4,-.5],[10.7,8.4,-.5],[10.7,8.4,-1.55],pIn],'r',true);
   path3([pOut,[13.25,8.4,-1.55],[13.25,8.55,-4.75],chIn],'r',s.ch);
   if(s.discharge){path3([tOut,[10.45,9.1,-6.6],[10.45,8.95,-2.9],[15.8,8.95,-2.9],rS],'s',true);path3([pOut,[13.25,8.4,-1.55],[13.25,8.4,-3.15],[9.65,8.55,-3.15],tIn],'r',true)}
   else if(s.charge){path3([chOut,[10.45,8.95,-6],[10.45,9.1,-6.6],tOut],'s',true);path3([tIn,[9.65,8.55,-2.8],[10.7,8.4,-2.8],[10.7,8.4,-1.55],pIn],'r',true)}
  }
  if(floor==='all'){path3([rS,[15.8,1.25,0]],'s',true);path3([[17.25,1.25,1.1],rR],'r',true)}
  for(const [l,allPts] of Object.entries(group)){if(!floorVisible(l))continue;const pts=floor==='all'?[allPts[l==='l1'?2:l==='gf'?2:1]]:allPts;const y=pts[0][1], xs=pts.map(p=>p[0]);
   // Common floor supply/return headers are deliberately separated in the transparent view.
   const endS=Math.min(...xs)-.45,endR=Math.min(...xs)+.45;const maxS=Math.max(...xs)-.45,maxR=Math.max(...xs)+.45;
   const xS=15.8,xR=17.25;
   for(const x of [Math.min(endS,xS),Math.max(maxS,xS)])if(Math.abs(x-xS)>.15)path3([[xS,y,0],[x,y,0]],'s',true);
   for(const x of [Math.min(endR,xR),Math.max(maxR,xR)])if(Math.abs(x-xR)>.15)path3([[x,y,1.1],[xR,y,1.1]],'r',true);
   for(const [x,y,z] of pts){path3([[x-.45,y,0],[x-.45,y,z]],'s',true);path3([[x+.45,y,z],[x+.45,y,1.1]],'r',true)}
  }
  // Condenser circuit is independent: tower outlet -> CWP -> condenser; outlet -> tower.
  if(floor==='all'||floor==='ct'||floor==='l2'){
   let tc=[9.4,11.6,-5.7],tw=[9.4,12.2,-6.7],ci=[14.9,8.6,-5.0],co=[14.9,9.25,-6.3];
   path3([tc,[16.15,11.6,-5.7],[16.15,8.4,-5.7],[16.15,8.4,-3.65],[15.5,8.4,-3.65]],'cs',s.cwp);
   path3([[14.4,8.4,-3.65],[14.4,8.6,-5.0],ci],'cs',s.cwp);
   path3([co,[15.6,9.25,-6.3],[15.6,12.2,-6.3],[15.6,12.2,-6.7],tw],'cr',s.cwp);
  }
  // Radiant distribution is displayed as a single MIXED-WATER pair of trunks;
  // the separate circuit details/recirculation are in the diagram and radiant module.
  if(floor==='all'||floor==='l1'||floor==='l2'){
   const a=[8.75,8.75,-1.4],b=[7.35,8.5,-1.4];
   if(floor==='all'||floor==='l2'){path3([[15.8,8.7,0],[8.75,8.7,0],a],'s',s.rad);path3([b,[7.35,8.5,-.65],[17.25,8.5,-.65],rR],'r',s.rad)}
   if(floor==='all'){path3([a,[8.75,6.6,-1.4],[8.75,6.6,7.3]],'rs',s.rad);path3([[7.35,6.35,7.3],[7.35,6.35,-1.4],b],'rr',s.rad)}
   if(floor==='l1'){path3([[8.75,6.6,2.1],[-9.5,6.6,2.1]],'rs',s.rad);path3([[8.75,6.6,2.1],[18.3,6.6,2.1]],'rs',s.rad);path3([[-9.5,6.35,2.7],[7.35,6.35,2.7]],'rr',s.rad);path3([[18.3,6.35,2.7],[7.35,6.35,2.7]],'rr',s.rad)}
  }
 }
 if(heat){for(const [l,pts] of Object.entries(group)){if(!floorVisible(l))continue;for(const [x,y,z] of pts)path3([[x,y-1.1,z+1.7],[x,y,z]],'heat',true,'heat')}
 if(floorVisible('ct')&&s.cwp){path3([[7.95,13,-5.3],[7.95,15.4,-5.3]],'heat',true,'heat');let p=P([7.95,15.5,-5.3]);txt(p[0],p[1]-6,'Heat to air',10,C.heat,'#102b36')}
 if(floorVisible('l1')&&s.rad)for(let i=0;i<5;i++){const x=group.l1[i][0];if(labs[i].t)path3([[x,5.25,8.3],[x,4.05,8.3]],'heat',true,'heat');if(labs[i].p)path3([[x,5.65,8.3],[x,6.92,8.3]],'heat',true,'heat')}}
 if(power){if(floorVisible('l2'))for(const id of ['ch','chwp','cwp','mxv'])if(active(id))powerMark([plant[id][0]+.7,plant[id][1]+1.7,plant[id][2]]);if(floorVisible('ct')&&s.cwp)powerMark([8,13.3,-5]);for(const [l,pts] of Object.entries(group))if(floorVisible(l))powerMark([pts[0][0],pts[0][1]+.9,pts[0][2]])}
 // Tags kept to group level for legibility. All individual details accessible by buttons.
 if(floorVisible('l2')){tag('ch',[13.5,9.7,-5.5],'CH-1',-7);tag('tes',[4.9,9.7,-5.6],'TES · 52 m³',-9);if(W>=500||floor==='l2'){tag('chwp',[12.2,8.8,-1.55],'CHWP',10);tag('cwp',[15.4,8.8,-3.65],'CWP',-8);tag('mxv',[7.8,9.0,-1.4],'2 MXVs',6)}tag('l2',[-8,9.4,-5],'L2 FCU',-9)}
 if(floorVisible('ct'))tag('ct',[7.95,13.0,-5.3],'CT-1',-11);
 if(floorVisible('gf'))tag('gf',[-5,1.8,-5],'GF · FCU groups',-9);
 if(floorVisible('l1')){tag('l1',[3.5,5.65,5.8],'L1 · 5 labs + other FCUs',8);if(floor==='l1'){for(let i=0;i<5;i++)tag('l1',[group.l1[i][0],5.9,9.6],'Lab '+(i+1),5);tag('tabs',[-6,3.96,7.8],'TABS',12);tag('panels',[11.4,6.92,7.8],'Panels',-5)}}
 txt(10,17,floor==='all'?'SELL · ALL LEVELS':levels[floor].title.toUpperCase(),W<500?10:12,'#afcfdd',null,'left');txt(W-10,17,'ILLUSTRATIVE',9,'#8cabb9',null,'right',false);
}
function schematic(){
 hit=[];let s=states(),small=W<500,fs=small?10:13,ps=small?9:11;
 const sx=W*.27,tx=W*.75,sw=Math.min(W*.35,230),nh=small?43:54,ty=H*.15,cy=H*.34,px=W*.48,py=H*.49,csY=H*.60,crY=H*.66,loadY=H*.86,mixY=H*.755,bw=Math.min(W*.26,190),xL=[W*.17,W*.50,W*.83],port=small?9:15;
 function node(id,x,y,w,h,a,b,on,col){ctx.fillStyle=on?'#234853':'#18313f';ctx.fillRect(x-w/2,y-h/2,w,h);ctx.strokeStyle=selected===id?'#a5ffdb':on?col:'#65808d';ctx.lineWidth=selected===id?2:1;ctx.strokeRect(x-w/2,y-h/2,w,h);txt(x,b?y-7:y,a,fs,on?'#ecf9fb':'#a6bcc7');if(b)txt(x,y+9,b,ps,on?col:'#a6bcc7',null,'center',false);hit.push({id,x,y,w,h})}
 function wp(p,k,on){if(water)path(p,k,on)}
 const top=cy-nh/2, bottom=cy+nh/2, source=s.discharge?tx:sx;
 // Tower pair and pump marker. No crossing through the CHW circuits.
 wp([[sx-port,ty+nh/2],[sx-port,top]],'cs',s.cwp);
 wp([[sx+port,top],[sx+port,ty+nh/2]],'cr',s.cwp);
 if(water){let yy=(ty+nh/2+top)/2;ctx.beginPath();ctx.arc(sx-port,yy,6,0,2*Math.PI);ctx.fillStyle='#102b36';ctx.fill();ctx.strokeStyle=s.cwp?C.cs:C.off;ctx.lineWidth=2;ctx.stroke();txt(sx-port-10,yy,'CWP',ps,s.cwp?C.cs:C.off,'#101f28','right');hit.push({id:'cwp',x:sx-port-19,y:yy,w:42,h:20})}
 // Storage charging is a dedicated pair at the source-node level.
 wp([[sx+sw/2,cy-10],[tx-sw/2,cy-10]],'s',s.charge);
 wp([[tx-sw/2,cy+10],[sx+sw/2,cy+10]],'r',s.charge);
 // Supply drops from the active source to a distribution header.
 for(const x of [sx,tx])wp([[x-port,bottom],[x-port,csY]],'s',x===source);
 for(const x of [Math.min(source-port,...xL.map(x=>x-port)),Math.max(source-port,...xL.map(x=>x-port))])if(Math.abs(x-(source-port))>1)wp([[source-port,csY],[x,csY]],'s',true);
 // Common return from loads to CHWP then into the currently active source.
 const pumpIn=px+15,pumpOut=px-15;
 for(const x of [Math.min(pumpIn,...xL.map(x=>x+port)),Math.max(pumpIn,...xL.map(x=>x+port))])if(Math.abs(x-pumpIn)>1)wp([[x,crY],[pumpIn,crY]],'r',true);
 wp([[pumpIn,crY],[pumpIn,py+13]],'r',true);
 wp([[pumpOut,py-13],[pumpOut,bottom+15]],'r',true);for(const x of [sx,tx].filter(x=>x!==source))wp([[pumpOut,bottom+15],[x+port,bottom+15],[x+port,bottom]],'r',false);wp([[pumpOut,bottom+15],[source+port,bottom+15],[source+port,bottom]],'r',true);
 for(let i=0;i<3;i++){let x=xL[i],on=i===0||s.rad,topNode=(i?mixY:loadY)-nh*.38;
  wp([[x-port,csY],[x-port,topNode]],'s',on);
  wp([[x+port,topNode],[x+port,crY]],'r',on);
  if(i){wp([[x-port,mixY+nh*.38],[x-port,loadY-nh*.38]],'rs',on);wp([[x+port,loadY-nh*.38],[x+port,mixY+nh*.38]],'rr',on)}
 }
 node('ct',sx,ty,sw,nh,'CT-1 · tower',s.cwp?'Heat rejection':'Off',s.cwp,C.cs);
 node('ch',sx,cy,sw,nh,'CH-1 · 80 RT',s.ch?'Chiller ON':'Off / isolated',s.ch,C.s);
 node('tes',tx,cy,sw,nh,'TES · 52 m³',s.charge?'Charging':s.discharge?'Supplying':'Held',s.charge||s.discharge,C.s);
 node('chwp',px,py,small?86:120,26,'CHWP','',true,C.r);
 node('gf',xL[0],loadY,bw,nh*.76,'FCUs','GF · L1 · L2',true,C.s);
 node('mxv',xL[1],mixY,bw,nh*.76,'TABS MXV','Injection',s.rad,C.rs);node('mxv',xL[2],mixY,bw,nh*.76,'Panel MXV','Injection',s.rad,C.rs);
 node('tabs',xL[1],loadY,bw,nh*.76,'TABS','4 lab branches',s.rad,C.rs);node('panels',xL[2],loadY,bw,nh*.76,'Panels','3 lab branches',s.rad,C.rs);
 txt(W/2,14,'FUNCTIONAL SYSTEM · MODE '+mode,fs,'#afd0dc');
 if(!small)txt(W*.72,ty-6,'Cooling tower rejects heat to air',11,'#afcfdd',null,'center',false);
 if(heat){if(s.cwp){path([[sx,ty-nh/2],[sx,Math.max(22,ty-nh/2-24)]],'heat',true,'heat')}
 for(let i=0;i<3;i++)if(i===0||s.rad){let x=xL[i];path([[x,Math.min(H-26,loadY+nh*.38+23)],[x,loadY+nh*.38]],'heat',true,'heat')}
 txt(W/2,H-22,'Room heat → cooling terminals',ps,C.heat)}
 if(power){for(const [id,x,y,on] of [['ct',sx,ty,s.cwp],['ch',sx,cy,s.ch],['chwp',px,py,true],['gf',xL[0],loadY,true],['mxv',xL[1],mixY,s.rad],['mxv',xL[2],mixY,s.rad]])if(on){ctx.setLineDash([2,3]);ctx.strokeStyle=C.power;ctx.beginPath();ctx.arc(x,y-20,9,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);txt(x,y-20,'P',9,C.power,'#102330')}}
}
function render(){if(!W||!H)return;ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle='#091d28';ctx.fillRect(0,0,W,H);view==='building'?building():schematic();dirty=false}
const pointers=new Map();let gesture=null;
function point(e){let r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function pick(p){const item=hit.slice().reverse().find(h=>Math.abs(p.x-h.x)<=h.w/2&&Math.abs(p.y-h.y)<=h.h/2);if(item){selected=item.id;update()}}
canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,point(e));canvas.setPointerCapture(e.pointerId);if(pointers.size===1)gesture={start:point(e),last:point(e),moved:false};if(pointers.size===2){let [a,b]=pointers.values();gesture={moved:true,distance:Math.hypot(a.x-b.x,a.y-b.y),zoom}}});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!gesture)return;const p=point(e);pointers.set(e.pointerId,p);
 if(pointers.size===2&&view==='building'){let[a,b]=pointers.values();zoom=Math.max(.65,Math.min(3,gesture.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,gesture.distance)));dirty=true}
 else if(pointers.size===1&&gesture.last){if(Math.hypot(p.x-gesture.start.x,p.y-gesture.start.y)>5)gesture.moved=true;if(view==='building'&&gesture.moved){yaw+=(p.x-gesture.last.x)*.008;pitch=Math.max(.18,Math.min(1.45,pitch+(p.y-gesture.last.y)*.006));dirty=true}gesture.last=p}});
function release(e){if(!pointers.has(e.pointerId))return;const p=point(e);pointers.delete(e.pointerId);if(gesture&&!gesture.moved&&e.type==='pointerup')pick(p);if(pointers.size===1){let p=[...pointers.values()][0];gesture={start:p,last:p,moved:true}}else gesture=null}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('wheel',e=>{if(view!=='building')return;e.preventDefault();zoom=Math.max(.65,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));dirty=true},{passive:false});
canvas.addEventListener('keydown',e=>{if(view!=='building')return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')yaw-=.12;if(e.key==='ArrowRight')yaw+=.12;if(e.key==='ArrowUp')pitch=Math.min(1.45,pitch+.1);if(e.key==='ArrowDown')pitch=Math.max(.18,pitch-.1);if(e.key==='+'||e.key==='=')zoom=Math.min(3,zoom*1.12);if(e.key==='-')zoom=Math.max(.65,zoom/1.12);dirty=true}});
function frame(t){if(dirty||(!paused&&t-last>=45)){if(!paused)phase+=Math.min(.1,(t-last)/1000);last=t;render()}requestAnimationFrame(frame)}
new ResizeObserver(resize).observe(canvas);resize();update();requestAnimationFrame(frame);
