// The QR code remembers the rendezvous, never a name, seat or account.
import {rooms} from '../../shared/rooms.mjs'
import {roomLabel} from './seats.mjs'
import {icon} from './icons.mjs'
export const defaultRoom='3-1-2'
export const meetingHash=id=>rooms.has(id)&&id!==defaultRoom?'play='+id:'play'
export function meetingRoom(hash){
 if(hash==='#play')return defaultRoom
 if(!hash.startsWith('#play='))return ''
 const id=hash.slice(6)
 return rooms.has(id)?id:''
}
export function chooseClassroom(id,here,confirm,group=false){
 let [wing,floor,number]=(rooms.has(id)?id:defaultRoom).split('-').map(Number)
 const el=document.createElement('dialog')
 el.id='classPicker'
 el.setAttribute('aria-labelledby','pickerTitle')
 const row=(key,heading,labels)=>'<div class="pickLine" role="group" aria-label="'+heading+'">'+labels.map((t,i)=>
  '<button data-pick="'+key+'" data-value="'+(i+1)+'" aria-pressed="false">'+t+'</button>').join('')+'</div>'
 el.innerHTML='<header><h2 id="pickerTitle">在哪间教室集合？</h2><button data-pick="cancel" aria-label="取消换教室">'+icon('x')+'</button></header>'+
  '<p>'+(group?'先确认的教室会固定在本局成绩单上。同学可自行决定是否进校。':'同桌、黑板和毕业合影都从这间教室出发。')+'</p>'+
  row('wing','教学楼',['一号楼','二号楼','三号楼'])+row('floor','楼层',['1 层','2 层','3 层','4 层','5 层'])+
  '<div class="pickEnds"><span>办公室</span><i></i><span>河边楼梯</span></div>'+
  row('number','沿走廊从办公室向河边数',['第 1 间','第 2 间','第 3 间','第 4 间'])+
  '<p id="pickHint"></p><div class="pickActions"><button data-pick="reset"></button><button data-pick="apply" aria-live="polite"></button></div>'
 document.body.appendChild(el)
 const current=()=>[wing,floor,number].join('-')
 const button=k=>el.querySelector('[data-pick="'+k+'"]')
 const set=(key,value)=>{
  if(key==='wing')wing=value
  if(key==='floor')floor=value
  if(key==='number')number=value
  if(key==='reset')[wing,floor,number]=value.split('-').map(Number)
  if(!rooms.has(current()))number=[1,2,3,4].find(i=>rooms.has([wing,floor,i].join('-')))
  for(const b of el.querySelectorAll('[data-value]')){
   const k=b.dataset.pick,n=+b.dataset.value
   b.disabled=k==='number'&&!rooms.has([wing,floor,n].join('-'))
   b.setAttribute('aria-pressed',String(n===({wing,floor,number})[k]))
  }
  el.querySelector('#pickHint').textContent=floor===1?
   '一楼部分位置没有普通教室，灰色位置暂不可选。':group?'从办公室往河边数，选好后所有答完题的同学都能看到。':'从办公室往河边数。选好后，把活动单发给同学。'
  const reset=button('reset')
  reset.value=rooms.has(here)&&here!==current()?here:defaultRoom
  reset.textContent=reset.value===here&&here!==current()?'用我所在的教室':'恢复默认'
  reset.disabled=reset.value===current()
  button('apply').textContent='选 '+roomLabel(current())
 }
 const close=()=>{if(el.open)el.close();el.remove()}
 el.oncancel=e=>{e.preventDefault();close()}
 el.onclick=e=>{
  const b=e.target.closest('[data-pick]')
  if(!b){
   if(e.target===el){
    const r=el.getBoundingClientRect()
    if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)close()
   }
   return
  }
  const k=b.dataset.pick
  if(k==='cancel')return close()
  if(k==='apply'){
   const id=current()
   close()
   if(rooms.has(id))confirm(id)
   return
  }
  set(k,k==='reset'?b.value:+b.dataset.value)
 }
 set()
 button('cancel').autofocus=true
 el.showModal()
 return close
}
