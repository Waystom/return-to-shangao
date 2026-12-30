"""Build a separate editable school. Run with factory settings, -b and --disable-autoexec.
The 119 source is deliberately never overwritten. The additions use only
local materials and meshes and require no linked blend or startup scripts.
"""
import bpy, sys, hashlib, json, math
from pathlib import Path
from mathutils import Vector, Matrix

D=bpy.data
C=bpy.context
S=C.scene
args=sys.argv[sys.argv.index('--')+1:]
planFile,destination=map(lambda s:Path(s).resolve(),args[:2])
if destination==Path(D.filepath).resolve() or destination.suffix!='.blend':
    raise RuntimeError('Choose a new .blend output name')
if destination.exists() and '--replace' not in args:
    raise FileExistsError(destination)
raw=planFile.read_bytes()
info=json.loads(raw)
digest=hashlib.sha256(raw).hexdigest()
del raw
north=next(ob for ob in S.objects if ob.name.startswith('北向校正'))
assert north.matrix_basis.translation.length<.001
angle=north.rotation_euler.z
assert abs(angle+.20158553)<.001
assert 'SG125' not in S
print('SG125 · base',len(S.objects),D.filepath,flush=True)

def collection(name,parent,tag):
    c=D.collections.new(name)
    parent.children.link(c)
    c.color_tag='COLOR_%02d'%tag
    return c

root=collection('125  放学别走 · 新建与改造',S.collection,5)
archive=collection('原构件备份 · 119 · 默认隐藏',root,1)
archive.hide_render=True
archive.hide_viewport=True
archive.hide_select=True
areas={}
def group(key):
    if key not in areas:
        i=len(areas)+1
        areas[key]=collection('125.%02d  '%i+key,root,1+i%8)
    return areas[key]

for idx,_,start,n,key,*prefix in info['replacements']:
    old=D.objects[key]
    old.data.calc_loop_triangles()
    assert len(old.data.loop_triangles)==n,(key,n)
    if prefix:
        # Trim at polygon boundaries, preserving the original surface and UVs.
        import bmesh
        left,right=(prefix+[0])[:2]
        keep=left+right
        polys=old.data.loop_triangles
        lo=polys[left].polygon_index
        hi=polys[n-1-right].polygon_index
        assert left==0 or polys[left-1].polygon_index<lo
        assert right==0 or polys[n-right].polygon_index>hi
        child=old.copy()
        child.data=old.data.copy()
        child.name='125 留用 · '+key
        old.users_collection[0].objects.link(child)
        bm=bmesh.new()
        bm.from_mesh(child.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if lo<=f.index<=hi],context='FACES')
        bm.to_mesh(child.data)
        bm.free()
        child.data.update();child.data.calc_loop_triangles()
        assert len(child.data.loop_triangles)==keep
        child['119 retain']=keep
    # Keep the original data but exclude its collection and object.
    old['119 collection']=', '.join(c.name for c in old.users_collection)
    for c in tuple(old.users_collection):c.objects.unlink(old)
    archive.objects.link(old)
    old.hide_render=True
    old.hide_viewport=True
    old['119 part']=[idx,start,n]

# The two 119 kits are instanced in 23 places. Keep one linked copy of
# the metalwork per style, with editable cloth hanging from every rim.
import bmesh
for key,n,keep,total in info['oldNets']:
    previous=D.meshes[key]
    rows=[o for o in S.objects if o.type=='MESH' and o.data==previous and not o.hide_render]
    assert len(rows)==total,(key,len(rows))
    previous.calc_loop_triangles()
    polys=previous.loop_triangles
    assert len(polys)==n,(key,len(polys),n)
    last=polys[keep-1].polygon_index
    assert polys[keep].polygon_index>last
    kit=previous.copy()
    kit.name='125 留用 · '+key
    bm=bmesh.new()
    bm.from_mesh(kit)
    bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index>last],context='FACES')
    bm.to_mesh(kit)
    bm.free()
    kit.update()
    kit.calc_loop_triangles()
    assert len(kit.loop_triangles)==keep
    side=0
    for o in rows:
        if key=='球架 · 侧支座与网圈' and o.location.z>8. and abs(o.location.y-196)>16.:
            # Four practice baskets use a solid light board and wall braces.
            side+=1
        else:
            child=o.copy()
            child.data=kit
            child.name='125 留用 · '+o.name
            child['119 retain']=keep
            o.users_collection[0].objects.link(child)
        o['119 collection']=', '.join(c.name for c in o.users_collection)
        for c in tuple(o.users_collection):c.objects.unlink(o)
        archive.objects.link(o)
        o.hide_render=True
        o.hide_viewport=True
    assert side==(4 if key=='球架 · 侧支座与网圈' else 0)

