const test = require('node:test');
const assert = require('node:assert/strict');
const { reference, render, md2md, outlineOf, outline, html2md } = require('./dom.js');

const count = (re) => (reference.match(re) || []).length;

test('le document de référence est assez consistant (≈ 3 pages A4)', () => {
  const words = reference.split(/\s+/).filter(Boolean).length;
  const paragraphs = reference.split(/\n\s*\n/).filter((b) => /^[A-ZÀ-ÿa-z*<\[]/.test(b.trim()) && !/^[-#>|`~]/.test(b.trim())).length;
  assert.ok(words >= 1000, `mots: ${words}`);
  assert.ok(paragraphs >= 20, `paragraphes: ${paragraphs}`);
});

test('chaque construction du Markdown est rendue (comptes indépendants)', () => {
  const d = render(reference);
  for (let n = 1; n <= 6; n++) {
    assert.equal(d.querySelectorAll('h' + n).length, count(new RegExp('^#{' + n + '} ', 'gm')), 'titres niveau ' + n);
  }
  assert.equal(d.querySelectorAll('table').length, 2);
  assert.equal(d.querySelectorAll('input[type=checkbox]').length, count(/^\s*[-*+] \[[ xX]\] /gm), 'cases à cocher');
  assert.equal(d.querySelectorAll('input[type=checkbox][checked]').length, count(/^\s*[-*+] \[[xX]\] /gm), 'cases cochées');
  assert.equal(d.querySelectorAll('pre').length, 3, 'blocs de code (```, indenté, ~~~)');
  assert.equal(d.querySelectorAll('blockquote').length, 2, 'citation + citation imbriquée');
  assert.equal(d.querySelectorAll('hr').length >= 1, true);
  assert.equal(d.querySelectorAll('sup.fnref').length, 2, 'appels de notes');
  assert.equal(d.querySelectorAll('.footnotes li').length, 2, 'notes de bas de page');
  assert.equal(d.querySelectorAll('dl dt').length, 2);
  assert.equal(d.querySelectorAll('dl dd').length, 3);
  assert.equal(d.querySelectorAll('span.math').length, 2, 'formules en ligne');
  assert.equal(d.querySelectorAll('div.math.block').length, 1, 'formule en bloc');
  assert.equal(d.querySelectorAll('.rawhtml').length, 3, 'blocs HTML bruts (details, commentaire, div)');
  assert.equal(d.querySelectorAll('kbd').length, 2);
  assert.ok(d.querySelector('a[href="https://example.org"][title]'), 'lien avec titre');
  assert.ok(d.querySelector('br'), 'saut de ligne forcé');
  assert.equal(d.querySelector('ol ol') !== null && d.querySelector('ul ul ul') !== null, true, 'imbrication');
});

test('aller-retour Markdown -> rendu -> Markdown : stable et sans perte de sens', () => {
  const once = md2md(reference);
  const twice = md2md(once);
  assert.equal(twice, once, 'la réécriture doit être un point fixe');
  assert.equal(outlineOf(once), outlineOf(reference), 'le rendu du Markdown réécrit doit dire la même chose');
});

test('aller-retour section par section (localise précisément les régressions)', () => {
  const sections = reference.split(/^(?=## )/m);
  assert.ok(sections.length >= 8);
  for (const sec of sections) {
    // les notes de bas de page ont leurs définitions en fin de document : on les joint à chaque section
    const defs = reference.match(/^\[\^[^\]]+\]:.*$/gm).join('\n');
    const md = sec.trim() + '\n\n' + defs;
    const once = md2md(md);
    assert.equal(md2md(once), once, 'instable : ' + sec.split('\n')[0]);
    assert.equal(outlineOf(once), outlineOf(md), 'sens modifié : ' + sec.split('\n')[0]);
  }
});

test('le plan structurel détecte une désynchronisation', () => {
  const a = render('- [x] un\n- [ ] deux');
  const b = render('- [ ] un\n- [ ] deux');
  assert.notEqual(outline(a).join('|'), outline(b).join('|'));
});
