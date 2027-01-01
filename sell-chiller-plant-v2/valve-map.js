/* Drawing-based valve groups; intentionally does not infer exact tank flow split. */
const ValveMap=(()=>{
 const el=id=>document.getElementById(id);
 const roles=[
 ['Chiller isolation','Two MV1 valves connect CH-1 to the common chilled-water supply and the pump discharge. Closing both isolates the evaporator from circulation.'],
 ['Tank connection','Two MV2 valves connect the upper and lower storage manifolds to the plant headers. They allow the storage bank to participate when commanded open.'],
 ['Bypass routing','One MV3 links the tank manifolds and another connects pump discharge to the supply header, bypassing CH-1. The legacy Mode 4 command opens both. The drawing alone does not establish the flow split across the tank-side bypass.'],
 ['Radiant branches','MV4 appears on both pipes of each injection branch (TABS and ceiling panels). Opening the group admits primary chilled water to those branches. MXV is a separate temperature-mixing valve.']
 ];
 let selected=0,last=null;
 const cold='#35a8ff',warm='#ff9b59',bypass='#b99aff';
 function path(d,key,c=cold){return '<path d="'+d+'" class="vm-pipe" data-route="'+key+'" style="--pipe:'+c+'"/>'}
 function arrow(x,y,rotation,key){return '<path d="M-4 -5 L5 0 L-4 5 Z" transform="translate('+x+' '+y+') rotate('+rotation+')" class="vm-flow-arrow" data-route="'+key+'"/>'}
 function cross(d){return '<path d="'+d+'" class="vm-bridge"/>'}
 function dot(x,y){return '<circle cx="'+x+'" cy="'+y+'" r="3" class="vm-junction"/>'}
 function valve(n,x,y,vertical=false,side='right'){
  const lx=vertical?(side==='left'?-13:13):0,ly=vertical?4:-15,anchor=vertical?(side==='left'?'end':'start'):'middle';
  return '<g class="vm-group" data-valve="'+n+'" role="button" tabindex="0" aria-label="MV'+n+'" transform="translate('+x+' '+y+')"><rect class="vm-halo" x="-12" y="-12" width="24" height="24" rx="5"/><g transform="rotate('+(vertical?90:0)+')"><path class="vm-symbol" d="M-9 -7 L0 0 L-9 7 Z M9 -7 L0 0 L9 7 Z"/><rect class="vm-symbol" x="-4" y="-11" width="8" height="5" rx="1"/></g><text class="vm-mvlabel" x="'+lx+'" y="'+ly+'" text-anchor="'+anchor+'">MV'+n+'</text><rect x="-14" y="-14" width="28" height="28" fill="transparent"/></g>'
 }
 const diagram='<svg viewBox="0 0 360 455" role="group" aria-label="Chilled water schematic with selectable motorised valve groups">'+
 '<text x="180" y="16" class="vm-section">PLANT · CHILLED WATER ONLY</text>'+
 // The tank-side MV3 is a cross-link between its manifolds. Both MV2 valves separate the bank from common headers.
 path('M65 54 H150','tank')+path('M65 54 V120','tank')+path('M65 201 V255 H245','tank',cold)+
 path('M65 54 H22 V255 H65','bypass',bypass)+
 // CH-1 connected between pump discharge and supply header. Pump bypass (MV3) parallel to the chiller.
 path('M150 54 H330','header')+path('M220 54 V137','chiller')+path('M266 167 H330','chiller',warm)+
 path('M330 255 V54','bypass',bypass)+path('M330 255 V167','pump',warm)+
 path('M185 255 H249','pump',warm)+path('M292 255 H330','pump',warm)+
 // vertical supply crosses return with no connection
 cross('M150 246 V264')+path('M150 54 V316','header')+
 // load manifold: horizontal supply and return headers, no dot at crossovers
 path('M43 316 H272','header')+cross('M208 308 V325')+path('M208 350 V255','pump',warm)+
 path('M71 350 H300','pump',warm)+
 // separate load branches, supply crossing return without tee
 cross('M43 342 V358')+path('M43 316 V398','fcu')+path('M71 398 V350','fcu',warm)+
 cross('M151 342 V358')+path('M151 316 V398','radiant')+path('M179 398 V350','radiant',warm)+
 cross('M272 342 V358')+path('M272 316 V398','radiant')+path('M300 398 V350','radiant',warm)+
 [ [65,54],[65,255],[150,54],[220,54],[330,54],[330,167],[330,255],[208,255],[43,316],[150,316],[272,316],[71,350],[179,350],[208,350],[300,350]].map(([x,y])=>dot(x,y)).join('')+
 '<text x="165" y="37" class="vm-caption">Supply header</text><text x="80" y="280" class="vm-caption">Return / pump suction</text>'+
 '<rect class="vm-node" data-node="tank" x="36" y="120" width="72" height="81" rx="7"/><text x="72" y="139" class="vm-label">Storage</text><text x="72" y="151" class="vm-sub">TSTC 1–4</text>'+
 '<g fill="#5e9aaf" stroke="#091d27" stroke-width="1"><rect x="44" y="161" width="13" height="19" rx="2"/><rect x="58" y="161" width="13" height="19" rx="2"/><rect x="72" y="161" width="13" height="19" rx="2"/><rect x="86" y="161" width="13" height="19" rx="2"/></g><text id="vm-tank" x="72" y="192" class="vm-state">Isolated</text>'+
 '<rect class="vm-node" data-node="chiller" x="190" y="137" width="76" height="64" rx="7"/><text x="228" y="156" class="vm-label">CH-1</text><text x="228" y="169" class="vm-sub">Evaporator</text><text id="vm-chiller" x="228" y="186" class="vm-state">ON</text>'+
 '<rect class="vm-node" x="249" y="240" width="44" height="30" rx="6"/><path d="M264 255 L255 248 V262 Z" fill="#ff9b59"/><text x="279" y="253" class="vm-sub">CHWP</text><text x="279" y="263" class="vm-state">ON</text>'+
 '<text x="75" y="304" class="vm-section">BUILDING LOADS</text>'+
 '<rect class="vm-node" x="16" y="398" width="83" height="44" rx="6"/><text x="57" y="415" class="vm-label">FCU</text><text x="57" y="429" class="vm-sub">Primary loop</text>'+
 '<rect class="vm-node" data-node="radiant" x="115" y="398" width="100" height="44" rx="6"/><text x="165" y="415" class="vm-label">TABS</text><text x="165" y="429" class="vm-sub">MXV + pump</text>'+
 '<rect class="vm-node" data-node="radiant" x="236" y="398" width="108" height="44" rx="6"/><text x="290" y="415" class="vm-label">Ceiling panels</text><text x="290" y="429" class="vm-sub">MXV + pump</text>'+
 arrow(150,205,90,'header')+arrow(208,291,-90,'pump')+arrow(317,255,0,'pump')+
 arrow(220,121,-90,'chiller')+arrow(280,167,180,'chiller')+
 arrow(43,384,90,'fcu')+arrow(71,384,-90,'fcu')+
 valve(2,112,54)+valve(2,112,255)+valve(3,22,95,true)+valve(3,330,110,true,'left')+
 valve(1,220,108,true,'left')+valve(1,299,167)+
 valve(4,151,378,true,'left')+valve(4,179,378,true)+valve(4,272,378,true,'left')+valve(4,300,378,true)+
 '</svg>';
 el('valve-svg').innerHTML=diagram;
 function cls(s){return s==='Not specified'?'unknown':s==='Closed'?'closed':'open'}
 function explanations(d){
  const {mode:m,temp,charge,restart}=d;
  if(m===1)return ['Chiller supplies the FCUs; its inlet and outlet must be connected.','Storage is not needed; isolate the tank manifolds.','No storage-only circulation is required.','Radiant cooling is disabled; both injection branches are isolated.'];
  if(m===2)return ['Chiller supplies both FCUs and radiant branches.','The storage bank is held in reserve.','Chiller provides cooling directly, so the bypass group stays closed.','Radiant branches are enabled after the AC system stabilises.'];
  if(m===3)return ['Chiller remains in service to supply building cooling. '+(charge?'It also provides cooling for storage charging.':'Storage charging is on hold.'),charge?'Storage needs charging. The group stays open until the representative water reaches 7.5°C.':'Storage charging is held. The group stays closed until water rises above 8.5°C.','Storage-only bypass routes remain closed during chiller-led operation.','Radiant cooling is enabled after AC stabilisation.'];
  if(restart)return ['Chiller restart is demanded above 8.5°C. MV1 sequence during restart is not specified.','Storage needs recooling, but MV2 transition during restart is not specified.','The source drawing does not specify the bypass transition during restart.','Radiant cooling remains enabled in the stabilised-demand demonstration.'];
  return ['Chiller is off; isolate its evaporator while storage supplies cooling.','Connect the storage bank to the plant headers.','Open the bypass group to support storage-only circulation without CH-1.','Continue supplying both radiant injection branches after AC stabilisation.'];
 }
 function story(d){
  if(d.mode===1)return ['Mode 1 · Chiller → FCUs','Only the normal air-conditioning circuit is required. Storage and radiant cooling are isolated.'];
  if(d.mode===2)return ['Mode 2 · Chiller → FCUs + radiant','MV1 connects CH-1 while MV4 enables the TABS and ceiling-panel branches. Storage remains isolated.'];
  if(d.mode===3)return d.charge?['Mode 3 · Building cooling + storage charging','MV2 opens to charge storage. When the water reaches 7.5°C, MV2 closes; it reopens only above 8.5°C.']:['Mode 3 · Building cooling, storage held','The chiller still supplies the building. MV2 is closed while charging is held; raise the temperature above 8.5°C to reopen it.'];
  if(d.restart)return ['Mode 4 · Chiller restart demanded','The storage temperature exceeded 8.5°C. The legacy drawing does not specify the MV1–MV3 restart transitions, so their paths are marked amber rather than guessed.'];
  return ['Mode 4 · Storage supplies cooling','MV1 isolates the chiller; MV2 connects the tanks; MV3 opens the bypass group. CHWP circulates stored cooling to the building.'];
 }
 function select(n){selected=n;if(last)paintSelection(last)}
 function paintSelection(d){
  const reason=explanations(d);
  document.querySelectorAll('#valve-svg [data-valve]').forEach(g=>{const n=+g.dataset.valve;g.classList.toggle('selected',selected===n);g.setAttribute('aria-pressed',selected===n?'true':'false')});
  document.querySelectorAll('#valves [data-valve]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.valve===selected?'true':'false'));
  el('valve-detail').innerHTML=selected?'<strong>MV'+selected+' · '+roles[selected-1][0]+'</strong><br>'+roles[selected-1][1]+'<br><br><strong>Why now?</strong> '+reason[selected-1]:'<strong>Explore the diagram</strong><br>Select a group to locate its paired valve symbols and understand its function.';
 }
 function update(d){
  last=d;
  const [title,copy]=story(d);el('valve-story').innerHTML='<strong>'+title+'</strong>'+copy;
  const reason=explanations(d),states=d.states;
  // Group symbols represent commanded state, not physical valve feedback.
  document.querySelectorAll('#valve-svg [data-valve]').forEach(g=>{
   const n=+g.dataset.valve,s=states[n-1];g.classList.remove('open','closed','unknown');g.classList.add(cls(s));g.setAttribute('aria-label','MV'+n+' '+roles[n-1][0]+' '+s);
  });
  const groupState=n=>cls(states[n-1]);
  const map={tank:groupState(2),chiller:groupState(1),bypass:groupState(3),radiant:groupState(4),pump:'open',header:'open',fcu:'open'};
  document.querySelectorAll('#valve-svg [data-route]').forEach(p=>{const v=map[p.dataset.route];p.classList.toggle('on',v==='open');p.classList.toggle('unknown',v==='unknown')});
  document.querySelectorAll('#valve-svg [data-node]').forEach(n=>n.classList.toggle('off',map[n.dataset.node]==='closed'));
  const tank=el('vm-tank'),ch=el('vm-chiller');
  tank.textContent=d.restart?'Recool demand':d.st.charge?'Charging':d.st.discharge?'Supplying':'Isolated';tank.classList.toggle('off',!d.st.charge&&!d.st.discharge);
  ch.textContent=d.st.ch?'ON':'OFF';ch.classList.toggle('off',!d.st.ch);
  // Keep buttons stable across temp changes and selection, preserving keyboard focus.
  if(!el('valves').children.length)el('valves').innerHTML=roles.map((r,i)=>'<button type="button" data-valve="'+(i+1)+'" aria-pressed="false"><span class="valve-card-top"><strong>MV'+(i+1)+' · '+r[0]+'</strong><span class="valve-card-state"></span></span><span class="valve-card-reason"></span></button>').join('');
  [...el('valves').children].forEach((b,i)=>{let state=b.querySelector('.valve-card-state');state.className='valve-card-state '+cls(states[i]);state.textContent=states[i];b.querySelector('.valve-card-reason').textContent=reason[i]});
  paintSelection(d);
 }
 function activate(e){const g=e.target.closest('[data-valve]');if(g)select(+g.dataset.valve)}
 el('valve-svg').addEventListener('click',activate);el('valves').addEventListener('click',activate);
 el('valve-svg').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(e)}});
 return {update};
})();
