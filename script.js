import * as THREE from "three";

/* STREET LEGENDS - Phase 1
   Semi-realistic arcade/simcade driving foundation.
   Controls: W/S or arrows, A/D or arrows, Space handbrake,
   C camera, M automatic/manual, Shift/Control gears in manual,
   R reset. */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc8e4);
scene.fog = new THREE.Fog(0x9bc8e4, 115, 390);

const camera = new THREE.PerspectiveCamera(67, innerWidth / innerHeight, 0.1, 900);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.85));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.autoUpdate = true;
document.getElementById("game").prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe9f5ff, 0x53614e, 1.65));
const sun = new THREE.DirectionalLight(0xffedcf, 2.65);
sun.position.set(-55, 85, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(3072, 3072);
sun.shadow.bias = -0.00018;
sun.shadow.normalBias = 0.025;
Object.assign(sun.shadow.camera, { left: -145, right: 145, top: 145, bottom: -145 });
scene.add(sun);

// Procedural surface detail keeps the game self-contained (no external texture downloads).
function makeSurfaceTexture(base, speckle, count=18000) {
  const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=512;
  const ctx=canvas.getContext('2d'); ctx.fillStyle=base; ctx.fillRect(0,0,512,512);
  for(let i=0;i<count;i++){
    const v=Math.floor(Math.random()*90+35); const alpha=Math.random()*.16;
    ctx.fillStyle=`rgba(${speckle[0]},${speckle[1]},${speckle[2]},${alpha})`;
    const size=Math.random()*2.2+.35; ctx.fillRect(Math.random()*512,Math.random()*512,size,size);
  }
  const tex=new THREE.CanvasTexture(canvas); tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.repeat.set(5,5); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=8; return tex;
}
const asphaltTexture=makeSurfaceTexture('#24282d',[190,198,205],24000);
const grassTexture=makeSurfaceTexture('#304a36',[120,155,105],14000);

const mats = {
  grass: new THREE.MeshStandardMaterial({ color: 0x58734e, map: grassTexture, roughness: 1 }),
  asphalt: new THREE.MeshStandardMaterial({ color: 0x252a30, map: asphaltTexture, roughness: 0.96 }),
  kerb: new THREE.MeshStandardMaterial({ color: 0xe7e2d7, roughness: 0.9 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xf4b83c, roughness: 0.8 }),
  white: new THREE.MeshStandardMaterial({ color: 0xe9e7df, roughness: 0.8 }),
  building: [0x7e8c94,0x9b9a91,0x687985,0xb2a18b,0x737e78].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.88})),
  glass: new THREE.MeshStandardMaterial({color:0x9fc7d8,emissive:0x243b4a,roughness:.32}),
  barrier: new THREE.MeshStandardMaterial({color:0xd9dce0,roughness:.8}),
  dark: new THREE.MeshStandardMaterial({color:0x14191e,roughness:.8})
};

const ground = new THREE.Mesh(new THREE.PlaneGeometry(650,650), mats.grass);
ground.rotation.x=-Math.PI/2; ground.position.y=-.18; ground.receiveShadow=true; scene.add(ground);

function box(parent, w,h,d, material, x,y,z, cast=true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z); mesh.castShadow=cast; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function flatRect(w,d,x,z,material,y=0) {
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material);
  m.rotation.x=-Math.PI/2; m.position.set(x,y,z); m.receiveShadow=true; scene.add(m); return m;
}

// Separate first location: a closed downtown test circuit with a broad loop.
flatRect(650,650,0,0,mats.grass,-.16);
const track = [
  {x:0,z:0,w:260,d:18}, {x:0,z:-105,w:18,d:210},
  {x:0,z:105,w:18,d:210}, {x:-121,z:0,w:18,d:210},
  {x:121,z:0,w:18,d:210}
];
track.forEach(r=>flatRect(r.w,r.d,r.x,r.z,mats.asphalt,0));
function line(x,z,w,d,material=mats.white) { flatRect(w,d,x,z,material,.025); }
// Circuit lane markings
for(let x=-122;x<=122;x+=12){line(x,0,5,.22,mats.yellow);}
for(let z=-98;z<=98;z+=12){line(0,z,.22,5,mats.white);line(-121,z,.22,5,mats.white);line(121,z,.22,5,mats.white);}
for(let x=-122;x<=122;x+=12){line(x,-105,5,.22);line(x,105,5,.22);}

// Trackside kerbs and safety barriers.
function barrierRun(x,z,w,d) {
  const b=box(scene,w,1.1,d,mats.barrier,x,.55,z,false);
  const stripe=box(scene,w+.03,.18,d+.03,mats.yellow,x,1.08,z,false);
  return [b,stripe];
}
barrierRun(0,-116,270,1.3); barrierRun(0,116,270,1.3);
barrierRun(-132,0,1.3,230); barrierRun(132,0,1.3,230);

// Downtown buildings around the circuit; keep track clear.
function makeBuilding(x,z,w,h,d) {
  const body=box(scene,w,h,d,mats.building[Math.floor(Math.random()*mats.building.length)],x,h/2,z);
  const floors=Math.max(2,Math.floor(h/4));
  for(let f=1;f<floors;f++){
    box(scene,w*.78,.48,.045,mats.glass,x,f*4,z+d/2+.03,false);
  }
  return body;
}
for(let gx=-3;gx<=3;gx++) for(let gz=-3;gz<=3;gz++){
  const x=gx*55+(Math.random()-.5)*8, z=gz*55+(Math.random()-.5)*8;
  if(Math.abs(x)<155 && Math.abs(z)<145) continue;
  makeBuilding(x,z,24+Math.random()*13,18+Math.random()*48,23+Math.random()*13);
}


