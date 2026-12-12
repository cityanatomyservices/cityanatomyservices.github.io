/* The Cutout / Congress at midnight. Procedural stage, distances compressed for the lens.
   Reference photography (study only, no photographs embedded):
   Rob Greebon, The Austin Skyline and the Iconic Frost Tower
   https://rob-greebon.pixels.com/featured/the-austin-skyline-and-the-iconic-frost-tower-rob-greebon.html
   Visit Austin — Sixth Street, Texas Capitol
   https://www.austintexas.org/francais/entertainment-district-french/sixth-street/
   https://www.austintexas.org/listings/texas-capitol-visitors-center/1980/ */
(function(){
'use strict';
window.city=function(){
 const T=THREE, g=new T.Group(), tau=Math.PI*2;
 g.name='Congress Avenue • Lady Bird Lake';
 let seed=777, r=()=> (seed=seed*16807%2147483647)/2147483647;
 const pick=a=>a[Math.floor(r()*a.length)], C=x=>new T.Color(x);
 const batches=[];
 function paint(w,h,draw,glow=false){
   let map=null;
   if(draw){
    let canvas=document.createElement('canvas'); canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    map=new T.CanvasTexture(canvas); map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping; map.anisotropy=2;
   }
   const m=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,toneMapped:false,...(glow?{blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}:{})});
   m.forceSinglePass=true;
   let b={p:[],c:[],uv:[],i:[],m}; batches.push(b);return b;
 }
 const solid=paint(), white=0xffffff;
 function quad(b,col,a,d,e,f,u=1,v=1){
   let n=b.p.length/3, q=C(col);
   b.p.push(...a,...d,...e,...f);
   b.uv.push(0,0,u,0,u,v,0,v);b.i.push(n,n+1,n+2,n,n+2,n+3);
   for(let k=0;k<4;k++) b.c.push(q.r,q.g,q.b);
 }
 function flat(x,y,z,w,d,c,b=solid,u=1,v=1){w/=2;d/=2;quad(b,c,[x-w,y,z+d],[x+w,y,z+d],[x+w,y,z-d],[x-w,y,z-d],u,v)}
 function face(x,y,z,w,h,c,b=solid,u=1,v=1){w/=2;h/=2;quad(b,c,[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],u,v)}
 function side(x,y,z,d,h,c,b=solid,u=1,v=1){d/=2;h/=2;quad(b,c,[x,y-h,z-d],[x,y-h,z+d],[x,y+h,z+d],[x,y+h,z-d],u,v)}
 function box(x,y,z,w,h,d,c,b=solid,u=1,v=1){
   let cool=C(c).multiplyScalar(.73), top=b===solid?C(c).multiplyScalar(1.2):C(0x2c3250);
   face(x,y,z+d/2,w,h,c,b,u,v);face(x,y,z-d/2,-w,h,c,b,u,v);
   side(x+w/2,y,z,-d,h,cool,b,u,v);side(x-w/2,y,z,d,h,cool,b,u,v);
   flat(x,y+h/2,z,w,d,top);flat(x,y-h/2,z,w,d,b===solid?cool:0x0b182c);
 }
 function cone(x,y,z,a,b,h,c,n=12){
  for(let j=0;j<n;j++){
   let p=tau*j/n,q=tau*(j+1)/n, pt=(u,r,y)=>[x+r*Math.cos(u),y,z+r*Math.sin(u)];
   quad(solid,C(c).multiplyScalar(.78+.25*Math.sin(p+.5)),pt(p,a,y),pt(q,a,y),pt(q,b,y+h),pt(p,b,y+h));
   if(b>0) quad(solid,c,[x,y+h,z],pt(p,b,y+h),pt(q,b,y+h),[x,y+h,z]);
  }
 }
 const halo=paint(96,96,(ctx,w,h)=>{
  let grad=ctx.createRadialGradient(48,48,0,48,48,48);
  [[0,1],[.04,.79],[.1,.46],[.2,.22],[.5,.055],[1,0]].forEach(([p,v])=>grad.addColorStop(p,'rgba(255,255,255,'+v+')'));
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 },true);
 function glow(x,y,z,size,color,axis=0){
  if(axis<=0)face(x,y,z,size,size,color,halo);
  if(axis>=0)side(x,y,z,size,size,color,halo);
 }
 function neon(ctx,txt,x,y,font,color,max){
   ctx.save();ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.shadowColor=color;ctx.fillStyle=color;ctx.shadowBlur=30;
   ctx.fillText(txt,x,y,max);ctx.fillText(txt,x,y,max);ctx.shadowBlur=10;ctx.fillStyle='#fffce0';
   ctx.fillText(txt,x,y,max);ctx.restore();
 }
 // Different vintages of glass curtain wall
 let glass=[['#10243c','#7bdfff','#fbde94'],['#17172d','#ffe29c','#f0886c'],['#123057','#76a9e4','#a3edfb'],['#1d1731','#ffaf72','#eb507b']].map(([base,s1,s2],id)=>paint(384,768,(ctx,w,h)=>{
   let grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,base);grad.addColorStop(.62,'#0a0c21');grad.addColorStop(.92,base);grad.addColorStop(1,'#071024');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
   for(let j=0;j<24;j++){
    let lit=r()*.44, span=0;
    for(let i=0;i<16;i++){
     let x=i*24,y=j*32;
     if(span<=0&&r()<lit)span=Math.ceil(r()*3);
     ctx.fillStyle=span>0?pick([s1,s1,s2,'#fff4cf']):base;ctx.globalAlpha=span>0?.3+r()*.68:.14+r()*.9;
     ctx.fillRect(x+1,y+3,22,22);ctx.globalAlpha=1;
     if(span>0){ctx.fillStyle='#fff6dd';ctx.fillRect(x+2,y+3,20,2);
      ctx.fillStyle='#0c0f2666';ctx.fillRect(x+1,y+13+r()*8,22,5);if(r()<.35)ctx.fillRect(x+7,y+12,6,12)}
     ctx.fillStyle='#111831bb';ctx.fillRect(x+11,y+3,1,22);
     if(id===0||id===2){ctx.fillStyle='#5ca5ce75';ctx.fillRect(x,y,1.5,32)}
     span--;
    }
    ctx.fillStyle='#4d659988';ctx.fillRect(0,j*32,w,1.7)
   }
 }));
 function tower(x,z,w,h,d,k,base=0,rim=true){
  const c=[0x59dbff,0xffad5d,0x9aabff,0xfe6ca7][k];
  let b=glass[k],start=b.uv.length;
  box(x,base+h/2,z,w,h,d,C(white).multiplyScalar(.55+r()*.56),glass[k],w/18,h/34);
  const ux=Math.floor(16*r())/16,uy=Math.floor(24*r())/24;
  for(let j=start;j<b.uv.length;j+=2){b.uv[j]+=ux;b.uv[j+1]+=uy}
  if(rim){
   box(x,base+h+.11,z,w+.18,.22,d+.18,c);
   flat(x,base+h+.23,z,w-.18,d-.18,0x1d2a44);
   box(x,base+h+.72,z,w*.75,1,d*.7,0x11192f);
   box(x+w*.15,base+h+1.55,z,w*.28,.75,d*.4,0x233456);
   for(let i of [-1,1]){box(x+w*.36*i,base+h+1.5,z,.12,.57,.12,0xf83649);glow(x+w*.36*i,base+h+1.75,z,1.8,0xef1835,-1)}
   for(let i=0;i<2;i++)box(x+(i-.5)*w,base+h/2,z+d*.5,.105,h,.105,C(c).multiplyScalar(.7));
  }
 }
 for(let i=0;i<2;i++) for(let j=0;j<19;j++){
   let x=(j-9)*17+(r()-.5)*5;
   if(Math.abs(x)>20)tower(x,-141-i*30+r()*12,9+r()*9,12+r()*39,17,Math.floor(r()*4));
 }
 for(let s of [-1,1])for(let row=0;row<5;row++)for(let j=0;j<7;j++){
   let x=s*(23+row*22),z=51-23*j;
   if(row===0&&j<4||s===-1&&row===1&&j<2||s===1&&row===1&&j===1)continue;
   tower(x,z,12+r()*8,12+r()*(row===0?19:j===0?24:47),14+r()*7,Math.floor(r()*4))
 }
 tower(-22,53,16,21,13,0);tower(-24,31,17,43,16,1);tower(-26,9,16,27,17,0);
 tower(-23,-14,16,39,16,0);tower(26,-15,16,28,17,1);tower(24,53,14,17,15,3);
 // Offset stacked volumes of the Independent and 360 Condominiums
 for(let j=0;j<6;j++)tower(-46+[0,-1.9,1.1,-1.2,.5,2.8][j],34+(j%2)*2,14,12,14,2,j*12,false);
 for(let y=1;y<72;y+=1.55)box(-46+[0,-1.9,1.1,-1.2,.5,2.8][Math.floor(y/12)],y,34+(Math.floor(y/12)%2)*2,14.1,.12,14.1,0x8296be);
 tower(-45,55,16,12,16,0);
 tower(-76,-2,14,62,17,0);tower(-76,-2,10,6,11,2,62);cone(-76,68,-2,3.5,.35,10,0x8cc5ff,4);cone(-76,78,-2,.16,.08,7,0xe2d3af,6);
 // Frost Bank Tower — chamfered blue curtain wall & overlapping silver glass crown blades
 (()=>{
  const x=24,z=20;
  for(let j=0;j<8;j++){
   let p=(j+.5)*tau/8,q=p+tau/8,pt=(a,w,y)=>[x+Math.sin(a)*w,y,z+Math.cos(a)*w];
   quad(glass[0],white,pt(p,10,0),pt(q,10,0),pt(q,10,48),pt(p,10,48),.62,1.8);
   for(let y of [10,21,32,43,47.8])quad(solid,0x5da8ca,pt(p,10.05,y),pt(q,10.05,y),pt(q,10.05,y+.2),pt(p,10.05,y+.2));
   let v=pt(p,10,24);box(...v,.13,48,.13,0x5c9cc5);
   for(let k=0;k<3;k++){
    let w=9.4-k*1.68,hi=58+(j%2)*1.7+k*3.2,lo=51+k*3.2;
    let a=pt(p,w,47),b=pt(q,w,47),c=pt(q,w*.93,lo),d=pt(p,w*.93,hi);
    quad(solid,[0x4480b6,0x80b9da,0xcdedff][k],a,b,c,d);
    const t=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
    for(let m=0;m<9;m++){
     let u=m/9;quad(solid,m===0?0xf6ffff:0xabddfe,t(a,b,u),t(a,b,u+.018),t(d,c,u+.018),t(d,c,u));
    }
    quad(solid,0xecfeff,c,d,t(d,a,.035),t(c,b,.035));
    if(k===2){box(d[0],hi+.15,d[2],.18,.34,.18,0xff6756);glow(...d,1.8,0xff6756,-1)}
   }
  }
  glow(24,55,30.5,28,0x193a6b,-1);
 })();
 // Pink granite Capitol, columned drum and lantern
 (()=>{
  const z=-104,warm=0xe9a578,lit=0xffe0aa;
  box(0,5,z,54,10,16,warm);box(0,10.2,z,56,.48,17,lit);
  for(let s of [-1,1])box(s*17,5.8,z,8,11.5,18,warm);
  for(let i=-12;i<=12;i++)for(let y of [2,5.1,8.2])face(i*2.11,y,-94.9,1,1.77,0x663735);
  box(0,6,z,15,12,20,0x8b543f);
  for(let i=-3;i<3;i++){
   for(let y of [2.68,6,9.22])face(i*2+1,y,-93.99,1.27,2.39,0x582d2a);
  }
  for(let i=-3;i<=3;i++){
   cone(i*2,1,-93.3,.45,.35,10,lit);
   cone(i*2,10.56,-93.3,.35,.67,.45,warm);cone(i*2,1,-93.3,.61,.57,.45,warm);
  }
  for(let j=0;j<7;j++)box(0,.15*j,-92+.4*(7-j),14,.15,.92,0xdea074);
  box(0,11.5,-94,15,1,5,lit);
  quad(solid,warm,[-7.5,12,-91.8],[7.5,12,-91.8],[0,15,-91.8],[0,15,-91.8]);
  for(let [y,a,b,h,c] of [[11,6.5,6,2,warm],[13,6.3,6.3,.5,lit],[13.5,5,5,5,0x864333],[18.5,6.1,6,.8,lit],[19.3,5.5,5.5,1,warm],[20.3,5.8,5.8,.5,lit]])cone(0,y,z,a,b,h,c,28);
  for(let i=0;i<20;i++)cone(5.48*Math.cos(i*tau/20),13.5,z+5.48*Math.sin(i*tau/20),.32,.29,5,lit,7);
  let dome=a=>[5.36*Math.cos(a),20.8+7.2*Math.sin(a)];
  for(let j=0;j<12;j++){
   let [a,y]=dome(j*.112),[b,h]=dome((j+1)*.112);
   cone(0,y,z,a,b,h-y,0xe6a373,28);
   for(let i=0;i<18;i++){
    let pt=(r,y,u)=>[r*Math.cos(u),y,z+r*Math.sin(u)],p=i*tau/18;
    quad(solid,lit,pt(a+.09,y,p-.015),pt(a+.09,y,p+.015),pt(b+.09,h,p+.015),pt(b+.09,h,p-.015));
   }
  }
  cone(0,27.7,z,1.5,1.25,1.64,warm);cone(0,29.34,z,1.5,.09,1.8,lit);cone(0,31,z,.26,.09,1.1,lit);
  for(let j=0;j<2;j++)for(let s of [-1,1]){
    let y=12-.35*j;
    quad(solid,lit,[0,y+3,-91.7],[s*7.74,y,-91.7],[s*7.74,y-.1,-91.7],[0,y+2.9,-91.7]);
  }
  box(0,11.88,-91.67,15.6,.21,.15,0xffe1a5);
  cone(0,12.1,-91.67,.61,.38,.87,0xd6905a,8);
  glow(0,23,-96,36,0x361607,-1);
  for(let s of [-1,1])for(let k=0;k<4;k++){
    let x=s*(5+k*2),y=3.7+r()*2.6;
    cone(x,0,-87,1.8,2.6,y*.68,0x0e2430,10);
    cone(x,y*.68,-87,2.6,.2,y*.32,0x143844,10);
  }
 })();

 // Sixth Street: painted tile façades. Individual brick coursing, period arched windows,
 // brass door muntins, pendants and bar shelves behind glass, neon tubing.
 const clubs=[
  ['JAZZ','THE BLUE NOTE','#53eaff','#594053','#8d6657'],
  ['LIVE','NIGHT BEAT','#ff3989','#80403b','#a47b66'],
  ['BAR','VELVET ROSE','#f68b32','#473548','#b8876f'],
  ['ATX','CONGRESS','#8d72ff','#4d4861','#968c92'],
  ['CLUB','AFTER HOURS','#39ffc5','#60333e','#b57a66'],
  ['MUSIC','THE LUCKY SIX','#ff4944','#9a6654','#ad8969']];
 function wash(ctx,x,y,w,h,col,a){
   ctx.save();ctx.translate(x,y);ctx.scale(w,h);let p=ctx.createRadialGradient(0,0,0,0,0,1);p.addColorStop(0,col);p.addColorStop(1,col+'00');ctx.globalAlpha=a;ctx.fillStyle=p;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 function path(ctx,x,y,w,h){
  ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(x,y+w/2);ctx.arc(x+w/2,y+w/2,w/2,Math.PI,tau);ctx.lineTo(x+w,y+h);ctx.closePath();
 }
 const fronts=clubs.map(([small,label,color,base,trim],index)=>paint(768,640,(c,w,h)=>{
   c.fillStyle=trim;c.fillRect(0,0,w,h);
   for(let j=0;j<80;j++)for(let i=0;i<35;i++){
    let x=i*23-j%2*11.5,y=j*8;
    c.fillStyle=base;c.fillRect(x,y,22,7.3);c.fillStyle=r()<.6?'#110e21':'#ffa981';c.globalAlpha=.03+.19*r();c.fillRect(x,y,22,7.3);c.globalAlpha=1;
   }
   let shade=c.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#130d36c0');shade.addColorStop(.48,'#2c1b3a66');shade.addColorStop(1,'#0f092cdc');c.fillStyle=shade;c.fillRect(0,0,w,h);
   for(let i=0;i<5;i++){
    let x=74+134*i,y=69,s=86;
    path(c,x-8,y-8,s+16,185);c.fillStyle=trim;c.fill();
    path(c,x,y,s,172);c.save();c.clip();c.fillStyle='#0d1528';c.fillRect(x,y,s,180);
    if(r()<.75){let q=c.createLinearGradient(0,y,0,y+180);q.addColorStop(0,'#441939');q.addColorStop(.62,r()<.79?'#ffc97c':'#c64c55');q.addColorStop(1,'#753435');c.fillStyle=q;c.fillRect(x+4,y+10,s-8,152)}
    c.fillStyle='#27172b';for(let k=1;k<3;k++)c.fillRect(x+s*k/3-2,y,4,180);for(let k=1;k<4;k++)c.fillRect(x,y+41*k,s,5);
    c.restore();c.fillStyle=trim;c.fillRect(x-13,y+172,s+26,11);c.fillStyle='#311830';c.fillRect(x-14,y+183,s+28,7);
   }
   for(let x of [0,738]){c.fillStyle='#23142f99';c.fillRect(x,0,34,h);c.fillStyle=trim;c.fillRect(x+4,0,18,h)}
   for(let j=0;j<3;j++){
    let x=55+j*226,y=376,s=204;
    c.save();path(c,x-5,y-5,s+10,265);c.fillStyle=trim;c.fill();path(c,x,y,s,264);c.clip();c.fillStyle='#18152c';c.fillRect(x,y,s,264);
    let q=c.createLinearGradient(0,y,0,640);q.addColorStop(0,'#521a29');q.addColorStop(.35,'#e16b36');q.addColorStop(.7,'#642b41');q.addColorStop(1,'#1e152a');c.fillStyle=q;c.fillRect(x+8,y+12,s-16,248);
    for(let z of [494,529,567]){c.fillStyle='#402031';c.fillRect(x,z,s,6);for(let k=0;k<16;k++){let m=x+9+k*12,u=7+r()*11;c.fillStyle=pick(['#78243a','#292035','#293e37','#de9939','#441430']);c.fillRect(m,z-u,8,u);c.fillRect(m+2,z-u-6,4,8);c.fillStyle='#fff89f';c.fillRect(m,z-u+4,7,4)}}
    c.fillStyle='#1f142c';for(let k=0;k<=4;k++)c.fillRect(x+s*k/4-3,y,6,264);
    for(let z of [473,582])c.fillRect(x,z,s,8);
    c.fillStyle='#ffc66e';c.fillRect(x+74,528,5,29);c.fillRect(x+125,528,5,29);
    for(let k=1;k<4;k++){
      c.fillStyle='#221225';c.fillRect(x+k*48-19,y,2,73);wash(c,x+k*48-18,y+73,40,40,'#ffad5b',.95);c.fillStyle='#fffed0';c.beginPath();c.arc(x+k*48-18,y+73,5.2,0,tau);c.fill();
    }
    c.restore();
   }
   c.fillStyle='#1f1022';c.fillRect(28,285,712,86);c.fillStyle=trim;c.fillRect(24,280,720,5);c.fillRect(24,368,720,6);
   wash(c,384,330,395,210,color,.42);
   neon(c,label,384,331,'bold 52px '+(index%2?'Georgia':'Arial'),color,528);
   for(let i=0;i<27;i++){c.fillStyle='#fff2c7';c.fillRect(43+i*26,292,4,4);c.fillRect(43+i*26,357,4,4)}
   for(let x of [43,274,498,720])wash(c,x,428,55,148,'#ff9840',.51);
  }));
 const signs=clubs.map(([label,full,color])=>paint(176,560,(c,w,h)=>{
   c.fillStyle='#10101f';c.fillRect(0,0,w,h);wash(c,90,285,160,377,color,.43);
   c.strokeStyle=color;c.lineWidth=5;c.shadowBlur=8;c.shadowColor=color;c.strokeRect(10,10,w-20,h-20);c.strokeStyle='#ffe8c9';c.lineWidth=1.7;c.strokeRect(10,10,w-20,h-20);c.shadowBlur=0;
   for(let i=0;i<label.length;i++)neon(c,label[i],w*.5,52+(i+.5)*456/label.length,'bold '+Math.floor(425/label.length)+'px Impact, Arial Black, sans-serif',color,126);
   for(let i=0;i<4;i++)for(let y of [34,526]){c.fillStyle='#fff3bb';c.beginPath();c.arc(43+i*30,y,6,0,tau);c.fill()}
 }));
 let asphalt=clubs.map(([label,full,color])=>paint(384,768,(c,w,h)=>{
  c.fillStyle='#191933';c.fillRect(0,0,w,h);
  c.save();c.globalCompositeOperation='lighter';
  wash(c,335,383,320,330,color,.19);wash(c,375,176,246,141,'#fb9c39',.26);
  for(let j=0;j<26;j++){
   let y=114+r()*530,m=r()<.62?color:'#ffc977',len=60+r()*300;
   wash(c,w-65,y,len,8+r()*35,m,.09);
   for(let i=0;i<47;i++){
     let l=r()*len;c.globalAlpha=(.09+r()*.27)*(1-l/len);c.fillStyle=m;
     c.fillRect(w-40-l-r()*30,y+(r()-.5)*18,1+r()*20,.4+r()*1.7);
   }
  }
  c.restore();
  let p=c.getImageData(0,0,w,h);
  for(let i=0;i<p.data.length;i+=4){let k=(r()-.52)*14;for(let j=0;j<3;j++)p.data[i+j]+=k}
  c.putImageData(p,0,0);
  c.fillStyle='#ffc55a9a';c.fillRect(37,0,6,344);c.fillStyle='#ffedc7a0';c.fillRect(w-25,0,5,h)
 }));
 let pavement=paint(256,768,(c,w,h)=>{
  c.fillStyle='#4e3b4a';c.fillRect(0,0,w,h);
  for(let j=0;j<12;j++)for(let i=0;i<4;i++){c.fillStyle=pick(['#685261','#4b3b50','#574354']);c.fillRect(i*64+1,j*64+1,62,62)}
  for(let y of [140,384,628])wash(c,236,y,274,205,'#f5914c',.49);
  wash(c,25,108,44,65,'#090921',.74);
  for(let y of [300,468])wash(c,179,y,78,81,'#1a091e',.96);
  wash(c,214,637,39,58,'#1a091e',.76);
  for(let i=0;i<35000;i++){c.fillStyle=r()<.5?'#24132733':'#ffb27720';c.fillRect(r()*256,r()*768,1,1)}
 });
 function bulb(x,y,z,size=.12){
  box(x,y,z,size*.78,size,size*.78,0xfff5c2);glow(x,y,z,size*10,0xffb849);
 }
 let banner=paint(128,224,(c,w,h)=>{
  c.fillStyle='#51233c';c.fillRect(0,0,w,h);
  wash(c,64,150,95,164,'#e23b40',.74);
  c.fillStyle='#ffd89e';c.beginPath();
  for(let i=0;i<10;i++){
   let u=i*tau/10,R=i%2?19:46;c.lineTo(64+R*Math.sin(u),78-R*Math.cos(u));
  }
  c.fill();c.textBaseline='middle';c.textAlign='center';c.font='bold 54px Arial';
  c.fillText('ATX',64,162,100);c.fillRect(15,203,98,3);c.fillRect(15,18,98,3)
 });
 function lamp(x,z,base=0){
  const s=Math.sign(x);
  cone(x,base,z,.182,.133,.47,0x25263e,8);cone(x,base+.47,z,.079,.049,3.2,0x252338,8);
  cone(x,base+3.5,z,.095,.165,.15,0x74604c,8);cone(x,base+3.65,z,.165,.225,.48,0xffdf89,8);
  cone(x,base+4.13,z,.32,.075,.185,0x342139,8);cone(x,base+4.315,z,.076,.01,.15,0xcb9d65,8);
  for(let j of [-1,1])for(let k of [-1,1])box(x+j*.133,base+3.91,z+k*.133,.025,.5,.025,0x5c3843);
  glow(x,base+3.87,z,3.4,0xff9b48);
  if(base>0){
   box(x+s*.24,2.81,z,.64,1.15,.047,0x562448);
   for(let j of [-1,1])face(x+s*.24,2.81,z+j*.03,j*.63,1.14,white,banner);
  }
 }
 function patio(s,z){
  for(let j of [-1,1]){
   let x=s*7.04,p=z+j*1.32;
   cone(x,.14,p,.22,.055,.15,0x352236,7);cone(x,.29,p,.053,.053,.75,0x292339,7);cone(x,1.04,p,.49,.49,.075,0x86503c,12);
   for(let k of [-1,1]){
    cone(x,.14,p+k*.7,.15,.048,.52,0x24162b,6);cone(x,.66,p+k*.7,.218,.218,.07,0xad5134,8);
    cone(x+.09*s,1.13,p+.1*k,.04,.07,.15,0xe29972,7)
   }
   bulb(x-.14*s,1.21,p,.13);
  }
 }
 function shrub(x,z){
  cone(x,.14,z,.25,.34,.54,0x894536,9);
  for(let i=0;i<8;i++){
   let u=tau*i/8,dx=Math.cos(u),dz=Math.sin(u),y=1.05+r()*.73;
   quad(solid,pick([0x268369,0x24545d,0x2d9e73]),[x,.53,z],[x+dx*.38-dz*.1,y*.8,z+dz*.38+dx*.1],[x+dx*.49,y,z+dz*.49],[x+dx*.38+dz*.1,y*.8,z+dz*.38-dx*.1])
  }
 }
 function sign(s,z,id){
  let x=6.85*s,y=5.33,w=1.26,h=3.98;
  for(let j of [-1,1])box(s*7.65,y+j*1.5,z,.7,.085,.08,0x382133);
  box(x,y,z,w+.04,h+.04,.24,0x351931);face(x,y,z+.126,w,h,white,signs[id]);face(x,y,z-.126,-w,h,white,signs[id]);
  box(s*6.195,y,z,.047,h-.05,.15,clubs[id][2]);glow(x,y,z+.16,4,C(clubs[id][2]).multiplyScalar(.48),-1);
 }
 function festoon(xa,za,xb,zb,h,drop,n){
  let last;
  for(let i=0;i<=n;i++){
   let f=i/n,x=xa+(xb-xa)*f,z=za+(zb-za)*f,y=h-4*drop*f*(1-f),p=[x,y,z],q=[x,y-.027,z];
   if(i>0){quad(solid,0x16162b,last[0],last[1],q,p);bulb(x,y-.085,z,.096)}
   last=[p,q];
  }
 }
 flat(0,-.25,-37,420,218,0x1d1f36);
 box(0,-.11,-9,9.6,.2,162,0x191933);
 for(let s of [-1,1])for(let j=-6;j<=5;j++){
   let z=j*12,id=(s===1?[0,3,5,2,3,4,1,0,2,3,5,4]:[1,4,0,1,5,0,3,1,4,2,0,3])[j+6],color=clubs[id][2],h=9+(id%3)*1.08;
   flat(s*2.4,0,z,4.8*s,12,white,asphalt[id]);box(s*6.4,.038,z,3.2,.18,12,0x726070);flat(s*6.4,.14,z,3.2*s,12,white,pavement);
   box(s*4.86,.077,z,.146,.126,11.96,0xb59478);
   box(s*11.98,h*.5,z,7.95,h,11.99,0x4d3544);
   side(s*8,.07+h*.5,z,s*12,h-.14,white,fronts[id]);
   if(j===5)face(s*11.98,.07+h*.5,z+6.21,7.97,h-.14,white,fronts[id]);
   flat(s*11.98,h+.01,z,7.6,11.75,0x202039);
   box(s*12,h+.088,z-5.92,8,.19,.2,0x493b4e);
   box(s*15.8,h+.075,z,.23,.16,12,0x493b4e);
   box(s*7.94,h-.05,z,.38,.27,11.995,0x976055);box(s*7.88,h-.27,z,.27,.14,11.995,0x322038);
   box(s*7.91,h*.563,z,.25,.11,11.99,0x835043);
   box(s*12,h+.63,z+2.5,2.9,1.25,2.52,0x424358);
   box(s*12,h+1.28,z+2.5,3,.12,2.6,0x585367);
   for(let k of [-1,1])cone(s*12+k*.74,h+1.34,z+2.5,.57,.57,.09,0x161932,9);
   for(let k=0;k<5;k++)box(s*12,h+1.46,z+2.08+k*.21,2.85,.06,.045,0x525675);
   box(s*11,h+.18,z-1,1,.28,5,0x3f3b55);
   box(s*12,h+.18,z-3.6,3,.28,.9,0x4b495f);
   glow(s*7.9,h*.49,z,7,C(color).multiplyScalar(.47),1);
   for(let k of [-1,1]){box(s*7.82,h*.24,z+k*5.54,.26,h*.48,.33,0x774033);bulb(s*7.61,2.63,z+k*5.57,.28)}
   sign(s,z+s*3.85,id);lamp(s*5.12,z-s*4.1,.14);
   if(Math.abs(j)<5){patio(s,z);shrub(s*5.54,z+s*5.28);shrub(s*7.3,z-s*4.12)}
   festoon(s*6.1,z-6,s*6.1,z+6,4.05,.74,19);
   box(s*6.1,4.02,z+6,3.75,.05,.05,0x16162b);
   if(s<0&&j%2===0&&j!==0)festoon(-8,z,8,z,8.3,1.55,28)
 }

 // Lady Bird Lake. Broken streaks of colored tower lights, travelling ripples
 let water=paint(1536,512,(c,w,h)=>{
  let grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#0b1732');grad.addColorStop(.45,'#112851');grad.addColorStop(1,'#091432');c.fillStyle=grad;c.fillRect(0,0,w,h);
  c.globalCompositeOperation='lighter';
  for(let i=0;i<145;i++){
   let x=r()*w,l=27+Math.pow(r(),2)*475;
   let color=pick(['#c8523a','#cc9134','#de589e','#2579bc','#3d8cae','#3751bf']);
   wash(c,x,0,12+r()*22,l,color,.17);
   for(let j=0;j<240;j++){
    let y=r()*l; c.fillStyle=color;c.globalAlpha=(1-y/l)*(.01+r()*.42);c.fillRect(x+Math.sin(y*.55)*4+r()*16-8,y,r()*(8+y*.03),.45+r()*1.8)
   }
  }
  for(let i=0;i<25000;i++){
   c.fillStyle='#4d88b3';c.globalAlpha=.12*r();c.fillRect(w*r(),h*r(),r()*18,r()*1.6)
  }
 });
 let wave=paint(512,256,(c,w,h)=>{
  c.fillStyle='#000000';c.fillRect(0,0,w,h);
  for(let i=0;i<2800;i++){
   c.fillStyle=pick(['#214087','#ff9144','#76dbec']);c.globalAlpha=.2*r();c.fillRect(r()*w,r()*h,2+r()*14,.8*r())
  }
 },true);
 flat(0,-3,132,470,130,white,water,1,1);flat(0,-2.955,132,470,130,white,wave,6,4);
 box(0,-1.73,69.5,350,3.4,5,0x352d48);
 box(0,-.64,132,10.8,1.26,132,0x293248);
 for(let j=0;j<11;j++){
  let z=72+j*12;
  for(let s of [-1,1]){
   flat(s*2.4,0,z,s*4.8,12,0x998faa,asphalt[s>0?0:2]);
   box(s*5.05,.087,z,.59,.19,12,0x5a525c);
   box(s*5.15,.94,z,.15,.11,12,0xa49579);box(s*5.15,.38,z,.16,.095,12,0x816963);
   for(let i=0;i<15;i++)box(s*5.15,.53,z-6+i*.8,.087,.84,.087,0x645b63);
   box(s*5.36,-.36,z,.11,.16,12,0xf5a95d);
   if(j%2===0)lamp(s*5.1,z-6,.14);
  }
  box(0,-2.1,z,10,2.62,1.14,0x72606a);
 }
 for(let s of [-1,1])for(let i=0;i<42;i++){
  let x=s*(7.5+i*3.5);
  bulb(x,1,71,.25);
  if(i%4===0)lamp(x,70,.02);
  cone(x,0,66,.22,.16,2.5,0x291b2a,7);
  cone(x,1,66,1.35,2.3,1.6,0x12434a,8);cone(x,2.6,66,2.3,r(),1+r()*2,0x1c4854,8);
 }
 // South end of the bridge
 flat(0,-.12,228,345,70,0x17172d);
 for(let s of [-1,1])for(let k=0;k<11;k++){
   let x=s*(13+k*14);
   tower(x,214+r()*28,10+r()*6,4+r()*14,14,Math.floor(r()*4),0,false);
   bulb(x,2.5,204,.4);
   glow(x,2.62,204,6.5,0xf99544,-1);
 }
 for(let b of batches){
   if(!b.p.length)continue;
   let geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));geo.setIndex(b.i);
   let mesh=new T.Mesh(geo,b.m);mesh.renderOrder=b.m.transparent?1:0;
   g.add(mesh);b.p=b.c=b.uv=b.i=null;
 }
 g.tick=t=>{wave.m.map.offset.set(t*.019,t*.027)};
 return g;
};
})();
