import * as THREE from "three";
import { createIslandLife } from './island-life.js?v=20261025-1';
import { createContactGate } from './island-contact.js?v=20261025-1';
import { createPalmTree } from './island-trees.js?v=20261025-1';
import { createFolkloreCharacter, animateFolkloreCharacter } from './folklore-characters.js?v=20261031-2';
import { createVillageHead } from './village-character-head.js?v=20261031-2';

const DATA_URL = "data/creatures.csv";
const WORLD_RADIUS_X = 25;
const WORLD_RADIUS_Z = 22;
const MOVE_SPEED = 4.5;
const MEET_DISTANCE = 4.2;
const CHARACTER_STYLE_KEY = "thai-mythidex-character-style";
const CAST_PREVIEW = new URLSearchParams(window.location.search).has("cast-preview");

function savedCharacterStyle() {
  try {
    return window.localStorage.getItem(CHARACTER_STYLE_KEY) === "boxy" ? "boxy" : "rounded";
  } catch {
    return "rounded";
  }
}

const worldCreatureSpots = {
  mekhala: [9, -8], ramasura: [15, -6], arjuna: [6, -13],
  macchanu: [-8, -1],
  chalawan: [-14, 3],
  "phra-aphai-mani": [12, 4],
  "nang-phisua-samut": [27, 10],
  "phra-lo": [-7, -14],
  "phra-phuean-phaeng": [-13, -12],
  manora: [5, 15],
  suthon: [10, 17],
  "luang-pu-thuad": [15, 13],
};

const previewCreatureSpots = {
  mekhala: [-5.5,-11], ramasura: [0,-11], arjuna: [5.5,-11],
  macchanu: [-5.5,-5.5], chalawan: [0,-5.5], 'phra-aphai-mani': [5.5,-5.5],
  'nang-phisua-samut': [-5.5,0], 'phra-lo': [0,0], 'phra-phuean-phaeng': [5.5,0],
  manora: [-5.5,5.5], suthon: [0,5.5], 'luang-pu-thuad': [5.5,5.5],
};

const creatureSpots = CAST_PREVIEW ? previewCreatureSpots : worldCreatureSpots;

const regionCenters = [
  { name: "Celestial Realm", x: 12, z: -11, radius: 10 },
  { name: "Central Thailand", x: -10, z: 1, radius: 9 },
  { name: "Eastern / Gulf Coast", x: 18, z: 7, radius: 12 },
  { name: "Northern Thailand", x: -9, z: -13, radius: 10 },
  { name: "Southern Thailand", x: 9, z: 15, radius: 10 },
];

const ui = {
  world: document.querySelector("#world"),
  loading: document.querySelector("#loading"),
  error: document.querySelector("#error-message"),
  found: document.querySelector("#found-count"),
  total: document.querySelector("#total-count"),
  region: document.querySelector("#region-name"),
  regionKicker: document.querySelector("#region-kicker"),
  quest: document.querySelector("#quest-text"),
  meet: document.querySelector("#meet-button"),
  nearbyName: document.querySelector("#nearby-name"),
  reset: document.querySelector("#reset-button"),
  music: document.querySelector("#music-button"),
  characterStyle: document.querySelector("#character-style-button"),
  characterStyleIcon: document.querySelector("#character-style-icon"),
  characterStyleName: document.querySelector("#character-style-name"),
  help: document.querySelector("#help-button"),
  helpDialog: document.querySelector("#help-dialog"),
  closeHelp: document.querySelector("#close-help"),
  dialog: document.querySelector("#legend-dialog"),
  dialogContent: document.querySelector("#legend-content"),
  closeDialog: document.querySelector("#close-dialog"),
};

const state = {
  creatures: [],
  sprites: [],
  found: new Set(),
  nearby: null,
  activeRegion: "",
  keys: new Set(),
  touch: new Set(),
  started: false,
  characterStyle: savedCharacterStyle(),
};

const soundtrack = {
  context: null,
  master: null,
  timer: null,
  nextTime: 0,
  step: 0,
};

let scene;
let camera;
let renderer;
let player;
let clock;
let islandLife;
const obstacles = [];
const encounterGate = createContactGate(0.85);

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && inQuotes && next === '"') {
      field += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }

  const headers = rows.shift().map((header) => header.trim());
  return rows.map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] || ""])),
  );
}

function seededNoise(x, z) {
  const value = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function biomeAt(x, z) {
  if (z < -7) return "north";
  if (x > 7 && z < 11) return "coast";
  if (z > 9) return "south";
  return "central";
}

function terrainHeight(x, z) {
  const north = THREE.MathUtils.smoothstep(-z, 5, 20);
  const shore = THREE.MathUtils.smoothstep(Math.hypot(x / 25, z / 22), 0.78, 1);
  const coast = THREE.MathUtils.smoothstep(x, 6, 18);
  return (0.62 + north * 1.8 + Math.sin(x * 0.22) * 0.12 + Math.cos(z * 0.24) * 0.12) * (1-shore*0.86) - coast*0.14;
}

function groundHeight(x, z) {
  if (isOnPier(x,z)) return 0.07;
  if ([-5,1].some(cz => Math.abs(z-cz)<1 && Math.abs(x-(-11+Math.sin(cz*0.42)*1.25))<1.87)) return terrainHeight(x,z)+0.185;
  return terrainHeight(x, z);
}

function isOnIsland(x, z) {
  const ellipse = (x * x) / (WORLD_RADIUS_X * WORLD_RADIUS_X) + (z * z) / (WORLD_RADIUS_Z * WORLD_RADIUS_Z);
  return ellipse < 0.93;
}

function isOnPier(x, z) {
  if (x < 14.5 || x > 25.7) return false;
  const pierCenterZ = 6.9 + (x - 14.5) * 0.24;
  return Math.abs(z - pierCenterZ) < 1.25;
}

function isWalkable(x, z) {
  if (!isOnIsland(x, z) && !isOnPier(x, z)) return false;
  if (obstacles.some(o => Math.hypot(x-o.x,z-o.z)<o.radius+0.24)) return false;
  // Two wooden crossings connect the riverbanks; banks remain approachable.
  if (z > -6 && z < 10 && Math.abs(x-(-11+Math.sin(z*0.42)*1.25))<1.1 && Math.abs(z-1)>1.2 && Math.abs(z+5)>1.2) return false;
  return true;
}

function material(color, roughness = 0.9) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
}

function addMesh(geometry, meshMaterial, x, y, z, parent = scene) {
  const mesh = new THREE.Mesh(geometry, meshMaterial);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildWorld() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb6dfde);
  scene.fog = new THREE.Fog(0xb6dfde, 42, 95);

  camera = new THREE.OrthographicCamera(-14, 14, 9, -9, 0.1, 120);
  camera.position.set(17, 22, 17);
  camera.lookAt(0, 0, 0);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  ui.world.appendChild(renderer.domElement);

  const hemisphere = new THREE.HemisphereLight(0xfff6e5, 0x628c79, 2.2);
  scene.add(hemisphere);

  const sunlight = new THREE.DirectionalLight(0xffefd4, 2.5);
  sunlight.position.set(-16, 28, 12);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048);
  sunlight.shadow.camera.left = -34;
  sunlight.shadow.camera.right = 34;
  sunlight.shadow.camera.top = 34;
  sunlight.shadow.camera.bottom = -34;
  sunlight.shadow.bias = -0.0008;
  sunlight.shadow.normalBias = 0.035;
  sunlight.shadow.radius = 3;
  scene.add(sunlight);

  const water = addMesh(
    new THREE.CylinderGeometry(90, 90, 0.7, 96),
    new THREE.MeshPhysicalMaterial({
      color: 0x65bbbe,
      roughness: 0.38,
      metalness: 0.05,
      transparent: true,
      opacity: 0.9,
    }),
    0,
    -0.25,
    0,
  );
  water.receiveShadow = true;

  buildTerrain();
  buildRiver();
  if (!CAST_PREVIEW) addEnvironmentDetails();
  player = createPlayer();
  const playerStart = new URLSearchParams(location.search).has("meru-preview") ? [10,-4] : CAST_PREVIEW ? [-11, 9] : [-5, 1];
  player.position.set(playerStart[0], groundHeight(playerStart[0], playerStart[1]) + 1.22, playerStart[1]);
  scene.add(player);
  islandLife = createIslandLife({ THREE, scene, state, player, groundHeight, isOnIsland, noise: seededNoise, sunlight, hemisphere });
  clock = new THREE.Clock();
}

