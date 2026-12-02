import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCsv, toPosts, analyser, bilanSecours } from '../public/stats.js';

test('CSV avec guillemets et point-virgule', () => {
  assert.deepEqual(parseCsv('a;b\n"x;y";"il dit ""oui"""\n'), [['a', 'b'], ['x;y', 'il dit "oui"']]);
});
test('export Instagram de démo', () => {
  const p = toPosts(readFileSync('public/demo-instagram.csv', 'utf8'), 'Instagram');
  assert.equal(p.length, 20);
  assert.ok(p.every((x) => x.taux > 0 && x.taux < 1));
});
test('export LinkedIn de démo et analyse', () => {
  const posts = [...toPosts(readFileSync('public/demo-instagram.csv', 'utf8'), 'Instagram'), ...toPosts(readFileSync('public/demo-linkedin.csv', 'utf8'), 'LinkedIn')];
  const s = analyser(posts);
  assert.equal(s.LinkedIn.posts, 12);
  assert.equal(s.Instagram.top.length, 3);
  assert.ok(s.Instagram.formats[0].taux >= s.Instagram.formats.at(-1).taux);
  assert.equal(bilanSecours(s).actions.length, 3);
});
test('colonne de portée obligatoire', () => {
  assert.throws(() => toPosts('titre,likes\na,3\n', 'X'), /portée/);
});
