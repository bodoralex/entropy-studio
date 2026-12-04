const {test} = require('node:test');
const assert = require('node:assert/strict');
const entries = require('../src/labs.js');

test('consecutive gallery deletions restore in reverse order after serialization, even at the same timestamp', () => {
  const first = {id:'a', title:'A', state:{seed:11}};
  const second = {id:'b', title:'B', state:{seed:22}};
  const now = 4000000;
  const list = entries.remove(entries.remove([second, first], 'a', now), 'b', now);
  const reopened = JSON.parse(JSON.stringify(list));
  const once = entries.restore(reopened, now + 1);
  assert.deepEqual(once[0], second);
  assert.deepEqual(entries.restore(once, now + 2), [first, second]);
  assert.equal(first.deletedAt, undefined);
});

test('expired gallery items are excluded from undo and pruned on the next successful write', () => {
  const now = 4000000;
  const live = {id:'old-format', state:{seed:14}};
  const items = entries.remove([{id:'trash'}, live], 'trash', now);
  assert.ok(entries.restore(items, now + 1799999));
  assert.equal(entries.restore(items, now + 1800000), null);
  assert.deepEqual(entries.prune(items, now + 1800000), [live]);
});

test('gallery orders by name or date with stable ties, legacy entries and optional favorites', () => {
  const edited = {title:'Mű 10', createdAt:20};
  const favorite = {title:'Zöld', createdAt:10, favorite:true};
  const tied = {title:'Mű 2', createdAt:20};
  const legacy = {title:'Alba'};
  const items = [edited, favorite, tied, legacy];
  assert.deepEqual(entries.order(items, 'newest', false), [edited, tied, favorite, legacy]);
  assert.deepEqual(entries.order(items, 'oldest', false), [favorite, edited, tied, legacy]);
  assert.deepEqual(entries.order(items, 'name', true), [favorite, legacy, tied, edited]);
  assert.deepEqual(entries.order(items, 'newest', true), [favorite, edited, tied, legacy]);
  assert.deepEqual(items, [edited, favorite, tied, legacy]);
});

test('gallery tags normalize for filtering while preserving the first accented label', () => {
  const items = [
    {id:'a',tags:['Éjszaka','Kék']},
    {id:'b',tags:['ejSzAkA','Organikus']},
    {id:'legacy'}
  ];
  assert.deepEqual(entries.tags(' Éjszaka, kék, EJSZAKA,  '),['Éjszaka','kék']);
  assert.deepEqual(entries.tagOptions(items),[['ejszaka','Éjszaka'],['kek','Kék'],['organikus','Organikus']]);
  assert.equal(entries.matchesTags(items[0],['ejszaka','kek']),true);
  assert.equal(entries.matchesTags(items[1],['ejszaka','kek']),false);
  assert.equal(entries.matchesTags(items[2],[]),true);
  assert.throws(()=>entries.tags('x'.repeat(33)),/32/);
  assert.throws(()=>entries.tags(Array.from({length:13},(_,i)=>'c'+i)),/12/);
});

test('gallery thumbnail validation accepts bounded local images only', () => {
  assert.equal(entries.validThumbnail('data:image/webp;base64,AAAA'),true);
  assert.equal(entries.validThumbnail('data:image/png;base64,abcd='),true);
  assert.equal(entries.validThumbnail('https://example.test/preview.png'),false);
  assert.equal(entries.validThumbnail('data:image/svg+xml;base64,AAAA'),false);
  assert.equal(entries.validThumbnail('data:image/webp;base64,'+'A'.repeat(96*1024)),false);
});

test('gallery collections reference one artwork without duplicating it', () => {
  assert.deepEqual(entries.collections(' Portfólió, Nyomtatásra, portfolio '),['Portfólió','Nyomtatásra']);
  const item={id:'one',collections:['Portfólió','Nyomtatásra']};
  assert.equal(entries.inCollection(item,'portfolio'),true);
  assert.equal(entries.inCollection(item,'nyomtatasra'),true);
  const changed={...item,collections:entries.collections('Nyomtatásra')};
  assert.equal(changed.id,item.id);
  assert.equal(entries.inCollection(changed,'portfolio'),false);
  assert.equal(entries.inCollection(changed,'nyomtatasra'),true);
  assert.throws(()=>entries.collections('x'.repeat(49)),/48/);
  assert.throws(()=>entries.collections(Array.from({length:9},(_,i)=>'g'+i)),/8/);
});
