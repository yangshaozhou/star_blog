// GitHub Pages has no server process. Each visitor edits a private copy of the
// sample content in IndexedDB. Nothing here receives a GitHub credential.
import {base} from './hosting.js'
import {mediaURLs} from './paths.js'
import {check,validate,visible} from './rules.js'
import {seed} from './seed.js'
import {time} from './ui.js'

const challenges=new Map()
function initial(){
 const items=seed().map(row=>({...row,rev:1,views:0})).sort((a,b)=>a.id-b.id)
 return {items,lastId:Math.max(...items.map(row=>row.id)),media:[],lastMedia:0}
}
let database
function connect(){
 return database??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('cloud-journal:'+base,1)
   req.onupgradeneeded=()=>req.result.createObjectStore('site')
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(Error('当前浏览器不允许保存演示数据，请允许本站使用本地存储。'))
 })
}
function loadMedia(media){
 for(const m of media){
   const key='/media/'+m.id
   if(!mediaURLs.has(key))mediaURLs.set(key,URL.createObjectURL(m.file))
 }
}
export async function request(path,data={},method='POST'){
 if(path==='challenge'){
   const a=1+Math.floor(Math.random()*9),b=1+Math.floor(Math.random()*9),id=crypto.randomUUID()
   challenges.clear()
   challenges.set(id,{answer:a+b,expires:Date.now()+300000})
   return {id,question:a+' + '+b+' = ?'}
 }
 const db=await connect()
 // Read/modify/write in one transaction to prevent lost updates between tabs.
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('site','readwrite')
   const store=tx.objectStore('site')
   const read=store.get('content')
   let output,state
   tx.oncomplete=()=>{
     if(path==='admin'||path==='data')loadMedia(state.media)
     resolve(output)
   }
   tx.onabort=()=>reject(Error('无法保存，请检查浏览器存储空间。'))
   read.onsuccess=()=>{
     try{
       state=read.result||initial()
       output=change(state,path,data,method)
       if(path==='demo-reset')store.clear()
       else if(!read.result||!['admin','data'].includes(path))store.put(state,'content')
     }catch(error){reject(error);tx.abort()}
   }
 })
}
function change(state,path,input,method){
 const {items,media}=state
 const id=Number(input.id)||0
 const old=items.find(r=>r.id===id)
 const mediaKind=url=>{
   if(/^\/img\/([1-9]|board|author|horizon)\.jpg$/.test(url))return 'image'
   if(url.startsWith('/sound/'))return 'audio'
   return media.find(m=>'/media/'+m.id===url)?.mime.split('/')[0]
 }
 function save(type,fields,existing=0,rows=items){
   const data=validate(type,fields,rows,existing,mediaKind)
   const row={...data,type,id:existing||++state.lastId,rev:existing?old.rev+1:1,views:existing?old.views:0}
   if(existing)items[items.indexOf(old)]=row
   else items.push(row)
   return {id:row.id,pending:row.pending}
 }
 if(path==='data')return visible(items)
 if(path==='admin')return {items,media:media.map(({file,...info})=>info).reverse()}
 if(path==='demo-reset')return {ok:true}
 if(path==='view'){
   check(old?.type==='post'&&!old.draft,'文章不存在')
   return {views:++old.views}
 }
 if(path==='admin/item'){
   if(id)check(old&&old.rev===input.rev&&old.type===input.type,'记录已变化，请刷新后重试')
   if(method==='DELETE'){
     check(old&&id!==1,'不能删除站点设置')
     check(!items.some(r=>[r.category,r.friend,r.target,r.parent].includes(String(id))||r.url==='/'+id+'/'),'请先移除关联记录或回复')
     items.splice(items.indexOf(old),1)
     return {ok:true}
   }
   check(input.type!=='settings'||id===1)
   return save(input.type,input,id)
 }
 if(path==='admin/import'){
   check(input.entries.length&&input.entries.length<=100,'未找到可用的订阅条目')
   let inserted=0
   for(const entry of input.entries){
     if(items.some(r=>r.type==='feed'&&r.friend==input.friend&&r.url===entry.url))continue
     save('feed',{...entry,friend:input.friend})
     inserted++
   }
   return {inserted}
 }
 if(path.startsWith('admin/media')){
   if(method==='DELETE'){
     check(!items.some(r=>new RegExp('/media/'+id+'(?![0-9])').test(JSON.stringify(r))),'文件正在使用')
     state.media=media.filter(m=>m.id!==id)
     return {ok:true}
   }
   check(input instanceof File&&input.size<=32*1024*1024,'文件过大')
   check(/^(image\/(jpeg|png|webp|gif)|audio\/(mpeg|ogg|wav|x-wav|mp4|x-m4a)|video\/(webm|mp4))$/.test(input.type),'不支持这个媒体格式')
   const file={id:++state.lastMedia,mime:input.type,name:input.name,size:input.size,file:input}
   media.push(file)
   return {id:file.id,mime:file.mime}
 }
 if(path==='comment'||path==='apply'){
   const c=challenges.get(input.token)
   challenges.delete(input.token)
   check(c&&c.expires>Date.now()&&c.answer===Number(input.answer),'验证码错误或过期，请重新计算')
   const friend=path==='apply'
   check(!friend||/^https?:\/\//i.test(input.url),'请填写完整的站点地址')
   return save(friend?'friend':'comment',{...input,date:time(),group:'人间烟火',avatar:'',featured:false,
     pending:friend||items.find(r=>r.type==='settings').moderate},0,visible(items))
 }
 throw Error('未知的演示操作')
}
