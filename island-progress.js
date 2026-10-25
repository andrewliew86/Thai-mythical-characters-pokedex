export const SAVE_KEY = 'thai-mythidex-island-v1';
export const ITEMS = { mango: 'Mango', lotus: 'Lotus', shell: 'Shell' };
export const REQUESTS = {
  mekhala: ['shell', 'A shell to remember the ocean beneath the clouds?'],
  ramasura: ['mango', 'Even thunder needs a sweet little break.'],
  arjuna: ['lotus', 'A lotus for a peaceful watch at Mount Meru.'],
  macchanu: ['mango', 'A little snack for a river adventure?'],
  chalawan: ['lotus', 'A lotus would brighten my riverbank.'],
  'phra-aphai-mani': ['shell', 'Find me a shell to inspire a seaside melody.'],
  'nang-phisua-samut': ['shell', 'Even a sea giant treasures a little shell.'],
  'phra-lo': ['lotus', 'Have you seen the flowers along the trail?'],
  'phra-phuean-phaeng': ['lotus', 'We would love a lotus for our garden.'],
  manora: ['mango', 'Dancing works up quite an appetite!'],
  suthon: ['mango', 'A mango would be lovely after a long walk.'],
  'luang-pu-thuad': ['lotus', 'A simple flower is a thoughtful gift.'],
};

export function restoreProgress(raw, ids) {
  let saved;
  try { saved = JSON.parse(raw || '{}'); } catch { saved = {}; }
  if (!saved || typeof saved !== 'object') saved = {};
  const valid = (values) => [...new Set(Array.isArray(values) ? values.filter(id => ids.includes(id)) : [])];
  return {
    found: valid(saved.found), gifts: valid(saved.gifts),
    bag: Object.fromEntries(Object.keys(ITEMS).map(key => [key, Number.isSafeInteger(saved.bag?.[key]) ? Math.max(0, Math.min(99, saved.bag[key])) : 0])),
    harvested: Object.fromEntries(Object.entries(saved.harvested || {}).filter(([key, value]) => /^\d+$/.test(key) && Number.isFinite(value) && value > 0 && value <= Date.now())),
  };
}

export function giveGift(progress, id) {
  const item = REQUESTS[id]?.[0];
  if (!item || progress.gifts.includes(id) || !progress.found.includes(id) || progress.bag[item] < 1) return false;
  progress.bag[item] -= 1;
  progress.gifts.push(id);
  return true;
}
