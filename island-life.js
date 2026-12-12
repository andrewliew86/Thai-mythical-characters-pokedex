import { createContactGate } from './island-contact.js';
import { ITEMS, REQUESTS, SAVE_KEY, restoreProgress, giveGift } from './island-progress.js';

// Small, deterministic island activities; the saved data is independent of Three.js.
export function createIslandLife({ THREE, scene, state, player, groundHeight, isOnIsland, noise, sunlight, hemisphere }) {
  let raw;
  try { raw = localStorage.getItem(SAVE_KEY); } catch { /* Session-only play is supported. */ }
  const progress = restoreProgress(raw, state.creatures.map(c => c.id));
  state.found = new Set(progress.found);
  const $ = (id) => document.getElementById(id);
  const journal = $('journal-dialog');
  const map = $('island-map');
  const ctx = map.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gatherables = [], butterflies = [], ripples = [];
  const collectionGate = createContactGate(0.5);
  let nearby = null, toastTimer, evening = false, lastMap = 0;
  const materials = new Map();
  const mat = (color) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.86 }));
    return materials.get(color);
  };
  const orbGeometry = new THREE.SphereGeometry(1, 10, 8);
  function orb(parent, color, x, y, z, sx, sy = sx, sz = sx) {
    const mesh = new THREE.Mesh(orbGeometry, mat(color));
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; parent.add(mesh); return mesh;
  }
  function toast(message) {
    $('island-toast').textContent = message; $('island-toast').hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('island-toast').hidden = true; }, 3600);
  }
  function save() {
    progress.found = [...state.found];
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); }
    catch { $('save-status').textContent = 'Progress stays in this visit'; }
    refresh();
  }
  function refresh() {
    $('found-count').textContent = state.found.size;
    $('bag-count').textContent = Object.values(progress.bag).reduce((a, b) => a + b, 0);
    $('friend-count').textContent = progress.gifts.length;
    $('friend-total').textContent = state.creatures.length;
  }
  function renderJournal() {
    $('journal-content').innerHTML = `<p class="journal-intro">A pocketful of little wonders. Collect along the trails, meet the island’s legends, and bring each one a thoughtful gift.</p>
      <div class="bag-grid">${Object.entries(ITEMS).map(([key, name]) => `<div><span>${{mango:'🥭',lotus:'✿',shell:'🐚'}[key]}</span><strong>${progress.bag[key]}</strong><small>${name}</small></div>`).join('')}</div>
      <h3>Island friendships <span>${progress.gifts.length} / ${state.creatures.length}</span></h3>
      <div class="friend-list">${state.creatures.map(c => `<div><img src="${c.image}" alt="" width="40" height="44"><span>${progress.gifts.includes(c.id) ? '♥' : state.found.has(c.id) ? '♡' : '·'}</span><div><strong>${c.name_en}</strong><small>${progress.gifts.includes(c.id) ? 'A new island friend' : state.found.has(c.id) ? 'Would love a ' + ITEMS[REQUESTS[c.id][0]].toLowerCase() : 'Meet in ' + c.region}</small></div></div>`).join('')}</div>
      <p class="journal-intro">${progress.gifts.length === state.creatures.length ? '✦ Island friend! Your kindness has reached every corner of the island.' : 'Make a friend of every legend to earn the Island Friend keepsake.'} Fruit, flowers, and shells return after two minutes.</p>`;
  }
  function openJournal() {
    if (document.querySelector('dialog[open]')) return;
    state.keys.clear(); state.touch.clear(); renderJournal(); journal.showModal();
  }
  $('journal-button').addEventListener('click', openJournal);
  $('close-journal').addEventListener('click', () => journal.close());
  $('time-button').addEventListener('click', () => {
    evening = !evening;
    $('time-button').textContent = evening ? '☾ Golden hour' : '☀ Slow afternoon';
    $('time-button').setAttribute('aria-pressed', String(evening));
    sunlight.color.set(evening ? 0xffb878 : 0xffefd4);
    sunlight.intensity = evening ? 2.1 : 2.5;
    hemisphere.intensity = evening ? 1.65 : 2.2;
    scene.background.set(evening ? 0xe8b2a5 : 0xb6dfde);
    scene.fog.color.copy(scene.background);
  });
  function gather() {
    if (!nearby || document.querySelector('dialog[open]')) return;
    if (progress.bag[nearby.kind] >= 99) { toast('Your pockets are full of ' + ITEMS[nearby.kind].toLowerCase() + 's. Share a gift!'); return; }
    progress.bag[nearby.kind]++; progress.harvested[nearby.id] = Date.now(); nearby.group.visible = false;
    toast('+1 ' + ITEMS[nearby.kind] + ' · tucked into your pocket'); nearby = null; $('gather-button').hidden = true; save();
  }
  $('gather-button').addEventListener('click', gather);
  window.addEventListener('keydown', event => {
    if (event.repeat || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    if (event.key.toLowerCase() === 'j') openJournal();
    if (event.key.toLowerCase() === 'f') gather();
  });

  // Trailside pickups remain in fixed locations, making every request achievable.
  const spots = [
    [-4, 2, 'mango'], [-6, -3, 'mango'], [-2, 6, 'mango'], [5, 12, 'mango'], [12, 15, 'mango'],
    [-9, 0, 'lotus'], [-9, -5, 'lotus'], [-8, -12, 'lotus'], [-15, -10, 'lotus'], [7, 16, 'lotus'],
    [12, 3, 'shell'], [17, 5, 'shell'], [18, 9, 'shell'], [15, 0, 'shell'], [20, 2, 'shell'],
  ];
  spots.forEach(([x, z, kind], id) => {
    const group = new THREE.Group(); group.position.set(x, groundHeight(x, z) + 0.65, z);
    if (kind === 'mango') {
      orb(group, 0xf2b34c, 0, 0.3, 0, 0.26, 0.35, 0.24);
      orb(group, 0x458b55, 0.12, 0.61, 0, 0.2, 0.05, 0.08).rotation.z = 0.3;
    } else if (kind === 'lotus') {
      orb(group, 0x5c985c, 0, 0.07, 0, 0.38, 0.055, 0.33);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; orb(group, 0xf4a8b4, Math.cos(a)*0.16, 0.2, Math.sin(a)*0.16, 0.12, 0.22, 0.12); }
      orb(group, 0xffd878, 0, 0.3, 0, 0.11);
    } else {
      for (let i = 0; i < 5; i++) orb(group, i%2 ? 0xf3c5ac : 0xffead2, (i-2)*0.075, 0.12, 0, 0.075, 0.1, 0.16 + Math.sin(i/4*Math.PI)*0.1);
    }
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.46, 24), new THREE.MeshBasicMaterial({ color: 0xfff0bd, side: THREE.DoubleSide, transparent:true, opacity:0.65 }));
    halo.rotation.x = -Math.PI/2; halo.position.y = 0.025; group.add(halo);
    scene.add(group); gatherables.push({group, kind, id, baseY: group.position.y});
  });

  // Low-cost meadow flowers: two instanced draws for hundreds of petals and centers.
  const count = 420, dummy = new THREE.Object3D();
  const petals = new THREE.InstancedMesh(orbGeometry, mat(0xffffff), count*5);
  const centers = new THREE.InstancedMesh(orbGeometry, mat(0xf9d778), count);
  let used = 0;
  for (let i = 0; i < 900 && used < count; i++) {
    const x = noise(i, 33)*46-23, z = noise(i, 41)*40-20;
    if (!isOnIsland(x,z) || (x > 8 && z < 10) || Math.abs(x+11) < 2 || Math.abs(z-3) < 1.1) continue;
    const color=new THREE.Color([0xfff8d8,0xff778a,0xc99bec,0xffbd43][i%4]);
    const y=groundHeight(x,z)+.63, size=.78+noise(i,17)*.55;
    for(let petal=0;petal<5;petal++) {
      const a=i+petal*Math.PI*2/5;
      dummy.position.set(x+Math.cos(a)*.113*size,y,z+Math.sin(a)*.113*size);
      dummy.scale.set(.108*size,.041,.078*size);
      dummy.rotation.y=-a;dummy.updateMatrix();
      petals.setMatrixAt(used*5+petal,dummy.matrix);
      petals.setColorAt(used*5+petal,color);
    }
    dummy.position.set(x,y+.038,z);
    dummy.scale.setScalar(.077*size);dummy.updateMatrix();centers.setMatrixAt(used++,dummy.matrix);
  }
  petals.count=used*5;centers.count=used;scene.add(petals,centers);
  for (let i=0;i<12;i++) {
    const group = new THREE.Group();
    const wings = [-1,1].map(side => orb(group, i%2 ? 0xffe6a0 : 0xf2b3c8, side*0.12,0,0,0.13,0.025,0.18));
    scene.add(group); butterflies.push({group,wings,x:noise(i,51)*30-15,z:noise(i,53)*25-12});
  }
  for(let i=0;i<34;i++) {
    const a = i/34*Math.PI*2;
    const r = new THREE.Mesh(new THREE.RingGeometry(0.7,0.75,24),new THREE.MeshBasicMaterial({color:0xd4f6eb,transparent:true,opacity:0.3,side:THREE.DoubleSide,depthWrite:false}));
    r.rotation.x=-Math.PI/2; r.position.set(Math.cos(a)*27,0.14,Math.sin(a)*24); scene.add(r); ripples.push(r);
  }
  function drawMap() {
    const w=180,h=150;
    ctx.clearRect(0,0,w,h); ctx.fillStyle='#b9ddd8'; ctx.fillRect(0,0,w,h);
    ctx.save(); ctx.translate(87,75); ctx.scale(2.7,2.7);
    ctx.fillStyle='#e9d5a4'; ctx.beginPath(); ctx.ellipse(0,0,25,22,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#99b978'; ctx.beginPath(); ctx.ellipse(0,0,23,20,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#76bac0'; ctx.lineWidth=1.6; ctx.beginPath();ctx.moveTo(-11,-6);ctx.lineTo(-11,10);ctx.stroke();
    ctx.strokeStyle='#a88760';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(15,7);ctx.lineTo(25,9.4);ctx.stroke();
    ctx.fillStyle='#e3c474';ctx.beginPath();ctx.moveTo(8,-10);ctx.lineTo(12,-17);ctx.lineTo(16,-10);ctx.closePath();ctx.fill();
    for(const m of state.sprites) {ctx.fillStyle=progress.gifts.includes(m.userData.creature.id)?'#cf7787':'#fff7df';ctx.beginPath();ctx.arc(m.position.x,m.position.z,0.85,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#28584e';ctx.strokeStyle='#fff';ctx.lineWidth=0.6;ctx.beginPath();ctx.arc(player.position.x,player.position.z,1.25,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
  }
  refresh();
  return {
    isPaused: () => journal.open,
    save,
    encounter(creature, first) {
      save();
      const [item, request] = REQUESTS[creature.id];
      const panel = document.createElement('section'); panel.className='friend-request';
      const gifted = progress.gifts.includes(creature.id);
      panel.innerHTML = `<span class="friend-heart">${gifted ? '♥' : '♡'}</span><div><strong>${gifted ? 'An island friendship' : 'A little kindness'}</strong><p>${gifted ? 'Thank you for the gift. It’s lovely to see you again!' : request}</p></div><button class="soft-button" id="gift-button" ${gifted || !progress.bag[item] ? 'disabled' : ''}>${gifted ? 'Friends ♥' : 'Give ' + ITEMS[item] + ' · ' + progress.bag[item] + ' in bag'}</button>`;
      $('legend-content').prepend(panel);
      panel.querySelector('button').addEventListener('click', () => {
        if (!giveGift(progress,creature.id)) return;
        save(); panel.querySelector('p').textContent='Thank you! You’ve made my day.'; panel.querySelector('button').textContent='Friends ♥';panel.querySelector('button').disabled=true;panel.querySelector('.friend-heart').textContent='♥';
        toast(progress.gifts.length === state.creatures.length ? '✦ Island Friend keepsake earned. All legends befriended, one happy island.' : '♥ A new friendship with ' + creature.name_en);
      });
      if(first) toast('✦ ' + creature.name_en + ' added to your field journal');
    },
    update(elapsed) {
      let distance = 2.15; nearby = null;
      const now=Date.now();
      gatherables.forEach(item => {
        item.group.visible = !progress.harvested[item.id] || now-progress.harvested[item.id]>=120000;
        if(!item.group.visible) return;
        if(!reducedMotion) item.group.position.y=item.baseY+Math.sin(elapsed*2+item.id)*0.045;
        const d=Math.hypot(item.group.position.x-player.position.x,item.group.position.z-player.position.z);
        if(d<distance){distance=d;nearby=item;}
      });
      const touched=collectionGate.update(gatherables.filter(item=>item.group.visible).map(item=>({
        id:item.id, radius:0.9,
        distance:Math.hypot(item.group.position.x-player.position.x,item.group.position.z-player.position.z),
      })), !!document.querySelector('dialog[open]'));
      for(const id of touched) { nearby=gatherables.find(item=>item.id===id); gather(); }
      $('gather-button').hidden=!nearby || !!document.querySelector('dialog[open]');
      if(nearby) $('gather-button').textContent='F · Collect ' + ITEMS[nearby.kind];
      butterflies.forEach((b,i)=>{if(reducedMotion) {b.group.visible=false;return;} b.group.position.set(b.x+Math.sin(elapsed*0.4+i)*1.8,groundHeight(b.x,b.z)+1.7+Math.sin(elapsed+i)*0.3,b.z+Math.cos(elapsed*0.3+i)*1.4);b.wings.forEach((wing,j)=>wing.rotation.z=Math.sin(elapsed*12+i)*(j?1:-1));});
      ripples.forEach((r,i)=>{const p=(elapsed*0.18+i/34)%1;r.scale.setScalar(0.7+p);r.material.opacity=(1-p)*0.3;});
      if(elapsed-lastMap>0.15){drawMap();lastMap=elapsed;}
    },
  };
}
