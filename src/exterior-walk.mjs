import * as T from 'three';
import {makeSouthAcademy,southShelterBlocks} from './exterior-south-academy.mjs';

// Approximate Dec 2022 gate/stop scene. The shelter, separate information panel,
// brick piers, diagonal railings and divided crossing are visual references;
// positions, sizes, materials and 2025 continuity have NOT been surveyed.
const slope=.23,yaw=Math.atan(slope),run=Math.hypot(1,slope),skew=Math.sin(yaw);
export const roadY=x=>-117+slope*x;
// The district route and the original Blender campus use different slopes:
// the pavement follows the avenue while the two brick wings sit on this line.
// In particular, s=23 is the *edge of the sidewalk*, not the campus wall.
const wallSlope=.146,wallAngle=Math.atan(wallSlope),wallRun=Math.hypot(1,wallSlope);
const wallY=x=>-80.854+wallSlope*x;
const wallS=x=>wallY(x)-roadY(x);
const bridgeEnd=-94.55;
const dressingEnd=116; // Only a backdrop beyond east. Don't claim a new walkable route.

// Retain the actual boundary inside and outside, including brick plinth, piers,
// gatehouse, six-panel screen and collision. Rake the existing pickets into Xs
// in place instead of making another fence between the bus shelter and school.
// Dec 2022 west street view + Jan 2024 east wall; spacing is illustrative.
// Validate the full v06 geometry signature before changing the render buffer;
// a re-export with different rails should keep the artist's original mesh.
function rakeCampusPickets(pos){
 const panels=[[-115,-35,260],[24,83,192]],slots=[];
 for(const [a,b,count] of panels){
  const step=(b-a)/(count+1),pickets=Array.from({length:count},()=>[]);
  for(let i=0;i<pos.length;i+=3){
   const x=pos[i],z=pos[i+1],y=-pos[i+2];
   if(x<=a||x>=b||Math.abs(y-wallY(x))>.016)continue;
   if(Math.min(Math.abs(z-.19),Math.abs(z-2.06))>.0001)continue;
   const j=Math.round((x-a)/step);
   if(j>0&&j<=count&&Math.abs(x-a-j*step)<.012)pickets[j-1].push(i);
  }
  if(pickets.some(p=>p.length!==36))return 0;
  slots.push({pickets,a,step});
 }
 let total=0;
 for(const {pickets,a,step} of slots)for(let j=0;j<pickets.length;j++){
  const center=a+(j+1)*step;
  for(const i of pickets[j]){
   const high=pos[i+1]>1;
   const lean=(j%2?-1:1)*(high?1.5:-.5)*step;
   pos[i]=center+(pos[i]-center)*1.56+lean;
   pos[i+1]=high?2.08:1.18;
   pos[i+2]=-wallY(center)+(pos[i+2]+wallY(center))*1.56-wallSlope*lean;
  }
  total++;
 }
 return total;
}

// Six letters on the existing wall, no downloaded photo or font. One atlas
// for all plates; shade the shallow gold lettering instead of six text meshes.
const panelX=i=>11.26+2.114*i,panelWidth=1.555;
function schoolName(scene){
 if(typeof document==='undefined')return;
 const canvas=document.createElement('canvas');
 canvas.width=1536;canvas.height=256;
 const g=canvas.getContext('2d'),v=[],uv=[];
 g.textAlign='center';g.textBaseline='middle';
 g.font='bold 183px KaiTi,STKaiti,"Noto Serif CJK SC",serif';
 for(let i=0;i<6;i++){
  const u=256*i,x=panelX(i);
  const plate=g.createLinearGradient(u,0,u+225,255);
  for(const [at,col] of [[0,'#89929a'],[.13,'#bdc6cb'],[.62,'#dee1de'],[1,'#a5a9ab']])plate.addColorStop(at,col);
  g.fillStyle=plate;g.fillRect(u,0,256,256);
  for(const px of [u+12,u+244])for(const py of [12,128,244]){
   g.beginPath();g.arc(px,py,3.3,0,2*Math.PI);g.fillStyle='#515254';g.fill();
  }
  const glyph='嘉善高级中学'[i];
  for(const [offset,color] of [[4,'#756037'],[0,'#efc35c']]){
   g.fillStyle=color;g.fillText(glyph,u+128-offset,129+offset,201);
  }
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const xx=x+(a-.5)*panelWidth;
   v.push(xx,.842+b*1.38,-wallY(xx)+.382);
   uv.push((i+.005+a*.99)/6,b);
  }
 }
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.computeVertexNormals();
 const sign=new T.Mesh(geo,new T.MeshStandardMaterial({map:t,roughness:.68}));
 sign.receiveShadow=true;sign.name='北校门 · 六块校名铭牌';scene.add(sign);
}

