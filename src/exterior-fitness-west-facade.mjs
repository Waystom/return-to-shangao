// Optional independent street-face branch, not needed for the safer verge patch.
// Only two proven west faces of way 1301941056; keep main 12 m estimated volume.
export function paintFitnessWestFacade(id,y,by,strip,len,h){
 if(id!==1301941056||y<=by)return false;
 const wide=Math.abs(y-200.9)<.30&&Math.abs(by-159.6)<.30&&len>41&&len<42;
 const cool=Math.abs(y-224.4)<.30&&Math.abs(by-201.9)<.30&&len>22&&len<23;
 if(!(wide||cool))return false;
 const mid=len/2,top=h-.36;
 const stone=wide?0xb1ada2:0x9b9fa1,vertical=wide?0x4d5150:0x47535a;
 const rail=wide?0xc5bbab:0x9b9e9d, glass=wide?0x596e73:0x566b76;
 strip(mid,.058,h*.605,len-.025,h*.718,.139,stone);
 strip(mid,.157,top,len-.025,.295,.205,vertical);
 strip(mid,.121,h*.154,len-.085,h*.302,.249,0x485355);
 strip(mid,.253,h*.308,len-.061,h*.057,.305,rail);
 const count=wide?8:5,step=len/count;
 for(let j=0;j<count;j++){
  const t=(j+.5)*step;
  strip(t,.273,h*.141,step*.80,h*.217,.22,j%3===2?0x36474d:0x435356);
  strip(t,.407,h*.142,.085,h*.218,.087,0x6b7271);
  for(const f of [.499,.757]){
   strip(t,.130,h*f,step*.77,h*.153,.095,vertical);
   strip(t,.193,h*f,step*.704,h*.131,.053,j%4===1?0x667b80:glass);
   for(const a of [-1,0,1])strip(t+a*step*.177,.228,h*f,.054,h*.131,.037,vertical);
  }
  if(j%2===0)strip(j*step+.14,.145,h*.600,.284,h*.701,.188,vertical);
 }
 if(cool)for(const f of [.397,.612,.868])strip(mid,.187,h*f,len-.051,.113,.137,rail);
 return true;
}
