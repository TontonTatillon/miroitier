// Prépare un DOM minimal (jsdom) puis charge la bibliothèque Markdown de src/.
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');
const dom = new JSDOM('<!doctype html><body></body>');
global.window = dom.window;
global.document = dom.window.document;
const lib = require('../../src/markdown.js');

const reference = fs.readFileSync(path.join(__dirname, '../fixtures/reference.md'), 'utf8');
const render = (md) => { const d = document.createElement('div'); d.innerHTML = lib.md2html(md); return d; };
const md2md = (md) => lib.html2md(render(md));          // Markdown -> rendu -> Markdown
const outlineOf = (md) => lib.outline(render(md)).join('\n');
const fromHtml = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
module.exports = { ...lib, reference, render, md2md, outlineOf, fromHtml };
