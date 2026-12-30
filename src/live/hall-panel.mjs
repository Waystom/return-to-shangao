import {act,esc,icon} from './icons.mjs'
import {hallSeat,playhouse} from '../../shared/auditorium.mjs'
import {programs,duration,total} from '../../shared/starlight.mjs'

export const hs=(op,label,value='',cl='',extra='')=>act('star'+op,label,cl,value,extra)
const group=['左侧','中间偏左','中间偏右','右侧']
const pad=v=>String(v).padStart(2,'0')
const arrow=(delta)=>hs('Row',icon(delta<0?'back':'forward'),delta,'hl-arrow','aria-label="'+(delta<0?'前一排':'后一排')+'"')
const pick=checked=>'aria-pressed="'+!!checked+'"'
const heads=(i,t)=>'<h3 class="hl-title"><small>'+i+'</small><span>'+t+'</span></h3>'
function chart(selected,occupied,my){
 const {block,row,id}=selected
 const blocks=group.map((name,i)=>{
  const list=playhouse.slice((row-1)*40+i*10,(row-1)*40+i*10+10)
  const busy=list.filter(q=>occupied.has(q.id)).length
  return hs('Section','<i>'+pad(i*10+1)+'–'+pad(i*10+10)+'</i><b>'+name+'</b>'+
   '<span>'+list.map(q=>'<u class="'+(q.id===id?'chosen':q.id===my?.id?'me':occupied.has(q.id)?'used':'')+'"></u>').join('')+'</span>',i,
   'hl-block',pick(block===i)+(busy===10?' disabled':''))
 }).join('')
 let cells=''
 for(const s of playhouse.slice((row-1)*40+block*10,(row-1)*40+block*10+10)){
  const taken=occupied.has(s.id),mine=s.id===my?.id
  cells+=hs('Chair',pad(s.number),s.link,mine?'me':'',pick(id===s.id)+' aria-label="'+s.label+(mine?'，我的座位':taken?'，有人':'')+'"'+(taken&&!mine?' disabled':''))
 }
 const options=Array.from({length:20},(_,i)=>'<option value="'+(i+1)+'"'+(row===i+1?' selected':'')+'>第 '+pad(i+1)+' 排</option>').join('')
 return '<div class="hl-seats"><div class="hl-row">'+arrow(-1)+'<label><select id="stageRows" aria-label="选择排数">'+options+'</select></label>'+arrow(1)+'</div>'+
  '<div class="hl-stage"><span>讲　台</span></div><div class="hl-blocks">'+blocks+'</div><div class="hl-cells">'+cells+'</div>'+
  '<div class="hl-legend"><i></i> 空座 <i></i> 已选 <i></i> 有人</div></div>'
}
function colors(style){
 return '<div class="hl-inks" aria-label="灯光配色">'+programs.map(([title,,hex],i)=>
  hs('Color','<i style="--h:#'+hex+'"></i>'+title,i,'',pick(i===style))).join('')+'</div>'
}
export function startButton(r,t,wide){
 if(!r||r.finished)return hs('Start',r?'再亮一次':'点亮舞台','',wide?'hl-primary hl-all':'hl-primary',r&&t<duration+2460?'disabled':'')
 if(!r.joined)return hs('Join',t<duration-1100?'一起接力':'等下一场','',wide?'hl-primary hl-all':'hl-primary',t<duration-1100?'':'disabled')
 return hs('Back','回到接力','','hl-primary')+hs('Out','先当观众')
}
export function hallHTML({panel,seat,selected,invite,url,style,occupied,watching,round:r,best,last,elapsed}){
 const who=seat?'第 '+seat.label:'看台选座'
 const show=r&&!r.finished
 const running=show?r.ready+' 人正在接力':'每场约 '+Math.round(duration/1000)+' 秒'
 const top='<div class="hl-stub" data-ink="'+(show?r.style:style)+'"><span>体 艺 馆　 /　报 告 厅</span><b>'+who+'</b><small>'+
  (watching?running+'　·　'+occupied.size+' 人入座':'正在确认空座…')+'</small><div>'+icon('glint')+'</div></div>'
 let content=''
 if(panel==='share'){
  content=heads('邀请同学','一起坐这排吧')+'<p>对方进校后会先看到 '+(seat||selected).label+' 附近的空座。选好位置就能入座，随时可以加入接力。</p>'+
   '<input id="stageURL" readonly aria-label="座位链接" value="'+esc(url)+'"><div class="hl-actions">'+hs('Copy','复制座位链接','','hl-primary')+hs('Card','邀在线同学 / 存卡')+'</div>'+hs('Open','回到报告厅','','hl-all')
 }else if(panel==='choose'||!seat){
  if(invite)content+='<p class="hl-from">同学约你到 '+invite.label+' 附近。'+(occupied.has(invite.id)?'帮你找了一个相近的座位。':'')+'</p>'
  if(selected){
   const same=seat?.id===selected.id
   content+=chart(selected,occupied,seat)+'<div class="hl-actions">'+hs('Sit',same?'回到座位':(seat?'换到 ':'坐到 ')+selected.label,selected.link,'hl-primary',watching?'':'disabled')+hs('Share','邀同学')+'</div>'
   content+='<p>第 01 排靠近讲台。可以只看舞台，也可以举灯，和同学一起点亮 '+total+' 扇窗。</p>'
  }else content+='<p>暂无空位。可以先看看台上的灯光。</p>'
 }else{
  if(show){
   content+=heads(programs[r.style][0]+'场　/　'+r.score.points+' 分','已经点亮 '+r.score.stars+' 扇窗')
  }else{
   content+=heads('灯光配色',programs[style][1])+colors(style)
  }
  content+='<p>星星落进圆圈时，点对应方向，或按 <b>1、2、3</b>。双星可以连按两个方向，分头接或轮流接有额外加分。</p>'+
    '<div class="hl-actions">'+startButton(r,elapsed,false)+(!r?.joined||!show?hs('Share','邀同学'):'')+'</div>'+
    '<div class="hl-actions">'+hs('Choose','换个座位')+hs('Centre','看向舞台')+hs('Rise','起身')+'</div>'
 }
 if(last&&panel!=='share'){
  content+='<div class="hl-print"><div><b>刚才接住 '+last.mine+' 颗</b><small>正中 '+last.perfect+' 次　·　本机最好 '+best+' 颗</small></div>'+hs('Print',icon('ticket')+'存票根')+'</div>'
 }
 return '<div class="hl-body">'+top+content+'</div>'
}
