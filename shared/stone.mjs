// Mengzi Bridge, south end of the east apron. Existing geometry is shared
// with the 119 stone table. The game is casual five in a row, no forbidden
// moves, no captures. Grid addresses are row major, 0 at the north-west
// corner of the *diagram*. Never let a line wrap into the next row.
const {cos,sin,atan2,hypot,round,PI}=Math
export const table={x:-118.748,y:55.653,z:.394,angle:.117,radius:.579,top:1.138}
export const side=15,cells=225,centre=112
export const turnTime=90000,seatTime=180000,rematchTime=75000,graceTime=25000,askTime=16000
export const stones=['黑棋','白棋'],flanks=['下棋','旁观','下棋','旁观']
export const rockName='蒙子桥 · 东岸石桌'
export const inside=(x,y)=>x>=0&&x<side&&y>=0&&y<side
export const legal=n=>Number.isInteger(n)&&n>=0&&n<cells
export const coord=n=>legal(n)?'ABCDEFGHJKLMNOP'[n%side]+(side-Math.floor(n/side)):''
export const at=(x,y)=>y*side+x
export const step=.042,flat=.671,top=table.top+.028
export function mark(n){
 // Column A is to the left of the east stool. The diagram's first row
 // is at the far (western) edge of the physical board.
 return {x:(Math.floor(n/side)-7)*step,y:(n%side-7)*step}
}
export function relative(x,y){
 const a=table.angle
 return {x:table.x+x*cos(a)-y*sin(a),y:table.y+y*cos(a)+x*sin(a)}
}
const mm=v=>round(v*1000)/1000
function point(x,y,add=0){
 const spot=relative(x,y)
 return {x:mm(spot.x),y:mm(spot.y),z:table.z,u:0,zone:'campus',action:'idle',
  place:rockName,yaw:atan2(table.x-spot.x,table.y-spot.y)+add,pitch:-.287}
}
export const stoneEntry=point(2.221,1.681)
export const stools=new Map(),chairs=[]
for(let i=0;i<4;i++){
 const a=PI*i/2
 const at=point(cos(a)*1.042,sin(a)*1.042)
 const exit=i===3?point(.926,-1.262):point(cos(a)*1.814,sin(a)*1.814)
 const id='mz:'+i
 const chair={...at,id,kind:'stone',i,action:'sit',pitch:-.39,
  label:['路边 · 对弈','桥边 · 观棋','河边 · 对弈','树下 · 观棋'][i],exit,exitX:exit.x,exitY:exit.y}
 stools.set(id,chair);chairs.push(chair)
}
export const distance=p=>p?.zone==='campus'&&p.u===0&&p.z>=-.016&&p.z<.927?hypot(p.x-table.x,p.y-table.y):Infinity
export const atTable=p=>distance(p)<4.24&&p.x>=-121.09&&p.y>53.89&&p.x<=-115.055&&p.z>.338
export function foot(p){
 if(distance(p)>1.42)return
 return chairs.find(f=>hypot(p.x-f.x,p.y-f.y)<.31)
}
export const turn=moves=>moves.length%2
export function fill(moves,stop=moves.length){
 const board=new Uint8Array(cells)
 for(let j=0;j<stop;j++)board[moves[j]]=j%2+1
 return board
}
// The client uses the same rule for reviewing a board, and for unaided
// local practice. It never submits its own winner, turn, score or timer.
export function outcome(moves){
 if(moves.length<9)return null
 const board=fill(moves),last=moves.at(-1)
 const value=board[last],x=last%side,y=Math.floor(last/side)
 for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
  const line=[last]
  for(const s of [-1,1]){
   let i=x+s*dx,j=y+s*dy
   while(inside(i,j)&&board[at(i,j)]===value){
    if(s===1)line.push(at(i,j));else line.unshift(at(i,j))
    i+=s*dx;j+=s*dy
   }
  }
  if(line.length>=5)return {reason:'line',winner:value-1,line}
 }
 return moves.length===cells?{reason:'draw',winner:-1,line:[]}:null
}
export function undoCount(moves,side){
 return turn(moves)===side?2:1
}
// Diagonal play near the corners has the same snapping radius as the centre.
// Coordinates refer to the visible board square (not device pixels).
export function intersection(x,y){
 const i=round(16*x-1),j=round(16*y-1)
 return Number.isFinite(x)&&Number.isFinite(y)&&inside(i,j)?at(i,j):-1
}