// Additional visual polish: asphalt shoulders, reflective lane paint and road-edge lighting.
const shoulderMat = new THREE.MeshStandardMaterial({color:0x454b52,roughness:.88});
flatRect(270,25,0,-105,shoulderMat,.008); flatRect(270,25,0,105,shoulderMat,.008);
flatRect(25,210,-121,0,shoulderMat,.008); flatRect(25,210,121,0,shoulderMat,.008);
const windowGlow = new THREE.MeshStandardMaterial({color:0x9ec8db,emissive:0x42677b,emissiveIntensity:.35,roughness:.28});
for(let gx=-3;gx<=3;gx++) for(let gz=-3;gz<=3;gz++){
  const x=gx*55, z=gz*55;
  if(Math.abs(x)<155 && Math.abs(z)<145) continue;
  for(let row=0;row<4;row++) for(let col=0;col<3;col++){
    const wx=x+(col-1)*5.2, wz=z+12.05;
    const win=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.7),windowGlow);
    win.position.set(wx,3.2+row*4.2,wz);scene.add(win);
  }
}

// Trees add some colour to the outer area.
const trunkMat=new THREE.MeshStandardMaterial({color:0x59432e});
const leafMat=new THREE.MeshStandardMaterial({color:0x2d6845,roughness:1});
for(let i=0;i<55;i++){
  const x=(Math.random()-.5)*540,z=(Math.random()-.5)*540;
  if(Math.abs(x)<150&&Math.abs(z)<135) continue;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.22,.3,2,7),trunkMat);trunk.position.set(x,1,z);scene.add(trunk);
  const crown=new THREE.Mesh(new THREE.SphereGeometry(1.45,8,6),leafMat);crown.position.set(x,3,z);crown.castShadow=true;scene.add(crown);
}

// Player vehicle.
const car=new THREE.Group(); scene.add(car);
const paint=new THREE.MeshStandardMaterial({color:0xd93630,metalness:.48,roughness:.3});
const glass=new THREE.MeshStandardMaterial({color:0x172b3a,metalness:.25,roughness:.18});
const tyreMat=new THREE.MeshStandardMaterial({color:0x111418,roughness:.92});
const rimMat=new THREE.MeshStandardMaterial({color:0xaeb8c0,metalness:.8,roughness:.25});
box(car,2.08,.58,4.25,paint,0,.78,0);
box(car,1.62,.65,1.95,glass,0,1.38,-.25);
box(car,1.95,.12,.95,paint,0,1.1,1.48);
box(car,1.9,.16,.32,paint,0,.56,-2.05);
const carbonMat=new THREE.MeshStandardMaterial({color:0x10151a,metalness:.42,roughness:.48});
const chromeMat=new THREE.MeshStandardMaterial({color:0x9daab4,metalness:.92,roughness:.2});
const wheelMeshes=[];
for(const x of [-1.05,1.05]) for(const z of [-1.35,1.35]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.4,.4,.27,20),tyreMat);
  wheel.rotation.z=Math.PI/2;wheel.position.set(x,.43,z);wheel.castShadow=true;car.add(wheel);wheelMeshes.push(wheel);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.285,16),rimMat);
  rim.rotation.z=Math.PI/2;rim.position.copy(wheel.position);car.add(rim);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.095,.095,.30,16),chromeMat);hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);car.add(hub);
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.055,24),new THREE.MeshStandardMaterial({color:0x555d64,metalness:.8,roughness:.32}));disc.rotation.z=Math.PI/2;disc.position.set(x*.91,.43,z);car.add(disc);
}
// Aero package and trim make the player vehicle read more like a performance coupe.
box(car,2.22,.12,.58,carbonMat,0,.48,2.03);
box(car,2.18,.16,.52,carbonMat,0,.48,-2.08);
box(car,.16,.24,3.35,carbonMat,-1.02,.48,0);
box(car,.16,.24,3.35,carbonMat,1.02,.48,0);
for(const x of [-.82,.82]){
  box(car,.16,.34,.18,carbonMat,x,1.45,-1.22);
  box(car,.18,.12,.42,paint,x,1.59,-1.2);
}
box(car,2.05,.1,.24,carbonMat,0,1.62,-1.94);
for(const x of [-.72,.72]){
  const exhaust=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,.16,12),chromeMat);
  exhaust.rotation.x=Math.PI/2;exhaust.position.set(x,.48,-2.2);car.add(exhaust);
}
for(const x of [-.68,.68]){
  const head=new THREE.Mesh(new THREE.BoxGeometry(.42,.14,.05),new THREE.MeshStandardMaterial({color:0xfff1c7,emissive:0xffd88a,emissiveIntensity:1.3}));
  head.position.set(x,.86,2.14);car.add(head);
  const tail=new THREE.Mesh(new THREE.BoxGeometry(.42,.14,.05),new THREE.MeshStandardMaterial({color:0xb20d16,emissive:0x650008,emissiveIntensity:.8}));
  tail.position.set(x,.86,-2.14);car.add(tail);
}
car.position.set(-105,0,0);

