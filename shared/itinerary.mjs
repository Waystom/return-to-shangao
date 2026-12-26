import {points} from './find-spots.mjs'

export const maxStops=8
export const tripCode=code=>typeof code==='string'&&/^trip[a-f0-9]{16}$/.test(code)
export const isRoute=a=>Array.isArray(a)&&a.length>=2&&a.length<=maxStops&&
 a.every(n=>Number.isSafeInteger(n)&&Object.hasOwn(points,n))&&new Set(a).size===a.length

// Never accept notes, labels, account ids, real-world coordinates or a reconnect key in a link.
export function parseRoute(hash){
 if(typeof hash!=='string'||hash.length>64)return null
 const m=/^#route=([1-9]\d{0,2}(?:\.[1-9]\d{0,2}){1,7})(?:&trip=([a-f0-9]{16}))?$/.exec(hash)
 if(!m)return null
 const stops=m[1].split('.').map(Number)
 return isRoute(stops)?{stops,code:m[2]?'trip'+m[2]:''}:null
}
export function routeHash(stops,code=''){
 if(!isRoute(stops)||code&&!tripCode(code))throw Error('invalid route')
 return '#route='+stops.join('.')+(code?'&trip='+code.slice(4):'')
}
