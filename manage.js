import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {extname} from 'node:path'
import {publisher} from './public/publisher.js'
import {github} from './github-api.js'
const client=publisher(github)
const key=randomBytes(32).toString('hex')
const host='127.0.0.1:3791'
const app=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff')
 const send=(status,value)=>{
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
   res.end(JSON.stringify(value))
 }
 if(req.headers.host!==host)return send(403,{error:'仅限本机'})
 if(req.url==='/publish'&&req.method==='POST'){
   if(req.headers.origin!=='http://'+host||req.headers['x-publisher']!==key)return send(403,{error:'请使用启动时显示的链接'})
   try{
     const chunks=[]
     let size=0
     for await(const block of req){
       size+=block.length
       if(size>13*1024*1024)return send(413,{error:'提交过大'})
       chunks.push(block)
     }
     const {action,path,input,method,expected}=JSON.parse(Buffer.concat(chunks))
     if(action==='login')return send(200,await client.login())
     if(action==='read')return send(200,client.read())
     if(action==='publish')return send(200,await client.publish(path,input,method,expected))
     return send(400,{error:'未知操作'})
   }catch(err){return send(400,{error:err.message})}
 }
 if(!req.url.startsWith('/star_blog/'))return send(404,{error:'请打开管理链接'})
 const file=req.url.split('?')[0].slice('/star_blog/'.length)
 if(req.method!=='GET'||!req.url.startsWith('/star_blog/')||!/^([\w-]+\.(js|css)|img\/[\w-]+\.(jpg|svg)|admin\/)$/.test(file))return send(404,{error:'请打开终端中的管理链接'})
 try{
   const data=readFileSync(new URL('./docs/'+(file==='admin/'?'admin/index.html':file),import.meta.url))
   res.writeHead(200,{'Content-Type':{'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg'}[extname(file)]||'text/html; charset=utf-8'})
   res.end(data)
 }catch{send(404,{error:'文件不存在'})}
})
app.listen(3791,'127.0.0.1',()=>console.log('仅限本机使用，请勿分享临时链接。按 Ctrl+C 关闭发布服务。\nhttp://'+host+'/star_blog/admin/#'+key))
