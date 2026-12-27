import {icon} from './icons.mjs'
import {filmSizes} from '../../shared/moment.mjs'
// User-selected, local, still rasters only. Reject implausible decodes before
// image allocation. No upload, remote URL, arbitrary SVG or photo persistence.
const fileTypes=['image/jpeg','image/png','image/webp']
const decodeLimit=50e6
function dimensions(b,type){
 const d=new DataView(b.buffer,b.byteOffset,b.byteLength)
 const be=p=>d.getUint16(p),le=p=>d.getUint16(p,true)
 const word=(p,n=4)=>String.fromCharCode(...b.subarray(p,p+n))
 if(type==='image/png'&&b.length>=24&&d.getUint32(0)===0x89504e47&&d.getUint32(4)===0x0d0a1a0a&&word(12)==='IHDR')
  return [d.getUint32(16),d.getUint32(20)]
 if(type==='image/webp'&&b.length>=30&&word(0)==='RIFF'&&word(8)==='WEBP'){
  if(word(12)==='VP8X')return b[20]&2?null:[1+le(24)+(b[26]<<16),1+le(27)+(b[29]<<16)]
  if(word(12)==='VP8L'&&b[20]===47)return [1+(le(21)&16383),1+(d.getUint32(21,true)>>>14&16383)]
  if(word(12)==='VP8 ')return [le(26)&16383,le(28)&16383]
 }
 if(type==='image/jpeg'&&b.length>15&&be(0)===0xffd8){
  let j=2
  while(j+9<b.length&&b[j]===255){
   while(b[j]===255)j++
   if(j+8>b.length)return null
   const marker=b[j++]
   if(marker===0xda||marker===0xd9)return null
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))return [be(j+5),be(j+3)]
   const n=be(j)
   if(n<2)return null
   j+=n
  }
 }
 return null
}
export async function localPlate(file){
 if(!fileTypes.includes(file.type)||!file.size)throw Error('请选 JPG、PNG 或 WebP 格式的照片。')
 if(file.size>25*1024*1024)throw Error('照片超过 25 MB，请先缩小后再选。')
 const size=dimensions(new Uint8Array(await file.slice(0,524288).arrayBuffer()),file.type)
 if(!size||size.some(n=>!n))throw Error('无法读取照片，请换一张静态图片。')
 if(size.some(n=>n>14000)||size[0]*size[1]>decodeLimit)throw Error('照片尺寸过大，请选择较小的版本。')
 const url=URL.createObjectURL(file),img=new Image()
 try{
  img.src=url
  await img.decode()
  const w=img.naturalWidth,h=img.naturalHeight
  if(!w||!h||w*h>decodeLimit)throw Error()
  const result=document.createElement('canvas')
  const scale=Math.min(1,2048/Math.max(w,h))
  result.width=Math.max(1,Math.round(w*scale));result.height=Math.max(1,Math.round(h*scale))
  const ctx=result.getContext('2d',{alpha:false})
  ctx.fillStyle='#f2eee2';ctx.fillRect(0,0,result.width,result.height)
  ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,result.width,result.height)
  return result
 }catch{throw Error('这张照片暂时打不开。可以先存为 JPG 后再选择。')}
 finally{img.removeAttribute('src');URL.revokeObjectURL(url)}
}

export const referencePicker='<input id="oldPhoto" type="file" hidden accept="image/jpeg,image/png,image/webp">'+
 '<button type="button" data-film="reference" aria-label="选一张旧照对位，仅在本机查看" title="旧照对位 · 只在本机打开">'+icon('compare')+'<span>旧照</span></button>'
export const slider='<div id="oldControl" hidden><button type="button" data-film="split" title="切换叠放和划开">叠放</button>'+
 '<input type="range" min="0" max="100" value="50" id="oldShare" aria-label="旧照占比"><output for="oldShare">50%</output>'+
 '<button type="button" data-film="clearOld" aria-label="移除旧照">'+icon('x')+'</button></div>'

export function reference(){
 let picture=null,level=50,split=false,version=0
 function clear(){
  version++
  if(picture){picture.remove();picture.width=picture.height=1;picture=null}
  level=50;split=false
 }
 function paint(root){
  const bar=root.querySelector('#oldControl')
  if(!bar)return
  const active=!!picture
  root.dataset.ref=active?'yes':'no'
  bar.hidden=!active
  const file=root.querySelector('[data-film=reference]')
  file.setAttribute('aria-pressed',String(active))
  file.setAttribute('aria-label',active?'换一张对照照片':'选一张旧照对位，仅在本机查看')
  if(!active)return
  const overlay=root.querySelector('.oldLayer')
  if(picture.parentNode!==overlay)overlay.prepend(picture)
  picture.style.opacity=split?'1':String(level/100)
  picture.style.clipPath=split?'inset(0 '+(100-level)+'% 0 0)':'none'
  overlay.dataset.split=String(split)
  overlay.style.setProperty('--before',level+'%')
  bar.querySelector('output').textContent=level+'%'
  const toggle=bar.querySelector('button')
  toggle.textContent=split?'划开':'叠放'
  toggle.setAttribute('aria-pressed',String(split))
  bar.querySelector('input').value=level
 }
 function mount(root,ready,say,set){
  const node=root.querySelector('#oldPhoto')
  node.onchange=async()=>{
   const f=node.files?.[0]
   node.value=''
   if(!f)return
   const id=++version
   try{
    const raster=await localPlate(f)
    if(version!==id||!ready()){raster.width=raster.height=1;return}
    clear();picture=raster
    const dist=([w,h])=>Math.abs(Math.log(w/h*picture.height/picture.width))
    const i=filmSizes.reduce((i,s,j)=>dist(s)<dist(filmSizes[i])?j:i,0)
    set(i);paint(root)
    say('旧照只在本机 · 拖动对准，点「叠放」切换到划开',4500)
   }catch(error){if(version===id&&ready())say(error.message)}
  }
  root.querySelector('#oldShare').oninput=e=>{level=+e.target.value;paint(root)}
  paint(root)
 }
 function action(root,k){
  if(k==='reference'){root.querySelector('#oldPhoto').click();return true}
  if(k==='split'){split=!split;paint(root);return true}
  if(k==='clearOld'){clear();paint(root);return true}
  return false
 }
 return {clear,mount,action,get image(){return picture}}
}
