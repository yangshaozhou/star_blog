// Standalone Chromium rendering check. Use only an installed executable and
// an empty disposable profile. No DevTools connection or existing profile.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {servePages} from '../preview-pages.js'
const chrome=process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const page=`<!doctype html><meta charset="utf-8">
<iframe src="/star_blog/" width="1280" height="800"></iframe>
<iframe src="/star_blog/category/word/" width="390" height="844"></iframe>
<iframe src="/star_blog/82051/" width="390" height="844"></iframe>
<output></output>
<script type="module">
const frames=[...document.querySelectorAll('iframe')]
const out=document.querySelector('output')
window.addEventListener('load',async()=>{
 try{
  const motion=await import('/star_blog/motion.js?v=3')
  for(let i=0;i<60&&frames.some(f=>!f.contentDocument.querySelector('main h1'));i++){
    await new Promise(resolve=>setTimeout(resolve,25))
  }
  const checks=frames.map((f,i)=>{
   const w=f.contentWindow,d=f.contentDocument
   const title=d.querySelector('main h1')
   if(!title||!title.innerText.trim())throw Error('missing title '+i+' '+d.body.innerText.slice(0,150))
   const element=d.querySelector(['.planet i','.photo img','.posthead h1'][i])
   const css=w.getComputedStyle(element)
   return [w.matchMedia('(prefers-reduced-motion: reduce)').matches,css.animationName,css.transitionDuration,w.getComputedStyle(title).animationName,d.querySelectorAll('.rise-card').length,d.documentElement.scrollWidth<=w.innerWidth]
  })
  out.textContent=JSON.stringify([motion.scrollBehavior(),...checks])
 }catch(e){out.textContent=e.message}
})
</script>`
const server=createServer((req,res)=>{
 if(req.url!=='/assert')return servePages(req,res)
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
 res.end(page)
})
const dir=mkdtempSync(join(import.meta.dirname,'scratch-chrome-'))
try{
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const {stdout}=await promisify(execFile)(chrome,['--headless','--disable-background-networking','--no-first-run','--no-default-browser-check','--disable-sync','--disable-extensions','--disable-component-update','--user-data-dir='+dir,'--force-prefers-reduced-motion','--virtual-time-budget=2500','--dump-dom','http://127.0.0.1:'+server.address().port+'/assert'],{timeout:35000,maxBuffer:1024*1024})
 const result=stdout.match(/<output>(.*?)<\/output>/)?.[1]
 console.log('Reduced motion:',result)
 assert.deepEqual(JSON.parse(result),['instant',...Array(3).fill([true,'none','0s','none',0,true])])
}finally{
 server.close()
 server.closeAllConnections()
 rmSync(dir,{recursive:true,force:true,maxRetries:4})
}
