// Reused design-based circuit geometry from SELL-AR Indoor TABS X-ray V2.
export const ROOM={width:6.8,depth:9,height:3.595,spacing:.15,slab:.15,supply:14,return:19};
export const MARKS=[[1,1],[5.8,1],[1,8]];
export function rounded(v,r){let out=[v[0]];for(let i=1;i<v.length-1;i++){let a=v[i-1],b=v[i],c=v[i+1],l1=Math.hypot(a[0]-b[0],a[1]-b[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]);if(!l1||!l2)continue;let t=Math.min(r,l1*.48,l2*.48),p=b.map((x,k)=>x+(a[k]-x)*t/l1),q=b.map((x,k)=>x+(c[k]-x)*t/l2);out.push(p);for(let j=1;j<=5;j++){let f=j/5;out.push(p.map((x,k)=>(1-f)**2*x+2*f*(1-f)*b[k]+f*f*q[k]));}}out.push(v.at(-1));return out;}
export function makeRoute(verts){let distances=[0];for(let i=1;i<verts.length;i++)distances.push(distances.at(-1)+Math.hypot(verts[i][0]-verts[i-1][0],verts[i][1]-verts[i-1][1]));return {verts,distances,length:distances.at(-1)};}
export function routePoint(r,d){d=Math.max(0,Math.min(r.length,d));let i=1;while(i<r.distances.length-1&&r.distances[i]<d)i++;let a=r.verts[i-1],b=r.verts[i],f=(d-r.distances[i-1])/(r.distances[i]-r.distances[i-1]||1);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];}
export const loops=Array.from({length:3},(_,k)=>{let x0=.34+k*2.06,y0=.69,y1=8.48,N=14,v=[[6.33,.20+k*.10],[x0,.20+k*.10],[x0,y0]];for(let i=0;i<N;i++){let x=x0+i*ROOM.spacing,down=i%2===0;v.push([x,down?y1:y0]);if(i<N-1)v.push([x+ROOM.spacing,down?y1:y0]);}v.push([x0+(N-1)*ROOM.spacing,.50+k*.07],[6.33,.50+k*.07]);return makeRoute(rounded(v,.07));});
export function color(f){const stops=[[.07,.70,1],[.15,.89,.85],[.93,.83,.33],[1,.62,.23]];let x=Math.max(0,Math.min(1,f))*3,i=Math.min(2,Math.floor(x)),u=x-i;return stops[i].map((v,k)=>v+(stops[i+1][k]-v)*u)}
// x positive towards right/west as viewed into room from entrance, depth along negative z.
// Rigid registration (no scale); C is an independent check, including handedness.
export function fit(points){if(points.length!==3)return {valid:false,reason:'Capture all three marks.'};
 const [a,b,c]=points,dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz),expected=MARKS[1][0]-MARKS[0][0],depth=MARKS[2][1]-MARKS[0][1],heightSpread=Math.max(...points.map(p=>p[1]))-Math.min(...points.map(p=>p[1]));
 if(length<.5)return {valid:false,reason:'A and B are too close.'};let yaw=Math.atan2(-dz,dx),co=Math.cos(yaw),si=Math.sin(yaw);
 let predicted=[a[0]-si*depth,a[2]-co*depth],cError=Math.hypot(c[0]-predicted[0],c[2]-predicted[1]),abError=Math.abs(length-expected),floor=points.reduce((s,p)=>s+p[1],0)/3;
 let origin=[a[0]-co*MARKS[0][0]+si*MARKS[0][1],floor,a[2]+si*MARKS[0][0]+co*MARKS[0][1]];
 let valid=abError<=.30&&cError<=.40&&heightSpread<=.18;
 return {valid,origin,yaw,length,abError,cError,heightSpread,reason:valid?'Reference check passed.':'Reference mismatch. Check point order, room measurements and floor hits, then recalibrate.'};
}
