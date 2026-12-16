// Derived from OSM contributors (ODbL), 2025-05-22 relation 19161041. Local XY
// uses the exact 0.1 m transform in tools/district08.py. Visual overview only:
// none of these features are added to the first-person floor or collision graph.
import * as T from 'three';
export const LAKE_LOOKOUT=1388710776;
const outer=[[414.7,-13.6],[413.1,-8.7],[410.2,-5.6],[407.6,-2.9],[411.5,0.3],[416.3,2.6],[421.7,4.1],[427.6,5.0],[431.9,4.4],[437.1,3.5],[440.9,2.0],[443.3,0.1],[447.3,-2.8],[456.6,-9.1],[461.8,-11.3],[466.3,-13.1],[474.8,-14.8],[479.4,-14.9],[485.7,-13.7],[491.7,-12.5],[497.9,-9.2],[503.9,-4.7],[508.7,9.9],[521.1,27.6],[524.9,31.2],[531.3,33.4],[536.6,34.2],[545.8,36.3],[552.3,38.6],[557.8,41.7],[567.8,49.0],[574.5,57.4],[576.2,62.5],[577.8,67.3],[577.7,74.1],[576.6,82.3],[575.2,89.4],[572.9,95.6],[570.1,101.5],[567.7,105.5],[564.7,109.3],[559.8,112.2],[546.8,118.8],[542.4,120.4],[538.8,125.9],[537.2,130.6],[536.7,136.9],[537.7,141.6],[539.9,145.1],[542.5,148.8],[548.2,153.9],[550.8,154.8],[553.7,155.3],[555.3,157.2],[557.8,158.3],[558.9,160.0],[579.2,169.8],[592.9,172.9],[605.2,173.0],[626.6,171.0],[632.1,169.9],[636.4,167.9],[639.9,163.8],[644.2,154.1],[647.5,144.6],[647.9,143.2],[646.5,144.3],[641.5,152.3],[639.9,154.4],[637.0,157.1],[631.0,160.1],[625.4,160.1],[620.8,160.0],[616.5,158.9],[613.0,157.9],[609.5,155.5],[606.9,152.3],[605.9,150.0],[606.5,144.8],[607.9,139.8],[615.6,130.5],[621.8,124.4],[624.4,123.4],[631.7,122.1],[641.6,117.5],[647.1,113.7],[652.4,104.3],[656.6,93.7],[659.6,79.5],[655.5,78.6],[653.4,57.2],[648.1,54.6],[643.5,52.6],[639.3,47.6],[635.1,44.6],[629.3,43.9],[625.2,43.3],[621.0,41.4],[615.0,36.1],[612.3,31.1],[609.5,26.1],[606.5,15.2],[605.0,6.5],[606.1,-1.4],[608.7,-9.8],[607.3,-14.4],[600.6,-16.7],[593.7,-17.3],[587.0,-15.6],[582.1,-13.9],[563.3,-6.3],[560.9,-5.3],[557.4,-5.5],[555.2,-7.0],[536.6,-30.3],[518.4,-52.9],[515.5,-59.7],[514.2,-63.4],[513.8,-68.2],[515.5,-73.9],[520.0,-78.3],[524.2,-84.8],[525.8,-89.7],[528.7,-91.9],[525.2,-102.1],[519.1,-108.4],[507.8,-124.3],[498.9,-125.0],[490.0,-111.4],[489.0,-102.4],[490.3,-93.8],[495.2,-87.4],[500.4,-82.9],[506.6,-76.7],[507.6,-61.7],[501.5,-45.9],[496.2,-35.2],[491.6,-29.5],[485.8,-25.8],[475.7,-19.9],[468.2,-17.3],[464.1,-17.4],[458.8,-18.9],[454.3,-21.2],[448.7,-26.7],[440.3,-34.5],[433.7,-37.8],[426.7,-39.7],[419.7,-39.8],[412.6,-39.1],[414.9,-33.9],[416.2,-28.7],[416.0,-24.3],[405.5,-24.2],[404.1,-18.1]]; // 207625289
const northIsland=[[556.0,139.7],[554.1,134.8],[554.7,128.9],[557.0,122.7],[560.7,118.1],[566.0,114.7],[570.7,114.0],[577.0,115.1],[580.7,115.9],[586.2,119.1],[587.7,121.5],[587.8,124.0],[586.9,126.5],[584.7,130.4],[581.9,134.4],[578.7,137.9],[576.1,139.6],[573.6,140.5],[568.4,141.6],[564.7,142.2],[561.7,142.5],[559.4,142.3],[557.5,141.2]]; // 1388710769
const fountain=[[619.3,94.6],[618.2,97.8],[616.1,100.6],[613.3,102.5],[610.0,103.5],[606.5,103.4],[602.9,102.1],[600.0,99.7],[598.1,96.4],[597.4,92.7],[598.0,88.9],[599.9,85.6],[602.8,83.2],[606.3,81.8],[610.1,81.7],[613.7,83.0],[616.5,85.1],[618.4,87.9],[619.4,91.2]]; // 1388711393
const crescent=[[587.6,65.6],[585.5,66.0],[583.4,65.5],[581.0,63.9],[579.0,60.8],[577.4,56.0],[574.8,51.6],[568.6,46.1],[564.9,43.2],[560.5,38.9],[560.0,36.2],[560.8,33.9],[562.8,31.4],[566.6,29.8],[570.2,30.0],[573.6,30.8],[575.6,32.5],[579.4,37.7],[583.5,43.4],[587.1,51.1],[588.7,55.2],[590.6,60.4],[590.0,64.0]]; // 1388711394
const backEdge=[[561.1,106.2],[564.8,103.0],[566.8,97.8],[568.6,89.5],[570.2,78.3],[569.2,68.0],[566.9,59.4],[563.4,54.4],[558.3,50.2]]; // 1388710783, vertices 5..13
const V=([x,y])=>new T.Vector2(x,y);
const point=([x,y],h)=>new T.Vector3(x,h,-y);
const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
const panel=basic(0xdfd7be), cloth=basic(0xf5f4e7), steel=basic(0x797b73);
function plane(name,ring,level,material,holes=[]){
 const s=new T.Shape(ring.map(V));s.holes=holes.map(h=>new T.Path(h.map(V)));
 const m=new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI/2),material);
 m.position.y=level;m.name=name;return m;
}
function beams(name,rows,material){
 const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,rows.length);
 const o=new T.Object3D(),axis=new T.Vector3(1,0,0);
 rows.forEach(([a,b,w],i)=>{
  o.position.copy(a).lerp(b,.5);o.scale.set(a.distanceTo(b),w,w);
  o.quaternion.setFromUnitVectors(axis,b.clone().sub(a).normalize());
  o.updateMatrix();m.setMatrixAt(i,o.matrix);
 });
 m.name=name;return m;
}
export function addLiuzhouLake(layer,detail){
 // The older single polygon is a separate southern stream. Keep it. Cut
 // three true holes, not a square lake or an island painted over the water.
 layer.add(plane('柳洲 · 中心湖',outer,-.224,basic(0x80a29b),[northIsland,fountain,crescent]));
 const grass=basic(0x98b680);
 layer.add(plane('柳洲 · 湖心岛',northIsland,-.148,grass),plane('柳洲 · 弯月形小岛',crescent,-.148,grass),
  plane('柳洲 · 音乐喷泉水面',fountain,-.224,basic(0x759b98)));
 const rings=[];
 for(const r of [10.35,6.7,3.3]){
  const pts=Array.from({length:48},(_,i)=>point([608.4+Math.cos(i*Math.PI/24)*r,92.6+Math.sin(i*Math.PI/24)*r],-.15));
  pts.forEach((p,i)=>rings.push(p,pts[(i+1)%pts.length]));
 }
 const tracks=new T.LineSegments(new T.BufferGeometry().setFromPoints(rings),new T.LineBasicMaterial({color:0x496d68}));
 tracks.name='柳洲 · 喷泉环线（估建）';detail.add(tracks);
 // Historical photos show warm decking and brown X panels facing the white
 // paired sails. Infer only the short arc between the mapped shore and path.
 // Neither the rail count nor its precise endpoints are survey measurements.
 const bank=outer.slice(30,40);
 detail.add(plane('柳洲 · 西岸弧台',[...bank,...backEdge],-.065,basic(0xc38e7a)));
 const parts=[],path=[bank[0]];
 for(let i=1;i<bank.length;i++){
  const a=V(bank[i-1]),b=V(bank[i]),n=Math.ceil(a.distanceTo(b)/2.95);
  for(let j=1;j<=n;j++)path.push(a.clone().lerp(b,j/n).toArray());
 }
 path.forEach((p,i)=>{
  parts.push([point(p,-.065),point(p,1.09),.15]);
  if(!i)return;const q=path[i-1];
  parts.push([point(q,.96),point(p,.96),.10],[point(q,.02),point(p,.96),.10],[point(q,.96),point(p,.02),.10]);
 });
 detail.add(beams('柳洲 · 湖岸交叉木栏',parts,basic(0x704e3c)));
 addLiuzhouCanopy(detail);
}
export function lakeLookout(footprint){
 // The 2025 mapped viewpoint, not a 10 m commercial block. Twin membrane
 // peaks are supported by the 2020 photos; roof height and overhang estimated.
 const g=new T.Group();g.name='柳洲 · 白色双峰膜亭';
 g.add(plane('观景台',footprint,.09,panel));
 const poles=[],top=[];
 for(const [cy,rise] of [[82.8,5.3],[88.3,6.2]]){
  const cx=646.55;const xyz=(ang,s)=>[cx+4.8*Math.cos(ang)*s,2.62+(rise-2.62)*(1-s)**2+.32*s*Math.cos(4*ang),-(cy+3.28*Math.sin(ang)*s)];
  for(let k=0;k<24;k++){
   const a=k*Math.PI/12,b=(k+1)*Math.PI/12;
   for(let j=0;j<4;j++){
    const lo=j/4,hi=(j+1)/4;
    top.push(...xyz(a,lo),...xyz(a,hi),...xyz(b,hi));
    if(j)top.push(...xyz(a,lo),...xyz(b,hi),...xyz(b,lo));
   }
  }
  for(const s of [-1,1]){
   const loc=[cx+3.1*s,cy];poles.push([point(loc,.09),point(loc,3.20),.17]);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(top,3));
 const sails=new T.Mesh(geo,cloth);sails.name='双峰白篷';
 g.add(sails,beams('亭柱',poles,steel));return g;
}

// Photo-aligned vegetation masses only, never tree positions or species.
// ThePaper 2020-09-20 (newsDetail_forward_9269457) and the park aerial
// credited to 嘉善发布 reposted 2025-10-29 (Sohu a/948617598_120200193;
// capture date not known) both show thick green behind the west arc and
// behind the paired white sails, and a mostly open crescent islet.
// The loose boundaries/heights are estimates, not a botanical survey.
function addLiuzhouCanopy(detail){
 const zones=[
  {name:'西岸绿荫',cells:[
   [530,58,6.9,8.3,5.8],[542,59,7.2,7.8,6.5],[528,71,6.5,8.1,7.8],
   [543,71,8.4,8.8,7.3],[553,72,5.5,9.2,6.2],[528,84,6.6,9.2,7.9],
   [541,85,8.8,9.9,8.6],[552,86,5.5,10.6,7.2],[530,98,6.9,8.9,6.2],
   [542,99,7.7,9.4,8.3],[551,99,5.1,8.4,6.2],[537,109,7.9,5.3,5.9]]},
  {name:'东岸树冠背景',cells:[
   [680,106,6.3,6.8,5.4],[690,110,4.9,6.6,5.4],[678,118,7.1,8.6,6.8],
   [691,123,8.6,7.2,7.7],[705,122,8.0,6.5,6.9],[679,131,7.7,7.8,6.6],
   [692,136,8.3,8.7,8.4],[706,137,8.4,7.7,7.8],[681,143,8.6,5.9,5.7]]},
  {name:'弯月形小岛 · 疏植',cells:[
   [566.3,34.7,2.1,1.9,1.15],[568.8,38.6,1.7,2.1,.82],
   [576.4,47.9,2.5,1.75,1.25],[582.3,54.8,1.75,2.25,1.35],
   [584.8,60.2,2.3,1.95,1.60]]}
 ];
 const o=new T.Object3D();
 const leaf=new T.IcosahedronGeometry(1,1);
 const material=new T.MeshLambertMaterial({color:0xffffff});
 const shades=[0x526f46,0x55784b,0x69874e,0x628055,0x52734c,0x70905a];
 for(const [zone,{name,cells}] of zones.entries()){
  // Lobes add volume to each continuous mass without claiming individual trees.
  // Stay inside the cell's horizontal envelope (avoid mapped paths and water).
  const cloud=new T.InstancedMesh(leaf,material,cells.length*(zone===2?3:4));
  cloud.name='柳洲 · '+name+'（估建）';
  const bands=zone===2?[[0,0,.3,.94,.35],[-.18,.18,.56,.65,.51],[.17,-.07,.65,.57,.35]]:
   [[0,0,.24,.92,.41],[.26,-.13,.55,.65,.43],[-.27,-.18,.52,.68,.4],[.02,.28,.66,.63,.34]];
  let i=0;
  for(const [x,y,w,d,h] of cells)for(const [dx,dy,y0,spread,rise] of bands){
   o.position.set(x+dx*w,h*y0-.20,-(y+dy*d));
   o.scale.set(w*spread,h*rise,d*spread*.93);o.rotation.y=0;o.updateMatrix();
   cloud.setMatrixAt(i,o.matrix);cloud.setColorAt(i,new T.Color(shades[(i*7+zone*2)%shades.length]));i++;
  }
  cloud.computeBoundingSphere();detail.add(cloud);
 }
}
