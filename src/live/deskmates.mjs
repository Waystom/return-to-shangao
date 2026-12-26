import {esc,act,icon} from './icons.mjs'
import {when} from './session.mjs'
import {pairOf} from '../../shared/rooms.mjs'
import {roomLabel} from './seats.mjs'
import {inspectPicture} from './keep.mjs'
import {saveImage} from './slate.mjs'
const $=id=>document.getElementById(id)
const lenses=['面对镜头','近一点','望向讲台']
const title='下课了，等我一起走。'
function print(canvas,shot,caption){
 const g=canvas.getContext('2d')
 const {one,photo,at}=shot
 const ink='#22413c'
 g.fillStyle='#fff9e9'
 g.fillRect(0,0,1500,1228)
 g.drawImage(photo,50,50)
 g.fillStyle=ink;g.textBaseline='middle'
 g.textAlign='left';g.font='bold 51px "STKaiti","KaiTi","Noto Serif CJK SC",serif'
 g.fillText(caption.trim()||title,56,1082,1080)
 g.font='28px sans-serif';g.fillStyle='#5d7567'
 g.fillText('嘉善高级中学　/　'+roomLabel(one.room)+'　/　第 '+one.row+' 排　·　'+when(at).slice(0,10).replaceAll('-','.'),58,1167,1100)
 g.save()
 g.translate(1329,1116);g.rotate(-.084)
 g.fillStyle=g.strokeStyle='#97482e';g.lineWidth=3;g.strokeRect(-114,-59,225,116)
 g.lineWidth=1;g.strokeRect(-108,-53,213,104)
 g.font='bold 37px "Noto Serif CJK SC",serif'
 g.textAlign='center'
 g.fillText('同 桌',0,-14)
 g.font='17px sans-serif'
 g.fillText('重 返 善 高',0,26)
 g.restore()
}
export function deskPhoto(api,s,ui,motion){
 let shot=null,lens=0,caption=''
 function ready(){
  const one=motion.seat,two=pairOf(one)
  const id=two&&s.fixtures[two.id]
  return one&&two&&s.players.has(id)&&id!==s.id&&!s.blocked(id)?{one,two,id}:null
 }
 function capture(mode){
  const pair=ready()
  if(!pair||shot&&pair.id!==shot.id){ui.notice('同桌已经起身，这张照片还可以保存。');return false}
  const photo=api.deskFrame(pair.one,pair.two,mode)
  if(!photo){ui.notice('相机正在使用，请稍后再拍');return false}
  lens=mode;shot={...pair,at:Date.now(),photo}
  ui.open('classPhoto',pair.one.room)
  return true
 }
 function html(){
  return '<canvas id="deskPrint" width="1500" height="1228" aria-label="同桌合影预览"></canvas>'+
   '<div class="segments">'+lenses.map((t,i)=>act('changeLens',t,'',i,'aria-pressed="'+(i===lens)+'"')).join('')+'</div>'+
   '<label>给这一刻写一句话<input id="deskCaption" type="text" maxlength="26" autocomplete="off" placeholder="'+title+'" value="'+esc(caption)+'"></label>'+
   act('printPhoto',icon('camera')+' 保存同桌照','major')+
   '<small>仅在本机生成，不显示昵称。分享照片前请先征得同桌同意。</small>'
 }
 function mount(){
  const input=$('deskCaption')
  input.oninput=()=>{caption=input.value;print($('deskPrint'),shot,caption)}
  input.oninput()
  inspectPicture($('deskPrint'),'同桌合影')
 }
 function reset(){shot=null;caption='';lens=0}
 function action(k,v){
  if(k==='takePair'){reset();capture(0)}
  else if(k==='changeLens')capture(+v)
  else if(k==='printPhoto'&&shot)saveImage($('deskPrint'),'同桌合影',ui.notice)
  else return false
  return true
 }
 return {html,mount,action,ready,reset}
}
