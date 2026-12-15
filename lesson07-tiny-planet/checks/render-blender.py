import bpy,sys,os,json,math
paths=sys.argv[sys.argv.index('--')+1:]; j=json.load(open(paths[0])); output=paths[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES';sc.cycles.samples=4;sc.cycles.use_denoising=False
sc.render.resolution_x=1008;sc.render.resolution_y=720;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=90
sc.view_settings.view_transform='AgX'
world=bpy.data.worlds.new('Atmosphere');world.use_nodes=True;world.node_tree.nodes.get('Background').inputs[0].default_value=(.019,.037,.052,1);world.node_tree.nodes.get('Background').inputs[1].default_value=.27;sc.world=world
mesh=bpy.data.meshes.new('Prototype scene geometry'); pts=iter(j['positions'])
mesh.from_pydata(list(zip(pts,pts,pts)),[],j['faces']);mesh.update()
ob=bpy.data.objects.new('Tidal Post',mesh);sc.collection.objects.link(ob)
col=mesh.color_attributes.new(name='PrototypeColor',type='FLOAT_COLOR',domain='POINT'); d=iter(j['colors']);colors=[]
for r,g,b in zip(d,d,d): colors.extend((r,g,b,1))
col.data.foreach_set('color',colors)
mat=bpy.data.materials.new('Baked preview lighting');mat.use_nodes=True;nodes=mat.node_tree.nodes;nodes.clear()
inp=nodes.new('ShaderNodeVertexColor');inp.layer_name='PrototypeColor'
shade=nodes.new('ShaderNodeEmission');out=nodes.new('ShaderNodeOutputMaterial')
mat.node_tree.links.new(inp.outputs['Color'],shade.inputs[0]);mat.node_tree.links.new(shade.outputs[0],out.inputs['Surface']);ob.data.materials.append(mat)
cam=bpy.data.cameras.new('Runtime camera');cam.sensor_fit='VERTICAL';obj=bpy.data.objects.new('Runtime camera',cam);sc.collection.objects.link(obj);sc.camera=obj;obj.rotation_mode='QUATERNION'
for shot in j['views']:
 obj.location=shot['position']; x,y,z,w=shot['quaternion'];obj.rotation_quaternion=(w,x,y,z);cam.angle_y=math.radians(shot['fov']);sc.render.filepath=os.path.join(output,shot['name']+'.jpg');bpy.ops.render.render(write_still=True)
