import {site} from './paths.js?v=10'
import {$,$$,modal} from './ui.js?v=10'
import {esc} from './model.js?v=10'
// Hand-drawn coastline sketches for an offline journal, without political boundaries.
const land=[
[[45,70],[90,75],[140,70],[168,65],[179,68],[165,59],[162,55],[157,51],[156,57],[148,59],[139,56],[141,51],[140,47],[135,43],[131,42],[129,40],[129.4,36],[127,34.5],[126.4,36],[125.8,37.7],[124.6,38.3],[124.4,40],[122,40.6],[121.3,39],[120.9,39.9],[121.6,41],[118.8,39.2],[117.6,39],[119.1,37.1],[120.6,37.8],[122.6,37.5],[122.3,36.8],[120.6,36.3],[119.2,35],[119.9,34.3],[120.8,32.7],[121.9,31.6],[121,30.9],[122,30],[121.5,28.6],[120.1,26.9],[119.8,26.1],[118,24.5],[116.6,23.5],[114,22.5],[113.6,23],[113,22],[110.6,21.4],[110,20.2],[109.7,21.5],[107,21.5],[106,20.1],[109,15],[108,11],[104,9],[105,12],[101,13],[100,8],[104,1],[99,4],[96,16],[91,22],[87,21],[80,14],[78,8],[75,9],[70,21],[60,26],[51,24],[45,35],[30,42],[20,40],[10,43],[-9,36],[-9,44],[2,48],[12,54],[7,59],[22,71]],
[[130,33],[132,34],[134,34.7],[136,35],[139,35],[140.5,35.8],[141.5,39],[141.4,41.4],[140,40.8],[139.5,38],[137,37.5],[135,35.6],[132,35.5],[130,34]],
[[140,42],[142,42.5],[143.3,42],[145.8,43.6],[142,45.6],[141,43.6],[140,43]],
[[129.4,33.3],[131,33.9],[131.7,32.6],[130.8,31],[130,32.2]],[[121.7,25.3],[121.2,22],[120,23.5],[120.6,24.8]],[[109,20.1],[111,19.7],[110,18.2],[108.6,18.6]],
[[120,18],[123,18],[122,15],[124,13],[122,12],[120,14]],[[110,6],[118,6],[119,-3],[114,-5],[109,-1]],
[[115,-20],[124,-15],[132,-11],[138,-16],[143,-10],[153,-27],[149,-37],[138,-35],[131,-31],[114,-34]],
[[-17,15],[-5,36],[10,37],[30,32],[43,12],[51,11],[38,-14],[32,-33],[18,-35],[12,-19],[8,5],[-12,6]],
[[-169,66],[-138,70],[-80,71],[-55,48],[-79,35],[-83,24],[-96,29],[-81,9],[-101,17],[-117,33],[-124,49],[-149,60]],
[[-82,9],[-65,11],[-35,-6],[-49,-26],[-69,-55],[-75,-13]]]
const labels=[['北京',116.4,39.9],['上海',121.47,31.2],['哈尔滨',126.6,45.8],['东京',139.72,35.7],['武汉',114.3,30.6],['西安',108.9,34.3],['成都',104,30.67],['广州',113.3,23.1],['首尔',127,37.6],['札幌',141.35,43.1],['大阪',135.5,34.7],['呼和浩特',111.7,40.8],['沈阳',123.4,41.8],['昆明',102.7,25],['兰州',103.8,36.1],['长春',125.3,43.8],['青岛',120.4,36],['台北',121.5,25]]
export function mount(items,point){
 const map=$('#map')
 map.innerHTML=`<canvas aria-label="可拖动的足迹示意图"></canvas><div class="pins"></div><div class="mapcopy"><h1 class="sideTitle">足迹<sup>${items.length}处</sup></h1><p>每一处足迹都有它的故事。</p><small>离线示意图 · 无真实卫星或地形数据</small></div><nav class="glass">${['标准','卫星示意','地形示意','＋','−','复位','全屏'].map((v,i)=>`<button data-map="${i}" aria-label="${['标准','卫星示意','地形示意','放大','缩小','复位','全屏'][i]}">${v}</button>`).join('')}</nav>`
 const canvas=$('canvas',map),ctx=canvas.getContext('2d'),rad=Math.PI/180
 let x=123,y=35,z=1,style=0,w,h,R,drag
 function project(lon,lat){
 const t=(lon-x)*rad,b=lat*rad,c=y*rad
 return [w/2+R*Math.cos(b)*Math.sin(t),h/2-R*(Math.cos(c)*Math.sin(b)-Math.sin(c)*Math.cos(b)*Math.cos(t)),Math.sin(c)*Math.sin(b)+Math.cos(c)*Math.cos(b)*Math.cos(t)]
 }
 function draw(){
 w=map.clientWidth;h=map.clientHeight;R=Math.min(w,h)*1.63*z
 const ratio=Math.min(devicePixelRatio,2)
 canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio)
 const colors=[['#d9dadd','#fcfcfc','#d5d6da','#85868c'],['#182e47','#346255','#71957b','#f5f5ee'],['#b6d7df','#e3dec0','#bcba90','#596653']][style]
 ctx.beginPath();ctx.arc(w/2,h/2,R,0,Math.PI*2);ctx.clip();ctx.fillStyle=colors[0];ctx.fillRect(0,0,w,h)
 for(const shape of land){
 const coords=shape.map(p=>project(...p));if(coords.every(p=>p[2]<0))continue
 ctx.beginPath();for(const [a,b] of coords)ctx.lineTo(a,b);ctx.closePath()
 ctx.fillStyle=colors[1];ctx.strokeStyle=colors[2];ctx.fill();ctx.stroke()
 ctx.save();ctx.clip()
 ctx.globalAlpha=.28
 for(let j=-40;j<h+50;j+=style===2?9:40){
 ctx.beginPath()
 for(let i=0;i<w+8;i+=7)ctx.lineTo(i,j+Math.sin(i/87+j/95)*26+Math.cos(i/26+j/42)*6)
 ctx.stroke()
 }
 ctx.restore()
 }
 ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillStyle=colors[3]
 labels.forEach(([name,lon,lat],i)=>{const [a,b,front]=project(lon,lat);if(front>0&&z>=.6&&(w>620||i%2===0))ctx.fillText(name,a,b-15)})
 const shade=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,R);shade.addColorStop(0,'#ffffff00');shade.addColorStop(1,'#ffffff66');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
 const clusters=[]
 for(const r of items){
 const [a,b,front]=project(+r.lon,+r.lat)
 if(front<0||a<0||b<0||a>w||b>h)continue
 const group=clusters.find(g=>Math.hypot(g.a-a,g.b-b)<52)
 if(group)group.list.push(r);else clusters.push({a,b,list:[r]})
 }
 $('.pins').innerHTML=clusters.map(({a,b,list},i)=>`<button class="pin ${list.length>1?'cluster':''}" style="left:${a}px;top:${b}px" aria-label="${esc(list.map(r=>r.place).join('、'))}" title="${esc(list[0].place)}" data-pin="${i}">${list.length>1?list.length:''}</button>`).join('')
 $$('.pin',map).forEach(b=>b.onclick=()=>{const list=clusters[b.dataset.pin].list;focus(list[0]);popup(list)})
 $$('[data-map]').forEach((el,i)=>el.classList.toggle('active',i===style))
 }
 function popup(list){
 modal('<h2>足迹</h2>'+list.map(r=>`<a class="tile info" href="${site('/'+(r.type==='moment'?'moment/':'')+r.id+'/')}"><b>${esc(r.place)}</b><p>${esc(r.title||r.body)} ↗</p></a>`).join(''))
 }
 function focus(r){x=+r.lon;y=+r.lat;z=2;draw()}
 const zoom=f=>{z=Math.min(8,Math.max(.28,z*f));draw()}
 $$('[data-map]').forEach((el,i)=>el.onclick=()=>{
 if(i<3)style=i
 if(i===3||i===4)return zoom(i===3?1.5:1/1.5)
 if(i===5){x=123;y=35;z=1;style=0}
 if(i===6){map.classList.toggle('fullscreen');el.textContent=map.classList.contains('fullscreen')?'退出':'全屏'}
 draw()
 })
 canvas.onpointerdown=ev=>{canvas.setPointerCapture(ev.pointerId);drag=[ev.clientX,ev.clientY,x,y]}
 canvas.onpointermove=ev=>{if(drag){x=drag[2]-(ev.clientX-drag[0])/R/rad;y=Math.min(89,Math.max(-89,drag[3]+(ev.clientY-drag[1])/R/rad));draw()}}
 canvas.onlostpointercapture=()=>drag=null
 canvas.onwheel=ev=>{ev.preventDefault();zoom(ev.deltaY<0?1.1:.9)}
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&map.classList.contains('fullscreen'))$('[data-map="6"]').click()})
 new ResizeObserver(draw).observe(map)
 const selected=items.find(r=>r.id==point)
 if(selected){focus(selected);popup([selected])}else draw()
}
