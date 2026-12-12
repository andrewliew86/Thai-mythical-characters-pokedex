import * as THREE from 'three';
import { soften } from './soft-finish.js';

const centre = 1.96;
const radius = .535;
// Round forehead, full cheeks and a softly flattened chin. The eye patches
// use this same profile so their edges follow the face even during blinks.
function section(y) {
  const h = y / radius;
  return Math.sqrt(Math.max(0, 1 - h*h)) * (1 + .44 * Math.min(h, 0)**2);
}
function depth(x,y) {
  return .49 * Math.sqrt(Math.max(0, section(y)**2 - (x/.56)**2));
}

function texture(canvas) {
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function paintFace({skin, monkey, calm, lashes, ogre, brow, smile, spacing, eyeY}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.translate(512, 256);
  ctx.fillStyle = '#' + new THREE.Color(monkey ? 0xfff2df : skin).getHexString();
  ctx.fillRect(-512,-256,1024,512);
  function arc(x,y,cx,cy,ex,ey,color,width) {
    ctx.strokeStyle=color; ctx.lineWidth=width; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(cx,cy,ex,ey); ctx.stroke();
  }
  function glow(x,y,w,h,color) {
    ctx.save(); ctx.translate(x,y); ctx.scale(w,h);
    const fade=ctx.createRadialGradient(0,0,.2,0,0,1);
    fade.addColorStop(0,color+'dd'); fade.addColorStop(.55,color+'a6'); fade.addColorStop(1,color+'00');
    ctx.fillStyle=fade; ctx.fillRect(-1,-1,2,2); ctx.restore();
  }
  const ink='#401914';
  if (monkey) {
    ctx.beginPath();
    for(const s of [1,-1]) {
      ctx.save(); ctx.scale(s,1); ctx.moveTo(0,-20);
      ctx.bezierCurveTo(58,-119,178,-37,140,64);
      ctx.quadraticCurveTo(122,151,0,155); ctx.lineTo(0,30); ctx.restore();
    }
    ctx.fillStyle='#faac80'; ctx.fill();
    glow(0,57,142,112,'#ffc49a');
  }
  if (calm) {
    for(const y of [-91,-69]) {
      arc(-91,y+7,-65,y-6,-10,y,'#a0472977',3);
      arc(-10,y,38,y+6,86,y-7,'#a0472977',3);
    }
  }
  const x=Math.asin(spacing/(.56*section(eyeY)))*512/Math.PI;
  const y=-Math.asin(eyeY/radius)*512/Math.PI;
  for (const side of [-1,1]) {
    ctx.save(); ctx.scale(side,1);
    glow(monkey?99:109,calm?57:65,calm?54:44,calm?39:36,ogre&&!lashes?'#e52240':ogre?'#f66667':'#fa5d62');
    if (!monkey) {
      // Taper both ends of the embroidered arches. Ramasura's slope is
      // reversed, and Suthon's brows are shorter and heavier than Arjuna's.
      ctx.save(); ctx.translate(x,y-(calm?58:53));
      ctx.rotate(calm?.21:ogre&&!lashes?-.24:brow>1?-.12:.07);
      ctx.scale(calm||brow>1.5?1.22:1,brow);
      ctx.beginPath(); ctx.moveTo(-25,3);
      ctx.bezierCurveTo(-18,-14,10,-17,25,5);
      ctx.quadraticCurveTo(28,10,22,7);
      ctx.quadraticCurveTo(1,-6,-20,7);
      ctx.quadraticCurveTo(-27,10,-25,3);
      ctx.fillStyle=calm?'#f9e8dd':ogre?'#341f25':'#4d251e';
      ctx.shadowColor='#64250e77'; ctx.shadowBlur=3; ctx.shadowOffsetY=2;ctx.fill();
      ctx.restore();
    }
    if (calm) {
      arc(33,23,65,-9,106,23,'#3a1710',7);
      arc(38,20,67,-5,97,19,'#391612',6);
      arc(44,32,75,41,104,28,'#a352326b',3);
      arc(109,21,117,21,125,16,'#a3523299',3);
      arc(42,40,56,53,59,84,'#a3523266',3);
    } else {
      ctx.globalAlpha=.48;
      glow(x,y-7,42,45,ogre?'#823c34':'#b05a36');
    }
    ctx.restore();
  }
  const lip=calm?44:monkey?40:43;
  arc(-smile,lip+2,0,lip+29,smile,lip+2,'#9d391563',8);
  arc(-smile,lip,0,lip+(ogre&&!lashes?20:28),smile,lip,ink,5.4);
  return texture(canvas);
}

// A shallow convex inset with a dark limbal rim, translucent-looking amber
// lower iris and a single softbox reflection. Keep the reflection on the
// same side of both eyes, independent of the direction of the eyelashes.
function eyeMap(color, lashes, side, lid) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.translate(128,128);
  function oval(x,y,w,h,fill) {
    ctx.fillStyle=fill; ctx.beginPath(); ctx.ellipse(x,y,w,h,0,0,2*Math.PI); ctx.fill();
  }
  const ink='#2e1412';
  if (lid) {
    ctx.save(); ctx.scale(side,1);
    ctx.beginPath(); ctx.moveTo(-77,-10);
    ctx.bezierCurveTo(-64,-99,39,-112,73,-37);
    if (lashes) {
      ctx.quadraticCurveTo(94,-30,108,-61);
      ctx.quadraticCurveTo(108,-41,92,-28);
      ctx.quadraticCurveTo(109,-28,121,-43);
      ctx.quadraticCurveTo(111,-13,71,-11);
    } else ctx.lineTo(77,-6);
    ctx.bezierCurveTo(32,-76,-40,-81,-77,-10);
    ctx.fillStyle=ink; ctx.fill();ctx.restore();
  }
  oval(0,0,72,72,'#260f0e');
  const iris=ctx.createRadialGradient(0,-30,18,0,-24,95);
  iris.addColorStop(0,'#241214'); iris.addColorStop(.48,'#381914');
  iris.addColorStop(.88,color); iris.addColorStop(1,'#492015');
  oval(0,0,65,67,iris);
  oval(0,-6,49,54,'#200d0bc9');
  const gleam=ctx.createLinearGradient(0,-68,0,4);
  gleam.addColorStop(0,'#ffede851'); gleam.addColorStop(1,'#ffeded00');
  oval(-3,-30,55,36,gleam);
  oval(-19,-32,21,19,'#fffafa35'); oval(-19,-32,17,14.5,'#fffafa');
  return texture(canvas);
}

