import {mkdirSync,writeFileSync,readFileSync,copyFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {seed} from './seed.js'
import {ambient} from './server.js'
import {kinds,split,esc} from './public/model.js'

// Allow-list only the static shell, example content, and bundled artwork.
// This build never opens either SQLite file or copies a user upload.
const root=dirname(fileURLToPath(import.meta.url))
const dest=resolve(root,'docs')
const base='/star_blog'
const origin='https://yangshaozhou.github.io'+base
const rows=seed()
const posts=rows.filter(r=>r.type==='post'&&!r.draft)
const paths=new Set(['/','/admin/','/friends/','/footprint/','/collection/','/archive/','/board/','/mindful/','/moment/','/author/sky/','/douban/','/statement/','/think/'])
for(const k of Object.keys(kinds))paths.add('/type/'+k+'/')
for(const r of rows){
 if(r.type==='post'){
   paths.add('/'+r.id+'/')
   for(const n of [4,7,10])paths.add('/date/'+r.date.slice(0,n)+'/')
   for(const tag of split(r.tags))paths.add('/tag/'+tag+'/')
 }
 if(r.type==='moment'){
   paths.add('/moment/'+r.id+'/')
   for(const tag of split(r.tags))paths.add('/moment/tag/'+tag+'/')
 }
 if(r.type==='category'){
   paths.add('/category/'+r.section+'/')
   paths.add('/category/'+r.section+'/'+r.slug+'/')
 }
 if(r.type==='page')paths.add('/'+r.slug+'/')
}
function output(file,contents){
 const path=resolve(dest,file)
 if(!path.startsWith(dest+'/'))throw Error('Invalid output path')
 mkdirSync(dirname(path),{recursive:true})
 writeFileSync(path,contents)
}
output('.nojekyll','')
output('hosting.js','export const base='+JSON.stringify(base)+'\nexport const routes='+JSON.stringify([...paths].map(encodeURI))+'\n')
output('seed.js',readFileSync(resolve(root,'seed.js'),'utf8').replace('./public/model.js','./model.js'))
for(const file of ['admin.js','app.js','carousel.js','map.js','model.js','paths.js','demo.js','rules.js','style.css','ui.js']){
 copyFileSync(resolve(root,'public',file),resolve(dest,file))
}
for(const file of ['logo.svg','board.jpg','author.jpg','horizon.jpg',...Array.from({length:9},(_,i)=>(i+1)+'.jpg')]){
 output('img/'+file,readFileSync(resolve(root,'public/img',file)))
}
for(let i=0;i<3;i++)output('sound/'+i+'.wav',ambient(i))
const html=readFileSync(resolve(root,'public/index.html'),'utf8')
 .replaceAll('href="/','href="'+base+'/').replaceAll('src="/','src="'+base+'/')
 .replace('<head>',`<head>
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; media-src 'self' blob:; base-uri 'none'; form-action 'self'">`)
for(const route of paths){
 const name=route==='/admin/'?'内容管理演示':posts.find(r=>route==='/'+r.id+'/')?.title
 output(route.slice(1)+'index.html',name?html.replace('<title>','<title>'+esc(name)+' · '):html)
}
output('404.html',html)
const rss=posts.map(r=>'<item><title>'+esc(r.title)+'</title><link>'+origin+'/'+r.id+'/</link><description>'+esc(r.summary)+'</description><pubDate>'+new Date(r.date+':00+08:00').toUTCString()+'</pubDate></item>').join('')
output('feed.xml','<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+esc(rows[0].name)+'</title><link>'+origin+'/</link><description>示例文章</description>'+rss+'</channel></rss>')
console.log('GitHub Pages:',paths.size,'routes in docs/')
