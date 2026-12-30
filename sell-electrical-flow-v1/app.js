'use strict';
const E=window.SellEnergy,D=window.SellDiagram,$=id=>document.getElementById(id),S=E.spec;
const fmt=(x,d=1)=>(Math.abs(x)<1e-8?0:x).toLocaleString('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d});
const kw=x=>fmt(x)+' kW',kwh=x=>fmt(x)+' kWh';
let scenario='charge',state={...E.scenarios[scenario]},totals=E.emptyTotals(),records=[{t:0,soc:state.soc}],playing=false,motion=true,selected='mc',timer=null;
const mq=window.matchMedia('(max-width:730px)');
const parts=[['pv','BIPV'],['inv1','CORE1'],['msb','PV MSB'],['mc','Multicluster'],['gridbox','Grid Box'],['load','Loads'],['c1','Battery clusters'],['b1','Batteries']];
const scenarios=$('scenarios');scenarios.innerHTML=Object.entries(E.scenarios).map(([id,s])=>'<button data-scenario="'+id+'"><b>'+s.title+'</b></button>').join('');
$('componentButtons').innerHTML=parts.map(([id,label])=>'<button data-part="'+id+'">'+label+'</button>').join('');
function choice(id){if(id.startsWith('inv'))return 'inv1';if(/^c[1-4]$/.test(id))return 'c1';if(/^b[1-4]$/.test(id))return 'b1';if(id==='grid')return 'gridbox';return id}
function detail(d,id){
 if(id==='pv')return ['Building-integrated PV','477 × 370 Wp UniKL Vision + 18 × 249 Wp Artlite Active. Four installed surfaces: canopy 167.61 kWp, printed façade 4.482 kWp, NE and West façades 4.44 kWp each. The controllable PV availability is AC-side and does not use measured weather.','Available PV AC: '+kw(d.pv)+' · Utilised '+kw(d.usedPV)+' · Curtailed '+kw(d.curtail),'../pv-lab/','Explore solar PV laboratory'];
 if(id.startsWith('inv'))return ['SMA Sunny Tripower CORE1 · inverter '+id.slice(3),'Model STP 50-41 · rated 50 kW AC · six independent MPPTs · two string inputs per tracker. Shop drawing shows nine strings per inverter. This flow model assumes equal AC sharing between the three inverters; the actual string allocations are explored in the MPPT station.', 'Modelled output: '+kw(d.usedPV/3)+' AC · approximate DC input '+kw(d.pvDc/3),'../sell-pv-mppt-v1/','Open string and MPPT laboratory'];
 if(id==='msb')return ['PV main switchboard (PV MSB)','Combines the AC outputs from all three CORE1 inverters and connects them to the Multicluster Box. The one-line display omits MCCBs, CTs, protection and metering.', 'Total modelled PV AC: '+kw(d.usedPV)];
 if(id==='mc')return ['SMA Multicluster Box','AC-coupled distribution interface joining PV MSB, utility Grid Box, building loads and four three-phase battery-inverter clusters. PV power is delivered on AC, not passed directly to the batteries.','Dispatch: '+(d.charge>0?'charging via Sunny Islands':d.discharge>0?'discharging via Sunny Islands':'battery idle')+' · Grid '+(d.gridOn?'connected':'isolated')];
 if(id==='grid'||id==='gridbox')return ['Utility grid and Grid Box','Utility connection through MSB REB, termination panel and Grid Box to Multicluster Box. Grid may import or hypothetically export in this teaching model; actual interconnection rules and island-transfer controls are not represented.','Import '+kw(d.importKW)+' · Export '+kw(d.exportKW)];
 if(id==='load')return ['SELL building electrical loads','Modelled aggregate building demand. Loads include HVAC, lighting, plug loads and laboratory equipment; this is not a measured load breakdown. In an island, unmet demand is reported rather than pretending every load remains supplied.','Demand '+kw(d.load)+' · Served '+kw(d.served)+' · Unserved '+kw(d.unmet),'../sell-integrated-cooling-v1/','Explore integrated cooling'];
 if(id.startsWith('c'))return ['Sunny Island cluster '+id.slice(1),'Four clusters per drawing, each comprising one master and two slave inverters on a three-phase AC arrangement. Nominal 18 kW per cluster if SI8.0H at 25°C. The model apportions charge/discharge equally; actual cluster/BMS limits and phase loading may differ.','AC '+(d.charge>0?'charge ':d.discharge>0?'discharge ':'idle ')+kw((d.charge+d.discharge)/4)+' · DC '+kw((d.chargeDC+d.dischargeDC)/4),'../ar09/','Explore battery station'];
 return ['Pylontech US5000 · bank '+id.slice(1),'48 V, 4.8 kWh nominal per module. Prior inventory indicates 80 modules overall. An even allocation would correspond to 96 kWh per cluster, but rack allocations and BMS grouping are not verified. 16 modules maximum per BMS group according to supplied datasheet.','Illustrative stored energy per cluster '+kwh(S.capacity*state.soc/400)+' · SOC '+fmt(state.soc)+'%','../ar09/','Explore battery station'];
}
function drawDetail(d){const a=detail(d,selected);$('componentDetail').innerHTML='<h3>'+a[0]+'</h3><p>'+a[1]+'</p><p><b>'+a[2]+'</b></p>'+(a[3]?'<a href="'+a[3]+'">'+a[4]+' →</a>':'');document.querySelectorAll('#componentButtons button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===choice(selected))))}
function selectedPart(id){selected=id;render()}
function setScenario(id){if(!E.scenarios[id])return;stop();scenario=id;state={...E.scenarios[id]};totals=E.emptyTotals();records=[{t:0,soc:state.soc}];render()}
function update(p,clear=false){Object.assign(state,p);if(clear){stop();totals=E.emptyTotals();records=[{t:0,soc:state.soc}]}render()}
function stop(){playing=false;if(timer!==null){clearInterval(timer);timer=null}}
function advance(){const next=E.step(state,totals);state=next.state;totals=next.totals;records.push({t:totals.elapsed,soc:state.soc});if(records.length>193)records.shift();render()}
function togglePlay(){if(playing)stop();else{playing=true;timer=setInterval(advance,1000)}render()}
function status(d){
 $('gridStatus').textContent=d.gridOn?'Grid connected':'Grid isolated (conceptual)';$('gridStatus').className='status '+(d.gridOn?'connected':'isolated');
 $('batteryStatus').textContent=d.charge>0?'Battery charging · '+kw(d.charge)+' AC':d.discharge>0?'Battery discharging · '+kw(d.discharge)+' AC':'Battery idle';
 $('exportStatus').textContent=!d.gridOn?'No grid exchange':d.exportKW>0?'Export '+kw(d.exportKW):d.importKW>0?'Import '+kw(d.importKW):d.exportOn?'Export enabled (hypothetical)':'No grid exchange';
}
function chartBalance(d){
 const C={solar:'#e8b65e',grid:'#79c8f1',dis:'#6de0b2',load:'#62a7ce',charge:'#339b80',export:'#b396ee'};
 const source=[['PV used',d.usedPV,C.solar],['Grid import',d.importKW,C.grid],['Battery discharge',d.discharge,C.dis]];
 const sink=[['Load served',d.served,C.load],['Battery charge',d.charge,C.charge],['Grid export',d.exportKW,C.export]];
 const max=Math.max(1,source.reduce((a,b)=>a+b[1],0),sink.reduce((a,b)=>a+b[1],0));
 function row(label,series){return '<div class="balance-row"><span>'+label+'</span><div class="balance-track" aria-label="'+series.map(x=>x[0]+' '+kw(x[1])).join(', ')+'">'+series.map(x=>'<i title="'+x[0]+': '+kw(x[1])+'" style="width:'+100*x[1]/max+'%;background:'+x[2]+'"></i>').join('')+'</div></div>'}
 $('balance').innerHTML=row('Sources',source)+row('Sinks',sink)+'<div class="key">'+[...source,...sink].map(x=>'<span><i style="background:'+x[2]+'"></i>'+x[0]+'</span>').join('')+'</div>';
 $('balanceText').textContent=kw(d.usedPV+d.importKW+d.discharge)+' sources = '+kw(d.served+d.charge+d.exportKW)+' sinks (AC bus).';
}
function drawHistory(){
 const W=600,H=154,x0=40,y0=12,w=542,h=110,maxT=Math.max(1,totals.elapsed),minT=records[0].t;const span=Math.max(1,maxT-minT),X=t=>x0+(t-minT)/span*w,Y=s=>y0+(100-s)/100*h;
 const grid=[0,20,50,90,100].map(s=>'<path d="M'+x0+' '+Y(s)+' H'+(x0+w)+'" stroke="'+(s===20||s===90?'#bc955c':'#42616c')+'" stroke-width=".7" stroke-dasharray="'+(s===20||s===90?'4 3':'2 4')+'"/><text x="31" y="'+(Y(s)+3)+'" text-anchor="end" font-size="10" fill="#a3bfca">'+s+'%</text>').join('');
 const line=records.map((p,i)=>(i?'L':'M')+X(p.t)+' '+Y(p.soc)).join(' '),last=records.at(-1);
 $('history').innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Simulated SOC history for accumulated intervals">'+grid+'<path d="'+line+'" stroke="#6de0b2" fill="none" stroke-width="2.3"/><circle cx="'+X(last.t)+'" cy="'+Y(last.soc)+'" r="3.5" fill="#6de0b2"/><text x="'+x0+'" y="142" font-size="10" fill="#a3bfca">'+fmt(minT,2)+' h</text><text x="'+(x0+w)+'" y="142" text-anchor="end" font-size="10" fill="#a3bfca">'+fmt(minT+span,2)+' h</text></svg>';
}
function render(){
 const d=E.dispatch(state),soc=state.soc;status(d);
 document.querySelectorAll('[data-scenario]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scenario===scenario)));
 $('description').textContent=E.scenarios[scenario].desc+' Controls below can modify this preset.';
 // Preserve focus when re-rendering SVG, including keyboard-based selection.
 const focus=document.activeElement?.dataset?.part,hadDiagramFocus=$('diagram').contains(document.activeElement);
 $('diagram').innerHTML=D.draw(d,state,mq.matches,motion,selected);
 if(hadDiagramFocus&&focus)$('diagram').querySelector('[data-part="'+focus+'"]')?.focus({preventScroll:true});
 drawDetail(d);
 $('pv').value=state.pv;$('load').value=state.load;$('soc').value=soc;$('policy').value=state.policy;$('target').value=state.target;$('grid').checked=state.grid;$('export').checked=state.export;$('export').disabled=!state.grid;
 $('targetControl').hidden=state.policy!=='peak';$('pvValue').textContent=kw(d.pv);$('loadValue').textContent=kw(d.load);$('socValue').textContent=fmt(soc)+'%';$('targetValue').textContent=kw(state.target);
 const R=(label,val,cls='')=>'<div class="'+cls+'"><small>'+label+'</small><strong>'+fmt(val)+' <span>kW</span></strong></div>';
 $('metrics').innerHTML=R('PV used',d.usedPV,'pv')+R('Building served',d.served)+R('Grid import',d.importKW)+R('Battery charge (AC)',d.charge,'bat')+R('Battery discharge (AC)',d.discharge,'bat')+R('Grid export',d.exportKW)+R('PV curtailed',d.curtail)+R('Unserved load',d.unmet,d.unmet?'red':'')+R('Battery conversion loss',d.batteryLoss);
 chartBalance(d);
 let notes=[];
 if(d.unmet>0)notes.push('Unserved demand '+kw(d.unmet)+'. The conceptual island cannot meet all demand.');
 if(d.curtail>0)notes.push('PV curtailment '+kw(d.curtail)+' because there is no further permitted sink.');
 if(state.policy==='peak'&&d.gridOn&&d.importKW>state.target+1e-6)notes.push('Import target exceeded by '+kw(d.importKW-state.target)+' due to available battery power or energy.');
 if(soc<=S.minSOC+1e-6)notes.push('Teaching SOC reserve reached; discharge unavailable.');
 if(soc>=S.maxSOC-1e-6)notes.push('Teaching SOC upper limit reached; additional charge unavailable.');
 if(!d.gridOn)notes.push('Conceptual already-established island; actual transfer and protection not simulated.');
 $('dispatchNote').className='statusNote '+(d.unmet||d.curtail||(!d.gridOn)||(state.policy==='peak'&&d.importKW>state.target)?'warn':'');
 $('dispatchNote').textContent=notes.length?notes.join(' '):'Power balance satisfied. There is no simulated unserved demand or PV curtailment.';
 $('socBig').textContent=fmt(soc)+'%';$('stored').textContent=kwh(S.capacity*soc/100)+' stored (DC)';$('socFill').style.width=soc+'%';$('socBar').setAttribute('aria-valuenow',fmt(soc));$('batteryInfo').textContent='DC power '+(d.chargeDC?'into batteries: '+kw(d.chargeDC):d.dischargeDC?'from batteries: '+kw(d.dischargeDC):'idle')+' · Next interval SOC '+fmt(d.nextSOC,2)+'%';
 $('motion').textContent=motion?'Pause arrows':'Animate arrows';$('motion').setAttribute('aria-pressed',String(motion));$('play').textContent=playing?'Ⅱ Pause simulation':'▶ Run simulation';$('play').setAttribute('aria-pressed',String(playing));$('step').disabled=playing;
 const minutes=Math.round(totals.elapsed*60);$('elapsed').textContent=Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'m';
 const T=(label,val)=>'<div><small>'+label+'</small><strong>'+fmt(val,2)+' <span>kWh</span></strong></div>';
 $('energyTotals').innerHTML=T('PV used (AC)',totals.usedPV)+T('Load served',totals.served)+T('Grid imported',totals.importKW)+T('Grid exported',totals.exportKW)+T('Battery charge AC',totals.charge)+T('Battery discharge AC',totals.discharge)+T('PV curtailed',totals.curtail)+T('Load unserved',totals.unmet);
 $('energyBalance').textContent='Battery DC energy change: '+(totals.chargeDC>=totals.dischargeDC?'+':'−')+kwh(Math.abs(totals.chargeDC-totals.dischargeDC))+' · Battery conversion loss: '+kwh(totals.batteryLoss)+' · Approx. PV conversion loss: '+kwh(totals.pvLoss)+'. Totals start at zero and include completed 15-min steps only.';
 drawHistory();
}
$('scenarios').addEventListener('click',e=>{const b=e.target.closest('[data-scenario]');if(b)setScenario(b.dataset.scenario)});
for(const id of ['diagram','componentButtons'])$(id).addEventListener('click',e=>{const b=e.target.closest('[data-part]');if(b)selectedPart(b.dataset.part)});
$('diagram').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const b=e.target.closest('[data-part]');if(b){e.preventDefault();selectedPart(b.dataset.part)}}});
for(const id of ['pv','load','soc','target'])$(id).addEventListener('input',e=>update({[id]:Number(e.target.value)},id==='soc'));
for(const id of ['grid','export'])$(id).addEventListener('change',e=>update({[id]:e.target.checked}));
$('policy').addEventListener('change',e=>update({policy:e.target.value}));
$('motion').addEventListener('click',()=>{motion=!motion;render()});$('play').addEventListener('click',togglePlay);$('step').addEventListener('click',advance);$('reset').addEventListener('click',()=>setScenario(scenario));mq.addEventListener('change',render);render();