for name in info['gatePlants']:
    o=D.objects[name]
    assert abs(abs(o.location.x)-7.97)<.1 and abs(o.location.y+8.63)<.1
    o['119 collection']=', '.join(c.name for c in o.users_collection)
    for c in tuple(o.users_collection):c.objects.unlink(o)
    archive.objects.link(o)
    o.hide_render=True
    o.hide_viewport=True
for tree,x,y,z,a,w,d,h in info['wingTrees']:
    ob=D.objects.new('125 贴墙 · '+tree,D.meshes[tree])
    group('钟楼前庭').objects.link(ob)
    ob.parent=north
    ob.location=(x,y,z)
    ob.rotation_euler.z=a
    ob.scale=(w,d,h)
    ob['no_collision']=True

# Existing local tree axes. Match the two view transforms, without changing
# the location of any trunk or the navigation grid.
adjusted=0
north.rotation_euler.z=0.
C.view_layer.update()
for o in S.objects:
    if o.type!='MESH' or o.hide_render or 'kit' in o:continue
    for key,x0,x1,y0,y1,width,height in info['groveRules']:
        if key not in o.data.name:continue
        x,y,z=o.matrix_world.translation
        if x0<=x<x1 and y0<=y<y1:
            o['119 scale']=tuple(o.scale)
            o.scale.x*=width;o.scale.y*=width;o.scale.z*=height
            adjusted+=1
north.rotation_euler.z=angle
C.view_layer.update()
print('SG125 · selected trees',adjusted,flush=True)

# Preserve the original 14 leaf-on trees together, in case the spring
# alternative is selected. Neither season touches the navigation mask.
summer=group('六月 · 樱树（默认）')
for ob in list(S.objects):
    if ob.type=='MESH' and ob.data.name=='染井樱' and not ob.hide_render:
        ob['119 collection']=', '.join(c.name for c in ob.users_collection)
        for c in tuple(ob.users_collection):c.objects.unlink(ob)
        summer.objects.link(ob)
assert len(summer.objects)==14,len(summer.objects)

