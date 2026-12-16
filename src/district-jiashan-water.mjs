// Overview only, factual water shape, not shoreline access or surveyed width.
// © OpenStreetMap contributors, ODbL 1.0. way 209268014 v20, 2025-05-28.
// The 2026 export has the same local ordered bank vertices. Esri World Imagery
// z17/53721/109565 confirms the widening and existing main bridge visually.
// The two joins intentionally taper to the coarse backdrop outside the sample.
const river=[[-688.1,858],[-294.6,940.3],26],bridge=[[-381.3,897.6],[-386.4,966.2],4];
const banks=[
 [-470,887.9193,915.0192],[-431.2,895.4523,926.2],[-405,900.5391,939.5],
 [-394.9,902.5,944.2115],[-371.8,907,954.9874],[-367.7,907.7972,956.9],
 [-349,911.4333,958.6878]
];
function match(row,want){return row[2]===want[2]&&row[0][0]===want[0][0]&&row[0][1]===want[0][1]&&row[1][0]===want[1][0]&&row[1][1]===want[1][1];}
export function jiashanWater(roads,water){
 const rows=water.filter(row=>match(row,river));
 const deck=roads.filter(row=>match(row,bridge));
 // Fail closed if a later district export changes these source segments.
 if(rows.length!==1||deck.length!==1)return null;
 const [[ax,ay],[bx,by],w]=rows[0];
 const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy),tx=dx/len,ty=dy/len;
 const cap=w*.16,half=w/2;
 const end=(x,y,d,s)=>[x+tx*d-ty*half*s,y+ty*d+tx*half*s];
 const edge=(x,s)=>[x,ay+(x-ax)*dy/dx+s*half/tx];
 const bank=(side)=>banks.map(r=>[r[0],r[side]]);
 const rim=[end(ax,ay,-cap,-1),edge(-480,-1),...bank(1),edge(-320,-1),end(bx,by,cap,-1),
  end(bx,by,cap,1),edge(-320,1),...bank(2).reverse(),edge(-480,1),end(ax,ay,-cap,1)];
 return {water:water.filter(row=>row!==rows[0]),rim,deck};
}
