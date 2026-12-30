/* Visual explanation of the AR11 teaching profile, not module-level energy modelling. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SellBuilding=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function state(r,cfg){
 const h=r.hour+1/24, daylight=h>=6.5&&h<=18.5;
 const angle=clamp((h-6.5)/12)*Math.PI;
 const east=daylight?Math.cos(angle):0,up=daylight?Math.sin(angle):0;
 const weather=clamp(cfg.weather/100), strength=daylight?weather:0;
 // Ideal east–zenith–west sun path. Model coordinates: +X east, -Z north.
 // The south-facing roof is tilted 8 degrees; NE is 45 degrees from north.
 // Glow illustrates relative sun exposure, not separately simulated PV output.
 const diffuse=up*(.10+.15*(1-weather));
 const exposure={roof:clamp(strength*(Math.max(0,up*Math.cos(8*Math.PI/180))+diffuse)),printed:clamp(strength*(Math.max(0,east)+diffuse)),verticalNE:clamp(strength*(Math.max(0,east/Math.sqrt(2))+diffuse)),verticalW:clamp(strength*(Math.max(0,-east)+diffuse))};
 const day=daylight?clamp(up*3):0;
 const served=r.base>1e-8?clamp(r.baseServed/r.base):0;
 const cooling=r.coolServed>.01?clamp(r.coolServed/150):0;
 const sun=daylight?(weather<.05?'Overcast / no PV':h<10?'Morning sun · east / northeast':h<15?'Midday sun · rooftop':'Afternoon sun · west'):'Night · no PV';
 return {sun,day,weather,east,up,exposure,served,cooling,windowGlow:(1-day)*served*(r.baseServed>.01?1:0),coolingShort:r.coolUnmet>.01,electricShort:r.elecUnmet>.01};
}
return {state};
});
