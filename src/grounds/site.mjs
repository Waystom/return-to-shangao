import {paperShelf} from './origami.mjs'
import {annals} from './annals.mjs'
import {campusGate} from './gate.mjs'
import {forecourt} from './forecourt.mjs'
import {fountain} from './fountain.mjs'
import {clockTower} from './clock-tower.mjs'
import {crossbars} from './apparatus.mjs'
import {skiff} from './skiff.mjs'
import {sportsHall} from './sports-hall.mjs'
import {netting} from './netting.mjs'
import {campusPlan} from './form.mjs'
import {paintSchool} from './materials.mjs'
import {foodColours} from './lunchware.mjs'
import {foodLine} from './service.mjs'
import {canteen} from './canteen.mjs'
import {auditorium} from './auditorium.mjs'
import {stadium} from './stadium.mjs'
export function grounds(){
 const c=campusPlan()
 paintSchool(c)
 foodColours(c)
 stadium(c)
 canteen(c)
 foodLine(c)
 auditorium(c)
 sportsHall(c)
 netting(c)
 crossbars(c)
 skiff(c)
 clockTower(c)
 fountain(c)
 forecourt(c)
 campusGate(c)
 annals(c)
 paperShelf(c)
 return c
}
