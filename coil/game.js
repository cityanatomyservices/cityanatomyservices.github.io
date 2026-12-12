'use strict';
const $=id=>document.getElementById(id),screen=name=>document.body.dataset.screen=name,
 canvas=$('field'),ui=$('overlay'),pen=ui.getContext('2d'),turn=$('turn'),fire=$('fire'),stick=$('stick'),knob=stick.firstElementChild;
const state={mode:'title',px:0,n:0,yaw:pi,t:0,wave:0,hits:0,score:0,best:0},P=state;
let W,H,dpr,scale,drag,stickId,stickX=0,stickY=0,held=new Set(),keys={},flip=0,shotTime=0,shotGlow=0,hitGlow=0,recoil=0,bannerTTL=0;
let list=[],waveLeft=0,nextSpawn=0,delay=0,past=0,finalTime=0,giant,departure=0,cinemaYaw=0,shotX,shotY,audio,master,muted=false,ready=false,serial=0,beat=0;
function read(k,d=0){try{return Number(localStorage.getItem('coil1-'+k))||d}catch{return d}}
function save(k,value){try{localStorage.setItem('coil1-'+k,value)}catch{}}
function best(){P.best=read('best');$('record').textContent=P.best?'BEST   '+String(P.best).padStart(6,'0'):''}best();
function size(){
 W=innerWidth;H=innerHeight;dpr=min(2,devicePixelRatio||1);
 ui.width=Math.round(W*dpr);ui.height=Math.round(H*dpr);pen.setTransform(dpr,0,0,dpr,0,0);
 if(!renderer)return;
 scale=min(dpr,sqrt(1350000/(W*H)));renderer.setPixelRatio(scale);renderer.setSize(W,H,false);
 cam.fov=W/H>1.55?50:W>H?57:62;
 cam.setViewOffset(W,H,0,H*.026,W,H);
}
function rotate(a){return Math.atan2(sin(a),cos(a))}
function screenPoint(x,y,n){
 let f=H*.5/Math.tan(cam.fov*pi/360),dx=x-P.px,dn=n-P.n,
 z=dn*cos(P.yaw)+dx*sin(P.yaw),u=dx*cos(P.yaw)-dn*sin(P.yaw);
 return {x:W*.5+u*f/max(z,.08),y:H*.474+(cam.position.y-y)*f/max(z,.08),z,u,f}
}
function notify(t,sec=2,hot=false){let h=$('hint');h.textContent=t;h.classList.toggle('urgent',hot);h.style.opacity=1;bannerTTL=sec}
let toastClock;
function toast(t){$('toast').innerText=t;$('toast').style.opacity=1;clearTimeout(toastClock);toastClock=setTimeout(()=>$('toast').style.opacity=0,2000)}
function muteToggle(on){muted=on;document.body.classList.toggle('muted',on);$('audio').setAttribute('aria-label',on?'Turn sound on':'Mute sound');if(master)master.gain.setTargetAtTime(on?0:.42,audio.currentTime,.02)}
muteToggle(read('silent')===1);
function openAudio(){try{if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.connect(audio.destination);master.gain.value=muted?0:.42}if(audio.state==='suspended')audio.resume()}catch{}}
function tone(a,b,time,l=.19,type='sine',later=0){
 if(!audio||muted||!master)return;
 let os=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+later;
 os.type=type;os.frequency.setValueAtTime(a,t);os.frequency.exponentialRampToValueAtTime(b,t+time);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(l,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+time);
 os.connect(g);g.connect(master);os.start(t);os.stop(t+time+.025)
}
function rumble(t=.66,a=.77,later=0){
 if(!audio||muted||!master)return;
 const size=floor(audio.sampleRate*t),buf=audio.createBuffer(1,size,audio.sampleRate),raw=buf.getChannelData(0);
 let acc=0;for(let i=0;i<size;i++){acc=.93*acc+(Math.random()-.5)*.31;raw[i]=acc*pow(1-i/size,2)*a}
 let s=audio.createBufferSource();s.buffer=buf;s.connect(master);s.start(audio.currentTime+later)
}
$('audio').onclick=()=>{openAudio();muteToggle(!muted);save('silent',+muted);tone(440,660,.21)};
async function share(){
 const url=document.querySelector('[rel=canonical]').href;
 if(navigator.share)try{await navigator.share({title:'Coil on Congress',text:'Can you stop the snakes before they reach the Texas Capitol?',url});return}catch(e){if(e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(url);toast('Game link copied')}catch{
 if(P.mode==='gameover'){$('sheetBody').insertAdjacentHTML('beforeend','<input aria-label="Share link" readonly value="'+url+'">');$('sheetBody').lastChild.select()}else{modal('Share the game','<input aria-label="Share link" readonly value="'+url+'">','Done',closeModal);$('sheetBody').querySelector('input').select()}}
}
$('share').onclick=share;
function modal(title,html,affirm,cb,second,alt){
 $('sheet').hidden=false;$('sheetBody').innerHTML='<div class="kicker">COIL ON CONGRESS</div><h2 id="sheetTitle">'+title+'</h2>'+html+'<div class="row"><button id="yes" class="primary">'+affirm+'</button>'+(second?'<button id="no" class="sub">'+second+'</button>':'')+'</div>';
 $('yes').onclick=cb;if(second)$('no').onclick=alt;$('yes').focus({preventScroll:true})
}
function closeModal(){$('sheet').hidden=true}
const guide='<p>Every creature runs north from Town Lake. <b>One inside the Capitol ends the game.</b> They get faster and harder to hit as they approach it.</p><p><b>Left finger</b> · Drag across the street to look around. Move with the lower-left stick. Use 180° to turn back.</p><p><b>Right thumb</b> · Line up the center sight. Hold FIRE for repeat pulses. You only need to aim sideways.</p><p>Move between Third and Ninth. You can still stop a creature beyond Ninth. Red dots on the side show how close they are.</p>';
function desk(){return matchMedia('(pointer:fine)').matches?'<p><b>Keyboard</b> · WASD moves. Drag or use ← → to turn. Space fires. Q turns around. Esc pauses.</p>':''}
$('help').onclick=()=>modal('How to play',guide+desk(),'Play',start,'Back',closeModal);
function release(){stickId=drag=null;stickX=stickY=flip=0;held.clear();keys={};knob.style.transform='';fire.classList.remove('active')}
function pauseGame(){
 if(P.mode!=='play')return;P.mode='pause';screen('pause');release();
 modal('Paused',guide+desk(),'Resume',resume,'End run',home)
}
function resume(){if(P.mode!=='pause')return;closeModal();P.mode='play';screen('play');openAudio();last=performance.now()}
$('pause').onclick=pauseGame;
function clearGame(){
 for(let e of list)recycle(e.s);list=[];if(giant){recycle(giant);giant=null}
 dome.position.set(0,26.7,-cap);dome.rotation.set(0,0,0);dome.visible=true;
 tickFX(2);release();pen.clearRect(0,0,W,H);$('hint').style.opacity=0;
}
function home(){clearGame();closeModal();P.mode='title';screen('title');best()}
function start(){
 if(!ready)return;openAudio();size();clearGame();closeModal();screen('play');Object.assign(P,{mode:'play',t:0,n:0,px:0,yaw:pi,wave:0,hits:0,score:0});
 delay=shotTime=hitGlow=shotGlow=recoil=serial=past=beat=0;points();wave();last=performance.now()
}
$('start').onclick=start;
function points(){$('points').textContent=String(P.score).padStart(6,'0')}
function wave(){
 ++P.wave;waveLeft=min(14,2+P.wave);nextSpawn=.78;delay=0;
 $('wave').textContent='WAVE '+String(P.wave).padStart(2,'0');
 notify(P.wave===1?'Drag to aim  ·  Hold FIRE':'Wave '+P.wave+'   ·   '+waveLeft+' emerging from Town Lake',3.9);
 tone(131,131,.44);tone(196,196,.42,.19,'sine',.16);tone(262,262,.45,.22,'sine',.3)
}
function spawn(){
 let idx=serial++,armored=P.wave>=3&&idx%4===3,hp=(P.wave===1?3:4)+floor(min(P.wave-1,9)*.41)+(armored?3:0);
 let e={s:getSnake(),n:river-4,x:0,time:0,hp,max:hp,size:armored?1.94:1.43+rand()*.25,v:16+min(28,(P.wave-1)*2.45)+rand()*2,offset:idx===0?0:rand()*tau,lane:idx===0?0:([-1,1,-1,0,1][idx%5])*5.56,phase:0,flash:0,warned:false,entry:false};
 list.push(e);e.x=e.lane;e.s.root.visible=true;waveLeft--;nextSpawn=max(1.26,4.6-(P.wave-1)*.55)*(.88+rand()*.23);
 pop(e.x,.4,-e.n,'#b0fffa',37,1.5,1);rumble(.7,.52);tone(95,42,.78,.45,'triangle');
 if(idx===1&&cos(P.yaw)<-.94)notify('Drag slightly left to follow the next one',2.65);if(cos(P.yaw)>.15&&list.length===1)notify('Town Lake behind you  ·  Turn 180°',2.6,true)
}
function updateEnemy(e,dt){
 let progress=clamp((e.n+110)/(cap+110),0,1);
 e.time+=dt;e.flash=max(0,e.flash-dt);let rate=e.v*(1+1.06*progress*progress);
 e.n+=rate*dt*clamp((e.time-.51)*1.8,0,1);e.phase+=dt*(3.7+rate*.092);
 let approach=clamp((cap-e.n)/37,0,1),dodge=e.time*.68+e.offset+3.05*progress*progress*progress;
 e.x=(e.lane+sin(dodge)*(e.lane?(.65+progress*.92):2.24)+sin(2.7*dodge)*progress*(e.lane?.95:1.6))*approach;
 e.x=clamp(e.x,-6.5,6.5);
 if(e.n>=cap-10.8){finish();return}
 if(e.n>P.n+1&&!e.warned){e.warned=true;if(cos(P.yaw)<.2){tone(315,147,.34,.3,'square');notify('Behind you!  Tap 180°',1.7,true)}}
 if(!e.entry&&e.n>300){e.entry=true;tone(228,390,.46,.27,'triangle');notify('Past Ninth!  Stop it before the doors',1.45,true)}
 let rise=clamp(e.time/.77,0,1);pose(e.s,e.n,e.x,e.size,P.t,e.phase,e.flash,rise);
 if(e.n<-99&&rand()<.55)pop(e.x,1,-e.n,'#70f5ed',1,1.6,1)
}
function shoot(){
 shotTime=.197;shotGlow=.123;recoil=.075;
 let target,depth=1e8,loc;
 for(let e of list){
 if(e.time<.34)continue;
 for(let i=0;i<=30;i+=3){
 const p=e.s.pts[i],x=e.x+p.x*e.size,n=e.n-p.z*e.size,h=p.y*e.size,sp=screenPoint(x,h,n);
 let near=1-clamp((n-160)/260,0,1),r=e.size*(i<3?1.26:.78)*(1-i/57)+min(sp.z*.014,.75)*near;
 if(sp.z>.06&&abs(sp.u)<=r&&sp.z<depth){target=e;depth=sp.z;loc={x,y:h,n,sp}}
 }}
 tone(800,120,.18,.25,'triangle');tone(137,43,.12,.32);
 shotX=W/2;shotY=H*.474;
 if(!target)return;
 target.hp--;target.flash=.103;hitGlow=.127;
 let {x,y,n,sp}=loc;shotX=clamp(sp.x,0,W);shotY=clamp(sp.y,H*.21,H*.65);pop(x,y,-n,'#a5ffff',10,.7);
 tone(1760,670,.09,.088,'sine',.045);
 if(target.hp<=0){
 P.score+=100*P.wave;P.hits++;points();pop(target.x,y,-target.n,'#ff9144',29,1.1);pop(target.x,y,-target.n,'#45ebd3',16,1.41);rumble(.51,1.45);tone(165,43,.42,.48,'triangle');recycle(target.s);list.splice(list.indexOf(target),1)
 }
}
function turnBack(){if(P.mode!=='play')return;flip=pi;drag=null;tone(270,67,.145,.23,'triangle')}
turn.addEventListener('click',turnBack);
function pointerDown(e){
 if(P.mode!=='play'||e.button!==0)return;
 let target=e.target,el=target.closest('button');
 if(el&&el!==fire)return;
 if(el===fire){held.add(e.pointerId);fire.classList.add('active');if(shotTime<=0)shoot()}
 else if(stick.contains(target)&&stickId==null){stickId=e.pointerId;moveStick(e)}
 else if(!drag){drag={id:e.pointerId,x:e.clientX};flip=0}
 else return;
 target.setPointerCapture(e.pointerId);e.preventDefault()
}
function moveStick(e){
 let b=stick.getBoundingClientRect(),dx=(e.clientX-b.left-b.width/2)/(b.width*.34),dy=(e.clientY-b.top-b.height/2)/(b.height*.34),m=max(1,Math.hypot(dx,dy));
 stickX=dx/m;stickY=-dy/m;knob.style.transform='translate('+stickX*b.width*.31+'px,'+(-stickY*b.height*.31)+'px)'
}
function pointerMove(e){
 if(e.pointerId===stickId)moveStick(e);
 if(drag?.id===e.pointerId){let dx=e.clientX-drag.x;drag.x=e.clientX;
 let sens=clamp(abs(dx)/17,.155,1);P.yaw=rotate(P.yaw+dx/min(W,660)*3.28*sens)}
}
function pointerEnd(e){
 if(e.pointerId===stickId){stickId=null;stickX=stickY=0;knob.style.transform=''}
 if(drag?.id===e.pointerId)drag=null;held.delete(e.pointerId);if(!held.size)fire.classList.remove('active')
}
window.addEventListener('pointerdown',pointerDown,{passive:false});window.addEventListener('pointermove',pointerMove);
for(let t of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(t,pointerEnd);
document.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&!e.repeat){if(P.mode==='pause')resume();else if(P.mode==='play')pauseGame();else if(P.mode==='title')closeModal();return}
 if(P.mode!=='play')return;if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyQ'].includes(e.code))e.preventDefault();
 keys[e.code]=true;if(e.code==='KeyQ'&&!e.repeat)turnBack();if(e.code==='Space'&&!e.repeat&&shotTime<=0)shoot()
});window.addEventListener('keyup',e=>keys[e.code]=false);
window.addEventListener('blur',()=>{if(P.mode==='play')pauseGame()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()});

