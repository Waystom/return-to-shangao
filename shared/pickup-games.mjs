// The eight options in the public board reveal modes and seat counts only.
import {grounds} from './playgrounds.mjs'
export const pickupGames=[
 {id:'rally',sport:'bird',style:'rally',name:'羽毛球接力',place:'食堂前 · 100 秒',detail:'接住同学打来的球，合力多接几拍。',art:'bird',max:2},
 {id:'duel',sport:'bird',style:'duel',name:'羽毛球对打',place:'食堂前 · 7 分封顶',detail:'单打对决，先到五分且领先两分获胜。',art:'bird',max:2},
 ...grounds.flatMap(p=>{
  const place=p.name+' · '+p.zone
  return [
   {id:'hide-'+p.id,sport:'hunt',arena:p.id,team:false,name:'校园捉迷藏',place,detail:'随机抽一人来找，找到的人也来追。',art:'hide',max:16},
   {id:'planes-'+p.id,sport:'hunt',arena:p.id,team:true,name:'一起找纸飞机',place,detail:'两分钟，和同学一起找到八架纸飞机。',art:'planes',max:6}
  ]
 })
]
export function queueKey(o){
 return o.style||(o.team?'planes-':'hide-')+o.arena
}
export const gameOption=id=>pickupGames.find(t=>t.id===id)
