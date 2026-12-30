import {buildBoom,gardenCamera} from './classroom-boom.mjs'
import { fixtures, byId, roomAt, classrooms } from '../../shared/fixtures.mjs'

const { sin, cos, abs, hypot, PI } = Math
const roomIndex = new Map(classrooms.map(r => [r.id, r.index]))
const doorFixtures = new Map(fixtures.filter(f=>f.kind==='door').map(f=>[f.id, f]))

// Keep the sky contribution, window reflections, projection screens and corridor lamps.
// The baked field contains two channels: the second is the irradiance of local fixtures.
// Each shader invocation reads just one component, in the room containing the fragment.
const lightHeader = `
uniform vec4 classLightCut[15];
float classDimmer(vec3 point, vec3 n) {
  vec3 p = point + n * .037;
  if (p.x < -98.892 || p.x >= -61.02 || p.y < .085 || p.y > 19.09) return 0.;
  float y = -p.z;
  int k = y >= -29.091 && y <= -20.1 ? 0 : y >= 11.99 && y <= 20.90 ? 1 :
          y >= 50.627 && y <= 62.44 ? 2 : -1;
  if (k < 0) return 0.;
  int u = clamp(int((p.y-.1)/3.8), 0, 4);
  int i = clamp(int((p.x+98.892)/9.468), 0, 3);
  return classLightCut[k*5+u][i];
}
`
function installDimmer(material, cuts) {
  const compile = material.onBeforeCompile
  material.onBeforeCompile = function (shader,renderer) {
    compile.call(this,shader,renderer)
    shader.uniforms.classLightCut = {value:cuts}
    shader.fragmentShader = lightHeader + shader.fragmentShader
      .replace('vec2 irr=readLight(pWorld,N);',`
        float classOff = classDimmer(pWorld,N);
        vec2 irr=readLight(pWorld,N);
        if (classOff > 0.) {
          irr.g *= 1. - classOff;
          if (k == 23 || k == 24 || k == 6) {
            emit *= 1. - classOff;
            diffuseColor.rgb *= 1. - .54*classOff;
          }
        }`)
      .replace('emit+=diffuseColor.rgb*ambientLamp;',
        'emit+=diffuseColor.rgb*ambientLamp*(1.-classOff);')
      .replace('if(simpleLighting>.5)emit+=diffuseColor.rgb*vec3(.173,.155,.119);',
        'if(simpleLighting>.5)emit+=diffuseColor.rgb*vec3(.173,.155,.119)*(1.-classOff);')
  }
  material.needsUpdate = true
}

function doorAt(x,y,u) {
  const room = roomAt(x,y,u)
  if (!room) return
  const front = doorFixtures.get(room+':front')
  const f = x > front.x-3 ? front : doorFixtures.get(room+':rear')
  if (abs(abs(f.x-x)-.597)<.015 && abs(y-f.y-.65)<.015) return f
}

// Re-use exactly the 119 models at their original coordinates. Only the 104 door leaves
// and the 208 ceiling fans in regular classrooms leave the static furnishing batches.
export function splitDynamic(meta) {
  const groups = []
  for (const [name,kit] of Object.entries(meta.kits)) {
    const door = /^棕色门扇[23]$/.test(name)
    if (!door && !name.startsWith('吊扇 ')) continue
    const dynamic = []
    kit.rows = kit.rows.filter(matrix => {
      const x=matrix[3], y=matrix[7], z=matrix[11], u=Math.floor(z/3.8)
      const id = door ? doorAt(x,y,u)?.id : roomAt(x,y,u)
      if (!id) return true
      dynamic.push({id,x,y,z,a:Math.atan2(matrix[4],matrix[0])})
      return false
    })
    if (dynamic.length) groups.push({name,dynamic,door})
  }
  meta.bodies = meta.bodies.filter(b => {
    if (abs(abs(b[5]-b[1])-.088)>.003 || abs(abs(b[6]-b[2])-1.152)>.003) return true
    return !doorAt((b[1]+b[5])*.5,(b[2]+b[6])*.5,b[0])
  })
  return groups
}

