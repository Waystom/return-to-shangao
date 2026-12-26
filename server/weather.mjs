import { chinaDay } from './validate.mjs'

// Same WGS84 campus centre as REFERENCES-117.md. No player coordinates are sent.
const endpoint='https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({
  latitude:'30.8339',longitude:'120.9331',timezone:'Asia/Shanghai',
  current:'temperature_2m,weather_code,wind_speed_10m',wind_speed_unit:'kmh',
  daily:'sunrise,sunset',forecast_days:'2',timeformat:'unixtime'
})
const interval=900000
const maxAge=5400000
const asMs=t=>Number.isInteger(t)?t*1000:null
const within=(v,lo,hi)=>Number.isFinite(v) && v>=lo && v<=hi
const solar=(v,now)=>Number.isFinite(v) && chinaDay(v)===chinaDay(now)

export function readReport(answer,now=Date.now()){
  const {current={},daily={}}=answer
  const at=asMs(current.time)
  const {temperature_2m:temp,weather_code:code,wind_speed_10m:wind}=current
  if (!within(at,now-maxAge,now+interval)||!within(temp,-90,65)||!within(wind,0,450)||
    !Number.isInteger(code)||!within(code,0,99)) throw Error('嘉善天气数据暂时无效')
  const days=[]
  for (let i=0;i<2;i++){
    const sunrise=asMs(daily.sunrise?.[i]),sunset=asMs(daily.sunset?.[i])
    if (sunrise && sunset>sunrise && chinaDay(sunrise)===chinaDay(sunset)) days.push({sunrise,sunset})
  }
  return {at,temp,code,wind,days,checked:now}
}

export class Weather {
  constructor(db,enabled,changed){
    this.db=db
    this.enabled=enabled
    this.changed=changed
    this.saved=enabled ? JSON.parse(db.q('SELECT data FROM forecasts WHERE id=1').get()?.data || 'null') : null
    this.abort=null
    this.closed=false
    this.failed=false
  }
  snapshot(now=Date.now()){
    const known=this.saved
    const fresh=known&&within(known.at,now-maxAge,now+interval)
    const day=known?.days.find(d=>solar(d.sunrise,now))
    return {now,at:fresh?known.at:null,temp:fresh?known.temp:null,code:fresh?known.code:null,
      wind:fresh?known.wind:null,sunrise:day?.sunrise??null,sunset:day?.sunset??null,
      source:fresh?'open-meteo':'fallback'}
  }
  async start(){
    if (!this.enabled || this.closed || this.abort) return
    clearTimeout(this.next)
    const elapsed=Date.now()-this.saved?.checked
    if (elapsed>=0&&elapsed<interval) {
      this.next=setTimeout(()=>this.start(),interval-elapsed+25)
      this.next.unref()
      return
    }
    try {
      this.abort=new AbortController()
      const res=await fetch(endpoint,{redirect:'error',signal:AbortSignal.any([this.abort.signal,AbortSignal.timeout(8000)])})
      if (!res.ok) throw Error('天气服务 HTTP '+res.status)
      const data=readReport(await res.json())
      if (this.closed) return
      this.db.q('INSERT OR REPLACE INTO forecasts (id,data) VALUES(1,?)').run(JSON.stringify(data))
      this.saved=data
      this.failed=false
    } catch (err) {
      if (!this.closed && !this.failed) console.warn('天气暂不可用，保留有效缓存。',err.message)
      this.failed=true
    } finally {
      this.abort=null
      if (!this.closed){
        this.changed(this.snapshot())
        this.next=setTimeout(()=>this.start(),this.failed?3*60000:interval)
        this.next.unref()
      }
    }
  }
  stop(){
    this.closed=true
    clearTimeout(this.next)
    this.abort?.abort()
  }
}
