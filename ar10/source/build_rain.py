"""Editable conceptual rainwater system; not actual equipment sizes or layout.
Blender coordinates x, y, z; glTF coordinates x, z, -y. Run blender -b -t 2 -P build_rain.py -- /path/ar10
"""
import bpy, math, sys
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,rgba,metal=0,rough=.45):
 m=bpy.data.materials.new(name);m.diffuse_color=rgba;m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=rgba;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 return m
white=mat('Warm concrete',(.82,.87,.87,1)); dark=mat('PV navy',(.025,.12,.23,1),.22);glass=mat('Glazing',(.085,.34,.42,1),.1);frame=mat('Canopy steel',(.34,.43,.47,1),.2);gold=mat('Tower ochre',(.88,.55,.10,1));ground=mat('Base',(.29,.49,.45,1));grass=mat('Landscape',(.13,.48,.25,1));pipe=mat('Collected rainwater pipes',(.025,.38,.58,1),.15);flush=mat('First flush drain',(.91,.38,.06,1));overflow=mat('Overflow pipe',(.58,.27,.8,1));reuse=mat('Non-potable reuse pipe',(.02,.53,.38,1));tank=mat('Tank shell',(.24,.55,.61,1),.06);water=mat('Water volume',(.02,.55,.83,1),.08);rim=mat('Tank ribs',(.08,.3,.39,1),.1)
def finish(o,n,m):
 o.name=n;o.data.materials.append(m);return o
def cube(n,p,d,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,n,m)
def cyl(n,p,r,h,m,v=32):
 bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=h,location=p);return finish(bpy.context.object,n,m)
def rod(n,a,b,r,m):
 a,b=Vector(a),Vector(b);d=b-a;o=cyl(n,(a+b)/2,r,d.length,m,16);o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return o
def route(n,pts,r,m):
 for i,(a,b) in enumerate(zip(pts,pts[1:])):rod(n+'_'+str(i),a,b,r,m)
def torus(n,p,r,minor,m):
 bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=8,location=p,major_radius=r,minor_radius=minor);return finish(bpy.context.object,n,m)
# low-relief architectural representation, inspired by the canopy and facade; no as-built dimensions.
cube('Ground', (0,-.2,-.16),(14.6,8.9,.32),ground)
cube('Core',(-2.4,.3,1.8),(7.1,4.6,3.6),white)
for z in [.16,1.85,3.65]:
 cube('Slab',(-2.5,.1,z),(7.5,5.05,.20),white)
for z in [.95,2.65]:
 for i in range(7):cube('Glazed_bay',(-5.45+i*.93,-2.04,z),(.81,.09,.98),glass)
for z in [.95,2.65]:
 for i in range(3):cube('End_glazing',(-6.0,-1.34+i*1.1,z),(.08,.85,.98),glass)
cube('Tower',(-5.8,1.95,1.85),(1.25,1.3,3.6),gold)
for x in [-5.9,-2.4,1.25]:
 for y in [-2.2,2.45]:cube('Roof_support',(x,y,4.35),(.15,.15,1.45),frame)
# Roof slightly pitched toward front gutter. PV panels on canopy.
def roofz(y):return 5.12+.09*(y+2.75)
for i in range(8):
 for j in range(5):
  x=-6.03+i*1.0;y=-2.2+j*1.05
  o=cube('PV_panel',(x,y,roofz(y)),(.96,1.0,.10),dark);o.rotation_euler.x=math.atan(.09)
for y in [-2.78,2.95]:
 cube('Canopy_edge',(-2.5,y,roofz(y)),(8.8,.12,.17),frame)
for x in [-6.8,1.8]:
 rod('Canopy_edge',(x,-2.78,roofz(-2.78)),(x,2.95,roofz(2.95)),.07,frame)
# gutters & conceptual fluid network (coordinates used by animation below)
route('Gutter',[(-6.8,-2.85,5.04),(2.10,-2.85,5.04)],.13,pipe)
route('Downpipe',[(2.10,-2.85,5.04),(2.10,-2.85,2.64)],.092,pipe)
route('Tank_inlet',[(2.10,-2.85,2.64),(2.1,-.45,2.64),(4.5,-.45,2.64)],.092,pipe)
cyl('First_flush_diverter',(2.10,-2.85,1.75),.20,1.05,flush)
route('First_flush_drain',[(2.10,-2.85,2.64),(2.10,-2.85,.38),(2.10,-3.65,.38)],.07,flush)
# water tank: bottom z=.35, max level 2.39; cutaway managed by browser.
cyl('Tank_base',(4.5,-.45,.24),1.32,.24,rim,48)
cyl('Tank_shell',(4.5,-.45,1.46),1.30,2.22,tank,48)
cyl('Tank_lid',(4.5,-.45,2.62),1.35,.12,rim,48)
for z in [.48,1.1,1.75,2.4]:torus('Tank_rib',(4.5,-.45,z),1.30,.037,rim)
# thin cylinder used for height/level, named for Three.js; full level z=.38–2.43
cyl('Tank_water',(4.5,-.45,1.405),1.23,2.05,water,48)
route('Overflow',[(5.77,-.45,2.46),(6.45,-.45,2.46),(6.45,-.45,.32),(6.45,-2.2,.32)],.085,overflow)
route('Reuse_main',[(4.5,-1.72,.49),(4.5,-2.3,.49),(4.5,-2.3,.24)],.085,reuse)
route('Reuse_irrigation',[(4.5,-2.3,.24),(2.9,-2.3,.24),(2.9,-3.4,.24)],.075,reuse)
route('Reuse_toilet',[(4.5,-2.3,.24),(5.8,-2.3,.24),(5.8,-3.15,.24)],.075,reuse)
# illustrative landscape patch and simplified toilet with cistern and pan
cube('Planting_bed',(2.95,-3.65,.08),(1.7,1.05,.15),grass)
for x in [2.45,2.95,3.45]:
 for y in [-3.92,-3.45]:
  bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.22,location=(x,y,.28));finish(bpy.context.object,'Plant',grass)
cube('Toilet_platform',(5.8,-3.56,.08),(1.35,1.1,.15),white)
cube('Toilet_cistern',(5.8,-3.13,.71),(.65,.25,.63),white)
cyl('Toilet_bowl',(5.8,-3.62,.36),.36,.31,white)
torus('Toilet_seat',(5.8,-3.62,.54),.29,.065,white)
# save editable native model and glTF
bpy.ops.wm.save_as_mainfile(filepath=str(out/'source'/'Rainwater_System.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'assets'/'rainwater.glb'),export_format='GLB')
