// Fortune Plaza south face study. OSM 634190780 anchored; December 2022
// street-view reference, no embedded photos, active businesses or estimates
// of current access. Dimensions are visual production approximations only.
export const PLAZA_SOUTH_WAY=634190780;
export const PLAZA_SOUTH_LINE=Object.freeze([[-537,676.6],[-427.5,687.2]].map(Object.freeze));
export const PLAZA_SOUTH_BAYS=3;
export function fortuneSouthEdge(id,a,b){
 return id===PLAZA_SOUTH_WAY&&a[0]===PLAZA_SOUTH_LINE[0][0]&&a[1]===PLAZA_SOUTH_LINE[0][1]&&
  b[0]===PLAZA_SOUTH_LINE[1][0]&&b[1]===PLAZA_SOUTH_LINE[1][1];
}
export function fortuneSouthOwnsBay(j,n){return n>=PLAZA_SOUTH_BAYS+1&&j>=n-PLAZA_SOUTH_BAYS;}
export function paintFortuneSouthEnd(strip,len,n){
 if(n<PLAZA_SOUTH_BAYS+1)return;
 const pitch=len/n,l=len-PLAZA_SOUTH_BAYS*pitch+.06,r=len-.085,c=.5*(l+r),w=r-l;
 // Carbon-coloured horizontal screen, plain bluish fascia retained only on
 // this shoulder. Existing coarse south wall and ground-level windows stay.
 strip(c,.468,8.81,w,7.86,.20,0x454749);
 for(let j=0;j<32;j++)strip(c,.633,4.99+j*.238,w-.024,.100,.17,j%4===1?0x787a76:0x676c6c);
 strip(c,.542,4.18,w,.865,.18,0x4b96a7);
 strip(c,.566,3.70,w,.108,.13,0x597e83);
 strip(c,.55,12.691,w,.222,.20,0x86847b);
 // Upper square recesses in muted warm-grey slabs; narrow parapet piers
 // are separate from the broad dark screen, as in both public angles.
 for(let j=n-PLAZA_SOUTH_BAYS;j<n;j++){
  const t=(j+.5)*pitch;
  strip(t,.219,14.72,pitch-.24,3.93,.43,0x958d81);
  strip(t,.462,14.79,pitch*.71,2.81,.13,0x6e6a62);
  strip(t,.536,14.79,pitch*.66,2.56,.13,0xb9b7ab);
  strip(t-pitch*.5+.16,.429,14.62,.233,4.45,.29,0x8b8074);
 }
 // Bounded in the parent signed edge: not on the pre-existing bow bevel.
 strip(r-.105,.453,8.86,.185,8.06,.27,0x6f6a61);
}