function tick(dt){
 P.t+=dt;beat-=dt;shotTime-=dt;shotGlow=max(0,shotGlow-dt);hitGlow=max(0,hitGlow-dt);recoil=max(0,recoil-dt);
 if(bannerTTL>0&&(bannerTTL-=dt)<=0)$('hint').style.opacity=0;
 const key=c=>keys[c]?1:0;
 if(flip>0){let a=min(flip,dt*13);P.yaw=rotate(P.yaw+a);flip-=a}
 P.yaw=rotate(P.yaw+dt*1.74*(key('ArrowRight')-key('ArrowLeft')));
 let speed=19*dt,mx=stickX+key('KeyD')-key('KeyA'),mf=stickY+max(key('KeyW'),key('ArrowUp'))-max(key('KeyS'),key('ArrowDown'));
 speed/=max(1,Math.hypot(mx,mf));
 P.px=clamp(P.px+speed*(cos(P.yaw)*mx+sin(P.yaw)*mf),-half,half);
 P.n=clamp(P.n+speed*(cos(P.yaw)*mf-sin(P.yaw)*mx),0,end);
 if(waveLeft>0){nextSpawn-=dt;if(nextSpawn<=0)spawn()}
 for(let e of list){updateEnemy(e,dt);if(P.mode!=='play')return}
 if((held.size||keys.Space)&&shotTime<=0)shoot();
 if(!waveLeft&&!list.length){if(!delay){notify('Wave '+P.wave+' clear  ·  +'+250*P.wave,2.28);P.score+=250*P.wave;points();delay=2.55;tone(330,660,.3);tone(494,988,.44,.3,'sine',.15)}
 if((delay-=dt)<=0)wave()}
 if(beat<=0){let danger=list.some(e=>e.n>300);beat=danger?.37:.77;tone(danger?92:68,42,.23,danger?.2:.089,'sine')}
 let i=(Math.round(P.yaw/(pi/4))+8)%8,dir=['N · CAPITOL','NE','E · EAST','SE','S · LAKE','SW','W · WEST','NW'][i],n=Math.round(P.n/50),street=['3RD','4TH','5TH','6TH','7TH','8TH','9TH'][n];
 let text=dir+'<small>'+street+' ST</small>';if($('heading').innerHTML!==text)$('heading').innerHTML=text
}
function finish(){
 P.mode='final';screen('final');release();finalTime=0;cinemaYaw=rotate(P.yaw);departure=P.n;
 for(let e of list)recycle(e.s);list=[];giant=getSnake();giant.root.visible=false;
 if(P.score>P.best){P.best=P.score;save('best',P.best)}
 tone(260,63,1.22,.65,'sawtooth');rumble(1.1,1.4)
}
function finale(dt){
 let old=finalTime,t=finalTime+=dt;
 let f=clamp(t/.72,0,1),m=f*f*(3-2*f);P.yaw=cinemaYaw*(1-m)+Math.atan2(-P.px,cap-P.n)*m;
 let zoom=clamp((t-.23)/.66,0,1)*(1-clamp((t-2.05)/1.03,0,1));
 cam.fov=(W/H>1.55?50:W>H?57:62)*(1-zoom*(1-P.n/355)*.61);cam.updateProjectionMatrix();
 if(t<.96)return;
 let v=t-.96;
 if(old<.96){pop(0,27,-cap,'#ffc987',84,4);pop(0,26,-cap,'#926952',74,3.6);tone(159,28,1.62,.75,'triangle');rumble(1.6,2.15)}
 dome.position.set(27*v,26.7+v*55-16*v*v,-cap-v*5);dome.rotation.z=-v*2.24;dome.rotation.x=v*.32;
 giant.root.visible=true;
 let rise=clamp(v/.82,0,1),rush=clamp((v-.87)/1.84,0,1),amount=1-pow(1-rush,1.46),size=5.95+2.53*rise-4.73*amount,n=mix(cap-3,departure+10.85,amount);
 let h=4+24*rise-27*clamp(rush*2.63,0,1)-4.07*pow(rush,7);
 pose(giant,n,P.px*amount+5.6*sin(v*5)*rush*(1-rush),size,P.t,v*6,0,1,h,true);
 giant.head.rotation.x=.085;giant.head.rotation.y*=.15;giant.head.rotation.z*=.3;
 if(v<.7&&rand()>.44)pop(0,27,-cap,'#ef9158',5,3);
 if(v>1&&rush<.78)pop(P.px*amount,2,-n,'#f6d6a6',2,1.43);
 if(old<1.77&&t>=1.77){tone(57,139,1.8,.63,'sawtooth');tone(64,150,1.8,.27,'triangle');rumble(2.36,1.3)}
 if(old<3.60&&t>=3.60){rumble(.66,2.4);tone(173,28,.58,.78,'triangle')}
 if(t>4.11){
 P.mode='gameover';screen('gameover');
 modal('Capitol breached','<p>A giant serpent broke through the dome.</p><div class="score">'+String(P.score).padStart(6,'0')+'</div><p>Wave '+P.wave+' &nbsp;·&nbsp; '+P.hits+' stopped &nbsp;·&nbsp; Best '+P.best+'</p>','Retry',start,'Share',share);
 $('sheetBody').insertAdjacentHTML('beforeend','<button id="menu" style="margin:23px auto 0;display:block">Main menu</button>');$('menu').onclick=home
 }}
