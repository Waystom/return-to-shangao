import * as T from 'three';
import {footprint} from './east-footprints.mjs';

// Isolated follow-up prototype; no changes to v18 or previous prototype.
// District projection uses (x, height, -y). OSM geometry © contributors, ODbL 1.0.
const map='https://map.baidu.com/search/%E5%98%89%E5%96%84%20%E6%9F%B3%E6%B4%B2%E5%85%AC%E5%9B%AD%E8%A5%BF%E9%97%A8/@13463611.301602852,3589310.7268335,19z#panoid=';
const photos=['0902450012221221112050539AI','0902450012221221112052789AI','0902450012221221112055508AI',
 '0902450012221221112100805AI','0902450012221221112104056AI','0902450012221221112107639AI'];
export const EAST_APRON_AXIS=[[256.5,-63],[261.8,-61.9],[268.4,-68.1],[292.2,-62.7]];
const last=EAST_APRON_AXIS.at(-1),prev=EAST_APRON_AXIS.at(-2);
const len=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]),mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
const line=(p,q)=>{const l=len(p,q);return [(q[0]-p[0])/l,(q[1]-p[1])/l];};
const t=line(prev,last),side=[-t[1],t[0]];
const add=(p,d,u)=>p.map((v,i)=>v+d[i]*u);
const lerp=(a,b,u)=>a+(b-a)*u;
const gate=add(last,t,4.85),H=.142;
export const EAST_APRON_EVIDENCE=Object.freeze({
 mapEdited:'2025-05-22',license:'https://www.openstreetmap.org/copyright',ways:[1388707753,1388707755],
 nodes:[12854839371,12854839384,12854839389,12854839390],
 mapOnlyBeyond:[296.6,-57.4],facades:Object.keys(footprint).map(Number),
 date:'2022-12',photos:photos.map((id,i)=>({id,url:map+id+'&panotype=street&heading='+[86.10,86.10,86.57,134.77,82.54,82.54][i]+'&pitch=-0.32'})),
 stop:{xy:last,photoGateEstimate:gate,why:'末屏见闭合黑栅、黄框叉线、灰中带、红褐地砖、低树池、圆盘灯。精确门点无法从全景地图视口读取；可走端点提前截在 OSM 12854839390。'},
 confidence:'2022 连续全景支持步桥东端、砖场和门前外貌；2025 底图支持路径/房屋轮廓，不支持开放时段、入口或 2025 年外观。面宽、高差、栅栏与树池位置估建。模型无越门通行、无北侧分岔，无室内或建筑功能。',
});
export const EAST_APRON_LENGTH=EAST_APRON_AXIS.slice(1).reduce((l,p,i)=>l+len(EAST_APRON_AXIS[i],p),0);
export const EAST_APRON_VIEWS=[
 {title:'徐家港桥东 · 灰铺接砖面',eye:[257.4,-62.81,1.795],target:[266.3,-66.05,1.52]},
 {title:'桥东砖场 · 回望步桥',eye:[271.7,-67.35,1.795],target:[249.6,-64.57,1.55]},
 {title:'桥东砖场 · 栅门外',eye:[287.1,-63.86,1.795],target:[...gate,1.06]},
].map(v=>{
 const d=v.target.map((x,i)=>x-v.eye[i]);
 return {...v,yaw:Math.atan2(d[0],d[1]),pitch:Math.atan2(d[2],Math.hypot(d[0],d[1]))};
});
const smooth=p=>p*p*(3-2*p),clamp=x=>Math.max(0,Math.min(1,x));
const before=[235.4,-67.8],plan=EAST_APRON_AXIS;
const length=plan.slice(1).map((p,i)=>len(plan[i],p));
const spine=[];let travel=0;
const prep=(p,s,normal)=>({p,s,normal,width:lerp(2.15,4.45,smooth(clamp((s-.6)/18)))});
const mt=i=>{
 const p=plan[i],v=line(i?plan[i-1]:before,p);
 if(i===0||i===plan.length-1)return [-v[1],v[0]];
 const q=plan[i+1],f=line(p,q);
 return [-v[1]-f[1],v[0]+f[0]].map(x=>x/(1+v[0]*f[0]+v[1]*f[1]));
};
for(let i=0;i<plan.length-1;i++){
 const [p,q]=[plan[i],plan[i+1]],m=mt(i),z=mt(i+1);
 spine.push(prep(p,travel,m));
 const n=Math.ceil(length[i]/.6);
 for(let j=1;j<n;j++)spine.push(prep(mix(p,q,j/n),travel+length[i]*j/n,mix(m,z,j/n)));
 travel+=length[i];
}
spine.push(prep(last,travel,mt(plan.length-1)));

