// A story may name an artistic sky and a lighting period. No timestamps,
// weather reports, links, attachments, positions or identities are accepted.
export const periods=['随读者','课间','夕照','晚自习']
export const skies=[
 ['live','当地',null,null],['clear','晴天',0,7],['mist','薄雾',45,3],
 ['rain','小雨',61,8],['pour','大雨',65,19],['snow','飘雪',73,5]
]
export const isSky=k=>skies.some(row=>row[0]===k)
export const validMoment=o=>!!o&&Number.isInteger(o.time)&&o.time>=-1&&o.time<=2&&isSky(o.sky)
export function momentName(m){
 if(!validMoment(m))return ''
 return [m.time>=0&&periods[m.time+1],m.sky!=='live'&&skies.find(row=>row[0]===m.sky)[1]].filter(Boolean).join(' · ')
}
