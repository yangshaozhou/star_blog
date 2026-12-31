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
  const motion=await import('/star_blog/motion.js?v=10')
  for(let i=0;i<60&&frames.some(f=>!f.contentDocument.querySelector('main h1'));i++){
    await new Promise(resolve=>setTimeout(resolve,25))
  }
  const checks=frames.map((f,i)=>{
   const w=f.contentWindow,d=f.contentDocument
   if(d.querySelector('header a[href*="/admin/"],footer a[href*="/admin/"]'))throw Error('unexpected admin link')
   const title=d.querySelector('main h1')
   if(!title||!title.innerText.trim())throw Error('missing title '+i+' '+d.body.innerText.slice(0,150))
   const element=d.querySelector(['.planet i','.photo img','.posthead h1'][i])
   const css=w.getComputedStyle(element)
   return [w.matchMedia('(prefers-reduced-motion: reduce)').matches,css.animationName,css.transitionDuration,w.getComputedStyle(title).animationName,d.querySelectorAll('.rise-card').length,d.documentElement.scrollWidth<=w.innerWidth]
  })
  const w=frames[0].contentWindow,d=w.document
  const word=d.querySelector('.group-title>span')
  const style=w.getComputedStyle(word)
  const zoom=[style.animationName,style.animationTimeline,style.pointerEvents,
    [...d.querySelectorAll('.group-title>span,.heading>small')].every(x=>w.getComputedStyle(x).animationName===style.animationName)]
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
  const slides=[],glass=[]
  for(const button of buttons.slice(1)){
   button.click()
   const current=d.querySelector('.feature-frame.current')
   const img=current.querySelector('img')
   const bounds=current.querySelector('.feature-image').getBoundingClientRect()
   const article=d.querySelector('.feature-copy h2 a')
   const feedback=d.querySelector('.feature-count')
   const readers=[...d.querySelectorAll('.reader')]
   if(readers.length){
     const reader=readers.at(-1)
     reader.dispatchEvent(new w.PointerEvent('pointerover',{pointerType:'mouse',bubbles:true}))
     const surface=d.querySelector('.reader-note'),style=w.getComputedStyle(surface)
     const layout=surface.offsetWidth===surface.parentElement.offsetWidth&&surface.offsetHeight===240
     const shown=!surface.inert&&surface.querySelector('p').textContent.length>0
     const sameLink=surface.querySelector('a').href===reader.href
     const frosted=style.backdropFilter.includes('blur(12px)')&&style.backgroundColor==='rgba(255, 255, 255, 0.05)'
     reader.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
     const closed=surface.inert
     const touch=new w.PointerEvent('click',{bubbles:true,cancelable:true,pointerType:'touch',detail:1})
     reader.dispatchEvent(touch)
     const touchPreview=touch.defaultPrevented&&!surface.inert
     d.body.dispatchEvent(new w.PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}))
     const outside=surface.inert
     reader.focus({preventScroll:true})
     const keyPreview=!surface.inert&&reader.getAttribute('aria-describedby')==='reader-text'
     feedback.focus({preventScroll:true})
     glass.push([layout,shown,sameLink,frosted,closed,touchPreview,outside,keyPreview,surface.inert])
   }
   slides.push([bounds.left===0&&bounds.top===0&&bounds.width===w.innerWidth&&bounds.height===w.innerHeight,
     new URL(img.src).pathname.startsWith('/star_blog/'),article.pathname.startsWith('/star_blog/')&&feedback.pathname===article.pathname,
     d.querySelector('.ticker').hidden&&d.querySelector('.intro').inert,
     d.querySelectorAll('.feature-frame.current').length===1&&button.ariaCurrent==='true',
     !motion.reduced.matches||w.getComputedStyle(img).transitionDuration==='0s'])
  }
  d.querySelector('.actions [data-do=next]').click()
  const restored=!d.querySelector('.ticker').hidden&&!d.querySelector('.intro').inert&&!d.querySelector('.feature-frame.current')
  const activity=frames.map(f=>{
    const page=f.contentDocument,win=f.contentWindow
    const click=cmd=>page.querySelector('[data-do="'+cmd+'"]').click()
    click('panel')
    const box=page.querySelector('#activity'),body=box.querySelector('.panel-body')
    const cards=[...body.querySelectorAll('.panel-columns>.panel-card')]
    const rows=box.querySelectorAll('.panel-timeline a')
    const columns=cards.map(card=>card.offsetTop)
    const mobile=win.innerWidth<700
    const layout=mobile?columns[0]<columns[1]&&columns[1]<columns[2]:columns.every(y=>y===columns[0])
    const links=[...box.querySelectorAll('a')].every(a=>a.pathname.startsWith('/star_blog/')&&!a.pathname.includes('/admin/'))
    const watermark=cards.every(c=>c.querySelector(':scope>.ico').getBoundingClientRect().width>0)
    const fit=body.scrollWidth<=body.clientWidth
    const axis=rows.length>0&&win.getComputedStyle(rows[0],'::before').width==='1px'
    const fold=box.querySelector('[data-do=fold]')
    let comments=true
    if(mobile&&fold){
      const strip=box.querySelector('.panel-comments>div')
      const height=strip.offsetHeight
      fold.click()
      comments=strip.offsetHeight>height&&fold.ariaExpanded==='true'
      fold.click()
    }
    const month=box.querySelector('.panel-months button')
    const before=box.querySelector('.panel-calendar h2').textContent
    month?.click()
    const changed=!month||box.querySelector('.panel-calendar h2').textContent!==before
    click('mine')
    const mine=box.querySelector('.panel-personal a[href="/star_blog/82051/"]')!==null
    click('global')
    box.querySelector('input').dispatchEvent(new win.KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
    return [layout,links,watermark,fit,axis,comments,changed,mine,box.hidden&&!page.querySelector('main').inert]
  })
  out.textContent=JSON.stringify({activity,motion:[motion.scrollBehavior(),...checks],ticker,slides,glass,restored,zoom})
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
   const {activity,motion,ticker,slides,glass,restored,zoom}=JSON.parse(result)
   assert.deepEqual(activity,Array(3).fill(Array(9).fill(true)))
   assert.equal(zoom[0],reduced?'none':'word-zoom')
   assert.deepEqual(zoom.slice(2),['none',true])
   if(!reduced)assert.match(zoom[1],/^view\(|^auto$/)
   assert.ok(glass.length>0)
   for(const preview of glass)assert.deepEqual(preview,Array(9).fill(true))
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
