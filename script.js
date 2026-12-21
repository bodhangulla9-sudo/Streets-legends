import * as THREE from "three";

/* ==========================================
   STREET LEGENDS - GARAGE UPDATE
   ========================================== */

const game = document.getElementById("game");
const garageScreen = document.getElementById("garageScreen");
const drivingScreen = document.getElementById("drivingScreen");

const moneyEl = document.getElementById("money");

let money = 2500;

const upgrades = {
  engine: 1,
  tyre: 1,
  brake: 1,
  suspension: 1
};

const ownedSkins = new Set(["red"]);
const ownedParts = new Set();

let currentSkin = "red";

const skinColours = {
  red: 0xd93630,
  blue: 0x087be0,
  black: 0x171b20,
  gold: 0xd7a83e,
  white: 0xe8e9e8
};

const paint = new THREE.MeshPhysicalMaterial({
  color: skinColours.red,
  metalness: .72,
  roughness: .22,
  clearcoat: 1,
  clearcoatRoughness: .12
});

function updateMoney() {
  moneyEl.textContent = "$" + money.toLocaleString("en-AU");
}

function purchase(price) {
  if (money < price) {
    alert("Not enough cash! Earn more money by driving.");
    return false;
  }

  money -= price;
  updateMoney();
  return true;
}

/* ==========================================
   THREE.JS SCENE
   ========================================== */

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x171f2b);
scene.fog = new THREE.Fog(0x171f2b, 100, 390);

const camera = new THREE.PerspectiveCamera(
  65, innerWidth / innerHeight, .1, 1000
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

game.prepend(renderer.domElement);

/* Lighting */

scene.add(new THREE.HemisphereLight(0xd9eaff, 0x303b2e, 1.5));

const sun = new THREE.DirectionalLight(0xffe4bb, 2.5);
sun.position.set(-65, 100, 55);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);

Object.assign(sun.shadow.camera, {
  left: -180,
  right: 180,
  top: 180,
  bottom: -180
});

scene.add(sun);

const garageLights = [];

for (const x of [-12, 12]) {
  const light = new THREE.PointLight(0xffd28a, 100, 35);
  light.position.set(x, 9, 0);
  scene.add(light);
  garageLights.push(light);
}

/* ==========================================
   MATERIALS AND HELPERS
   ========================================== */

const materials = {
  grass: new THREE.MeshStandardMaterial({
    color: 0x54734b,
    roughness: 1
  }),

  road: new THREE.MeshStandardMaterial({
    color: 0x242930,
    roughness: .9
  }),

  concrete: new THREE.MeshStandardMaterial({
    color: 0x747d84,
    roughness: .9
  }),

  dark: new THREE.MeshStandardMaterial({
    color: 0x10151a,
    roughness: .8
  }),

  glass: new THREE.MeshPhysicalMaterial({
    color: 0x142c40,
    metalness: .3,
    roughness: .12,
    transmission: .05
  }),

  tyre: new THREE.MeshStandardMaterial({
    color: 0x101214,
    roughness: .95
  }),

  rim: new THREE.MeshStandardMaterial({
    color: 0xb9c4ce,
    metalness: .9,
    roughness: .2
  }),

  yellow: new THREE.MeshStandardMaterial({
    color: 0xffb52e,
    roughness: .6
  })
};

function box(parent, w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  return mesh;
}

function floor(parent, w, d, x, z, material, y = 0) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    material
  );

  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  parent.add(mesh);

  return mesh;
}

/* ==========================================
   GARAGE ENVIRONMENT
   ========================================== */

const garage = new THREE.Group();
scene.add(garage);

floor(garage, 90, 90, 0, 0, materials.dark, -.2);
floor(garage, 70, 55, 0, 0,
  new THREE.MeshStandardMaterial({
    color: 0x343b42,
    roughness: .42,
    metalness: .2
  }), -.15
);

// Garage walls
box(garage, 70, 15, 1, materials.dark, 0, 7.5, -27);
box(garage, 1, 15, 55, materials.dark, -35, 7.5, 0);
box(garage, 1, 15, 55, materials.dark, 35, 7.5, 0);

