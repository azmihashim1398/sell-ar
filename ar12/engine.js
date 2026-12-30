/* AR12 educational model, not a measured or certified glazing performance model. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PVEngine=api})(typeof self!=='undefined'?self:this,function(){
'use strict';
const design={peak:8.9,modules:24,area:51,vlt:.14,roof:167.6,printed:4.5};
const towers={ne:{name:'Northeast tower',bearing:45,peak:4.45,modules:12,area:25.5},west:{name:'West tower',bearing:270,peak:4.45,modules:12,area:25.5}};
const defaults={beam:800,bearing:90,elevation:35,diffuse:100,temp:40,lux:30000,efficiency:96,vlt:14,shgc:40};
const presets={sun:{...defaults},oblique:{...defaults,bearing:270},cloud:{...defaults,beam:0,diffuse:180,temp:29,lux:10000},night:{...defaults,beam:0,diffuse:0,temp:25,lux:0,elevation:0}};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),gamma=-.004,rad=Math.PI/180;
function calculate(input={},selected='ne'){
 const c={...defaults,...input},t=towers[selected]||towers.ne,delta=(c.bearing-t.bearing)*rad,elev=clamp(c.elevation,0,90)*rad;
 const cosI=clamp(Math.cos(elev)*Math.cos(delta),-1,1),incidence=Math.acos(cosI)/rad;
 const direct=Math.max(0,c.beam)*Math.max(0,cosI),diffuse=Math.max(0,c.diffuse),poa=direct+diffuse;
 const temperatureFactor=Math.max(0,1+gamma*(c.temp-25)),dc=t.peak*poa/1000*temperatureFactor,ac=dc*clamp(c.efficiency,0,100)/100;
 const transmitted=Math.max(0,c.lux)*design.vlt;
 // Idealized cell/gap model only: opaque identical cells, perfectly transparent gaps.
 // Normalized to the 14% reference; real VLT and PV capacity are not uniquely linked.
 const vlt=clamp(c.vlt,0,100)/100,shgc=clamp(c.shgc,0,100)/100;
 const trialPeak=t.peak*(1-vlt)/(1-design.vlt),trialAC=trialPeak*poa/1000*temperatureFactor*clamp(c.efficiency,0,100)/100;
 return {direct,diffuse,poa,incidence,temperatureFactor,dc,ac,transmitted,perModule:dc*1000/t.modules,trialPeak,trialAC,trialLux:Math.max(0,c.lux)*vlt,trialHeat:poa*t.area*shgc/1000};
}
return {design,towers,defaults,presets,calculate,gamma};
});
