import {backup,DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {randomUUID} from 'node:crypto'
const from=fileURLToPath(new URL('./data/',import.meta.url))
const source=process.argv[2]||'blog'
if(!['blog','demo'].includes(source))throw Error('请选择 blog 或 demo')
const db=new DatabaseSync(resolve(from,source+'.sqlite'),{readOnly:true})
const dest=resolve(from,'backups')
mkdirSync(dest,{recursive:true})
const file=resolve(dest,source+'-'+new Date().toISOString().replaceAll(':','-')+'-'+randomUUID().slice(0,8)+'.sqlite')
try{await backup(db,file)}finally{db.close()}
const copy=new DatabaseSync(file,{readOnly:true})
try{
 if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('备份校验失败')
 console.log(file)
}finally{copy.close()}
