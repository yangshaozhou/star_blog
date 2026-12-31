import {models,required,split} from './model.js?v=10'
export function check(ok,message='请求无效',status=400){if(!ok)throw Object.assign(new Error(message),{status})}
const safeUrl=u=>/^\/(?![\/\\])[^\s\\]*$/.test(u)||(/^https?:\/\//i.test(u)&&URL.canParse(u))
export function validate(type,input,all,id,mediaKind){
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
         const actual=mediaKind(path)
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
 if(['post','page'].includes(type)){
   for(const m of data.body.matchAll(/^\s*!\[[^\]]*\]\((\/(?:img\/[\w-]+\.jpg|media\/\d+))\)\s*$/gm)){
     check(mediaKind(m[1])==='image','正文中引用的图片不存在')
   }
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
export function visible(rows){
 const hidden=new Set(rows.filter(r=>r.draft||r.pending).map(r=>String(r.id)))
 return rows.filter(r=>![String(r.id),r.target,r.friend,r.parent].some(x=>hidden.has(x))).map(({email,...rest})=>rest)
}
