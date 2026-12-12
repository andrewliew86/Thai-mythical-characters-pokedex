import * as THREE from 'three';
import { soften } from './soft-finish.js';

// Lathed cross sections with an optional angular offset for ridges and snow.
function surface(parent, color, profile, offset) {
  const material = new THREE.MeshStandardMaterial({color,roughness:.85});
  const geometry = new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),96);
  const positions = geometry.attributes.position;
  for(let i=0; i<positions.count; i++) {
    const a=2*Math.PI*geometry.attributes.uv.getX(i);
    const row=i%profile.length;
    const [r,y]=profile[row];
    const [dr,dy]=offset(a,row,r,y);
    positions.setXYZ(i,(r+dr)*Math.sin(a),y+dy,(r+dr)*Math.cos(a));
  }
  geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,material);
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);
}

export function sculptMountain(group) {
  group.rotation.y=Math.PI/4;
  const ridges = (a,r)=>r*(.023*Math.cos(9*a)+.012*Math.cos(5*a))*(1-Math.exp(-a*a*0.75))*(1-Math.exp(-((a-2*Math.PI)**2)*.75));
  surface(group,0xbd8052,[
    [4.1,-1.1],[4.13,-.12],[4.1,.14],[3.94,.42],[3.48,1.02],[3.06,1.68],[2.68,2.4],[2.35,3.14],[1.98,4.1],[1.57,5.14],[.85,5.68],[0,5.8]
  ],(a,i,r)=>[ridges(a,r),0]);

  // A turned-under hem overlaps the slopes, giving the snow a pillowy edge.
  surface(group,0xfff6f0,[
    [1.7,4.05],[2.04,3.94],[2.16,3.97],[2.2,4.06],[2.16,4.23],[2.01,4.55],[1.77,5.12],[1.51,5.65],[1.31,5.96],[1.05,6.14],[.74,6.22],[.38,6.25],[0,6.26]
  ],(a,i,r)=>{
    const dip=(.16*Math.sin(a*4)+.14*Math.cos(a*7)-.13*Math.cos(a*3))*Math.max(0,1-i*.093);
    return [ridges(a,r)-.405*dip,dip];
  });
  const sphere=new THREE.SphereGeometry(1,24,16);
  function oval(color,x,y,z,w,h,d) {
    const mesh=new THREE.Mesh(sphere,new THREE.MeshStandardMaterial({color,roughness:.78}));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
    group.add(mesh);return mesh;
  }
  const ink=0x432a29;
  for(const s of [-1,1]) {
    const eye=oval(ink,s*.62,2.66,2.505,.159,.214,.101);
    eye.rotation.x=-.44;
    oval(0xfff5dc,s*.62-.036,2.763,2.555,.044,.049,.033);
    const cheek=oval(0xf58977,s*1.046,2.386,2.47,.245,.132,.06);
    cheek.rotation.order="YXZ";cheek.rotation.set(-.46,s*.415,0);
    // Small cushions of moss around the base, leaving the walkway clear.
    for(let i=0;i<11;i++) {
      const a=s*(.64+i*.237),r=3.64;
      const h=.44+.12*Math.sin(i*4)+.11*Math.cos(i*3);
      const bush=oval([0x679646,0x8fb64e,0x4c9863][i%3],Math.sin(a)*r,.1,Math.cos(a)*r,.64,h+.33,.6);
      bush.castShadow=true;
    }
  }
  const smile=new THREE.CatmullRomCurve3([[-.235,2.427,2.679],[0,2.28,2.761],[.235,2.427,2.679]].map(p=>new THREE.Vector3(...p)));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(smile,20,.043,10,false),new THREE.MeshStandardMaterial({color:ink})));
  soften(group);
}

// Rounded timber, masonry and tiles. Project the outer subdivisions of a
// simple box onto the bevel to keep all six faces flat.
export function roundedBox(w,h,d,r=.075) {
  const box=new THREE.BoxGeometry(w,h,d,4,4,4);
  const p=box.attributes.position,n=box.attributes.normal;
  r=Math.min(r,w*.46,h*.46,d*.46);
  const half=new THREE.Vector3(w/2,h/2,d/2),v=new THREE.Vector3(),centre=new THREE.Vector3();
  const inner=half.clone().addScalar(-r);
  for(let i=0;i<p.count;i++) {
    v.fromBufferAttribute(p,i);
    for(const axis of ['x','y','z']) {
      if(Math.abs(v[axis])<half[axis]*.9) v[axis]=Math.sign(v[axis])*inner[axis];
    }
    centre.copy(v);
    for(const axis of ['x','y','z']) centre[axis]=THREE.MathUtils.clamp(v[axis],-inner[axis],inner[axis]);
    v.sub(centre).normalize();
    n.setXYZ(i,v.x,v.y,v.z);
    v.multiplyScalar(r).add(centre);
    p.setXYZ(i,v.x,v.y,v.z);
  }
  return box;
}

