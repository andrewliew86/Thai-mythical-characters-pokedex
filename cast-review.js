import * as THREE from 'three';
import {createFolkloreCharacter} from './folklore-characters.js?v=faces3';

try {
  const cast=[['mekhala','Mekhala'],['ramasura','Ramasura'],['arjuna','Arjuna'],['macchanu','Macchanu'],['chalawan','Chalawan'],['phra-aphai-mani','Phra Aphai Mani'],['nang-phisua-samut','Nang Phisua Samut'],['phra-lo','Phra Lo'],['phra-phuean-phaeng','Phuean & Phaeng'],['manora','Manora'],['suthon','Suthon'],['luang-pu-thuad','Luang Pu Thuad']];
  const stage=document.querySelector('#gallery'),renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.setScissorTest(true);stage.prepend(renderer.domElement);
  const floor=document.createElement("canvas");
  floor.width=floor.height=128;
  const ctx=floor.getContext("2d");
  const shade=ctx.createRadialGradient(64,64,4,64,64,64);
  shade.addColorStop(0,"#39251455");shade.addColorStop(1,"#39251400");
  ctx.fillStyle=shade;ctx.fillRect(0,0,128,128);
  const shadow=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(floor),transparent:true,depthWrite:false});
  const colors=[0xd4ebe4,0xf9e6cd,0xdceaf6,0xffeed2,0xdbead3,0xe4ebfb,0xe9e2f5,0xffe4d9,0xffe0e1,0xd7efe4,0xe8e9d7,0xffedd0];
  const scenes=cast.map(([id,name],i)=>{
    const scene=new THREE.Scene();scene.background=new THREE.Color(colors[i]);
    scene.add(new THREE.HemisphereLight(0xfff3df,0x83938b,2.3));
    const light=new THREE.DirectionalLight(0xfff0d5,3);light.position.set(-3,5,5);scene.add(light);
    const rim=new THREE.DirectionalLight(0xd6eef7,1.3);rim.position.set(3,2,-3);scene.add(rim);
    const model=createFolkloreCharacter({id,name_en:name});model.rotation.y=id==='phra-phuean-phaeng'?0:id==='chalawan'?.32:.22;
    const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    const scale=2.8/Math.max(size.y,size.x*0.85,size.z*0.7);model.scale.setScalar(scale);model.position.set(-center.x*scale,0.15-box.min.y*scale,-center.z*scale);scene.add(model);
    const base=new THREE.Mesh(new THREE.PlaneGeometry(3.1,2.2),shadow);
    base.position.y=.15;base.rotation.x=-Math.PI/2;scene.add(base);
    const camera=new THREE.PerspectiveCamera(32,1,0.1,30);camera.position.set(0,2.15,7.5);camera.lookAt(0,1.47,0);
    const tile=document.createElement('div'), label=document.createElement('span'), portrait=new Image();
    portrait.src='assets/portraits/'+id+'.webp';
    portrait.alt=name+' portrait';
    label.textContent=name; tile.append(portrait,label);
    document.querySelector('.labels').append(tile);
    const focus=new THREE.Vector3();
    let heads=0;
    model.traverse(node=>{
      if(node.userData.villageHead) {
        focus.add(node.localToWorld(new THREE.Vector3(0,1.96,0)));
        heads++;
      }
    });
    if(heads) focus.divideScalar(heads);
    else focus.copy(model.localToWorld(new THREE.Vector3(0,1,1)));
    const width=scale*(heads===2?3.45:heads===0?2.1:2.28);
    return {scene,camera,focus,width};
  });
  const buttons=[...document.querySelectorAll('button[data-mode]')];
  let mode;
  function render() {
    const compare=mode==='compare', close=mode==='faces';
    const w=stage.clientWidth,h=stage.clientHeight,columns=(w<720?2:4)/(compare?2:1);
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,4096/h));
    renderer.setSize(w,h);
    document.querySelector(".labels").style.gridTemplateColumns="repeat("+columns+",1fr)";
    scenes.forEach(({scene,camera,focus,width},i)=>{
      const cw=w/columns,ch=h*columns/scenes.length,x=(i%columns)*cw,y=h-(Math.floor(i/columns)+1)*ch;
      renderer.setScissor(x,y,cw,ch);
      renderer.setViewport(x+(compare?cw/2:0),y,compare?cw/2:cw,ch);
      camera.aspect=(compare?cw/2:cw)/ch;
      if(close) {
        const distance=Math.max(width/camera.aspect,2.15)/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)));
        camera.position.copy(focus).add(new THREE.Vector3(0,distance*.185,distance));
        camera.lookAt(focus.x,focus.y-.12,focus.z);
      } else {
        camera.position.set(0,2.15,7.1*Math.max(1,.87/camera.aspect));
        camera.lookAt(0,1.28,0);
      }
      camera.updateProjectionMatrix();renderer.render(scene,camera);
    });
  }
  function selectMode() {
    mode=buttons.find(button=>'#'+button.dataset.mode===location.hash)?.dataset.mode||'cast';
    buttons.forEach(button=>button.setAttribute('aria-pressed',button.dataset.mode===mode));
    stage.classList.toggle('compare',mode==='compare');
    document.querySelector('#hint').textContent=mode==='compare'?'Card portrait on the left, 3D model on the right.':'';
    render();
  }
  buttons.forEach(button=>button.onclick=()=>{location.hash=button.dataset.mode;});
  window.addEventListener('hashchange',selectMode);
  selectMode();
  new ResizeObserver(render).observe(stage);
} catch(error){document.querySelector('#error').textContent=error.message;throw error;}
