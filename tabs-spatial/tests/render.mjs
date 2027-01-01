import assert from 'node:assert/strict';
import {renderer} from '../render.js';
import {transform} from '../math.js';
let constants=new Map(),draws=0,vertices=0,id=0;
const gl=new Proxy({}, {get(_,k){if(typeof k!=='string')return;if(k===k.toUpperCase()){if(!constants.has(k))constants.set(k,constants.size+1);return constants.get(k)}if(k.startsWith('create'))return ()=>({id:++id});if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='bufferData')return (_,a)=>assert.ok(a.length%6===0&&a.every(Number.isFinite));if(k==='drawArrays')return (_,first,n)=>{draws++;vertices+=n;assert.ok(n>0)};return ()=>{};}});
let r=renderer(gl);r.setup(null,[0,0,0,0]);r.room(transform(0,0,0),transform(0,0,0),3.595,-1,true,1);assert.equal(draws,5);r.room(transform(0,0,0),transform(0,0,0),3.595,1,false,1,true);assert.equal(draws,11);r.target(transform(0,0,0),[0,0,0]);r.mark(transform(0,0,0),[1,0,0]);assert.equal(draws,13);console.log('PASS: finite vertex buffers, selected/all circuit batches, arrows, reticle, reference ring; '+vertices+' vertices submitted in mock renderer.');
let before=draws;r.room(transform(0,0,0),transform(0,0,0),3.595,-1,true,2,false,.7);assert.equal(draws-before,9);
console.log('PASS: translucent depth prepass, colour pass and arrow draw.');
