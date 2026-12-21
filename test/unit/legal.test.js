// Cohérence du dossier juridique (kit « README / licence / CGU ») : champs remplacés, liens valides, composants réels.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const LEGAL = ['README.md', 'LICENSE.md', 'legal/NOTICE.md', 'legal/LICENSE.fr.md', 'legal/CGU.md', 'legal/TERMS.md', 'legal/THIRD-PARTY-NOTICES.md'];
const REPO = 'https://github.com/TontonTatillon/miroitier';

test('les six fichiers du kit sont présents, le fichier d\'instructions du kit ne l\'est pas', () => {
  for (const f of LEGAL) assert.ok(fs.existsSync(path.join(root, f)), f);
  assert.ok(!fs.existsSync(path.join(root, '_TEMPLATE-INSTRUCTIONS.md')));
  assert.ok(!fs.existsSync(path.join(root, 'legal/_TEMPLATE-INSTRUCTIONS.md')));
});

test('aucun champ [...] du modèle ne subsiste', () => {
  const placeholders = ["[Nom de l'outil]", '[Tool name]', "[Courte description de l'outil]", "[Description courte de l'outil]", '[Tool short description]',
    '[année courante]', '[current year]', "[Prénom et NOM de l'auteur]", '[Author first name and last name]', '[X.Y.Z]', '[date]', "[URL du dépôt GitHub]",
    '[GitHub repository URL]', "[adresse e-mail ou lien vers les issues", "[email address or link to", "[Nom / Prénom de l'éditeur]", '[Publisher name]',
    "[description de l'outil", '[Tool description'];
  for (const f of LEGAL) for (const p of placeholders) assert.ok(!read(f).includes(p), `${f} contient encore ${p}`);
});

test('aucun composant absent du projet n\'est mentionné (Vditor, Pandoc, CodeMirror…)', () => {
  const files = [...LEGAL, 'package.json', 'src/index.html', 'src/app.js', 'src/markdown.js', 'src/highlight.js', 'src/text-commands.js', 'docs/PUBLIER-SUR-GITHUB.md'];
  for (const f of files) assert.doesNotMatch(read(f), /vditor|pandoc|codemirror|\.wasm/i, f);
});

test('identité du projet cohérente : auteur, titulaire, dépôt, année, licence npm', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.name, 'miroitier'); assert.equal(pkg.author, 'Adrien LANGLOIS');
  assert.equal(pkg.license, 'GPL-3.0-or-later');
  assert.equal(pkg.repository.url, 'git+' + REPO + '.git');
  assert.match(read('legal/NOTICE.md'), /Copyright \(c\) 2026 Adrien LANGLOIS/);
  assert.match(read('legal/LICENSE.fr.md'), /Copyright \(c\) 2026 Adrien LANGLOIS/);
  assert.match(read('legal/NOTICE.md'), /GNU General Public License, version 3 or any later version/);
  assert.match(read('legal/CGU.md'), /« Miroitier »[\s\S]*édité par Adrien LANGLOIS/);
  assert.match(read('legal/CGU.md'), /Dernière mise à jour : \d{4}-\d{2}-\d{2}/);
  assert.match(read('legal/TERMS.md'), /"Miroitier"[\s\S]*published by Adrien LANGLOIS/);
  for (const f of ['README.md', 'legal/CGU.md', 'legal/TERMS.md', 'src/index.html']) assert.ok(read(f).includes(REPO), f + ' doit citer ' + REPO);
});

test('le README relie tous les documents juridiques', () => {
  const r = read('README.md');
  for (const l of ['(LICENSE.md)', '(legal/NOTICE.md)', '(legal/LICENSE.fr.md)', '(legal/CGU.md)', '(legal/TERMS.md)', '(legal/THIRD-PARTY-NOTICES.md)']) assert.ok(r.includes(l), l);
});