// Damage visuals: detachable-looking panels are represented by dents/scratches and smoke at low condition.
const damageMarks=[];
const scratchMat=new THREE.MeshStandardMaterial({color:0x26292b,roughness:1});
for(let i=0;i<5;i++){
  const mark=box(car,.22,.018,.04,scratchMat,(Math.random()-.5)*1.5,.91,(Math.random()-.5)*3.4,false);
  mark.visible=false;damageMarks.push(mark);
}
const smoke=new THREE.Group();scene.add(smoke);
for(let i=0;i<5;i++){
  const p=new THREE.Mesh(new THREE.SphereGeometry(.25+i*.07,8,6),new THREE.MeshBasicMaterial({color:0x777777,transparent:true,opacity:.22}));
  p.position.set((Math.random()-.5)*.5,1.2+i*.25,-2.6-i*.25);smoke.add(p);
}

// Low-profile collision objects around outer circuit, used to test vehicle damage.
const obstacles=[];
for(const [x,z] of [[-145,-70],[-145,70],[145,-70],[145,70],[-75,-130],[75,-130],[-75,130],[75,130]]){
  const obj=box(scene,5,1.2,2,mats.barrier,x,.6,z);obstacles.push(obj);
}
const keys={};
addEventListener("keydown",e=>{
  keys[e.code]=true;
  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  if(e.code==="KeyC")toggleCamera();
  if(e.code==="KeyM")toggleTransmission();
  if(e.code==="KeyR")resetCar();
  if(!automatic && e.code==="ShiftLeft")manualGear=Math.min(6,manualGear+1);
  if(!automatic && e.code==="ControlLeft")manualGear=Math.max(1,manualGear-1);
});
addEventListener("keyup",e=>keys[e.code]=false);
addEventListener("blur",()=>Object.keys(keys).forEach(k=>keys[k]=false));

let firstPerson=false, automatic=true, manualGear=1;
const cameraButton=document.getElementById("cameraButton");
const transmissionButton=document.getElementById("transmissionButton");
function toggleCamera(){firstPerson=!firstPerson;cameraButton.textContent=`CAMERA · ${firstPerson?"FIRST":"THIRD"} PERSON (C)`;}
function toggleTransmission(){automatic=!automatic;transmissionButton.textContent=`TRANSMISSION · ${automatic?"AUTOMATIC":"MANUAL"} (M)`;}
cameraButton.addEventListener("click",toggleCamera);
transmissionButton.addEventListener("click",toggleTransmission);

let speed=0, heading=Math.PI/2, steering=0, condition=100, damageCooldown=0;
const maxSpeed=54, acceleration=19, brakePower=30, rollingDrag=.55;
const speedEl=document.getElementById("speed"),gearEl=document.getElementById("gear");
const conditionEl=document.getElementById("condition"),conditionLabel=document.getElementById("conditionLabel"),damageBar=document.getElementById("damageBar");
const clock=new THREE.Clock();

