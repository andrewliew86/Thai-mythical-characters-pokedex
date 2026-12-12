import * as THREE from 'three';
import { createVillageHead, poseHead } from './village-character-head.js?v=faces3';

// Approved Mekhala model, shared by the island and the design review.
export function createMekhalaRedesign() {
  const root = new THREE.Group();
  const skin = 0xe8ad83, hair = 0x292b35, teal = 0x429b9d, gold = 0xd7aa55;
  const material = color => new THREE.MeshStandardMaterial({color, roughness:0.82});
  const mats = new Map();
  function add(geometry, color, p=[0,0,0], scale=[1,1,1], parent=root) {
    if (!mats.has(color)) mats.set(color, material(color));
    const m = new THREE.Mesh(geometry, mats.get(color));
    m.position.set(...p); m.scale.set(...scale); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
  }
  const oval=(c,p,s,parent)=>add(new THREE.SphereGeometry(1,48,32),c,p,s,parent);
  function profile(c, points, p=[0,0,0], scale=[1,1,1]) {
    return add(new THREE.LatheGeometry(points.map(v=>new THREE.Vector2(...v)),64),c,p,scale);
  }
  function line(c, points, r=0.018) {
    return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),40,r,8,false),c);
  }
  function band(y,r,w=0.018) {
    const m=add(new THREE.TorusGeometry(r,w,10,64),gold,[0,y,0]);m.rotation.x=Math.PI/2;m.scale.y=0.74;return m;
  }
  // A shaped skirt and bodice, with a visible waist and continuous sleeves.
  for(const s of [-1,1]) {
    oval(skin,[s*0.16,0.18,0],[0.095,0.18,0.10]);
    oval(0xc59853,[s*0.16,0.075,0.07],[0.12,0.065,0.20]);
  }
  profile(0x337f86,[[0.32,0.20],[0.34,0.24],[0.33,0.43],[0.28,0.72],[0.245,0.90]], [0,0,0],[1,1,0.78]);
  profile(teal,[[0.245,0.87],[0.23,1.00],[0.27,1.22],[0.31,1.34],[0.23,1.40]], [0,0,0],[1,1,0.78]);
  band(0.24,0.333); band(0.88,0.246,0.035);
  // Fine woven hem motif rather than bead-like bumps.
  for(let i=0;i<24;i++) {
    const a=i/24*Math.PI*2;
    line(gold,[[Math.sin(a)*0.332,0.31,Math.cos(a)*0.261],[Math.sin(a+0.07)*0.329,0.38,Math.cos(a+0.07)*0.258]],0.006);
  }
  oval(skin,[0,1.44,0],[0.13,0.18,0.12]);
  for(const s of [-1,1]) {
    const arm=new THREE.Group(); arm.position.set(s*0.29,1.31,0);root.add(arm);
    arm.rotation.z=s===1?0.95:-0.22;
    add(new THREE.CapsuleGeometry(0.095,0.17,8,16),teal,[0,-0.11,0],[1,1,1],arm);
    add(new THREE.CapsuleGeometry(0.072,0.22,8,16),skin,[0,-0.35,0.01],[1,1,1],arm);
    oval(skin,[0,-0.51,0.025],[0.085,0.10,0.075],arm);
    const bracelet=add(new THREE.TorusGeometry(0.076,0.014,8,32),gold,[0,-0.44,0.01],[1,1,1],arm);bracelet.rotation.x=Math.PI/2;
  }
  const head=createVillageHead({hairColor:hair,skin,width:.086,height:.098,smile:21,spacing:.234,brow:.71});
  head.scale.set(1.285,1.26,1.29);
  poseHead(head,2.025,.105);
  root.add(head);
  for(let i=0;i<7;i++) {
    const a=i*Math.PI*2/7;
    oval(gold,[-.59+.11*Math.sin(a),2.39+.11*Math.cos(a),.582],[.065,.098,.052]).rotation.z=-a;
  }
  oval(0xffedd1,[-.59,2.39,.641],[.073,.073,.06]);
  for(let i=0;i<8;i++) {
    const a=Math.PI*i/7;
    oval(0xffedce,[-.59+.12*Math.cos(a),2.32-.155*Math.sin(a),.57],[.028,.028,.028]);
  }
  oval(0xffedce,[-.59,2.102,.57],[.046,.059,.046]);
  line(gold,[[-0.25,1.36,0.15],[-0.10,1.22,0.235],[0.20,0.95,0.19]],0.035);
  oval(gold,[0,0.88,0.205],[0.062,0.075,0.022]);oval(0x91d7cc,[0,0.89,0.226],[0.034,0.045,0.014]);
  // Crystal sits just above the raised hand, as her recognizable story accessory.
  const crystal=add(new THREE.IcosahedronGeometry(0.18,0),0xb8ecf0,[0.85,1.22,0.14]);
  crystal.material=new THREE.MeshStandardMaterial({color:0xb8edf3,emissive:0x3ca4bb,emissiveIntensity:0.24,metalness:0.12,roughness:0.24});
  root.name='Mekhala village-style review prototype';return root;
}
