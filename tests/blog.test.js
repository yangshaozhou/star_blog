import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {blog} from '../server.js'
import {seed} from '../seed.js'
import {displayRecord,esc,models} from '../public/model.js'
import {nearestSlide,slideOffset} from '../public/carousel.js'

async function fixture(t){
 const dir=mkdtempSync(join(import.meta.dirname,'scratch-'))
 const file=join(dir,'fixture.sqlite')
 let app,base
 const close=async()=>{if(app?.listening){app.close();app.closeAllConnections();await once(app,'close')}}
 t.after(async()=>{await close();rmSync(dir,{recursive:true,force:true})})
 async function restart(){
   await close()
   app=blog(file)
   app.listen(0,'127.0.0.1')
   await once(app,'listening')
   assert.equal(app.address().address,'127.0.0.1')
   base='http://127.0.0.1:'+app.address().port
 }
 await restart()
 const get=(p,options)=>fetch(base+p,options)
 async function call(p,obj,expected=200,method=obj?'POST':'GET'){
   const res=await get('/api/'+p,{method,headers:{origin:base,'x-blog':'local'},body:Buffer.isBuffer(obj)?obj:JSON.stringify(obj)})
   const data=await res.json()
   assert.equal(res.status,expected,p+' '+(data.error||''))
   return data
 }
 const admin=async()=> (await call('admin')).items
 const item=async id=>(await admin()).find(r=>r.id===id)
 const visible=async id=>(await call('data')).find(r=>r.id===id)
 const save=async obj=>(await call('admin/item',obj)).id
 const remove=async(id,status=200)=>call('admin/item',await item(id),status,'DELETE')
 const challenge=async()=>{
   const {id,question}=await call('challenge')
   const [a,b]=question.match(/\d+/g).map(Number)
   return {token:id,answer:a+b}
 }
 return {get,call,admin,item,visible,save,remove,challenge,restart}
}

