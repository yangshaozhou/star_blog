import {base} from './hosting.js?v=10'
import {mediaURLs,register,site} from './paths.js?v=10'
import {publisher,repo,online,types,maxSize} from './publisher.js?v=10'
import {check,visible} from './rules.js?v=10'

let client,snapshot
const local=location.hostname==='127.0.0.1'
function index(state,admin=false){
 for(const item of state.items)if(item.type==='post')register('/'+item.id+'/')
 for(const m of state.media){
   const key='/media/'+m.id
   if(!mediaURLs.get(key)?.startsWith('blob:')){
     mediaURLs.set(key,admin?'https://raw.githubusercontent.com/'+repo+'/'+state.sha+'/docs/uploads/'+m.id+'.'+types[m.mime]:base+'/uploads/'+m.id+'.'+types[m.mime])
   }
 }
 return state
}
export async function readSite(){
 const res=await fetch(base+'/content.json',{cache:'no-store'})
 check(res.ok,'无法读取博客内容，请稍后刷新。')
 return visible(index(await res.json()).items)
}
function connect(token){
 // Credentials exist only in this closure. Never put them in page URLs or storage.
 return publisher(async(path,body,method)=>{
   const response=await fetch('https://api.github.com'+path,{
     method:method||(body?'POST':'GET'),redirect:'error',credentials:'omit',cache:'no-store',
     headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},
     body:body?JSON.stringify(body):undefined
   })
   if(!response.ok){
     const reason={401:'令牌无效或已过期',403:'请检查令牌是否对 star_blog 授予 Contents 读写权限，以及 API 配额',404:'未找到仓库或内容，请检查令牌所选仓库',409:'远端版本冲突，请刷新后重试',422:'远端已更新或分支禁止直接写入，请刷新核对'}
     throw Error(reason[response.status]||'GitHub 请求失败（'+response.status+'）')
   }
   return response.json()
 })
}
function bridge(code){
 async function call(body){
   const res=await fetch('/publish',{method:'POST',headers:{'Content-Type':'application/json','X-Publisher':code},body:JSON.stringify(body)})
   const data=await res.json()
   check(res.ok,data.error)
   return data
 }
 return {login:()=>call({action:'login'}),read:()=>call({action:'read'}),
   publish:(path,input,method,expected)=>call({action:'publish',path,input,method,expected})}
}
export function login(startEditor){
 window.addEventListener('pageshow',ev=>{if(ev.persisted)location.reload()})
 document.title='站主管理 · 云间来信'
 document.body.className='admin login'
 const main=document.querySelector('main')
 main.innerHTML=`<section class="login-card tile">
 <a class="login-brand" href="${local?online:site('/')}"><img src="${base}/img/logo.svg" width="34" alt=""> 返回博客</a>
 <h1>站主管理</h1><p class="repo-name">${repo}</p>
 <p>连接后可以编辑文章、上传图片和修改站点设置。保存会提交到公开仓库，并更新所有访客看到的博客。</p>
 <form id="connect" method="post" autocomplete="off">
 <label>${local?'本机发布口令':'GitHub 细粒度访问令牌'}<input type="password" required autocomplete="off" spellcheck="false" placeholder="${local?'使用终端显示的临时口令':'github_pat_…'}"></label>
 <button class="pill hot">连接并管理</button><p role="alert"></p></form>
 ${local?'<p>使用本机 gh 的登录授权，关闭终端服务后口令失效。</p>':`<details open><summary>首次使用</summary>
 <ol><li>用站主账号<a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">创建短期细粒度令牌 ↗</a>。</li>
 <li>只选 <b>star_blog</b>，将 Contents 设为 Read and write。</li>
 <li>在上方输入令牌。它只发往 GitHub API，刷新页面后需重新输入。</li></ol>
 <p>也可在项目目录运行 <code>node manage.js</code>，使用本机 GitHub CLI 授权。</p></details>`}
 </section>`
 const form=main.querySelector('form'),input=form.querySelector('input'),button=form.querySelector('button')
 form.onsubmit=async ev=>{
   ev.preventDefault()
   if(button.disabled)return
   const value=input.value.trim()
   input.value=''
   const error=form.querySelector('[role=alert]')
   button.disabled=true;button.textContent='正在验证…';error.textContent=''
   try{
     if(!local){
       check(location.origin===new URL(online).origin&&location.protocol==='https:'&&window.self===window.top,'请从正式站点独立打开管理页')
       check(value.startsWith('github_pat_'),'请使用仅授权当前仓库的细粒度令牌')
     }
     client=local?bridge(value):connect(value)
     snapshot=index(await client.login(),true)
     window.addEventListener('pagehide',()=>{client=null;snapshot=null},{once:true})
     document.body.classList.remove('login')
     await startEditor()
   }catch(err){
     client=null;snapshot=null
     error.textContent=err.message
     button.disabled=false;button.textContent='连接并管理'
   }
 }
 if(local&&location.hash){
   input.value=location.hash.slice(1)
   history.replaceState(null,'',location.pathname)
   form.requestSubmit()
 }
}

async function encode(file){
 check(file.size<=maxSize&&file.size>0,'请上传 8 MiB 以内的文件')
 const mime=({'audio/x-wav':'audio/wav','audio/x-m4a':'audio/mp4'})[file.type]||file.type
 check(Object.hasOwn(types,mime),'不支持该文件格式')
 if(mime.startsWith('image/')){
   try{(await createImageBitmap(file)).close()}catch{throw Error('图片解码失败，请检查文件')}
 }
 const content=await new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result.split(',')[1])
   reader.onerror=()=>reject(Error('文件读取失败'))
   reader.readAsDataURL(file)
 })
 return {mime,name:file.name,size:file.size,content}
}
export async function request(path,data,method){
 if(path==='data')return readSite()
 check(client&&snapshot,'请先连接 GitHub')
 if(path==='admin')return structuredClone(snapshot)
 check(!document.querySelector('.admin main').inert,'请等待当前发布完成')
 const main=document.querySelector('.admin main'),status=document.querySelector('#publish-status')
 const upload=data instanceof File
 main.inert=true
 status.textContent='正在提交到 GitHub，请不要关闭页面…'
 try{
   const result=await client.publish(path.split('?')[0],upload?await encode(data):data,method,snapshot.sha)
   if(upload)mediaURLs.set('/media/'+result.id,URL.createObjectURL(data))
   snapshot=index(await client.read(),true)
   status.textContent='已保存，Pages 构建完成后可在前台查看。'
   const link=document.createElement('a')
   link.href='https://github.com/'+repo+'/commit/'+result.sha
   link.target='_blank';link.rel='noreferrer';link.textContent='查看提交 '+result.sha.slice(0,7)+' ↗'
   status.append(link)
   return result
 }catch(err){status.textContent=err.message;throw err}
 finally{main.inert=false}
}
