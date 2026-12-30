
const teachingRows=[[-68.1,-66.01,-57.10],[-31.12,-29.091,-20.10],[10.05,11.99,20.90],[49.26,50.627,62.44]]
let classic=0,doors=0
// Generated kit data drives the check. A standard classroom has an interactive
// board AND an actual set of paired desks, and is reachable from the corridor.
let classroomCounts=new Map()
for(let [label,{rows}] of Object.entries(meta.kits)){
 if(!label.startsWith("单人课桌"))continue
 for(let a of rows){
  let x=a[3],y=a[7],u=Math.round(a[11]/3.8)
  let k=teachingRows.findIndex(p=>p[1]<y&&p[2]>y)
  if(k<1||x< -108.36||x> -51.55)continue
  let i=Math.floor((x+108.36)/9.468)
  let key=[u,k,i].join(',')
  classroomCounts.set(key,1+(classroomCounts.get(key)||0))
 }
}
for(let [key,count] of classroomCounts){
 if(count<20)continue
 const [u,k,i]=key.split(',').map(Number)
 classic++
 const x=-108.36+i*9.468
 const [corr,y,b]=teachingRows[k],mid=.5*(y+b)
 let back=x+1.332,front=x+9.468-1.332,aisle=x+7.62
 start(back,corr,u)
 go(back,mid,u,'rear door')
 go(aisle,mid,u,'seat aisle')
 go(aisle,y+1.211,u,'lectern')
 go(front,y+1.211,u,'front aisle')
 go(front,corr,u,'front door')
 doors+=2
}
console.log('Classes',classic,'doors',doors)
if(classic!==52){issues++; console.log("Expected 52 study spaces")}
for(let u=0;u<5;u++){
 start(-80,-68.1,u);go(-80,-60);go(-80,-68.1)
 if(u===1||u===2){
  start(-48.52,8.55,u);go(-25.84,8.55);go(-48.52,8.55)
 }
}
for(let [k,i] of [[0,1],[3,2]]){
 const [corr,y]=teachingRows[k]
 const x=-108.36+i*9.468+1.325
 start(x,corr);go(x,y+1.37)
}
start(-79.95,-31.12);go(-79.95,-25.99);go(-79.95,-31.12)
start(-48.52,49.26);go(-53.89,49.26);go(-53.89,53.88);go(-65.31,53.88)
start(-48.52,10.05);go(-53.72,10.05);go(-53.72,14.64);go(-67.58,14.64)
start(-48.52,-68.1);go(-53.82,-68.1);go(-53.82,-62.87);go(-62.84,-62.87)
start(-48.52,-24.43);go(-48.52,49.26)


start(-49.966,87.572);go(-49.966,97.835);go(-53.173,97.835);go(-53.173,100.631)
go(-46.672,100.631);go(-46.672,95.32);go(-49.966,95.32)
start(-53.041,95.63,1);go(-53.413,95.63);go(-53.413,100.331);go(-46.403,100.331);go(-46.403,95.533);go(-49.966,95.533)
for(const [x,y] of [[-52,97],[-47.9,98.5],[-49.966,97.987]]){
 if(can(x,y)){issues++;console.log('walk over practice lobby',x,y)}
 else passed++
}
start(-49.966,87.572);go(-49.966,95.682);go(-68.141,95.682)
for(let i=0;i<4;i++){
 const x=i%2?-65.379:-68.141
 go(x,py);go(x,i%2?95.63:107.413,i+1,"practice up")
 if(i===1){go(-53.041,95.63);go(-47.4,95.63);go(-68.141,95.63)}
}
for(let i=3;i>=0;i--){
 const x=i%2?-65.379:-68.141
 go(x,py);go(x,i%2?107.413:95.63,i,"practice down")
}
for(let u=0;u<5;u++){
 start(-49,60,u);move(0,6.02)
 if(u===1&&py<65.48||u!==1&&py>62.53){issues++;console.log('practice level',u,py)}
}
start(-49,64.23,1);move(0,8);if(py>66.402){console.log('missing guardrail',py);issues++}


