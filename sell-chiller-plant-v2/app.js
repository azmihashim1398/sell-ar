'use strict';
const $=id=>document.getElementById(id), canvas=$('model'),ctx=canvas.getContext('2d');
const C={s:'#35a8ff',r:'#ff9b59',cs:'#55d8b4',cr:'#e9c76a',rad:'#b99aff',off:'#647d8a'};
const data={
 ch:{name:'CH-1 · water-cooled chiller',text:'Magnetic-bearing compressor; removes heat from chilled water and rejects it through a separate condenser-water circuit.',spec:['80 RT / 281.4 kW cooling','48.5 kW nameplate · 86 kW drawing schedule','37 m³/h nameplate CHW · 51 m³/h CW','6.7 / 13.3°C schedule','Observed CHW: upper outlet · second inlet','Observed CW: third outlet · bottom inlet']},
 future:{name:'CH-2 · future provision',text:'The revised schematic marks CH-2 as future. It is not treated as installed or operating, and no exact physical footprint is assigned.',spec:['Future only']},
 tank:{name:'TSTC-1–4 · thermal storage',text:'Two insulated FRP tank assemblies, divided into four labelled storage zones. Sensible cooling is stored in water; the tank bank may be charged and later supply the plant.',spec:['52 m³ stated total','4 × 5 × 1.5 m each assembly','150 mm insulation','7.5°C target / >8.5°C recharge']},
 chwp:{name:'CHWP-1 / CHWP-2',text:'Chilled-water pumps circulate water through the plant and loads. Legacy schedule indicates one duty and one standby. The duty pump also operates in storage-only mode.',spec:['192 USgpm each','70 ft head','5.5 kW each','Duty / standby · VSD']},
 cwp:{name:'CWP-1 / CWP-2',text:'Condenser-water pumps transfer rejected heat between the water-cooled chiller and the cooling tower. One duty, one standby.',spec:['240 USgpm each','65 ft head','5.5 kW each']},
 ct:{name:'CT-1 · cooling tower',text:'Rejects condenser heat to ambient air. This is NOT the chilled-water circuit. Higher-level tower location is diagrammatic.',spec:['125 RT schedule','263 USgpm','2.2 kW fan motor']},
 load:{name:'FCU & radiant cooling distribution',text:'The FCU network receives primary chilled water. The updated drawing has independent TABS and ceiling-panel injection circuits, each with a mixing valve and VSD pump.',spec:['FCU 7.5 / 13°C BAS reference','TABS injection 9.06 kW','Panel injection 14.75 kW','See network V2']}
};
const descriptions={1:'Normal AC operation without radiant cooling or storage charging.',2:'Normal AC operation with radiant cooling and without storage charging.',3:'Normal AC operation with radiant cooling and storage charging when demanded by tank temperature.',4:'Storage supplies cooling, including radiant cooling; chiller restarts when storage temperature exceeds 8.5°C.'};
let mode=2,temp=7.5,charge=false,restart=false,paused=false,speed=1,view='3d',selected='ch',phase=0,last=0,dirty=true,W=0,H=0,D=1,yaw=-.38,pitch=.68,zoom=1,first=true,hit=[],proj=null;
const ptr=new Map();let gesture=null;
function press(el,yes){el.setAttribute('aria-pressed',String(yes))}
function getState(){const ch=mode!==4||restart;return {ch,charge:(mode===3&&charge)||(mode===4&&restart),discharge:mode===4&&!restart,rad:mode!==1,chwp:true,cwp:ch}}
function updateLogic(){
 if(temp<=7.5+1e-7){charge=false;restart=false}
 else if(temp>8.5+1e-7){if(mode===3)charge=true;if(mode===4)restart=true}
 const st=getState();const sub=mode===3?(st.charge?'Charging active':'Storage charging held'):mode===4?(restart?'Recharge demanded':'Storage supplying loads'):'Storage isolated';
 $('modeInfo').innerHTML='<strong>Mode '+mode+' · '+sub+'</strong><br>'+descriptions[mode];
 $('tempDisplay').textContent=temp.toFixed(1)+'°C';$('tempValue').textContent=temp.toFixed(1)+'°C';$('marker').style.left=((temp-6.5)/6.5*100)+'%';$('chCommand').textContent=st.ch?'ON':'OFF';$('chCommand').className=st.ch?'statusMark':'statusOff';
 $('logicInfo').innerHTML=mode===3?(charge?'MV2 is open for charging until stored water reaches 7.5°C.':'MV2 remains closed after reaching 7.5°C; charging resumes only above 8.5°C.') : mode===4?(restart?'Chiller restart demanded; reaches 7.5°C before switching off. Exact recharge valve transition not specified. The flow view illustrates chiller cooling and storage charging during this interval.':'Chiller off; duty CHWP circulates stored cooling. The chiller restarts only above 8.5°C.'):'Storage is isolated in this mode. Change to mode 3 or 4 to demonstrate the temperature thresholds.';
 let states= mode===1?['Open','Closed','Closed','Closed']:mode===2?['Open','Closed','Closed','Open*']:mode===3?['Open',charge?'Open':'Closed','Closed','Open*']:restart?['Not specified','Not specified','Not specified','Open*']:['Closed','Open','Open','Open*'];
 $('valves').innerHTML=states.map((v,i)=>'<div><strong>MV'+(i+1)+'</strong><span class="'+(v==='Closed'?'closed':v==='Not specified'?'unknown':'')+'">'+v+'</span></div>').join('');
 document.querySelectorAll('[data-mode]').forEach(b=>press(b,Number(b.dataset.mode)===mode));document.querySelectorAll('[data-view]').forEach(b=>press(b,b.dataset.view===view));
 $('pause').textContent=paused?'Resume arrows':'Pause arrows';press($('pause'),paused);
 $('gesture').textContent=view==='3d'?'Drag to rotate · pinch/scroll to zoom':view==='plan'?'Tap equipment · simplified placement':view==='ports'?'Actual connection order · historical temperatures':'Tap equipment · functional routes';
 updateEquip();dirty=true;
}
function updateEquip(){let d=data[selected],s=getState();let state=selected==='ch'?(s.ch?'ON · cooling demand':'OFF · storage supplying'):selected==='future'?'Future provision':selected==='tank'?(s.charge?'Charging / recooling':s.discharge?'Discharging':'Isolated / held'):selected==='chwp'?'Duty pump ON · standby off':selected==='ct'||selected==='cwp'?(s.ch?'Duty equipment ON':'OFF'):s.rad?'FCU + radiant':'FCU only';
 $('equipInfo').innerHTML='<strong>'+d.name+'</strong> · <span class="statusMark">'+state+'</span><br>'+d.text+'<div class="equipment-metrics">'+d.spec.map(t=>'<span>'+t+'</span>').join('')+'</div>';
 document.querySelectorAll('[data-eq]').forEach(b=>press(b,b.dataset.eq===selected));dirty=true}