function insetEye(material,rx,ry,surface) {
  const geo=new THREE.PlaneGeometry(1,1,32,24);
  const open=geo.attributes.position,closed=open.clone();
  for(let i=0;i<open.count;i++) {
    const u=open.getX(i)*256/72, v=open.getY(i)*256/72;
    const x=u*rx,y=v*ry;
    const dome=Math.max(0,1-u*u-v*v);
    open.setXYZ(i,x,y,surface(x,y)+.005+rx*.39*dome);
    const shut=ry*(.12*v+.22*u*u-.14);
    closed.setXYZ(i,x,shut,surface(x,shut)+.006);
  }
  geo.morphAttributes.position=[closed];
  return new THREE.Mesh(geo,material);
}

function eyeMaterial(color,lashes,side,lid) {
  return new THREE.MeshBasicMaterial({
    map:eyeMap(color,lashes,side,lid),toneMapped:false, transparent:true,
    alphaTest:.035,depthWrite:false
  });
}

export function poseHead(head,height,tilt=0) {
  head.rotation.set(-.18,0,tilt);
  head.position.set(0,-centre*head.scale.y,0).applyQuaternion(head.quaternion);
  head.position.y+=height;
}

export function createVillageHead({
  skin=0xe8ad83, hairColor=0x38242b, hairStyle='bob', long=false,
  bald=false, calm=false, monkey=false, lashes=true, earrings=true,
  irisColor='#914622', ogre=false, brow=calm?1.85:lashes?.78:1.04,
  spacing=monkey?.245:.232, eyeY=monkey?-.069:-.079,
  width=monkey?.082:.078, height=monkey?.103:.096, smile=23,
}={}) {
  const root=new THREE.Group();
  const gold=0xedaf46;
  const materials=new Map();
  function add(geometry,color,p=[0,0,0],scale=[1,1,1]) {
    if(!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.88}));
    const m=new THREE.Mesh(geometry,materials.get(color));
    m.position.set(...p); m.scale.set(...scale); m.castShadow=true; m.receiveShadow=true;
    root.add(m); return m;
  }
  const oval=(c,p,s,tilt=0)=>{
    const part=add(new THREE.SphereGeometry(1,24,18),c,p,s);
    part.rotation.z=tilt;
    return part;
  };
  const geo=new THREE.SphereGeometry(1,80,48,-Math.PI/2);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const cheek=1+.44*Math.min(0,pos.getY(i))**2;
    pos.setXYZ(i,pos.getX(i)*cheek,pos.getY(i),pos.getZ(i)*cheek);
  }
  geo.computeVertexNormals();
  const face=add(geo,0xffffff,[0,centre,0],[.56,radius,.49]);
  if(!ogre) face.material.color.setRGB(1,.86,.82);
  face.material.map=paintFace({skin,monkey,calm,lashes,ogre,brow,spacing,eyeY,smile});
  if(calm) oval(skin,[0,1.863,.484],[.055,.045,.041]);
  const eyes=[];
  for(const s of [-1,1]) {
    if(!calm) {
      const material=eyeMaterial(irisColor,lashes,s,lashes||ogre||brow>1.25);
      const eye=insetEye(material,width*.94,height*1.072,(x,y)=>depth(x+s*spacing,eyeY+y));
      eye.position.set(s*spacing,centre+eyeY,0); root.add(eye);eyes.push(eye);
    }
    if(ogre) {
      const tusk=add(new THREE.LatheGeometry([[0,-.055],[.03,-.051],[.044,-.035],[.045,-.014],[.03,.033],[.012,.067],[0,.071]].map(p=>new THREE.Vector2(...p)),20),
        0xffebc6,[s*.152,1.783,.466]);
      tusk.rotation.set(.19,0,s*.19);
    }
    // Press in the centre of the ear and tint the hollow, avoiding a
    // separate floating disc where the ear meets the cheek.
    const ear=oval(monkey?0xfff2df:skin,[s*(monkey?.599:.55),1.827,.103],
      monkey?[.221,.223,.123]:calm?[.134,.183,.097]:[.115,.137,.089]);
    ear.rotation.y=s*.32;
    const earPos=ear.geometry.attributes.position, tint=[];
    const shadow=monkey?new THREE.Color(0xe58b64):new THREE.Color(.65,.46,.37);
    for(let i=0;i<earPos.count;i++) {
      const z=earPos.getZ(i);
      const hollow=THREE.MathUtils.smoothstep(z,.66,.98);
      earPos.setZ(i,z-.68*hollow);
      const color=new THREE.Color(0xffffff).lerp(shadow,hollow);
      tint.push(color.r,color.g,color.b);
    }
    ear.geometry.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
    ear.geometry.computeVertexNormals();
    ear.material=ear.material.clone();
    ear.material.vertexColors=true;
    if(earrings) {
      oval(gold,[s*.563,1.723,.171],[.041,.041,.035]);
      oval(0xffefc9,[s*.563,1.65,.171],[.045,.055,.044]);
    }
  }
  if(eyes.length) root.userData.eyes=eyes;
  if(!bald) {
    // The cap is shorter over the forehead. The locks follow a tapered
    // swept curve, with a continuous cross section through each bend.
    const cap = new THREE.SphereGeometry(1,72,26,-Math.PI/2,2*Math.PI,0,Math.PI-.001);
    const pos=cap.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const a=(cap.attributes.uv.getX(i)-.5)*Math.PI*2;
      const t=1-cap.attributes.uv.getY(i);
      const front=THREE.MathUtils.smoothstep(Math.cos(a),.08,.72);
      const hairline=monkey?.88:1.012+.067*Math.cos(6*a);
      const cut=THREE.MathUtils.lerp(long?2.61:hairStyle==='bob'?2.38:1.90,hairline,front);
      const theta=t*cut, r=Math.sin(Math.min(theta,1.57))*(1-.105*t**10);
      const wave=1+.016*Math.cos(12*a+theta*2)*r;
      pos.setXYZ(i,.609*r*Math.sin(a)*wave,1.988+.582*Math.cos(theta),.538*r*Math.cos(a)*wave-.017);
    }
    cap.computeVertexNormals();
    add(cap,hairColor).material.side=THREE.DoubleSide;
    function lock(points,width,round=false) {
      const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
      const geo=new THREE.TubeGeometry(curve,24,1,12,false), p=geo.attributes.position;
      for(let i=0;i<p.count;i++) {
        const t=Math.floor(i/13)/24, center=curve.getPointAt(t);
        const r=width*Math.sin(Math.PI*t)**(round?.27:.59)*(1.25-.6*t);
        p.setXYZ(i,center.x+(p.getX(i)-center.x)*r,center.y+(p.getY(i)-center.y)*r,center.z+(p.getZ(i)-center.z)*r);
      }
      geo.computeVertexNormals(); add(geo,hairColor);
    }
    if(monkey) {
      for(const s of [-1,0,1]) {
        lock([[s*.235,2.22,.325],[s*.175,2.46,.295],[s*.115+.06,2.599,.145],[-.104,2.79-Math.abs(s)*.132,.09]],.126);
      }
      lock([[-.09,2.38,.35],[.031,2.56,.302],[.058,2.676,.2],[-.103,2.79,.09]],.092);
    } else if(hairStyle==='bob' && !long) {
      // A blunt fringe, with two waves framing the temples and ears.
      for(let i=0;i<4;i++) {
        const x=i*.068-.032;
        lock([[.01,2.555,.058],[x,2.476,.328],[x+.022,2.29,.47],[x+.04,2.183,.467]],.076,true);
      }
      for(const s of [-1,1]) {
        oval(hairColor,[s*.48,1.867,-.165],[.21,.351,.367],s*.11);
        lock([[-.033,2.523,.195],[s*.282,2.39,.368],[s*.468,2.074,.31],[s*.636,1.953,.106]],.134);
        lock([[s*.29,2.399,.228],[s*.518,2.278,.19],[s*.617,2.001,.038],[s*.6,1.748,-.129]],.121);
        lock([[s*.445,2.3,.22],[s*.536,1.982,.17],[s*.557,1.735,.051],[s*.424,1.623,.007]],.103);
      }
    } else if (hairStyle==='curl') {
      for(let i=-3;i<=3;i++) {
        const h=2.316-i*i*.018+.036*Math.abs(Math.sin(i*1.7));
        oval(hairColor,[i*.167,h,.359-i*i*.025],[.155,.148,.145]);
        const curl=[];
        for(let n=0;n<=12;n++) {
          const a=n*.54, r=.14-.009*n;
          curl.push([i*.167+r*Math.cos(a),h+r*Math.sin(a),.473-i*i*.025+n*.004]);
        }
        lock(curl,.036,true);
      }
      for(const s of [-1,1]) {
        oval(hairColor,[s*.536,2.083,.019],[.134,.183,.156]);
        oval(hairColor,[s*.531,1.936,-.155],[.157,.17,.15]);
      }
    } else {
      const part=long?0:.12;
      for(const s of [-1,1]) {
        const high=!long&&s===-1?.075:0;
        const end=long?.604:.649;
        const fall=long?.101:0;
        lock([[part,2.254,.396],[part+s*.093,2.35+high,.412],
          [part+s*.219,2.344+high,.386],[s*.428,2.178,.327],[s*end,2.147-fall,.104]],.121,true);
        lock([[part,2.334,.302],[part+s*.134,2.461+high,.321],
          [part+s*.246,2.436+high,.248],[s*.495,2.289,.233],[s*.624,2.301-fall,.024]],.131,true);
        lock([[part,2.301,.392],[part+s*.09,2.404+high,.479],[part+s*.212,2.392+high,.457],
          [s*.429,2.215,.414],[s*.554,2.133-fall*.45,.26],[s*end,2.142-fall,.114]],.041);
        lock([[s*.322,2.344,.282],[s*.484,2.103,.246],[s*.593,2.016,.144],[s*end,2.073-fall,.015]],.107,true);
        lock([[s*.42,2.22,.184],[s*.497,2.017,.193],[s*.519,1.891,.155],[s*.479,1.811,.157]],.061);
        if(long) oval(hairColor,[s*.445,1.998,-.119],[.217,.371,.339]);
      }
      if(!long) lock([[.23,2.424,.16],[-.08,2.562,.19],[-.4,2.399,.22],[-.626,2.473,.085]],.124);
    }
  }
  root.userData.villageHead=true;
  soften(root);
  return root;
}

export function createSoftAnimalEye() {
  const eye=insetEye(eyeMaterial('#824227',false,1,false),.137,.163,
    (x,y)=>.245*Math.sqrt(Math.max(0,1-(x/.249)**2-(y/.249)**2)));
  return eye;
}
