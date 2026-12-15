import * as T from 'three';

// Local metres as in tools/district08.py; positive y is north-ish, world z=-y.
// OSM geometry © OpenStreetMap contributors (ODbL 1.0); no map images redistributed.
const ref='https://map.baidu.com/search/%E5%98%89%E5%96%84%20%E6%9F%B3%E6%B4%B2%E5%85%AC%E5%9B%AD%E8%A5%BF%E9%97%A8/';
const pano2022='@13463628.301602852,3589363.2268335,19z#panoid=0902450012221221163557101AI&panotype=street&heading=';
const arc=[[99.3,-73.5],[112.9,-71.1],[117.9,-72.3],[121.8,-76.2],[124.5,-82.8],[125.8,-89.1],
 [124.9,-93],[123.4,-99],[115.7,-105.1],[109.3,-107.2],[99.3,-108.8]];
const whiteHouse=[[124.9,-39.7],[129.3,-57],[140.3,-54.2],[136,-36.9]];
const eastCurb=109.67,railsX=110.33;
const gap=[-113.6,-106.1],railEnds=[-130.3,-42.2];
const boulder=[121.2,-66.25]; // Photographic placement estimate, not an OSM POI.
export const LIUZHOU_FRONT_EVIDENCE=Object.freeze({
  sources:[{date:'2022-12',url:ref+pano2022+'106.11&pitch=-1.55',shows:'沿街细竖杆金属围栏、南侧斑马线与栏口、北半铭石'},
   {date:'2022-12',url:ref+pano2022+'79.86&pitch=-1.55',shows:'铭石以北白房灰瓦、草地及树带'},
   {date:'2019-06',url:ref+'@13463763.801602852,3589331.2268335,19z#panoid=09024500121906011237160937K&panotype=street&heading=146.51&pitch=-1.34',shows:'灰色弧铺地、草坪石块和近南石球。路栏用更新的 2022 影像。'},
   {date:'2020-03',url:'https://map.baidu.com/poi/%E5%98%89%E5%96%84%E9%AB%98%E7%BA%A7%E4%B8%AD%E5%AD%A6-%E5%8C%97%E9%97%A8/@13463517.801602852,3588798.7268335,19z#panoid=0902450012200321084202824HC&panotype=street&heading=174.62&pitch=0.45',shows:'确认跨环东南路南支到石球前场的斑马线，勿与北支斑马线混淆'}],
  road:{ways:[1266184680,1266184687,1266184686],nodes:[2178675999,2178756566],center:[[99.3,-97],[99.3,-73.5]]},
  park:{way:439866471,walkway:1388707746,mapped:'2025-05-22',arc},
  house:{way:1388707735,mapped:'2025-05-22',outline:whiteHouse},
  crossing:{gap,southOfAxialPlaza:true,confidence:'2022 年同位影像有南侧斑马线与栏口；宽度及里程未实测，只画标线，不建立跨路或入园通行。'},
  marker:{xy:boulder,reading:'柳洲公园',arrangement:'right-to-left',placement:'estimated-from-view'},
  limits:'前场外观据 2022 年街景，2019 年斜视辅助辨认铺地；未核 2025 外观与道路宽度。铭石、树木、铺地细分及栏杆尺寸按画面估建，不复制照片、广告或文字风格。只绘制可见公园前场，未接园内轴线、步道桥，也未开放交通路口。',
  footprintLicense:'https://www.openstreetmap.org/copyright',
  navigation:false,
});

function view(name,eye,target){
 const [x,y,z]=target.map((a,i)=>a-eye[i]);
 return {name,eye,target,yaw:Math.atan2(x,y),pitch:Math.atan2(z,Math.hypot(x,y)),inspectionOnly:true};
}
// x,y,z tuples refer to the same global plan; convert to Three with (x,z,-y).
// These are static inspection camera positions, NOT valid movement spawns.
export const LIUZHOU_FRONT_VIEWS=[
 view('柳洲公园西前场 · 街口对照',[87.1,-91.2,1.95],[125,-89,1.53]),
 view('柳洲公园西前场 · 弧铺地与铭石',[113.35,-108,1.76],[121.2,-76.4,1.1]),
 view('柳洲公园西前场 · 铭石与白房',[107.3,-73.7,1.88],[125.5,-59.4,1.65]),
];

