"""Independent integrity and camera checks after re-opening a 125 blend."""
import bpy, sys, json, hashlib
from mathutils import Vector
from pathlib import Path
s=bpy.context.scene
args=sys.argv[sys.argv.index('--')+1:]
raw=Path(args[0]).read_bytes()
assert s['SG125']==hashlib.sha256(raw).hexdigest()
data=json.loads(raw)
report=data['report']
assert list(s['SG125 几何'])[:4]==[report[k] for k in ('meshes','objects','triangles','placed')]
assert not bpy.data.libraries
images=[im for im in bpy.data.images if im.source=='FILE' and im.filepath]
assert all(im.packed_file for im in images),[i.filepath for i in images if not i.packed_file]
for screen in bpy.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type=='FILE_BROWSER' and space.params:
                assert b'Users' not in space.params.directory
                assert b'/home/' not in space.params.directory
for im in images:
    assert im.filepath.startswith('//textures/') and '..' not in im.filepath
    assert all(tile.filepath==im.filepath for tile in im.packed_files)
assert not [t.name for t in bpy.data.texts if t.use_module]
obj=[o for o in s.objects if 'SG125' in o]
assert len(obj)==report['objects']
models={o.data for o in obj}
assert len(models)==report['meshes']
assert sum(len(m.polygons) for m in models)==report['triangles']
assert all(m.materials and all(m.materials) for m in models)
assert all(o.parent and o.parent.name.startswith('北向校正') for o in obj)
for row in data['replacements']:
    o=bpy.data.objects[row[4]]
    assert o.hide_viewport and o.hide_render and not o.visible_get()
cams=[o for o in s.objects if '125 取景帧' in o]
assert len(cams)==s['125 查看机位'] and s.frame_end==1211+len(cams)*10
assert len(s.timeline_markers)==122+len(cams)
for o in cams:
    n=o['125 取景帧']
    assert any(m.frame==n and m.camera==o for m in s.timeline_markers)
    assert (o.rotation_euler.to_matrix()@Vector((0,0,-1))-Vector(o['125 方向'])).length<.0001
# Validate camera switching on the actual timeline and do not save any changes.
for n in (1,1221,1251,s.frame_end):
    s.frame_set(n)
    assert s.camera==next(m.camera for m in s.timeline_markers if m.frame==n)
    print('CAMERA',n,s.camera.name,flush=True)
print('PASS · SG125',len(s.objects),'objects total,',len(obj),'new,',len(models),'meshes,',len(images),'packed images,',len(cams),'new cameras,',s['SG125'])
