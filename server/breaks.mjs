import {requireThat} from './validate.mjs'
export const away=p=>!!(p.hunt||p.bird||p.gliding)
export function readyForBreak(school,p){
 requireThat(!away(p)&&!p.runner&&!p.cycle,'请先离开当前活动')
 requireThat(!p.seat,'先从座位上起身')
 const game=school.hoops.active(p.id)
 requireThat(!game||game.kind==='done','先结束球局再来')
 requireThat(!p.snapshot&&!p.photo?.line.has(p),'先退出入镜名单再来')
}
export function inheritBlocks(school,p,m){
 if(!p.guest)return
 for(const [id,name] of m.profile.blocked)if(!p.blocked.has(id))p.blocked.set(id,name)
 if(m.profile.blocked.size)school.account(p)
}