// Back wall panels
for (let x = -29; x <= 29; x += 8) {
  box(
    garage, 5, 10, .12,
    new THREE.MeshStandardMaterial({
      color: 0x1c2935,
      metalness: .4,
      roughness: .5
    }),
    x, 7, -26.4
  );
}

// Yellow wall strips
box(garage, 70, .18, .2, materials.yellow, 0, 2, -26.25);
box(garage, 70, .18, .2, materials.yellow, 0, 12, -26.25);

// Ceiling beams
for (let x = -30; x <= 30; x += 10) {
  box(garage, .35, .35, 55, materials.rim, x, 14.5, 0);
}

// Garage floor markings
for (let x = -25; x <= 25; x += 10) {
  box(garage, .12, .025, 35, materials.yellow, x, -.12, 0);
}

// Display platform
const platform = new THREE.Mesh(
  new THREE.CylinderGeometry(7.5, 7.5, .4, 64),
  new THREE.MeshStandardMaterial({
    color: 0x171d24,
    metalness: .65,
    roughness: .28
  })
);

platform.position.set(0, .05, 0);
platform.receiveShadow = true;
garage.add(platform);

const platformRing = new THREE.Mesh(
  new THREE.TorusGeometry(7.3, .07, 8, 100),
  materials.yellow
);

platformRing.rotation.x = Math.PI / 2;
platformRing.position.y = .27;
garage.add(platformRing);

// Garage logo
const logoCanvas = document.createElement("canvas");
logoCanvas.width = 1024;
logoCanvas.height = 256;

const ctx = logoCanvas.getContext("2d");
ctx.fillStyle = "#ffb52e";
ctx.font = "900 105px Arial";
ctx.textAlign = "center";
ctx.fillText("STREET LEGENDS", 512, 150);

const logoTexture = new THREE.CanvasTexture(logoCanvas);

const logo = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 5),
  new THREE.MeshBasicMaterial({
    map: logoTexture,
    transparent: true
  })
);

logo.position.set(0, 9, -25.7);
garage.add(logo);

// Garage lights
for (let x = -25; x <= 25; x += 10) {
  const light = new THREE.Mesh(
    new THREE.BoxGeometry(5, .12, .6),
    new THREE.MeshBasicMaterial({ color: 0xffe4b2 })
  );

  light.position.set(x, 14.1, 0);
  garage.add(light);
}

// Workbench
box(garage, 9, 1, 2, materials.concrete, -23, 2, -15);
box(garage, 9, 2, .3, materials.dark, -23, 1, -15.8);

for (let x = -26; x <= -20; x += 2) {
  box(garage, .1, 3, .1, materials.yellow, x, 3.5, -15);
}

/* ==========================================
   CITY ENVIRONMENT
   ========================================== */

const city = new THREE.Group();
scene.add(city);

floor(city, 650, 650, 0, 0, materials.grass, -.2);

function road(w, d, x, z) {
  floor(city, w, d, x, z, materials.road, 0);
}

road(260, 18, 0, 0);
road(18, 210, 0, -105);
road(18, 210, 0, 105);
road(18, 210, -121, 0);
road(18, 210, 121, 0);

const roadLineMat = new THREE.MeshBasicMaterial({
  color: 0xf4c44f
});

for (let x = -122; x <= 122; x += 12) {
  floor(city, 5, .16, x, 0, roadLineMat, .025);
  floor(city, 5, .16, x, -105,
    new THREE.MeshBasicMaterial({ color: 0xffffff }), .025);
  floor(city, 5, .16, x, 105,
    new THREE.MeshBasicMaterial({ color: 0xffffff }), .025);
}

for (let z = -98; z <= 98; z += 12) {
  floor(city, .16, 5, 0, z,
    new THREE.MeshBasicMaterial({ color: 0xffffff }), .025);
  floor(city, .16, 5, -121, z,
    new THREE.MeshBasicMaterial({ color: 0xffffff }), .025);
  floor(city, .16, 5, 121, z,
    new THREE.MeshBasicMaterial({ color: 0xffffff }), .025);
}

