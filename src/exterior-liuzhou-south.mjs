import * as T from 'three';

// Independent prototype: no changes to v16; no street crossing or northern arm.
// Components use district08 metres ([x, northAxis, elevation] -> [x,elevation,-northAxis]).
const streetPhoto='https://map.baidu.com/search/%E5%98%89%E5%96%84%20%E6%9F%B3%E6%B4%B2%E5%85%AC%E5%9B%AD%E8%A5%BF%E9%97%A8/@13463611.301602852,3589310.7268335,19z#panoid=0902450012221221112050539AI&panotype=street&heading=262.93&pitch=-1.58';
export const SOUTH_AXIS=[[124.9,-93],[162.2,-84.9],[163.9,-89.8],[167.9,-93.2],[173.6,-94],
 [179.3,-91.9],[182.9,-87.9],[184.6,-84.4],[185,-79.5],[235.4,-67.8],[256.5,-63]];
export const SOUTH_JOINS=Object.freeze({
 front:{node:12854839372,xy:SOUTH_AXIS[0],joins:[1388707746,1388707750]},
 westAbutment:{node:12854839370,xy:SOUTH_AXIS[9],joins:[1388707750,1388707749]},
 eastAbutment:{node:12854839371,xy:SOUTH_AXIS[10],joins:[1388707749,1388707753]},
});
const bankW=[[238,-100.4],[237.1,-85],[245.9,-79.6],[242.8,-65.1],[238.9,-64.4],[235.7,-48.7],[238.18,-34]];
const bankE=[[252.79,-100.4],[252.8,-99.4],[253.2,-68.4],[248.6,-44],[250.2,-40.9],[250.21,-34]];
export const SOUTH_EVIDENCE=Object.freeze({
 mapEdited:'2025-05-22',ways:[1388707750,1388707749],shoreWay:1271633634,source:'https://www.openstreetmap.org/copyright',
 river:'徐家港',joins:SOUTH_JOINS,photo:{date:'2022-12',url:streetPhoto,shows:'园内西望的宽浅灰铺石、深色边带、树池及刷白的树干。看不清桥的尺度、完整护栏，后者估建。'},
 estimate:'园内路径和小桥东西接口可由 2025 底图核对。桥面高度、宽度、坡度、石栏、铺装分格与轴中段植被均为估建；未与园外/校园或北支连通，也未声称复现 2025 通行条件。',
});
const norm=(x,y)=>{const h=Math.hypot(x,y);return [x/h,y/h]};
const ds=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
const pathLength=SOUTH_AXIS.slice(1).reduce((s,q,i)=>s+ds(SOUTH_AXIS[i],q),0);
const bridgeLength=ds(SOUTH_AXIS[9],SOUTH_AXIS[10]);
const bridgeStart=pathLength-bridgeLength;
const halfWidth=2.15,bodyClearance=.4,edgeHeight=.142,crest=.48;
export const SOUTH_LENGTH=Object.freeze({full:pathLength,bridge:bridgeLength,prior:bridgeStart,wet:bridgeLength*(.8037696491097365-.3605336159336724)});
export const SOUTH_PROFILE=Object.freeze({fullWidth:2*halfWidth,safeWidth:2*(halfWidth-bodyClearance),
  start:edgeHeight,landing:edgeHeight,crest,maximumGrade:Math.PI*(crest-edgeHeight)/bridgeLength});
const level=s=>edgeHeight+(s<bridgeStart?0:(crest-edgeHeight)*Math.sin(Math.PI*(s-bridgeStart)/bridgeLength)**2);
const mix=(p,q,f)=>p.map((v,i)=>v+(q[i]-v)*f);
const axes=SOUTH_AXIS.map((p,i)=>[p,i?norm(p[0]-SOUTH_AXIS[i-1][0],p[1]-SOUTH_AXIS[i-1][1]):null,
 i<SOUTH_AXIS.length-1?norm(SOUTH_AXIS[i+1][0]-p[0],SOUTH_AXIS[i+1][1]-p[1]):null]);
