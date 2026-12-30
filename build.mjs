// SPDX-License-Identifier: GPL-3.0-or-later
// Miroitier — Copyright (C) 2026 Adrien LANGLOIS — voir LICENSE.md
// Assemble src/ en un seul fichier autonome : dist/miroitier.html
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build,transform} from 'esbuild';
const r=f=>readFileSync(new URL('./src/'+f,import.meta.url),'utf8').replace(/\r\n?/g,'\n');
const root=fileURLToPath(new URL('.',import.meta.url));
const [mermaid]=(await build({
  absWorkingDir:root,
  stdin:{contents:'export { default } from "mermaid";',resolveDir:root},
  bundle:true,format:'iife',globalName:'bundledMermaid',minify:true,write:false,
  charset:'ascii',legalComments:'inline',logLevel:'warning',supported:{'template-literal':false},
})).outputFiles;
const script=['markdown.js','highlight.js','diagrams.js','text-commands.js','clipboard-images.js','app.js','editors.js'].map(r).join('\n').replace('const DEMO={{DEMO}};',()=>`const DEMO=${JSON.stringify(r('demo.md'))};`);
const notices=readFileSync(new URL('./legal/THIRD-PARTY-NOTICES.md',import.meta.url),'utf8').replace(/\r\n?/g,'\n');
const html=r('index.html')
  .replace('{{FAVICON}}',()=>encodeURIComponent(r('favicon.svg')))
  .replace('{{THIRD_PARTY_NOTICES}}',()=>notices.replace(/<\/script/gi,'&lt;/script'))
  .replace('/*{{STYLES}}*/',()=>r('styles.css'))
  .replace('/*{{MERMAID}}*/',()=>mermaid.text)
  .replace('/*{{SCRIPT}}*/',()=>script)
  .replace('{{VERSION}}',()=>JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8')).version);
mkdirSync(new URL('./dist/',import.meta.url),{recursive:true});
writeFileSync(new URL('./dist/miroitier.html',import.meta.url),html);
console.log('dist/miroitier.html',html.length,'octets');
const bookmarkletSource=`(()=>{\n${r('clipboard-images.js')}\n${r('bookmarklet/copy-page-to-word.js')}\n})();`;
const bookmarkletCode=(await transform(bookmarkletSource,{minify:true,target:'es2020',charset:'ascii',legalComments:'inline'})).code.replace(/[\r\n]/g,'');
const bookmarklet=`javascript:/*! SPDX-License-Identifier: GPL-3.0-or-later | Miroitier — Copyright (C) 2026 Adrien LANGLOIS */${bookmarkletCode}`;
mkdirSync(new URL('./dist/bookmarklet/',import.meta.url),{recursive:true});
writeFileSync(new URL('./dist/bookmarklet/copy-page-to-word.bookmarklet.txt',import.meta.url),bookmarklet);
console.log('dist/bookmarklet/copy-page-to-word.bookmarklet.txt',bookmarklet.length,'caractères');
