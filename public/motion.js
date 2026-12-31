// Everything here is decorative. Links, history, scroll restoration and focus
// remain browser-owned, including when a document is restored from bfcache.
export const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export const scrollBehavior=()=>reduced.matches?'instant':'smooth'

export function offset(point,start,length,limit){
 if(!length)return 0
 return Math.round(limit*Math.max(-1,Math.min(1,2*(point-start)/length-1)))
}

export function inBlog(from,to,base){
 const url=new URL(to,from)
 if(!/^https?:$/.test(url.protocol)||url.origin!==from.origin||!url.pathname.startsWith(base+'/'))return false
 const path=url.searchParams.get('route')||url.pathname.slice(base.length)
 return path.endsWith('/')&&!/^\/admin(?:\/|$)/.test(path)&&
   (from.pathname!==url.pathname||from.search!==url.search)
}

// A single pending frame covers all pointer events since the previous paint.
// Only the art moves. Hitboxes and the native cursor stay in place.
export function trackPointer(root){
 const fine=matchMedia('(hover: hover) and (pointer: fine) and (min-width: 901px)')
 const region='.hero,.photo,.spot-image'
 let frame=0,area,layer,x,y
 function clear(){
   if(frame)cancelAnimationFrame(frame)
   frame=0
   layer?.style.removeProperty('translate')
   layer=area=null
 }
 function draw(){
   frame=0
   if(!area)return
   const box=area.getBoundingClientRect()
   const hero=area.matches('.hero')
   layer.style.translate=offset(x,box.left,box.width,hero?16:6)+'px '+
     offset(y,box.top,box.height,hero?11:5)+'px'
 }
 function move(event){
   if(event.pointerType!=='mouse'||event.buttons||!fine.matches||reduced.matches)return clear()
   const next=event.target.closest(region)
   if(!next||next.matches('.show-post .hero'))return clear()
   if(area!==next){
     clear()
     layer=next.querySelector('.planet,img')
     if(!layer)return
     area=next
   }
   x=event.clientX;y=event.clientY
   if(!frame)frame=requestAnimationFrame(draw)
 }
 if(!root.querySelector(region))return
 root.addEventListener('pointermove',move,{passive:true})
 root.addEventListener('pointerout',event=>{
   if(area&&!area.contains(event.relatedTarget))clear()
 },{passive:true})
 root.addEventListener('pointercancel',clear)
 root.addEventListener('pointerdown',clear,{passive:true})
 window.addEventListener('blur',clear)
 window.addEventListener('pagehide',clear)
 document.addEventListener('visibilitychange',clear)
 document.addEventListener('keydown',clear)
 fine.addEventListener('change',clear)
 reduced.addEventListener('change',clear)
}

// Match view(block 72px 0px), from first contact at the bottom edge
// to the midpoint of the viewport below the header. Never measure a
// transformed word: its changing height would feed back into its progress.
export function wordProgress(top,height,viewport){
 const distance=(viewport-72+height)/2
 return distance>0?Math.min(1,Math.max(0,(viewport-top)/distance)):1
}

export function trackWords(root){
 if(window.CSS?.supports('animation-timeline:view(block 72px 0px)')&&
    window.CSS.supports('animation-range:cover 0% contain 50%'))return
 const words=[...root.querySelectorAll('.group-title>span,.index .heading>small')]
 if(!words.length)return
 let frame=0
 function update(){
   frame=0
   if(reduced.matches)return
   const delays=words.map(word=>{
     const parent=word.offsetParent
     if(!parent)return '-1s'
     const top=parent.getBoundingClientRect().top+word.offsetTop
     const progress=wordProgress(top,word.offsetHeight,innerHeight)
     return (-progress).toFixed(5)+'s'
   })
   words.forEach((word,i)=>{
     if(word.style.getPropertyValue('--word-delay')!==delays[i])
       word.style.setProperty('--word-delay',delays[i])
   })
 }
 function schedule(){
   if(!frame&&!reduced.matches)frame=requestAnimationFrame(update)
 }
 window.addEventListener('scroll',schedule,{passive:true})
 window.addEventListener('resize',schedule)
 window.addEventListener('pageshow',schedule)
 reduced.addEventListener('change',schedule)
 update()
}