Object.entries({ch:'CH-1',future:'CH-2 (future)',tank:'Thermal storage',chwp:'CHW pumps',cwp:'CW pumps',ct:'Cooling tower',load:'Cooling loads'}).forEach(([id,name])=>{const b=document.createElement('button');b.dataset.eq=id;b.textContent=name;$('equipment').appendChild(b)});
$('equipment').addEventListener('click',e=>{let b=e.target.closest('[data-eq]');if(b){selected=b.dataset.eq;updateEquip()}});
$('modes').addEventListener('click',e=>{let b=e.target.closest('[data-mode]');if(b){mode=Number(b.dataset.mode);charge=false;restart=false;temp=mode===3?9:7.5;$('tankTemp').value=temp;updateLogic()}});
$('views').addEventListener('click',e=>{let b=e.target.closest('[data-view]');if(b){view=b.dataset.view;if(view==='ports')selected='ch';updateLogic()}});
$('tankTemp').oninput=e=>{temp=Number(e.target.value);updateLogic()};$('tempReset').onclick=()=>{temp=7.5;$('tankTemp').value=temp;updateLogic()};$('demoCharge').onclick=()=>{temp=9;$('tankTemp').value=temp;updateLogic()};
$('stepTemp').onclick=()=>{let s=getState();temp=Math.max(6.5,Math.min(13,Math.round((temp+(s.charge?-.5:.5))*10)/10));$('tankTemp').value=temp;updateLogic()};
$('pause').onclick=()=>{paused=!paused;updateLogic()};$('speed').onchange=e=>speed=Number(e.target.value);
$('reset').onclick=()=>{defaultCamera();dirty=true};
function capacity(){let d=Number($('delta').value),l=Number($('load').value),q=52*1000*4.186*d/3600;$('deltaVal').textContent=d.toFixed(1)+' K';$('deltaOut').innerHTML=d.toFixed(1)+' <small>K</small>';$('loadVal').textContent=l+' kW';$('energy').textContent=q.toFixed(1)+' kWhₜₕ';$('trh').textContent=(q/3.51685).toFixed(1)+' RT·h';$('duration').textContent=(q/l).toFixed(2)+' h';$('equation').textContent='52 × 1,000 × 4.186 × '+d.toFixed(1)+' ÷ 3,600 = '+q.toFixed(1)+' kWhₜₕ';}
$('delta').oninput=capacity;$('load').oninput=capacity;capacity();
function defaultCamera(){yaw=W<600?.40:-.4;pitch=.68;zoom=1;dirty=true}
function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;D=Math.min(window.devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);if(first){defaultCamera();first=false}dirty=true}
function raw([x,y,z],a,p){x-=8.8;y-=4.5;return [x*Math.cos(a)-y*Math.sin(a),(x*Math.sin(a)+y*Math.cos(a))*Math.sin(p)-z*Math.cos(p)]}
function setup(){let a=view==='plan'?0:yaw,p=view==='plan'?Math.PI/2:pitch;let ps=[];for(let x of [0,18])for(let y of [-1,10])for(let z of [0,4.4])ps.push(raw([x,y,z],a,p));let xx=ps.map(p=>p[0]),yy=ps.map(p=>p[1]),lo=Math.min(...xx),hi=Math.max(...xx),bot=Math.min(...yy),top=Math.max(...yy),s=Math.min((W-35)/(hi-lo),(H-88)/(top-bot))*(view==='plan'?1:zoom);proj={a,p,s,x:W/2-(lo+hi)/2*s,y:H/2-(bot+top)/2*s}}
function P(p){let q=raw(p,proj.a,proj.p);return [proj.x+q[0]*proj.s,proj.y+q[1]*proj.s]}
function stroke(pts,c,width=1,alpha=1,dash=[]){if(pts.length<2)return;ctx.globalAlpha=alpha;ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(...pts[0]);pts.slice(1).forEach(p=>ctx.lineTo(...p));ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1}
function polygon(pts,fill,edge){ctx.beginPath();ctx.moveTo(...pts[0]);pts.slice(1).forEach(p=>ctx.lineTo(...p));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1;ctx.stroke()}}
function poly3(pts,f,e){polygon(pts.map(P),f,e)}
function flat(x,y,w,h,z,f,e){poly3([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],f,e)}
function label(x,y,t,size=11,color='#dbeaf1',bg=null,bold=false,align='center'){ctx.font=(bold?'700 ':'500 ')+size+'px system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';if(bg){let w=ctx.measureText(t).width,xx=align==='center'?x-w/2:align==='left'?x:x-w;ctx.fillStyle=bg;ctx.fillRect(xx-4,y-size/2-3,w+8,size+6)}ctx.fillStyle=color;ctx.fillText(t,x,y)}
function arrow(x,y,dx,dy,size=5){const m=Math.hypot(dx,dy);if(m<.001)return;dx/=m;dy/=m;const a=[x-dx*size,y-dy*size],b=[x+dx*size,y+dy*size],c=[x-dy*size*.72,y+dx*size*.72],d=[x+dy*size*.72,y-dx*size*.72];stroke([a,b],'#071923',3.8);stroke([c,b,d],'#071923',3.8);stroke([a,b],'white',1.65);stroke([c,b,d],'white',1.65)}
function pipe(pts,key,on,spacing=66){stroke(pts,'#071923',5.8,on?1:.5);stroke(pts,on?C[key]:C.off,3.1,on?1:.5,on?[]:[4,5]);if(!on)return;let len=[0];for(let i=1;i<pts.length;i++)len.push(len.at(-1)+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));let total=len.at(-1);if(total<10)return;let n=Math.max(1,Math.floor(total/spacing));for(let j=0;j<n;j++){let d=(phase*35+(j+.48)*total/n)%total,k=1;while(k<len.length-1&&len[k]<d)k++;let a=pts[k-1],b=pts[k],f=(d-len[k-1])/Math.max(.001,len[k]-len[k-1]);arrow(a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),b[0]-a[0],b[1]-a[1],5)}}
// 3D/plan flow arrows stay on the straight centreline segments, clear of elbows.
function pipe3(p,k,on){
 const pts=p.map(P), narrow=W<500, width=narrow?2.7:3.2;
 stroke(pts,'#071923',width+2.5,on?1:.34);stroke(pts,on?C[k]:C.off,width,on?1:.37,on?[]:[4,6]);
 if(!on)return;
 const segments=pts.slice(1).map((b,i)=>({a:pts[i],b,l:Math.hypot(b[0]-pts[i][0],b[1]-pts[i][1])}));
 const longest=Math.max(...segments.map(s=>s.l));
 const minLength=narrow?29:42, size=narrow?3.4:4.4, inset=size+5;
 for(const seg of segments){
  const {a,b,l}=seg;if(l<2*inset+3|| (l<minLength&&l<longest-.01)){if(segments.length===1&&l>=13){const f=.37+.26*((phase*.32)%1);arrow(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,b[0]-a[0],b[1]-a[1],Math.min(3,l*.2))}continue;}
  const usable=l-2*inset,n=Math.max(1,Math.floor(l/(narrow?102:125)));
  for(let j=0;j<n;j++){
   const f=(inset+usable*((j+.25+phase*.24)%n)/n)/l;
   arrow(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,b[0]-a[0],b[1]-a[1],size);
  }
 }
}
function modelPort(p,key,on){
 const [x,y]=P(p);ctx.beginPath();ctx.arc(x,y,W<500?3:4.2,0,Math.PI*2);ctx.fillStyle='#0b2633';ctx.fill();ctx.lineWidth=1.6;ctx.strokeStyle=on?C[key]:C.off;ctx.stroke();
}
function box3(x,y,w,h,z,d,palette,highlight=false){let [top,front,side]=palette,edge=highlight?'#b2ffe9':'#79939e';let a=[x,y,z],b=[x+w,y,z],c=[x+w,y+h,z],e=[x,y+h,z],A=[x,y,z+d],B=[x+w,y,z+d],Cc=[x+w,y+h,z+d],E=[x,y+h,z+d];
 if(view!=='plan'){poly3([a,b,B,A],front,edge);poly3([b,c,Cc,B],side,edge);poly3([c,e,E,Cc],front,edge);poly3([e,a,A,E],side,edge)}
 poly3([A,B,Cc,E],top,edge)}
