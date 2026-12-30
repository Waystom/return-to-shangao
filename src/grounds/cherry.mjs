// The same forked trees and botanical crown UVs are exported in metres
// for the alternate spring collection. June uses the original leafy pits.
import {cherrySites} from './cherry-sites.mjs'
import {mul,axis,sub,add,mix,seed,sin,cos,tau,pi,hypot} from './form.mjs'
const area='四月 · 染井樱（切换时隐藏六月樱树）'
const unit=u=>mul(u,1/Math.max(1e-8,hypot(...u)))
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
const sky=[0,0,1],east=[1,0,0]
const branch=(a,b,l=1)=>[l*cos(a)*cos(b),l*sin(a)*cos(b),l*sin(b)]
function shape(c,id){
 const r=seed(19881+id*7318)
 const tree=c.part(area,'樱树 · 横纹树皮与枝干 '+(id+1),{optionsForGame:true})
 const outer=c.part(area,'樱树 · 细枝 '+(id+1),{optionsForGame:true,shadow:false})
 const sprays=c.part(area,'樱树 · 着花小枝 '+(id+1),{optionsForGame:true,blossom:true})
 sprays.uv=[]
 // A sweep with a transported cross section, tapering between branch
 // junctions. The larger limbs have pale lateral ridges on the dark bark.
 function limb(p,q,n,w,W,bow,steps,light=false){
  const k=light?outer:tree,track=[]
  const colouring=w>.056?'cherryBark':w>.012?'cherryRind':'cherryStem'
  const L=hypot(...sub(q,p)),bend=r(.051,.094)*L,bez=r(-2,2)
  const ort=unit(cross(sub(q,p),sky))
  for(let i=0;i<=steps;i++){
   const t=i/steps,dev=sin(pi*t)
   let a=axis(mix(p,q,t),ort,bend*dev*sin(t*6+bez))
   a[2]+=dev*bow
   const b=i&&i!==steps?r(-.014,.014)*L:0
   a=axis(a,ort,b)
   track.push(a)
  }
  let along
  const rings=track.map((point,j)=>{
   const dir=unit(sub(track[Math.min(j+1,steps)],track[Math.max(j-1,0)]))
   if(!along)along=unit(cross(dir,Math.abs(dir[2])<.9?sky:east))
   const v=unit(cross(dir,along))
   along=unit(cross(v,dir))
   const width=(w+(W-w)*j/steps)*r(.961,1.08)
   const ring=[]
   for(let i=0;i<n;i++){
    const a=tau*i/n,u=width*(1+.056*sin(3*a+.42*j)+.034*cos(5*a+j*.221))
    ring.push(axis(axis(point,along,u*cos(a)),v,u*sin(a)))
   }
   return ring
  })
  k.loft(rings,colouring,w>.033)
  if(w>=.046){
   for(let m=0;m<Math.floor(13*L);m++){
    const j=Math.floor(r(0,steps)),l=Math.floor(r(0,n))
    const t=r(.07,.93),s=(l+1)%n
    const a=mix(rings[j][l],rings[j+1][l],t),b=mix(rings[j][s],rings[j+1][s],t)
    const u=r(.091,.423)
    const v=mix(rings[j][s],rings[j+1][s],t+.021)
    k.beam(mix(a,b,u),mix(a,v,r(.73,.996)),r(.005,.013),.007,r()>.4?'cherrySeam':'cherryStem')
   }
  }
  return track
 }
 function flower(origin,dir,size,flip,w){
  const v=unit(dir),u1=unit(cross(v,Math.abs(v[2])<.95?sky:east))
  const right=axis(mul(u1,cos(flip)),cross(v,u1),sin(flip))
  const forward=cross(right,v)
  const i=Math.floor(r(0,9)),u=i%3,y=2-Math.floor(i/3)
  const span=size*w
  // Shallow folds keep the sprays dimensional even in profile.
  const points=[],panels=[]
  for(let j=0;j<=2;j++)for(let k=0;k<=2;k++){
   const tip=axis(origin,v,span*(.5*j-.025))
   const p=axis(axis(tip,right,(k-1)*span*.501),forward,span*(.095*(k-1)**2+.048*(j-1)**2-.048))
   points.push(p)
   sprays.uv.push([(u+.006+.494*k)/3,(y+.006+.494*j)/3])
   if(k&&j){const a=j*3+k;panels.push([a-4,a-3,a,a-1])}
  }
  sprays.poly(points,panels,'cherryPetal')
 }
 function spray(p,a,b,l,full){
  const v=branch(a,b)
  const t=r(-pi,pi)
  flower(p,v,l,t,r(.91,1.08))
  if(full||r()<.26)flower(p,branch(a+r(-.28,.37),b+r(-.221,.281)),l,t+1.47,.947)
 }
 const foot=[0,0,-.062],neck=[r(-.187,.087),r(-.073,.09),1.25+r(-.17,.173)]
 limb(foot,neck,11,.174,.125,-.021,9)
 for(let i=0;i<6;i++){
  const ang=i*tau/6
  limb([0,0,.334],[cos(ang)*.327,sin(ang)*.34,-.054],6,.068,.036,-.041,4)
 }
 for(let j=0;j<9;j++){
  const a=j*2.3996+r(-.211,.19)
  const b=.344+.127*j+r(-.076,.122),size=r(3.184,3.81)
  const at=add(neck,[.012*cos(a),.027*sin(a),-.288+.056*j])
  const v=branch(a,b,size)
  const q=add(at,v);q[2]+=.199
  const t=limb(at,q,7,r(.053,.084),.0129,r(.044,.274),11)
  spray(q,a,b,r(.57,.86),true)
  for(let k=0;k<7;k++){
   const u=a+(k%2?1:-1)*r(.279,1.384)
   const h=Math.max(.08,b+r(-.474,.649))
   const base=t[k+3],l=r(1.1,1.667)*(1-k*.044)
   const end=add(base,branch(u,h,l))
   const arr=limb(base,end,5,k<3?.026:.019,.005,r(-.154,.161),5)
   spray(end,u,h,r(.584,.856),true)
   for(let m=0;m<5;m++){
    const a2=u+(m%2?-1:1)*r(.449,1.671),b2=Math.max(-.342,h+r(-.867,.676))
    const p=arr[m+1],w=branch(a2,b2,r(.277,.739))
    const node=add(p,w),mid=axis(p,w,r(.376,.652))
    mid[2]-=r(-.081,.079)
    outer.pipe(p,mid,.0081,'cherryStem',4,.0053,false)
    outer.pipe(mid,node,.0054,'cherryStem',4,.0036,false)
    spray(node,a2,b2,r(.407,.799),m===3)
    if(r()>.187)spray(mid,a2+1.041,b2+r(.107,.66),r(.341,.633),m===4)
    if(r()>.614)spray(p,u+r(-.814,.642),h+r(-.376,.511),r(.408,.637),false)
   }
  }
 }
 // Each collection contains identical tree positions to the June version.
 for(const [i,site] of cherrySites.entries()){
  if(i%2!==id)continue
  const [x,y,z,a,w,d,h]=site
  const taper=i<4?.762:i>=10?.772:.951
  for(const piece of [tree,outer,sprays])piece.put(x,y,z,a,w*taper,d*taper,h)
 }
}
export function cherryModel(c){
 c.paint('cherryBark','染井樱 · 主干','644c44',31,.776)
 c.paint('cherryRind','染井樱 · 褐枝','594041',31,.764)
 c.paint('cherryStem','染井樱 · 细枝','4e3739',0,.734)
 c.paint('cherrySeam','染井樱 · 横皮孔','958179',0,.757)
 c.paint('cherryPetal','染井樱 · 花序图集','fffaf6',0,.662)
 for(let i=0;i<2;i++)shape(c,i)
 return c
}
