import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {base,routes} from '../docs/hosting.js'
import {site,asset,localPath,mediaURLs} from '../docs/paths.js'
import {seed} from '../docs/seed.js'
const docs=new URL('../docs/',import.meta.url)

test('Pages 首页、后台、文章和各类深链都有静态入口',()=>{
 for(const path of ['/','/admin/','/category/word/','/think/logos/',...seed().filter(r=>r.type==='post').map(r=>'/'+r.id+'/')]){
   assert.ok(routes.includes(path))
   assert.equal(site(path),base+path)
 }
 for(const path of routes){
   const html=readFileSync(new URL('.'+path+'index.html',docs),'utf8')
   assert.ok(html.includes('src="'+base+'/app.js"'))
   assert.ok(html.includes('href="'+base+'/style.css"'))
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
test('Pages 产物无数据库和演示外的私有文件，内置资源完整',()=>{
 for(const file of readdirSync(docs,{recursive:true}))assert.doesNotMatch(file,/\.sqlite|\.pptx|\.env|^data\//i)
 for(const file of ['.nojekyll','feed.xml','admin.js','seed.js','demo.js','hosting.js','sound/0.wav','sound/1.wav','sound/2.wav']){
   assert.ok(existsSync(new URL(file,docs)))
 }
 for(const file of ['app.js','ui.js','admin.js','demo.js','model.js','rules.js','map.js','carousel.js','paths.js','style.css']){
   assert.deepEqual(readFileSync(new URL(file,docs)),readFileSync(new URL('../public/'+file,import.meta.url)))
 }
})
