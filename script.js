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
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
document.getElementById("game").prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe9f5ff, 0x53614e, 1.65));
const sun = new THREE.DirectionalLight(0xffedcf, 2.25);
sun.position.set(-55, 85, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -145, right: 145, top: 145, bottom: -145 });
scene.add(sun);

const mats = {
  grass: new THREE.MeshStandardMaterial({ color: 0x58734e, roughness: 1 }),
  asphalt: new THREE.MeshStandardMaterial({ color: 0x252a30, roughness: 0.96 }),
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
const wheelMeshes=[];
for(const x of [-1.05,1.05]) for(const z of [-1.35,1.35]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.4,.4,.27,20),tyreMat);
  wheel.rotation.z=Math.PI/2;wheel.position.set(x,.43,z);wheel.castShadow=true;car.add(wheel);wheelMeshes.push(wheel);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.285,16),rimMat);
  rim.rotation.z=Math.PI/2;rim.position.copy(wheel.position);car.add(rim);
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
  steering=THREE.MathUtils.damp(steering,steerInput,.12,dt);
  const speedFactor=THREE.MathUtils.clamp(Math.abs(speed)/8,0,1);
  const grip=handbrake?.58:1;
  const steerRate=1.35*(.25+.75*speedFactor)*grip;
  heading+=steering*steerRate*dt*(speed>=0?1:-1);

  const forwardDir=new THREE.Vector3(Math.sin(heading),0,Math.cos(heading));
  car.position.addScaledVector(forwardDir,speed*dt);
  car.rotation.y=heading;
  wheelMeshes.forEach(w=>w.rotation.x+=speed*dt*1.7);
  // Small steering visual on the front wheels.
  wheelMeshes[0].rotation.y=steering*.22;wheelMeshes[1].rotation.y=steering*.22;

  // Soft circuit limits and impact feedback.
  const px=car.position.x,pz=car.position.z;
  if(Math.abs(px)>158||Math.abs(pz)>143){applyImpact(2.5);car.position.x=THREE.MathUtils.clamp(px,-158,158);car.position.z=THREE.MathUtils.clamp(pz,-143,143);speed*=.7;}
  for(const obj of obstacles){
    const dx=car.position.x-obj.position.x,dz=car.position.z-obj.position.z;
    if(Math.abs(dx)<3.5&&Math.abs(dz)<3.2){applyImpact(8);car.position.addScaledVector(forwardDir,-1.5);break;}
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
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  updateCar(dt);updateCamera(dt);renderer.render(scene,camera);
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

addEventListener("resize",()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
});