function resetCar(){
  car.position.set(-105,0,0);heading=Math.PI/2;car.rotation.y=heading;speed=0;steering=0;
}
function currentGear(){
  if(speed<-.8)return "R";
  if(automatic)return speed<9?1:speed<18?2:speed<29?3:speed<41?4:5;
  return manualGear;
}
function updateDamageUI(){
  const value=Math.max(0,Math.round(condition));
  conditionEl.textContent=value+"%";damageBar.style.width=value+"%";
  const label=value>80?"Excellent":value>55?"Good":value>30?"Worn":"Critical";
  conditionLabel.textContent=label;
  conditionLabel.style.color=value>55?"#69e2a0":value>30?"#ffc45a":"#ff6868";
  damageBar.style.background=value>55?"linear-gradient(90deg,#48d88a,#b7e86a)":value>30?"#ffc45a":"#ff555d";
  damageMarks.forEach((m,i)=>m.visible=condition<85-i*5);
  smoke.visible=condition<35;
}
function applyImpact(amount){
  if(damageCooldown>0)return;
  condition=Math.max(0,condition-amount);
  speed*=.62;
  damageCooldown=.9;
  updateDamageUI();
}
function updateCar(dt){
  const forward=keys.KeyW||keys.ArrowUp, reverse=keys.KeyS||keys.ArrowDown;
  const left=keys.KeyA||keys.ArrowLeft, right=keys.KeyD||keys.ArrowRight;
  const handbrake=keys.Space;
  const throttle=forward?1:0, brake=reverse?1:0;
  const gear=currentGear();
  const gearRatio=automatic?1:([0,1,.82,.68,.56,.47,.40][manualGear]||1);
  const damagePower=.55+(condition/100)*.45;
  if(throttle){
    if(speed<0)speed=Math.min(0,speed+brakePower*dt);
    else speed+=acceleration*gearRatio*damagePower*dt;
  }else if(brake){
    if(speed>0)speed=Math.max(0,speed-brakePower*dt);
    else speed-=acceleration*.58*dt;
  }else{
    const drag=rollingDrag+(Math.abs(speed)*.055);
    speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-drag*dt);
  }
  const speedLimit=(automatic?maxSpeed:([0,14,23,32,42,50,56][manualGear]||maxSpeed))*damagePower;
  speed=THREE.MathUtils.clamp(speed,-12,speedLimit);
  if(handbrake)speed*=Math.pow(.94,dt*60);

  const steerInput=(left?1:0)-(right?1:0);
  // Sharper arcade-style steering with quick input response and stable recentering.
  const steerResponse = steerInput ? 22 : 13;
  steering=THREE.MathUtils.damp(steering,steerInput,steerResponse,dt);
  const speedFactor=THREE.MathUtils.clamp(Math.abs(speed)/8,0,1);
  const grip=handbrake?.72:1;
  const steerRate=2.75*(.58+.42*speedFactor)*grip;
  heading+=steering*steerRate*dt*(speed>=0?1:-1);

  const forwardDir=new THREE.Vector3(Math.sin(heading),0,Math.cos(heading));
  car.position.addScaledVector(forwardDir,speed*dt);
  car.rotation.y=heading;
  wheelMeshes.forEach(w=>w.rotation.x+=speed*dt*1.7);
  // Small steering visual on the front wheels.
  wheelMeshes[0].rotation.y=steering*.22;wheelMeshes[1].rotation.y=steering*.22;

  // Soft circuit limits and impact feedback.
  const px=car.position.x,pz=car.position.z;
  if(!window.StreetLegendsRace?.active){
    if(Math.abs(px)>158||Math.abs(pz)>143){applyImpact(2.5);car.position.x=THREE.MathUtils.clamp(px,-158,158);car.position.z=THREE.MathUtils.clamp(pz,-143,143);speed*=.7;}
    for(const obj of obstacles){const dx=car.position.x-obj.position.x,dz=car.position.z-obj.position.z;if(Math.abs(dx)<3.5&&Math.abs(dz)<3.2){applyImpact(8);car.position.addScaledVector(forwardDir,-1.5);break;}}
  }
  damageCooldown=Math.max(0,damageCooldown-dt);
  speedEl.textContent=Math.round(Math.abs(speed)*3.6);
  gearEl.textContent=automatic?gear:(speed<-.8?"R":manualGear);
}
function updateCamera(dt){
  const forward=new THREE.Vector3(Math.sin(heading),0,Math.cos(heading));
  let desired,target;
  if(firstPerson){
    desired=car.position.clone().add(new THREE.Vector3(0,1.48,0)).add(forward.clone().multiplyScalar(.55));
    target=desired.clone().add(forward.clone().multiplyScalar(28));
  }else{
    desired=car.position.clone().add(new THREE.Vector3(0,5.4,0)).add(forward.clone().multiplyScalar(-9.5));
    target=car.position.clone().add(new THREE.Vector3(0,1.0,0)).add(forward.clone().multiplyScalar(5.5));
  }
  camera.position.lerp(desired,1-Math.pow(.001,dt));
  camera.lookAt(target);
  smoke.position.copy(car.position);
  smoke.rotation.y=heading;
}
// Dedicated competitive circuit: a separate location from the free-drive city.
// The spline deliberately mixes long straights, sweeping bends and tighter hairpins.
const raceControlPoints = [
  new THREE.Vector3(285,0,-118), new THREE.Vector3(420,0,-118),
  new THREE.Vector3(492,0,-92), new THREE.Vector3(520,0,-38),
  new THREE.Vector3(505,0,8), new THREE.Vector3(462,0,34),
  new THREE.Vector3(402,0,34), new THREE.Vector3(365,0,58),
  new THREE.Vector3(350,0,105), new THREE.Vector3(318,0,137),
  new THREE.Vector3(258,0,132), new THREE.Vector3(225,0,94),
  new THREE.Vector3(226,0,42), new THREE.Vector3(252,0,4),
  new THREE.Vector3(268,0,-48)
];
const raceCurve = new THREE.CatmullRomCurve3(raceControlPoints, true, 'centripetal', .35);
const RACE_SAMPLES=720, RACE_WIDTH=20;
const raceSamples=raceCurve.getSpacedPoints(RACE_SAMPLES);
const raceSampleLengths=[0];
for(let i=1;i<raceSamples.length;i++) raceSampleLengths.push(raceSampleLengths[i-1]+raceSamples[i].distanceTo(raceSamples[i-1]));
const raceLength=raceSampleLengths[raceSampleLengths.length-1];
function raceFrame(t){
  const point=raceCurve.getPointAt(((t%1)+1)%1), tangent=raceCurve.getTangentAt(((t%1)+1)%1).normalize();
  const side=new THREE.Vector3(tangent.z,0,-tangent.x).normalize();
  return {point,tangent,side,heading:Math.atan2(tangent.x,tangent.z)};
}
function buildRaceRibbon(width,y,material,offset=0){
  const positions=[],uv=[],indices=[];
  for(let i=0;i<=RACE_SAMPLES;i++){
    const f=i/RACE_SAMPLES, fr=raceFrame(f), c=fr.point.clone().addScaledVector(fr.side,offset);
    positions.push(c.x-fr.side.x*width/2,y,c.z-fr.side.z*width/2,c.x+fr.side.x*width/2,y,c.z+fr.side.z*width/2);
    uv.push(0,f*18,1,f*18);
    if(i<RACE_SAMPLES){const a=i*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=true;mesh.castShadow=false;scene.add(mesh);return mesh;
}
const raceGrass=new THREE.MeshStandardMaterial({color:0x263d31,roughness:1});
const raceAsphalt=new THREE.MeshStandardMaterial({color:0x30343a,map:asphaltTexture,roughness:.88,metalness:.025});
const raceLine=new THREE.MeshStandardMaterial({color:0xf2f2e9,roughness:.65});
const raceKerbRed=new THREE.MeshStandardMaterial({color:0xd83c35,roughness:.8});
const raceKerbWhite=new THREE.MeshStandardMaterial({color:0xf0eee6,roughness:.8});
const raceBarrierMat=new THREE.MeshStandardMaterial({color:0x87929a,metalness:.55,roughness:.4});
const raceGround=new THREE.Mesh(new THREE.PlaneGeometry(420,360),raceGrass);raceGround.rotation.x=-Math.PI/2;raceGround.position.set(370,-.24,8);raceGround.receiveShadow=true;scene.add(raceGround);
buildRaceRibbon(RACE_WIDTH+9,-.02,raceKerbWhite);
buildRaceRibbon(RACE_WIDTH,-.005,raceAsphalt);
buildRaceRibbon(.22,.018,raceLine,-RACE_WIDTH*.34);buildRaceRibbon(.22,.018,raceLine,RACE_WIDTH*.34);
// Premium circuit dressing: broad runoff, painted edge panels, tyre stacks and sponsor boards.
const runoffMat=new THREE.MeshStandardMaterial({color:0x777e80,roughness:.96});
const darkRubber=new THREE.MeshStandardMaterial({color:0x171b20,roughness:.94});
const boardDark=new THREE.MeshStandardMaterial({color:0x111a24,metalness:.35,roughness:.55});
const boardGold=new THREE.MeshStandardMaterial({color:0xffb52e,emissive:0x5b3108,emissiveIntensity:.2,metalness:.25,roughness:.45});
for(let i=0;i<180;i++){
  const f=i/180,fr=raceFrame(f);
  for(const side of [-1,1]){
    const run=fr.point.clone().addScaledVector(fr.side,side*(RACE_WIDTH/2+5.5));
    const patch=box(scene,5,.035,2.5,runoffMat,run.x,.012,run.z,false);patch.rotation.y=fr.heading;
    if(i%6===0){
      const pos=fr.point.clone().addScaledVector(fr.side,side*(RACE_WIDTH/2+12));
      const stack=new THREE.Group();
      for(let k=0;k<3;k++){
        const tire=new THREE.Mesh(new THREE.TorusGeometry(.52,.22,8,16),darkRubber);
        tire.rotation.x=Math.PI/2;tire.position.set(0,.48+k*.76,0);tire.castShadow=true;stack.add(tire);
      }
      stack.position.set(pos.x,0,pos.z);stack.rotation.y=fr.heading;scene.add(stack);
    }
    if(i%18===0){
      const pos=fr.point.clone().addScaledVector(fr.side,side*(RACE_WIDTH/2+15));
      const sign=box(scene,7,2.4,.35,boardDark,pos.x,2.2,pos.z,false);sign.rotation.y=fr.heading;
      box(scene,6.7,.12,.39,boardGold,pos.x,3.45,pos.z,false).rotation.y=fr.heading;
    }
  }
}
// Distant landscape silhouettes and trees give the circuit a real location and depth.
const hillMat=[0x344c46,0x405b50,0x53685a].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
for(let i=0;i<34;i++){
  const angle=i/34*Math.PI*2, radius=235+(i%4)*18, h=24+(i%7)*7;
  const hill=new THREE.Mesh(new THREE.ConeGeometry(23+(i%3)*7,h,7),hillMat[i%3]);
  hill.position.set(370+Math.cos(angle)*radius,h/2-1,8+Math.sin(angle)*radius);hill.castShadow=true;scene.add(hill);
}
const circuitTreeMat=new THREE.MeshStandardMaterial({color:0x28543b,roughness:1});
const circuitTrunkMat=new THREE.MeshStandardMaterial({color:0x51402e,roughness:1});
for(let i=0;i<46;i++){
  const angle=i*2.399, radius=112+(i%9)*11;
  const x=370+Math.cos(angle)*radius,z=8+Math.sin(angle)*radius;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.25,.38,3,7),circuitTrunkMat);trunk.position.set(x,1.5,z);trunk.castShadow=true;scene.add(trunk);
  const crown=new THREE.Mesh(new THREE.SphereGeometry(2.2+(i%3)*.35,9,7),circuitTreeMat);crown.position.set(x,4,z);crown.castShadow=true;scene.add(crown);
}
// Pit complex with glass frontage, garage bays and roof trim.
const pitBodyMat=new THREE.MeshStandardMaterial({color:0x202c38,metalness:.45,roughness:.48});
const pitGlassMat=new THREE.MeshPhysicalMaterial({color:0x8eb4c8,metalness:.35,roughness:.16,transmission:.08,clearcoat:1});
box(scene,72,10,13,pitBodyMat,365,5,-160,false);
box(scene,74,.65,15,boardGold,365,10.25,-160,false);
for(let i=0;i<8;i++){
  const x=334+i*8.8;
  box(scene,7,4,.16,pitGlassMat,x,5,-153.35,false);
  box(scene,7,.18,.3,boardDark,x,2.8,-153.1,false);
}
// Broken centre line, kerb strips and outside safety walls.
for(let i=0;i<120;i++){
  const f=i/120,fr=raceFrame(f);
  if(i%2===0){const dash=box(scene,.22,.025,3.2,raceLine,fr.point.x,.035,fr.point.z,false);dash.rotation.y=fr.heading;}
  for(const side of [-1,1]){
    const c=fr.point.clone().addScaledVector(fr.side,side*(RACE_WIDTH/2+1.2));
    const kerb=box(scene,1.5,.12,3.1,(i%2?raceKerbRed:raceKerbWhite),c.x,.05,c.z,false);kerb.rotation.y=fr.heading;
  }
  if(i%3===0) for(const side of [-1,1]){
    const c=fr.point.clone().addScaledVector(fr.side,side*(RACE_WIDTH/2+8));
    const wall=box(scene,.8,1.25,5,raceBarrierMat,c.x,.62,c.z,false);wall.rotation.y=fr.heading;
  }
}
// Start/finish gantry, pit buildings, grandstands and track lighting.
const gantry=box(scene,1.2,8,27,new THREE.MeshStandardMaterial({color:0x18222c,metalness:.65,roughness:.35}),raceSamples[0].x,4,raceSamples[0].z-20,false);
const gantrySign=box(scene,1.35,2.3,25,new THREE.MeshStandardMaterial({color:0xe9a52e,emissive:0x5b3108,emissiveIntensity:.35}),raceSamples[0].x,7.1,raceSamples[0].z-20,false);
for(let i=0;i<7;i++){
  const x=215+i*9,z=-168;
  const stand=box(scene,8,8,34,new THREE.MeshStandardMaterial({color:i%2?0x34495b:0x27394a,roughness:.8}),x,4,z,false);
  box(scene,8,.8,34,new THREE.MeshStandardMaterial({color:0xc0cbd3,metalness:.3}),x,8.2,z,false);
}
for(const [x,z] of [[205,-140],[530,-140],[205,165],[530,165]]){
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,17,10),raceBarrierMat);pole.position.set(x,8.5,z);pole.castShadow=true;scene.add(pole);
  const lamp=new THREE.PointLight(0xdcecff,32,55,2);lamp.position.set(x,16,z);scene.add(lamp);
}
// More premium visual treatment: exposure, fog and material response are tuned for the track.
const raceRivalMaterials=[0xe5483f,0x2589e8,0x9b65e8,0x36c98b,0xf28a32].map(c=>new THREE.MeshStandardMaterial({color:c,metalness:.72,roughness:.23}));
const raceGlassMat=new THREE.MeshPhysicalMaterial({color:0x0b1b27,metalness:.25,roughness:.12,clearcoat:1,clearcoatRoughness:.08});
const raceRubberMat=new THREE.MeshStandardMaterial({color:0x080a0c,roughness:.98});
function createRaceCar(index){
  const g=new THREE.Group(), body=raceRivalMaterials[index];
  box(g,2.12,.55,4.45,body,0,.78,0);box(g,1.72,.7,2.05,raceGlassMat,0,1.38,-.28);
  box(g,2.02,.14,1.0,body,0,1.08,1.58);box(g,2.22,.13,.36,new THREE.MeshStandardMaterial({color:0x15191e,metalness:.5}),0,.58,-2.08);
  box(g,2.4,.12,.42,new THREE.MeshStandardMaterial({color:0x11151a,metalness:.7}),0,1.35,-1.72);
  const aero=new THREE.MeshStandardMaterial({color:0x11161c,metalness:.5,roughness:.42});
  box(g,2.3,.12,.55,aero,0,.48,2.08);box(g,2.28,.12,.5,aero,0,.48,-2.12);
  box(g,.13,.28,.18,aero,-.88,1.48,-1.42);box(g,.13,.28,.18,aero,.88,1.48,-1.42);
  const wheels=[];
  for(const x of [-1.08,1.08])for(const z of [-1.42,1.42]){
    const w=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.3,24),raceRubberMat);w.rotation.z=Math.PI/2;w.position.set(x,.43,z);w.castShadow=true;g.add(w);wheels.push(w);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,.315,20),new THREE.MeshStandardMaterial({color:0xb9c4cc,metalness:.9,roughness:.2}));hub.rotation.z=Math.PI/2;hub.position.copy(w.position);g.add(hub);
    for(let spoke=0;spoke<5;spoke++){
      const bar=new THREE.Mesh(new THREE.BoxGeometry(.035,.36,.055),new THREE.MeshStandardMaterial({color:0x9daab4,metalness:.9,roughness:.22}));
      bar.position.set(x+(x>0?.17:-.17),.43+Math.sin(spoke*Math.PI*2/5)*.14,z+Math.cos(spoke*Math.PI*2/5)*.14);bar.rotation.x=spoke*Math.PI*2/5;g.add(bar);
    }
  }
  const headMat=new THREE.MeshStandardMaterial({color:0xeaf6ff,emissive:0x9acfff,emissiveIntensity:1.4});
  const tailMat=new THREE.MeshStandardMaterial({color:0xff2929,emissive:0xd00000,emissiveIntensity:1.2});
  for(const x of [-.72,.72]){box(g,.42,.13,.06,headMat,x,.88,2.24,false);box(g,.45,.13,.06,tailMat,x,.85,-2.24,false);}
  g.userData.wheels=wheels;g.visible=false;scene.add(g);return g;
}
const raceAICars=raceRivalMaterials.map((_,i)=>createRaceCar(i));
const RaceCore={
  active:false,mode:'normal',drivers:[],playerProgress:0,lastSample:0,elapsed:0,onFinish:null,
  start({mode='normal',rankIndex=0,onFinish=()=>{}}={}){
    this.stop();this.mode=mode;this.active=true;this.elapsed=0;this.playerProgress=0;this.lastSample=0;this.onFinish=onFinish;
    const start=raceFrame(.006),startPos=start.point.clone().addScaledVector(start.side,-3.2);
    car.position.set(startPos.x,0,startPos.z);heading=start.heading;car.rotation.y=heading;speed=0;steering=0;firstPerson=false;
    raceAICars.forEach(g=>g.visible=true);
    const names=['NOVA','VORTEX','ACE','RAVEN','TITAN'];
    const difficulty=rankIndex/20;
    this.drivers=names.map((name,i)=>({name,progress:.002+i*.001,lane:[3.2,-3.2,6.2,-6.2,0][i],pace:.020+difficulty*.006+(i%3)*.001,car:raceAICars[i]}));
    this.drivers.forEach(d=>this.positionDriver(d));
  },
  positionDriver(d){const f=raceFrame(d.progress),p=f.point.clone().addScaledVector(f.side,d.lane);d.car.position.set(p.x,0,p.z);d.car.rotation.y=f.heading;d.car.userData.wheels.forEach(w=>w.rotation.x+=.12);},
  update(dt){
    if(!this.active)return;this.elapsed+=dt;
    // Find the nearest point near the last known position to keep progress monotonic around the lap.
    let best=this.lastSample,bestDist=Infinity;
    const from=Math.max(0,this.lastSample-8),to=Math.min(RACE_SAMPLES-1,this.lastSample+34);
    for(let i=from;i<=to;i++){const d=car.position.distanceToSquared(raceSamples[i]);if(d<bestDist){bestDist=d;best=i;}}
    if(bestDist<=(RACE_WIDTH*.9)**2){this.lastSample=Math.max(this.lastSample,best);this.playerProgress=Math.max(this.playerProgress,this.lastSample/RACE_SAMPLES);}
    this.drivers.forEach(d=>{d.progress=Math.min(1,d.progress+d.pace*dt);this.positionDriver(d);});
    if(this.playerProgress>=.995){this.playerProgress=1;this.finish(true);return;}
    const winner=this.drivers.find(d=>d.progress>=.995);if(winner){this.finish(false,winner);return;}
  },
  finish(won,rival=null){if(!this.active)return;this.active=false;speed=0;this.onFinish?.({won,rival,elapsed:this.elapsed,position:won?1:2+this.drivers.filter(d=>d.progress>(this.playerProgress||0)).length});},
  stop(){this.active=false;this.drivers.forEach(d=>d.car.visible=false);raceAICars.forEach(g=>g.visible=false);this.drivers=[];}
};
window.StreetLegendsRace=RaceCore;

