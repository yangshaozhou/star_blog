import test from 'node:test'
import assert from 'node:assert/strict'
import {calendar,dashboard,interactions,reading,tagCloud,timeline} from '../public/panel.js'

const posts=[
 {id:22,title:'日记 <2>',date:'2024-02-29T19:00',pinned:true,cover:'/img/1.jpg',summary:'一张<照片>',tags:'故事,故事,雨'},
 {id:21,title:'日记 1',date:'2024-02-29T09:00',tags:'故事，a&b'},
 {id:20,title:'灯笼',date:'2023-12-25',pinned:true}
]
test('文章日历按最新月份打开，闰日合并同一天的文章，支持跨年和回本月',()=>{
 const html=calendar(posts,undefined,'2024-04-01')
 assert.match(html,/href="\/date\/2024-02\/"/)
 assert.equal(html.match(/href="\/date\/2024-02-29\/"/g).length,1)
 assert.match(html,/日记 &lt;2&gt;、日记 1/)
 assert.equal(html.match(/<i><\/i>/g).length,4)
 assert.match(html,/month:2023-12/)
 assert.match(html,/month:2024-04/)
 const dec=calendar(posts,'2023-12','2024-04-01')
 assert.match(dec,/month:2024-02/)
 assert.match(dec,/href="\/date\/2023-12-25\/"/)
})
test('没有文章时保留本月日历和今天的提示，隐藏无效链接',()=>{
 const html=calendar([],undefined,'2025-02-01')
 assert.match(html,/aria-current="date">1</)
 assert.doesNotMatch(html,/<a |<button|>29</)
 assert.equal(tagCloud([]),'')
})
test('热门标签按篇计数，保留中文链接且转义标签和文章内容',()=>{
 const html=tagCloud(posts)
 assert.match(html,new RegExp(encodeURIComponent('故事')+'/".*故事 <small>2</small>'))
 assert.match(html,/a%26b\/">a&amp;b/)
 const pinned=timeline(posts.filter(p=>p.pinned),'flame','置顶文章')
 assert.match(pinned,/一张&lt;照片&gt;/)
 assert.doesNotMatch(pinned,/href="\/21\/"|<照片>|<2>/)
 assert.doesNotMatch(timeline(posts,'paper','最近文章'),/<img/)
})
test('面板统计来自公开数据，最近文章取八条、留言取十二条，不含管理入口',()=>{
 const html=dashboard({posts:[...posts,...posts,...posts],moments:[{}],friends:[],comments:Array(13).fill({}),render:()=>'<i>留言</i>'})
 assert.equal(html.match(/<i>留言<\/i>/g).length,12)
 assert.equal(html.match(/<time /g).length,8+6)
 assert.match(html,/13 条评论/)
 assert.match(html,/9 篇文章/)
 assert.doesNotMatch(html,/admin\/|站点管理/)
})
test('阅读记录只保留最近 16 个不同编号，隐藏已下线文章，清空后保留本人留言和回复',()=>{
 const store=new Map()
 globalThis.sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
 globalThis.localStorage={own:'[5]'}
 try{
   for(let id=1;id<=22;id++)reading(id)
   assert.equal(reading(20).length,16)
   assert.deepEqual(reading().slice(0,3),[20,22,21])
   const view=()=>interactions({posts:posts.slice(1),comments:[{id:5},{id:6,parent:'5'},{id:7}],render:c=>'留言'+c.id})
   assert.match(view(),/灯笼.*日记 1/)
   assert.doesNotMatch(view(),/href="\/22\/"/)
   reading(null)
   assert.match(view(),/留言5留言6/)
   assert.doesNotMatch(view(),/日记 1|留言7|清空阅读记录/)
   globalThis.sessionStorage.getItem=()=>'{'
   assert.deepEqual(reading(),[])
 }finally{
   delete globalThis.sessionStorage
   delete globalThis.localStorage
 }
})