for(let u=0;u<5;u++){
 start(-62.451,95.63,u)
 go(-62.451,107.423);go(-62.451,95.63)
 for(const x of [-58,-82,-94.512,-104.489]){
  go(x,95.63);go(x,99.877);go(x,95.63)
 }
}
start(-82,95.624);go(-82,107.21);go(-82,95.624)
start(-62.451,95.63,3)
go(-82,95.63);go(-82,105.053)
go(-87.306,105.053);go(-87.306,99.057);go(-82,99.057);go(-87.306,99.057)
go(-87.306,105.053);go(-73.849,105.053,3,'listening platform')
go(-82,105.053);go(-82,95.633)
start(-82,95.633,3);go(-82,99.056);go(-71.866,99.056);go(-71.866,104.211);go(-71.866,99.056)
go(-82,99.056);go(-82,95.633)


start(-113.421,65.7)
go(-113.421,57.77); go(-120.98,57.77)
move(-1.61,0)
if(px< -121.31){issues++;console.log('quay ledge',px)}
go(-113.42,57.77);go(-113.42,65.7);go(-151.4,65.7)
start(-129.982,65.7);move(0,6)
if(py>68.245||py<67.859){issues++;console.log('bridge northern rail',py)}
start(-129.982,65.7);move(0,-6)
if(py<63.159||py>63.555){issues++;console.log('bridge southern rail',py)}
start(-116.304,55.654);move(-4.2,0)
if(px< -118.36){issues++;console.log('stone table',px)}


start(-148.74,196);go(-163.2,196);go(-163.2,209.83);go(-163.2,196)
go(-166.211,196);go(-166.211,173.03);go(-161.41,173.03)
go(-161.41,190.6,1);go(-191,190.6);go(-191,207.41);go(-162.053,207.41)
go(-162.053,190.66);go(-161.41,190.66);go(-161.41,172.32,0)
for(const y of [188.31,196,203.699]){
 start(-176.42,196);go(-176.42,y);go(-200.154,y);go(-200.154,196);go(-206,196)
}


for(let d of [-1,1]){
 const y=144.4+d*15.747
 start(-11,y);go(-18,y);go(-20.495,y);go(-27.378,y);go(-27.378,144.4);
 go(-24.456,144.4);go(-27.378,144.4);go(-27.378,144.4-d*15.747);go(-10,144.4-d*15.747)
 const q=144.4+55*d
 start(-13.45,q);go(-27.74,q);go(-27.74,144.4+25*d);go(-27.74,q);go(-16,q)
}
// Measure against the new curved rail at 27 different points. The player
// must reach the balcony, stop inside the physical ironwork and stay upstairs.
for(let offset=-13;offset<=13;offset++){
 start(-25.42,144.4+offset);move(9.45,0)
 const edge=-22.914+1.14*(1-(offset/14.48)**2)-.059
 if(px>edge-.292||px<edge-.566||Math.abs(height(px,py)-4.67)>.04){
  issues++;console.log("stand edge",offset,px,py,edge,height(px,py))
 }else passed++
}
start(-11.45,144.4);move(-11,0)
if(px< -18.201){issues++;console.log("stand rail",px,py)}
const trackX=32.42,trackY=141.17,half=(400-2*Math.PI*36.8)/4
for(let r of [36.8,45.59]){
 start(trackX-r,trackY)
 for(let s of [-1,1]){
   go(trackX+r*s,trackY+half*s)
   for(let i=1;i<=36;i++){
    let a=Math.PI*i/36
    go(trackX+s*r*Math.cos(a),trackY+s*(half+r*Math.sin(a)),0,'track')
   }
 }
 go(trackX-r,trackY)
}

start(-35.5,143.48);go(-26.4,143.48)
if(!lowerStand){console.log('not below');issues++}
go(-35.5,143.48)
if(lowerStand){console.log('still below');issues++}
start(-35.54,143.18);go(-60.612,143.18);go(-60.612,138.131);go(-83.21,138.131)
start(37.812,266.16);go(67.73,266.16);go(67.73,282.176)