// Buildings
const buildingMaterials = [
  0x596a78, 0x7e858c, 0x52616c,
  0x8a7868, 0x65736e
].map(color => new THREE.MeshStandardMaterial({
  color,
  roughness: .8
}));

const windowMat = new THREE.MeshStandardMaterial({
  color: 0x9ec7df,
  emissive: 0x24445b,
  emissiveIntensity: .35,
  roughness: .3
});

for (let gx = -4; gx <= 4; gx++) {
  for (let gz = -4; gz <= 4; gz++) {
    const x = gx * 55 + (Math.random() - .5) * 10;
    const z = gz * 55 + (Math.random() - .5) * 10;

    if (Math.abs(x) < 155 && Math.abs(z) < 145) continue;

    const w = 24 + Math.random() * 13;
    const h = 18 + Math.random() * 48;
    const d = 23 + Math.random() * 13;

    box(
      city, w, h, d,
      buildingMaterials[
        Math.floor(Math.random() * buildingMaterials.length)
      ],
      x, h / 2, z
    );

    for (let y = 4; y < h - 2; y += 4) {
      for (let wx = -w / 2 + 3; wx < w / 2 - 2; wx += 5) {
        box(city, 1.7, 1.2, .06, windowMat,
          x + wx, y, z + d / 2 + .04);
      }
    }
  }
}

// Trees outside the circuit
const treeTrunk = new THREE.MeshStandardMaterial({
  color: 0x59432e
});

const treeLeaves = new THREE.MeshStandardMaterial({
  color: 0x28603c,
  roughness: 1
});

for (let i = 0; i < 65; i++) {
  const x = (Math.random() - .5) * 540;
  const z = (Math.random() - .5) * 540;

  if (Math.abs(x) < 150 && Math.abs(z) < 135) continue;

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(.22, .3, 2, 8),
    treeTrunk
  );

  trunk.position.set(x, 1, z);
  city.add(trunk);

  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 10, 8),
    treeLeaves
  );

  crown.position.set(x, 3, z);
  crown.castShadow = true;
  city.add(crown);
}

/* ==========================================
   PLAYER CAR
   ========================================== */

const car = new THREE.Group();
scene.add(car);

// Main body
box(car, 2.1, .55, 4.5, paint, 0, .78, 0);

// Lower body
box(car, 2.15, .25, 3.8, materials.dark, 0, .52, 0);

// Bonnet
box(car, 1.98, .18, 1.35, paint, 0, 1.02, 1.35);

// Rear deck
box(car, 1.95, .16, 1, paint, 0, 1.04, -1.55);

// Cabin
const cabin = new THREE.Mesh(
  new THREE.BoxGeometry(1.65, .65, 2),
  materials.glass
);

cabin.position.set(0, 1.38, -.22);
cabin.castShadow = true;
car.add(cabin);

// Roof
box(car, 1.5, .12, 1.6, paint, 0, 1.72, -.25);

// Front bumper
box(car, 2.1, .22, .2, materials.dark, 0, .48, 2.23);

// Rear bumper
box(car, 2.1, .22, .2, materials.dark, 0, .48, -2.23);

// Spoiler
const spoiler = new THREE.Group();
car.add(spoiler);

box(spoiler, 1.8, .12, .35, materials.dark, 0, 1.42, -2.1);
box(spoiler, .12, .48, .12, materials.dark, -.65, 1.18, -2.1);
box(spoiler, .12, .48, .12, materials.dark, .65, 1.18, -2.1);
spoiler.visible = false;

// Wheels
const wheels = [];
const frontWheels = [];

