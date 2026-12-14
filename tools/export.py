"""Export the edited Blender scene, reverting the presentation-only north rotation in memory.
The on-disk blend is never modified by this script.
"""
import bpy, os, collections, json
from pathlib import Path
import numpy as np
from mathutils import Vector
D=bpy.data
S=bpy.context.scene
base=str(Path(__file__).resolve().parents[1]/'docs'/'assets')
north=next(obj for obj in S.objects if obj.name.startswith('北向校正'))
north.rotation_euler.z=0
bpy.context.view_layer.update()
import gzip,struct
# Packed world-space triangle batches; separate shared vegetation prototypes
rng2=np.random.default_rng(21)
materials=list(D.materials)
def surf(m):
 label=m.name;k=0
 if '窗玻璃' in label:k=1
 if label.startswith(('01 /','02 /','陶面砖')):k=2
 if label.startswith(('03 /','04 /','05 /','校门铺装','步道')):k=3
 if label.startswith(('道路','塑胶','跑道','球场')):k=4
 if label.startswith(('草坪','绿地')):k=5
 if label.startswith(('灯光','刻度')):k=6
 if label.startswith(('河道')):k=7
 if label.startswith(('榉叶','樟叶','樱花','红叶')):k=8
 if label.startswith(('庭院','家具')):k=9
 if label.startswith('水磨石'):k=10
 if label.startswith('屏幕 · 靛蓝'):k=11
 return [*list(m.diffuse_color[:3]),k]
groups=collections.defaultdict(list);plants=collections.defaultdict(list)
for o in S.objects:
 if o.type!='MESH' or o.hide_render:continue
 if o.data.name.startswith(('榉树','香樟','染井樱','黄杨','女贞','红叶','背景林')):
  plants[o.data.name].append(np.round(np.array(o.matrix_world),5).reshape(-1).tolist());continue
 m=o.data
 if not len(m.polygons):continue
 p=o.matrix_world@Vector(np.mean(o.bound_box,axis=0))
 groupname=(round(p.x/36),round(p.y/36),int(len(m.polygons)>16000),o.name.startswith(('内庭梯段','宽梯踏步','报告厅地台')))
 groups[groupname].append(o)
def gettri(m,ma=None):
 m.calc_loop_triangles();num=len(m.loop_triangles)
 indices=np.empty(num*3,np.int32);m.loop_triangles.foreach_get('vertices',indices)
 coords=np.empty(3*len(m.vertices),np.float32);m.vertices.foreach_get('co',coords);coords=coords.reshape(-1,3)
 if ma is not None:coords=coords@ma[:3,:3].T+ma[:3,3]
 idx=np.empty(num,np.int32);m.loop_triangles.foreach_get('material_index',idx)
 mats=np.array([materials.index(x) if x else 0 for x in m.materials] or [0])
 return coords[indices].reshape(-1,3,3),mats[idx]
outbuf=[];blocks=[]
def pack(tri,mid,tree='',skip=False):
 z=np.empty((len(mid),10),np.int32)
 z[:,:9]=np.round(tri.reshape(-1,9)*1000).astype(np.int32);z[:,9]=mid
 outbuf.append(z.tobytes());blocks.append([len(mid),tree,skip])
for key,objs in groups.items():
 acc=[gettri(o.data,np.array(o.matrix_world)) for o in objs]
 pack(np.concatenate([t for t,m in acc]),np.concatenate([m for t,m in acc]),skip=key[3])
for key in plants:
 me=D.meshes[key];tri,mid=gettri(me)
 # preserve original branch network and subsample groups of leaves
 dims=tri.max(axis=1)-tri.min(axis=1)
 inds=np.array([('树皮' in m.name) for m in materials])[mid]
 for lod in [0,1]:
  maxleaf=(1400,285)[lod] if len(tri)>4000 else (145,48)[lod]
  wood=inds & ((np.min(tri[:,:,2],axis=1)<(np.max(tri[:,:,2])*(.51 if not lod else .31))) | (np.max(dims,axis=1)>(.76,1.4)[lod])) if len(tri)>4000 else inds & (np.max(dims,axis=1)>.35)
  leaves=~inds;sel=np.where(leaves)[0];pick=rng2.choice(sel,min(maxleaf,len(sel)),replace=False)
  leaftri=tri[pick];cen=leaftri.mean(axis=1,keepdims=True)
  scl=min(10.4,(len(sel)/len(pick))**.5*1.58)
  leaftri=cen+(leaftri-cen)*scl
  # limit silhouette of individual clusters
  maxsize=(.83 if lod==0 else 1.32) if len(tri)>4000 else (.19 if not lod else .34)
  leaftri=cen+(leaftri-cen)*np.minimum(maxsize/np.maximum(np.ptp(leaftri,axis=1).max(axis=1),.0001),1)[:,None,None]
  pack(np.concatenate([tri[wood],leaftri]),np.concatenate([mid[wood],mid[pick]]),key+'|'+str(lod))
  print(key,lod,len(pick),np.count_nonzero(wood))
meta=json.dumps(dict(mats=[surf(m) for m in materials],blocks=blocks,plants=plants),separators=(',',':')).encode()
with gzip.open(base+'/world.bin','wb',compresslevel=5) as wr:wr.write(struct.pack('<I',len(meta))+meta+b' '*(-len(meta)%4)+b''.join(outbuf))
print('mesh blocks/triangles',len(blocks),sum(b[0] for b in blocks),os.path.getsize(base+'/world.bin'))

