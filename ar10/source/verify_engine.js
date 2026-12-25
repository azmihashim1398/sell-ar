const assert=require('node:assert/strict'),E=require('../engine.js');
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
let n=0;
for(const area of [50,600,1000])for(const intensity of [0,15,80])for(const duration of [0,2,6])for(const coefficient of [.3,.8,1])for(const flush of [0,.5,2])for(const capacity of [1000,10000,30000])for(const initial of [0,100])for(const demand of [0,4000,10000]){
 const x=E.simulate({area,intensity,duration,coefficient,flush,capacity,initial,demand});n++;
 for(const r of x.rows){almost(r.rain,r.runoff+r.loss);almost(r.runoff,r.flush+r.inflow);almost(r.opening+r.inflow,r.overflow+r.served+r.storage);almost(r.demand,r.served+r.unmet);assert.ok(r.storage>=0&&r.storage<=capacity&&r.flush>=0&&r.overflow>=0&&r.served>=0&&r.served<=r.demand+1e-9);}
 almost(x.totals.balance,0);almost(x.totals.rain,area*intensity*duration);assert.ok(x.totals.flush<=area*flush+1e-6);
}
const test=E.simulate({area:100,intensity:10,duration:1,coefficient:.8,flush:.5,capacity:10000,initial:0,demand:0});almost(test.totals.rain,1000);almost(test.totals.inflow,750);almost(test.totals.final,750);
console.log(n+' cases × 288 intervals passed');console.log('100 m² × 10 mm × 0.8 minus 50 L first flush = 750 L');
for(const [name,cfg] of Object.entries(E.presets)){let t=E.simulate(cfg).totals;console.log(name,JSON.stringify({rain:t.rain,inflow:t.inflow,overflow:t.overflow,served:t.served,unmet:t.unmet,storage:t.final}));}