let bedrooms=0
for(const [j,[a,b,s]] of dormFoot.entries()){
 const e=a+(s<0?0:50.128),pt=w=>e+s*w
 const top=b+11.854,low=b+2.217,ax=a+25.064
 start(ax,b-3.83)
 go(ax,top)
 go(pt(1.001),top)
 for(let u=0;u<4;u++){
  let xx=pt(u%2===0?2.752:4.782)
  go(xx,py);go(xx,u%2?top:low,u+1,'dorm up')
  if(!(u%2)){
   go(pt(.955),low);go(pt(.955),top);go(ax,top);go(pt(.955),top);go(pt(.955),low)
  }
 }
 for(let u=3;u>=0;u--){
  let xx=pt(u%2===0?2.752:4.782)
  go(xx,py);go(xx,u%2?low:top,u,'dorm down')
 }
 go(ax,top);go(ax,b+16.497)
 for(let u=0;u<5;u++){
   start(pt(1.04),top,u)
   go(a+(s===1?1:48.72),top)
   for(let i=0;i<13;i++){
    if(!u&&(i===6||j===0&&i===5))continue
    let X=a+(i+.5)*3.856
    go(X+.691,top)
    go(X+.691,b+7.464)
    go(X,b+7.464)
    go(X,b+.736)
    go(X,b+7.464)
    go(X+.691,b+7.464)
    go(X+.691,top)
    bedrooms++
   }
 }
}
console.log('Dorm rooms',bedrooms)
if(bedrooms!==255||meta.kits["公寓 · 两床与共用踏步柜"].rows.length!==510)issues++


start(-35.441,227.16);go(-35.441,269.913);go(-35.441,301.22)
go(-35.441,259.914);go(-35.441,269.913)
for(let v of [-1,1]){
 start(-35.441,259.981)
 for(let j=1;j<=24;j++){
   let r=Math.PI*j/24
   go(-35.441+v*9.22*Math.sin(r),269.913-9.22*Math.cos(r),0,'plaza')
 }
}


// Administrative building. Reach both terraces by foot from the main spine.
for(let i=0;i<3;i++){
 start(-48.428,8.024,i)
 go(-21.28,8.024,i,'entry from bridge')
 go(-21.28,3.468)
 go(-12.482,3.468)
 go(-10.045,3.468)
 go(.006,3.468)
}
function atriumSide(side){
 go(side*3.414,4.03);go(side*3.414,9.566);go(0,9.566)
}
for(let u=1;u<=3;u++){
 start(0,3.407,u)
 for(let x of [-4.92,-1.142,2.842]){
  go(x,3.407);move(0,3)
  if(py>=4.753){issues++;console.log("atrium south side",x,py,u)}
  else passed++
  go(x,3.407)
 }
 start(-5.937,6.397,u);move(2,0)
 if(px> -5.111){issues++;console.log("atrium west side",px,u)}
 else passed++
}
start(0,3.449);go(4.138,3.449);go(4.138,6.635)
for(let j of [0,1,2]){
 const y=j===1?8.637:6.635
 go(px,y);go(j===1?4.063:12.26,y,j+1,"relief up")
}
go(12.26,3.37);go(0,3.37);go(12.26,3.37)
for(let j of [2,1,0]){
 const y=j===1?8.637:6.635
 go(px,y);go(j===1?12.26:4.138,y,j,"relief down")
}
go(4.138,3.449);go(0,3.449)
start(0,-11.71);go(0,3.476);atriumSide(-1);go(0,15.68);go(0,9.566);go(-3.414,9.566);go(-3.414,3.43);go(0,3.43)
go(-10.045,3.43)
for(let j of [0,1,2]){
 go(j===1?-7.938:-10.045,py)
 go(px,j===1?3.37:-5.328,j+1,'office up')
 if(j!==1){
   go(-12.437,py);go(px,3.436)
   go(-12.437,-5.328)
 }
}
for(let j of [2,1,0]){
 go(j===1?-7.938:-10.045,py)
 go(px,j===1?-5.328:3.37,j,'office down')
}
go(0,3.37);go(0,-11.61)


for(let u of [1,2]){
 start(-21.678,3.435,u)
 go(-4.764,3.435)
 go(-4.764,-3.83)
 if(u==2){
  go(-5.401,py)
  go(px,-.792);go(4.81,-.792)
  go(px,-6.959)
  go(-5.401,-6.959)
  go(-5.401,-3.83)
  go(-4.764,-3.83)
 }else{go(3.373,-3.83);go(-4.764,-3.83)}
 go(-4.764,3.426)
 go(-12.432,3.426)
}


