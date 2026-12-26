// Each point is the camera in the Blender export (east, north), in metres.
// The 5 bands cover different parts of the campus. No identifying players.
import {listenDeck} from './listen.mjs'
import {points} from './find-spots.mjs'
export const chart={left:-238,top:330,width:348,height:460}
export const clues=[
 [[1,'从人民大道回学校，第一眼看到的地方。'],[2,'往钟楼走，水面上也有一座塔。'],[75,'回校时，我会经过校名牌。'],[63,'泮池边，站在行政楼的东南一侧。'],[101,'站在广场西边，看蒙子像。'],[90,'走到行政楼正中的门前。'],[31,'这里能看见校史馆朝向路侧的牌子。'],[102,'从行政楼向操场走，会路过这座小园子。']],
 [[15,'它在食堂和综合实践楼中间。'],[14,'在看台以南，靠跑道转弯的地方。'],[36,'我站在草坪，朝西看主席台。'],[11,'站在食堂东面这条路上。'],[27,'已经进了食堂，往西看。'],[59,'餐厅西边，临河的那头。'],[37,'从操场往西北走，快到宿舍了。'],[16,'在操场西北边，从寝室里看。'],[38,'门楼东边，站在宿舍楼的阳台上。'],[39,'两侧都是宿舍，我在中间。']],
 [[29,'靠近桥的那栋教学楼南面。'],[77,'三号楼东侧，连廊和走廊交会的地方。'],[30,'三号楼，靠近河边的教室外面。'],[83,'走到三号楼临河的尽头。'],[69,'从三号楼普通教室的最后一排看过去。'],[68,'在一号、二号教学楼之间。'],[76,'连着四栋楼的长廊，南边是实验楼。'],[4,'我站在一号楼东边的校史馆。'],[97,'在校史馆一楼，离路边不远。'],[51,'抬头找天文台，我在塔里。'],[79,'一号楼，长廊往河边走的第一个房间。'],[61,'在离校门最近的实验楼。'],[55,'实验楼，临河那一头的楼梯。']],
 [[74,'我站在蒙子桥以南、河的东岸。'],[60,'刚走出三号楼，过桥前先坐一坐。'],[109,'我已经过了桥，回头看。'],[13,'隔河看食堂，在体艺馆入口附近。'],[24,'从体艺馆的座席看向舞台。'],[26,'音乐教室在体艺馆里，靠近东边。'],[25,'在河西的体艺馆楼上。'],[111,'在河西，从校门往西北看，有一座圆形的馆。']],
 [[8,'连接三号楼和综合实践楼的二层连廊。'],[88,'综合实践楼的东侧门厅。'],[33,'在综合实践楼二楼机房。'],[85,'在球场南侧的大楼里听课。'],[53,'在综合实践楼东侧的平台上。'],[46,'走进校门往右看，图书馆的门前。'],[47,'在图书馆里，抬头是满架的书。'],[71,'到图书馆东侧去找期刊。'],[49,'多功能楼和图书馆之间。'],[95,'从行政楼往东走，进了小花园。'],[94,'图书馆北边，水庭里的小木桥。']]
]
export const jerseys=['松绿','砖红','湖蓝','乌梅','橘黄','青瓷','石墨','蔷薇']
export const inks=['#086451','#af412c','#1f659a','#765182','#ac590c','#0e7776','#4a5358','#a13664']
export const isRoom=code=>typeof code==='string'&&/^(?:snd)?[a-f0-9]{16}$/.test(code)
export const limit=5
export function dailyCode(at=Date.now()){return new Date(at+28800000).toISOString().slice(0,10).replaceAll('-','')}
export function findDeck(code){
 // A casual, repeatable draw. Never use the draw to grant items or privileges.
 let state=2166136261
 for(const c of code)state=Math.imul(state^c.charCodeAt(0),16777619)
 const roll=n=>{
  state=(state+0x6d2b79f5)|0
  let a=Math.imul(state^state>>>15,1|state)
  a=(a+Math.imul(a^a>>>7,61|a))^a
  return ((a^a>>>14)>>>0)%n
 }
 if(String(code).startsWith('snd'))return listenDeck(roll,limit)
 const list=clues.map(group=>group[roll(group.length)])
 for(let i=4;i>1;i--){const j=1+roll(i);[list[i],list[j]]=[list[j],list[i]]}
 return list.map(([spot,hint])=>({spot,hint,point:points[spot]}))
}
export function evaluatePin(card,x,y,hint=false){
 const [east,north]=card.point,d=Math.hypot(x-east,y-north)
 const points=Math.max(0,100-Math.round(100*(1-Math.exp(-Math.max(0,d-10)/55))))
 return {x,y,hint,metres:Math.round(d),points:hint?Math.round(points*.8):points}
}
export const sumPoints=rows=>rows.reduce((a,r)=>a+r.points,0)
export const inChart=(x,y)=>Number.isFinite(x)&&x>=chart.left&&x<=chart.left+chart.width&&Number.isFinite(y)&&y<=chart.top&&y>=chart.top-chart.height