function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  updateCar(dt);RaceCore.update(dt);updateCamera(dt);renderer.render(scene,camera);
}
updateDamageUI();animate();
document.getElementById("loading").classList.add("hidden");
setTimeout(()=>document.getElementById("loading")?.remove(),650);


/* GARAGE + VEHICLE CUSTOMISATION */
const garageScreen = document.getElementById("garageScreen");
const drivingScreen = document.getElementById("drivingScreen");
const driveButton = document.getElementById("driveButton");
const returnGarageButton = document.getElementById("returnGarageButton");
const moneyEl = document.getElementById("money");

const garageSave = (() => {
  try { return JSON.parse(localStorage.getItem("streetLegendsGarage") || "{}"); }
  catch { return {}; }
})();
let cash = Number.isFinite(garageSave.cash) ? garageSave.cash : 2500;
let ownedSkins = Array.isArray(garageSave.ownedSkins) ? garageSave.ownedSkins : ["red"];
let equippedSkin = garageSave.equippedSkin || "red";
let ownedParts = Array.isArray(garageSave.ownedParts) ? garageSave.ownedParts : [];
const upgradeLevels = {
  engine: Math.max(1, Number(garageSave.engine) || 1),
  tyre: Math.max(1, Number(garageSave.tyre) || 1),
  brake: Math.max(1, Number(garageSave.brake) || 1),
  suspension: Math.max(1, Number(garageSave.suspension) || 1)
};
const skinColours = {red:0xd93630, blue:0x1679d5, black:0x171b20, gold:0xd4a52c, white:0xe9edf0};

