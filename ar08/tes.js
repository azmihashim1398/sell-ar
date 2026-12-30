/* AR08: actual-form tank bank + conceptual stratification teaching simulation. */
(()=>{'use strict';
const $=id=>document.getElementById(id),E=window.TESEngine,T=window.AFRAME?.THREE;
const modes={
 charge:{title:'Charge · store cooling',desc:'Blue: chilled water enters all four zones below. Orange: warmer water leaves above and returns to the chiller. The cold layer grows.'},
 discharge:{title:'Discharge · supply cooling',desc:'Blue: stored chilled water leaves all four zones below for cooling loads. Orange: warmer return water enters above. The cold layer shrinks.'},
 standby:{title:'Standby · hold cooling',desc:'No charging or discharging. Stored cooling stays constant in this ideal example (standing losses are ignored).'}
};
let cfg={...E.defaults},tracked=false,mode='charge',cut=true,playing=true,soc=.50,rotation=-15,zoom=1,baseScale=1,elapsed=0,model,component,refreshTime=0;
const fmt=(n,d=1)=>n.toFixed(d);
function flowDiagram(d){
 const active=d.active,charge=mode==='charge',standby=mode==='standby',left=charge?'Chiller':'Cooling loads';
 const arrow=(color,rev,y)=>{const a=rev?238:140,b=rev?140:238;
 return '<path d="M'+a+' '+y+'H'+b+'" stroke="'+color+'" stroke-width="4" fill="none" marker-end="url(#'+(color==='#2495fa'?'cold-arrow':'warm-arrow')+')"/>'+ (active&&playing?'<path d="M'+a+' '+y+'H'+b+'" class="tes-pulse" stroke="#fff" stroke-width="2" fill="none"/>':'')};
 const markers='<defs><marker id="cold-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#2495fa"/></marker><marker id="warm-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#ed8732"/></marker></defs>';
 const p=100*soc;
 const nodes='<rect x="10" y="39" width="120" height="83" rx="9" fill="#fff" stroke="#b9d0ce"/><text x="70" y="67" font-weight="700">'+(standby?'System isolated':left)+'</text><text x="70" y="90" font-size="13" fill="#526c73">'+fmt(d.rate,0)+' kWₜₕ</text><text x="70" y="107" font-size="11" fill="#526c73">'+(standby?'No exchange':charge?'Cooling supplied':'Cooling received')+'</text><rect x="248" y="25" width="112" height="112" rx="9" fill="#f5aa78" stroke="#7896a2"/><rect x="249" y="'+(136-110*soc)+'" width="110" height="'+110*soc+'" fill="#229de0"/><rect x="248" y="25" width="112" height="112" rx="9" fill="none" stroke="#516d78" stroke-width="2"/><text x="304" y="15" font-weight="700">Tank bank</text><text x="304" y="153" font-size="12" font-weight="700">'+fmt(p,0)+'% cooling stored</text>';
 const arrows=active?arrow('#ed8732',charge,56)+arrow('#2495fa',!charge,106)+'<text x="189" y="46" font-size="11" fill="#a65c29">'+fmt(cfg.warm,1)+'°C</text><text x="189" y="96" font-size="11" fill="#0875ae">'+fmt(cfg.cold,1)+'°C</text>':'<path d="M140 56H238M140 106H238" stroke="#c1cece" stroke-width="3" stroke-dasharray="5 5"/>';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 370 165" role="img" aria-label="Conceptual water circuit showing '+mode+'" font-family="system-ui,sans-serif" text-anchor="middle" font-size="13" fill="#173447">'+markers+arrows+nodes+'</svg>';
}
function setText(id,value){if($(id))$(id).textContent=value}
function sync(){
 const d=E.details(cfg,soc,mode);
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 setText('mode-title',modes[mode].title);setText('mode-desc',modes[mode].desc);
 setText('soc',fmt(soc*100,1)+'%');setText('stored',fmt(d.energy)+' kWhₜₕ');
 setText('remaining',fmt(d.dischargeHours,2)+' h');setText('elapsed',fmt(elapsed,2)+' h');
 setText('rate',fmt(d.rate,0)+' kWₜₕ');setText('state-note',d.cap<=0?'Set warm temperature above cold temperature.':mode==='charge'&&!d.active?'Fully charged · no further charging.':mode==='discharge'&&!d.active?'Storage depleted · another cooling source is needed.':mode==='standby'?'Cooling retained (ideal, no standing losses).':playing?(mode==='charge'?fmt(d.chargeHours,2)+' h to full · ':'')+'1 second = 5 simulated minutes.':'Simulation paused.');
 if($('meter')){$('meter').style.width=(soc*100)+'%';$('meter').parentElement.setAttribute('aria-valuenow',fmt(soc*100,1))}
 if($('cut')){$('cut').textContent=cut?'Exterior view':'Cutaway';$('cut').setAttribute('aria-pressed',String(cut))}
 setText('pause',playing?'Pause':'Resume');
 if($('flow-diagram'))$('flow-diagram').innerHTML=flowDiagram(d);
 for(const k of ['volume','cold','warm','load','charge'])setText(k+'-out',fmt(cfg[k],k==='cold'||k==='warm'?1:0)+(k==='volume'?' m³':k==='cold'||k==='warm'?' °C':' kWₜₕ'));
 setText('energy',fmt(d.cap)+' kWhₜₕ');setText('duration',d.cap?fmt(d.fullHours,2)+' h':'—');setText('calc-note',d.cap?'ΔT = '+fmt(cfg.warm-cfg.cold,1)+' K. Full store; no thermal losses.':'Warm temperature must exceed cold temperature.');
 if(component)component.refresh();
}
function modeSet(m){if(!modes[m])return;mode=m;sync()}
function transform(){if(model){model.object3D.rotation.y=rotation*Math.PI/180;model.object3D.scale.setScalar(baseScale*zoom)}}
function bind(){
 model=$('model');baseScale=+model.dataset.scale;rotation=+model.dataset.rotation;
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>modeSet(b.dataset.mode));
 $('cut').onclick=()=>{cut=!cut;sync()};$('pause').onclick=()=>{playing=!playing;sync()};
 $('reset-soc').onclick=()=>{soc=.5;elapsed=0;sync()};
 for(const b of document.querySelectorAll('[data-soc]'))b.onclick=()=>{soc=+b.dataset.soc;elapsed=0;sync()};
 for(const key of ['volume','cold','warm','load','charge'])if($(key))$(key).oninput=()=>{cfg[key]=+$(key).value;elapsed=0;sync()};
 for(const [id,delta] of [['left',-20],['right',20]])if($(id))$(id).onclick=()=>{rotation+=delta;transform()};
 $('plus').onclick=()=>{zoom=Math.min(1.6,zoom*1.13);transform()};$('minus').onclick=()=>{zoom=Math.max(.55,zoom/1.13);transform()};$('reset').onclick=()=>{zoom=1;rotation=+model.dataset.rotation;transform()};
 const gs=$('model-gesture-surface'),isAR=document.body.classList.contains('ar-page'),qr=$('quick-reset');
 if(gs&&window.SELLGestures){
  const control=SELLGestures.attach(gs,{enabled:()=>!isAR||tracked,rotate:d=>{rotation+=d;transform()},zoom:f=>{zoom=Math.max(.55,Math.min(1.6,zoom*f));transform()},reset:()=>$('reset').click()});
  if(qr)qr.onclick=()=>$('reset').click();
  if(isAR){const anchor=$('anchor'),availability=found=>{if(!found)control.clear();gs.setAttribute('aria-disabled',String(!found));gs.tabIndex=found?0:-1;if(qr)qr.disabled=!found};availability(false);anchor?.addEventListener('targetFound',()=>availability(true));anchor?.addEventListener('targetLost',()=>availability(false));$('stop')?.addEventListener('click',()=>availability(false))}
 }
 model.addEventListener('loaded',transform,{once:true});if(model.hasLoaded)transform();sync();
}
if(T)AFRAME.registerComponent('tes-model',{
 init(){
  component=this;this.root=new T.Group();this.el.object3D.add(this.root);this.shell=[];this.inside=[];this.layers=[];this.pipes=[];this.arrows=[];this.phase=0;
  const mat=(color,roughness=.75,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const grey=mat(0x8c8c82),frame=mat(0x676b65),base=mat(0x9b9e94),blue=mat(0x168edb,.6),warm=mat(0xef955e,.8),boundary=mat(0x52dbc9,.65),black=mat(0x233d46);
  const box=(x,y,z,w,h,dep,m,group=this.root)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,dep),m);o.position.set(x,y,z);group.add(o);return o};
  const plate=(x,y,z,w,h,dep,m,list)=>{const o=box(x,y,z,w,h,dep,m);if(list)list.push(o);return o};
  const y0=.35,H=1.5;
  // Conceptual common manifolds, one branch pair for each design zone.
  // Rear warm header is lifted for visibility. No claim of surveyed routing.
  const coldPipe=mat(0x167ab8,.5),warmPipe=mat(0xd7753d,.5);
  const arrowMat=new T.MeshBasicMaterial({color:0xffffff});
  const headGeom=new T.ConeGeometry(.125,.27,12);
  const tailGeom=new T.CylinderGeometry(.043,.043,.19,10);
  const pipe=(a,b,kind,r=.105)=>{
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
   const o=new T.Mesh(new T.CylinderGeometry(r,r,len,16),kind==='cold'?coldPipe:warmPipe);
   o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
   if(dx)o.rotation.z=Math.PI/2;if(dz)o.rotation.x=Math.PI/2;
   this.root.add(o);this.pipes.push(o);
  };
  const arrow=(a,b,kind,offset)=>{
   const group=new T.Group();
   const head=new T.Mesh(headGeom,arrowMat),tail=new T.Mesh(tailGeom,arrowMat);
   head.position.set(0,.085,0);tail.position.set(0,-.12,0);group.add(head,tail);this.root.add(group);
   this.arrows.push({group,a,b,kind,offset,dir:1});
  };
  box(0,.04,0,10.5,.08,6.65,base);
  const zones=[3.15,1.15,-1.15,-3.15],upper=y0+H+.27,upperPort=y0+H-.19,lower=y0+.23,back=-2.95,front=3.10,feed=5.0;
  // Define every route from the outside connection towards its zone.
  // Charge: cold follows that direction, warm reverses. Discharge is the opposite.
  for(const kind of ['cold','warm']){
   const y=kind==='cold'?lower:upper,z=kind==='cold'?front:back;
   let x0=feed;
   for(const x of zones){
    let a=[x0,y,z],b=[x,y,z];pipe(a,b,kind,.11);arrow(a,b,kind,[0,.155,0]);x0=x;
    if(kind==='cold'){
     a=[x,y,z];b=[x,y,2.38];pipe(a,b,kind,.09);arrow(a,b,kind,[0,.13,0]);
    }else{
     a=[x,y,z];b=[x,upperPort,z];pipe(a,b,kind,.09);arrow(a,b,kind,[0,0,-.14]);
     pipe(b,[x,upperPort,-2.38],kind,.09);
    }
   }
  }
  for(const x of [-2.15,2.15]){
   // Tank structural base, hidden exterior top/front when cutaway is active.
   plate(x,y0-.07,0,4,.14,5,frame);
   for(const z of [-2,-.7,.7,2])for(const dx of [-1.7,1.7])plate(x+dx,.20,z,.3,.25,.35,frame);
   plate(x,y0+H/2,-2.47,4,H,.10,grey,this.shell);
   plate(x,y0+H/2,2.47,4,H,.10,grey,this.shell);
   for(const dx of [-1.97,1.97])plate(x+dx,y0+H/2,0,.10,H,5,grey,this.shell);
   plate(x,y0+H+.04,0,4,.12,5,grey,this.shell);
   for(const z of [-1.25,1.25]){
    const hatch=new T.Mesh(new T.CylinderGeometry(.47,.47,.085,30),frame);hatch.position.set(x,y0+H+.12,z);this.root.add(hatch);this.shell.push(hatch);
   }
   // Reinforcing ribs along both long faces and across the ends.
   for(const z of [-2.51,2.51]){
    for(const dx of [-1.9,-.95,0,.95,1.9])plate(x+dx,y0+H/2,z,.13,H+.12,.10,frame,this.shell);
    for(const y of [y0+.07,y0+.76,y0+H])plate(x,y,z,4.06,.12,.10,frame,this.shell);
   }
   for(const dx of [-2.02,2.02]){
    for(const z of [-2.4,-1.2,0,1.2,2.4])plate(x+dx,y0+H/2,z,.10,H+.12,.13,frame,this.shell);
    for(const y of [y0+.07,y0+.76,y0+H])plate(x+dx,y,0,.10,.12,5.06,frame,this.shell);
   }
   // Two design zones per assembly. Full volume remains constant as cold replaces warm.
   // Unit-height blocks make the changing thermal boundary exact in the diagram.
   for(const dx of [-1,1]){
    const cold=plate(x+dx,y0,0,1.83,1,4.75,blue,this.inside),hot=plate(x+dx,y0,0,1.83,1,4.75,warm,this.inside);
    const line=plate(x+dx,y0,0,1.85,.032,4.77,boundary,this.inside);
    this.layers.push({cold,hot,line,y0:y0+.05,H:H-.1});
   }
   plate(x,y0+H/2,0,.10,H,4.85,black,this.inside);
  }
  this.ready=true;setText('model-status','Interactive 3D ready');this.refresh();
 },
 refresh(){
  if(!this.ready)return;
  for(const o of this.shell)o.visible=!cut;
  for(const o of this.inside)o.visible=cut;
  this.updateFlow();
  for(const {cold,hot,line,y0,H} of this.layers){
   let ch=H*soc,wh=H-ch;cold.scale.y=Math.max(.00001,ch);hot.scale.y=Math.max(.00001,wh);
   cold.position.y=y0+ch/2;hot.position.y=y0+ch+wh/2;line.position.y=y0+ch;
   cold.visible=cut&&soc>1e-5;hot.visible=cut&&soc<1-1e-5;line.visible=cut&&soc>1e-5&&soc<1-1e-5;
  }
 },
 updateFlow(){
  const d=E.details(cfg,soc,mode);
  for(const p of this.arrows){
   const dir=(mode==='charge'&&p.kind==='cold')||(mode==='discharge'&&p.kind==='warm')?1:-1;
   p.dir=dir;p.group.visible=d.active;
   const [x,y,z]=p.a,[bx,by,bz]=p.b;
   // Arrow remains inside its own segment; a short, continuous movement is easy to follow.
   const f=.25+.50*(dir===1?this.phase:1-this.phase);
   p.group.position.set(x+(bx-x)*f+p.offset[0],y+(by-y)*f+p.offset[1],z+(bz-z)*f+p.offset[2]);
   p.group.rotation.set(0,0,0);
   if(bx!==x)p.group.rotation.z=-(Math.sign(bx-x)*dir)*Math.PI/2;
   else if(bz!==z)p.group.rotation.x=Math.sign(bz-z)*dir*Math.PI/2;
   else if(Math.sign(by-y)*dir<0)p.group.rotation.x=Math.PI;
  }
 },
 tick(t,dt){
  if(!this.ready||!playing||(document.body.classList.contains('ar-page')&&!tracked))return;
  const d=E.details(cfg,soc,mode);if(!d.active&&mode!=='standby')return;
  if(d.active)this.phase=(this.phase+Math.min(dt,100)/1000*(.65+.35*Math.min(1,d.rate/100)))%1;
  const a=E.advance(cfg,soc,elapsed,mode,Math.min(dt,100)/1000/12);soc=a.soc;elapsed=a.elapsed;this.refresh();refreshTime+=dt;
  if(refreshTime>=200||(mode!=='standby'&&!E.details(cfg,soc,mode).active)){refreshTime=0;sync()}
 }
});
window.TES={setMode:modeSet,setTracking:v=>{tracked=!!v},getState:()=>({mode,cut,playing,soc,rotation,zoom,elapsed,cfg,details:E.details(cfg,soc,mode)})};
document.addEventListener('DOMContentLoaded',bind);
})();
