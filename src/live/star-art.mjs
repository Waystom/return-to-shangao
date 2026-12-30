// Original programme art. The catching lights reappear as windows flanking
// the clock tower. This artwork is shared by the LED and the ticket printer.
import {programs,cueAt,openMs,closeMs,duration,total} from '../../shared/starlight.mjs'
const {sin,cos,abs,min,max,PI}=Math
const grain=n=>{const r=sin(n*19.37+5)*6812;return r-Math.floor(r)}
const W=1280,H=400,gold='#ffdd89',cream='#fff5df',slate='#191934'
const ink=[
 ['#0d153e','#463887','#ffb8ac','#201b47','#8f83e9'],
 ['#31183c','#b23b5d','#ffc37a','#451e3d','#ff8270'],
 ['#081a33','#116474','#99ebc7','#0b3142','#4eb9bd'],
 ['#1f2261','#b35a77','#ffdb87','#32204b','#ffa863']
]
function set(g,k){g.fillStyle=k}
function box(g,x,y,w,h,k){
 if(k)set(g,k);g.fillRect(x,y,w,h)
}
function stroke(g,k,w){
 g.lineWidth=w;g.strokeStyle=k;g.stroke()
}
function disk(g,x,y,r,k,w=0){
 g.beginPath();g.arc(x,y,r,0,PI*2)
 if(w)stroke(g,k,w)
 else {set(g,k);g.fill()}
}
export function spark(g,x,y,r,k,n=4){
 g.beginPath()
 for(let i=0;i<n*2;i++){
  const a=i*PI/n,d=i%2?r*(n===4?.263:.51):r
  g.lineTo(x+sin(a)*d,y-cos(a)*d)
 }
 g.closePath();set(g,k);g.fill()
}
const text=(g,t,x,y,size,k=cream,weight=760)=>{
 g.font=weight+' '+size+'px "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif'
 g.textAlign='center';g.textBaseline='middle';set(g,k);g.fillText(t,x,y)
}
function mist(g,x,y,r,color){
 const light=g.createRadialGradient(x,y,1,x,y,r)
 light.addColorStop(0,color+'bd');light.addColorStop(1,color+'00')
 box(g,x-r,y-r,2*r,2*r,light)
}
function skyline(g,k,shadow){
 // Administration building and front lawn, before the pond.
 let i=0
 box(g,0,388,W,18,shadow)
 for(const d of [-1,1]){
  g.save();g.translate(640,0);g.scale(d,1)
  for(let j=0;j<16;j++){
   const y=354+grain(j*d+3)*29
   box(g,j*46,y,54,66,k+'73')
  }
  box(g,18,363,239,30,shadow)
  box(g,18,360,243,3)
  box(g,16,334,33,54)
  box(g,14,332,38,4)
  box(g,20,338,22,15,k+'75')
  for(let j=0;j<11;j++)for(let y=0;y<2;y++){
   box(g,50+18*j,366+y*12,13,7,k+'71')
  }
  for(let x=188;x<734;x+=15){
   const h=grain(++i)*21+(x-209)*.103
   box(g,x,389-h,5,44+h,shadow)
   for(let j=0;j<9;j++){
    disk(g,x+25*grain(++i)-13,385-h+18*grain(++i),5+grain(++i)*14,shadow)
   }
  }
  g.restore()
 }
 box(g,625,323,30,68,shadow)
 box(g,629,304,22,41,shadow)
 box(g,633,292,14,16,shadow)
 for(let y=294;y<304;y+=4)box(g,635,y,10,2,k)
 box(g,633,349,14,28,k+'63')
 disk(g,640,316,7.6,cream)
 box(g,639,310,1.5,7,slate);box(g,640,316,4,1.5)
}
export function night(style=0){
 const c=document.createElement('canvas')
 c.width=W;c.height=H
 const g=c.getContext('2d'),[deep,under,base,shadow,halo]=ink[style]
 const sky=g.createLinearGradient(0,0,0,H)
 sky.addColorStop(0,deep);sky.addColorStop(.61,under);sky.addColorStop(.99,base)
 box(g,0,0,W,H,sky)
 mist(g,-18,117,342,halo)
 mist(g,W+7,248,353,halo)
 for(let i=0;i<310;i++){
  g.globalAlpha=.24+grain(i*3)*.71
  const x=grain(i)*W,y=grain(i*7+1)*317,size=.27+grain(i*13)*1.81
  if(i%13===0)spark(g,x,y,size*5,cream)
  else disk(g,x,y,size,cream)
 }
 for(const d of [-1,1]){
  g.globalAlpha=.38
  for(let n=0;n<5;n++){
   g.beginPath();g.moveTo(640*(1+d),186+7*n)
   g.quadraticCurveTo(640+399*d,277+4*n,640+482*d,367)
   stroke(g,base,1.2)
  }
 }
 g.globalAlpha=1
 skyline(g,halo,shadow)
 return c
}
function windows(g,count){
 for(let j=0;j<count;j++){
  const d=j%2?-1:1,n=j>>1
  const x=640-6+d*(56+18*(n*7%10)),y=366+12*((n+(d===1?0:1))%2)
  const at=n===10?633:x,h=n===10?349:y
  box(g,at,h,13,n===10?28:7,gold)
  box(g,at+6,h,1,7,slate)
  if(j+1===count)mist(g,at+6,h,47,'#ffbd4b')
 }
}
function chalk(g,score,radius){
 if(radius<586){
  const compact=radius<297
  const t=compact?score.points+' 分   ·   '+score.stars+' / '+total:
   score.points+' 分    /    点亮 '+score.stars+' 窗    /    连续 '+score.chain+' 轮'
  const w=Math.min(2*radius-14,604)
  box(g,640-w/2,22,w,56,'#101534b3')
  text(g,t,640,47,compact?35:33,cream)
  return
 }
 text(g,'星  光  接  力',165,63,30)
 text(g,score.points,165,134,79)
 text(g,'同 场 得 分',165,199,24)
 text(g,'点 亮 窗 口',1115,63,30)
 text(g,score.stars+' / '+total,1115,132,64,gold)
 text(g,'连续 '+score.chain+' 轮',1115,199,25)
}
export function finale(g,style,score,lines=true){
 text(g,'嘉 善 高 级 中 学     /     星 光 接 力',640,68,26,cream,500)
 text(g,programs[style][1],640,158,71)
 text(g,'点亮 '+score.stars+' 扇窗   ·   '+score.points+' 分   ·   最长连续 '+score.best+' 轮',640,243,31,cream,600)
 if(lines)for(const x of [198,1082]){
  box(g,x-70,69,140,1,gold)
  spark(g,x,69,13,gold)
 }
 windows(g,score.stars)
}
function lights(g,sky,ms,caught,score,soft,radius){
 chalk(g,score,radius)
 const q=cueAt(sky,ms)
 for(let i=0;i<3;i++){
  const x=640+(i-1)*Math.min(256,radius-73),y=216
  const on=q&&(q.mask&(1<<i)),hit=on&&(caught[q.i]&(1<<i))
  const left=q?q.t-ms:1e4
  const open=on&&left<=openMs,soon=on&&left<1440
  const color=hit?'#86ffe3':open?gold:cream
  const pulse=soft?0:sin(ms*.006)*.5+.5
  g.globalAlpha=soon?.95:.47
  if(open||hit)mist(g,x,y,123,hit?'#6bdabf':'#ffa94c')
  disk(g,x,y,55,color,open?6:3.5)
  if(open&&!soft)disk(g,x,y,63+pulse*5,color+'99',2.4)
  if(!hit&&(!soon||left>260))text(g,['左','中','右'][i],x,y-2,45,color)
  g.globalAlpha=1
  if(hit)spark(g,x,y,47,color,5)
  if(soon&&!hit){
   const p=soft?.037:min(1,max(-.42,left/1310))
   const yy=y-p*(radius<586?121:228)
   if(!soft){
    const ribbon=g.createLinearGradient(x,yy-112,x,yy)
    ribbon.addColorStop(0,'#ffffbd00');ribbon.addColorStop(1,gold+'dd')
    box(g,x-3,yy-112,6,109,ribbon)
   }
   mist(g,x,yy,66,'#ffbb56')
   spark(g,x,yy,42,cream,5);spark(g,x,yy,35,gold,5)
  }
 }
 windows(g,score.stars)
}
export function ledCanvas(g,art,show,ms,soft,radius=640){
 g.drawImage(art,0,0)
 const {score,sky,style,finished,caught}=show
 if(finished||ms>duration-350){
  if(radius<448){
   const size=Math.min(68,Math.max(37,(2*radius-22)/programs[style][1].length))
   text(g,'星 光 接 力    /    '+programs[style][0],640,77,31)
   text(g,programs[style][1],640,159,size)
   text(g,'点亮 '+score.stars+' 扇窗   ·   '+score.points+' 分',640,235,32)
   windows(g,score.stars)
  }else finale(g,style,score)
  if(!soft)for(let i=0;i<102;i++){
   const u=grain(i*9+1),x=grain(i*5+1)*W
   const a=(.04*(ms-duration)*(u+.62)+grain(i+5)*435+460)%460
   if(x>252&&x<1028&&a>14&&a<285)continue
   spark(g,x+12*sin(u*9+ms*.002),a,4+u*9,i%2?cream:gold)
  }
 }else if(ms<2030){
  text(g,'星  光  接  力',640,106,53)
  text(g,radius<338?'看方向，举起灯':'星落入圈中，向同一边举灯',640,195,radius<338?47:53,gold)
  text(g,'左   1         中   2         右   3',640,266,29)
 }else lights(g,sky,ms,caught,score,soft,radius)
}


