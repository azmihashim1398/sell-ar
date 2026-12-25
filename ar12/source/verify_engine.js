const assert=require('node:assert/strict'),E=require('../engine.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
near(E.calculate({beam:1000,angle:0,diffuse:0,temp:25,efficiency:100,lux:10000}).dc,8.9);
near(E.calculate({beam:1000,angle:60,diffuse:0,temp:25,efficiency:100}).dc,4.45);
near(E.calculate({beam:1000,angle:0,diffuse:0,temp:50}).dc,8.01);
near(E.calculate({lux:30000}).transmitted,4200);near(E.calculate(E.presets.night).ac,0);
let n=0;for(const beam of [0,200,800,1000])for(const angle of [0,15,30,45,60,75,90])for(const diffuse of [0,100,300])for(const temp of [15,25,45,75])for(const eff of [85,96,100])for(const lux of [0,1000,80000]){const r=E.calculate({beam,angle,diffuse,temp,efficiency:eff,lux});assert.ok(r.dc>=0&&r.ac>=0&&r.ac<=r.dc+1e-9);near(r.poa,r.direct+r.diffuse);near(r.transmitted,lux*.14);n++}
console.log(n,'parameter combinations passed; STC, 60° incidence, temperature, VLT and night cases passed');console.log('Default:',E.calculate());