function buildTerrain() {
  const geometry = new THREE.PlaneGeometry(50,44,100,88);
  geometry.rotateX(-Math.PI/2);
  const positions=geometry.attributes.position, colors=[];
  const grass=new THREE.Color(0x93bf79), north=new THREE.Color(0x749e79), sand=new THREE.Color(0xe9d5a4);
  for(let i=0;i<positions.count;i++) {
    const x=positions.getX(i), z=positions.getZ(i), radius=Math.hypot(x/25,z/22);
    positions.setY(i,radius>1 ? -0.65 : terrainHeight(x,z)+0.55);
    const c=grass.clone().lerp(north,THREE.MathUtils.smoothstep(-z,6,18));
    c.lerp(sand,Math.max(THREE.MathUtils.smoothstep(radius,0.85,0.98),THREE.MathUtils.smoothstep(x,7,17)*(1-THREE.MathUtils.smoothstep(z,9,13))));
    c.multiplyScalar(0.98+Math.sin(x*1.1+z*0.7)*0.018);
    colors.push(c.r,c.g,c.b);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  const terrain=addMesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),0,0,0);terrain.castShadow=false;
  buildPaths();
}

function buildPaths() {
  const trails = [ [[-14,1],[-5,3],[2,3],[12,4],[17,7]], [[-5,3],[-4,-4],[-7,-11],[-10,-14]], [[-5,3],[0,7],[5,12],[10,16]] ];
  for(const trail of trails) {
    const curve=new THREE.CatmullRomCurve3(trail.map(([x,z])=>new THREE.Vector3(x,0,z)));
    const points=curve.getPoints(90),vertices=[],indices=[];
    points.forEach((p,i)=>{const tangent=curve.getTangent(i/90);const side=new THREE.Vector3(-tangent.z,0,tangent.x).multiplyScalar(0.72);for(const sign of [-1,1]){const x=p.x+side.x*sign,z=p.z+side.z*sign;vertices.push(x,groundHeight(x,z)+0.57,z);}if(i<90){const a=i*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
    const path=addMesh(g,material(0xe4cc9e),0,0,0);path.castShadow=false;path.material.side=THREE.DoubleSide;
  }
}

function buildRiver() {
  const vertices=[], indices=[];
  for(let i=0;i<=100;i++) {
    const z=-7+i*0.18, x=-11+Math.sin(z*0.42)*1.25;
    const width=1.5*Math.sqrt(Math.max(0,Math.min(1,i/9,(100-i)/9)));
    for(const side of [-1,1]) {
      const px=x+side*width;
      vertices.push(px,terrainHeight(px,z)+0.59,z);
    }
    if(i<100) {const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const river=addMesh(geometry,new THREE.MeshStandardMaterial({color:0x78c5c5,roughness:0.3,side:THREE.DoubleSide}),0,0,0);
  river.castShadow=false;
  [-5,1].forEach(z=>{
    const x=-11+Math.sin(z*0.42)*1.25, y=terrainHeight(x,z)+0.67;
    const wood=material(0xb99467),rail=material(0x8c6d4f);
    for(let i=0;i<11;i++) addMesh(new THREE.BoxGeometry(0.34,0.13,2),wood,x+(i-5)*0.34,y,z);
    for(const side of [-1,1]) {
      addMesh(new THREE.BoxGeometry(3.9,0.1,0.1),rail,x,y+0.66,z+side*0.95);
      for(const offset of [-1.6,0,1.6]) addMesh(new THREE.CylinderGeometry(0.065,0.08,0.85,8),rail,x+offset,y+0.32,z+side*0.95);
    }
  });
}

function createTree(x, z, kind = "round", scale = 1) {
  const y = groundHeight(x, z) + 0.55;
  const tree = new THREE.Group();
  if (kind === 'palm') {
    const palm=createPalmTree();palm.scale.setScalar(scale);tree.add(palm);
  } else if(kind === 'pine') {
    addMesh(new THREE.CylinderGeometry(0.13*scale,0.22*scale,1.6*scale,16),material(0x987652),0,0.8*scale,0,tree);
    for(let level=0;level<3;level++) {
      const r=(1.12-level*0.23)*scale;
      const profile=[[0,0],[r*0.84,0],[r,0.08*scale],[r*0.92,0.21*scale],[r*0.5,0.78*scale],[r*0.18,1.28*scale],[0,1.55*scale]];
      addMesh(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),24),material([0x54866a,0x639774,0x79a781][level]),0,(0.7+level*0.62)*scale,0,tree);
    }
  } else {
    addMesh(new THREE.CylinderGeometry(0.16*scale,0.24*scale,1.6*scale,16),material(0x987652),0,0.8*scale,0,tree);
    [[0,2.35,0,1.2],[-0.65,1.98,0.18,0.87],[0.65,2.14,0.08,0.88],[0,2,-0.6,0.9]].forEach(([a,b,c,r],i)=>{
      const crown=addMesh(new THREE.SphereGeometry(r*scale,24,16),material([0x70a76c,0x64965b,0x87b675,0x6ba371][i]),a*scale,b*scale,c*scale,tree);crown.scale.y=0.9;
    });
    if(seededNoise(x,z)>0.5) for(const side of [-1,1]) addMesh(new THREE.SphereGeometry(0.16*scale,10,8),material(0xf0b752),side*0.62*scale,1.77*scale,0.67*scale,tree);
  }

  tree.position.set(x, y, z);
  scene.add(tree);
  obstacles.push({x,z,radius:0.27*scale});
}

function createRock(x, z, color = 0x8b877c, scale = 1) {
  const rock = addMesh(new THREE.DodecahedronGeometry(0.52 * scale, 0), material(color), x, groundHeight(x, z) + 0.8 * scale, z);
  rock.scale.y = 0.75;
  rock.rotation.y = seededNoise(x, z) * Math.PI;
}

function createLantern(x, z) {
  const y = groundHeight(x, z) + 0.62;
  const lantern = new THREE.Group();
  addMesh(new THREE.CylinderGeometry(0.07, 0.1, 1.05, 6), material(0x3b2b27), 0, 0.52, 0, lantern);
  const glow = addMesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), material(0xffbf3d), 0, 1.05, 0, lantern);
  glow.material.emissive = new THREE.Color(0xff8a1d);
  glow.material.emissiveIntensity = 1.2;
  lantern.position.set(x, y, z);
  scene.add(lantern);
}

function createStupa(parent, x, z, scale = 1) {
  const gold = material(0xe8b52d);
  addMesh(new THREE.CylinderGeometry(0.9 * scale, 1.15 * scale, 0.45 * scale, 12), gold, x, 0.42 * scale, z, parent);
  addMesh(new THREE.CylinderGeometry(0.72 * scale, 0.9 * scale, 0.45 * scale, 12), material(0xf7d76b), x, 0.82 * scale, z, parent);
  addMesh(new THREE.SphereGeometry(0.65 * scale, 12, 8), material(0xf0c64f), x, 1.28 * scale, z, parent);
  addMesh(new THREE.ConeGeometry(0.48 * scale, 1.7 * scale, 12), gold, x, 2.3 * scale, z, parent);
  for (let level = 0; level < 3; level += 1) {
    addMesh(
      new THREE.TorusGeometry((0.35 - level * 0.07) * scale, 0.055 * scale, 6, 16),
      material(0xffe59a),
      x,
      (2.86 + level * 0.2) * scale,
      z,
      parent,
    ).rotation.x = Math.PI / 2;
  }
  addMesh(new THREE.ConeGeometry(0.09 * scale, 0.7 * scale, 6), material(0xc93e32), x, 3.55 * scale, z, parent);
}

function createTempleComplex(x, z, scale = 1) {
  const y = groundHeight(x, z) + 0.62;
  const temple = new THREE.Group();
  const ivory = material(0xfff1d2);
  const red = material(0xb93632);
  const gold = material(0xf2c34b);
  const jade = material(0x247c69);

  addMesh(new THREE.BoxGeometry(7.4, 0.42, 5.2), material(0xd9b368), 0, 0.21, 0, temple);
  addMesh(new THREE.BoxGeometry(5.3, 0.35, 3.6), material(0xf4d681), -0.7, 0.55, 0, temple);
  addMesh(new THREE.BoxGeometry(4.7, 1.65, 3), ivory, -0.7, 1.55, -0.1, temple);

  [-2.55, -1.55, 0.15, 1.15].forEach((columnX) => {
    [-1.42, 1.22].forEach((columnZ) => {
      addMesh(new THREE.CylinderGeometry(0.12, 0.16, 2.05, 8), red, columnX, 1.55, columnZ, temple);
      addMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 8), gold, columnX, 2.55, columnZ, temple);
    });
  });

  const roofLower = addMesh(new THREE.ConeGeometry(3.65, 1.2, 4), red, -0.7, 2.92, -0.1, temple);
  roofLower.rotation.y = Math.PI / 4;
  roofLower.scale.z = 0.76;
  const roofUpper = addMesh(new THREE.ConeGeometry(2.75, 0.95, 4), gold, -0.7, 3.42, -0.1, temple);
  roofUpper.rotation.y = Math.PI / 4;
  roofUpper.scale.z = 0.72;

  [-3.25, 1.85].forEach((finialX) => {
    [-1.42, 1.22].forEach((finialZ) => {
      const finial = addMesh(new THREE.ConeGeometry(0.12, 0.95, 6), gold, finialX, 3.4, finialZ, temple);
      finial.rotation.z = finialX < 0 ? -0.42 : 0.42;
    });
  });

  for (let step = 0; step < 3; step += 1) {
    addMesh(
      new THREE.BoxGeometry(2.15 - step * 0.28, 0.18, 0.55),
      material(0xe2c58e),
      -0.7,
      0.1 + step * 0.18,
      2.75 - step * 0.38,
      temple,
    );
  }

  addMesh(new THREE.BoxGeometry(0.9, 1.35, 0.12), jade, -0.7, 1.2, 1.46, temple);
  createStupa(temple, 2.45, -0.7, 0.82);
  createStupa(temple, 2.6, 1.35, 0.42);

  temple.position.set(x, y, z);
  temple.scale.setScalar(scale);
  scene.add(temple);
}

