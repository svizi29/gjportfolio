const $=s=>document.querySelector(s)
let ac,enabled=false,noise,motor
function impact(offset,dur,freq,vol,q=1){
 const s=ac.createBufferSource(),g=ac.createGain(),b=ac.createBiquadFilter(),t=ac.currentTime+offset
 b.type='bandpass';b.frequency.value=freq;b.Q.value=q;s.buffer=noise
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dur)
 s.connect(b).connect(g).connect(ac.destination);s.start(t,Math.random());s.stop(t+dur)
}
function cue(type){
 if(!enabled)return
 if(type==='page'){impact(0,.51,1640,.14,.4);impact(.13,.48,470,.2);return}
 if(type==='tick'){impact(0,.064,2650,.1);impact(.012,.065,800,.15);return}
 impact(0,.12,3200,.24);impact(.024,.18,510,.31);impact(.07,.22,1480,.13)
 impact(.175,.09,2200,.19);impact(.184,.22,285,.58);impact(.211,.13,640,.22)
}
function toggleSound(){
 if(!ac){
 ac=new AudioContext();noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
 let ar=noise.getChannelData(0);for(let i=0;i<ar.length;i++)ar[i]=Math.random()*2-1
 const s=ac.createBufferSource(),b=ac.createBiquadFilter();motor=ac.createGain();motor.gain.value=.065
 b.type='lowpass';b.frequency.value=185;s.buffer=noise;s.loop=true;s.connect(b).connect(motor).connect(ac.destination);s.start()
 }
 enabled=!enabled
 if(enabled){ac.resume();cue('tick')}else ac.suspend()
 $('#sound span').textContent=$('#audio').textContent=enabled?'Sound on':'Sound off'
 for(let b of [$('#sound'),$('#audio')])b.setAttribute('aria-pressed',enabled)
}
$('#sound').onclick=$('#audio').onclick=toggleSound
// Short mechanical pulses while the film runs.
let drive
$('video').addEventListener('playing',()=>{
 clearInterval(drive)
 drive=setInterval(()=>{if(enabled&&!document.hidden){impact(0,.044,1150,.037);impact(.021,.039,535,.022)}},83)
})
$('video').addEventListener('pause',()=>clearInterval(drive))
