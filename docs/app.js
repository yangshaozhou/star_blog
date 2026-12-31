import {dashboard,interactions,calendar,reading} from './panel.js?v=10'
import {base} from './hosting.js?v=10'
import {initMotion,reduced,scrollBehavior,trackWords} from './motion.js?v=10'
import {site,localPath,asset,demo} from './paths.js?v=10'
import {leadPosts,slideOffset,nearestSlide} from './carousel.js?v=10'
import {recordGenres,displayRecord,sections,kinds,split,esc as e} from './model.js?v=10'
import {$,$$,api,btn,icon,pic,date,toast,modal} from './ui.js?v=10'
const path=localPath().replace(/\/+$/,'')+'/', parts=path.split('/').slice(1,-1).map(p=>{try{return decodeURIComponent(p)}catch{return ''}}),[key,sub,slug]=parts, query=new URLSearchParams(location.search)
const main=$('main'),head=$('#head'),root=document.documentElement,sys=matchMedia('(prefers-color-scheme:dark)')
const link=(url,txt,cls='')=>`<a href="${e(site(url))}" class="${cls}">${txt}</a>`
const a=(url,txt,cls)=>link(url,e(txt),cls)
const opt=(act,txt,cls='pill')=>`<button data-do="${e(act)}" class="${cls}">${txt}</button>`
const tagUrl=t=>'/tag/'+encodeURIComponent(t)+'/'
const box=(name,n='')=>`<h1 class="sideTitle">${e(name)}<sup>${e(n)}</sup></h1>`
const grouped=(items,fn)=>Object.entries(Object.groupBy(items,fn))
const count=(label,n)=>e(label)+` <small>(${n})</small>`
const empty='<p class="empty">这里还没有内容。</p>'
const mode=()=>localStorage.theme||'light'
function theme(){
 root.dataset.theme=mode()==='auto'?(sys.matches?'dark':'light'):mode()
 const b=$('[data-do="theme"]')
 if(b)b.innerHTML=mode()==='auto'?'Ⓐ':icon(mode()==='light'?'sun':'moon',22)
 $$('[data-do^="mode:"]').forEach(b=>b.classList.toggle('active',b.dataset.do==='mode:'+mode()))
}
theme();sys.onchange=theme
let rows,S,posts,cats,moments,comments,feeds,friends,pages,post,authorPath='/author/sky/',title='',panelOpen=false
const byId=id=>rows.find(r=>r.id==id),all=t=>rows.filter(r=>r.type===t).sort((x,y)=>(y.date||'').localeCompare(x.date||'')||y.id-x.id)
const ofCat=c=>posts.filter(p=>p.category==c.id),catPath=c=>'/category/'+c.section+'/'+c.slug+'/'
const avatar=()=>pic(S.avatar,S.author,'avatar')
const urlOf=r=>!r?'/board/':r.type==='moment'?'/moment/'+r.id+'/':'/'+r.id+'/'
const targetOf=c=>{
 const idx=forPost(c.target).filter(r=>!r.parent).findIndex(r=>r.id==(c.parent||c.id))
 return urlOf(byId(c.target))+(idx>=10?'?comments='+(Math.floor(idx/10)+1):'')+'#comment-'+c.id
}
const forPost=id=>comments.filter(c=>c.target==id)
const rand=arr=>arr[Math.floor(Math.random()*arr.length)]
const search=()=>`<form class="searchbar" action="${site('/')}"><input type="search" name="s" required value="${e(query.get('s'))}" aria-label="搜索" placeholder="输入关键字搜索 ⋯"><button class="round hot" aria-label="搜索">${icon('search')}</button></form>`
function header(){
 const item=(url,name,ic,children='')=>`<div class="navitem">${link(url,icon(ic)+e(name)+(children?icon('next',12):''))}${children?'<div>'+children+'</div>':''}</div>`
 const sec=k=>item('/category/'+k+'/',sections[k],k==='photo'?'image':'book',k==='say'?'':cats.filter(c=>c.section===k).map(c=>a(catPath(c),c.name)).join(''))
 const pageList=k=>pages.filter(p=>p.slug.startsWith(k+'/')).map(p=>a('/'+p.slug+'/',p.title)).join('')
 const menus=[
 ['开始浏览',item('/moment/','瞬间动态','comment',[...new Set(moments.flatMap(r=>split(r.tags)))].map(t=>a('/moment/tag/'+encodeURIComponent(t)+'/',t)).join(''))+sec('say')+sec('word')+sec('photo')+item('/archive/','文章归档','calendar',Object.entries(kinds).map(([k,v])=>a('/type/'+k+'/',v+'类型')).join(''))],
 ['专题',item('/board/','众言','comment')+item('/friends/','众星','link')+item('/footprint/','足迹','pin')+item('/mindful/','走心评论','comment')+item('/douban/','豆瓣记录','image',['音乐','电影','剧集','影评'].map(t=>a(tagUrl(t),t)).join(''))+item('/collection/','壹杯甜苦','book',['人间烟火','人间疾苦','心理','故事'].map(t=>a(tagUrl(t),t)).join(''))],
 ['关于',item(authorPath,'壹个人','user')+item('/statement/','壹些说明','book',pageList('statement'))+item('/think/',S.author+'的思考','compass',pageList('think'))]]
 head.innerHTML=`<div class="bar frame"><nav id="nav">${menus.map(([name,html],i)=>`<div class="group"><button data-do="group:${i}" aria-expanded="false">${name}</button><div class="dropdown glass">${html}</div></div>`).join('')}</nav>
 <a class="brand" href="${site('/')}" aria-label="首页"><img src="${e(asset(S.logo||'/img/logo.svg'))}" alt="">${e(S.name)}</a>
 <div class="tools">${btn('nav','查看菜单','compass','mobile') }${post||key==='board'?link('#comments',icon('comment',21)+'<small>'+forPost(post?.id||0).length+'</small>','desk'):key? '':btn('neighbor','随机访问友链','train','desk')}
 <div class="relative">${btn('theme','切换主题','sun','plain')}<div class="themes glass" hidden>${['auto','dark','light'].map((v,i)=>opt('mode:'+v,['Ⓐ 跟随系统','◕ 始终深色','☀ 始终浅色'][i])).join('')}</div></div>
 <button class="plain" data-do="panel" title="全站动态面板" aria-label="全站动态面板" aria-expanded="false" aria-controls="activity">${icon('menu')}</button></div></div><section id="activity" aria-label="全站动态面板" class="panel glass" hidden></section>`
 theme()
 $$('.group').forEach((el,i)=>{
   el.onpointerenter=ev=>{
     clearTimeout(menuTimer)
     if(ev.pointerType!=='mouse'||innerWidth<=900||panelOpen)return
     if(pinned===-1)openGroup(i)
     else if(i!==pinned)menuTimer=setTimeout(()=>openGroup(i),180)
   }
   el.onpointerleave=()=>{
     clearTimeout(menuTimer)
     if(pinned===-1)menuTimer=setTimeout(()=>openGroup(-1),300)
   }
 })
 $('#nav').onfocusout=ev=>{if(ev.relatedTarget&&!$('#nav').contains(ev.relatedTarget))openGroup(-1)}
}
let pinned=-1,menuTimer
function openGroup(id,pin=false){
 clearTimeout(menuTimer)
 pinned=pin?id:-1
 $$('.group').forEach((el,i)=>{el.classList.toggle('on',i==id);$('button',el).ariaExpanded=String(i==id)})}
