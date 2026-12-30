const geometry=require('./block-input.cjs')
const fs=require("fs"),zlib=require("zlib")
const buf=zlib.gunzipSync(fs.readFileSync("docs/assets/world.bin"))
const src=fs.readFileSync("src/main.js","utf8")
let suite=`const pi=Math.PI;const clamp=(x,a,b)=>Math.min(b,Math.max(x,a));const {sin,cos,abs,hypot}=Math
`+src.slice(src.indexOf("const locs="),src.indexOf("const lights="))+`
let bytes=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);
`+geometry(src).replace('if(plant&&m[3]===8)','if(false)')+`
 }
 fixedFurniture(meta)
 for(const edge of barriers)line(...edge)
 for(const [name,rows] of Object.entries(meta.plants))for(let m of rows){
  let x=m[3],y=m[7]
  if(!/黄杨|女贞|红叶/.test(name)){line(x-.16,y,x+.16,y);line(x,y-.16,x,y+.16)}
 }
let issues=0,passed=0;
function start(x,y,u=0){px=x;py=y;up=u;flight=-1;lowerStand=false;if(!can(x,y)){issues++;console.log("blocked spawn",x,y,u)}}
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
 go(-49,64.22);go(-53.78,64.22);go(-53.78,91.63);go(-82,91.63);go(-82,101)
 go(-82,91.63);go(-53.78,91.63);go(-53.78,64.22);go(-49,64.22);go(-49,60)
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
start(-71.85,51.48);go(-71.85,49.26);go(-104.34,49.26);go(-104.34,46.59);go(-113.45,46.59);go(-113.45,65.7);go(-150.6,65.7);go(-150.6,112);go(-150.6,196);go(-163.2,196);go(-163.2,203.18);go(-163.2,214);go(-163.2,196);go(-182,196);go(-166.21,196);go(-166.21,172);go(-161.4,172);go(-161.4,190.6,1);go(-191,190.6);go(-191,196);go(-191,190.6);go(-161.4,190.6);go(-161.4,172,0)
// Mengzi Bridge. Neither raised wing is a stair into the water.
// Test the middle and outer two lines, lips, stepped approaches and table.
for(const y of [63.79,65.702,67.61]){
 start(-112.86,y)
 go(-150.09,y,0,'East gate to west gate')
 go(-112.86,y,0,'West gate to east gate')
}
for(const [x,y,dx,dy,distToEdge] of [[-127.6,65.702,0,6,2.868],[-134.62,65.702,0,-6,2.868],[-119.76,59.08,-5,0,1.776],[-142.3,71.52,6,0,3.906]]){
 start(x,y);move(dx,dy)
 const gap=distToEdge-Math.hypot(px-x,py-y)
 if(gap<.25||gap>.73){console.log('bank or rail leak',x,y,px,py);issues++}else passed++
}
start(-113.32,55.74);go(-116.551,55.74);go(-116.551,65.702);go(-143.217,65.702);go(-143.217,75.36);go(-150.2,75.36)
for(const [x,y,z] of [[-113.45,65.7,.069],[-114.809,65.7,.243],[-120.44,65.7,.394],[-129.95,65.7,.394],[-142.61,72.51,.394],[-145.59,65.7,.243],[-148.2,65.7,.11]]){
 if(Math.abs(height(x,y)-z)>.015){console.log('bridge height',x,y,height(x,y),'expected',z);issues++}else passed++
}
start(-45.41,189.015);go(-50.46,189.015);go(-50.46,193.102);go(-50.46,189.015);go(-45.41,189.015)
start(-68.91,185);go(-68.91,196.63);go(-68.91,198.13);go(-68.91,196.63);go(-68.91,185)
// The movable net is on the middle court. Both ends of the transverse
// passage remain open on the other two pitches.
for(const x of [-89.332,-52.773]){
 start(x,135.231);go(x,153.223,0,'across court');go(x,135.231)
}
start(-71.035,140.687);move(0,7.12)
if(py>144.702||py<144.164){console.log('practice net leak',px,py);issues++}else passed++
for(const x of [-79.79,-62.199]){
 start(x,140.083);go(x,153.023,0,'around the net');go(x,140.083)
}
start(-35.5,144.2);go(-26.674,144.2);go(-26.674,150.1);go(-26.674,144.2);go(-35.5,144.2)
for(let x of [-59.908,-95.217]){
 start(x,163.3);go(x,185);go(x,163.3)
}
for(let x of [-65.489,-70.944,-76.389,-81.829,-86.761,-91.074]){
 start(x,165.322);move(0,7)
 if(py>168.66){console.log('canteen wall leak',x,py);issues++}else passed++
}
start(-35.5,173.06);go(-52.5,173.06);go(-52.5,199.625);go(-68,199.625,1);go(-68,185);go(-68,199.625);go(-52.5,199.625,0)
start(0,-97);go(0,-74);go(-35.5,-74);go(-35.5,165.74);go(-59.908,165.74);go(-59.908,185);go(-52.5,185);go(-52.5,182.92);go(-45,182.92)
start(-35.5,-68.1);go(-80,-68.1)
start(-35.5,49.26);go(-71.85,49.26)
start(-35.5,236.2);go(-78,236.2);go(-78,257.58);go(-73.476,257.58);go(-73.476,253.277);go(-74.144,253.277);go(-74.144,247.827)
start(-81.6,34.18);go(-61.31,34.18);go(-88.58,34.18);go(-88.58,49.26);go(-104.34,49.26);go(-104.34,46.59);go(-113.45,46.59);go(-113.45,65.7);go(-150.6,65.7)
start(-82,91.63,1);go(-82,99.45);go(-82,106.46)
start(-95.45,49.05,1);go(-55,49.05)
start(-30.3,-30.73);go(-36.48,-30.73);go(-36.48,-24.43);go(-48.52,-24.43);go(-63.3,-24.43);go(-67.2,-24.43)
for(let y of [-57.1,-20.1,20.9,62.44]){
 let a=0,b=0
 for(let x=-108.3;x<=(y>60?-45.45:-51.48);x+=.10){b++;if(can(x,y,0)){issues++;a++}}
 console.log('North',y,'tested',b,'open',a)
}

start(-163.2,196);go(-176.4,196);go(-200.14,196);go(-206,196);go(-200.14,196);go(-200.14,190.2);go(-201.13,190.2)
${fs.readFileSync('tools/teaching-check.js','utf8')}
console.log({passed,issues});if(issues)process.exitCode=1
`
Promise.all([import("../src/vendor/district117.mjs"),import("../src/grounds/site.mjs")]).then(([{standColors,obsoleteDormBedding},{grounds}])=>{
 const {barriers}=grounds()
 return eval(suite)
}).catch(error=>{console.error(error);process.exitCode=1})
