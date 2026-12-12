// Shared by the field guide and the in-world encounter dialog.
const landscapes = {
  "Central Thailand": "river",
  "Eastern / Gulf Coast": "beach",
  "Northern Thailand": "hills",
  "Southern Thailand": "village",
  "Celestial Realm": "sky",
};

const symbols = {
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  globe: '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  spark: '<path fill="currentColor" stroke="none" d="M10 1Q11 11 20 12Q11 13 10 23Q9 13 0 12Q9 11 10 1M20 0Q20 4 24 5Q20 6 20 10Q19 6 16 5Q19 4 20 0"/>',
  stats: '<path stroke-width="4" d="M5 20v-7m7 7V4m7 16V9"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  leaf: '<path d="M5 18C-2 5 14 6 21 2c0 11-2 20-16 16Zm-2 4 12-12"/>',
  heart: '<path fill="currentColor" d="M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z"/>',
  star: '<path fill="currentColor" d="m12 2 3 6.4 7 1-5 5 1 7-6-3.3L6 21l1-7-5-5 7-1Z"/>',
  shield: '<path fill="currentColor" d="M12 2 3 5q0 13 9 17 9-4 9-17Z"/>',
  bolt: '<path fill="currentColor" d="M14 1 4 14h7l-1 9 10-14h-7Z"/>',
};

export function icon(name) {
  return `<svg class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name]}</svg>`;
}

export function legendCard(c, encounter = "") {
  const setting = c.id === "suthon" ? "forest" : landscapes[c.region] || "river";
  const powers = [c.power_1, c.power_2, c.power_3].filter(Boolean);
  const stats = [["Charm","heart"],["Mystic","star"],["Courage","shield"],["Chaos","bolt"]];
  const facts = [["Home turf", c.locality], ["Lore age", c.lore_age], ["Estimated height", c.height_estimate],
    ["Estimated weight", c.weight_estimate], ["First spotted in", c.source]];

  return `<div class="folio">
    <div class="profile-grid">
      <figure class="habitat" style="background-image:url('assets/portraits/${setting}.webp')">
        <span class="catalogue">MY-${c.number}</span>
        <img class="hero-doll" src="${c.image}" alt="${c.name_en}">
        <figcaption>${icon('pin')}${c.region}</figcaption>
      </figure>
      <section class="bio">
        ${encounter ? `<div class="greeting">${encounter}</div>` : ""}
        <h2>${c.name_en}</h2>
        <div class="thai" lang="th">${c.name_th}</div>
        <div class="traits"><span>${c.type}</span><span>${c.element}</span></div>
        <h3>${icon('book')} Origin story</h3>
        <p>${c.origin_story}</p>
      </section>
    </div>
    <div class="ability-grid">
      <section class="powers"><h3>${icon('spark')} Signature powers</h3>
        <ul>${powers.map(p => `<li>${icon('spark')}${p}</li>`).join("")}</ul>
      </section>
      <section class="ratings"><h3>${icon('stats')} Folklore stats</h3>
        ${stats.map(([label, shape]) => {
          const value = Math.max(0,Math.min(100, Number(c['stat_' + label.toLowerCase()]) || 0));
          return `<div class="rating">${icon(shape)}${label}<span><i style="width:${value}%"></i></span><b>${value}</b></div>`;
        }).join("")}
      </section>
    </div>
    <div class="aside-note">${icon('leaf')}<span>${c.dex_note}</span></div>
    <details class="more-lore"><summary>Field notes</summary>
      <dl>${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>
    </details>
  </div>`;
}