const Q=(a,offset,h=H)=>[...add(a.p,a.normal,offset),h];
const inside=(x,y,p)=>{
 for(let i=0;i<p.length;i++){
  const [a,b]=p[i],[u,v]=p[(i+1)%p.length],d=(u-a)*(y-b)-(v-b)*(x-a);
  if(d< -1e-7)return false;
 }
 return true;
};
const slices=spine.slice(1).map((b,i)=>{
 const a=spine[i],w=r=>r.width-.4;
 const p=[Q(a,-w(a)),Q(b,-w(b)),Q(b,w(b)),Q(a,w(a))];
 const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]);
 return {p,bounds:[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)]};
});
export function liuzhouEastApronFloor(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<255.9||x>293.2||y< -73.3||y> -56)return null;
 if((x-last[0])*t[0]+(y-last[1])*t[1]>1e-7)return null;
 for(const {p,bounds:[x0,x1,y0,y1]} of slices){
  if(x<x0||x>x1||y<y0||y>y1)continue;
  if(inside(x,y,p))return H;
 }
 return null;
}
export const liuzhouEastApronAllowed=(x,y)=>liuzhouEastApronFloor(x,y)!==null;
export function moveLiuzhouEastApron(x,y,dx,dy,adjacent=()=>false){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return [x,y];
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.075)),a=dx/n,b=dy/n;
 const ok=(x,y)=>liuzhouEastApronAllowed(x,y)||adjacent(x,y);
 for(let i=0;i<n;i++){
  if(ok(x+a,y+b)){x+=a;y+=b}
  else if(ok(x+a,y))x+=a;
  else if(ok(x,y+b))y+=b;
 }
 return [x,y];
}
const world=([x,y,h])=>new T.Vector3(x,h,-y);
function clip(p,signed){
 const v=[];
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],x=signed(a),y=signed(b);
  if(x<=0)v.push(a);
  if((x<=0)!==(y<=0))v.push(mix(a,b,x/(x-y)));
 }
 return v;
}

