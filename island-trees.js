import * as THREE from 'three';

export function createPalmTree() {
  const palm=new THREE.Group();
  const wood=new THREE.MeshStandardMaterial({color:0xb69770,roughness:0.92});
  const trunkCurve=new THREE.CatmullRomCurve3([[0,0,0],[0.04,0.85,0],[-0.04,1.65,0.02],[0.23,2.65,0]].map(p=>new THREE.Vector3(...p)));
  const geometry=new THREE.TubeGeometry(trunkCurve,24,1,16,false);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++) {
    const t=Math.floor(i/17)/24,c=trunkCurve.getPointAt(t),r=0.19-t*0.075;
    p.setXYZ(i,c.x+(p.getX(i)-c.x)*r,c.y+(p.getY(i)-c.y)*r,c.z+(p.getZ(i)-c.z)*r);
  }
  geometry.computeVertexNormals();const trunk=new THREE.Mesh(geometry,wood);palm.add(trunk);
  const bandMaterial=new THREE.MeshStandardMaterial({color:0x997b59,roughness:1});
  for(let i=1;i<11;i++) {
    const t=i/12,point=trunkCurve.getPointAt(t),band=new THREE.Mesh(new THREE.TorusGeometry(0.192-t*0.075,0.012,6,20),bandMaterial);
    band.position.copy(point);band.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),trunkCurve.getTangentAt(t));palm.add(band);
  }
  for(let i=0;i<9;i++) {
    const positions=[],indices=[],length=1.75+(i%3)*0.2,angle=i/9*Math.PI*2;
    for(let j=0;j<=28;j++) {
      const t=j/28,x=t*length,y=Math.sin(t*Math.PI)*0.47-t*t*0.66;
      const width=Math.sin(Math.PI*t)**0.6*.38*([8,14,20,24].includes(j)?.54:1);
      positions.push(x,y-0.04,-width,x,y+0.06,0,x,y-0.04,width);
      if(j<28){const a=j*3;indices.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
    const frond=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:[0x258858,0x4caa47,0x88bf3d][i%3],side:THREE.DoubleSide,roughness:0.84}));
    frond.position.set(0.23,2.65,0);frond.rotation.y=angle;palm.add(frond);
    const veinCurve=new THREE.CatmullRomCurve3(Array.from({length:9},(_,k)=>{const t=k/8;return new THREE.Vector3(t*length,Math.sin(t*Math.PI)*0.47-t*t*0.66+0.065,0);}));
    const vein=new THREE.Mesh(new THREE.TubeGeometry(veinCurve,16,0.014,5,false),new THREE.MeshStandardMaterial({color:0xa4cf64,roughness:0.9}));vein.position.copy(frond.position);vein.rotation.y=angle;palm.add(vein);
  }
  const coconutMaterial=new THREE.MeshStandardMaterial({color:0xa66432,roughness:0.92});
  for(let i=0;i<3;i++){const a=i/3*Math.PI*2,coconut=new THREE.Mesh(new THREE.SphereGeometry(.225,16,12),coconutMaterial);coconut.position.set(0.23+Math.cos(a)*0.18,2.45,Math.sin(a)*0.18);coconut.scale.y=1.18;palm.add(coconut);}
  palm.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});
  return palm;
}
