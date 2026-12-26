// Positions are in campus metres (east, north, up), measured in world.bin.
// dx,dy point from the board into the court. radius goes to the tube centre,
// so the opening available to a ball centre is radius - tube - ballRadius.
const mm=x=>Math.round(x*1000)/1000
export const courts=[]
function hoop(name,bx,by,base,dx,dy){
 const local=bx<0&&bx> -120  // white frames and red/white nets south of the canteen
 const u=+(base>1), floor=u?8.25:.125
 const radius=local?.232:.227, tube=local?.014:.015, boardOffset=local?.416:.417
 const x=mm(bx+dx*boardOffset),y=mm(by+dy*boardOffset),z=mm(base+3.05)
 // Lateral distances are positive to the shooter's left. Keep spectators on
 // that side, away from the camera over the shooter's right shoulder.
 const point=(along,left=0)=>({x:mm(x+along*dx+left*dy),y:mm(y+along*dy-left*dx),z:floor})
 const spots=[point(3.15),point(4.22,1.85),point(6.8)]
 const wait=point(3.54,6.18)
 courts.push({id:'c'+(courts.length+1),name,x,y,z,dx,dy,u,floor,radius,tube,boardOffset,spots,wait})
}

// The southern end of each full court shares its post with a short half court.
// Keep IDs stable for saved results, starting at the middle court's north end.
const south=[['中',-71.035],['西',-89.332],['东',-52.773]]
for(const [side,x] of south){
 hoop('食堂前 · '+side+'场北架',x,157.974,.12,0,-1)
 hoop('食堂前 · '+side+'场南架',x,132.39,.12,0,1)
}
for(const [side,x] of south)hoop('食堂前 · '+side+'侧练习架',x,127.94,.12,0,-1)

for(const [side,x] of [['西',52.66],['东',70.069]]){
 for(const [row,y] of [['南',249.778],['北',279.812]]){
  hoop('生活区 · '+side+row+'场南架',x,y-12.792,.12,0,1)
  hoop('生活区 · '+side+row+'场北架',x,y+12.792,.12,0,-1)
 }
}

// There are six playable baskets upstairs, including four on the end walls.
hoop('体艺馆 · 主场西架',-205.019,196,8.259,1,0)
hoop('体艺馆 · 主场东架',-179.435,196,8.259,-1,0)
for(const [side,x] of [['西',-207.883],['东',-177.718]]){
 hoop('体艺馆 · '+side+'南练习架',x,176.307,8.261,0,1)
 hoop('体艺馆 · '+side+'北练习架',x,215.693,8.261,0,-1)
}
