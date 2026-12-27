// East, north and height in metres in the same frame as the Blender export.
// Bounds follow single-storey parts of the actual campus. The generated walk
// masks keep only the connected component containing 'start'.
export const grounds=[
 {id:'shelf',name:'图书馆',zone:'二层书库',caption:'穿过期刊架，绕到弧窗后。',album:47,
  rect:[29,-47.8,71.5,-30.6],u:1,z:3.91,start:[42.5,-39.1,1.57],hide:16,seek:82},
 {id:'wing',name:'三号教学楼',zone:'二楼长廊',caption:'四间教室，前后门都开着。',album:30,
  rect:[-99.1,48.2,-57.5,62.5],u:1,z:3.91,start:[-79,49.1,1.57],hide:17,seek:95},
 {id:'meal',name:'食堂',zone:'一层餐厅',caption:'在餐桌和立柱之间绕一圈。',album:27,
  rect:[-98.5,168.8,-49,197],u:0,z:.696,start:[-69,185,-1.57],hide:20,seek:110}
]
export const groundByID=new Map(grounds.map(g=>[g.id,g]))
