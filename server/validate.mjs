export class RequestError extends Error {}
export function requireThat(condition,message='提交的内容不符合要求') {
  if (!condition) throw new RequestError(message)
}
export function isObject(value){
  return value!==null && typeof value==='object' && !Array.isArray(value)
}

const printable = s => !/[\p{Cc}\p{Cs}\p{Bidi_Control}\u200B\u2060\uFEFF]/u.test(s)
const hasInk = s => /[^\s\p{Cf}\p{M}]/u.test(s)
const length = s => Array.from(s).length
export function text(input,max,label,multiline=false) {
  requireThat(typeof input==='string',label+'不能为空')
  const value = input.trim().replace(/\r\n?/g,'\n')
  requireThat(hasInk(value) && length(value)<=max && printable(multiline ? value.replaceAll('\n','') : value),
    label+'请填写 1 至 '+max+' 个可见字符')
  return value
}
export function name(input) {
  const value=text(input,16,'昵称').normalize('NFC')
  requireThat(!/[\p{Cf}\p{Zl}\p{Zp}]/u.test(value),'昵称含有不可见字符')
  const key=value.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim()
  requireThat(!/^访客[·\-\s]*[a-f0-9]{6,}$/i.test(key),'请换个昵称，当前昵称保留给访客使用')
  return {value,key}
}
export function password(input) {
  requireThat(typeof input==='string' && length(input)>=8 && length(input)<=96 &&
    input.trim()!=='' && !/[\p{Cs}]/u.test(input),'密码长度为 8 至 96 个字符')
  return input
}
export function appearance(input={}) {
  requireThat(isObject(input),'请检查形象设置')
  const entries=Object.entries(input)
  requireThat(entries.length<=16 && entries.every(([k,v])=>/^[a-z]{1,16}$/.test(k) &&
    k!=='constructor' && k!=='prototype' && Number.isInteger(v) && v>=0 && v<=23),'形象设置超出可选范围')
  return Object.fromEntries(entries)
}
export function identifier(input) {
  requireThat(typeof input==='string' && /^[\w:-]{1,64}$/.test(input),'找不到这个目标')
  return input
}
export function requireFlag(value) {
  requireThat(typeof value==='boolean','操作状态无效')
  return value
}
export function spawn(){
  return {x:.3,y:-97,z:.07,yaw:0,pitch:.12,u:0,zone:'campus',action:'idle',place:'校门 · 人民大道'}
}
const actions = new Set(['idle','walk','run','jump','crouch','wave','sit'])
const between = (x,min,max) => Number.isFinite(x) && min<=x && x<=max
// V119 has legitimate wayfinding teleports and fractional floors on stairs.
// Interaction distances are evaluated from the last accepted pose, never an action payload.
export function location(input) {
  requireThat(isObject(input),'位置无效')
  const {x,y,z,yaw,pitch,u,zone,action,place=''}=input
  const xy = zone==='campus' ? between(x,-300,160) && between(y,-190,350) :
    zone==='street' && between(x,-1100,650) && between(y,-450,2100)
  requireThat(xy && between(z,-12,70) && between(u,0,10) && between(yaw,-1e5,1e5) &&
    between(pitch,-Math.PI,Math.PI) && actions.has(action),'位置超出了漫游范围')
  requireThat(typeof place==='string' && length(place)<=48 && printable(place),'请检查地点名称')
  return {x,y,z,yaw,pitch,u,zone,action,place}
}
export function near(a,b,r) {
  return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=r
}
export function safePose(p) {
  return {...p,action:'idle'}
}
export const chinaDay = (at=Date.now()) => Math.floor((at+28800000)/86400000)
