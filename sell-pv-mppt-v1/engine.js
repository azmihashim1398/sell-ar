(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SellMPPT=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const modules={vision:{name:'UniKL Vision Mono · 370 Wp',p:370,voc:49.61,vmp:40.89,imp:9.05,isc:9.36,voltage:1500,betaVoc:-.0037,betaP:-.0036,alphaIsc:.0007,coeffProvisional:true},printed:{name:'Artlite Active · 249 Wp',p:249,voc:40.86,vmp:34.86,imp:7.16,isc:7.52,voltage:800,betaVoc:-.0037,betaP:-.0036,alphaIsc:.0007,coeffProvisional:false}};
const layout=[
[[18],[20,20],[20,20],[19],[19],[18,18]],
[[12],[20,20],[20,20],[18],[18],[18,18]],
[[12],[18,18],[18,18],[18,18],[19],[20]]
];
const candidates=['1-1','2-4','2-5'];
const params={ratedAC:50,efficiency:.978,maxDC:1000,mpptMin:150,mpptMax:1000,ratedMin:500,ratedMax:800,maxImp:20,maxIsc:30};
const defaults={temp:25,irr:1000,localIrr:350,shade:false,mode:'mpp',candidate:'1-1',inverter:1,mppt:1};
function inventory(candidate){if(!candidates.includes(candidate))throw Error('Unrecognised illustrative allocation');return layout.map((a,i)=>{let str=0;return a.map((b,j)=>{const id=(i+1)+'-'+(j+1),type=id===candidate?'printed':'vision';return {id,inverter:i+1,mppt:j+1,type,strings:b.map((n,k)=>({id:++str,port:k+1,n,type}))}})})}
function estimate(t,cfg){const m=modules[t.type],n=t.strings[0].n,parallel=t.strings.length,g=cfg.shade&&t.id===cfg.inverter+'-'+cfg.mppt?cfg.localIrr:cfg.irr,T=cfg.temp,d=T-25;
 const vocRef=n*m.voc*(1+m.betaVoc*d),iscRef=parallel*m.isc*(1+m.alphaIsc*d);
 // Vision coefficients are provisional from the older Vision Square sheet; printed coefficients are specified. Approximate current temperature dependence using Isc coefficient.
 // Derive loaded voltage from calibrated STC Vmpp (small rounding difference between published P,V,I).
 const vmp=n*m.vmp*(1+m.betaP*d)/(1+m.alphaIsc*d);
 const impp=parallel*m.imp*(1+m.alphaIsc*d)*g/1000,isc=iscRef*g/1000;
 const kwp=n*parallel*m.p/1000,pdc=kwp*(1+m.betaP*d)*g/1000;
 return {...t,m,n,parallel,g,T,vocRef,iscRef,vmp,impp,isc,kwp,pdc,measured:false,stcVoc:n*m.voc,stcHeadroom:params.maxDC-n*m.voc,designAlert:n*m.voc>m.voltage||n*m.voc>=990,refAlert:vocRef>m.voltage,inverterAlert:vocRef>params.maxDC,ratedAlert:vmp<params.ratedMin||vmp>params.ratedMax,currentAlert:impp>params.maxImp||isc>params.maxIsc};
}
function simulate(cfg){const list=inventory(cfg.candidate).map(a=>a.map(t=>estimate(t,cfg)));const inverters=list.map((track,i)=>{const kwp=track.reduce((a,t)=>a+t.kwp,0),pdc=track.reduce((a,t)=>a+t.pdc,0),raw=pdc*params.efficiency,ac=cfg.mode==='oc'?0:Math.min(params.ratedAC,raw),clip=cfg.mode==='oc'?0:Math.max(0,raw-params.ratedAC);return {id:i+1,track,kwp,pdc,ac,clip,count:track.reduce((a,t)=>a+t.strings.length,0),modules:track.reduce((a,t)=>a+t.n*t.parallel,0)}});
 const total=k=>inverters.reduce((a,b)=>a+b[k],0);
 return {inverters,kwp:total('kwp'),pdc:total('pdc'),ac:total('ac'),clip:total('clip'),count:total('count'),modules:total('modules'),alerts:list.flat().filter(t=>t.designAlert).reduce((a,t)=>a+t.parallel,0)};
}
// Dedicated uniform-irradiance MPP rating exercise. The available DC is
// unconstrained, not necessarily the power drawn by the inverter after clipping.
function clipping({inverter=1,candidate=defaults.candidate,temp=25,irr=1000}={}){
 const v=simulate({...defaults,inverter,candidate,temp,irr,shade:false,mode:'mpp'}).inverters[inverter-1];
 const potentialAC=v.pdc*params.efficiency,dcNotExtracted=v.clip/params.efficiency;
 const kwPerIrr=v.track.reduce((sum,t)=>sum+t.kwp*(1+t.m.betaP*(temp-25))/1000,0)*params.efficiency;
 return {...v,potentialAC,dcNotExtracted,dcExtracted:v.ac/params.efficiency,clipPct:potentialAC>0?100*v.clip/potentialAC:0,
 onset:params.ratedAC/kwPerIrr,ratedAC:params.ratedAC,ratio:v.kwp/params.ratedAC,irr,temp};
}
return {modules,layout,candidates,params,defaults,inventory,estimate,simulate,clipping};
});
