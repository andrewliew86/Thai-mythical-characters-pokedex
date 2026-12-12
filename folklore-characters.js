import { soften } from './soft-finish.js';
import * as THREE from 'three';
import { createVillageHead, createSoftAnimalEye, poseHead } from './village-character-head.js?v=faces3';
import { createMekhalaRedesign } from './mekhala-redesign.js?v=faces3';

// Rounded, individually dressed folklore figurines. All geometry is owned by its model.
const GOLD = 0xe8b54e, INK = 0x3e2629, CREAM = 0xffedc2;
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
function jewel(g,p,c=0x62b8ae) {
  ball(g,GOLD,p,[0.105,0.135,0.05]);ball(g,c,[p[0],p[1],p[2]+0.044],[0.064,0.085,0.025]);
}
function embroidery(g,y,r,c=CREAM) {
  for(let i=0;i<12;i++) {const a=i/12*Math.PI*2;ball(g,c,[Math.sin(a)*r,y,Math.cos(a)*r],[0.027,0.065,0.025]);}
}
function humanoid({skin=0xeaa474,outfit=0x458c86,trim=GOLD,long=false,bald=false,calm=false,monkey=false,ogre=false,robe=true,hairColor=INK,royal=true,curly=false,tilt=0,features={}}={}) {
  const g=new THREE.Group();
  if(robe && !long && !bald) {
    for(const side of [-1,1]) {
      ball(g,outfit,[side*.205,.475,0],[.252,.303,.277]);
      ring(g,trim,[side*.216,.277,0],.188,.025);
    }
    dress(g,outfit,[[.448,.537],[.46,.58],[.292,.875]]);
    ring(g,trim,[0,.56,0],.452,.023);
    embroidery(g,.64,.416,trim);
  } else if(robe) {
    dress(g,outfit,[[0.37,0.2],[0.4,0.27],[0.37,0.55],[0.28,0.88]]);
    ring(g,trim,[0,0.27,0],0.39,0.026);
    ring(g,trim,[0,0.51,0],0.374,0.014);
    embroidery(g,0.39,0.389,trim);
  }
  const bodice=dress(g,outfit,[[.30,.766],[.316,.95],[.372,1.16],[.351,1.27],[.22,1.34]]);bodice.scale.z=0.78;
  ring(g,trim,[0,0.8,0],.314,.041);jewel(g,[0,0.82,0.25]);
  const arms=[];
  for(const side of [-1,1]) {
    if(!monkey) {
      ball(g,skin,[side*0.23,0.18,0],[0.145,0.24,0.15]);
      ball(g,0x654d48,[side*0.23,0.065,0.11],[0.17,0.095,0.25]);
    }
    const arm=new THREE.Group();arm.position.set(side*0.34,1.22,0);arm.rotation.z=side*0.13;g.add(arm);
    mesh(arm,new THREE.CapsuleGeometry(0.12,0.16,6,16),outfit,[side*0.04,-0.12,0]);
    ring(arm,trim,[side*.04,-.218,0],.117,.021);
    ball(arm,skin,[side*0.09,-0.35,0.025],[0.095,0.22,0.095]);
    ring(arm,trim,[side*0.09,-0.44,0.025],0.096,0.02);
    ball(arm,skin,[side*0.09,-0.53,0.04],[0.128,0.137,0.125]);arms.push(arm);
  }
  const head=createVillageHead({skin,hairColor,hairStyle:curly?'curl':long?'bob':'short',ogre,long,bald,calm,monkey,lashes:long&&!monkey,earrings:royal&&long, ...features,irisColor:ogre?'#874125':long?'#79362a':'#904225'});
  head.scale.set(1.265,1.235,1.27);
  poseHead(head,1.925,tilt);
  g.add(head);
  if(royal) {
    for(const side of [-1,1]) {
      ball(g,trim,[side*0.38,1.3,0.06],[0.16,0.075,0.21]);
    }
    tube(g,trim,[[-0.27,1.32,0.24],[-0.12,1.15,0.32],[0.19,0.88,0.3]],0.045);
    tube(g,trim,[[.26,1.29,.19],[.13,1.14,.303],[-.12,.92,.253]],.026);
    jewel(g,[0,1.06,.297],outfit);
  }
  g.userData.arms=arms;
  return g;
}
function lotus(g,p,c=0xe89ba9) {
  for(let i=0;i<6;i++) {
    const a=i/6*Math.PI*2;
    ball(g,c,[p[0]+Math.cos(a)*.099,p[1]+Math.sin(a)*.099,p[2]],[.104,.067,.063]).rotation.z=a;
  }
  ball(g,GOLD,[p[0],p[1],p[2]+.056],[.066,.066,.046]);
}
function macchanu() {
  const g=humanoid({skin:0xffedd6,outfit:0x118d87,monkey:true,tilt:.09,hairColor:0xffeed9,robe:false});
  // A continuous merfolk tail with broad coral fins, readable from either side.
  tube(g,0x138d83,[[0,.80,0],[0,.42,.02],[-.35,.25,0],[-.85,.38,-.13],[-1.01,.70,-.15]],.234);
  for(const side of [-1,1]) {
    const fin=ball(g,0xf47b88,[-1.03+side*.149,.838,-.15],[.154,.337,.097]);
    fin.rotation.z=-side*.68;
    tube(g,0xffc277,[[-1.03,.64,-.05],[-1.03+side*.16,.86,-.05],[-1.03+side*.275,.995,-.09]],.017);
  }
  for(let i=0;i<3;i++) ring(g,GOLD,[0,.68-i*.112,0],.25,.015);
  g.userData.arms[1].rotation.z=.96;
  g.userData.arms[1].userData.restX=-.32;
  g.userData.arms[0].rotation.z=-.63;
  const staff=new THREE.Group(); staff.position.set(.07,0,.19);g.add(staff);
  tube(staff,0xbd8748,[[.77,.36,0],[.77,1.15,0],[.77,2.1,0]],.041);
  for(const side of [-1,0,1]) tube(staff,GOLD,[[.77,1.96,0],[.77+side*.21,2.08,0],[.77+side*.2,2.43-Math.abs(side)*.1,0]],.042);
  jewel(staff,[.77,2.08,.05]);
  return g;
}
function chalawan() {
  const g=new THREE.Group();
  ball(g,0x559778,[0,0.65,-0.15],[0.7,0.5,1.04]);
  ball(g,0xdcd6a0,[0,0.39,0.45],[0.54,0.23,0.71]);
  // A tilted, smiling muzzle. The butter-coloured jaw and mint snout
  // overlap along a short curved seam at the corners of his mouth.
  const head=new THREE.Group();
  head.position.set(0,1.025,.725);
  head.rotation.x=-.175;
  g.add(head);
  ball(head,0x80c489,[0,.035,0],[.77,.605,.681]);
  ball(head,0xf6d491,[0,-.232,.448],[.706,.283,.641]);
  ball(head,0x83c98b,[0,.018,.553],[.65,.242,.585]);
  for(const side of [-1,1]) {
    const socket=new THREE.Group();
    socket.position.set(side*.36,.393,.416);
    socket.rotation.y=side*.285;
    head.add(socket);
    ball(socket,0x70b57f,[0,0,-.059],[.294,.308,.277]);
    ball(socket,0xb8d58d,[0,0,0],[.249,.249,.245]);
    const eye=createSoftAnimalEye();
    socket.add(eye);
    (g.userData.eyes ??= []).push(eye);
    ball(head,0x84c588,[side*.519,-.05,.346],[.278,.282,.279]);
    ball(head,0xf78372,[side*.625,-.018,.582],[.154,.141,.079]).rotation.y=side*.424;
    ball(head,0x83c98b,[side*.205,.113,.944],[.176,.149,.149]);
    ball(head,0x386e5c,[side*.205,.202,1.05],[.058,.039,.029]).rotation.x=-.53;
    // Trace the seam of the two ellipsoids so the smile stays flush.
    const smile=[];
    for(let j=0;j<=16;j++) {
      const x=.573*j/16;
      let low=-.225,high=.018;
      const snout=y=>.553+.585*Math.sqrt(Math.max(0,1-(x/.65)**2-((y-.018)/.242)**2));
      for(let k=0;k<12;k++) {
        const y=(low+high)/2;
        const jaw=.448+.641*Math.sqrt(Math.max(0,1-(x/.706)**2-((y+.232)/.283)**2));
        if(snout(y)>jaw) high=y;
        else low=y;
      }
      smile.push([side*x,high,snout(high)]);
    }
    tube(head,0x5b3723,smile,.011);
    ball(head,CREAM,[side*.389,-.121,.935],[.069,.103,.062]);
    ball(head,CREAM,[side*.161,-.148,1.049],[.053,.071,.054]);
    for(const z of [-0.68,0.43]) {
      ball(g,0x559778,[side*0.67,0.33,z],[0.26,0.27,0.32]);
      ball(g,0x82b58b,[side*0.75,0.13,z+0.15],[0.27,0.14,0.34]);
      for(let i=0;i<3;i++) ball(g,CREAM,[side*0.75+(i-1)*0.13,0.115,z+0.43],[0.046,0.055,0.085]);
    }
  }
  ring(g,GOLD,[0,.79,.06],.744,.049);
  const curve=new THREE.CatmullRomCurve3([[0,0.65,-0.85],[-0.2,0.5,-1.43],[-0.65,0.5,-2.06],[-0.89,0.9,-2.45]].map(p=>new THREE.Vector3(...p)));
  const tail=new THREE.TubeGeometry(curve,32,1,12,false),pos=tail.attributes.position;
  for(let i=0;i<pos.count;i++){const t=Math.floor(i/13)/32,center=curve.getPointAt(t);const r=0.39*(1-t)+0.025;pos.setXYZ(i,center.x+(pos.getX(i)-center.x)*r,center.y+(pos.getY(i)-center.y)*r,center.z+(pos.getZ(i)-center.z)*r);}tail.computeVertexNormals();mesh(g,tail,0x559778);
  for(let i=0;i<6;i++) ball(g,0x3f7d68,[-Math.max(0,i-2)*0.14,1.08-i*0.07,0.1-i*0.37],[0.13,0.19-i*0.012,0.18]);
  return g;
}
function aphai() {
  const g=humanoid({outfit:0x4085bc,tilt:.065,features:{height:.104,brow:1.25}});
  g.userData.arms.forEach((arm,i)=>{arm.userData.restX=-1.85;arm.rotation.x=-1.85;arm.rotation.z=(i?1:-1)*-0.35;});
  tube(g,0xbf8b43,[[-0.58,1.45,0.68],[0,1.47,0.693],[0.7,1.5,0.68]],0.047);
  for(let i=0;i<6;i++) ball(g,INK,[-0.3+i*0.125,1.485,0.737],[0.022,0.022,0.015]);
  tube(g,GOLD,[[0.69,1.48,0.68],[0.74,1.2,0.62],[0.7,1.08,0.61]],0.018);
  ball(g,0xc56668,[0.7,1.05,0.61],[0.07,0.12,0.045]);return g;
}
function ogre() {
  const g=humanoid({skin:0xa2c87d,tilt:.095,features:{smile:25,spacing:.253,width:.085,height:.099},outfit:0x8848a3,long:true,ogre:true,hairColor:0x322031});
  for(const side of [-1,1]) {
    for(let i=0;i<5;i++) ball(g,0x363947,[side*0.72,1.89-i*0.16,-0.11],[0.12,0.13,0.13]);
    ball(g,0xeab885,[side*0.72,1.08,-0.09],[0.14,0.07,0.14]);
  }
  for(let i=0;i<7;i++) {const a=(i-3)*0.23;ball(g,CREAM,[Math.sin(a)*0.38,1.14-Math.cos(a)*0.12,0.31],[0.06,0.08,0.032]);}
  lotus(g,[-.578,2.36,.611],0xf96a88);
  g.scale.set(1.16,1.07,1.1); // Baked below so world scale switching stays consistent.
  const wrapper=new THREE.Group();wrapper.add(g);return wrapper;
}
function phraLo() {
  const g=humanoid({outfit:0xc94148,tilt:-.145,features:{spacing:.246,smile:25},hairColor:0x723e2b});
  for(let i=-2;i<=2;i++) {
    leaf(g,i%2?0x4c8e88:0x719e9d,[[i*0.06,0.68,-0.31],[i*0.19,1.1,-0.47],[i*0.51,1.7-Math.abs(i)*0.1,-0.51]],0.14);
    jewel(g,[i*0.21,1.37-Math.abs(i)*0.05,-0.5],0x6ca2bb);
  }
  lotus(g,[-.61,1.07,.38]);
  tube(g,0x599c60,[[-.61,1.08,.33],[-.54,.81,.19],[-.52,.59,.1]],.025);
  return g;
}
function twins() {
  const g=new THREE.Group();
  for(const side of [-1,1]) {
    const twin=humanoid({tilt:-side*.085,features:{width:.081,height:.1,smile:21},outfit:side<0?0xd993a4:0x9e8cbc,long:true});
    twin.scale.setScalar(0.82);twin.position.set(side*0.675,0,0);twin.rotation.y=side*-0.1;g.add(twin);
    ball(twin,INK,[side*0.43,2.55,-0.08],[0.22,0.24,0.22]);lotus(twin,[side*.584,2.375,.592],side<0?0xffd4a4:0xe3b8cc);
    lotus(twin,[side*-0.44,0.95,0.33],side<0?0xf7b8c6:0xdfc2e6);
  }
  return g;
}
function manora() {
  const g=humanoid({outfit:0x188f88,tilt:.115,features:{width:.084,brow:.72,smile:21},long:true});
  ball(g,INK,[0,2.61,-.12],[.32,.28,.30]);
  ring(g,GOLD,[0,2.54,-.12],.315,.034);
  lotus(g,[-.581,2.37,.61],0xfc6c89);
  g.userData.arms[0].rotation.z=-1.26;
  g.userData.arms[1].rotation.z=1.86;
  const wings=[];
  for(const side of [-1,1]) {
    const wing=new THREE.Group();wing.position.set(side*0.38,1.18,-0.14);g.add(wing);
    for(let i=0;i<7;i++) {
      const x=side*(.68+.052*i);
      leaf(wing,i%2?0xe4be63:0x4faaa5,[[0,0,0],[x*.66,.36-i*.099,-.04],[x,.945-i*.232,-.12]],.157);
      ball(wing,GOLD,[x*0.65,0.22-i*0.065,0.016],[0.05,0.07,0.03]);
    }
    wing.userData.side=side;wings.push(wing);
    for(let i=0;i<3;i++) leaf(g,i%2?GOLD:0x418e8c,[[side*0.08,0.7,-0.25],[side*(0.25+i*0.12),0.35,-0.55],[side*(0.38+i*0.14),0.08,-0.82]],0.14);
  }
  g.userData.wings=wings;return g;
}
function suthon() {
  const g=humanoid({outfit:0x28607b,tilt:.064,features:{brow:1.5,width:.081,height:.09,spacing:.24},robe:false,hairColor:0x422424});
  dress(g,0x28607b,[[.405,.573],[.395,.638],[.308,.825]]);
  ring(g,GOLD,[0,.584,0],.405,.025);
  for(const side of [-1,1]) {
    ball(g,0x406176,[side*.215,.487,0],[.226,.287,.24]);
    ring(g,GOLD,[side*0.23,0.28,0],0.18,0.025);
  }
  g.userData.arms[1].rotation.z=.49;
  const bowPoints=[[0.68,0.26,0.1],[1.05,0.6,0.1],[1.14,1.04,0.1],[0.99,1.49,0.1],[0.65,1.76,0.1]];
  tube(g,0x9d734d,bowPoints,0.045);tube(g,CREAM,[bowPoints[0],[0.665,1.01,0.1],bowPoints[4]],0.012);
  for(const p of [bowPoints[0],bowPoints[4]]) ball(g,GOLD,p,[0.07,0.07,0.07]);
  mesh(g,new THREE.CylinderGeometry(0.17,0.13,0.7,16),0x9d734d,[-0.39,1.1,-0.39]);
  for(let i=0;i<3;i++) {tube(g,0xd5b77b,[[-0.49+i*0.09,1.25,-0.39],[-0.49+i*0.09,1.8,-0.39]],0.016);leaf(g,0xf3dfb6,[[-0.49+i*0.09,1.62,-0.39],[-0.49+i*0.09,1.77,-0.39],[-0.49+i*0.09,1.9,-0.39]],0.055);}
  return g;
}
function monk() {
  const g=humanoid({outfit:0xe58323,skin:0xd1976c,bald:true,calm:true,tilt:.085,features:{smile:26},royal:false,trim:0xbb7b40});
  for(let i=0;i<4;i++) tube(g,0xb7793e,[[-0.29+i*0.075,1.28,0.19],[-0.1+i*0.075,0.8,0.33],[0.27+i*0.02,0.35,0.31]],0.035);
  for(const side of [-1,1]) {
    ball(g,0xd1976c,[side*0.23,0.065,0.13],[0.18,0.085,0.24]);
  }
  for(let i=0;i<10;i++) {const a=(i-4.5)*0.17;ball(g,0x805d48,[Math.sin(a)*0.38,1.22-Math.cos(a)*0.21,0.29],[0.043,0.047,0.038]);}
  ball(g,0x595e58,[0,0.85,0.48],[0.26,0.19,0.23]);ring(g,0xd7b473,[0,0.92,0.48],0.235,0.025);
  g.userData.arms.forEach((arm,i)=>{arm.userData.restX=-0.85;arm.rotation.x=-0.85;arm.rotation.z=(i?1:-1)*-0.5;});
  return g;
}
function mekhala() { return createMekhalaRedesign(); }
function ramasura() {
  const g=humanoid({skin:0xd64d3c,outfit:0x713995,ogre:true,curly:true,tilt:-.05,features:{brow:1.81,width:.08,height:.092,spacing:.241,smile:24}});
  topknot(g);
  g.userData.arms[1].rotation.z=.75;
  tube(g,0x825b42,[[0.8,0.3,0.08],[0.8,1.2,0.08],[0.8,2.15,0.08]],0.055);
  const blade=new THREE.Shape();blade.moveTo(0,0.23);blade.quadraticCurveTo(0.52,0.46,0.59,0.13);blade.lineTo(0.59,-0.2);blade.quadraticCurveTo(0.26,-0.08,0,-0.13);blade.closePath();
  mesh(g,new THREE.ExtrudeGeometry(blade,{depth:0.09,bevelEnabled:true,bevelSize:0.035,bevelThickness:0.025,bevelSegments:2,steps:1}),0xcce6ee,[0.79,1.83,0.03]);
  jewel(g,[0.8,1.87,0.17],0x8dd8ed);return g;
}
function topknot(g) {
  ball(g,INK,[0,2.602,-.07],[.263,.246,.263]);
  ring(g,GOLD,[0,2.585,-.07],.27,.036);
}
function arjuna() {
  const g=humanoid({outfit:0x68acd5,tilt:.043,features:{brow:1.29,height:.092,smile:22}});
  topknot(g);
  g.userData.arms[1].rotation.z=.75;
  tube(g,GOLD,[[0.76,0.35,0.08],[0.76,0.78,0.08]],0.048);
  tube(g,GOLD,[[0.57,0.79,0.08],[0.76,0.82,0.08],[0.95,0.79,0.08]],0.04);
  leaf(g,0xe1edf5,[[0.76,0.8,0.08],[0.84,1.5,0.08],[0.7,2.12,0.08]],0.09);
  const shield=mesh(g,new THREE.SphereGeometry(1,24,16),GOLD,[-0.62,0.94,0.28],[0.32,0.38,0.085]);
  jewel(g,[-0.62,0.94,0.38],0x65a9cf);return g;
}
const factories={macchanu,chalawan,'phra-aphai-mani':aphai,'nang-phisua-samut':ogre,'phra-lo':phraLo,'phra-phuean-phaeng':twins,manora,suthon,'luang-pu-thuad':monk,mekhala,ramasura,arjuna};
export function createFolkloreCharacter(creature) {
  // The game scales the whole model when swapping styles. Keep the plush
  // proportions on a child so the island transform cannot overwrite them.
  const g=new THREE.Group();
  const figure=(factories[creature.id]||humanoid)();
  if(creature.id!=='chalawan') figure.scale.multiply(new THREE.Vector3(1.09,.97,1.08));
  g.add(figure);
  g.name=creature.name_en+' handcrafted folklore figurine';
  soften(g);
  g.userData.assetSource='Velvet folklore figurine';return g;
}
export function animateFolkloreCharacter(model,time,index) {
  model.traverse(g=>{
    if(g.userData.eyes) {
      const phase=(time+index*.73)%4.6;
      const blink=1-THREE.MathUtils.smoothstep(Math.abs(phase-.105),.016,.105);
      for(const eye of g.userData.eyes) {
        eye.morphTargetInfluences[0]=blink;
        eye.material.color.setScalar(1-.98*blink**3);
      }
    }
    if(g.userData.wings) g.userData.wings.forEach(w=>w.rotation.y=w.userData.side*(0.08+Math.sin(time*1.6)*0.08));
    if(g.userData.arms) g.userData.arms.forEach((arm,i)=>arm.rotation.x=(arm.userData.restX||0)+Math.sin(time*1.5+index+i)*0.025);
  });
}
