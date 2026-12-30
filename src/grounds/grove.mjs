// Existing tree pits along Mengzi Road. A pair of 2025 views shows
// foliage above the back rail. The planted species and the actual height
// are estimates. The central row keeps clear of the rear gutter.
// Trim the inside edge of the broad camphor crowns. Their June foliage
// still shades the paving while leaving the rows by the pool readable.
export const wingTrees=[
 ['香樟',-12.239,-7.813,.169,-.084,.534,.314,.912],
 ['香樟',12.418,-7.683,.161,.093,.598,.342,.934],
 ['香樟',-19.391,-6.754,.12,-.046,.603,.325,.822],
 ['香樟',19.296,-6.639,.12,.061,.59,.34,.861]
]
export function addWingTrees(name,list,T){
 for(const [plant,x,y,z,a,sx,sy,sz] of wingTrees)if(name===plant){
  const m=new T.Matrix4().makeRotationY(a)
  m.scale(new T.Vector3(sx,sz,sy))
  m.setPosition(x,z,-y)
  list.push(m)
 }
}
export const groveRules=[
 ['香樟',-17,-16,-40,-16,.803,.891],
 ['香樟',16,17,-40,-16,.794,.907],
 ['香樟',-16.35,-16.1,-47,-46,.874,.963],
 ['香樟',16.1,16.35,-47,-46,.882,.949],
 // River-side pruning. Keep the tree pits at the surveyed coordinates
 // and allow a line of sight from the landing at the end of No. 3.
 ['背景林 · 细叶',-119.8,-119,-31,-30,.693,.776],
 ['背景林 · 大叶',-120,-119,-40,-38,.703,.845],
 ['背景林 · 大叶',-119,-118,2,4,.719,.612],
 ['背景林 · 大叶',-118,-117.5,10.2,11.3,.751,.84],
 ['背景林 · 细叶',-110,-109,-25,-24,.788,.97],
 ['背景林 · 细叶',-110,-109,16,17,.787,.92],
 ['背景林 · 细叶',-118.9,-118,45,45.68,.644,.88],
 ['背景林 · 细叶',-118.9,-118,49.6,50.21,.471,.562],
 ['背景林 · 大叶',-110,-109,54,55,.759,.967],
 ['银杏',-32,-31,87.8,129.96,1.107,1.485],
 ['银杏',-32,-31,129.96,158.9,.905,1.408],
 ['银杏',-32,-31,158.9,205.46,1.16,1.52],
 ['银杏',-43,-42,137,154.5,1.367,1.592]
]
export function fitTrees(name,rows){
 for(const [tree,x,X,y,Y,b,h] of groveRules){
  if(!name.includes(tree))continue
  for(const m of rows){
   const a=m.elements,u=a[12],v=-a[14]
   if(u<x||u>=X||v<y||v>=Y)continue
   // Same world matrix convention as the matching Blender export.
   for(let i=0;i<3;i++){a[i]*=b;a[4+i]*=h;a[8+i]*=b}
  }
 }
}
