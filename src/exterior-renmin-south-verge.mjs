// Pass17: south pedestrian strip on Renmin Avenue; 2022-12 photos only.
// Against the north sports frontage, but not part of that public forecourt.
// Geometry is a flush colour treatment of an existing walk, not new access.
export const RENMIN_SOUTH_VERGE=Object.freeze({
 capture:'2022-12',
 span:[-273,-252],side:-1,roadWay:1349173915,
 views:[['0902450012221221163351651AI',180,-7],['0902450012221221163352838AI',180,-7],['0902450012221221163354198AI',216.99,-6.94]],
 limit:'两种色带、错缝大小近似；树池无法一一对位，未做树池、牌文、绿地进入或2025样式。'
});
const [a,b]=RENMIN_SOUTH_VERGE.span;
const base=.11,cRef=0xbab1a0;
const warm=[0xb0aa99,0xa9a491,0xb5ad99,0xb8b09e];
const cool=[0xb9bcb4,0xb1b5af,0xb3b7b0,0xbcbdb5];
const rgb=(l,r,f)=>{
 let color=0;
 for(const q of [0,8,16])color|=Math.round(((l>>q)&255)*(1-f)+((r>>q)&255)*f)<<q;
 return color;
};
const fade=x=>.23+.77*Math.min(1,Math.min(x-a,b-x)/2.30);
export function paintRenminSouthVerge(surface,at){
 const q=(l,r,t,u,h,c)=>surface([at(l,-t),at(r,-t),at(r,-u),at(l,-u)],h,c);
 const bands=[
  {from:17.035,to:18.939,colors:warm,bed:0xa9a392,rows:3,pitch:.765},
  {from:19.014,to:22.331,colors:cool,bed:0xb0b3aa,rows:3,pitch:1.19}
 ];
 for(const {from,to,colors,bed,rows,pitch} of bands){
  const n=Math.ceil((b-a)/2.65);
  for(let j=0;j<n;j++){
   const l=a+(b-a)*j/n,r=a+(b-a)*(j+1)/n; q(l,r,from,to,base+.0006,rgb(cRef,bed,fade((l+r)/2)));
  }
  for(let j=0;j<rows;j++){
   const lo=from+(to-from)*j/rows+.008,hi=from+(to-from)*(j+1)/rows-.012;
   const stagger=j%2?pitch*.5:0;
   for(let i=-1;i<Math.ceil((b-a)/pitch)+1;i++){
    const l=Math.max(a+.013,a+i*pitch+stagger+.012),r=Math.min(b-.012,a+(i+1)*pitch+stagger-.012);
    if(r-l<.055)continue;
    const col=colors[(i+4*j+19)%colors.length];
    q(l,r,lo,hi,base+.0012,rgb(cRef,col,fade((l+r)/2)));
   }
  }
 }
 // Flush pale join between the brick colours, not a raised outline, curb,
 // tree pit rim, traffic guide or representation of physical access.
 for(let j=0;j<9;j++){
  const l=a+(b-a)*j/9,r=a+(b-a)*(j+1)/9;
  q(l,r,18.957,18.998,base+.00145,rgb(cRef,0xc1c0b4,fade((l+r)/2)));
 }
}
