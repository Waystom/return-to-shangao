// One score for everyone in the hall. The server judges against its own
// clock. No packet carries a client-reported score, clock reading or grade.
export const cues=16,prelude=3500
export const routes=['左','中','右']
export const programs=[
 ['星河','一起把这片夜空点亮','a8a4ff'],
 ['晚霞','还记得放学那束光吗','ffab94'],
 ['雨后','雨停了，回操场吧','69e4d4'],
 ['初夏','毕业快乐','ffdc87']
]
export const paired=[4,8,11,14,15]
export const total=cues+paired.length
export const styleOk=x=>Number.isInteger(x)&&x>=0&&x<programs.length
export const laneOk=x=>Number.isInteger(x)&&x>=0&&x<3
export const openMs=574,closeMs=474
export function constellation(seed){
 let t=prelude,prior=-1
 function pick(n){
  seed=Math.imul(seed,1664525)+1013904223|0
  return ((seed>>>0)/4294967296*n)|0
 }
 const sky=[]
 for(let i=0;i<cues;i++){
  const first=prior<0?pick(3):(prior+1+pick(2))%3
  const other=paired.includes(i)?(first+1+pick(2))%3:-1
  const mask=(1<<first)|(other<0?0:(1<<other))
  const gap=i<5?1690:i<11?1510:1340
  sky.push({i,t,first,other,mask,gap})
  t+=gap;prior=first
 }
 return sky
}
export const duration=constellation(1).at(-1).t+closeMs+480
export const validCue=n=>Number.isInteger(n)&&n>=0&&n<cues
export function cueAt(sky,ms){
 for(const q of sky)if(ms<=q.t+closeMs)return q
 return null
}
export function grade(q,elapsed){
 const off=elapsed-q.t
 return off< -openMs||off>closeMs?0:Math.abs(off)<=196?2:1
}
export function status(a){
 const {stars,doubles,links,bright,chain,best}=a
 return {stars,doubles,links,bright,chain,best,points:100*stars+25*bright+35*links+60*doubles}
}
export function skyBoard(){
 return {stars:0,doubles:0,links:0,bright:0,best:0,chain:0,previous:-1,first:new Map(),caught:Array(cues).fill(0)}
}
export function catchLight(board,q,lane,by,grade){
 const bit=1<<lane
 if(!grade||!(q.mask&bit)||(board.caught[q.i]&bit))return 0
 const prior=board.first.get(q.i)
 const another=prior!==undefined
 if(!another){
  if(board.previous===q.i-1&&board.first.has(q.i-1)&&board.first.get(q.i-1)!==by)board.links++
  board.first.set(q.i,by)
  board.chain=board.previous===q.i-1?board.chain+1:1
  board.previous=q.i
  board.best=Math.max(board.best,board.chain)
 }else if(prior!==by)board.doubles++
 board.stars++
 if(grade===2)board.bright++
 board.caught[q.i]|=bit
 return 1
}