// School-supplied north-gate exterior published by Jiaxing Daily July 2024:
// https://finance.sina.com.cn/jjxw/2024-07-08/doc-inccknzv8519745.shtml (photo 4)
// The round booth reads as grey metal/stone, not beige, and the screen
// coping is dark grey in the Jan 2024 close-up. Leave lettering, geometry
// and window/lamp behavior alone. Verify the legacy faces before recolouring.
function finishNorthGate(col,faces){
 if(faces.length!==481100)return;
 const regions=[
  [33488,188,33,[-11598,-80286,0],[93,99,102]], // booth skirt
  [33676,188,89,[-11678,-80384,1170],[15,17,16]], // glass tint only
  [33864,1356,5,[-10334,-82315,1170],[148,155,159]], // silver frames
  [35220,188,50,[-11552,-80230,4150],[10,8,26]], // muted indigo fascia
  [35408,188,94,[-11363,-80000,5088],[133,136,131]], // eaves
  [35596,188,33,[-11294,-79916,5735],[82,88,83]], // roof edge
  [35784,324,115,[-10292,-82304,5212],[154,158,153]], // roof
  [36600,12,74,[7687,-79375,2573],[76,79,76]] // low screen stone coping
 ];
 for(const [start,count,mat,xyz] of regions){
  if(xyz.some((v,j)=>faces[start*10+j]!==v))return;
  for(let i=start;i<start+count;i++)if(faces[10*i+9]!==mat)return;
 }
 for(const [start,count,,,rgb] of regions)
  for(let i=start*9;i<(start+count)*9;i+=3)col.set(rgb,i);
}

// The last west low-fence pier intersects the tall stepped brick wing.
// Its lower cap peeks through the middle of the tall wall. Retire only
// that cap's render triangles, after wall() has read the baked geometry.
function suppressBuriedWestPierCap(pos,faces){
 const first=42852,end=42864;
 if(faces.length!==481100||pos.length!==432990)return;
 const fixtures=[
  [36540,36552,0x03e8bc46], // intersecting tall brick side
  [42840,42852,0x7e40374a], // keep the original pier
  [first,end,0x85472be9],   // redundant lower coping
 ];
 for(const [a,b,key] of fixtures){
  let h=2166136261;
  for(let i=10*a;i<10*b;i++)h=Math.imul(h^faces[i],16777619);
  if((h>>>0)!==key)return;
 }
 // Degenerate in place to keep the original triangle offsets (including
 // the exterior-only planter draw groups). No new geometry or materials.
 for(let i=9*first;i<9*end;i+=9){
  pos.copyWithin(i+3,i,i+3);pos.copyWithin(i+6,i,i+3);
 }
}

// School-supplied July 2024 image (the façade left of the round pavilion)
// and the earlier 2022 newspaper view show a continuous sloped eave over
// the three nearest blue-grey panes. The photographs crop the far wing.
// Join only these three legacy bays; leave its far brick/coping silhouettes,
// lower masonry, pane depth and extracted collision where they were.
export function smoothWestPavilionFascia(pos,faces){
 if(faces.length!==481100||pos.length!==432990)return false;
 const fixtures=[[36108,36216,0xf3fce0e8],[36240,36252,0xf09f3c98],[35784,36108,0xa0b67938]];
 for(const [start,end,key] of fixtures){
  let h=2166136261;
  for(let i=10*start;i<10*end;i++)h=Math.imul(h^faces[i],16777619);
  if((h>>>0)!==key)return false;
 }
 const first=36108,cap=(bay)=>first+36*bay+24;
 const along=(x,z)=>x-wallSlope*z;
 const u=i=>along(pos[i],pos[i+2]);
 const edgeEnds=[];
 const type=(i,mid)=>((u(i)>mid)?2:0)+((-pos[i+2]-wallY(pos[i])>0)?1:0);
 for(let b=0;b<3;b++){
  const at=cap(b)*9;
  const values=Array.from({length:36},(_,j)=>u(at+j*3));
  const mid=(Math.min(...values)+Math.max(...values))*.5,ends=[];
  for(let i=at;i<at+108;i+=3)ends[type(i,mid)]=[pos[i],pos[i+2]];
  edgeEnds.push({mid,ends});
 }
 const average=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
 const far=along(...average(edgeEnds[2].ends[0],edgeEnds[2].ends[1]));
 const near=along(...average(edgeEnds[0].ends[2],edgeEnds[0].ends[3]));
 const ratio=i=>Math.max(0,Math.min(1,(u(i)-far)/(near-far)));
 const bottom=t=>4.371+.285*t,top=t=>4.603+.286*t;
 for(let b=0;b<3;b++){
  const masonry=(first+36*b)*9,window=masonry+108,stone=window+108,{mid,ends}=edgeEnds[b];
  for(let i=stone;i<stone+108;i+=3){
   const id=type(i,mid),west=id<2;
   const adjacent=west?(b<2?edgeEnds[b+1].ends[id+2]:undefined):(b>0?edgeEnds[b-1].ends[id-2]:undefined);
   if(adjacent){const [x,z]=average(ends[id],adjacent);pos[i]=x;pos[i+2]=z;}
   const t=adjacent?ratio(i):west?0:1;
   pos[i+1]=pos[i+1]>[4.77,4.63,4.49][b]?top(t):bottom(t);
  }
  for(let i=masonry;i<window;i+=3)if(pos[i+1]>0)pos[i+1]=bottom(ratio(i));
  for(let i=window;i<stone;i+=3)pos[i+1]+=bottom(ratio(i))-[4.656,4.514,4.371][b];
 }
 return true;
}

