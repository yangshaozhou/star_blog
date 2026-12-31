import {base} from './hosting.js?v=10'
import {site,demo} from './paths.js?v=10'
import {esc as e,split} from './model.js?v=10'
import {icon,date,pic,time} from './ui.js?v=10'

const historyKey='recent-posts:'+base
function ids(value){
 try{
   const data=JSON.parse(value)
   if(Array.isArray(data))return data.filter(Number.isSafeInteger)
 }catch{/* Ignore missing or malformed browser data. */}
 return []
}
export function reading(id){
 try{
   if(id===null)sessionStorage.removeItem(historyKey)
   const list=ids(sessionStorage.getItem(historyKey))
   if(!id)return list
   const next=[id,...list.filter(i=>i!==id)].slice(0,16)
   sessionStorage.setItem(historyKey,JSON.stringify(next))
   return next
 }catch{return []}
}
const anchor=(url,html,label='')=>`<a href="${e(site(url))}"${label?' title="'+e(label)+'" aria-label="'+e(label)+'"':''}>${html}</a>`
const card=(glyph,title,body,cls='',extra='')=>`<section class="panel-card ${cls}">
 ${icon(glyph,84)}<h2><span>${icon(glyph)}</span>${title}${extra}</h2>${body}</section>`
const monthName=month=>month.slice(0,4)+' 年 '+Number(month.slice(5))+' 月'

export function calendar(posts,month,today=time().slice(0,10)){
 const current=today.slice(0,7)
 const months=[...new Set([...posts.map(p=>date(p).slice(0,7)),current])].sort()
 if(!months.includes(month))month=date(posts[0]||{}).slice(0,7)||current
 const index=months.indexOf(month)
 const [y,m]=month.split('-').map(Number)
 const offset=new Date(y,m-1,1).getDay()
 const days=new Date(y,m,0).getDate()
 const entries=posts.filter(p=>date(p).startsWith(month))
 const byDay=Object.groupBy(entries,date)
 const cells=Array.from({length:days},(_,i)=>{
   const d=month+'-'+String(i+1).padStart(2,'0'),items=byDay[d]
   const label=items?d+' · '+items.map(p=>p.title).join('、'):''
   return `<span${d===today?' aria-current="date"':''}>${items?anchor('/date/'+d+'/',i+1,label):i+1}</span>`
 }).join('')
 const step=(to,dir)=>to?`<button data-do="month:${to}" data-dir="${dir}" aria-label="切换到${monthName(to)}">
   ${dir==='prev'?icon('prev',13):''}${to===current?'本月':to.startsWith(y+'-')?Number(to.slice(5))+' 月':monthName(to)}${dir==='next'?icon('next',13):''}</button>`:''
 const title=entries.length?anchor('/date/'+month+'/',monthName(month),monthName(month)+'归档'):monthName(month)
 return card('calendar','<b aria-live="polite">'+title+'</b>',
   `<div class="panel-days">${Array.from('日一二三四五六',d=>'<b>'+d+'</b>').join('')}${'<i></i>'.repeat(offset)}${cells}</div>
   <div class="panel-months">${step(months[index-1],'prev')}${step(months[index+1],'next')}</div>`,
   'panel-calendar','<small>'+entries.length+' 篇</small>')
}
export function timeline(list,glyph,title,extra=''){
 const preview=glyph==='flame'&&list.length<=2
 const lines=list.map(p=>{
   const media=preview&&(p.cover||p.summary)?`<span class="pin-preview">${p.cover?pic(p.cover):''}<span>${e(p.summary)}</span></span>`:''
   return anchor('/'+p.id+'/',`<time datetime="${date(p)}">${date(p)}</time><span class="panel-title">${e(p.title)}</span>${media}`,p.title)
 }).join('')
 const empty=glyph==='eye'?'打开文章后，可以在这里继续阅读。':glyph==='flame'?'还没有置顶文章。':'还没有发布文章。'
 return card(glyph,title,`<div class="panel-timeline">${lines||'<p>'+empty+'</p>'}</div>`,'',extra)
}
export function tagCloud(posts){
 const counts=new Map()
 for(const p of posts)for(const t of new Set(split(p.tags)))counts.set(t,(counts.get(t)||0)+1)
 const tags=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,50)
 return tags.length?card('tag','热门标签','<div class="panel-tags">'+tags.map(([t,n])=>
   anchor('/tag/'+encodeURIComponent(t)+'/',e(t)+' <small>'+n+'</small>')).join('')+'</div>'):''
}
function pulses(list,render){
 if(!list.length)return ''
 return `<section class="panel-comments" aria-label="最近留言">
   ${list.length>1?'<button data-do="fold" aria-expanded="false" aria-label="展开留言" class="round">'+icon('next')+'</button>':''}
   <div>${list.slice(0,12).map(render).join('')}</div></section>`
}
export function dashboard({posts,moments,comments,friends,render}){
 return pulses(comments,render)+`<div class="panel-columns">
   ${calendar(posts)}${timeline(posts.slice(0,8),'paper','最近文章')}${timeline(posts.filter(p=>p.pinned),'flame','置顶文章')}
   </div>${tagCloud(posts)}
   <div class="panel-stats">
    ${anchor('/moment/',icon('compass')+moments.length+' 条瞬间')}
    ${anchor('/archive/',icon('paper')+posts.length+' 篇文章')}
    ${anchor('/friends/',icon('link')+friends.length+' 个友链')}
    <span>${icon('comment')}${comments.length} 条评论</span>
   </div>`
}
export function interactions({posts,comments,render}){
 const saved=demo?[]:ids(localStorage.own)
 const own=comments.filter(c=>saved.includes(c.id)||saved.includes(+c.parent))
 const recent=reading().map(id=>posts.find(p=>p.id===id)).filter(Boolean)
 const clear=recent.length?'<button data-do="forget">清空阅读记录</button>':''
 return `<div class="panel-personal">${pulses(own,render)}
    ${timeline(recent,'eye','最近看的文章',clear)}
    <small>阅读记录仅保存在当前标签页</small></div>`
}