function createPier() {
  const pier = new THREE.Group();
  const wood = material(0x95613b);
  const darkWood = material(0x60402f);
  const gold = material(0xf3c34d);
  const length = 11.5;
  const angle = Math.atan2(2.75, 11.5);

  for (let index = 0; index < 11; index += 1) {
    const x = 15 + index * 1.02;
    const z = 7 + index * 0.245;
    const deck = addMesh(new THREE.BoxGeometry(1.08, 0.28, 2.25), wood, x, 0.48, z, pier);
    deck.rotation.y = -angle;
    [-0.88, 0.88].forEach((side) => {
      addMesh(new THREE.CylinderGeometry(0.09, 0.12, 1.2, 6), darkWood, x, -0.02, z + side, pier);
    });
    if (index % 3 === 0) {
      const lamp = addMesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), gold, x, 1.45, z - 0.88, pier);
      lamp.material.emissive = new THREE.Color(0xf08b22);
      lamp.material.emissiveIntensity = 1.1;
      addMesh(new THREE.CylinderGeometry(0.045, 0.06, 0.9, 6), darkWood, x, 0.9, z - 0.88, pier);
    }
  }

  const pavilion = new THREE.Group();
  addMesh(new THREE.BoxGeometry(3.1, 0.3, 3), wood, 0, 0.12, 0, pavilion);
  [-1.1, 1.1].forEach((postX) => {
    [-1.05, 1.05].forEach((postZ) => addMesh(new THREE.CylinderGeometry(0.09, 0.12, 2.2, 6), gold, postX, 1.2, postZ, pavilion));
  });
  const pavilionRoof = addMesh(new THREE.ConeGeometry(2.25, 1.2, 4), material(0xc84234), 0, 2.45, 0, pavilion);
  pavilionRoof.rotation.y = Math.PI / 4;
  pavilionRoof.scale.z = 0.8;
  pavilion.position.set(25, 0.55, 9.4);
  pier.add(pavilion);
  scene.add(pier);
}

function addEnvironmentDetails() {
  for (let index = 0; index < 52; index += 1) {
    const angle = seededNoise(index, 1) * Math.PI * 2;
    const radius = 7 + seededNoise(index, 2) * 15;
    const x = Math.cos(angle) * radius * 1.08;
    const z = Math.sin(angle) * radius * 0.9;
    if (!isOnIsland(x, z) || Math.hypot(x-12,z+13)<6.2 || Math.abs(x + 11) < 2.4 || Object.values(creatureSpots).some(([cx,cz])=>Math.hypot(x-cx,z-cz)<2.2) || Math.hypot(x+5,z-1)<3) continue;
    const biome = biomeAt(x, z);
    if (biome === "coast") createTree(x, z, "palm", 0.8 + seededNoise(index, 3) * 0.45);
    else if (biome === "north") createTree(x, z, "pine", 0.8 + seededNoise(index, 3) * 0.55);
    else createTree(x, z, "round", 0.75 + seededNoise(index, 3) * 0.45);
  }

  for (let index = 0; index < 24; index += 1) {
    const x = -20 + seededNoise(index, 8) * 40;
    const z = -18 + seededNoise(index, 9) * 36;
    if (Math.hypot(x-12,z+13)>4.6 && isOnIsland(x, z) && Math.abs(x+11)>2.7 && Object.values(creatureSpots).every(([cx,cz])=>Math.hypot(x-cx,z-cz)>1.5)) createRock(x, z, biomeAt(x, z) === "coast" ? 0xa79978 : 0x7a8275, 0.55 + seededNoise(index, 10));
  }

  [
    [-4, 1], [-7, 0], [-12, -7], [-10, -11],
    [3, 3], [7, 4], [11, 5], [2, 8],
    [5, 11], [8, 14], [12, 15],
  ].forEach(([x, z]) => createLantern(x, z));

  createTempleComplex(-2, -17, 0.92);
  createTempleComplex(0, 15, 0.82);
  createPier();
  createMountMeru();

  const trailArch = new THREE.Group();
  addMesh(new THREE.BoxGeometry(0.42, 3.1, 0.42), material(0xf0b933), -1.35, 1.55, 0, trailArch);
  addMesh(new THREE.BoxGeometry(0.42, 3.1, 0.42), material(0xf0b933), 1.35, 1.55, 0, trailArch);
  const lowerRoof = addMesh(new THREE.BoxGeometry(3.7, 0.34, 0.75), material(0xc83f32), 0, 2.75, 0, trailArch);
  lowerRoof.rotation.z = -0.03;
  addMesh(new THREE.BoxGeometry(2.7, 0.25, 0.9), material(0xf0b933), 0, 3.08, 0, trailArch);
  addMesh(new THREE.ConeGeometry(0.24, 0.8, 6), material(0xf5d368), -1.35, 3.33, 0, trailArch);
  addMesh(new THREE.ConeGeometry(0.24, 0.8, 6), material(0xf5d368), 1.35, 3.33, 0, trailArch);
  trailArch.position.set(-3, groundHeight(-3, -7) + 0.6, -7);
  scene.add(trailArch);
}

function createMountMeru() {
  // Mount Meru reimagined with a cute Fuji-inspired silhouette, as requested.
  const group = new THREE.Group();group.name = 'Mount Meru — cosmic mountain';
  group.position.set(12,groundHeight(12,-13)+0.55,-13);scene.add(group);
  const profile=[[4.15,0],[4.05,0.18],[3.65,0.7],[3.1,1.5],[2.55,2.5],[1.98,3.55],[1.4,4.65],[0.96,5.5],[0.65,5.95],[0.35,6.1],[0,6.1]];
  addMesh(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),64),material(0xc5a078),0,0,0,group);
  // A rounded snow cap with a gently scalloped hem, rather than a temple spire.
  const vertices=[],indices=[],segments=64,bands=12;
  for(let band=0;band<=bands;band++) {
    for(let i=0;i<=segments;i++) {
      const angle=i/segments*Math.PI*2;
      const hem=4.12+Math.sin(angle*5)*0.19+Math.cos(angle*3)*0.12;
      const y=hem+(6.12-hem)*band/bands;
      let radius=0;
      for(let j=0;j<profile.length-1;j++) if(y>=profile[j][1]&&y<=profile[j+1][1]) {
        const t=(y-profile[j][1])/(profile[j+1][1]-profile[j][1]);
        radius=profile[j][0]+(profile[j+1][0]-profile[j][0])*t;break;
      }
      radius+=band===bands?0:0.035;
      vertices.push(Math.sin(angle)*radius,y,Math.cos(angle)*radius);
      if(band<bands&&i<segments) {const n=band*(segments+1)+i;indices.push(n,n+1,n+segments+1,n+1,n+segments+2,n+segments+1);}
    }
  }
  const snow=new THREE.BufferGeometry();snow.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));snow.setIndex(indices);snow.computeVertexNormals();
  addMesh(snow,new THREE.MeshStandardMaterial({color:0xfff7e6,roughness:0.9,side:THREE.DoubleSide}),0,0,0,group);
  const summit=addMesh(new THREE.SphereGeometry(1,24,16),material(0xfff7e6),0,5.98,0,group);summit.scale.set(0.62,0.2,0.62);
  const face=new THREE.Group();face.position.set(1.92,2.55,1.92);face.rotation.y=Math.PI/4;group.add(face);
  for(const side of [-1,1]) {
    const eye=addMesh(new THREE.SphereGeometry(1,16,12),material(0x344b59),side*0.4,0.1,0,face);eye.scale.set(0.09,0.14,0.055);
    const shine=addMesh(new THREE.SphereGeometry(0.027,8,8),material(0xffffff),side*0.4-0.018,0.15,0.05,face);
    const blush=addMesh(new THREE.SphereGeometry(1,16,12),material(0xe9a8ac),side*0.65,-0.1,-0.015,face);blush.scale.set(0.16,0.075,0.035);
  }
  const smile=new THREE.CatmullRomCurve3([new THREE.Vector3(-0.15,-0.08,0.06),new THREE.Vector3(0,-0.17,0.09),new THREE.Vector3(0.15,-0.08,0.06)]);
  addMesh(new THREE.TubeGeometry(smile,16,0.023,8,false),material(0x344b59),0,0,0,face);
  face.traverse(part=>{if(part.isMesh) part.castShadow=false;});
  obstacles.push({x:12,z:-13,radius:4.2});
  // A readable landmark sign at the accessible southern foothill.
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff1ce';ctx.fillRect(0,0,768,192);
  ctx.strokeStyle='#b68a3f';ctx.lineWidth=12;ctx.strokeRect(6,6,756,180);
  ctx.textAlign='center';ctx.fillStyle='#4c493c';ctx.font='bold 56px sans-serif';ctx.fillText('MOUNT MERU',384,80);
  ctx.font='28px sans-serif';ctx.fillText('Crystal, thunder & a cosmic mountain',384,135);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:texture}));sign.position.set(12,groundHeight(12,-8.3)+2,-8.3);sign.scale.set(5,1.25,1);scene.add(sign);
  [ [7,-5],[9,-6],[15,-8],[7,-11] ].forEach(([x,z])=>createLantern(x,z));
}