for (const x of [-1.05, 1.05]) {
  for (const z of [-1.45, 1.45]) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(x, .43, z);
    car.add(wheelGroup);

    const tyre = new THREE.Mesh(
      new THREE.CylinderGeometry(.4, .4, .28, 32),
      materials.tyre
    );

    tyre.rotation.z = Math.PI / 2;
    tyre.castShadow = true;
    wheelGroup.add(tyre);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(.25, .25, .3, 24),
      materials.rim
    );

    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(rim);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(.08, .08, .32, 16),
      materials.dark
    );

    hub.rotation.z = Math.PI / 2;
    wheelGroup.add(hub);

    wheels.push(wheelGroup);

    if (z > 0) frontWheels.push(wheelGroup);
  }
}

// Headlights
const headlightMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  emissive: 0xffedca,
  emissiveIntensity: 2
});

for (const x of [-.7, .7]) {
  box(car, .45, .17, .06,
    headlightMaterial, x, .92, 2.27);

  box(car, .4, .14, .06,
    new THREE.MeshStandardMaterial({
      color: 0xb40012,
      emissive: 0x7d0008
    }), x, .85, -2.27);
}

// Underglow
const underglow = new THREE.PointLight(0x168aff, 0, 7);
underglow.position.set(0, .2, 0);
car.add(underglow);

// Damage scratches
const damageMarks = [];

for (let i = 0; i < 6; i++) {
  const mark = box(
    car, .25, .025, .05,
    new THREE.MeshStandardMaterial({ color: 0x171717 }),
    (Math.random() - .5) * 1.5,
    .95,
    (Math.random() - .5) * 3
  );

  mark.visible = false;
  damageMarks.push(mark);
}

// Smoke
const smoke = new THREE.Group();
scene.add(smoke);

for (let i = 0; i < 6; i++) {
  const puff = new THREE.Mesh(
    new THREE.SphereGeometry(.25 + i * .07, 8, 6),
    new THREE.MeshBasicMaterial({
      color: 0x888888,
      transparent: true,
      opacity: .2
    })
  );

  puff.position.set(0, 1 + i * .3, -2.6);
  smoke.add(puff);
}

smoke.visible = false;

/* ==========================================
   CUSTOMISATION
   ========================================== */

function applySkin(skin) {
  if (!skinColours[skin]) return;

  currentSkin = skin;
  paint.color.setHex(skinColours[skin]);

  document.querySelectorAll(".skin-buy").forEach(button => {
    const id = button.dataset.skin;

    if (ownedSkins.has(id)) {
      button.textContent =
        id === currentSkin ? "EQUIPPED" : "EQUIP";

      button.classList.toggle("owned", id === currentSkin);
    }
  });
}

function buySkin(button) {
  const skin = button.dataset.skin;
  const price = Number(button.dataset.price);

  if (ownedSkins.has(skin)) {
    applySkin(skin);
    return;
  }

  if (!purchase(price)) return;

  ownedSkins.add(skin);
  applySkin(skin);
}

document.querySelectorAll(".skin-buy").forEach(button => {
  button.addEventListener("click", () => buySkin(button));
});

// Upgrade prices increase with each level
function buyUpgrade(type, button) {
  const price = 500 * upgrades[type];

  if (!purchase(price)) return;

  upgrades[type]++;

  document.getElementById(type + "Level").textContent =
    upgrades[type];

  button.textContent = "UPGRADE · $" +
    (500 * upgrades[type]).toLocaleString("en-AU");

  updatePerformance();
}

function updatePerformance() {
  // Performance values are applied in the driving physics.
}

for (const type of Object.keys(upgrades)) {
  const button = document.getElementById(type + "Buy");

  button.addEventListener("click", () => {
    buyUpgrade(type, button);
  });
}

// Parts
document.querySelectorAll(".part-buy").forEach(button => {
  button.addEventListener("click", () => {
    const part = button.dataset.part;
    const price = Number(button.dataset.price);

    if (ownedParts.has(part)) {
      return;
    }

    if (!purchase(price)) return;

    ownedParts.add(part);
    button.textContent = "OWNED";
    button.classList.add("owned");

    if (part === "spoiler") {
      spoiler.visible = true;
    }

    if (part === "rims") {
      wheels.forEach(wheel => {
        wheel.children[1].material = new THREE.MeshStandardMaterial({
          color: 0xffb52e,
          metalness: .9,
          roughness: .2
        });
      });
    }

    if (part === "underglow") {
      underglow.intensity = 5;
    }
  });
});

