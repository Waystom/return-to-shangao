import {asLens,skies,validMoment} from './moment.mjs'

// A view is a bookmark in the *model*. No typed message, names, account,
// image bytes, sideloaded URLs, seat, route code or geographic coordinates.
const prefix='#shot=1.'
const near=(a,lo,hi)=>Number.isFinite(a)&&a>=lo&&a<=hi
const frameOK=p=>p&&near(p.u,0,8)&&near(p.z,-12,70)&&(
 p.zone==='campus'?near(p.x,-270,117)&&near(p.y,-172,329):
 p.zone==='street'&&near(p.x,-1100,650)&&near(p.y,-450,2100))
export function cameraHash(p){
 const m=p?.moment,lens=asLens(m?.lens)
 if(!frameOK(p)||!lens||!validMoment(m)||m.time<0||m.sky==='live')return ''
 const {frame,zoom,yaw,pitch}=lens
 const state=[p.zone==='street'?1:0,p.x*10000,p.y*10000,p.z*10000,p.u*10000,m.seated?1:0,
  m.time,skies.findIndex(([k])=>k===m.sky),frame,zoom,yaw*100000,pitch*100000]
 return prefix+state.map(n=>Math.round(n).toString(36)).join('.')
}
export function frameLink(hash){
 if(typeof hash!=='string'||hash.length>94||!/^#shot=1(?:\.-?[0-9a-z]{1,6}){12}$/.test(hash))return null
 const [street,x,y,z,u,sit,time,index,frame,zoom,left,up]=hash.slice(prefix.length).split('.').map(n=>Number.parseInt(n,36))
 const yaw=left*.00001,pitch=up*.00001
 const lens=asLens({frame,zoom,yaw,pitch})
 const p={zone:street?'street':'campus',x:x/10000,y:y/10000,z:z/10000,u:u/10000,
  yaw:lens?.yaw,pitch:lens?.pitch,action:sit?'sit':'idle',moment:{time,sky:skies[index]?.[0],seated:!!sit,lens}}
 return cameraHash(p)===hash?p:null
}