function createPlayer() {
  const group = new THREE.Group();
  group.userData.limbs = [];

  const skin = material(0xe6a36f);
  const shirt = material(0xf3d044);
  const shorts = material(0x315f83);
  const hair = material(0x35231e);
  const shoe = material(0xf4ede2);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.58, 20),
    new THREE.MeshBasicMaterial({ color: 0x263b34, transparent: true, opacity: 0.24, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.68;
  group.add(shadow);

  const body=addMesh(new THREE.SphereGeometry(0.52, 16, 12), shirt, 0, 0.53, 0, group);body.scale.set(0.9,1.05,0.68);
  const head=createVillageHead({skin:0xe6a36f,hairColor:0x35231e,hairStyle:'short',lashes:false,earrings:false,irisColor:'#765c43'});
  head.position.y=-0.53;group.add(head);

  const createLimb = (x, y, limbMaterial, isLeg = false) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const limb = addMesh(
      new THREE.CapsuleGeometry(isLeg ? 0.15 : 0.12,isLeg ? 0.36 : 0.3,4,10),
      limbMaterial,
      0,
      isLeg ? -0.34 : -0.28,
      0,
      pivot,
    );
    if (isLeg) {const boot=addMesh(new THREE.SphereGeometry(0.2,12,8),shoe,0,-0.66,0.08,pivot);boot.scale.set(0.85,0.65,1.25);}
    group.add(pivot);
    group.userData.limbs.push(pivot);
    return limb;
  };

  createLimb(-0.28, 0.1, shorts, true);
  createLimb(0.28, 0.1, shorts, true);
  createLimb(-0.55, 0.95, skin);
  createLimb(0.55, 0.95, skin);

  const scarf = addMesh(new THREE.BoxGeometry(0.7, 0.17, 0.58), material(0xe84e45), 0, 1.08, 0, group);
  scarf.rotation.z = 0.05;
  const straw=material(0xe7cb8f);
  addMesh(new THREE.CylinderGeometry(0.8,0.8,0.075,32),straw,0,1.95,0,group);
  addMesh(new THREE.SphereGeometry(0.54,20,12,0,Math.PI*2,0,Math.PI/2),straw,0,1.96,0,group).scale.y=0.65;
  addMesh(new THREE.CylinderGeometry(0.545,0.56,0.12,24),material(0x648b79),0,2.01,0,group);
  addOrb(group,0xaf7756,[0,0.62,-0.4],[0.65,0.7,0.4],2);
  [-0.22,0.22].forEach(x=>addCapsule(group,0xae7653,[x,0.8,-0.21],0.045,0.62));
  group.scale.setScalar(0.95);
  return group;
}

function addStyledShape(parent, geometry, color, position, scale = [1, 1, 1], rotation = [0, 0, 0], finish = {}) {
  const meshMaterial = new THREE.MeshStandardMaterial({
    color,
    roughness: finish.roughness ?? 0.72,
    metalness: finish.metalness ?? 0,
    emissive: finish.emissive ?? 0x000000,
    emissiveIntensity: finish.emissiveIntensity ?? 0,
  });
  const mesh = addMesh(geometry, meshMaterial, position[0], position[1], position[2], parent);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  return mesh;
}

function addOrb(parent, color, position, scale, detail = 1, finish = {}) {
  return addStyledShape(parent, new THREE.SphereGeometry(0.5, detail > 1 ? 16 : 12, detail > 1 ? 12 : 8), color, position, scale, [0, 0, 0], finish);
}

function addCapsule(parent, color, position, radius, length, rotation = [0, 0, 0], finish = {}) {
  return addStyledShape(
    parent,
    new THREE.CapsuleGeometry(radius, length, 4, 8),
    color,
    position,
    [1, 1, 1],
    rotation,
    finish,
  );
}

function addThaiFace(parent, y, skin, expression = "smile", scale = 1) {
  const ink = 0x2d2530;
  [-1, 1].forEach((side) => {
    addOrb(parent, 0xffffff, [side * 0.19 * scale, y + 0.03 * scale, 0.46 * scale], [0.16 * scale, 0.19 * scale, 0.065 * scale], 2);
    addOrb(parent, ink, [side * 0.19 * scale, y + 0.02 * scale, 0.495 * scale], [0.11 * scale, 0.15 * scale, 0.045 * scale], 2, { roughness: 0.34 });
    addOrb(parent, 0xffffff, [side * 0.17 * scale, y + 0.052 * scale, 0.505 * scale], [0.018 * scale, 0.022 * scale, 0.014 * scale], 1, { emissive: 0xffffff, emissiveIntensity: 0.15 });
    const eyebrow = addStyledShape(
      parent,
      new THREE.BoxGeometry(0.18 * scale, 0.035 * scale, 0.035 * scale),
      ink,
      [side * 0.19 * scale, y + 0.18 * scale, 0.445 * scale],
      [1, 1, 1],
      [0, 0, expression === "fierce" ? side * 0.2 : side * -0.08],
    );
    eyebrow.castShadow = false;
  });
  addOrb(parent, skin, [0, y - 0.07 * scale, 0.48 * scale], [0.075 * scale, 0.08 * scale, 0.055 * scale], 2);
  addOrb(
    parent,
    expression === "fierce" ? 0xf7efe1 : 0xb94e5e,
    [0, y - 0.22 * scale, 0.47 * scale],
    [0.14 * scale, expression === "fierce" ? 0.035 * scale : 0.055 * scale, 0.035 * scale],
    2,
  );
  [-1, 1].forEach((side) => addOrb(parent, 0xef8b78, [side * 0.34 * scale, y - 0.12 * scale, 0.415 * scale], [0.09 * scale, 0.045 * scale, 0.025 * scale], 1));
}

function addBlock(parent, size, color, position, rotation = [0, 0, 0]) {
  const block = addMesh(
    new THREE.BoxGeometry(size[0], size[1], size[2]),
    material(color, 0.78),
    position[0],
    position[1],
    position[2],
    parent,
  );
  block.rotation.set(rotation[0], rotation[1], rotation[2]);
  return block;
}

function addBlockFace(parent, y, spacing = 0.17, scale = 1, expression = "smile") {
  [-spacing, spacing].forEach((x) => {
    addBlock(parent, [0.1 * scale, 0.12 * scale, 0.035 * scale], 0x2b2530, [x, y, 0.355 * scale]);
    addBlock(parent, [0.035 * scale, 0.035 * scale, 0.02 * scale], 0xffffff, [x - 0.018 * scale, y + 0.025 * scale, 0.377 * scale]);
  });
  const mouthColor = expression === "fierce" ? 0xf8f1dd : 0xb8414d;
  addBlock(parent, [0.16 * scale, 0.045 * scale, 0.03 * scale], mouthColor, [0, y - 0.2 * scale, 0.37 * scale]);
}

