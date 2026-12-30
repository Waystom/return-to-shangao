import {options,parseLook} from './student-look.mjs'
import {store} from './session.mjs'
export const uniforms=[
 ['斜拼外套','白底藏青 · 初夏',{uniform:4,trim:0,shoes:0,bag:0,mark:0}],
 ['竖拼外套','浅蓝藏青 · 课间',{uniform:5,trim:0,shoes:1,bag:0,mark:0}],
 ['操场一圈','短袖 · 白色球鞋',{uniform:1,trim:1,shoes:0,bag:0,mark:2}],
 ['放学路上','连帽 · 浅色书包',{uniform:2,trim:5,shoes:4,bag:3,mark:1}]
]
const colors=['#315aa3','#253757','#2b655c','#923143','#54565f','#715688']
export const pickName=(l,k)=>options.find(o=>o.key===k).choices[l[k]]
export function same(a,b){
 return !!a&&!!b&&options.every(o=>a[o.key]===b[o.key])
}
const onlyStyle=['hair','tint','glasses','bag','uniform','shoes','trim','mark']
export function shuffle(look){
 return parseLook({...look,...Object.fromEntries(options.filter(o=>onlyStyle.includes(o.key)).map(o=>[o.key,Math.floor(Math.random()*o.choices.length)]))})
}
// Presets are purely local and contain only small, validated appearance
// indices. Data from registered players is kept separate from guest slots.
export function closet(scope){
 const key='outfits.'+scope
 function current(){
  const saved=store.get(key)
  return Array.from({length:3},(_,i)=>{
   const v=Array.isArray(saved)?saved[i]:null
   return v&&options.every(o=>Number.isInteger(v[o.key])&&v[o.key]>=0&&v[o.key]<o.choices.length)?parseLook(v):null
  })
 }
 function save(i,look){
  if(!Number.isInteger(i)||i<0||i>2)return false
  const slots=current()
  slots[i]=look?parseLook(look):null
  return store.set(key,slots)
 }
 return {save,current}
}
export function picker(look,field,index){
 const active=index===look[field.key],k=field.key,label=field.choices[index]
 const chip=k==='trim'?'<i aria-hidden="true" style="--swatch:'+colors[index]+'"></i>':''
 return '<button type="button" data-field="'+k+'" data-choice="'+index+'" aria-pressed="'+active+'">'+chip+label+'</button>'
}
export function shelf(look,cabinet,confirm){
 const btn=(k,n,t,aria,dis=false)=>'<button type="button" data-kit="'+k+'" data-slot="'+n+'" aria-label="'+aria+'"'+(dis?' disabled':'')+'>'+t+'</button>'
 const item=(id,l,i)=>'<div class="kitLine"><span class="kitPin" style="--swatch:'+(l?colors[l.trim]:'#7d8d89')+'">'+(i+1)+'</span>'+id+'</div>'
 const kits=uniforms.map(([name,info,k],i)=>{
  const yes=Object.keys(k).every(key=>k[key]===look[key])
  return '<button type="button" data-kit="school" data-slot="'+i+'" aria-pressed="'+yes+'"><b>'+name+'</b><span>'+info+'</span></button>'
 }).join('')
 const local=cabinet.current().map((l,i)=>{
  if(confirm?.i===i){
   const text=confirm.action==='forget'?'移除这套搭配？':'替换成当前形象？'
   return item('<b>'+text+'</b>'+btn('no',i,'取消','取消')+btn('yes',i,'确定','确定'),l,i)
  }
  const here=same(l,look)
  const info=l?pickName(l,'hair')+' · '+pickName(l,'uniform'):'空位'
  const title='第 '+(i+1)+' 套'
  return item((l?btn('use',i,'<b>'+info+'</b><small>'+(here?'试穿中':pickName(l,'trim')+'　·　试穿')+'</small>','试穿'+title,here):'<b>'+info+'</b>')+
   (here?'':btn('keep',i,l?'替换':'存入','存入'+title))+(l?btn('forget',i,'移除','移除'+title):''),l,i)
 }).join('')
 return '<section class="readyKits"><b>换身校服</b><div class="schoolKits">'+kits+'</div><b>我的搭配</b>'+local+'<p>搭配包含脸型与发型，只存在这个浏览器里。试穿后点下方按钮才会用到游戏里。</p></section>'
}