function tag(id,point,text,off=0){let [x,y]=P(point);y+=off;const sz=W<500?10:12;label(x,y,text,sz,selected===id?'#9dffe7':'#e8f4f8','#0b2633',true);hit.push({id,x,y,w:Math.max(50,ctx.measureText(text).width+12),h:24});}
function model(){setup();hit=[];const st=getState();const plan=view==='plan';
 poly3([[0,0,0],[17.5,0,0],[17.5,9.7,0],[10.5,9.7,0],[10.5,6.35,0],[0,6.35,0]],'#263f4c','#8199a3');
 if(!plan){poly3([[0,0,0],[17.5,0,0],[17.5,0,.65],[0,0,.65]],'#41616b99','#8299a5');poly3([[17.5,0,0],[17.5,9.7,0],[17.5,9.7,.65],[17.5,0,.65]],'#41616b70','#8299a5')}
 // Tank assemblies occupy left wing, per ACMV/09–10. Zones separated by internal partitions, not four separate tanks.
 for(let i=0;i<2;i++){let x=.8+i*5;box3(x,1.5,5,4,.38,1.5,['#8ca8af','#547782','#425e6c'],selected==='tank');
 for(let j=1;j<5;j++)stroke([P([x+j,1.5,1.88]),P([x+j,5.5,1.88])],'#c0d0d47e',.85);
 for(let j=1;j<4;j++)stroke([P([x,1.5+j,1.88]),P([x+5,1.5+j,1.88])],'#c0d0d47e',.85);
 stroke([P([x+2,1.5,1.9]),P([x+2,5.5,1.9])],'#253d4a',3.0);
 for(const xx of [x+1,x+3.5])flat(xx-.34,4.62,.68,.68,1.92,'#314c59','#d7e2df');
 }
 // Chiller, pump sets, roof-level cooling tower shown as simplified equipment symbols.
 box3(12.15,3.05,3.45,1.95,.22,1.05,st.ch?['#98b6c4','#4f7183','#395867']:['#607681','#42545d','#354b54'],selected==='ch');
 for(let k=0;k<3;k++)flat(12.37+k*1.02,3.22,.85,1.64,1.28,'#436979','#b5cdd6');
 for(const [id,x,on] of [['chwp',11.00,true],['chwp',12.30,false],['cwp',14.75,false],['cwp',16.03,st.cwp]]){box3(x,6.6,.82,.7,0,.4,['#819ba2','#45616a','#344c58'],selected===id);box3(x+.13,6.72,.56,.42,.4,.44,on?['#5bc7aa','#278e7d','#266d64']:['#778c98','#4a626e','#3b505a'])}
 box3(13.15,.3,2.6,2.2,3.1,.95,st.cwp?['#9baeb0','#567a7c','#46666b']:['#647985','#445e68','#354b55'],selected==='ct');
 flat(13.6,.65,1.7,1.5,4.07,'#304c5b','#b4c6c9');for(let j=0;j<5;j++)stroke([P([13.65+j*.32,.7,4.08]),P([13.65+j*.32,2.08,4.08])],'#829ea8',1);
 box3(10.95,.10,1.1,.8,.05,.55,['#5b7a89','#385967','#2d4957'],selected==='load');
 // The functional overview separates loops left/right. Port elevations preserve the
 // observed top-to-bottom sequence; the dedicated connections view shows the actual same-end stack.
 const chS=[12.15,3.40,1.14], chR=[12.15,4.65,.88],
       cwIn=[15.60,4.55,.35], cwOut=[15.60,3.40,.62];
 const junction=[11.73,.78,1.05], coldLoad=[11.73,.10,1.05], warmLoad=[11.12,.90,.65],
       warmJ=[10.70,6.0,.65], loadReturn=[11.12,6.0,.65];
 const chwIn=[11.00,6.95,.65],chwOut=[11.82,6.95,.65],
       cwpIn=[16.85,6.95,.65],cwpOut=[16.03,6.95,.65];
 // Pipe paths terminate at pump flanges (not an arrow drawn across the motor).
 // Cold distribution: isolate the chiller spur separately when drawing stored cooling.
 pipe3([chS,[11.73,3.40,1.14],[11.73,3.40,1.05],junction],'s',st.ch);
 pipe3([junction,coldLoad],'s',st.ch||st.discharge);
 pipe3([warmLoad,loadReturn,[10.88,6.0,.65],[10.88,6.95,.65],chwIn],'r',st.ch||st.discharge);
 pipe3([chwOut,[11.82,4.65,.65],[11.82,4.65,.88],chR],'r',st.ch);
 // Storage bank: same header and branch directions as the BAS modes, with a separate
 // return lane from duty CHWP in storage-only operation.
 const zs=[1.8,4.3,6.8,9.3];
 const coldHeader=[junction,[1.8,.78,1.05]],warmHeader=[warmJ,[1.8,6.0,.65]];
 pipe3(st.discharge?coldHeader.slice().reverse():coldHeader,'s',st.charge||st.discharge);
 pipe3(st.charge?warmHeader.slice().reverse():warmHeader,'r',st.charge||st.discharge);
 if(st.charge)pipe3([warmJ,[10.88,6.0,.65]],'r',true);
 for(let x of zs){
  const cold=[[x,.78,1.05],[x,1.5,1.05]],warm=[[x,5.5,.65],[x,6,.65]];
  pipe3(st.discharge?cold.slice().reverse():cold,'s',st.charge||st.discharge);
  pipe3(st.discharge?warm.slice().reverse():warm,'r',st.charge||st.discharge);
 }
 if(st.discharge)pipe3([chwOut,[11.98,6.95,.65],[11.98,8.15,.65],[10.70,8.15,.65],warmJ],'r',true);
 // Condenser water: tower outlet -> CWP -> condenser inlet, then warm water back to tower.
 // Both risers are vertical in 3D; no diagonal pipe across the room.
 const ctCool=[15.75,.92,3.65],ctWarm=[15.75,2.16,3.65];
 pipe3([ctCool,[17.15,.92,3.65],[17.15,.92,.65],[17.15,6.95,.65],cwpIn],'cs',st.cwp);
 pipe3([cwpOut,[16.03,4.55,.65],[16.03,4.55,.35],cwIn],'cs',st.cwp);
 pipe3([cwOut,[16.07,3.40,.62],[16.07,2.16,.62],[16.07,2.16,3.65],ctWarm],'cr',st.cwp);
 for(const [p,k,on] of [[chS,'s',st.ch],[chR,'r',st.ch],[cwIn,'cs',st.cwp],[cwOut,'cr',st.cwp],[ctCool,'cs',st.cwp],[ctWarm,'cr',st.cwp]])modelPort(p,k,on);
 // Port pair labels are attached to the equipment footprint rather than moving arrows.
 if(W>=500){
  let [x,y]=P([12.15,4.03,1.3]);label(x-8,y,'CHW',10,'#aad9ff','#102b36',true,'right');
  [x,y]=P([15.60,4.03,1.3]);label(x+8,y,'CW',10,'#b7ebdc','#102b36',true,'left');
 }
 tag('tank',[5.8,3.55,1.9],'2 FRP tanks · 4 zones',W<500?-23:-10);
 for(let j=0;j<4;j++){let [x,y]=P([zs[j],3.8,1.94]);label(x,y,'T'+(j+1),W<500?8:10,'#eaf6f8','#2c4957',true)}
 tag('ch',[13.9,4.02,1.28],'CH-1',-5);tag('ct',[14.45,1.4,4.1],'CT-1 (above)',-13);
 tag('chwp',[12.05,7.3,.7],'CHWP 1/2',15);tag('cwp',[15.80,7.3,.7],'CWP 1/2',15);tag('load',[11.5,.35,.8],'To loads',-12);
 label(12,16,plan?'PLANT PLAN · SIMPLIFIED':'3D · PLANT ROOM CUTAWAY',10,'#a5c5d1',null,true,'left');
 label(W-12,16,'CH-2: future',10,'#a5c5d1',null,false,'right');
}
function schematic(){
 hit=[];const s=getState(),w=W,margin=12,small=w<480;
 // distinct condenser-water circuit, two source blocks, and three chilled-water load branches
 const x1=w*.25,x2=w*.75,sourceY=157,sourceW=Math.min(175,w*.38),sourceH=58,sourceL=x1-sourceW/2,sourceR=x1+sourceW/2,tankL=x2-sourceW/2,tankR=x2+sourceW/2;
 const coldY=267,warmY=293,loadY=386,loadW=Math.min(170,w*.26),loadX=[w*.175,w*.50,w*.825],port=14;
 function node(id,x,y,ww,hh,line1,line2,on,colour){ctx.fillStyle=on?'#234653':'#18313e';ctx.fillRect(x-ww/2,y-hh/2,ww,hh);ctx.strokeStyle=selected===id?'#b1ffe7':on?colour:'#68828e';ctx.lineWidth=selected===id?2:1;ctx.strokeRect(x-ww/2,y-hh/2,ww,hh);label(x,y-8,line1,small?10:13, on?'#e7f5fa':'#a5b8c2',null,true);label(x,y+11,line2,small?9:11,on?colour:'#a5b8c2');hit.push({id,x,y,w:ww,h:hh})}
 label(w/2,16,'FUNCTIONAL WATER ROUTES · MODE '+mode,small?10:12,'#aac9d5',null,true);
 // Condenser loop above chiller: cool water from tower to chiller; hot water returns.
 const tw=sourceW*.88,ty=61;
 node('ct',x1,ty,tw,40,'CT-1 · tower',s.ch?'Heat rejection':'Off',s.ch,C.cs);
 pipe([[x1-26,ty+20],[x1-26,113],[x1-26,sourceY-sourceH/2]],'cs',s.ch,50);
 pipe([[x1+26,sourceY-sourceH/2],[x1+26,ty+20]],'cr',s.ch,50);
 label(x1-31,112,'CWP',9,C.cs,'#0b2633',true,'right');
 node('future',x2,ty,tw,40,'CH-2','Future only',false,'#899fac');
 node('ch',x1,sourceY,sourceW,sourceH,'CH-1 · 80 RT',s.ch?'ON · water cooled':'OFF · isolated',s.ch,C.s);
 node('tank',x2,sourceY,sourceW,sourceH,'2 tanks · TSTC 1–4',s.charge?'Charging':s.discharge?'Discharging':'Held / isolated',s.charge||s.discharge,C.s);
 // Charging loop drawn separately between the source blocks at two port levels.
 const chargeS=sourceY-15,chargeR=sourceY+15;
 pipe([[sourceR,chargeS],[tankL,chargeS]],'s',s.charge,48);
 pipe([[tankL,chargeR],[sourceR,chargeR]],'r',s.charge,48);
 if(!small)label(w/2,sourceY-30,'Storage charging',10,'#c1d7e3',null,true);
 const out1=x1-port,out2=x2-port,in1=x1+port,in2=x2+port;
 // Source headers only feed loads through the currently illustrated source.
 pipe([[out1,sourceY+sourceH/2],[out1,coldY]],'s',s.ch,60);
 pipe([[out2,sourceY+sourceH/2],[out2,coldY]],'s',s.discharge,60);
 pipe([[in1,warmY],[in1,sourceY+sourceH/2]],'r',s.ch,60);
 pipe([[in2,warmY],[in2,sourceY+sourceH/2]],'r',s.discharge,60);
 // Common distribution and return headers broken into directed segments from/into active source.
 const src=s.discharge?out2:out1,ret=s.discharge?in2:in1;
 const branches=loadX.map((x,i)=>({x,i,on:i===0||s.rad}));
 const activeBranches=branches.filter(b=>b.on);
 const byS=activeBranches.map(b=>b.x-port),byR=activeBranches.map(b=>b.x+port);
 for(const x of [Math.min(src,...byS),Math.max(src,...byS)])if(Math.abs(x-src)>1)pipe([[src,coldY],[x,coldY]],'s',true,64);
 for(const x of [Math.min(ret,...byR),Math.max(ret,...byR)])if(Math.abs(x-ret)>1)pipe([[x,warmY],[ret,warmY]],'r',true,64);
 // CHWP is a functional circulation symbol (legacy schematic has it on common return).
 ctx.beginPath();ctx.arc(ret,229,8,0,Math.PI*2);ctx.fillStyle='#102b36';ctx.fill();ctx.strokeStyle=C.r;ctx.lineWidth=2;ctx.stroke();polygon([[ret-4,232],[ret+4,232],[ret,224]],C.r);label(w*.5,229,'CHWP duty: ON',small?10:12,C.s,'#102b36',true);hit.push({id:'chwp',x:w*.5,y:229,w:Math.min(118,w*.3),h:28});
 for(const b of branches){
  let x=b.x,active=b.on,rad=b.i>0,title=b.i===0?'FCU':b.i===1?'TABS':'Ceiling panels',sub=b.i===0?'7.5 / 13°C':b.i===1?'9.06 kW':'14.75 kW';
  pipe([[x-port,coldY],[x-port,loadY-30]],'s',active,56);
  pipe([[x+port,loadY-30],[x+port,warmY]],'r',active,56);
  node('load',x,loadY,loadW,60,title,sub,active,rad?C.rad:C.s);
  if(rad)label(x,loadY+43,active?'MXV + VSD pump':'Radiant off',small?9:11,active?C.rad:'#9fb8c5');
 }
 label(w/2,H-41,small?'Supply and return are separate · grey = inactive':'Conceptual source routing · no actual BAS valve transitions modelled',small?9:11,'#a9c9cf');
}
function portDetail(){
 hit=[];const s=getState(),small=W<500, shellL=W*.07,shellR=W*.39,pipeEnd=W*.64,txtX=W*.68;
 const top=86,bottom=H-65,gap=(bottom-top)/3,ys=[top,top+gap,top+2*gap,bottom];
 const ports=[
  {key:'s',out:true,title:'CHW OUT',sub:'6.7°C · cold supply',on:s.ch},
  {key:'r',out:false,title:'CHW IN',sub:'14.0°C · warm return',on:s.ch},
  {key:'cr',out:true,title:'CW OUT',sub:'37.7°C · to tower',on:s.cwp},
  {key:'cs',out:false,title:'CW IN',sub:'33.0°C · from tower',on:s.cwp}
 ];
 label(W/2,19,'CH-1 · CONNECTION END',small?13:16,'#e5f4f7',null,true);
 label(W/2,40,'Observed port order · HMI 19 Aug 2026',small?10:12,'#a9c9d1');
 for(let k=0;k<2;k++){
  const y1=ys[k*2]-25,y2=ys[k*2+1]+25,h=y2-y1,mid=(y1+y2)/2,r=Math.min(18,(shellR-shellL)*.17);
  ctx.fillStyle=k===0?'#234c62':'#495768';ctx.beginPath();ctx.roundRect(shellL,y1,shellR-shellL,h,r);ctx.fill();ctx.lineWidth=1.3;ctx.strokeStyle=k===0?'#82bedb':'#9cb0bf';ctx.stroke();
  // Offset end-cap and highlight give an equipment silhouette, not an OEM cutaway.
  ctx.fillStyle=k===0?'#17394c':'#314652';ctx.beginPath();ctx.ellipse(shellR-8,mid,8,h*.44,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#7d9cae';ctx.stroke();
  label((shellL+shellR)/2-3,mid,k===0?'EVAPORATOR':'CONDENSER',small?9:13,'#edf5f8',null,true);
 }
 for(let i=0;i<4;i++){
  const q=ports[i],y=ys[i],x1=shellR,x2=pipeEnd;
  stroke([[x1,y],[x2,y]],'#718d99',small?15:22);stroke([[x1,y],[x2,y]],'#1d3745',small?11:16);
  const pts=q.out?[[x1+4,y],[x2-3,y]]:[[x2-3,y],[x1+4,y]];pipe(pts,q.key,q.on,small?52:80);
  // Flange rings leave the line visible at the physical connection.
  ctx.strokeStyle=q.on?C[q.key]:C.off;ctx.lineWidth=1.8;ctx.strokeRect(x1-3,y-(small?9:12),6,small?18:24);
  label(txtX,y-8,q.title,small?11:15,q.on?C[q.key]:'#a8bac2',null,true,'left');
  label(txtX,y+10,q.sub,small?9:12,'#d4e5eb',null,false,'left');
 }
 label(W/2,H-25,s.ch?'Arrows: selected teaching mode · temperatures: recorded snapshot':'Chiller isolated in this simulated mode · snapshot temperatures unchanged',small?9:11,'#aecad3');
}
function render(){if(!W||!H)return;ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle='#091d27';ctx.fillRect(0,0,W,H);if(view==='schematic')schematic();else if(view==='ports')portDetail();else model();dirty=false}
function point(e){let r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function choose(p){let h=hit.slice().reverse().find(h=>Math.abs(h.x-p.x)<h.w/2&&Math.abs(h.y-p.y)<h.h/2);if(h){selected=h.id;updateEquip()}}
canvas.addEventListener('pointerdown',e=>{ptr.set(e.pointerId,point(e));canvas.setPointerCapture(e.pointerId);if(ptr.size===1)gesture={start:point(e),last:point(e),moved:false};else if(ptr.size===2){const [a,b]=[...ptr.values()];gesture={moved:true,dist:Math.hypot(a.x-b.x,a.y-b.y),zoom}}});
canvas.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId)||!gesture)return;const p=point(e);ptr.set(e.pointerId,p);if(ptr.size===2&&view==='3d'){const[a,b]=[...ptr.values()];zoom=Math.max(.65,Math.min(2.5,gesture.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,gesture.dist)));dirty=true}else if(ptr.size===1&&gesture.last){if(Math.hypot(p.x-gesture.start.x,p.y-gesture.start.y)>5)gesture.moved=true;if(view==='3d'&&gesture.moved){yaw+=(p.x-gesture.last.x)*.008;pitch=Math.max(.22,Math.min(1.45,pitch+(p.y-gesture.last.y)*.006));dirty=true}gesture.last=p}});
function up(e){if(!ptr.has(e.pointerId))return;const p=point(e);ptr.delete(e.pointerId);if(gesture&&!gesture.moved&&e.type==='pointerup')choose(p);if(ptr.size===1){const r=[...ptr.values()][0];gesture={start:r,last:r,moved:true}}else gesture=null}
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',e=>{if(view!=='3d')return;e.preventDefault();zoom=Math.max(.65,Math.min(2.5,zoom*Math.exp(-e.deltaY*.001)));dirty=true},{passive:false});
canvas.addEventListener('keydown',e=>{if(view!=='3d')return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')yaw-=.12;if(e.key==='ArrowRight')yaw+=.12;if(e.key==='ArrowUp')pitch=Math.min(1.45,pitch+.1);if(e.key==='ArrowDown')pitch=Math.max(.22,pitch-.1);if(e.key==='+'||e.key==='=')zoom=Math.min(2.5,zoom*1.12);if(e.key==='-')zoom=Math.max(.65,zoom/1.12);dirty=true}});
function frame(t){const dt=Math.min(.1,(t-last)/1000);if(dirty||(!paused&&t-last>=40)){if(!paused)phase+=dt*speed;last=t;render()}requestAnimationFrame(frame)}
new ResizeObserver(resize).observe(canvas);resize();updateLogic();requestAnimationFrame(frame);
