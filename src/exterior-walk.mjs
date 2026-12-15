import * as T from 'three';

// Approximate Dec 2022 gate/stop scene. The shelter, separate information panel,
// brick piers, diagonal railings and divided crossing are visual references;
// positions, sizes, materials and 2025 continuity have NOT been surveyed.
const slope=.23,yaw=Math.atan(slope),run=Math.hypot(1,slope),skew=Math.sin(yaw);
export const roadY=x=>-117+slope*x;
export const northGate=[.3,-97];
export const schoolStopX=-47;
const west=-124,east=38,crossX=1;
const trees=[-89,-79,-69,-58,-36,-26,-17,-10,14,26,35];
const lamps=[-85,-63,-32,-12,12,32];
const oppositeTrees=[-91,-81,-68,-53,-39,-23,-13,13,25,35];
// u measures metres along the shelter; s is north offset, not perpendicular
// distance. These inverse transforms keep posts and their hitboxes aligned.
const stopU=(x,s)=>(x-schoolStopX)*run+(s-21.6)*skew;
const stopX=(u,s)=>schoolStopX+(u-(s-21.6)*skew)/run;
function hitsRow(row,x,s,offset,padding){
 return Math.abs(s-offset)<padding*run&&row.some(t=>Math.hypot(x-t,s-offset+slope*(x-t))<padding);
}
export function exteriorPositionAllowed(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<west||x>east)return false;
 const s=y-roadY(x);
 if(s>16.9&&s<22.45){
  if(hitsRow(trees,x,s,21.65,.52)||hitsRow(lamps,x,s,17.53,.46))return false;
  if(Math.abs(x-schoolStopX)<8){
   const u=stopU(x,s);
   if(Math.abs(u)<4.08&&s>21.83)return false; // glazed back wall
   if(Math.abs(Math.abs(u)-3.73)<.38&&s>20.28)return false; // ends
   if(Math.abs(u)<2.01&&s>20.79)return false; // bench
   if(Math.abs(u-5.18)<.84&&Math.abs(s-21.32)<.48)return false; // separate panel
   if(Math.abs(u+4.91)<.57&&Math.abs(s-21.14)<.58)return false; // bin
  }
  return true;
 }
 if(s< -16.9&&s> -22.45)return !hitsRow(oppositeTrees,x,s,-21.73,.52);
 // Zebra stripes run due north/south, not perpendicular to the oblique road.
 // Leave a continuous channel at x=1 through the two offset median rails.
 const dx=x-crossX;
 if(!(Math.abs(dx)<3.1&&Math.abs(s)<=16.9))return false;
 if(Math.abs(s-.94)<.37&&dx<-.60||Math.abs(s+.94)<.37&&dx>.60)return false;
 if(Math.abs(Math.abs(dx)-2.2)<.4&&Math.abs(Math.abs(s)-1.96)<.43)return false;
 return true;
}
export function moveExterior(x,y,dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return [x,y];
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.09)),a=dx/n,b=dy/n;
 for(let i=0;i<n;i++){
  if(exteriorPositionAllowed(x+a,y+b)){x+=a;y+=b}
  else if(exteriorPositionAllowed(x+a,y))x+=a;
  else if(exteriorPositionAllowed(x,y+b))y+=b;
 }
 return [x,y];
}
export function exteriorLocation(x,y){
 const s=y-roadY(x);
 if(Math.abs(x-schoolStopX)<8&&s>16.9)return '人民大道 · 高级中学公交站';
 if(Math.abs(s)<=16.9)return '人民大道 · 斑马线';
 if(Math.abs(x)<10&&s>16.9)return '北校门 · 校外';
 return s<0?'人民大道 · 校门对面':'人民大道 · 校侧人行道';
}

