import * as T from 'three';

// Map footprints © OpenStreetMap contributors, ODbL 1.0.
// Street-facing shell from 2022-12 ground imagery; not measured. No route or collider.
export const MARKET_HALL=1349004930, MARKET_FRONT=1349004929;
export const MARKET_SOURCE='https://map.baidu.com/poi/%E6%96%BD%E5%AE%B6%E8%B7%AF%E5%86%9C%E8%B4%B8%E5%B8%82%E5%9C%BA/@13463329.7,3591253.32,19z#panoid=0902450012221221114746261AI&panotype=street&heading=275.14&pitch=15.86';
const mat=color=>new T.MeshStandardMaterial({color,roughness:.91});
const hall=mat(0x8d9290),shell=mat(0xb5b9b4), panel=mat(0xbcc1bd), muted=mat(0x667575);
const seam=mat(0x838e89), dark=mat(0x28302d), gray=mat(0x989a95), green=mat(0x254b3c);
const addBox=(g,w,h,d,x,y,z,m,name='')=>{
 const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.name=name;o.position.set(x,y,z);g.add(o);return o;
};
function shape(poly,h){
 const s=new T.Shape();poly.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
 const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,steps:1});geo.rotateX(-Math.PI/2);
 return geo;
}
function sign(g){
 if(typeof document==='undefined')return;
 const c=document.createElement('canvas');c.width=640;c.height=64;
 const x=c.getContext('2d');if(!x)return;x.textAlign='center';x.textBaseline='middle';
 x.font='bold 49px "Noto Sans CJK SC",sans-serif';x.fillStyle='#ecefe7';x.fillText('施 家 路 农 贸 市 场',320,35);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(17.9,1.24),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.08}));
 m.name='2022 照片可读字样；2025 未核实';m.position.set(32,4.30,.024);g.add(m);
}
export function marketPhotoModel(id,p,h){
 if(id!==MARKET_FRONT&&id!==MARKET_HALL)return null;
 const g=new T.Group();g.name=id===MARKET_FRONT?'施家路农贸市场 · 沿街商用外壳':'施家路农贸市场 · 后厅估建';
 const height=Math.max(8,Math.min(15,h));
 if(id===MARKET_HALL){g.add(new T.Mesh(shape(p,height),hall));return g}
 const a=[-445.5,1434.3],b=[-455.5,1502.4];
 const edge=p.findIndex(v=>Math.hypot(v[0]-a[0],v[1]-a[1])<.21);
 const i2=p.findIndex(v=>Math.hypot(v[0]-b[0],v[1]-b[1])<.21);
 // If OSM changes, fall back to its actual generic shape until the facade is re-aligned.
 if(edge<0||i2<0||!([1,p.length-1].includes((i2-edge+p.length)%p.length))){
  g.add(new T.Mesh(shape(p,height),shell));return g;
 }
 const L=Math.hypot(b[0]-a[0],b[1]-a[1]),t=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[t[1],-t[0]];
 const point=(u,v)=>[a[0]+t[0]*u+n[0]*v,a[1]+t[1]*u+n[1]*v];
 // Recess the two street endpoints inside their existing footprint; extend no sidewalk.
 const bounds=p.map((v,i)=>i===edge?point(0,-2.1):i===i2?point(L,-2.1):v);
 g.add(new T.Mesh(shape(bounds,height),shell));
 const street=new T.Group();street.position.set(a[0],0,-a[1]);street.rotation.y=Math.atan2(t[1],t[0]);g.add(street);
 const w=3.75,rows=8,modelY=(u)=>-.35+.35*Math.sin(Math.PI*(u-17)/30);
 for(let i=0;i<rows;i++){
  const u=17+i*w,v=u+w,z=modelY(u),q=modelY(v);
  const face=addBox(street,Math.hypot(w,q-z)+.02,height-5.12,.16,(u+v)/2,(height+5.12)/2,(z+q)/2-.095,panel);
  face.rotation.y=-Math.atan2(q-z,w);
  if(i>0&&i<7)addBox(street,w-.27,.78,.08,(u+v)/2,8.23,(q+z)/2+.018,muted);
  addBox(street,.032,height-5.12,.028,u,(height+5.12)/2,z+.013,seam);
 }
 for(const [u,v] of [[0,17],[47,L]]){
  addBox(street,v-u,height,.16,(u+v)/2,height/2,-.23,shell);
  // Continuous ground-floor shop fronts are visible in the image. Repeated neutral
  // bays are an approximation, not individually reconstructed merchants.
  const count=Math.floor((v-u)/4.2), span=(v-u)/count;
  for(let i=0;i<count;i++){
   const x=u+span*(i+.5);
   addBox(street,span-.55,2.26,.072,x,1.79,-.113,dark);
   addBox(street,span-.51,.21,.125,x,3.05,-.125,gray);
   addBox(street,.06,2.27,.093,x,1.79,-.088,seam);
  }
 }
 for(const [u,v] of [[17,23],[41,47]])addBox(street,v-u,5.15,.19,(u+v)/2,2.575,-.21,gray);
 addBox(street,18,1.65,.22,32,4.325,-.105,green,'2022 深绿底市场横招');
 addBox(street,17.7,3.42,.105,32,1.71,-1.98,dark,'贴近照片的凹进门楣；无室内模型');
 for(const u of [23.09,40.91])addBox(street,.165,3.37,1.77,u,1.685,-1.015,gray);
 addBox(street,17.8,.125,1.80,32,3.40,-1.00,muted);
 for(let i=0;i<3;i++)addBox(street,3.25,.12*(i+1),.47,25.4,.06*(i+1),-.22-.45*i,gray);
 sign(street);return g;
}