for(let d of [-1,1]){
 start(0,-75.15)
 go(0,-62.795);go(d*8.12,-62.795);go(d*8.12,-52.373);go(0,-52.373)
 go(-d*8.388,-52.373)
 go(-d*8.388,-11.888)
 go(0,-11.888);go(0,4.03);atriumSide(d);go(0,16.024)
 start(0,-52.373);move(0,9)
 if(py> -50.795){issues++;console.log("pool rim") }
}


// East gallery, side stairs, and the adjusted ramp beside the central offices
for(let floor=0;floor<3;floor++){
 start(22.471,3.21,floor);go(31.507,3.21);go(31.507,20.561);go(61.491,20.561)
 go(31.507,20.561);go(31.507,-33.57);go(36.943,-33.57);go(31.507,-33.57);go(31.507,3.21);go(22.471,3.21)
}
start(35.944,39.777);go(35.944,31.899);go(31.507,31.899);go(31.507,20.633);
go(61.491,20.633);go(61.491,31.879,1);go(63.761,31.879);go(63.761,21.551,2)
go(61.491,21.551);go(61.491,20.311);go(31.507,20.311)
start(31.729,-32.711);go(31.729,-43.581,1);go(34.021,-43.581);go(34.021,-33.114,2);go(31.729,-33.114);go(31.729,-43.581,3)
go(31.729,-33.114,2);go(34.021,-33.114);go(34.021,-43.581,1);go(31.729,-43.581);go(31.729,-33.114,0)


// The new east wing, including the two separate library doors, shelves, the
// elevated hall and its stepped aisles. Approach all of them on foot.
for(const xx of [44.745,48.701]){
 start(xx,-56.41);go(xx,-38.23);go(46.441,-38.23);go(46.441,-23.049);go(46.441,-13.611);go(31.491,-13.611)
}
start(31.731,-33.351);go(31.731,-43.547,1);go(31.731,-44.243);go(36.224,-44.243);go(36.224,-39.241);go(65.43,-39.241);go(46.484,-39.241)
go(46.484,-14.313);go(51.109,-14.313)
for(let off of [-3.533,3.533,-7.96,7.96]){
 go(51.109,-14.313+off);go(63.475,-14.313+off)
 go(51.109,-14.313+off);go(51.109,-14.313)
}
go(31.517,-14.313);go(31.517,3.334);go(20.862,3.334)

for(const u of [1,2]){
 start(-48.52,-30.745,u);go(-41.377,-30.745);go(-42.18,-31.73);go(-48.5,-31.472)
}
start(-35.5,-46.326);go(-36.141,-38.748);go(-34.78,-30.718);go(-42.943,-30.711);go(-42.943,-24.43);go(-46.941,-24.43)

// Check the tower from the 5th-floor gallery then back without shortcuts.
start(-48.52,-28.427,4)
for(let j=0;j<4;j++){
 const x=j%2?-44.552:-46.06
 go(x,py);go(x,j%2?-28.428:-21.47,5+j,'tower up')
}
go(-43.425,-28.428);go(-43.425,-25.749);go(-41.768,-25.749);go(-43.414,-25.226);go(-43.414,-28.373)
for(let j=3;j>=0;j--){
 const x=j%2?-44.552:-46.06
 go(x,py);go(x,j%2?-21.473:-28.466,4+j,'tower down')
}
go(-48.52,-28.466)


// Lower flight, return landing and upper gallery. No opening into the locked room.
start(-103.648,-68.02)
go(-103.648,-60.534)
go(-104.172,-60.534)
go(-104.172,-59.997)
if(can(-103.43,-59.011)||height(px,py)>-1.78){issues++;console.log("Old door clearance")}
go(-104.172,-60.546)
go(-103.648,-60.546)
go(-103.648,-65.119)
go(-105.66,-65.119)
go(-105.66,-59.666,.5)
go(-103.643,-59.666,1)
go(-103.643,-68.02,1)
go(-103.643,-59.766,1)
go(-105.66,-59.766,.5)
go(-105.66,-68.03,0)


start(-80,-68.163)
go(-80,-60.37);go(-73.697,-60.37);go(-85.913,-60.37);go(-80,-60.37);go(-80,-68.163)
start(-80,-68.171,1)
go(-80,-61.356);go(-87.867,-61.356);go(-73.192,-61.356);go(-80,-61.356);go(-80,-68.171)


