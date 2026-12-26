import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { normalize, tagKey, tagKeys, searchEntry, searchRecipes, matchesTags } from '../src/lib/search.mjs';

const examples = [
  { title: 'Kylling og pasta med fløde', category: 'Aftensmad', tags: ['kylling', 'pasta', 'hurtigt'], ingredients: ['kyllingebryst', 'piskefløde'] },
  { title: 'Æblekage', category: 'Kager', tags: ['æble', 'jul'], ingredients: ['æbler', 'smør'] },
  { title: 'Grisesteg med ristede mandler', category: 'Aftensmad', tags: ['svinekød'], ingredients: ['mandler'] },
  { title: 'Risengrød', category: 'Jul og højtider', tags: ['ris', 'jul'], ingredients: ['grødris'] },
  { title: 'Flæskesteg', category: 'Aftensmad', tags: ['jul'], ingredients: ['svinekam'] },
  { title: 'Salat', originalTitle: 'Apple salad', category: 'Salater', tags: ['æbler'], ingredients: ['æble'] },
];
const entries = examples.map(searchEntry);
const hits = (query, data = entries) => {
  const result = searchRecipes(data, query);
  return { fuzzy: result.fuzzy, ids: result.scores.map((score,i) => [score,i]).filter(([s]) => s !== null)
    .sort((a,b) => b[0]-a[0] || a[1]-b[1]).map(([,i]) => i) };
};

test('Danish and ASCII spellings, case, punctuation, and decomposed Unicode', () => {
  assert.equal(normalize('FLÆSKESTEG'), normalize('flaeskesteg'));
  assert.equal(normalize('FLØDE'), normalize('floede'));
  assert.equal(normalize('blåbær'), normalize('blaabaer'));
  assert.deepEqual(hits('ÆBLEKAGE'), hits('aeblekage'));
  assert.equal(hits('Apple salad').ids[0], 5);
});
test('all meaningful words match; title and exact phrase first', () => {
  assert.equal(hits('pasta kylling').ids[0], 0);
  assert.deepEqual(hits('æblekage kylling').ids, []);
  assert.equal(hits('æble').ids[0], 1);
  assert.deepEqual(hits('ris').ids, [3]);
  assert.deepEqual(hits('and').ids, []);
  assert.deepEqual(hits('jul').ids.sort(), [1,3,4]);
});
test('bounded spelling correction is a fallback, not an unrestricted OR search', () => {
  assert.deepEqual(hits('kyling').ids, [0]);
  assert.equal(hits('kyling').fuzzy, true);
  assert.deepEqual(hits('flæskestg').ids, [4]);
  assert.deepEqual(hits('kylilng').ids, [0]);
  assert.deepEqual(hits('zzqxv').ids, []);
  assert.equal(hits('kylling').fuzzy, false);
  assert.equal(hits('kylling psta').ids[0], 0);
});
test('exact canonical tags, spelling aliases and AND combinations', () => {
  assert.equal(tagKey('æble'), tagKey('Æbler'));
  assert.equal(tagKey('hurtigt'), tagKey('hurtig'));
  assert.deepEqual(tagKeys(['Daim', 'daim']), ['daim']);
  assert.deepEqual(tagKeys(['jul','julebag']), ['jul','julebag']);
  assert.equal(matchesTags(entries[0], new Set([tagKey('hurtig'), tagKey('kylling')])), true);
  assert.equal(matchesTags(entries[0], new Set([tagKey('jul')])), false);
  assert.equal(matchesTags(entries[1], new Set([tagKey('æbler'), tagKey('jul')])), true);
  assert.equal(matchesTags(entries[5], new Set([tagKey('æbler'), tagKey('jul')])), false);
});

test('real publication index has no missing recipes or tags and typo queries retrieve expected titles', { skip: !fs.existsSync('data/recipes.json') }, () => {
  const raw = JSON.parse(fs.readFileSync('data/recipes.json', 'utf8'));
  const list = (Array.isArray(raw) ? raw : raw.recipes).filter(r => r.status === 'VERIFIED');
  const data = list.map(r => searchEntry({ title:r.title, originalTitle:r.original_title, category:r.category, tags:r.tags,
    ingredients:r.ingredient_groups.flatMap(g => g.items.map(i => i.name)), summary:r.summary }));
  assert.ok(list.length > 0);
  assert.equal(data.length, list.length);
  assert.ok(data.every((e,i) => e.tags.length === tagKeys(list[i].tags).length));
  for (const [q, expected] of [['flæskestg', /flæskesteg/i], ['kyling', /kylling/i], ['choklade', /chokolade/i], ['aeblekage', /æblekage/i]]) {
    const result = hits(q, data);
    assert.ok(result.ids.slice(0,5).some(i => expected.test(list[i].title)), q);
  }
  assert.deepEqual(hits('zzqxv', data).ids, []);
});
