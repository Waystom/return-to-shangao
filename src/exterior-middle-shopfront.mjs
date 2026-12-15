// Two west-side volumes in December 2022, with a low, continuous street
// frontage. OSM fixes their offsets, not the dimensions of the glazing.
export const MIDDLE_SHOPFRONT=Object.freeze({
 date:'2022-12', ways:[1353393314,1353393315], span:[1190,1226],
 panoramas:['0902450012221221114847827AI','0902450012221221114849077AI'],
 source:'https://map.baidu.com/poi/%E6%96%BD%E5%AE%B6%E5%8D%97%E8%B7%AF/@13463360.649999999,3590953.5,18z#panoid=0902450012221221114847827AI&panotype=street&heading=265.32&pitch=2.73',
 limits:'2022 西侧两栋可定位，低店面连接，局部铺地与短柱按可见构造；尺度、店铺、住户细节及2025状态不推定。'
});
export function middleShopUpper(b,id,edge,local,l,roof,levels){
 if(!MIDDLE_SHOPFRONT.ways.includes(id)||![1,2].includes(edge))return false;
 // On the gable only the end vertical strip; facing the road, varied shallow
 // horizontal bands. Profiles intentionally approximate and contain no signage.
 local(l*.50,.066,roof-.23,l,.21,.25,0xd4cebf);
 const n=edge===2?1:3;
 for(let f=1;f<levels;f++){
  const z=3.14*f+1.64;
  const t=edge===2?l*.23:l*.50;
  for(let i=0;i<n;i++){
   const c=t+(i-(n-1)/2)*l*.26,w=edge===2?.63:1.42;
   local(c,.082,z,w+.12,.13,1.72,0xc6bbab);
   local(c,.17,z,w,.088,1.55,0x526268);
   if(edge===1){
    local(c,.22,z-.36,w+.06,.29,.08,0xa9ada5);
    local(c,.26,z-.48,.036,.085,.24,0x7f8c88);
   }
  }
 }
 return true;
}
const [start,end]=MIDDLE_SHOPFRONT.span;
const exterior=(cx,y,d)=>[cx(y)-d,y];
const shopDepth=14.79,backDepth=17.48;
const fascia=[0x96938a,0xb9b6aa,0x966f65,0xc4c1b6,0x746e66,0xaaa99d,0x8d8277];
const glass=[0x475457,0x384449,0x5b6765];
const bays=[start,1193.85,1199.25,1204.24,1209.19,1215.38,1220.77,end];
const paver=[0x92948f,0x989993,0x8e908a,0x9c9c94];

export function middleShopFrontage(b,cx){
 const back=(y,d=backDepth)=>exterior(cx,y,d);
 const front=(y,d=shopDepth)=>exterior(cx,y,d);
 // Distinct massing from the residential polygons: one shallow, continuous,
 // anonymous single-storey strip, including the gap in the upper masses.
 const q=[...bays.map(y=>front(y)),...bays.slice().reverse().map(y=>back(y))];
 b.polygon(q,3.67,0xa7a49c,.071);
 b.polygon(q,3.78,0x80827a,3.67);
 for(let i=0;i<bays.length-1;i++){
  const [a,z]=[bays[i],bays[i+1]];
  const run=(l,r,d,h,w,t,c)=>b.span(front(l,d),front(r,d),h,w,t,c);
  run(a+.025,z-.025,shopDepth-.147,3.106,.173,.766,fascia[i]);
  run(a+.022,z-.018,shopDepth-.197,2.701,.205,.085,0x7e7c72);
  run(a+.025,z-.025,shopDepth-.112,.126,.225,.052,0xa8a599);
  const n=Math.max(2,Math.round((z-a)/1.54)),w=(z-a)/n;
  for(let j=0;j<n;j++){
   const l=a+j*w+.038,r=a+(j+1)*w-.043;
   run(l,r,shopDepth-.048,1.393,.092,2.106,glass[(i*2+j)%3]);
   run(l,r,shopDepth-.106,2.021,.055,.034,0xa0a49b);
   b.box(...front(l+.026,shopDepth-.121),1.419,.090,.125,2.410,0xb6b1a4);
  }
  b.box(...front(z-.107,shopDepth-.095),1.417,.139,.185,2.32,0xa9a698);
 }
}

function round(b,x,y,r,y1,y0,col){
 const outline=Array.from({length:10},(_,i)=>[x+r*Math.cos(i*Math.PI/5),y+r*Math.sin(i*Math.PI/5)]);
 b.polygon(outline,y1,col,y0);
}

export function middleShopVerge(b,cx,outer){
 const p=(y,d)=>exterior(cx,y,outer(y)+d);
 // No furnishing enters the existing walkable envelope. Near edge is
 // outer+.15 versus existing allow <=outer-.35; y endpoints unaltered.
 const tile=(a,z,d,e,h,col,base)=>b.polygon([p(a,d),p(z,d),p(z,e),p(a,e)],h,col,base);
 tile(start,end,.143,3.85,.096,0x999991,-.09);
 for(let i=0;i<30;i++)for(let j=0;j<4;j++){
  const a=start+i*1.199+.012+(j%2)*.105,z=Math.min(end-.012,a+1.176);
  if(z-a<.034)continue;
  tile(a,z,.16+j*.908,.16+(j+1)*.908-.018,.103,paver[(i+3*j+i*j)%4]);
 }
 for(const y of [1190.75,1198.73,1204.43,1211.85,1218.24,1224.67]){
  const [x]=p(y,.451);
  round(b,x,y,.148,.533,.104,0xa1a39b);
  round(b,x,y,.151,.471,.436,0x9d5b53);
  round(b,x,y,.127,.568,.534,0xc6c7bc);
 }
 // 1206.4 trunk is already drawn by avenue(); preserve and basedress it,
 // then add one illustrative tree, not a claim of exact 2022 tree spacing.
 for(const [y,s,seed,add] of [[1206.4,1.11,70,false],[1221.43,.95,194,true]]){
  const [x]=p(y,1.32);
  if(add)b.tree(x,y,s,seed);
  const outline=[[-.55,-.67],[.55,-.67],[.71,-.51],[.71,.51],[.55,.67],[-.55,.67],[-.71,.51],[-.71,-.51]];
  const shape=k=>outline.map(([u,v])=>[x+k*u,y+k*v]);
  b.polygon(shape(1),.169,0x7e8177,.104);
  b.polygon(shape(.87),.184,0xa8a294);
  for(let j=0;j<9;j++){
   const a=j*2.41,r=.29+(j%3)*.087;
   b.box(x+Math.cos(a)*r,y+Math.sin(a)*r,.199,.084,.077,.035,[0xc4bcb0,0xa8a397,0xb8b5a6][j%3],a);
  }
  b.box(x,y,.454,.32*s+.014,.34*s+.014,.731,0xd4d3c8,seed);
 }
 // Low wheel stops, not a railing, in the apron behind the street-edge row.
 for(const y of [1193.51,1200.19,1212.79,1217.22,1223.59]){
  const [x]=p(y,3.18);
  b.box(x,y,.145,.192,1.17,.082,0x6b6556,.078);
  for(const d of [-.401,0,.401])b.box(x,y+d,.174,.196,.172,.021,0xb7a159,.078);
 }
}