function addBlockCrown(parent, y, color = 0xf2c84b, scale = 1) {
  addBlock(parent, [0.68 * scale, 0.13 * scale, 0.68 * scale], color, [0, y, 0]);
  [-0.23, 0, 0.23].forEach((x, index) => {
    const height = (index === 1 ? 0.42 : 0.3) * scale;
    addBlock(parent, [0.13 * scale, height, 0.13 * scale], index === 1 ? 0xe84f43 : color, [x * scale, y + height / 2 + 0.05 * scale, 0]);
  });
}

function createBlockHumanoid(options = {}) {
  const group = new THREE.Group();
  const skin = options.skin || 0xd99868;
  const outfit = options.outfit || 0x2e9b87;
  const trim = options.trim || 0xf2c84b;
  const hair = options.hair || 0x35231e;

  addBlock(group, [0.62, 0.72, 0.4], outfit, [0, 0.64, 0]);
  addBlock(group, [0.68, 0.12, 0.44], trim, [0, 0.9, 0.01]);
  if (options.robe !== false) {
    addBlock(group, [0.78, 0.58, 0.45], outfit, [0, 0.22, 0]);
    addBlock(group, [0.82, 0.1, 0.48], trim, [0, -0.02, 0.01]);
  }
  addBlock(group, [0.72, 0.72, 0.72], skin, [0, 1.38, 0]);
  addBlockFace(group, 1.45, 0.17, 1, options.expression);

  if (!options.bald) {
    addBlock(group, [0.76, 0.2, 0.76], hair, [0, 1.68, -0.01]);
    addBlock(group, [0.76, options.longHair ? 0.75 : 0.28, 0.2], hair, [0, options.longHair ? 1.35 : 1.52, -0.35]);
    addBlock(group, [0.16, 0.3, 0.08], hair, [-0.28, 1.54, 0.34], [0, 0, -0.18]);
  }

  [-1, 1].forEach((side) => {
    addBlock(group, [0.2, 0.58, 0.22], outfit, [side * 0.45, 0.68, 0], [0, 0, side * -0.12]);
    addBlock(group, [0.2, 0.18, 0.22], skin, [side * 0.48, 0.36, 0.01]);
    addBlock(group, [0.24, 0.52, 0.3], options.legColor || 0x70452f, [side * 0.19, -0.2, 0]);
    addBlock(group, [0.28, 0.14, 0.42], options.shoeColor || 0x3a2930, [side * 0.19, -0.49, 0.06]);
  });
  if (options.sash) addBlock(group, [0.13, 0.92, 0.46], trim, [-0.03, 0.58, 0.03], [0, 0, -0.55]);
  // The cast now wears no crowns in either character style.
  return group;
}

function addBlockTrident(parent, x = 0.66) {
  addBlock(parent, [0.08, 1.9, 0.08], 0xc89224, [x, 0.65, 0]);
  [-0.16, 0, 0.16].forEach((offset) => {
    addBlock(parent, [0.08, offset === 0 ? 0.44 : 0.34, 0.08], 0xf2c84b, [x + offset, 1.67 - Math.abs(offset), 0]);
    addBlock(parent, [0.16, 0.08, 0.08], 0xf2c84b, [x + offset, 1.86 - Math.abs(offset), 0], [0, 0, Math.PI / 4]);
  });
}

function addBlockWings(parent) {
  [-1, 1].forEach((side) => {
    for (let index = 0; index < 4; index += 1) {
      addBlock(parent, [0.24, 0.86 - index * 0.09, 0.18], index % 2 ? 0x2e9b87 : 0xf2c84b, [side * (0.52 + index * 0.17), 0.73 - index * 0.1, -0.23], [0.12, 0, side * (0.52 + index * 0.1)]);
    }
  });
}

function createBoxyMacchanuModel() {
  const group = createBlockHumanoid({ skin: 0xe6b28a, outfit: 0x2e9b87, trim: 0xf2c84b, crown: true, hair: 0xfff8e8, sash: true });
  [-1, 1].forEach((side) => addBlock(group, [0.2, 0.24, 0.18], 0xe6b28a, [side * 0.43, 1.43, 0]));
  addBlock(group, [0.34, 0.18, 0.16], 0xf5d2ae, [0, 1.25, 0.39]);
  addBlock(group, [0.38, 0.62, 0.38], 0x39a9a6, [0, -0.15, -0.02]);
  addBlock(group, [0.22, 0.58, 0.26], 0x39a9a6, [0, -0.62, -0.02]);
  [-1, 1].forEach((side) => addBlock(group, [0.34, 0.22, 0.12], 0xef8b78, [side * 0.18, -0.92, -0.02], [0, 0, side * 0.45]));
  addBlockTrident(group);
  return group;
}

function createBoxyChalawanModel() {
  const group = new THREE.Group();
  const green = 0x397e57;
  addBlock(group, [1.05, 0.62, 1.55], green, [0, 0.48, 0]);
  addBlock(group, [1.12, 0.68, 0.88], green, [0, 0.62, 1.04]);
  addBlock(group, [0.96, 0.3, 0.7], 0x67aa70, [0, 0.45, 1.55]);
  addBlock(group, [0.74, 0.12, 0.42], 0xfff8e8, [0, 0.37, 1.91]);
  [-1, 1].forEach((side) => {
    addBlock(group, [0.18, 0.18, 0.18], 0x30242b, [side * 0.31, 0.84, 1.48]);
    addBlock(group, [0.42, 0.24, 0.62], green, [side * 0.63, 0.2, 0.48]);
    addBlock(group, [0.42, 0.24, 0.62], green, [side * 0.63, 0.2, -0.48]);
  });
  addBlock(group, [0.74, 0.48, 0.74], green, [0, 0.45, -1.08]);
  addBlock(group, [0.52, 0.38, 0.72], green, [0, 0.43, -1.72], [0.08, 0, 0]);
  addBlock(group, [0.3, 0.26, 0.72], green, [0, 0.39, -2.28], [0.14, 0, 0]);

  return group;
}

function createBoxyPhraAphaiModel() {
  const group = createBlockHumanoid({ outfit: 0x4a84b5, trim: 0xf2c84b, crown: true, sash: true });
  addBlock(group, [1.2, 0.09, 0.09], 0xc89224, [0, 1.02, 0.47], [0, 0, 0.06]);
  [-0.34, -0.12, 0.12, 0.34].forEach((x) => addBlock(group, [0.035, 0.035, 0.02], 0x30242b, [x, 1.02 + x * 0.06, 0.53]));
  return group;
}

function createBoxySeaOgreModel() {
  const group = createBlockHumanoid({ skin: 0x67aa70, outfit: 0x8063a7, trim: 0xf2c84b, crown: true, longHair: true, hair: 0x212039, expression: "fierce" });
  [-1, 1].forEach((side) => {
    addBlock(group, [0.11, 0.24, 0.1], 0xfff8e8, [side * 0.14, 1.2, 0.39], [0, 0, side * 0.2]);
    addBlock(group, [0.28, 0.34, 0.12], 0xef8b78, [side * 0.56, 0.7, 0.08], [0, 0, side * 0.4]);
  });
  return group;
}

function createBoxyPhraLoModel() {
  const group = createBlockHumanoid({ outfit: 0xc94d43, trim: 0xf2c84b, crown: true, sash: true });
  for (let index = -2; index <= 2; index += 1) {
    addBlock(group, [0.19, 0.76 - Math.abs(index) * 0.05, 0.12], index % 2 ? 0x4a84b5 : 0x2e9b87, [index * 0.18, 1.02 + Math.abs(index) * 0.03, -0.38], [0, 0, index * -0.16]);
    addBlock(group, [0.08, 0.08, 0.04], 0xf2c84b, [index * 0.18, 1.22, -0.45]);
  }
  return group;
}

function createBoxyTwinsModel() {
  const group = new THREE.Group();
  const first = createBlockHumanoid({ outfit: 0xe78391, trim: 0xf2c84b, crown: true, longHair: true, sash: true });
  const second = createBlockHumanoid({ outfit: 0x8063a7, trim: 0xf2c84b, crown: true, longHair: true, sash: true });
  first.position.x = -0.5;
  second.position.x = 0.5;
  first.scale.setScalar(0.8);
  second.scale.setScalar(0.8);
  group.add(first, second);
  addBlock(group, [0.22, 0.22, 0.12], 0xef8b78, [0, 0.82, 0.42], [0, 0, Math.PI / 4]);
  return group;
}