// https://freewechat.com/a/MjM5NzAyMjYxMQ==/2651773484/1
// Jan 2024 alumni photo: silver plaques, clipped red hedge and short silver
// bollards with two reflective bands. Adapt only the original gate primitives,
// after collision extraction. The unmodified binary remains the source of truth.
export function detailCampusFrontage(scene,pos,col,faces){
 if(!rakeCampusPickets(pos))return false;
 finishNorthGate(col,faces);
 smoothWestPavilionFascia(pos,faces);
 suppressBuriedWestPierCap(pos,faces);
 for(let i=0;i<pos.length;i+=3){
  const x=pos[i],h=pos[i+1],d=pos[i+2]+wallY(x);
  if(x< -10||x>24)continue;
  const mat=faces[Math.floor(i/9)*10+9];
  if(d>.66&&d<.84&&x>8.13&&x<9.28&&h>4.5&&h<5.52&&mat===5){
   col.set([11,15,18],i);
  }else if(d>.25&&d<.38&&x>8.8&&h>=.92&&h<2.14&&mat===33){
   const j=Math.round((x-9.808)/2.394),center=9.808+2.394*j;
   pos[i]=panelX(j)+(x-center)*panelWidth/1.907;
   pos[i+2]+=wallSlope*(x-pos[i]);pos[i+1]=h<1.5?.842:2.222;
   col.set([109,122,129],i);
  }else if(d>.66&&d<1.16&&x>8.75&&x<23.5&&h<.78){
   if(mat===32)col.set([30,9,7],i);
   if(mat===16)col.set([68,70,69],i);
  }else if(Math.abs(d-3.477)<.081&&h<1.04&&(mat===32||mat===82)){
   const sign=Math.sign(x),first=x<0?-5.478:4.472;
   const center=first+sign*.8322*Math.round(Math.abs(x-first)/.8322);
   if(Math.abs(x-center)>.081)continue;
   pos[i]+=(x-center)*.89;
   pos[i+2]+=(pos[i+2]+wallY(center)-3.477)*.89;
   if(mat===32){pos[i+1]=h<.5?.08:.80;col.set([113,115,111],i)}
   else if(h<.5){pos[i+1]=h<.3?.58:.635;col.set([245,148,4],i)}
   else pos[i+1]=h<.9?.69:.745;
  }
 }
 // A warm globe behind the lower pane of the dark frame on the brick pier.
 const lamp=new T.Mesh(new T.SphereGeometry(.179,12,8),new T.MeshStandardMaterial({
  color:0xffe8b5,emissive:0xffce80,emissiveIntensity:.36}));
 lamp.position.set(8.693,4.79,-wallY(8.693)+.565);scene.add(lamp);
 schoolName(scene);
 return true;
}

