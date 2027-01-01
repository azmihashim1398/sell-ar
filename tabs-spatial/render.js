import {mul,transform} from './math.js';
import {ROOM,MARKS,loops,color,routePoint} from './geometry.js';
export function renderer(gl){
const sh=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));return h};
const program=gl.createProgram();gl.attachShader(program,sh(gl.VERTEX_SHADER,`#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 color; uniform mat4 mvp; out vec3 c; void main(){gl_Position=mvp*vec4(p,1.);c=color;}`));gl.attachShader(program,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision mediump float; in vec3 c; uniform float opacity; out vec4 outColor; void main(){outColor=vec4(c*opacity,opacity);}`));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));const mvp=gl.getUniformLocation(program,'mvp'),alpha=gl.getUniformLocation(program,'opacity');
function mesh(data,dynamic=false){const vao=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);gl.bindVertexArray(null);return {vao,b,count:data.length/6}}
function push(arr,p,c){arr.push(...p,...c)}
function tube(arr,a,b,c0,c1,r=.022){let dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<1e-7)return;let ux=-dz/len,uz=dx/len;function v(p,j){let angle=j*Math.PI/3;return [p[0]+ux*r*Math.cos(angle),r*Math.sin(angle),-p[1]-uz*r*Math.cos(angle)]}for(let j=0;j<6;j++){let shade=.76+.24*Math.abs(Math.sin((j+.5)*Math.PI/3)),s0=c0.map(x=>x*shade),s1=c1.map(x=>x*shade);for(let [p,k,c] of [[a,j,s0],[b,j,s1],[b,j+1,s1],[a,j,s0],[b,j+1,s1],[a,j+1,s0]])push(arr,v(p,k),c)}}
const pipes=loops.map(route=>{let out=[];for(let i=1;i<route.verts.length;i++){let d0=route.distances[i-1],d1=route.distances[i],n=Math.max(1,Math.ceil((d1-d0)/.6));for(let j=0;j<n;j++){let a=d0+(d1-d0)*j/n,b=d0+(d1-d0)*(j+1)/n;tube(out,routePoint(route,a),routePoint(route,b),color(a/route.length),color(b/route.length))}}return mesh(out)});
let outline=[];const pts=[[0,0],[ROOM.width,0],[ROOM.width,ROOM.depth],[0,ROOM.depth],[0,0]];for(let i=1;i<pts.length;i++)tube(outline,pts[i-1],pts[i],[.32,.63,.68],[.32,.63,.68],.015);const border=mesh(outline);
function ring(r=.12,c=[.08,1,.48]){let out=[];for(let i=0;i<40;i++){let a=i*Math.PI/20,b=(i+1)*Math.PI/20;for(let [rr,d] of [[r*.72,a],[r,a],[r,b],[r*.72,a],[r,b],[r*.72,b]])push(out,[rr*Math.cos(d),.008,rr*Math.sin(d)],c)}return mesh(out)}
const reticle=ring(.14),saved=ring(.18,[.99,.82,.2]),marks=ring(.12,[.2,.85,.83]);const arrows=mesh([],true);let arrowFrame=-1,arrowCircuit=-2;
function setup(fb,clear){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.disable(gl.SCISSOR_TEST);gl.clearColor(...clear);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.colorMask(true,true,true,true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.useProgram(program);gl.uniform1f(alpha,1)}
function draw(m,vp,root,opacity=1){gl.uniform1f(alpha,opacity);gl.bindVertexArray(m.vao);gl.uniformMatrix4fv(mvp,false,mul(vp,root));gl.drawArrays(gl.TRIANGLES,0,m.count);gl.bindVertexArray(null)}
function updateArrows(time,circuit){let frame=Math.floor(time*15);if(frame===arrowFrame&&circuit===arrowCircuit)return;arrowFrame=frame;arrowCircuit=circuit;let arr=[];for(let k=0;k<loops.length;k++){if(circuit!==-1&&circuit!==k)continue;let r=loops[k],phase=(time*2.0+k*2)%5;for(let d=phase+.25;d<r.length-.25;d+=5){let a=routePoint(r,d-.11),b=routePoint(r,d+.11),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<.005)continue;let ux=dx/len,uy=dy/len,p=routePoint(r,d),tip=[p[0]+ux*.065,-.045,-p[1]-uy*.065],l=[p[0]-ux*.055-uy*.035,-.045,-p[1]+uy*.055-ux*.035],rr=[p[0]-ux*.055+uy*.035,-.045,-p[1]+uy*.055+ux*.035];for(let v of [tip,l,rr])push(arr,v,[1,1,1])}}gl.bindBuffer(gl.ARRAY_BUFFER,arrows.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.DYNAMIC_DRAW);arrows.count=arr.length/6}
function room(vp,root,height,circuit=-1,flow=true,time=0,preview=false,opacity=1){
 const ceiling=mul(root,transform(0,height+.075,0)),selected=[border,...pipes.filter((m,k)=>circuit===-1||circuit===k)];
 if(opacity<.999){
  // Nearest-surface depth pass avoids double-blending front/back tube faces.
  gl.colorMask(false,false,false,false);selected.forEach(m=>draw(m,vp,ceiling));
  gl.colorMask(true,true,true,true);gl.depthMask(false);gl.depthFunc(gl.EQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  selected.forEach(m=>draw(m,vp,ceiling,opacity));
  gl.disable(gl.BLEND);gl.depthMask(true);gl.depthFunc(gl.LESS);
 }else selected.forEach(m=>draw(m,vp,ceiling));
 if(flow){updateArrows(time,circuit);draw(arrows,vp,ceiling)}
 if(preview){draw(border,vp,root);for(let [x,d] of MARKS)draw(marks,vp,mul(root,transform(x,0,-d)))}
}
return {setup,room,target:(vp,p)=>draw(reticle,vp,transform(...p)),mark:(vp,p)=>draw(saved,vp,transform(...p))};
}
