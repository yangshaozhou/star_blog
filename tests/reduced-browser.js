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
  const motion=await import('/star_blog/motion.js?v=6')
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
  const w=frames[0].contentWindow,d=w.document
  const trigger=d.querySelector('.ticker-trigger'),panel=d.querySelector('.moment-popover')
  // Check hit testing on the very first frame, before the visual clip
  // reaches the first row. Repeat with more space below than above.
  const ticker=[]
  for(const y of [0,400]){
   w.scrollTo({top:y,behavior:'instant'})
   const b=trigger.getBoundingClientRect()
   trigger.click()
   const p=panel.getBoundingClientRect()
   const hit=d.elementFromPoint(p.left+p.width/2,p.top+22)
   ticker.push([p.top<b.top,p.top>=63,Math.abs(p.bottom-b.bottom)<1,panel.contains(hit)])
   panel.querySelector('button').click()
  }
  w.scrollTo({top:0,behavior:'instant'})
  const buttons=[...d.querySelectorAll('.dots button')]
  const slides=[]
  for(const button of buttons.slice(1)){
   button.click()
   const current=d.querySelector('.feature-frame.current')
   const img=current.querySelector('img')
   const bounds=current.querySelector('.feature-image').getBoundingClientRect()
   const article=d.querySelector('.feature-copy h2 a')
   const feedback=d.querySelector('.feature-count')
   slides.push([bounds.left===0&&bounds.top===0&&bounds.width===w.innerWidth&&bounds.height===w.innerHeight,
     new URL(img.src).pathname.startsWith('/star_blog/'),article.pathname.startsWith('/star_blog/')&&feedback.pathname===article.pathname,
     d.querySelector('.ticker').hidden&&d.querySelector('.intro').inert,
     d.querySelectorAll('.feature-frame.current').length===1&&button.ariaCurrent==='true',
     !motion.reduced.matches||w.getComputedStyle(img).transitionDuration==='0s'])
  }
  d.querySelector('.actions [data-do=next]').click()
  const restored=!d.querySelector('.ticker').hidden&&!d.querySelector('.intro').inert&&!d.querySelector('.feature-frame.current')
  out.textContent=JSON.stringify({motion:[motion.scrollBehavior(),...checks],ticker,slides,restored})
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
 for(const reduced of [false,true]){
   const args=['--headless','--disable-background-networking','--no-first-run','--no-default-browser-check',
     '--disable-sync','--disable-extensions','--disable-component-update','--user-data-dir='+dir,'--window-size=1440,1000',
     '--virtual-time-budget=2500','--dump-dom','http://127.0.0.1:'+server.address().port+'/assert']
   if(reduced)args.unshift('--force-prefers-reduced-motion')
   const {stdout}=await promisify(execFile)(chrome,args,{timeout:35000,maxBuffer:1024*1024})
   const result=stdout.match(/<output>(.*?)<\/output>/)?.[1]
   console.log(reduced?'Reduced motion:':'Default motion:',result)
   const {motion,ticker,slides,restored}=JSON.parse(result)
   assert.equal(restored,true)
   assert.deepEqual(slides,Array(4).fill([true,true,true,true,true,true]))
   assert.deepEqual(ticker,Array(2).fill([true,true,true,true]))
   if(reduced)assert.deepEqual(motion,['instant',...Array(3).fill([true,'none','0s','none',0,true])])
 }
}finally{
 server.close()
 server.closeAllConnections()
 rmSync(dir,{recursive:true,force:true,maxRetries:4})
}