function buildToggles(T,scene) {
  // Four switch faces share one texture. Each pair is mounted just inside the front door.
  if (typeof document === 'undefined') return () => {}
  const canvas=document.createElement('canvas')
  canvas.width=512; canvas.height=512
  const ctx=canvas.getContext('2d')
  ctx.textAlign='center';ctx.textBaseline='middle'
  for (let type=0;type<2;type++) for (let on=0;on<2;on++) {
    ctx.save();ctx.translate(on*256,type*256)
    ctx.fillStyle='#564e42';ctx.fillRect(0,0,256,256)
    ctx.fillStyle='#ece8d9';ctx.fillRect(5,5,246,246)
    ctx.fillStyle='#ada692';ctx.fillRect(17,16,222,224)
    const grad=ctx.createLinearGradient(0,24,0,236)
    grad.addColorStop(0,on?'#fffdf4':'#c1bca7')
    grad.addColorStop(1,on?'#dfd9c9':'#fffdf4')
    ctx.fillStyle=grad;ctx.fillRect(22,21,211,213)
    ctx.fillStyle='#3c463c'
    ctx.font='bold 45px "Noto Sans CJK SC",sans-serif'
    ctx.fillText(type?'吊 扇':'照 明',128,134)
    ctx.fillStyle=on?'#089567':'#847865';ctx.fillRect(89,36,78,15)
    if (on) {ctx.fillStyle='#73ffd3';ctx.fillRect(95,40,66,5)}
    ctx.fillStyle='#7c7366';ctx.font='bold 29px sans-serif'
    ctx.fillText(on?'ON':'OFF',128,199)
    ctx.restore()
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 2
  const surf = new T.MeshBasicMaterial({map:tex})
  const faces = new T.PlaneGeometry(.15,.15)
  const panel = new T.BoxGeometry(.338,.169,.025)
  const base = new T.InstancedMesh(panel,new T.MeshStandardMaterial({color:0xe1dccd}),classrooms.length)
  base.name='教室 · 灯扇开关底盒'
  base.receiveShadow=true
  const mat = new T.Matrix4()
  for (let j=0; j<classrooms.length; j++) {
    const r=classrooms[j]
    base.setMatrixAt(j,mat.makeTranslation(r.east-2.254,r.z+1.33,-r.south-.136))
  }
  const entries = []
  for (let k=0;k<2;k++) for (let on=0;on<2;on++) {
    const geo=faces.clone()
    const uv=geo.attributes.uv
    for (let i=0;i<uv.count;i++) uv.setXY(i,(uv.getX(i)+on)*.5,(uv.getY(i)+1-k)*.5)
    const instances=new T.InstancedMesh(geo,surf,classrooms.length)
    instances.count=0
    instances.name='教室 · '+(k?'吊扇':'照明')+' · '+(on?'开':'关')
    instances.frustumCulled=false
    entries.push(instances)
    scene.add(instances)
  }
  scene.add(base)
  let last = false
  return (hidden,states,repaint) => {
    if (!repaint && last===hidden) return
    base.visible = !hidden
    last = hidden
    for (const m of entries) {m.visible=!hidden;m.count=0}
    if (hidden) return
    for (let i=0;i<classrooms.length;i++) {
      const r=classrooms[i]
      for (let k=0;k<2;k++) {
        const f=byId.get(r.id+(k?':fan':':light'))
        const active = k ? states.has(f.id) : !states.has(f.id)
        const m=entries[2*k+Number(active)]
        mat.makeRotationY(PI)
        mat.setPosition(f.x,f.z+1.33,-f.y)
        m.setMatrixAt(m.count++,mat)
      }
    }
    for (const m of entries) if (m.count) m.instanceMatrix.needsUpdate=true
  }
}

// Direction points along the leaf from hinge to handle, not along its surface normal.
export function swing(f) {
  const side = f.id.endsWith(':front')?1:-1
  return {f, side, hx:f.x+side*.597, hy:f.y+.053, tx:0, ty:1,
          position:0, target:0, angle:PI/2}
}

export function panelDistance2(d,x,y) {
  const a=x-d.hx, b=y-d.hy
  const h=Math.min(1.194, Math.max(0,a*d.tx+b*d.ty))
  return (a-h*d.tx)**2+(b-h*d.ty)**2
}

export function createClassroom({T,scene,meta,geos,worldmat,renderer,data,cameraData}) {
  const cuts = new Float32Array(60)
  const states = new Set()
  const doors = new Map(), fans = new Map(), panels=[]
  for (const [key,f] of doorFixtures) {
    const leaf=swing(f)
    doors.set(key,leaf)
    panels.push(leaf)
  }
  for (const r of classrooms) fans.set(r.id,{
    speed:0,angle:0,target:0, x:(r.west+r.east)*.5,y:(r.south+r.north)*.5,z:r.z+3.431
  })
  installDimmer(worldmat,cuts)
  const toggles=buildToggles(T,scene)
  const matrix = new T.Matrix4()
  const batches = splitDynamic(meta).map(({name,dynamic,door}) => {
    const mesh = new T.InstancedMesh(geos['@'+name],worldmat,dynamic.length)
    mesh.name='教学区 · '+name
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.castShadow=door
    mesh.receiveShadow=true
    scene.add(mesh)
    const parts = dynamic.map(p=>({...p, motion: door ? doors.get(p.id) : fans.get(p.id)}))
    const [reach,vertical]=meta.kits[name].cull
    return {mesh,door,parts,reach2:reach**2,vertical}
  })

  let cx=NaN, cy=NaN, cz=NaN
  function syncGeometry(moveDoors,moveFans) {
    for (const {mesh,door,parts,reach2,vertical} of batches) {
      if (!(door?moveDoors:moveFans)) continue
      let n=0
      for (const p of parts) {
        if ((p.x-cx)**2+(p.y-cy)**2>reach2 || abs(p.z-cz)>vertical) continue
        const d=p.motion
        if (door) {
          matrix.makeRotationY(d.angle)
          matrix.setPosition(d.hx+.597*d.tx,p.z,-d.hy-.597*d.ty)
        } else {
          matrix.makeRotationY(p.a+d.angle)
          matrix.setPosition(p.x,p.z,-p.y)
        }
        mesh.setMatrixAt(n++,matrix)
      }
      mesh.count=n
      if (n>0) mesh.instanceMatrix.needsUpdate=true
    }
    if (moveDoors && renderer?.shadowMap) renderer.shadowMap.needsUpdate = true
  }

  let refresh=false, player=null, active='', concealed=false
  const drawFocus=targetIndicator(T,scene,doors)
  function focus(id){
    active=id
    if(drawFocus(concealed?'':id,player))refresh=true
  }
  syncGeometry(true,true)
  toggles(false,states,true)
  function set(id,value) {
    const f=byId.get(id)
    if (!f || f.kind==='seat' || states.has(id)===!!value) return
    if (value) states.add(id)
    else states.delete(id)
    if (f.kind==='door') doors.get(id).target = +!!value
    if (f.kind==='fan') fans.get(f.room).target = value ? 8.1 : 0
    if (f.kind==='light') cuts[roomIndex.get(f.room)] = +!!value
    refresh = true
  }
  function reset(snapshot={}) {
    for (const id of states) set(id,false)
    for (const [id,val] of Object.entries(snapshot)) set(id,val)
    // A fresh join should not play a few seconds of unrelated campus animations.
    for (const f of fans.values()) f.speed=f.target
    for (const d of panels) if (d.position!==d.target) rotate(d,d.target)
    syncGeometry(true,true)
    toggles(false,states,true)
    refresh=false
  }
  function rotate(d,n) {
    d.position=n
    d.angle=PI*.5*(1+d.side*n*n*(3-2*n))
    d.tx=cos(d.angle)
    d.ty=sin(d.angle)
  }
  function update(dt,pose,day,hidden=false) {
    player=pose
    concealed=hidden
    const h=Math.min(.25, Math.max(0,dt))
    // Match the furnishing radii. A distant fan must not prevent a still camera
    // from settling or trigger 60 idle redraws a second at the school gate.
    const full = hidden || !pose
    const recull = full !== !Number.isFinite(cx) || !full && (
      (pose.x-cx)**2+(pose.y-cy)**2>16 || abs(pose.z+1.64-cz)>1.6)
    if (recull) {
      cx=full?NaN:pose.x
      cy=full?NaN:pose.y
      cz=full?NaN:pose.z+1.64
    }
    let moving=false, spinning=false
    for (const d of panels) {
      if (d.position===d.target) continue
      const n=d.position+Math.sign(d.target-d.position)*2.15*h
      rotate(d,Math.min(1,Math.max(0,n)))
      moving=true
    }
    for (const f of fans.values()) {
      if (!(f.target || f.speed)) continue
      f.speed += (f.target-f.speed) * (1-Math.exp(-h*(f.target?2.25:1.25)))
      if (abs(f.speed-f.target)<.025) f.speed=f.target
      f.angle=(f.angle+h*f.speed)%(2*PI)
      if (!hidden && (full || (f.x-cx)**2+(f.y-cy)**2<43**2 && abs(f.z-cz)<6.2)) spinning=true
    }
    if (moving || spinning || recull) syncGeometry(moving||recull,spinning||recull)
    toggles(!!hidden,states,refresh)
    const changed = drawFocus(hidden?null:active,pose) || moving || spinning || refresh || recull
    refresh=false
    return changed
  }
  function blocks(x,y,u) {
    if (x < -99 || x > -61 ||
        !((y>-29.5 && y<-27.45) || (y>11.6 && y<13.65) || (y>50.24 && y<52.28))) return false
    for (const d of panels) {
      if (u!==d.f.u || abs(x-d.f.x)>1.46 || abs(y-d.f.y)>1.57) continue
      const dist=panelDistance2(d,x,y)
      if (dist>=.275**2) continue
      // Other players may close a door while the walker is in its swing. In that case
      // let them step away from the panel, without allowing traversal of a closed leaf.
      if (player && player.u===u && abs(x-player.x)+abs(y-player.y)<.16
          && dist>panelDistance2(d,player.x,player.y)+1e-8) continue
      return true
    }
    return false
  }
  const boom=cameraData?cameraData.finish(panels):buildBoom(meta,data,panels)
  return {set,reset,blocks,update,boom,focus,garden:gardenCamera(meta.kits)}
}


function targetIndicator(T,scene,doors) {
  if (typeof document==='undefined') return ()=>false
  const stamp = document.createElement('canvas')
  stamp.width=stamp.height=128
  const ctx = stamp.getContext('2d')
  const ring=(r,color,width,fill=false)=>{
    ctx.beginPath()
    ctx.arc(64,64,r,0,Math.PI*2)
    ctx.fillStyle=ctx.strokeStyle=color
    ctx.lineWidth=width
    if(fill)ctx.fill()
    else ctx.stroke()
  }
  ring(52,'#432a18a8',12)
  ring(52,'#ffd580',7)
  ring(13,'#35291b88',0,true)
  ring(10,'#ffda81',0,true)
  const map = new T.CanvasTexture(stamp)
  map.colorSpace=T.SRGBColorSpace
  const mark=new T.Sprite(new T.SpriteMaterial({map,transparent:true,
    toneMapped:false,opacity:.86,depthWrite:false}))
  mark.name='交互提示 · 当前选中'
  mark.renderOrder=7
  mark.visible=false
  scene.add(mark)
  return (id,pose)=>{
    const f = byId.get(id)
    if(!pose || !f || pose.zone==='street') {
      const clear=mark.visible
      mark.visible=false
      return clear
    }
    let x=f.x, y=f.y, z=f.z
    if(f.kind==='door'){
      const d=doors.get(f.id)
      // Move with the latch on the side that faces the viewer.
      const side = ((pose.x-d.hx)*d.ty-(pose.y-d.hy)*d.tx>=0?1:-1)*.121
      x=d.hx+d.tx*1.071+d.ty*side
      y=d.hy+d.ty*1.071-d.tx*side
      z+=.977
    } else if(f.kind==='seat'){
      z+=.913
    } else {
      // Place the target above the label, never over the text.
      y+=.018
      z+=1.389
    }
    const range=hypot(x-pose.x,y-pose.y,z-pose.z-1.49)
    const scale=Math.max(.042,Math.min(.115,range*.045))
    const changed=!mark.visible || mark.position.x!==x || mark.position.y!==z ||
      mark.position.z!==-y || Math.abs(mark.scale.x-scale)>.002
    mark.visible=true
    mark.position.set(x,z,-y)
    mark.scale.set(scale,scale,scale)
    return changed
  }
}
