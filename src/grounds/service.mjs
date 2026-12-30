import {pi,seed} from './form.mjs'
import {label} from './lettering.mjs'
import {rect,cookPan,plated} from './lunchware.mjs'
import {menuNames,choices,order} from '../../shared/lunch.mjs'

const market='食堂 · 打饭与回收'
// Existing dark green transoms start two metres above finished floor.
// The uncovered pans sit on the clear front strip between pot and scanner.
const menu=[
 ['bun','onigiri'],['pork','egg'],['tomato','corn'],['cutlet','roll'],
 ['stew','greens'],['noodle','broccoli'],['soup','soy']
]
const names=id=>id==='soy'?'牛奶 豆奶':menuNames[id]
const servingBay=i=>-13.72+i*3.92
function both(p,x=0,y=0,z=0,a=0){
 for(const h of [.696,5.996])p.put(-49-y,185+x,h+z,pi*.5+a)
 return p
}
function pans(c){
 const unit=c.part(market,'窗口 · 加热台、吊灯和木柄勺',{range:43,low:31,shadow:false,
  note:'窗口编号、菜品及设备为体验设计。没有将游戏菜单当作历史食谱。'})
 const bowl=c.part(market,'窗口 · 不锈钢保温盘和插卡框',{range:21,low:15,shadow:false})
 const printed=both(c.part(market,'窗口 · 可换菜牌',{range:14,low:8,shadow:false}))
 unit.box(0,0,0,1.179,.474,.115,'steel')
 unit.box(0,-.217,.008,1.19,.044,.023,'rubber')
 unit.box(0,0,.103,1.189,.48,.026,'tin')
 unit.box(0,-.239,.101,1.186,.009,.015,'inox')
 unit.box(0,-.243,.018,.024,.008,.069,'rubber')
 unit.box(0,-.247,.041,.014,.01,.023,'warm')
 for(const s of [-1,1]){
  unit.post(s*.563,.214,.116,.691,.017,'steel',8)
  unit.post(s*.564,.214,.103,.056,.032,'rim',8)
  unit.box(s*.572,-.012,.736,.022,.383,.083,'jade')
  unit.beam([s*.566,.221,.546],[s*.566,-.025,.752],.025,.022,'rim')
  unit.box(s*.266,-.035,.717,.497,.184,.016,'warm')
 }
 unit.box(0,.023,.756,1.172,.411,.067,'milk')
 unit.box(0,.023,.823,1.18,.41,.012,'jade')
 unit.box(0,-.181,.75,1.126,.022,.017,'steel')
 unit.box(0,.028,.733,1.113,.322,.029,'gold')

 const outline=(w,d,r,z)=>rect(0,0,w,d,r).map(([u,v])=>[u,v,z])
 const rim=[outline(.529,.413,.046,.129),outline(.537,.419,.047,.141),
  outline(.528,.415,.044,.147),outline(.487,.38,.032,.147),outline(.459,.35,.031,.132)]
 bowl.loft(rim,'inox',false)
 bowl.soft(0,0,.128,.474,.359,.004,.035,'depression')
 bowl.soft(0,-.257,.009,.422,.022,.116,.009,'milk')
 bowl.box(0,-.269,.017,.405,.007,.099,'jade')
 for(const side of [-1,1])bowl.box(side*.19,-.273,.022,.004,.002,.087,'gold')
 for(let i=0;i<7;i++){
  const u=servingBay(i)
  both(unit,u+.639,50.704,1.147)
  for(let v=0;v<2;v++){
   const id=menu[i][v],x=u+(v?.928:.35)
   both(bowl,x,50.704,1.147)
   const name=names(id)
   const food=c.part(market,'出品 · '+name,{range:9,low:5.9,shadow:false})
   both(cookPan(food,id),x,50.704,1.279)
   label(printed,name,[x,50.428,1.213],Math.min(.066,.349/(name.length*1.075)))
  }
 }
 const spatula=c.part(market,'窗口 · 汤勺和勺钩',{range:14,shadow:false})
 spatula.lathe(0,0,0,[[0,.025],[.018,.047],[.025,.047],[.025,.039],[.021,.027]],'inox',10,true,1.2,.88)
 spatula.pipe([.031,.014,.014],[.128,.083,.291],.008,'inox',7)
 spatula.pipe([.11,.072,.24],[.153,.097,.362],.016,'timber',8,.011)
 spatula.pipe([.153,.097,.36],[.165,.102,.38],.011,'steel',6)
 for(const i of [1,2,4,6])both(spatula,servingBay(i)+.453,50.77,1.328,.177*i)
}


