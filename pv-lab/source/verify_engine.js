const assert=require('node:assert/strict'),E=require('../engine.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,[a,b]);
near(E.arrays.reduce((s,a)=>s+a.peak,0),181);
near(E.arrays.reduce((s,a)=>s+a.modules,0),495);
const s={east:1,north:0,up:0},w={dni:1000,dhi:0,ghi:0},a=E.arrays[1],c={...E.defaults,ambient:25,noct:20,eff:100};
near(E.plane(s,w,a,90,90,c).dc,4.5);near(E.plane(s,w,a,90,270,c).dc,0);
const diff=E.plane({east:0,north:0,up:1},{dni:0,dhi:200,ghi:200},a,90,90,{...c,albedo:20});near(diff.poa,120);
let n=0;for(const day of [1,80,172,266,355])for(const cloud of [0,50,100])for(const roofTilt of [0,8,25])for(const az of [0,90,180,270])for(const ambient of [20,40]){
 const p=E.simulate({day,cloud,roofTilt,roofAz:az,printedAz:az,verticalAz:(az+180)%360,ambient});
 let ac=0;
 for(const row of p.rows){near(row.ac,Object.values(row.data).reduce((a,x)=>a+x.ac,0));near(row.dc,Object.values(row.data).reduce((a,x)=>a+x.dc,0));assert.ok(row.ac>=0&&row.ac<=row.dc+1e-8);if(row.sun.up<=0)near(row.ac,0);for(const a of E.arrays){const v=row.data[a.id];near(v.poa,v.direct+v.diffuse+v.reflected);assert.ok(v.poa>=0&&v.ac>=0)}ac+=row.ac*E.dt}
 near(ac,p.ac);for(const a of E.arrays)near(p.totals[a.id].yield,p.totals[a.id].ac/a.peak);n++;
}
const p=E.simulate();console.log(n,'daily scenarios × 288 intervals passed; east/west incidence, diffuse, nameplate sums, night and energy sums passed');console.log(JSON.stringify({daily:p.ac,totals:p.totals,at13:p.rows[156]},null,2));