// Deterministic, locally drawn finishes. No street-view photographs, advertising,
// personal data or synthetic route numbers are embedded in the preview.
export function exteriorFinish(kind,length=(east-west)*run){
 const m=new T.MeshStandardMaterial({roughness:.9});
 if(typeof document==='undefined')return m;
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d'),paving=kind==='paving',brick=kind==='brick';
 const tile=(w,h)=>{
  g.fillStyle=brick?'#b2a798':'#898986';g.fillRect(0,0,512,512);
  for(let j=0;j<512/h;j++)for(let i=-1;i<512/w;i++){
   const x=(i+j%2*.5)*w,y=j*h;
   const k=(i*23+j*31+i*j*37+131)%5;
   g.fillStyle=(brick?['#995139','#a05a41','#a25639','#93442f','#a75438']:
    ['#b4b0a6','#b7b3ac','#c2bdb0','#b9b5ab','#bfbab0'])[k];
   g.fillRect(x+1.3,y+1.3,w-2.6,h-2.6);
   g.fillStyle='rgba(255,251,225,.24)';g.fillRect(x+2,y+2,w-4,1.2)
  }
 };
 if(brick)tile(256,32);
 else if(paving)tile(128,64);
 else {g.fillStyle='#46494c';g.fillRect(0,0,512,512)}
 const pixels=g.getImageData(0,0,512,512);let seed=17;
 for(let i=0;i<pixels.data.length;i+=4){
  seed=(seed*16807)%2147483647;
  const n=(seed/2147483647-.5)*(brick||paving?20:31);
  for(let k=i;k<i+3;k++)pixels.data[k]+=n;
 }
 g.putImageData(pixels,0,0);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 if(!brick)t.repeat.set(length/(paving?2.4:5),paving?2.8:2.94);
 m.map=t;return m;
}
function nameplate(world,x,s,h,angle,w,side=false){
 if(typeof document==='undefined')return;
 const c=document.createElement('canvas');c.width=768;c.height=144;
 const g=c.getContext('2d');g.fillStyle='#125677';g.fillRect(0,0,768,144);
 g.fillStyle='#54bfd1';g.fillRect(0,133,768,11);
 g.font='bold 88px "Noto Sans CJK SC",sans-serif';g.textAlign='center';
 g.textBaseline='middle';g.fillStyle='#f9f7ee';
 if(side){
  g.beginPath();g.roundRect(175,17,103,94,16);g.fill();
  g.fillRect(185,99,13,22);g.fillRect(254,99,13,22);
  g.fillStyle='#125677';g.fillRect(184,37,85,40);
  for(const a of [193,260]){g.beginPath();g.arc(a,94,7,0,Math.PI*2);g.fill()}
  g.fillStyle='#f9f7ee';g.fillText('公交站',459,61);
 }else g.fillText('高级中学',384,61);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 const plate=new T.Mesh(new T.PlaneGeometry(w,w*144/768),new T.MeshBasicMaterial({map:t}));
 plate.position.set(x,h,-(roadY(x)+s));plate.rotation.y=angle;world.add(plate);
}
export function makeExterior(scene,veget=[]){
 const world=new T.Group();world.visible=false;world.name='人民大道 · 北校门至高级中学站';
 world.userData.reference='2022-12 · 站棚、围墙及过街形式有影像参考，位置尺寸与 2025 延续性为估建';
 const metal=0x29383c,steel=0x9aa5a5,white=0xece8db,stone=0xa49c8f,leaf=0x455e32;
 const pavement=exteriorFinish('paving'),asphalt=exteriorFinish('road'),brick=exteriorFinish('brick');
 const solid=new T.MeshStandardMaterial({roughness:.86});
 const glass=new T.MeshStandardMaterial({transparent:true,opacity:.41,depthWrite:false,roughness:.21});
 const box=new T.BoxGeometry(),rod=new T.CylinderGeometry(.5,.5,1,10),crown=new T.IcosahedronGeometry(.5,1);
 // One batch per finish/shape, irrespective of the number of fence bars.
 const batches=new Map();
 // Reuse the campus leaf shader and tree positions/UVs without changing their
 // buffers. Only the lower trunk tint is local to this stretch of the avenue.
 const plant=(name,lod)=>veget.find(v=>v.name===name)?.meshes[lod];
 const hedge=plant('黄杨',1);
 const canopies=[0,1].map(lod=>{
  const src=plant('香樟',lod);
  if(!src)return null;
  const geometry=new T.BufferGeometry();
  for(const [key,attr] of Object.entries(src.geometry.attributes))
   geometry.setAttribute(key,key==='color'?attr.clone():attr);
  const {position,color}=geometry.attributes;
  for(let i=0;i<position.count;i++)
   if(position.getY(i)<.9)color.setXYZ(i,.81,.78,.73);
  return {geometry,material:src.material};
 });
 function add(geometry,material,color,matrix){
  const key=geometry.id+':'+material.id;
  if(!batches.has(key))batches.set(key,{geometry,material,parts:[]});
  batches.get(key).parts.push([matrix,color]);
 }
 function piece(x,s,h,w,d,height,color,roll=0,geometry=box,material=solid,angle=yaw){
  const m=new T.Matrix4().makeRotationY(angle);
  if(roll)m.multiply(new T.Matrix4().makeRotationZ(roll));
  m.scale(new T.Vector3(w,height,d)).setPosition(x,h,-(roadY(x)+s));
  add(geometry,material,color,m);
 }
 // Shear only long flat strips. Both ends remain at exact constant x, so the
 // west bridge can share every vertex of this section at x = -124.
 function strip(a,b,s,d,top,height,color,material=solid){
  const x=(a+b)/2,w=b-a;
  add(box,material,color,new T.Matrix4().set(
   w,0,0,x, 0,height,0,top-height/2, -w*slope,0,d,-roadY(x)-s, 0,0,0,1));
 }
 for(const dir of [-1,1]){
  strip(west,east,dir*8.95,14.9,.01,.18,0xffffff,asphalt);
  strip(west,east,dir*19.8,6.8,.11,.28,0xffffff,pavement);
  for(const [a,b] of [[west,-2.5],[4.5,east]]){
   strip(a,b,dir*16.525,.25,.13,.15,stone);
   strip(a,b,dir*15.93,.12,.021,.01,white);
  }
  for(let x=west+1;x<east-3;x+=5.7)if(x+2.75< -3||x>5)
   for(const s of [5.18,8.78,12.38])strip(x,x+2.75,dir*s,.11,.022,.011,white);
  // Shallow transverse speed markings on the approach to each crossing.
  for(let group=0;group<3;group++)for(let i=0;i<3;i++){
   const x=crossX+dir*(7.8+group*2.8+i*.43);
   strip(x-.095,x+.095,dir*8.6,13.05,.027,.016,0xe5bc53);
  }
 }
 for(const [a,b] of [[west,-2.65],[4.65,east]]){
  strip(a,b,0,3,.14,.3,stone);strip(a,b,0,2.54,.64,.5,leaf);
  for(let x=a+1.14;x<b-.86;x+=1.45){
   if(hedge)piece(x,0,.28,1.91,2.07,.87,0xffffff,0,hedge.geometry,hedge.material);
   else piece(x,0,.6,1.85,2.48,.55+.18*Math.sin(x*3),Math.sin(x)>0?0x61753a:0x4f692f,0,crown);
  }
 }
 strip(-2.65,4.65,0,3,.01,.18,0x8c8b82);
 for(let i=-3;i<=3;i++){
  const x=crossX+i*.91;
  for(const dir of [-1,1])strip(x-.25,x+.25,dir*8.94,14.25,.032,.021,white);
 }
 for(const dir of [-1,1]){
  const a=crossX+dir*.94,b=crossX+dir*3.56,s=-dir*.94;
  for(const h of [.18,.92])strip(Math.min(a,b),Math.max(a,b),s,.08,h,.065,white);
  for(let i=0;i<=12;i++){
   const x=a+(b-a)*i/12;
   piece(x,s,.53,.035,.035,.69,white);
   if(i%6===0){piece(x,s,.48,.082,.082,.94,white);piece(x,s,.072,.27,.46,.12,metal)}
  }
  for(const dx of [-2.2,2.2]){
   const x=crossX+dx,z=1.96*dir;
   piece(x,z,.43,.13,.13,.84,0xbb382e,0,rod);
   for(const h of [.43,.69])piece(x,z,h,.136,.136,.132,white,0,rod);
  }
 }
 // Bus bay edge and short taper, facing the road.
 for(let x=schoolStopX-9;x<schoolStopX+9;x+=1.56)strip(x,x+1.02,13.3,.14,.032,.018,white);
 for(const dir of [-1,1])for(let i=0;i<3;i++)
  piece(schoolStopX+dir*(9.7+i*1.38),13.72+i*.9,.032,1.08,.12,.018,white,0,box,solid,Math.atan(slope+dir*.9/1.38));
 // Fence aligned with the road. No piers or tree pits on the bridge to the west.
 for(const [a,b,bays] of [[-94.14,-7.2,16],[8,37.6,6]]){
  const span=(b-a)/bays;
  strip(a,b,23,.43,.62,.51,stone);strip(a,b,23,.51,.71,.09,0xc3b6a1);
  for(const h of [.79,1.88,2.04])strip(a,b,23,.09,h,.063,metal);
  for(let i=0;i<=bays;i++){
   const x=a+i*span;
   piece(x,23,1.21,.55,.55,2.2,0xffffff,0,box,brick);
   piece(x,23,.27,.65,.65,.32,stone);piece(x,23,2.355,.63,.63,.09,0xb29577);
   for(const j of [-1,1])for(const k of [-1,1])
    piece(x+.066+j*.081,22.714,1.88+k*.081,.12,.015,.12,0x4e3730);
   if(i===bays)continue;
   const spanX=span*run-.52;
   for(let j=0;j<8;j++){
    const u=spanX/8,centre=x+(.26+(j+.5)*u)/run;
    for(const sign of [-1,1])
     piece(centre,23,1.302,.029,.04,Math.hypot(1.06,u),metal,sign*Math.atan(u/1.06));
   }
  }
 }
 // Single cantilever waiting bay. The screen nearest the school gate stands
 // separately from the shelter; diagrams are schematic, not real bus schedules.
 const stop=(u,s,...args)=>piece(stopX(u,s),s,...args);
 stop(0,21.47,2.75,8.54,2.36,.13,0x4a5659);
 stop(0,20.26,2.76,8.58,.068,.155,steel);
 stop(0,21.37,2.645,8.24,1.89,.078,0xc6c8bf);
 for(const u of [-3.73,3.73]){
  for(const s of [20.71,22.23])stop(u,s,1.39,.143,.143,2.56,metal);
  stop(u,21.47,1.393,.054,1.38,1.99,0x61969e,0,box,glass);
  for(const h of [.39,2.39])stop(u,21.47,h,.129,1.48,.094,metal);
  stop(u,21.47,.22,.21,1.65,.2,steel);
  stop(u,21.5,2.52,.136,2.27,.17,metal);
 }
 for(const u of [-3.67,-1.8,0,1.8,3.67])stop(u,22.19,1.415,.09,.133,2.45,metal);
 for(const h of [.4,2.37])stop(0,22.19,h,7.48,.124,.11,metal);
 for(const u of [-2.72,-.9,.9,2.72])stop(u,22.2,1.38,1.73,.055,1.9,0x68969b,0,box,glass);
 for(const u of [-1.38,1.38])stop(u,21.51,.32,.15,.38,.42,metal);
 for(let i=0;i<4;i++)stop(0,21.27+.132*i,.563,3.48,.112,.084,0x735844);
 for(const u of [-1.38,1.38])stop(u,21.73,.71,.067,.073,.76,metal);
 for(let i=0;i<3;i++)stop(0,21.73,.79+.106*i,3.48,.065,.087,0x735844);
 stop(0,20.315,2.425,2.54,.075,.51,metal);
 nameplate(world,stopX(0,20.265),20.265,2.425,yaw,2.45);
 stop(3.76,21.48,2.31,.15,1.65,.37,metal);
 nameplate(world,stopX(3.846,21.48),21.48,2.31,yaw+Math.PI/2,1.55,true);
 for(const u of [4.79,5.57])stop(u,21.32,1.23,.072,.13,2.24,metal);
 stop(5.18,21.32,1.45,1.04,.162,1.88,metal);
 stop(5.18,21.226,1.45,.955,.036,1.79,0x3291ad);
 nameplate(world,stopX(5.18,21.197),21.197,2.187,yaw,.92);
 stop(5.18,21.193,1.367,.81,.026,1.33,0xdce1d7);
 for(let i=0;i<5;i++){
  const u=4.887+i*.146,col=[0x318399,0x9a6651,0x417f61,0x47638b,0x349196][i];
  stop(u,21.175,1.948,.121,.006,.084,col);
  stop(u,21.175,1.335,.011,.006,.984,col);
  for(let j=0;j<9;j++)stop(u,21.17,.846+.122*j,j===5?.058:.032,.005,j===5?.058:.032,j===5?0xbe4f39:col);
 }
 stop(-4.91,21.14,.63,.52,.49,1.04,metal);
 stop(-4.91,21.14,1.204,.56,.53,.065,0x536266);
 stop(-4.91,20.89,.984,.39,.016,.17,0x171c1e);
 // Whitewashed trunks and layered broadleaf crowns, varied deterministically.
 for(const [xs,s] of [[trees,21.65],[oppositeTrees,-21.73]])for(const x of xs){
  piece(x,s,.123,1.45,1.32,.026,0x564d3c);
  const size=1+.11*Math.sin(x*13);
  const source=canopies[s>0?0:1];
  if(source){
   piece(x,s,.13,1.03*size,1.03*size,1.27*size,0xffffff,0,source.geometry,source.material,x*1.87);
   continue;
  }
  piece(x,s,2.47,.41,.41,4.7,0x675744,0,rod);
  piece(x,s,.64,.424,.424,1.04,0xe7e5d8,0,rod);
  for(const dir of [-1,1])piece(x+dir*.59,s,3.27,.205,.205,2.52,0x635342,-dir*.59,rod);
  for(let i=0;i<9;i++){
   const a=i*2.4+x;
   piece(x+Math.cos(a)*1.83,s+Math.sin(a)*1.44,4.7+i*.31,
     4.52*size,3.87*size,3.76*size,[0x3b552f,0x536c39,0x698244][i%3],.25*Math.sin(a),crown);
  }
 }
 for(const x of lamps){
  piece(x,17.53,3.48,.137,.137,6.74,0xbac5c8,0,rod);
  piece(x,17.53,.37,.265,.265,.52,0x5d757a,0,rod);
  piece(x+.24,16.45,6.78,.09,2.31,.09,steel);
  piece(x+.49,15.29,6.75,.39,.81,.15,0x6a797b);
  piece(x+.49,15.29,6.673,.32,.69,.04,white);
 }
 for(const {geometry,material,parts} of batches.values()){
  const mesh=new T.InstancedMesh(geometry,material,parts.length);
  parts.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))});
  mesh.receiveShadow=true;mesh.castShadow=material!==glass;world.add(mesh);
 }
 scene.add(world);return world;
}
