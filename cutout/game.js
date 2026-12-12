(()=>{
'use strict'
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],view=$('#view'),guide=$('#guide'),msg=$('#msg'),music=$('#score')
const iconPath={
 share:'M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2',
 mail:'M2 5h20v14H2z M2 5l10 8L22 5M2 19l7-8m13 8-7-8',
 play:'M7 4l12 8-12 8Z', book:'M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1ZM12 6v15',
 pin:'M12 22c2-2 8-9 8-13a8 8 0 1 0-16 0c0 4 6 11 8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 on:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 off:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',full:'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',close:'M5 5l14 14M19 5 5 19',check:'M4 12l5 5L20 6',
 light:'M9 18c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9Zm1 3h4',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
 bike:'M10 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm12 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm-4 0L14 5h-3M6 16l3-7h6l-4 7-3-9M6 7h4',
 phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Zm4 17h2M10 5h4',
 people:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20q0-6 7-6t7 6m0-15a3 3 0 0 1 0 6m2 3q4 1 4 5',
 reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',back:'M9 5h12v14H9l-7-7Zm2 4 6 6m0-6-6 6',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l4 2',
 note:'M9 17V6l11-3v12M9 17a3.5 2.6 0 1 1-7 0 3.5 2.6 0 1 1 7 0Zm11-2a3.5 2.6 0 1 1-7 0 3.5 2.6 0 1 1 7 0Z',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM2 12h5m10 0h5M12 2v5m0 10v5m-1-10h2'
}
function icon(n,w=21){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(n==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" width="'+w+'" height="'+w+'"><path d="'+iconPath[n]+'"/></svg>'}
const teamLogo=i=>'<svg viewBox="0 0 48 48" width="42" height="42" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+[
'M4 4l14 10h12L44 4l-5 19 4 5-13 8-6 8-6-8-13-8 4-5ZM9 23l10 5 5 12 5-12 10-5M12 12l5 8m19-8-5 8M21 37h6',
'M4 7l14 4h12L44 7l-5 10q7 15-15 26Q2 32 9 17ZM6 9l18 13L42 9M10 20a7 7 0 1 0 14 1 7 7 0 1 0 14-1M17 21v2m14-2v2m-10 7 3 5 3-5',
'M37 6l7 7-11 5-5-5-13 2q-5 3 1 5l15 3c15 2 11 18-3 18H9l-5-6h25q7-1 2-5L14 28C0 26 0 11 13 9l15-2 6-3ZM34 10h1M18 35l-4 6M24 35l-4 6M42 15l1 5 3 2m-3-2-2 2'
][i]+'"/></svg>'
const seal='<svg viewBox="0 0 58 42" stroke="currentColor" fill="none" stroke-width="2.25" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h54v34H2zM2 4l27 21L56 4M2 38l19-19m35 19L37 19"/><path fill="#0d1219" d="M29 14l9 9-9 9-9-9Z"/><path fill="currentColor" d="m29 20 3 3-3 3-3-3Z"/></svg>'
$('.emblem').innerHTML=seal;$('[data-a=guide]').innerHTML=icon('book');$('[data-a=full]').innerHTML=icon('full');
const names=['Black Fox','Night Owl','Sidewinder'],colors=['#ff716e','#67c9ff','#61e5aa'],bars=['Firehouse Lounge','Garage','Elephant Room'],addr=['605 Brazos St','503 Colorado St','315 Congress Ave'],quests=['The silent alarm','Neon cipher','The encore'],targets=[[592,154],[205,303],[397,492]],secret=[592,650]
const pick=a=>a[Math.floor(Math.random()*a.length)],shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
let page='',team=0,duo=false,active=false,sound=true,ac,session=0,t=0,rivals=[],teams=[],player,queue=[],taxi=null,finishers=[],round,wrong=0,usedHints=0,walking=false,msgTimer,start=0,rideStart=0,rafId=0,cabFrom=[395,302],lastTime=0
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0')
$('#share').innerHTML=icon('share')
async function shareGame(){
 const url=document.querySelector('link[rel="canonical"]').href
 if(navigator.share){
  try{await navigator.share({title:'The Cutout · Austin.chat',text:'Three couples. Three bars. One pedicab. Can you beat the other couples?',url});return}
  catch(e){if(e.name==='AbortError')return}
 }
 try{await navigator.clipboard.writeText(url);say('Game link copied.');return}catch{}
 modal('<h2>Share The Cutout</h2><p>Copy this link to invite a friend to play.</p><input class="copyBox" readonly aria-label="Game link" value="'+url+'">'+btn('Done','close','primary wide'))
 $('.copyBox').select()
}
function audioButton(){let b=$('#sound');b.innerHTML=icon(sound?'on':'off');b.title=sound?'Mute sound':'Enable sound';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',sound)}
function bed(){music.volume=page==='room'?.095:.19;if(sound&&active&&!guide.open&&!document.hidden)music.play().catch(()=>{});else music.pause()}
function beep(f=510,d=.1,type='sine',gain=.08,delay=0,end=0){
 if(!sound||!ac)return;let x=ac.createOscillator(),g=ac.createGain(),at=ac.currentTime+delay;x.type=type;x.frequency.setValueAtTime(f,at);if(end)x.frequency.exponentialRampToValueAtTime(end,at+d);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(gain,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+d);x.connect(g);g.connect(ac.destination);x.start(at);x.stop(at+d+.05)
}
function success(){[523,659,784,1047].forEach((f,i)=>beep(f,.52,'sine',.082,i*.083))}
function effect(n){if(!sound)return;const a=new Audio(n+'.mp3');a.volume=.72;a.play().catch(()=>{})}
function say(text,bad=false){clearTimeout(msgTimer);msg.textContent=text;msg.className='show'+(bad?' bad':'');msgTimer=setTimeout(()=>msg.className='',3000)}
function btn(label,a,c='primary',ico=''){return '<button class="'+c+'" data-a="'+a+'">'+(ico?icon(ico):'')+label+'</button>'}
function show(key,html){
 let keepY=key==='choose'&&page===key?window.scrollY:0;page=key;document.body.dataset.page=key;$('.brand').title=key==='home'?'Go to Austin.chat':'Mission menu';msg.className='';view.innerHTML=html;window.scrollTo(0,keepY);head();bed()
}
function head(){
 $('#topinfo').innerHTML=!active?'':'<div class="teamHead">'+teamLogo(team)+names[team]+'</div><div class="break"></div><div class="progress" aria-label="'+player.done+' secrets out of 3">'+[0,1,2].map(i=>'<span class="'+(i<player.done?'done':'')+'">'+icon('mail',24)+'</span>').join('')+'</div><div class="break"></div><span class="clock" id="clock">'+fmt(t)+'</span>'
}
function sparks(){return '<div class="sparks">'+Array.from({length:52},(_,i)=>'<i class="speck" style="top:'+Math.random()*115+'%;left:'+Math.random()*100+'%;width:'+(i%3+1)+'px;aspect-ratio:1;animation-delay:-'+(Math.random()*14)+'s"></i>').join('')+'</div>'}
function home(){
 active=false;session++;walking=false;cancelAnimationFrame(rafId);music.currentTime=0
 show('home',`<div class="home"><div class="poster"></div>${sparks()}<div class="marquee">
 <svg role="img" aria-label="The Cutout" class="titleart" viewBox="0 0 640 235">
 <defs><linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff2c3"/><stop offset=".33" stop-color="#ffdb84"/><stop offset=".7" stop-color="#e7aa47"/><stop offset="1" stop-color="#ffe6a0"/></linearGradient>
 <linearGradient id="rule"><stop stop-color="#efbf57" stop-opacity="0"/><stop offset=".55" stop-color="#efbf57"/><stop offset="1" stop-color="#efbf57"/></linearGradient>
 <filter id="grain"><feTurbulence baseFrequency=".57" numOctaves="3" stitchTiles="stitch" result="grain"/><feColorMatrix in="grain" type="saturate" values="0" result="fog"/><feComposite in="fog" in2="SourceGraphic" operator="in" result="gr"/><feBlend in="SourceGraphic" in2="gr" mode="soft-light"/></filter></defs>
 <g fill="url(#rule)"><rect x="15" y="26" width="198" height="2"/><rect x="15" y="26" width="198" height="2" transform="translate(644 0) scale(-1 1)"/></g>
 <g fill="#f3c367"><path d="M221 27l6-6 6 6-6 6ZM411 27l6-6 6 6-6 6Z"/></g>
 <text x="329" y="42" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="43" letter-spacing="15" fill="#ffdf92">THE</text>
 <g transform="translate(12,0) skewX(-3)" font-family="Impact,Haettenschweiler,Arial Narrow,sans-serif" font-size="202" text-anchor="start" font-weight="900">
 <text x="0" y="224" textLength="625" lengthAdjust="spacingAndGlyphs" fill="#815324">CUTOUT</text>
 <text x="0" y="220" textLength="625" lengthAdjust="spacingAndGlyphs" fill="url(#metal)" filter="url(#grain)">CUTOUT</text></g></svg>
 <p class="tagline">Three couples. Three bars. One pedicab.</p>
 <div class="actions">${btn('Start mission','choose','primary','play')}${btn('How to play','guide','ghost','book')}</div>
 <div class="meta">${icon('clock',17)} 3–5 min <i class="sep"></i> 1–2 players <i class="sep"></i> No GPS needed</div>
 </div><span class="loc">${icon('pin',18)} Downtown Austin, TX</span></div>`)
}
function modal(content){
 guide.innerHTML='<div class="guideBox">'+content+'</div>';guide.querySelector('button.round')?.setAttribute('aria-label','Close guide');if(!guide.open)guide.showModal();bed()
}
function closeModal(){guide.close();lastTime=performance.now();bed()}
function rules(){
 const rows=[['pin','Walk into a geofence','Each couple starts at a different bar. Tap your highlighted circle on the map to simulate walking in. In the real game, your phone detects the entrance.'],['phone','Compare two clues','Inspect the room. You and your partner each get different information. Play both parts yourself, or pass your device to a friend.'],['bike','Call the Cutout','A correct answer unlocks pickup. Two simulated couples are competing for the same pedicab. Requests are first come, first served.'],['mail','Win the race','Solve all three bars, then ride to the secret fourth stop. First couple there wins. Last couple buys the other four a round.']]
 modal(`<div class="inline"><h2>${active?'Mission paused':'How to play'}</h2>${btn('','close','round','close')}</div><ul class="guideList">${rows.map(([i,h,p])=>'<li>'+icon(i,25)+'<div><strong>'+h+'</strong><p>'+p+'</p></div></li>').join('')}</ul>
 <p class="note">Practice puzzles and imagined interiors. All locations, messages and rides are simulated. No location access, dispatch or purchase.</p>
 <div class="actions">${page!=='home'?btn('Main menu','home','ghost'):''}${btn(active?'Resume':page==='home'?'Start mission':'Back',page==='home'?'choose':'close','primary','play')}</div>`)
}
function mapArt(){
 let streets='',blocks='',seed=137,random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let j=-2;j<7;j++)for(let i=-2;i<6;i++){
  let x=i*195+21,y=j*126+29
  for(let row=0;row<2;row++)for(let col=0;col<3;col++){
   let w=42+random()*12,h=35+random()*10,bx=x+14+col*55,by=y+13+row*49,e=random()*10+3
   blocks+='<rect x="'+bx+'" y="'+by+'" width="'+w+'" height="'+h+'" rx="1" fill="#08131f"/><rect x="'+(bx-e/3)+'" y="'+(by-e)+'" width="'+w+'" height="'+h+'" rx="1" fill="'+pickSeed(random)+'" stroke="#375364" stroke-width="1.1"/>'
  }
 }
 function pickSeed(r){return ['#1d3441','#162b3b','#203c4c','#1a2d3a'][Math.floor(r()*4)]}
 ;['7TH ST','6TH ST','5TH ST','4TH ST','3RD ST','2ND ST'].forEach((s,i)=>{let y=i*126+29;streets+='<path d="M-10 '+y+'H830"/><text x="63" y="'+(y+5)+'">'+s+'</text><text x="665" y="'+(y+5)+'">'+s+'</text>'})
 ;['LAVACA ST','COLORADO ST','CONGRESS AVE','BRAZOS ST','SAN JACINTO'].forEach((s,i)=>{let x=21+i*195;streets+='<path d="M'+x+' 0V700"/><text transform="translate('+(x+5)+' '+[371,170,294,509,410][i]+') rotate(-90)">'+s+'</text>'})
 return `<svg class="mapArt" viewBox="0 0 800 700" aria-hidden="true"><defs><radialGradient id="dim"><stop offset=".4" stop-color="white"/><stop offset="1" stop-color="#333"/></radialGradient><mask id="edge"><rect width="800" height="700" fill="url(#dim)"/></mask></defs>
 <g mask="url(#edge)">${blocks}<g stroke="#557d91" stroke-dasharray="5 7" stroke-width="1.15" fill="#b4cdd5" font-family="Arial" font-size="14" letter-spacing="1.7" font-weight="bold" style="paint-order:stroke">${streets}</g></g><path id="walkpath" fill="none" stroke="var(--team)" stroke-linecap="round" stroke-width="5" stroke-dasharray="2 14"/></svg>`
}
const art=mapArt()
function map(side=false){
 return `<section class="mapPane"><div class="mapTitle cap">${icon('pin',17)} Austin · Downtown</div>
 <div class="mapInner">${art}${targets.map(([x,y],i)=>`<button data-a="spot" data-n="${i}" aria-label="${bars[i]} geofence" style="--x:${x/8}%;--y:${y/7}%;--t:${colors[i]}" class="mapSpot ${team===i?'focal':'muted'}">${teamLogo(i)}<span class="pinlabel">${bars[i]}</span></button>`).join('')}
 ${side?'<div class="mapCar">'+icon('bike',32)+'</div>':'<span class="gps" hidden></span>'}
 </div><div class="keyline"><span class="inline"><b></b>${names[team]}</span><span>Simulated GPS</span></div></section>`
}
function choose(){
 active=false;document.documentElement.style.setProperty('--team',colors[team])
 show('choose',`<div class="layout">${map()}<aside class="panel">
 <div class="over">Mission briefing</div><h2>Choose your team</h2>
 <p>Each couple starts at a different bar. Find all three secrets and reach the hidden fourth bar first.</p>
 <div class="teamOpt">${names.map((n,i)=>`<button class="teamChoice ${team===i?'active':''}" aria-pressed="${i===team}" style="--t:${colors[i]}" data-a="team" data-n="${i}">${teamLogo(i)}<div><strong>${n}</strong><p>${bars[i]}</p></div><span class="check"></span></button>`).join('')}</div>
 <div class="selector">${['Solo','Pass & play'].map((m,i)=>`<button data-a="mode" class="${duo===!!i?'on':''}" aria-pressed="${duo===!!i}" data-n="${i}">${icon(i?'people':'phone',18)}${m}</button>`).join('')}</div>
 <p class="note">${duo?'Two people, one device. Take turns reading your private clues.':'You control both phones. Two simulated couples race against you.'}</p>
 ${btn('Go to '+bars[team],'start','primary wide','pin')}</aside></div>`)
}
function launch(){
 active=true;session++;queue=[];taxi=null;finishers=[];t=0;wrong=0;usedHints=0;walking=false;cabFrom=[395,302];start=0
 teams=names.map((name,i)=>({i,name,done:0,stage:'solving',at:i,arrival:0,next:0,route:[i,(i+1)%3,(i+2)%3,3]}))
 player=teams[team];rivals=teams.filter(x=>x!==player)
 if(Math.random()>.5)rivals.reverse()
 rivals.forEach((r,j)=>{r.next=(duo?1.45:1)*[24,39][j]+Math.random()*6})
 show('entry',`<div class="layout">${map()}<aside class="panel"><div class="over">Outside your geofence</div><h2>${bars[team]}</h2><div class="address">${icon('pin')}${addr[team]}</div><p>Walk into your team’s colored circle to unlock a different clue on each phone.</p><p class="note">In Austin you’d walk through the door. Here, tap the circle on the map or use the button below.</p>${btn('Walk inside','walk','primary wide','target')}<div class="foot">${icon('lock')} Puzzle locked until entry</div></aside></div>`)
 let [x,y]=targets[team],sx=team===0?-1:1;round={from:[x+sx*148,y+52],goal:[x,y]};let p=$('.gps');p.hidden=false;moveGPS(0);$('#walkpath').setAttribute('d','M'+round.from.join(' ')+' L'+(x+sx*148)+' '+y+' H'+x)
}
function moveGPS(u){let [x,y]=round.from,[X,Y]=round.goal;$('.gps').style.cssText='left:'+((x+(X-x)*Math.max(0,(u-.26)/.74))/8)+'%;top:'+((y+(Y-y)*Math.min(1,u/.26))/7)+'%'}
function walk(){
 if(walking)return;walking=true;let now=performance.now(),run=session;$('.panel .primary').textContent='Approaching…'
 function step(clock){if(page!=='entry'||session!==run)return;if(guide.open||document.hidden){now=clock;requestAnimationFrame(step);return}let u=Math.min(1,(clock-now)/1700);moveGPS(u)
 if(Math.max(0,(u-.26)/.74)*148>=89){walking=false;newRoom();return}requestAnimationFrame(step)}
 requestAnimationFrame(step)
}


function newRoom(){
 player.stage='solving';player.at=player.route[player.done];const i=player.at
 round={i,code:[],read:false,partner:false,seen:[],hint:false,check:false,bluffed:false,wrong:0,opened:t}
 let r=round
 if(i===0){
  r.labels=['Bell','Helmet','Globe'];r.coords=[[21,40],[52,36],[60,14]];r.tags=shuffle([1,2,3,4,5,6,7,8,9]).slice(0,3)
  let order=shuffle([0,1,2])
  r.mine='Inspect the three marked keepsakes for brass numbers. The '+r.labels[order[0]].toLowerCase()+' comes first.'
  r.other='The '+r.labels[order[2]].toLowerCase()+' is the last number. Use each keepsake just once.'
  r.answer=order.map(j=>r.tags[j]);r.how='Tap the gold markers to read the numbers.'
  r.help='Type the tags in this order: '+order.map(j=>r.labels[j]).join(', then ')+'.'
 }else if(i===1){
  r.labels=['Neon','Bar','Parked car'];r.coords=[[46,21],[50,59],[9,66]];r.word='COCKTAILS';let left=Math.random()>.5
  let recipe=pick([[1,6,5],[2,6,4],[5,6,7,8],[8,2,3,4],[9,6,8,5]])
  r.answer=recipe.map(n=>r.word[n-1]);let order=recipe.map(n=>left?n:10-n)
  r.mine='Find the red neon word. Count from the '+(left?'LEFT':'RIGHT')+', beginning at 1.'
  r.other='Take letters in this order: '+order.join(' · ')+'. My phone doesn’t say which end to start from.'
  r.how='Inspect the neon sign, then tap its letters.';r.help='Number the red letters '+(left?'left to right':'right to left')+'. Position '+order[0]+' is '+r.answer[0]+'.'
 }else{
  r.labels=['Drums','Sax','Bass'];r.coords=[[35,55],[54,46],[78,46]]
  r.answer=shuffle(r.labels);r.mine='Recreate the encore. Play the '+r.answer[1].toLowerCase()+' immediately after the '+r.answer[0].toLowerCase()+'.'
  r.other='Finish with the '+r.answer[2].toLowerCase()+'. Each instrument plays once.'
  r.how='Tap the three instruments in performance order.';r.help='Start with the '+r.answer[0].toLowerCase()+'. Then tap the other two in order.'
 }
 show('room',`<div class="layout"><section class="evidence"><div class="blur v${i}"></div><div class="gamebar"><div><span class="tick">${icon('target')} Geofence entered</span><h2>${bars[i]}</h2></div><div class="address">${icon('pin')}${addr[i]}</div></div><div class="scenePic v${i}" id="spots"></div><div class="infoLine">${icon(i===2?'note':'search')}<p id="observe">${r.how}</p></div></section>
 <aside class="panel puzzle" id="task"></aside></div>`)
 puzzle();success();lastTime=performance.now()
}
function spots(){
 let r=round
 $('#spots').innerHTML=r.labels.map((name,j)=>{
 let num=r.code.indexOf(name),lit=r.i===2?num>=0:r.seen.includes(j),symbol=r.i===2?num+1:r.i===1?icon('check',25):r.tags?.[j]
 return `<button class="hot ${lit?'selected':''}" data-a="inspect" aria-label="Inspect ${name}${lit&&r.i===0?' '+symbol:''}" data-n="${j}" style="--x:${r.coords[j][0]}%;--y:${r.coords[j][1]}%;--delay:-${j*.52}s">${lit?'<strong>'+symbol+'</strong>':icon(r.i===2?'note':'search')}${lit||r.i===2?'<em>'+name+'</em>':''}</button>`}).join('')
}
function puzzle(){
 let r=round,other=r.partner,full=r.code.length===r.answer.length,ready=full&&r.read&&(r.i===0?r.seen.length===3:r.i===1?r.seen.includes(0):true)
 spots()
 $('#task').innerHTML=`<div class="labelBar"><div class="over">Secret ${player.done+1} of 3</div>${btn('Hint','hint','hint','light')}</div><h2>${quests[r.i]}</h2>
 <div class="clue"><div class="cap">${icon('phone',18)} ${other?'Partner’s phone':'Your phone'}</div><p>${other?r.other:r.mine}</p>
 ${btn(other?'Back to my clue':duo?'Pass to partner':r.read?'Partner’s clue':'Read partner’s clue','switch','ghost wide',other?'phone':'people')}</div>
 ${r.hint?'<p class="note">'+r.help+'</p>':''}
 <div class="code ${r.i===2?'words':''}" aria-label="Your answer">${r.answer.map((v,k)=>'<div class="slot">'+(r.code[k]??'')+'</div>').join('')}<button class="clear" aria-label="Erase last entry" data-a="back">${icon('back',23)}</button></div>
 ${r.i===0?'<div class="digits">'+[1,2,3,4,5,6,7,8,9,0].map(n=>btn(n,'num:'+n,'')).join('')+'</div>':r.i===1?r.seen.includes(0)?'<div class="neon">'+[...r.word].map(n=>btn(n,'num:'+n,'')).join('')+'</div>':'<p class="note">Tap the red sign to unlock the letter keys.</p>':''}
 <button class="primary wide" data-a="submit" ${ready?'':'disabled'}>Check answer</button>
 <div class="foot" id="liveCab">${icon('lock')}${!r.read&&full?'Read your partner’s clue first':full&&!ready?'Inspect all three keepsakes first':'Solve to call the Cutout'}</div>`
}
function switchClue(){
 if(duo){modal(`<div class="sealLarge">${icon('phone')}</div><h2>${round.partner?'Back to player one':'Pass to your partner'}</h2><p style="margin:14px 0 24px">Read your clue privately, then describe it to your teammate.</p>${btn('Reveal my clue','reveal','primary wide','mail')}`);return}
 reveal()
}
function reveal(){round.partner=!round.partner;round.read=true;puzzle();beep(750)}
function inspect(j){
 let r=round
 if(!r.seen.includes(j))r.seen.push(j)
 if(r.i===0){$('#observe').textContent=r.labels[j]+' · Brass tag '+r.tags[j]+'. '+(3-r.seen.length?3-r.seen.length+' left to inspect.':'All three tags found.');beep(560+j*120,.34)}
 if(r.i===1){$('#observe').textContent=['COCKTAILS · Nine letters. The keypad is live.','The glasses catch a red reflection from above.','A parking receipt reads “Look up.”'][j];beep(460,.22)}
 if(r.i===2){
  let n=r.labels[j];if(r.code.includes(n)){say('Each instrument plays once. Erase a note to change the order.');return}
  r.code.push(n);$('#observe').textContent='Set list · '+r.code.join(' / ')
  if(j===0){beep(200,.27,'sine',.29,0,41);beep(151,.18,'triangle',.18,.135,65)}
  if(j===1){beep(293,.23,'sawtooth',.04,0,370);beep(440,.39,'triangle',.15,.1)}
  if(j===2){beep(110,.7,'triangle',.21);beep(164,.4,'sine',.09,.2)}
 }
 puzzle()
}
function typeKey(key){
 let r=round;if(page!=='room'||r.code.length===r.answer.length)return
 if(r.i===0&&!/^\d$/.test(key)||r.i===1&&(!r.seen.includes(0)||!r.word.includes(key))||r.i===2)return
 r.code.push(r.i===0?Number(key):key);beep(640,.11);puzzle()
}
function submit(){
 if($('#task [data-a=submit]')?.disabled||page!=='room')return
 if(round.code.join('|')!==round.answer.join('|')){
   ++wrong;++round.wrong;round.code=[];puzzle();$('.code').classList.add('error');beep(192,.32,'triangle',.2,0,93)
   $('#observe').textContent=round.how
   say('Incorrect. Pickup stays locked. '+(round.wrong>1?'Try a hint.':'Check both clues.'),true);return
 }
 player.done++;player.stage='verified';success()
 show('solved',`<div class="layout"><section class="evidence"><div class="blur v${round.i}"></div><div class="over">${bars[round.i]}</div><div class="scenePic v${round.i}"></div><div class="tick">${icon('check')} Secret ${player.done} of 3 secured</div></section>
 <aside class="panel"><div class="tick">${icon('check')} Intelligence verified</div>
 <h2>${player.done===3?'All three secrets.':'Pickup unlocked.'}</h2>
 <p>${player.done===3?'The fourth bar is still a secret. Get there before your friends.':'Only the driver knows your next stop. Request a pickup before another couple gets there first.'}</p>
 <div class="message"><div class="cap">One shared pedicab</div><p id="cabStatus"></p></div>
 ${btn(player.done===3?'Request final extraction':'Contact the Cutout','call','primary wide','bike')}</aside></div>`)
 updateStatus()
}
function request(a){a.stage='queued';queue.push(a);dispatch()}
function dispatch(){
 if(taxi||!queue.length)return
 let owner=queue.shift(),delay=owner===player?2.6:2
 taxi={owner,phase:'approach',from:t,until:t+delay};owner.stage='pickup'
}
function currentCab(){
 if(!taxi)return 'Available now'
 let a=taxi.owner
 return a===player?'The Cutout is on the way.':'Busy with '+a.name+'. '+(queue.length?'Another request is waiting.':'You can join the queue.')
}
function call(){
 if(page!=='solved')return
 round.waited=!!taxi;request(player);effect('bell')
 show('wait',`<div class="layout">${map(true)}<aside class="panel"><div class="over">Dispatch</div><h2 id="waiting"></h2><p id="cabStatus"></p><div class="race" id="rivals"></div><div class="message"><div class="cap">The Cutout</div><p>“I know where you’re going. That makes one of us.”</p></div><span class="foot">${icon('clock')} Pickup is automatic</span></aside></div>`)
 $$('.mapSpot').forEach((el,i)=>{el.classList.toggle('focal',i===player.at);el.classList.toggle('muted',i!==player.at);el.style.setProperty('--t',colors[i===player.at?team:teams.find(a=>a.at===i)?.i??i]);el.querySelector('svg').outerHTML=icon('pin',38);el.removeAttribute('data-a');el.tabIndex=-1;el.setAttribute('aria-label',bars[i]);el.style.cursor='default'})
 updateStatus()
}
function updateStatus(){
 let clock=$('#clock')
 if(clock&&clock.textContent!==fmt(t))clock.textContent=fmt(t)
 if(page==='room'){
  let line=$('#liveCab')
  if(!line||round.code.length===round.answer.length&&$('#task [data-a=submit]').disabled)return
  let note=taxi?'Pedicab busy with '+taxi.owner.name:finishers.length?finishers.length+(finishers.length===1?' team has':' teams have')+' finished':'Pedicab free. Solve to call it.'
  if(line.dataset.note!==note){line.dataset.note=note;line.classList.toggle('busy',!!taxi);line.innerHTML=icon('bike')+note}
 }
 if(page==='solved')$('#cabStatus').textContent=currentCab()
 if(page!=='wait')return
 let owner=taxi.owner,own=owner===player,place=queue.indexOf(player)
 $('#waiting').textContent=own?'Pickup confirmed':place===0?'You’re next in line':'Two rides ahead'
 $('#cabStatus').textContent=own?'Stay at '+bars[player.at]+'. Your pedicab arrives in '+Math.max(1,Math.ceil(taxi.until-t))+'s.':'The Cutout is busy with '+owner.name+'. Your request is in the queue.'
 let key=teams.map(a=>a.stage+a.done).join('')
 if($('#rivals').dataset.key!==key){$('#rivals').dataset.key=key;$('#rivals').innerHTML=teams.map(a=>row(a,({pickup:'Pickup confirmed',solving:'On a clue',queued:'Waiting',ride:'In transit',finished:'Arrived'})[a.stage])).join('')}
 let f=Math.min(1,(t-taxi.from)/(taxi.until-taxi.from)),dest=taxi.phase==='approach'?targets[owner.at]:owner.done===3?secret:targets[owner.route[owner.done]]
 let x=cabFrom[0]+(dest[0]-cabFrom[0])*Math.min(1,2*f),y=cabFrom[1]+(dest[1]-cabFrom[1])*Math.max(0,2*f-1)
 $('.mapCar').style.cssText='left:'+x/8+'%;top:'+y/7+'%'
}
function row(a,detail,number=''){return '<div class="scoreline" style="--t:'+colors[a.i]+'">'+(number?'<b>'+number+'</b>':'')+teamLogo(a.i)+a.name+(a===player?' <em>· You</em>':'')+'<span>'+detail+'</span></div>'}
function ride(){
 rideStart=t;round.bluffed=false;effect('bell')
 show('ride',`<div class="ride"><div id="tripScene"></div><div class="rideText"><div class="over">In transit · <span id="left">10s</span></div><h2>Destination classified</h2>
 <p id="banter">${player.done===1?'“Where are we going?”':player.done===2?'Anonymous tip · “We’ve already finished. Hope you brought your credit card.”':'Last ride. The first couple through the door wins.'}</p></div><div class="actions">${player.done<3?btn('Send a bluff','bluff','ghost','mail'):''}${btn('Skip ride','skip','ghost')}</div><div class="timerLine"><i></i></div></div>`)
 if(player.done===1)effect('classified')
 let box=$('#tripScene')
 if(window.driveView&&!matchMedia('(prefers-reduced-motion:reduce)').matches)try{window.driveView(box,team,player.done,()=>page==='ride'&&box.isConnected?Math.min(1,(t-rideStart)/10):null);if(box.querySelector('canvas'))$('.rideText .over').insertAdjacentHTML('beforeend','<span class="dragHint">Drag to look around</span>')}catch(e){console.warn('Still cab view',e.message)}
}
function bluff(){
 modal('<h2>Send a bluff</h2><p style="margin:12px 0">The driver can carry one anonymous message per ride. A rival might stop to double-check their work.</p><div class="messageButtons">'+['“We’re already at the fourth bar.”','“Did you count from the other end?”','“Better get your credit card out.”'].map((s,i)=>btn(s,'send:'+i,'ghost')).join('')+'</div>'+btn('Cancel','close','ghost wide') )
}
function send(){
 if(round.bluffed||page!=='ride')return
 round.bluffed=true;let distracted=pick(rivals.filter(r=>r.stage==='solving'))
 if(distracted&&Math.random()>.4){distracted.next+=5;$('#banter').textContent='Your bluff worked. '+distracted.name+' lost five seconds double-checking.'}
 else $('#banter').textContent='Your message was delivered. Nobody took the bait.'
 $('[data-a=bluff]').disabled=true;$('[data-a=bluff]').textContent='Bluff sent';beep(910)
}
function advanceCab(){
 if(!taxi||t<taxi.until)return
 let a=taxi.owner
 if(taxi.phase==='approach'){
   cabFrom=targets[a.at];a.stage='ride';taxi.phase='ride';taxi.from=t;taxi.until=t+(a===player?10:7)
   if(a===player)ride()
 }else{
   a.at=a.route[a.done];cabFrom=a.at===3?secret:targets[a.at];taxi=null
   if(a.done===3){a.arrival=t;a.stage='finished';finishers.push(a)}
   else if(a!==player){a.stage='solving';a.next=t+(duo?1.45:1)*((rivals.indexOf(a)===0?22:36)+Math.random()*8)}
   dispatch()
   if(a===player){if(a.stage==='finished')endGame();else newRoom()}
 }
}
function progress(dt){
 t+=dt
 for(let r of rivals)if(r.stage==='solving'&&t>=r.next){r.done++;request(r)}
 advanceCab()
}
function endGame(){
 let rank=finishers.indexOf(player)+1,elapsed=fmt(t)
 while(finishers.length<3&&t<player.arrival+1000)progress(.25)
 active=false;effect('bell');if(rank===1)success()
 let last=finishers[2]
 show('end',`<div class="home result"><div class="afterparty v3"></div>${sparks()}
 <section class="ending"><div class="over">Secret rendezvous · ${elapsed}</div><h2>${['First place!','Second place','Your round!'][rank-1]}</h2>
 <p>${rank===1?'You beat both couples to the fourth bar. ':rank===2?'One couple beat you to the patio. ':'Four friends are waiting with empty glasses. '}${last===player?'You owe them a round.':last.name+' buys the other four a round.'}</p>
 <div class="race">${finishers.map((a,i)=>row(a,fmt(a.arrival),i+1)).join('')}</div>
 <p>3 secrets recovered · ${wrong} wrong · ${usedHints} hint${usedHints===1?'':'s'}</p><div class="actions">${btn('Play again','choose','primary','reset')}${btn('Main menu','home','ghost')}</div></section></div>`)
}
function clock(now){
 let dt=Math.min(.3,Math.max(0,(now-lastTime)/1000));lastTime=now
 if(active&&!guide.open&&!document.hidden&&page!=='entry'){
  progress(dt);updateStatus()
  if(page==='ride'){$('#left').textContent=Math.ceil(taxi.until-t)+'s';$('.timerLine i').style.width=Math.min(100,(t-rideStart)*10)+'%'}
 }
 requestAnimationFrame(clock)
}


document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b||b.disabled)return
 if(b.dataset.a==='share'){shareGame();return}
 if(b.dataset.a==='brand'&&page==='home'){location.assign('/');return}
 if(!ac&&window.AudioContext)ac=new AudioContext()
 if(ac?.state==='suspended')ac.resume().catch(()=>{})
 let [a,arg]=b.dataset.a.split(':'),n=Number(b.dataset.n)
 if(!['sound','inspect','num'].includes(a))beep(555,.09,'sine',.04)
 if(a==='guide'||a==='brand'&&active){rules();return}
 if(a==='close'){closeModal();return}
 if(a==='sound'){sound=!sound;audioButton();bed();beep();return}
 if(a==='full'){
   if(document.fullscreenElement)document.exitFullscreen()
   else document.documentElement.requestFullscreen?.().catch(()=>say('Full screen is unavailable here.'))
   return
 }
 if(guide.open)closeModal()
 if(a==='brand'||a==='home')home()
 if(a==='choose')choose()
 if(a==='team'||a==='spot'&&page==='choose'){team=n;choose()}
 else if(a==='spot'&&page==='entry'){if(n===team)walk();else say('Follow your team color to '+bars[team]+'.')}
 if(a==='mode'){duo=n===1;choose()}
 if(a==='start')launch()
 if(a==='walk')walk()
 if(a==='switch')switchClue()
 if(a==='reveal')reveal()
 if(a==='hint'){if(!round.hint)usedHints++;round.hint=true;puzzle()}
 if(a==='inspect')inspect(n)
 if(a==='num')typeKey(arg)
 if(a==='back'){round.code.pop();if(round.i===2)$('#observe').textContent=round.code.length?'Set list · '+round.code.join(' / '):round.how;puzzle()}
 if(a==='submit')submit()
 if(a==='call')call()
 if(a==='bluff')bluff()
 if(a==='send')send()
 if(a==='skip'&&page==='ride'){let until=taxi.until;while(page==='ride'&&t<until)progress(Math.min(.1,until-t));lastTime=performance.now()}
})
document.addEventListener('keydown',e=>{
 if(guide.open)return
 if(e.key==='Escape'){rules();return}
 if(page==='room'){
  if(e.key==='Backspace'){e.preventDefault();$('[data-a=back]').click()}
  else if(e.key==='Enter'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();submit()}
  else if(e.key.length===1)typeKey(e.key.toUpperCase())
 }
})
guide.addEventListener('close',()=>{lastTime=performance.now();bed()})
document.addEventListener('visibilitychange',()=>{lastTime=performance.now();bed()})
audioButton();home();requestAnimationFrame(clock)
})()
