import * as THREE from 'three';

// Shared approved facial proportions, relaxed eyes and sculpted strand-shaded hair.
// Each instance owns its materials/textures so style switching can dispose safely.
export function createVillageHead({skin=0xe8ad83,hairColor=0x29292e,hairStyle='bob',long=false,bald=false,calm=false,monkey=false,lashes=true,earrings=true,irisColor='#315d72'}={}) {
  const root=new THREE.Group();
  const gold=0xd7aa55;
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
  // Single smooth head. The facial marks follow its surface, so there are no eyeball spheres.
  oval(skin,[0,1.96,0],[0.53,0.55,0.455]);
  for(const s of [-1,1]) {
    oval(skin,[s*0.515,1.91,0],[0.085,0.12,0.07]);
    if(earrings) oval(gold,[s*0.53,1.75,0.025],[0.032,0.065,0.025]);
  }
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
  const ctx=canvas.getContext('2d');
  const ellipse=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();};
  if(monkey) {
    ellipse(290,500,175,220,'#ffe8c2');ellipse(734,500,175,220,'#ffe8c2');
    ellipse(512,752,210,120,'#f6d6aa');
  }
  for(const [x,side] of [[290,-1],[734,1]]) {
    const blush=ctx.createRadialGradient(x+side*28,682,5,x+side*28,682,105);blush.addColorStop(0,'#ec8f7390');blush.addColorStop(1,'#ec8f7300');ellipse(x+side*28,682,105,75,blush);
    if(calm) {
      ctx.strokeStyle='#725341';ctx.lineWidth=12;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(x-83,503);ctx.quadraticCurveTo(x,548,x+83,503);ctx.stroke();
      ctx.strokeStyle='#98735a';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x-70,391);ctx.quadraticCurveTo(x,370,x+70,391);ctx.stroke();
      continue;
    }
    // Painted enamel eyes: warm whites, deep irises and a soft lower lid.
    const white=ctx.createLinearGradient(0,360,0,647);white.addColorStop(0,'#d1b69c');white.addColorStop(0.25,'#fff6df');white.addColorStop(1,'#fff9e9');
    // A relaxed upper lid overlaps the iris; a little less exposed white avoids
    // the startled expression of a fully open oval eye.
    ctx.save();ctx.beginPath();ctx.moveTo(x-101,510);
    ctx.bezierCurveTo(x-99,367,x+92,368,x+101,505);
    ctx.bezierCurveTo(x+108,668,x-103,669,x-101,510);ctx.closePath();
    ctx.fillStyle=white;ctx.fill();ctx.clip();
    const iris=ctx.createLinearGradient(0,385,0,632);iris.addColorStop(0,'#142e43');iris.addColorStop(0.45,irisColor);iris.addColorStop(1,'#6c9da5');
    ellipse(x-side*5,508,80,123,iris);
    for(let i=0;i<28;i++){const a=i/28*Math.PI*2;ctx.strokeStyle=i%2?'#a0c4bf30':'#172e4c38';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-side*9+Math.cos(a)*37,506+Math.sin(a)*66);ctx.lineTo(x-side*9+Math.cos(a)*62,506+Math.sin(a)*105);ctx.stroke();}
    ellipse(x-side*5,503,32,63,'#263b46');
    ellipse(x-25,460,12,17,'#fffaf0');ellipse(x+22,552,5,8,'#b6dbdb');
    ctx.restore();
    ctx.strokeStyle='#655044';ctx.lineWidth=11;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x-101,510);ctx.bezierCurveTo(x-99,367,x+92,368,x+101,505);ctx.stroke();
    // A lifted outer eyelash, continuous with the lid.
    if(lashes){ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x+side*88,450);ctx.quadraticCurveTo(x+side*111,452,x+side*122,437);ctx.stroke();}
    ctx.strokeStyle='#86654e';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x-65,332);ctx.quadraticCurveTo(x,315,x+58,331);ctx.stroke();
  }
  // Clear U-shaped smile, with dimples and a warm lower-lip glaze.
  ctx.strokeStyle='#cf8a6a88';ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(446,771);ctx.quadraticCurveTo(512,816,578,771);ctx.stroke();
  ctx.strokeStyle='#654232';ctx.lineWidth=15;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(408,712);ctx.bezierCurveTo(443,818,535,844,614,715);ctx.stroke();
  ellipse(408,712,10,8,'#925c43');ellipse(614,715,10,8,'#925c43');
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const geom=new THREE.PlaneGeometry(0.94,0.88,64,64), pos=geom.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i);
    pos.setZ(i,0.455*Math.sqrt(Math.max(0,1-(x/0.53)**2-(y/0.55)**2))+0.002);
  }
  geom.computeVertexNormals();
  const decal=new THREE.Mesh(geom,new THREE.MeshStandardMaterial({map:texture,transparent:true,depthWrite:false,roughness:0.9,polygonOffset:true,polygonOffsetFactor:-1}));decal.position.y=1.96;root.add(decal);
  if(!calm) {
    const closedCanvas=document.createElement('canvas');closedCanvas.width=1024;closedCanvas.height=1024;
    const closed=closedCanvas.getContext('2d');closed.drawImage(canvas,0,0);
    for(const x of [290,734]) {
      closed.clearRect(x-137,361,274,279);
      if(monkey){closed.fillStyle='#ffe8c2';closed.fillRect(x-137,361,274,279);}
      closed.strokeStyle='#725341';closed.lineWidth=12;closed.lineCap='round';
      closed.beginPath();closed.moveTo(x-83,503);closed.quadraticCurveTo(x,548,x+83,503);closed.stroke();
    }
    const closedTexture=new THREE.CanvasTexture(closedCanvas);closedTexture.colorSpace=THREE.SRGBColorSpace;
    root.userData.faceMaterial=decal.material;root.userData.openFaceTexture=texture;root.userData.closedFaceTexture=closedTexture;
  }
  // Soft button nose catches light without the previous sharp cone.
  oval(new THREE.Color(skin).lerp(new THREE.Color(0xdd9270),0.22).getHex(),[0,1.83,0.454],[0.061,0.035,0.035]);
  if(!bald) {
  // One continuous bob with a cut fringe; silhouette and highlights are sculpted
  // into a shell instead of assembled from ellipsoids.
  const hc=document.createElement('canvas');hc.width=1024;hc.height=1024;
  const hctx=hc.getContext('2d');hctx.fillStyle='#'+new THREE.Color(hairColor).getHexString();hctx.fillRect(0,0,1024,1024);
  for(let i=0;i<80;i++) {
    const x=i/80*1024,w=5+(i%5)*3;
    const sheen=hctx.createLinearGradient(0,0,0,1024);sheen.addColorStop(0,'#81796f00');sheen.addColorStop(0.32,'#81796f20');sheen.addColorStop(0.53,'#81796f45');sheen.addColorStop(0.75,'#81796f15');sheen.addColorStop(1,'#160f1200');
    hctx.strokeStyle=sheen;hctx.lineWidth=w;hctx.beginPath();hctx.moveTo(x,0);hctx.bezierCurveTo(x+8,350,x-10,660,x+6,1024);hctx.stroke();
  }
  const ht=new THREE.CanvasTexture(hc);ht.colorSpace=THREE.SRGBColorSpace;ht.anisotropy=8;
  const hp=[],huv=[],hi=[],cols=160,rows=64;
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const phi=i/cols*Math.PI*2,front=Math.cos(phi),t=j/rows;
    const a=Math.atan2(Math.sin(phi),Math.cos(phi));
    const notch=0.11*Math.exp(-(((Math.abs(a)-0.28)/0.035)**2));
    const fringeCut=1.16+0.025*Math.cos(a*4)-notch;
    const transition=THREE.MathUtils.smoothstep(front,0.58,0.72);
    const cut=THREE.MathUtils.lerp((long?2.80:hairStyle==='short'?1.88:2.36)+0.018*Math.cos(phi*9),fringeCut,transition);
    const theta=t*cut,r=Math.sin(Math.min(theta,Math.PI/2))*(1-0.075*THREE.MathUtils.smoothstep(t,0.82,1));
    const groove=1+0.004*Math.sin(phi*58)*Math.sin(theta);
    const flare=1+0.055*t*t;
    hp.push(0.559*r*Math.sin(phi)*flare*groove,2.00+0.57*Math.cos(theta),-0.025+0.49*r*Math.cos(phi)*flare*groove);
    huv.push(i/cols,1-t);
    if(j<rows&&i<cols){const a=j*(cols+1)+i,b=a+cols+1;hi.push(a,b,a+1,a+1,b,b+1);}
  }
  const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));hg.setAttribute('uv',new THREE.Float32BufferAttribute(huv,2));hg.setIndex(hi);hg.computeVertexNormals();
  const coiffure=new THREE.Mesh(hg,new THREE.MeshPhysicalMaterial({map:ht,roughness:0.65,clearcoat:0.12,clearcoatRoughness:0.65,side:THREE.DoubleSide}));coiffure.castShadow=true;coiffure.receiveShadow=true;root.add(coiffure);
  }
  root.userData.villageHead=true;
  return root;
}

