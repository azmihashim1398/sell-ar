/* AR08 ideal sensible-cooling example. Units: m³, °C, kW(th), kWh(th), hours. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TESEngine=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const defaults={volume:52,cold:7.5,warm:13,load:50,charge:50};
 function capacity(c){return Math.max(0,c.warm-c.cold)*c.volume*1000*4.186/3600}
 function advance(c,soc,elapsed,mode,dt){
  const cap=capacity(c),initial=clamp(soc,0,1)*cap;
  const rate=mode==='charge'?Math.max(0,c.charge):mode==='discharge'?-Math.max(0,c.load):0;
  const end=clamp(initial+rate*Math.max(0,dt),0,cap);
  const used=cap>0&&rate!==0?Math.min(dt,Math.abs(end-initial)/Math.abs(rate)):Math.max(0,dt);
  return {soc:cap?end/cap:0,elapsed:elapsed+used,energy:end,delta:end-initial};
 }
 function details(c,soc,mode){
  const cap=capacity(c),energy=cap*clamp(soc,0,1);
  const active=cap>0&&((mode==='charge'&&soc<1-1e-8&&c.charge>0)||(mode==='discharge'&&soc>1e-8&&c.load>0));
  return {cap,energy,active,chargeHours:c.charge>0?(cap-energy)/c.charge:0,dischargeHours:c.load>0?energy/c.load:0,fullHours:c.load>0?cap/c.load:0,rate:active?(mode==='charge'?c.charge:c.load):0};
 }
 return {defaults,capacity,advance,details};
});
