'use strict';
const E=window.SellMPPT,$=id=>document.getElementById(id);
let cfg={...E.defaults},sim;
const fmt=(v,d=1)=>v.toLocaleString('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d});
function tiles(n,type){return '<span class="tiles" aria-hidden="true">'+Array.from({length:n},()=>'<i class="tile '+(type==='printed'?'printed':'')+'"></i>').join('')+'</span>'}
function port(s,detail=false){return '<div class="port"><em>'+ (detail?'String ':'S')+String(s.id).padStart(2,'0')+(detail?' · '+s.port:'')+'</em>'+tiles(s.n,s.type)+'<span class="n">'+s.n+(detail?' modules':'×')+'</span><i class="wire"></i></div>'}
function empty(){return '<div class="port empty"><em>IN 2</em><span class="tiles">— unused —</span></div>'}
function select(i,m=1){cfg.inverter=i;cfg.mppt=m;render()}
function setCfg(obj){Object.assign(cfg,obj);render()}
function render(){
 sim=E.simulate(cfg);const inv=sim.inverters[cfg.inverter-1],t=inv.track[cfg.mppt-1],oc=cfg.mode==='oc';
 if(!$('inverters').children.length)$('inverters').innerHTML=sim.inverters.map(v=>'<button data-i="'+v.id+'"><b>Inverter '+v.id+'</b><span></span></button>').join('');
 [...$('inverters').children].forEach((b,i)=>{const v=sim.inverters[i];b.setAttribute('aria-pressed',String(v.id===cfg.inverter));b.querySelector('span').textContent=fmt(v.kwp,2)+' kWp · '+v.count+' strings'});
 // Rebuild tracker controls only when configuration changes; focus is restored on keyboard navigation.
 const oldFocus=document.activeElement?.dataset?.tracker;
 $('tracks').innerHTML=inv.track.map(v=>'<button class="tracker" data-tracker="'+v.mppt+'" aria-pressed="'+(v.mppt===cfg.mppt)+'" aria-label="MPPT '+v.mppt+', '+v.strings.map(s=>s.n+' modules').join(' and ')+'"><div class="ports">'+v.strings.map(s=>port(s)).join('')+(v.parallel===1?empty():'')+'</div><div class="tracking"><b>MPPT '+String(v.mppt).padStart(2,'0')+'</b><small>'+fmt(v.kwp,2)+' kWp</small><small class="'+(v.designAlert?'warn':'')+'">'+(v.designAlert?'⚠ STC headroom':v.type==='printed'?'Assumed':v.parallel+' input'+(v.parallel>1?'s':''))+'</small></div></button>').join('');
 if(oldFocus)$('tracks').querySelector('[data-tracker="'+oldFocus+'"]')?.focus({preventScroll:true});
 $('candidate').value=cfg.candidate;$('invName').textContent='INV '+cfg.inverter;$('invAC').textContent=fmt(inv.ac)+' kW';
 $('temp').value=cfg.temp;$('irr').value=cfg.irr;$('localIrr').value=cfg.localIrr;$('shade').checked=cfg.shade;$('localIrr').disabled=!cfg.shade;
 $('tempValue').textContent=cfg.temp+'°C';$('irrValue').textContent=cfg.irr+' W/m²';$('localValue').textContent=cfg.localIrr+' W/m²';
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===cfg.mode)));
 $('modeNote').textContent=oc?'Open-circuit reference: no delivered current or power. Voc is temperature-corrected at 1000 W/m², not an irradiance-specific estimate.':'MPP operation: power and current respond to the irradiance controls. Voc remains a separate reference at 1000 W/m².';
 $('detailTitle').textContent='INV '+cfg.inverter+' · MPPT '+cfg.mppt;
 $('detailSub').textContent=t.m.name+' · '+t.parallel+' parallel string'+(t.parallel>1?'s':'')+' · '+t.g+' W/m²'+(t.type==='printed'?' · assumed input':' · provisional temperature model');
 $('detailTag').innerHTML=t.designAlert?'<span class="pill">Low inverter headroom</span>':t.type==='printed'?'<span class="pill">Assumed mapping</span>':'';
 $('stringDiagram').innerHTML='<div class="stringdiag">'+t.strings.map(s=>port(s,true)).join('')+'<small>'+t.n+' modules in series per string; '+t.parallel+' string'+(t.parallel>1?'s in parallel':'')+'. Series adds voltage; parallel adds current.</small></div>';
 const R=(name,value,state='')=>'<div class="reading '+state+'"><small>'+name+'</small><strong>'+value+'</strong></div>';
 const active=t.g>0&&!oc;
 $('readings').innerHTML=R('Voc reference @ 1000 W/m²',fmt(t.vocRef)+' V',t.inverterAlert?'danger':t.refAlert||t.designAlert?'warn':'')+R('Approx. MPP voltage',active?fmt(t.vmp)+' V':'—',active&&t.ratedAlert?'warn':'')+R('Total MPP current',fmt(active?t.impp:0,2)+' A',active&&t.currentAlert?'warn':'')+R('Rated DC capacity',fmt(t.kwp,2)+' kWp')+R(oc?'Delivered DC power':'Estimated MPP DC power',fmt(active?t.pdc:0,2)+' kW')+R('Isc estimate at selected irradiance',fmt(t.isc,2)+' A')+R('Module system voltage rating',fmt(t.m.voltage,0)+' V')+R('Inverter headroom at STC',fmt(t.stcHeadroom,2)+' V',t.designAlert?'warn':'');
 const bar=(label,val,color)=>'<div class="voltrow"><div class="voltlab"><span>'+label+'</span><b>'+fmt(val)+' V</b></div><div class="voltline"><div class="voltfill" style="width:'+Math.min(100,val/16)+'%;background:'+color+'"></div><i style="left:50%"></i><i class="invlimit" style="left:62.5%"></i><i class="modlimit" style="left:'+(t.m.voltage/16)+'%"></i></div></div>';
 $('voltBars').innerHTML=bar('Open circuit · reference irradiance',t.vocRef,t.inverterAlert?'#ff9687':t.refAlert?'#f0b968':'#76c4e9')+bar('MPP voltage · approximate temperature model',t.vmp,'#65d9b2');
 $('moduleLimitLegend').textContent=fmt(t.m.voltage,0)+' V module rating'+(t.type==='vision'?' (confirmed module)':'');
 let warnings=[];
 if(t.stcVoc>t.m.voltage)warnings.push('STC Voc exceeds the supplied '+t.m.voltage+' V module rating.');
 if(t.stcHeadroom<=10)warnings.push('STC: '+fmt(t.stcVoc,2)+' V nominal Voc; inverter headroom '+fmt(t.stcHeadroom,2)+' V. Temperature and manufacturing tolerances are not included in this STC value.');
 if(t.inverterAlert)warnings.push('Estimated temperature-corrected Voc exceeds the 1000 V inverter maximum at reference irradiance. For UniKL Vision the coefficient is provisional.');
 if(t.refAlert)warnings.push('Temperature-corrected Voc exceeds '+t.m.voltage+' V module rating at reference irradiance.');
 if(t.ratedAlert)warnings.push('Approximate MPP voltage is outside the 500–800 V nominal-power range, not necessarily outside the wider tracking range.');
 if(t.currentAlert)warnings.push('Estimated MPPT current exceeds a datasheet current threshold. Current limiting is not modelled.');
 if(!warnings.length)warnings.push('No numerical threshold exceeded in this simplified check; not a verified compliant string.');
 $('findings').innerHTML=warnings.map((v,i)=>'<div class="find '+(!t.designAlert&&!t.refAlert&&!t.inverterAlert&&!t.ratedAlert&&!t.currentAlert?'ok':'')+'">'+v+'</div>').join('');
 $('totals').innerHTML='<div><small>Available DC model</small><strong>'+fmt(oc?0:sim.pdc)+' <span>kW</span></strong></div><div><small>Modelled AC*</small><strong>'+fmt(sim.ac)+' <span>kW</span></strong></div><div><small>Modelled clipping</small><strong>'+fmt(sim.clip)+' <span>kW</span></strong></div>';
 $('powerRows').innerHTML=sim.inverters.map(v=>'<div class="powerrow"><b>INV '+v.id+'</b><div class="bar" aria-label="'+fmt(v.ac)+' kW AC; '+fmt(v.clip)+' kW clipped"><div class="ac" style="width:'+100*v.ac/75+'%"></div><div class="clip" style="width:'+100*v.clip/75+'%"></div></div><span>'+fmt(v.ac)+' kW AC</span></div>').join('')+'<div class="legend"><span><i style="background:#65d9b2"></i> Estimated AC</span><span><i style="background:#e4a556"></i> Clipping above nominal power</span></div>';
 const matrixFocus=document.activeElement?.dataset?.cell;
 $('matrix').innerHTML=Array.from({length:6},(_,j)=>'<tr><th>MPPT '+(j+1)+'</th>'+sim.inverters.map(v=>{const a=v.track[j];return '<td><button data-cell="'+a.id+'" aria-pressed="'+(a.id===t.id)+'" class="'+(a.designAlert?'flag ':'')+(a.type==='printed'?'printed':'')+'">'+a.strings.map(s=>s.n).join(' + ')+(a.type==='printed'?'*':a.designAlert?' ⚠':'')+'</button></td>'}).join('')+'</tr>').join('')+'<tr><th>Modules</th>'+sim.inverters.map(v=>'<td>'+v.modules+'</td>').join('')+'</tr><tr><th>Strings</th>'+sim.inverters.map(v=>'<td>'+v.count+'</td>').join('')+'</tr>';
 if(matrixFocus)$('matrix').querySelector('[data-cell="'+matrixFocus+'"]')?.focus({preventScroll:true});
}
$('inverters').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)select(Number(b.dataset.i),cfg.mppt)});
$('tracks').addEventListener('click',e=>{const b=e.target.closest('[data-tracker]');if(b)select(cfg.inverter,Number(b.dataset.tracker))});
$('matrix').addEventListener('click',e=>{const b=e.target.closest('[data-cell]');if(b){const [i,m]=b.dataset.cell.split('-').map(Number);select(i,m);$('inspection').scrollIntoView({behavior:'smooth',block:'start'})}});
$('candidate').addEventListener('change',e=>setCfg({candidate:e.target.value}));
for(const [id,k] of [['temp','temp'],['irr','irr'],['localIrr','localIrr']])$(id).addEventListener('input',e=>setCfg({[k]:Number(e.target.value)}));
$('shade').addEventListener('change',e=>setCfg({shade:e.target.checked}));
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setCfg({mode:b.dataset.mode})));
const presets={stc:{temp:25,irr:1000,shade:false,mode:'mpp'},hot:{temp:58,irr:950,shade:false,mode:'mpp'},cool:{temp:15,irr:1000,shade:false,mode:'oc'},shade:{temp:40,irr:900,shade:true,localIrr:300,mode:'mpp'}};
document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>setCfg(presets[b.dataset.preset])));
$('reset').addEventListener('click',()=>{cfg={...E.defaults};$('activityNote').textContent='Choose an activity to load an experiment.';render()});
const activities={parallel:[{...presets.stc,inverter:1,mppt:2},'Compare INV 1 MPPT 2 (two 20-module strings) with INV 3 MPPT 6 (single 20-module string). Voltage is the same; estimated MPP current doubles.'],voltage:[{...presets.cool,inverter:1,mppt:2},'Observe the estimated 20-module reference Voc at 15°C, then raise the temperature. The UniKL Vision temperature coefficient is provisional; confirm the actual coefficient and approved design minimum.'],shade:[{...presets.shade,inverter:1,mppt:2},'Move the selected tracker irradiance slider. Other trackers remain at the global irradiance. Compare the inverter output and the unaffected tracker readings.'],clipping:[{temp:25,irr:1100,shade:false,mode:'mpp',inverter:1,mppt:2},'Compare available DC and capped AC. Adjust irradiance to find where inverter clipping begins. This is a rating exercise, not an approved operating point.']};
document.querySelectorAll('[data-activity]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.activity==='clipping'){ $('activityNote').textContent='Activity 04: use the dedicated whole-inverter experiment below.'; window.SellClipping.open(cfg.candidate,cfg.inverter);return; }const [v,n]=activities[b.dataset.activity];setCfg(v);$('activityNote').textContent=n;$('detailTitle').scrollIntoView({behavior:'smooth',block:'center'})}));
render();
