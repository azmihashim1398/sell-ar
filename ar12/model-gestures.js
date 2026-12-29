/* SELL–AR: pointer gestures shared by model viewers. No render loop or extra library. */
(function(root){
 'use strict';
 function attach(surface,opts){
  const pointers=new Map();
  const active=()=>!opts.enabled||opts.enabled();
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  let last=null;
  const sample=(e)=>({x:e.clientX,y:e.clientY});
  function clear(){pointers.clear();last=null;surface.classList.remove('is-dragging')}
  function measure(){
   const p=[...pointers.values()];
   return p.length===1?{n:1,x:p[0].x,y:p[0].y}:p.length===2?{n:2,d:distance(...p)}:null;
  }
  function rebase(){last=measure();surface.classList.toggle('is-dragging',pointers.size>0)}
  surface.addEventListener('pointerdown',e=>{
   if(!active()||opts.ignore?.(e)||(e.pointerType==='mouse'&&e.button!==0)||pointers.size>=2)return;
   e.preventDefault();
   if(e.pointerType==='mouse')surface.focus({preventScroll:true});
   pointers.set(e.pointerId,sample(e));rebase();
   try{surface.setPointerCapture(e.pointerId)}catch(_){}
  });
  surface.addEventListener('pointermove',e=>{
   if(!pointers.has(e.pointerId))return;
   if(!active()){clear();return}
   e.preventDefault();
   pointers.set(e.pointerId,sample(e));
   const now=measure();
   if(last&&now&&now.n===last.n){
    if(now.n===1)opts.rotate((now.x-last.x)*0.55,now.y-last.y);
    else if(last.d>4&&now.d>4)opts.zoom(now.d/last.d);
   }
   last=now;
  });
  function end(e){if(pointers.delete(e.pointerId))rebase()}
  for(const name of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(name,end);
  surface.addEventListener('wheel',e=>{
   if(!active()||opts.ignore?.(e)||!e.deltaY)return;
   e.preventDefault();
   const unit=e.deltaMode===1?16:e.deltaMode===2?surface.clientHeight:1;
   opts.zoom(Math.exp(Math.max(-1,Math.min(1,-e.deltaY*unit*.002))));
  },{passive:false});
  surface.addEventListener('keydown',e=>{
   if(!active()||opts.ignore?.(e)||e.altKey||e.ctrlKey||e.metaKey)return;
   const actions={'ArrowLeft':()=>(opts.keyRotate||opts.rotate)(-18),'ArrowRight':()=>(opts.keyRotate||opts.rotate)(18),'+':()=>opts.zoom(1.12),'=':()=>opts.zoom(1.12),'-':()=>opts.zoom(1/1.12),'0':()=>opts.reset(),'Home':()=>opts.reset()};
   if(actions[e.key]){e.preventDefault();actions[e.key]()}
  });
  root.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  return {clear};
 }
 root.SELLGestures={attach};
})(window);