// V06 packed 17 disconnected decorative planters behind the later continuous
// stone trough. In exterior mode only, omit those 17 exact pot/hedge pairs;
// the brickwork, sign, soils outside this strip and all campus draws remain.
export function prepareExteriorScreenPlanter(geo,block,faces){
 if(block!==5||faces.length!==481100||geo.index!==null||geo.groups.length||
    geo.getAttribute('position')?.count!==144330)return false;
 const first=38436,end=38844;
 let h=2166136261;
 for(let i=10*first;i<10*end;i++)h=Math.imul(h^faces[i],16777619);
 if((h>>>0)!==0x77afa1a9)return false;
 geo.addGroup(0,3*first,0);
 geo.addGroup(3*end,144330-3*end,0);
 return true;
}

// The old pavement quad crosses under the east brick wall and shows as a
// blue-grey band on its inner side. Trim only the confirmed strip between
// the two masonry piers. Source world vertices, floor and wall collision
// are untouched; other pavement endpoints and the street side stay put.
export function trimCampusPlinthSeam(geo,block,raw,brick){
 if(block!==44||raw.length!==1580||geo.index!==null||geo.groups.length)return false;
 const signature=[
  -115000,-119000,81,84000,-77900,81,84000,-68130,81,3,
  -115000,-119000,81,84000,-68130,81,-115000,-97800,81,3,
 ];
 if(signature.some((q,i)=>raw[i]!==q))return false;
 const pos=geo.getAttribute('position'),col=geo.getAttribute('color'),kind=geo.getAttribute('kind');
 if(pos?.itemSize!==3||col?.itemSize!==3||kind?.itemSize!==1||
    pos.count!==474||col.count!==474||kind.count!==474||
    Object.keys(geo.attributes).length!==3||brick?.length!==4||brick[3]!==2)return false;
 const cuts=[[-115,false],[23.82,false],[24.18,true],[82.57,true],[83.08,false],[84,false]];
 const walkEdge=(x,left,right)=>left+(right-left)*(x+115)/199;
 const point=(i,inner)=>{
  const [x,trim]=cuts[i];
  const y=inner?(trim?wallY(x)+.187:walkEdge(x,-97.8,-68.13)):walkEdge(x,-119,-77.9);
  return [x,.081,-y];
 };
 const vertices=[];
 for(let i=1;i<cuts.length;i++){
  const a=point(i-1,false),b=point(i,false),c=point(i,true),d=point(i-1,true);
  vertices.push(a,b,c,a,c,d);
 }
 const paveCount=vertices.length;
 // A few centimetres of render-only closure below the original inner
 // brick face. Its existing bottom is .020; the old grass can be -.021.
 const facePoint=(x,z)=>[x,z,77.147-(x-23.970)*(77.147-68.533)/(82.971-23.970)];
 const a=facePoint(34.50,-.028),b=facePoint(82.626,-.028);
 const c=facePoint(82.626,.020),d=facePoint(34.50,.020);
 vertices.push(b,a,d,b,d,c);
 for(const [name,source] of [['position',pos],['color',col],['kind',kind]]){
  const stride=source.itemSize,start=6*stride;
  const data=new source.array.constructor(source.array.length+(vertices.length-6)*stride);
  for(const [i,q] of vertices.entries()){
   const skin=i<paveCount?source.array.subarray(0,stride):(name==='color'?brick.slice(0,3):[brick[3]]);
   data.set(name==='position'?q:skin,i*stride);
  }
  data.set(source.array.subarray(start),vertices.length*stride);
  geo.setAttribute(name,new T.BufferAttribute(data,stride,source.normalized));
 }
 return true;
}

