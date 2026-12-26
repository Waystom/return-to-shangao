import {deliverPicture} from './keep.mjs'
// Local only. The frame is from a re-rendered throw in this very match.
// Never include an invite, server address, identifier, or chat transcript.
export function saveTicket(scene,game,court,players,at,notice){
 const paper=document.createElement('canvas')
 paper.width=1080;paper.height=1350
 const g=paper.getContext('2d',{alpha:false})
 const ink='#103c37',cream='#fff7dc',muted='#507165',orange='#ae421f'
 function rect(x,y,w,h,c,r=0){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function type(text,x,y,size,color,weight=600,align='left',width=980,face='sans-serif'){
  g.font=weight+' '+size+'px '+face
  g.textAlign=align;g.fillStyle=color;g.fillText(text,x,y,width)
 }
 function line(x,y,w,c){
  g.strokeStyle=c;g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.stroke()
 }
 rect(0,0,1080,1350,ink)
 rect(28,28,1024,1294,cream,24)
 type('重返善高',72,119,59,ink,800,'left',430,'serif')
 type('课 间 投 篮    /    赛 后 留 念',1003,110,29,orange,700,'right')
 // Fill the photo horizontally. On tall screens retain the centre where the rim and shooter meet.
 const sw=scene.width,sh=scene.height,w=936,h=538,s=Math.max(w/sw,h/sh)
 g.save();g.beginPath();g.roundRect(72,162,w,h,10);g.clip()
 g.drawImage(scene,72+(w-sw*s)*.5,162+(h-sh*s)*.5,sw*s,sh*s);g.restore()
 const date=new Date(at+28800000).toISOString()
 type(court.name,72,757,32,ink,600)
 type(date.slice(0,10).replaceAll('-','.')+'   '+date.slice(11,16),1008,756,29,muted,500,'right')
 g.setLineDash([10,9]);line(72,797,936,muted);g.setLineDash([])
 for(let i=0;i<2;i++){
  const x=i?799:281,won=game.scores[i]>game.scores[1-i]
  type(players[i],x,875,41,ink,700,'center',410)
  type(String(game.scores[i]),x,1032,151,won?orange:ink,800,'center',330)
  const shots=game.results[i]
  shots.forEach((v,j)=>{
   const cx=x+(j-(shots.length-1)/2)*67
   rect(cx-27,1077,54,54,v>0?ink:'#e4e5ce',27)
   type(v<0?'–':String(v),cx,1115,31,v>0?cream:muted,600,'center')
  })
 }
 type('VS',540,990,43,muted,600,'center')
 line(72,1180,936,'#b2c2a8')
 type('下课以后，我们在善高见。',72,1264,37,ink,700,'left',660,'serif')
 type('北校区   /   '+(game.seq>6?'加时赛':'三球赛'),1006,1260,26,muted,500,'right')
 paper.toBlob(blob=>deliverPicture(blob,'重返善高_球局纪念票_'+date.slice(0,10)+'.png',notice,{
  title:'球局纪念票',tip:'含双方昵称，分享前请先征得对方同意。',success:'纪念票已生成，含双方昵称，仅保存在本机'
 }),'image/png')
}
