import test from 'node:test'
import assert from 'node:assert/strict'
import {leadPosts} from '../public/carousel.js'
const match=matches=>Object.assign(new EventTarget(),{matches})
const reduce=match(false),fine=match(true)
globalThis.matchMedia=q=>q.includes('reduced-motion')?reduce:fine
const {initMotion,inBlog,offset,rememberScroll,revealCards,scrollBehavior,trackWords,wordProgress}=await import('../public/motion.js')
const from=new URL('https://example.org/star_blog/')
test('只标记站内文档跳转，排除锚点、后台、文件和其他项目',()=>{
 for(const href of ['category/word/','?s=山','?route=%2Fnew%2F','82051/#comments']){
   assert.ok(inBlog(from,href,'/star_blog'),href)
 }
 for(const href of ['#comments','./','admin/','feed.xml','uploads/1.jpg','/star_blog2/','//other.example/','mailto:hello@example.org']){
   assert.equal(inBlog(from,href,'/star_blog'),false,href)
 }
 assert.ok(inBlog(new URL('http://127.0.0.1:3788/'),'/80364/',''))
})
test('指针中心无偏移，边缘有上限，空区域不产生无效值',()=>{
 assert.deepEqual([0,120,220,320,600].map(x=>offset(x,120,200,16)),[-16,-16,0,16,16])
 assert.equal(offset(90,100,0,10),0)
})
function fire(target,name,props={}){
 const ev=Object.assign(new Event(name,{cancelable:true}),props)
 target.dispatchEvent(ev)
 return ev
}
test('单帧合并移动，离开、触摸、减弱动态和缓存恢复时清除位移，不重复绑定或取消导航',()=>{
 const classes=new Set(),frames=new Map(),layer={style:{removeProperty(k){delete this[k]}}}
 const area={matches:selector=>selector==='.hero',querySelector:()=>layer,contains:()=>false,getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})}
 const root=Object.assign(new EventTarget(),{closest:()=>area,querySelector:()=>area})
 globalThis.location=from
 globalThis.document=Object.assign(new EventTarget(),{body:{classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)}}})
 globalThis.window=Object.assign(new EventTarget(),{navigation:new EventTarget()})
 globalThis.requestAnimationFrame=fn=>{frames.set(fn,fn);return fn}
 globalThis.cancelAnimationFrame=id=>frames.delete(id)
 initMotion(root,'/star_blog')
 initMotion(root,'/star_blog')
 const move=(x,pointerType='mouse')=>fire(root,'pointermove',{pointerType,clientX:x,clientY:50})
 move(5);move(50);move(100)
 assert.equal(frames.size,1)
 for(const draw of frames.values())draw()
 frames.clear()
 assert.equal(layer.style.translate,'16px 0px')
 fire(root,'pointerout')
 assert.equal(layer.style.translate,undefined)
 // Staying on the whitespace outside a card must never queue a null target.
 root.closest=()=>null
 move(20);move(30)
 assert.equal(frames.size,0)
 root.closest=()=>area
 move(75);move(44,'touch')
 assert.equal(frames.size,0)
 move(30);fire(window,'pagehide')
 assert.equal(frames.size,0)
 const nav={signal:new AbortController().signal,destination:{url:'https://example.org/star_blog/82051/'}}
 for(const props of [{hashChange:true},{downloadRequest:'cover'},{destination:{sameDocument:true}},{destination:{url:'https://outside.example/'}}]){
   fire(window.navigation,'navigate',{...nav,...props})
   assert.equal(classes.size,0)
 }
 assert.equal(fire(window.navigation,'navigate',nav).defaultPrevented,false)
 assert.ok(classes.has('departing'))
 fire(window,'pageshow')
 assert.equal(classes.size,0)
 reduce.matches=true
 fire(reduce,'change');move(75)
 fire(window.navigation,'navigate',nav)
 assert.equal(frames.size,0)
 assert.equal(classes.size,0)
 assert.equal(scrollBehavior(),'instant')
 reduce.matches=false
 assert.equal(scrollBehavior(),'smooth')
})
test('卡片只在进入视口时播放一次，键盘焦点跳过，动效偏好变化后断开观察',()=>{
 let notify
 const watching=new Set(),shown=[]
 globalThis.window=globalThis
 globalThis.IntersectionObserver=class{
   constructor(cb){notify=cb}
   observe(el){watching.add(el)}
   unobserve(el){watching.delete(el)}
   disconnect(){watching.clear()}
 }
 const cards=Array.from({length:4},(_,index)=>({getBoundingClientRect:()=>({bottom:-10}),matches:()=>index===2,style:{setProperty(k,v){this[k]=v}},classList:{add(){shown.push(index)}}}))
 revealCards(Object.assign(new EventTarget(),{querySelectorAll:()=>cards}))
 assert.equal(watching.size,4)
 notify(cards.map((target,i)=>({target,isIntersecting:i<3})))
 assert.deepEqual(shown,[0,1])
 assert.equal(cards[1].style['--delay'],'45ms')
 assert.equal(watching.size,1)
 reduce.matches=true
 fire(reduce,'change')
 assert.equal(watching.size,0)
})

