"""Build open-data exterior footprints from an OSM map API JSON snapshot."""
import json, math, sys
from datetime import date
LAT,LON=30.8339,120.9331
R=1000
raw=json.load(open(sys.argv[1]))
elements=raw['elements']; nodes={e['id']:e for e in elements if e['type']=='node'}
ways={e['id']:e for e in elements if e['type']=='way'}
def en(n):
 return ((n['lon']-LON)*95614,(n['lat']-LAT)*110856)
def xy(p):
 e,n=p; a=.205
 return [round(e*math.cos(a)-n*math.sin(a)-17,2),round(e*math.sin(a)+n*math.cos(a)+111,2)]
def pts(w):
 return [en(nodes[k]) for k in w['nodes'] if k in nodes]
def area(p):
 return abs(sum(x*b-y*a for (x,y),(a,b) in zip(p,p[1:]+p[:1])))/2
def inside(e,n,p):
 return sum(1 for (x,y),(a,b) in zip(p,p[1:]+p[:1]) if (y>n)!=(b>n) and e<(a-x)*(n-y)/(b-y)+x)%2
campus=pts(ways[1301943900])
# These footprints are already represented by the campus model, not a second district layer.
existing={1301943865,1301943866,1301943867}
# Subject names and silhouettes can be corroborated independently; Heights are conceptual.
highlights={
 1271623043:('嘉善体育馆',18,'arena'),
 1301943864:('嘉善县体育中心',12,'hall'),
 1301941056:('嘉善县全民健身中心',12,'hall'),
 634190780:('财富广场',19,'retail'),
 1268335234:('嘉善电视台',17,'public'),
 1333418176:('星座标',18,'retail'),
 1344086018:('培润大厦',28,'public'),
 1351549614:('科创中心主楼',21,'public'),
}
buildings=[]; roads=[]
roadTypes={'primary':10,'secondary':8,'tertiary':6,'residential':4,'unclassified':4}
roadNames={'人民大道','施家南路','晋阳东路','环东南路','体育路','嘉善大道','长胜路','晋阳西路','白水塘路'}
def clip(a,b):
 dx,dy=b[0]-a[0],b[1]-a[1]; A=dx*dx+dy*dy
 if A<=1e-10:return None
 B=2*(a[0]*dx+a[1]*dy); C=a[0]**2+a[1]**2-R*R; d=B*B-4*A*C
 if d<=0:return None
 lo=max(0,(-B-math.sqrt(d))/(2*A)); hi=min(1,(-B+math.sqrt(d))/(2*A))
 if lo>=hi:return None
 return [xy((a[0]+dx*t,a[1]+dy*t)) for t in [lo,hi]]
for i,w in ways.items():
 p=pts(w); t=w.get('tags',{})
 if len(p)<2:continue
 if t.get('name') in roadNames and t.get('highway') in roadTypes:
  for a,b in zip(p,p[1:]):
   seg=clip(a,b)
   if seg: roads.append([*seg,roadTypes[t['highway']]])
 if not t.get('building') or p[0]!=p[-1] or len(p)<4 or i in existing:continue
 p=p[:-1]
 e=sum(x for x,y in p)/len(p); n=sum(y for x,y in p)/len(p)
 if max(x*x+y*y for x,y in p)>R*R or inside(e,n,campus) or area(p)<60:continue
 k=t['building']
 historic=(w.get('timestamp') or '9999')[:10] <= '2025-06-30'
 if i in highlights:label,h,kind=highlights[i]
 elif ((t.get('name') and area(p)>350) or area(p)>800) and historic:
  label=''; kind='retail' if k in ('retail','supermarket') else 'public'; h=11 if k=='university' else 9
 elif historic and k in ('residential','apartments','house'):
  label='';h=8 if k!='apartments' else 16;kind='residential'
 else:continue
 if i not in highlights and t.get('height'):
  try:h=max(3,min(90,float(t['height'])))
  except ValueError:pass
 buildings.append({'id':i,'name':label,'h':h,'kind':kind,'datedMap':historic,'center':xy((e,n)),'poly':[xy(q) for q in p]})
buildings.sort(key=lambda d:(not d['name'],d['id']))
assert set(highlights)=={d['id'] for d in buildings if d['name']}
print(json.dumps({'center':xy((0,0)),'radius':R,'campus':[xy(q) for q in campus[:-1]],'buildings':buildings,'roads':roads},ensure_ascii=False,separators=(',',':')))