let s=0;const spine=[];
for(let i=0;i<axes.length-1;i++){
 const [p,a,b]=axes[i],[q]=axes[i+1],L=ds(p,q),n=Math.ceil(L/.81);
 const u=a??b;const offset=[-u[1]-b[1],u[0]+b[0]];
 const F=1+u[0]*b[0]+u[1]*b[1]; // miter section at surveyed polyline nodes
 spine.push({p,s,d:offset.map(v=>v/F)});
 for(let j=1;j<n;j++)spine.push({p:mix(p,q,j/n),s:s+j*L/n,d:[-b[1],b[0]]});
 s+=L;
}
spine.push({p:SOUTH_AXIS.at(-1),s,d:[-axes.at(-1)[1][1],axes.at(-1)[1][0]]});
const on=(a,l,h=level(a.s))=>[a.p[0]+a.d[0]*l,a.p[1]+a.d[1]*l,h];
const SOUTH_DECK={beds:[],edges:[]};
const from=(x,y,a,b,c)=>{
 const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
 const w=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d;
 const v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d,u=1-w-v;
 return Math.min(w,v,u)>=-1e-7?w*a[2]+v*b[2]+u*c[2]:null;
};
function makeCrossSections(band,hw){
 for(let i=1;i<spine.length;i++){
  const [a,b]=[spine[i-1],spine[i]];
  band.push([on(a,-hw),on(b,-hw),on(b,hw),on(a,hw)]);
 }
}
makeCrossSections(SOUTH_DECK.beds,halfWidth);
makeCrossSections(SOUTH_DECK.edges,halfWidth-bodyClearance);
export function liuzhouSouthFloor(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<124||x>257.7||y> -59||y< -96.7)return null;
 for(const [a,b,c,d] of SOUTH_DECK.edges){
  if(x<Math.min(a[0],b[0],c[0],d[0])||x>Math.max(a[0],b[0],c[0],d[0])||
     y<Math.min(a[1],b[1],c[1],d[1])||y>Math.max(a[1],b[1],c[1],d[1]))continue;
  const h=from(x,y,a,b,c)??from(x,y,a,c,d);
  if(h!==null)return h;
 }
 return null;
}
export const liuzhouSouthAllowed=(x,y)=>liuzhouSouthFloor(x,y)!==null;

