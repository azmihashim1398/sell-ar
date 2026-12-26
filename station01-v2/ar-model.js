/* A-Frame model, all dimensions relative to width of tracked image. */
if(window.AFRAME)AFRAME.registerComponent('sell-model',{
 init:function(){
  let bm=false;try{bm=localStorage.getItem('sellLang')==='ms'}catch{};const lang=(en,ms)=>bm?ms:en;const root=this.el;const add=(type,attrs,parent=root)=>{const e=document.createElement(type);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));parent.appendChild(e);return e};
  const model=add('a-entity',{position:'0 0 0.055'});
  const box=(p,w,h,d,c,parent=model)=>add('a-box',{position:p,width:w,height:h,depth:d,material:'color:'+c+'; shader:flat'},parent);
  const txt=(p,v,w,c='#ffffff',parent=model)=>add('a-text',{position:p,value:v,font:'vendor/Roboto-msdf.json',width:w,align:'center',color:c,material:'shader:flat; depthTest:false'},parent);
  this.frame=box('0 0 0',1.02,.575,.022,'#102d42');
  this.art=add('a-plane',{position:'0 0 0.015',width:1,height:728/1308,material:'src:#facadeTexture; shader:flat; side:double'},model);
  this.cells=add('a-entity',{visible:false},model);
  for(let r=0;r<3;r++)for(let c=0;c<6;c++){
   const x=(c-2.5)*.161,y=(1-r)*.173;
   box(x+' '+y+' .019',.154,.165,.019,'#295789',this.cells);
   for(let k=1;k<4;k++)box((x-.077+k*.0385)+' '+y+' .030',.0015,.16,.0015,'#98c5e8',this.cells);
   box(x+' '+y+' .031',.15,.0015,.0015,'#98c5e8',this.cells);
  }
  txt('0 .01 .042',lang('18 modules (schematic)','18 modul (skematik)'),1.08,'#ffffff',this.cells);
  // Generic exploded assembly, shown only in layer view. Scaled to leave the original target untouched.
  this.layers=add('a-entity',{visible:false,position:'0 0 .1',rotation:'-13 -26 0'},model);
  const lay=(x,y,z,w,h,d,c)=>box(x+' '+y+' '+z,w,h,d,c,this.layers);
  lay(-.23,-.13,-.18,.65,.36,.025,'#768995');
  for(let c=0;c<3;c++)lay(-.45+c*.22,-.13,-.16,.035,.34,.035,'#c4d0d5');
  lay(-.08,-.045,-.06,.65,.36,.018,'#9caaba');
  lay(.07,.045,.06,.65,.36,.018,'#132b44');
  for(let r=0;r<3;r++)for(let c=0;c<6;c++){lay(.07+(c-2.5)*.101,.045+(1-r)*.109,.076,.095,.101,.008,'#34658d')}
  const printed=add('a-plane',{position:'.22 .13 .19',width:.65,height:.36,material:'src:#facadeTexture; shader:flat; side:double'},this.layers);
  txt('0 .31 .26',lang('PRINTED GLASS / PV CELLS','KACA BERCETAK / SEL PV'),.72,'#ffe5a3',this.layers);
  txt('0 -.35 .05',lang('PROTECTIVE LAYERS / MOUNT','LAPISAN / PEMASANGAN'),.76,'#dce9f0',this.layers);
  txt('0 -.57 .12',lang('CONCEPTUAL ASSEMBLY','BINAAN KONSEPTUAL'),.9,'#ffffff',this.layers);
  const sun=add('a-sphere',{position:'0 .44 .085',radius:.055,material:'color:#fbc83d; shader:flat'},model);
  txt('0 .527 .09',lang('SUNLIGHT','CAHAYA MATAHARI'),.85,'#ffe273');
  box('-.29 -.405 .055',.22,.13,.08,'#176a58');txt('-.29 -.40 .101',lang('INVERTER','PENYONGSANG'),.65);
  box('.29 -.405 .055',.23,.13,.08,'#2268a0');txt('.29 -.40 .101',lang('BUILDING','BANGUNAN'),.65);
  txt('-.29 -.50 .09',lang('DC to AC','DC ke AC'),.66,'#a5ffda');txt('.29 -.50 .09',lang('AC loads','Beban AC'),.66,'#b9e3ff');
  const segment=(a,b,color)=>add('a-entity',{line:'start:'+a+'; end:'+b+'; color:'+color},model);
  const paths=[['0 .37 .11','-.32 .16 .11','#ffd751'],['0 .37 .11','0 .16 .11','#ffd751'],['0 .37 .11','.32 .16 .11','#ffd751'],['-.29 -.24 .11','-.29 -.34 .11','#58ee9d'],['-.17 -.405 .11','.17 -.405 .11','#7acbff']];
  this.dots=[];
  paths.forEach(([a,b,color],i)=>{segment(a,b,color);for(let j=0;j<3;j++){let d=add('a-sphere',{position:a,radius:.012,material:'color:'+color+'; shader:flat',animation:'property:position; from:'+a+'; to:'+b+'; dur:1250; delay:'+j*400+'; loop:true; easing:linear; pauseEvents:flowpause; resumeEvents:flowresume'},model);this.dots.push(d)}});
  txt('0 -.62 .08',lang('4.5 kWp | PRINTED PV','4.5 kWp | PV BERCETAK'),1.27,'#ffffff');
 },
 setMode:function(mode){this.frame.setAttribute('visible',mode!==2);this.art.setAttribute('visible',mode===0);this.cells.setAttribute('visible',mode===1);this.layers.setAttribute('visible',mode===2)},
 setCells:function(show){this.setMode(show?1:0)},
 setFlow:function(running){this.dots.forEach(d=>{d.emit(running?'flowresume':'flowpause');d.setAttribute('visible',running)})}
});