export function revealCards(root){
 // No pre-hidden elements. A missed intersection can never hide a link.
 if(reduced.matches||!window.IntersectionObserver)return
 function enter(target,i){
   if(reduced.matches||target.matches(':focus-within'))return
   target.style.setProperty('--delay',Math.min(i,3)*45+'ms')
   target.classList.add('rise-card')
 }
 const observer=new IntersectionObserver(entries=>{
   let i=0
   for(const {target,isIntersecting} of entries){
     if(!isIntersecting)continue
     observer.unobserve(target)
     enter(target,i++)
   }
 },{rootMargin:'24px 0px'})
 // Seed the first viewport before paint to avoid a full-opacity frame followed
 // by a fade. Limit the layout read to the leading batch, then do all writes.
 const items=[...root.querySelectorAll('.grid > .cover,.grid > .tile,.grid > .record,.spot,.group-title>h2,.group-title>p,.heading>h2,#comments > .comment,.recent > .tile')]
 const first=items.slice(0,10).filter(item=>{
   const box=item.getBoundingClientRect()
   return box.bottom>0&&box.top<innerHeight&&box.right>0&&box.left<innerWidth
 })
 first.forEach(enter)
 for(const item of items)if(!first.includes(item))observer.observe(item)
 root.addEventListener('animationend',event=>{
   if(event.animationName==='card-in')event.target.classList.remove('rise-card')
 })
 reduced.addEventListener('change',()=>observer.disconnect(),{once:true})
 return observer
}

// A new document may finish its data fetch after the browser has already tried
// to restore scroll against an empty shell. Keep a bounded, tab-local fallback
// keyed by history entry (not URL). Don't replace history state or override a
// native restore, a fragment target, a reload or a bfcache resume.
export function rememberScroll(base){
 const nav=window.navigation
 if(!nav?.currentEntry?.key||location.hash||history.scrollRestoration==='manual')return
 const storageKey='blog-scroll:'+base
 const key=nav.currentEntry.key
 const positions=()=>JSON.parse(sessionStorage.getItem(storageKey)||'[]')
 window.addEventListener('pagehide',()=>{
   try{
     const saved=positions().filter(([id])=>id!==key).slice(-29)
     saved.push([key,scrollY])
     sessionStorage.setItem(storageKey,JSON.stringify(saved))
   }catch{/* Private browsing can disable storage. */}
 })
 if(performance.getEntriesByType('navigation')[0]?.type!=='back_forward')return
 try{
   const y=positions().find(([id])=>id===key)?.[1]
   if(y>0&&!scrollY)scrollTo({top:y,behavior:'instant'})
 }catch{/* Native history restoration remains enabled. */}
}

const initialized=new WeakSet()
export function initMotion(root,base){
 if(!root.addEventListener||initialized.has(root))return
 initialized.add(root)
 rememberScroll(base)
 trackPointer(root)
 const cards=revealCards(root)
 // Observe actual navigations instead of intercepting click events. The accent
 // line fades on its own even if the server is slow or a navigation fails.
 const clear=()=>document.body.classList.remove('departing')
 window.navigation?.addEventListener('navigate',event=>{
   if(reduced.matches||event.hashChange||event.downloadRequest!=null||
     event.destination.sameDocument||!inBlog(location,event.destination.url,base))return
   document.body.classList.add('departing')
   event.signal.addEventListener('abort',clear,{once:true})
 })
 window.navigation?.addEventListener('navigateerror',clear)
 window.addEventListener('pagehide',clear)
 window.addEventListener('pageshow',clear)
 return cards
}
