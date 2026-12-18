const test = require('node:test');
const assert = require('node:assert/strict');
const { md2html, md2md, render, html2md, fromHtml, outlineOf, outline } = require('./dom.js');

const same = (md) => assert.equal(md2md(md), md, 'doit être inchangé : ' + JSON.stringify(md));

test('titres, emphases, code, liens : réécriture identique', () => {
  same('# T1\n\n###### T6\n');
  same('Du **gras**, de l\'*italique*, du ***tout***, du ~~barré~~ et du `code`.\n');
  same('Un [lien](https://example.org "titre") et <https://example.org/a>.\n');
  same('Ligne un\\\nligne deux\n');   // saut de ligne forcé par antislash (robuste aux éditeurs qui suppriment les espaces finaux)
});

test('échappements : les caractères spéciaux ne deviennent pas de la mise en forme', () => {
  const d = render('\\*pas italique\\* et 1\\. pas liste');
  assert.equal(d.querySelector('em'), null);
  assert.equal(d.querySelector('ol'), null);
  assert.match(d.textContent, /\*pas italique\*/);
  const back = html2md(fromHtml('<p>2 * 3 &lt; 5 et snake_case</p>'));
  assert.equal(back, '2 \\* 3 \\< 5 et snake_case\n');
});

test('tableaux : alignements, pipes échappés, cellules vides', () => {
  const md = '| A | B | C |\n| :--- | :---: | ---: |\n| 1 | **2** | 3 |\n|  | x \\| y |  |\n';
  const d = render(md);
  assert.deepEqual([...d.querySelectorAll('th')].map((c) => c.style.textAlign), ['left', 'center', 'right']);
  assert.equal(md2md(md), md.replace('|  | x \\| y |  |', '|  | x \\| y |  |'));
});

test('notes de bas de page : numérotation par ordre d\'appel et aller-retour', () => {
  const md = 'Un[^b] deux[^a].\n\n[^a]: Note A.\n[^b]: Note B.\n';
  const d = render(md);
  assert.deepEqual([...d.querySelectorAll('sup.fnref')].map((s) => s.textContent), ['1', '2']);
  assert.deepEqual([...d.querySelectorAll('.footnotes li')].map((l) => l.dataset.fn), ['b', 'a']);
  assert.equal(md2md(md), 'Un[^b] deux[^a].\n\n[^b]: Note B.\n\n[^a]: Note A.\n');
});

test('appel de note dont la définition a disparu : texte littéral, cohérent avec le rendu', () => {
  const d = fromHtml('<p>a<sup class="fnref" data-fn="x">1</sup></p>');
  const md = html2md(d);
  assert.equal(md, 'a[^x]\n');
  assert.deepEqual(outline(render(md)), outline(d));
});

test('listes de définitions', () => {
  same('Terme\n: Définition un\n: Définition deux\n');
});

test('formules : en ligne, en bloc, et sans confusion avec des prix', () => {
  same('Soit $x^2$ ici.\n');
  same('$$\na+b\n$$\n');
  assert.equal(render('Ça coûte $5 et $10 au total').querySelector('.math'), null);
});

test('HTML brut : conservé à l\'identique, mais assaini à l\'affichage', () => {
  const md = '<details>\n<summary>Plus</summary>\n\ntexte\n\n</details>\n';
  assert.equal(md2md(md), md.trim() + '\n');
  const d = render('<div onclick="x()"><script>alert(1)</script><a href="javascript:alert(1)">l</a><img src=x onerror="y()"></div>');
  const h = d.querySelector('.rawhtml').innerHTML;   // contenu affiché (data-raw garde la source telle quelle)
  assert.ok(!/<script/i.test(h) && !/onclick|onerror/i.test(h) && !/javascript:/i.test(h), h);
  assert.equal(render('[x](javascript:alert(1))').querySelector('a').getAttribute('href'), '#');
});

test('HTML en ligne autorisé conservé, balises inconnues neutralisées', () => {
  same('Appuyez sur <kbd>Ctrl</kbd> et H<sub>2</sub>O.\n');
  assert.equal(render('a <blink>b</blink>').querySelector('blink'), null);
});

test('code en ligne : espaces de bord et backticks conservés (règle CommonMark de suppression d\'une espace)', () => {
  for (const html of ['<p>a <code> y </code> b</p>', '<p><code>PDF<br><br></code>x</p>', '<p><code>PDF </code>x</p>', '<p><code>`tick`</code></p>']) {
    const d = fromHtml(html), md = html2md(d);
    assert.deepEqual(outline(render(md)), outline(d), html + ' -> ' + md);
  }
});

