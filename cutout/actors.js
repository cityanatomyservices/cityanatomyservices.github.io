// The Cutout | cast, facial animation and two-bone gesture rigs.
// Y up, front +Z, gestures named in screen space.
;(function(T){
const {sin,cos,PI,sqrt,max,min,abs}=Math, V=(...a)=>new T.Vector3(...a), up=V(0,1,0)
const satin=new T.MeshPhongMaterial({vertexColors:true,shininess:26,specular:0x161620})
const shine=new T.MeshPhongMaterial({vertexColors:true,shininess:82,specular:0x55504e})
const self=new T.MeshBasicMaterial({vertexColors:true})
const GOLD=0xffbd4d,WHITE=0xfff8ed,DARK=0x100d20
const cache={}
function node(parent,x=0,y=0,z=0){
 let n=new T.Group();if(parent)parent.add(n);n.position.set(x,y,z);return n
}
// Batch all fixed parts of one bone into vertex-colored buffers.
function batch(parent,fn,mat=satin){
 const vv=[],nn=[],cc=[],ii=[]
 function add(c,g,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  let a=g.attributes.position,b=g.attributes.normal,k=vv.length/3,C=new T.Color(c),v=V(),q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),cv=g.attributes.color
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i); v.set(v.x*sx,v.y*sy,v.z*sz).applyQuaternion(q);vv.push(x+v.x,y+v.y,z+v.z)
   v.fromBufferAttribute(b,i);v.set(v.x/sx,v.y/sy,v.z/sz).normalize().applyQuaternion(q);nn.push(v.x,v.y,v.z)
   if(cv)cc.push(cv.getX(i),cv.getY(i),cv.getZ(i));else cc.push(C.r,C.g,C.b)
  }
  if(g.index)for(let i of g.index.array)ii.push(i+k);else for(let i=0;i<a.count;i++)ii.push(k+i)
 }
 const ball=(c,x,y,z,w,h,d,rz=0,ry=0,rx=0,n=12)=>add(c,cache[n]??=new T.SphereGeometry(1,n,n*2/3|0),x,y,z,w,h,d,rx,ry,rz)
 const box=(c,x,y,z,w,h,d,rz=0,ry=0,rx=0)=>add(c,cache.box??=new T.BoxGeometry(),x,y,z,w,h,d,rx,ry,rz)
 const ring=(c,x,y,z,w,h,r,rx=0,ry=0,rz=0)=>add(c,new T.TorusGeometry(w,r,5,28),x,y,z,1,h/w,1,rx,ry,rz)
 const line=(c,r,...pts)=>add(c,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),max(5,pts.length*2),r,6))
 const lathe=(c,rows,n=16,shade)=>{
  let p=[],idx=[],colors=[]
  for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
   const [y,w,d=w,z=0]=rows[j],a=2*PI*i/n,x=w*sin(a),Z=z+d*cos(a),k=j*n+i,q=j*n+(i+1)%n
   p.push(x,y,Z)
   if(shade)colors.push(...shade(x,y,Z,a).toArray())
   if(j)idx.push(k-n,q-n,k,k,q-n,q)
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals()
  if(shade)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  add(c,g)
 }
 fn({add,ball,box,line,ring,lathe})
 let g=new T.BufferGeometry()
 for(let [k,p] of Object.entries({position:vv,normal:nn,color:cc}))g.setAttribute(k,new T.Float32BufferAttribute(p,3))
 g.setIndex(ii)
 let m=new T.Mesh(g,mat);m.castShadow=true;parent.add(m);return m
}
const cast=[
 // skin, hair, accent, eyes, top, trousers
 [0xefac80,0x321b20,0x623020,0x307666,0xa61528,0x222338],
 [0xd58b66,0x231222,0x492032,0x814129,0xf2233b,0xb9142d],
 [0x995238,0x181323,0x372136,0x6f432f,0x137ddd,0x222742],
 [0xffc99e,0xd98238,0xffc667,0x338aa2,0x1856ce,0x142545],
 [0xf7b381,0x993b1e,0xe2752b,0x508766,0x0aac68,0x1f333e],
 [0x80402c,0x171223,0x322037,0x884b25,0x00ce8a,0x046749],
 [0xb8693e,0x16111e,0x231d30,0x96541c,0x191727,0x131221]
]
function makeHead(body,id){
 const [skin,hair,streak,iris]=cast[id],woman=id%2,driver=id===6,head=node(body,0,.72,.012)
 let tone=new T.Color(skin),dark=tone.clone().lerp(new T.Color(0x7f151f),.42),lips=woman?0xb52342:dark
 let fw=[1.01,.95,1.02,.94,1.04,.98,1][id]
 let profile=[[-.239,.005,.004,.052],[-.228,.068,.078,.051],[-.206,.11,.12,.038],[-.17,.149,.148,.026],[-.14,.169,.163,.021],[-.11,.185,.175,.018],[-.08,.196,.181,.014],[-.05,.202,.183,.011],[-.02,.205,.187,.005],[.02,.207,.19,0],[.065,.211,.194,-.002],[.118,.207,.191,-.006],[.169,.187,.177,-.012],[.217,.144,.15,-.014],[.251,.087,.087,-.012],[.267,.001,.001,0]]
 if(!woman)for(let j=1;j<=5;j++)profile[j][1]*=[1,1.08,1.08,1.06,1.045,1.02][j]
 head.scale.x=fw
 function surface(x,y){
  let j=1;while(j<profile.length-1&&profile[j][0]<y)j++
  let a=profile[j-1],b=profile[j],r=min(1,max(0,(y-a[0])/(b[0]-a[0]))),v=k=>a[k]*(1-r)+b[k]*r
  return v(3)+v(2)*sqrt(max(0,1-(x/v(1))**2))
 }
 batch(head,({lathe,ball,line,ring,box})=>{
  let blush=new T.Color(0xd93d38),beard=new T.Color(hair)
  lathe(skin,profile,40,(x,y,z,a)=>{
   let c=tone.clone(),d=Math.exp(-(((abs(x)-.134)/.05)**2+((y+.062)/.04)**2))
   if(z>.08)c.lerp(blush,d*(woman?.42:.29))
   if(id===0||id===4||driver){
    let bound=driver?-.188+.013*cos(x*23):-.176+1.82*x*x+23*x**4
    let mix=max(0,min(1,(bound-y)*43))
    c.lerp(beard,mix*(driver?.98:id===4?.68:.91))
   }
   return c
  })
  for(let s of [-1,1]){
   ball(skin,s*.204,-.031,-.001,.043,.064,.041,-s*.21)
   ball(dark,s*.213,-.029,.024,.026,.046,.021,-s*.21)
   ball(skin,s*.205,-.04,.033,.014,.025,.016,-s*.21)
   if(woman){
    ball(GOLD,s*.218,-.073,.032,.014,.015,.014)
    ring(GOLD,s*.22,-.116,.03,id===3?.018:.029,.04,.005,0,s*.3)
   }
   if(id===3||id===4)for(let j=0;j<6;j++){
    let x=s*(.079+.012*j),y=-.062+.011*cos(8*j)
    ball(0xaf593a,x,y,surface(x,y)+.0003,.003,.003,.003,0,0,0,7)
   }
  }
  ball(skin,0,-.026,.184,woman?.021:.025,.055,.026,0,0,-.30)
  ball(dark,0,-.058,.206,woman?.025:.034,.021,.025)
  ball(skin,0,-.052,.208,woman?.028:.035,woman?.025:.031,woman?.031:.039,0,0,0,18)
  if(driver||id===0)for(let s of [-1,1]){
   ball(hair,.033*s,-.091,.189,.038,driver?.014:.008,.01,-.28*s,.14*s)
   if(driver)line(hair,.008,[.04*s,-.092,.19],[.072*s,-.106,.18],[.094*s,-.099,.172])
  }
  if(driver)ball(hair,0,-.187,.17,.03,.011,.007)
 })
 batch(head,({ball,line,ring,lathe})=>{
  // Hair crown and tapered temples
  ball(hair,0,.118,-.051,.222,.168,.194,0,0,0,20)
  ball(hair,0,.039,-.102,.209,.208,.148,0,0,0,18)
  for(let s of [-1,1])ball(hair,s*.188,.074,.038,.035,.114,.069,s*.06)
  if(id===2||id===5){
   for(let i=0;i<16;i++){
    let a=i*PI/8,rad=id===5?.047:.061+.01*cos(i*5.7)
    ball(i%5?hair:0x221627,.169*sin(a),.157+.015*sin(4*a),.153*cos(a)-.01,rad,rad*1.19,rad,0,0,0,10)
   }
   if(id===2){
    for(let i=0;i<10;i++)ball(hair,.121*sin(i*1.87),.229+.015*sin(i*2.5),.111*cos(i*1.87),.072,.064,.074,0,0,0,10)
   }else{
    ball(hair,-.023,.258,-.115,.17,.154,.159)
    for(let i=0;i<19;i++)ball(hair,.133*cos(i*1.91)-.023,.264+.08*sin(i*4.2),-.126+.12*sin(i*1.91),.074,.073,.075,0,0,0,9)
    ring(GOLD,0,.213,-.08,.148,.164,.01,1.01)
    ring(GOLD,0,.198,-.067,.157,.163,.004,1.01)
   }
  }else if(woman){
   ball(hair,0,-.05,-.121,.24,.256,.165)
   for(let s of [-1,1]){
    ball(hair,.194*s,-.045,-.037,.07,.245,.123,.12*s)
    for(let i=0;i<3;i++)ball(i===0?streak:hair,s*(.191+i*.022),-.064-i*.007,.047-i*.035,.027,.211,.044,s*(.096+i*.035))
   }
   let s=id===1?1:-1
   ball(hair,.058*s,.195,.104,.183,.086,.103,-.43*s,0,0,18)
   ball(hair,-.135*s,.168,.075,.078,.118,.095,-.52*s,0,0,16)
   for(let j=0;j<3;j++)line(j===1?hair:streak,.004,[-.09*s,.24+j*.008,.15],[-.005*s,.181+j*.022,.206],[.114*s,.134+j*.018,.176],[.19*s,.06,.117],[.204*s,-.026,.09])
   line(streak,.005,[-.09*s,.241,.15],[-.165*s,.16,.168],[-.206*s,.063,.09],[-.216*s,-.046,.071])
  }else if(!driver){
   let s=id===4?-1:1
   for(let j=0;j<5;j++){
    let y=.21+(id===4?.014:0)-.009*j
    ball(hair,(.088-j*.048)*s,y+.012*sin(j),.106-j*.009,.085,.103,.089,-.8*s,0,-.22,14)
   }
   ball(hair,0,.191,.124,.151,.058,.079,.2*s,0,0,15)
   for(let j=0;j<5;j++)line(streak,.0033,[-.132*s,.136+.02*j,.132],[.012*s,.145+.011*j,.198],[.118*s,.181+.017*j,.194-j*.003],[.144*s,.214+.01*j,.143])
  }
 })
 if(driver){
  let hat=node(head);hat.rotation.z=-.065
  batch(hat,({lathe,line,ring,box,ball})=>{
   lathe(0x151526,[[.121,.02,.02],[.13,.222,.211],[.14,.335,.312],[.148,.354,.322],[.16,.351,.32],[.164,.225,.219],[.195,.222,.211],[.295,.196,.185],[.321,.184,.178],[.328,.163,.16],[.304,.105,.101],[.302,.003,.003]],36)
   ring(0x4c4050,0,.151,0,.352,.321,.004,PI/2)
   lathe(0x292332,[[.161,.231,.221],[.211,.219,.212]],32)
   lathe(GOLD,[[.165,.232,.223],[.174,.231,.222],[.207,.222,.216],[.21,.221,.215]],32)
   box(GOLD,.124,.19,.183,.066,.039,.009,0,.6)
   line(DARK,.003,[.097,.204,.209],[.127,.185,.189],[.153,.204,.172])
   ball(GOLD,.128,.185,.193,.007,.007,.007)
  })
 }
 const eyes=[],brows=[],pupils=[]
 for(let s of [-1,1]){
  let eye=node(head,s*.078,0,.169),p=node(eye),b=node(head,s*.084,.079,.183)
  eye.rotation.y=.31*s;b.rotation.y=.31*s
  batch(eye,({ball,line})=>{
   ball(0xfff6ec,0,0,0,.057,.058,.032,0,0,0,18)
   line(woman?0x180f1b:hair,woman?.005:.003,[-.054*s,.012,.01],[-.029*s,.046,.016],[.009*s,.056,.01],[.047*s,.03,.013],[(woman?.069:.056)*s,woman?.028:.006,.009])
  })
  batch(p,({ball})=>{
   ball(0x231523,0,0,.026,.032,.036,.011,0,0,0,18)
   ball(iris,0,0,.028,.028,.032,.011,0,0,0,18)
   ball(0x0d0b19,0,.003,.032,.02,.026,.009,0,0,0,18)
   ball(0xffffff,-.01,.017,.041,.0085,.009,.004)
   ball(0xfafafa,.011,-.011,.04,.0037,.004,.004)
  },shine)
  batch(b,({line,ball})=>{
   let c=id===3?0x965631:hair
   line(c,woman?.007:.011,[-.048*s,-.003,.002],[-.021*s,.006,.005],[.009*s,.01,.001],[.033*s,.007,-.007],[.051*s,-.005,-.015])
   ball(c,-.046*s,-.002,.003,woman?.008:.012,woman?.007:.011,.009)
  })
  eyes.push(eye);brows.push(b);pupils.push(p)
 }
 let glasses=node(head,0,0,.221)
 if(driver||id===2)batch(glasses,({ring,line,ball,box})=>{
  line(GOLD,.006,[-.031,.009,.01],[0,.018,.017],[.031,.009,.01])
  if(driver)box(GOLD,0,.054,.011,.169,.005,.007)
  for(let s of [-1,1]){
   line(driver?GOLD:DARK,.006,[s*.155,.014,-.014],[s*.197,.024,-.039],[s*.219,.016,-.138],[s*.217,.014,-.232])
   ring(driver?GOLD:DARK,.087*s,0,0,.075,driver?.065:.07,.006,0,s*.223)
   if(driver){
    ball(0x090b1b,.087*s,0,0,.075,.065,.015,0,s*.223,0,20)
    line(0x4f637d,.003,[(.087*s)-.039,.015,.022+s*.007],[.087*s-.015,.035,.019+s*.001],[.087*s+.016,.04,.011-s*.003])
   }
  }
 },shine)
 // Bend strips around the jaw. Shapes share vertices at the lip, enamel and tongue.
 const geom=new T.BufferGeometry(),n=24,cs=[],indices=[],verts=new T.Float32BufferAttribute(new Float32Array(n*5*2*3),3)
 for(let k=0;k<5;k++)for(let j=0;j<n;j++){
  let c=new T.Color([lips,WHITE,0x3a0a20,0xda5159,lips][k]);cs.push(...c.toArray(),...c.toArray())
  if(j){let i=2*(k*n+j);indices.push(i-2,i-1,i,i,i-1,i+1)}
 }
 geom.setAttribute('position',verts);geom.setAttribute('color',new T.Float32BufferAttribute(cs,3));geom.setIndex(indices)
 let mouth=new T.Mesh(geom,satin);head.add(mouth)
 function animate(t,o,sw){
  let {head:yaw=0,nod=0,tilt=0,gaze=0,gazeY=0,talk=0,glasses:drop=0,mood='smile'}=o
  const laugh=mood==='laugh',shock=mood==='shock',smirk=mood==='smirk',think=mood==='think',frown=mood==='frown',skeptic=mood==='skeptic'
  head.rotation.set(nod+.022*cos(2.3*sw)+(laugh?-.12+.05*sin(t*29):0),yaw+.022*sin(sw*1.72),tilt+.022*sin(sw*2)+(skeptic?-.115:smirk?.055:0),'YXZ')
  glasses.position.set(0,-.096*drop,.217+.035*drop);glasses.rotation.x=drop*.22
  let blink=max(0,1-abs(((sw*1.17+.3)%3.193)-1.023)/.093)
  for(let j=0;j<2;j++){
   let s=j*2-1,e=eyes[j],p=pupils[j],b=brows[j],raise=shock?.031:laugh?.014:frown?-.011:skeptic?(j?.031:-.015):smirk?(j?.019:-.014):0
   let show=driver?min(1,max(0,drop*8-.72)):1
   e.visible=show>.001
   e.scale.set(1,max(.052,(1-blink)*(shock?1.15:laugh?.79:frown?.75:skeptic?.76:smirk?.83:1))*show,.85+.15*show)
   let x=-s*.008+gaze*.023+.002*sin(sw*3),y=gazeY*.021+.002*cos(sw*2)
   p.position.set(x,y,-(x*x+y*y)*4);p.scale.set(shock?.77:1,shock?.77:1,1)
   b.position.y=.078+raise+.004*sin(sw*4)-.009*blink+(j?.035:-.011)*(o.brow||0)
   b.rotation.z=s*(frown?.39:think?-.21:shock?-.08:skeptic?.17:smirk?.13:.025)-.145*(o.brow||0)
  }
  let w=shock?.041:think?.034:frown?.052:laugh?.093:smirk?.072:skeptic?.055:.078
  let curve=laugh?.043:shock?.001:frown?-.016:think?-.006:smirk?.021:skeptic?.004:.031
  let open=shock?.069:laugh?.062+.014*sin(t*27):smirk?.018:think||skeptic||frown?.006:.035
  open+=talk*.056;w+=talk*(driver?-.009:.015)
  for(let j=0;j<n;j++){
   let u=j/(n-1)*2-1,f=sqrt(max(0,1-u*u)),x=w*u+(think?.014:0),y=-.134+curve*u*u+(smirk?u*.012:0)+(talk?.009*talk:0)-(driver?.009:0)
   let h=open*f*(shock?1:f),lip=(woman?.009:.004)*f
   let top=y+h*.44,bt=y-h*.56
   let levels=[top+lip,top,top-min(.018*f,(shock?.03:think||skeptic||frown?0:.62)*h),bt+(laugh||talk||shock?.24*h:0),bt,bt-lip]
   for(let k=0;k<5;k++)for(let side=0;side<2;side++){
    let Y=levels[k+side]
    verts.setXYZ((k*n+j)*2+side,x,Y,surface(x,Y)+.004+f*.003)
   }
  }
  verts.needsUpdate=true;geom.computeVertexNormals()
 }
 return {head,animate}
}
function clothes(body,id){
 const [skin,hair,streak,iris,top,pants]=cast[id],w=id%2,jacket=id===0||id===3,formal=id===1||id===5,driver=id===6
 const trim=id===3?0x388cfa:id===0?0xeb3243:id===2?0x2faffe:id===4?0x55dda1:id===5?0x40eaa2:id===1?0xff4561:GOLD
 batch(body,({lathe,line,ring,box,ball})=>{
  lathe(skin,[[.39,.095,.07],[.461,.075,.069],[.594,.068,.063]])
  let chest=w?.18:.213
  lathe(pants,[[-.076,.02,.015],[-.057,.142,.115],[.013,.172,.124],[.092,.145,.114]])
  lathe(top,[[.012,.167,.128],[.04,.171,.132],[.149,w?.136:.164,.116],[.23,w?.151:.19,.128],[.3,chest,.147,.009],[.37,chest,.136],[.407,chest*.91,.117],[.451,.10,.089],[.461,.072,.071],[.46,.001,.001]],22)
  if(formal){
   ball(skin,0,.402,.076,.086,.065,.057)
   line(GOLD,.004,[-.077,.46,.044],[-.066,.408,.12],[0,.346,.16],[.066,.408,.12],[.077,.46,.044])
   ball(GOLD,0,.342,.16,.014,.016,.009)
   lathe(GOLD,[[.121,.148,.125],[.14,.142,.121]])
   line(trim,.009,[-.114,.409,.1],[-.061,.367,.141],[.003,.346,.154],[.114,.402,.105])
  }else{
   if(jacket){
    ball(id===3?WHITE:0x16152a,0,.244,.114,.088,.197,.049)
    line(id===3?0x95c8fb:0x3e3450,.006,[-.062,.422,.123],[0,.399,.145],[.062,.422,.123])
   }else{
    line(trim,.003,[0,.037,.134],[0,.167,.125],[0,.29,.157],[0,.39,.134])
    for(let j=0;j<5;j++)ball(driver?GOLD:WHITE,0,.066+j*.071,j===4?.148:j===3?.161:j===2?.135:.13,.008,.008,.005,0,0,0,8)
   }
   for(let s of [-1,1]){
    if(jacket){
     line(trim,.01,[s*.092,.024,.115],[s*.063,.221,.141],[s*.083,.345,.144],[s*.117,.425,.093])
     line(id===3?WHITE:GOLD,.003,[s*.078,.023,.121],[s*.05,.242,.151],[s*.069,.356,.143])
     box(trim,s*.128,.137,.094,.011,.103,.009,-s*.35,s*.54)
    }
    box(jacket?trim:top,s*.069,.406,.124,.075,.109,.027,-s*.61,s*.28,-.29)
    if(!jacket)line(trim,.004,[s*.127,.381,.14],[s*.071,.347,.161],[s*.008,.423,.154])
   }
   if(!jacket){
    line(trim,.004,[.052,.278,.152],[.099,.269,.142],[.144,.277,.119])
    if(driver){box(GOLD,.098,.31,.144,.067,.041,.008,0,.32);line(DARK,.003,[.068,.326,.159],[.101,.305,.15],[.131,.325,.14])}
    if(id===4)for(let s of [-1,1])for(let k=0;k<2;k++)line(k?0xffcf6f:trim,.008,[s*(.111+k*.024),.039,.099],[s*(.117+k*.024),.14,.09],[s*(.115+k*.024),.331,.137],[s*(.136+k*.024),.41,.087])
   }
   lathe(jacket?trim:top,[[.005,.175,.134],[.033,.174,.136]])
  }
 })
}
function limb(parent,id,leg,upper,side){
 let n=node(parent),[skin,hair,streak,iris,top,pants]=cast[id],woman=id%2,long=id===0||id===3,formal=id===1||id===5
 let r=leg?(upper?.08:.065):((woman?.051:.062)*(upper?1:.85)),c=leg?pants:(formal||(!long&&!upper)?skin:top)
 batch(n,({lathe,ball})=>{
  if(!leg&&!upper&&!long)r*=.95
  if(leg&&upper&&woman)r=.084
  let end=!leg&&!upper?.326:.35
  lathe(c,[[-r*.7,.007],[-r*.45,r*.81],[0,r],[.069,r],[.198,r*.92],[.309,r*.8],[end,r*.77],[end+r*.48,r*.62],[end+r*.73,.005]],12)
  if(!leg&&upper&&!long&&!formal){
   lathe(skin,[[.19,r*.94],[.262,r*.9],[.35,r*.81],[.35+r*.5,r*.63],[.35+r*.81,.004]])
   lathe(top,[[.166,r],[.222,r]])
   lathe(id===6?GOLD:WHITE,[[.198,r*1.01],[.207,r*1.01]])
  }
  if(!leg&&!upper){
   if(side===-1){
    lathe(id===3||id===1||id===5?GOLD:DARK,[[.261,r*.89],[.266,r*.98],[.302,r*.98],[.306,r*.88]])
    ball(GOLD,0,.282,r,.023,.022,.008)
    ball(0x181c3b,0,.282,r+.008,.017,.017,.005)
   }else if(long)lathe(id===0?0xe92447:0x196fe2,[[.273,r*.93],[.325,r*.91]])
  }
 })
 return n
}
function bone(n,a,b){
 n.position.copy(a);let dir=b.clone().sub(a);n.scale.y=dir.length()/.35
 n.quaternion.setFromUnitVectors(up,dir.normalize())
}
function ik(upper,lower,a,b,hint,len){
 let dir=b.clone().sub(a),half=dir.length()*.5;dir.normalize()
 hint.addScaledVector(dir,-hint.dot(dir)).normalize()
 let m=a.clone().lerp(b,.5).addScaledVector(hint,sqrt(max(.00015,len*len-half*half)))
 bone(upper,a,m);bone(lower,m,b)
}
function accessory(n,kind,s,id){
 let p=node(n),team=cast[id][4]
 if(kind==='phone'){
  batch(p,({box,ball,line,ring})=>{
   box(0x28243f,-s*.04,.065,.017,.113,.208,.024)
   box(team,-s*.04,.065,.03,.103,.2,.005)
   box(0x090d20,-s*.04,.065,.034,.097,.194,.005)
   for(let i=0;i<2;i++){ball(0x576880,-s*.072,.143-i*.025,.039,.011,.011,.004);ball(DARK,-s*.072,.143-i*.025,.042,.008,.008,.002)}
   box(GOLD,-s*.04,.066,.037,.045,.028,.003)
   line(DARK,.002,[-s*.04-.021,.078,.04],[-s*.04,.064,.04],[-s*.04+.021,.078,.04])
   box(0xa4fff3,-s*.04,.065,.004,.098,.196,.003)
  },shine)
  batch(p,({box})=>box(0x30cbe1,-s*.04,.065,.001,.095,.19,.003),self)
 }else if(kind==='card'||kind==='envelope'||kind==='setlist'){
  let env=kind==='envelope',paper=kind==='setlist'
  batch(p,({box,line,ball})=>{
   if(paper){
    box(0xffefca,-s*.064,.089,.022,.168,.226,.007)
    for(let j=0;j<6;j++)line(DARK,.003,[-s*.064-.065,.128-j*.02,.028],[-s*.064+.056*cos(j*.27),.128-j*.02,.028])
    box(DARK,-s*.064,.166,.028,.13,.015,.005)
   }else if(env){
    box(0x16111e,-s*.114,.044,.039,.262,.164,.011)
    line(GOLD,.003,[-s*.114-.126,.118,.046],[-s*.114,.041,.047],[-s*.114+.126,.118,.046])
    ball(GOLD,-s*.114,.041,.052,.028,.028,.009)
   }else{
    box(0xd49939,-s*.058,.046,.034,.153,.093,.005)
    box(DARK,-s*.058,.068,.038,.153,.016,.002)
    box(WHITE,-s*.058,.028,.038,.102,.008,.002)
   }
  },shine)
 }else if(kind==='glass'||kind==='empty'){p.scale.setScalar(1.24)
  batch(p,({lathe,ring,ball,line})=>{
   lathe(0x99c5d4,[[-.057,.04],[-.048,.039],[-.04,.007],[.075,.006],[.089,.02],[.096,.025]])
   if(kind==='empty'){for(let h of [-1,1])line(0xd1ebff,.004,[h*.011,.085,0],[h*.068,.15,0])}else lathe([0xfd6c41,0xffc943,0x1ae3bb][id%3],[[.084,.012],[.149,.066],[.15,.001]])
   ring(WHITE,0,.151,0,.069,.069,.006,PI/2)
   if(kind!=='empty'){
    line(0x302035,.003,[.023,.128,0],[.079,.206,0])
    ball(0xb7e03a,.063,.174,0,.022,.022,.016)
   }
  },shine)
 }
 return p
}
function appendages(root,id,s){
 let w=id%2,skin=cast[id][0],thigh=limb(root,id,1,1,s),shin=limb(root,id,1,0,s),upper=limb(root,id,0,1,s),lower=limb(root,id,0,0,s),shoe=node(root),hand=node(root),finger=node(hand),props={}
 batch(shoe,({ball,box,line})=>{
  let c=id===0||id===2||id===4?0x392433:id===6?0x101022:cast[id][4]
  ball(id===6?0xa96c24:WHITE,0,-.064,.039,.067,.023,.126)
  ball(c,0,-.043,.042,.066,.039,.123)
  ball(c,0,-.019,-.005,.061,.067,.065)
  for(let i=0;i<3;i++)box(id===6||w?GOLD:WHITE,0,-.003-i*.001,.048+i*.016,.069,.006,.008)
 })
 let fist=batch(hand,({ball})=>{
  ball(skin,0,.002,0,.044,.061,.038)
  ball(skin,-s*.028,.017,.019,.021,.041,.023,-s*1.05)
  for(let i=0;i<3;i++)ball(skin,-s*.012,-.027+i*.021,.034,.038,.013,.017)
 })
 let palm=batch(hand,({ball})=>{
  ball(skin,0,.024,0,.046,.064,.026)
  ball(skin,-s*.049,.039,0,.016,.049,.019,.72*s)
  for(let j=0;j<4;j++)ball(skin,s*(j-1.5)*.027,.092-(j===3?.012:0),0,.012,.047+sin(j)*.005,.013,s*(1.5-j)*.116)
 })
 batch(finger,({ball})=>ball(skin,0,.04,0,.015,.052,.015),satin)
 finger.position.set(-s*.011,.036,.01)
 function pose(t,o,hip,body,walk,sit,spin){
  let cycling=spin!=null,step=t*8.6+(s>0?PI:0),stride=walk*sin(step),lift=walk*max(0,cos(step)),sole=V(s*.103,.087+.085*lift,.26*stride)
  sole.lerp(V(s*.118,.377,.393),sit)
  if(cycling)sole.set(s*.153,.14+.18*s*cos(spin)+.101,.19+.18*s*sin(spin))
  ik(thigh,shin,hip.clone().add(V(s*.094,0,0)),sole,V(.059*s,0,1),.396)
  shoe.position.copy(sole);shoe.rotation.set(-lift*.32+(cycling?.09*s*cos(spin):0),s*.06,0)
  let start=V(s*(w?.177:.204),.347,0).applyQuaternion(body.quaternion).add(body.position)
  let kind=o[s<0?'left':'right']||(cycling?'steer':'idle')
  let [x,y,z,rz=0,rx=0,ry=0]=({
    idle:sit?[.194,.942,.33]:[w?.225:.259,start.y-.615+walk*.046,-stride*.25+.068,-s*.15],
    steer:[.3,.96,.57],phone:[.121,1.22+.012*cos(3*t),.391,.075*s,-.3,-s*.24],
    point:[.165,1.286,.565,-s*.43,1.21],pointIn:[-.276,1.357,.267,s*1.27,.25],pointOut:[.635,1.378,.189,-s*1.17,.15],
    pointUp:[.343,1.619,.18,-s*.18,.22],cheer:[.32+.043*cos(8*t),1.787+.084*sin(15*t),.132,-s*.21],
    wave:[.427+.065*sin(18*t),1.613+.031*sin(8*t),.228,-s*.49*sin(18*t)],
    face:[.19,1.57-.086*(o.glasses||0),.223,.6*s],reach:[.2,1.172,.619,.36*s,1.24],
    glass:[.266,1.306+.08*sin(4*t),.394],empty:[.255,1.3+.052*sin(5*t),.374],card:[.04,1.214,.412],
    hip:[.154,1.015,.103],envelope:[.12,1.17,.37,0,-.17],setlist:[.12,1.177,.375,0,-.24],
    chin:[.03,1.385,.217,.24*s],clap:[.037+.109*abs(sin(11*t)),1.378,.367]
  })[kind]||[.226,1.01,.031]
  let target=Array.isArray(kind)?V(...kind):V(s*x,y,z)
  if(kind==='face'||kind==='chin'){
   let h=root.head
   target.set(s*(kind==='face'?.174:.03),kind==='face'?-.027-.093*(o.glasses||0):-.224,kind==='face'?.237:.211)
   target.multiply(h.scale).applyQuaternion(h.quaternion).add(h.position).applyQuaternion(body.quaternion).add(body.position)
   ry=h.rotation.y
  }
  let dest=o[s<0?'leftPos':'rightPos'];if(dest)target.set(...dest)
  let hint=kind==='hip'?V(s,-.5,-.5):kind==='idle'?V(s*.17,-.65,-1):V(s*.57,-1,-.42)
  ik(upper,lower,start,target,hint,.309)
  hand.position.copy(target);hand.rotation.set(rx,ry,rz,'ZXY')
  palm.visible=kind==='wave'||kind==='clap'
  fist.visible=!palm.visible
  if(kind==='clap')hand.rotation.y=-s*1.4
  finger.visible=typeof kind==='string'&&(kind.startsWith('point')||kind==='face'||kind==='chin')
  if(['phone','glass','empty','card','envelope','setlist'].includes(kind)&&!props[kind])props[kind]=accessory(hand,kind,s,id)
  for(let key in props)props[key].visible=kind===key
 }
 return {pose,hand}
}
T && (window.actor=function(id){
 let root=node(),body=node(root),face=makeHead(body,id),a=appendages(root,id,-1),b=appendages(root,id,1)
 clothes(body,id);root.head=face.head;root.left=a.hand;root.right=b.hand;root.body=body
 root.name=['Black Fox / 1','Black Fox / 2','Night Owl / 1','Night Owl / 2','Sidewinder / 1','Sidewinder / 2','The Cutout'][id]
 root.pose=(t,o={})=>{
  let sw=t+.417*id,walk=+o.walk||0,cycling=o.cycle!=null,sit=cycling?1:+o.sit||0
  let lean=o.lean??(cycling?.28:0),roll=o.roll??0
  let hip=V(walk*.023*sin(t*8.6),.88-.027*walk*abs(cos(t*8.6))+.004*sin(sw*3),0)
  body.position.copy(hip)
  body.rotation.set(lean+.009*cos(sw*3)+(o.mood==='laugh'?.052*sin(sw*18):0),.09*walk*sin(t*8.6),roll-.015*sin(sw*2)+(cycling?.023*sin(o.cycle):0))
  face.animate(t,{...o,nod:(o.nod||0)-.74*lean},sw)
  a.pose(t,o,hip,body,walk,sit,o.cycle);b.pose(t,o,hip,body,walk,sit,o.cycle)
  return root
 }
 return root.pose(0)
})
})(window.THREE)
