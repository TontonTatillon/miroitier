const test = require('node:test');
const assert = require('node:assert/strict');
const { hlMd } = require('../../src/highlight.js');
const { reference } = require('./dom.js');

const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

test('le texte de la couche colorée est EXACTEMENT la source (sinon le curseur serait décalé)', () => {
  assert.equal(text(hlMd(reference)), reference + '\n');
  for (const s of ['', '\n', '<script>alert(1)</script>', '`a`` b', '**', '$$', '```\n', '| a |\n|---|', '\t tab', 'a & b < c > d', '\\*x\\*', '- [x] t\n    - [ ] u']) {
    assert.equal(text(hlMd(s)), s + '\n', JSON.stringify(s));
  }
});

test('texte aléatoire : même invariant (graine fixe)', () => {
  let a = 12345; const rnd = () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return (a >>> 0) / 4294967296; };
  const chars = 'ab *_`~[]()<>|#-+:$\\\n\t!^&1.>';
  for (let i = 0; i < 800; i++) {
    let s = ''; for (let n = Math.floor(rnd() * 70); n > 0; n--) s += chars[Math.floor(rnd() * chars.length)];
    assert.equal(text(hlMd(s)), s + '\n', JSON.stringify(s));
  }
});

test('aucune balise HTML de l\'utilisateur n\'est interprétée', () => {
  const h = hlMd('<img src=x onerror=alert(1)> <script>x</script>');
  assert.ok(!/<img|<script/i.test(h), h);
});

test('les constructions sont repérées comme dans Notepad++ (classe de style par élément)', () => {
  const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const has = (md, cls, txt) => assert.ok(hlMd(md).includes('<span class="' + cls + '">' + (txt === undefined ? '' : esc(txt))), cls + ' : ' + md + ' => ' + hlMd(md));
  has('# Titre', 'np-head', '# Titre');                 // ligne entière
  has('## Sous-titre **gras**', 'np-head', '## Sous-titre **gras**');
  has('**gras**', 'np-b', '**gras**'); has('__gras__', 'np-b', '__gras__');
  has('*it*', 'np-i', '*it*'); has('_it_', 'np-i', '_it_'); has('***x***', 'np-bi', '***x***');
  has('`code`', 'np-code', '`code`'); has('``a ` b``', 'np-code', '``a ` b``');
  has('[lien](https://example.org)', 'np-link', '[lien]'); has('[^1]', 'np-link', '[^1]'); has('- [ ] tâche', 'np-link', '[ ]');
  has('voir https://example.org/a_b ici', 'np-url', 'https://example.org/a_b'); has('([x](../doc.md))', 'np-url', '(../doc.md))');
  has('<!-- note -->', 'np-cmt', '<!-- note -->');
  has('***', 'np-hr', '***'); has('-----', 'np-setext', '-----'); has('=====', 'np-setext', '=====');
  has('1. un', 'np-num', '1.'); has('en 2026 déjà', 'np-num', '2026'); has('\\*pas\\*', 'np-op', '\\*');
});

test('tableaux : barres verticales, tirets et deux-points en bleu-violet gras (opérateurs)', () => {
  const h = hlMd('| A | B |\n| :-- | --: |\n| 1 | x |');
  assert.equal((h.match(/<span class="np-op">\|<\/span>/g) || []).length, 9, 'chaque | est un opérateur');
  assert.ok(h.includes('<span class="np-op">:</span><span class="np-op">-</span><span class="np-op">-</span>'), 'ligne de séparation');
  assert.ok(hlMd('> citation').includes('<span class="np-op">&gt;</span>'), 'marqueur de citation');
  assert.ok(hlMd('- puce').startsWith('<span class="np-op">-</span>'), 'puce');
});

test('un mot avec chiffres ou une URL ne sont pas pris pour des nombres/opérateurs parasites', () => {
  assert.ok(!hlMd('A4 et H2O').includes('np-num'));
  assert.ok(!hlMd('snake_case_name').includes('np-i'), 'souligné dans un mot : pas d\'italique');
  assert.ok(!hlMd('2 * 3 * 4').includes('np-i'), 'astérisques entourés d\'espaces');
});

test('un bloc de code, un commentaire multiligne et une formule ne sont pas colorés comme du Markdown', () => {
  const code = hlMd('```\n# pas un titre **ni gras** | x\n```');
  assert.ok(!code.includes('np-head') && !code.includes('np-b') && !code.includes('np-op'));
  const cm = hlMd('<!-- début\n# pas un titre\nfin -->\n# vrai titre');
  assert.equal((cm.match(/np-cmt/g) || []).length, 3); assert.equal((cm.match(/np-head/g) || []).length, 1);
  const math = hlMd('$$\na_b + c_d\n$$');
  assert.ok(!math.includes('<span'), 'formule : pas de style');
});
