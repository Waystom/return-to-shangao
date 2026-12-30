// A story may name an artistic sky and a lighting period. No timestamps,
// weather reports, links, attachments, positions or identities are accepted.
export const periods=['随读者','课间','夕照','晚自习']
export const skies=[
 ['live','当地',null,null],['clear','晴天',0,7],['mist','薄雾',45,3],
 ['rain','小雨',61,8],['pour','大雨',65,19],['snow','飘雪',73,5],
 ['bloom','樱花',0,9],['exam','高考',1,5]
]
export const isSky=k=>skies.some(row=>row[0]===k)
export const validMoment=o=>!!o&&Number.isInteger(o.time)&&o.time>=-1&&o.time<=2&&isSky(o.sky)
export function momentName(m){
 if(!validMoment(m))return ''
 return [m.time>=0&&periods[m.time+1],m.sky!=='live'&&skies.find(row=>row[0]===m.sky)[1]].filter(Boolean).join(' · ')
}

// A point of view has four numerical choices. The server reconstructs the
// view from this allow-list. Never store client images, arbitrary objects,
// URLs or a second location alongside the saved campus pose.
export const filmSizes=[[1920,1080],[1200,1500],[1440,1440]]
export function asLens(a){
 if(!a||!Number.isInteger(a.frame)||a.frame<0||a.frame>=filmSizes.length||
    !Number.isInteger(a.zoom)||a.zoom<70||a.zoom>300||
    !Number.isFinite(a.yaw)||Math.abs(a.yaw)>Math.PI+.00001||
    !Number.isFinite(a.pitch)||Math.abs(a.pitch)>1.46001)return null
 return {frame:a.frame,zoom:a.zoom,yaw:+a.yaw.toFixed(5),pitch:+a.pitch.toFixed(5)}
}