// Garage tabs
document.querySelectorAll(".tab-button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab-button").forEach(tab =>
      tab.classList.remove("active")
    );

    document.querySelectorAll(".shop-tab").forEach(tab =>
      tab.classList.remove("active")
    );

    button.classList.add("active");

    const tabName = button.dataset.tab;
    document.getElementById(tabName + "Tab").classList.add("active");
  });
});

updateMoney();
applySkin("red");

/* ==========================================
   GAME STATE AND CONTROLS
   ========================================== */

let driving = false;
let firstPerson = false;
let automatic = true;
let manualGear = 1;

let speed = 0;
let heading = Math.PI / 2;
let steering = 0;
let condition = 100;
let damageCooldown = 0;
let driftAmount = 0;

const keys = {};

const speedEl = document.getElementById("speed");
const gearEl = document.getElementById("gear");
const conditionEl = document.getElementById("condition");
const conditionLabel = document.getElementById("conditionLabel");
const damageBar = document.getElementById("damageBar");

const cameraButton = document.getElementById("cameraButton");
const transmissionButton =
  document.getElementById("transmissionButton");

function toggleCamera() {
  firstPerson = !firstPerson;

  cameraButton.textContent =
    `CAMERA · ${firstPerson ? "FIRST" : "THIRD"} PERSON (C)`;
}

function toggleTransmission() {
  automatic = !automatic;

  transmissionButton.textContent =
    `TRANSMISSION · ${automatic ? "AUTOMATIC" : "MANUAL"} (M)`;
}

cameraButton.addEventListener("click", toggleCamera);
transmissionButton.addEventListener("click", toggleTransmission);

addEventListener("keydown", event => {
  keys[event.code] = true;

  if ([
    "ArrowUp", "ArrowDown", "ArrowLeft",
    "ArrowRight", "Space"
  ].includes(event.code)) {
    event.preventDefault();
  }

  if (event.repeat) return;

  if (event.code === "KeyC" && driving) toggleCamera();
  if (event.code === "KeyM" && driving) toggleTransmission();
  if (event.code === "KeyR" && driving) resetCar();

  if (!automatic && event.code === "ShiftLeft") {
    manualGear = Math.min(6, manualGear + 1);
  }

  if (!automatic && event.code === "ControlLeft") {
    manualGear = Math.max(1, manualGear - 1);
  }
});

addEventListener("keyup", event => {
  keys[event.code] = false;
});

addEventListener("blur", () => {
  Object.keys(keys).forEach(key => keys[key] = false);
});

/* ==========================================
   DAMAGE SYSTEM
   ========================================== */

function updateDamageUI() {
  const value = Math.max(0, Math.round(condition));

  conditionEl.textContent = value + "%";
  damageBar.style.width = value + "%";

  const label =
    value > 80 ? "Excellent" :
    value > 55 ? "Good" :
    value > 30 ? "Worn" : "Critical";

  conditionLabel.textContent = label;

  conditionLabel.style.color =
    value > 55 ? "#69e2a0" :
    value > 30 ? "#ffc45a" : "#ff6868";

  damageBar.style.background =
    value > 55
      ? "linear-gradient(90deg,#48d88a,#b7e86a)"
      : value > 30
        ? "#ffc45a"
        : "#ff555d";

  damageMarks.forEach((mark, index) => {
    mark.visible = condition < 85 - index * 5;
  });

  smoke.visible = condition < 35;
}

function applyImpact(amount) {
  if (damageCooldown > 0) return;

  condition = Math.max(0, condition - amount);
  speed *= .55;

  damageCooldown = .9;

  updateDamageUI();
}

/* ==========================================
   DRIVING PHYSICS
   ========================================== */

const obstacles = [];

