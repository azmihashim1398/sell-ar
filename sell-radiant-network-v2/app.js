'use strict';
const $=id=>document.getElementById(id);
const labs=[
 {short:'Sustainable Energy',name:'Sustainable Energy Lab',orig:'Renewable Energy & Smart Grid Lab',area:63,tabs:2.265,panels:0,sockets:0},
 {short:'Smart Home',name:'Smart Home Automation Lab',area:63,tabs:2.265,panels:0,sockets:0},
 {short:'Grid-connected PV',name:'Grid Connected PV Lab',area:63,tabs:2.265,panels:2.428,sockets:4},
 {short:'PV Monitoring 1',name:'PV Monitoring Lab 1',area:63,tabs:2.265,panels:7.284,sockets:12},
 {short:'PV Monitoring 2',name:'PV Monitoring Lab 2',area:59.85,tabs:0,panels:2.428,sockets:4}
];
$('capacityBars').innerHTML=labs.map(l=>'<div class="barrow"><div class="barlabel"><span>'+l.short+'</span><strong>'+(l.tabs+l.panels).toFixed(3)+' kW</strong></div><div class="bartrack"><div class="bartabs" style="width:'+(l.tabs*10)+'%"></div><div class="barpanels" style="width:'+(l.panels*10)+'%"></div></div></div>').join('');
const edges=[0,6.8,13.8,20.8,27.8,34.3], colors={fs:'#35a8ff',fr:'#ff9b59',rs:'#39dfcb',rr:'#e9cf67',ps:'#b99aff',pr:'#f28cce'};
const circuits=[
 {id:'f',label:'FCU',s:7.5,r:13,exists:()=>true},
 {id:'r',label:'TABS',s:15,r:18,exists:l=>!!l.tabs},
 {id:'p',label:'Ceiling panels',s:14,r:17,exists:l=>!!l.panels}
];
const canvas=$('model'),ctx=canvas.getContext('2d');
let W=0,H=0,D=1,yaw=-.32,pitch=.72,zoom=1,view='3d',selected=-1,showF=true,showR=true,showP=true,mode=2,paused=false,speed=1,phase=0,last=0,hit=[],dirty=true,first=true;
const ptr=new Map();let gesture=null,projection=null;
const paths=[];
function add(key,pts,lab=-1){paths.push({key,pts,lab})}
const rails={fs:{y:-.45,z:2.9,px:17.6},fr:{y:-.95,z:2.9,px:18.35},rs:{y:-1.5,z:3.55,px:19.4},rr:{y:-2.0,z:3.55,px:20.15},ps:{y:-2.5,z:2.65,px:21.2},pr:{y:-3.0,z:2.65,px:21.95}};
for(const [key,r] of Object.entries(rails)){
 const p=[r.px,r.y,r.z],plant=[r.px,-5.15,4.45],join=[r.px,r.y,4.45];
 const ris=[plant,join,p];
 add(key,key.endsWith('s')?ris:ris.slice().reverse());
 // Each header extends only to the laboratories served by that circuit.
 const ext={fs:[2.75,30.4],fr:[4.05,31.7],rs:[.55,21.35],rr:[6.25,27.25],ps:[18.15,31.9],pr:[20.25,33.75]}[key];
 for(const end of ext){
   const line=[p,[end,r.y,r.z]];
   add(key,key.endsWith('s')?line:line.slice().reverse());
 }
}
labs.forEach((l,i)=>{
 const a=edges[i],b=edges[i+1],c=(a+b)/2;
 const fS=rails.fs,fR=rails.fr,rS=rails.rs,rR=rails.rr;
 const e1=c-.65,e2=c+.65;
 add('fs',[[e1,fS.y,fS.z],[e1,.75,2.9],[e1,1.7,2.9]],i);
 add('fr',[[e2,1.7,2.9],[e2,.75,2.9],[e2,fR.y,fR.z]],i);
 if(l.tabs){
   const lo=a+.55,hi=b-.55,ys=2.45,ye=8.35,z=3.55;
   const n=6,dx=(hi-lo)/(n-1),loop=[[lo,ys,z]];
   for(let j=0;j<n;j++){const x=lo+j*dx;if(j>0)loop.push([x,j%2?ye:ys,z]);loop.push([x,j%2?ys:ye,z]);}
   const split=Math.floor(loop.length/2);
   add('rs',[[lo,rS.y,rS.z],[lo,.4,z],...loop.slice(0,split+1)],i);
   add('rr',[...loop.slice(split),[hi,.4,z],[hi,rR.y,rR.z]],i);
 }
 if(l.panels){
   // Symbolic ceiling-panel bank, deliberately offset in the cutaway for visibility; not installed panel geometry.
   const pS=rails.ps,pR=rails.pr,x1=c+.85,x2=b-.55,z=2.65,ys=2.15,ye=7.95;
   add('ps',[[x1,pS.y,z],[x1,ys,z],[x1,ye,z],[(x1+x2)/2,ye,z]],i);
   add('pr',[[(x1+x2)/2,ye,z],[x2,ye,z],[x2,ys,z],[x2,pR.y,z]],i);
 }
});
function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;D=Math.min(window.devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);if(first){defaultCamera();first=false}dirty=true;}
function defaultCamera(){yaw=W<600?1.20:-.32;pitch=.72;zoom=1;dirty=true}
function press(el,yes){el.setAttribute('aria-pressed',String(yes))}
function update(){
 press($('fcu'),showF);press($('radiant'),showR);press($('panels'),showP);press($('mode1'),mode===1);press($('mode2'),mode===2);
 $('pause').textContent=paused?'Resume arrows':'Pause arrows';press($('pause'),paused);
 $('status').textContent=(mode===1?'FCU only · both radiant circuits OFF':'FCU + TABS + panels · illustrative combined mode')+' · Visible: '+([showF?'FCU':'',showR?'TABS':'',showP?'Panels':''].filter(Boolean).join(', ')||'none')+(paused?' · arrows paused':'');
 document.querySelectorAll('[data-lab]').forEach(b=>press(b,Number(b.dataset.lab)===selected));
 document.querySelectorAll('[data-view]').forEach(b=>press(b,b.dataset.view===view));
 $('gesture').textContent=view==='3d'?'Drag to rotate · pinch or scroll to zoom':view==='plan'?'Drawing grid · tap a lab to select':'Arrows indicate direction · not flow rate';
 if(selected<0)$('labinfo').innerHTML='<strong>Design overview</strong> · 4 TABS branches + 3 ceiling-panel branches across five labs. Two labs have both. Terminal capacity: 21.20 kW radiant; injection circuit ratings: 23.81 kW radiant. Tap a laboratory to highlight its branches.';
 else {const l=labs[selected];$('labinfo').innerHTML='<strong>'+ (selected+1)+'. '+l.name+'</strong> · '+l.area+' m² (drawing)<div class="labstats"><span>FCU · separate branch</span>'+(l.tabs?'<span class="tabsText">TABS · '+l.tabs.toFixed(3)+' kW · 644.4 kg/h</span>':'')+(l.panels?'<span class="panelsText">Panels · '+l.panels.toFixed(3)+' kW · '+l.sockets+' thermal sockets · '+(l.sockets===12?'1,567.2':'522.4')+' kg/h</span>':'')+'</div><strong>Radiant terminal total: '+(l.tabs+l.panels).toFixed(3)+' kW</strong>'+(l.orig?'<br><small>Drawing name: '+l.orig+'</small>':'')+'<br><small>Design quantities only; physical terminal layout and measured performance not verified.</small>'}
 dirty=true;
}
labs.forEach((l,i)=>{const b=document.createElement('button');b.dataset.lab=i;b.textContent=(i+1)+'. '+l.short;$('labs').appendChild(b)});
$('labs').addEventListener('click',e=>{const b=e.target.closest('[data-lab]');if(b){selected=Number(b.dataset.lab);update()}});
$('views').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b){view=b.dataset.view;update()}});
$('fcu').onclick=()=>{showF=!showF;update()};$('radiant').onclick=()=>{showR=!showR;update()};$('panels').onclick=()=>{showP=!showP;update()};
$('mode1').onclick=()=>{mode=1;update()};$('mode2').onclick=()=>{mode=2;update()};
$('pause').onclick=()=>{paused=!paused;update()};$('speed').onchange=e=>{speed=Number(e.target.value)};
$('reset').onclick=()=>{defaultCamera();selected=-1;update()};
const mixing={tabs:{basis:'15/18',f:100*3/(18-7.5)},panels:{basis:'14/17',f:100*3/(17-7.5)}};
let mixKey='tabs';
function mix(f){const m=mixing[mixKey], [target,ret]=m.basis.split('/').map(Number);m.f=f;
 const t=.01*f*7.5+(1-.01*f)*ret;const a=f.toFixed(1)+'%',b=(100-f).toFixed(1)+'%';
 $('coldPct').textContent=a;$('warmPct').textContent=b;$('fractionLabel').textContent=a;$('mixTemp').textContent=t.toFixed(1)+'°C';$('warmTemp').textContent=ret+'°C';$('retTemp').textContent=ret+'°C';$('recircBar').style.width=b;$('divertBar').style.width=a;$('recircTxt').textContent=b+' recirculated';$('divertTxt').textContent=a+' to plant';$('equation').textContent=(f/100).toFixed(3)+' × 7.5 + '+(1-f/100).toFixed(3)+' × '+ret+' = '+t.toFixed(2)+'°C';$('mixReset').textContent='Restore '+target+'°C';$('mixValve').textContent=mixKey==='tabs'?'TABS MXV':'Panel MXV';
}
function resetMix(){const m=mixing[mixKey],[target,ret]=m.basis.split('/').map(Number);m.f=100*(ret-target)/(ret-7.5);$('fraction').value=m.f;mix(m.f)}
function updateMix(){press($('mixTabs'),mixKey==='tabs');press($('mixPanels'),mixKey==='panels');const m=mixing[mixKey];$('basis').value=m.basis;$('fraction').value=m.f;mix(m.f);$('mixBasisNote').textContent=mixKey==='tabs'?'TABS: injection circuit labels 15/18°C; terminal manifolds 14/17°C.':'Panels: injection pipe labels and terminal manifolds 14/17°C; injection schedule 15/18°C.';}
$('mixTabs').onclick=()=>{mixKey='tabs';updateMix()};$('mixPanels').onclick=()=>{mixKey='panels';updateMix()};$('basis').onchange=e=>{mixing[mixKey].basis=e.target.value;resetMix()};$('fraction').oninput=e=>mix(Number(e.target.value));$('mixReset').onclick=resetMix;updateMix();
function pRaw(p,angle,tilt){const x=p[0]-17.15,y=p[1]-1.7,z=p[2];return [x*Math.cos(angle)-y*Math.sin(angle),(x*Math.sin(angle)+y*Math.cos(angle))*Math.sin(tilt)-z*Math.cos(tilt)]}
function setupProjection(){const angle=view==='plan'?(W<600?Math.PI/2:0):yaw,tilt=view==='plan'?Math.PI/2:pitch;const points=[];for(const x of [0,34.3])for(const y of [-6.3,9])for(const z of [0,5])points.push(pRaw([x,y,z],angle,tilt));
 const minx=Math.min(...points.map(p=>p[0])),maxx=Math.max(...points.map(p=>p[0])),miny=Math.min(...points.map(p=>p[1])),maxy=Math.max(...points.map(p=>p[1]));
 const s=Math.min((W-33)/(maxx-minx),(H-70)/(maxy-miny))*(view==='plan'?1:zoom);projection={angle,tilt,s,ox:W/2-(minx+maxx)/2*s,oy:(H-12)/2-(miny+maxy)/2*s};
}
function P(p){const q=pRaw(p,projection.angle,projection.tilt);return [projection.ox+q[0]*projection.s,projection.oy+q[1]*projection.s]}
function line2(pts,color,width=1,alpha=1){if(pts.length<2)return;ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);ctx.stroke();ctx.globalAlpha=1}
function poly(pts,fill,stroke){const pp=pts.map(P);ctx.beginPath();ctx.moveTo(...pp[0]);for(const p of pp.slice(1))ctx.lineTo(...p);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
function rect(x,y,w,h,z,fill,stroke){poly([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],fill,stroke)}
function label(x,y,s,{size=11,fill='#e5f3f7',bg=null,align='center',bold=false}={}){ctx.font=(bold?'700 ':'500 ')+size+'px system-ui, sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';if(bg){const w=ctx.measureText(s).width;const xx=align==='center'?x-w/2:align==='right'?x-w:x;ctx.fillStyle=bg;ctx.fillRect(xx-4,y-size/2-3,w+8,size+6)}ctx.fillStyle=fill;ctx.fillText(s,x,y)}
function arrow(x,y,dx,dy,size=6,alpha=1){const d=Math.hypot(dx,dy);if(d<.001)return;dx/=d;dy/=d;const a=[x-dx*size,y-dy*size],b=[x+dx*size,y+dy*size],c=[x+dx*size*.05-dy*size*.55,y+dy*size*.05+dx*size*.55],e=[x+dx*size*.05+dy*size*.55,y+dy*size*.05-dx*size*.55];line2([a,b],'#071923',3.6,alpha);line2([c,b,e],'#071923',3.6,alpha);line2([a,b],'#fff',1.65,alpha);line2([c,b,e],'#fff',1.65,alpha)}
function path2(pts,key,alpha,active,spacing=65){const col=active?colors[key]:'#5b7680';line2(pts,'#071923',5.4,alpha);line2(pts,col,3.2,alpha);if(!active||alpha<.4)return;const lengths=[0];for(let i=1;i<pts.length;i++)lengths.push(lengths[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const total=lengths.at(-1);if(total<9)return;const n=Math.max(1,Math.floor(total/spacing)),step=total/n;for(let j=0;j<n;j++){const dist=((phase*32+(j+.4)*step)%total+total)%total;let k=1;while(k<lengths.length-1&&lengths[k]<dist)k++;const a=pts[k-1],b=pts[k],d=lengths[k]-lengths[k-1];if(d<.01)continue;const f=(dist-lengths[k-1])/d;arrow(a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),b[0]-a[0],b[1]-a[1],Math.min(6,step*.28),alpha)}}
function layer(key){return key[0]==='f'?showF:key[0]==='r'?showR:showP}
function active(key){return key[0]==='f'||mode===2}
function renderModel(){setupProjection();hit=[];const plan=view==='plan';
 // floor and corridor; cutaway walls at bay divisions
 rect(0,-3.1,34.3,3.1,0,'#344955','#68808b');rect(0,0,34.3,9,0,'#223e4b','#78929e');
 labs.forEach((l,i)=>{const a=edges[i],b=edges[i+1],s=selected===i;
 rect(a+.05,.05,b-a-.1,8.9,0,s?'#275e64':i%2?'#294754':'#253f4c',s?'#6cebd6':'#657e89');
 if(!plan){poly([[a,0,0],[a,9,0],[a,9,1.05],[a,0,1.05]],'#7399a42a','#83aab266');poly([[a,9,0],[b,9,0],[b,9,.7],[a,9,.7]],'#7ab0c329','#83aab255')}
 if(showP&&l.panels){const c=(a+b)/2;rect(c+.78,2.2,b-c-1.27,5.7,2.65,'#ac92e65c','#c7aeff');for(let j=0;j<3;j++)rect(c+.9,2.35+j*1.8,b-c-1.49,.14,2.65,'#d9c6f580',null)}
 if(showF){const c=(a+b)/2;rect(c-1.0,.75,2,1.2,2.9,'#a6bdce','#d4eaf4');rect(c-.43,1.95,.86,5.7,2.9,'#617e8d','#aec4d0');for(let j=0;j<3;j++)rect(c-.65,2.55+j*2,1.3,.5,2.88,'#beced5','#edf5f8')}
 });
 // second floor plant block, only diagrammatic extent
 rect(16.5,-6.1,7.3,2.25,3.8,'#485e6c','#afbfc9');
 if(!plan)poly([[16.5,-3.85,3.8],[23.8,-3.85,3.8],[23.8,-3.85,4.03],[16.5,-3.85,4.03]],'#738a99','#a0b0bb');
 if(showF)rect(17.25,-5.8,1.45,1.1,4.45,'#2578ac','#79c9ff');
 if(showR)rect(19.0,-5.8,1.5,1.1,4.45,'#216e68','#58e8cf');
 if(showP)rect(20.8,-5.8,1.55,1.1,4.45,'#7762ac','#c6adff');
 for(const path of paths){if(!layer(path.key))continue;const alpha=selected<0||path.lab===selected||path.lab<0?1:.19;path2(path.pts.map(P),path.key,alpha,active(path.key),73)}
 let [px,py]=P([20.15,-5.9,4.7]);label(px,py-13,'L2 · PLANT / 2 MXVs',{size:W<600?10:12,bg:'#0a2430',bold:true});
 labs.forEach((l,i)=>{const a=edges[i],b=edges[i+1],p=P([(a+b)/2,8.9,0]);let txt=W<600?'L'+(i+1):'L'+(i+1)+' · '+l.short;label(p[0],p[1]+(plan?0:7),txt,{size:W<600?11:11,bold:true,fill:selected===i?'#85f9e2':'#e9f4fa',bg:selected===i?'#164f55':'#0b2431'});hit.push({x:p[0],y:p[1]+(plan?0:7),lab:i,w:W<600?34:Math.max(76,ctx.measureText(txt).width+10),h:24,polygon:[[a,0,0],[b,0,0],[b,9,0],[a,9,0]].map(P)})});
 if(plan){label(13,16,'PLAN · FIRST FLOOR + L2 PLANT',{align:'left',size:10,fill:'#a4c3d0'})}else label(13,16,'3D · LAB WING CUTAWAY',{align:'left',size:10,fill:'#a4c3d0'});
}
function renderSchematic(){
 hit=[];const visible=circuits.filter(c=>layer(c.id+'s'));const y0=95,rowH=(H-124)/5,cw=(W-18)/Math.max(1,visible.length);
 label(W/2,16,'L2 PLANT · SEPARATE INJECTION CIRCUITS',{size:11,bold:true,fill:'#bad5df'});
 if(!visible.length){label(W/2,H/2,'Select a system to show its water routes',{size:12});return}
 // Separate supply and return trunks per column. Terminal loops connect only to their own headers.
 labs.forEach((l,i)=>{const top=y0+i*rowH;ctx.fillStyle=selected===i?'#215a5b':'#13323f';ctx.fillRect(9,top-9,W-18,15)});
 const cols=visible.map((c,j)=>{const left=9+j*cw,right=left+cw,mid=(left+right)/2,xs=left+10,xr=right-10;
 label(mid,36,c.label,{size:W<430?10:13,bold:true});label(mid,51,c.id==='f'?'7.5 / 13°C':c.id==='r'?'15 / 18°C*':'14 / 17°C*',{size:10,fill:colors[c.id+'s']});
 const lastLab=labs.map(c.exists).lastIndexOf(true),end=y0+lastLab*rowH+rowH*.76;
 path2([[xs,60],[xs,end]],c.id+'s',1,active(c.id+'s'),70);path2([[xr,end],[xr,60]],c.id+'r',1,active(c.id+'r'),70);
 return {c,left,right,mid,xs,xr}});
 labs.forEach((l,i)=>{const top=y0+i*rowH,y=top+rowH*.64,a=selected<0||selected===i?1:.24;
 label(W/2,top-1,'L'+(i+1)+' · '+l.short,{size:11,bold:true,fill:selected===i?'#96ffe7':'#d8e8ee',bg:selected===i?'#215a5b':'#13323f'});
 hit.push({x:W/2,y:top+rowH*.36,lab:i,w:W-12,h:rowH-2});
 for(const {c,mid,xs,xr} of cols){
   if(!c.exists(l)){label(mid,y,'—',{size:13,fill:'#5c7782'});continue}
   const boxW=Math.min(108,Math.max(33,cw-43)),left=mid-boxW/2,right=mid+boxW/2;
   ctx.globalAlpha=a;ctx.fillStyle='#264754';ctx.fillRect(left,y-12,boxW,24);ctx.strokeStyle=colors[c.id+'s'];ctx.strokeRect(left,y-12,boxW,24);label(mid,y,c.id==='f'?'FCU':(c.id==='r'?l.tabs:l.panels).toFixed(3),{size:W<430?9:11,bold:true});ctx.globalAlpha=1;
   path2([[xs,y],[left,y]],c.id+'s',a,active(c.id+'s'),80);
   path2([[right,y],[xr,y]],c.id+'r',a,active(c.id+'r'),80);
 }
 });
 label(W/2,H-38,'Radiant terminal capacities in kW · *see temperature notes',{size:W<430?9:11,fill:'#a9c9cf'});
}
function render(){if(!W||!H)return;ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle='#091d27';ctx.fillRect(0,0,W,H);if(view==='schematic')renderSchematic();else renderModel();dirty=false}
function inside(p,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p.y)!==(b[1]>p.y)&&p.x<(b[0]-a[0])*(p.y-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes}
function point(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function choose(p){const h=hit.find(h=>Math.abs(h.x-p.x)<h.w/2&&Math.abs(h.y-p.y)<h.h/2)||hit.find(h=>h.polygon&&inside(p,h.polygon));if(h){selected=h.lab;update()}}
canvas.addEventListener('pointerdown',e=>{ptr.set(e.pointerId,point(e));canvas.setPointerCapture(e.pointerId);if(ptr.size===1)gesture={start:point(e),last:point(e),moved:false};else if(ptr.size===2){const [a,b]=[...ptr.values()];gesture={moved:true,dist:Math.hypot(a.x-b.x,a.y-b.y),zoom}}});
canvas.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId)||!gesture)return;const p=point(e);ptr.set(e.pointerId,p);if(ptr.size===2&&view==='3d'){const[a,b]=[...ptr.values()];zoom=Math.max(.65,Math.min(2.5,gesture.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,gesture.dist)));dirty=true}else if(ptr.size===1&&gesture.last){if(Math.hypot(p.x-gesture.start.x,p.y-gesture.start.y)>5)gesture.moved=true;if(view==='3d'&&gesture.moved){yaw+=(p.x-gesture.last.x)*.008;pitch=Math.max(.22,Math.min(1.45,pitch+(p.y-gesture.last.y)*.006));dirty=true}gesture.last=p}});
function up(e){if(!ptr.has(e.pointerId))return;const p=point(e);ptr.delete(e.pointerId);if(gesture&&!gesture.moved&&e.type==='pointerup')choose(p);if(ptr.size===1){const r=[...ptr.values()][0];gesture={start:r,last:r,moved:true}}else gesture=null}
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',e=>{if(view!=='3d')return;e.preventDefault();zoom=Math.max(.65,Math.min(2.5,zoom*Math.exp(-e.deltaY*.001)));dirty=true},{passive:false});
canvas.addEventListener('keydown',e=>{if(view!=='3d')return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')yaw-=.12;if(e.key==='ArrowRight')yaw+=.12;if(e.key==='ArrowUp')pitch=Math.min(1.45,pitch+.1);if(e.key==='ArrowDown')pitch=Math.max(.22,pitch-.1);if(e.key==='+'||e.key==='=')zoom=Math.min(2.5,zoom*1.12);if(e.key==='-')zoom=Math.max(.65,zoom/1.12);dirty=true}});
function frame(t){const dt=Math.min(.1,(t-last)/1000);if(dirty||(!paused&&t-last>=40)){if(!paused)phase+=dt*speed;last=t;render()}requestAnimationFrame(frame)}
new ResizeObserver(resize).observe(canvas);resize();update();requestAnimationFrame(frame);
