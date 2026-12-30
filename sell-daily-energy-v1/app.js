'use strict';
const D=window.SellDay,$=id=>document.getElementById(id),num=(n,d=1)=>Math.abs(n)<1e-8?(0).toFixed(d):n.toLocaleString('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d}),kw=n=>num(n)+' kW',kwh=n=>num(n,0)+' kWh';
let config={...D.defaults},data=D.compare(config),mode='guided',chapter=0,index=D.chapters[0].i,timer=null,answers={};
const C={sun:'#eeb84f',grid:'#79c7ff',bat:'#65dcb1',load:'#e7eff4',idle:'#566b79'};
const pathFor=pts=>'M'+pts.map(p=>p.join(' ')).join(' L');
function diagram(r){
 const p=r.usedPV,g=r.importKW,b=r.charge||r.discharge,dis=r.discharge>1e-7;
 let paths='',nodes='';
 function route(pts,type,power,rev=false){const on=power>1e-7,d=pathFor(rev?[...pts].reverse():pts),col=on?C[type]:C.idle;
 paths+='<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="'+(on?3:1.7)+'" stroke-linejoin="round" stroke-linecap="round" '+(on?'marker-end="url(#a'+type+')"':'')+'/>';
 if(on)paths+='<path d="'+d+'" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2" class="flowpulse"/>'}
 function node(x,y,w,h,title,sub,value,type,active){const col=active?C[type]:C.idle;nodes+='<g><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="12" fill="#193747" stroke="'+col+'" stroke-width="1.5"/><text x="'+(x+w/2)+'" y="'+(y+21)+'" text-anchor="middle" font-size="13.5" font-weight="700" fill="#f1f6f8">'+title+'</text><text x="'+(x+w/2)+'" y="'+(y+40)+'" text-anchor="middle" font-size="11" fill="#b9cdd7">'+sub+'</text><text x="'+(x+w/2)+'" y="'+(y+60)+'" text-anchor="middle" font-size="15.5" font-weight="700" fill="'+(active?col:'#bac9d1')+'">'+value+'</text></g>'}
 route([[200,80],[200,137]],'sun',p);
 route([[126,171],[153,171]],'grid',g);
 route([[247,171],[274,171]],'bat',b,dis);
 route([[200,205],[200,263]],'load',r.load);
 node(130,7,140,73,'Solar PV','AC output used',kw(p),'sun',p>0);
 node(5,135,121,73,'Utility grid','Supplying',kw(g),'grid',g>0);
 node(274,135,121,73,'Battery',dis?'Discharging':r.charge?'Charging':'Idle',kw(b),'bat',b>0);
 node(130,263,140,73,'Building','Demand',kw(r.load),'load',r.load>0);
 nodes+='<rect x="153" y="137" width="94" height="68" rx="12" fill="#25465a" stroke="#7794a3"/><text x="200" y="165" text-anchor="middle" font-weight="700" font-size="13" fill="#e5f1f6">AC network</text><text x="200" y="183" text-anchor="middle" font-size="9.5" fill="#b3cbd7">Shared connection</text>';
 const defs=Object.entries(C).filter(([k])=>k!=='idle').map(([k,c])=>'<marker id="a'+k+'" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L8 4 L0 8Z" fill="'+c+'"/></marker>').join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 343" role="img" aria-label="Solar '+kw(p)+', grid '+kw(g)+', battery '+(dis?'discharging ':r.charge?'charging ':'idle ')+kw(b)+', building demand '+kw(r.load)+'"><defs>'+defs+'</defs>'+paths+nodes+'</svg>';
}
function renderGuide(){const ch=D.chapters[chapter];$('stepcount').textContent='Lesson '+(chapter+1)+' of '+D.chapters.length+' · '+D.clock(ch.i);$('chapter').textContent=ch.title;$('explain').textContent=ch.body;$('prev').disabled=chapter===0;$('next').textContent=chapter===D.chapters.length-1?'Explore on your own →':'Next →';$('continue').textContent=chapter===D.chapters.length-1?'Explore on your own →':'Continue to next lesson →';
 $('dots').innerHTML=D.chapters.map((c,i)=>'<button class="dot '+(i===chapter?'current':'')+'" aria-label="Lesson '+(i+1)+': '+c.title+'" aria-pressed="'+(i===chapter)+'" data-chapter="'+i+'"></button>').join('');
 $('question').textContent=ch.question;
 const chosen=answers[chapter];$('choices').innerHTML=ch.choices.map((v,i)=>'<button data-choice="'+i+'" class="'+(chosen===i?'chosen '+(i===ch.answer?'correct':'incorrect'):'')+'">'+v+'</button>').join('');
 $('feedback').hidden=chosen===undefined;$('feedback').textContent=chosen===undefined?'':(chosen===ch.answer?'Correct. ':'Not quite. ')+ch.why;
}
function stop(){if(timer!==null){clearInterval(timer);timer=null}$('play').textContent=index===95?'▶ Replay day':'▶ Play from here';$('play').setAttribute('aria-pressed','false')}
function move(i){index=Math.max(0,Math.min(95,i));if(timer===null)$('play').textContent=index===95?'▶ Replay day':'▶ Play from here';renderCurrent()}
function goChapter(c){stop();chapter=Math.max(0,Math.min(D.chapters.length-1,c));index=D.chapters[chapter].i;renderGuide();renderCurrent()}
function renderCurrent(){const r=data.active.rows[index];$('time').value=index;$('clock').textContent=D.clock(index);$('interval').textContent='– '+(index===95?'24:00':D.clock(index+1));$('diagram').innerHTML=diagram(r);$('pv').textContent=num(r.pv);$('load').textContent=num(r.load);$('grid').textContent=num(r.importKW);$('charge').textContent=num(r.soc);$('meter').style.width=r.soc+'%';
 let status='Grid supplies the building',msg='No solar energy is available. The utility grid supplies the building.';
 if(r.charge>1e-6){status='Solar charges the battery';msg='Solar supplies the building and '+kw(r.charge)+' charges the battery.'}
 else if(r.discharge>1e-6){status='Battery supports the building';msg=(r.solarToLoad>0?'Solar and the battery':'The battery')+' supply '+(r.importKW>1e-6?'part of':'the')+' building demand.'+(r.importKW>1e-6?' The grid supplies the remaining '+kw(r.importKW)+'.':' No grid import is needed.')}
 else if(r.pv>1e-6){status=r.importKW>1e-6?'Solar and grid share demand':'Solar supplies the building';msg='Solar supplies '+kw(r.solarToLoad)+' directly to the building.'+(r.importKW>1e-6?' The grid makes up the difference.':' No grid import is needed.')}
 if(r.curtail>1e-6)msg+=' '+kw(r.curtail)+' of available solar is curtailed (not generated into the AC network).';
 if(r.soc<=20.00001&&r.importKW>0&&config.policy!=='standby')msg+=' The battery is at its reserve.';
 if(config.policy==='peak'&&r.importKW>config.target+.001)msg+=' The grid target cannot be met in this interval.';
 $('status').textContent=status;$('takeaway').textContent=msg;
 $('flowDetail').innerHTML='<span>Solar to building: <b>'+kw(r.solarToLoad)+'</b></span><span>Battery '+(r.discharge?'discharge':'charge')+': <b>'+kw(r.charge+r.discharge)+'</b></span><span>Solar curtailed: <b>'+kw(r.curtail)+'</b></span>';
 drawCharts();
}
function chart(rows,soc){const W=window.matchMedia('(max-width:560px)').matches?400:600,H=soc?155:218,l=42,r=15,t=12,b=30,w=W-l-r,h=H-t-b,maximum=soc?100:Math.ceil(Math.max(150,...rows.map(x=>x.load))/50)*50;
 const x=i=>l+i/96*w,y=v=>t+h*(1-v/maximum),ticks=soc?[0,20,50,90,100]:[0,maximum/3,maximum*2/3,maximum];
 let svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+(soc?'Battery state of charge through the day':'Solar, demand and grid import through the day')+'">';
 for(const v of ticks)svg+='<path d="M'+l+' '+y(v)+' H'+(W-r)+'" stroke="#d7e2e4" stroke-dasharray="3 4"/><text x="'+(l-6)+'" y="'+(y(v)+3)+'" text-anchor="end" font-size="11" fill="#607680">'+Math.round(v)+(soc?'%':'')+'</text>';
 for(const i of [0,24,48,72,96])svg+='<text x="'+x(i)+'" y="'+(H-8)+'" text-anchor="'+(i===0?'start':i===96?'end':'middle')+'" font-size="11" fill="#607680">'+String(i/4).padStart(2,'0')+':00</text>';
 const lines=soc?[['soc','#168367']]:[['load','#495b72'],['pv','#d39518'],['importKW','#1685b8']];
 for(const [key,col] of lines){const vals=rows.map(a=>a[key]);vals.push(soc?data.active.endSOC:vals.at(-1));const d=vals.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join(' ');if(soc)svg+='<path d="'+d+' L'+x(96)+' '+y(0)+' L'+x(0)+' '+y(0)+' Z" fill="#d6efe6"/>';svg+='<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2.6" stroke-linejoin="round"/><circle cx="'+x(index)+'" cy="'+y(vals[index])+'" r="4" fill="'+col+'" stroke="#fff" stroke-width="1.5"/>'}
 svg+='<path d="M'+x(index)+' '+t+' V'+(t+h)+'" stroke="#607680" stroke-width="1.3" stroke-dasharray="5 3"/></svg>';return svg;
}
function drawCharts(){$('powerChart').innerHTML=chart(data.active.rows,false);$('socChart').innerHTML=chart(data.active.rows,true)}
function summary(){const a=data.active,b=data.baseline,t=a.total,bt=b.total;
 $('energyGrid').textContent=kwh(t.importKW);$('energyCompare').textContent='Without battery: '+kwh(bt.importKW);
 $('peak').textContent=kw(a.peak);$('peakCompare').textContent='Without battery: '+kw(b.peak);
 $('solarUsed').textContent=t.pv?num(t.usedPV/t.pv*100,0)+'%':'—';$('solarCompare').textContent='Without battery: '+(bt.pv?num(bt.usedPV/bt.pv*100,0)+'%':'—');
 const delta=(a.endSOC-a.startSOC)*D.spec.capacity/100; $('socNote').textContent='Battery: '+num(a.startSOC)+'% at midnight → '+num(a.endSOC)+'% at the end. '+(Math.abs(delta)<.05?'Starting and ending stored energy are essentially equal.':'Stored energy changes by '+(delta>=0?'+':'')+num(delta)+' kWh DC. The comparison includes that change; it is not a financial savings estimate.');
 const values=[['Building demand',t.load],['Available solar (AC)',t.pv],['Solar used (AC)',t.usedPV],['Solar curtailed',t.curtail],['Grid imported',t.importKW],['Battery charged (AC)',t.charge],['Battery discharged (AC)',t.discharge],['Battery conversion loss',t.batteryLoss]];
 $('details').innerHTML='<dl>'+values.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+num(v,1)+' kWh</dd></div>').join('')+'</dl><p class="muted">AC balance: '+num(t.usedPV+t.importKW+t.discharge,1)+' kWh supplied = '+num(t.load+t.charge,1)+' kWh consumed or charged.</p>';
}
function updateConfig(){config={weather:$('weather').value,policy:$('policy').value,scale:Number($('scale').value),soc:Number($('soc').value),target:Number($('target').value)};data=D.compare(config);syncConfig();summary();renderCurrent()}
function syncConfig(){for(const k of ['weather','policy','scale','soc','target'])$(k).value=config[k];$('scaleVal').textContent=config.scale+'%';$('socVal').textContent=config.soc+'%';$('targetVal').textContent=config.target+' kW';$('targetLabel').hidden=config.policy!=='peak'}
function setMode(m){stop();mode=m;$('guide').hidden=m!=='guided';$('questionPanel').hidden=m!=='guided';$('settings').hidden=m!=='lab';for(const k of ['guided','lab']){$(k).classList.toggle('active',m===k);$(k).setAttribute('aria-pressed',String(m===k))}
 if(m==='guided'){config={...D.defaults};data=D.compare(config);chapter=0;index=D.chapters[0].i;syncConfig();renderGuide();summary();renderCurrent()}}