const mat=new T.MeshStandardMaterial({roughness:.88});
const p3=([x,y,h])=>new T.Vector3(x,h,-y);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function batches(group){
 const verts=[],inks=[],blocks=[],stones=[],crowns=[];
 const ink=new T.Color();
 function face(points,color){
  ink.set(color);
  for(let i=1;i<points.length-1;i++)for(const [x,y,h] of [points[0],points[i],points[i+1]]){
   verts.push(x,h,-y);inks.push(ink.r,ink.g,ink.b);
  }
 }
 function flat(poly,h,color,bottom=null){
  const p=poly.map(([x,y])=>new T.Vector2(x,y));
  if(T.ShapeUtils.isClockWise(p))p.reverse();
  const path=p.map(v=>[v.x,v.y,h]);
  for(const tri of T.ShapeUtils.triangulateShape(p,[]))face(tri.map(i=>path[i]),color);
  if(bottom!==null)for(let i=0;i<path.length;i++){
   const a=path[i],b=path[(i+1)%path.length];face([[...a.slice(0,2),bottom],[...b.slice(0,2),bottom],b,a],color);
  }
 }
 const box=(x,y,h,w,d,t,c,a=0)=>blocks.push([x,y,h,w,d,t,c,a]);
 function line(a,b,h,w,t,c){
  const [x,y]=a,[p,q]=b;
  box((x+p)*.5,(y+q)*.5,h,Math.hypot(p-x,q-y),w,t,c,Math.atan2(q-y,p-x));
 }
 const pebble=(x,y,h,w,d,t,c,a)=>stones.push([x,y,h,w,d,t,c,a]);
 const leaf=(x,y,h,w,d,t,c,a)=>crowns.push([x,y,h,w,d,t,c,a]);
 function finish(){
  const show=(geom,parts,name,solid=true)=>{
   if(!parts.length)return;
   const mesh=new T.InstancedMesh(geom,mat,parts.length),tmp=new T.Object3D();
   for(const [i,[x,y,h,w,d,t,c,a]] of parts.entries()){
    tmp.position.set(x,h,-y);tmp.rotation.y=a;tmp.scale.set(w,t,d);tmp.updateMatrix();
    mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,ink.set(c));
   }
   mesh.name=name;mesh.castShadow=solid;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  };
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(inks,3));geo.computeVertexNormals();
  const surface=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.92}));
  surface.name='柳洲 · 铺地与白房';surface.castShadow=surface.receiveShadow=true;group.add(surface);
  show(new T.BoxGeometry(1,1,1),blocks,'柳洲 · 栅栏与小构件');
  show(new T.IcosahedronGeometry(1,1),stones,'柳洲 · 石球与草坪石');
  show(new T.DodecahedronGeometry(1,1),crowns,'柳洲 · 树冠与种植',false);
 }
 return {face,flat,box,line,pebble,leaf,finish};
}

