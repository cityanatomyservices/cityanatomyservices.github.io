'use strict';
// Continuous, tapered skin with a travelling spine and alternating footfalls.
const rings=38,sides=14,spine=13,creaturePool=[];
let scales,headTemplate,footTemplate,lowerTemplate,flashMat;
function skin(){
 scales=flatMap(tex(512,512,(g,w,h)=>{
 fill(g,'#126059',0,0,w,h);
 for(let i=0;i<4;i++){
 let y=128*i;g.beginPath();g.moveTo(255,y);g.lineTo(385,y+64);g.lineTo(255,y+128);g.lineTo(126,y+64);g.closePath();g.lineWidth=17;g.strokeStyle='#d58e3f';g.fillStyle='#102938';g.fill();g.stroke()
 }
 for(let s of [0,1]){let x=s?450:0;for(let i=0;i<32;i++)fill(g,i%2?'#efba6c':'#f8ca86',x,16*i,62,15)}
 for(let j=0;j<45;j++)for(let i=0;i<25;i++){let x=i*21+10.5*(j%2),y=j*12;g.beginPath();g.ellipse(x,y,10,7,0,0,tau);g.strokeStyle='#070f184a';g.stroke();fill(g,'#ffffff38',x-6,y-6,9,2)}
 },true));scales.map.repeat.y=2.3;
 flashMat=unlit('#e4ffff');
 const jade='#176f60',navy='#122b35',rim='#e7ac59',cream='#ffe5a2',black='#0d1720',fang='#fff1c6',red='#e94436';
 let a=headTemplate=new T.Group(),l=lowerTemplate=new T.Group(),f=footTemplate=new T.Group();
 ball(a,navy,0,.02,.22,1.01,.65,.91);ball(a,jade,0,.37,-.14,1.02,.67,1.12);
 ball(a,'#0b0d1c',0,-.18,-.51,.85,.78,.68);ball(a,'#85202e',0,-.28,-.74,.71,.54,.54);
 ball(a,rim,0,.14,-.96,.94,.22,.76);ball(a,jade,0,.39,-1,.89,.42,.78);
 for(let s of [-1,1]){
 let brow=ball(a,'#318b6d',s*.67,.74,-.78,.51,.19,.71);brow.rotation.z=s*.42;
 ball(a,black,s*.671,.5,-1.18,.32,.31,.285);
 ball(a,unlit('#ffbc22'),s*.68,.52,-1.27,.255,.238,.24);
 ball(a,black,s*.685,.514,-1.507,.044,.217,.033);
 ball(a,cream,s*.738,.623,-1.488,.042);
 ball(a,black,s*.29,.433,-1.72,.124,.067,.044);
 let tooth=cone(a,fang,s*.574,-.34,-1.285,.142,.019,.87,9);tooth.rotation.z=s*-.14;tooth.rotation.x=.19;
 for(let i=0;i<3;i++)cone(a,cream,s*(.139+i*.122),-.04,-1.53,.071,0,.22,6);
 for(let j=0;j<4;j++)ball(a,j%2?rim:jade,s*(.22+j*.089),.84+.18*sin(.9*j),-.91+j*.38,.235,.106,.28);
 for(let j=0;j<3;j++)ball(a,rim,s*(.85+.056*j),.12+j*.14,-.34+j*.19,.064,.076,.22);
 }
 ball(l,rim,0,0,-.59,.855,.23,.97);ball(l,'#b93340',0,.125,-.61,.726,.14,.89);
 ball(l,red,0,.235,-1.27,.239,.069,.8);
 for(let s of [-1,1]){
 cone(l,fang,s*.573,.242,-1.034,.016,.098,.395,8);
 let tip=ball(l,'#f43c35',s*.145,.25,-2.22,.06,.044,.43);tip.rotation.y=-s*.27
 }
 let shin=ball(f,jade,.97,-.09,.18,.72,.27,.29);shin.rotation.z=.28;let fore=ball(f,'#154946',1.52,-.355,.02,.22,.636,.24);fore.rotation.x=.4;
 ball(f,jade,1.52,-.861,-.244,.32,.152,.44);
 for(let i=-1;i<=1;i++){let c=ball(f,rim,1.52+i*.21,-.887,-.604,.098,.088,.306);c.rotation.y=-.37*i}
 combine(a);combine(l);combine(f)
}
function bodyGeo(){
 let g=new T.BufferGeometry(),idx=[],uv=[],pos=[];
 for(let i=0;i<=rings;i++)for(let j=0;j<=sides;j++){let a=i*(sides+1)+j;pos.push(0,0,0);uv.push(j/sides,i/rings);
 if(i<rings&&j<sides)idx.push(a,a+1,a+sides+1,a+1,a+sides+2,a+sides+1)}
 g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g
}
function getSnake(){
 if(!scales)skin();let cached=creaturePool.pop();if(cached){cached.root.visible=true;cached.root.rotation.y=0;return cached}
 let root=group(scene),body=mesh(root,bodyGeo(),scales),head=headTemplate.clone(),chin=lowerTemplate.clone(),feet=[],under=[];
 root.add(head);head.add(chin);body.frustumCulled=false;
 for(let j of [8,17,25])for(let s of [-1,1]){let foot=footTemplate.clone();foot.scale.x=s;root.add(foot);feet.push({j,s,foot})}
 for(let j=0;j<7;j++)under.push(shade(root,0,j*1.7,3.36,3.82,.091));
 return {root,head,body,chin,feet,under,pts:Array.from({length:rings+1},()=>v())}
}
function recycle(s){s.root.visible=false;creaturePool.push(s)}
function pose(s,n,x,size,time,phase,hit=0,rise=1,lift=0,giant=false){
 let {root,head,body,chin,feet,under,pts}=s;
 root.rotation.y=giant?pi:0;root.position.set(x,-(1-rise)*size*3.9+lift,-n);root.scale.setScalar(size);
 let a=body.geometry.attributes,b=sin(phase*2.3);
 for(let i=0;i<pts.length;i++){
 let u=i/rings,q=u*spine,rad=(.864+.125*sin(4.1*u))*pow(1-u,.41)+.038;
 let xx=(sin(q*1.08-phase)-sin(-phase)*Math.exp(-q*.54))*(.84+u*.65),y=(giant?1.48:1.93)-.85*Math.min(1,q*.34)+.11*sin(phase*1.6-q);
 y=max(rad,y-.69*u);pts[i].set(xx,y,q);
 for(let k=0;k<=sides;k++){
 let t=tau*k/sides,cs=cos(t),sn=sin(t),index=i*(sides+1)+k;
 a.position.setXYZ(index,xx+sn*rad,y-cs*rad*.97,q);
 a.normal.setXYZ(index,sn,-cs,0)
 }}
 a.position.needsUpdate=a.normal.needsUpdate=true;
 for(let j=0;j<under.length;j++){let p=pts[j*5];under[j].position.set(p.x,.092+j*.0008,p.z);under[j].visible=lift<.24}
 head.position.copy(pts[0]);head.rotation.set(.04*sin(phase*1.61),-.205*cos(phase),.11*b);head.scale.setScalar(1.16+hit*.52);
 chin.position.set(0,-.51,.042);chin.rotation.x=giant?-.48:-.21+.106*sin(phase*1.33);
 for(let {j,s:side,foot} of feet){
 let t=phase*2.5+(side>0?pi:0)+j*.36,pt=pts[j];foot.position.set(pt.x,1.04+max(0,sin(t))*.51,pt.z+cos(t)*.53);foot.rotation.y=side*cos(t)*.26
 }
 body.material=hit>.025?flashMat:scales;
}
const poolFX=[],activeFX=[];
function pop(x,y,z,color,n,w=1,kind=0){
 for(let j=0;j<n;j++){
 let f=poolFX.pop()||{m:mesh(scene,unitBox,new T.MeshBasicMaterial())};
 let a=rand()*tau,r=rand()*w*10;f.m.material.color.set(color);f.m.visible=true;f.m.position.set(x,y,z);
 f.v=v(cos(a)*r,(rand()*11+2)*w,sin(a)*r);f.life=.24+rand()*.5;f.size=(rand()*.19+.045)*w;f.g=24*w;f.kind=kind;activeFX.push(f)
 }}
function tickFX(dt){
 for(let j=activeFX.length-1;j>=0;j--){let f=activeFX[j];f.life-=dt;
 if(f.life<0){f.m.visible=false;activeFX.splice(j,1);poolFX.push(f);continue}
 f.v.y-=f.g*dt;f.m.position.addScaledVector(f.v,dt);f.m.rotation.z+=dt*7;f.m.rotation.x+=dt*4;let s=f.size*min(1,f.life*4);f.m.scale.set(s,f.kind?s*3.2:s,s)
 }}