export const SOUTH_VIEWS=[
 {eye:[129,-92,1.75],toward:[161,-85,1.52],title:'南轴东向 · 离开西前场'},
 {eye:[220.3,-71.31,1.78],toward:[245.2,-65.57,1.62],title:'徐家港南步桥 · 西岸'},
 {eye:[254.8,-63.6,1.86],toward:[234,-68.01,1.74],title:'徐家港南步桥 · 回望西岸'},
];
const P=([x,y,h])=>new T.Vector3(x,h,-y);
export function makeLiuzhouSouth(scene,{makeShore=true}={}){
 const g=new T.Group();g.name='柳洲公园南轴 · 独立原型';g.userData.evidence=SOUTH_EVIDENCE;
 const pts=[],rgb=[],ink=new T.Color(),blocks=[],crowns=[],waters=[];
 function face(p,c,kind=0){
  const value=ink.set(c);
  for(let j=1;j<p.length-1;j++)for(const q of [p[0],p[j],p[j+1]]){
   (kind?waters:pts).push(q[0],q[2],-q[1]);if(!kind)rgb.push(value.r,value.g,value.b);
  }
 }
 function flat(p,h,c,kind=0){
  let a=p.map(([x,y])=>new T.Vector2(x,y));
  if(T.ShapeUtils.isClockWise(a))a=a.reverse();
  for(const tri of T.ShapeUtils.triangulateShape(a,[]))face(tri.map(i=>[a[i].x,a[i].y,h]),c,kind);
 }
 const base=[0xabaea6,0xa6a99f,0xa9aaa2,0xadafa8];
 for(let i=1;i<spine.length;i++){
  const a=spine[i-1],b=spine[i],bridge=a.s>=bridgeStart-1e-5;
  for(const [lo,hi,k] of [[-halfWidth,-1.77,1],[-1.77,-1.67,2],[-1.67,-.53,0],
   [-.53,-.506,3],[-.506,.55,0],[.55,.573,3],[.573,1.67,0],[1.67,1.77,2],[1.77,halfWidth,1]]){
   face([on(a,lo),on(b,lo),on(b,hi),on(a,hi)],k===1?0xa0a296:k===2?0x666e69:k===3?0x848c84:base[i%4]);
  }
  if(i%2===0){
   const u={p:mix(a.p,b.p,.975),d:mix(a.d,b.d,.975),s:a.s+(b.s-a.s)*.975};
   face([on(u,-halfWidth,level(u.s)+.0005),on(b,-halfWidth,level(b.s)+.0005),
    on(b,halfWidth,level(b.s)+.0005),on(u,halfWidth,level(u.s)+.0005)],0x90948b);
  }
  if(!bridge)continue;
  const [L,R,NR,NL]=SOUTH_DECK.beds[i-1];
  face([L,NL,[...NL.slice(0,2),NL[2]-.263],[...L.slice(0,2),L[2]-.263]],0xa1a397);
  face([NR,R,[...R.slice(0,2),R[2]-.263],[...NR.slice(0,2),NR[2]-.263]],0xb0ada0);
  for(const dir of [-1,1]){
   // Estimated low solid curb + three horizontal members with pale stone
   // end pillars. The mapped bridge has no archived rail measurement.
   for(const [y,w,h,c] of [[.122,.24,.20,0xa9a99e],[.447,.07,.086,0x737a74],
      [.713,.073,.087,0x68766d],[.985,.17,.119,0xb8b8ad]]){
    const p=on(a,dir*(halfWidth-.092),level(a.s)+y),q=on(b,dir*(halfWidth-.092),level(b.s)+y);
    const mid=P(mix(p,q,.5)),d=P(q).sub(P(p));
    const Q=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),d.clone().normalize());
    blocks.push({mid,scale:[d.length()+.015,h,w],Q,c});
   }
   if(i%2===0||i===spine.length-1){
    const p=on(b,dir*(halfWidth-.09),level(b.s)+.584);
    blocks.push({mid:P(p),scale:[.20,1.045,.20],Q:null,c:0x92978c});
   }
  }
 }
 // Cover the 32-bit geometry cap without widening the collision. The
 // 12-mm seam strips are an overlap allowance for independent render meshes.
 for(const [a,q] of [[spine[0],spine[1]],[spine.at(-1),spine.at(-2)]]){
  const v=norm(a.p[0]-q.p[0],a.p[1]-q.p[1]);
  const b={p:a.p.map((p,i)=>p+v[i]*.012),s:a.s,d:a.d};
  const c={p:a.p.map((p,i)=>p-v[i]*.012),s:a.s,d:a.d};
  const U=[on(c,-halfWidth,level(a.s)+.0004),on(b,-halfWidth,level(a.s)+.0004),on(b,halfWidth,level(a.s)+.0004),on(c,halfWidth,level(a.s)+.0004)];
  if(T.ShapeUtils.isClockWise(U.map(z=>new T.Vector2(...z))))U.reverse();
  face(U,0xabaea6);
 }
 if(makeShore){
  flat([...bankW,...bankE.slice().reverse()],-.985,0x4f8680,1);
  flat([[124,-100.4],...bankW,[124,-34]],-.069,0x778755);
  flat([...bankE,[269,-34],[269,-100.4]],-.065,0x829464);
  for(const bank of [bankW,bankE])for(let i=1;i<bank.length;i++){
   const a=bank[i-1],b=bank[i],p=[...a,-.973],q=[...b,-.973],s=[...a,-.065],r=[...b,-.065];
   face([p,q,r,s],0x899382);face([s,r,q,p],0x899382);
  }
 }
 for(const [x,y,i] of [[140,-96.3,4],[149,-94.3,13],[150,-81.6,5],[158,-78.8,10],
  [168,-100.0,11],[176,-105,4],[181,-68.2,9],[193,-84,6],[197,-71.6,12],
  [207,-78.8,11],[207,-68,7],[222,-80,3],[227,-63.1,4]]){
  if(liuzhouSouthAllowed(x,y))throw Error('decoration invades southern path '+[x,y]);
  flat([[x-.59,y-.6],[x+.59,y-.6],[x+.59,y+.6],[x-.59,y+.6]],.115,0x6a6a56);
  const height=i%4*.39+4.2;
  blocks.push({mid:P([x,y,height/2]),scale:[.32,height,.32],Q:null,c:0x5d4f41});
  blocks.push({mid:P([x,y,.61]),scale:[.333,1.17,.333],Q:null,c:0xc2c4b8});
  for(let j=0;j<4;j++){
   const th=i+j*2.4;
   crowns.push({mid:P([x+1.1*Math.sin(th),y+1.42*Math.cos(th),height*.87+j*.63]),
    scale:[1.74+j*.11,1.55+j*.07,1.56+j*.1],Q:null,c:[0x4e6845,0x526b41,0x58764a,0x64814d][(j+i)%4]});
  }
 }
 for(const [name,p,c] of [['铺石与驳岸',pts,null],['徐家港水面',waters,0x5e8e8c]]){
  if(!p.length)continue;
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(p,3));
  if(c===null)m.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  m.computeVertexNormals();
  const mesh=new T.Mesh(m,new T.MeshStandardMaterial({color:c??0xffffff,vertexColors:c===null,roughness:.91}));
  mesh.name=name;mesh.receiveShadow=true;g.add(mesh);
 }
 const mat=new T.MeshStandardMaterial({roughness:.85});
 for(const [name,Geometry,list] of [['构件',new T.BoxGeometry(1,1,1),blocks],['树冠',new T.IcosahedronGeometry(1,0),crowns]]){
  const m=new T.InstancedMesh(Geometry,mat,list.length),o=new T.Object3D();
  for(const [i,{mid,scale,Q,c}] of list.entries()){
   o.position.copy(mid);o.scale.set(...scale);if(Q)o.quaternion.copy(Q);else o.quaternion.identity();
   o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,ink.set(c));
  }
  m.name=name;m.computeBoundingSphere();m.receiveShadow=true;g.add(m);
 }
 scene?.add(g);return g;
}