function saveGarage() {
  try {
    localStorage.setItem("streetLegendsGarage", JSON.stringify({
      cash, ownedSkins, equippedSkin, ownedParts,
      engine:upgradeLevels.engine, tyre:upgradeLevels.tyre,
      brake:upgradeLevels.brake, suspension:upgradeLevels.suspension
    }));
  } catch {}
}
function updateMoney() {
  if (moneyEl) moneyEl.textContent = "$" + cash.toLocaleString("en-AU");
}
function setCarPaint() {
  paint.color.setHex(skinColours[equippedSkin] || skinColours.red);
}
function enterCity() {
  garageScreen?.classList.add("hidden");
  drivingScreen?.classList.remove("hidden");
  document.getElementById("loading")?.classList.add("hidden");
  resetCar();
}
function returnToGarage() {
  drivingScreen?.classList.add("hidden");
  garageScreen?.classList.remove("hidden");
  keys.KeyW = keys.KeyS = keys.KeyA = keys.KeyD = false;
  keys.ArrowUp = keys.ArrowDown = keys.ArrowLeft = keys.ArrowRight = false;
  speed = 0;
}
driveButton?.addEventListener("click", enterCity);
returnGarageButton?.addEventListener("click", returnToGarage);

document.querySelectorAll(".tab-button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab-button").forEach(b => b.classList.toggle("active", b === button));
    document.querySelectorAll(".shop-tab").forEach(tab => tab.classList.toggle("active", tab.id === button.dataset.tab + "Tab"));
  });
});

