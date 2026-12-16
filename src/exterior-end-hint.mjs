import {westRoadY} from './exterior-west.mjs';
import {RENMIN_SPORTS_SOUTH,renminSportsSouthAllowed} from './exterior-renmin-sports-south.mjs';
import {LUOXING_PLAZA_WEST_MIN,luoxingPlazaAxis,luoxingPlazaWestAllowed} from './exterior-luoxing-plaza-west.mjs';

// These are game-only notifications. Movement and access still come from the
// existing route. Match exact public strips, not generic stop-on-collision.
const ends=[
 {key:'luoxing-west',x:LUOXING_PLAZA_WEST_MIN,axis:luoxingPlazaAxis,inside:luoxingPlazaWestAllowed},
 {key:'renmin-sports-south',x:RENMIN_SPORTS_SOUTH.west,axis:westRoadY,inside:(x,y)=>renminSportsSouthAllowed(x,y,westRoadY)}
];
export function exteriorEndHint(x,y,prior,canWalk){
 for(const end of ends){
  const d=x-end.x;
  if(!(d>=0&&d<=(prior===end.key?2.8:2.2))||!end.inside(x,y))continue;
  const beyond=end.x-.24;
  if(!canWalk(beyond,y+end.axis(beyond)-end.axis(x)))return end.key;
 }
 return '';
}
