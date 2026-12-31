// The only allowed publication target is this repository's main branch.
// The same transaction logic runs in Pages and the optional local gh bridge.
import {check,validate} from './rules.js?v=10'
import {esc} from './model.js?v=10'

export const repo='yangshaozhou/star_blog'
export const online='https://yangshaozhou.github.io/star_blog/'
export const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','audio/mpeg':'mp3','audio/wav':'wav','audio/ogg':'ogg','audio/mp4':'m4a','video/mp4':'mp4','video/webm':'webm'}
export const maxSize=8*1024*1024
export const editable=['settings','post','category','moment','page','friend','feed','record']
export const filePath=m=>'docs/uploads/'+Number(m.id)+'.'+types[m.mime]

export function feed(items){
 const title=items.find(r=>r.type==='settings').name
 const articles=items.filter(r=>r.type==='post'&&!r.draft).sort((a,b)=>b.date.localeCompare(a.date))
 const xml=articles.map(p=>{
   const date=p.date.length===10?p.date+'T00:00':p.date
   return '<item><title>'+esc(p.title)+'</title><link>'+online+p.id+'/</link><description>'+esc(p.summary)+'</description><pubDate>'+new Date(date+':00+08:00').toUTCString()+'</pubDate></item>'
 }).join('')
 return '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+esc(title)+'</title><link>'+online+'</link><description>最近文章</description>'+xml+'</channel></rss>'
}
export function serialize(state){
 check(!state.items.some(r=>r.draft||r.pending||r.email),'公开仓库不能存储草稿、待审核记录或邮箱。')
 return JSON.stringify(state,null,2)+'\n'
}
export function change(state,path,input,method){
 const {items,media}=state
 const id=Number(input.id)||0
 const old=items.find(r=>r.id===id)
 const mediaKind=url=>{
   if(/^\/img\/([1-9]|board|author|horizon)\.jpg$/.test(url))return 'image'
   if(url.startsWith('/sound/'))return 'audio'
   return media.find(m=>'/media/'+m.id===url)?.mime.split('/')[0]
 }
 function save(type,fields,existing=0){
   check(editable.includes(type),'当前类型不支持在线发布')
   check(!fields.pending&&!fields.draft&&!fields.email,'请只提交可公开的内容')
   const data=validate(type,fields,items,existing,mediaKind)
   const row={...data,type,id:existing||++state.lastId,rev:existing?old.rev+1:1,views:existing?old.views:0}
   if(existing)items[items.indexOf(old)]=row
   else items.push(row)
   return {id:row.id}
 }
 if(path==='admin/item'){
   if(id)check(old&&old.rev===input.rev&&old.type===input.type,'记录已变化，请刷新后重试')
   check(editable.includes(input.type))
   if(method==='DELETE'){
     check(old&&id!==1,'不能删除站点设置')
     check(!items.some(r=>[r.category,r.friend,r.target,r.parent].includes(String(id))||r.url==='/'+id+'/'),'请先移除关联记录、友链动态或评论')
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
 if(path==='admin/media'){
   if(method==='DELETE'){
     const entry=media.find(m=>m.id===id)
     check(entry,'该媒体已不存在')
     check(!items.some(r=>new RegExp('/media/'+id+'(?![0-9])').test(JSON.stringify(r))),'有内容正在使用此文件，请先替换引用。')
     state.media=media.filter(m=>m.id!==id)
     return {remove:entry}
   }
   const {name,mime,size,content}=input
   check(Object.hasOwn(types,mime)&&size>0&&size<=maxSize,'请上传不超过 8 MiB 的受支持媒体')
   check(content.length===Math.ceil(size/3)*4&&/^[a-zA-Z0-9+/]+=*$/.test(content),'上传文件数据不完整')
   const file={id:++state.lastMedia,mime,name:String(name).slice(0,150),size}
   media.unshift(file)
   return {id:file.id,add:file}
 }
 throw Error('不支持的操作')
}

const file=(path,content)=>({path,mode:'100644',type:'blob',content})
const blob=(path,sha)=>({path,mode:'100644',type:'blob',sha})
const from64=s=>new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)))
export function publisher(send){
 const api=(suffix,body,method)=>send('/repos/'+repo+suffix,body,method)
 let head,state,busy=false
 async function login(){
   check(!busy,'正在提交，请稍候')
   busy=true
   try{return await refresh()}finally{busy=false}
 }
 async function refresh(){
   const user=await send('/user')
   check(user.id===93390102,'请使用仓库所有者 yangshaozhou 的 GitHub 令牌。')
   const info=await api('')
   check(info.permissions?.push,'此账号无仓库写入权限。')
   const commit=await api('/commits/main')
   const entry=await api('/contents/docs/content.json?ref='+commit.sha)
   const data=entry.content|| (await api('/git/blobs/'+entry.sha)).content
   state=JSON.parse(from64(data))
   head=commit
   return read()
 }
 function read(){
   check(state,'请重新连接 GitHub')
   return {...structuredClone(state),sha:head.sha}
 }
 async function publish(path,input,method,expected){
   check(state&&head.sha===expected,'版本已变化，请刷新后重新连接')
   check(!busy,'正在提交，请稍候')
   busy=true
   try{
     const next=structuredClone(state)
     const result=change(next,path,input,method)
     const content=serialize(next)
     if(content===serialize(state))return {...result,sha:head.sha}
     const current=await api('/git/ref/heads/main')
     check(current.object.sha===head.sha,'远端已有更新。请保留正在编辑的文字，刷新后重新连接。')
     const tree=[file('docs/content.json',content)]
     if(result.add){
       const {sha}=await api('/git/blobs',{content:input.content,encoding:'base64'})
       tree.push(blob(filePath(result.add),sha))
     }
     if(result.remove)tree.push(blob(filePath(result.remove),null))
     if(input.type==='settings'||input.type==='post')tree.push(file('docs/feed.xml',feed(next.items)))
     if(input.type==='post'&&result.id&&!input.id){
       const shell=await api('/contents/docs/index.html?ref='+head.sha)
       tree.push(blob('docs/'+result.id+'/index.html',shell.sha))
     }
     const updated=await api('/git/trees',{base_tree:head.commit.tree.sha,tree})
     const action=method==='DELETE'?'Remove':input.id?'Update':'Publish'
     const author={name:'yangshaozhou',email:'93390102+yangshaozhou@users.noreply.github.com'}
     const commit=await api('/git/commits',{author,committer:author,message:action+' blog '+(input.type||path.split('/').pop()),parents:[head.sha],tree:updated.sha})
     // GitHub rejects this fast-forward if another writer wins the race.
     await api('/git/refs/heads/main',{sha:commit.sha,force:false},'PATCH')
     head={sha:commit.sha,commit:{tree:{sha:updated.sha}}}
     state=next
     return {...result,sha:head.sha}
   }finally{busy=false}
 }
 return {login,read,publish}
}
