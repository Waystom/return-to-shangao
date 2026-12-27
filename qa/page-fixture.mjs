import {randomUUID} from 'node:crypto'
import {Store} from '../server/store.mjs'
import {pageHash} from '../shared/pages.mjs'
import {spawn} from '../server/validate.mjs'

export const pieces=[
 ['校门广场',.394,-99.091,.018,.154,'进校的那天','第一次路过这里，我把伸缩门旁那棵树记成了路标。','clear'],
 ['泮池边',.118,-52.666,-.003,.149,'下课的雨','有一回没带伞，我们躲进连廊。地上倒映着钟楼的灯，一晃，就到了该告别的时候。','rain'],
 ['食堂前球场',-77,139,.35,.074,'三分线外','风有些大，我把外套搭在栏杆上，准备好第三次出手。','clear'],
 ['食堂东面',-32.15,176.32,-1.19,.217,'抢到最后一个馒头','那一格窗口的灯还亮着。','mist'],
 ['智慧路',-113.33,24,-.05,.03,'从教室跑到河边','原来这条路，从头到尾没有我们想的那么远。','clear'],
 ['蒙子桥东',-116.837,65.421,-1.559,-.021,'桥上起风','过了桥又停下来等人。河面上有两只鸟飞过去，一只落在桥栏上。','snow'],
 ['体艺馆门口',-143.532,191.12,-1.233,.249,'排练结束后','一直练到天黑了。','pour'],
 ['田径场',-10.135,77.087,-.255,.075,'终点见','接力赛的最后一棒，我还记得那阵欢呼。','clear']
]
export function seedWalk(path,n=0){
 const db=new Store(path),owner=randomUUID(),name='向晚',ids=[]
 try{
  db.register({id:owner,name,alias:name,salt:Buffer.alloc(16),verifier:Buffer.alloc(32),look:{}})
  const now=Date.now()
  const add=(i,[place,x,y,yaw,pitch,title,text,sky],visibility='public')=>{
   const pose={...spawn(),x,y,yaw,pitch,place,moment:{time:i%3,sky,seated:false}}
   if(i===1)pose.moment.lens={frame:0,zoom:90,yaw,pitch}
   const id=randomUUID()
   db.addStory({id,owner,pose,at:now-10000*i,title,text,visibility})
   return id
  }
  for(const [i,a] of pieces.entries())ids.push(add(i,a))
  const hidden=add(8,pieces[5],'private')
  for(let i=0;i<n;i++)add(9+i,[...pieces[1].slice(0,5),'沿路 '+i,'另一篇','mist'])
  return {ids,hidden,hash:pageHash(ids),owner}
 }finally{db.close()}
}
