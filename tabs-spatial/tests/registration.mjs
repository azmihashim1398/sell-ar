import assert from 'node:assert/strict';
import {fit,MARKS,loops,ROOM} from '../geometry.js';
import {transform,mul,lookAt,perspective} from '../math.js';
function world(x,d,theta,offset){return [offset[0]+Math.cos(theta)*x-Math.sin(theta)*d,offset[1],offset[2]-Math.sin(theta)*x-Math.cos(theta)*d]}
for(let theta of [0,.31,Math.PI/2,Math.PI,-2.1]){let origin=[4,-1.45,7],ps=MARKS.map(([x,d])=>world(x,d,theta,origin)),r=fit(ps);assert.ok(r.valid);assert.ok(r.cError<1e-8);assert.ok(r.abError<1e-8);assert.ok(r.origin.every((x,i)=>Math.abs(x-origin[i])<1e-8));let model=transform(...r.origin,1,r.yaw);for(let i=0;i<3;i++){let [x,d]=MARKS[i],actual=[model[0]*x-model[8]*d+model[12],model[13],model[2]*x-model[10]*d+model[14]];assert.ok(actual.every((x,j)=>Math.abs(x-ps[i][j])<.00001));}}
let good=MARKS.map(([x,d])=>world(x,d,0,[0,0,0]));
assert.equal(fit([good[0],good[1],[1,0,6]]).valid,false,'reflected C');
assert.equal(fit([good[0],[5,0,-1],good[2]]).valid,false,'wrong baseline');
assert.equal(fit([good[0],good[1],[1,.4,-8]]).valid,false,'different elevation');
assert.equal(fit([good[0],good[0],good[2]]).valid,false,'coincident A and B');
assert.equal(fit([good[0],good[1],good[2]]).valid,true);
assert.equal(loops.length,3);for(let r of loops){assert.ok(r.length>100);assert.ok(r.verts.every(([x,d])=>x>=0&&x<=ROOM.width&&d>=0&&d<=ROOM.depth))}
assert.ok([...mul(perspective(1.5),lookAt([5,8,12],[3.4,1.8,-4.5]))].every(Number.isFinite));
console.log('PASS: rotated registration, origin and transform, reflected C, wrong baseline, uneven floor, duplicate A/B, room circuit bounds, camera matrix.');
