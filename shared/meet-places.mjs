import {hallSeat} from './auditorium.mjs'
import {byTable} from './restaurant.mjs'

// Only public locations can appear in an invitation. The receiver gets the
// table or auditorium reference, never what is on a tray or in a notebook.
export function meetingPlace(key,place){
 if(typeof place!=='string')return
 switch(key){
  case 'dinner':{
   const t=byTable.get(place)
   if(t)return {name:'食堂拼桌',here:t.label,point:t}
   break
  }
  case 'hall':{
   const chair=hallSeat(place)
   if(chair)return {name:'星光接力',here:'报告厅 · '+chair.label+'附近',point:chair}
   break
  }
  case 'stone':if(place==='1')return {name:'桥边五子棋',here:'蒙子桥东 · 石桌边'}
 }
}
