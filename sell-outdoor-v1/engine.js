/* Illustrative solar geometry and one-day PV model, not measured weather/energy data. */
(function(root,factory){const e=factory();if(typeof module!=='undefined'&&module.exports)module.exports=e;else root.SolarEngine=e})(typeof self!=='undefined'?self:this,function(){
'use strict';
const arrays=[{id:'roof',label:'PV canopy',peak:167.6,modules:453,area:950,tilt:8,color:'#087b82'},{id:'printed',label:'Printed PV façade',peak:4.5,modules:18,area:45,tilt:90,color:'#c88719'},{id:'verticalNE',label:'Vertical BIPV 1 · Northeast',peak:4.45,modules:12,tilt:90,color:'#427bd4',vlt:14},{id:'verticalW',label:'Vertical BIPV 2 · West',peak:4.45,modules:12,tilt:90,color:'#8b4bb3',vlt:14}];
const defaults={day:80,cloud:0,ambient:30,roofAz:180,printedAz:90,verticalNEAz:45,verticalWAz:270,roofTilt:8,eff:96,albedo:20,noct:45};
const site={lat:3.250842,lon:101.728031,tz:8}; // actual map pin supplied by UniKL user; nominal orientations; NE tower 45° pending field verification
const rad=Math.PI/180,deg=180/Math.PI,dt=1/12,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function sun(day,hour,location=site){
 const gamma=2*Math.PI/365*(day-1+(hour-12)/24);
 const eq=229.18*(.000075+.001868*Math.cos(gamma)-.032077*Math.sin(gamma)-.014615*Math.cos(2*gamma)-.040849*Math.sin(2*gamma));
 const dec=.006918-.399912*Math.cos(gamma)+.070257*Math.sin(gamma)-.006758*Math.cos(2*gamma)+.000907*Math.sin(2*gamma)-.002697*Math.cos(3*gamma)+.00148*Math.sin(3*gamma);
 const h=(hour*60+eq+4*location.lon-60*location.tz)/4-180,ha=h*rad,lat=location.lat*rad;
 // east, north, up component of unit vector pointing to sun
 const east=-Math.cos(dec)*Math.sin(ha),north=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(ha),up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha);
 return {east,north,up,elevation:Math.asin(clamp(up,-1,1))*deg,azimuth:(Math.atan2(east,north)*deg+360)%360};
}
function weather(s,c){if(s.up<=0)return {dni:0,dhi:0,ghi:0};const f=clamp(c.cloud/100,0,1),u=s.up;
 // Synthetic cloud scenario, not a measured irradiance model or forecast.
 const dni=900*Math.exp(-.13*(1/u-1))*(1-f)**1.5;
 const dhi=(105*(1-f)+170*f)*Math.sqrt(u)*(1-.35*f);
 return {dni,dhi,ghi:dni*u+dhi};
}
function plane(s,w,a,tilt,az,c){
 const t=tilt*rad,z=az*rad,cosI=s.east*Math.sin(t)*Math.sin(z)+s.north*Math.sin(t)*Math.cos(z)+s.up*Math.cos(t);
 const direct=w.dni*Math.max(0,cosI),diffuse=w.dhi*(1+Math.cos(t))/2,reflected=w.ghi*clamp(c.albedo/100,0,1)*(1-Math.cos(t))/2,poa=direct+diffuse+reflected;
 const cell=c.ambient+(c.noct-20)*poa/800,tf=Math.max(0,1-.004*(cell-25)),dc=a.peak*poa/1000*tf,ac=dc*clamp(c.eff/100,0,1);
 return {incidence:Math.acos(clamp(cosI,-1,1))*deg,direct,diffuse,reflected,poa,cell,dc,ac,normalized:ac/a.peak};
}
function evaluate(input,hour){const c={...defaults,...input},s=sun(c.day,hour),w=weather(s,c);
 const data=Object.fromEntries(arrays.map(a=>[a.id,plane(s,w,a,a.id==='roof'?c.roofTilt:a.tilt,c[a.id+'Az'],c)]));const dc=arrays.reduce((v,a)=>v+data[a.id].dc,0),ac=arrays.reduce((v,a)=>v+data[a.id].ac,0);
 return {hour,sun:s,weather:w,data,dc,ac};
}
function simulate(input={}){const c={...defaults,...input},rows=[],totals={};arrays.forEach(a=>totals[a.id]={dc:0,ac:0,poa:0,peakAC:0});
 for(let i=0;i<288;i++){const row=evaluate(c,(i+.5)*dt);rows.push(row);for(const a of arrays){const o=totals[a.id],r=row.data[a.id];o.dc+=r.dc*dt;o.ac+=r.ac*dt;o.poa+=r.poa*dt/1000;o.peakAC=Math.max(o.peakAC,r.ac)}}
 let ac=0,dc=0;for(const a of arrays){const o=totals[a.id];o.yield=o.ac/a.peak;ac+=o.ac;dc+=o.dc}
 return {config:c,rows,totals,ac,dc};
}
return {arrays,defaults,site,dt,sun,weather,plane,evaluate,simulate};
});