function line(x,y,a,b,col,w){pen.strokeStyle=col;pen.lineWidth=w;pen.beginPath();pen.moveTo(x,y);pen.lineTo(a,b);pen.stroke()}
function dot(x,y,r,col){pen.fillStyle=col;pen.beginPath();pen.arc(x,y,r,0,tau);pen.fill()}
function lettering(text,x,y,col,size=11){pen.textAlign='center';pen.font='900 '+size+'px Arial';pen.lineWidth=3;pen.strokeStyle='#071928bc';pen.strokeText(text,x,y);pen.fillStyle=col;pen.fillText(text,x,y)}
function drawHUD(){
 let cx=W/2,cy=H*.474;
 pen.clearRect(0,0,W,H);
 if(P.mode==='final'||P.mode==='gameover'){
 let t=finalTime;
 if(t>.96&&t<1.27){pen.fillStyle='rgba(255,230,175,'+(.83*(1-(t-.96)/.31))+')';pen.fillRect(0,0,W,H)}
 if(t>3.68){pen.fillStyle='rgba(65,5,11,'+clamp((t-3.68)*6,0,.81)+')';pen.fillRect(0,0,W,H)}
 return
 }
 let fade=pen.createLinearGradient(0,0,0,H);fade.addColorStop(0,'#00172986');fade.addColorStop(.24,'#00172900');fade.addColorStop(.61,'#00172900');fade.addColorStop(1,'#00101fc8');pen.fillStyle=fade;pen.fillRect(0,0,W,H);
 let mapX=W-20,mapT=H*.29,mapB=H*.62,at=n=>mix(mapB,mapT,(n-river)/(cap-river));
 if(H<510){mapT=H*.23;mapB=H*.55}
 pen.lineCap='round';line(mapX,mapT,mapX,mapB,'#071c2bc4',15);
 line(mapX,mapT,mapX,mapB,'#c9fff691',1.7);
 for(let n=0;n<=300;n+=50)line(mapX-4,at(n),mapX+4,at(n),'#e0ffffc0',1.5);
 lettering('★',mapX,mapT-12,'#ffcd76',16);lettering('≈',mapX,mapB+21,'#8cffff',20);
 let playerY=at(P.n);dot(mapX,playerY,5.3,'#87fff7');dot(mapX,playerY,2.4,'#125e69');
 let off=0,closest=Infinity;
 for(let e of list){
 let h=e.size*3.29;let sp=screenPoint(e.x,h,e.n),danger=e.n>300;
 dot(mapX,at(e.n),5,'#6c251d');dot(mapX,at(e.n),3.9,danger?'#ffcb4c':'#ff5730');
 let inView=sp.z>.45&&sp.x>0&&sp.x<W,rel=rotate(Math.atan2(e.x-P.px,e.n-P.n)-P.yaw);
 if(!inView){if(abs(sp.z)<closest){off=rel;closest=abs(sp.z)}continue}
 let bar=clamp(1200/sp.z,16,48),y=max(65,sp.y-13),x=sp.x;
 line(x-bar/2,y,x+bar/2,y,'#061825db',6);line(x-bar/2,y,x+bar*(e.hp/e.max-.5),y,danger?'#ff623b':'#ffb23b',3);
 if(danger)lettering('!',x,y-6,'#ffb23b',14)
 }
 if(off){let side=off>0?1:-1,x=cx+side*(W*.5-42);pen.beginPath();pen.moveTo(x+side*9,cy);pen.lineTo(x-side*5,cy-10);pen.lineTo(x-side*5,cy+10);pen.closePath();pen.fillStyle='#ff683c';pen.fill();pen.strokeStyle='#69231c';pen.lineWidth=1.75;pen.stroke()}
 if(shotGlow>0){pen.save();pen.globalAlpha=shotGlow/.123;let x=cx+min(W*.24,168),y=H;pen.shadowBlur=15;pen.shadowColor='#51fdff';line(x,y,shotX,shotY,'#41dafc',6);line(x,y,shotX,shotY,'white',2.3);pen.restore()}
 let active=hitGlow>0;for(let j=0;j<4;j++){
 let a=j*pi/2+(active?pi/4:0),b=8+recoil*36,u=cos(a),w=sin(a);
 for(let [col,width] of [['#002329b9',4.35],[active?'#ffde56':'#efffff',2]])line(cx+u*b,cy+w*b,cx+u*(b+7),cy+w*(b+7),col,width)
 }dot(cx,cy,3.2,'#031522');dot(cx,cy,1.95,active?'#ffe339':'#78ffed')
}
let last=performance.now(),frames=0,elapsed=0;
function loop(now){
 let delta=max(0,(now-last)*.001),dt=min(.064,delta);last=now;
 if(P.mode==='play'||P.mode==='final'){
  P.mode==='play'?tick(dt):finale(dt);tickFX(dt);
  let shake=P.mode==='final'&&finalTime>.96?max(.01,.22-.45*(finalTime-.96))+.08*clamp(finalTime-2.8,0,1):0;
  cam.position.set(P.px+(rand()-.5)*shake,1.94+(rand()-.5)*shake,-P.n);cam.rotation.y=-P.yaw;sky.position.z=-P.n;sky.position.x=P.px;waterPart.rotation.x=-.121-P.n*.00048;lake.offset.x+=dt*.038;
  renderer.render(scene,cam);drawHUD();
  if(delta<.15){frames++;elapsed+=delta}
  if(elapsed>2.35){if(frames/elapsed<32&&scale>.78){scale=max(.75,scale*.81);renderer.setPixelRatio(scale)}frames=elapsed=0}
 }
 requestAnimationFrame(loop)
}
function fail(){
 $('start').textContent='Reload';$('start').disabled=false;$('start').onclick=()=>location.reload();
 $('intro').querySelector('p').textContent='3D graphics could not start. Open this link in Safari or Chrome with WebGL enabled.';$('help').hidden=true;
}
function boot(){
 try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});size();makeWorld();skin();
 cam.position.set(0,1.94,0);cam.rotation.y=-pi;renderer.render(scene,cam);
 ready=true;$('start').disabled=false;$('start').innerText='▶  Play';requestAnimationFrame(loop)
 }catch(e){console.error(e);fail()}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pauseGame()});
canvas.addEventListener('webglcontextrestored',()=>{size();renderer.render(scene,cam)});
addEventListener('resize',size);requestAnimationFrame(()=>requestAnimationFrame(boot));

