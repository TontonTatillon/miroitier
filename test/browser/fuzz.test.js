// Test aléatoire reproductible : enchaîne des actions d'édition réalistes dans le rendu et vérifie,
// après chacune, que le visuel et le Markdown restent d'accord. Une graine = un scénario rejouable.
//   FUZZ_SEEDS=20 FUZZ_STEPS=60 npm run test:browser      (par défaut : 4 graines × 30 actions)
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const URL = 'file://' + path.resolve(__dirname, '../../dist/miroitier.html');
const REF = fs.readFileSync(path.resolve(__dirname, '../fixtures/reference.md'), 'utf8');
const FROM = +(process.env.FUZZ_FROM || 1), SEEDS = +(process.env.FUZZ_SEEDS || 4), STEPS = +(process.env.FUZZ_STEPS || 30);
const rng = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

let browser;
test.before(async () => { browser = await require('./launch.js')(); });
test.after(async () => { if (browser) await browser.close(); });

const TARGETS = '#pre li, #pre p, #pre h2, #pre h3, #pre td, #pre th, #pre blockquote p, #pre dd, #pre dt';
const BUTTONS = ['h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'task', 'q', 'b', 'i', 's', 'c'];
const WORDS = ['alpha', 'bêta', 'x', 'gamma delta', '42', 'a-b'];

for (let seed = FROM; seed < FROM + SEEDS; seed++) {
  test(`scénario aléatoire, graine ${seed} (${STEPS} actions)`, async () => {
    const r = rng(seed), pick = (a) => a[Math.floor(r() * a.length)];
    const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } });
    await ctx.route(/^https?:/, (x) => x.abort());
    const p = await ctx.newPage();
    const errors = [], trace = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    await p.goto(URL);
    await p.evaluate((m) => { src.value = m; src.dispatchEvent(new Event('input')); }, REF);
    try {
      for (let i = 0; i < STEPS; i++) {
        const all = p.locator(TARGETS), n = await all.count();
        if (!n) break;
        const el = all.nth(Math.floor(r() * n));
        const action = pick(['type', 'type', 'enter', 'tab', 'shifttab', 'backspace', 'button', 'button', 'checkbox', 'tableop', 'undo', 'redo', 'delete']);
        try { await el.click({ timeout: 1500, position: { x: 4, y: 4 } }); } catch { continue; }
        await p.keyboard.press('End');
        await p.waitForTimeout(40);   // laisse la barre d'outils se mettre à jour (événement selectionchange asynchrone)
        let label = action;
        if (action === 'type') { const w = pick(WORDS); label += ' ' + w; await p.keyboard.type(w); }
        else if (action === 'enter') await p.keyboard.press('Enter');
        else if (action === 'tab') await p.keyboard.press('Tab');
        else if (action === 'shifttab') await p.keyboard.press('Shift+Tab');
        else if (action === 'backspace') { const n = 1 + Math.floor(r() * 4); label += ' ×' + n; for (let k = 0; k < n; k++) await p.keyboard.press('Backspace'); }
        else if (action === 'button') { const b = pick(BUTTONS); label += ' ' + b; const bt = p.locator(`[data-a=${b}]`); if (await bt.isEnabled()) await bt.click({ timeout: 1500 }).catch(() => { label += ' (refusé)'; }); else label += ' (inactif)'; }
        else if (action === 'checkbox') { const bx = p.locator('#pre input[type=checkbox]'); const n = await bx.count(); if (n) await bx.nth(Math.floor(r() * n)).click({ timeout: 1500 }).catch(() => {}); }
        else if (action === 'tableop') { const t = pick(['ra', 'rb', 'ca', 'cb', 'dr', 'dc']); label += ' ' + t; if (await p.evaluate(() => !!cellOf())) await p.click(`[data-t=${t}]`); }
        else if (action === 'undo') await p.keyboard.press('Control+z');
        else if (action === 'redo') await p.keyboard.press('Control+y');
        else if (action === 'delete') { await p.keyboard.press('Shift+Home'); await p.keyboard.press('Delete'); }
        trace.push(label);
        const s = await p.evaluate(() => {
          const d = document.createElement('div'); d.innerHTML = md2html(src.value);
          return { v: outline(pre), s: outline(d), md: src.value, html: pre.innerHTML };
        });
        if (JSON.stringify(s.v) !== JSON.stringify(s.s)) {
          let k = s.v.findIndex((x, j) => x !== s.s[j]); if (k < 0) k = Math.min(s.v.length, s.s.length);
          const ctx = (a) => a.slice(Math.max(0, k - 1), k + 3).join('\n      ');
          const a = s.v[k] || '', b = s.s[k] || '';
          let j = 0; while (j < a.length && a[j] === b[j]) j++;
          const needle = (a.slice(0, j).match(/\w{2,}/g) || []).pop() || '';
          const txt = a.slice(a.indexOf(':') + 1, a.indexOf(':') + 16).replace(/[`*|/]/g, '');
          const at0 = txt && s.html.indexOf(txt) >= 0 ? s.html.indexOf(txt) : -1;
          const at = at0 >= 0 ? at0 : needle ? (s.html.indexOf('<code>' + needle) >= 0 ? s.html.indexOf('<code>' + needle) : s.html.indexOf(needle)) : -1;
          const snippet = at >= 0 ? s.html.slice(Math.max(0, at - 120), at + 700).replace(/\n/g, '⏎') : '';
          assert.fail(`désynchronisation à l'étape ${i + 1}\n  DOM autour de « ${needle} » : ${snippet}\n  Actions : ${trace.join(' | ')}\n  VISUEL :\n      ${ctx(s.v)}\n  MARKDOWN :\n      ${ctx(s.s)}`);
        }
      }
      assert.deepEqual(errors, [], 'erreurs JavaScript');
    } finally { await ctx.close(); }
  });
}
