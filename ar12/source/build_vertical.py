import bpy, math, sys
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(n,c,metal=0,rough=.48,alpha=1):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,alpha);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;p.inputs['Alpha'].default_value=alpha
 if alpha<1:
  try:m.surface_render_method='DITHERED'
  except:pass
 return m
white=mat('Warm concrete',(.89,.91,.88),rough=.74);steel=mat('Mullion aluminium',(.55,.67,.71),.55);dark=mat('PV cell blue',(.025,.105,.20),.25,.3);cell2=mat('PV cell blue variation',(.035,.19,.31),.18,.3)
glass=mat('Semi-transparent glazing — illustrative',(.25,.67,.72),.05,.25,.23);gold=mat('Tinted side glazing — reference colour',(.69,.76,.27),0,.31,.47);floor=mat('Stair treads',(.64,.71,.72));base=mat('Model plinth',(.19,.32,.37));wire=mat('DC path',(.95,.66,.14),.25);inverter=mat('Inverter enclosure',(.95,.95,.92));green=mat('Encapsulant',(.20,.68,.56),0,.4,.35)
def group(n):
 e=bpy.data.objects.new(n,None);bpy.context.collection.objects.link(e);return e
def box(n,pos,dim,m,p):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=n;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m);o.parent=p;return o
def line(n,a,b,r,m,p):
 d=Vector(b)-Vector(a);o=box(n,(Vector(a)+Vector(b))/2,(r,r,d.length),m,p);o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');return o
tower=group('Tower');section=group('Laminate')
# Conceptual staircase tower facing front (-Y). Module cell count and arrangement not verified.
box('Base plinth',(0,0,-4.5),(7.4,4.5,.26),base,tower)
box('Back wall',(0,1.25,-.05),(5.4,.24,8.65),white,tower)
for z in [-4.22,-1.42,1.38,4.18]:
 box('Floor slab',(0,.05,z),(5.4,2.6,.21),white,tower)
for x in [-2.7,2.7]:
 box('Concrete column',(x,.93,-.04),(.22,.3,8.6),white,tower)
for f in range(3):
 z0=-4.12+f*2.8
 for i in range(11):
  x=-2.12+i*.40 if f%2==0 else 2.12-i*.40
  box('Stair step',(x,.37,z0+i*.23),(.43,.95,.16),floor,tower)
 line('Stair handrail',(-2.2,-.14,z0+.70 if f%2==0 else z0+3.0),(2.2,-.14,z0+3.0 if f%2==0 else z0+.70),.06,steel,tower)
# Nominal 24 modules, educational 4 by 6 layout. PV cells not as-built.
cells=group('Cells');cells.parent=tower
glazing=group('Glazing');glazing.parent=tower
for row in range(6):
 for col in range(4):
  x=(col-1.5)*1.22;z=(row-2.5)*1.37
  box('Module glass %02d'%(row*4+col+1),(x,-1.33,z),(1.19,.045,1.33),glass,glazing)
  for ix in range(3):
   for iz in range(4):
    box('Illustrative cell',(x+(ix-1)*.38,-1.365,z+(iz-1.5)*.314),(.335,.036,.27),dark if (ix+iz+row)%3 else cell2,cells)
# Merge cells by material to reduce draw calls
for m in [dark,cell2]:
 obs=[o for o in cells.children if o.type=='MESH' and o.data.materials[0]==m]
 bpy.ops.object.select_all(action='DESELECT')
 for o in obs:o.select_set(True)
 bpy.context.view_layer.objects.active=obs[0];bpy.ops.object.join();obs[0].name='Merged PV cells '+m.name
for i in range(5):
 x=(i-2)*1.22;box('Vertical mullion',(x,-1.39,0),(.055,.12,8.32),steel,tower)
for i in range(7):
 z=(i-3)*1.37;box('Horizontal transom',(0,-1.39,z),(4.95,.12,.055),steel,tower)
for side in [-1,1]:
 box('Side glazed return',(side*2.59,-.12,0),(.045,2.33,8.19),gold,tower)
 for i in range(7):box('Side transom',(side*2.59,-.12,(i-3)*1.37),(.08,2.4,.06),steel,tower)
box('Canopy trim',(0,.05,4.50),(6.05,3.12,.20),white,tower)
box('Illustrative inverter',(3.08,-.10,-3.35),(.73,.55,.95),inverter,tower)
box('Inverter display',(3.08,-.39,-3.21),(.42,.03,.20),dark,tower)
for a,b in [((2.48,-1.42,3.9),(2.64,-1.42,3.9)),((2.64,-1.42,3.9),(2.64,-1.42,-3.35)),((2.64,-1.42,-3.35),(3.08,-.40,-3.35))]:line('Illustrative DC wiring',a,b,.065,wire,tower)
# Layer mode intentionally exaggerated thickness and spacing; oriented to be easily read.
for n,y,m in [('Front glass',-1.45,glass),('Encapsulant front',-.91,green),('Encapsulant rear',.75,green),('Rear glass',1.42,glass)]:
 box(n,(0,y,0),(4.65,.10,6.5),m,section)
for i in range(5):
 for j in range(7):
  box('Cell layer',( (i-2)*.86,-.06,(j-3)*.88),(.74,.11,.75),dark if (i+j)%3 else cell2,section)
box('Electrical tab',(2.45,-.06,0),(.1,.13,6.12),wire,section)
# Browser uses both models at the same origin and toggles visibility.
bpy.ops.export_scene.gltf(filepath=str(out/'assets/vertical.glb'),export_format='GLB',export_apply=True)
# For convenient manual editing, put the sample alongside the tower in Blender.
section.location.x=8
bpy.ops.wm.save_as_mainfile(filepath=str(out/'source/Vertical_BIPV.blend'))