export function templeRoof(temple) {
  const gold=new THREE.MeshStandardMaterial({color:0xffba38,roughness:.4,metalness:.14});
  const vermilion=new THREE.MeshStandardMaterial({color:0xc84027});
  const jade=new THREE.MeshStandardMaterial({color:0x13746a});
  function place(geometry,mat,x,y,z) {
    const m=new THREE.Mesh(geometry,mat);
    m.position.set(x-.7,y,z);m.castShadow=m.receiveShadow=true;temple.add(m);return m;
  }
  function scroll(points,radius) {
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    place(new THREE.TubeGeometry(path,14,radius,8,false),gold,0,0,0);
  }
  // Three stepped gables, with gold bargeboards curling up at the eaves.
  for(let level=0;level<3;level++) {
    const x=2.96-level*.48,z=2.04-level*.27,y=2.53+level*.53;
    const height=x*.49;
    const slope=Math.atan(height/x);
    const sideLength=Math.hypot(height,x);
    const slab=roundedBox(sideLength+.06,.19,z*2);
    const edge=roundedBox(.15,.16,z*2+.13);
    for(const s of [-1,1]) {
      place(slab,level===1?jade:vermilion,s*x*.5,y+height*.5,0).rotation.z=-s*slope;
      place(edge,gold,x*s,y,0);
      for(const end of [-z,z]) {
        scroll([[0,y+height+.035,end],[s*x*.63,y+height*.37,end],[s*x,y+.025,end],[s*(x+.155),y+.31,end]],.071);
      }
    }
    // Fill the front and rear pediments beneath each pair of slopes.
    const triangle=new THREE.Shape();
    triangle.moveTo(-x+.16,0);triangle.lineTo(0,height-.06);triangle.lineTo(x-.16,0);triangle.closePath();
    place(new THREE.ExtrudeGeometry(triangle,{depth:z*2-.18,bevelEnabled:false}),level===1?vermilion:jade,0,y,-z+.09);
    place(roundedBox(x*2,.105,z*2),gold,0,y,0);
  }
  for(const s of [-1,1]) {
    scroll([[0,4.49,s*.97],[0,4.64,s*1.53],[0,5.08,s*1.64]],.089);
    for(const x of [-1.65,1.65]) {
      place(roundedBox(.79,1.05,.14),gold,x,1.54,1.449*s);
      place(roundedBox(.61,.88,.15),jade,x,1.54,1.49*s);
    }
    place(roundedBox(.134,1.46,.15),gold,s*.495,1.26,1.51);
    place(new THREE.SphereGeometry(.069,12,8),gold,s*.137,1.24,1.55);
  }
  place(roundedBox(1.19,.149,.22),gold,0,2.016,1.51);
  place(roundedBox(.41,.41,.132),gold,0,3.934,1.458).rotation.z=Math.PI/4;
  soften(temple);
}

// Small prints and grains share one repeating texture for the whole island.
export function terrainMaterial(random) {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#f7f7f7";ctx.fillRect(0,0,512,512);
  for(let i=0;i<9500;i++) {
    const x=random(i,91)*512,y=random(i,32)*512;
    const r=i%12===0?1+random(i,123)*3:.55;
    ctx.fillStyle=i%2?"#66514338":"#ffffffcc";
    ctx.beginPath();ctx.ellipse(x,y,r*1.7,r,i*.7,0,Math.PI*2);ctx.fill();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(7,6);map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:1});
}

export function lagoon() {
  const material=new THREE.MeshStandardMaterial({roughness:.55});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 coast;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncoast = position.xz;');
    shader.fragmentShader='varying vec2 coast;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float d = length(coast / vec2(25., 22.));
      float wave = sin(coast.x*2.3+coast.y)*.005 + cos(coast.y*2.8)*.005;
      float ripple = cos(coast.x*1.5-coast.y*2.) + sin(coast.x*4.+coast.y*5.)*.35;
      vec3 ocean = mix(vec3(.20,.79,.65), vec3(.035,.45,.55), smoothstep(1.,1.25,d+wave));
      ocean += .03*ripple;
      float foam = 1.-smoothstep(.001,.006,abs(d+wave-1.016));
      foam += (1.-smoothstep(.001,.004,abs(d-wave-1.045))) * smoothstep(.0,.85,ripple);
      diffuseColor.rgb=mix(ocean,vec3(.92,1.,.92),.78*foam);
    `);
  };
  return material;
}
