const E=require('../engine.js'),assert=require('node:assert/strict');
for(const weather of [0,25,65,100])for(const electric of [10,45,150])for(const cooling of [0,65,150])for(const grid of [true,false])for(const battery of [20,90])for(const thermal of [0,100]){
 const {rows,totals}=E.simulate({weather,electric,cooling,grid,battery,thermal});
 for(const r of rows){
  assert(Math.abs(r.pv+r.bat+r.grid-r.elecServed)<1e-7);
  assert(Math.abs(r.elecServed-r.baseServed-r.chillerElectric)<1e-7);
  assert(Math.abs(r.coolServed-r.tesOut-r.chillerDirect)<1e-7);
  assert(Math.abs(r.pvAvail-r.pv-r.curtailed)<1e-7);
  assert(Math.abs(r.chillerElectric*E.C.cop-r.chillerDirect-r.tesIn)<1e-7);
  assert(r.b>=E.C.batt*E.C.batMin-1e-7&&r.b<=E.C.batt*E.C.batMax+1e-7);
  assert(r.t>=-1e-7&&r.t<=E.C.tes+1e-7);
  assert(r.b>=r.b0-E.C.batLimit/E.C.batEff*E.C.step-1e-7);
  assert(Math.abs(r.b-r.b0-(r.bat<0?-r.bat*E.C.batEff:-r.bat/E.C.batEff)*E.C.step)<1e-7);
  assert(Math.abs(r.t-r.t0-(r.tesIn*E.C.tesEff-r.tesOut/E.C.tesEff)*E.C.step)<1e-7);
  assert(r.tesIn<1e-7||r.tesOut<1e-7);
  assert(r.grid>=0&&r.curtailed>=0&&r.elecUnmet>=0&&r.coolUnmet>=0);
  if(!grid)assert.equal(r.grid,0);
 }
 assert(Math.abs(totals.electricalResidual)<1e-6);
}
console.log('288 parameter combinations × 288 five-minute intervals: balances, limits and storage states passed.');
