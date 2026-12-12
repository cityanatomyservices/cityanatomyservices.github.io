'use strict';
const T=THREE,pi=Math.PI,tau=pi*2,{sin,cos,abs,min,max,pow,sqrt,floor}=Math,clamp=(x,a,b)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
let seed=12345;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function pick(a){return a[floor(rand()*a.length)]}
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),scene=new T.Scene(),cam=new T.PerspectiveCamera(63,1,.055,950);
const river=-111,cap=458,end=300,half=9.48;
let renderer,dome,waterPart,world=new T.Group(),lake,halo,sky;
function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
const mats=new Map(),unitBox=new T.BoxGeometry(1,1,1),orb=new T.SphereGeometry(1,12,8),quad=new T.PlaneGeometry(1,1),poleG=new T.CylinderGeometry(1,1,1,9);
function mat(c){if(c?.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));return mats.get(c)}
function unlit(c){return new T.MeshBasicMaterial({color:c})}
function mesh(p,g,c,x=0,y=0,z=0,a=1,b=1,d=1){let m=new T.Mesh(g,mat(c));p.add(m);m.position.set(x,y,z);m.scale.set(a,b,d);return m}
function box(p,c,x,y,z,a,b,d){return mesh(p,unitBox,c,x,y,z,a,b,d)}
function ball(p,c,x,y,z,a,b=a,d=a){return mesh(p,orb,c,x,y,z,a,b,d)}
function cyl(p,c,x,y,z,r,h){return mesh(p,poleG,c,x,y,z,r,h,r)}
function cone(p,c,x,y,z,r1,r2,h,n=16){return mesh(p,new T.CylinderGeometry(r1,r2,h,n),c,x,y,z)}
function plane(p,c,x,y,z,a,b,ry=0){let m=mesh(p,quad,c,x,y,z,a,b,1);m.rotation.y=ry;return m}
function floorP(p,c,x,y,z,w,l){let m=plane(p,c,x,y,z,w,l);m.rotation.x=-pi/2;return m}
function tex(w,h,draw,rep=false){
 const el=document.createElement('canvas');el.width=w;el.height=h;const g=el.getContext('2d');draw(g,w,h);
 let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
function basicMap(map,opt={}){return new T.MeshBasicMaterial({map,...opt})}
function flatMap(map,opt={}){return new T.MeshLambertMaterial({map,...opt})}
function fill(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function grad(g,h,...cols){let a=g.createLinearGradient(0,0,0,h);cols.forEach((c,i)=>a.addColorStop(i/(cols.length-1),c));return a}
function grit(g,w,h,n=24000,f=.1){for(let i=0;i<n;i++){g.fillStyle=rand()>.5?'rgba(255,240,210,'+rand()*f+')':'rgba(15,17,32,'+rand()*f+')';g.fillRect(rand()*w,rand()*h,1+rand()*2,rand()*2+1)}}
// Batch static geometry by material and bake transforms in the parent frame.
function combine(root){
 const batches=new Map(),im=new T.Matrix4(),nm=new T.Matrix3(),tmp=v();root.updateWorldMatrix(true,true);im.copy(root.matrixWorld).invert();
 root.traverse(m=>{if(!m.isMesh)return;let material=m.material;
 const painted=material.map||material.transparent||!(material.isMeshLambertMaterial||material.isMeshBasicMaterial),key=painted?material:material.type;
 if(!batches.has(key))batches.set(key,{mat:painted?material:(material.isMeshBasicMaterial?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshLambertMaterial({vertexColors:true})),pos:[],nor:[],col:[],uv:[],idx:[]});
 let b=batches.get(key),geo=m.geometry,{position,normal,uv}=geo.attributes,trans=new T.Matrix4().multiplyMatrices(im,m.matrixWorld),off=b.pos.length/3;
 nm.getNormalMatrix(trans);
 for(let i=0;i<position.count;i++){tmp.fromBufferAttribute(position,i).applyMatrix4(trans);b.pos.push(tmp.x,tmp.y,tmp.z);tmp.fromBufferAttribute(normal,i).applyNormalMatrix(nm);b.nor.push(tmp.x,tmp.y,tmp.z);if(painted)b.uv.push(uv.getX(i),uv.getY(i));else b.col.push(material.color.r,material.color.g,material.color.b)}
 if(geo.index)for(let n of geo.index.array)b.idx.push(n+off);else for(let i=0;i<position.count;i++)b.idx.push(i+off)
 });root.clear();
 for(let b of batches.values()){let g=new T.BufferGeometry();for(let [name,arr,n] of [['position',b.pos,3],['normal',b.nor,3],['uv',b.uv,2],['color',b.col,3]])if(arr.length)g.setAttribute(name,new T.Float32BufferAttribute(arr,n));g.setIndex(b.idx);mesh(root,g,b.mat)}
 return root
}
const signs={};
function label(txt,bg='#105747',fg='#fff9df',r=3){
 const key=[txt,bg,fg,r].join('|');return signs[key]??=basicMap(tex(Math.round(128*r*(r<.8?6:1)),r<.8?768:128,(g,w,h)=>{if(r<.8){g.scale(6,6);w/=6;h/=6}
 fill(g,bg,0,0,w,h);g.strokeStyle=fg;g.lineWidth=r<.8?.35:3;g.strokeRect(r<.8?.6:6,r<.8?.6:6,w-(r<.8?1.2:12),h-(r<.8?1.2:12));g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;
 if(r<.8){let dh=115/txt.length;g.font='900 '+(.96*dh)+'px Arial';for(let i=0;i<txt.length;i++)g.fillText(txt[i],w/2,9+dh*(i+.5),w*.85)}
 else{g.font='bold 74px Arial';g.fillText(txt,w/2,68,w*.88)}
 }))
}
const shadow=basicMap(tex(96,96,(g)=>{let a=g.createRadialGradient(48,48,4,48,48,47);a.addColorStop(0,'#101522af');a.addColorStop(.65,'#14142469');a.addColorStop(1,'#17202b00');fill(g,a,0,0,96,96)}),{transparent:true,depthWrite:false});
function shade(p,x,z,w,l,y=.045){return floorP(p,shadow,x,y,z,w,l)}
function makeSky(){
 const skyT=tex(2048,512,(g,w,h)=>{
 fill(g,grad(g,h,'#175b90','#3592c5','#9cddf3','#ffe7bd','#ffc684'),0,0,w,h);
 for(let i=0;i<82;i++){let x=rand()*w,y=130+rand()*223;for(let j=0;j<35;j++){let r=rand()*23;g.beginPath();g.ellipse(x+rand()*130,y+rand()*10-r*.5,2*r,r*.68,0,0,tau);g.fillStyle='rgba(255,249,230,.056)';g.fill()}}grit(g,w,h,30000,.036)
 });skyT.wrapS=T.RepeatWrapping;skyT.repeat.x=2;
 sky=mesh(scene,new T.CylinderGeometry(715,715,700,48,1,true),basicMap(skyT,{side:T.BackSide,fog:false,depthWrite:false}),0,180,0);sky.renderOrder=-4;sky.rotation.y=.825;
 scene.background=new T.Color(0x92ccec);scene.fog=new T.FogExp2(0xffe3c1,.00133);
 let sun=new T.DirectionalLight(0xffe2b6,2.1);sun.position.set(-36,55,23);scene.add(sun,new T.HemisphereLight(0xfff7f2,0xbac2d3,1.86));scene.add(world)
}
function road(){
 const a=tex(1024,2048,(g,w,h)=>{g.scale(2,2);w=512;h=1024;fill(g,'#555967',0,0,w,h);for(let i=0;i<360;i++)fill(g,rand()>.5?'#d4cec50a':'#131c310a',rand()*512,0,rand()*7,1024);
 g.save();g.scale(.5,.5);grit(g,1024,2048,310000,.159);g.restore();for(let x of [54,142,252,366,458]){for(let j=0;j<2;j++){let u=x+j*30-15;let gr=g.createLinearGradient(u-14,0,u+14,0);gr.addColorStop(0,'#21222c00');gr.addColorStop(.5,'#16203332');gr.addColorStop(1,'#21222c00');fill(g,gr,u-14,0,28,h)}}
 for(let k=0;k<35;k++){g.beginPath();let x=rand()*w,y=rand()*h;g.moveTo(x,y);for(let j=0;j<18;j++)g.lineTo(x+=rand()*6-2,y+=rand()*7-2);g.lineWidth=rand()+.25;g.strokeStyle='#25283d75';g.stroke()}
 },true);a.repeat.y=15;
 floorP(world,basicMap(a),0,0,-171,19.6,564);
 let pav=tex(256,256,(g,w,h)=>{fill(g,'#cdba9e',0,0,w,h);for(let j=0;j<4;j++)for(let k=0;k<8;k++){fill(g,'#645e58',j*64,k*32,64,1);fill(g,'#ffffff66',j*64,k*32+1,64,1);fill(g,'#797064',(j+k%2/2)*64,k*32,1,32)}grit(g,w,h,38000,.2)},true);pav.repeat.set(1,10);
 let pm=flatMap(pav),yellow='#efb649',ivory='#ede3cc';
 box(world,'#4a5060',0,-.37,-178,230,.55,572);
 for(let n=-100;n<=400;n+=50){
 for(let s of [-1,1]){
 const x=s*11.6;box(world,'#c9bdab',x,.035,-n-25,3.76,.18,39.8);floorP(world,pm,x,.13,-n-25,3.6,39.7);
 box(world,'#e0d6c1',s*9.75,.075,-n-25,.22,.19,39.6);
 box(world,ivory,s*7.35,.012,-n-25,.105,.015,39.7);
 box(world,yellow,s*.106,.012,-n-25,.084,.018,35.6);
 for(let i=0;i<6;i++)box(world,ivory,s*3.61,.012,-n-10-i*5.8,.123,.016,2.7);
 for(let i=0;i<9;i++)box(world,ivory,s*(.56+i*1.03),.015,-n-5,.51,.02,2.34);
 box(world,ivory,s*4.98,.015,-n-s*7.14,9.25,.02,.32);
 for(let k=0;k<3;k++){let z=-n-12.7-k*12; cyl(world,'#edeadd',s*7.46,.38,z,.048,.74);cyl(world,'#dca640',s*7.46,.61,z,.054,.085)}
 }}
 // Surface reflections on the lake, the bridge and south bank.
 const water=tex(512,512,(g,w,h)=>{fill(g,grad(g,h,'#276369','#5ea0a5','#316b79'),0,0,w,h);for(let i=0;i<9500;i++)fill(g,pick(['#fff1cd90','#cdffef55','#143b5e88']),rand()*w,rand()*h,rand()*32,.5+rand())},true);
 water.repeat.set(6,3);lake=water;floorP(world,basicMap(water),0,-.18,185,620,154);
 for(let s of [-1,1]){box(world,'#a79788',s*8.98,.05,169,1.1,.5,122);box(world,'#e8cfaf',s*9,.92,170,.55,.19,122);
 for(let i=0;i<58;i++)box(world,'#bcaa90',s*9,.55,111+i*2,.26,.94,.33)}
 
}
const facadeCache={};
const styles={
 mirror:['#56829c','#9cc2cb','#20394e',.93,.94],smoke:['#303748','#667484','#102233',.86,.91],
 ivory:['#eee1cb','#648295','#253444',.56,.68],hotel:['#c3a086','#52616b','#292534',.52,.65],
 bronze:['#af6e49','#81897c','#292c37',.63,.7],limestone:['#eed8ab','#728285','#272938',.64,.73],
 blue:['#40627b','#99c7db','#254461',.89,.85],grid:['#d7d9ce','#8ba9b4','#324457',.82,.79],
 red:['#9d5543','#859896','#2c2b31',.68,.7],store:['#272e36','#647885','#172830',.94,.94]};
function facade(k){
 if(facadeCache[k])return facadeCache[k];const [wall,top,bot,fx,fy]=styles[k];
 let map=tex(512,512,(g,w,h)=>{
 fill(g,wall,0,0,w,h);const shop=k==='store',n=shop?4:6,m=shop?3:5,dx=w/n,dy=h/m;
 if(fx<.78)for(let j=0;j<80;j++){fill(g,'#231e2217',0,j*6.4,w,.9);for(let i=0;i<18;i++)fill(g,'#fff6ee28',32*i+j%2*16,j*6.4,1,6)}
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
 let x=i*dx+dx*(1-fx)/2,y=j*dy+dy*(1-fy)/2,b=dx*fx,l=dy*fy;
 fill(g,'#fff6d890',x-2,y-2,b+5,l+5);fill(g,'#1f1c21',x-2,y-2,b+3,l+2);
 const gr=g.createLinearGradient(0,y,0,y+l);gr.addColorStop(0,bot);gr.addColorStop(.08,top);gr.addColorStop(.62,bot);gr.addColorStop(1,top);fill(g,gr,x,y,b,l);
 let tint=rand();fill(g,tint<.12?'#ffde9988':tint<.55?'#121d3436':'#cbf1ff15',x,y,b,l);
 for(let p=0;p<5;p++){let len=rand()*l*.65;fill(g,'#09142572',x+p*b/5,y+l-len,b/5+.5,len)}
 if(rand()<.35){let len=(.2+rand()*.6)*l;fill(g,'#d1c6a953',x,y,b,len);for(let u=0;u<len;u+=4)fill(g,'#00000030',x,y+u,b,1)}
 if(fx<.8||shop){fill(g,'#1c242c',x,y+l*.39,b,2.5);fill(g,'#302a27',x+b*.51,y,2.4,l)}
 if(shop){fill(g,'#17222e',x,y+l*.25,b,5);fill(g,'#f5c071',x+8,y+11,b*.72,2);fill(g,'#b69c71',x+b*.55,y+l*.62,3,21)}
 fill(g,'#00061e40',x,y,4,l);fill(g,'#00061e46',x,y,b,5);
 }grit(g,w,h,26000,.105)
 },true);
 return facadeCache[k]=flatMap(map);
}
function face(p,k,x,y,z,w,h,ang){
 let m=plane(p,facade(k),x,y,z,w,h,ang);m.geometry=quad.clone();
 let u=m.geometry.attributes.uv,sx=Math.max(1,Math.round(w/2.55)),sy=Math.max(1,Math.round(h/3.45));for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*sx/(k==='store'?4:6),u.getY(i)*sy/(k==='store'?3:5));return m
}
function tower(p,s,z0,z1,h,k,back=13.52,depth=26,base=0){
 let z=(z0+z1)/2,len=z1-z0,x=s*back,d=depth*s,a=base+h/2;
 face(p,k,x,a,z,len,h,-s*pi/2);
 for(let sign of [-1,1])face(p,k,x+d/2,a,z+len*.5*sign,depth,h,sign===1?0:pi);
 box(p,styles[k][0],x+d/2,base+h,z,depth+.16,.32,len+.15);
 if(h>12){box(p,'#818185',x+d*.5,base+h+.65,z,7,1.35,min(len*.7,13));box(p,'#e3d6c0',x-.11*s,base+h-.65,z,.32,.25,len)}
}
function avenue(){
 const blocks=[
 [[-2,'grid',17,'mirror',29],[-1,'hotel',12,'limestone',25],[0,'smoke',53,'ivory',18],[1,'red',12,'red',12],[2,'bronze',28,'blue',13],[3,'ivory',71,'limestone',18],[4,'grid',9,'ivory',13],[5,'mirror',16,'blue',24],[6,'grid',18,'hotel',13],[7,'limestone',12,'hotel',13]],
 [[-2,'mirror',48,'hotel',23],[-1,'smoke',54,'grid',32],[0,'limestone',67,'hotel',26],[1,'grid',18,'grid',18],[2,'smoke',78,'smoke',78],[3,'limestone',26,'blue',54],[4,'hotel',40,'red',12],[5,'smoke',13,'limestone',15],[6,'bronze',21,'ivory',49],[7,'grid',39,'grid',35]]];
 for(let s of [-1,1])for(let [b,k,h,l,q] of blocks[+(s>0)]){
 let n=b*50,z=-n-25,m=-n-25.3,left=s<0;
 tower(world,s,-n-44.6,m,q-4,l,13.55,25,4);tower(world,s,m,-n-5.4,h-4,k,13.55,25,4);
 tower(world,s,-n-44.6,-n-5.4,4,'store',13.88,25);
 let main=styles[k][0];
 for(let j=0;j<10;j++){let t=-n-5.75-j*4.27;box(world,main,s*13.51,2,t,.8,4,.48);if(j%3===0)box(world,'#31353b',s*12.82,3.49,t-1.68,1.74,.13,4.55)}
 for(let j=0;j<3;j++){
 let color=pick(['#923e2a','#235455','#2b3843','#1c2732','#7c5741']);let t=-n-9.2-j*13;
 box(world,color,s*13.22,3.11,t,.85,.67,6.8);
 if(b>=0&&b<=6){let name=pick(['TEXAS   COFFEE','LONE STAR','A U S T I N','CONGRESS','RECORDS','TACOS','CAPITAL','BOOKS','BANK','ARTS']);plane(world,label(name,color,'#ffedc1',6),s*12.78,3.125,t,5.6,.63,-s*pi/2)}
 }
 for(let j=0;j<3;j++){let t=-n-4-j*17,H=20+rand()*65;tower(world,s,t-14,t,H,pick(['mirror','blue','smoke','grid','ivory']),44+rand()*32,19)}
 if(left&&b===2||s>0&&b===2||s>0&&b===5)for(let j=0;j<26;j++)box(world,s>0&&b===2?'#716858':'#d7d7cc',s*13.42,h/2+2,-n-6-j*1.52,.22,h-4,.15);
 if(b===1&&left)for(let j=0;j<6;j++)box(world,'#e5bb8f',-13.23,4+j*1.46,z,.67,.21,39.5);
 if(b===0&&!left)for(let j=0;j<4;j++)box(world,'#d7c39b',13.13,15+j*15,z,.87,.42,39.5);
 if(b===3&&left)for(let i=0;i<5;i++)tower(world,-1,-169+i*.7,-156-i*.7,2.1,'ivory',14+i*1.55,22-i*3,71+i*2.12);
 }
 // Frost crown and stepped west skyline.
 tower(world,1,-90,-60,84,'blue',25,27);
 for(let i=0;i<7;i++){let x=29+i*2.9;box(world,'#6e9eaa',x,83,-72,2.5,9+2*(3-abs(3-i)),19);cone(world,'#aac3c4',x,90-abs(i-3),-70,0,3,8,4)}
 tower(world,-1,-288,-259,51,'blue',16,29);
 for(let i=0;i<4;i++)tower(world,-1,-287+i*1.5,-260-i,2.4,'grid',16+i*1.5,26-i*3,51+i*2.44);
 // Sixth and Congress, bowed masonry and street clock.
 for(let i=0;i<8;i++){
 let t=pi*.5*(i+.5)/8;face(world,'limestone',15.93-3.34*cos(t),14.8,-158.13+3.35*sin(t),1.38,21.8,t-pi/2)
 }
 for(let y of [4,6,16,23.8,25.9])cyl(world,'#f4dcb5',15.93,y,-158.13,3.52,.39);
 cyl(world,'#2d3534',10.5,1.65,-157,.069,3.3);let clock=tex(192,192,(g,w)=>{g.translate(96,96);g.fillStyle='#18232e';g.beginPath();g.arc(0,0,96,0,tau);g.fill();g.fillStyle='#f4ecd0';g.beginPath();g.arc(0,0,79,0,tau);g.fill();for(let i=0;i<12;i++){fill(g,'#261e27',-3,61,6,14);g.rotate(pi/6)}g.rotate(1.15);fill(g,'#170e19',-4,-65,8,71);g.rotate(1.8);fill(g,'#170e19',-5,-45,10,52)});
 plane(world,basicMap(clock,{alphaTest:.32,side:T.DoubleSide}),10.5,3.45,-157,1.23,1.23,.02);
 // Gallery, hotel balcony, theatres.
 box(world,'#f2f4ea',-13.47,6.25,-215,1.1,4.65,19.7);
 box(world,'#e8ede7',-24,6.25,-205.15,21,4.65,.72);
 plane(world,label('The Contemporary','#e8ede7','#213844',6),-17.85,6.36,-204.73,8,1.36);
 for(let t=0;t<3;t++){let n=[-215,-315,-175][t];box(world,'#262c2d',12.5,4.23,n,2.86,.36,19);box(world,'#252832',21,4.22,n+9.44,19,.38,2.1);
 for(let a=0;a<43;a++)box(world,'#252832',11.17,4.81,n+9-a*.429,.046,1.03,.046);
 box(world,'#252832',11.18,5.3,n,.084,.064,18.2)}
 for(let [z,name,col,ht] of [[-229.9,'PARAMOUNT','#183d3a',10],[-239.3,'STATE','#ab2d24',7],[-261,'CONGRESS','#e8e7de',11]]){
 let x=11.86,y=ht/2+4.85,ink=name==='CONGRESS'?'#173b59':'#fff3b4';
 box(world,col,x,y,z,1.54,ht,.76);for(let s of [-1,1]){plane(world,label(name,col,ink,.152),x,y,z+s*.47,1.52,ht,s>0?0:pi);box(world,'#e4b870',x+s*.81,y,z,.105,ht,.83)}
 if(name==='CONGRESS')continue;
 ball(world,'#df7143',x,y+ht*.5,z,.9,.8,.42);box(world,'#a13725',11.87,3.92,z,3.43,1.16,7.63);
 plane(world,label(name==='PARAMOUNT'?'★  AUSTIN  ★':'STATE','#ffebb4','#371825',5.4),10.135,3.92,z,7.56,.88,-pi/2);
 for(let i=0;i<24;i++)for(let y of [3.43,4.4])ball(world,bulb,10.06,y,z+i*.31-3.55,.07);
 }
}
const bulb=unlit('#ffe39a');
function riverView(){
 // Forced perspective beyond the playable strip keeps the water in view at eye level.
 waterPart=group(scene,0,-.045,110);const a=waterPart;a.rotation.x=-.124;
 const texW=tex(1024,512,(g,w,h)=>{fill(g,grad(g,h,'#52b4b6','#16818f','#187889','#076e7a'),0,0,w,h);for(let n=0;n<19000;n++)fill(g,pick(['#b3ffec77','#daeabf55','#11496880','#faffcb9d']),rand()*w,rand()*h,rand()*18+1,.2+rand()*1.4)},true);
 texW.repeat.set(4,3.6);lake=texW;floorP(a,basicMap(texW,{fog:false}),0,0,100,650,202);
 for(let i=0;i<65;i++){let x=-280+i*9;ball(a,pick(['#345d49','#4a7250','#356c5b']),x,0,197+rand()*6,16,4+rand()*4,12);if(i%4===1)ball(a,'#416477',x,-5,235,89,17+rand()*9,32)}
 for(let i=0;i<6;i++){let x=(i%2?1:-1)*(6+i*3),z=24+i*25;ball(a,i%2?'#ff9f37':'#ffca4c',x,.21,z,2.23,.42,.6);ball(a,'#1a3e4b',x,.52,z,.75,.16,.46);ball(a,bulb,x,.17,z-1.13,2.4,.093,.108)}
 for(let s of [-1,1]){for(let i=0;i<6;i++)ball(world,'#3b6c50',s*(16+rand()*20),-.5,104+rand()*4,6,3+rand()*3.4,6);for(let i=0;i<4;i++)box(world,'#e2d8be',s*14,1.6,92+i*4,1.4,4,1.25)}
}
function trees(){
 const leaves=[];
 for(let k=0;k<3;k++){
 let leaf=tex(512,448,(g,w,h)=>{
 for(let j=0;j<110;j++){
 let a=rand()*tau,r=.89*sqrt(rand()),x=249+214*r*cos(a),y=212+166*r*sin(a);
 for(let i=0;i<160;i++){let a=rand()*tau,d=54*sqrt(rand()),u=x+cos(a)*d,v=y+sin(a)*d*.79,f=clamp((.7-v/h*.52-u/w*.24-(v-y)/180+rand()*.33+k*.071),0,1);
 g.fillStyle='rgb('+floor(10+f*f*155)+','+floor(39+f*139)+','+floor(30+f*40)+')';g.fillRect(u,v,3+rand()*10,3+rand()*7)}
 }});leaves.push(basicMap(leaf,{side:T.DoubleSide,alphaTest:.47}))
 }
 for(let s of [-1,1])for(let n=-95;n<416;n+=14.8+rand()*3){
 if(n<320&&abs(n-50*Math.round(n/50))<7||s>0&&n>220&&n<269)continue;
 let x=s*(10.74+rand()*.62),z=-n,w=5.3+rand()*3,y=4.92+w*.19,l=pick(leaves);
 cyl(world,'#554137',x,2.25,z,.18,4.55);for(let j of [-1,1]){let branch=cyl(world,'#534236',x,3.46,z+j*.61,.113,2.61);branch.rotation.x=j*.58}
 plane(world,l,x,y,z,w,w*.73,rand()*.42);plane(world,l,x,y-.24,z,w*1.12,w*.71,pi*.5);plane(world,pick(leaves),x-.4*s,y+.63,z+.49,w*.77,w*.67,pi*.29);
 shade(world,x-1.3*s,z+1,w*1.9,w*1.65,.197);if(s===-1){let cast=floorP(world,l.caster??=basicMap(l.map,{transparent:true,depthWrite:false,color:0x0b1127,opacity:.34}),x+5,.078,z-3,w*1.34,w);cast.rotation.z=.44};shade(world,x,z,1.9,1.8,.2);
 if(n<300&&n>0){box(world,'#253c3a',x,.47,z+2,.53,.19,2.03);box(world,'#334e43',x+s*.22,.83,z+2,.15,.7,2.03);for(let j of [-1,1])box(world,'#202b30',x,.25,z+2+j*.7,.45,.5,.15)}
 }
}
function intersections(){
 for(let i=0;i<=7;i++)for(let s of [-1,1]){
 let z=-i*50-s*5.9,x=s*10.1,c='#364451',name=i===-1?'2nd St':i===0?'3rd St':(3+i)+'th St';
 cyl(world,c,x,3.08,z,.087,6.16);box(world,c,x-s*3.7,5.78,z,7.52,.12,.14);
 for(let t of [3.04,7.2]){
 box(world,'#ba8040',t*s,5.46,z,1.27,.58,.44);box(world,'#262a2c',t*s,5.46,z+s*.246,1.1,.44,.1);for(let k=-1;k<2;k++)ball(world,k<0?redLight:'#38403a',s*t+k*.34,5.46,z+s*.32,.131,.13,.057)}
 plane(world,label(name),s*5.16,5.45,z+s*.25,2.43,.79,s>0?0:pi);
 plane(world,label('Congress Ave','#126552','#fffce9',4.7),x-s*.21,4.35,z,2.77,.68,-s*pi/2);
 box(world,'#c38e43',x,2.76,z,.48,.65,.47);
 for(let j=0;j<2;j++){let nz=z-12-j*21;cyl(world,c,x,3.48,nz,.054,6.95);box(world,c,x-s*.94,6.95,nz,1.93,.083,.084);box(world,'#354041',x-s*1.85,6.89,nz,.87,.143,.31);box(world,bulb,x-s*1.91,6.81,nz,.61,.034,.27)}
 if(i<6&&i>=-1){let tz=-i*50-12.5-rand()*25,xx=s*8.65,paint=pick(['#b94435','#34515e','#f3eedb','#c4c9c8','#324356']);shade(world,xx,tz,3,6);
 box(world,paint,xx,.62,tz,1.76,.66,4.1);box(world,'#293e4d',xx,1.12,tz,1.52,.62,2.5);box(world,paint,xx,1.46,tz,1.6,.09,2.58);
 for(let t of [-1,1]){box(world,paint,xx+t*.77,1.14,tz,.075,.68,.11);for(let u of [-1,1]){let a=cyl(world,'#1c2331',xx+t*.84,.41,tz+u*1.33,.35,.2);a.rotation.z=pi/2;box(world,u===s?redLight:bulb,xx+t*.55,.72,tz+u*2.07,.46,.17,.04)}}
 }
 }
}
const redLight=unlit('#ff4521');
function capitol(){
 const p=group(world,0,0,-cap),stone='#daa381',light='#f7c79c',dark='#75545a',glass='#3b3940';
 for(let i=0;i<6;i++)box(p,light,0,.14+i*.33,12-i*.64,26,.33,7);
 box(p,stone,0,7.9,0,62,12.4,16);box(p,stone,0,9,1.3,19.6,14.8,17);
 for(let j=-13;j<=13;j++){
 let x=j*2.18,z=abs(j)<5?9.94:8.13;
 for(let i=0;i<3;i++){box(p,dark,x,4+i*3.9,z,1.44,2.5,.25);box(p,glass,x,4.1+i*3.9,z+.12,1.14,2.21,.21);box(p,light,x,5.43+i*3.9,z+.22,1.66,.28,.44)}
 }
 for(let s of [-1,1]){box(p,stone,s*22,8.4,2,9,14,17);for(let a=-1;a<=1;a++)for(let j=0;j<3;j++)box(p,glass,s*22+a*2.1,4.1+j*3.88,10.64,1.2,2.46,.34);for(let x of [4.18,5.88,7.53,9.12]){cyl(p,light,x*s,9,11,.54,13);cyl(p,stone,x*s,14.65,11,.74,.82)}}
 for(let y of [2,6,14,14.55])box(p,light,0,y,8,63,.36,1.4);
 for(let y of [14,15,16,16.4])box(p,light,0,y,10.3,20.2,.36,3.4);
 ball(p,glass,0,8.68,10,3.6,3.86,1);box(p,glass,0,5.45,10.6,7.18,6.6,.98);
 for(let j=0;j<9;j++)box(p,stone,0,16.5+.31*j,10.3,19.8-2.03*j,.39,3.13);
 for(let [r,h,y,c] of [[8.15,5,18,stone],[8.95,.7,20,light],[8.42,1,20.71,stone],[7.44,5.1,23.55,dark],[8.3,.5,26.04,light],[8.21,.39,26.65,stone]])cone(p,c,0,y,0,r,r,h,40);
 for(let j=0;j<28;j++){let a=j*tau/28;cyl(p,light,7.82*sin(a),23.55,7.82*cos(a),.41,5.3);cyl(p,light,7.94*sin(a),18.43,7.94*cos(a),.28,2.83)}
 dome=group(scene,0,26.7,-cap);
 let pts=[[8.18,0],[7.92,.92],[7.42,1.5],[6.93,4.1],[5.8,6.6],[4.2,8.45],[1.78,9.44],[1.66,10]];
 mesh(dome,new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),48),stone);
 for(let i=0;i<20;i++){let a=tau*i/20;for(let j=1;j<pts.length;j++){let [r,y]=pts[j-1],[q,h]=pts[j],f=group(dome);f.rotation.y=a;let m=cyl(f,light,0,(h+y)*.5,(r+q)*.5,.125,Math.hypot(y-h,r-q));m.rotation.x=Math.atan2(q-r,h-y)}}
 for(let [r,y,h,c] of [[1.83,10,.33,light],[1.23,11.24,2.4,dark],[1.69,12.59,.37,light],[.26,14.92,2.4,dark]])cone(dome,c,0,y,0,r,r,h);
 ball(dome,light,0,12.9,0,1.38,1.21,1.38);ball(dome,dark,0,16.23,0,.44);combine(dome)
}
function makeWorld(){
 makeSky();road();riverView();avenue();intersections();trees();capitol();combine(world);combine(waterPart)
}
