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