function buyUpgrade(type, cost=500) {
  if (cash < cost) { alert("Not enough cash. Earn more by playing."); return; }
  cash -= cost;
  upgradeLevels[type]++;
  const levelEl = document.getElementById(type + "Level");
  if (levelEl) levelEl.textContent = upgradeLevels[type];
  const btn = document.getElementById(type + "Buy");
  if (btn) btn.textContent = "UPGRADE · $" + (cost + (upgradeLevels[type]-1)*250).toLocaleString("en-AU");
  updateMoney(); saveGarage();
}
["engine","tyre","brake","suspension"].forEach(type => {
  document.getElementById(type + "Buy")?.addEventListener("click", () => buyUpgrade(type, 500 + (upgradeLevels[type]-1)*250));
});

document.querySelectorAll(".skin-buy").forEach(button => {
  button.addEventListener("click", () => {
    const skin = button.dataset.skin;
    const cost = Number(button.dataset.price || 0);
    if (!skin) return;
    if (ownedSkins.includes(skin)) {
      equippedSkin = skin; setCarPaint(); saveGarage();
      document.querySelectorAll(".skin-buy").forEach(b => b.textContent = ownedSkins.includes(b.dataset.skin) ? (b.dataset.skin === equippedSkin ? "EQUIPPED" : "EQUIP") : b.textContent);
      return;
    }
    if (cash < cost) { alert("Not enough cash for this paint."); return; }
    cash -= cost; ownedSkins.push(skin); equippedSkin = skin;
    setCarPaint(); updateMoney(); saveGarage();
    button.textContent = "EQUIPPED";
  });
});

