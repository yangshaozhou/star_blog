import {editable,repo,online} from './publisher.js?v=10'
import {demo,site,asset} from './paths.js?v=10'
import {displayRecord,models,required,esc as e,split} from './model.js?v=10'
import {api,$,$$,pic,toast,time} from './ui.js?v=10'
const labels={...Object.fromEntries(Object.entries(models).filter(([k])=>!demo||editable.includes(k)).map(([k,[v]])=>[k,v])),media:'媒体库'}
const templates=['1','2','3','4','5','6','7','8','9','author','board','horizon'].map(n=>({url:'/img/'+n+'.jpg',name:'示例 '+n,mime:'image/jpeg'}))
export async function admin(){
 document.body.className='admin'
 document.title='内容管理'
 const status=demo?`<section class="publish-info"><div><b>线上发布 · ${repo}</b>
 <p>保存会提交到公开仓库。图片上传后立即公开，请先移除照片定位等隐私信息。</p>
 <p id="publish-status" role="status">当前内容来自 GitHub 的 main 分支。</p></div>
 <div><a class="pill" href="https://github.com/${repo}/actions" target="_blank" rel="noreferrer">部署进度 ↗</a> <button id="logout" class="pill">退出管理</button></div></section>`:''
 let type='post',items,media,editing,dirty=false
 const of=t=>items.filter(r=>r.type===t).reverse()
 const load=async()=>{const data=await api('admin');items=data.items.map(displayRecord);media=data.media.map(m=>({...m,url:'/media/'+m.id}))}
 await load()
 $('main').innerHTML=`<div class="frame"><div class="line"><h2>内容管理</h2><a class="pill" href="${demo?online:site('/')}" ${demo?'target="_blank" rel="noopener"':''}>返回博客 ↗</a></div>${status}<nav>${Object.entries(labels).map(([k,v])=>`<button class="pill" data-kind="${k}">${v}</button>`).join('')}</nav>
 <div class="workspace"><section id="library"><div class="line"><input type="search" placeholder="查找标题、内容或 ID"><button id="new" class="pill hot">＋ 新建</button></div><div id="list"></div></section>
 <div class="editor-stack"><section id="editor" class="tile"></section><section id="rss-import" class="tile" hidden></section></div></div></div>`
 const editor=$('#editor'),filter=$('#library input')
 const guard=()=>!dirty||confirm('放弃尚未保存的更改？')
 window.onbeforeunload=ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}}
 function list(){
 const records=of(type).filter(r=>Object.values(r).join(' ').toLowerCase().includes(filter.value.toLowerCase())).sort((a,b)=>Number(!!b.pending)-Number(!!a.pending))
 $('#list').innerHTML=records.map(r=>`<button data-id="${r.id}" class="${editing?.id===r.id?'active':''}"><small>#${r.id}　${r.pending?'待审核':r.draft?'草稿':e(r.date?.slice(0,10)||r.group||r.section||'')}</small><b>${e(r.title||r.name||r.body)}</b>${type==='comment'?e(r.body.slice(0,46)):''}</button>`).join('')||'<p>没有匹配的记录</p>'
 }
 function field(k,s,r){
 if(demo&&['draft','moderate','pending','email'].includes(k))return ''
 const [label,fmt='text']=s.split('|'),v=r[k]??'',req=required[type].includes(k),attrs=`name="${k}" ${req?'required':''}`
 let options,html
 if(fmt.includes(','))options=fmt.split(',').map(t=>t.split(':'))
 if(fmt==='cat'||fmt==='friend')options=of(fmt==='cat'?'category':'friend').map(r=>[r.id,r.name])
 if(k==='target')options=[['0','众言'],...items.filter(r=>['post','moment'].includes(r.type)).map(r=>[r.id,r.id+' '+(r.title||r.body.slice(0,24))])]
 if(k==='body'&&['post','page'].includes(type)){
   return `<div class="wide"><label>${e(label)}<textarea ${attrs}>${e(v)}</textarea></label><details data-fmt="image" data-field="body"><summary>在正文光标处插入图片${demo?'（上传即公开）':''}</summary><input type="file" accept="image/*"><div class="assets"></div></details><div class="thumb"></div></div>`
 }
 const multi=['area','images','audio'].includes(fmt),file=['image','images','audio','video'].includes(fmt)
 if(options)html=`<select ${attrs}>${options.map(([key,text])=>`<option value="${key}" ${key==v?'selected':''}>${e(text||key)}</option>`).join('')}</select>`
 else if(fmt==='check')html=`<input type="checkbox" ${attrs} ${v?'checked':''}>`
 else if(multi)html=`<textarea ${attrs}>${e(v)}</textarea>`
 else html=`<input type="${['date','datetime-local','color'].includes(fmt)?fmt:'text'}" ${attrs} value="${e(v)}">`
 return `<div class="${multi||file?'wide':''}"><label>${e(label)}${req?' *':''}${html}</label>${file?`<details data-fmt="${fmt}" data-field="${k}"><summary>从媒体库选择或上传${demo?'（上传即公开）':''}</summary><input type="file" accept="${fmt.replace('images','image')}/*"><div class="assets"></div></details><div class="thumb"></div>`:''}</div>`
 }
 function thumb(d){
 const v=editor.querySelector('[name="'+d.dataset.field+'"]').value
 d.nextElementSibling.innerHTML=split(v).filter(v=>/^\/(media\/\d+|img\/[\w-]+\.jpg)$/.test(v)&&d.dataset.fmt.startsWith('image')).map(v=>pic(v)).join('')
 }
 function assets(){
 const html=(m,del)=>`<div>${m.mime.startsWith('image')?pic(m.url,m.name):''}<b>${e(m.name)}</b>${del?`<a href="${e(asset(m.url))}" target="_blank" rel="noopener">查看 ${m.url}</a> ${m.id?`<button type="button" data-remove="${m.id}">删除</button>`:''}`:''}</div>`
 if(type==='media'){$('.assets').innerHTML=[...media,...templates].map(m=>html(m,true)).join('');return}
 $$('details',editor).forEach(d=>{
 $('.assets',d).innerHTML=[...media,...templates].filter(m=>m.mime.startsWith(d.dataset.fmt.replace('images','image'))).map(m=>`<button type="button" data-pick="${m.url}" data-name="${e(m.name)}">${html(m,false)}</button>`).join('')
 thumb(d)
 })
 }
 function edit(r){
 dirty=false
 if(type==='media'){
 editor.innerHTML='<h2>媒体库</h2><p>图片、音频和视频，单文件上限 '+(demo?8:32)+' MiB。示例图片随项目提供。</p><input type="file" accept="image/*,video/*,audio/*" multiple><div class="assets"></div>'
 assets();return
 }
 editing=r||{type,date:['page','record'].includes(type)?time().slice(0,10):time(),color:'#41665d',target:'0'}
 const url=({post:'/'+editing.id+'/',moment:'/moment/'+editing.id+'/',page:'/'+editing.slug+'/',category:'/category/'+editing.section+'/'+editing.slug+'/',settings:'/'})[type]
 editor.innerHTML=`<form><div class="line"><h2>${r?'编辑':'新建'}${labels[type]}</h2>${url&&r&&!r.draft?`<a class="pill" href="${e(demo?online+site(url).slice('/star_blog/'.length):site(url))}" target="_blank" rel="noopener">查看 ↗</a>`:''}</div>
 <div class="editgrid">${Object.entries(models[type][1]).map(([k,s])=>field(k,s,editing)).join('')}</div>
 <div class="save"><button class="pill hot" type="submit">${demo?'保存并发布':'保存更改'}</button> ${r&&type!=='settings'?'<button type="button" class="pill" id="delete">删除</button>':''}</div></form>`
 assets();list()
 }
 function choose(k){
 type=k;filter.value=''
 $$('[data-kind]').forEach(b=>b.classList.toggle('active',b.dataset.kind===type))
 $('#library').hidden=['settings','media'].includes(type)
 edit(of(type).sort((a,b)=>Number(!!b.pending)-Number(!!a.pending))[0])
 const rss=$('#rss-import')
 rss.hidden=k!=='feed'
 if(!rss.hidden)rss.innerHTML=`<h3>导入本地 RSS / Atom</h3><p>只读取所选 XML，不会访问外站。按站点和文章链接去重，最多导入前 100 条。</p>
 <select aria-label="导入到友链">${of('friend').map(f=>`<option value="${f.id}">${e(f.name)}</option>`).join('')}</select>
 <input aria-label="订阅文件" type="file" accept=".xml,.rss,.atom"><button class="pill hot" id="import">导入动态</button>`
 }
 filter.oninput=list
 const attempt=fn=>async ev=>{try{await fn(ev)}catch(err){toast(err.message)}}
 $('main').onclick=attempt(async ev=>{
 const b=ev.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(b.id==='logout'&&guard()){
   dirty=false
   location.reload()
   return
 }
 if(b.id==='import'&&guard()){
   const file=$('#rss-import input').files[0]
   if(!file||file.size>2*1024*1024)throw Error('请选择 2 MiB 以内的订阅文件')
   const xml=await file.text()
   if(/<!DOCTYPE/i.test(xml))throw Error('不接受包含 DTD 的文件')
   const doc=new DOMParser().parseFromString(xml,'application/xml')
   if(doc.querySelector('parsererror'))throw Error('XML 格式不正确')
   const entries=$$('item,entry',doc).slice(0,100).map(el=>{
     const text=q=>$(q,el)?.textContent.trim()||''
     const date=new Date(text('pubDate,published,updated'))
     const link=$('link[rel=alternate],link:not([rel])',el)
     return {title:text('title').slice(0,500),url:link?.getAttribute('href')||link?.textContent.trim(),
       summary:text('description,summary,content').replace(/<[^>]*>/g,'').slice(0,600),
       date:isNaN(date)?time():new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16)}
   })
   const result=await api('admin/import',{entries,friend:$('#rss-import select').value})
   await load();choose('feed');toast('已新增 '+result.inserted+' 条动态')
 }
 if(d.kind&&guard())choose(d.kind)
 if((d.id||b.id==='new')&&guard()){
 edit(items.find(r=>r.id==d.id))
 if(innerWidth<=900)editor.scrollIntoView()
 }
 if(d.pick)pick(b.closest('details'),d.pick,d.name)
 if(d.remove&&confirm(demo?'从公开站点删除文件？历史提交中的文件仍然存在。':'删除这个上传文件？')){
 await api('admin/media',{id:+d.remove},'DELETE');await load();assets()
 }
 if(b.id==='delete'&&confirm(demo?'确认从公开博客删除这条记录并提交？':'删除这条记录？此操作不能撤销。')){
 await api('admin/item',editing,'DELETE');await load();choose(type);toast('已删除')
 }
 })
 function pick(d,url,name){
 const input=$('[name="'+d.dataset.field+'"]',editor)
 if(d.dataset.field==='body'){
   const alt=name.replace(/[\[\]\r\n]/g,' ').replace(/\.[^.]+$/,'')
   input.setRangeText('\n!['+alt+']('+url+')\n',input.selectionStart,input.selectionEnd,'end')
   input.focus();dirty=true;d.open=false;return
 }
 const val=d.dataset.fmt==='audio'?name.replace(/[|\n]/g,' ')+'|未知|'+url:url
 input.value=['audio','images'].includes(d.dataset.fmt)&&input.value?input.value.trim()+'\n'+val:val
 dirty=true;thumb(d);d.open=false
 }
 editor.oninput=ev=>{if(ev.target.name)dirty=true}
 editor.onchange=attempt(async ev=>{
 const input=ev.target
 if(input.type!=='file')return
 const d=input.closest('details')
 for(const file of input.files){
 if(file.size>(demo?8:32)*1024*1024)throw Error('文件超过 '+(demo?8:32)+' MiB')
 const m=await api('admin/media?name='+encodeURIComponent(file.name),file)
 if(d&&d.isConnected)pick(d,'/media/'+m.id,file.name)
 }
 await load();assets();input.value='';toast('上传完成')
 })
 editor.onsubmit=attempt(async ev=>{
 ev.preventDefault()
 const input={id:editing.id,rev:editing.rev,type}
 for(const el of ev.target.elements)if(el.name)input[el.name]=el.type==='checkbox'?el.checked:el.value
 const {id}=await api('admin/item',input)
 await load();edit(items.find(r=>r.id===id));toast(demo?'已提交到 GitHub，等待 Pages 更新':'已保存')
 })
 choose('post')
}
