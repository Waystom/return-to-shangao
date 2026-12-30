import {relative,table} from '../../shared/stone.mjs'
import {stand} from '../grounds/stoneset.mjs'
const l=relative(...stand)
export const tableLight={value:0}
export const tableHeader=`
 uniform float tableLight;
 vec3 lampAtTable(vec3 p,vec3 n){
   vec3 to=vec3(${l.x.toFixed(5)},${(table.top+.151).toFixed(4)},-${l.y.toFixed(5)})-p;
   float d2=dot(to,to);
   if(d2>3.39)return vec3(0.);
   float side=clamp(.26+.78*max(0.,dot(to,n)*inversesqrt(.001+d2)),0.,1.);
   float focus=exp(-2.2*d2)*.563+.207/(.08+d2);
   float bounce=smoothstep(.72,1.06,p.y);
   return vec3(1.,.701,.373)*focus*side*mix(.12,1.,bounce)*(1.-smoothstep(1.37,3.39,d2));
 }
`
export const tableTone=`
 if(tableLight>.001){
   outgoingLight+=diffuseColor.rgb*lampAtTable(pWorld,N)*(.063+.973*tod);
   if(k==142){
     vec3 ray=reflect(-vv,N);
     vec3 gleam=vec3(.87,.94,.99)*pow(max(0.,ray.y),17.)*(.186-.159*tod);
     float bulb=pow(max(0.,dot(ray,normalize(vec3(${l.x.toFixed(5)},1.292,-${l.y.toFixed(5)})-pWorld))),26.);
     outgoingLight+=gleam+vec3(.46,.279,.106)*bulb*(.27+.73*tod);
   }else if(k==143){
     vec2 v=pWorld.xz-vec2(-118.748,-55.653);
     float line=dot(v,vec2(.99316,-.116733));
     float cut=noise(vec2(line*164.+.58*noise(v*5.),v.y*5.72));
     outgoingLight*=.897+.19*cut+.071*(grain-.5);
     // Integrate the printed lines across each pixel on the table. An
     // explicit half-coverage term preserves the shallow viewing angles.
     if(N.y>.86){
       vec2 q=abs(vec2(line,dot(v,vec2(-.116733,-.99316))))/.042;
       vec2 fw=clamp(fwidth(q),vec2(.001),vec2(1.));
       vec2 d=abs(fract(q+.5)-.5);
       vec2 halfline=mix(vec2(.0215),vec2(.029),step(vec2(6.5),q));
       vec2 amount=clamp(.5+(halfline-d)/fw,vec2(0.),min(vec2(1.),2.*halfline/fw));
       float a=1.-(1.-amount.x)*(1.-amount.y);
       vec2 border=clamp(.5+(vec2(7.03)-q)/fw,0.,1.);
       float dots=min(length(q),length(q-vec2(4.)));
       float aa=max(fw.x,fw.y);
       a=max(a*border.x*border.y,clamp(.5+(.116-dots)/aa,0.,min(1.,.184/aa)));
       outgoingLight*=mix(vec3(1.),vec3(.084,.062,.039),sqrt(a));
     }
   }else if(k==144)outgoingLight+=vec3(1.,.689,.397)*(.374+1.562*tod);
 }
`
