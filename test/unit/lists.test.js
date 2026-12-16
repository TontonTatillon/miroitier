const test = require('node:test');
const assert = require('node:assert/strict');
const { render, md2md, outline, html2md, fromHtml, md2html } = require('./dom.js');

const lines = (md) => outline(render(md));

test('tâches imbriquées (2 ou 4 espaces) : niveaux et états conservés', () => {
  const expected = ['li0u[x]:A', 'li1u[ ]:B', 'li2u[x]:C', 'li0u[ ]:D'];
  assert.deepEqual(lines('- [x] A\n    - [ ] B\n        - [x] C\n- [ ] D'), expected);
  assert.deepEqual(lines('- [x] A\n  - [ ] B\n    - [x] C\n- [ ] D'), expected);
  assert.equal(md2md('- [x] A\n  - [ ] B\n    - [x] C\n- [ ] D'), '- [x] A\n    - [ ] B\n        - [x] C\n- [ ] D\n');
});

test('changer de type de liste au même niveau crée une nouvelle liste', () => {
  const d = render('- puce\n- puce\n\n1. num\n2. num');
  assert.equal(d.querySelectorAll('ul').length, 1);
  assert.equal(d.querySelectorAll('ol').length, 1);
  assert.equal(md2md('- puce\n1. num'), '- puce\n\n1. num\n');
});

test('liste numérotée qui ne commence pas à 1', () => {
  assert.equal(md2md('3. trois\n4. quatre'), '3. trois\n4. quatre\n');
});

test('structures invalides produites par le navigateur (Tab = indenter)', () => {
  // <ul> posé directement dans un <ul>
  let d = fromHtml('<ul><li>A</li><ul><li>B</li></ul><li>C</li></ul>');
  assert.equal(html2md(d), '- A\n    - B\n- C\n');
  // <li> qui n'enveloppe qu'une sous-liste
  d = fromHtml('<ul><li>A</li><li style="list-style:none"><ul><li>B</li><li>B2</li></ul></li><li>C</li></ul>');
  assert.equal(html2md(d), '- A\n    - B\n    - B2\n- C\n');
  // même chose avec des cases à cocher
  d = fromHtml('<ul><li><input type="checkbox" checked> A</li><ul><li><input type="checkbox"> B</li></ul></ul>');
  assert.equal(html2md(d), '- [x] A\n    - [ ] B\n');
});

test('cocher une case dans le rendu modifie le Markdown (propriété checked)', () => {
  const d = render('- [ ] A\n    - [ ] B');
  d.querySelectorAll('input')[1].checked = true;
  assert.equal(html2md(d), '- [ ] A\n    - [x] B\n');
});

test('case à cocher isolée dans un paragraphe => item de tâche (plus de case "fantôme")', () => {
  assert.equal(html2md(fromHtml('<p><input type="checkbox"> Alpha</p><div><input type="checkbox" checked> Beta</div>')), '- [ ] Alpha\n\n- [x] Beta\n');
});

test('item sans case dans une liste de tâches : pas de case inventée', () => {
  assert.equal(html2md(fromHtml('<ul><li><input type="checkbox"> A</li><li>B</li></ul>')), '- [ ] A\n- B\n');
});

test('liste posée dans un <p> (insertUnorderedList de Chrome) : la liste n\'est pas perdue', () => {
  const d = fromHtml('<p><ul><li><input type="checkbox"> Alpha</li></ul></p><p>Beta</p>');
  assert.equal(html2md(d), '- [ ] Alpha\n\nBeta\n');
  assert.deepEqual(outline(d), ['li0u[ ]:Alpha', 'p:Beta']);
});

test('liste dont le premier item est imbriqué (après Maj+Tab/suppression) : pas de faux bloc de code', () => {
  const d = fromHtml('<h3>T</h3><ul><ul><li><input type="checkbox" checked> A</li><li><input type="checkbox"> B</li></ul><li>C</li></ul>');
  const md = html2md(d);
  assert.equal(md, '### T\n\n- [x] A\n- [ ] B\n    - C\n'.replace('    - C','- C'));
  assert.equal(render(md).querySelectorAll('pre').length, 0);
  assert.deepEqual(outline(d), outline(render(md)));
});

test('<li> posé directement dans un <li> (Chrome, après plusieurs Maj+Tab) : rien n\'est fusionné ni perdu', () => {
  // l'analyseur HTML refermerait le premier <li> : on construit la structure avec l'API DOM, comme le fait Chrome
  const d = fromHtml('<ul><li id="a">A</li><li>E</li></ul>');
  const a = d.querySelector('#a'), b = document.createElement('li');
  b.innerHTML = 'B<ul><li>C</li></ul>';
  const sub = document.createElement('ul'); sub.innerHTML = '<li>D</li>';
  a.append(b, sub);
  const md = html2md(d);
  assert.equal(md, '- A\n    - B\n        - C\n    - D\n- E\n');
  assert.deepEqual(outline(render(md)), outline(d));
});

test('item de liste vide : ignoré, ses sous-listes sont conservées et le résultat reste stable', () => {
  const d = fromHtml('<ul><li><br></li><ul><li>A</li></ul><li>B</li><li><br></li></ul>');
  const md = html2md(d);
  assert.equal(md, '- A\n- B\n');
  assert.deepEqual(outline(render(md)), outline(d));
});

test('titre enveloppé dans un <span>/<b> : le niveau n\'est pas perdu', () => {
  assert.equal(html2md(fromHtml('<span><h2>Titre</h2></span><p>Texte</p>')), '## Titre\n\nTexte\n');
});

test('rendu : pas de liste fantôme quand une tâche est vide de texte', () => {
  assert.doesNotThrow(() => md2html('- [ ] \n- [x] fin'));
});
