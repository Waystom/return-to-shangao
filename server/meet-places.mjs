import {atTable} from '../shared/restaurant.mjs'
import {atTable as atChess} from '../shared/stone.mjs'
import {inHall} from '../shared/auditorium.mjs'
import {meetingPlace} from '../shared/meet-places.mjs'

// A location is an invitation to visit, never an automatic seat reservation.
export function gathering(p,game,place){
 const item=meetingPlace(game,place)
 if(!item)return
 const near=game==='hall'?inHall(p.pose):game==='stone'?atChess(p.pose):atTable(p.pose,item.point)
 if(near)return {kind:'gather',game,place}
}