function createBoxyManoraModel() {
  const group = createBlockHumanoid({ outfit: 0xf2c84b, trim: 0x2e9b87, crown: true, longHair: true, sash: true, legColor: 0xc89224 });
  addBlockWings(group);
  for (let index = -2; index <= 2; index += 1) {
    addBlock(group, [0.18, 0.7 - Math.abs(index) * 0.08, 0.14], index % 2 ? 0xf2c84b : 0x2e9b87, [index * 0.14, -0.25, -0.32], [0.2, 0, index * -0.18]);
  }
  return group;
}

function createBoxySuthonModel() {
  const group = createBlockHumanoid({ outfit: 0x3f7a9e, trim: 0xf2c84b, crown: true, sash: true });
  addBlock(group, [0.08, 1.12, 0.08], 0x75452e, [0.65, 0.68, 0], [0, 0, -0.42]);
  addBlock(group, [0.08, 0.58, 0.08], 0x75452e, [0.48, 1.08, 0], [0, 0, 0.65]);
  addBlock(group, [0.08, 0.58, 0.08], 0x75452e, [0.82, 0.28, 0], [0, 0, 0.65]);
  addBlock(group, [0.035, 1.02, 0.035], 0xfff8e8, [0.66, 0.68, 0]);
  return group;
}

function createBoxyLuangPuThuadModel() {
  const group = createBlockHumanoid({ outfit: 0xd9822b, trim: 0xf2c84b, bald: true, robe: true, legColor: 0x8c4d24, shoeColor: 0x8c4d24 });
  addBlock(group, [0.68, 0.12, 0.68], 0xd99868, [0, 1.68, 0]);
  for (let index = 0; index < 9; index += 1) {
    const angle = -0.25 + index * 0.42;
    addBlock(group, [0.075, 0.075, 0.075], 0x75452e, [Math.cos(angle) * 0.34, 0.86 + Math.sin(angle) * 0.24, 0.25]);
  }
  addBlock(group, [0.08, 1.45, 0.08], 0x75452e, [0.62, 0.38, 0]);
  return group;
}

function createBoxyCelestialModel(id) {
  const g=createBlockHumanoid({skin:id==='ramasura'?0xb95c51:0xe6b28a,outfit:id==='mekhala'?0x50b6bd:id==='ramasura'?0x80609c:0x91b6cf,crown:true,sash:true,longHair:id==='mekhala'});
  if(id==='mekhala') addStyledShape(g,new THREE.IcosahedronGeometry(0.25),0xb8f5ff,[0.65,1.35,0.1]);
  else if(id==='ramasura') {
    addBlock(g,[0.08,1.7,0.08],0x825b42,[0.7,0.8,0]);
    addBlock(g,[0.5,0.38,0.12],0xcce6ee,[0.9,1.47,0]);
    for(const side of [-1,1]) addBlock(g,[0.07,0.15,0.07],0xffedc2,[side*0.2,1.16,0.4]);
  } else {
    addBlock(g,[0.09,1.1,0.08],0xe1edf5,[0.7,1,0]);
    addBlock(g,[0.36,0.06,0.12],0xe8b54e,[0.7,0.52,0]);
    addBlock(g,[0.44,0.5,0.12],0xe8b54e,[-0.55,0.65,0.22]);
  }
  return g;
}

function createBoxyCharacterModel(creature) {
  const factories = {
    mekhala: () => createBoxyCelestialModel("mekhala"),
    ramasura: () => createBoxyCelestialModel("ramasura"),
    arjuna: () => createBoxyCelestialModel("arjuna"),
    macchanu: createBoxyMacchanuModel,
    chalawan: createBoxyChalawanModel,
    "phra-aphai-mani": createBoxyPhraAphaiModel,
    "nang-phisua-samut": createBoxySeaOgreModel,
    "phra-lo": createBoxyPhraLoModel,
    "phra-phuean-phaeng": createBoxyTwinsModel,
    manora: createBoxyManoraModel,
    suthon: createBoxySuthonModel,
    "luang-pu-thuad": createBoxyLuangPuThuadModel,
  };
  const model = (factories[creature.id] || createBlockHumanoid)();
  model.name = `${creature.name_en} boxy folklore character`;
  model.userData.assetSource = "Minecraft-inspired block geometry";
  return model;
}

function createRoundedCharacterModel(creature) {
  return createFolkloreCharacter(creature);
}

async function createCharacterModel(creature) {
  return state.characterStyle === "boxy"
    ? createBoxyCharacterModel(creature)
    : createRoundedCharacterModel(creature);
}

function updateCharacterStyleButton() {
  const isBoxy = state.characterStyle === "boxy";
  ui.characterStyleName.textContent = isBoxy ? "Boxy" : "Rounded";
  ui.characterStyleIcon.textContent = isBoxy ? "■" : "●";
  ui.characterStyle.setAttribute("aria-pressed", String(isBoxy));
  ui.characterStyle.setAttribute("aria-label", isBoxy ? "Use rounded characters" : "Use boxy characters");
  ui.characterStyle.title = isBoxy ? "Switch to rounded characters" : "Switch to boxy characters";
}

function saveCharacterStyle(style) {
  try {
    window.localStorage.setItem(CHARACTER_STYLE_KEY, style);
  } catch {
    // The switch still works for this visit when storage is unavailable.
  }
}

function disposeCharacterModel(model) {
  const textures=new Set(),materials=new Set(),geometries=new Set();
  model.traverse((child) => {
    for(const key of ['openFaceTexture','closedFaceTexture']) if(child.userData[key]) textures.add(child.userData[key]);
    if (!child.isMesh) return;
    if(child.geometry) geometries.add(child.geometry);
    for(const mat of Array.isArray(child.material)?child.material:[child.material]) if(mat){materials.add(mat);if(mat.map)textures.add(mat.map);}
  });
  textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());
}

async function toggleCharacterStyle() {
  if (!state.started || ui.characterStyle.disabled) return;
  const nextStyle = state.characterStyle === "rounded" ? "boxy" : "rounded";
  ui.characterStyle.disabled = true;
  ui.characterStyle.setAttribute("aria-busy", "true");
  ui.characterStyleIcon.textContent = "↻";
  ui.characterStyleName.textContent = "Switching";

  try {
    await new Promise((resolve) => window.requestAnimationFrame(resolve));
    const replacements = await Promise.all(state.sprites.map(async (currentModel) => {
      const creature = currentModel.userData.creature;
      const model = await createCharacterModelForStyle(creature, nextStyle);
      const footY = new THREE.Box3().setFromObject(model).min.y;
      const baseY = creature.id === "nang-phisua-samut" && !CAST_PREVIEW ? 0.35 : groundHeight(currentModel.position.x,currentModel.position.z)+0.58-footY*currentModel.userData.baseScale;
      model.position.copy(currentModel.position);
      model.position.y = baseY;
      model.rotation.copy(currentModel.rotation);
      model.scale.copy(currentModel.scale);
      model.userData.creature = creature;
      model.userData.baseY = baseY;
      model.userData.baseScale = currentModel.userData.baseScale;
      model.userData.headingOffset = 0;
      scene.remove(currentModel);
      disposeCharacterModel(currentModel);
      scene.add(model);
      return model;
    }));

    state.sprites = replacements;
    state.characterStyle = nextStyle;
    saveCharacterStyle(nextStyle);
  } finally {
    updateCharacterStyleButton();
    ui.characterStyle.removeAttribute("aria-busy");
    ui.characterStyle.disabled = false;
  }
}

async function createCharacterModelForStyle(creature, style) {
  return style === "boxy" ? createBoxyCharacterModel(creature) : createRoundedCharacterModel(creature);
}

