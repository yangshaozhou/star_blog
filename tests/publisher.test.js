import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {publisher,change,serialize,feed} from '../public/publisher.js'
function content(){return JSON.parse(readFileSync(new URL('../docs/content.json',import.meta.url),'utf8'))}
const image={name:'封面.png',mime:'image/png',size:3,content:'YWJj'}
const post={type:'post',title:'山谷 & 远方',date:'2026-12-01T09:45',category:'11',kind:'image',body:'正文',color:'#111122'}

function fixture(user=93390102){
 let commit,tree
 const calls=[]
 const client=publisher(async (path,data,method)=>{
   calls.push([path,data,method])
   if(path==='/user')return {id:user}
   path=path.replace('/repos/yangshaozhou/star_blog','')
   if(!path)return {permissions:{push:true}}
   if(path==='/commits/main')return {sha:'a1',commit:{tree:{sha:'t1'}}}
   if(path==='/contents/docs/content.json?ref=a1')return {content:Buffer.from(serialize(content())).toString('base64')}
   if(path==='/git/ref/heads/main')return {object:{sha:commit||'a1'}}
   if(path==='/git/blobs')return {sha:'photo'}
   if(path.startsWith('/contents/docs/index.html?ref='))return {sha:'shell'}
   if(path==='/git/trees'){tree=data;return {sha:'t2'}}
   if(path==='/git/commits'){assert.deepEqual(data.parents,[commit||'a1']);return {sha:'new'+calls.length}}
   if(path==='/git/refs/heads/main'){assert.equal(method,'PATCH');assert.equal(data.force,false);commit=data.sha;return {}}
   throw Error(path)
 })
 return {client,calls,get tree(){return tree},advance(){commit='another'}}
}
test('未授权访问无法读取管理内容或发布',async()=>{
 const {client,calls}=fixture(1)
 await assert.rejects(client.login(),/所有者/)
 assert.throws(client.read)
 await assert.rejects(client.publish('admin/item',post,'POST','a1'))
 assert.equal(calls.length,1)
})
test('图片、文章、RSS 和公开设置按提交版本发布，媒体被引用时不可删除',async()=>{
 const f=fixture(),c=f.client
 const state=await c.login()
 const m=await c.publish('admin/media',image,'POST',state.sha)
 assert.equal(f.tree.base_tree,'t1')
 assert.ok(f.tree.tree.some(r=>r.path==='docs/uploads/'+m.id+'.png'&&r.sha==='photo'))
 const ref='/media/'+m.id
 const result=await c.publish('admin/item',{...post,body:'![照片]('+ref+')'},'POST',m.sha)
 assert.equal(f.tree.base_tree,'t2')
 assert.ok(f.tree.tree.some(r=>r.sha==='shell'&&r.path==='docs/'+result.id+'/index.html'))
 assert.match(f.tree.tree.find(r=>r.path.endsWith('.xml')).content,/山谷 &amp; 远方/)
 await assert.rejects(c.publish('admin/media',{id:m.id},'DELETE',result.sha),/使用/)
 const settings=state.items.find(r=>r.type==='settings')
 await c.publish('admin/item',{...settings,name:'新站名',avatar:ref},'POST',result.sha)
 assert.match(feed(c.read().items),/新站名/)
 assert.equal(c.read().items.find(r=>r.id===1).avatar,ref)
})
test('遇到其他人先提交时停止，不会覆盖远端',async()=>{
 const f=fixture(),state=await f.client.login()
 f.advance()
 await assert.rejects(f.client.publish('admin/item',post,'POST',state.sha),/远端已有更新/)
 assert.equal(f.tree,undefined)
 assert.deepEqual(f.client.read(),state)
})
test('拒绝草稿、个人邮箱、无效图片引用与非法媒体',()=>{
 for(const partial of [{draft:true},{email:'private@example.invalid'},{pending:true},{cover:'/media/900000'},{body:'![示例](/media/900000)'}]){
   assert.throws(()=>change(content(),'admin/item',{...post,...partial},'POST'))
 }
 assert.throws(()=>change(content(),'admin/media',{...image,mime:'text/html'},'POST'))
 assert.throws(()=>serialize({items:[{draft:true}]}))
})
