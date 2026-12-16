const test = require('node:test');
const assert = require('node:assert/strict');
const { reference, render, wordHtml, fromHtml } = require('./dom.js');

const html = wordHtml(render(reference));
const box = fromHtml(html);

test('export Word : les titres restent des <h1>…<h6> (styles Titre 1…6 de Word)', () => {
  for (let n = 1; n <= 6; n++) assert.ok(box.querySelector('h' + n), 'h' + n);
  assert.equal(box.querySelector('h1').textContent, 'Guide de référence de l\'éditeur Markdown');
});

test('export Word : aucun style en ligne, classe ni attribut technique', () => {
  assert.ok(!/\sstyle=|\sclass=|contenteditable|\sdata-|<input/i.test(html), 'attributs parasites');
});

test('export Word : cases à cocher en symboles, tableaux avec bordures, formules en texte', () => {
  assert.ok(html.includes('\u2611 Rédiger le plan') && html.includes('\u2610 Choisir les exemples'));
  assert.equal(box.querySelectorAll('table[border="1"]').length, 2);
  assert.ok(box.querySelector('th[align="center"]'));
  assert.equal(box.querySelectorAll('.math, svg').length, 0);
  assert.ok(html.includes('E=mc^2'));
});

test('export Word : encadré par les repères de fragment attendus par Word', () => {
  assert.match(html, /^<html><body><!--StartFragment-->[\s\S]*<!--EndFragment--><\/body><\/html>$/);
});

test('export Word d\'une sélection partielle (fragment) fonctionne', () => {
  const frag = fromHtml('<li><input type="checkbox" checked> A</li>');
  assert.ok(wordHtml(frag).includes('\u2611 A'));
});
