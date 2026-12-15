import * as T from 'three';

// The Aug 2025 aerial shows green and blue seating, with red below the short white canopy.
// Change only the faces of the existing west stand, keeping the original walkable geometry.
export function standColors(id,x,y,z,base) {
 if(x< -30.2||x> -22.4||y<100||y>189.5||z<.39||z>3.65)return base;
 if(id===118)return [156,16,28,base[3]];
 if(id===84){
  if(y<112.5)return [22,96,55,base[3]];
  return [11,64,144,base[3]];
 }
 return base;
}

const rooms=[[0,0],[82,0],[-6,35],[83,35]];
export function obsoleteDormBedding(id,x,y,z){
 if((id!==85&&id!==113&&id!==94)||z<.60||z>.99)return false;
 return rooms.some(([dx,dy])=>x>dx-87.8&&x<dx-68.2&&y>dy+247.34&&y<dy+249.43);
}

// Thin white net curtains, a removable furnishing layer over the existing loft beds.
export function dormDetails(scene){
 const fabric=new T.MeshStandardMaterial({color:0xf6f5ec,side:T.DoubleSide,transparent:true,opacity:.62,depthWrite:false,roughness:1});
 const wood=new T.MeshStandardMaterial({color:0xb48452,emissive:0xb48452,emissiveIntensity:.34,roughness:.82});
 const ivory=new T.MeshStandardMaterial({color:0xe4dfcf,emissive:0xe4dfcf,emissiveIntensity:.36,roughness:.88});
 const iron=new T.MeshStandardMaterial({color:0x4c4842,roughness:.7});
 const trim=new T.MeshStandardMaterial({color:0xd3d2ca,roughness:.8});
 const beds=[-87.686,-82.656,-74.296,-69.266];
 function drape(a,b,z0,z1,normal,phase){
  const n=16,v=[],idx=[];
  for(let i=0;i<=n;i++){
   const t=i/n,x=T.MathUtils.lerp(a[0],b[0],t),y=T.MathUtils.lerp(a[1],b[1],t);
   const w=.018*Math.sin(7*Math.PI*t+phase);
   v.push(x,z1+.016*Math.cos(t*3),-y, x+normal[0]*w,z0+.025*Math.cos(t*5+phase),-y-normal[1]*w);
   if(i){const j=i*2;idx.push(j-2,j-1,j,j,j-1,j+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
  return new T.Mesh(g,fabric);
 }
 const group=new T.Group();
 function box(x,y,z,w,d,h,m){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,z,-y);group.add(o);
 }
 for(const [dx,dy] of rooms){
  for(const v of beds){
   const x=v+dx,y=247.41+dy,xx=x+.952,yy=y+1.94;
   box(x+.46,y+.39,1.06,.8,.70,1.76,wood);
   box(x+.87,y+.39,1.06,.035,.63,1.70,ivory);
   box(x+.046,y+.39,1.06,.032,.64,1.70,ivory);
   box(x+.90,y+.57,1.02,.02,.04,.16,iron);
   box(x+.46,y+1.34,.81,.84,1.13,.055,wood);
   box(x+.46,y+1.34,1.42,.84,1.13,.047,wood);
   box(x+.071,y+1.34,1.01,.045,1.12,.80,wood);
   box(x+.46,y+.825,.64,.82,.045,1.27,wood);
   // One long edge follows the bed rail; a short return suggests the wrap without obscuring the desk.
   group.add(drape([xx-.034,y],[xx-.034,yy],2.23,3.02,[1,0],v));
   group.add(drape([x+.035,yy],[xx-.035,yy],2.24,3.02,[0,1],v));
   const track=new T.Mesh(new T.BoxGeometry(.022,.018,1.94),trim);track.position.set(xx-.034,3.04,-(y+.97));group.add(track);
  }
 }
 scene.add(group);
}
