/* AR11 deterministic teaching simulation. No live data or equipment control.
   5-minute intervals, AC-bus powers kW(e), thermal powers kW(th). */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EnergyEngine=api})(typeof self!=='undefined'?self:this,function(){
'use strict';
const C={pv:181,batt:384,tes:150,step:1/12,batMin:.20,batMax:.90,batCharge:60,batDischarge:72,batEff:.95,tesLimit:50,tesEff:.95,cop:5.8,chillerLimit:281.4,pvDerate:.80};
const defaults={weather:100,electric:45,cooling:65,battery:60,thermal:50,grid:true};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function step(cfg,now,b0,t0){
 const h=now+C.step/2,dt=C.step;
 // Simple tropical teaching profiles, NOT site weather or meter readings.
 const daylight=Math.max(0,Math.sin(Math.PI*(h-6.5)/12));
 const solar=(h>=6.5&&h<=18.5)?daylight:0;
 const occupied=h>=8&&h<18;
 const pvAvail=C.pv*C.pvDerate*solar*cfg.weather/100;
 const base=cfg.electric*(occupied?(.83+.17*Math.sin(Math.PI*(h-8)/10)):.18);
 const cool=cfg.cooling*(occupied?(.55+.45*Math.sin(Math.PI*(h-8)/10)):0.08);
 const batDmax=Math.min(C.batDischarge,Math.max(0,(b0-C.batt*C.batMin)*C.batEff/dt));
 const batCmax=Math.min(C.batCharge,Math.max(0,(C.batt*C.batMax-b0)/(C.batEff*dt)));
 const tesDmax=Math.min(C.tesLimit,Math.max(0,t0*C.tesEff/dt));
 const tesCmax=Math.min(C.tesLimit,Math.max(0,(C.tes-t0)/(C.tesEff*dt)));
 // Discharge TES only to displace chiller electricity when PV is insufficient.
 const pvCooling=Math.max(0,pvAvail-base)*C.cop;
 const tesOut=Math.min(cool,Math.max(0,cool-pvCooling),tesDmax);
 const directWish=Math.min(C.chillerLimit,Math.max(0,cool-tesOut));
 // In island mode the electrical base load has priority over the chiller.
 const supply=cfg.grid?Infinity:pvAvail+batDmax;
 const baseServed=Math.min(base,supply);
 const chillerDirect=Math.min(directWish,Math.max(0,supply-baseServed)*C.cop);
 let electricReq=baseServed+chillerDirect/C.cop;
 // Only charge TES from remaining PV; never charge and discharge simultaneously.
 const tesIn=tesOut>1e-8?0:Math.min(tesCmax,Math.max(0,C.chillerLimit-chillerDirect),Math.max(0,pvAvail-electricReq)*C.cop);
 const chillerElectric=(chillerDirect+tesIn)/C.cop;
 electricReq+=tesIn/C.cop;
 let bat=0,grid=0;
 if(pvAvail>=electricReq)bat=-Math.min(batCmax,pvAvail-electricReq);
 else{bat=Math.min(batDmax,electricReq-pvAvail);grid=cfg.grid?Math.max(0,electricReq-pvAvail-bat):0;}
 const curtailed=Math.max(0,pvAvail+bat+grid-electricReq),pv=pvAvail-curtailed;
 const b=clamp(b0+(bat<0?-bat*C.batEff:-bat/C.batEff)*dt,C.batt*C.batMin,C.batt*C.batMax);
 const t=clamp(t0+(tesIn*C.tesEff-tesOut/C.tesEff)*dt,0,C.tes);
 const coolServed=tesOut+chillerDirect;
 return {hour:now,pvAvail,pv,base,baseServed,cool,coolServed,tesOut,tesIn,chillerDirect,chillerElectric,bat,grid,curtailed,elecUnmet:Math.max(0,base-baseServed),coolUnmet:Math.max(0,cool-coolServed),elecServed:electricReq,b0,t0,b,t,batSOC:100*b/C.batt,tesSOC:100*t/C.tes,gridConnected:cfg.grid};
}
function simulate(cfg={}){
 cfg={...defaults,...cfg};let b=C.batt*clamp(cfg.battery/100,C.batMin,C.batMax),t=C.tes*clamp(cfg.thermal/100,0,1);
 const totals={pvAvail:0,pv:0,grid:0,curtailed:0,base:0,baseServed:0,cool:0,coolServed:0,elecUnmet:0,coolUnmet:0,chillerElectric:0,elecServed:0,batIn:0,batOut:0,tesIn:0,tesOut:0,bStart:b,tStart:t};
 const rows=[];for(let i=0;i<288;i++){const r=step(cfg,i*C.step,b,t);rows.push(r);b=r.b;t=r.t;for(const k of ['pvAvail','pv','grid','curtailed','base','baseServed','cool','coolServed','elecUnmet','coolUnmet','chillerElectric','elecServed','tesIn','tesOut'])totals[k]+=r[k]*C.step;totals.batIn+=Math.max(0,-r.bat)*C.step;totals.batOut+=Math.max(0,r.bat)*C.step;}
 totals.bEnd=b;totals.tEnd=t;totals.electricalResidual=totals.pv+totals.grid+totals.batOut-totals.batIn-totals.elecServed;
 return {cfg,rows,totals};
}
return {C,defaults,step,simulate};
});
