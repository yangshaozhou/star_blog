import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {base,routes} from '../docs/hosting.js'
import {site,asset,localPath,mediaURLs,register} from '../docs/paths.js'
const published=JSON.parse(readFileSync(new URL('../docs/content.json',import.meta.url),'utf8'))
const docs=new URL('../docs/',import.meta.url)

test('Pages 首页、后台、文章和各类深链都有静态入口',()=>{
 for(const path of ['/','/admin/','/category/word/','/think/logos/',...published.items.filter(r=>r.type==='post').map(r=>'/'+r.id+'/')]){
   if(!routes.includes(path))register(path)
   assert.ok(existsSync(new URL('.'+path+'index.html',docs)))
   assert.equal(site(path),base+path)
 }
 for(const path of routes){
   const html=readFileSync(new URL('.'+path+'index.html',docs),'utf8')
   assert.ok(html.includes('src="'+base+'/app.js?v=10"'))
   assert.ok(html.includes('href="'+base+'/style.css?v=10"'))
 }
})
test('新文章的浏览器路由、项目根路径、中文标签和媒体路径',()=>{
 globalThis.location=new URL(site('/912345/#comments'),'https://example.invalid')
 assert.equal(localPath(),'/912345/')
 assert.equal(location.hash,'#comments')
 assert.equal(site('/tag/'+encodeURIComponent('音乐')+'/'),base+'/tag/'+encodeURIComponent('音乐')+'/')
 assert.equal(site('https://example.invalid'), 'https://example.invalid')
 assert.equal(site('#comments'),'#comments')
 mediaURLs.set('/media/42','blob:test')
 assert.equal(asset('/media/42'),'blob:test')
 assert.equal(asset('/img/3.jpg'),base+'/img/3.jpg')
})
test('Pages 产物无数据库和私有文件，内置资源完整',()=>{
 for(const file of readdirSync(docs,{recursive:true}))assert.doesNotMatch(file,/\.sqlite|\.pptx|\.env|^data\//i)
 for(const file of ['.nojekyll','feed.xml','admin.js','content.json','cloud.js','publisher.js','hosting.js','sound/0.wav','sound/1.wav','sound/2.wav']){
   assert.ok(existsSync(new URL(file,docs)))
 }
 for(const file of ['app.js','ui.js','admin.js','cloud.js','publisher.js','model.js','rules.js','map.js','motion.js','carousel.js','panel.js','paths.js','style.css']){
   assert.equal(readFileSync(new URL(file,docs),'utf8').replaceAll('.js?v=10', '.js'),readFileSync(new URL('../public/'+file,import.meta.url),'utf8'))
 }
})

test('线上发布清单中的图片和媒体与实际文件匹配',()=>{
 const {media,items,lastId,lastMedia}=published
 assert.ok(items.every(r=>!r.pending&&!r.draft&&!r.email&&r.id<=lastId))
 for(const m of media){
   const file=readdirSync(new URL('uploads/',docs)).find(name=>name.startsWith(m.id+'.'))
   assert.ok(file&&m.id<=lastMedia)
   assert.equal(readFileSync(new URL('uploads/'+file,docs)).length,m.size)
 }
 for(const match of JSON.stringify(items).matchAll(/\/media\/(\d+)/g)){
   assert.ok(media.some(m=>m.id===Number(match[1])))
 }
})
