// SPDX-License-Identifier: GPL-3.0-or-later
// Miroitier — Copyright (C) 2026 Adrien LANGLOIS — voir LICENSE.md
// Assemble src/ en un seul fichier autonome : dist/miroitier.html
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const r=f=>readFileSync(new URL('./src/'+f,import.meta.url),'utf8');
const script=r('markdown.js')+'\n'+r('highlight.js')+'\n'+r('app.js');
const html=r('index.html').replace('/*{{STYLES}}*/',()=>r('styles.css')).replace('/*{{SCRIPT}}*/',()=>script).replace('{{VERSION}}',()=>JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8')).version);
mkdirSync(new URL('./dist/',import.meta.url),{recursive:true});
writeFileSync(new URL('./dist/miroitier.html',import.meta.url),html);
console.log('dist/miroitier.html',html.length,'octets');