start(31.71,10.34)
const courtLoop=[[35.37,10.34],[37.739,10.34],[37.739,8.965],[40.532,8.965],[43.582,8.965],[43.582,3.565],[39.419,3.565],[39.419,-.547],[35.371,-.547],[35.371,10.34]]
for(const p of [...courtLoop,...courtLoop.slice().reverse()])go(...p)
go(37.756,10.34);go(37.756,13.827);go(40.419,13.827);go(40.419,16.878)
go(40.419,13.827);go(43.56,13.827);go(43.56,8.959);go(37.756,8.959);go(37.756,10.34);go(31.71,10.34)
for(const [x,y] of [[34.305,7.353],[36.755,4.817],[41.676,6.38],[41.997,2.231],[40.821,1.192],[38.117,1.368],[37.813,4.328]]){
 if(can(x,y)){issues++;console.log('through pond',x,y)}
 else passed++
}

for(let c of [-43,-2]){
 start(-113.43,c);go(-80,c);go(-56.23,c);go(-80,c)
}


start(44.741,-56.13)
go(44.741,-39.236);go(50.286,-39.236);go(57.113,-39.236)
go(57.113,-43.691);go(57.113,-39.236);go(52.661,-39.236);go(52.661,-45.413);go(52.661,-39.236);go(52.661,-33.536)

// Follow the pupil's actual sequence. Use surveyed east/west order, test the
// level reached at each half-turn and on leaving the final riser in both directions.
if(westCores.length!==3)throw Error('Missing western cores')
let halfTurns=0
for(const s of westCores){
 const [corr,y]=teachingRows[s.k],c=.5*(s.l+s.r),east=c+.985,west=c-.985
 const top=s.b+.865,bot=s.a-.78
 for(let u=0;u<5;u++){
  start(-48.52,corr,u)
  if(u)for(let i=4;i>0;i--){
   if(!classroomCounts.has([u,s.k,i].join(','))){issues++;console.log('class missing',s.k,u,i)}
   go(s.wall+9.468*(i-.5),corr,u,'to class')
  }
  if(u){
   const risk=-104.986
   go(risk,corr,u)
   go(risk,s.south-1.922,u,'end gallery')
   move(0,-5.36)
   const stem=s.south-py
   if(!(stem>2.034&&stem<3.406)){issues++;console.log('end bay or rail',s.k,u,stem)}else passed++
   go(risk,corr,u,'back to classroom gallery')
  }
  go(-107.617,corr,u,'walk to sill')
  move(-4,0)
  if(px< -108.15){issues++;console.log('walked through sill',s.k,u,px)}
  const m=(s.outer+s.divider)/2
  for(const d of [1,-1]){
   const x=m+d*1.54,a=m+d*.596
   go(x,corr);go(x,y+2.224,u,'enter WC')
   go(a,y+2.224);go(a,s.c-.705,u,'behind screen');go(a,y+2.224)
   go(x,y+2.224);go(x,corr)
  }
  go(east,corr,u);go(east,bot);go(west,bot);go(west,corr)
 }
 start(east,corr)
 for(let u=0;u<4;u++){
  go(east,py,u);go(east,bot,u);go(east,top,u+.5,'first half up')
  if(abs(height(px,py)-(.11+u*3.8+1.9))>.04){issues++;console.log('landing height',s.k,u)}
  go(west,top,u+.5);go(west,bot,u+1,'second half up')
  go(west,corr,u+1)
  halfTurns++
 }
 go(east,corr);move(0,12);if(py>s.a||up!==4){issues++;console.log('over top rail',s.k,py,up)}
 go(east,bot,4)
 for(let u=3;u>=0;u--){
  go(west,py,u+1);go(west,bot,u+1);go(west,top,u+.5,'first half down')
  go(east,top,u+.5);go(east,bot,u,'second half down')
  go(east,corr,u)
  halfTurns++
 }
 go(west,corr);move(0,12);if(py>s.a||up!==0){issues++;console.log('under first flight',s.k,py,up)}
 start(east,corr);go(east,(s.a+s.b)/2,.25,'quarter level');move(-3,0)
 if(px<c+.29){issues++;console.log('over intermediate rail',s.k,px)}
 move(0,20)
 if(py>s.c-.29||up!==.5){issues++;console.log('through half landing',s.k,py)}
}
console.log('Half turns up and down',halfTurns)


