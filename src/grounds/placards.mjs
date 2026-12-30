import {cards} from '../../shared/placards.mjs'
import {pi,tau,cos,sin} from './form.mjs'
import {label} from './lettering.mjs'
// Neither user's avatar nor nickname is baked into the board.
export function placard(c,i){
 const [words,bg,fg,gold]=cards[i],b='card'+i,t=b+'letter',k=b+'accent'
 c.paint(b,'手牌 · '+words,bg)
 c.paint(t,'字色 · '+words,fg)
 c.paint(k,'描线 · '+words,gold)
 const p=c.part('毕业合照 · 六块手牌（可选）','手牌 · '+words,{optionsForGame:true})
 // A soft bevel with individually cut rounded corners and gold piping.
 const rind=(w,h,y)=>Array.from({length:24},(_,j)=>{
  const r=.036,m=Math.floor(j/6),a=(m+j%6/5)*pi/2
  return [(m===0||m===3?1:-1)*(w-r)+r*cos(a),y,(m<2?1:-1)*(h-r)+r*sin(a)]
 })
 p.loft([rind(.322,.102,.009),rind(.327,.107,.006),rind(.327,.107,-.006),rind(.323,.103,-.009)],b,true)
 p.loft([rind(.316,.096,-.0093),rind(.313,.093,-.0093)],k,false)
 label(p,words,[0,-.011,.012],.102,t,[1,0,0],[0,0,1],.13,.0015)
 label(p,'2025',[0,-.0109,-.064],.021,k,[1,0,0],[0,0,1],.23)
 for(const s of [-1,1]){
  p.box(s*.134,-.0103,-.064,.171,.001,.0027,k)
  for(const z of [-.03,.051]){
   const x=(z>0?.269:.244)*s
   for(let q=0;q<8;q++){
    const v=j=>[x+cos(j*tau/8)*(j%2?.006:.016),-.0108,z+sin(j*tau/8)*(j%2?.006:.022)]
    p.tri([x,-.0108,z],v(q),v(q+1),q%2?k:t)
   }
  }
  for(const [x,z,r] of [[.240,.065,.004],[.26,.01,.0065],[.277,-.053,.0042]])
   p.pipe([x*s,-.0092,z],[x*s,-.01,z],r,k,9)
 }
 // The reverse carries a much smaller school signature.
 label(p,'嘉善高级中学',[0,.0103,-.019],.032,k,[-1,0,0])
 return p
}
export function cardTable(c){
 for(let i=0;i<cards.length;i++){
  placard(c,i).put(-1.131+i%3*.894,-90.157,.465+Math.floor(i/3)*.264)
 }
}