// A few millimetre-thick painted edges exported as triangles >100 m long
// can rasterize as bright lines through the gatehouse and bus shelter. Tile
// only verified quads from the original binary, after extracting collision.
// Keep the original surface, material, winding and all other triangles.
export function tilePaintEdges(geo,blockIndex,data){
 const strips=[];
 function quad(tri,a,b,c,d,material,alongAB,axis=1){
  const raw=[...a,...b,...c,material,...a,...c,...d,material];
  if(raw.some((x,i)=>x!==data[tri*10+i]))return false;
  // Ensure the records really describe a rectangle along the selected world axis.
  const len=Math.abs(a[axis]-(alongAB?b:c)[axis]);
  strips.push([tri,Math.ceil(len/6000),alongAB,axis===0?0:2]);
  return true;
 }
 if(blockIndex===12&&data.length===689840){
  // The six 57 m long painted strips have only 5 mm thick side faces.
  // Check their original rectangle and material; preserve the two end caps.
  for(const [base,lo,hi] of [[52760,-32638,-32522],[52784,-20428,-20312],[52808,-29059,-28942],
                            [63436,8362,8478],[63460,20572,20688],[63484,11942,12058]]){
   const x=-108500,r=-51500,z=113,h=118;
   if(!quad(base,[x,hi,z],[r,hi,z],[r,lo,z],[x,lo,z],28,true,0)||
      !quad(base+2,[x,lo,h],[r,lo,h],[r,hi,h],[x,hi,h],28,true,0)||
      !quad(base+4,[x,lo,z],[r,lo,z],[r,lo,h],[x,lo,h],28,true,0)||
      !quad(base+8,[r,hi,z],[x,hi,z],[x,hi,h],[r,hi,h],28,true,0))return false;
  }
 }else if(blockIndex===37&&data.length===2495160){
  // East-side double yellow, x≈98 m. Two 606 m strips, each 8 mm
  // tall; top/bottom plus two long sides, with the small end caps intact.
  for(const [base,x] of [[84768,97740],[84780,98140]]){
   const a=-225000,b=381000,z=26,h=34,r=x+120;
   if(!quad(base,[x,b,z],[r,b,z],[r,a,z],[x,a,z],6,false)||
      !quad(base+2,[x,a,h],[r,a,h],[r,b,h],[x,b,h],6,false)||
      !quad(base+6,[r,a,z],[r,b,z],[r,b,h],[r,a,h],6,true)||
      !quad(base+10,[x,b,z],[x,a,z],[x,a,h],[x,b,h],6,true))return false;
  }
 }else{
  const rows=blockIndex===2?[118114,118118,118126,118130,118138,118142,118150,118154]:
               blockIndex===39?[4974,4978,4986,4990]:null;
  if(!rows||data.length!==(blockIndex===2?1451940:49920))return false;
  const len=blockIndex===2?132240:112000,thickness=blockIndex===2?6:13;
  for(const tri of rows){
   const i=10*tri,[x,a,lo,,b]=data.subarray(i,i+5),hi=lo+thickness;
   if(Math.abs(a-b)!==len||!quad(tri,[x,a,lo],[x,b,lo],[x,b,hi],[x,a,hi],110,true))return false;
  }
 }
 const extra=strips.reduce((sum,[,n])=>sum+6*(n-1),0);
 for(const key of ['position','color','kind']){
  const attr=geo.getAttribute(key),src=attr.array,size=attr.itemSize;
  const dst=new src.constructor(src.length+extra*size);
  dst.set(src);
  let tail=src.length;
  for(const [tri,n,alongAB,axis] of strips){
   const start=3*tri*size,a=src[start+axis],b=src[start+axis+(alongAB?3:6)];
   for(let j=0;j<n;j++){
    const offset=j?tail:start;
    if(j){dst.set(src.subarray(start,start+6*size),offset);tail+=6*size}
    if(key!=='position')continue;
    const left=a+(b-a)*j/n,right=a+(b-a)*(j+1)/n;
    if(alongAB){
     dst[offset+axis]=dst[offset+axis+9]=dst[offset+axis+15]=left;
     dst[offset+axis+3]=dst[offset+axis+6]=dst[offset+axis+12]=right;
    }else{
     dst[offset+axis]=dst[offset+axis+3]=dst[offset+axis+9]=left;
     dst[offset+axis+6]=dst[offset+axis+12]=dst[offset+axis+15]=right;
    }
   }
  }
  geo.setAttribute(key,new T.BufferAttribute(dst,size,attr.normalized));
 }
 return true;
}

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
 // The real gate square is behind the travelling lane. Walk across it, up to
 // the actual wall and its low beds rather than stopping at an invisible line.
 if(s>16.9){
  if(x<=bridgeEnd+.4&&s>=22.45)return false;
  const setback=wallY(x)-y;
  // Walled wings, guardhouse, two short bollard runs, open central axis.
  let limit=3.45;
  if(x>=-18.1&&x<=23.5){
   if(x< -10.25)limit=4.26;
   else if(x>=-5.07&&x<4.08)limit=.64;
   else limit=x<9.1?3.9:1.91;
  }
  if(setback<=limit||Math.hypot(x-20,y+88.6)<.45)return false;
  if(hitsRow(trees,x,s,21.65,.52)||hitsRow(lamps,x,s,17.53,.46))return false;
  if(Math.abs(x-schoolStopX)<8){
   const u=stopU(x,s);
   if(Math.abs(u)<4.08&&s>21.83&&s<22.73)return false; // glazed back wall
   if(Math.abs(Math.abs(u)-3.73)<.38&&s>20.28&&s<22.73)return false; // ends
   if(Math.abs(u)<2.01&&s>20.79&&s<=21.83)return false; // bench
   if(Math.abs(u-5.18)<.84&&Math.abs(s-21.32)<.48)return false; // separate panel
   if(Math.abs(u+4.91)<.57&&Math.abs(s-21.14)<.58)return false; // bin
  }
  return true;
 }
 if(s< -16.9&&s> -22.45)return !hitsRow(oppositeTrees,x,s,-21.73,.52)&&!southShelterBlocks(x,y);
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
 if(Math.abs(x-schoolStopX)<8&&s>16.9&&s<24)return '人民大道 · 高级中学公交站';
 if(Math.abs(s)<=16.9)return '人民大道 · 斑马线';
 if(s< -16.9&&x>=-32.5&&x<=-22)return '人民大道 · 对向高级中学站（南侧）';
 if(s< -16.9&&x>=-56&&x< -32.5)return '人民大道 · 柳洲书院临街步道';
 if(x>-18.1&&x<23.5&&s>22.45)return '北校门 · 门前广场';
 if(Math.abs(x)<10&&s>16.9)return '北校门 · 校外';
 return s<0?'人民大道 · 校门对面':'人民大道 · 校侧人行道';
}