function ground(b){
 const {face,flat,box,line}=b;
 const gray=0xb1b4ae,light=0xbac0b9,shade=0x606664;
 // Render the east kerb / apron only; leave the roadway's surface to the
 // district junction. No guessed roadway or movement connection is built here.
 flat([[eastCurb,-134],[177,-134],[177,-28],[eastCurb,-28]],-.038,0x718952,-.33);
 for(const [lo,hi,depth] of [[-131,gap[0],.142],[gap[0],gap[1],.065],[gap[1],-41,.142]]){
  flat([[eastCurb,lo],[113.5,lo],[113.5,hi],[eastCurb,hi]],depth,gray,-.16);
  line([eastCurb,lo],[eastCurb,hi],depth-.041,.26,.082,light);
 }
 const fill=[[112.5,-109.75],[117,-109.1],[126,-106],[133.4,-100],[139.2,-92.57],
  [142.0,-86.5],[141.6,-79.0],[138,-73.23],[132.1,-67.97],[124.3,-63.5],[116.5,-62.0],[112.5,-61.6]];
 flat(fill,.138,gray,-.085);
 const curveBase=arc.filter(([x])=>x>109);
 // Slightly varied graceful curved bands traced against the mapped front arc.
 for(const [j,d,w] of [[0,0,.29],[1,2.84,.27],[2,5.51,.23]]){
  const samples=curveBase.map(([x,y],i)=>[Math.max(110.7,x+d*(.74+.26*Math.sin(i*.46))),y+(y+88.3)*d*.049]);
  for(let i=0;i<samples.length-1;i++){
   const p=samples[i],q=samples[i+1];
   const len=Math.hypot(q[0]-p[0],q[1]-p[1]),dx=-(q[1]-p[1])/len*w,dy=(q[0]-p[0])/len*w;
   const end=[Math.min(fill[5][0]-.2,q[0]),q[1]];
   flat([p,end,[end[0]+dx,end[1]+dy],[p[0]+dx,p[1]+dy]],.146+j*.0009,shade);
  }
 }
 const bands=[
  [114,-108.1],[117.1,-107.2],[119.6,-105.7],[122.5,-104.4],[124.1,-102.7],[125.0,-101],
  [126.7,-99.7],[129.3,-97.6],[131.1,-95.5]];
 for(const [i,[x,y]] of bands.entries())b.pebble(x,y,.295,.228+i%2*.028,.228,.234,[0x9a9588,0xb0a695,0x9b927f][i%3],i);
 // Fine paving seam lines are visual only, kept on the apron or inside the
 // plaza's bounded polygon. The ground texture is generated without imagery.
 for(let y=-128;y<-43;y+=1.31){
  if(y>=gap[0]&&y<=gap[1])continue;
  box(111.83,y,.145,3.6,.035,.004,0x929893);
 }
 for(let j=0;j<16;j++){
  const a=mix([114,-103],[117.5,-67.55],j/16),p=mix([120,-104.1],[124.6,-65.15],j/16);
  line(a,p,.141,.024,.003,0x979c94);
 }
 // In-lay pavement paint only. Does not build a continuous physical road.
 const marks=new T.Group();
 marks.name='柳洲 · 南侧斑马线（仅外观）';
 const g=new T.PlaneGeometry(.49,4.82);g.rotateX(-Math.PI/2);
 const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0xe5e1cb,roughness:.91,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),19),o=new T.Object3D();
 for(let i=0;i<19;i++){o.position.set(90.76+.995*i,.045,109.86);o.updateMatrix();m.setMatrixAt(i,o.matrix)}
 marks.add(m);
 return marks;
}
function edge(b){
 const {box,line,flat,pebble,leaf}=b;
 for(const [a,z] of [[railEnds[0],gap[0]],[gap[1],railEnds[1]]]){
  const n=Math.ceil((z-a)/2.86);
  for(let i=0;i<n;i++){
   const lo=a+(z-a)*i/n,hi=a+(z-a)*(i+1)/n;
   box(railsX,lo,.513,.091,.11,.778,0x858c86);
   for(const h of [.35,.803])line([railsX,lo],[railsX,hi],h,.04,.053,0x8d938d);
   const bars=Math.ceil((hi-lo)/.185);
   for(let j=1;j<bars;j++)box(railsX,lo+(hi-lo)*j/bars,.561,.024,.024,.437,0x848e89);
   if(i===n-1)box(railsX,hi,.513,.091,.11,.778,0x858c86);
  }
 }
 // Simple approach signal housings (no signal phase or motion implied).
 box(111.1,-105.56,1.21,.115,.122,2.283,0x5c5f58);
 box(111.1,-105.56,2.38,.27,.31,.529,0x4f5852);
 box(111,-105.73,2.37,.116,.021,.095,0x95aa98);
 for(const [x,y,s,i] of [
  [131,-125,1.1,6],[139,-119,1.21,9],[148,-110,1.13,3],[150,-118,1.25,5],
  [155,-125,1.16,4],[161,-103,1.07,8],[161,-126,1.21,5],[166,-115,1.2,10],
  [147,-44,.81,2],[166,-46,1.04,4],[150,-60,.93,5],[158,-57,1.01,8],[117,-54,.69,7],
  [170,-134,1.02,5],[175,-110,1.16,2],[169,-93,.94,11],[171,-83,.92,13],[173,-64,1.09,9]
 ]){
  box(x,y,2.3*s,.36*s,.33*s,4.76*s,0x655b45,i);
  box(x,y,.579,.372*s,.34*s,.91,0xb8b9aa,i);
  for(let k=0;k<6;k++){
   const a=(i+k)*1.93;
   leaf(x+2.85*Math.cos(a)*s,y+2.15*Math.sin(a)*s,(4.8+.42*k)*s,
    (2.57-.11*k)*s,(2.35-.061*k)*s,(1.25+.11*k)*s,[0x445e43,0x4c6745,0x536a46,0x465e40][(i+k)%4],a);
  }
 }
 for(const [x,y,s,c] of [[119,-50,.89,0x8b8b74],[117.7,-57.2,.69,0x807f6f],
  [135.5,-62.5,.72,0x878470],[137,-60.2,.59,0x999481],[137,-70,.55,0x909184],
  [120,-118.5,.81,0x8c887b],[123.5,-118.0,.56,0x778071],[117.5,-120.5,.64,0x727867]]){
  pebble(x,y,.09+s*.17,1.65*s,1.17*s,.61*s,c,s*2.62);
 }
 for(const [x,y,i] of [[125,-62,1],[126,-60,2],[117,-62,3],[133,-68,4],[144,-82,5],[138,-65,8],[118,-59,9],[121,-49,7],
  [141,-100,11],[143,-102,13],[122,-119,18],[124,-124,23],[130,-125,25]]){
  for(let j=0;j<3;j++){
   const th=(i+j)*2.1;
   leaf(x+.92*Math.cos(th),y+.85*Math.sin(th),.41+.06*j,.82,.69,.43,
    [0x667747,0x6a7f50,0x758952,0x58714c][(i+j)%4],j*1.04);
  }
 }
}