// The office and its teaching desks replace the fifth classroom at the
// spine. Walk directly from the end of each classroom row into the office.
let officeCount=0
for(const s of westCores){
 const [corr,y,Y]=teachingRows[s.k],mid=.5*(y+Y)
 const chairs=Object.entries(meta.kits).filter(([n])=>n.startsWith('办公室 · 备课桌')).flatMap(([n,k])=>k.rows)
 for(let u=(s.k===3?0:1);u<5;u++){
  const bay=!u?2:5,left=-108.36+9.468*bay,centre=left+4.734
  if(classroomCounts.get([u,s.k,bay].join(','))>5){issues++;console.log('office still a classroom',s.k,u)}
  const seats=chairs.filter(a=>a[3]>left&&a[3]<left+9.468&&a[7]>y&&a[7]<Y&&Math.round(a[11]/3.8)===u)
  if(seats.length!==8){issues++;console.log('missing office',s.k,u,seats.length)}
  const door1=centre+3.402,door2=centre-3.402
  start(-48.52,corr,u)
  go(door1,corr);go(door1,mid,u,'office first door')
  go(door1,Y-1.711,u,'office window');go(door1,mid)
  go(centre,mid);go(centre,y+1.023,u,'office centre');go(centre,Y-1.676,u,'copy table');go(centre,mid)
  go(door2,mid);go(door2,Y-1.741);go(door2,corr,u,'office other door')
  officeCount++
 }
}
console.log('Office visits',officeCount)
if(officeCount!==13)issues++


// The south return of the grandstand has two recesses off the same road.
// Stay out of the body of the stand and the solid middle brick screen.
start(-35.5,78.923);go(-27.779,78.923);go(-27.779,84.23);go(-35.5,84.23)
start(-35.5,81.614);move(10,0)
if(px> -29.163||px< -29.934){issues++;console.log('porch screen',px,py)}else passed++
start(-27.94,78.982);move(5.62,0)
if(px> -26.789||px< -27.284){issues++;console.log('porch door',px,py)}else passed++

// The cross path now connects to both shaded garden paths and two branches.
for(const s of [-1,1]){
 start(0,14.73);go(0,21.5);go(s*22.46,21.5);go(s*22.46,23.749)
 for(let j=49;j>=0;j--){
  const t=j/49
  const y=28.643+.447*Math.exp(-(((t-.841)/.097)**2))+.339*Math.sin(t*5.1)+1.428*Math.sin(Math.PI*t)+.215*Math.cos(3*Math.PI*t)-(t>.822?5.637*((t-.822)/.178)**2.05:0)
  go(s*(5.903+16.82*t),y,0,'Minglun walk')
 }
 go(0,28.858);go(0,33.494);go(0,21.5);go(s*18.115,21.5);go(s*18.115,29.716)
}

// This is the civic hall across from the school. Test the curved promenade,
// both flights at each stair, the planter dividers and the drop on the outer arc.
function localArena(a,b){
 return [-209.232+cityC*a-cityS*b,10.441+cityS*a+cityC*b]
}
for(let side=0;side<4;side++){
 let c=Math.cos(side*Math.PI/2),s=Math.sin(side*Math.PI/2)
 const axis=side%2?44.039:39.113
 const at=(w,z)=>localArena(c*w-s*(z+axis),s*w+c*(z+axis))
 for(const w of (side%2?[-2.076,2.076]:[-8.512,0,8.512])){
  start(...at(w,13.541));go(...at(w,6.019),0,'civic landing')
  if(abs(height(px,py)-2.193)>.028){console.log('landing height',side,w,height(px,py));issues++}else passed++
  go(...at(w,-3.2),0,'civic top')
  if(abs(height(px,py)-4.275)>.014){console.log('terrace height',side,w,height(px,py));issues++}else passed++
  go(...at(w,13.541),0,'civic descent')
 }
 for(const w of (side%2?[0]:[-4.256,4.256])){
  start(...at(w,12.769));let [x,y]=at(w,8.25)
  move(x-px,y-py);if(Math.hypot(px-x,py-y)<2){console.log('planter',side,w);issues++}else passed++
 }
}
start(...localArena(39.165,0))
for(let j=1;j<=112;j++){
 let t=j*Math.PI/56
 go(...localArena(39.165*cos(t),35.24*sin(t)),0,'all the way around terrace')
}
