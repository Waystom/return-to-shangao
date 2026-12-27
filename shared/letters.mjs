// A height fence matters in the teaching wings, where several landings
// have the same x and y. Permit the small height changes of bridges.
export function atLetter(a,b){
 return !!a&&!!b&&a.zone===b.zone&&Math.abs(a.z-b.z)<=1.5&&
   (!Number.isInteger(a.u)||!Number.isInteger(b.u)||a.u===b.u)&&
   Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=3.6
}