function house(b){
 const {face,flat}=b;
 const p=whiteHouse,gray=0xaaa99f,warm=0xd8d6ca,white=0xe7e3d4,dark=0x5b6260;
 flat(p,.235,gray,-.11);flat(p,3.47,warm,.235);
 const m=[(p[0][0]+p[2][0])*.5,(p[0][1]+p[2][1])*.5];
 const roof=p.map(a=>mix(m,a,1.084));
 const n=mix(roof[0],roof[3],.5),s=mix(roof[1],roof[2],.5);
 const e=3.58,h=5.28;
 const v=(q,z)=>[...q,z];
 // North/south white gable ends; roof axis is aligned to the mapped house.
 face([v(p[3],3.37),v(p[0],3.37),v(mix(p[0],p[3],.5),h-.16)],white);
 face([v(p[1],3.37),v(p[2],3.37),v(mix(p[1],p[2],.5),h-.16)],warm);
 function strip(points,color){
  const p=points.map(a=>new T.Vector2(...a)),clockwise=T.ShapeUtils.isClockWise(p);
  face(clockwise?points.slice().reverse():points,color);
 }
 strip([v(roof[0],e),v(roof[1],e),v(s,h),v(n,h)],0x4b5050);
 strip([v(roof[3],e),v(roof[2],e),v(s,h),v(n,h)],0x565b5b);
 for(const [a,z] of [[roof[0],roof[1]],[roof[3],roof[2]]]){
  for(let i=1;i<46;i++){
   const lo=(i-.18)/46,hi=(i+.18)/46;
   strip([v(mix(a,z,lo),e+.016),v(mix(a,z,hi),e+.016),
    v(mix(n,s,hi),h+.016),v(mix(n,s,lo),h+.016)],0x666b67);
  }
 }
 for(const [a,z] of [[roof[0],n],[n,roof[3]],[roof[1],s],[s,roof[2]]]){
  const ax=a===n||a===s?h:e,zx=z===n||z===s?h:e;
  strip([v(a,ax+.034),v(z,zx+.034),v(mix(m,z,1.012),zx+.026),
   v(mix(m,a,1.012),ax+.026)],0xc1bfb4);
 }
 // No accessible interior. Dark featureless recesses indicate doors and
 // windows observed in the historic silhouette rather than a floor plan.
 const a=p[0],z=p[1],out=t=>{const [x,y]=mix(a,z,t);return [x-.08,y-.020]};
 function west(l,r,low,high,c){face([v(out(l),low),v(out(r),low),v(out(r),high),v(out(l),high)],c)}
 for(const [l,r,low,high] of [[.10,.29,1.57,2.86],[.396,.537,.33,2.89],[.646,.84,1.42,2.85]]){
  west(l-.015,r+.015,low-.050,high+.085,0xaea99c);
  west(l,r,low,high,dark);
 }
}
function inscription(b){
 const {face,flat}=b;
 const [x,y]=boulder;
 const s=y-3.36,n=y+3.43;
 flat([[x-2.37,s-.49],[x+.8,s-.91],[x+3.82,s+.39],[x+3.36,n+.28],[x-.70,n+.53],[x-2.45,n-.54]],.165,0x728852);
 const front=(yy,h)=>[x-.95+.020*(yy-y)+.345*h,yy,h];
 const fs=front(s+.245,.22),fn=front(n-.155,.16);
 const hs=front(s+.37,1.58),hn=front(n-.18,1.84);
 const c0=front(y-1.91,1.76),c1=front(y+1.77,1.99);
 const pill=(t,h)=>{
  // Inscription and the flecks are on the irregular silhouette's front
  // plane, not a rectangular mesh with a rock-colored opaque background.
  const p=front(y+3.14-6.28*t,h);p[0]-=.012;return p;
 };
 const pts=[fn,fs,hs,c0,c1,hn].map(p=>p.slice());
 face(pts,0x575954);
 face([hs,[x+.52,s+.66,1.47],[x+1.08,y-1.2,1.88],[x+.87,y+1.62,1.93],c1,c0],0x62655d);
 face([c1,[x+.87,y+1.62,1.93],[x+.83,n-.19,1.63],hn],0x5d615b);
 face([hs,fs,[x+1.67,s+.32,.23],[x+.52,s+.66,1.47]].reverse(),0x494d49);
 face([fn,hn,[x+.83,n-.19,1.63],[x+1.36,n-.12,.21]].reverse(),0x5f625b);
 // Add only small irregular mineral flecks where the light letters do not sit.
 for(let i=0;i<56;i++){
  const t=(i*67%101)/101,h=.3+(i*17%47)*.03;
  if(h>.76&&h<1.38)continue;
  const dx=.013+(i%4)*.002,dh=.012+(i%3)*.004;
  const A=pill(t,h),B=pill(t+dx,h),C=pill(t+.007,h+dh);
  A[0]+=.005;B[0]+=.005;C[0]+=.005;
  face([A,B,C],i%4===0?0x7a7f74:0x656862);
 }
 return pill;
}
function letters(boulderSurface){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
 const c=canvas.getContext('2d');if(!c)return null;
 c.font='bold 170px KaiTi, STKaiti, "Noto Serif CJK SC", serif';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle='#c7cabe';
 for(const [i,char] of Array.from('园公洲柳').entries())c.fillText(char,128+i*256,132,218);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const point=(u,v)=>p3(boulderSurface(.08+u*.84,.71+.72*v)).toArray();
 const coords=[],uv=[];
 for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
  coords.push(...point(u,v));uv.push(u,v);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const o=new T.Mesh(g,new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.14,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
 o.name='铭石 · 柳洲公园';return o;
}
export function makeLiuzhouFront(scene,{showCrossing=true}={}){
 const group=new T.Group();group.name='柳洲公园 · 西侧公共前场';
 group.userData.evidence=LIUZHOU_FRONT_EVIDENCE;group.userData.views=LIUZHOU_FRONT_VIEWS;
 const b=batches(group),paint=ground(b);
 if(showCrossing)group.add(paint);
 edge(b);house(b);const sign=letters(inscription(b));b.finish();
 if(sign)group.add(sign);
 scene?.add(group);
 return group;
}