const pad=x=>String(x).padStart(2,'0')
export function hallTicket(record){
 const {style,seat,score,mine,perfect,date,ready}=record
 const c=document.createElement('canvas')
 c.width=1280;c.height=812
 const g=c.getContext('2d')
 g.drawImage(night(style),0,0)
 finale(g,style,score)
 box(g,0,400,W,412,'#fff7e7')
 const d=new Date(date)
 const stamp=d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())+'   '+pad(d.getHours())+':'+pad(d.getMinutes())
 const t=(m,x,y,s,k=slate,w=670)=>text(g,m,x,y,s,k,w)
 t(stamp,240,466,29)
 t('嘉善高级中学   /   体艺馆报告厅',914,466,31)
 const stampInk=ink[style][1]
 const rows=[['我的座位',seat],['我的星光',mine+' 颗'],['正中圆心',perfect+' 次'],['接力换手',score.links+' 次'],['一起接双星',score.doubles+' 次']]
 rows.forEach(([name,v],i)=>{
  const x=[176,446,679,905,1129][i]
  t(name,x,561,25,'#807365')
  t(v,x,619,42,i?slate:stampInk,790)
 })
 g.setLineDash([11,11])
 g.beginPath();g.moveTo(0,693);g.lineTo(1280,693);stroke(g,'#b2a18a',2)
 for(const x of [0,W])disk(g,x,693,21,slate)
 g.setLineDash([])
 spark(g,77,755,25,stampInk,5)
 t('重 返 善 高    /    放 学 别 走',306,753,28)
 t('「'+programs[style][0]+'」  '+(ready>1?ready+' 人同场':'独自练习')+'   ·   纪念联',982,753,28,stampInk)
 return c
}
