import {deliverPicture} from './keep.mjs'
import {invitationCode} from './postcard.mjs'
import {periods} from '../../shared/moment.mjs'

const pine='#103e35',rust='#a33823',paper='#fbf6e8',yellow='#ffdc97'
const serif='"STSong","Source Han Serif CN","Noto Serif CJK SC",serif'
const two=n=>String(n).padStart(2,'0')
function cover(g,img,x,y,w,h){
 const k=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/k,sh=h/k
 g.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,x,y,w,h)
}
function stamp(g,x,y,n,joint){
 g.save()
 g.translate(x,y);g.rotate((n%2?-1:1)*.14)
 g.fillStyle='#fffcf1ee';g.beginPath();g.arc(0,0,49,0,Math.PI*2);g.fill()
 g.strokeStyle=g.fillStyle=joint?pine:rust
 for(const r of [44,39]){
  g.lineWidth=r===44?3:1;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()
 }
 g.textAlign='center';g.font='bold 16px sans-serif';g.fillText(joint?'同　行':'善　高',0,-13)
 g.font='bold 39px Georgia,serif';g.fillText(two(n),0,20);g.restore()
}
export async function routeTicket(places,address,live,notice,paired){
 // Only the joint stamp is retained on the image. The QR always returns to the ungrouped walk.
 const images=await Promise.all(places.map(async p=>{
  const i=new Image()
  i.src=p.src;await i.decode();return i
 }))
 if(!live())return
 await document.fonts.ready
 const k=places.length,wide=k%2,rows=Math.ceil(k/2),foot=252+rows*378
 const c=document.createElement('canvas');c.width=1120;c.height=foot+356
 const g=c.getContext('2d')
 g.imageSmoothingQuality='high'
 g.fillStyle=paper;g.fillRect(0,0,c.width,c.height)
 g.fillStyle=pine;g.fillRect(0,0,1120,204)
 g.fillStyle=yellow;g.font='26px sans-serif';g.fillText('嘉 善 高 级 中 学　 /　 北 校 区',54,61)
 g.fillStyle=paper;g.font='bold 71px '+serif;g.fillText('回校纪念票',50,156)
 g.textAlign='right';g.font='bold 63px Georgia,serif';g.fillText(two(k)+' / '+two(k),1066,112)
 g.fillStyle=yellow;g.font='23px sans-serif';g.fillText('2025 初夏　·　模型取景',1066,156)
 g.textAlign='left'
 for(let j=0;j<k;j++){
  const span=wide&&j===0,n=j+wide
  const x=span?48:48+n%2*526,y=252+Math.floor(n/2)*378,w=span?1024:498
  cover(g,images[j],x,y,w,272)
  stamp(g,x+w-59,y+57,j+1,paired&1<<j)
  g.fillStyle=pine;g.font='bold 29px '+serif;g.fillText(places[j].name,x,y+321,w-92)
  g.textAlign='right';g.fillStyle=rust;g.font='22px sans-serif';g.fillText(periods[places[j].day+1],x+w,y+321);g.textAlign='left'
 }
 g.strokeStyle='#b9ad93';g.lineWidth=2;g.setLineDash([14,9])
 g.beginPath();g.moveTo(0,foot);g.lineTo(c.width,foot);g.stroke()
 g.fillStyle=pine
 for(const x of [0,c.width]){
  g.beginPath();g.arc(x,foot,24,0,Math.PI*2);g.fill()
 }
 g.font='bold 42px '+serif;g.fillText('起点　'+places[0].name,55,foot+95,620)
 g.fillText('终点　'+places.at(-1).name,55,foot+159,620)
 g.fillStyle=rust;g.font='27px sans-serif'
 g.fillText('扫码，沿着同一条路线回校。',55,foot+238)
 g.fillStyle=pine;g.font='22px sans-serif'
 g.fillText(new URL(address).hostname,55,foot+289,620)
 const qr=invitationCode(address),cells=qr.width/10,w=cells*Math.floor(318/cells)
 g.imageSmoothingEnabled=false;g.drawImage(qr,Math.round(914-w/2),Math.round(foot+178-w/2),w,w)
 const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
 if(!live())return
 deliverPicture(blob,'重返善高_回校纪念票_'+k+'站.png',notice,{
  title:'回校纪念票',preview:true,tip:'二维码只含普通路线，没有同行房间或手记。'
 })
 notice('纪念票已生成，回到路线还可以再存一次。')
}
