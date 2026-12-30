// node model/blossoms.mjs tmp/cherry.png
import {chromium} from 'playwright-core'
import {cherryAtlas} from '../src/cherry-atlas.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {dirname} from 'node:path'
const output=process.argv[2]||'tmp/cherry.png'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true})
try{
 const page=await browser.newPage()
 const x=await page.evaluate('('+cherryAtlas.toString()+')().toDataURL("image/png")')
 mkdirSync(dirname(output),{recursive:true})
 writeFileSync(output,Buffer.from(x.split(',')[1],'base64'))
 if(process.argv.includes('--sample')){
  const v=await page.evaluate('('+cherryAtlas.toString()+')(194).toDataURL("image/png")')
  writeFileSync('tmp/cherry-preview.png',Buffer.from(v.split(',')[1],'base64'))
 }
}finally{await browser.close()}
