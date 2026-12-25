/* AR12 educational engineering model. All adjustable operating values are illustrative. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PVEngine=api})(typeof self!=='undefined'?self:this,function(){
'use strict';
const design={peak:8.9,modules:24,area:51,vlt:.14,roof:167.6,printed:4.5};
const defaults={beam:800,angle:35,diffuse:100,temp:40,lux:30000,efficiency:96};
const presets={sun:{...defaults},oblique:{...defaults,angle:75},cloud:{...defaults,beam:0,diffuse:180,temp:29,lux:10000},night:{...defaults,beam:0,diffuse:0,temp:25,lux:0}};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),gamma=-.004;
function calculate(input={}){const c={...defaults,...input};
 const direct=Math.max(0,c.beam)*Math.cos(clamp(c.angle,0,90)*Math.PI/180),diffuse=Math.max(0,c.diffuse),poa=direct+diffuse;
 const temperatureFactor=Math.max(0,1+gamma*(c.temp-25)),dc=design.peak*poa/1000*temperatureFactor,ac=dc*clamp(c.efficiency,0,100)/100;
 const transmitted=Math.max(0,c.lux)*design.vlt;
 return {direct,diffuse,poa,temperatureFactor,dc,ac,transmitted,perModule:dc*1000/design.modules};
}
return {design,defaults,presets,calculate,gamma};
});