async function addCreatureModels() {
  const loadedCharacters = await Promise.all(
    state.creatures.map(async (creature) => ({
      creature,
      model: await createCharacterModel(creature),
    })),
  );

  loadedCharacters.forEach(({ creature, model }) => {
    const [x, z] = creatureSpots[creature.id] || [0, 0];
    const baseScale = creature.id === "nang-phisua-samut" ? 1.65 : creature.id === "chalawan" ? 1.25 : 1.1;
    const footY = new THREE.Box3().setFromObject(model).min.y;
    const baseY = creature.id === "nang-phisua-samut" && !CAST_PREVIEW ? 0.35 : groundHeight(x,z)+0.58-footY*baseScale;
    model.position.set(x, baseY, z);
    model.scale.setScalar(baseScale);
    model.userData.creature = creature;
    model.userData.baseY = baseY;
    model.userData.baseScale = baseScale;
    model.userData.headingOffset = 0;
    scene.add(model);
    state.sprites.push(model);

    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.8 * baseScale, 1.02 * baseScale, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf8c84a,
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(x, creature.id === "nang-phisua-samut" && !CAST_PREVIEW ? 0.14 : groundHeight(x, z) + 0.62, z);
    scene.add(marker);

    if (creature.id === "nang-phisua-samut" && !CAST_PREVIEW) {
      [1.45, 2.15, 2.85].forEach((radius, index) => {
        const ripple = new THREE.Mesh(
          new THREE.RingGeometry(radius, radius + 0.08, 36),
          new THREE.MeshBasicMaterial({
            color: index % 2 ? 0xd7fbff : 0x5bc4d1,
            transparent: true,
            opacity: 0.72 - index * 0.14,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        ripple.rotation.x = -Math.PI / 2;
        ripple.position.set(x, 0.13 + index * 0.015, z);
        scene.add(ripple);
      });
    }
  });
}

function setCameraSize() {
  const aspect = window.innerWidth / window.innerHeight;
  const viewHeight = CAST_PREVIEW ? 29 : aspect < 0.8 ? 24 : aspect < 1.35 ? 22 : 21;
  camera.left = (-viewHeight * aspect) / 2;
  camera.right = (viewHeight * aspect) / 2;
  camera.top = viewHeight / 2;
  camera.bottom = -viewHeight / 2;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
}

function movementVector() {
  const up = state.keys.has("w") || state.keys.has("arrowup") || state.touch.has("up");
  const down = state.keys.has("s") || state.keys.has("arrowdown") || state.touch.has("down");
  const left = state.keys.has("a") || state.keys.has("arrowleft") || state.touch.has("left");
  const right = state.keys.has("d") || state.keys.has("arrowright") || state.touch.has("right");

  const forwardAmount = Number(up) - Number(down);
  const rightAmount = Number(right) - Number(left);
  const forward = new THREE.Vector3(-1, 0, -1).normalize();
  const rightVector = new THREE.Vector3(1, 0, -1).normalize();
  return forward.multiplyScalar(forwardAmount).add(rightVector.multiplyScalar(rightAmount)).normalize();
}

function updatePlayer(delta, elapsed) {
  if (ui.dialog.open || ui.helpDialog.open || islandLife?.isPaused()) return;
  const direction = movementVector();
  const moving = direction.lengthSq() > 0;

  if (moving) {
    const speed = MOVE_SPEED * (state.keys.has('shift') ? 1.55 : 1);
    const nextX = player.position.x + direction.x * speed * delta;
    const nextZ = player.position.z + direction.z * speed * delta;
    if (isWalkable(nextX, player.position.z)) player.position.x = nextX;
    if (isWalkable(player.position.x, nextZ)) player.position.z = nextZ;
    player.rotation.y = Math.atan2(direction.x, direction.z);
  }

  const groundedY = groundHeight(player.position.x, player.position.z) + 1.22;
  const bob = moving ? Math.abs(Math.sin(elapsed * 10)) * 0.08 : 0;
  player.position.y = THREE.MathUtils.lerp(player.position.y, groundedY + bob, Math.min(1, delta * 12));

  player.userData.limbs.forEach((limb, index) => {
    const directionSign = index % 2 === 0 ? 1 : -1;
    limb.rotation.x = moving ? Math.sin(elapsed * 10) * 0.55 * directionSign : THREE.MathUtils.lerp(limb.rotation.x, 0, delta * 8);
  });
  ui.world.dataset.playerX = player.position.x.toFixed(2);
  ui.world.dataset.playerZ = player.position.z.toFixed(2);
}

function updateCamera(delta) {
  const target = CAST_PREVIEW ? new THREE.Vector3(0,1.5,-2.75) : new THREE.Vector3(player.position.x, player.position.y + 0.4, player.position.z);
  const desired = target.clone().add(CAST_PREVIEW ? new THREE.Vector3(0,24,24) : new THREE.Vector3(17, 19, 17));
  camera.position.lerp(desired, 1 - Math.pow(0.001, delta));
  camera.lookAt(target);
}

function updateCreatures(elapsed) {
  state.sprites.forEach((model, index) => {
    model.position.y = model.userData.baseY + Math.sin(elapsed * 1.8 + index) * 0.025;
    if (state.characterStyle === "rounded") animateFolkloreCharacter(model,elapsed,index);
    model.scale.setScalar(model.userData.baseScale);
    model.rotation.y = CAST_PREVIEW ? 0 : Math.atan2(player.position.x - model.position.x, player.position.z - model.position.z)
      + model.userData.headingOffset;
  });
}

function findNearbyCreature() {
  let nearest = null;
  let nearestDistance = Infinity;
  state.sprites.forEach((sprite) => {
    const dx = sprite.position.x - player.position.x;
    const dz = sprite.position.z - player.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = sprite.userData.creature;
    }
  });

  const contacts = state.sprites.map(sprite => ({
    id: sprite.userData.creature.id,
    distance: Math.hypot(sprite.position.x-player.position.x,sprite.position.z-player.position.z),
    radius: sprite.userData.creature.id === 'nang-phisua-samut' ? 2.4 : sprite.userData.creature.id === 'chalawan' ? 2.1 : 1.65,
  })).sort((a,b)=>a.distance-b.distance);
  const entered = encounterGate.update(contacts, !!document.querySelector('dialog[open]'));
  if (entered.length) openLegend(state.creatures.find(c=>c.id===entered[0]));
  state.nearby = nearestDistance < MEET_DISTANCE ? nearest : null;
  ui.meet.hidden = !state.nearby;
  if (state.nearby) {
    ui.nearbyName.textContent = state.nearby.name_en;
    ui.quest.textContent = `${state.nearby.name_en} is nearby. Walk up to say hello!`;
  } else {
    ui.quest.textContent = state.found.size === state.creatures.length
      ? "Field guide complete. Thailand's legends remember you!"
      : "Gather little wonders. Share a gift. Make a friend.";
  }
}

function updateRegion() {
  let nearest = regionCenters[0];
  let distance = Infinity;
  regionCenters.forEach((region) => {
    const regionDistance = Math.hypot(player.position.x - region.x, player.position.z - region.z);
    if (regionDistance < distance) {
      nearest = region;
      distance = regionDistance;
    }
  });
  if (nearest.name !== state.activeRegion) {
    state.activeRegion = nearest.name;
    ui.region.textContent = nearest.name;
    ui.regionKicker.textContent = "Now exploring";
    ui.region.parentElement.animate(
      [{ transform: "translateY(-8px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }],
      { duration: 420, easing: "ease-out" },
    );
  }
}

function openLegend(creature) {
  if (!creature || ui.helpDialog.open || ui.dialog.open || islandLife?.isPaused()) return;
  const first = !state.found.has(creature.id);
  state.found.add(creature.id);
  state.keys.clear(); state.touch.clear();
  ui.found.textContent = state.found.size;

  const stats = [
    ["Charm", creature.stat_charm],
    ["Mystic", creature.stat_mystic],
    ["Courage", creature.stat_courage],
    ["Chaos", creature.stat_chaos],
  ];
  const powers = [creature.power_1, creature.power_2, creature.power_3].filter(Boolean);

  ui.dialogContent.innerHTML = `
    <section class="legend-hero">
      <div class="legend-image-wrap">
        <img class="legend-image" src="${creature.image}" alt="${creature.name_en}">
      </div>
      <div>
        <span class="legend-number">MY-${creature.number} · ${first ? 'New encounter' : 'Welcome back'}</span>
        <h2>${creature.name_en}</h2>
        <p class="legend-thai">${creature.name_th}</p>
        <div class="legend-tags">
          <span>${creature.type}</span>
          <span>${creature.element}</span>
          <span>${creature.region}</span>
        </div>
      </div>
    </section>
    <section class="legend-body">
      <div>
        <h3>Origin story</h3>
        <p class="legend-story">${creature.origin_story}</p>
        <div class="legend-facts">
          <div class="legend-fact"><span>Home turf</span><strong>${creature.locality}</strong></div>
          <div class="legend-fact"><span>Lore age</span><strong>${creature.lore_age}</strong></div>
          <div class="legend-fact"><span>Estimated height</span><strong>${creature.height_estimate}</strong></div>
          <div class="legend-fact"><span>Estimated weight</span><strong>${creature.weight_estimate}</strong></div>
        </div>
      </div>
      <div>
        <h3>Folklore stats</h3>
        <div class="legend-stats">
          ${stats.map(([label, value]) => `
            <div class="legend-stat">
              <span>${label}</span>
              <span class="legend-track"><span class="legend-fill" style="width: ${value}%"></span></span>
              <strong>${value}</strong>
            </div>
          `).join("")}
        </div>
        <ul class="power-list">
          ${powers.map((power) => `<li>✦ ${power}</li>`).join("")}
        </ul>
      </div>
    </section>
  `;

  islandLife.encounter(creature, first);
  if (!ui.dialog.open) ui.dialog.showModal();
}

function resetPlayer() {
  player.position.set(-5, groundHeight(-5, 1) + 1.22, 1);
  state.keys.clear();
  state.touch.clear();
}

function midiToFrequency(note) {
  return 440 * (2 ** ((note - 69) / 12));
}

function schedulePluck(frequency, when, duration = 0.24, volume = 0.08) {
  const oscillator = soundtrack.context.createOscillator();
  const filter = soundtrack.context.createBiquadFilter();
  const gain = soundtrack.context.createGain();

  oscillator.type = "square";
  oscillator.frequency.setValueAtTime(frequency * 1.018, when);
  oscillator.frequency.exponentialRampToValueAtTime(frequency, when + 0.035);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2200, when);
  filter.frequency.exponentialRampToValueAtTime(780, when + duration);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(volume, when + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(soundtrack.master);
  oscillator.start(when);
  oscillator.stop(when + duration + 0.03);
}

function scheduleBass(frequency, when, duration = 0.45) {
  const oscillator = soundtrack.context.createOscillator();
  const gain = soundtrack.context.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(frequency, when);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(0.055, when + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  oscillator.connect(gain);
  gain.connect(soundtrack.master);
  oscillator.start(when);
  oscillator.stop(when + duration + 0.03);
}

function scheduleGong(when) {
  const oscillator = soundtrack.context.createOscillator();
  const overtone = soundtrack.context.createOscillator();
  const gain = soundtrack.context.createGain();
  oscillator.type = "sine";
  overtone.type = "triangle";
  oscillator.frequency.setValueAtTime(196, when);
  oscillator.frequency.exponentialRampToValueAtTime(174, when + 0.8);
  overtone.frequency.setValueAtTime(392, when);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(0.07, when + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.9);
  oscillator.connect(gain);
  overtone.connect(gain);
  gain.connect(soundtrack.master);
  oscillator.start(when);
  overtone.start(when);
  oscillator.stop(when + 0.95);
  overtone.stop(when + 0.7);
}

function scheduleSoundtrack() {
  if (!soundtrack.context || soundtrack.context.state === "closed") return;
  const stepDuration = 60 / 112 / 2;
  const melodies = [
    [0, 2, 4, 7, 9, 7, 4, 2, 4, 7, 9, 12, 9, 7, 4, null],
    [7, 9, 12, 14, 12, 9, 7, 4, 2, 4, 7, 9, 7, 4, 2, null],
  ];
  const bassNotes = [48, 48, 43, 43, 45, 45, 40, 43];

  while (soundtrack.nextTime < soundtrack.context.currentTime + 0.22) {
    const pattern = melodies[Math.floor(soundtrack.step / 16) % melodies.length];
    const patternStep = soundtrack.step % 16;
    const offset = pattern[patternStep];

    if (offset !== null) {
      if ([4, 10].includes(patternStep)) {
        schedulePluck(midiToFrequency(72 + offset - 2), soundtrack.nextTime, 0.08, 0.035);
        schedulePluck(midiToFrequency(72 + offset), soundtrack.nextTime + 0.055, 0.2, 0.07);
      } else {
        schedulePluck(midiToFrequency(72 + offset), soundtrack.nextTime, 0.22, 0.068);
      }
    }

    if (patternStep % 2 === 0) {
      scheduleBass(midiToFrequency(bassNotes[(soundtrack.step / 2) % bassNotes.length]), soundtrack.nextTime);
    }
    if (patternStep === 0 || patternStep === 8) {
      scheduleGong(soundtrack.nextTime);
    }

    soundtrack.step += 1;
    soundtrack.nextTime += stepDuration;
  }
}

function setMusicButton(isPlaying) {
  ui.music.classList.toggle("active", isPlaying);
  ui.music.setAttribute("aria-pressed", String(isPlaying));
  ui.music.setAttribute("aria-label", isPlaying ? "Turn music off" : "Turn music on");
  ui.music.title = isPlaying ? "Turn music off" : "Turn music on";
}

async function startMusic() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  soundtrack.context = new AudioContextClass();
  soundtrack.master = soundtrack.context.createGain();
  soundtrack.master.gain.value = 0.58;
  soundtrack.master.connect(soundtrack.context.destination);
  soundtrack.nextTime = soundtrack.context.currentTime + 0.08;
  soundtrack.step = 0;
  await soundtrack.context.resume();
  scheduleSoundtrack();
  soundtrack.timer = window.setInterval(scheduleSoundtrack, 90);
  setMusicButton(true);
}

function stopMusic() {
  if (soundtrack.timer) window.clearInterval(soundtrack.timer);
  soundtrack.timer = null;
  if (soundtrack.context && soundtrack.context.state !== "closed") {
    const contextToClose = soundtrack.context;
    soundtrack.master.gain.cancelScheduledValues(contextToClose.currentTime);
    soundtrack.master.gain.setValueAtTime(Math.max(soundtrack.master.gain.value, 0.0001), contextToClose.currentTime);
    soundtrack.master.gain.exponentialRampToValueAtTime(0.0001, contextToClose.currentTime + 0.12);
    window.setTimeout(() => contextToClose.close(), 160);
  }
  soundtrack.context = null;
  soundtrack.master = null;
  setMusicButton(false);
}

async function toggleMusic() {
  if (soundtrack.context) {
    stopMusic();
  } else {
    await startMusic();
  }
}

function bindControls() {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "e", "r", "escape"].includes(key)) {
      event.preventDefault();
    }
    state.keys.add(key);
    if (key === "e" && !event.repeat && state.nearby) openLegend(state.nearby);
    if (key === "r" && !ui.dialog.open && !ui.helpDialog.open && !islandLife?.isPaused()) resetPlayer();
    if (key === "escape") document.querySelector("dialog[open]")?.close();
  });

  window.addEventListener("keyup", (event) => state.keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => { state.keys.clear(); state.touch.clear(); });
  document.addEventListener('visibilitychange',()=>{state.keys.clear();state.touch.clear();});
  window.addEventListener("resize", setCameraSize);

  document.querySelectorAll("[data-move]").forEach((button) => {
    const direction = button.dataset.move;
    const start = (event) => {
      event.preventDefault();
      state.touch.add(direction);
      button.setPointerCapture?.(event.pointerId);
    };
    const stop = (event) => {
      event.preventDefault();
      state.touch.delete(direction);
    };
    button.addEventListener("pointerdown", start);
    button.addEventListener("pointerup", stop);
    button.addEventListener("pointercancel", stop);
    button.addEventListener("lostpointercapture", stop);
    button.addEventListener("contextmenu", (event) => event.preventDefault());
    button.addEventListener("dragstart", (event) => event.preventDefault());
    button.addEventListener("selectstart", (event) => event.preventDefault());
  });

  ui.meet.addEventListener("click", () => openLegend(state.nearby));
  ui.reset.addEventListener("click", resetPlayer);
  ui.music.addEventListener("click", toggleMusic);
  ui.characterStyle.addEventListener("click", toggleCharacterStyle);
  ui.help.addEventListener("click", () => ui.helpDialog.showModal());
  ui.closeHelp.addEventListener("click", () => ui.helpDialog.close());
  ui.helpDialog.addEventListener("click", (event) => {
    if (event.target === ui.helpDialog) ui.helpDialog.close();
  });
  ui.closeDialog.addEventListener("click", () => ui.dialog.close());
  ui.dialog.addEventListener("click", (event) => {
    if (event.target === ui.dialog) ui.dialog.close();
  });
  window.addEventListener("pagehide", stopMusic);
}

function animate() {
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  updatePlayer(delta, elapsed);
  updateCamera(delta);
  updateCreatures(elapsed);
  islandLife.update(elapsed);
  findNearbyCreature();
  updateRegion();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

async function start() {
  document.body.classList.toggle("cast-preview", CAST_PREVIEW);
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`Could not load ${DATA_URL}`);
    state.creatures = parseCsv(await response.text());
    ui.total.textContent = state.creatures.length;
    updateCharacterStyleButton();
    buildWorld();
    bindControls();
    setCameraSize();
    await addCreatureModels();
    state.started = true;
    ui.loading.classList.add("done");
    animate();
  } catch (error) {
    ui.loading.classList.add("done");
    ui.error.hidden = false;
    ui.error.textContent = `The folklore world could not start: ${error.message}`;
    console.error(error);
  }
}

start();
