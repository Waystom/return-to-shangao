import {points} from './find-spots.mjs'
import {roomAt} from './fixtures.mjs'

// Missing entries are ground floor. The album, floor and position are verified together.
const levels={8:1,25:1,30:1,33:1,38:4,47:1,49:1,51:8,53:2,65:1,77:1,78:2,79:2,80:1,82:1.5,83:2,85:3,86:3,89:1,91:2}
export const levelAt=n=>levels[n]||0
export function atStation(n,p,radius=3){
 if(!Number.isInteger(n)||!Object.hasOwn(points,n)||!p||p.zone!=='campus'||levelAt(n)!==p.u)return false
 const [x,y]=points[n]
 return Math.hypot(p.x-x,p.y-y)<=radius&&roomAt(x,y,p.u)===roomAt(p.x,p.y,p.u)
}
