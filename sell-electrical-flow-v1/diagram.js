(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SellDiagram=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const colors={solar:'#e8b65e',ac:'#79c8f1',bat:'#6de0b2',off:'#526873'};
const fmt=v=>Math.abs(v).toFixed(1);
const power=v=>fmt(v)+' kW';
const path=pts=>'M'+pts.map(p=>p.join(' ')).join(' L');
function draw(d,state,small,motion,selected){
 const W=small?380:960,H=small?633:620;
 const L=small?{
 pv:[75,12,230,64],inv:[ [12,108,112,64],[134,108,112,64],[256,108,112,64]],pvMSB:[126,204,128,42],pdcY:91,pacY:187,grid:[8,220,82,45],gridBox:[8,289,82,52],mc:[111,284,158,65],load:[290,284,82,65],bY:375,si:[ [5,411,88,74],[99,411,88,74],[193,411,88,74],[287,411,88,74]],banks:[ [5,536,88,66],[99,536,88,66],[193,536,88,66],[287,536,88,66]]
 }:{
 pv:[300,12,360,66],inv:[[210,112,160,65],[400,112,160,65],[590,112,160,65]],pvMSB:[396,208,168,44],pdcY:95,pacY:193,grid:[15,288,135,66],gridBox:[188,288,133,66],mc:[368,282,224,78],load:[780,288,165,66],bY:391,si:[[28,424,205,74],[261,424,205,74],[494,424,205,74],[727,424,205,74]],banks:[[28,545,205,66],[261,545,205,66],[494,545,205,66],[727,545,205,66]]
 };
 const center=r=>r[0]+r[2]/2,top=r=>r[1],bottom=r=>r[1]+r[3],mid=r=>r[1]+r[3]/2,left=r=>r[0],right=r=>r[0]+r[2];const X=center(L.mc);
 const active=v=>v>1e-7;
 const defs=Object.entries(colors).filter(([k])=>k!=='off').map(([k,c])=>'<marker id="arrow-'+k+'" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L7 3.5 L0 7z" fill="'+c+'"/></marker>').join('');
 let links='',nodes='';
 function line(pts,type,val,reverse=false,arrow=true){
   let p=path(reverse?[...pts].reverse():pts),on=active(val),c=on?colors[type]:colors.off;
   links+='<path d="'+p+'" fill="none" stroke="'+c+'" stroke-width="'+(on?2.2:1.4)+'" stroke-linecap="round" stroke-linejoin="round" '+(on&&arrow?'marker-end="url(#arrow-'+type+')"':'')+' class="'+(on?'route':'idle')+'"/>';
   if(on&&motion)links+='<path d="'+p+'" fill="none" stroke="#f4fbff" stroke-opacity=".88" stroke-width="2" stroke-linecap="round" class="pulse"/>';
 }
 function bus(x1,x2,y,type,val){line([[x1,y],[x2,y]],type,val,false,false)}
 function node(r,id,lines,value,type,on,opts={}){
   const [x,y,w,h]=r,c=on?colors[type]:colors.off,fs=small?10:13,vs=small?12:16,sub=small?9:11;
   let label=lines[0],extra=lines[1]||'',sel=selected===id,style=sel?' selected':''; 
   nodes+='<g class="equip'+style+'" role="button" tabindex="0" aria-label="'+label+' '+extra+' '+value+'" data-part="'+id+'"><title>'+label+' · '+extra+' · '+value+'</title><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="7" fill="'+(opts.fill||'#143544')+'" stroke="'+(sel?'#eaf7f7':c)+'" stroke-width="'+(sel?2:1.3)+'"/><text x="'+center(r)+'" y="'+(y+15)+'" text-anchor="middle" font-size="'+fs+'" font-weight="700" fill="#eaf4f6">'+label+'</text>';
   if(extra)nodes+='<text x="'+center(r)+'" y="'+(y+29)+'" text-anchor="middle" font-size="'+sub+'" fill="#adc8d1">'+extra+'</text>';
   if(opts.cells){
     for(let i=0;i<3;i++){const pad=5,sz=(w-2*pad-8)/3;nodes+='<rect x="'+(x+pad+i*(sz+4))+'" y="'+(y+36)+'" width="'+sz+'" height="14" rx="2" fill="#1c4851" stroke="#719b9d" stroke-width=".7"/><text x="'+(x+pad+i*(sz+4)+sz/2)+'" y="'+(y+46)+'" text-anchor="middle" font-size="8" fill="#cbe7e4">L'+(i+1)+'</text>'}
   }
   if(opts.soc){const bx=x+7,by=y+h-11,bw=w-14;nodes+='<rect x="'+bx+'" y="'+by+'" width="'+bw+'" height="4" rx="2" fill="#36525d"/><rect x="'+bx+'" y="'+by+'" width="'+(bw*state.soc/100)+'" height="4" rx="2" fill="#6de0b2"/>'}
   if(value)nodes+='<text x="'+center(r)+'" y="'+(y+h-(opts.soc?18:8))+'" text-anchor="middle" font-weight="700" font-size="'+vs+'" fill="'+(on?c:'#9eb2bb')+'">'+value+'</text>';
   nodes+='</g>';
 }
 // Aggregate DC sources are not assigned to particular strings in this educational one-line.
 for(let i=0;i<3;i++){const r=L.inv[i],x=L.pv[0]+L.pv[2]*(i+1)/4;line([[x,bottom(L.pv)],[x,L.pdcY],[center(r),L.pdcY],[center(r),top(r)]],'solar',d.pvDc/3);}
 for(const r of L.inv)line([[center(r),bottom(r)],[center(r),L.pacY]],'ac',d.usedPV/3,false,true);
 bus(center(L.inv[0]),center(L.inv[2]),L.pacY,'ac',d.usedPV);line([[center(L.pvMSB),L.pacY],[center(L.pvMSB),top(L.pvMSB)]],'ac',d.usedPV);line([[center(L.pvMSB),bottom(L.pvMSB)],[X,top(L.mc)]],'ac',d.usedPV);
 let gridPower=d.importKW+d.exportKW,rev=d.exportKW>0;
 if(small){line([[center(L.grid),bottom(L.grid)],[center(L.gridBox),top(L.gridBox)]],'ac',gridPower,rev);line([[right(L.gridBox),mid(L.gridBox)],[left(L.mc),mid(L.mc)]],'ac',gridPower,rev);}
 else{line([[right(L.grid),mid(L.grid)],[left(L.gridBox),mid(L.gridBox)]],'ac',gridPower,rev);line([[right(L.gridBox),mid(L.gridBox)],[left(L.mc),mid(L.mc)]],'ac',gridPower,rev);}
 line([[right(L.mc),mid(L.mc)],[left(L.load),mid(L.load)]],'ac',d.served);
 const batAC=d.charge+d.discharge,batDC=d.chargeDC+d.dischargeDC,up=d.discharge>0;
 line([[X,bottom(L.mc)],[X,L.bY]],'ac',batAC,up);bus(center(L.si[0]),center(L.si[3]),L.bY,'ac',batAC);
 for(let i=0;i<4;i++){let r=L.si[i],b=L.banks[i];line([[center(r),L.bY],[center(r),top(r)]],'ac',batAC/4,up);line([[center(r),bottom(r)],[center(b),top(b)]],'bat',batDC/4,up);}
 node(L.pv,'pv',['BIPV arrays','180.97 kWp DC'],power(d.pvDc)+' DC','solar',d.pvDc>0);
 for(let i=0;i<3;i++)node(L.inv[i],'inv'+(i+1),['CORE1 '+(i+1),'50 kW AC'],power(d.usedPV/3),'ac',d.usedPV>0);
 node(L.pvMSB,'msb',['PV MSB',''],power(d.usedPV),'ac',d.usedPV>0);
 node(L.grid,'grid',['Utility grid',small?'':(d.gridOn?'Connected':'Disconnected')],small?(d.gridOn?'Connected':'Isolated'):(d.gridOn?power(gridPower):'Isolated'),'ac',d.gridOn,{fill:d.gridOn?'#183e50':'#23333c'});
 node(L.gridBox,'gridbox',['Grid Box',small?(d.gridOn?'Connected':'Isolated'):(d.gridOn?'AC interface':'Isolated')],d.gridOn?(gridPower>0?power(gridPower):'0 kW'):'Open*','ac',d.gridOn);
 node(L.mc,'mc',['Multicluster Box','AC distribution'],d.gridOn?'Grid-connected':'Island*','ac',d.usedPV+d.importKW+d.discharge>0,{fill:'#18504f'});
 node(L.load,'load',['Building loads',small?'':('Demand '+power(d.load))],power(d.served),'ac',d.served>0,{fill:d.unmet>0?'#55373c':'#163c4c'});
 for(let i=0;i<4;i++){node(L.si[i],'c'+(i+1),['Cluster '+(i+1),'3 × Sunny Island'],power(batAC/4),'ac',batAC>0,{cells:true});node(L.banks[i],'b'+(i+1),['Battery '+(i+1),small?'US5000':'US5000 · bank'],power(batDC/4)+' DC','bat',batDC>0,{soc:true});}
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" role="group" aria-label="Simplified SELL AC-coupled power flow"><defs>'+defs+'</defs>'+links+nodes+(small?'':'<text x="480" y="516" font-size="11" fill="#87a9b5" text-anchor="middle">'+(up?'Batteries discharge DC into Sunny Islands':d.charge>0?'Sunny Islands rectify AC to charge batteries':'Battery DC idle')+'</text>')+'</svg>';
}
return {draw};
});
