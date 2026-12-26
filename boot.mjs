// Initialize the app subdirectory on a newly mounted volume, then shed
// container privileges before importing any network or storage code.
import {mkdirSync,chownSync,chmodSync,accessSync,constants} from 'node:fs'
process.umask(0o077)
const dir='/var/lib/shangao/world'
if(process.env.DATA_DIR!==dir)throw Error('Unexpected DATA_DIR')
if(!process.env.PUBLIC_ORIGIN?.startsWith('https://'))throw Error('HTTPS origin required')
mkdirSync(dir,{recursive:true,mode:0o700})
if(process.getuid()===0){
 chownSync(dir,1000,1000)
 chmodSync(dir,0o700)
 process.setgroups([])
 process.setgid(1000)
 process.setuid(1000)
}
if(!process.getuid())throw Error('Non-root service user required')
accessSync(dir,constants.R_OK|constants.W_OK|constants.X_OK)
const {start}=await import('./server/start.mjs')
const app=await start()
console.log('Shangao 123 ready',process.env.PUBLIC_ORIGIN,app.port,'uid',process.getuid())
process.once('SIGTERM',app.stop)
process.once('SIGINT',app.stop)
