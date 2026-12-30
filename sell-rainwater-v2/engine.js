(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RainLab=api})(typeof self!=='undefined'?self:this,function(){
'use strict';
const weather={mixed:[0,12,0,35,8,0,18],wet:[24,40,8,48,0,18,29],dry:[0,0,2,0,0,0,0]};
const defaults={area:100,coefficient:.8,capacity:200,demand:150};
function simulate(input,depths=weather.mixed){
 const c={...defaults,...input};const rows=[];let s=0;
 const totals={gross:0,runoff:0,overflow:0,demand:0,served:0,unmet:0,end:0};
 depths.forEach((depth,day)=>{
  const row={day:day+1,depth,opening:s,gross:0,runoff:0,overflow:0,demand:0,served:0,unmet:0,hours:[]};
  for(let h=0;h<24;h++){
   const gross=(h===10||h===11)?depth*c.area/2:0,runoff=gross*c.coefficient;
   const overflow=Math.max(0,s+runoff-c.capacity);s=Math.min(c.capacity,s+runoff);
   const demand=([7,13,17,20].includes(h))?c.demand/4:0;
   const served=Math.min(s,demand);s-=served;
   const vals={gross,runoff,overflow,demand,served,unmet:demand-served};
   Object.keys(vals).forEach(k=>row[k]+=vals[k]);row.hours.push({h,...vals,storage:s});
  }
  row.end=s;rows.push(row);Object.keys(totals).filter(k=>k!=='end').forEach(k=>totals[k]+=row[k]);
 });
 totals.end=s;totals.offset=totals.demand?100*totals.served/totals.demand:0;totals.balance=totals.runoff-totals.overflow-totals.served-s;
 return {config:c,rows,totals};
}
return {weather,defaults,simulate};
});
