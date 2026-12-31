// Let gh handle its own keychain. No browser or GitHub Pages file receives its token.
import {execFile} from 'node:child_process'
export function github(path,body,method){
 if(path!=='/user'&&!path.startsWith('/repos/yangshaozhou/star_blog'))throw Error('目标仓库错误')
 const args=['api','--hostname','github.com','--method',method||(body?'POST':'GET'),path]
 if(body)args.push('--input','-')
 return new Promise((resolve,reject)=>{
   const proc=execFile('gh',args,{maxBuffer:16*1024*1024,timeout:90000},(err,stdout)=>{
     if(err){
       const code=err.code==='ENOENT'?'未找到 gh':String(err.message.match(/HTTP \d{3}/)?.[0]||'请求失败')
       return reject(Error('GitHub '+code+'，请检查 gh auth status、仓库权限和网络。'))
     }
     try{resolve(JSON.parse(stdout))}catch{reject(Error('GitHub 返回数据格式错误'))}
   })
   proc.stdin.on('error',()=>{})
   proc.stdin.end(body?JSON.stringify(body):undefined)
 })
}