$('guided').addEventListener('click',()=>setMode('guided'));$('lab').addEventListener('click',()=>setMode('lab'));
$('prev').addEventListener('click',()=>goChapter(chapter-1));function nextLesson(){chapter===D.chapters.length-1?setMode('lab'):goChapter(chapter+1)}$('next').addEventListener('click',nextLesson);$('continue').addEventListener('click',()=>{nextLesson();(mode==='guided'?$('guide'):$('settings')).scrollIntoView({behavior:'instant',block:'start'})});
$('dots').addEventListener('click',e=>{const b=e.target.closest('[data-chapter]');if(b)goChapter(Number(b.dataset.chapter))});
$('choices').addEventListener('click',e=>{const b=e.target.closest('[data-choice]');if(b){answers[chapter]=Number(b.dataset.choice);renderGuide();$('choices').querySelector('[data-choice="'+answers[chapter]+'"]')?.focus()}});
$('time').addEventListener('input',e=>{stop();move(Number(e.target.value))});
$('backtime').addEventListener('click',()=>{stop();move(index-4)});$('forwardtime').addEventListener('click',()=>{stop();move(index+4)});
$('play').addEventListener('click',()=>{if(timer!==null){stop();return}if(index===95)move(0);$('play').textContent='Ⅱ Pause';$('play').setAttribute('aria-pressed','true');timer=setInterval(()=>{if(index===95){stop();return}move(index+1);if(mode==='guided'){const next=D.chapters.findIndex(c=>c.i===index);if(next!==-1){chapter=next;renderGuide()}}},450)});
for(const k of ['weather','policy','scale','soc','target'])$(k).addEventListener('input',()=>{stop();updateConfig()});
$('reset').addEventListener('click',()=>{stop();config={...D.defaults};data=D.compare(config);syncConfig();summary();renderCurrent()});
window.matchMedia('(max-width:560px)').addEventListener('change',drawCharts);syncConfig();renderGuide();summary();renderCurrent();
