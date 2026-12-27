import {stops,closestRoad,roadPose} from '../../shared/bike.mjs'
import {act,icon,esc} from './icons.mjs'

// Match the nearest point along the actual two-lane path, then use
// distance along that path to choose a landmark. Never project the separate
// campus coordinate space, or an unrelated street, onto the ride home.
const cache=new WeakMap()
export function station(p){
 if(!p||p.zone!=='street'||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null
 const prev=cache.get(p)
 if(prev&&prev.x===p.x&&prev.y===p.y)return prev.stop
 const {at,d}=closestRoad(p.x,p.y)
 let stop=null
 if(d<=65){
  for(const st of stops)if(!stop||Math.abs(st[2]-at)<Math.abs(stop[2]-at))stop=st
 }
 cache.set(p,{x:p.x,y:p.y,stop})
 return stop
}
export function streetIndex(list){
 const lines=new Map(stops.map(([id])=>[id,[]])),side=[],street=[]
 for(const a of list){
  if(a.pose.zone!=='street')continue
  const st=station(a.pose)
  if(st)lines.get(st[0]).push(a)
  else side.push(a)
  street.push(a)
 }
 return {lines,side,street}
}
export function stopPose(id){
 const st=stops.find(v=>v[0]===id)
 return st?roadPose(st[2],0,id==='shop'?-1:1,0):null
}
export function roadRows({lines,side,street},here,active){
 const current=station(here)?.[0]
 const head='<div class="mileHead"><div><small>从校门出发　/　约 1.8 公里</small><b>放学路上的故事</b></div>'+
  act('roadRead','沿街 '+street.length+' 篇','','','aria-pressed="'+(!active)+'"')+'</div>'
 const body=stops.map(([id,name,meters])=>{
  const count=lines.get(id).length
  return '<div class="mileRow'+(current===id?' mileHere':'')+(active===id?' mileOn':'')+'">'+
   act('roadRead','<i aria-hidden="true"></i><small>'+Math.round(meters)+' m</small><span>'+esc(name)+(current===id?' <em>附近</em>':'')+'</span><b>'+(count?count+' 篇':'—')+'</b>','mileRead',id,
    'aria-label="查看'+esc(name)+'一带的故事，共'+count+'篇" aria-pressed="'+(active===id)+'"')+
   act('roadGo',icon('heading'),'mileGo',id,'aria-label="前往'+esc(name)+'" title="前往'+esc(name)+'"')+'</div>'
 }).join('')
 return head+'<div class="mileList">'+body+'</div>'+(side.length?act('roadRead','其他街区 · '+side.length+' 篇','soft wide','other','aria-pressed="'+(active==='other')+'"'):'')+
  '<div class="mileKey">点站名读故事　·　点 '+icon('heading')+' 去现场</div>'
}
export function laneTitle(id){
 return id==='other'?'其他街区':id?stops.find(v=>v[0]===id)?.[1]+'一带':'全部沿街故事'
}