function brickTexture(){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=c.height=256;
 const x=c.getContext('2d');if(!x)return null;
 x.fillStyle='#70685d';x.fillRect(0,0,256,256);
 let k=315949;
 for(let y=0;y<256;y+=16)for(let i=-1;i<8;i++){
  k=(Math.imul(k,1664525)+1013904223)>>>0;
  const l=(k>>>26)-25,u=i*32+(Math.floor(y/16)%2)*16,p=y;
  x.fillStyle='rgb('+(163+l)+','+(112+l)+','+(92+l)+')';
  x.fillRect(u+1,p+1,30,14);
  x.fillStyle='rgba(65,48,37,.13)';x.fillRect(u+1,p+13,30,2);
  x.fillStyle='rgba(255,237,207,.14)';x.fillRect(u+1,p+1,30,1);
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.anisotropy=4;return tex;
}
export function makeLiuzhouEastApron(scene,{showFacades=true}={}){
 const g=new T.Group();g.name='徐家港南步桥东 · 门前砖场（原型）';
 g.userData.evidence=EAST_APRON_EVIDENCE;g.userData.views=EAST_APRON_VIEWS;
 const surfaces=[[],[]],colors=[],uv=[],boxes=[],cyl=[],crowns=[],ink=new T.Color();
 function face(p,shade,kind=0){
  const c=ink.set(shade);
  for(let i=1;i<p.length-1;i++)for(const [x,y,h] of [p[0],p[i],p[i+1]]){
   surfaces[kind].push(x,h,-y);
   if(!kind)colors.push(c.r,c.g,c.b);
   else uv.push((t[0]*x+t[1]*y)/2.64,(side[0]*x+side[1]*y)/2.56);
  }
 }
 function flat(p,h,c,kind=0,base=null){
  if(p.length<3)return;
  let a=p.map(p=>new T.Vector2(...p));
  if(T.ShapeUtils.isClockWise(a))a=a.reverse();
  const v=a.map(({x,y})=>[x,y,h]);
  for(const tri of T.ShapeUtils.triangulateShape(a,[]))face(tri.map(i=>v[i]),c,kind);
  if(base!==null)for(let i=0;i<v.length;i++){
   const a=v[i],b=v[(i+1)%v.length];face([[...a.slice(0,2),base],[...b.slice(0,2),base],b,a],c);
  }
 }
 const b=(p,h,w,d,z,c,yaw=0)=>boxes.push([p,h,w,d,z,c,yaw]);
 const disk=(p,h,w,d,z,c)=>cyl.push([p,h,w,d,z,c,0]);
 const tree=(p,i)=>{
  b(p,.191,2.28,2.02,.125,0x8f9290);
  b(p,.272,2.09,1.82,.067,0x556034);
  disk(p,2.33,.38,.38,4.49,0x685b45);
  disk(p,.78,.395,.395,1.05,0xb7baad);
  for(let k=0;k<5;k++){
   const a=(i+k)*2.38;
   crowns.push([[p[0]+Math.cos(a)*1.3,p[1]+Math.sin(a)*1.26],(4.94+k*.36)*(1+i%3*.063),
    1.74+k*.05,1.55+k*.24,1.67,[0x4b6742,0x527046,0x5e7949,0x698253][(i+k)%4],a]);
  }
 };
 function beam(A,B,crossW,crossD,col){
  const delta=world(B).sub(world(A)),p=world(A).lerp(world(B),.5);
  boxes.push([[p.x,-p.z],p.y,delta.length(),crossW,crossD,col,
   new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),delta.normalize())]);
 }
 const baseCut=([x,y])=>(x-gate[0])*t[0]+(y-gate[1])*t[1];
 flat(clip([[255,-81.5],[302,-87.3],[308,-39],[255,-44]],baseCut),-.048,0x7a8968);
 // Add park surface only on the documented public apron, clipping at the gate.
 for(let i=1;i<spine.length;i++){
  const a=spine[i-1],z=spine[i],brick=a.s>2.02;
  for(const [l,r,k] of [[-1,-.21,0],[-.21,-.18,1],[-.18,.18,2],[.18,.21,1],[.21,1,0]]){
   const p=[Q(a,a.width*l),Q(z,z.width*l),Q(z,z.width*r),Q(a,a.width*r)];
   face(p,k===1?0x646c66:k===2?0x888c84:0x9da097,k===0&&brick?1:0);
  }
  if(i%3===1&&!brick)for(const [l,r] of [[-1,1]]){
   const q=prep(mix(a.p,z.p,.965),lerp(a.s,z.s,.965),mix(a.normal,z.normal,.965));
   face([Q(q,q.width*l,H+.002),Q(z,z.width*l,H+.002),Q(z,z.width*r,H+.002),Q(q,q.width*r,H+.002)],0x828981);
  }
 }
 // Sub-centimetre overlap at the bridge cap; collision is not enlarged.
 const first=spine[0],bridgeVector=line(before,first.p);
 const aa={...first,p:add(first.p,bridgeVector,-.025)},zz={...first,p:add(first.p,bridgeVector,.035)};
 face([Q(aa,-2.15,H+.0005),Q(zz,-2.15,H+.0005),Q(zz,2.15,H+.0005),Q(aa,2.15,H+.0005)],0x9a9f98);

 const plaza=(u,v)=>add(add(last,t,u),side,v);
 const gateD=4.85,fl=.16;
 // Paint, bricks and central gray band continue visually over the 4.85m view-only apron.
 for(const [lo,hi,dye,k] of [[-4.45,-.82,0,1],[-.82,.82,0x817f78,0],[.82,4.45,0,1]]){
  flat([plaza(-.016,lo),plaza(gateD,lo),plaza(gateD,hi),plaza(-.016,hi)],H+.0009,dye,k);
 }
 const crossR=4.0,near=-3.1,far=3.72;
 // Yellow box/X requested by the same pano; not a lane or vehicle interaction.
 for(const [a,z] of [[[near,-crossR],[near,crossR]],[[far,-crossR],[far,crossR]],
  [[near,-crossR],[far,-crossR]],[[near,crossR],[far,crossR]],
  [[near,-crossR],[far,crossR]],[[near,crossR],[far,-crossR]]]){
  const A=plaza(...a),B=plaza(...z),f=line(A,B),d=[-f[1],f[0]];
  flat([add(A,d,-.043),add(B,d,-.043),add(B,d,.043),add(A,d,.043)],H+.004,0xc3a258);
 }
 for(const [p,i] of [[[262.4,-54.7],3],[[269.1,-76.63],6],[[279.0,-69.7],4],[[278.12,-55.28],6],[[288.8,-52.0],8],[[286.2,-71.3],5],[[296.06,-66.39],8]]){
  if(!liuzhouEastApronAllowed(...p)&&baseCut(p)<-1.2)tree(p,i);
 }
 for(const p of [[263.6,-70.8],[273.1,-55.2],[288.7,-70.4],plaza(2.0,-5.6)]){
  disk(p,.42,.23,.23,.54,0x727972);
  disk(p,2.27,.11,.11,3.72,0x626b65);
  disk(p,4.1,.585,.585,.18,0x747e76);
  disk(p,4.018,.474,.474,.052,0xe2dbb9);
 }
 // Historical closed black accordion grille. This is the conservative modeled
 // termination, not a claim of how the site is operated now.
 for(const u of [-4.76,4.76]){
  const p=plaza(gateD,u);
  b(p,1.05,.44,.44,1.78,0xa4a59a);
  b(p,1.968,.52,.51,.158,0xb2b2a9);
 }
 for(let i=0;i<28;i++){
  const p=plaza(gateD,-4.51+i*9.02/28),q=plaza(gateD,-4.51+(i+1)*9.02/28);
  b(q,.94,.070,.070,1.429,0x373d38,Math.atan2(t[1],t[0]));
  for(const [lo,hi] of [[.38,1.51],[1.51,.38]])beam([...p,lo],[...q,hi],.047,.049,0x38403a);
 }
 for(const h of [.312,1.6])beam([...plaza(gateD,-4.57),h],[...plaza(gateD,4.57),h],.11,.081,0x333934);
 // Neutral roadside board: the visible large rectangles are referenced, not
 // their specific advertisement, wording or institutional identity.
 const notice=plaza(2.24,-5.58),yaw=Math.atan2(t[1],t[0]);
 b(notice,1.43,.15,3.56,1.45,0x505a55,yaw);
 b(add(notice,t,-.084),1.42,.057,3.25,1.18,0x989a90,yaw);
 b(notice,2.34,1.16,3.77,.12,0x565b56,yaw);
 for(const x of [-1.61,1.61])b(add(notice,side,x),1.18,.15,.15,2.3,0x4e5650,yaw);

 if(showFacades)for(const [id0,source] of Object.entries(footprint)){
  const south=id0==='1388707734';
  const plan=clip(clip(source,p=>p[0]-(gate[0]-.5)),p=>baseCut(p)+1.3);
  if(plan.length<3)continue;
  const wall=south?0xc9c4b3:0xd3cfc1,trim=south?0xded9ca:0xe4dfd2;
  const floor=south?3.48:3.07,top=south?5.67:6.26;
  flat(plan,top,wall,0,-.07);
  flat(plan,top+.14,0x5c635f);
  if(T.ShapeUtils.isClockWise(plan.map(z=>new T.Vector2(...z))))plan.reverse();
  for(let j=0;j<plan.length;j++){
   const a=plan[j],z=plan[(j+1)%plan.length],f=line(a,z),n=[f[1],-f[0]],L=len(a,z);
   if(L<1.23)continue;
   const out=(d,l,h)=>[...add(add(a,f,d),n,l),h];
   function panel(l,r,h0,h1,o,c){face([out(l,o,h0),out(r,o,h0),out(r,o,h1),out(l,o,h1)],c)}
   panel(0,L,.315,.422,.023,0xaba99c);
   panel(0,L,floor-.27,floor-.135,.032,trim);
   panel(0,L,top-.24,top-.083,.039,trim);
   // Shallow deep-gray eaves, small uplift: only local exterior volume.
   let q1=out(0,.76,top+.08),q2=out(L,.76,top+.08),q3=out(L,-.4,top+.544),q4=out(0,-.4,top+.544);
   face([q1,q2,q3,q4],south?0x4f5651:0x5c625d);
   panel(0,L,top-.017,top+.074,.782,0x444a43);
   const center=mix(a,z,.5),visibleSide=(south?n[1]>.26:n[1]<-.26)&&!((center[0]-gate[0])>-.61);
   if(!visibleSide)continue;
   const nBays=Math.max(1,Math.floor(L/3.19));
   for(let k=0;k<nBays;k++){
    const p=(k+.5)*L/nBays,w=Math.min(1.12,L/nBays*.33);
    for(const [l,m] of [[.82,2.37],[floor+.67,top-.57]]){
     if(m-l<.6)continue;
     panel(p-w-.086,p+w+.086,l-.06,m+.06,.036,0xc2beb0);
     panel(p-w,p+w,l,m,.06,0x586b68);
     panel(p-.034,p+.034,l,m,.083,0xb1b5a8);
     panel(p-w,p+w,m-.45,m-.413,.086,0x9ba69b);
    }
   }
  }
 }
 const tex=brickTexture();
 for(const [i,verts] of surfaces.entries()){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute(i?'uv':'color',new T.Float32BufferAttribute(i?uv:colors,i?2:3));
  geo.computeVertexNormals();
  const material=new T.MeshStandardMaterial(i?{map:tex,color:tex?0xffffff:0xa07563,roughness:.96}:{vertexColors:true,roughness:.91});
  const m=new T.Mesh(geo,material);m.name=i?'红灰砖面':'灰色通道、铺装边界和外立面';m.receiveShadow=true;g.add(m);
 }
 const material=new T.MeshStandardMaterial({roughness:.88}),o=new T.Object3D();
 for(const [label,geo,list] of [['低构件与伸缩栅',new T.BoxGeometry(1,1,1),boxes],
  ['圆盘灯与树干',new T.CylinderGeometry(.5,.5,1,12),cyl],['树冠',new T.IcosahedronGeometry(1,0),crowns]]){
  if(!list.length)continue;
  const mesh=new T.InstancedMesh(geo,material,list.length);
  list.forEach(([p,h,w,d,z,c,a],i)=>{
   o.position.copy(world([...p,h]));o.scale.set(w,z,d);if(typeof a==='number')o.rotation.set(0,a,0);else o.quaternion.copy(a);
   o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,ink.set(c));
  });
  mesh.name=label;mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
 }
 scene?.add(g);return g;
}
