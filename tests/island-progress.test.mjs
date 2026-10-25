import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync('island-progress.js','utf8');
const {restoreProgress,giveGift,REQUESTS} = await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const ids=Object.keys(REQUESTS);
for(const raw of ['broken','null','[]','{}']) {
  const p=restoreProgress(raw,ids);
  assert.equal(p.bag.mango,0); assert.deepEqual(p.found,[]);
}
const cleaned=restoreProgress(JSON.stringify({found:['macchanu','macchanu','unknown'],gifts:['unknown'],bag:{mango:-4,lotus:1000,shell:'2'},harvested:{0:Date.now()+999999,1:Date.now()-1000}}),ids);
assert.deepEqual(cleaned.found,['macchanu']);assert.deepEqual(cleaned.gifts,[]);
assert.deepEqual(cleaned.bag,{mango:0,lotus:99,shell:0});assert.equal(Object.keys(cleaned.harvested).length,1);
const p=restoreProgress('{}',ids);
assert.equal(giveGift(p,'macchanu'),false);
p.bag.mango=1;assert.equal(giveGift(p,'macchanu'),false);
p.found.push('macchanu');assert.equal(giveGift(p,'macchanu'),true);
assert.equal(p.bag.mango,0);assert.equal(giveGift(p,'macchanu'),false);
assert.equal(giveGift(p,'unknown'),false);
assert.deepEqual(restoreProgress(JSON.stringify(p),ids),p);
const all=restoreProgress('{}',ids);all.found=ids;all.bag={mango:9,lotus:9,shell:9};
for(const id of ids) assert.equal(giveGift(all,id),true);
assert.equal(all.gifts.length,ids.length);assert.equal(Object.values(all.bag).reduce((a,b)=>a+b,0),27-ids.length);
console.log('PASS: malformed saves, inventory limits, unknown IDs, gift requirements, duplicate gifts, save round-trip, all registered friendships');
