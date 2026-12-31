import * as T from './three.js'
export function createStudio(canvas,reduced,works){
 const r=new T.WebGLRenderer({canvas,antialias:true}),s=new T.Scene(),c=new T.PerspectiveCamera(49,1,.04,110),ref=c.clone()
 const V=T.Vector3,TAU=Math.PI*2,tex=new T.TextureLoader()
 s.background=new T.Color(0x030201)
 function load(name,normal=false){
  const m=tex.load(name+'.jpg');if(!normal)m.colorSpace=T.SRGBColorSpace
  m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;return m
 }

 let current=0
 function sceneMap(item){
  let map
  if(item.kind==='video'){
   const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.src=item.src
   map=new T.VideoTexture(v);v.play().catch(()=>{})
  }else map=tex.load(item.src)
  map.colorSpace=T.SRGBColorSpace
  return map
 }
 const maps=[sceneMap(works[0]),null]
 maps[1]=maps[0]
 function swap(){
  if(works.length<2)return
  current=(current+1)%works.length
  const old=maps[1-mix]
  if(old!==maps[mix]){
   if(old.isVideoTexture){old.image.pause();old.image.removeAttribute('src');old.image.load()}
   old.dispose()
  }
  blend.value=mix;mix=1-mix
  params[mix?'b':'a'].value=maps[mix]=sceneMap(works[current])
 }
  for(const m of maps)m.wrapS=m.wrapT=T.ClampToEdgeWrapping
 const lit=(color,metalness=.35,roughness=.43)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const plain=color=>new T.MeshBasicMaterial({color})
 const metal=lit(0x413d36,.64),black=lit(0x151414),steel=lit(0x938271,.73,.26),carbon=lit(0x292928),glass=lit(0x090b0d,.55,.13),amber=plain(0xffbf6a),wick=plain(0xffedc3)
 function add(geo,mat,x=0,y=0,z=0,parent=s){const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m}
 function group(x,y,z,parent=s){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
 function box(g,m,x,y,z,w,h,d){return add(new T.BoxGeometry(w,h,d),m,x,y,z,g)}
 function pipe(g,m,a,b,radius,end=radius,faces=12){
  let v=b.clone().sub(a),p=a.clone().lerp(b,.5),bar=add(new T.CylinderGeometry(end,radius,v.length(),faces),m,p.x,p.y,p.z,g)
  bar.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return bar
 }
 function cable(g,m,w,pts){
  let path=new T.CatmullRomCurve3(pts.map(p=>new V(...p)))
  add(new T.TubeGeometry(path,36,w,7,false),m,0,0,0,g)
 }
 const timer={value:0},blend={value:0},params={blend,a:{value:maps[0]},b:{value:maps[1]}}
 const vertex=`varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`
 const screenPoint=(angle,y,rad=14)=>new V(rad*Math.sin(angle),y,14-rad*Math.cos(angle))
 const geo=new T.PlaneGeometry(28,11.67,180,1),p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const q=screenPoint(p.getX(i)/14,p.getY(i)+5.91);p.setXYZ(i,q.x,q.y,q.z)
 }
 const panel=new T.ShaderMaterial({uniforms:params,side:T.DoubleSide,vertexShader:vertex,fragmentShader:`varying vec2 v;uniform sampler2D a,b;uniform float blend;
 void main(){
 vec3 col=mix(texture2D(a,v),texture2D(b,v),blend).rgb;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`})
 add(geo,panel)
 for(let y of [.05,11.78,12.35,12.89]){
  let points=Array.from({length:61},(_,i)=>screenPoint((i-30)/30,y))
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points),120,.055,7,false),metal)
 }
 for(let i=0;i<56;i++){
  pipe(s,metal,screenPoint(i/28-1,12.35+i%2*.54),screenPoint((i+1)/28-1,12.35+(i+1)%2*.54),.026)
 }
 s.add(new T.HemisphereLight(0xffddbe,0x92755b,.62))
 const rim=new T.DirectionalLight(0xffb468,4.2);rim.position.set(6,7,-10);s.add(rim)
 const fill=new T.DirectionalLight(0xffc48d,.95);fill.position.set(-5,-1,6);s.add(fill)
 const reflections=new T.WebGLRenderTarget(900,600,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const res={value:new T.Vector2()}
 const floorMat=new T.ShaderMaterial({uniforms:{blend,reflection:{value:reflections.texture},res,n:{value:load('finish',true)},stone:{value:load('concrete')}},vertexShader:vertex,fragmentShader:`
 varying vec3 w;uniform sampler2D reflection,n,stone;uniform vec2 res;uniform float blend;
 void main(){
 vec2 uv=gl_FragCoord.xy/res;uv.y=1.-uv.y;
 vec2 p=w.xz*.145;
 vec3 concrete=texture2D(stone,p).rgb;
 vec2 bump=texture2D(n,p).rg-.5;
 float rough=clamp(concrete.g*2.,.06,.7);
 float depth=length(w-cameraPosition);
 float falloff=smoothstep(0.,18.,w.z);
 float lod=1.1+rough*2.7;
 vec3 col=vec3(0.);
 vec2 offset=bump*vec2(.03,.055);
 for(int i=-3;i<=3;i++){
  float f=float(i);
  col+=textureLod(reflection,clamp(uv+offset+f*vec2(.00045,.003)*rough,.001,.999),lod).rgb*(4.-abs(f))/16.;
 }
 vec2 grid=abs(fract(w.xz/4.5+.5)-.5);
 float cut=1.-smoothstep(.0008,.003,min(grid.x,grid.y));
 vec3 tone=mix(vec3(1.,.72,.44),vec3(.48,.68,.94),blend);
 vec3 base=concrete*tone*.039*exp(-abs(w.x)*.13);
 col=(col*(.33+.56*rough)*(.98-.63*falloff)+base)*(.94+bump.g*.92);
 col+=tone*.045*exp(-length((w.xz-vec2(4.,8.))*vec2(.43,.11)));
 col*=1.-cut*.54;
 col*=1.-.84*exp(-length((w.xz-vec2(.65,8.95))*vec2(1.05,1.45)));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`})
 const floor=add(new T.PlaneGeometry(90,90),floorMat);floor.rotation.x=-Math.PI/2
 // The hanging grid and bridles
 for(const z of [6.8,11.5]){
  for(let y of [12.1,12.67])for(let q of [0,.5])pipe(s,metal,new V(-17,y,z+q),new V(17,y,z+q),.051)
  for(let i=-22;i<22;i++){
   let x=i*.76
   pipe(s,metal,new V(x,12.1+.57*Math.abs(i%2),z),new V(x+.76,12.1+.57*Math.abs((i+1)%2),z),.026)
   if(i%4===0){
    pipe(s,metal,new V(x,12.1,z),new V(x,12.68,z+.5),.03)
    pipe(s,black,new V(x,12.58,z),new V(x,18,z),.034)
   }
  }
  cable(s,black,.026,[[-13,12.1,z],[-9,11.76,z],[-6,12.05,z],[0,11.75,z],[4,12.15,z],[9,11.84,z],[13,12.12,z]])
 }
 for(let x of [-12.1,12.1]){
  for(let z of [6.3,6.85])for(let q of [0,.53])pipe(s,metal,new V(x+q,0,z),new V(x+q,14,z),.055)
  for(let i=0;i<18;i++)pipe(s,metal,new V(x+.53*(i%2),i*.75,6.85),new V(x+.53*((i+1)%2),(i+1)*.75,6.85),.025)
 }
 const radial=document.createElement('canvas');radial.width=radial.height=128
 const ctx=radial.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [k,a] of [[0,1],[.08,.54],[.22,.13],[.55,.026],[1,0]])grad.addColorStop(k,'rgba(255,154,65,'+a+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 let glow=new T.SpriteMaterial({map:new T.CanvasTexture(radial),transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 function fresnel(x,y,z,dx,dz){
  pipe(s,black,new V(x,y,z),new V(x,12.28,z),.06)
  const head=group(x,y,z);head.quaternion.setFromUnitVectors(new V(0,0,1),new V(dx,-1,dz).normalize())
  const barrel=(start,end,r,mat)=>pipe(head,mat,new V(0,0,start),new V(0,0,end),r,r,28)
  barrel(-.56,.36,.38,black)
  for(let i=0;i<9;i++)barrel(-.48+i*.09,-.46+i*.09,.406,metal)
  barrel(.33,.46,.43,carbon);barrel(.46,.48,.344,amber);barrel(.48,.5,.303,wick)
  for(let i=0;i<4;i++){let g=group(0,0,0,head);g.rotation.z=i*Math.PI/2;box(g,black,0,.54,.75,.73,.032,.7).rotation.x=-.48}
  let spot=new T.Sprite(glow);head.add(spot);spot.position.z=.66;spot.scale.set(3.2,3.2,1)
  const mat=new T.ShaderMaterial({uniforms:{t:timer},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:vertex,fragmentShader:`
  varying vec2 v;varying vec3 w;uniform float t;
  void main(){
   float a=pow(max(0.,1.-abs(v.x*2.-1.)),2.)*pow(v.y,2.);
   float haze=.81+.11*sin(w.x*3.+t*.4+sin(w.y*1.6))+.08*sin(w.y*4.+w.z+t*.34);
   gl_FragColor=vec4(1.,.54,.19,a*haze*.29);
  }`})
  const start=new V(x,y,z),d=new V(dx,-1,dz).normalize(),g=new T.PlaneGeometry(1,1,1,1),pos=g.attributes.position
  const side=new V(-d.y,d.x,0).normalize()
  for(let k=0;k<4;k++){
   let u=g.attributes.uv.getX(k)-.5,v=g.attributes.uv.getY(k)
   const q=start.clone().addScaledVector(d,.61+(1-v)*10).addScaledVector(side,u*(.88+6*(1-v)))
   pos.setXYZ(k,q.x,q.y,q.z)
  }
  mat.side=T.DoubleSide;add(g,mat)
 }
 fresnel(-8,10.75,6.8,.61,.52);fresnel(-4.6,11.25,6.8,.31,.52);fresnel(5.4,11.04,6.8,-.52,.47);fresnel(10,11.3,6.8,-.38,.26)
 // Tilting head, telescoping legs, spreader and castors
 const rig=group(.65,0,8.95);rig.scale.setScalar(1.53)
 function spindle(parent,mat,y,a,b,h){return pipe(parent,mat,new V(0,y-h/2,0),new V(0,y+h/2,0),a,b,28)}
 for(let i=0;i<3;i++){
  const leg=group(0,0,0,rig);leg.rotation.y=TAU*i/3-.31
  for(let side of [-1,1]){
   const x=side*.046
   pipe(leg,carbon,new V(x,.38,.671),new V(x,1.67,.08),.024)
   pipe(leg,steel,new V(x,.16,.77),new V(x,.62,.56),.012)
   pipe(leg,black,new V(x,.14,.72),new V(x,.14,.08),.021)
  }
  for(const [y,z] of [[.23,.74],[.52,.61],[1.44,.19],[1.62,.105]]){
   box(leg,black,0,y,z,.165,.078,.073).rotation.x=-.43
   pipe(leg,metal,new V(-.09,y,z),new V(.09,y,z),.023)
  }
  box(leg,metal,0,.14,.76,.14,.055,.15)
  for(const side of [-.045,.045])pipe(leg,black,new V(side-.02,.063,.76),new V(side+.02,.063,.76),.064,.064,20)
 }
 spindle(rig,metal,.14,.1,.1,.05)
 for(const [y,a,b,h] of [[1.63,.18,.13,.09],[1.71,.12,.17,.08],[1.77,.16,.16,.035],[1.85,.13,.13,.14],[1.94,.18,.18,.05]])spindle(rig,black,y,a,b,h)
 const body=group(0,2.185,0,rig);body.rotation.y=.27
 const axis=(a,b,w,mat)=>pipe(body,mat,new V(a,0,0),new V(b,0,0),w,w,32)
 for(let z of [-.12,.12])pipe(body,metal,new V(-.49,-.18,z),new V(.47,-.18,z),.018)
 box(body,black,.07,0,0,.52,.36,.33);box(body,carbon,.384,.02,0,.18,.29,.26)
 box(body,metal,.03,-.2,0,.55,.055,.27)
 for(let i=0;i<8;i++)box(body,metal,.12+i*.025,.058,.17,.01,.15,.016)
 for(let i=0;i<5;i++)pipe(body,i===3?amber:metal,new V(-.11+i*.055,-.095,.165),new V(-.11+i*.055,-.095,.18),.012)
 axis(-.62,-.16,.128,black)
 for(let i=0;i<12;i++)axis(-.55+i*.029,-.54+i*.029,i%4===0?.158:.14,metal)
 box(body,black,-.63,0,0,.067,.41,.5)
 box(body,carbon,-.703,.205,0,.215,.014,.52).rotation.z=-.12
 for(let z of [-.248,.248])box(body,black,-.705,0,z,.21,.398,.018)
 box(body,glass,-.667,0,0,.008,.36,.42)
 for(let side of [-1,1])box(body,metal,.035,.238,side*.1,.08,.13,.04)
 box(body,black,.02,.307,0,.44,.036,.25)
 const mon=group(.142,.452,0,body);mon.rotation.x=-.28
 box(mon,black,0,0,0,.46,.265,.059)
 box(mon,glass,0,0,.031,.416,.218,.008)
 box(mon,metal,0,.134,0,.48,.012,.09)
 cable(body,black,.012,[[.28,.393,.02],[.45,.31,.06],[.42,.155,.14],[.23,.115,.189]])
 cable(body,carbon,.012,[[.42,.126,.094],[.59,.05,.083],[.565,-.195,.12],[.34,-.16,.17]])
 pipe(body,metal,new V(.02,-.35,.1),new V(.66,-.67,.36),.019)
 pipe(body,black,new V(.45,-.56,.277),new V(.77,-.73,.41),.042)
 pipe(body,carbon,new V(0,-.339,.1),new V(0,-.339,.24),.076)
 // Restrained airborne dust
 const dust=new T.BufferGeometry(),pts=[]
 for(let i=0;i<770;i++)pts.push(Math.random()*27-13.5,Math.random()*12,Math.random()*12+3)
 dust.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 const particles=new T.Points(dust,new T.PointsMaterial({color:0xffdd9d,size:.016,opacity:.27,transparent:true,depthWrite:false}));s.add(particles)
 let running=false,t=0,last=0,zoom=0,goal=0,mix=0,yaw=0,aim=0,start,id
 const btn=document.querySelector('#push')
 canvas.onpointerdown=e=>{start=[e.clientX,aim];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(start)aim=T.MathUtils.clamp(start[1]+(e.clientX-start[0])/innerWidth*2,-1,1)}
 canvas.onlostpointercapture=()=>start=null
 function resize(){
  let w=innerWidth,h=innerHeight;c.aspect=w/h;r.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(3000000/w/h)));r.setSize(w,h,false)
  r.getDrawingBufferSize(res.value);reflections.setSize(Math.floor(res.value.x*.67),Math.floor(res.value.y*.67))
 }
 function render(ms){
  if(!running)return
  id=requestAnimationFrame(render)
  if(document.hidden||ms-last<15)return
  let dt=Math.min(.07,(ms-last)/1000);last=ms;if(!reduced)t+=dt;timer.value=t;particles.position.y=.32*Math.sin(t*.25);particles.position.x=.6*Math.sin(t*.18)
  zoom=T.MathUtils.damp(zoom,goal,reduced?500:1.75,dt);yaw=T.MathUtils.damp(yaw,aim,6,dt)
  if(maps[mix].image?.width||maps[mix].image?.videoWidth){
   blend.value=T.MathUtils.damp(blend.value,mix,reduced?500:4,dt)
   if(Math.abs(blend.value-mix)<.002&&maps[1-mix].isVideoTexture&&maps[1-mix]!==maps[mix])maps[1-mix].image.pause()
  }
  const ease=zoom*zoom*(3-2*zoom),aspect=c.aspect,portrait=aspect<1
  let x=(Math.sin(.19*t)*.96)+yaw*5.2
  c.position.set(T.MathUtils.lerp(-4.2+x,x*.32,ease),T.MathUtils.lerp(3.92,5.86,ease),T.MathUtils.lerp(portrait?Math.min(33,22/aspect):25.4,10.2,ease))
  c.fov=T.MathUtils.lerp(portrait?52:Math.max(48,49-(aspect-1.6)*5),Math.min(56,95/aspect),ease);c.updateProjectionMatrix()
  c.lookAt(T.MathUtils.lerp(portrait?.8:-2.3,0,ease)-yaw*3.1,5.84,0)
  ref.copy(c);ref.position.y=-c.position.y;ref.lookAt(T.MathUtils.lerp(portrait?.8:-2.3,0,ease)-yaw*3.1,-5.84,0)
  floor.visible=false;r.setRenderTarget(reflections);r.render(s,ref);floor.visible=true;r.setRenderTarget(null);r.render(s,c)
 }
 return {start(){if(running)return;running=true;if(maps[mix].isVideoTexture)maps[mix].image.play().catch(()=>{});zoom=goal=aim=yaw=0;btn.textContent='Enter the set';resize();addEventListener('resize',resize);id=requestAnimationFrame(render)},stop(){running=false;for(const m of maps)if(m.isVideoTexture)m.image.pause();cancelAnimationFrame(id);removeEventListener('resize',resize)},swap,push(){goal=1-goal;btn.textContent=goal?'Back to stage':'Enter the set'}}
}
