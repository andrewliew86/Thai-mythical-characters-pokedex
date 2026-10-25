import * as THREE from 'three';

// Rounded, individually dressed folklore figurines. All geometry is owned by its model.
const GOLD = 0xe8b54e, INK = 0x302d39, CREAM = 0xffedc2;
function mesh(g, geometry, color, p=[0,0,0], s=[1,1,1], finish={}) {
  const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:0.67,...finish}));
  m.position.set(...p);m.scale.set(...s);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;
}
function ball(g,c,p,s) {return mesh(g,new THREE.SphereGeometry(1,24,16),c,p,s);}
function tube(g,c,points,r=0.035) {
  return mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),24,r,8,false),c);
}
function ring(g,c,p,r=0.35,w=0.035) {
  const m=mesh(g,new THREE.TorusGeometry(r,w,8,32),c,p);m.rotation.x=Math.PI/2;return m;
}
function dress(g,c,points,y=0) {
  return mesh(g,new THREE.LatheGeometry(points.map(([r,h])=>new THREE.Vector2(r,h)),32),c,[0,y,0]);
}
function leaf(g,c,points,width=0.2) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const v=[],idx=[];
  for(let i=0;i<=18;i++) {
    const t=i/18,p=curve.getPoint(t),w=Math.sin(Math.PI*t)**0.7*width;
    v.push(p.x-w,p.y,p.z,p.x,p.y+0.035,p.z+0.045,p.x+w,p.y,p.z);
    if(i<18){const a=i*3;idx.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geometry.setIndex(idx);geometry.computeVertexNormals();
  return mesh(g,geometry,c,[0,0,0],[1,1,1],{side:THREE.DoubleSide});
}
function face(g,skin,y=1.65,{calm=false,monkey=false,ogre=false}={}) {
  ball(g,skin,[0,y,0],[0.67,0.64,0.57]);
  for(const side of [-1,1]) {
    ball(g,skin,[side*0.64,y-0.02,0],[0.16,0.21,0.11]);
    ball(g,0xdba18b,[side*0.68,y-0.03,0.07],[0.075,0.11,0.045]);
  }
  if(monkey) {
    for(const side of [-1,1]) ball(g,0xffe4bb,[side*0.23,y+0.015,0.41],[0.3,0.36,0.19]);
    ball(g,0xf6d4a4,[0,y-0.23,0.49],[0.34,0.2,0.17]);
  }
  const eyes=[];
  for(const side of [-1,1]) {
    const eye=new THREE.Group();eye.position.set(side*0.235,y+0.035,monkey?0.577:0.523);g.add(eye);
    if(calm) tube(eye,INK,[[-0.085,0,0],[0,0.025,0.025],[0.085,0,0]],0.019);
    else {
      // Smaller, softer eyes; the monk's closed eyes and crocodile use separate paths.
      ball(eye,0xfff8e8,[0,0,0],[0.105,0.125,0.05]);
      ball(eye,0x514039,[side*-0.008,-0.005,0.044],[0.073,0.095,0.028]);
      ball(eye,0xffffff,[-0.02,0.036,0.069],[0.021,0.025,0.01]);
      ball(eye,0xbd9882,[0.024,-0.042,0.07],[0.011,0.014,0.006]);
    }
    eyes.push(eye);
    tube(g,INK,[[side*0.12,y+0.27,0.5],[side*0.23,y+0.29,0.49],[side*0.34,y+0.25,0.46]],0.019);
    ball(g,ogre?0x8eaf87:0xedac9e,[side*0.4,y-0.17,0.46],[0.105,0.055,0.025]);
  }
  ball(g,monkey?0xc79068:skin,[0,y-0.11,monkey?0.68:0.574],[0.085,0.075,0.065]);
  tube(g,0x8c5351,[[-0.1,y-0.29,0.526],[0,y-0.325,0.56],[0.1,y-0.29,0.526]],0.016);
  g.userData.eyes=eyes;
}
function hair(g,c=INK,long=false) {
  mesh(g,new THREE.SphereGeometry(0.685,24,16,0,Math.PI*2,0,Math.PI/2.15),c,[0,1.68,-0.02],[1,1,0.87]);
  for(let i=0;i<5;i++) ball(g,c,[(i-2)*0.2,2.025-Math.abs(i-2)*0.035,0.36],[0.16,0.19,0.13]);
  if(long) {
    ball(g,c,[0,1.5,-0.38],[0.56,0.68,0.24]);
    for(const side of [-1,1]) tube(g,c,[[side*0.56,1.96,-0.08],[side*0.59,1.4,0.01],[side*0.49,0.93,0.02]],0.12);
  }
}
function crown(g,y=2.15,size=1,c=GOLD) {
  const h=new THREE.Group();h.position.y=y;h.scale.setScalar(size);g.add(h);
  dress(h,c,[[0.42,0],[0.44,0.07],[0.36,0.19],[0.3,0.27],[0.22,0.37],[0.17,0.48],[0.11,0.65],[0,0.92]]);
  [0.045,0.19,0.36,0.5].forEach((y,i)=>ring(h,CREAM,[0,y,0],[0.43,0.35,0.225,0.155][i],0.022));
  for(const side of [-1,1]) tube(h,c,[[side*0.35,0.02,0],[side*0.55,0.18,0],[side*0.48,0.39,0]],0.043);
  ball(h,0xd86e70,[0,0.19,0.347],[0.08,0.11,0.036]);
  ball(h,CREAM,[-0.02,0.225,0.379],[0.018,0.025,0.01]);
}
function jewel(g,p,c=0x62b8ae) {
  ball(g,GOLD,p,[0.105,0.135,0.05]);ball(g,c,[p[0],p[1],p[2]+0.044],[0.064,0.085,0.025]);
}
function embroidery(g,y,r,c=CREAM) {
  for(let i=0;i<12;i++) {const a=i/12*Math.PI*2;ball(g,c,[Math.sin(a)*r,y,Math.cos(a)*r],[0.027,0.065,0.025]);}
}
function humanoid({skin=0xe9b287,outfit=0x458c86,trim=GOLD,long=false,bald=false,calm=false,monkey=false,ogre=false,robe=true,hairColor=INK,royal=true}={}) {
  const g=new THREE.Group();
  if(robe) {
    dress(g,outfit,[[0.43,0.2],[0.5,0.27],[0.45,0.55],[0.33,0.88]]);
    ring(g,trim,[0,0.27,0],0.48,0.033);embroidery(g,0.38,0.466);
  }
  ball(g,outfit,[0,0.99,0],[0.42,0.47,0.29]);
  ring(g,trim,[0,0.8,0],0.35,0.05);jewel(g,[0,0.82,0.31]);
  const arms=[];
  for(const side of [-1,1]) {
    if(!monkey) {
      ball(g,skin,[side*0.23,0.18,0],[0.145,0.24,0.15]);
      ball(g,0x654d48,[side*0.23,0.065,0.11],[0.17,0.095,0.25]);
    }
    const arm=new THREE.Group();arm.position.set(side*0.42,1.22,0);arm.rotation.z=side*0.13;g.add(arm);
    ball(arm,outfit,[side*0.055,-0.12,0],[0.18,0.23,0.19]);
    ball(arm,skin,[side*0.09,-0.35,0.025],[0.13,0.22,0.13]);
    ring(arm,trim,[side*0.09,-0.44,0.025],0.126,0.025);
    ball(arm,skin,[side*0.09,-0.53,0.04],[0.14,0.15,0.125]);arms.push(arm);
  }
  face(g,skin,1.76,{calm,monkey,ogre});
  if(!bald) { // Shift the scalp with the larger head.
    const scalp=new THREE.Group();scalp.position.y=0.11;g.add(scalp);hair(scalp,hairColor,long);
  }
  if(royal) {
    crown(g,2.27,0.87);
    for(const side of [-1,1]) {
      jewel(g,[side*0.6,1.56,0.075],0xdf9494);
      ball(g,trim,[side*0.38,1.3,0.06],[0.22,0.1,0.29]);
    }
    tube(g,trim,[[-0.27,1.32,0.24],[-0.12,1.15,0.32],[0.19,0.88,0.3]],0.045);
    embroidery(g,1.16,0.34,trim);
  }
  g.userData.arms=arms;
  return g;
}
function lotus(g,p,c=0xe89ba9) {
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2;ball(g,c,[p[0]+Math.cos(a)*0.1,p[1],p[2]+Math.sin(a)*0.1],[0.09,0.15,0.09]);}
  ball(g,CREAM,[p[0],p[1]+0.08,p[2]],[0.055,0.06,0.055]);
}
function macchanu() {
  const g=humanoid({skin:0xffe4bb,outfit:0x3f9d9c,monkey:true,hairColor:0xfff5dc,robe:false});
  // A continuous merfolk tail with broad coral fins, readable from either side.
  tube(g,0x4eaaa4,[[0,0.76,-0.14],[0,0.36,-0.3],[0.18,0.2,-0.67],[0.52,0.4,-0.84]],0.24);
  for(const side of [-1,1]) leaf(g,0xf0a1a0,[[0.46,0.36,-0.78],[0.56+side*0.2,0.53,-0.9],[0.56+side*0.38,0.84,-0.99]],0.18);
  for(let i=0;i<3;i++) ring(g,GOLD,[0,0.68-i*0.12,-0.18-i*0.04],0.25-i*0.015,0.022);
  tube(g,0xbd8748,[[0.77,0.1,0],[0.77,1.15,0],[0.77,2.1,0]],0.035);
  for(const side of [-1,0,1]) tube(g,GOLD,[[0.77,1.96,0],[0.77+side*0.21,2.08,0],[0.77+side*0.2,2.43-Math.abs(side)*0.1,0]],0.042);
  return g;
}
function chalawan() {
  const g=new THREE.Group();
  ball(g,0x559778,[0,0.65,-0.15],[0.7,0.5,1.04]);
  ball(g,0xdcd6a0,[0,0.39,0.45],[0.54,0.23,0.71]);
  ball(g,0x68aa86,[0,0.94,0.68],[0.73,0.58,0.67]);
  ball(g,0x315e53,[0,0.65,1.21],[0.65,0.11,0.57]);
  ball(g,0x9bc393,[0,0.57,1.22],[0.64,0.12,0.55]);
  ball(g,0x74b18a,[0,0.79,1.22],[0.68,0.2,0.57]);
  for(const side of [-1,1]) {
    ball(g,0x71ad86,[side*0.42,1.3,0.95],[0.27,0.26,0.24]);
    ball(g,0xfff9df,[side*0.43,1.32,1.135],[0.16,0.19,0.055]);
    ball(g,INK,[side*0.43,1.31,1.18],[0.09,0.14,0.04]);
    ball(g,0xffffff,[side*0.43-0.025,1.365,1.217],[0.026,0.032,0.012]);
    ball(g,0x386e5c,[side*0.31,0.94,1.58],[0.057,0.022,0.045]);
    for(const z of [-0.68,0.43]) {
      ball(g,0x559778,[side*0.67,0.33,z],[0.26,0.27,0.32]);
      ball(g,0x82b58b,[side*0.75,0.13,z+0.15],[0.27,0.14,0.34]);
      for(let i=0;i<3;i++) ball(g,CREAM,[side*0.75+(i-1)*0.13,0.115,z+0.43],[0.046,0.055,0.085]);
    }
    for(let i=0;i<3;i++) mesh(g,new THREE.ConeGeometry(0.045,0.12,12),CREAM,[side*(0.24+i*0.14),0.59,1.55]);
  }
  const curve=new THREE.CatmullRomCurve3([[0,0.65,-0.85],[-0.2,0.5,-1.43],[-0.65,0.5,-2.06],[-0.89,0.9,-2.45]].map(p=>new THREE.Vector3(...p)));
  const tail=new THREE.TubeGeometry(curve,32,1,12,false),pos=tail.attributes.position;
  for(let i=0;i<pos.count;i++){const t=Math.floor(i/13)/32,center=curve.getPointAt(t);const r=0.39*(1-t)+0.025;pos.setXYZ(i,center.x+(pos.getX(i)-center.x)*r,center.y+(pos.getY(i)-center.y)*r,center.z+(pos.getZ(i)-center.z)*r);}tail.computeVertexNormals();mesh(g,tail,0x559778);
  for(let i=0;i<6;i++) ball(g,0x3f7d68,[-Math.max(0,i-2)*0.14,1.08-i*0.07,0.1-i*0.37],[0.13,0.19-i*0.012,0.18]);
  crown(g,1.55,0.62);return g;
}
function aphai() {
  const g=humanoid({outfit:0x5a97bb,long:false});
  g.userData.arms.forEach((arm,i)=>{arm.userData.restX=-1.85;arm.rotation.x=-1.85;arm.rotation.z=(i?1:-1)*-0.35;});
  tube(g,0xbf8b43,[[-0.58,1.45,0.56],[0,1.47,0.63],[0.7,1.5,0.6]],0.047);
  for(let i=0;i<6;i++) ball(g,INK,[-0.3+i*0.125,1.485,0.674],[0.022,0.022,0.015]);
  tube(g,GOLD,[[0.69,1.48,0.6],[0.74,1.2,0.62],[0.7,1.08,0.61]],0.018);
  ball(g,0xc56668,[0.7,1.05,0.61],[0.07,0.12,0.045]);return g;
}
function ogre() {
  const g=humanoid({skin:0x83b397,outfit:0x957fae,long:true,ogre:true});
  for(const side of [-1,1]) {
    tube(g,CREAM,[[side*0.22,1.43,0.5],[side*0.29,1.52,0.65],[side*0.3,1.67,0.66]],0.045);
    for(let i=0;i<5;i++) ball(g,0x363947,[side*0.64,1.75-i*0.14,-0.11],[0.12,0.13,0.13]);
    ball(g,0xeab885,[side*0.64,1.08,-0.09],[0.14,0.07,0.14]);
  }
  for(let i=0;i<7;i++) {const a=(i-3)*0.23;ball(g,CREAM,[Math.sin(a)*0.38,1.14-Math.cos(a)*0.12,0.31],[0.06,0.08,0.032]);}
  g.scale.set(1.16,1.07,1.1); // Baked below so world scale switching stays consistent.
  const wrapper=new THREE.Group();wrapper.add(g);return wrapper;
}
function phraLo() {
  const g=humanoid({outfit:0xb85e66});
  for(let i=-2;i<=2;i++) {
    leaf(g,i%2?0x4c8e88:0x719e9d,[[i*0.06,0.68,-0.31],[i*0.19,1.1,-0.47],[i*0.3,1.7-Math.abs(i)*0.1,-0.51]],0.14);
    jewel(g,[i*0.21,1.37-Math.abs(i)*0.05,-0.5],0x6ca2bb);
  }
  tube(g,GOLD,[[0.45,1.3,0], [0.5,0.96,0.18],[0.33,0.61,0.32]],0.06);return g;
}
function twins() {
  const g=new THREE.Group();
  for(const side of [-1,1]) {
    const twin=humanoid({outfit:side<0?0xd993a4:0x9e8cbc,long:true});
    twin.scale.setScalar(0.83);twin.position.set(side*0.69,0,0);twin.rotation.y=side*-0.1;g.add(twin);
    ball(twin,INK,[side*0.5,2.1,-0.08],[0.22,0.24,0.22]);lotus(twin,[side*0.49,2.22,0.06],side<0?0xffd4a4:0xe3b8cc);
    lotus(twin,[side*-0.36,0.98,0.49],side<0?0xf7b8c6:0xdfc2e6);
  }
  return g;
}
function manora() {
  const g=humanoid({outfit:0x62a395,long:true});
  const wings=[];
  for(const side of [-1,1]) {
    const wing=new THREE.Group();wing.position.set(side*0.38,1.18,-0.14);g.add(wing);
    for(let i=0;i<7;i++) {
      const x=side*(0.35+i*0.13);
      leaf(wing,i%2?0xe4be63:0x4faaa5,[[0,0,0],[x*0.7,0.27-i*0.09,-0.04],[x,0.67-i*0.22,-0.12]],0.12);
      ball(wing,GOLD,[x*0.65,0.22-i*0.065,0.016],[0.05,0.07,0.03]);
    }
    wing.userData.side=side;wings.push(wing);
    for(let i=0;i<3;i++) leaf(g,i%2?GOLD:0x418e8c,[[side*0.08,0.7,-0.25],[side*(0.25+i*0.12),0.35,-0.55],[side*(0.38+i*0.14),0.08,-0.82]],0.14);
  }
  g.userData.wings=wings;return g;
}
function suthon() {
  const g=humanoid({outfit:0x517e92,robe:false});
  for(const side of [-1,1]) {
    ball(g,0x406176,[side*0.23,0.45,0],[0.2,0.25,0.23]);
    ring(g,GOLD,[side*0.23,0.28,0],0.18,0.025);
  }
  const bowPoints=[[0.68,0.26,0.1],[1.05,0.6,0.1],[1.14,1.04,0.1],[0.99,1.49,0.1],[0.65,1.76,0.1]];
  tube(g,0x9d734d,bowPoints,0.045);tube(g,CREAM,[bowPoints[0],[0.665,1.01,0.1],bowPoints[4]],0.012);
  for(const p of [bowPoints[0],bowPoints[4]]) ball(g,GOLD,p,[0.07,0.07,0.07]);
  mesh(g,new THREE.CylinderGeometry(0.17,0.13,0.7,16),0x9d734d,[-0.39,1.1,-0.39]);
  for(let i=0;i<3;i++) {tube(g,0xd5b77b,[[-0.49+i*0.09,1.25,-0.39],[-0.49+i*0.09,1.8,-0.39]],0.016);leaf(g,0xf3dfb6,[[-0.49+i*0.09,1.62,-0.39],[-0.49+i*0.09,1.77,-0.39],[-0.49+i*0.09,1.9,-0.39]],0.055);}
  return g;
}
function monk() {
  const g=humanoid({outfit:0xd9974d,skin:0xdcb28e,bald:true,calm:true,royal:false,trim:0xbb7b40});
  for(let i=0;i<4;i++) tube(g,0xb7793e,[[-0.29+i*0.075,1.28,0.19],[-0.1+i*0.075,0.8,0.33],[0.27+i*0.02,0.35,0.31]],0.035);
  for(const side of [-1,1]) {
    ball(g,0xdcb28e,[side*0.23,0.065,0.13],[0.18,0.085,0.24]);
    tube(g,0xb28b72,[[side*0.13,2.035,0.48],[side*0.24,2.055,0.46],[side*0.32,2.03,0.44]],0.012);
  }
  for(let i=0;i<10;i++) {const a=(i-4.5)*0.17;ball(g,0x805d48,[Math.sin(a)*0.38,1.22-Math.cos(a)*0.21,0.29],[0.043,0.047,0.038]);}
  ball(g,0x595e58,[0,0.85,0.48],[0.26,0.19,0.23]);ring(g,0xd7b473,[0,0.92,0.48],0.235,0.025);
  g.userData.arms.forEach((arm,i)=>{arm.userData.restX=-0.85;arm.rotation.x=-0.85;arm.rotation.z=(i?1:-1)*-0.5;});
  return g;
}
function mekhala() {
  const g=humanoid({outfit:0x50b6bd,long:true});
  const arm=g.userData.arms[1];arm.rotation.z=-1.9;
  // The crystal rests in her raised palm; the same sculpted face and crown as the cast.
  mesh(arm,new THREE.IcosahedronGeometry(0.23,0),0xb8f5ff,[0.09,-0.81,0.04],[1,1,1],{emissive:0x55cce5,emissiveIntensity:0.65,roughness:0.18,metalness:0.2});
  for(const side of [-1,1]) leaf(g,0xb3e5e5,[[side*0.25,1.25,-0.2],[side*0.85,1.06,-0.3],[side*1.02,0.42,-0.2]],0.13);
  lotus(g,[-0.56,2.05,0.15]);return g;
}
function ramasura() {
  const g=humanoid({skin:0xb95c51,outfit:0x80609c,ogre:true});
  for(const side of [-1,1]) {
    const tusk=mesh(g,new THREE.ConeGeometry(0.065,0.22,12),CREAM,[side*0.22,1.52,0.56]);
    tusk.rotation.z=side*-0.2;
  }
  tube(g,0x825b42,[[0.8,0.3,0.08],[0.8,1.2,0.08],[0.8,2.15,0.08]],0.055);
  const blade=new THREE.Shape();blade.moveTo(0,0.23);blade.quadraticCurveTo(0.52,0.46,0.59,0.13);blade.lineTo(0.59,-0.2);blade.quadraticCurveTo(0.26,-0.08,0,-0.13);blade.closePath();
  mesh(g,new THREE.ExtrudeGeometry(blade,{depth:0.09,bevelEnabled:true,bevelSize:0.035,bevelThickness:0.025,bevelSegments:2,steps:1}),0xcce6ee,[0.79,1.83,0.03]);
  jewel(g,[0.8,1.87,0.17],0x8dd8ed);return g;
}
function arjuna() {
  const g=humanoid({outfit:0x91b6cf});
  tube(g,GOLD,[[0.76,0.35,0.08],[0.76,0.78,0.08]],0.048);
  tube(g,GOLD,[[0.57,0.79,0.08],[0.76,0.82,0.08],[0.95,0.79,0.08]],0.04);
  leaf(g,0xe1edf5,[[0.76,0.8,0.08],[0.84,1.5,0.08],[0.7,2.12,0.08]],0.09);
  const shield=mesh(g,new THREE.SphereGeometry(1,24,16),GOLD,[-0.62,0.94,0.28],[0.32,0.38,0.085]);
  jewel(g,[-0.62,0.94,0.38],0x65a9cf);return g;
}
const factories={macchanu,chalawan,'phra-aphai-mani':aphai,'nang-phisua-samut':ogre,'phra-lo':phraLo,'phra-phuean-phaeng':twins,manora,suthon,'luang-pu-thuad':monk,mekhala,ramasura,arjuna};
export function createFolkloreCharacter(creature) {
  const g=(factories[creature.id]||humanoid)();g.name=creature.name_en+' handcrafted folklore figurine';
  g.userData.assetSource='Original rounded folklore figurine';return g;
}
export function animateFolkloreCharacter(model,time,index) {
  model.traverse(g=>{
    if(g.userData.eyes) {const phase=(time+index*0.73)%4.6;const openness=phase<0.14?0.12:1;g.userData.eyes.forEach(eye=>eye.scale.y=openness);}
    if(g.userData.wings) g.userData.wings.forEach(w=>w.rotation.y=w.userData.side*(0.08+Math.sin(time*1.6)*0.08));
    if(g.userData.arms) g.userData.arms.forEach((arm,i)=>arm.rotation.x=(arm.userData.restX||0)+Math.sin(time*1.5+index+i)*0.025);
  });
}
