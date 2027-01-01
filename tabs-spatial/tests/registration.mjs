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

// v0.2: all-point fit must improve squared error versus the first two points,
// preserve a rigid transform and reject mirrored/invalid measurements.
const noisy=MARKS.map(([x,d])=>world(x,d,.4,[3,-1,2]));
noisy[0][0]+=.05;noisy[1][2]+=.06;noisy[2][0]+=.22;noisy[2][2]-=.11;
let fitted=fit(noisy);assert.ok(fitted.valid);assert.ok(fitted.rms>0);
const oldYaw=Math.atan2(-(noisy[1][2]-noisy[0][2]),noisy[1][0]-noisy[0][0]);
const [ax,ad]=MARKS[0],oldOrigin=[noisy[0][0]-Math.cos(oldYaw)*ax+Math.sin(oldYaw)*ad, -1,noisy[0][2]+Math.sin(oldYaw)*ax+Math.cos(oldYaw)*ad];
let oldRms=Math.sqrt(MARKS.reduce((sum,[x,d],i)=>{let p=world(x,d,oldYaw,oldOrigin);return sum+(p[0]-noisy[i][0])**2+(p[2]-noisy[i][2])**2;},0)/3);
assert.ok(fitted.rms<oldRms,'best fit improves RMS');
assert.ok(!fit([[1,0,1],[NaN,0,0],[0,0,2]]).valid);
const {adjustedPose}=await import('../geometry.js');
let base=fit(good),zero=adjustedPose(base,{west:0,south:0,up:0,yaw:0});assert.ok(zero.origin.every((x,i)=>Math.abs(x-base.origin[i])<1e-9));
let center=[ROOM.width/2,ROOM.depth/2],turned=adjustedPose(base,{west:0,south:0,up:0,yaw:5}),p1=world(...center,base.yaw,base.origin),p2=world(...center,turned.yaw,turned.origin);assert.ok(p1.every((x,i)=>Math.abs(p2[i]-x)<1e-9));
let shifted=adjustedPose(base,{west:.2,south:.1,up:.05,yaw:0});assert.ok(Math.abs(shifted.origin[0]-.2)<1e-9&&Math.abs(shifted.origin[2]+.1)<1e-9&&Math.abs(shifted.origin[1]-.05)<1e-9);
let rotatedBase=fit(MARKS.map(([x,d])=>world(x,d,Math.PI/2,[2,1,3]))),rotatedShift=adjustedPose(rotatedBase,{west:.2,south:.1,up:.05,yaw:0});assert.ok(Math.abs(rotatedShift.origin[0]-1.9)<1e-8&&Math.abs(rotatedShift.origin[2]-2.8)<1e-8);
console.log('PASS: noisy fit RMS '+oldRms.toFixed(3)+' → '+fitted.rms.toFixed(3)+' m; centre pivot; room-relative translation, rotated reference axes, invalid samples.');