function footer(){
 const p=rand(posts),days=Math.max(0,Math.floor((Date.now()-Date.parse(S.since))/86400000))
 $('footer').innerHTML=`<div class="frame"><div class="footgrid"><div>今天是${e(S.name)}的<h2>第 ${days} 天</h2></div><div>随机阅读<p>${p?a(urlOf(p),p.title):'—'}</p></div><div>壹行随十人<p>${friends.slice(0,10).map(f=>a(f.url,f.name)).join(' ')}</p></div></div>© ${e(S.name)} · ${a('/feed.xml','RSS')} · ${a('/','首页')}</div>`
}
function cards(list){
 return list.map(r=>{
 const c=byId(r.category),url=urlOf(r)
 return `<article class="cover" style="--tone:${r.color}">${link(url,pic(r.cover,r.title)+'<i class="enter-card" aria-hidden="true">'+icon('next',28)+'</i>','photo')}
 <div class="badges">${link('/type/'+r.kind+'/',icon(r.kind,14)+date(r),'pill')}${link(url+'#comments',icon('comment',14)+'<span>'+forPost(r.id).length+' 条评论</span>','pill')}${link(authorPath,avatar(),'pill')}</div>
 <div class="chips">${a(catPath(c),c.name)} ${split(r.tags).map(t=>a(tagUrl(t),t)).join(' ')}</div>
 ${link(url,`<b>${e(r.title)}</b><span>${e(r.summary||r.title)}</span>`,'caption')}</article>`
 }).join('')||empty
}
function feedCards(list,home=false){
 return list.map(f=>{const r=byId(f.friend);return `<article class="tile rss ${home?'compact':''}"><div class="line">${link(r.url,pic(r.avatar,'','avatar')+e(r.name))}<small>${date(f)}</small>${home?link(f.url,icon('open',14)):''}</div>${link(f.url,`<b>${e(f.title)}</b><p>${e(f.summary)}</p>`)}</article>`}).join('')||empty
}
function mindCards(items){
 return items.map((c,i)=>{const r=byId(c.target);return `<article class="tile mind ${i%3===2||c.body.length>120?'wide':''}"><b>${initial(c)} ${e(c.name)}</b><small> │ ${e(c.date.replace('T',' '))}</small><p>${e(c.body)}</p>${a(targetOf(c),'│　发表在「'+(r?.title||r?.body||'众言')+'」','sub')}</article>`}).join('')||empty
}
const initial=c=>`<i class="initial" style="--h:${c.id*47%360}">${e(Array.from(c.name)[0])}</i>`
const featured=()=>comments.filter(c=>c.featured)
const sectionHeading=(en,cn)=>`<div class="heading"><small>${en}</small><h2>${cn}</h2></div>`
function home(){
 const intro=`<div class="greeting"><span>👋</span> 您好 ✦ 欢迎来到${e(S.name)} ${btn('random','随机一篇文章','compass')}</div><h1>${e(S.headline)}</h1><p>${e(S.intro)}</p>`
 const progress=Math.min(100,Math.max(0,Math.floor((Date.now()-Date.parse(S.since))/3155760000)))
 const groups=showcase()
 const latest=(type,en,name)=>{const list=posts.filter(r=>r.kind===type||(type==='image'&&r.kind==='gallery'));return list.length?sectionHeading(en,name)+'<div class="grid three">'+cards(list.slice(0,6))+'</div>':''}
 leads=leadPosts(posts)
 const markers=[null,...leads].map((p,i)=>`<button data-do="slide:${i}" aria-label="${p?'第 '+(i+1)+' 张 · '+e(p.title):'首页介绍'}" aria-current="${!i}" class="${i?'':'active'}">${i?'<span></span>':icon('home')}</button>`).join('')
 return `<div class="front-stage">
 <div class="feature-backdrop" aria-hidden="true">${leads.map(p=>`<div class="feature-frame" style="--cover-tone:${e(p.color)}"><div class="feature-image"></div></div>`).join('')}</div>
 <section class="hero" aria-label="首页轮播"><div class="planet"><i></i><i></i><i></i></div><div class="intro">${intro}</div><div class="feature-copy" hidden></div></section>
 <div class="frame home"><div class="controls"><div class="pill dots">${markers}</div>
 ${ticker()}<div class="feature-comments" hidden></div>
 <div class="actions">${leads.length?btn('prev','上一张','prev')+btn('next','下一张','next')+btn('play','自动轮播','play'):''}
 <div class="pill tabs">${opt('site',icon('user',14)+' 站点','active')+opt('friends',icon('link',14)+' 友链','')}</div></div></div>
 <div id="recent"></div></div></div>
 <div class="frame">${groups}
 ${latest('image','NEW IMAGE','最新图文动态')}${latest('video','NEW VIDEO','最新视频动态')}
 ${sectionHeading('OUR MIND','走心评论')}<div class="grid">${mindCards(featured().slice(0,6))}</div><div class="center">${a('/mindful/','＋ 更多走心评论','pill')} ${a('/board/','留下温度不虚此行','pill hot')}</div>
 ${sectionHeading('OUR TIME','共赴十年之约')}<div class="ten">${e(S.since)} <progress value="${progress}" max="100"></progress> ${progress}%</div></div>`
}
let slide=0,playing,leads=[],cardObserver,closeTicker
function leadCopy(p){
 const c=byId(p.category)
 return `<div class="feature-meta pill">${icon(p.kind,15)} ${a(catPath(c),c.name)}<span>✦</span><time>${date(p)}</time>
 <a href="${e(site(urlOf(p)))}" aria-label="查看文章" class="read-feature">${icon('open',14)}</a></div>
 <h2>${a(urlOf(p),p.title)}</h2>${p.summary?'<p>'+e(p.summary)+'</p>':''}`
}
function leadComments(p){
 const list=forPost(p.id)
 const readers=list.slice(0,5).map(c=>`<a class="reader" data-comment="${c.id}" href="${e(site(targetOf(c)))}" aria-label="${e(c.name)} 的评论">${initial(c)}</a>`).join('')
 const sheet=readers?`<div class="reader-note" inert>
   <a class="reader-meta" href="#comments"><span></span> ✦ <time></time>${icon('open',14)}</a>
   <p id="reader-text"></p>
 </div>`:''
 return readers+sheet+a(urlOf(p)+'#comments',list.length?list.length+' 条评论':'查看评论','feature-count')
}

