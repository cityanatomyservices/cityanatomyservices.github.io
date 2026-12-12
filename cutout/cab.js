/* THE CUTOUT  •  Blackbird / three-wheel taxi
 * Y up, travel along +Z. All dimensions are metres. Turning elements share
 * one physical distance parameter, independent of the editing timeline.
 */
(() => {
  const T = THREE, PI = Math.PI, TAU = PI * 2, {cos,sin} = Math;
  const V = (...v)=>new T.Vector3(...v);
  const put = (parent,obj,x=0,y=0,z=0) => {
    parent.add(obj); obj.position.set(x,y,z); return obj;
  };
  const part = (parent,name,...pos) => {
    const g=put(parent,new T.Group(),...pos); g.name=name; return g;
  };
  const paint = (color,specular,shininess,emissive=0x000000) =>
    new T.MeshPhongMaterial({color, specular, shininess, emissive});
  const plain = color=>new T.MeshBasicMaterial({color});
  const brass=paint(0xf3a633,0xffebaa,46,0x442300),
        honey=paint(0x975019,0xf9ad58,40,0x341300),
        silver=paint(0x8597ab,0xeaf4ff,64),
        rubber=paint(0x11131d,0x242633,22),
        leather=paint(0x272036,0x47383c,19),
        lacquer=paint(0x111625,0x6a6d84,50),
        edge=plain(0xffcc62),hot=plain(0xfff1bc),red=plain(0xff3932);
  // A strip of reflected storefront light sweeps over curved lacquer and brass.
  // Phase follows the odometer, so it stops on the parked cab.
  const odometer = {value:0};
  for (const finish of [brass, lacquer, silver]) {
    finish.onBeforeCompile = shader=>{
      shader.uniforms.trip = odometer;
      shader.fragmentShader = 'uniform float trip;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 rayOut = reflect(-normalize(vViewPosition),normal);
        float tilt = dot(vViewPosition,vec3(.92,-.42,.18));
        float phase = tilt + 1.23*rayOut.x + .28*rayOut.y + trip;
        float warmLine = pow(max(0.,cos(phase*1.59)),15.);
        float coolLine = pow(max(0.,cos((phase+2.4)*1.17)),22.);
        float shine = .24+.38*max(0.,rayOut.y)+.32*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
        outgoingLight += shine*(vec3(.43,.184,.047)*warmLine+vec3(.025,.117,.215)*coolLine);
        #include <opaque_fragment>
      `);
    };
  }
  // Fold rigid detail by finish. The crank, wheels, chain and bell still animate separately.
  function batch(parent){
    const bins = new Map();
    for (const child of [...parent.children]) {
      if (!child.isMesh || child.keep) continue;
      let m=child.material,b=bins.get(m);
      if(!b) bins.set(m,b={p:[],n:[],indices:[]});
      child.updateMatrix();
      const g=child.geometry;
      g.applyMatrix4(child.matrix);
      const offset=b.p.length/3, idx=g.index?.array;
      for(let i=0;i<(idx?idx.length:g.attributes.position.count);i++) b.indices.push(offset+(idx?idx[i]:i));
      for(const x of g.attributes.position.array) b.p.push(x);
      for(const x of g.attributes.normal.array) b.n.push(x);
      parent.remove(child);
    }
    for(const [material,b] of bins) {
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
      geo.setIndex(b.indices);
      const obj=put(parent,new T.Mesh(geo,material));
      obj.castShadow=obj.receiveShadow=!material.isMeshBasicMaterial;
    }
    return parent;
  }
  const m=(g,geometry,c,...p)=>put(g,new T.Mesh(geometry,c),...p);
  const box=(g,c,x,y,z,w,h,d)=>m(g,new T.BoxGeometry(w,h,d),c,x,y,z);
  function bulb(g,c,x,y,z,w,h=w,d=w,n=16) {
    let o=m(g,new T.SphereGeometry(1,n,Math.max(5,n>>1)),c,x,y,z);
    o.scale.set(w,h,d);return o;
  }
  function bar(g,c,R,a,b,n=9,end=R) {
    let v=V(...a),u=V(...b),d=u.clone().sub(v);
    let o=m(g,new T.CylinderGeometry(end,R,d.length(),n),c,...v.add(u).multiplyScalar(.5).toArray());
    o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return o;
  }
  function pipe(g,c,R,points,n=18,sides=7) {
    const path=new T.CatmullRomCurve3(points.map(a=>V(...a)));
    return m(g,new T.TubeGeometry(path,n,R,sides,false),c);
  }
  function loop(g,c,x,y,z,R,r,n=48,segments=6) {
    let o=m(g,new T.TorusGeometry(R,r,segments,n),c,x,y,z);
    o.rotation.y=PI/2;return o;
  }
  function tile(g,c,x,y,z,w,h,d,r=.035,bevel=.009) {
    const p=new T.Shape(),u=w/2,v=h/2;
    p.moveTo(-u+r,-v);p.lineTo(u-r,-v);p.quadraticCurveTo(u,-v,u,-v+r);
    p.lineTo(u,v-r);p.quadraticCurveTo(u,v,u-r,v);p.lineTo(-u+r,v);
    p.quadraticCurveTo(-u,v,-u,v-r);p.lineTo(-u,-v+r);p.quadraticCurveTo(-u,-v,-u+r,-v);
    let geo=new T.ExtrudeGeometry(p,{depth:d,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:4});
    geo.translate(0,0,-d/2);return m(g,geo,c,x,y,z);
  }
  // Camera-facing lamp bloom and pavement contact pools.
  let falloff;
  function fade(){
    if(!falloff){
      let c=document.createElement('canvas'); c.width=c.height=128;
      const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
      [1,.64,.36,.16,.04,0].forEach((a,i)=>grad.addColorStop(i/5,'rgba(255,255,255,'+a+')'));
      ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);falloff=new T.CanvasTexture(c);
    }
    return falloff;
  }
  function halo(g,c,x,y,z,w,h=w,opacity=.6) {
    let sp=put(g,new T.Sprite(new T.SpriteMaterial({color:c,map:fade(),transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false})),x,y,z);
    sp.scale.set(w,h,1);return sp;
  }
  function pool(g,x,z,w,d,opacity=.86,color=0x040414){
    const mat=new T.MeshBasicMaterial({map:fade(),color,transparent:true,opacity,depthWrite:false,blending:color===0x040414?T.NormalBlending:T.AdditiveBlending});
    let o=m(g,new T.PlaneGeometry(w,d),mat,x,.009,z);o.rotation.x=-PI*.5;o.keep=true;
  }
  function seal(g,x,y,z,yaw=0,k=1){
    const e=part(g,'Sealed courier emblem',x,y,z);e.rotation.y=yaw;e.scale.setScalar(k);
    tile(e,brass,0,0,0,.224,.150,.012,.014,.004);
    tile(e,lacquer,0,0,.009,.21,.134,.008,.008,.002);
    for(let side of [-1,1]){
      bar(e,edge,.006,[side*.107,.064,.017],[0,-.012,.017]);
      bar(e,brass,.003,[side*.10,-.062,.016],[side*.038,.008,.016]);
    }
    bar(e,honey,.031,[0,-.01,.016],[0,-.01,.032],18);
    bar(e,brass,.025,[0,-.01,.032],[0,-.01,.035],18);
    box(e,lacquer,0,-.01,.037,.02,.02,.003).rotation.z=PI/4;
    batch(e);
  }
  function wheel(g,x,y,z) {
    const w=part(g,'Spoked wheel',x,y,z);
    loop(w,rubber,0,0,0,.321,.039,60,12);
    loop(w,silver,0,0,0,.286,.014,60);
    for(const i of [-1,1]){
      loop(w,brass,i*.036,0,0,.312,.0049,60);
      loop(w,edge,i*.028,0,0,.297,.0028,60);
      bar(w,brass,.032,[i*.032,0,0],[i*.049,0,0],16);
      bar(w,lacquer,.023,[i*.049,0,0],[i*.058,0,0]);
      bar(w,silver,.014,[i*.058,0,0],[i*.065,0,0],6);
    }
    bar(w,silver,.025,[-.037,0,0],[.037,0,0],16);
    for(let j=0;j<24;j++) {
      let a=TAU*j/24,i=j%2?1:-1;
      bar(w,silver,.0024,[i*.034,.021*cos(a-i*.61),.021*sin(a-i*.61)],[0,.28*cos(a),.28*sin(a)],4);
      if(j%8===0) box(w,edge,0,.245*cos(a),.245*sin(a),.018,.028,.069).rotation.x=a;
    }
    return batch(w);
  }
  function fender(g,x,y,z,r,w,start,end) {
    const arc=(delta=.0,side=0)=>Array.from({length:22},(_,j)=>{
      const a=start+j/21*(end-start);return [x+side,y+(r+delta)*cos(a),z+(r+delta)*sin(a)];
    });
    for(let i of [-1,1]){
      pipe(g,brass,.009,arc(-.005,i*w/2),30,6);
      pipe(g,edge,.0033,arc(.003,i*w/2),30,5);
    }
    const mesh=m(g,new T.CylinderGeometry(r,r,w,50,1,true,PI/2-end,end-start),lacquer,x,y,z);
    mesh.rotation.z=PI/2;
    pipe(g,brass,.005,arc(.002,0),30,6);
  }
  function gear(g,R,teeth,w) {
    loop(g,brass,0,0,0,R-.010,.009,48);
    loop(g,honey,0,0,0,R-.018,.004,48);
    for(let j=0;j<teeth;j++){
      const a=TAU*j/teeth;
      box(g,silver,0,(R-.003)*cos(a),(R-.003)*sin(a),w,.013,.008).rotation.x=a;
    }
    for(let j=0;j<5;j++){
      const a=TAU*j/5;
      bar(g,brass,.010,[0,0,0],[0,(R-.015)*cos(a),(R-.015)*sin(a)],7);
      bar(g,silver,.005,[0,R*.6*cos(a),R*.6*sin(a)],[.014,R*.6*cos(a),R*.6*sin(a)],6);
    }
  }
  function drivetrain(g) {
    const crank=part(g,'Crank set',0,.35,.50),rear=part(g,'Rear drive',.091,.36,-.73);
    const R=.12,r=R*.36/.70;
    gear(rear,r,16,.012);batch(rear);
    const ring=part(crank,'Front sprocket',.091);gear(ring,R,31,.012);batch(ring);
    bar(crank,silver,.025,[-.12,0,0],[.12,0,0],16);
    let pedals=[];
    for(const i of [-1,1]) {
      bar(crank,lacquer,.021,[i*.113,0,0],[i*.113,i*.18,0],9,.012);
      bar(crank,brass,.010,[i*.104,i*.18,0],[i*.192,i*.18,0],9);
      bar(crank,brass,.017,[i*.113,0,0],[i*.126,0,0],12);
      const p=part(crank,'Pedal',i*.153,i*.18,0);
      box(p,rubber,0,0,0,.076,.024,.105);
      box(p,edge,0,0,.053,.065,.012,.003);
      box(p,edge,0,0,-.053,.065,.012,.003);
      batch(p);pedals.push(p);
    }
    batch(crank);
    // One closed roller-chain locus. Link centres run at crank angular velocity * radius.
    const slope=Math.atan2(.01,1.23),a=Math.asin((R-r)/Math.hypot(.01,1.23));
    const u=slope-a,v=slope+PI+a,h=Math.sqrt(.01**2+1.23**2-(R-r)**2);
    const f=(v-u)*R,b=(TAU+u-v)*r,L=2*h+f+b;
    const front=t=>[.35+R*cos(t),.5+R*sin(t),t];
    const back=t=>[.36+r*cos(t),-.73+r*sin(t),t];
    function run(t){
      if(t<f) return front(u+t/R);
      if(t<f+h) return [.35+R*cos(v)-(t-f)*sin(v),.50+R*sin(v)+(t-f)*cos(v),v];
      if(t<f+h+b)return back(v+(t-f-h)/r);
      return [.36+r*cos(u)-(t-f-h-b)*sin(u),-.73+r*sin(u)+(t-f-h-b)*cos(u),u];
    }
    const N=Math.round(L/.0244),step=L/N,temp=new T.Object3D();
    const links=put(g,new T.InstancedMesh(new T.BoxGeometry(.018,.013,step*.96),silver,N));
    const pins=put(g,new T.InstancedMesh(new T.CylinderGeometry(.0038,.0038,.021,6).rotateZ(PI*.5),honey,N));
    for(const set of [links,pins]){set.frustumCulled=false;set.keep=true;}
    return distance=>{
      crank.rotation.x=distance/.70;rear.rotation.x=distance/.36;
      for(const p of pedals) p.rotation.x=-crank.rotation.x;
      let s=(R*crank.rotation.x%step+step)%step;
      for(let j=0;j<N;j++){
        const [y,z,t]=run(j*step+s);
        temp.position.set(.091,y,z);temp.rotation.x=t;temp.updateMatrix();
        links.setMatrixAt(j,temp.matrix);pins.setMatrixAt(j,temp.matrix);
      }
      pins.instanceMatrix.needsUpdate=links.instanceMatrix.needsUpdate=true;
    };
  }
  function frontEnd(frame){
    // Fork, twin brake lines, flare lamp, bell and swept bars.
    const s=part(frame,'Steering',0,0,.91);
    const front=wheel(s,0,.36,.17);
    fender(s,0,.36,.17,.383,.104,-1.42,.60);
    for(const i of [-1,1]){
      pipe(s,lacquer,.021,[[i*.055,.36,.17],[i*.063,.48,.111],[i*.056,.72,.058],[i*.032,.78,.042]]);
      bar(s,brass,.023,[i*.056,.72,.058],[i*.032,.78,.042]);
      bar(s,brass,.007,[i*.057,.36,.17],[i*.047,.486,-.18]);
      pipe(s,brass,.015,[[0,1.17,-.01],[i*.106,1.17,-.012],[i*.215,1.17,-.044],[i*.348,1.17,-.07]]);
      bar(s,rubber,.024,[i*.238,1.17,-.048],[i*.353,1.17,-.071],14);
      bar(s,edge,.023,[i*.351,1.17,-.071],[i*.36,1.17,-.072]);
      bar(s,lacquer,.012,[i*.22,1.17,-.04],[i*.207,1.16,.038]);
      bar(s,silver,.008,[i*.207,1.16,.038],[i*.307,1.151,.027]);
      pipe(s,rubber,.005,[[i*.21,1.157,.038],[i*.145,1.1,.068],[-i*.09,1.02,.11],[-i*.124,.87,.091],[-i*.058,.70,.065]]);
    }
    bar(s,silver,.024,[0,.78,.042],[0,1.17,-.033],16);
    bar(s,lacquer,.04,[0,1.10,-.016],[0,1.17,-.033],14);
    bar(s,edge,.042,[0,1.10,-.016],[0,1.11,-.019],14);
    bar(s,lacquer,.042,[0,.758,.05],[0,1,.006],14);
    bar(s,brass,.044,[0,.958,.012],[0,.997,.006],16);
    seal(s,0,.84,.081,0,.46);
    bar(s,brass,.04,[0,.987,.015],[0,.987,.133],24,.076);
    bar(s,lacquer,.078,[0,.987,.123],[0,.987,.147],24);
    bar(s,edge,.072,[0,.987,.147],[0,.987,.15],24);
    bulb(s,hot,0,.987,.151,.06,.06,.015);
    halo(s,0xffc85e,0,.987,.18,.94,.94,.54);
    halo(s,0xffcc55,0,.987,.20,1.60,.077,.31);
    bar(s,lacquer,.019,[.18,1.17,-.04],[.18,1.214,-.04]);
    const bell=part(s,'Bell',.18,1.21,-.04);
    bulb(bell,brass,0,.005,0,.049,.035,.049,24);
    bar(bell,edge,.05,[0,0,0],[0,.007,0],24);
    bar(bell,lacquer,.012,[0,.039,0],[0,.046,0],12);
    batch(bell);
    const striker=part(s,'Bell lever',.182,1.179,-.039);
    bar(striker,lacquer,.005,[0,0,0],[.06,.040,0]);bulb(striker,silver,.06,.04,0,.010);
    batch(striker);batch(s);
    return (d,o,t)=>{
      s.rotation.y=o.steer||0;front.rotation.x=d/.36;
      bell.rotation.z=(o.bell||0)*.126*sin(t*75);
      striker.rotation.z=(o.bell||0)*.28;
    };
  }
  function coach(g){
    const wheels=[];
    bar(g,lacquer,.038,[-.70,.36,-.73],[.70,.36,-.73],18);
    bar(g,lacquer,.044,[0,.36,-.73],[0,.35,.5],14);
    bar(g,lacquer,.035,[0,.35,.5],[0,.81,.94],14,.041);
    bar(g,brass,.023,[0,.80,.34],[0,.93,.92],14);
    bar(g,lacquer,.029,[0,.35,.5],[0,.84,.333],14);
    bar(g,silver,.02,[0,.83,.334],[0,.963,.29],14);
    bar(g,brass,.031,[0,.782,.354],[0,.836,.336],14);
    for(let j=0;j<4;j++) {
      let t=.31+j*.059;
      bar(g,j===3?edge:brass,.041,[0,.35+.46*t,.5+.44*t],[0,.36+.46*t,.51+.44*t],14);
    }
    bulb(g,brass,0,.945,.308,.108,.024,.164);
    bulb(g,rubber,0,.957,.308,.112,.040,.17);
    bulb(g,rubber,0,.954,.42,.052,.035,.096);
    // Rounded enamel passenger tub, tufted seat and bolsters.
    tile(g,lacquer,0,.613,-.746,1.188,.419,.54,.09,.025);
    // The inclined seat braces carry the backrest load to the front of the truss.
    for (const i of [-1,1]) {
      bar(g,lacquer,.014,[i*.046,.794,.345],[i*.090,.494,-.452]);
      bar(g,brass,.013,[i*.046,.794,.345],[0,.794,.345]);
      for(let j=0;j<4;j++) {
        let y=.726-j*.044;
        bar(g,j?leather:brass,.009,[i*(.151+.013*j),y,-.443],[i*(.54-.013*j),y,-.443]);
      }
    }
    seal(g,0,.667,-.435,0,.81);
    tile(g,honey,0,.774,-.743,1.188,.024,.55,.01,.012);
    tile(g,lacquer,0,.982,-1.014,1.21,.760,.089,.18,.029);
    tile(g,brass,0,1.091,-1.02,1.20,.547,.105,.168,.018);
    tile(g,lacquer,0,1.091,-1.04,1.168,.518,.102,.164,.020);
    seal(g,0,1.085,-1.116,PI,1.9);
    tile(g,leather,0,.84,-.723,1.143,.061,.471,.028,.024);
    bar(g,brass,.008,[-.56,.84,-.462],[.56,.84,-.462]);
    for(let i of [-1,1]){
      let x=i*.70;
      wheels.push(wheel(g,x,.36,-.73));
      fender(g,x,.36,-.73,.392,.13,-1.88,1.57);
      for(const j of [-1,1]){
        bar(g,brass,.009,[i*.76,.36,-.73],[i*.759,.54,-.73+j*.343]);
        const plateZ=j<0?-.381:-.079;
        bar(g,lacquer,.018,[i*.185,.341,plateZ],[i*.534,.341,plateZ]);
      }
      bulb(g,lacquer,i*.762,.36,-.73,.012,.051,.051);
      bulb(g,brass,i*.774,.36,-.73,.005,.036,.036);
      bar(g,lacquer,.026,[i*.46,.33,-.73],[0,.35,.377]);
      bar(g,brass,.018,[i*.528,.36,-.73],[i*.528,.364,-.019]);
      tile(g,lacquer,i*.36,.361,-.236,.445,.398,.045,.032,.013).rotation.x=PI/2;
      for(let j=0;j<6;j++){
        bar(g,silver,.004,[i*.16,.399,-.063-j*.061],[i*.55,.399,-.063-j*.061],5);
      }
      bar(g,edge,.010,[i*.584,.356,-.05],[i*.584,.356,-.43]);
      halo(g,0xff9d24,i*.598,.351,-.241,.65,.14,.30);
      for(let j=0;j<4;j++){
        let offset=i*(.07+j*.141);
        tile(g,leather,offset,1.111,-.935,.109,.431,.074,.052,.016).rotation.x=-.09;
        bulb(g,honey,offset,1.096,-.88,.012,.012,.008,8);
      }
      // Generous curved ends and matching fine inlaid piping.
      tile(g,lacquer,i*.614,.953,-.731,.661,.349,.080,.115,.017).rotation.y=i*PI/2;
      tile(g,brass,i*.62,1.091,-.737,.582,.060,.082,.03,.014).rotation.y=i*PI/2;
      tile(g,leather,i*.62,1.107,-.737,.586,.064,.088,.031,.015).rotation.y=i*PI/2;
      let curve=[[i*.672,.805,-.406],[i*.673,.914,-.420],[i*.674,1.028,-.537],[i*.676,1.054,-.812],[i*.670,1.123,-1.019],[i*.56,1.223,-1.074]];
      pipe(g,edge,.009,curve,20);
      pipe(g,brass,.014,curve.map(([x,y,z])=>[x,y-.043,z]),20);
      seal(g,i*.684,.919,-.72,i*PI/2,1.21);
      for(let j=0;j<3;j++){
        const p=i*(.261+.054*j),l=i*(.531-.017*j),y=1.13-.042*j;
        bar(g,j===0?edge:brass,.008,[p,y,-1.117],[l,y+.021,-1.117]);
      }
      bulb(g,honey,i*.494,.66,-1.085,.069,.069,.03);
      bulb(g,red,i*.494,.66,-1.103,.054,.054,.024);
      halo(g,0xff2831,i*.494,.66,-1.135,.38,.38,.70);
    }
    bar(g,edge,.012,[-.557,.505,-1.074],[.557,.505,-1.074]);
    halo(g,0xffaa40,0,.487,-1.08,1.44,.22,.27);
    const pools=part(g,'Ground contact');
    pool(pools,0,-.415,3.23,3.34,.73);
    pool(pools,0,.76,.83,2.70,.56);
    for(let i of [-1,1]){
      pool(pools,.70*i,-.73,.49,.86,.95);
      pool(pools,.497*i,-.23,.95,.89,.23,0xff8114);
    }
    pool(pools,0,1.08,.447,.84,.99);
    pool(pools,0,1.95,1.47,3.24,.31,0xffbf4e);
    batch(g);
    return d=>{for(let w of wheels) w.rotation.x=d/.36};
  }
  function smooth(x) { x=Math.max(0,Math.min(x,1)); return x*x*(3-2*x) }
  window.pedicab=function(pair=-1) {
    const root=new T.Group();root.name='THE CUTOUT  /  taxi';
    const rear=coach(part(root,'Chassis')),front=frontEnd(root),crank=drivetrain(root);
    const driver=root.driver=put(root,window.actor(6),0,.21,.28);
    if(pair>=0) {
      root.man=put(root,window.actor(pair*2),-.30,.11,-.76);
      root.woman=put(root,window.actor(pair*2+1),.30,.11,-.76);
    }
    root.drive=(t,d=0,options={})=>{
      odometer.value=d;
      front(d,options,t); rear(d); crank(d);
      driver.pose(t,{cycle:d/.70,roll:.029*sin(d/.70),mood:'smirk',...options.driver});
      if(pair>=0) for(let i of [-1,1]) {
        const man=i<0, person=man?root.man:root.woman;
        const p=options.board??1, u=smooth(p*1.19-(man?0:.19));
        const step=smooth(u*2.24), sit=smooth((u-.46)/.54);
        person.position.set(i*(1.06-.555*step-.205*sit),.396*step-.286*sit,-.194-.566*sit);
        person.rotation.y=-i*(1.29*(1-sit)+.035);
        function grip(side) {
          let rest=side===i,reach=smooth((u-.25)/.55);
          return [side*(.24+reach*(rest?.033:-.124)),
            .635+reach*(rest?.459:.393)+.056*sin(PI*u),
            .068+reach*(rest?.104:.238)+.196*sin(PI*u)];
        }
        person.pose(t,{sit,walk:(1-sit)*.8,left:grip(-1),right:grip(1),
          lean:.12*sin(PI*sit),roll:.021*cos(t*4.7+i),mood:'smile',...(man?options.man:options.woman)});
      }
      return root;
    };
    return root.drive(0);
  };
})();
