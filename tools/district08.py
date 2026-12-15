"""Build two LODs of the exterior district from deduplicated OSM bbox exports."""
import json, math, sys, collections
from pathlib import Path
LAT,LON=30.8339,120.9331
R=3000; NEAR=1500; CELL=384
def en(n): return (n['lon']-LON)*95614,(n['lat']-LAT)*110856
def xy(p,precision=1):
 e,n=p; a=.205
 return [round(e*math.cos(a)-n*math.sin(a)-17,precision),round(e*math.sin(a)+n*math.cos(a)+111,precision)]
CENTER=xy((0,0))
nodes={};ways={}
paths=sorted(Path(sys.argv[1]).glob('area-*.json'))
if len(paths)!=16:raise SystemExit(f'Require all 16 inputs, got {len(paths)}')
for path in paths:
 for el in json.loads(path.read_text())['elements']:
  d=nodes if el['type']=='node' else ways if el['type']=='way' else None
  if d is not None and el.get('version',0)>=d.get(el['id'],{}).get('version',0):d[el['id']]=el
def pts(w):return [en(nodes[k]) for k in w['nodes']] if all(k in nodes for k in w['nodes']) else []
def area(p):return abs(sum(x*b-y*a for (x,y),(a,b) in zip(p,p[1:]+p[:1])))/2
def inside(e,n,p):return sum(1 for (x,y),(a,b) in zip(p,p[1:]+p[:1]) if (y>n)!=(b>n) and e<(a-x)*(n-y)/(b-y)+x)%2
campus=pts(ways[1301943900])
assert len(campus)>3
existing={1301943865,1301943866,1301943867}
highlights={
 1271623043:('嘉善体育馆',18,0),
 1301943864:('嘉善县体育中心',12,1),
 1301941056:('嘉善县全民健身中心',12,1),
 634190780:('财富广场',19,2),
 1268335234:('嘉善电视台',17,3),
 1333418176:('星座标',18,2),
 1344086018:('培润大厦',28,3),
 1351549614:('科创中心主楼',21,3),
 1301943858:('柳洲书院',13,3),
}
roadTypes={'motorway':15,'trunk':13,'primary':10,'secondary':8,'tertiary':6,'residential':4,'unclassified':4}
def clip(a,b,r):
 dx,dy=b[0]-a[0],b[1]-a[1]; A=dx*dx+dy*dy
 if A<=1e-10:return None
 B=2*(a[0]*dx+a[1]*dy); C=a[0]**2+a[1]**2-r*r; d=B*B-4*A*C
 if d<=0:return None
 lo=max(0,(-B-math.sqrt(d))/(2*A)); hi=min(1,(-B+math.sqrt(d))/(2*A))
 if lo>=hi:return None
 return [xy((a[0]+dx*t,a[1]+dy*t)) for t in [lo,hi]]
def clean(p,decimals):
 out=[]
 for z in p:
  v=xy(z,decimals)
  if not out or v!=out[-1]:out.append(v)
 if len(out)>1 and out[0]==out[-1]:out.pop()
 return out
def height(raw,default):
 try:
  x=float(raw.split()[0])
  return round(x,1) if 3<=x<=95 and "'" not in raw else default
 except (ValueError,TypeError,AttributeError,IndexError):return default
def tile(p):return f'{math.floor((p[0]-CENTER[0])/CELL)}_{math.floor((p[1]-CENTER[1])/CELL)}'
groups=collections.defaultdict(list);details=collections.defaultdict(list);roads=[];water=[];pins=[];campusProxy=[];count=0;direct=0;recent=0
for i,w in sorted(ways.items()):
 p=pts(w);t=w.get('tags',{})
 if len(p)<2:continue
 road=t.get('highway'); river=t.get('waterway')
 if road in roadTypes or river in ('river','canal','stream'):
  if river:dest=water;width={'river':26,'canal':14,'stream':5}[river];r=R
  else:dest=roads;width=roadTypes[road];r=R if road not in ('residential','unclassified') else NEAR
  for a,b in zip(p,p[1:]):
   seg=clip(a,b,r)
   if seg:dest.append([*seg,width])
 if not t.get('building') or t.get('building') in ('ruins','construction','proposed','roof') or p[0]!=p[-1] or len(p)<4 or i in existing:continue
 p=p[:-1]; a=area(p); e=sum(x for x,y in p)/len(p); n=sum(y for x,y in p)/len(p)
 if max(x*x+y*y for x,y in p)>R*R:continue
 if inside(e,n,campus):
  q=clean(p,1)
  if a>130 and len(q)>2:campusProxy.append([i,3,14,q])
  continue
 near=e*e+n*n<=NEAR*NEAR
 k=t['building'];label,h,kind=highlights.get(i,('',0, 4 if k in ('residential','apartments','house','detached','terrace') else 2 if k in ('retail','supermarket','commercial') else 3))
 historic=(w.get('timestamp') or '')[:10] <= '2025-06-30'
 if not label and (a < (45 if near else 125) or (not historic and not near and not t.get('name'))):continue
 fallback={0:18,1:12,2:13,3:10,4:(17 if k=='apartments' else 8)}[kind]
 lv=height(t.get('building:levels'),0)
 if not lv:
  try:lv=max(0,float(t.get('building:levels','0')))
  except ValueError:lv=0
 tagged=height(t.get('height'),0)
 h=tagged or (min(95,round(lv*3.25,1)) if lv else h or fallback)
 q=xy((e,n)); simple=clean(p,0); fine=clean(p,1)
 if len(simple)<3 or len(fine)<3:continue
 tile_id=tile(q); groups[tile_id].append([i,kind,h,simple]); count+=1;recent+=not historic
 if near:details[tile_id].append([i,kind,h,fine,int(historic),int(bool(tagged or lv))]);direct+=bool(tagged or lv)
 if label:pins.append({'id':i,'name':label,'center':q,'kind':kind})
assert len(pins)==len(highlights)
park=pts(ways[439866471])
park_boundary=clean(park,1)
assert len(park_boundary)>20
park_water=clean(pts(ways[1388707733]),1)
park_paths=[]
for pid in [1388707744,1388707745,1388707753,1388707754,1388707755,1388707756,1388707757,1388707758,1388707759,1388707760,1388707761,1388707762,1388707772,1388710770,1388710777,1388710780,1388710781,1388711391,1388711392]:
 way=ways.get(pid)
 if not way:continue
 q=pts(way)
 for a,b in zip(q,q[1:]):
  if math.dist(a,b)>.25:park_paths.append([xy(a),xy(b),3 if way['tags'].get('bridge') else 3.7,int(bool(way['tags'].get('bridge')))])
pins.append({'id':439866471,'name':'柳洲公园','center':[482,-56],'kind':5})
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
def dump(f,v): f.write_text(json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n')
for key,rows in details.items():dump(out/f'{key}.json',rows)
dump(out/'overview.json',dict(v=8,center=CENTER,radius=R,detailRadius=NEAR,cell=CELL,roads=roads,water=water,pins=pins,park=dict(boundary=park_boundary,water=park_water,paths=park_paths),campus=[xy(z) for z in campus[:-1]],campusProxy=campusProxy,coarse=groups,detail=list(details),coverage=dict(buildings=count,detail=sum(map(len,details.values())),heightTags=direct,uncertainDate=recent)))
print('Ways',len(ways),'buildings',count,'detail',sum(map(len,details.values())),'tiles',len(details),'roads',len(roads),'height tags',direct)