test('tous les liens relatifs des documents Markdown pointent vers un fichier existant', () => {
  for (const f of LEGAL) {
    const dir = path.dirname(path.join(root, f));
    for (const m of read(f).matchAll(/\[[^\]]*\]\(([^)\s#]+)(?:#[^)]*)?\)/g)) {
      if (/^(https?:|mailto:)/.test(m[1])) continue;
      assert.ok(fs.existsSync(path.resolve(dir, m[1])), `${f} : lien cassé vers ${m[1]}`);
    }
  }
});

test('composants tiers : chaque ligne du tableau a son texte de licence complet, aucun composant fantôme', () => {
  const t = read('legal/THIRD-PARTY-NOTICES.md');
  for (const name of ['MathJax', 'Lucide', 'Notepad++']) assert.ok(t.includes(`| ${name}`) || t.includes(`## ${name}`), name);
  assert.match(t, /## MathJax — Apache License 2\.0[\s\S]*Apache License\s+Version 2\.0, January 2004[\s\S]*END OF TERMS AND CONDITIONS/);
  assert.match(t, /## Lucide — ISC License[\s\S]*Permission to use, copy, modify, and\/or distribute this software/);
  assert.ok(t.includes('| Mermaid '+JSON.parse(read('package.json')).devDependencies.mermaid+' |'));
  assert.match(t, /### `mermaid [\d.]+`[\s\S]*Copyright \(c\) 2014 - 2022 Knut Sveidqvist/);
  const notepadLicense = t.replace(/\r\n/g, '\n').match(/^## Notepad\+\+ — GNU General Public License v3\.0 or later\n[\s\S]*?^```\n([\s\S]*?)^```$/m);
  assert.ok(notepadLicense, 'la section Notepad++ doit inclure le texte de la GPL');
  assert.equal(notepadLicense[1], read('LICENSE.md'), 'le texte de la GPL doit être intégral et inchangé');
  assert.match(t, /\| jsdom [\d.]+ \| MIT \|/);
  assert.match(t, /\| playwright-core [\d.]+ \| Apache-2\.0 \|/);
  // les versions citées sont celles réellement installées
  const v = (d) => JSON.parse(fs.readFileSync(path.join(root, 'node_modules', d, 'package.json'), 'utf8')).version;
  if (fs.existsSync(path.join(root, 'node_modules/jsdom'))) {
    assert.ok(t.includes('jsdom ' + v('jsdom')) && t.includes('playwright-core ' + v('playwright-core')));
  }
});

test('le menu « À propos » pointe vers les documents du dépôt (LICENSE, CGU, TERMS) et affiche la version du paquet', () => {
  const idx = read('src/index.html');
  for (const f of ['LICENSE.md', 'legal/CGU.md', 'legal/TERMS.md', 'legal/THIRD-PARTY-NOTICES.md']) {
    assert.ok(idx.includes(`href="${REPO}/blob/main/${f}"`), f);
    assert.ok(fs.existsSync(path.join(root, f)), f + ' doit exister dans le dépôt');
  }
  assert.ok(idx.includes('{{VERSION}}'), 'la version est injectée au build');
});

test('Git ignore les archives locales et le fichier d’instructions du kit', () => {
  const rules = read('.gitignore').split(/\r?\n/);
  assert.ok(rules.includes('/archives/'));
  assert.ok(rules.includes('_TEMPLATE-INSTRUCTIONS.md'));
});

test('LICENSE.md est le texte intégral et inchangé de la GPL-3.0 (détection automatique par GitHub)', () => {
  const txt = fs.readFileSync(path.join(root, 'LICENSE.md'));
  assert.equal(require('node:crypto').createHash('sha256').update(txt).digest('hex'), '3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986', 'le texte de la licence ne doit pas être modifié');
  const s = txt.toString('utf8');
  assert.match(s, /^\s*GNU GENERAL PUBLIC LICENSE\s+Version 3, 29 June 2007/);
  assert.ok(s.includes('END OF TERMS AND CONDITIONS') && s.length > 30000);
  assert.ok(!/miroitier|TontonTatillon|LANGLOIS/i.test(s), 'aucune mention du projet dans le texte officiel (sinon GitHub ne le reconnaît plus)');
});

test('le titulaire du copyright est Adrien LANGLOIS ; le pseudonyme n\'apparaît que dans les adresses du dépôt GitHub', () => {
  const files = [...LEGAL, 'package.json', 'src/index.html', 'src/app.js', 'src/markdown.js', 'src/highlight.js', 'src/styles.css', 'build.mjs', 'docs/PUBLIER-SUR-GITHUB.md'];
  for (const f of files) {
    const s = read(f).replace(/github\.com\/TontonTatillon/g, '').replace(/TontonTatillon\/miroitier/g, '');   // identifiants GitHub (compte/dépôt) : légitimes
    assert.ok(!s.includes('TontonTatillon'), f + ' contient encore le pseudonyme hors URL');
  }
  for (const f of ['legal/NOTICE.md', 'legal/LICENSE.fr.md']) assert.match(read(f), /Copyright \(c\) 2026 Adrien LANGLOIS/);
  assert.match(read('src/index.html'), /© 2026 Adrien LANGLOIS/);
});

test('les CGU et les Terms prévoient l\'exception MathJax (chargement automatique, article 6.4) et le README ne la présente plus comme un avertissement', () => {
  assert.match(read('legal/CGU.md'), /6\.4\. \*\*Exception à l'article 6\.3[\s\S]*automatiquement[\s\S]*cdnjs\.cloudflare\.com[\s\S]*Apache 2\.0, compatible avec la licence GNU GPL version 3/);
  assert.match(read('legal/TERMS.md'), /6\.4\. \*\*Exception to Section 6\.3[\s\S]*automatically[\s\S]*cdnjs\.cloudflare\.com[\s\S]*Apache License 2\.0, which is compatible with the GNU General Public License version 3/);
  assert.doesNotMatch(read('README.md'), /Une seule exception|télécharge la bibliothèque MathJax/);
});

test('chaque fichier source porte l\'identifiant SPDX de la licence', () => {
  for (const f of ['src/markdown.js', 'src/highlight.js', 'src/diagrams.js', 'src/app.js', 'src/editors.js', 'src/favicon.svg', 'src/styles.css', 'src/index.html', 'build.mjs']) assert.match(read(f), /SPDX-License-Identifier: GPL-3\.0-or-later/, f);
});
