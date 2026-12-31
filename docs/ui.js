import {asset,demo} from './paths.js?v=10'
import {esc as e} from './model.js?v=10'
export const $=(q,root=document)=>root.querySelector(q)
export const $$=(q,root=document)=>[...root.querySelectorAll(q)]
export async function api(path,data,method='POST'){
 if(demo)return (await import('./cloud.js?v=10')).request(path,data,method)
 const res=await fetch('/api/'+path,{method:data?method:'GET',headers:{'X-Blog':'local','Content-Type':data instanceof File?data.type:'application/json'},body:data instanceof File?data:JSON.stringify(data)})
 const obj=await res.json()
 if(!res.ok)throw Error(obj.error||'请求失败')
 return obj
}
let timer
export function toast(message){const t=$('#toast');if($('dialog').open){let msg=$('dialog .notice');if(!msg){msg=document.createElement('p');msg.className='notice';msg.role='status';$('dialog').append(msg)}msg.textContent=message;return}t.textContent=message;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),3000)}
export function modal(html,cls=''){
 const d=$('dialog')
 d.className=cls;d.innerHTML='<button aria-label="关闭" class="close round">×</button>'+html
 $('.close',d).onclick=()=>d.close()
 d.onclick=ev=>{if(ev.target!==d)return;const r=d.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)d.close()}
 if(!d.open)d.showModal()
}
const paths={
 paper:'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 5h4',
 flame:'M12 2C12 9 4 9 4 15a8 7 0 0 0 16 0c0-3-1-6-3-8l-1 4Q16 6 12 2ZM12 14c0 2-3 3-3 5a3 3 0 0 0 6 0q0-2-3-5Z',
 tag:'M3 4q0-1 1-1h8l10 10-9 9L3 12ZM9 8a1 1 0 1 0-2 0 1 1 0 1 0 2 0',
 train:'M5 17V5Q5 2 12 2T19 5V17Q19 19 17 19H7Q5 19 5 17ZM5 11H19M12 3V11M9 19L6 22M15 19L18 22M9 15h.1M15 15h.1',
 sun:'M12 1v1m0 20v1M1 12h1m20 0h1M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
 moon:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
 menu:'M4 6h16M4 17h1m9 0h6',compass:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 8l-3 5-5 3 3-5Z',
 next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',play:'M6 4l13 8-13 8z',pause:'M8 5v14M16 5v14',
 home:'M2 10l10-8 10 8-2 0v10H4V10zM9 14h6',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 comment:'M3 12a9 9 0 1 1 5 8l-5 1 1-5ZM8 12h.1m4 0h.1m4 0h.1',
 image:'M3 4h18v16H3ZM3 17l6-6 4 4 3-3 5 5M15 8h.1',share:'M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 21a7 7 0 0 1 14 0',link:'M8 16l8-8M11 6l2-2a5 5 0 1 1 7 7l-2 2M6 11l-2 2a5 5 0 1 0 7 7l2-2',
 calendar:'M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18M8 15h2',open:'M14 3h7v7m0-7L10 14M10 5H4v15h15v-6',
 audio:'M3 16v-4a9 9 0 0 1 18 0v4M3 13h4v7H5q-2 0-2-2ZM21 13h-4v7h2q2 0 2-2Z',
 pin:'M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
 eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'}
export const icon=(k,size=16)=>`<svg class="ico icon-${k}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${k==='menu'?6:2}" aria-hidden="true"><path d="${paths[k]||paths.book}"/></svg>`
export const btn=(act,label,k,cls='round')=>`<button class="${cls}" data-do="${e(act)}" title="${e(label)}" aria-label="${e(label)}">${icon(k)}</button>`
export const pic=(src,alt='',cls='')=>`<img loading="lazy" class="${cls}" src="${e(asset(src||'/img/1.jpg'))}" alt="${e(alt)}">`
export const date=r=>r.date?.slice(0,10)||''
export const time=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)