// The crocodile's eyelids follow its eye mounds, without protruding eyeballs.
export function createSoftAnimalEye() {
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=320;
  const c=canvas.getContext('2d');
  c.beginPath();c.moveTo(20,165);c.bezierCurveTo(20,30,235,30,236,163);c.bezierCurveTo(236,305,20,305,20,165);c.closePath();
  c.fillStyle='#fff3ce';c.fill();c.save();c.clip();
  const iris=c.createLinearGradient(0,55,0,275);iris.addColorStop(0,'#4a482d');iris.addColorStop(1,'#bb9d53');
  c.fillStyle=iris;c.beginPath();c.ellipse(130,172,84,129,0,0,Math.PI*2);c.fill();
  c.fillStyle='#303a30';c.beginPath();c.ellipse(130,165,31,88,0,0,Math.PI*2);c.fill();
  c.fillStyle='#fff8df';c.beginPath();c.ellipse(108,115,12,18,0,0,Math.PI*2);c.fill();c.restore();
  c.strokeStyle='#41674d';c.lineWidth=13;c.lineCap='round';c.beginPath();c.moveTo(20,165);c.bezierCurveTo(20,30,235,30,236,163);c.stroke();
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const geo=new THREE.PlaneGeometry(0.34,0.40,16,16),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,0.12*Math.sqrt(Math.max(0,1-(x/0.27)**2-(y/0.26)**2)));}geo.computeVertexNormals();
  return new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:texture,transparent:true,depthWrite:false,roughness:0.82}));
}
