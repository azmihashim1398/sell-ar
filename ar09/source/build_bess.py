"""SELL-AR AR09. Blender 4.3+. Illustrative layout, not as-built equipment.
blender -b --python build_bess.py -- /path/to/ar09
Runtime coordinates use glTF Y-up (x, height, z), converted to Blender.
"""
import sys, math, bpy
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system='METRIC'
def mat(n,c,metal=0,rough=.5):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 return m
plinth=mat('Slate plinth',(.15,.24,.28),.12)
steel=mat('Powder coated steel',(.25,.34,.39),.3)
case=mat('Cabinet doors',(.77,.84,.86),.25)
frame=mat('Graphite rack frames',(.06,.12,.16),.32)
cell=mat('Illustrative module housing',(.08,.42,.38),.12)
cellface=mat('Module front',(.15,.60,.53),.12)
handle=mat('Handles',(.5,.62,.66),.55)
pv=mat('PV glass',(.025,.14,.31),.25,.2)
pvgrid=mat('PV cell grid',(.30,.47,.64),.1)
solar=mat('PV DC path',(.88,.61,.15))
ac=mat('AC bus and load path',(.10,.51,.82))
battery=mat('Battery bidirectional route',(.05,.6,.42))
grid=mat('Grid path',(.49,.35,.70))
wall=mat('Living Lab symbolic building',(.83,.86,.83))
window=mat('Glazing',(.10,.27,.38),.2,.25)
white=mat('Labels',(.91,.95,.96))
yellow=mat('Status LED',(.92,.74,.1))
def B(p):return (p[0],-p[2],p[1])
def assign(o,n,m):o.name=n;o.data.materials.append(m);return o
def box(n,p,d,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=B(p));o=bpy.context.object;o.dimensions=(d[0],d[2],d[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return assign(o,n,m)
def tube(n,a,b,r,m):
 a,b=Vector(B(a)),Vector(B(b));v=b-a
 bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=r,depth=v.length,location=(a+b)/2)
 o=bpy.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return assign(o,n,m)
def line(name,pts,r,m):
 for i,(a,b) in enumerate(zip(pts,pts[1:])):tube(name+str(i),a,b,r,m)
def label(n,text,p,size=.20):
 # Horizontal readable lettering on equipment platform.
 bpy.ops.object.text_add(location=B(p));o=bpy.context.object;o.name=n;o.data.body=text;o.data.align_x='CENTER';o.data.size=size;o.data.extrude=.001;o.data.materials.append(white);bpy.ops.object.convert(target='MESH')
box('Base',(0,-.15,0),(10.8,.3,7.2),plinth)
# 4 symbolic racks (not a claim of installed rack count)
for i,x in enumerate([1.3,2.33,3.36,4.39],1):
 z=-1.85;w=.90;h=2.5;dep=.83
 box(f'RackBase_{i}',(x,.15,z),(w,.18,dep),steel)
 for dx in [-.42,.42]:
  for dz in [-.38,.38]:box(f'Frame_{i}',(x+dx,1.39,z+dz),(.065,2.4,.065),frame)
 box(f'RackTop_{i}',(x,2.62,z),(w,.12,dep),steel)
 box(f'RackBack_{i}',(x,1.4,z-.42),(w,2.4,.04),frame)
 for j in range(7):
  y=.43+j*.30
  box(f'Module_{i}_{j}',(x,y,z),(.79,.24,.73),cell)
  box(f'ModuleFace_{i}_{j}',(x,y,z+.38),(.75,.19,.045),cellface)
  box(f'ModuleHandle_{i}_{j}',(x-.25,y,z+.42),(.08,.055,.03),handle)
  box(f'LED_{i}_{j}',(x+.26,y,z+.42),(.045,.035,.025),yellow)
 box(f'Cover_{i}',(x,1.42,z+.45),(.9,2.42,.07),case)
 box(f'CoverHandle_{i}',(x+.32,1.39,z+.5),(.055,.35,.055),handle)
 box(f'CoverIndicator_{i}',(x-.23,2.36,z+.50),(.12,.10,.025),cell)
label('RackLabel','BATTERY BANK',(2.85,.035,-.93),.23)
# Two generic converter cabinets
for n,x,z in [('PVInverter',-1.6,-1.8),('BatteryPCS',.06,-1.8)]:
 box(n,(x,.89,z),(.83,1.76,.85),case)
 box(n+'Face',(x,1.23,z+.44),(.66,.47,.04),frame)
 box(n+'LED',(x,1.23,z+.47),(.18,.08,.02),cellface)
 for j in range(3):box(n+'Vent',(x,.41+j*.12,z+.44),(.59,.045,.03),frame)
label('PVInverterLabel','PV INVERTER',(-1.6,.035,-.93),.17)
label('PCSLabel','BIDIR. PCS',(.06,.035,-.93),.17)
# Symbolic canopy arrays on a frame at left rear.
for x in [-4.7,-3.4]:
 for z in [-2.75,-1.45]:
  box('PVFrame',(x,.60,z),(1.18,.11,1.1),steel)
  box('PVPanel',(x,.67,z),(1.12,.055,1.03),pv)
  for i in range(1,5):box('CellGrid',(x-.56+i*.224,.703,z),(.011,.007,1.03),pvgrid)
  for j in range(1,4):box('CellGrid',(x,.703,z-.515+j*.2575),(1.12,.007,.011),pvgrid)
  for dx in [-.45,.45]:box('PVLeg',(x+dx,.30,z),(.065,.57,.065),steel)
label('PVLabel','SOLAR PV',(-4.05,.035,-.70),.22)
# Utility transformer and poles (symbolic connection, not actual plant)
box('GridPad',(-4,.10,2.0),(1.7,.2,1.35),steel)
box('GridCabinet',(-4,.69,2.0),(1.1,1.0,.8),case)
for x in [-4.45,-4.0,-3.55]:tube('GridPost',(x,1.19,2.0),(x,1.55,2.0),.07,grid)
label('GridLabel','UTILITY GRID',(-4,.035,2.9),.21)
# Symbolic Living Lab load building, not architectural replica
box('Building',(3.42,.62,2.0),(2.8,1.2,1.66),wall)
box('BuildingRoof',(3.42,1.30,2.0),(3.0,.16,1.86),steel)
for y in [.43,.94]:
 for x in [2.47,3.1,3.73,4.36]:box('BuildingWindow',(x,y,2.85),(.46,.32,.04),window)
for x in [2.1,4.73]:box('BuildingColumn',(x,.23,2.86),(.10,.45,.08),wall)
label('BuildingLabel','BUILDING LOADS',(3.42,.035,3.13),.23)
# AC bus junction and physical coloured wiring paths; animation coordinates identical in JS.
box('ACBus',(0,.18,0),(1.15,.28,.60),steel)
box('ACBusTop',(0,.335,0),(.95,.038,.42),ac)
label('BusLabel','AC BUS',(0,.035,.65),.20)
routes={
 'PV_DC':([(-4.05,.10,-1.0),(-4.05,.10,-.55),(-1.6,.10,-.55),(-1.6,.10,-1.8)],solar),
 'PV_AC':([(-1.6,.10,-1.8),(-1.60,.10,0), (0,.10,0)],ac),
 'BATT_AC':([(0,.10,0),(.06,.10,0),(.06,.10,-1.8)],battery),
 'BATT_DC':([(.06,.10,-1.8),(.06,.10,-2.65),(4.39,.10,-2.65),(4.39,.10,-1.85)],battery),
 'GRID':([(-4,.10,2),(-4,.10,0),(0,.10,0)],grid),
 'LOAD':([(0,.10,0),(3.42,.10,0),(3.42,.10,2)],ac)}
for n,(pts,m) in routes.items():line(n,pts,.05,m)
for x in [1.3,2.33,3.36]:line('BatteryBranch',[(x,.1,-2.65),(x,.1,-1.85)],.04,battery)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source'/'BESS_Concept.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'bess-concept.glb'),export_format='GLB',export_yup=True,export_animations=False)
