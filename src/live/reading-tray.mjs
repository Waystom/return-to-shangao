// A completely local reconstruction in the private story camera. Only
// the course index is retained. There are no actors, names, bites, or chat.
import {campusPlan} from '../grounds/form.mjs'
import {paintSchool} from '../grounds/materials.mjs'
import {blank,foodColours,plated} from '../grounds/lunchware.mjs'
import {colorsFor,makePiece} from '../grounds/realize.mjs'
import {isLunch} from '../../shared/lunch.mjs'
export function readingTray(gl,seat,dish){
 if(!gl||!seat||!isLunch(dish))return null
 const plan=campusPlan()
 paintSchool(plan);foodColours(plan)
 const part=plated(blank('回忆里的餐盘'),dish)
 const p=seat.plate
 part.put(p.x,p.y,p.z,-p.yaw)
 const mesh=makePiece(part,colorsFor(plan.colors),gl.worldmat)
 mesh.name='这张桌上 · 回忆餐盘'
 gl.scene.add(mesh)
 return ()=>{mesh.removeFromParent();mesh.geometry.dispose()}
}
