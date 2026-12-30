import {byCourt,rounds} from '../../shared/shot.mjs'
import {act,icon,esc} from './icons.mjs'
import {deliverPicture} from './keep.mjs'
import {rimMoment} from './rim-lens.mjs'

const speeds=[.25,.5,1],start=-.5,end=2.26
const lenses=['自动','场边','篮下','俯视']
const clamp=v=>Math.min(end,Math.max(start,v))
const precise=t=>Math.round(120*t)/120
const $=id=>document.getElementById(id)
export function playback(game,actor,at=start){
 const now=performance.now()
 return {game,actor,start:now,elapsed:at,lens:matchMedia('(prefers-reduced-motion:reduce)').matches?1:0,
  moment:rimMoment(byCourt.get(game.id),game),time:now,speed:1,paused:false,manual:false}
}
export function filmUI(clip,name,clips,done){
 const g=clip.game,i=clips.indexOf(g)
 const picker=clips.length>1?
  act('shotPrev',icon('back'),'','','aria-label="上一球"')+'<span>'+(i+1)+' / '+clips.length+'</span>'+
  act('shotNext',icon('forward'),'','','aria-label="下一球"'):''
 const title='<div class="bbSlow"><small>慢动作回放</small><b>'+esc(name)+'</b><span>'+rounds[g.i].name+' · '+g.shot.label+'</span></div>'
 const camera=lenses.map((v,j)=>act('shotLens',v,'',j,'aria-pressed="'+(clip.lens===j)+'"')).join('')
 const dot=Math.max(0,Math.min(100,(clip.moment-start)/(end-start)*100))
 const tray='<div class="bbReplayControl">'+
  '<div class="bbLens">'+camera+act('shotStill',icon('camera'),'','','aria-label="保存这一帧" title="保存这一帧"')+'</div>'+
  '<div class="bbTimeLine"><span class="bbReel"><i style="left:'+dot+'%"></i>'+
  '<input id="replayTime" aria-label="回放进度" type="range" min="-500" max="2260" step="1" value="'+Math.round(clip.elapsed*1000)+'"></span>'+
  act('shotRim',g.shot.made?'进球瞬间':'篮圈高度')+'</div>'+
  '<div class="bbTransport">'+act('shotPlay',clip.paused?'播放':'暂停')+act('shotSpeed',speeds[clip.speed]+'×')+
  picker+act('backScore',done?'返回比分':'继续练习')+'</div></div>'
 return [title,tray]
}
function paint(clip){
 const el=$('replayTime')
 if(!el)return
 if(+el.value!==Math.round(1000*clip.elapsed))el.value=String(Math.round(1000*clip.elapsed))
 const go=document.querySelector('#bbGame [data-do=shotPlay]')
 const text=clip.paused?(clip.elapsed>=end?'重播':'播放'):'暂停'
 if(go.textContent!==text)go.textContent=text
}
export function seek(clip,t){
 clip.elapsed=clamp(t);clip.time=performance.now()
 clip.paused=clip.manual=true
 paint(clip)
}
export function filmTick(clip){
 if(clip.paused||clip.still)return false
 const now=performance.now()
 clip.elapsed=clamp(clip.elapsed+(now-clip.time)*.001*speeds[clip.speed])
 clip.time=now
 if(clip.elapsed===end)clip.paused=true
 paint(clip)
 return clip.paused&&!clip.manual
}
export function filmKey(clip,code){
 if(code==='Space'){
  if(clip.paused&&clip.elapsed>=end)clip.elapsed=start
  clip.paused=!clip.paused
  clip.manual=true;clip.time=performance.now();paint(clip)
  return true
 }
 if(code==='ArrowLeft'||code==='ArrowRight'){
  seek(clip,precise(clip.elapsed+(code==='ArrowRight'?1:-1)/120))
  return true
 }
 return false
}
export function filmAction(clip,cmd,value,api,ui){
 switch(cmd){
  case 'shotPlay':filmKey(clip,'Space');break
  case 'shotRim':seek(clip,clip.moment+(clip.game.shot.made?.054:0));break
  case 'shotLens':{
   clip.lens=Number(value)
   for(const b of document.querySelectorAll('#bbGame [data-do=shotLens]'))b.setAttribute('aria-pressed',String(b.dataset.arg===value))
   break
  }
  case 'shotSpeed':
   clip.speed=(clip.speed+1)%speeds.length
   document.querySelector('#bbGame [data-do=shotSpeed]').textContent=speeds[clip.speed]+'×'
   break
  case 'shotStill':{
   seek(clip,clip.elapsed)
   try{
    const image=api.courtFrame(true)
    image.toBlob(b=>deliverPicture(b,'重返善高_课间投篮.png',ui.notice,{
     title:'课间投篮 · 定格',success:'这一帧已保存到本机'
    }),'image/png')
   }catch{ui.notice('这一帧暂时没有保存')}
   break
  }
  default:return false
 }
 clip.manual=true;clip.time=performance.now()
 api.invalidate()
 return true
}
