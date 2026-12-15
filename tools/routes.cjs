const fs=require("fs"),zlib=require("zlib")
const buf=zlib.gunzipSync(fs.readFileSync("docs/assets/world.bin"))
const src=fs.readFileSync("src/main.js","utf8")
let suite=`const {sin,cos,abs,hypot}=Math
`+src.slice(src.indexOf("const locs="),src.indexOf("const lights="))+`
let bytes=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);
`+src.slice(src.indexOf(' let len=new Uint32Array'),src.indexOf('  let geo=new T.BufferGeometry')).replace('if(plant&&m[3]===8)','if(false)')+`
 }
 for(const [name,rows] of Object.entries(meta.plants))for(let m of rows){
  let x=m[3],y=m[7]
  if(!/黄杨|女贞|红叶/.test(name)){line(x-.16,y,x+.16,y);line(x,y-.16,x,y+.16)}
 }
let issues=0,passed=0;
function start(x,y,u=0){px=x;py=y;up=u;flight=-1;if(!can(x,y)){issues++;console.log("blocked spawn",x,y,u)}}
function go(x,y,u=up,name=''){
 const before=[px,py,up].map(k=>+k.toFixed(2))
 move(x-px,y-py)
 if(hypot(x-px,y-py,u-up)>.01){
  console.log("stuck",name,before,"to",x,y,u,"at",[px,py,up].map(k=>+k.toFixed(2)));issues++
  start(x,y,u)
 }else passed++
}
for(let [s,x,y,a,b,u] of locs){start(x,y,u);if(!can(x,y))console.log("stop",s)}
for(let u=0;u<5;u++){
 start(-48.52,-68.1,u)
 for(let y of [-68.1,-31.12,10.05,49.26]){
 go(-48.52,y);go(-106,y);go(-48.52,y)
 }
 go(-49,60)
 if(u===1){
 go(-49,91.63);go(-82,91.63);go(-82,101)
 go(-82,91.63);go(-49,91.63);go(-49,60)
 }else if(u>0){move(0,8);if(py>62.55){console.log("leak",up);issues++}}
 if(!u||u==1){
 start(-80,-68.1,u);go(-80,-60)
 start(-71.85,49.25,u);go(-71.85,51.48)
 start(-78.67,49.25,u);go(-78.67,52.14)
 }
}
start(-48.6,25.5)
for(let i=0;i<4;i++){
 let x=i%2===0?-55.77:-53.01
 go(x,py);go(x,i%2===0?36.44:25.5,i+1,"up");go(-48.6,py)
}
for(let i=3;i>=0;i--){
 let x=i%2===0?-55.77:-53.01
 go(x,py);go(x,i%2===0?25.5:36.44,i,"down");go(-48.6,py)
}
start(-71.85,51.48);go(-71.85,49.26);go(-113.45,49.26);go(-113.45,65.7);go(-150.6,65.7);go(-150.6,112);go(-150.6,196);go(-163.2,196);go(-163.2,203.18);go(-163.2,214);go(-163.2,196);go(-182,196);go(-158.43,196);go(-158.43,172);go(-161.4,172);go(-161.4,190.6,1);go(-191,190.6);go(-191,196);go(-191,190.6);go(-161.4,190.6);go(-161.4,172,0)
start(-35.5,173.06);go(-52.5,173.06);go(-52.5,199.625);go(-68,199.625,1);go(-68,185);go(-68,199.625);go(-52.5,199.625,0)
start(0,-97);go(0,-74);go(-35.5,-74);go(-35.5,166);go(-78,166);go(-78,185);go(-52.5,185);go(-52.5,182.92);go(-45,182.92)
start(-35.5,-68.1);go(-80,-68.1)
start(-35.5,49.26);go(-71.85,49.26)
start(-35.5,236.2);go(-78,236.2);go(-78,251.24);go(-74.34,251.24);go(-74.34,250.04);go(-71.52,250.04);go(-71.52,248.6)
start(-81.6,34.18);go(-61.31,34.18);go(-88.58,34.18);go(-88.58,49.26);go(-113.45,49.26);go(-113.45,65.7);go(-150.6,65.7)
start(-82,91.63,1);go(-82,99.45);go(-82,106.46)
start(-95.45,49.05,1);go(-55,49.05)
start(-30.3,-30.73);go(-48.52,-30.73);go(-48.52,-24.43);go(-63.3,-24.43);go(-67.2,-24.43)
for(let y of [-57.1,-20.1,20.9,62.44]){
 let a=0,b=0
 for(let x=-108.3;x<=(y>60?-45.45:-51.48);x+=.10){b++;if(can(x,y,0)){issues++;a++}}
 console.log('North',y,'tested',b,'open',a)
}

start(-163.2,196);go(-176.4,196);go(-200.14,196);go(-206,196);go(-200.14,196);go(-200.14,190.2);go(-201.13,190.2)
console.log({passed,issues});if(issues)process.exitCode=1
`
import("../src/campus-evidence.mjs").then(({standColors,obsoleteDormBedding})=>eval(suite)).catch(error=>{console.error(error);process.exitCode=1})