def finish(key,spec):
    name,hexCode,kind,rough,metal,glow=spec
    m=D.materials.new('125 · '+name)
    col=tuple((int(hexCode[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    m.diffuse_color=col;m.roughness=rough;m.metallic=metal
    m.use_nodes=True
    n=m.node_tree.nodes; links=m.node_tree.links
    bs=next(node for node in n if node.type=='BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value=col
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    if glow:
        bs.inputs['Emission Color'].default_value=col
        bs.inputs['Emission Strength'].default_value=glow
    if key=='cherryPetal':
        tex=n.new('ShaderNodeTexImage')
        image=D.images.load(str(planFile.parent/'cherry.png'))
        image.name='125 · 花序 3×3'
        image.pack()
        image.filepath='//125-cherry.png'
        tex.image=image
        tex.location=(-522,201)
        links.new(tex.outputs['Color'],bs.inputs['Base Color'])
        links.new(tex.outputs['Alpha'],bs.inputs['Alpha'])
        if 'Subsurface Weight' in bs.inputs:bs.inputs['Subsurface Weight'].default_value=.013
        if hasattr(m,'surface_render_method'):m.surface_render_method='DITHERED'
    if kind in [10,13,31,51,52,63,104]:
        coord=n.new('ShaderNodeTexCoord');coord.location=(-1250,80)
        noise=n.new('ShaderNodeTexNoise');noise.location=(-960,54)
        noise.inputs['Scale'].default_value=78 if kind in (51,52,10) else (12 if kind in (63,104) else 33)
        noise.inputs['Detail'].default_value=4.
        if kind in (63,104):
            scale=n.new('ShaderNodeVectorMath');scale.operation='MULTIPLY';scale.location=(-1050,260)
            scale.inputs[1].default_value=(.37,4.,1.5)
            links.new(coord.outputs['Object'],scale.inputs[0])
            links.new(scale.outputs[0],noise.inputs['Vector'])
        else:links.new(coord.outputs['Object'],noise.inputs['Vector'])
        ramp=n.new('ShaderNodeValToRGB');ramp.location=(-662,95)
        for el,v in zip(ramp.color_ramp.elements,[.68,1.254]):el.color=tuple(min(1.,v*z) for z in col[:3])+(1.,)
        links.new(noise.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs[0],bs.inputs['Base Color'])
        bump=n.new('ShaderNodeBump');bump.location=(-315,-211)
        bump.inputs['Strength'].default_value=.19;bump.inputs['Distance'].default_value=.011
        links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs[0],bs.inputs['Normal'])
    m['surface']=kind
    m['SG125 key']=key
    return m

# Only the canal receives a green-grey silt tint. Replace the object's
# material slot so that both reflecting pools keep their previous glass.
def canal_finish():
    ob=D.objects['东西岸与河面']
    slot=next(s for s in ob.material_slots if s.material and s.material.name=='河道 · 水面')
    old=slot.material
    m=D.materials.new('125 · 砖桥港 / 午后树影')
    m['119 material']=old.name
    old.use_fake_user=True
    m.diffuse_color=(.207,.227,.119,1)
    m.roughness=.247
    m.use_nodes=True
    n=m.node_tree.nodes
    links=m.node_tree.links
    main=next(a for a in n if a.type=='BSDF_PRINCIPLED')
    main.inputs['Roughness'].default_value=.244
    main.inputs['IOR'].default_value=1.337
    main.inputs['Base Color'].default_value=m.diffuse_color
    main.inputs['Coat Weight'].default_value=.23
    main.inputs['Coat Roughness'].default_value=.19
    geo=n.new('ShaderNodeNewGeometry')
    geo.location=(-1480,-44)
    scale=n.new('ShaderNodeVectorMath')
    scale.location=(-1185,-94)
    scale.operation='MULTIPLY'
    scale.inputs[1].default_value=(1.08,5.47,1.)
    links.new(geo.outputs['Position'],scale.inputs[0])
    mot=n.new('ShaderNodeTexNoise')
    mot.location=(-1010,436)
    mot.inputs['Scale'].default_value=.32
    mot.inputs['Detail'].default_value=2.5
    links.new(geo.outputs['Position'],mot.inputs['Vector'])
    waves=n.new('ShaderNodeTexNoise')
    waves.location=(-866,-116)
    waves.inputs['Scale'].default_value=2.21
    waves.inputs['Detail'].default_value=3.3
    waves.inputs['Distortion'].default_value=.373
    links.new(scale.outputs[0],waves.inputs['Vector'])
    ramp=n.new('ShaderNodeValToRGB')
    ramp.location=(-602,446)
    for e,tint in zip(ramp.color_ramp.elements,[(.077,.103,.051,1),(.268,.247,.137,1)]):e.color=tint
    links.new(mot.outputs['Fac'],ramp.inputs[0])
    links.new(ramp.outputs[0],main.inputs['Base Color'])
    bump=n.new('ShaderNodeBump')
    bump.location=(-422,-116)
    bump.inputs['Distance'].default_value=.015
    bump.inputs['Strength'].default_value=.267
    links.new(waves.outputs['Fac'],bump.inputs['Height'])
    links.new(bump.outputs[0],main.inputs['Normal'])
    slot.link='OBJECT'
    slot.material=m
canal_finish()


materials={}
count=0;triangles=0;placed=0
objects={}
for data in info['parts']:
    key=data['name']
    me=D.meshes.new('125 '+key)
    me.from_pydata(data['points'],[],[f[:3] for f in data['faces']])
    ids={}
    slots=[]
    for f in data['faces']:
        material=f[3]
        if material not in ids:
            ids[material]=len(ids)
            if material not in materials:materials[material]=finish(material,info['colors'][material])
            me.materials.append(materials[material])
        slots.append(ids[material])
    me.polygons.foreach_set('material_index',slots)
    if 'uv' in data:
        uv=me.uv_layers.new(name='樱花')
        uv.data.foreach_set('uv',[v for f in data['faces'] for i in f[:3] for v in data['uv'][i]])
        me.polygons.foreach_set('use_smooth',[True]*len(slots))
    if me.validate(verbose=False):raise ValueError('Invalid mesh '+key)
    me.update()
    me['SG125 label']=key
    target=group(data['place'])
    triangles+=len(me.polygons)
    for i,(x,y,z,rot,sx,sy,sz) in enumerate(data['copies'] or [[0,0,0,0,1,1,1]]):
        ob=D.objects.new('125 '+key,me)
        target.objects.link(ob)
        ob.parent=north
        ob.matrix_parent_inverse=Matrix.Identity(4)
        ob.location=(x,y,z);ob.rotation_euler.z=rot;ob.scale=(sx,sy,sz)
        if 'spindle' in data['options']:
            period=data['options']['spindle']
            ob.rotation_euler.y=math.tau*((17*3600+10*60+41)%period)/period
            ob['SG125 每转秒数']=period
        if 'hand' in data['options']:
            ob.rotation_euler.x=-math.tau*((17*3600+10*60+41)%data['options']['hand'])/data['options']['hand']
        ob['SG125']=key;ob['SG125 instance']=i
        ob['no_collision']=True
        if not data['options'].get('shadow',True):ob.visible_shadow=False
        if 'note' in data['options']:ob['说明']=data['options']['note']
        if 'range' in data['options']:ob['漫游细节距离']=data['options']['range']
        count+=1;placed+=len(me.polygons)
        objects.setdefault(key,ob)
assert count==info['report']['objects'] and triangles==info['report']['triangles']
assert placed==info['report']['placed']
C.view_layer.update()
for key,ob in objects.items():
    assert not ob.hide_get() and ob.visible_get(),key
    assert (ob.matrix_world.translation-north.matrix_world@ob.location).length<.001,key
# Group the desk set and athletic equipment separately for optional renders.
# In the game they are only visible during their respective activities.
for optional in {p['place'] for p in info['parts'] if p['options'].get('optionsForGame')}:
    areas[optional].hide_render=True
    areas[optional].hide_viewport=True
S['SG125']=digest
S['SG125 几何']=[len(objects),count,triangles,placed,adjusted]
S['SG125 提示']='新增构件在 125 集合中。旧网格默认隐藏。校友回忆与公开影像辅助建模，细部尺寸为估算。'
# Retain the original 122 camera markers in place. These additional views
# are in the same local coordinate system as the browser's walkthrough.
views=json.loads(Path(__file__).with_name('cameras.json').read_text())
camera_group=collection('125  查看机位 · 从第 1221 帧开始',root,3)
last=max(marker.frame for marker in S.timeline_markers)
index=[]
for i,(title,x,y,z,yaw,pitch,fov) in enumerate(views,1):
    frame=last+10*i
    number=len(S.timeline_markers)+1
    name=f'{number:03}  {title}'
    cam=D.cameras.new(name)
    cam.lens=cam.sensor_width*9/16/(2*math.tan(math.radians(fov)*.5))
    cam.clip_start=.041
    cam.clip_end=1690.
    cam.display_size=.28
    ob=D.objects.new(name,cam)
    camera_group.objects.link(ob)
    ob.parent=north
    ob.matrix_parent_inverse=Matrix.Identity(4)
    ob.location=(x,y,z)
    ray=Vector((math.sin(yaw)*math.cos(pitch),math.cos(yaw)*math.cos(pitch),math.sin(pitch)))
    ob.rotation_euler=ray.to_track_quat('-Z','Y').to_euler()
    ob['125 取景帧']=frame
    ob['125 方向']=list(ray)
    marker=S.timeline_markers.new(name,frame=frame)
    marker.camera=ob
    index.append(f'第 {frame} 帧   {title}')
S.frame_end=last+10*len(views)
S.frame_set(1)
text=D.texts.new('125 先读 · 放学别走')
text.write("""重返善高 125 · 放学别走
嘉善高级中学北校区，时间以 2025 届初夏的回忆为准。

按小键盘 0 进入相机视角。时间轴下方输入帧号可直达新机位。
原版机位仍在第 1 至 1211 帧。附加机位每 10 帧一个。

"""+'\n'.join(index)+"""

编辑时请保留“北向校正”父物体。按集合查看新构件。
重用的桌椅、吊灯等共享网格。想单独改一件，可以先将它设为单用户。
119 被替换的原始网格放进隐藏备份集合。请勿同时显示两份，以免重面。
棋具、运动会相关道具、樱花和毕业手牌按可选集合单独存放。
Blender 里指针停在 17:10，网页会按游戏时间走。网页中的人物、比赛状态、
风中的纸飞机、栏杆反光、喷泉和校史长廊灯影等由程序实时绘制，两者有区别。

这是一份校友复原稿。体艺馆、校史馆、食堂、桥及校门周围的细部尺寸，
展板内容、座位排列等含估算。河边作业船和毕业道具是氛围设计。
可对照项目中的 REFERENCES-125.md 和 119 资料表继续校正。
""")
S['125 查看机位']=len(views)
C.view_layer.update()
C.preferences.filepaths.save_version=0
# Packed images keep both a UI path and a path per packed tile. Keep the
# portable archive independent of either workstation's source directories.
for image in D.images:
    if image.source!='FILE' or not image.filepath:
        continue
    assert len(image.packed_files)==1
    leaf='125-cherry.png' if image.name.startswith('125') else 'campus-print.png'
    # The fixed-size path arrays can retain bytes after the null terminator.
    # Write a non-personal value across the buffers before the short path.
    for label in ['//'+'_'*1017+'.png','//textures/'+leaf]:
        image.filepath_raw=label
        for tile in image.packed_files:
            tile.filepath=label
# Even unselected workspaces can retain file browser directories.
for screen in D.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type=='FILE_BROWSER' and space.params:
                space.params.directory=b'//'+b'_'*921
                space.params.directory=b'//'
for txt in D.texts:
    if txt.filepath:
        txt.filepath=''

destination.parent.mkdir(parents=True,exist_ok=True)
print('SG125 · export',len(objects),count,triangles,placed,flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(destination),compress=True,check_existing=False,relative_remap=False)
print('SG125 · file',destination.stat().st_size,digest,flush=True)
