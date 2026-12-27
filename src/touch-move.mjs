// Convert a displacement into a bounded analog stick. Ignore tiny tremors
// near the centre. Sprint selection is handled independently of direction.
export function walkingStick(dx,dy,radius,dead=.14){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||!(radius>0))return [0,0];
 const length=Math.hypot(dx,dy),p=Math.min(1,length/radius);
 if(p<=dead)return [0,0];
 const k=(p-dead)/((1-dead)*length);
 return [dx*k,-dy*k];
}

// Start only after a deliberate outward drag. Leave enough overlap that a
// finger resting just beyond the rim cannot flip between walk and sprint.
export function outsideRun(dx,dy,width,running){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(width)||width<1)return false
 return Math.hypot(dx,dy)>width*(running ? .5 : .69)
}
const options={
 turn:['慢','标准','快'],vertical:['向上抬头','向上低头'],
 step:['跟随系统','有起伏','平稳'],run:['圈外奔跑','只走路']
}
const defaults={turn:1,vertical:0,step:0,run:0}
export function movementControls(store,reduce){
 const key='walkControls'
 const value={...defaults}
 const saved=store.get(key)
 for(const [k,choices] of Object.entries(options)){
  const i=saved?.[k]
  if(Number.isInteger(i)&&i>=0&&i<choices.length)value[k]=i
 }
 return {
  get turn(){return [.64,1,1.55][value.turn]},
  get vertical(){return value.vertical?-1:1},
  get bob(){return value.step===0?!reduce.matches:value.step===1},
  get run(){return value.run===0},
  labels(k){return options[k]},
  selected(k){return value[k]},
  set(choice){
   if(choice==='default')Object.assign(value,defaults)
   else{
    const match=/^(turn|vertical|step|run)\.([012])$/.exec(choice)
    if(!match||!options[match[1]][+match[2]])return false
    value[match[1]]=+match[2]
   }
   return store.set(key,{...value})
  }
 }
}
