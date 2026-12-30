import {fill,turn,coord,legal,outcome} from '../../shared/stone.mjs'

// Original hand-set diagrams. Each string alternates black/white, starting
// with black. A lesson is a single question, with no automated opponent.
const diagrams=[
 ['下课铃','H8 H9 J8 J9 G8 G9 F8 E8','看中间两排，黑棋少了哪一枚？'],
 ['隔一格','H8 F7 H9 G9 F8 G10 J7 G6 J9 G7 K10','找同一列的两段白棋。'],
 ['窗台边','H8 J8 H9 H7 G7 G8 E5 D6 D4 J6 C4 G6','从左下朝右上看，长斜线里空了一格。'],
 ['半步之遥','K10 J8 K8 G9 G6 J7 N13 L5 L11 M4 O14 J6','黑棋的一条斜线已经接近边界。'],
 ['等一等','H8 H9 G9 G8 J7 J9 F10 E11 K9','白棋堵住了一头，另一头还开着。'],
 ['回头看','F10 H8 G8 G9 H7 J7 H9 K6 K9 E11 F8 H10','别只看横线，从右下往左上连。'],
 ['雨打芭蕉','J7 G8 H6 H7 K6 J8 J6 F8 K7 E8 K5 L7 J9 L5','看第八行，找白棋缺口。'],
 ['楼梯拐角','L7 J6 K8 K7 K6 M6 K5 H6 N8 F6 L8 G7 O8','黑棋横排的缺口要紧。'],
 ['两处落脚','H8 H9 G8 G7 K8 F9 H7 G9','让黑棋在第八行的两端都能成五。'],
 ['石缝','H8 G8 H7 H9 J8 J9 G7 F5 G6 K11 F9','在斜线上接成两头都通的四枚白棋。'],
 ['十字路口','G8 E8 F8 H5 J8 H6 H7 G7 H9 J10 H10 F10','横竖交叉，试着同时留两个成五点。'],
 ['桥上见','H8 H7 H10 G7 J9 J7 G8 J6 K10 H9 L8 F8 F12 E13 F11 L9','右边有几枚散棋，看看哪个交叉点能连出两条威胁。']
]
const labels=['一步成五','守住这一手','一子两胜点']
const cellOf=new Map(Array.from({length:225},(_,n)=>[coord(n),n]))
export const exercises=diagrams.map(([title,seq,hint],i)=>({
 title,moves:seq.split(' ').map(token=>cellOf.get(token)),hint,
 task:Math.floor(i/4),label:labels[Math.floor(i/4)]
}))

// Winning points for a given colour in a diagram. Return *distinct*
// intersections, since two lines meeting in the same hole are one threat.
export function wins(board,color){
 const places=[]
 for(let n=0;n<225;n++){
  if(board[n])continue
  const x=n%15,y=Math.floor(n/15)
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
   let count=1
   for(const d of [-1,1]){
    let i=x+d*dx,j=y+d*dy
    while(i>=0&&i<15&&j>=0&&j<15&&board[j*15+i]===color+1){count++;i+=d*dx;j+=d*dy}
   }
   if(count>=5){places.push(n);break}
  }
 }
 return places
}
export function attempt(exercise,cell){
 const {moves,task}=exercise
 if(!legal(cell)||moves.includes(cell))return {ok:false,message:'找一个空的交叉点'}
 const next=[...moves,cell],color=turn(moves)
 if(task===0){
  const end=outcome(next)
  return end?{ok:true,message:'五子相连！',line:end.line}:{ok:false,message:'还没连起来，再试一次。'}
 }
 const board=fill(next)
 const danger=wins(board,1-color)
 if(danger.length)return {ok:false,message:'对方还有一步成五的机会。'}
 if(task===1)return {ok:true,message:'缺口堵住了，对方下一手赢不了。'}
 const forks=wins(board,color)
 if(forks.length>1)return {ok:true,message:forks.map(coord).join('、')+' 都能成五，挡不住了。',forks}
 return {ok:false,message:forks.length?'只有一个胜点，对方还能挡。':'再找找能接成四子的地方。'}
}