test('élément isolé dans une liste de définitions : réécrit comme définition, pas perdu', () => {
  const d = fromHtml('<dl><dt>T</dt><code>x</code><dd>def</dd></dl>');
  assert.equal(html2md(d), 'T\n: `x`\n: def\n');
});

test('liste de définitions : termes ou définitions vides/orphelins (Entrée dans une définition)', () => {
  const d = fromHtml('<dl><dd>seule</dd><dt>T</dt><dd>d1</dd><dd><br></dd><dt>Sans def</dt></dl>');
  const md = html2md(d);
  assert.equal(md, 'seule\n\nT\n: d1\n\nSans def\n');
  assert.deepEqual(outline(render(md)), outline(d));
});

test('code en ligne imbriqué (<code> dans <code>) : un seul niveau de code', () => {
  const d = fromHtml('<p>le <code><code>code</code>code</code>.</p>');
  assert.equal(html2md(d), 'le `codecode`.\n');
  assert.deepEqual(outline(render(html2md(d))), outline(d));
});

test('titre souligné (setext) converti en titre ATX', () => {
  assert.equal(md2md('Titre\n=====\n\nSous-titre\n----------\n'), '# Titre\n\n## Sous-titre\n');
});

test('code : longueur de clôture adaptée au contenu, langue conservée', () => {
  same('```js\nconst a = 1;\n```\n');
  assert.equal(md2md('````\n```\ndedans\n```\n````\n'), '````\n```\ndedans\n```\n````\n');
});

test('le Markdown réécrit est toujours stable (idempotence sur des cas limites)', () => {
  for (const md of ['> a\n>\n> > b\n', '- a\n\n- b\n', '* a\n* b\n', '1) a\n2) b\n', '***\n', 'a  \nb\n']) {
    const once = md2md(md);
    assert.equal(md2md(once), once, JSON.stringify(md));
    assert.equal(outlineOf(once), outlineOf(md), JSON.stringify(md));
  }
});
test('une image HTML multiligne garde ses attributs et sa syntaxe après une modification du rendu', () => {
  const image = '<img src="photo.jpg"\n    alt="Photo &amp; détail"\n    width="600" height="300"\n    style="border:2px solid black;\n           border-radius:10px;">';
  const root = render(`${image}\n\n![Simple](simple.jpg)`);
  const [formatted, simple] = root.querySelectorAll('img');
  assert.equal(formatted.alt, 'Photo & détail');
  assert.equal(formatted.getAttribute('width'), '600');
  assert.equal(formatted.getAttribute('height'), '300');
  assert.equal(formatted.style.borderRadius, '10px');
  assert.equal(simple.hasAttribute('data-image-html'), false);
  root.appendChild(root.ownerDocument.createElement('p')).textContent = 'Texte ajouté';
  const markdown = html2md(root);
  assert.ok(markdown.includes(image));
  assert.ok(markdown.includes('![Simple](simple.jpg)'));
  assert.deepEqual(outline(root), outline(render(markdown)));
});
test('une image locale affichée avec une URL temporaire conserve son chemin Markdown d’origine', () => {
  const image = '<img src="media/photo.jpg" alt="Photo" width="320">';
  const root = render(`${image}\n\n![Simple](media/simple.jpg)`);
  for (const img of root.querySelectorAll('img')) {
    img.dataset.localAssetPath = img.getAttribute('src');
    img.setAttribute('src', 'blob:https://example.test/temporary-image');
  }
  const markdown = html2md(root);
  assert.ok(markdown.includes(image));
  assert.ok(markdown.includes('![Simple](media/simple.jpg)'));
});

test('un bloc Mermaid conserve son code lorsque le rendu change', () => {
  const code = 'flowchart LR\n  A[Entrée] --> B[Sortie]';
  const root = render(`~~~mermaid\n${code}\n~~~\n\nSuite`);
  const diagram = root.querySelector('figure[data-mermaid]');
  assert.equal(diagram.dataset.mermaid, code);
  diagram.querySelector('pre').textContent = 'Aperçu du diagramme';
  const markdown = html2md(root);
  assert.ok(markdown.includes(`\`\`\`mermaid\n${code}\n\`\`\``));
  assert.deepEqual(outline(root), outline(render(markdown)));
});
