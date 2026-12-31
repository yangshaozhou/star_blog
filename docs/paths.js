// Live Node routes have no mount prefix. The Pages build replaces hosting.js.
import {base, routes} from './hosting.js?v=10'
export const demo=Boolean(base)
const available=new Set(routes)
export const register=path=>available.add(path)
export const mediaURLs=new Map()

export function site(url){
 if(!demo || !url?.startsWith('/') || url.startsWith('//'))return url
 const [path]=url.split(/[?#]/)
 if(available.has(path)||path==='/feed.xml')return base+url
 // New tags, pages and categories use a query route until the next full build.
 const rest=url.slice(path.length)
 return base+'/?route='+encodeURIComponent(path)+(rest[0]==='?'?'&'+rest.slice(1):rest)
}
export function localPath(){
 const path=location.pathname
 if(!demo)return path
 return new URLSearchParams(location.search).get('route')||path.slice(base.length)||'/'
}
export function asset(src){
 if(!demo||!src)return src
 if(src.startsWith('/media/'))return mediaURLs.get(src)||base+'/img/logo.svg'
 return base+src
}
