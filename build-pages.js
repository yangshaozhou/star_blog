import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {feed,serialize} from './public/publisher.js'
import {ambient} from './server.js'
import {kinds,split,esc} from './public/model.js'

// Allow-list only the static shell, published content, and bundled artwork.
// This build never opens either SQLite file or copies a user upload.
const root=dirname(fileURLToPath(import.meta.url))
const dest=resolve(root,'docs')
const base='/star_blog'
const state=JSON.parse(readFileSync(resolve(dest,'content.json'),'utf8'))
serialize(state)
const rows=state.items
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
for(const file of ['admin.js','app.js','carousel.js','panel.js','map.js','motion.js','model.js','paths.js','cloud.js','publisher.js','rules.js','style.css','ui.js']){
 const source=readFileSync(resolve(root,'public',file),'utf8')
 output(file,source.replace(/(\.\/[a-z-]+\.js)'/g,"$1?v=10'"))
}
for(const file of ['logo.svg','board.jpg','author.jpg','horizon.jpg',...Array.from({length:9},(_,i)=>(i+1)+'.jpg')]){
 output('img/'+file,readFileSync(resolve(root,'public/img',file)))
}
for(let i=0;i<3;i++)output('sound/'+i+'.wav',ambient(i))
const html=readFileSync(resolve(root,'public/index.html'),'utf8')
 .replaceAll('href="/','href="'+base+'/').replaceAll('src="/','src="'+base+'/').replace('/app.js"','/app.js?v=10"').replace('/style.css"','/style.css?v=10"')
 .replace('<head>',`<head>
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' https://api.github.com; object-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: https://raw.githubusercontent.com; media-src 'self' blob: https://raw.githubusercontent.com; base-uri 'none'; form-action 'self'">`)
for(const route of paths){
 const name=route==='/admin/'?'站主管理':''
 output(route.slice(1)+'index.html',name?html.replace('<title>','<title>'+esc(name)+' · '):html)
}
output('404.html',html)
output('feed.xml',feed(rows))
console.log('GitHub Pages:',paths.size,'routes in docs/')