// One glass surface spans both the comment preview and the row of readers.
// Only its text changes as the pointer travels between avatars.
function initReaders(){
 const group=$('.feature-comments')
 function show(reader){
   const sheet=$('.reader-note',group)
   const comment=byId(reader.dataset.comment)
   if(!sheet||!comment)return
   const meta=$('.reader-meta',sheet)
   meta.href=reader.href
   $('span',meta).textContent=comment.name
   $('time',meta).textContent=date(comment)
   $('p',sheet).textContent=comment.body
   for(const el of $$('.reader',group)){
     el.classList.toggle('selected',el===reader)
     if(el===reader)el.setAttribute('aria-describedby','reader-text')
     else el.removeAttribute('aria-describedby')
   }
   sheet.inert=false
 }
 function dismiss(){
   const sheet=$('.reader-note:not([inert])',group)
   if(!sheet)return
   const reader=$('.selected',group)
   if(sheet.contains(document.activeElement))reader?.focus({preventScroll:true})
   reader?.classList.remove('selected')
   reader?.removeAttribute('aria-describedby')
   sheet.inert=true
 }
 group.onpointerover=ev=>{
   const reader=ev.target.closest('.reader')
   if(reader&&ev.pointerType==='mouse'&&!reader.contains(ev.relatedTarget))show(reader)
 }
 group.onpointerleave=ev=>{
   if(ev.pointerType==='mouse'&&!group.querySelector(':focus-visible'))dismiss()
 }
 group.addEventListener('focusin',ev=>{
   if(ev.target.matches('.reader:focus-visible'))show(ev.target)
   if(ev.target.matches('.feature-count'))dismiss()
 })
 group.addEventListener('focusout',ev=>{if(!group.contains(ev.relatedTarget))dismiss()})
 group.onclick=ev=>{
   const reader=ev.target.closest('.reader')
   if(!reader||reader.classList.contains('selected')||!ev.detail)return
   if(ev.pointerType==='touch'||ev.pointerType==='pen'||matchMedia('(hover:none)').matches){
     ev.preventDefault()
     show(reader)
   }
 }
 document.addEventListener('pointerdown',ev=>{if(!group.contains(ev.target))dismiss()},{passive:true})
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape')dismiss()})
 window.addEventListener('pagehide',dismiss)
}
function goSlide(i){
 const count=leads.length+1
 const next=(Number(i)+count)%count
 if(next===slide)return
 slide=next
 const p=leads[slide-1],stage=$('.front-stage'),copy=$('.feature-copy'),feedback=$('.feature-comments')
 const ticker=$('.ticker')
 if(ticker){
   closeTicker()
   ticker.hidden=!!p
 }
 stage.classList.toggle('show-post',!!p)
 head.classList.toggle('on-cover',!!p)
 $('.intro').inert=!!p
 copy.hidden=feedback.hidden=!p
 copy.innerHTML=p?leadCopy(p):''
 feedback.innerHTML=p?leadComments(p):''
 $$('.feature-frame',stage).forEach((frame,index)=>{
   const active=index===slide-1
   // Request only visited covers. A late load can affect only its own
   // frame, never the selected article or its palette.
   if(active&&!$('img',frame)){
     const image=new Image()
     image.alt=''
     image.decoding='async'
     image.onload=()=>image.classList.add('ready')
     image.onerror=()=>image.remove()
     $('.feature-image',frame).append(image)
     image.src=asset(p.cover)
   }
   frame.classList.toggle('current',active)
 })
 $$('.dots button').forEach((b,j)=>{
   b.classList.toggle('active',slide===j)
   b.setAttribute('aria-current',String(slide===j))
 })
}
function advanceHome(){
 if(document.hidden||panelOpen||$('dialog').open)return
 const hero=$('.hero')
 if(hero.getBoundingClientRect().bottom<100||hero.matches(':focus-within')||
   $('.controls').querySelector('.ticker.is-open,.reader-note:not([inert]),.feature-comments:focus-within'))return
 goSlide(slide+1)
}
function recent(friend=false){
 if(cardObserver)for(const tile of $$('.recent > .tile'))cardObserver.unobserve(tile)
 const list=posts.slice(0,9)
 $('#recent').innerHTML='<div class="recent">'+(friend?feedCards(feeds.slice(0,9),true):list.map(r=>{const c=byId(r.category);return `<article class="tile mini" style="--tone:${r.color}"><div class="line">${link(catPath(c),icon(r.kind,15)+e(c.name))}<small>${date(r)}</small>${link(urlOf(r),icon('open',14))}</div>${link(urlOf(r),`<div><b>${e(r.title)}</b><p>${e(r.summary)}</p></div>${pic(r.cover,r.title)}`,'excerpt')}</article>`}).join('')||empty)+'</div><div class="center">'+(friend?a('/friends/','＋ 查看友链页面','pill'):a('/archive/','＋ 查看文章归档','pill'))+'</div>'
 if(cardObserver&&!reduced.matches)for(const tile of $$('.recent > .tile'))cardObserver.observe(tile)
 $$('.tabs button').forEach((b,i)=>b.classList.toggle('active',i===Number(friend)))
}
const latestMoments=()=>moments.slice(0,9)
const previewMoment=m=>avatar()+'<b>'+e(S.author)+'</b><span>'+e(m.body)+'</span><time>'+date(m)+'</time>'
function ticker(){
 const list=latestMoments()
 if(!list.length)return ''
 return `<div class="ticker">
 <button class="ticker-trigger" type="button" aria-expanded="false" aria-controls="moment-popover" aria-label="查看最近瞬间">${previewMoment(list[0])}</button>
 <section class="moment-popover" id="moment-popover" aria-label="最近瞬间" inert>
 <div class="moment-surface glass">
 <ul class="moment-list">${list.map(m=>`<li>
 <div class="moment-meta">${avatar()}<b>${e(S.author)}</b><time>${date(m)}</time>
 <a href="${e(site(urlOf(m)))}" target="_blank" rel="noopener" aria-label="${date(m)} 查看瞬间详情（新标签页）" title="查看瞬间详情（新标签页）"><span>${e(m.mood)}</span>${icon('open',14)}</a></div>
 <p>${e(m.body)}</p></li>`).join('')}</ul>
 <div class="moment-foot">${a('/moment/','＋ 查看更多瞬间','pill')}<button type="button" class="round" aria-label="收起最近瞬间">×</button></div>
 </div></section></div>`
}
function initTicker(){
 const root=$('.ticker')
 if(!root)return
 const trigger=$('.ticker-trigger',root),panel=$('.moment-popover',root),list=$('.moment-list',root)
 const items=latestMoments()
 let n=0,timer,leaveTimer,opened=false,layoutFrame=0
 function resume(){
   clearInterval(timer)
   if(!opened&&!reduced.matches&&items.length>1)timer=setInterval(()=>{
     if(root.hidden||document.hidden||root.contains(document.activeElement))return
     n=(n+1)%items.length
     trigger.innerHTML=previewMoment(items[n])
   },5200)
 }
 // Anchor the entire hit area to the capsule. The animated child never
 // changes that area, even when the pointer outruns the reveal animation.
 function fitAbove(){
   layoutFrame=0
   if(!opened)return
   const box=trigger.getBoundingClientRect()
   const top=Math.max(0,head.getBoundingClientRect().bottom)
   if(box.bottom<=top||box.top>=innerHeight){close();return}
   const room=Math.max(0,Math.floor(box.bottom-top))
   panel.style.setProperty('--room',(room>150?room-8:room)+'px')
   panel.classList.toggle('compact',room<=150)
 }
 function scheduleFit(){
   if(opened&&!layoutFrame)layoutFrame=requestAnimationFrame(fitAbove)
 }
 function open(keyboard=false){
   clearTimeout(leaveTimer)
   if(!opened){
     opened=true
     clearInterval(timer)
     fitAbove()
     if(!opened)return
     $('.moment-surface',panel).scrollTop=0
     list.scrollTop=0
     panel.inert=false
     trigger.setAttribute('aria-expanded','true')
     root.classList.add('is-open')
   }
   if(keyboard)requestAnimationFrame(()=>{
     if(opened&&document.activeElement===trigger)$('a',list).focus({preventScroll:true})
   })
 }
 function close(restore=false){
   clearTimeout(leaveTimer)
   if(!opened)return
   opened=false
   cancelAnimationFrame(layoutFrame)
   layoutFrame=0
   root.classList.remove('is-open')
   trigger.setAttribute('aria-expanded','false')
   if(restore)trigger.focus({preventScroll:true})
   panel.inert=true
   resume()
 }
 root.onpointerenter=ev=>{
   clearTimeout(leaveTimer)
   if(ev.pointerType==='mouse'&&!ev.buttons&&matchMedia('(hover:hover)').matches)open()
 }
 root.onpointerleave=ev=>{
   if(ev.pointerType==='mouse')leaveTimer=setTimeout(()=>{
     if(!root.matches(':hover')&&!panel.querySelector(':focus-visible'))close()
   },140)
 }
 trigger.onclick=ev=>open(ev.detail===0)
 trigger.onkeydown=ev=>{
   if(['ArrowDown','ArrowUp'].includes(ev.key)){ev.preventDefault();open(true)}
 }
 $('.moment-foot button',root).onclick=()=>close(true)
 root.onfocusout=ev=>{if(ev.relatedTarget&&!root.contains(ev.relatedTarget))close()}
 document.addEventListener('pointerdown',ev=>{if(opened&&!root.contains(ev.target))close()},{passive:true})
 document.addEventListener('keydown',ev=>{
   if(opened&&ev.key==='Escape')close(root.contains(document.activeElement))
 })
 window.addEventListener('scroll',scheduleFit,{passive:true})
 window.addEventListener('resize',scheduleFit)
 root.parentElement.addEventListener('animationend',ev=>{
   if(ev.target===root.parentElement)scheduleFit()
 })
 window.addEventListener('pagehide',()=>close())
 reduced.addEventListener('change',resume)
 resume()
 return close
}
function initHome(){
 recent();initShowcase();closeTicker=initTicker();initReaders();trackWords(main)
 const hero=$('.hero')
 let touch
 hero.addEventListener('touchstart',ev=>{touch=ev.touches.length===1?ev.touches[0]:null},{passive:true})
 hero.addEventListener('touchcancel',()=>{touch=null},{passive:true})
 hero.addEventListener('touchend',ev=>{
   if(!touch||ev.touches.length)return
   const end=ev.changedTouches[0],dx=end.clientX-touch.clientX,dy=end.clientY-touch.clientY
   touch=null
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)goSlide(slide+(dx<0?1:-1))
 },{passive:true})
}
function route(){
 if(!key&&!query.has('s'))return home()
 return otherPages()
}

