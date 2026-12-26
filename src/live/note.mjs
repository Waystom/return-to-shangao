// The page is a local souvenir. The scene comes from the current camera,
// and only the author can export their own draft or saved work here.
import {deliverPicture} from './keep.mjs'
import {periods} from '../../shared/moment.mjs'
import {weatherText} from './weather.mjs'
const serif='"STSong","Source Han Serif SC","Noto Serif CJK SC","Songti SC",serif'
const ink='#113f38',secondary='#4d6960',seal='#a43b25'
const closing=/^[，。！？、；：”’）》】…!?,.]/u

export function splitInk(g,text,maxWidth){
 const units=typeof Intl.Segmenter==='function'?
  Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(text),d=>d.segment):Array.from(text)
 const rows=[]
 let start=0
 while(start<units.length){
  let end=start+1
  while(end<units.length&&g.measureText(units.slice(start,end+1).join('')).width<=maxWidth)end++
  if(end<units.length){
   // Prefer a natural pause and avoid a very short last line.
   const width=end-start
   const lower=start+Math.max(2,Math.ceil(.62*width))
   const remaining=units.length-end
   const best=remaining<width*.31?Math.floor((units.length+start)/2):end
   let cut=best
   for(let i=end;i>=lower;i--){
    if(/[。！？，、；：!?…]/u.test(units[i-1])&&
     (remaining>=.31*width||units.length-i>=.3*width)){cut=i;break}
   }
   end=Math.max(start+1,cut)
   if(end<units.length&&closing.test(units[end]))end++
  }
  rows.push(units.slice(start,end).join(''))
  start=end
 }
 return rows
}

export function printNote({frame,story,excerpt,index,count,day,weather}){
 const place=story.pose.place||'嘉善高级中学'
 const moment=[periods[day+1],weather?.code!=null?weatherText(weather):''].filter(Boolean).join('　·　')
 const page=document.createElement('canvas')
 page.width=1200;page.height=1540
 const g=page.getContext('2d',{alpha:false})
 function line(y,color='#c3cfc2',x=65,right=1135){
  g.strokeStyle=color;g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(right,y);g.stroke()
 }
 function type(t,x,y,font,color,align='left',max=1060){
  g.font=font;g.textAlign=align;g.fillStyle=color;g.fillText(t,x,y,max)
 }
 function lines(t,start,minimum,n,weight,width){
  let rows,size=start
  do{
   g.font=weight+' '+size+'px '+serif
   rows=splitInk(g,t,width)
   if(rows.length<=n||size<=minimum)break
   size-=2
  }while(true)
  // Even a run of unusually wide graphemes must not be dropped.
  if(rows.length>n)rows.splice(n-1,Infinity,rows.slice(n-1).join(''))
  return {rows,font:g.font}
 }
 const bg=g.createLinearGradient(0,0,980,1510)
 bg.addColorStop(0,'#fffcf2');bg.addColorStop(1,'#f7f1df')
 g.fillStyle=bg;g.fillRect(0,0,page.width,page.height)
 g.textBaseline='middle'
 // Redraw the school's clock tower mark from the game masthead.
 g.save();g.translate(62,40);g.scale(1.94,1.94)
 g.strokeStyle=ink;g.lineWidth=1.35;g.lineJoin='round'
 g.stroke(new Path2D('M1 26h28M1 30h28M3 26V12h5V8H6V6h6M12 26V4h6v22M27 26V12h-5V8h2V6h-6M8 12h4m6 0h4m-14 3v8m14-8v8m-7-8v8M14 4V1h2v3'))
 g.beginPath();g.arc(15,9,1.5,0,Math.PI*2);g.stroke();g.restore()
 type('重返善高',144,75,'700 46px '+serif,ink)
 type('嘉善高级中学　·　北校区',376,78,'30px sans-serif',secondary)
 type('校 园 手 记',1136,78,'bold 34px '+serif,seal,'right')
 g.imageSmoothingQuality='high'
 const w=frame.naturalWidth||frame.width,h=frame.naturalHeight||frame.height
 const scale=Math.max(1080/w,720/h)
 const sw=1080/scale,sh=720/scale
 g.drawImage(frame,(w-sw)/2,(h-sh)/2,sw,sh,60,138,1080,720)
 type(place,65,913,'500 33px sans-serif',secondary,'left',715)
 type(moment,1134,913,'31px sans-serif',seal,'right',310)
 line(962)
 const title=lines(story.title,70,44,2,700,1050)
 title.rows.forEach((r,i)=>type(r,71,title.rows.length>1?1018+63*i:1044,title.font,ink,'left',1050))
 const prose=lines(excerpt,47,33,4,500,1045)
 for(let i=0;i<4;i++)line(1199+72*i,'#d1d8c9',70,1125)
 prose.rows.forEach((r,i)=>type(r,75,1160+i*72,prose.font,'#243d35','left',1040))
 const pad=x=>String(x).padStart(2,'0')
 type('第 '+pad(index+1)+' 页　/　共 '+pad(count)+' 页',73,1471,'28px sans-serif',secondary)
 g.save();g.translate(1067,1468);g.rotate(-.055)
 g.strokeStyle=seal;g.lineWidth=3.4;g.strokeRect(-63,-29,126,58)
 type('留 念',0,0,'bold 36px '+serif,seal,'center')
 g.restore()
 const note=[story.title,place+'　'+moment,'',story.text].join('\n')
 return {page,note}
}

export async function showNote({frame,story,lines,index=0,day,weather},current){
 const render=async i=>{
  const {page,note}=printNote({frame,story,excerpt:lines[i],index:i,count:lines.length,day,weather})
  const blob=await new Promise(resolve=>page.toBlob(resolve,'image/png'))
  if(!blob)throw Error('Image unavailable')
  return {blob,note,name:'重返善高_校园手记_'+(i+1)+'.png'}
 }
 const first=await render(index)
 if(!current())return
 deliverPicture(first.blob,first.name,()=>{},
  {title:'校园手记',note:first.note,preview:true,pages:lines.length>1?{index,count:lines.length,render}:null,
   tip:'图片只放这一段，文本含整篇。都只存到本机。'})
}