test('本机服务提供静态模块与深链，数据库和项目文件不公开',async t=>{
 const {get,admin,restart}=await fixture(t)
 for(const url of ['/','/category/photo/','/82051/','/admin/','/think/logos/','/?s=test']){
   assert.match(await (await get(url)).text(),/type="module" src="\/app.js"/)
 }
 for(const path of ['/ui.js','/app.js','/admin.js','/carousel.js','/panel.js','/model.js','/map.js','/style.css','/img/logo.svg']){
   const res=await get(path)
   assert.equal(res.status,200)
   assert.doesNotMatch(res.headers.get('content-type'),/html/)
 }
 for(const path of ['/data/blog.sqlite','/package.json','/server.js','/seed.js','/fake.pptx'])assert.equal((await get(path)).status,404)
 const before=await admin()
 await restart()
 assert.deepEqual(await admin(),before)
})
test('拒绝缺少本机请求头、跨源写入和不安全链接',async t=>{
 const {get,call}=await fixture(t)
 assert.equal((await get('/api/admin')).status,403)
 assert.equal((await get('/api/view',{method:'POST',headers:{origin:'https://example.invalid','x-blog':'local'},body:'{}'})).status,403)
 for(const url of ['javascript:alert(1)','//example.invalid','data:text/html,hi'])await call('admin/item',{type:'friend',name:'x',group:'y',url},400)
 assert.equal(esc('<b>"&</b>'),'&lt;b&gt;&quot;&amp;&lt;/b&gt;')
})
test('后台可保存每一类初始内容，拒绝过期修订',async t=>{
 const {admin,save,item,call}=await fixture(t)
 const records=await admin()
 assert.deepEqual(new Set(records.map(r=>r.type)),new Set(Object.keys(models)))
 for(const row of records){
   await save(displayRecord(row))
   assert.equal((await item(row.id)).rev,2)
 }
 await call('admin/item',records[0],409)
})
test('分类、文章、草稿、发布、浏览量、订阅及删除关联保护',async t=>{
 const {save,call,remove,visible,item,restart,get}=await fixture(t)
 const cat={type:'category',slug:'test',section:'word',name:'新分类'}
 const id=await save(cat)
 await call('admin/item',cat,400)
 const post=await save({type:'post',category:id,title:'新文章 & 书',date:'2025-01-01T10:15',color:'#123456',kind:'aside',draft:true})
 assert.equal(await visible(post),undefined)
 await call('view',{id:post},404)
 assert.doesNotMatch(await (await get('/feed.xml')).text(),/新文章/)
 await save({...await item(post),draft:false})
 await remove(id,409)
 await call('view',{id:post})
 await restart()
 assert.equal((await visible(post)).views,1)
 assert.match(await (await get('/feed.xml')).text(),/新文章 &amp; 书/)
 await remove(post);await remove(id)
 assert.equal(await item(post),undefined)
})
test('验证码一次有效，评论、留言、回复和待审核内容隔离，邮箱不公开',async t=>{
 const {challenge,call,save,visible,item,restart,remove}=await fixture(t)
 const comment={target:0,name:'测试访客',body:'留言😀',email:'qa@example.invalid'}
 await call('comment',{...comment,...await challenge(),answer:-1},400)
 await save({...await item(1),moderate:true})
 const data={...comment,...await challenge()}
 const {id,pending}=await call('comment',data)
 assert.equal(pending,true)
 await call('comment',data,400)
 assert.equal(await visible(id),undefined)
 await save({...await item(id),pending:false,featured:true})
 const reply=await call('comment',{...comment,parent:id,...await challenge()})
 await save({...await item(reply.id),pending:false})
 await restart()
 assert.equal((await visible(reply.id)).parent,String(id))
 assert.equal((await visible(id)).email,undefined)
 assert.equal((await item(id)).email,comment.email)
 await remove(id,409)
 await save({...await item(id),pending:true})
 assert.equal(await visible(reply.id),undefined)
 await save({...await item(1),moderate:false})
 for(const target of [82051,100]){
   const entry=await call('comment',{...comment,target,...await challenge()})
   assert.equal((await visible(entry.id)).body,comment.body)
 }
})
test('友链申请必须审核，批量动态去重、原子拒绝和隐藏',async t=>{
 const {call,save,challenge,item,visible,admin,restart}=await fixture(t)
 const {id}=await call('apply',{name:'示例',url:'https://example.invalid/',pending:false,...await challenge()})
 assert.equal(await visible(id),undefined)
 const row={title:'测试',date:'2026-10-01',url:'https://example.invalid/a'}
 const batch={friend:id,entries:[row,row]}
 await call('admin/import',{friend:id,entries:[row,{...row,url:'bad'}]},400)
 assert.equal((await call('admin/import',batch)).inserted,1)
 assert.equal((await call('admin/import',batch)).inserted,0)
 const entry=(await admin()).find(r=>r.friend==id)
 assert.equal(await visible(entry.id),undefined)
 await save({...await item(id),pending:false})
 await restart()
 assert.equal((await visible(entry.id)).title,'测试')
})
test('上传图片与音频、重启、范围请求、文件类型校验和引用保护',async t=>{
 const {get,call,save,item,restart}=await fixture(t)
 const bytes=readFileSync(new URL('../public/img/2.jpg',import.meta.url))
 await call('admin/media',Buffer.from('<html>'),415)
 const {id}=await call('admin/media?name=test.jpg',bytes)
 const url='/media/'+id
 const song=Buffer.from(await (await get('/sound/1.wav')).arrayBuffer())
 const audio=await call('admin/media?name=sound.wav',song)
 const row=await item(82051)
 await call('admin/item',{...row,cover:'/media/'+audio.id},400)
 await call('admin/item',{...row,cover:'/img/missing.jpg'},400)
 await save({...row,cover:url,gallery:url,playlist:'海浪|测试|/media/'+audio.id})
 await restart()
 assert.deepEqual(Buffer.from(await (await get(url)).arrayBuffer()),bytes)
 const res=await get('/media/'+audio.id,{headers:{range:'bytes=0-43'}})
 assert.equal(res.status,206)
 assert.deepEqual(Buffer.from(await res.arrayBuffer()),song.subarray(0,44))
 await call('admin/media',{id},409,'DELETE')
 await save({...row,rev:2})
 await call('admin/media',{id},200,'DELETE')
 assert.equal((await get(url)).status,404)
})
test('旧示例仅展示时兼容，用户另存的曲风与正文保持原样',()=>{
 const old={...seed().find(r=>r.id===510),rev:1,genre:'日常'}
 assert.equal(displayRecord(old).genre,'电子')
 assert.equal(old.genre,'日常')
 assert.equal(displayRecord({...old,rev:2}).genre,'日常')
 assert.equal(displayRecord({...old,genre:'蓝调'}).genre,'蓝调')
})
for(const width of [390,670]){
 test(width+'px 卡片以首项为原点，24px 内边距不触发下一项',()=>{
   const step=width-48+16
   const cards=[0,1,2].map(i=>({offsetLeft:24+i*step}))
   assert.equal(slideOffset(cards,0),0)
   assert.equal(nearestSlide(cards,24),0)
   for(const i of [0,1,2,1,0]){
     assert.equal(slideOffset(cards,i),i*step)
     assert.equal(nearestSlide(cards,i*step+.5),i)
   }
 })
}
