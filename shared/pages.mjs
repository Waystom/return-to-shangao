// A shareable walk is a short ordered list of existing public story ids.
// It contains no user names, titles, new text, poses or private capability.
export const minPages=2,maxPages=8
export const pageId=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)&&id.length===36
export function pageOrder(ids){
 return Array.isArray(ids)&&ids.length>=minPages&&ids.length<=maxPages&&ids.every(pageId)&&new Set(ids).size===ids.length
}
export function parsePages(hash){
 if(typeof hash!=='string'||!hash.startsWith('#pages=')||hash.length>310)return null
 const ids=hash.slice(7).split('.')
 return pageOrder(ids)?ids:null
}
export function pageHash(ids){
 if(!pageOrder(ids))throw Error('Invalid collection')
 return '#pages='+ids.join('.')
}