test('滚动恢复只作用于同一历史条目，已有位置、锚点和刷新都保留原行为',()=>{
 const store=new Map(),restored=[]
 globalThis.sessionStorage={getItem:key=>store.get(key),setItem:(key,val)=>store.set(key,val)}
 globalThis.history={scrollRestoration:'auto'}
 globalThis.scrollTo=opts=>restored.push(opts)
 globalThis.location=new URL(from)
 let type='navigate'
 globalThis.performance={getEntriesByType:()=>[{type}]}
 function visit(key,y){
   globalThis.window=Object.assign(new EventTarget(),{navigation:{currentEntry:{key}}})
   globalThis.scrollY=y
   rememberScroll('/star_blog')
 }
 visit('a',729.5)
 fire(window,'pagehide')
 type='reload'
 visit('a',0)
 type='back_forward'
 visit('b',0)
 visit('a',35)
 location.hash='#comments'
 visit('a',0)
 assert.deepEqual(restored,[])
 location.hash=''
 visit('a',0)
 assert.deepEqual(restored,[{top:729.5,behavior:'instant'}])
})

test('首页特写最多四篇，置顶优先，排除草稿、无封面文章和瞬间',()=>{
 const posts=Array.from({length:9},(_,i)=>({id:i,type:'post',cover:'/img/1.jpg'}))
 posts[0].draft=true
 posts[1].cover=''
 posts[2].type='moment'
 posts[4].pinned=true
 posts[7].pinned=true
 assert.deepEqual(leadPosts(posts).map(r=>r.id),[4,7,3,5])
 assert.deepEqual(leadPosts(posts.slice(0,3)),[])
 assert.deepEqual(posts.map(r=>r.id),[0,1,2,3,4,5,6,7,8])
})

test('英文背景字从视口下沿到内容区中点缩放，范围外保持端点',()=>{
 for(const [viewport,height] of [[720,256],[844,78],[720,142],[720,24]]){
   const end=(viewport+72-height)/2
   assert.deepEqual([viewport+1,viewport,(viewport+end)/2,end,end-50].map(top=>wordProgress(top,height,viewport)),[0,0,.5,1,1])
 }
})
test('滚动兼容模式逐帧合并，支持回滚、减弱动态和历史恢复',()=>{
 const frames=[],writes=[]
 let top=720
 const word={offsetTop:0,offsetHeight:256,offsetParent:{getBoundingClientRect:()=>({top})},
   style:{getPropertyValue:()=>writes.at(-1),setProperty:(k,v)=>{assert.equal(k,'--word-delay');writes.push(v)}}}
 const root={querySelectorAll:()=>[word]}
 globalThis.window=new EventTarget()
 globalThis.innerHeight=720
 globalThis.requestAnimationFrame=fn=>frames.push(fn)
 reduce.matches=false
 window.CSS={supports:()=>true}
 trackWords(root)
 assert.equal(writes.length,0)
 window.CSS={supports:()=>false}
 trackWords(root)
 assert.equal(parseFloat(writes.at(-1)),0)
 top=494
 fire(window,'scroll');fire(window,'scroll')
 assert.equal(frames.length,1)
 frames.shift()()
 top=268
 fire(window,'scroll');frames.shift()()
 top=494
 fire(window,'pageshow');frames.shift()()
 assert.deepEqual(writes.slice(1).map(v=>parseFloat(v)),[-.5,-1,-.5])
 reduce.matches=true
 fire(reduce,'change');fire(window,'scroll')
 assert.equal(frames.length,0)
 reduce.matches=false
 fire(reduce,'change');frames.shift()()
 assert.equal(writes.length,4)
})
