const all=s=>[...document.querySelectorAll(s)],panels=all('section'),names=['Photography','Motion','Worlds','Writing','About'],buttons=all('nav button')
const room=$('#room'),film=$('video'),leader=$('#leader'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let active=-1,index=0,serial=0,slideTimer,leaderTimer,stage

let works=[],links=[]
Promise.resolve().then(()=>{
 const library=defaults()
 works=sections.map(name=>library.items.filter(item=>item.section===name&&item.state==='live'))
 links=library.order.map(name=>buttons[sections.indexOf(name)]).filter(b=>works[buttons.indexOf(b)].length)
 $('nav').replaceChildren(...links);$('nav').hidden=false
}).catch(()=>{$('#retry').hidden=false})
$('#retry').onclick=()=>location.reload()
buttons.forEach((b,i)=>{
 b.onpointerenter=()=>cue('tick')
 b.onclick=()=>enter(i)
})
$('#home').onclick=()=>links[0]?.focus();$('#about').onclick=()=>enter(4)
const full=$('#full')
if(!document.fullscreenEnabled)full.hidden=true
full.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
document.onfullscreenchange=()=>full.setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen')
function animation(el,frames,duration){
 if(reduced)return
 el.getAnimations().forEach(a=>a.cancel())
 el.animate(frames,{duration,easing:'cubic-bezier(.22,.62,.23,1)'})
}
function advance(by){
 const dir=by<0?-1:1

 const list=works[active],n=list.length
 clearTimeout(slideTimer);index=(index+by+n)%n
 const {src,title,body,kind}=list[index],pad=x=>String(x).padStart(2,'0')
 $('#count').textContent=pad(index+1)+'   /   '+pad(n)
 $('#caption').textContent=title
 if(active===0){
 const img=$('#image')
 const set=()=>{img.src=src;img.alt=title}
 if(!by||reduced)set();else slideTimer=setTimeout(set,135)
 cue('shutter')
 animation($('#slide'),[{opacity:1},{opacity:0,transform:'translateY('+dir*-8+'%)',offset:.19},{opacity:0,transform:'translateY('+dir*10+'%)',offset:.41},{opacity:1,filter:'brightness(1.6) blur(4px)',transform:'translateY(0)',offset:.63},{filter:'none',opacity:1}],540)

 }else if(active===1){
 resetFilm()
 const yt=kind==='youtube',original=src==='eclipse.mp4'
 film.hidden=yt;$('.strip').hidden=!original;$('.movie').classList.toggle('wide',!original)
 if(yt){
 const frame=document.createElement('iframe')
 frame.title=title;frame.allowFullscreen=true;frame.allow='encrypted-media; picture-in-picture; fullscreen'
 frame.referrerPolicy='strict-origin-when-cross-origin'
 frame.src='https://www.youtube-nocookie.com/embed/'+src
 $('.movie').append(frame)
 const link=document.createElement('a');link.href='https://youtu.be/'+src;link.target='_blank';link.rel='noopener';link.textContent=title+' ↗'
 $('#caption').replaceChildren(link)
 }else{
 film.src=src;roll()
 if(original&&!hasStrip){strip();hasStrip=true}
 }
 }else if(active===3){
 const a=$('article')
 a.replaceChildren()
 ;[title,...body.split(/\n{2,}/)].forEach((line,i)=>{const el=document.createElement(i?'p':'h2');el.textContent=line;a.append(el)})
 a.scrollTop=0
 $('#caption').textContent='Field notes';cue('page')
 animation(a,[{opacity:.3,transform:'perspective(1100px) rotateY('+dir*36+'deg) translateX('+dir*17+'%)'},{opacity:1,transform:'perspective(1100px) rotateY(0deg) rotate(-.65deg)'}],580)
 }
}
$('#prev').onclick=()=>advance(-1);$('#next').onclick=$('#slide').onclick=()=>advance(1)
let startX
for(let el of [$('#writing'),$('#photo')]){
 el.ontouchstart=e=>startX=e.touches[0].clientX
 el.ontouchend=e=>{const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>55){e.preventDefault();advance(dx>0?-1:1)}}
}
function resetFilm(){
 clearInterval(leaderTimer);leader.hidden=true
 $('.movie iframe')?.remove()
 film.pause();film.removeAttribute('src');film.load()
}
function play(){
 clearInterval(leaderTimer);leader.hidden=true
 if(active===1)film.play().catch(()=>{})
}
leader.onclick=play
function roll(){
 film.currentTime=0;let n=3;leader.hidden=reduced
 if(reduced)return
 leader.firstChild.textContent=n;cue('shutter')
 leaderTimer=setInterval(()=>{if(--n){leader.firstChild.textContent=n;cue('tick')}else play()},520)
}
$('#scrub').oninput=e=>{
 clearInterval(leaderTimer);leader.hidden=true
 if(film.duration)film.currentTime=film.duration*e.target.value/1000
}
film.ontimeupdate=()=>{
 if(!film.duration||active!==1)return
 const f=film.currentTime/film.duration
 $('#needle').style.left=f*100+'%';$('#scrub').value=f*1000
}
function strip(){
 const cv=$('#frames'),g=cv.getContext('2d'),v=document.createElement('video');v.muted=v.playsInline=true
 cv.width=2160;cv.height=102;let i=0
 v.onloadedmetadata=()=>v.currentTime=.1
 v.onseeked=()=>{g.drawImage(v,240*i,0,237,102);if(++i<9)v.currentTime=i*1.2+.1;else{v.onseeked=null;v.removeAttribute('src');v.load()}}
 v.src='eclipse.mp4'
}
let hasStrip=false
async function enter(i){
 active=i;index=0;const token=++serial
 panels.forEach((p,k)=>p.classList.toggle('active',k===i));$('#section').textContent=names[i]
 $('footer').hidden=i===2||i===4
 $('#prev').hidden=$('#next').hidden=works[i]?.length===1
 if(works[i]?.length===1)$('footer').style.justifyContent='center';else $('footer').style.justifyContent=''
 room.showModal();$('#back').focus()
 if(i===2){
 cue('tick')
 try{
 const lib=await import('./studio.js')
 if(token!==serial)return
 $('#swap').hidden=works[i].length<2;stage??=lib.createStudio($('#studio'),reduced,works[i])
 stage.start()
 }catch(err){
 console.error(err);$('#world').style.background='url(volume.jpg) center/cover';$('#stageTools').hidden=true
 }
 }else if(i!==4)advance(0)
}
$('#swap').onclick=()=>{stage?.swap();cue('tick')}
$('#push').onclick=()=>stage?.push()
$('#back').onclick=()=>room.close()
room.onclose=()=>{
 serial++;active=-1;clearInterval(leaderTimer);clearTimeout(slideTimer);resetFilm();stage?.stop()
}
addEventListener('keydown',e=>{
 if(e.target.type==='range'||e.target===film)return
 const step=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
 if(!step)return
 if(!room.open)links[(links.indexOf(document.activeElement)+step+links.length)%links.length]?.focus()
 else if(active===0||active===3||active===1)advance(step)
 else if(active===2)stage?.swap()
})
const dust=$('#dust'),g=dust.getContext('2d')
let motes=Array.from({length:118},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6])
function size(){dust.width=innerWidth;dust.height=innerHeight}
size();addEventListener('resize',size)
let last=0
function moteFrame(t){
 requestAnimationFrame(moteFrame)
 if(room.open||t-last<35||document.hidden)return
 last=t;g.clearRect(0,0,dust.width,dust.height)
 for(const [x,y,z,offset] of motes){
 let u=(x+t*.000009*(1+z))%1,v=y+Math.sin(offset+t*.00048)*.024
 let a=Math.exp(-((v-.46)**2)*22)*(.22+.17*Math.sin(offset+t*.001))
 g.fillStyle='rgba(255,215,154,'+a+')';g.beginPath();g.arc(u*dust.width,v*dust.height,z*1.35+.25,0,Math.PI*2);g.fill()
 }
}
if(!reduced)requestAnimationFrame(moteFrame)