document.querySelectorAll(".part-buy").forEach(button => {
  button.addEventListener("click", () => {
    const part = button.dataset.part;
    const cost = Number(button.dataset.price || 0);
    if (!part) return;
    if (ownedParts.includes(part)) { button.textContent = "OWNED"; return; }
    if (cash < cost) { alert("Not enough cash for this part."); return; }
    cash -= cost; ownedParts.push(part); button.textContent = "OWNED";
    updateMoney(); saveGarage();
  });
});

updateMoney();
setCarPaint();
Object.entries(upgradeLevels).forEach(([type, level]) => {
  const el = document.getElementById(type + "Level");
  if (el) el.textContent = level;
});
document.querySelectorAll(".skin-buy").forEach(button => {
  const skin = button.dataset.skin;
  if (ownedSkins.includes(skin)) button.textContent = skin === equippedSkin ? "EQUIPPED" : "EQUIP";
});
document.querySelectorAll(".part-buy").forEach(button => {
  if (ownedParts.includes(button.dataset.part)) button.textContent = "OWNED";
});
saveGarage();


/* NORMAL RACE MODE — dedicated road course with physical 3D rivals */
(() => {
  const $=id=>document.getElementById(id),button=$('normalRaceStartButton');if(!button)return;
  const screen=$('normalRaceScreen'),result=$('normalRaceResult');let countdown=0,clockTimer=0;
  function draw(){const core=window.StreetLegendsRace;if(!core)return;const list=[{name:'YOU',progress:core.playerProgress,player:true},...core.drivers.map(d=>({name:d.name,progress:d.progress,colour:'#ddd'}))].sort((a,b)=>b.progress-a.progress);
    $('normalRaceRows').innerHTML=list.map((d,i)=>`<div class="race-row ${d.player?'player':''}"><div class="race-place">${i+1}${['ST','ND','RD'][i]||'TH'}</div><div class="race-driver">${d.name}<small>${d.player?'YOUR CAR':'3D RIVAL'}</small></div><div class="race-bar"><span style="width:${Math.floor(d.progress*100)}%;background:${d.player?'#ffb52e':'#42b9ff'}"></span></div><div class="race-percent">${Math.floor(d.progress*100)}%</div></div>`).join('');
    $('normalPlayerPosition').textContent=`${list.findIndex(d=>d.player)+1}${['ST','ND','RD'][list.findIndex(d=>d.player)]||'TH'}`;$('normalPlayerProgress').textContent=`${Math.floor(core.playerProgress*100)}%`;
  }
  function stop(){clearInterval(countdown);clearInterval(clockTimer);window.StreetLegendsRace?.stop();}
  function start(){stop();driveButton.click();document.body.classList.add('race-active');result.classList.add('hidden');screen.classList.remove('hidden');$('normalRaceCountdown').classList.remove('hidden');$('normalRaceCountdown').textContent='3';$('normalRaceStatus').textContent='GET READY';
    window.StreetLegendsRace.start({mode:'normal',onFinish:({won})=>{clearInterval(clockTimer);$('normalRaceStatus').textContent=won?'FINISH · 1ST PLACE':'FINISH · RACE COMPLETE';$('normalRaceCountdown').classList.add('hidden');$('normalResultKicker').textContent=won?'RACE VICTORY':'RACE COMPLETE';$('normalResultTitle').textContent=won?'1ST PLACE':'RACE FINISHED';$('normalResultDescription').textContent=won?'Excellent driving. You won the circuit race and earned $350.':'A rival reached the finish first. Learn the corners and try again.';$('normalResultStars').textContent=won?'★★★':'';result.classList.remove('hidden');if(won){cash+=350;updateMoney();saveGarage();}}});draw();let n=3;
    countdown=setInterval(()=>{n--;if(n>0)$('normalRaceCountdown').textContent=String(n);else if(n===0){$('normalRaceCountdown').textContent='GO!';$('normalRaceStatus').textContent='RACE IN PROGRESS';}else{clearInterval(countdown);$('normalRaceCountdown').classList.add('hidden');clockTimer=setInterval(()=>{$('normalRaceClock').textContent=`${String(Math.floor(window.StreetLegendsRace.elapsed/60)).padStart(2,'0')}:${String(Math.floor(window.StreetLegendsRace.elapsed%60)).padStart(2,'0')}`;draw();},100);}},850);
  }
  function exit(){stop();document.body.classList.remove('race-active');screen.classList.add('hidden');result.classList.add('hidden');returnToGarage();}
  button.addEventListener('click',start);$('normalRaceExitButton').addEventListener('click',exit);$('normalRaceContinueButton').addEventListener('click',exit);
  $('returnGarageButton').addEventListener('click',()=>{if(!screen.classList.contains('hidden'))exit();});
})();

addEventListener("resize",()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
});
