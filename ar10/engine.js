/* Single-event, 24-hour non-potable water balance; values in litres, time in hours. No live data. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RainEngine=api})(typeof self!=='undefined'?self:this,function(){'use strict';
 const dt=1/12, defaults={area:600,intensity:15,duration:2,coefficient:.8,flush:.5,capacity:10000,initial:20,demand:4000};
 const presets={shower:{...defaults},storm:{...defaults,intensity:55,duration:2,initial:70},dry:{...defaults,intensity:0,duration:0,initial:35},empty:{...defaults,intensity:7,duration:1,initial:0,demand:6500}};
 function simulate(input={}){
  const c={...defaults,...input},cap=Math.max(0,c.capacity),initial=Math.max(0,Math.min(cap,cap*c.initial/100)),C=Math.max(0,Math.min(1,c.coefficient)),D=Math.max(0,c.demand),start=8;
  let storage=initial,remainingFlush=Math.max(0,c.flush*c.area);
  const rows=[],totals={rain:0,runoff:0,loss:0,flush:0,inflow:0,overflow:0,served:0,demand:0,unmet:0,initial};
  for(let i=0;i<288;i++){
   const hour=i*dt, overlap=Math.max(0,Math.min(hour+dt,start+Math.max(0,c.duration))-Math.max(hour,start));
   const rain=Math.max(0,c.intensity)*Math.max(0,c.area)*overlap,runoff=rain*C,loss=rain-runoff,flush=Math.min(remainingFlush,runoff);remainingFlush=Math.max(0,remainingFlush-flush);
   const inflow=runoff-flush,opening=storage,overflow=Math.max(0,opening+inflow-cap);
   const demand=D/288,served=Math.min(demand,opening+inflow-overflow),unmet=demand-served;
   storage=Math.max(0,Math.min(cap,opening+inflow-overflow-served));
   const row={hour,raining:overlap>1e-9&&rain>0,rain,runoff,loss,flush,inflow,overflow,served,demand,unmet,opening,storage,fill:cap?100*storage/cap:0};
   rows.push(row);for(const k of Object.keys(totals))if(k!=='initial')totals[k]+=row[k];
  }
  totals.final=storage;totals.offset=totals.demand?100*totals.served/totals.demand:0;totals.balance=initial+totals.inflow-totals.overflow-totals.served-storage;
  return {config:c,rows,totals};
 }
 return {dt,defaults,presets,simulate};
});
