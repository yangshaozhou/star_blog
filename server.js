import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID,randomInt} from 'node:crypto'
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {extname,join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {models,required,split,esc} from './public/model.js'
import {seed} from './seed.js'

const root=dirname(fileURLToPath(import.meta.url)), dir=join(root,'public')
function check(ok,message='请求无效',status=400){if(!ok)throw Object.assign(new Error(message),{status})}
const safeUrl=u=>/^\/(?![\/\\])[^\s\\]*$/.test(u)||(/^https?:\/\//i.test(u)&&URL.canParse(u))
function validate(type,input,all,id,db){
 check(Object.hasOwn(models,type),'类型错误')
 const data={}
 for(const [k,spec] of Object.entries(models[type][1])){
   const fmt=spec.split('|')[1]||'text', v=String(input[k]??'').trim()
   if(fmt==='check'){data[k]=input[k]===true;continue}
   check(v||!required[type].includes(k),spec.split('|')[0]+'不能为空')
   check(v.length<=({area:100000,images:6000,audio:6000}[fmt]||500),'输入过长')
   if(v){
     if(fmt==='url')check(safeUrl(v),'请填写有效的 http(s) 链接或站内路径')
     if(['image','images','video','audio'].includes(fmt)){
       const paths=fmt==='audio'?v.split('\n').map(line=>{const a=line.split('|');check(a.length===3&&a[0],'曲目需用 | 分隔三列');return a[2].trim()}):fmt==='images'?split(v):[v]
       check(paths.every(p=>/^\/(?:img\/[\w-]+\.jpg|media\/\d+|sound\/[012]\.wav)$/.test(p)),'请选用本站媒体文件')
       const kind=fmt==='images'?'image':fmt
       for(const path of paths){
         const actual=path.startsWith('/media/')
           ?db.prepare('SELECT mime FROM media WHERE id=?').get(path.slice(7))?.mime.split('/')[0]
           :path.startsWith('/sound/')?'audio':existsSync(join(dir,path))?'image':null
         check(actual===kind,'媒体不存在或文件类型与字段不匹配')
       }
     }
     if(fmt.includes(','))check(fmt.split(',').some(option=>option.split(':')[0]===v),'选项无效')
     if(fmt==='color')check(/^#[a-f0-9]{6}$/i.test(v),'颜色格式有误')
     if(fmt.startsWith('date'))check(/^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(v)&&Number.isFinite(Date.parse(v)),'日期无效')
     if(k==='slug')check((type==='page'?/^(?:think|statement)\/[a-z0-9-]+$/:/^[a-z0-9-]+$/).test(v)&&!all.some(r=>r.id!==id&&r.type===type&&r.slug===v),'路径无效或重复')
     if(k==='rating')check(Number(v)>=0&&Number(v)<=10,'评分应在 0 到 10 之间')
     if(k==='email')check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),'邮箱格式有误')
     if(k==='lat'||k==='lon')check(Math.abs(Number(v))<=(k==='lat'?90:180),'坐标不正确')
   }
   data[k]=v
 }
 const has=(k,t)=>all.some(r=>r.type===t&&String(r.id)===data[k])
 if(type==='post')check(has('category','category'),'请选择有效分类')
 if(type==='feed')check(has('friend','friend'),'请选择友链')
 if(type==='comment'){
   check(data.target==='0'||has('target','post')||has('target','moment'),'内容不存在')
   if(data.parent)check(all.some(r=>r.type==='comment'&&String(r.id)===data.parent&&r.target===data.target&&!r.parent&&r.id!==id),'回复对象无效')
   if(all.some(r=>r.parent===String(id)))check(!data.parent&&all.filter(r=>r.parent===String(id)).every(r=>r.target===data.target),'请先处理子回复')
 }
 return data
}
function visible(rows){
 const hidden=new Set(rows.filter(r=>r.draft||r.pending).map(r=>String(r.id)))
 return rows.filter(r=>![String(r.id),r.target,r.friend,r.parent].some(x=>hidden.has(x))).map(({email,...rest})=>rest)
}
async function read(req,upload=false){
 const parts=[];let size=0
 for await(const p of req){size+=p.length;check(size<=(upload?32*1024*1024:512*1024),'请求过大',413);parts.push(p)}
 const buf=Buffer.concat(parts)
 if(upload)return buf
 try{const obj=JSON.parse(buf.toString());if(obj&&typeof obj==='object')return obj}catch{}
 check(false,'需要 JSON 对象')
}
function mediaType(b){
 const h=b.toString('hex',0,12)
 if(h.startsWith('ffd8ff'))return 'image/jpeg'
 if(h.startsWith('89504e470d0a1a0a'))return 'image/png'
 if(h.startsWith('47494638'))return 'image/gif'
 if(b.toString('ascii',0,4)==='RIFF')return {WEBP:'image/webp',WAVE:'audio/wav'}[b.toString('ascii',8,12)]
 if(h.startsWith('494433')||/^fff[ab]/.test(h))return 'audio/mpeg'
 if(h.startsWith('4f676753'))return 'audio/ogg'
 if(h.startsWith('1a45dfa3'))return 'video/webm'
 if(b.toString('ascii',4,8)==='ftyp')return b.toString('ascii',8,11)==='M4A'?'audio/mp4':'video/mp4'
}
// Short non-musical noise samples for the offline player.
const sounds=[]
function ambient(n){
 if(sounds[n])return sounds[n]
 const hz=16000,len=(24+n*7)*hz,b=Buffer.alloc(44+len*2)
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16)
 b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(hz,24);b.writeUInt32LE(hz*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(len*2,40)
 let x=0
 for(let i=0;i<len;i++){
   const t=i/hz,f=[.035,.16,.55][n]
   x+=(Math.random()*2-1-x)*f
   b.writeInt16LE(x*(.7+.3*Math.sin(t*(n===1?1.4:.6)))*[17500,9200,4100][n]*Math.min(1,t,(len-i)/hz),44+i*2)
 }
 return sounds[n]=b
}
export function blog(file=join(root,'data/blog.sqlite')){
 if(file!==':memory:')mkdirSync(dirname(file),{recursive:true})
 const db=new DatabaseSync(file), challenges=new Map()
 db.exec('CREATE TABLE IF NOT EXISTS items(id INTEGER PRIMARY KEY AUTOINCREMENT,type TEXT,data TEXT,rev INTEGER DEFAULT 1,views INTEGER DEFAULT 0); CREATE TABLE IF NOT EXISTS media(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT,mime TEXT,bytes BLOB)')
 if(!db.prepare('SELECT id FROM items LIMIT 1').get()){
   db.exec('BEGIN')
   for(const {id,type,...v} of seed())db.prepare('INSERT INTO items(id,type,data) VALUES(?,?,?)').run(id,type,JSON.stringify(v))
   db.exec('COMMIT')
 }
 const rows=()=>db.prepare('SELECT * FROM items').all().map(({data,...r})=>({...JSON.parse(data),...r}))
 const server=createServer(async(req,res)=>{
 const send=(v,mime='application/json',code=200)=>{
   let body=Buffer.isBuffer(v)?v:Buffer.from(mime==='application/json'?JSON.stringify(v):v)
   const h={'Content-Type':mime,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; media-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",'Referrer-Policy':'no-referrer'}
   if(/^(audio|video)/.test(mime)){
     h['Accept-Ranges']='bytes'
     const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
     if(match){
       const a=Number(match[1]),z=Math.min(Number(match[2]||body.length-1),body.length-1)
       check(a<=z,'范围错误',416)
       h['Content-Range']='bytes '+a+'-'+z+'/'+body.length
       body=body.subarray(a,z+1);code=206
     }
   }
   res.writeHead(code,{...h,'Content-Length':body.length});res.end(body)
 }
 try{
   const host=req.headers.host,port=server.address().port
   check(['localhost:'+port,'127.0.0.1:'+port].includes(host),'仅限本机',403)
   const url=new URL(req.url,'http://'+host),p=url.pathname,method=req.method
   const admin=p.startsWith('/api/admin')
   if(method!=='GET'&&method!=='HEAD'||admin){
     check((method==='GET'||req.headers.origin==='http://'+host)&&req.headers['x-blog']==='local','只接受本站请求',403)
   }
   if(['GET','HEAD'].includes(method)){
     if(p==='/api/data')return send(visible(rows()))
     if(p==='/api/admin')return send({items:rows(),media:db.prepare('SELECT id,name,mime,length(bytes) AS size FROM media ORDER BY id DESC').all()})
     if(p==='/api/challenge'){
       const a=randomInt(1,10),b=randomInt(1,10),id=randomUUID()
       for(const [k,c] of challenges)if(c.until<Date.now()||challenges.size>100)challenges.delete(k)
       challenges.set(id,{answer:a+b,until:Date.now()+300000})
       return send({id,question:a+' + '+b+' = ?'})
     }
     if(/^\/sound\/[012]\.wav$/.test(p))return send(ambient(Number(p[7])),'audio/wav')
     if(/^\/media\/\d+$/.test(p)){
       const m=db.prepare('SELECT mime,bytes FROM media WHERE id=?').get(p.slice(7))
       check(m,'文件不存在',404);return send(Buffer.from(m.bytes),m.mime)
     }
     if(p==='/feed.xml'){
       const entries=visible(rows()).filter(r=>r.type==='post').sort((a,b)=>b.date.localeCompare(a.date))
       return send('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+esc(rows()[0].name)+'</title><link>http://'+host+'/</link><description>最近文章</description>'+entries.map(r=>'<item><title>'+esc(r.title)+'</title><link>http://'+host+'/'+r.id+'/</link><description>'+esc(r.summary)+'</description><pubDate>'+new Date(r.date).toUTCString()+'</pubDate></item>').join('')+'</channel></rss>','application/rss+xml; charset=utf-8')
     }
     const mime={'.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.svg':'image/svg+xml','.html':'text/html'}[extname(p)]
     if(mime&&/^\/(img\/)?[\w.-]+$/.test(p)&&existsSync(join(dir,p)))return send(readFileSync(join(dir,p)),mime)
     check(!p.startsWith('/api/')&&!extname(p),'页面不存在',404)
     return send(readFileSync(join(dir,'index.html')),'text/html; charset=utf-8')
   }
   if(p==='/api/admin/media'&&method==='POST'){
     const bytes=await read(req,true),mime=mediaType(bytes)
     check(mime,'不支持该格式',415)
     const {lastInsertRowid:id}=db.prepare('INSERT INTO media(name,mime,bytes) VALUES(?,?,?)').run((url.searchParams.get('name')||'媒体').slice(0,150),mime,bytes)
     return send({id,mime})
   }
   const input=await read(req),all=rows(),id=Number(input.id)||0,old=all.find(r=>r.id===id)
   if(p==='/api/view'&&method==='POST'){
     check(old?.type==='post'&&!old.draft,'文章不存在',404)
     return send(db.prepare('UPDATE items SET views=views+1 WHERE id=? RETURNING views').get(id))
   }
   if(p==='/api/admin/media'&&method==='DELETE'){
     check(!all.some(r=>new RegExp('/media/'+id+'(?![0-9])').test(JSON.stringify(r))),'该文件仍被使用',409)
     db.prepare('DELETE FROM media WHERE id=?').run(id);return send({ok:true})
   }
   if(p==='/api/admin/import'&&method==='POST'){
     check(Array.isArray(input.entries)&&input.entries.length>0&&input.entries.length<=100,'请导入 1 至 100 条动态')
     const seen=new Set(all.filter(r=>r.type==='feed').map(r=>r.friend+'|'+r.url))
     const records=[]
     for(const entry of input.entries){
       const v=validate('feed',{...entry,friend:input.friend},all,0,db)
       const key=v.friend+'|'+v.url
       if(!seen.has(key)){records.push(v);seen.add(key)}
     }
     db.exec('BEGIN IMMEDIATE')
     try{
       const insert=db.prepare("INSERT INTO items(type,data) VALUES('feed',?)")
       for(const v of records)insert.run(JSON.stringify(v))
       db.exec('COMMIT')
     }catch(e){db.exec('ROLLBACK');throw e}
     return send({inserted:records.length})
   }
   if(p==='/api/admin/item'&&['POST','DELETE'].includes(method)){
     if(id)check(old&&old.rev===input.rev&&old.type===input.type,'内容已变化，请刷新后重试',409)
     if(method==='DELETE'){
       check(old&&id!==1)
       check(!all.some(r=>[r.category,r.friend,r.target,r.parent].includes(String(id))||[r.url].includes('/'+id+'/')),'请先移除关联内容、评论、链接或回复',409)
       db.prepare('DELETE FROM items WHERE id=?').run(id);return send({ok:true})
     }
     check(input.type!=='settings'||id===1)
     const v=JSON.stringify(validate(input.type,input,all,id,db))
     if(id){db.prepare('UPDATE items SET data=?,rev=rev+1 WHERE id=?').run(v,id);return send({id})}
     return send({id:db.prepare('INSERT INTO items(type,data) VALUES(?,?)').run(input.type,v).lastInsertRowid})
   }
   if(['/api/comment','/api/apply'].includes(p)&&method==='POST'){
     const c=challenges.get(input.token);challenges.delete(input.token)
     check(c&&c.until>Date.now()&&Number(input.answer)===c.answer,'验证码错误或过期，请重新计算')
     const friend=p==='/api/apply',type=friend?'friend':'comment'
     const v=validate(type,{...input,group:'人间烟火',avatar:'',featured:false,pending:friend||all.find(r=>r.id===1).moderate,date:new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)},visible(all),0,db)
     check(v.name.length<=40&&(friend?/^https?:\/\//i.test(v.url):v.body.length<=3000),'请检查名称、网址或内容长度')
     return send({pending:v.pending,id:db.prepare('INSERT INTO items(type,data) VALUES(?,?)').run(type,JSON.stringify(v)).lastInsertRowid})
   }
   send({error:'接口不存在'},'application/json',404)
 }catch(e){if(!e.status)console.error(e);send({error:e.status?e.message:'服务器错误'},'application/json',e.status||500)}
 })
 server.on('close',()=>db.close())
 return server
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const app=blog(process.env.BLOG_DEMO==='1'?join(root,'data/demo.sqlite'):undefined)
 app.listen(Number(process.env.PORT||3788),'127.0.0.1',()=>console.log('http://127.0.0.1:'+app.address().port))
}