function panel(mine=false){
 const box=$('.panel')
 if(!box.children.length)box.innerHTML=`<div class="panel-top">
   ${link('/archive/','👋　欢迎来到'+e(S.name)+'，为您导读全站动态 '+icon('next',13),'pill')}${search()}</div>
   <div class="panel-body"></div>
   <div class="panel-dock glass">${opt('global',icon('compass')+'全站动态')}${opt('mine',icon('user')+'我的互动')}</div>`
 const render=c=>link(targetOf(c),initial(c)+'<div><small>'+e(c.name)+'　'+date(c)+' 留言</small><p>'+e(c.body)+'</p></div>','pulse')
 const body=$('.panel-body')
 body.innerHTML=(mine?interactions:dashboard)({posts,moments,comments,friends,render})
 body.scrollTop=0
 for(const b of $$('.panel-dock button'))b.ariaPressed=String((b.dataset.do==='mine')===mine)
}
function togglePanel(on){
 panelOpen=on
 $('.panel').hidden=!on
 const button=$('[data-do="panel"]')
 button.ariaExpanded=String(on)
 button.ariaLabel=button.title=on?'关闭全站动态面板':'全站动态面板'
 button.innerHTML=on?'✕':icon('menu')
 document.body.classList.toggle('overlay',on)
 main.inert=$('footer').inert=on
 if(on)panel()
}
function shut(){
 openGroup(-1);$('#nav').classList.remove('expanded');$('.themes').hidden=true
 if(panelOpen)togglePanel(false)
}
async function act(b){
 const [cmd,arg,index]=b.dataset.do.split(':')
 if(cmd==='group'){
   if(innerWidth<=900){
     const group=b.closest('.group')
     b.ariaExpanded=String(!group.classList.toggle('collapsed'))
   }else{
     if(panelOpen)shut()
     openGroup(pinned===+arg?-1:+arg,true)
   }
   return
 }
 if(cmd==='nav'){
 const on=$('#nav').classList.contains('expanded');shut();$('#nav').classList.toggle('expanded',!on)
 $$('.group').forEach(g=>{g.classList.remove('collapsed');$('button',g).ariaExpanded=String(!on)})
 return
 }
 if(cmd==='theme'){openGroup(-1);$('#nav').classList.remove('expanded');$('.themes').hidden=!$('.themes').hidden;return}
 if(cmd==='mode'){localStorage.theme=arg;theme();$('.themes').hidden=true;return}
 if(cmd==='panel'){
 const was=panelOpen;shut();if(was)return
 togglePanel(true);return
 }
 if(cmd==='month'){
 const dir=b.dataset.dir
 $('.panel-calendar').outerHTML=calendar(posts,arg)
 const buttons=$('.panel-months')
 const nextButton=$('button[data-dir="'+dir+'"]',buttons)||$('button',buttons)
 nextButton?.focus({preventScroll:true})
 return
 }
 if(cmd==='fold'){
 const open=b.closest('.panel-comments').classList.toggle('unfolded')
 b.ariaExpanded=String(open);b.ariaLabel=open?'收起留言':'展开留言'
 return
 }
 if(cmd==='forget'){
 reading(null);panel(true);$('[data-do="mine"]').focus();return
 }
 if(['global','mine'].includes(cmd))return panel(cmd==='mine')
 if(cmd==='random'||cmd==='neighbor'){
 const dest=cmd==='neighbor'?rand(friends)?.url:posts.length?urlOf(rand(posts)):null;if(dest)location.assign(site(dest));else toast('暂无内容')
 }
 if(cmd==='slide')goSlide(arg)
 if(cmd==='next'||cmd==='prev')goSlide(slide+(cmd==='next'?1:-1))
 if(cmd==='play'){
 if(playing){clearInterval(playing);playing=null;b.innerHTML=icon('play');b.ariaLabel=b.title='自动轮播'}
 else{goSlide(slide+1);playing=setInterval(advanceHome,5000);b.innerHTML=icon('pause');b.ariaLabel=b.title='暂停轮播'}
 }
 if(['site','friends'].includes(cmd))recent(cmd==='friends')
 if(['profile','activity'].includes(cmd)){
 $('#activity').hidden=cmd==='profile';$('#profile').hidden=cmd!=='profile'
 $$('.authorbody button').forEach(el=>el.classList.toggle('active',el===b))
 $('.authorbody').scrollIntoView({behavior:scrollBehavior()})
 }
 if(cmd==='apply'){
 modal(`<h2>添加友链</h2><p>提交后由本站管理员审核。</p><form class="apply" data-public="apply"><input placeholder="站点名称" name="name" required maxlength="40"><input placeholder="https://…" name="url" required type="url"><textarea name="description" placeholder="简单介绍一下你的站点"></textarea>${challenge()}<button class="pill hot">提交申请</button></form>`)
 await refresh($('dialog form'))
 }
 if(cmd==='record'){const r=byId(arg);modal(`${pic(r.cover,r.title)}<h2>${e(r.title)}</h2>${e(r.genre)} · ${e(r.status)} ${r.rating?' · '+e(r.rating)+' 分':''}${prose(r.body)}${r.url?a(r.url,'查看详情 →'):''}`)}
 if(cmd==='reply'){
 const f=$('form[data-public]');f.elements.parent.value=arg||''
 $('#reply').innerHTML=arg?'回复 '+e(byId(arg).name)+' <button type="button" data-do="reply">取消回复</button>':''
 $('textarea',f).focus()
 }
 if(cmd==='more-emoji'){
   const open=b.parentElement.classList.toggle('expanded')
   b.ariaLabel=open?'收起表情':'展开表情';b.textContent=open?'−':'＋'
 }
 if(cmd==='emoji'){const el=$('#comments textarea');el.setRangeText(arg,el.selectionStart,el.selectionEnd,'end');el.focus()}
 if(cmd==='captcha')return refresh(b.closest('form'))
 if(cmd==='share')modal(`<h3>分享文章</h3><p>${e(post.title)}</p><input value="${e(location.origin+site(urlOf(post)))}" readonly> ${opt('copy','复制链接','pill hot')}`)
 if(cmd==='copy'){const el=$('dialog input');el.select();try{await navigator.clipboard.writeText(el.value);b.textContent='已复制'}catch{b.textContent='请手动复制选中内容'}}
 if(cmd==='read'){
 if(speechSynthesis.speaking){speechSynthesis.cancel();b.textContent='朗读 ▷';return}
 const u=new SpeechSynthesisUtterance(post.title+'。'+post.body);u.lang='zh-CN';u.onend=()=>b.textContent='朗读 ▷';u.onerror=()=>b.textContent='当前语音不可用';b.textContent='停止朗读';speechSynthesis.speak(u)
 }
 if(cmd==='track'||cmd==='audio')selectTrack(cmd==='track'?Number(arg):track)
 if(['forward','back','index'].includes(cmd)){
 const rail=$('.rail',b.closest('.gallery')),step=rail.children[1].offsetLeft-rail.children[0].offsetLeft,n=rail.children.length
 const i=arg?Number(arg):(Math.round(rail.scrollLeft/step)+n+(cmd==='forward'?1:-1))%n
 rail.scrollTo({left:i*step,behavior:scrollBehavior()})
 }
 if(cmd==='zoom'){
 const list=split(byId(arg).gallery),i=Number(index),n=list.length
 modal(pic(list[i],'大图')+(n>1?`<div class="center">${btn('zoom:'+arg+':'+((i+n-1)%n),'上一张','prev')}　${i+1} / ${n}　${btn('zoom:'+arg+':'+((i+1)%n),'下一张','next')}</div>`:''),'lightbox')
 }
}
async function submit(form){
 const button=$('button.hot:not([type="button"])',form)
 button.disabled=true
 let leaving=false
 try{
 const result=await api(form.dataset.public,Object.fromEntries(new FormData(form)))
 if(form.dataset.public==='comment'){
 localStorage.own=JSON.stringify([...JSON.parse(localStorage.own||'[]'),result.id])
 if(!result.pending){leaving=true;const u=new URL(location.href);if(!form.elements.parent.value)u.searchParams.delete('comments');u.hash='comment-'+result.id;if(location.search===u.search){location.hash=u.hash;location.reload()}else location.assign(u);return}
 }
 form.reset();$('dialog').close();toast('已提交，等待审核')
 }catch(err){toast(err.message)}
 finally{button.disabled=false;if(form.isConnected&&!leaving)await refresh(form).catch(err=>toast(err.message))}
}
function scrollState(){
 head.classList.toggle('scrolled',scrollY>55)
 if($('.document'))$('.document').classList.toggle('readingMode',scrollY>60)
}
async function start(){
 if(demo&&key==='admin'){
   const {login}=await import('./cloud.js?v=10')
   const {admin}=await import('./admin.js?v=10')
   login(admin)
   return
 }
 rows=(await api('data')).map(displayRecord);S=byId(1);root.style.setProperty('--accent',S.accent)
 if(demo)window.addEventListener('pageshow',async ev=>{
   if(!ev.persisted)return
   // Keep the restored scroll position and controls when content is unchanged.
   try{
     const latest=(await api('data')).map(displayRecord)
     if(JSON.stringify(latest)!==JSON.stringify(rows))location.reload()
   }catch{/* Keep the restored document available when offline. */}
 })
 if(key==='admin'){const {admin}=await import('./admin.js?v=10');return admin()}
 posts=all('post');moments=all('moment');comments=all('comment');feeds=all('feed');pages=all('page').reverse();cats=all('category').reverse();friends=all('friend').reverse()
 post=posts.find(r=>r.id==key);document.body.className=post?'detail':(['archive','moment'].includes(key)?'view-'+key:key||'index')
 header();main.innerHTML=route();footer()
 document.title=(title||S.tagline)+' – '+S.name
 if($('.hero'))initHome()
 cardObserver=initMotion(main,base)
 if(post){reading(post.id);if(!demo)api('view',{id:post.id}).then(r=>$('#views').textContent=r.views).catch(()=>toast('浏览量未更新'));if($('audio'))audioInit()}
 if($('#map'))(await import('./map.js?v=10')).mount([...posts,...moments].filter(r=>r.place&&r.lat&&r.lon),query.get('point'))
 $$('.rail').forEach(rail=>{if(rail.children.length>1)rail.onscroll=()=>{
 const step=rail.children[1].offsetLeft-rail.children[0].offsetLeft
 $$('.indicators button',rail.parentElement).forEach((b,i)=>b.classList.toggle('active',i===Math.round(rail.scrollLeft/step)))
 }})
 document.addEventListener('click',ev=>{
 const el=ev.target,b=el.closest('[data-do]')
 if(!el.closest('header')||el.closest('header a')||!el.closest('button,.panel,#nav,.themes'))shut()
 else if(!el.closest('.relative'))$('.themes').hidden=true
 if(b)act(b).catch(err=>toast(err.message))
 })
 document.addEventListener('submit',ev=>{if(ev.target.dataset.public){ev.preventDefault();submit(ev.target)}})
 document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'){
   const trigger=ev.target.closest('.dropdown')?.closest('.group')?.querySelector('button')
   const mobile=$('#nav').classList.contains('expanded')
   const wasPanel=panelOpen
   shut()
   if(wasPanel)$('[data-do="panel"]').focus()
   else if(mobile)$('[data-do="nav"]').focus()
   else trigger?.focus()
 }
 if(ev.key==='/'&&!/input|textarea|select/i.test(ev.target.tagName)&&!$('dialog').open){ev.preventDefault();if(!panelOpen)$('[data-do="panel"]').click();$('.panel input').focus()}
 if($('dialog.lightbox[open]')&&['ArrowLeft','ArrowRight'].includes(ev.key))$('dialog [aria-label="'+(ev.key==='ArrowLeft'?'上一张':'下一张')+'"]')?.click()
 })
 for(const f of $$('form[data-public]'))await refresh(f)
 addEventListener('scroll',scrollState,{passive:true});scrollState()
 if(location.hash)requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView())
}
export const ready=start().catch(err=>{console.error(err);main.innerHTML='<p class="empty">'+e(err.message)+'</p>'})

