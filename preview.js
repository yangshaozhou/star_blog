// One command for a local desktop session. Both listeners are loopback-only.
import {blog} from './server.js'
import {fileURLToPath} from 'node:url'
const servers=[]
for(const [port,file] of [[3788,'blog.sqlite'],[3789,'demo.sqlite']]){
 const app=blog(fileURLToPath(new URL('./data/'+file,import.meta.url)))
 servers.push(app)
 app.once('error',err=>{
   console.error(port,err.code,err.code==='EADDRINUSE'?'端口已占用，请检查现有预览。':err.message)
   process.exitCode=1
   stop()
 })
 app.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/  →  data/'+file))
}
function stop(){for(const s of servers)s.close()}
process.on('SIGTERM',stop)
process.on('SIGINT',stop)
