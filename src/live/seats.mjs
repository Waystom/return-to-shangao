import {byId,roomAt} from '../../shared/fixtures.mjs'
import {act,esc} from './icons.mjs'

export function roomLabel(id){
 if(!id)return ''
 const [k,floor,n]=id.split('-')
 return ' 一二三'[k]+'号楼 '+floor+' 层 · 第 '+n+' 间'
}
export function seatCard(p,motion,s,near,travel=false){
 const room=p.zone==='campus'&&roomAt(p.x,p.y,p.u)
 if(!room)return ''
 const selected=motion.seat
 const available=new Set(near.filter(o=>o.kind==='seat').map(o=>o.id))
 const favorite=s.account.favorite
 let squares='',count=0
 // Students face east. On the diagram north is on the left.
 for(let row=0;row<6;row++){
  for(let col=8;col>=1;col--){
   const f=byId.get(room+':s'+(row*8+col))
   const id=f.id,occupant=s.fixtures[id],mine=selected?.id===id,star=favorite===id
   const enabled=travel?!occupant||mine:available.has(id)
   const name=occupant&&!s.blocked(occupant)?s.players.get(occupant)?.name:''
   if(occupant)count++
   const desc=f.label+' · '+(mine?'我在这里':occupant?(name||'已入座'):enabled?'坐下':'走近后入座')+(star?' · 我的常用座位':'')
   const klass=(mine?'mine':occupant?'taken':enabled?'free':'far')+(star?' favorite':'')
   const text=mine?'我':occupant?(travel&&name?esc(Array.from(name.replace(/^访客·/,''))[0]||'人'):'人'):star?'★':col
   squares+=act(enabled?travel?'classSeat':'interact':'',text,klass,enabled?travel?id:'use|'+id:'','title="'+esc(desc)+'" aria-label="'+esc(desc)+'" '+(enabled?'':'disabled'))
  }
 }
 const self=selected&&favorite===selected.id
 const options=selected?'<div class="tools">'+act('interact','起身','','stand|'+selected.id)+
   (!s.guest?act('markSeat',self?'取消常用座位':'设为我的座位','',self?'':selected.id):'')+act(s.guest?'journal':'compose','写故事')+'</div>':''
 return '<div class="deskPlan"><div class="row"><b>'+(travel?'座位表':roomLabel(room))+'</b><small>'+count+' / 48 人</small></div>'+
  act('chalk','黑　板','frontboard')+'<div class="desks">'+squares+'</div><div class="deskNote">'+
  (selected?selected.label+'　·　'+(self?'已记住这个座位':'起身后可换座位'):travel?'<i></i>点空位坐下　·　橙色有人　·　每两座为同桌':'<i></i>绿色可坐　　灰色请走近　　橙色有人')+'</div></div>'+options
}
