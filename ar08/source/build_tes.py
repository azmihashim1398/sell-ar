"""Editable design-based TES model. Blender 4.3+: blender -b --python build_tes.py -- /path/to/ar08
Illustrative engineering geometry, not an as-built model. metres, Z up."""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.unit_settings.system='METRIC';s.render.fps=24
def mat(n,c,metal=0,rough=.45):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 return m
shell=mat('Insulated jacket',(.68,.75,.77),.36,.33)
steel=mat('Steel frame',(.12,.19,.22),.4)
base=mat('Equipment plinth',(.16,.25,.27),0,.8)
cold=mat('Cold water lower layer',(.015,.31,.88),.04,.32)
mid=mat('Thermocline',(.06,.63,.72),.04,.35)
warm=mat('Warmer water upper layer',(.92,.47,.13),.04,.42)
supply=mat('Cold manifold',(.025,.38,.88),.25)
returnm=mat('Warm manifold',(.92,.37,.10),.25)
trim=mat('Jacket seams',(.33,.42,.45),.5)
white=mat('Identification plate',(.9,.92,.91))
def assign(o,n,m):
 o.name=n;o.data.materials.append(m);return o
def cube(n,p,d,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return assign(o,n,m)
def cyl(n,a,b,r,m,verts=20):
 a,b=Vector(a),Vector(b);v=b-a
 bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=v.length,location=(a+b)/2)
 o=bpy.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();assign(o,n,m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def sphere(n,p,r,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=r,location=p);o=assign(bpy.context.object,n,m)
 for f in o.data.polygons:f.use_smooth=True
 return o
def mesh(n,v,f,m):
 me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o);o.data.materials.append(m);return o
# capsule: shell length 8 m, diameter 2 m; approximate rounded ends.
def capsule(n,y,rad,m,side='all'):
 rings=[]
 for j in range(9):
  a=-math.pi/2+j*math.pi/16;rings.append((-3+rad*math.sin(a),rad*math.cos(a)))
 for j in range(9):
  a=j*math.pi/16;rings.append((3+rad*math.sin(a),rad*math.cos(a)))
 angles=[i*2*math.pi/48 for i in range(48)]
 v=[(x,y+r*math.cos(a),1.35+r*math.sin(a)) for x,r in rings for a in angles]
 f=[(i*48+j,i*48+(j+1)%48,(i+1)*48+(j+1)%48,(i+1)*48+j) for i in range(len(rings)-1) for j in range(48)]
 o=mesh(n,v,f,m)
 for p in o.data.polygons:p.use_smooth=True
 return o
# Water layers in a cutaway: three flat bands clipped to circular vessel cross-section.
def layer(n,y,lo,hi,m):
 r=.91;N=16;v=[];f=[]
 for x in (-3.0,3.0):
  angles=[math.asin(lo/r)+(math.asin(hi/r)-math.asin(lo/r))*j/N for j in range(N+1)]
  yz=[(r*math.cos(a),r*math.sin(a)) for a in angles]+[(-r*math.cos(a),r*math.sin(a)) for a in angles[::-1]]
  v.extend((x,y+yy,1.35+zz) for yy,zz in yz)
 k=len(v)//2;f=[tuple(range(k-1,-1,-1)),tuple(range(k,k*2))]
 f += [(j,(j+1)%k,(j+1)%k+k,j+k) for j in range(k)]
 return mesh(n,v,f,m)
ys=[-4.2,-1.4,1.4,4.2]
cube('Plinth',(0,0,-.14),(11.2,12,.27),base)
for i,y in enumerate(ys,1):
 capsule(f'Jacket_{i}',y,1,shell)
 # flat-ended internal volumes intentionally expose the layers rather than represent exact vessel internals
 layer(f'ColdLayer_{i}',y,-.91,-.12,cold)
 layer(f'Thermocline_{i}',y,-.12,.20,mid)
 layer(f'WarmLayer_{i}',y,.20,.91,warm)
 for x in (-2.2,2.2):
  cube(f'Support_{i}',(x,y,.21),(.42,1.45,.42),steel)
 # paired manifold connections, lower and upper nozzle on same schematic end
 cyl(f'ColdBranch_{i}',(3.1,y,.55),(5.0,y,.55),.095,supply)
 cyl(f'WarmBranch_{i}',(3.1,y,2.15),(4.55,y,2.15),.095,returnm)
 for x in (-2.6,2.6):
  # seam ring visible in solid mode only, parent naming allows hide
  bpy.ops.mesh.primitive_torus_add(major_radius=1.004,minor_radius=.027,major_segments=48,minor_segments=8,location=(x,y,1.35),rotation=(0,math.pi/2,0))
  assign(bpy.context.object,f'Jacket_Seam_{i}',trim)
 # Number disc and sign plate placed on visible top of each vessel.
 cube(f'Jacket_Plate_{i}',(0,y,2.37),(1.1,.55,.06),white)
cyl('ColdHeader',(5.0,-5.3,.55),(5.0,4.2,.55),.125,supply)
cyl('WarmHeader',(4.55,-5.3,2.15),(4.55,4.2,2.15),.125,returnm)
for y in ys:
 sphere('ColdTee',(5,y,.55),.13,supply);sphere('WarmTee',(4.55,y,2.15),.13,returnm)
# Reference internal manifolds along lower/upper tank length
for i,y in enumerate(ys,1):
 cyl(f'InternalCold_{i}',(-2.95,y,.55),(3.1,y,.55),.085,supply)
 cyl(f'InternalWarm_{i}',(-2.95,y,2.15),(3.1,y,2.15),.085,returnm)
# Add editable camera and lights to .blend; export only meshes to GLB.
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source'/'TES_Tanks.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'tes-tanks.glb'),export_format='GLB',export_yup=True,export_animations=False)
