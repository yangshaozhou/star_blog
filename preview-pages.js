// Read-only preview of the exact files served by Pages, at the project prefix.
// Never open SQLite, expose the project root, or inject development scripts.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {base} from './docs/hosting.js'
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',json:'application/json',xml:'application/rss+xml',svg:'image/svg+xml',jpg:'image/jpeg',webp:'image/webp',gif:'image/gif',png:'image/png',wav:'audio/wav',mp3:'audio/mpeg',m4a:'audio/mp4',ogg:'audio/ogg',mp4:'video/mp4',webm:'video/webm'}
export async function servePages(req,res){
 const end=(code,body='')=>{res.writeHead(code);res.end(body)}
 if(!['GET','HEAD'].includes(req.method))return end(405)
 try{
   const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
   if(!path.startsWith(base+'/')||path.includes('\\')||path.split('/').some(p=>p.startsWith('.')))return end(404)
   const file=path.slice(base.length+1)+(path.endsWith('/')?'index.html':'')
   const type=types[extname(file).slice(1)]
   if(!type)return end(404)
   const body=await readFile(new URL('./docs/'+file.split('/').map(encodeURIComponent).join('/'),import.meta.url))
   res.setHeader('Content-Type',type)
   res.setHeader('Cache-Control','no-store')
   end(200,body)
 }catch{end(404)}
}
if(import.meta.main)createServer(servePages).listen(3790,'127.0.0.1',()=>console.log('http://127.0.0.1:3790'+base+'/'))