function createBarrier(x, z, width, depth) {
  const barrier = box(
    city, width, 1.2, depth,
    new THREE.MeshStandardMaterial({
      color: 0xd5d9de,
      roughness: .8
    }),
    x, .6, z
  );

  box(
    city, width + .05, .18, depth + .05,
    materials.yellow,
    x, 1.15, z
  );

  obstacles.push(barrier);
}

createBarrier(0, -116, 270, 1.3);
createBarrier(0, 116, 270, 1.3);
createBarrier(-132, 0, 1.3, 230);
createBarrier(132, 0, 1.3, 230);

function currentGear() {
  if (speed < -.8) return "R";

  if (automatic) {
    return speed < 9 ? 1 :
      speed < 18 ? 2 :
      speed < 29 ? 3 :
      speed < 41 ? 4 : 5;
  }

  return manualGear;
}

function resetCar() {
  car.position.set(-105, 0, 0);

  heading = Math.PI / 2;
  car.rotation.y = heading;

  speed = 0;
  steering = 0;
  driftAmount = 0;
}

function updateCar(dt) {
  if (!driving) return;

  const forward = keys.KeyW || keys.ArrowUp;
  const reverse = keys.KeyS || keys.ArrowDown;
  const left = keys.KeyA || keys.ArrowLeft;
  const right = keys.KeyD || keys.ArrowRight;
  const handbrake = keys.Space;

  const throttle = forward ? 1 : 0;
  const brake = reverse ? 1 : 0;

  const gearRatio = automatic
    ? 1
    : ([0, 1, .82, .68, .56, .47, .4][manualGear] || 1);

  const damagePower = .55 + (condition / 100) * .45;

  const enginePower = 1 + (upgrades.engine - 1) * .12;
  const brakePower = 30 + (upgrades.brake - 1) * 4;
  const tyreGrip = 1 + (upgrades.tyre - 1) * .12;
  const suspensionGrip = 1 + (upgrades.suspension - 1) * .06;

  const acceleration = 19 * enginePower;
  const rollingDrag = .55;

  if (throttle) {
    if (speed < 0) {
      speed = Math.min(0, speed + brakePower * dt);
    } else {
      speed += acceleration * gearRatio * damagePower * dt;
    }
  } else if (brake) {
    if (speed > 0) {
      speed = Math.max(0, speed - brakePower * dt);
    } else {
      speed -= acceleration * .58 * dt;
    }
  } else {
    const drag = rollingDrag + Math.abs(speed) * .055;

    speed = Math.sign(speed) *
      Math.max(0, Math.abs(speed) - drag * dt);
  }

  const speedLimit =
    (automatic ? 54 :
      ([0, 14, 23, 32, 42, 50, 56][manualGear] || 54))
    * damagePower;

  speed = THREE.MathUtils.clamp(speed, -12, speedLimit);

  if (handbrake) {
    speed *= Math.pow(.985, dt * 60);
  }

  // Sharper steering response
  const steerInput =
    (left ? 1 : 0) - (right ? 1 : 0);

  steering = THREE.MathUtils.damp(
    steering,
    steerInput,
    16,
    dt
  );

  const speedFactor = THREE.MathUtils.clamp(
    Math.abs(speed) / 12, .12, 1
  );

  const driftGrip = handbrake ? .48 : 1;
  const steerRate =
    2.05 * (.35 + .65 * speedFactor) *
    driftGrip * tyreGrip * suspensionGrip;

  heading +=
    steering * steerRate * dt * (speed >= 0 ? 1 : -1);

  driftAmount = THREE.MathUtils.damp(
    driftAmount,
    handbrake && Math.abs(speed) > 8 ? steering : 0,
    3,
    dt
  );

  const forwardDirection = new THREE.Vector3(
    Math.sin(heading),
    0,
    Math.cos(heading)
  );

  const sidewaysDirection = new THREE.Vector3(
    Math.cos(heading),
    0,
    -Math.sin(heading)
  );

  car.position.addScaledVector(
    forwardDirection,
    speed * dt
  );

  // Visual drift slide
  car.position.addScaledVector(
    sidewaysDirection,
    driftAmount * Math.abs(speed) * .08 * dt
  );

  car.rotation.y = heading;
  car.rotation.z = THREE.MathUtils.damp(
    car.rotation.z,
    -steering * Math.min(Math.abs(speed) / 35, .12),
    5,
    dt
  );

  // Wheel rotation
  wheels.forEach(wheel => {
    wheel.rotation.x += speed * dt * 1.7;
  });

  frontWheels.forEach(wheel => {
    wheel.rotation.y = steering * .38;
  });

  // Collision boundaries
  const px = car.position.x;
  const pz = car.position.z;

  if (
    Math.abs(px) > 158 ||
    Math.abs(pz) > 143
  ) {
    applyImpact(5);

    car.position.x = THREE.MathUtils.clamp(px, -158, 158);
    car.position.z = THREE.MathUtils.clamp(pz, -143, 143);
    speed *= .6;
  }

  // Actual barrier collisions only.
  // Grass contact does not cause vehicle damage.
  for (const obstacle of obstacles) {
    const dx = car.position.x - obstacle.position.x;
    const dz = car.position.z - obstacle.position.z;

    if (
      Math.abs(dx) < 3.5 &&
      Math.abs(dz) < 3.2
    ) {
      applyImpact(9);

      car.position.addScaledVector(
        forwardDirection,
        -1.5
      );

      break;
    }
  }

  damageCooldown = Math.max(0, damageCooldown - dt);

  speedEl.textContent = Math.round(Math.abs(speed) * 3.6);
  gearEl.textContent = currentGear();
}

