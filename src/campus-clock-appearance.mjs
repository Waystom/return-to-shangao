// Visible south face only. In the pool-front (2025-06) and spring oblique
// (article 2024-09) photographs the marks stand directly in the red brick.
// Suppress the v06 decorative disks after movement surfaces were read.
const base=30760,count=43444;
export function correctCampusClockAppearance(geo,block,raw){
 if(block!==0||raw?.length!==count*10||geo?.index!==null)return false;
 const p=geo.getAttribute('position'),c=geo.getAttribute('color'),k=geo.getAttribute('kind');
 if(p?.count!==count*3||p.itemSize!==3||c?.count!==p.count||c.itemSize!==3||
    k?.count!==p.count||k.itemSize!==1)return false;
 let h=2166136261;
 for(const n of raw)h=Math.imul(h^n,16777619);
 if((h>>>0)!==0xf83116c5)return false;
 for(let j=base+120;j<base+1068;j++){
  const i=j*9;
  p.array.copyWithin(i+3,i,i+3);
  p.array.copyWithin(i+6,i,i+3);
 }
 for(let j=base+1068;j<base+2820;j++){
  const color=j>=base+2748?[85,62,40]:raw[j*10+9]===9?[169,124,78]:[105,78,51];
  for(let a=0;a<3;a++)c.array.set(color,j*9+3*a);
  k.array.fill(0,j*3,j*3+3);
 }
 return true;
}
