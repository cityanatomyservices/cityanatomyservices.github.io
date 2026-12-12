// Reuse the original city and bicycle rig, with a controllable tracking camera.
(()=>{
let world=null
function create(){
 const T=window.THREE
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.04,520)
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'})
 const street=city(),cabs={}
 scene.add(street,new T.HemisphereLight(0xffe5de,0x777ab7,1.32))
 function light(x,y,z,c,a){const v=new T.DirectionalLight(c,a);v.position.set(x,y,z);scene.add(v)}
 light(3,4,5,0xffebd8,2.15);light(-3,2,-3,0x31ddff,2.45);light(3,2,-2,0xff3d65,2)
 scene.fog=new T.Fog(0x22214f,27,241)
 const sky=new T.Mesh(new T.SphereGeometry(380,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;void main(){float y=max(0.,normalize(dir).y);gl_FragColor=vec4(mix(vec3(.02,.04,.16),vec3(.3,.23,.46),pow(1.-y,7.)),1.);}`}))
 sky.renderOrder=-2;scene.add(sky)
 return {renderer,scene,camera,street,sky,cabs}
}
window.driveView=(mount,team,leg,read)=>{
 world??=create()
 const {renderer,scene,camera,street,sky,cabs}=world
 for(let cab of Object.values(cabs))cab.visible=false
 if(!cabs[team]){cabs[team]=pedicab(team);scene.add(cabs[team])}
 const cab=cabs[team];cab.visible=true;mount.appendChild(renderer.domElement)
 let yaw=0,dy=0,hold=false,lastX=0,lastY=0,W=0,H=0,previous=-1
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','Drag to orbit the pedicab through downtown Austin')
 canvas.onpointerdown=e=>{hold=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(!hold)return;yaw+=(e.clientX-lastX)/W*4.7;dy=Math.min(2.7,Math.max(-.62,dy+(e.clientY-lastY)/H*2));lastX=e.clientX;lastY=e.clientY}
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>hold=false
 function paint(){
  let u=read();if(u===null)return
  requestAnimationFrame(paint)
  if(Math.abs(u-previous)<.002&&!hold&&mount.offsetWidth===W&&mount.offsetHeight===H)return
  previous=u
  if(W!==mount.offsetWidth||H!==mount.offsetHeight){W=mount.offsetWidth;H=mount.offsetHeight;camera.aspect=W/H;camera.updateProjectionMatrix();renderer.setSize(Math.round(Math.min(1.3,1550/W)*W),Math.round(Math.min(1.3,1550/W)*H),false)}
  let portrait=W/H<1,dist=portrait?Math.max(5.8,3.45/camera.aspect):4.15
  const s=10*u,z=leg===3?119+33*u:-20+37*u,alpha=(leg===1?1.12-1.46*u:leg===2?-1.72+1.51*u:-.63+1.18*u)+yaw
  street.tick(s);cab.position.z=z;cab.drive(s,37*u,{driver:{head:.12*Math.sin(2*s)},man:{head:.38*Math.cos(1.25*s),mood:'smile'},woman:{head:.4*Math.sin(1.5*s),mood:'laugh',right:'wave'}})
  camera.position.set(Math.sin(alpha)*dist,1.19+.48*Math.cos(4*u)+dy+.033*Math.sin(7*s),z+Math.cos(alpha)*dist)
  camera.lookAt(0,portrait?.55:.84,z);sky.position.copy(camera.position);renderer.render(scene,camera)
 }
 paint()
}
})()