function pager(total,size=6,param='page',hash=''){
 const max=Math.max(1,Math.ceil(total/size)),page=Math.max(1,Math.min(max,parseInt(query.get(param))||1))
 const go=(v,label,cls)=>{const q=new URLSearchParams(query);q.set(param,v);return link('?'+q+hash,label,cls)}
 let html=''
 if(max>1){
   if(page>1)html+=go(page-1,'<span class="sr">上一页</span>'+icon('prev'),'round hot')
   if(page<max)html+=go(page+1,'<span class="sr">下一页</span>'+icon('next'),'round hot')
   for(let i=1;i<=max;i++)html+=i===1||i===max||Math.abs(page-i)<=1?go(i,i,'round '+(page===i?'active':'')):Math.abs(page-i)===2?'…':''
 }
 return {html:'<nav class="pager">'+html+'</nav>',slice:arr=>arr.slice((page-1)*size,page*size)}
}
function layout(name,num,desc,nav,body,bottom=''){
 title=name
 return `<div class="frame split"><aside><div>${box(name,num)}<p>${e(desc)}</p><nav class="sidelinks">${nav}</nav></div>${bottom}</aside><section>${body}${bottom.includes('pager')?'<div class="after-list">'+bottom+'</div>':''}</section></div>`
}
function listing(){
 let list=posts,name,nav='',desc=''
 if(query.has('s')){
 const q=query.get('s').trim().toLowerCase()
 list=list.filter(p=>[p.title,p.summary,p.body,p.tags].some(t=>t?.toLowerCase().includes(q)))
 name='搜索结果';desc='搜索方式覆盖标题、摘要和全文，建议扩大词意搜索。';nav=search()
 }else if(key==='category'){
 const cs=cats.filter(c=>c.section===sub),cur=cs.find(c=>c.slug===slug)
 if(!Object.hasOwn(sections,sub)||slug&&!cur)return missing()
 name=cur?.name||sections[sub];desc=cur?.description||{word:'把想法落在纸上，把生活慢慢读完。',photo:'从取景框望出去，山川湖海都有了回音。',say:'短短一句，留给明天。'}[sub]
 list=list.filter(r=>cur?r.category==cur.id:byId(r.category).section===sub)
 nav=(cur?a('/category/'+sub+'/', '全部'+sections[sub]):'')+(sub==='say'?'':cs.map(c=>link(catPath(c),count(c.name,ofCat(c).length),cur===c?'active':'')).join(''))
 }else if(key==='date'){
 name=sub;list=list.filter(r=>r.date.startsWith(sub));nav=a('/archive/','文章归档')
 }else if(key==='type'){
 name=(kinds[sub]||'其他')+'类型';list=list.filter(p=>p.kind===sub)
 nav=Object.entries(kinds).map(([k,v])=>a('/type/'+k+'/',v+'类型',k===sub?'active':'')).join('')
 }else{
 const t=({music:'音乐',film:'电影',drama:'剧集',cinecism:'影评',psychology:'心理',story:'故事','worldly-minded':'人间烟火',suffering:'人间疾苦'})[sub]||sub
 name=t||'壹杯甜苦';list=list.filter(p=>split(p.tags).some(x=>t?x===t:['人间烟火','人间疾苦','心理','故事'].includes(x)))
 nav=[...new Set(list.flatMap(p=>split(p.tags)))].map(v=>a(tagUrl(v),v)).join('')
 }
 const pg=pager(list.length)
 return layout(name,list.length+'篇',desc,nav,'<div class="grid">'+cards(pg.slice(list))+'</div>',pg.html)
}
function archive(){
 const months=grouped(posts,p=>p.date.slice(0,7))
 return layout('文章归档',posts.length+'篇','让日历替我们记得每一天。',grouped(posts,p=>p.date.slice(0,4)).reverse().map(([y,l])=>link('/date/'+y+'/',count(y+'年',l.length))).join(''),'<div class="columns">'+months.map(([m,l])=>`<div><h2 class="outline">${a('/date/'+m+'/',m.replace('-','年')+'月')}</h2><div class="tile archive">${l.map(p=>link(urlOf(p),'<time>'+p.date.slice(8,10)+'日</time>'+e(p.title))).join('')}</div></div>`).join('')+'</div>')
}
function prose(text=''){
 return '<div class="prose">'+text.split(/\n+/).map(line=>{
 if(line.startsWith('- '))return '<ul><li>'+e(line.slice(2))+'</li></ul>'
 const inline=/^!\[([^\]]*)\]\((\/(?:img\/[\w-]+\.jpg|media\/\d+))\)$/.exec(line.trim())
 if(inline)return '<figure>'+pic(inline[2],inline[1])+'<figcaption>'+e(inline[1])+'</figcaption></figure>'
 const m=/^(## |### |> )/.exec(line),t=({'## ':'h2','### ':'h3','> ':'blockquote'})[m?.[0]]||'p'
 return '<'+t+'>'+e(line.slice(m?.[0].length||0))+'</'+t+'>'
 }).join('').replaceAll('</ul><ul>','')+'</div>'
}
const challenge=()=>'<label class="captcha"><span></span><input required inputmode="numeric" placeholder="验证码" name="answer"><input type="hidden" name="token"><button type="button" data-do="captcha" aria-label="换一题">↻</button></label>'
async function refresh(form){const c=await api('challenge');$('.captcha span',form).textContent=c.question;form.elements.token.value=c.id;form.elements.answer.value=''}
function thread(target){
 const list=forPost(target),top=list.filter(c=>!c.parent),pg=pager(top.length,10,'comments','#discussion')
 const row=c=>`<div class="comment" id="comment-${c.id}"><div class="line">${initial(c)}<b>${c.url?a(c.url,c.name):e(c.name)}</b><small>${e(c.date.replace('T',' '))}</small>${demo?'':opt('reply:'+(c.parent||c.id),'回复','pill')}</div><p>${e(c.body)}</p>${c.parent?'':list.filter(r=>r.parent==c.id).reverse().map(row).join('')}</div>`
 if(demo){
   const subject=target?(byId(target)?.title||'瞬间 '+target):'众言'
   const url='https://github.com/yangshaozhou/star_blog/issues/new?title='+encodeURIComponent('留言 · '+subject)
   return `<section id="comments"><h3 id="discussion">留言与评论 · ${list.length}</h3><p>${a(url,'在 GitHub 公开留言 ↗','pill')} <small>需登录 GitHub，留言显示在 Issues 中。</small></p>${pg.slice(top).map(row).join('')}${pg.html}</section>`
 }
 return `<section id="comments"><h3>${icon('comment')} 来几句走心的评论吧</h3><form data-public="comment">
 <input type="hidden" name="target" value="${target}"><input type="hidden" name="parent"><div id="reply"></div>
 <textarea required name="body" maxlength="3000" placeholder="一句走心评论，胜过千言万语"></textarea>
 <div class="emoji-row"><div class="emojis">${Array.from('😀😁😂😃😄😅😆😇😉😊😋😌😍😎😏😐😑😒😓😔😕😖😗😘😚😜😝😞😟😠😡😢😭😳😴🤗🤔🥰👍🌷💗✨').map(v=>`<button type="button" data-do="emoji:${v}">${v}</button>`).join('')}</div><button class="round hot" data-do="more-emoji" aria-label="展开表情" type="button">＋</button></div>
 <div class="fields"><input name="name" required maxlength="40" placeholder="姓名 *"><input name="email" type="email" placeholder="邮箱（不公开）"><input name="url" type="url" placeholder="博客链接">${challenge()}<button class="pill hot">发表评论</button></div></form>
 <h3 id="discussion">全部评论 · ${list.length}</h3>${pg.slice(top).map(row).join('')||empty}${pg.html}</section>`
}
function gallery(r){
 const list=split(r.gallery)
 return list.length?`<div class="gallery" data-id="${r.id}"><div class="rail">${list.map((u,i)=>opt('zoom:'+r.id+':'+i,pic(u,(r.title||'瞬间')+' '+(i+1)),'')).join('')}</div>${list.length>1?`${btn('back','上一张','prev')}${btn('forward','下一张','next')}<div class="indicators">${list.map((_,i)=>opt('index:'+i,i+1,i?'':'active')).join('')}</div>`:''}</div>`:''
}
function player(r){
 const tracks=r.playlist?.split('\n').filter(Boolean).map(t=>t.split('|'))||[]
 if(!tracks.length)return ''
 return `<section class="player" style="--tone:${r.color}"><audio preload="metadata"></audio><div class="line"><button data-do="audio" aria-label="播放">${pic(r.cover)}<i></i></button><div id="track"></div><div class="wave"><div>${Array.from({length:100},(_,i)=>`<i style="height:${12+Math.abs(Math.sin(i*.72)*Math.sin(i*.074))*85}%"></i>`).join('')}</div><input type="range" min="0" value="0" max="1000" aria-label="播放进度"><small></small></div></div>
 ${tracks.map(([name,artist,u],i)=>`<button data-src="${e(asset(u.trim()))}" data-do="track:${i}"><span>${i+1}</span>${pic('/img/'+(i%9+1)+'.jpg','','avatar')}<div><b>${e(name)}</b><small>${e(artist)}</small></div><time></time>${icon('play',12)}</button>`).join('')}</section>`
}
let track=-1
function audioInit(){
 const el=$('audio'),slider=$('.wave input'),list=$$('[data-src]'),fmt=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
 const update=()=>{
   const d=el.duration||0,t=el.currentTime
   if(list[track]){
     const symbol=el.paused?'play':'pause'
     const current=$('svg',list[track])
     if(!current.classList.contains('icon-'+symbol))current.outerHTML=icon(symbol,12)
   }
   slider.value=d?t*1000/d:0
   $('.wave small').textContent=fmt(t)+' / '+fmt(d)
   $('.wave').style.setProperty('--progress',slider.value/10+'%')
   $('[data-do="audio"] i').innerHTML=icon(el.paused?'play':'pause',24)
   $('[data-do="audio"]').ariaLabel=el.paused?'播放':'暂停'
 }
 el.onloadedmetadata=el.ontimeupdate=el.onplay=el.onpause=update
 // Metadata requests use byte ranges. Only load durations for this playlist.
 for(const button of list){
   const sample=new Audio()
   sample.preload='metadata'
   sample.onloadedmetadata=()=>{
     if(Number.isFinite(sample.duration))$('time',button).textContent=fmt(sample.duration)
   }
   sample.src=button.dataset.src
 }
 el.onerror=()=>toast('此音频无法播放，请检查文件格式')
 el.onended=()=>{if(track<list.length-1)selectTrack(track+1)}
 slider.oninput=()=>{if(el.duration)el.currentTime=el.duration*slider.value/1000}
 selectTrack(0,false);update()
}
function selectTrack(i,play=true){
 const el=$('audio'),list=$$('[data-src]')
 if(track!==i){
   if(track>=0)$('svg',list[track]).outerHTML=icon('play',12)
   track=i;el.src=list[i].dataset.src;$('#track').innerHTML=$('div',list[i]).innerHTML
   list.forEach((b,j)=>{b.classList.toggle('active',j===i);b.setAttribute('aria-current',String(i===j))})
 }else if(!el.paused){el.pause();return}
 if(play)el.play().catch(()=>toast('无法开始播放'))
}
function article(r){
 title=r.title
 const i=posts.indexOf(r),c=byId(r.category)
 const arrow=(p,k)=>p?link(urlOf(p),'<i class="sr">'+(k==='prev'?'上一篇':'下一篇')+'</i>'+icon(k)+'<span>'+e(p.title)+'</span>','round adjacent'):''
 return `<div class="post ${r.place?'located':''}" style="--tone:${r.color};--cover:url('${asset(r.cover||'/img/1.jpg')}')"><div class="posthead"><h1>${e(r.title)}</h1><div>${a(catPath(c),c.name)}　${split(r.tags).map(t=>a(tagUrl(t),t)).join('　')}</div>
 <p>${e(r.summary)}</p><div class="meta">${link(authorPath,'<em>文章作者</em><span>'+avatar()+' '+e(S.author)+'</span>','pill info-item')}<span class="info-item"><em>文章发布日期</em><span>${icon('calendar',13)} ${e(r.date.replace('T',' '))}</span></span>${demo?'':'<span class="info-item"><em>热度</em><span>'+icon('eye',14)+' <b id="views">'+r.views+'</b></span></span>'}
 ${[r.weather,r.mood,r.camera].filter(Boolean).map(s=>'<span>'+e(s)+'</span>').join('')}${r.place?(r.lat&&r.lon?link('/footprint/?point='+r.id,icon('pin',14)+e(r.place),'pill'):'<span>'+e(r.place)+'</span>'):''}
 ${btn('share','分享','share')}${'speechSynthesis' in window?opt('read','◖　┊┊┊┊ '+icon('play',13)):''}${arrow(posts[i+1],'prev')+arrow(posts[i-1],'next')}</div></div>
 <article class="paper"><div class="reading">${gallery(r)}${player(r)}${prose(r.body)}${r.video?`<video src="${e(asset(r.video))}" controls preload="metadata"></video>`:''}
 <div class="center">${opt('share',icon('share')+' 分享文章')} ${a('#comments','评论 '+forPost(r.id).length,'pill')}</div>${thread(r.id)}</div></article></div>`
}


