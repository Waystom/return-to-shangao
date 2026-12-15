// Convert a displacement into a bounded analog stick. Ignore tiny tremors
// near the centre; leaving the disk continues at a normal walking speed.
export function walkingStick(dx,dy,radius,dead=.14){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||!(radius>0))return [0,0];
 const length=Math.hypot(dx,dy),p=Math.min(1,length/radius);
 if(p<=dead)return [0,0];
 const k=(p-dead)/((1-dead)*length);
 return [dx*k,-dy*k];
}
