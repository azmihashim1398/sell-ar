(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SellEnergy=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const spec={pvDC:180.972,pvAC:150,pvEff:.978,capacity:384,modules:80,clusters:4,si:12,siRated:6,discharge:72,charge:60,etaCharge:.95,etaDischarge:.95,minSOC:20,maxSOC:90,dt:.25};
const scenarios={
 direct:{title:'Solar + grid',desc:'PV supplies part of the building demand; the battery is held in standby and the grid supplies the balance.',pv:55,load:95,soc:60,grid:true,export:false,policy:'standby',target:40},
 charge:{title:'Surplus solar charging',desc:'PV meets building demand first. Surplus AC power charges the battery; unused surplus is curtailed when export is disabled.',pv:135,load:65,soc:50,grid:true,export:false,policy:'self',target:40},
 night:{title:'Night-time discharge',desc:'Without PV, the battery supplies the building until its reserve is reached. Grid supplies the balance.',pv:0,load:55,soc:70,grid:true,export:false,policy:'self',target:40},
 peak:{title:'Peak shaving',desc:'The battery attempts to limit grid import to the selected target; the grid supplies any demand that exceeds battery capability.',pv:35,load:130,soc:70,grid:true,export:false,policy:'peak',target:45},
 island:{title:'Grid interruption',desc:'Conceptual established island: grid disconnected, PV and battery support selected loads. Any deficit is explicitly shown as unmet demand.',pv:25,load:110,soc:65,grid:false,export:false,policy:'self',target:40},
 export:{title:'Surplus export',desc:'Hypothetical permission to export: solar serves loads and charges the battery first, then exports excess. Not a representation of SELL’s approved interconnection.',pv:145,load:45,soc:85,grid:true,export:true,policy:'self',target:40}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function dispatch(x,dt=spec.dt){
 if(!(dt>0))throw new Error('Positive time interval required');
 const S=spec, pv=clamp(x.pv,0,S.pvAC),load=clamp(x.load,0,250),soc=clamp(x.soc,0,100),gridOn=!!x.grid,exportOn=gridOn&&!!x.export;
 const E=S.capacity*soc/100, delta=pv-load;
 let charge=0,discharge=0,importKW=0,exportKW=0,curtail=0,unmet=0;
 const maxC=Math.min(S.charge,Math.max(0,(S.capacity*S.maxSOC/100-E)/(dt*S.etaCharge)));
 const maxD=Math.min(S.discharge,Math.max(0,(E-S.capacity*S.minSOC/100)*S.etaDischarge/dt));
 if(delta>=0){
   if(x.policy!=='standby')charge=Math.min(delta,maxC);
   const surplus=Math.max(0,delta-charge);
   if(exportOn)exportKW=surplus;else curtail=surplus;
 }else{
   const deficit=-delta;
   if(x.policy!=='standby'){
    const desired=x.policy==='peak'&&gridOn?Math.max(0,deficit-clamp(x.target,0,250)):deficit;
    discharge=Math.min(desired,maxD);
   }
   const remaining=Math.max(0,deficit-discharge);
   if(gridOn)importKW=remaining;else unmet=remaining;
 }
 const usedPV=pv-curtail,served=load-unmet,chargeDC=charge*S.etaCharge,dischargeDC=discharge/S.etaDischarge;
 const batteryLoss=(charge-chargeDC)+(dischargeDC-discharge);
 const deltaKWh=(chargeDC-dischargeDC)*dt,nextSOC=clamp((E+deltaKWh)/S.capacity*100,0,100);
 return {pv,load,soc,gridOn,exportOn,usedPV,served,charge,discharge,importKW,exportKW,curtail,unmet,chargeDC,dischargeDC,batteryLoss,deltaKWh,nextSOC,solarDirect:Math.min(pv,served),pvDc:usedPV/S.pvEff,pvLoss:usedPV/S.pvEff-usedPV,balance:usedPV+importKW+discharge-served-charge-exportKW,dt};
}
const energyKeys=['usedPV','pv','served','load','importKW','exportKW','charge','discharge','chargeDC','dischargeDC','curtail','unmet','batteryLoss','pvLoss','solarDirect'];
function emptyTotals(){return Object.fromEntries([['elapsed',0],...energyKeys.map(k=>[k,0])])}
function step(x,totals,dt=spec.dt){const d=dispatch(x,dt),next={...totals,elapsed:totals.elapsed+dt};for(const k of energyKeys)next[k]+=d[k]*dt;return {state:{...x,soc:d.nextSOC},totals:next,interval:d};}
return {spec,scenarios,dispatch,step,emptyTotals};
});
