import {act} from './icons.mjs'

export function comfortCard(prefs){
 const row=(key,label,note)=>{
  const items=prefs.labels(key).map((title,i)=>act('tune',title,'',key+'.'+i,'aria-pressed="'+(i===prefs.selected(key))+'"')).join('')
  return '<section class="tuning"><b>'+label+'</b><div class="segments" role="group" aria-label="'+label+'">'+items+'</div><small>'+note+'</small></section>'
 }
 return row('turn','转身速度','控制鼠标、触屏和方向键环顾的快慢。')+
  row('vertical','上下拖动','选择往上拖动时的视角方向。')+
  row('step','步行镜头','晕 3D 可选平稳。跟随系统时，开启设备的「减弱动态效果」就会关闭步行起伏。')+
  row('run','触屏摇杆','轻推慢走，推远奔跑，收回减速。捉迷藏和找飞机沿用各自的速度。')+
  '<div class="row tuneEnd">'+act('tune','恢复默认','quiet','default')+act('close','去试试','major')+'</div>'+
  '<p class="fine" id="tuneState" role="status">更改立即生效，只保存在本机。</p>'
}
export function tune(prefs,choice,root){
 const saved=prefs.set(choice)
 for(const b of root.querySelectorAll('.tuning button[data-arg]')){
  const [k,n]=b.dataset.arg.split('.')
  b.setAttribute('aria-pressed',String(prefs.selected(k)===+n))
 }
 root.querySelector('#tuneState').textContent=!saved?'仅本次生效，浏览器未允许保存。':choice==='default'?'已恢复默认手感。':'已在本机记住。'
}
