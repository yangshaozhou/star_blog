// Minimal DOM doubles run the actual module entry and HTML generation. Real
// layout, browser events, media and canvas are checked separately in Chromium.
import test from 'node:test'
import assert from 'node:assert/strict'
import {seed} from '../seed.js'
function node(){
 return {innerHTML:'',style:{setProperty(){}},classList:{toggle(){}},dataset:{},querySelector(){return null}}
}
const elements=Object.fromEntries(['main','#head','#nav','footer','.group'].map(s=>[s,node()]))
globalThis.document={
 body:node(),documentElement:node(),addEventListener(){},
 querySelector:s=>elements[s]||null,querySelectorAll:s=>s==='.group'?[elements[s]]:[]
}
globalThis.window=globalThis
globalThis.localStorage={}
globalThis.matchMedia=()=>({matches:false})
globalThis.scrollY=0
globalThis.addEventListener=()=>{}
const data=seed().map(r=>({...r,rev:1,views:0}))
globalThis.fetch=async path=>{
 assert.equal(path,'/api/data')
 return Response.json(data)
}
const cases=[
 ['/','精选分类导航'],['/category/word/','下一页'],['/category/photo/?page=2','上一页'],
 ['/category/word/note/','随心杂记'],['/category/say/','箴言'],['/archive/','文章归档'],
 ['/date/2026/','2026'],['/moment/','瞬间动态'],['/moment/100/','发表评论'],
 ['/board/','来几句走心的评论吧'],['/friends/','RSS动态聚合'],['/mindful/','走心评论'],
 ['/author/sky/','作者资料'],['/footprint/','id="map"'],['/douban/?kind=Game','大型多人在线'],
 ['/douban/?kind=Music','grid albums'],['/douban/','悬疑'],['/think/logos/','设计说明'],
 ['/think/domain/','云间来信'],['/statement/copyright/?page=2','引用说明'],
 ['/?s=草坡','草坡上的风'],['/?s=无此测试词','搜索结果<sup>0篇'],['/nonexistent/','404']
]
for(const [path,expected] of cases){
 test('前端入口 '+path,async()=>{
   globalThis.location=new URL(path,'http://127.0.0.1')
   elements.main.innerHTML=elements['#head'].innerHTML=elements.footer.innerHTML=''
   const mod=await import('../public/app.js?route='+encodeURIComponent(path))
   await mod.ready
   assert.match(elements['#head'].innerHTML,/开始浏览/)
   assert.ok(elements.main.innerHTML.includes(expected),elements.main.innerHTML.slice(0,250))
   assert.match(elements.footer.innerHTML,/RSS/)
   assert.doesNotMatch(elements['#head'].innerHTML+elements.footer.innerHTML,/站点管理|href="[^"]*\/admin\//)
 })
}

test('首页瞬间面板读取最近动态，保留独立详情和完整列表入口',async()=>{
 globalThis.location=new URL('http://127.0.0.1/')
 const mod=await import('../public/app.js?route=ticker')
 await mod.ready
 const html=elements.main.innerHTML
 assert.match(html,/aria-expanded="false" aria-controls="moment-popover"/)
 assert.match(html,/id="moment-popover"[^>]* inert>/)
 const list=html.split('<ul class="moment-list">')[1].split('</ul>')[0]
 const latest=data.filter(m=>m.type==='moment').sort((a,b)=>b.date.localeCompare(a.date)).slice(0,9)
 assert.equal(list.match(/<li>/g).length,latest.length)
 for(const m of latest){
   assert.ok(list.includes('href="/moment/'+m.id+'/" target="_blank" rel="noopener"'))
   assert.ok(list.includes(m.date.slice(0,10)))
   assert.ok(list.includes(m.body))
 }
 assert.match(html,/href="\/moment\/" class="pill">＋ 查看更多瞬间/)
})
