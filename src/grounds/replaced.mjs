// [legacy block, triangles, first, count, Blender object, optional number
// of original triangles to keep at the beginning, optional number to
// keep at the end]. Both boundaries must also be Blender polygon edges.
// The stream and its corner shadows are consumed in full. Hide the same
// old parts in Blender, with the originals kept in an archive collection.
// The navigation grids use the original footprint of the pull-up bars,
// lectern and upstairs walls before any of their visual triangles are trimmed.
export const keepFootprint=new Set([133,251,252])
export const replacements=[
 [133,9380,0,9380,'北场 · 单杠相连的砂地',0,6552],
 [251,2030,0,324,'舞台 · 侧边演讲台、话筒与毕业季屏幕'],
 [252,4346,0,4346,'运动馆 · 镶边、端墙和器材车',0,3010],
 [373,2624,0,2624,'四面钟 · 砖塔上独立的刻度、指针和三个嵌灯'],
 [386,1872,0,1872,'泮池 · 喷口'],
 [435,12612,3480,7680,'看台 · 低区铁扶手、三道横管和防护'],
 [436,8156,0,8156,'主席台 · 屋面暖色底与白色卷边'],
 [543,4828,4588,240,'运动馆 · 米白色壁挂篮板'],
 [551,7272,0,1480,'运动馆 · 白色长灯排与电源吊线'],
 [551,7272,1480,5792,'运动馆 · 端部遮光帘与墙面横梁'],
 [597,22919,3971,13616,'食堂 · 1 层吊顶、地砖和灯盘',60]
]
const perBlock=new Map()
for(const [id,size,first,n,name,retain=0,tail=0] of replacements){
 const runs=perBlock.get(id)||[]
 runs.push([first+retain,first+n-tail,size,name])
 perBlock.set(id,runs.sort((a,b)=>b[0]-a[0]))
}
export function trimOriginal(geo,id,data,skip){
 const runs=perBlock.get(id)
 if(!runs)return data
 let total=data.length/10,limit=total
 for(const [from,end,original,name] of runs){
  if(skip===keepFootprint.has(id)||data.length!==original*10||end>limit||from>=end||from<0)throw Error('原始构件已更改，需要重新对齐 '+name)
  const count=total-(end-from)
  if(!count)return null
  for(const attr of Object.values(geo.attributes)){
   const size=attr.itemSize*3,a=attr.array
   a.copyWithin(from*size,end*size)
   attr.array=a.subarray(0,count*size)
   attr.count=count*3
  }
  data.copyWithin(from*10,end*10,total*10)
  total=count;limit=from
 }
 return data.subarray(0,total*10)
}
