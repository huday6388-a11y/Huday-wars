import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $=id=>document.getElementById(id);
const state={phase:'village',gold:180,wood:120,stone:90,troops:5,health:100,maxHealth:100,kills:0,enemyCount:0,house:0,barracks:false,won:false};
let scene,camera,renderer,clock,player, sword, enemies=[], soldiers=[], buildings=[], keys={}, yaw=0,pitch=0,attackCooldown=0,enemySpawned=false,toastTimer=0;
let joystick={x:0,y:0},lookTouch=null,lastTouch=null,attackFlash=0;

function toast(t){$('toast').textContent=t;$('toast').style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.opacity=0,2100)}
function ui(){
 $('gold').textContent=state.gold;$('wood').textContent=state.wood;$('stone').textContent=state.stone;$('troops').textContent=state.troops;
 $('health').textContent=Math.max(0,Math.ceil(state.health));$('healthFill').style.width=Math.max(0,state.health/state.maxHealth*100)+'%';
 $('phaseTitle').textContent=state.phase==='village'?'SINIR KÖYÜ':'KUŞATMA MEYDANI';
 $('objectiveText').textContent=state.phase==='village'?'Yerleşimini geliştir, asker topla ve düşman baskınını püskürt.':'Düşman askerlerini yen. Kılıcınla savaş ve birliğine destek ol.';
 $('buildHouse').disabled=state.phase!=='village'||state.wood<40;
 $('buildBarracks').disabled=state.phase!=='village'||state.wood<60||state.stone<30||state.barracks;
 $('recruit').disabled=state.phase!=='village'||state.gold<35||!state.barracks;
 $('startBattle').disabled=state.phase!=='village'||state.troops<3;
 $('actionPanel').style.display=state.phase==='village'?'flex':'none';
 $('battleBanner').style.display=state.phase==='battle'?'block':'none';
}
function mat(color,roughness=1){return new THREE.MeshStandardMaterial({color,roughness})}
function box(parent,x,y,z,w,h,d,material){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function cylinder(parent,x,y,z,r1,r2,h,material,segments=8){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function makeTree(x,z){const g=new THREE.Group();cylinder(g,0,1,0,.18,.23,2,mat(0x55402b));for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(1.05-i*.16,1.9,7),mat(i%2?0x344b35:0x40583b));c.position.y=2+i*.7;c.castShadow=true;g.add(c)}g.position.set(x,0,z);scene.add(g)}
function makeHouse(x,z,scale=1){const g=new THREE.Group();const stone=mat(0x958b78),roof=mat(0x704638),dark=mat(0x382c25);box(g,0,1*scale,0,2.6*scale,2*scale,2.2*scale,stone);const roofm=new THREE.Mesh(new THREE.ConeGeometry(1.9*scale,1.35*scale,4),roof);roofm.position.y=2.55*scale;roofm.rotation.y=Math.PI/4;roofm.castShadow=true;g.add(roofm);box(g,0,.65*scale,1.12*scale,.48*scale,1.3*scale,.08,dark);g.position.set(x,0,z);scene.add(g);buildings.push(g);return g}
function makeTower(x,z){const g=new THREE.Group();cylinder(g,0,1.5,0,.9,.9,3,mat(0x8b8578),10);cylinder(g,0,3.15,0,1.05,.95,.35,mat(0x4e4a43),10);const roof=new THREE.Mesh(new THREE.ConeGeometry(.9,1.4,8),mat(0x713e31));roof.position.y=4;g.add(roof);g.position.set(x,0,z);scene.add(g)}
function makeHumanoid(x,z,enemy=false){const group=new THREE.Group();const tunic=mat(enemy?0x8b3029:0x35516a),skin=mat(0xc69b75),metal=mat(0x9b9c98,.5),dark=mat(0x302b27);cylinder(group,0,1.05,0,.34,.42,1.05,tunic,8);const head=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),skin);head.position.y=1.75;group.add(head);const helmet=new THREE.Mesh(new THREE.SphereGeometry(.26,10,6,0,Math.PI*2,0,Math.PI/2),metal);helmet.position.y=1.86;group.add(helmet);box(group,-.42,1.12,0,.18,.75,.2,tunic);box(group,.42,1.12,0,.18,.75,.2,tunic);box(group,-.16,.35,0,.2,.7,.24,dark);box(group,.16,.35,0,.2,.7,.24,dark);const blade=box(group,.55,1.12,.08,.08,.95,.1,metal);blade.rotation.z=-.35;group.position.set(x,0,z);scene.add(group);return group}
function makeSoldier(x,z){const s=makeHumanoid(x,z,false);soldiers.push(s);return s}
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x9aa8a5);scene.fog=new THREE.Fog(0x9aa8a5,28,90);
 camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,180);camera.position.set(0,1.72,7);
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;$('game').prepend(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xdce8f2,0x66533a,2.1));const sun=new THREE.DirectionalLight(0xffe0b2,2.4);sun.position.set(-18,30,12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;scene.add(sun);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),mat(0x68734e));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 // dirt road and village square
 const road=new THREE.Mesh(new THREE.PlaneGeometry(8,70),mat(0x9b896b));road.rotation.x=-Math.PI/2;road.position.set(0,.012,-9);scene.add(road);
 for(let i=0;i<34;i++){const x=(Math.random()-.5)*65,z=(Math.random()-.5)*65;if(Math.abs(x)<7&&z<10&&z>-30)continue;makeTree(x,z)}
 makeHouse(-7,-5,1.1);makeHouse(7,-8,.95);makeHouse(-10,-15,.85);makeHouse(10,-18,1.05);makeTower(-15,-5);makeTower(15,-5);
 // palisade
 for(let i=-10;i<=10;i++){box(scene,i*1.25,1.25,-23,.95,2.5,.28,mat(0x60482e));box(scene,i*1.25,2.65,-23,.22,.35,.3,mat(0x60482e));}
 // player's weapon, camera attached
 player=new THREE.Group();camera.add(player);scene.add(camera);
 sword=new THREE.Group();const steel=mat(0xc5cbd0,.3),gold=mat(0xb58a48,.5),leather=mat(0x49301e);box(sword,0,.0,0,.1,.95,.045,steel);box(sword,0,-.48,0,.42,.09,.12,gold);cylinder(sword,0,-.78,0,.08,.08,.48,leather,8);sword.position.set(.58,-.48,-.9);sword.rotation.set(-.2,.15,-.45);camera.add(sword);
 camera.position.set(0,1.72,7);
 for(let i=0;i<state.troops;i++)makeSoldier(-3+i*1.3,3+Math.random()*2);
 player.position.set(0,0,0);
 window.addEventListener('resize',resize);
 renderer.domElement.addEventListener('click',()=>{if(innerWidth>700&&state.phase==='battle'&&renderer.domElement.requestPointerLock)renderer.domElement.requestPointerLock()});
 document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0022;pitch-=e.movementY*.0022;pitch=THREE.MathUtils.clamp(pitch,-1.15,1.15)}});
 document.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '){e.preventDefault();attack()}if(e.key.toLowerCase()==='e')interact()});
 document.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
 bindMobile();bindUI();ui();clock=new THREE.Clock();animate();
 setTimeout(()=>{$('loading').style.opacity=0;setTimeout(()=>$('loading').remove(),750);toast('Köyüne hoş geldin. Önce kışla kur, sonra asker topla.')},1450);
}
function resize(){if(!camera)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))}
function bindUI(){
 $('buildHouse').onclick=()=>{if(state.wood<40)return;state.wood-=40;state.house++;makeHouse((state.house%2? -12:12),-2-state.house*3,.8);toast('Yeni ev inşa edildi. Köyün büyüyor.');ui()};
 $('buildBarracks').onclick=()=>{if(state.wood<60||state.stone<30)return;state.wood-=60;state.stone-=30;state.barracks=true;makeHouse(0,-15,1.2);toast('Kışla kuruldu. Artık asker toplayabilirsin.');ui()};
 $('recruit').onclick=()=>{if(state.gold<35||!state.barracks)return;state.gold-=35;state.troops++;makeSoldier(-3+Math.random()*6,4+Math.random()*3);toast('Bir asker birliğine katıldı.');ui()};
 $('startBattle').onclick=startBattle;$('attackBtn').onclick=attack;$('interactBtn').onclick=interact;$('continueBtn').onclick=()=>{location.reload()};
}
function bindMobile(){
 const base=$('stickBase'),stick=$('stick');let active=false;
 const move=e=>{const r=base.getBoundingClientRect(),t=e.touches?e.touches[0]:e;let dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),max=38;if(len>max){dx=dx/len*max;dy=dy/len*max}joystick.x=dx/max;joystick.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`};
 base.addEventListener('touchstart',e=>{active=true;move(e);e.preventDefault()},{passive:false});base.addEventListener('touchmove',e=>{if(active)move(e);e.preventDefault()},{passive:false});const end=()=>{active=false;joystick.x=joystick.y=0;stick.style.transform='translate(0,0)'};base.addEventListener('touchend',end);base.addEventListener('touchcancel',end);
 renderer.domElement.addEventListener('touchstart',e=>{if(e.touches.length===1&&e.touches[0].clientX>innerWidth*.38){lookTouch=e.touches[0].identifier;lastTouch={x:e.touches[0].clientX,y:e.touches[0].clientY}}},{passive:true});
 renderer.domElement.addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===lookTouch&&lastTouch){yaw-=(t.clientX-lastTouch.x)*.006;pitch=THREE.MathUtils.clamp(pitch-(t.clientY-lastTouch.y)*.005,-1.15,1.15);lastTouch={x:t.clientX,y:t.clientY}}}},{passive:true});
 renderer.domElement.addEventListener('touchend',e=>{for(const t of e.changedTouches)if(t.identifier===lookTouch){lookTouch=null;lastTouch=null}});
}
function interact(){if(state.phase==='village')toast('Köy yönetimi: alttaki düğmelerle yapı kur ve asker yetiştir.');else toast('Düşmana yaklaş ve kılıç darbesi indir.')}
function startBattle(){
 if(state.troops<3)return;state.phase='battle';state.enemyCount=7+Math.floor(state.troops*.8);state.kills=0;enemySpawned=true;
 $('centerMessage').textContent='SAVAŞ BAŞLADI';setTimeout(()=>$('centerMessage').textContent='',1600);
 for(let i=0;i<state.enemyCount;i++){const a=Math.random()*Math.PI*2,r=15+Math.random()*9;const e=makeHumanoid(Math.sin(a)*r,-18+Math.cos(a)*r,true);e.userData={hp:65,speed:1.1+Math.random()*.45,hit:0,alive:true};enemies.push(e)}
 for(const s of soldiers){s.userData={hp:100,hit:0,alive:true}}
 $('objectiveText').textContent='Düşmanları etkisiz hale getir. Birliğin seninle savaşacak.';toast('Düşman birliği yaklaşıyor! Kılıcını kullan.');ui();
}
function attack(){
 if(state.phase!=='battle'||attackCooldown>0)return;attackCooldown=.55;attackFlash=.22;sword.rotation.x=-.9;sword.rotation.z=-1.25;
 setTimeout(()=>{if(sword){sword.rotation.x=-.2;sword.rotation.z=-.45}},180);
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));let hit=false;
 for(const e of enemies){if(!e.userData.alive)continue;const d=new THREE.Vector3().subVectors(e.position,camera.position);d.y=0;const dist=d.length();d.normalize();if(dist<3.3&&d.dot(forward)>.35){e.userData.hp-=48;e.userData.hit=.25;hit=true;if(e.userData.hp<=0){e.userData.alive=false;scene.remove(e);state.kills++;state.gold+=8;state.enemyCount--}}}
 if(hit){toast('İsabet!');ui()}checkBattleEnd();
}
function checkBattleEnd(){if(state.phase==='battle'&&state.enemyCount<=0){state.phase='village';state.gold+=70;state.wood+=35;state.stone+=20;state.health=state.maxHealth;enemies=[];$('endTitle').textContent='ZAFER';$('endText').textContent='Düşman baskını püskürtüldü. Köyün için ganimet kazandın. Daha büyük bir ordu kurup yeniden savaşabilirsin.';$('endPanel').classList.remove('hidden');ui()}else if(state.health<=0){state.phase='village';state.health=55;$('endTitle').textContent='GERİ ÇEKİLME';$('endText').textContent='Savaş alanından çekildin. Birliğin köyü korumaya devam ediyor. Yeniden hazırlanıp tekrar deneyebilirsin.';$('endPanel').classList.remove('hidden');ui()}}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);attackCooldown=Math.max(0,attackCooldown-dt);
 if(state.phase==='battle'&&!$('endPanel').classList.contains('hidden')){} 
 let forward=0,side=0;if(keys.w||keys.arrowup)forward+=1;if(keys.s||keys.arrowdown)forward-=1;if(keys.a||keys.arrowleft)side-=1;if(keys.d||keys.arrowright)side+=1;
 forward+=-joystick.y;side+=joystick.x;
 const len=Math.hypot(forward,side);if(len>1){forward/=len;side/=len}
 const speed=state.phase==='battle'?5.2:4.2;camera.position.x+=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed*dt;camera.position.z+=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*speed*dt;camera.position.x=THREE.MathUtils.clamp(camera.position.x,-34,34);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-38,28);
 camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
 if(state.phase==='battle'){
  for(const e of enemies){if(!e.userData.alive)continue;const dx=camera.position.x-e.position.x,dz=camera.position.z-e.position.z,dist=Math.hypot(dx,dz);if(dist>1.55){e.position.x+=dx/dist*e.userData.speed*dt;e.position.z+=dz/dist*e.userData.speed*dt;e.rotation.y=Math.atan2(dx,dz)}else if(e.userData.hit<=0){e.userData.hit=.9;state.health-=7;ui();checkBattleEnd() }else e.userData.hit-=dt}
  for(const s of soldiers){if(!s.userData?.alive)continue;let target=null,md=99;for(const e of enemies){if(e.userData.alive){const d=s.position.distanceTo(e.position);if(d<md){md=d;target=e}}}if(target&&md<12){const dx=target.position.x-s.position.x,dz=target.position.z-s.position.z;if(md>1.8){s.position.x+=dx/md*2.5*dt;s.position.z+=dz/md*2.5*dt;s.rotation.y=Math.atan2(dx,dz)}else if(Math.random()<dt*.7){target.userData.hp-=12;if(target.userData.hp<=0){target.userData.alive=false;scene.remove(target);state.kills++;state.enemyCount--;state.gold+=8;ui();checkBattleEnd()}}}}
 }
 renderer.render(scene,camera);
}
init();
