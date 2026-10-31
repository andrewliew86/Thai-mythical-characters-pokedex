import * as THREE from 'three';
import {createFolkloreCharacter} from './folklore-characters.js?v=20261031-2';

try {
  const cast=[['mekhala','Mekhala'],['ramasura','Ramasura'],['arjuna','Arjuna'],['macchanu','Macchanu'],['chalawan','Chalawan'],['phra-aphai-mani','Phra Aphai Mani'],['nang-phisua-samut','Nang Phisua Samut'],['phra-lo','Phra Lo'],['phra-phuean-phaeng','Phuean & Phaeng'],['manora','Manora'],['suthon','Suthon'],['luang-pu-thuad','Luang Pu Thuad']];
  const stage=document.querySelector('#gallery'),renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.setScissorTest(true);stage.prepend(renderer.domElement);
  const scenes=cast.map(([id,name])=>{
    const scene=new THREE.Scene();scene.background=new THREE.Color(0xe1e9dd);
    scene.add(new THREE.HemisphereLight(0xfff3df,0x83938b,2.3));
    const light=new THREE.DirectionalLight(0xfff0d5,3);light.position.set(-3,5,5);scene.add(light);
    const rim=new THREE.DirectionalLight(0xd6eef7,1.3);rim.position.set(3,2,-3);scene.add(rim);
    const model=createFolkloreCharacter({id,name_en:name});model.rotation.y=-0.20;
    const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    const scale=2.8/Math.max(size.y,size.x*0.85,size.z*0.7);model.scale.setScalar(scale);model.position.set(-center.x*scale,0.15-box.min.y*scale,-center.z*scale);scene.add(model);
    const camera=new THREE.PerspectiveCamera(32,1,0.1,30);camera.position.set(0,2.15,7.5);camera.lookAt(0,1.6,0);
    const label=document.createElement('span');label.textContent=name;document.querySelector('.labels').append(label);
    return {scene,camera};
  });
  function render(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h);scenes.forEach(({scene,camera},i)=>{const cw=w/4,ch=h/3,x=(i%4)*cw,y=h-(Math.floor(i/4)+1)*ch;renderer.setViewport(x,y,cw,ch);renderer.setScissor(x,y,cw,ch);camera.aspect=cw/ch;camera.updateProjectionMatrix();renderer.render(scene,camera);});}
  new ResizeObserver(render).observe(stage);render();
} catch(error){document.querySelector('#error').textContent=error.message;throw error;}
