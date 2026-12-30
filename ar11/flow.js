/* AR11 schematic, separate from the architectural model. Values are simulated. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SellFlow=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const colors={solar:'#d19522',battery:'#087b6d',grid:'#9164b9',ac:'#18867a',cool:'#168ac7',off:'#c5d4d4'};
const fmt=v=>Math.abs(v).toFixed(1).replace(/\.0$/,'');
const node=(x,y,w,h,title,value,sub,color)=>`<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#fff" stroke="${color}" stroke-width="1.7"/><text x="${x+w/2}" y="${y+19}" font-weight="700" font-size="12.5" fill="#173447">${title}</text><text x="${x+w/2}" y="${y+37}" font-weight="750" font-size="14" fill="${color}">${value}</text>${sub?`<text x="${x+w/2}" y="${y+51}" font-size="10.5" fill="#526c73">${sub}</text>`:''}</g>`;
function draw(r,prefix='f'){
 const edges=[
  ['solar',r.pv,[[86,71],[86,88],[189,88],[189,110]]],
  ['grid',r.grid,[[334,71],[334,88],[231,88],[231,110]]],
  ['battery',r.bat,[[151,134],[70,134],[70,185]],r.bat>0],
  ['ac',r.baseServed,[[269,134],[350,134],[350,185]]],
  ['ac',r.chillerElectric,[[210,158],[210,262]]],
  ['cool',r.tesIn,[[149,296],[70,296],[70,365]]],
  ['cool',r.chillerDirect,[[271,296],[350,296],[350,365]]],
  ['cool',r.tesOut,[[132,399],[288,399]]],
 ];
 const markers=Object.entries(colors).filter(([k])=>k!=='off').map(([k,c])=>`<marker id="${prefix}-${k}" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="${c}"/></marker>`).join('');
 let paths='';
 for(const [key,value,pts,rev] of edges){const on=Math.abs(value)>.01,points=rev?[...pts].reverse():pts,ds=points.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' '),c=on?colors[key]:colors.off;
 paths+=`<path d="${ds}" fill="none" stroke="${c}" stroke-width="${on?3.1:1.8}" stroke-linecap="round" stroke-linejoin="round" ${on?`marker-end="url(#${prefix}-${key})"`:''}/>`;
 if(on)paths+=`<path d="${ds}" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" class="flow-pulse"/>`;
 }
 const bat=r.bat> .01?'Discharge':r.bat<-.01?'Charge':'Idle',tes=r.tesOut>.01?'Discharge':r.tesIn>.01?'Charge':'Idle';
 const electrical=r.pv+r.grid+Math.max(0,r.bat);
 const nodes=[
 node(18,10,136,61,'Solar PV',fmt(r.pv)+' kW','Available '+fmt(r.pvAvail)+' kW',colors.solar),
 node(266,10,136,61,'Utility grid',fmt(r.grid)+' kW',r.gridConnected?'Connected':'Disconnected',colors.grid),
 node(151,110,118,48,'Shared AC bus',fmt(electrical)+' kW','',colors.ac),
 node(8,185,124,62,'Battery',fmt(r.bat)+' kW',bat+' · '+fmt(r.batSOC)+'% SOC',colors.battery),
 node(288,185,124,62,'Electrical loads',fmt(r.baseServed)+' kW','Demand '+fmt(r.base)+' kW',colors.ac),
 node(149,262,122,67,'Chiller',fmt(r.chillerElectric)+' kW AC',fmt(r.chillerDirect+r.tesIn)+' kWₜₕ output',colors.ac),
 node(8,365,124,67,'Thermal storage',fmt(r.tesOut||r.tesIn)+' kWₜₕ',tes+' · '+fmt(r.tesSOC)+'% SOC',colors.cool),
 node(288,365,124,67,'Cooling loads',fmt(r.coolServed)+' kWₜₕ','Demand '+fmt(r.cool)+' kWₜₕ',colors.cool)
 ].join('');
 return `<svg viewBox="0 0 420 442" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Simulated electrical and cooling energy flows for the selected interval" text-anchor="middle" font-family="system-ui,sans-serif"><defs>${markers}</defs>${paths}${nodes}</svg>`;
}
return {draw,colors};
});