function cutlery(c){
 const rng=seed(363)
 const p=c.part(market,'取用架 · 双槽、竹筷和勺筒',{range:23,low:16,shadow:false})
 p.soft(0,0,0,.42,.284,.037,.026,'jade')
 for(const s of [-1,1]){
  p.soft(s*.099,.005,.034,.188,.197,.165,.021,'tin')
  p.soft(s*.099,.005,.198,.189,.198,.014,.021,'inox')
  p.soft(s*.099,.005,.211,.153,.168,.003,.018,'iron')
  for(let j=0;j<6;j++)p.box(s*.099,-.096,.053+.022*j,.131,.006,.009,'depression')
  for(let i=0;i<25;i++){
   const x=s*.099+(i%5-2)*.026,y=(Math.floor(i/5)-2)*.025
   const X=x+rng(-.025,.024),Y=y+rng(-.016,.024)
   const Z=rng(.278,.382)
   if(s<0)p.pipe([x,y,.209],[X,Y,Z],.006,i%4?'timber':'wood',5,.005)
   else p.beam([x,y,.209],[X,Y,Z],.008,.018,'inox')
  }
 }
 const plate=c.part(market,'餐具架 · 自取字牌',{range:15,shadow:false})
 plate.box(0,.123,.023,.39,.018,.503,'jade')
 plate.box(0,.113,.402,.373,.011,.113,'milk')
 label(plate,'筷子 汤勺',[0,.104,.459],.061,'jade')
 for(const i of [1,3,5,6]){
  const x=servingBay(i)-1.482
  both(p,x,50.651,1.147)
  both(plate,x,50.651,1.147)
 }
 // 8th bay: a distinct return chute with two rails and a bussing shelf.
 const back=both(c.part(market,'回收 · 传送口、不锈钢靠杆和餐具提示',{range:38,shadow:false}),servingBay(7),50.709,1.147)
 back.soft(0,0,0,2.58,.535,.074,.067,'inox')
 back.soft(0,0,.074,2.44,.431,.004,.061,'iron')
 for(let i=-12;i<=12;i++){
  const x=i*.094
  back.pipe([x,-.199,.093],[x,.197,.093],.042,'steel',9)
 }
 for(const s of [-1,1]){
  back.post(s*1.399,0,0,.831,.027,'inox',9)
  back.post(s*1.399,0,0,.074,.058,'tin',10)
  back.box(s*1.291,.003,.078,.046,.462,.163,'rim')
 }
 back.box(0,0,.536,2.791,.073,.287,'jade')
 back.box(0,-.036,.546,2.719,.018,.013,'gold')
 label(back,'餐具回收',[0,-.039,.674],.161)
 back.pipe([-1.4,0,.818],[1.4,0,.818],.024,'steel',9)
 // A linked sample at the rear kitchen pass, away from the usable tables.
 for(let i=0;i<6;i++){
  const demo=c.part(market,'样餐 · '+menuNames[menu[i][0]],{range:6.8,low:4.9,shadow:false})
  plated(demo,order(...choices[i]),true)
  both(demo,servingBay(i)-.388,51.337,1.148,-.096)
 }
}
export function foodLine(c){
 pans(c)
 cutlery(c)
}