const pavingRepeatAcross=2.8,pavingWorldTile=2.4;
const pavingRepeatAlong=(dressingEnd-west)*run/pavingWorldTile;
// Top-face UVs of the south sidewalk strip, including the pavement material's
// repeat. Used only by a visual seam against the unchanged original strip.
export function southWalkSeamUV(x,y,end){
 return [(x-west)/(end-west)*pavingRepeatAlong,
  (y-roadY(x)+23.2)/6.8*pavingRepeatAcross];
}

// Deterministic, locally drawn finishes. No street-view photographs, advertising,
// personal data or synthetic route numbers are embedded in the preview.
export function exteriorFinish(kind,length=(dressingEnd-west)*run){
 const crossing=kind==='crossing';
 const m=new T.MeshStandardMaterial({roughness:crossing?.97:.9});
 if(crossing)m.name='北校门过街 · 磨耗白漆';
 if(typeof document==='undefined')return m;
 const c=document.createElement('canvas');c.width=c.height=crossing?256:512;
 const g=c.getContext('2d'),paving=kind==='paving',brick=kind==='brick',gate=kind==='gate',size=c.width;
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
 else {g.fillStyle=gate?'#8f8b82':crossing?'#e3dfd7':'#46494c';g.fillRect(0,0,size,size)}
 if(crossing){
  // A low-contrast approximation of worn paint, not a sampled photograph.
  // Don't change the stripe widths, endpoints or the walkable crossing.
  let salt=195;const rand=()=>((salt=salt*16807%2147483647)/2147483647);
  for(let i=0;i<2800;i++){
   const px=rand()*size,py=rand()*size;
   g.fillStyle=px<10||px>size-10?'rgba(78,76,70,.55)':'rgba(82,78,71,.27)';
   g.fillRect(px,py,.8+2.4*rand(),.65+2*rand());
  }
 }
 if(gate){
  // Fine, exposed aggregate rather than repeated rectangular paver joints.
  let salt=814;const rand=()=>((salt=salt*16807%2147483647)/2147483647);
  for(let i=0;i<5900;i++){
   g.fillStyle=rand()>.54?'rgba(223,220,208,.33)':'rgba(68,66,62,.32)';
   const w=.48+rand()*1.7;
   g.fillRect(rand()*512,rand()*512,w,w*.78);
  }
 }
 const pixels=g.getImageData(0,0,size,size);let seed=17;
 for(let i=0;i<pixels.data.length;i+=4){
  seed=(seed*16807)%2147483647;
  const n=(seed/2147483647-.5)*(brick||paving?20:31);
  for(let k=i;k<i+3;k++)pixels.data[k]+=n;
 }
 g.putImageData(pixels,0,0);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 if(crossing)t.repeat.set(1,7);
 else if(!brick)t.repeat.set(length/(paving?pavingWorldTile:5),paving?pavingRepeatAcross:2.94);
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
export function makeExterior(scene,veget=[],{dressingLimit=dressingEnd}={}){
 const world=new T.Group();world.visible=false;world.name='人民大道 · 北校门至高级中学站';
 world.userData.reference='2022-12 站棚、围墙与过街形式，2024-01 东侧照壁、柱灯和路桩，2024-07 报道校方供图补充岗亭与斑马线外观；位置尺寸与 2025 延续性为估建';
 const metal=0x29383c,steel=0x9aa5a5,white=0xece8db,stone=0xa49c8f,leaf=0x455e32;
 const pavement=exteriorFinish('paving'),asphalt=exteriorFinish('road');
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
  strip(west,dressingLimit,dir*8.95,14.9,.01,.18,0xffffff,asphalt);
  strip(west,dressingLimit,dir*19.8,6.8,.11,.28,0xffffff,pavement);
  for(const [a,b] of [[west,-2.5],[4.5,dressingLimit]]){
   strip(a,b,dir*16.525,.25,.13,.15,stone);
   strip(a,b,dir*15.93,.12,.021,.01,white);
  }
  for(let x=west+1;x<dressingLimit-3;x+=5.7)if(x+2.75< -3||x>5)
   for(const s of [5.18,8.78,12.38])strip(x,x+2.75,dir*s,.11,.022,.011,white);
  // Shallow transverse speed markings on the approach to each crossing.
  for(let group=0;group<3;group++)for(let i=0;i<3;i++){
   const x=crossX+dir*(7.8+group*2.8+i*.43);
   strip(x-.095,x+.095,dir*8.6,13.05,.027,.016,0xe5bc53);
  }
 }
 for(const [a,b] of [[west,-2.65],[4.65,dressingLimit]]){
  strip(a,b,0,3,.14,.3,stone);strip(a,b,0,2.54,.64,.5,leaf);
  for(let x=a+1.14;x<b-.86;x+=1.45){
   if(hedge&&x<east+20)piece(x,0,.28,1.91,2.07,.87,0xffffff,0,hedge.geometry,hedge.material);
   else piece(x,0,.6,1.85,2.48,.55+.18*Math.sin(x*3),Math.sin(x)>0?0x61753a:0x4f692f,0,crown);
  }
 }
 strip(-2.65,4.65,0,3,.01,.18,0x8c8b82);
 const crossingPaint=exteriorFinish('crossing');
 for(let i=-3;i<=3;i++){
  const x=crossX+i*.91;
  for(const dir of [-1,1])strip(x-.25,x+.25,dir*8.94,14.25,.032,.021,0xffffff,crossingPaint);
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
 // Reconnect the original gate square to the sidewalk; the two lines do
 // not run parallel. Keep the distant eastern road visible beyond the
 // manually walkable eastern edge, so it doesn't end in grass by the gate.
 const plaza=(spans,color,finish='paving')=>{
  const coords=[],uv=[],indices=[];
  for(const [a,b] of spans){
   const i=coords.length/3;
   for(const [x,s] of [[a,23.2],[b,23.2],[b,wallS(b)],[a,wallS(a)]]){
    coords.push(x,.11,-roadY(x)-s);
    uv.push(x/2.4,(s-23.2)/2.4);
   }
   indices.push(i,i+1,i+2,i+2,i+3,i);
  }
  const surface=new T.BufferGeometry();
  surface.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  surface.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  surface.setIndex(indices);surface.computeVertexNormals();
  const mat=exteriorFinish(finish,2.4);mat.map?.repeat.set(1,1);mat.color.setHex(color);
  const apron=new T.Mesh(surface,mat);apron.receiveShadow=true;
  apron.name=finish==='gate'?'北校门 · 门前灰色细砾铺面':'北校门 · 两翼步道';
  world.add(apron);
 };
 // The gate square itself is continuous grey aggregate, with the bollard
 // markings and drainage grates set into it. January 2024 alumni photo:
 // https://freewechat.com/a/MjM5NzAyMjYxMQ==/2651773484/1
 // A 2022 image also shows this finish on the gatehouse side:
 // https://www.sohu.com/a/640178319_121123704
 // Exact joints are estimated. The three pieces share the same height and
 // endpoints; neither the original indoor surface nor walking limits change.
 plaza([[-112.4,-18.4],[23.5,83]],0xe1e2e4);
 plaza([[-18.4,23.5]],0xe8e8e8,'gate');
 // Coping, joint lines, low planting and mulch, not another perimeter.
 const onWall=(x,d,h,w,depth,height,color,geom=box,mat=solid)=>
  piece(x,wallS(x)-d,h,w,depth,height,color,0,geom,mat,wallAngle);
 const course=(a,b,d,h,depth,height,color)=>
  onWall((a+b)/2,d,h,(b-a)*wallRun,depth,height,color);
 for(const [a,b] of [[-111.8,-18.4],[24,82.5]]){
  course(a,b,1.74,.155,2.24,.088,0x514539);
  for(const d of [.65,2.85])course(a,b,d,.218,.123,.216,0x888980);
  for(const x of [a,b])onWall(x,1.75,.218,.152,2.33,.216,0xa2a092);
  for(let x=a+.51;x<b-.46;x+=1.07){
   const v=Math.sin(7.1*x);
   if(hedge)piece(x,wallS(x)-1.69,.19,1.09,1.4,.74+v*.139,0xffffff,0,hedge.geometry,hedge.material,x*4.42);
   else onWall(x,1.69,.4,1.48,1.55,.49+v*.13,v>0?0x5f713b:0x495a30,crown);
  }
 }
 // The existing right screen has a low stone trough. A single continuous
 // clipped hedge replaces the impression of separate, bright red boxes.
 course(8.8,23.45,1.12,.222,.74,.224,0x92908a);
 course(8.8,23.45,1.42,.24,.16,.257,0x8d8981);
 const fineHedge=plant('黄杨',0)||hedge;
 let redLeaves;
 if(fineHedge){
  redLeaves=new T.BufferGeometry();
  for(const [key,attr] of Object.entries(fineHedge.geometry.attributes))
   redLeaves.setAttribute(key,key==='color'?attr.clone():attr);
  const {color}=redLeaves.attributes;
  for(let i=0;i<color.count;i++)
   color.setXYZ(i,.017+color.getY(i)*.62,.008+color.getX(i)*.39,.009+color.getY(i)*.16);
 }
 if(redLeaves){
  // Let foliage show from the street, not the top of an opaque stand-in hedge.
  // Soil sits just below the stone cap; no change to that cap or its footprint.
  course(8.87,23.32,1.12,.340,.485,.025,0x463931);
  // Jan 2024 side view: a close-trimmed fine-leaf hedge inside the stone trough,
  // not the wide rotated bush cards that used to project through its front.
  // Retain the trough, underplanting and all navigation; fit only this render batch.
  for(let i=0;i<44;i++){
   const x=9.235+i*.320,v=Math.sin(81*x);
   piece(x,wallS(x)-1.105,.350,.555,.345,.532+v*.017,0xffffff,0,redLeaves,fineHedge.material,wallAngle+.034*v);
  }
 }else{
  course(8.87,23.32,1.12,.549,.485,.344,0x4d2e29);
  for(let x=9.16;x<23.32;x+=.405){
   const v=Math.sin(81*x);
   onWall(x,.98,.607,.815,.74,.49+v*.04,v>0?0x633634:0x563633,crown);
  }
 }
 // The silver bollard runs on either side leave the middle of the gate clear.
 for(const [a,b] of [[-10.2,-5.02],[4.04,9.1]]){
  course(a,b,3.48,.121,1.09,.017,0x676867);
  for(let x=a+.29;x<b-.29;x+=.53)
   piece(x,wallS(x)-3.48,.137,.246,1.17,.013,0xe9bb50,0,box,solid,wallAngle+.39);
  course(a,b,4.38,.126,.29,.02,0x4b4a45);
  for(let x=a;x<=b;x+=.079)onWall(x,4.38,.14,.034,.268,.009,0x858481);
 }
 // Base rings on tree pits and visible paving joints at the rear of the walk.
 for(const [a,b] of [[bridgeEnd,-10.6],[9.6,82]]){
  strip(a,b,23.24,.24,.123,.019,0x918d81);
  strip(a,b,23.55,.076,.12,.014,0xd4c9b6);
 }
 for(const x of trees)for(const dir of [-1,1]){
  piece(x+dir*.76/run,21.65,.137,.076,1.47,.05,stone);
  const s=21.65+dir*.697*run;
  piece(x-dir*.697*skew,s,.137,1.46,.076,.05,stone);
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
 // Continue the far-side vegetation beyond the playable boundary.
 const distant=canopies[1];
 if(distant)for(let x=east+7;x<dressingLimit;x+=10)
  piece(x,-21.73,.13,1,1,1.22,0xffffff,0,distant.geometry,distant.material,x*1.91);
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
  mesh.receiveShadow=true;mesh.castShadow=material!==glass;
  if(geometry===redLeaves)mesh.name='照壁暗红矮篱 · 收在石槽内';
  world.add(mesh);
 }
 makeSouthAcademy(world);
 scene.add(world);return world;
}