function momentPage(){
 let list=moments
 if(sub==='tag')list=list.filter(r=>split(r.tags).includes(slug))
 else if(sub)list=list.filter(r=>r.id==sub)
 const pg=pager(list.length)
 return layout('瞬间动态',list.length+'篇','',a('/moment/','全部')+[...new Set(moments.flatMap(m=>split(m.tags)))].map(t=>link('/moment/tag/'+encodeURIComponent(t)+'/',count(t,moments.filter(m=>split(m.tags).includes(t)).length))).join(''),
 `<div class="stream"><div class="people">${link('/moment/',icon('book',30)+'全部')}${link(authorPath,avatar()+e(S.author))}</div>${pg.slice(list).map(r=>`<article class="tile moment"><div class="line">${avatar()}<div>${a(authorPath,S.author)}<small>${date(r)}</small></div>${link(urlOf(r),icon('open'),'round')}<small class="pill">${e(r.mood)}</small></div><p>${e(r.body)}</p>${gallery(r)}<div class="line">${split(r.tags).map(t=>a('/moment/tag/'+encodeURIComponent(t)+'/','#'+t)).join(' ')}${link(urlOf(r)+'#comments',icon('comment')+' '+forPost(r.id).length,'pill')}</div>${sub==r.id?thread(r.id):''}</article>`).join('')||empty}</div>`,pg.html)
}
function author(){
 title=S.author
 const pg=pager(posts.length,6,'page','#activity')
 return `<section class="authorhero" style="--portrait:url('${asset(S.portrait||'/img/author.jpg')}')"><div class="frame"><h1>你好，<br>我是 ${e(S.author)}</h1>${moments.slice(0,3).map(r=>link(urlOf(r),e(r.mood)+' '+date(r)+'<span>'+e(r.body)+'</span>','bubble')).join('')}</div></section>
 <div class="frame split authorbody"><div class="pill tabs">${opt('activity','作者动态','active')}${opt('profile','作者资料','')}</div><div id="activity"><div class="grid">${cards(pg.slice(posts))}</div>${pg.html}</div><div id="profile" hidden><div class="tile">${avatar()} <b>${e(S.author)}</b>${prose(S.bio)}</div><div class="tile">文章 ${posts.length}　瞬间 ${moments.length}　建站 ${S.since}</div></div></div>`
}
function friendPage(){
 const groups=grouped(friends,f=>f.group),items=id=>feeds.filter(f=>f.friend==id)
 return layout('众星',friends.length+'个','把散落在网络上的小站连成一片星空。愿我们常常串门，也常常写作。',groups.map(([g,l],i)=>link('#group'+i,count(g,l.length))).join(''),'<h2 class="outline">RSS动态聚合</h2><div class="grid feed">'+feedCards(feeds)+'</div>',demo?a('https://github.com/yangshaozhou/star_blog/issues/new?title=友链申请','在 GitHub 申请友链 ↗','pill hot'):opt('apply','＋ 添加友链','pill hot'))+
 '<div class="frame directory">'+groups.map(([g,l],i)=>`<section id="group${i}"><h2 class="outline">${e(g)}</h2><div class="grid three">${l.map(f=>`<article class="tile friend">${link(f.url,pic(f.avatar,'','avatar')+'<b>'+e(f.name)+'</b><p>'+e(f.description)+'</p>')}<div>${items(f.id).slice(0,2).map(r=>link(r.url,'<small>'+date(r)+'</small>'+e(r.title))).join('')||'暂无动态'}</div></article>`).join('')}</div></section>`).join('')+'</div>'
}
function recordPage(){
 title='豆瓣记录'
 const items=all('record'),kind=query.get('kind')||'Movie',status=query.get('status')||'看过',genre=query.get('genre')||'全部'
 const relevant=items.filter(r=>r.kind===kind)
 const filter=(arr,k,selected)=>arr.map(v=>{
   const q=new URLSearchParams(k==='kind'?{kind:v}:{kind,status,genre,[k]:v})
   if(q.get('genre')==='全部'||(k==='genre'&&selected===v))q.delete('genre')
   return a('?'+q,v,selected===v?'active':'')
 }).join('')
 const values=relevant.flatMap(r=>split(r.genre))
 const genres=[...new Set([...(Object.hasOwn(recordGenres,kind)?recordGenres[kind]:[]),...values])]
 const chosen=relevant.filter(r=>r.status===status&&(genre==='全部'||split(r.genre).includes(genre)))
 return `<div class="frame records">
 <nav aria-label="记录类型">${filter(['Movie','Music','Book','Game'],'kind',kind)}</nav>
 <nav class="genres" aria-label="类别">${filter(genres,'genre',genre)}${genre==='全部'?'':a('?'+new URLSearchParams({kind,status}),'全部 ×')}</nav>
 <div class="grid ${kind==='Music'?'albums':'three'}">${chosen.map(r=>opt('record:'+r.id,pic(r.cover,r.title)+'<b>'+(r.date?'<time>'+date(r)+' 标记</time>':'')+e(r.title)+(r.rating?'　'+e(r.rating):'')+' ›</b>','record')).join('')||empty}</div>
 <nav class="statuses" aria-label="记录状态">${filter(['看过','在看','想看'],'status',status)}</nav></div>`
}
function domainText(body){
 return body.split(/(?=^### )/m).filter(v=>v.trim()).map(block=>{
   const lines=block.trim().split('\n')
   const headings=[]
   while(lines.length&&/^#{2,3} /.test(lines[0]))headings.push(lines.shift())
   return '<section class="meaning">'+prose(headings.join('\n'))+prose(lines.join('\n'))+'</section>'
 }).join('')
}
function page(){
 const r=pages.find(p=>p.slug===parts.join('/'))
 if(!r){
 if(sub)return missing()
 const list=pages.filter(p=>p.slug.startsWith(key+'/'))
 return layout(key==='think'?S.author+'的思考':'壹些说明',list.length+'篇','', '','<div class="grid page-index">'+(list.map(p=>link('/'+p.slug+'/',`${pic(p.cover,p.title)}<h2>${e(p.title)}</h2><small>发布时间　${p.date}　 查看 ›</small><p>${e(p.body.replace(/^[-#]+ /gm,'').slice(0,80))}</p>`,'tile info pagecard')).join('')||empty)+'</div>')
 }
 title=r.title
 const sections=r.body.split(/^---\s*$/m),pg=pager(sections.length,1,'page','#copy')
 if(key==='think'){
   const logo=sub==='logos'
   const visual=logo?`<figure><img src="${e(asset(S.logo||'/img/logo.svg'))}" alt="${e(S.name)} 标识"></figure>`:''
   return `<article class="frame essay ${logo?'identity':''}">${visual}<div id="copy-essay">${(sub==='domain'?domainText:prose)(pg.slice(sections)[0])}${pg.html.replaceAll('#copy','#copy-essay')}<p class="sub">${e(r.title)}　·　${date(r)}</p>${a('/think/','‹ 返回目录','pill')}</div></article>`
 }
 return `<div class="document"><div class="horizon" style="background-image:url('${asset(r.cover||'/img/horizon.jpg')}')"><div><h1>${e(r.title)}</h1>${icon('calendar')} 更新时间　${date(r)}</div>${link('#copy','↓','round')}</div><article id="copy"><h1>${e(r.title)}</h1>${prose(pg.slice(sections)[0])}${pg.html}${a('/'+key+'/','‹ 返回目录','pill')}</article></div>`
}
function missing(){title='页面不存在';return '<div class="empty"><h1>404</h1>内容不存在或尚未公开。 '+a('/','回到首页')+'</div>'}
function otherPages(){
 if(post)return article(post)
 if(['category','date','tag','type','collection'].includes(key)||query.has('s'))return listing()
 if(key==='moment')return momentPage()
 if(key==='archive')return archive()
 if(key==='author')return author()
 if(key==='friends')return friendPage()
 if(key==='douban')return recordPage()
 if(key==='statement'||key==='think')return page()
 if(key==='footprint'){title='足迹';return '<div id="map"></div>'}
 if(key==='board'){
 title='众言'
 return `<div class="board" style="--board-img:url('${asset(S.boardImage||'/img/board.jpg')}')"><article><div class="reading">${box(title,forPost(0).length+'个')}<p>${e(S.board)}</p>${thread(0)}</div></article></div>`
 }
 if(key==='mindful'){
 const list=featured(),pg=pager(list.length)
 return layout('走心评论',list.length+'个','有些话，读完以后还会留在心里。把这些来自远方的故事，收在这里。','','<div class="grid">'+mindCards(pg.slice(list))+'</div>',pg.html)
 }
 return missing()
}

function showcase(){
 const order=['diary','note','tale','tips','changelog']
 const sort=c=>order.includes(c.slug)?order.indexOf(c.slug):100
 const groups=cats.filter(c=>c.section==='word'&&ofCat(c).length).sort((a,b)=>sort(a)-sort(b))
 if(!groups.length)return ''
 const anchors=groups.map((c,i)=>`<div>${link('#featured-'+c.id,'<span>'+(i+1)+'</span> '+e(c.name))}<a class="round" href="${site(catPath(c))}" aria-label="进入${e(c.name)}">${icon('next')}</a></div>`).join('')
 return `<div id="showcase">${sectionHeading('CATEGORIES','精选分类')}
 ${groups.map(c=>{
 const list=ofCat(c)
 const items=list.map(r=>`<article class="spot" style="--tone:${r.color}">
 ${link(urlOf(r),pic(r.cover,r.title)+'<i class="enter-card">'+icon('next',28)+'</i>','spot-image')}
 <div class="spot-copy">
 <div class="pill">${icon('calendar',12)} ${date(r)} ${demo?'':icon('eye',13)+' '+r.views+'°'} ${link(urlOf(r)+'#comments',icon('comment',12)+' '+forPost(r.id).length+'条')} ${link(urlOf(r),icon('open',14))}</div>
 ${link(urlOf(r),'<b>'+e(r.title)+'</b><p>'+e(r.summary||r.body)+'</p>')}</div></article>`).join('')
 return `<section class="feature-group" id="featured-${c.id}" aria-label="${e(c.name)}">
 <div class="group-title"><span aria-hidden="true" style="--letters:${Math.max(5,c.slug.length)}">${e(c.slug.toUpperCase())}</span><h2>${a(catPath(c),c.name)}</h2><p>${e(c.description)}</p></div>
 <div class="spot-list">${items}</div>
 ${list.length>1?`<div class="spot-controls"><div class="pill">${list.map((_,i)=>`<button aria-label="第 ${i+1} 张" data-spot="${i}"></button>`).join('')}</div>
 ${btn('spot-prev','上一张','prev')}${btn('spot-next','下一张','next')}${btn('spot-auto','自动轮播','play')}</div>`:''}</section>`
 }).join('')}<nav id="anchors" aria-label="精选分类导航" class="glass" hidden>${anchors}</nav></div>`
}
function initShowcase(){
 const nav=$('#anchors'),sections=$$('.feature-group')
 if(!nav)return
 const entries=[...nav.children]
 let current=-1
 function update(){
   const bounds=$('#showcase').getBoundingClientRect()
   nav.hidden=bounds.top>innerHeight*.6||bounds.bottom<innerHeight*.45
   const next=Math.max(0,sections.findLastIndex(el=>el.getBoundingClientRect().top<innerHeight*.45))
   if(current===next)return
   current=next
   entries.forEach((el,i)=>el.classList.toggle('active',i===next))
   nav.scrollLeft=entries[next].offsetLeft-(nav.clientWidth-entries[next].offsetWidth)/2
 }
 addEventListener('scroll',update,{passive:true});addEventListener('resize',update);update()
 for(const section of sections){
   const rail=$('.spot-list',section),dots=$$('[data-spot]',section),auto=$('[data-do=spot-auto]',section)
   if(!auto)continue
   const original=[...rail.children]
   let timer
   const narrow=matchMedia('(max-width:680px)')
   let selected=0
   function highlight(){
     const cards=[...rail.children]
     selected=original.indexOf(cards[nearestSlide(cards,rail.scrollLeft)])
     dots.forEach((dot,i)=>{
       dot.classList.toggle('active',i===selected)
       dot.setAttribute('aria-current',i===selected?'true':'false')
     })
   }
   function rotate(i,instant=false){
     const n=original.length,start=(i+n)%n
     if(narrow.matches){
       if(rail.firstElementChild!==original[0])rail.replaceChildren(...original)
       rail.scrollTo({left:slideOffset(original,start),behavior:instant?'instant':scrollBehavior()})
     }else{
       rail.replaceChildren(...original.slice(start),...original.slice(0,start))
       rail.scrollLeft=0
       if(!instant&&!reduced.matches&&rail.animate)
         rail.animate([{opacity:.65,transform:'translateX(12px)'},{opacity:1,transform:'none'}],{duration:320})
     }
     highlight()
   }
   narrow.onchange=()=>rotate(selected,true)
   const step=d=>rotate(selected+d)
   dots.forEach((dot,i)=>dot.onclick=()=>rotate(i))
   $('[data-do=spot-next]',section).onclick=()=>step(1)
   $('[data-do=spot-prev]',section).onclick=()=>step(-1)
   auto.onclick=()=>{
     if(timer){clearInterval(timer);timer=null}
     else{step(1);timer=setInterval(()=>{if(!document.hidden&&!rail.matches(':focus-within')&&section.getBoundingClientRect().bottom>0&&section.getBoundingClientRect().top<innerHeight)step(1)},4200)}
     auto.ariaLabel=auto.title=timer?'暂停轮播':'自动轮播'
     auto.innerHTML=icon(timer?'pause':'play')
   }
   rail.onscroll=highlight
   highlight()
 }
}