/* ==========================================
   CAMERA
   ========================================== */

function updateCamera(dt) {
  let desired;
  let target;

  if (!driving) {
    desired = new THREE.Vector3(11, 7, 13);
    target = new THREE.Vector3(0, 1, 0);
  } else {
    const forward = new THREE.Vector3(
      Math.sin(heading), 0, Math.cos(heading)
    );

    if (firstPerson) {
      desired = car.position.clone()
        .add(new THREE.Vector3(0, 1.48, 0))
        .add(forward.clone().multiplyScalar(.55));

      target = desired.clone()
        .add(forward.clone().multiplyScalar(28));
    } else {
      desired = car.position.clone()
        .add(new THREE.Vector3(0, 5.4, 0))
        .add(forward.clone().multiplyScalar(-9.5));

      target = car.position.clone()
        .add(new THREE.Vector3(0, 1, 0))
        .add(forward.clone().multiplyScalar(5.5));
    }
  }

  camera.position.lerp(
    desired,
    1 - Math.pow(.001, dt)
  );

  camera.lookAt(target);

  smoke.position.copy(car.position);
  smoke.rotation.y = heading;
}

/* ==========================================
   GARAGE / CITY TRANSITION
   ========================================== */

function enterCity() {
  driving = true;

  garageScreen.classList.add("hidden");
  drivingScreen.classList.remove("hidden");

  city.visible = true;
  garage.visible = false;

  car.position.set(-105, 0, 0);
  heading = Math.PI / 2;
  car.rotation.y = heading;

  speed = 0;
  steering = 0;

  camera.position.set(-110, 7, 10);
}

function returnToGarage() {
  driving = false;

  drivingScreen.classList.add("hidden");
  garageScreen.classList.remove("hidden");

  city.visible = false;
  garage.visible = true;

  speed = 0;
  steering = 0;

  camera.position.set(11, 7, 13);
}

document.getElementById("driveButton")
  .addEventListener("click", enterCity);

document.getElementById("returnGarageButton")
  .addEventListener("click", returnToGarage);

/* ==========================================
   INITIALISE
   ========================================== */

garage.visible = true;
city.visible = false;

car.position.set(0, .3, 0);
car.rotation.y = Math.PI / 4;

updateDamageUI();

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), .04);

  updateCar(dt);
  updateCamera(dt);

  renderer.render(scene, camera);
}

animate();

// Hide loading screen
document.getElementById("loading")
  .classList.add("hidden");

setTimeout(() => {
  document.getElementById("loading")?.remove();
}, 650);

// Resize
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
});


