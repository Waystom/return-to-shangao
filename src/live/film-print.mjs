import {momentName} from '../../shared/moment.mjs'
import {splitInk} from './note.mjs'
import {invitationCode} from './postcard.mjs'

export const dateLabel=at=>new Date(at+28800000).toISOString().slice(0,10).replaceAll('-','.')
const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
const encode=(c,type,quality)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('image')),type,quality))
const serif='"Noto Serif CJK SC","STSong","Source Han Serif SC","Songti SC",serif'
const ink='#173e36',rust='#a5472e',faded='#536e61'
export function streetLine(frame){
 const g=frame.getContext('2d'),w=frame.width,h=frame.height
 const n=Math.round(w/81)
 g.save()
 g.fillStyle='#071a1ca3';g.font='500 '+n+'px sans-serif'
 const label='© OpenStreetMap contributors  ·  openstreetmap.org/copyright'
 const right=g.measureText(label).width
 g.fillRect(w-right-1.6*n,h-2*n,right+1.6*n,n*2)
 g.fillStyle='#fffcf0';g.textAlign='right';g.fillText(label,w-.8*n,h-.7*n)
 g.restore()
}
export async function negatives(frame,pose){
 if(pose.zone==='street')streetLine(frame)
 const r=Math.min(1,354/Math.max(frame.width,frame.height))
 const c=canvas(Math.round(frame.width*r),Math.round(frame.height*r))
 const g=c.getContext('2d',{alpha:false})
 g.imageSmoothingQuality='high';g.drawImage(frame,0,0,c.width,c.height)
 const [blob,thumb]=await Promise.all([encode(frame,'image/jpeg',.935),encode(c,'image/jpeg',.84)])
 return {blob,thumb}
}
export async function filmCard(image,words,pose,date,story=null){
 const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height
 if(!width||!height)throw Error('missing image')
 const qr=story?invitationCode(location.origin+location.pathname+'#story='+encodeURIComponent(story)):null
 const w=width>height?1640:1200,picW=w-96,picH=Math.round(picW*height/width)
 const paper=canvas(w,picH+389),h=paper.height
 const g=paper.getContext('2d',{alpha:false})
 g.fillStyle='#faf6ea';g.fillRect(0,0,w,h)
 const line=(x,y,r,color='#aeafa2')=>{
  g.strokeStyle=color;g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(r,y);g.stroke()
 }
 function type(text,x,y,size,color=ink,face=serif,weight=600,align='left',span=w-96){
  g.fillStyle=color;g.font=weight+' '+size+'px '+face;g.textAlign=align;g.fillText(text,x,y,span)
 }
 type('重返善高',48,68,42,ink,serif,800)
 line(244,49,w-374,'#9eafa0')
 type('嘉善高级中学　/　北校区',w-49,60,26,ink,'sans-serif',500,'right')
 g.imageSmoothingQuality='high';g.drawImage(image,48,102,picW,picH)
 const base=102+picH
 let text=words.trim().replace(/\s+/g,' ')||pose.place
 const max=w-(qr?380:365)
 let rows,size=50
 do{g.font='600 '+size+'px '+serif;rows=splitInk(g,text,max);if(rows.length<=2||size<=28)break;size-=2}while(true)
 const fields=[pose.place,momentName(pose.moment)].filter(Boolean).join('　·　')
 type(words.trim()?fields:momentName(pose.moment),54,base+60,27,faded,'sans-serif',500,'left',max)
 rows.slice(0,2).forEach((word,i)=>type(word,52,base+(rows.length>1?131:154)+i*(size+10),size,ink,serif,600,'left',max))
 line(53,h-67,max+52)
 type(dateLabel(date)+'   /   善高随手拍',54,h-26,22,faded,'sans-serif',500)
 if(qr){
  g.imageSmoothingEnabled=false
  const module=qr.width/10,side=module*Math.floor(222/module)
  g.drawImage(qr,w-154-side/2,base+122-side/2,side,side)
  type('扫码读这篇故事',w-152,h-32,23,ink,'sans-serif',600,'center')
 }else{
  // A drawn clock tower postmark. It carries no account or device ID.
  g.save();g.translate(w-165,base+142);g.rotate(-.12)
  g.strokeStyle=rust;g.lineWidth=3.2
  for(const r of [114,105]){
   g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.stroke()
  }
  type('善 高 留 影',0,-53,23,rust,serif,700,'center')
  type(dateLabel(date),0,71,20,rust,'sans-serif',600,'center')
  g.beginPath();g.moveTo(-77,32);g.lineTo(77,32);g.moveTo(-62,32);g.lineTo(-62,-9);g.lineTo(62,-9);g.lineTo(62,32);g.stroke()
  g.fillStyle='#faf6ea';g.fillRect(-23,-35,46,66)
  g.strokeRect(-23,-35,46,67);g.strokeRect(-11,12,22,20)
  g.beginPath();g.arc(0,-15,11,0,2*Math.PI);g.moveTo(0,-23);g.lineTo(0,-15);g.lineTo(7,-12)
  for(const x of [-49,-36,36,49]){g.moveTo(x,3);g.lineTo(x,20)}
  g.stroke();g.restore()
 }
 return encode(paper,'image/png')
}
