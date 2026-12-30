import {bands,ranking,passesBaton,raceName,ms,clamp} from '../../shared/track.mjs'
import {store} from './session.mjs'

const book=(mode,size)=>'race'+mode+'.'+(mode===400?size:1)
export function best(mode,n){
 const t=store.get(book(mode,n))
 if(!t||!Number.isFinite(t.ms)||t.ms<4000||t.ms>123000||!Array.isArray(t.marks)||t.marks.length!==mode/25||
  t.marks.some((v,i)=>!Number.isInteger(v)||v<=(t.marks[i-1]||0))||t.marks.at(-1)!==t.ms)return null
 return t
}
// Only aggregate time and splits are kept on this device. No roster or account id.
export function keep(h,me){
 const relay=h.mode===400
 const marks=relay?h.rows.flatMap(r=>r.marks):h.rows[me].marks
 const ms=marks.at(-1),prior=best(h.mode,h.rows.length)
 if(!ms||marks.length!==h.mode/25)return {}
 const faster=prior&&prior.ms>ms
 const saved=(!prior||faster)?store.set(book(h.mode,h.rows.length),{ms,marks}):false
 return {ms,prior,saved,faster,marks}
}
export function hint(h,i){
 const r=h.rows[i],count=h.rows.length
 const gone=r.finish-r.started
 const newRun=r.started===0&&r.first>=0
 const jump=r.early?'抢跑，多等了 0.71 秒':newRun&&r.first!=null?'反应 '+(r.first/1000).toFixed(2)+' 秒':''
 const rest=r.wind>.15?'回气 '+r.wind.toFixed(1)+' 秒':'未借绿带回气'
 const dip=r.stretch!=null&&r.glide>.59?'压线漂亮':r.hand!=null?'提早压线':'自然过线'
 const action=passesBaton(h,i)?['平稳交棒','加速交棒','默契交棒'][r.exchange]:dip
 const mine=count>1&&h.mode===400
 return [mine?'第 '+(i+1)+' 棒用时 '+ms(gone):jump,rest,action].filter(Boolean).join('  ·  ')
}
const ink='#173934',teal='#137664',coral='#cc492e',cream='#fff5db'
function line(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
function mark(c,t,x,y,s,color=ink,a='left',wide=false,bold=600){
 c.fillStyle=color;c.font=bold+' '+s+'px '+(wide?'monospace':'sans-serif');c.textAlign=a;c.fillText(t,x,y)
}
function track(c,x,y,R,W,L,fill){
 c.beginPath()
 c.moveTo(x-R,y-L)
 c.arc(x,y-L,R,Math.PI,2*Math.PI)
 c.arc(x,y,R,0,Math.PI)
 c.closePath()
 c.lineWidth=W;c.strokeStyle=fill;c.stroke()
}
// A souvenir finish slip, based only on the official elapsed times. The
// distance curve uses the real 25 m split times, never a fabricated pace.
export function ticket(h,i,record,stamp){
 const out=document.createElement('canvas'),c=out.getContext('2d')
 out.width=1080;out.height=1340
 const relay=h.mode===400,all=h.rows.length,many=all>1
 const times=record.marks,score=record.ms
 line(c,0,0,1080,1340,'#faf1d8')
 c.save()
 c.rect(0,0,1080,476);c.clip()
 line(c,0,0,1080,476,ink)
 c.translate(732,245);c.rotate(.507)
 track(c,0,0,361,247,408,coral)
 for(let k=0;k<=8;k++)track(c,0,0,237+31*k,3,408,'#f6b684')
 c.restore()
 mark(c,'放 学 别 走     /     田 径 场',68,85,33,'#9de7bf')
 mark(c,relay?(many?'一起跑完这一圈':'跑完这一圈'):'一百米，冲过去。',64,184,69,cream)
 mark(c,(score/1000).toFixed(3),57,366,148,'#fffefa','left',true,760)
 mark(c,'秒',63+c.measureText((score/1000).toFixed(3)).width,362,52,cream)
 const win=1+ranking(h).filter(a=>a.finish<h.rows[i].finish).length
 const sub=relay?(many?all+' 人接力　·　第 '+(i+1)+' 棒':'单人练习　·　400 米'):many?'第 '+(i+1)+' 道　·　第 '+win+' 名':'单人练习　·　100 米'
 mark(c,sub,71,438,31,cream)
 const x=70,w=940
 const group=relay?(many?all:4):4
 mark(c,relay&&many?'接棒用时':'分段用时',x,556,36,ink)
 mark(c,stamp.toLocaleDateString('zh-CN'),1008,555,31,teal,'right',true)
 const bestTime=record.prior?.ms
 const delta=bestTime?(score-bestTime)/1000:null
 const pb=delta==null?'第一次跑完':delta<0?'比上次最好快 '+(-delta).toFixed(3)+' 秒':delta===0?'追平本机最好':'距本机最好 '+delta.toFixed(3)+' 秒'
 for(let k=0;k<group;k++){
  const row=h.rows[k],isMe=relay&&many&&i===k
  const t=relay&&many?row.finish-row.started:relay?times[k*4+3]-(times[k*4-1]||0):times[k]-(times[k-1]||0)
  const delta=relay&&many?'第 '+(k+1)+' 棒  '+row.length+' 米':((k+1)*h.mode/4)+' 米'
  const left=x+w/group*k
  line(c,left,595,w/group-9,143,isMe?teal:'#e6e3cb')
  mark(c,delta,left+18,641,24,isMe?'white':teal)
  mark(c,(t/1000).toFixed(3),left+15,704,43,isMe?cream:ink,'left',true)
 }
 mark(c,'每 25 米的平均速度',x,826,34)
 mark(c,'米 / 秒',1010,825,28,teal,'right')
 const rates=times.map((t,j)=>25000/(t-(times[j-1]||0)))
 const mx=Math.max(10,...rates)
 const width=w/times.length
 for(let k=0;k<rates.length;k++){
  const x0=x+width*(k+.5)
  const hh=Math.round(clamp(rates[k]/mx)*143)
  const a=relay?h.rows.findIndex(r=>k*25>=r.from&&k*25<r.from+r.length):i
  const color=relay&&many?bands[a]:k===rates.indexOf(Math.max(...rates))?coral:teal
  line(c,x0-width*.408,1044-hh,width*.816,hh,color)
  mark(c,rates[k].toFixed(times.length<=4?2:1),x0,1030-hh,times.length<=4?34:21,ink,'center',true)
  if(!relay||k%4===3)mark(c,(k+1)*25+'m',x0,1084,relay?22:28,ink,'center',true)
 }
 mark(c,pb,x,1164,33,coral)
 mark(c,hint(h,i),x,1219,28)
 line(c,x,1253,w,2,ink)
 mark(c,'重返善高　/　'+raceName(h.mode)+'　·　游戏纪念',x,1306,26)
 mark(c,'J S G Z    /    1 2 5',x+w,1306,24,teal,'right',true)
 return out
}
