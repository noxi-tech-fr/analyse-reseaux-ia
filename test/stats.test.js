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
test('export Meta réel : Description, dates MM/JJ, Reach', () => {
  const csv = '"Post ID",Description,"Publish time","Post type",Date,Views,Reach,Likes,Shares,Comments,Saves\n1,"Mon post",11/16/2026 09:23,IG reel,Lifetime,274,214,5,0,0,0\n';
  const [p] = toPosts(csv, 'Instagram');
  assert.equal(p.texte, 'Mon post');
  assert.equal(p.portee, 214);
  assert.equal(p.date.getMonth(), 10); assert.equal(p.date.getDate(), 16); assert.equal(p.date.getHours(), 9);
});
test('dates JJ/MM sans heure : pas de créneau', () => {
  const s = analyser(toPosts('Date;Impressions;Réactions\n24/11/2026;10;1\n2/12/2026;20;1\n', 'LinkedIn'));
  assert.equal(s.LinkedIn.jours.length, 2);
  assert.equal(s.LinkedIn.creneaux.length, 0);
});
