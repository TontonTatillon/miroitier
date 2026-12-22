// Tests de bout en bout dans un vrai Chromium : on pilote l'éditeur comme un utilisateur.
// Invariant central : après CHAQUE action, le rendu visuel et le Markdown doivent dire la même chose.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const URL = 'file://' + path.resolve(__dirname, '../../dist/miroitier.html');
const REF = fs.readFileSync(path.resolve(__dirname, '../fixtures/reference.md'), 'utf8');
const TABLE = '| A | B | C |\n| --- | --- | --- |\n| 1 | 2 | 3 |\n| 4 | 5 | 6 |\n';
const MERMAID_EVAL = fs.readFileSync(path.resolve(__dirname, '../fixtures/evaluation/index.html-redirection--README.md'), 'utf8');
const RECIPE = fs.readFileSync(path.resolve(__dirname, '../fixtures/evaluation/demo-miroitier-recette-chocolat.md'), 'utf8');
const MATHJAX_TEST_STUB = `window.MathJax={startup:{promise:Promise.resolve()},tex2svg(tex,options){const root=document.createElement('mjx-container'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),display=!!options.display;root.setAttribute('jax','SVG');root.style.display=display?'block':'inline-block';root.style.width=display?'900px':'140px';root.style.height=display?'300px':'32px';svg.setAttribute('width',display?'900':'140');svg.setAttribute('height',display?'300':'32');root.append(svg);return root}};`;

let browser;
test.before(async () => { browser = await require('./launch.js')(); });
test.after(async () => { if (browser) await browser.close(); });

async function withPage(fn, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.route(/^https?:/, (r) => opts.route ? opts.route(r) : r.abort());            // test hermétique : aucun accès réseau
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  if (opts.clock) await page.clock.install();            // horloge pilotable : on teste 1,5 s et 7 s sans attendre
  await page.goto(URL);
  try { await fn(page); assert.deepEqual(errors, [], 'erreurs JavaScript dans la page'); } finally { await ctx.close(); }
}
const setMd = (p, md) => p.evaluate((m) => { src.value = m; src.dispatchEvent(new Event('input')); }, md);
const getMd = (p) => p.evaluate(() => src.value);
async function synced(p, when = '') {
  const r = await p.evaluate(() => {
    const d = document.createElement('div'); d.innerHTML = md2html(src.value);
    return { visual: outline(pre), source: outline(d), md: src.value,
      boxesVisual: pre.querySelectorAll('input[type=checkbox]').length, boxesMd: (src.value.match(/^\s*[-*+] \[[ xX]\] /gm) || []).length };
  });
  assert.deepEqual(r.visual, r.source, `désynchronisation visuel/Markdown ${when}\n--- Markdown ---\n${r.md}`);
  assert.equal(r.boxesVisual, r.boxesMd, `cases à cocher : visuel=${r.boxesVisual}, Markdown=${r.boxesMd} ${when}`);
}
const cellPos = (p) => p.evaluate(() => { const n = getSelection().anchorNode; const td = n && (n.nodeType === 3 ? n.parentElement : n).closest('td,th'); return td ? [td.parentElement.rowIndex, td.cellIndex] : null; });
const rowCount = (p) => p.locator('#pre tr').count();

test('la page se charge sans erreur et la barre d\'outils est complète', () => withPage(async (p) => {
  assert.equal(await p.locator('#tb button').count(), 20, 'boutons de la barre d\'outils');
  for (const a of ['undo', 'redo', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'task', 'q', 'pre', 'a', 'img', 'imgHtml', 'tbl', 'hr']) assert.equal(await p.locator(`[data-a=${a}]`).count(), 1, a);
  assert.match(await p.getAttribute('link[rel=icon]', 'href'), /^data:image\/svg\+xml,/);
  assert.equal(await p.locator('#tbar').isHidden(), true, 'barre de tableau masquée hors tableau');
  assert.equal(await p.locator('#word svg text').textContent(), 'HTML', 'l’icône Word indique le format HTML copié');
  await p.click('#docs');
  assert.equal(await p.getByRole('button', { name: 'Dossier images' }).locator('svg').count(), 2, 'le bouton associe le dossier et les images');
  assert.equal(await p.locator('#docs svg rect[fill="var(--pane)"]').count(), 3, 'l’icône des documents montre trois fichiers opaques');
  assert.equal(await p.getByRole('button', { name: 'Nouveau document' }).locator('svg').count(), 1);
  assert.equal(await p.getByRole('button', { name: 'Ouvrir la démo : recette au chocolat' }).locator('svg').count(), 1);
}));

test('document de référence : rendu complet et synchronisé', () => withPage(async (p) => {
  await setMd(p, REF);
  await synced(p, '(chargement)');
  assert.equal(await p.locator('#pre h2').count(), (REF.match(/^## /gm) || []).length);
  assert.equal(await p.locator('#pre table').count(), 2);
  assert.equal(await p.locator('#pre input[type=checkbox]').count(), (REF.match(/^\s*[-*+] \[[ xX]\] /gm) || []).length);
}));

test('frappe au milieu d’un mot dans la source et le rendu : texte voisin, caret, annuler/rétablir', () => withPage(async (p) => {
  const sourceBefore='Avant un mot intact, puis **gras** et *italique*.';
  await setMd(p,sourceBefore);
  await p.evaluate(()=>{src.focus();src.setSelectionRange(src.value.indexOf('mot')+1,src.value.indexOf('mot')+1)});
  await p.keyboard.type('X');
  let edited='Avant un mXot intact, puis **gras** et *italique*.';
  assert.equal(await getMd(p),edited,'la frappe source insère un caractère sans déplacer le texte voisin');
  await synced(p,'(frappe source)');
  await p.keyboard.press('Control+z');
  assert.equal(await getMd(p),sourceBefore,'annuler restaure la source complète');
  await p.keyboard.press('Control+y');
  assert.equal(await getMd(p),edited,'rétablir retrouve exactement la source modifiée');
  await synced(p,'(rétablir source)');

  const renderedBefore='Avant **mot** intact, puis *italique*.\n';
  await setMd(p,renderedBefore);
  await p.evaluate(()=>{const node=document.querySelector('#pre strong').firstChild,range=document.createRange(),selection=getSelection();range.setStart(node,1);range.collapse(true);selection.removeAllRanges();selection.addRange(range);pre.focus()});
  await p.keyboard.type('X');
  edited='Avant **mXot** intact, puis *italique*.\n';
  assert.equal(await getMd(p),edited,'la frappe au milieu du gras garde les marqueurs et le texte adjacent');
  await synced(p,'(frappe rendu)');
  await p.keyboard.press('Control+z');
  assert.equal(await getMd(p),renderedBefore,'annuler restaure gras et italique');
  await p.keyboard.press('Control+y');
  assert.equal(await getMd(p),edited,'rétablir conserve le caractère à l’intérieur du gras');
  await synced(p,'(rétablir rendu)');
}));

test('frappe au caret dans les formats et blocs riches : texte voisin et annuler/rétablir', () => withPage(async (p) => {
  const cases = [
    {name:'italique', md:'Avant *mot* après.\n', selector:'#pre em', expected:'Avant *mXot* après.\n'},
    {name:'barré', md:'Avant ~~mot~~ après.\n', selector:'#pre del', expected:'Avant ~~mXot~~ après.\n'},
    {name:'code inline', md:'Avant `mot` après.\n', selector:'#pre code', expected:'Avant `mXot` après.\n'},
    {name:'lien', md:'Avant [mot](https://example.test/a) après.\n', selector:'#pre a', expected:'Avant [mXot](https://example.test/a) après.\n'},
    {name:'liste', md:'- mot\n- voisin\n', selector:'#pre li', expected:'- mXot\n- voisin\n'},
    {name:'citation', md:'> mot\n\n> voisin\n', selector:'#pre blockquote p', expected:'> mXot\n\n> voisin\n'},
    {name:'bloc de code', md:'```txt\nmot\nvoisin\n```\n', selector:'#pre pre code', expected:'```txt\nmXot\nvoisin\n```\n'},
    {name:'tableau', md:'| tête | autre |\n| --- | --- |\n| mot | voisin |\n', selector:'#pre tbody td', expected:'| tête | autre |\n| --- | --- |\n| mXot | voisin |\n'},
    {name:'paragraphe avant image', md:'Avant mot.\n\n![photo](photo.png)\n\nAprès intact.\n', selector:'#pre p', offset:7, expected:'Avant mXot.\n\n![photo](photo.png)\n\nAprès intact.\n'}
  ];
  for (const item of cases) {
    await setMd(p,item.md);
    await p.evaluate(({selector,offset=1})=>{const node=document.querySelector(selector)?.firstChild;if(!node)throw new Error('cible absente: '+selector);const range=document.createRange(),selection=getSelection();range.setStart(node,offset);range.collapse(true);selection.removeAllRanges();selection.addRange(range);pre.focus()},item);
    await p.keyboard.type('X');
    assert.equal(await getMd(p),item.expected,`${item.name}: insertion au milieu sans déplacer ni perdre le voisinage`);
    await synced(p,`(${item.name}, insertion)`);
    await p.keyboard.press('Control+z');
    assert.equal(await getMd(p),item.md,`${item.name}: annuler restaure tout le contenu`);
    await p.keyboard.press('Control+y');
    assert.equal(await getMd(p),item.expected,`${item.name}: rétablir restaure exactement l’édition`);
    await synced(p,`(${item.name}, rétablir)`);
  }
}));

test('édition de texte près d’une image, MathJax et Mermaid préserve les blocs non éditables', () => withPage(async (p) => {
  const before = '# Repères\n\nAvant mot image.\n\n![photo](https://example.test/photo.svg)\n\nAvant mot formule.\n\n$$\nx^2 + y^2 = z^2\n$$\n\nAvant mot diagramme.\n\n```mermaid\nflowchart LR\n  A --> B\n```\n\nAprès intact.\n';
  for(const phrase of ['Avant mot image.','Avant mot formule.','Avant mot diagramme.']){
    await setMd(p,before);
    await p.waitForFunction(()=>[...document.querySelectorAll('#pre img')].every(i=>i.complete&&i.naturalWidth>0));
    await p.waitForFunction(()=>document.querySelector('#pre .math.block[data-done="1"]'));
    await p.waitForFunction(()=>document.querySelector('#pre .mermaid-block svg'));
    await p.evaluate((text)=>{const para=[...pre.querySelectorAll('p')].find(x=>x.textContent===text),node=para?.firstChild;if(!node)throw new Error('paragraphe absent: '+text);const range=document.createRange(),selection=getSelection();range.setStart(node,text.indexOf('mot')+1);range.collapse(true);selection.removeAllRanges();selection.addRange(range);pre.focus()},phrase);
    await p.keyboard.type('X');
    const after=before.replace(phrase,phrase.replace('mot','mXot'));
    assert.equal(await getMd(p),after,`${phrase}: le texte voisin et les blocs sont conservés`);
    await synced(p,`(${phrase})`);
    await p.keyboard.press('Control+z');
    assert.equal(await getMd(p),before,`${phrase}: annuler restaure aussi les blocs`);
    await p.keyboard.press('Control+y');
    assert.equal(await getMd(p),after,`${phrase}: rétablir restaure exactement l’édition`);
  }
},{route:r=>{const request=r.request();if(request.url().includes('/mathjax/'))return r.fulfill({status:200,contentType:'application/javascript',body:MATHJAX_TEST_STUB});if(request.resourceType()==='image')return r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="320"><rect width="640" height="320" fill="#8a5"/></svg>'});return r.abort()}}));

test('mapping du défilement : ancres répétées, segments plats et dimensions nulles', () => withPage(async (p) => {
  const result=await p.evaluate(()=>{const pairs=[[0,0],[10,20],[10,30],[20,50]],flat=[[0,0],[0,20],[0,20]];return {before:mapScroll(5,pairs),atDuplicate:mapScroll(10,pairs),afterDuplicate:mapScroll(15,pairs),reverseFlat:mapScroll(25,pairs,true),zero:mapScroll(0,flat),flatReverse:mapScroll(20,flat,true)}});
  assert.deepEqual(result,{before:10,atDuplicate:20,afterDuplicate:40,reverseFlat:10,zero:0,flatReverse:0});
}));

test('défilement synchronisé entre le texte et le rendu', () => withPage(async (p) => {
  await setMd(p, REF);
  await p.evaluate(() => { src.scrollTop = (src.scrollHeight - src.clientHeight) / 2; });
  await p.waitForTimeout(300);
  const r = await p.evaluate(() => right.scrollTop / (right.scrollHeight - right.clientHeight));
  assert.ok(Math.abs(r - 0.5) < 0.05, 'ratio côté rendu : ' + r);
}));

test('défilement avec image Markdown après Mermaid : les repères source et aperçu restent associés', () => withPage(async (p) => {
  const tall = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const md = '# Début\n\n' + ('Paragraphe avant image avec assez de texte pour défiler.\n\n').repeat(8) +
    '```mermaid\nflowchart LR\n A --> B\n```\n\n' + `<img src="${tall}" alt="Grande image" height="900">\n\n` +
    ('Paragraphe après image avec assez de texte pour défiler.\n\n').repeat(12);
  await setMd(p, md);
  await p.waitForFunction(() => document.querySelectorAll('#pre img').length === 2);
  await p.waitForFunction(() => [...document.querySelectorAll('#pre img')].every(i => i.complete && i.naturalWidth > 0));
  await p.waitForTimeout(250); // attendre la stabilisation des scrolls déclenchés par le chargement asynchrone Mermaid
  await p.evaluate(() => { src.scrollTop=0; right.scrollTop=0; });
  await p.waitForTimeout(250);
  await p.evaluate(() => { window.__scrollTrace=[]; [src,right].forEach(el=>el.addEventListener('scroll',()=>window.__scrollTrace.push({at:performance.now(),pane:el.id,scrollTop:el.scrollTop,sourceTop:src.scrollTop,rightTop:right.scrollTop}),{passive:true})); });
  const anchors = await p.evaluate(() => { const result=scrollAnchors(),image=result.markers.find(m=>m.kind==='image');return {source:image.start,rendered:image.target.start,image,pairs:result.pairs}; });
  await p.evaluate(y => { src.scrollTop = Math.max(0,y-src.clientHeight/2); }, anchors.source);
  await p.waitForTimeout(180);
  const atImage = await p.evaluate(() => {const {pairs,markers}=scrollAnchors(),image=markers.find(m=>m.kind==='image'),sourcePoint=src.scrollTop+src.clientHeight/2,rightPoint=right.scrollTop+right.clientHeight/2,img=document.querySelector('#pre img:not(.mermaid-block img)'),rect=img.getBoundingClientRect();return {source:{scrollTop:src.scrollTop,clientHeight:src.clientHeight,scrollHeight:src.scrollHeight},right:{scrollTop:right.scrollTop,clientHeight:right.clientHeight,scrollHeight:right.scrollHeight},sourcePoint,rightPoint,mappedSource:mapScroll(rightPoint,pairs,true),mappedRight:mapScroll(sourcePoint,pairs),image,renderedImage:{top:rect.top-pre.getBoundingClientRect().top,bottom:rect.bottom-pre.getBoundingClientRect().top},centerHit:document.elementFromPoint(right.getBoundingClientRect().left+right.clientWidth/2,right.getBoundingClientRect().top+right.clientHeight/2)?.closest('img')===img,dom:[...pre.children].map(el=>({tag:el.tagName,cls:el.className,text:el.innerText?.slice(0,40),top:el.getBoundingClientRect().top-pre.getBoundingClientRect().top,height:el.getBoundingClientRect().height})),trace:window.__scrollTrace}});
  assert.ok(Math.abs(atImage.mappedSource-atImage.sourcePoint)<12 && atImage.centerHit, `le centre du rendu est sur l’image dont la ligne source est centrée (${JSON.stringify({anchors,atImage})})`);
  await p.evaluate(() => {const {pairs,markers}=scrollAnchors(),image=markers.find(m=>m.kind==='image'),target=(image.target.start+image.target.end)/2-right.clientHeight/2;right.dispatchEvent(new WheelEvent('wheel',{deltaY:1}));right.scrollTop=Math.max(0,Math.min(right.scrollHeight-right.clientHeight,target));});
  await p.waitForTimeout(180);
  const reverse=await p.evaluate(()=>{const {pairs,markers}=scrollAnchors(),image=markers.find(m=>m.kind==='image'),sourcePoint=src.scrollTop+src.clientHeight/2,rightPoint=right.scrollTop+right.clientHeight/2;return {sourcePoint,rightPoint,mappedSource:mapScroll(rightPoint,pairs,true),image,sourceScrollTop:src.scrollTop,trace:window.__scrollTrace}});
  assert.ok(reverse.sourcePoint>=reverse.image.start-12&&reverse.sourcePoint<=reverse.image.end+12&&Math.abs(reverse.sourcePoint-reverse.mappedSource)<12,`le défilement rendu→source garde la ligne de l’image au centre (${JSON.stringify(reverse)})`);
}));

test('défilement sémantique D1, D2 et D3 aux extrêmes, autour des blocs et après leur rendu', () => withPage(async (p) => {
  const fixtures=[['D1',REF],['D2',MERMAID_EVAL],['D3',RECIPE]];
  for(const [name,markdown] of fixtures){
    await setMd(p,markdown);
    await p.waitForFunction(()=>[...document.querySelectorAll('#pre img')].every(i=>i.complete&&i.naturalWidth>0));
    const expectedMermaid=(markdown.match(/^```mermaid\s*$/gm)||[]).length;
    if(expectedMermaid)await p.waitForFunction(n=>document.querySelectorAll('#pre .mermaid-block img').length===n&&[...document.querySelectorAll('#pre .mermaid-block img')].every(i=>i.complete&&i.naturalWidth>0),expectedMermaid);
    if(name==='D1'){
      await p.waitForFunction(()=>document.querySelector('#pre .math.block'));
      await p.evaluate(()=>{const marker=scrollAnchors().markers.find(m=>m.kind==='math');src.scrollTop=Math.max(0,marker.start-src.clientHeight/2)});
    }
    await p.waitForFunction(()=>[...document.querySelectorAll('#pre .math')].every(el=>el.dataset.done==='1'));
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await p.waitForTimeout(100);
    const fixtureInfo=await p.evaluate(()=>{const result=scrollAnchors();return {markers:result.markers.map(m=>({kind:m.kind,start:m.start,end:m.end,target:m.target})),pairs:result.pairs,source:{client:src.clientHeight,total:src.scrollHeight},rendered:{client:right.clientHeight,total:pre.scrollHeight}}});
    assert.ok(fixtureInfo.pairs.every((pair,i,all)=>!i||pair[0]>=all[i-1][0]&&pair[1]>=all[i-1][1]),`${name}: les repères sont monotones (${JSON.stringify(fixtureInfo)})`);
    for(const direction of ['source','rendered']){
      await p.evaluate(which=>{const a=which==='source'?src:right;a.dispatchEvent(new WheelEvent('wheel',{deltaY:1}));a.scrollTop=0},direction);
      await p.waitForTimeout(40);
      let tops=await p.evaluate(()=>({source:src.scrollTop,sourceClient:src.clientHeight,rendered:right.scrollTop,renderedClient:right.clientHeight}));
      assert.ok(tops.source<tops.sourceClient&&tops.rendered<tops.renderedClient,`${name}: le passage d’ouverture reste visible dans les deux volets (${JSON.stringify({direction,tops})})`);
      await p.evaluate(which=>{const a=which==='source'?src:right;a.dispatchEvent(new WheelEvent('wheel',{deltaY:1}));a.scrollTop=a.scrollHeight-a.clientHeight},direction);
      await p.waitForTimeout(40);
      tops=await p.evaluate(()=>({source:src.scrollTop,sourceMax:src.scrollHeight-src.clientHeight,sourceClient:src.clientHeight,rendered:right.scrollTop,renderedMax:right.scrollHeight-right.clientHeight,renderedClient:right.clientHeight}));
      assert.ok(tops.sourceMax-tops.source<tops.sourceClient/4&&tops.renderedMax-tops.rendered<tops.renderedClient/4,`${name}: le dernier passage reste dans la zone visible des deux volets (${JSON.stringify(tops)})`);
    }
    const markerCount=await p.evaluate(()=>scrollAnchors().markers.filter(m=>m.target).length);
    for(let i=0;i<markerCount;i++){
      for(const direction of ['source','rendered']){
        const outcome=await p.evaluate(({index,direction})=>{
          const {markers,pairs}=scrollAnchors(),marker=markers.filter(m=>m.target)[index],sourceCenter=(marker.start+marker.end)/2,renderedCenter=(marker.target.start+marker.target.end)/2;
          const sourceSide=direction==='source',a=sourceSide?src:right,center=sourceSide?sourceCenter:renderedCenter;a.dispatchEvent(new WheelEvent('wheel',{deltaY:1}));a.scrollTop=Math.max(0,Math.min(a.scrollHeight-a.clientHeight,center-a.clientHeight/2));
          return {kind:marker.kind,sourceCenter,renderedCenter,sourceCanCenter:sourceCenter>=src.clientHeight/2&&sourceCenter<=src.scrollHeight-src.clientHeight/2,renderedCanCenter:renderedCenter>=right.clientHeight/2&&renderedCenter<=right.scrollHeight-right.clientHeight/2,sourceRange:[marker.start,marker.end],renderedRange:[marker.target.start,marker.target.end],targetDelta:marker.target.end-marker.target.start};
        },{index:i,direction});
        await p.waitForTimeout(60);
        const checked=await p.evaluate(({index,direction})=>{
          const {markers,pairs}=scrollAnchors(),marker=markers.filter(m=>m.target)[index],sourcePoint=src.scrollTop+src.clientHeight/2,renderedPoint=right.scrollTop+right.clientHeight/2,sourceSide=direction==='source',mappedRendered=mapScroll(sourcePoint,pairs),mappedSource=mapScroll(renderedPoint,pairs,true),sameKind=markers.filter(m=>m.kind===marker.kind),ordinal=sameKind.indexOf(marker),nodes=marker.kind==='mermaid'?[...pre.querySelectorAll('.mermaid-block')]:marker.kind==='math'?[...pre.querySelectorAll('.math.block')]:[...pre.querySelectorAll('img')].filter(el=>!el.closest('.mermaid-block')),element=nodes[ordinal],rect=element.getBoundingClientRect(),targetPoint=rect.top-pre.getBoundingClientRect().top+(sourceSide?0:rect.height/2),centerY=right.getBoundingClientRect().top+right.clientHeight/2,centerX=right.getBoundingClientRect().left+right.clientWidth/2,hit=document.elementFromPoint(centerX,centerY);
          return {kind:marker.kind,sourcePoint,renderedPoint,mappedSource,mappedRendered,sourceVisible:marker.end>=src.scrollTop-2&&marker.start<=src.scrollTop+src.clientHeight+2,renderedVisible:marker.target.end>=right.scrollTop-2&&marker.target.start<=right.scrollTop+right.clientHeight+2,elementFound:!!element,renderCenterInside:renderedPoint>=rect.top-pre.getBoundingClientRect().top-2&&renderedPoint<=rect.bottom-pre.getBoundingClientRect().top+2,hitTarget:!!element&&(hit===element||element.contains(hit)||hit?.contains(element)),targetPoint,sourceSide};
        },{index:i,direction});
        const centerable=outcome.sourceCanCenter&&outcome.renderedCanCenter;
        assert.ok(checked.elementFound&&checked.sourceVisible&&checked.renderedVisible&&(!centerable||checked.renderCenterInside&&checked.hitTarget&&checked.sourcePoint>=outcome.sourceRange[0]-12&&checked.sourcePoint<=outcome.sourceRange[1]+12&&Math.abs(checked.sourcePoint-checked.mappedSource)<16),`${name} ${direction} ${outcome.kind} : le même passage reste visible (${JSON.stringify({...outcome,...checked})})`);
      }
    }
  }
},{route:r=>{const request=r.request();if(request.url().includes('/mathjax/'))return r.fulfill({status:200,contentType:'application/javascript',body:MATHJAX_TEST_STUB});if(request.resourceType()==='image')return r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#8a5"/></svg>'});return r.abort()}}));

test('défilement D3 : les repères se recalculent après une édition au-dessus des images', () => withPage(async (p) => {
  let markdown='# Préface ajoutée\n\n'+'Un paragraphe de préface déplace les repères du document.\n\n'+RECIPE;
  const load=async()=>{
    await setMd(p,markdown);
    await p.waitForFunction(()=>[...document.querySelectorAll('#pre img')].every(i=>i.complete&&i.naturalWidth>0));
    await p.waitForFunction(()=>document.querySelectorAll('#pre .mermaid-block img').length===3&&[...document.querySelectorAll('#pre .mermaid-block img')].every(i=>i.complete&&i.naturalWidth>0));
    await p.waitForFunction(()=>[...document.querySelectorAll('#pre .math')].every(el=>el.dataset.done==='1'));
    await p.waitForTimeout(80);
  };
  const checkSecondImage=async()=>{
    const intended=await p.evaluate(()=>{const marker=scrollAnchors().markers.filter(m=>m.kind==='image'&&m.target)[1],center=(marker.start+marker.end)/2;src.dispatchEvent(new WheelEvent('wheel',{deltaY:1}));src.scrollTop=center-src.clientHeight/2;return {start:marker.start,end:marker.end,targetStart:marker.target.start,targetEnd:marker.target.end}});
    await p.waitForTimeout(70);
    const actual=await p.evaluate(()=>{const marker=scrollAnchors().markers.filter(m=>m.kind==='image'&&m.target)[1],img=[...pre.querySelectorAll('img')].filter(el=>!el.closest('.mermaid-block'))[1],rect=img.getBoundingClientRect(),sourcePoint=src.scrollTop+src.clientHeight/2,renderedPoint=right.scrollTop+right.clientHeight/2,hit=document.elementFromPoint(right.getBoundingClientRect().left+right.clientWidth/2,right.getBoundingClientRect().top+right.clientHeight/2);return {sourcePoint,renderedPoint,sourceRange:[marker.start,marker.end],renderedRange:[marker.target.start,marker.target.end],targetAtCenter:renderedPoint>=rect.top-pre.getBoundingClientRect().top&&renderedPoint<=rect.bottom-pre.getBoundingClientRect().top,hitImage:hit===img||img.contains(hit)}});
    assert.ok(actual.sourcePoint>=actual.sourceRange[0]-10&&actual.sourcePoint<=actual.sourceRange[1]+10&&actual.targetAtCenter&&actual.hitImage,`l’image après édition reste le passage central (${JSON.stringify({intended,actual})})`);
  };
  await load();
  await checkSecondImage();
  markdown='# Préface encore plus longue\n\n'+('Du texte ajouté avant les ancres modifie la géométrie visible.\n\n').repeat(6)+markdown;
  await load();
  await checkSecondImage();
},{route:r=>{const request=r.request();if(request.url().includes('/mathjax/'))return r.fulfill({status:200,contentType:'application/javascript',body:MATHJAX_TEST_STUB});if(request.resourceType()==='image')return r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#8a5"/></svg>'});return r.abort()}}));

test('listes de tâches imbriquées : cocher, indenter, désindenter, Entrée, sortie de liste', () => withPage(async (p) => {
  await setMd(p, '- [x] A\n    - [ ] B\n- [ ] C');
  await synced(p, '(initial)');
  await p.locator('#pre input[type=checkbox]').nth(1).click();
  assert.match(await getMd(p), /^ {4}- \[x\] B$/m);
  await synced(p, '(après avoir coché B)');

  const itemC = () => p.locator('#pre li').filter({ hasText: /^\s*C\s*$/ });
  await itemC().click(); await p.keyboard.press('End'); await p.keyboard.press('Tab');
  await synced(p, '(Tab sur C)');
  assert.match(await getMd(p), /^ {4}- \[ \] C$/m, 'C doit être imbriquée');
  await p.keyboard.press('Shift+Tab');
  await synced(p, '(Maj+Tab sur C)');
  assert.match(await getMd(p), /^- \[ \] C$/m, 'C doit revenir au premier niveau');

  await p.keyboard.press('End'); await p.keyboard.press('Enter'); await p.keyboard.type('D');
  await synced(p, '(Entrée puis saisie)');
  assert.match(await getMd(p), /^- \[ \] D$/m, 'la nouvelle ligne doit avoir sa case');

  await p.keyboard.press('Enter');                       // tâche vide
  await p.keyboard.press('Enter');                       // Entrée sur tâche vide : sortie de la liste
  await p.keyboard.type('Fin');
  await synced(p, '(sortie de liste)');
  assert.match(await getMd(p), /^Fin$/m);
}));

test('bouton « case à cocher » sur un paragraphe : une vraie tâche apparaît dans le Markdown', () => withPage(async (p) => {
  await setMd(p, 'Alpha\n\nBeta');
  await p.locator('#pre p').first().click();
  await p.click('[data-a=task]');
  await synced(p, '(bouton tâche)');
  assert.match(await getMd(p), /^- \[ \] Alpha$/m);
  await p.click('[data-a=task]');                        // second clic : retire la case
  await synced(p, '(bouton tâche, 2e clic)');
}));

test('titres H1 à H4 par les boutons, bascule et saisie dans un titre', () => withPage(async (p) => {
  await setMd(p, 'Un paragraphe\n\nAutre');
  await p.locator('#pre p').first().click();
  for (const [a, prefix] of [['h1', '# '], ['h2', '## '], ['h3', '### '], ['h4', '#### ']]) {
    await p.click(`[data-a=${a}]`);
    await synced(p, '(' + a + ')');
    assert.ok((await getMd(p)).startsWith(prefix + 'Un paragraphe'), a + ' : ' + (await getMd(p)));
  }
  await p.click('[data-a=h4]');                          // bascule : redevient paragraphe
  assert.ok((await getMd(p)).startsWith('Un paragraphe'));
  await setMd(p, '## Titre');
  await p.locator('#pre h2').click(); await p.keyboard.press('End'); await p.keyboard.type(' suite');
  assert.equal((await getMd(p)).trim(), '## Titre suite');
  await synced(p, '(saisie dans un titre)');
}));

test('boutons Markdown inline : gras, italique, barré et code gèrent les espaces et se basculent', () => withPage(async (p) => {
  for (const [a, marker, tag] of [['b', '**', 'strong'], ['i', '*', 'em'], ['s', '~~', 'del'], ['c', '`', 'code']]) {
    await setMd(p, 'avant mot après');
    await p.evaluate(() => { src.focus(); src.setSelectionRange(6, 10); }); // mot + espace final
    await p.click(`[data-a=${a}]`);
    assert.equal(await getMd(p), `avant ${marker}mot${marker} après`, `${a}: l’espace reste hors des marqueurs`);
    assert.equal(await p.locator(`#pre ${tag}`).textContent(), 'mot', `${a}: rendu`);
    await synced(p, `(${a}, premier clic)`);
    await p.click(`[data-a=${a}]`);
    assert.equal(await getMd(p), 'avant mot après', `${a}: second clic retire les marqueurs`);
    assert.equal(await p.locator(`#pre ${tag}`).count(), 0, `${a}: le format est retiré`);
    await synced(p, `(${a}, second clic)`);
  }
}));

test('boutons de blocs Markdown : listes, citation, code, tableau et séparateur', () => withPage(async (p) => {
  for (const [a, expected] of [['ul', '- Alpha'], ['ol', '1. Alpha'], ['q', '> Alpha'], ['task', '- [ ] Alpha']]) {
    await setMd(p, 'Alpha'); await p.evaluate(() => { src.focus(); src.setSelectionRange(0, 0); });
    await p.click(`[data-a=${a}]`);
    assert.match(await getMd(p), new RegExp('^' + expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    await synced(p, `(${a})`);
  }
  await setMd(p, 'Alpha'); await p.evaluate(() => { src.focus(); src.setSelectionRange(0, 5); });
  await p.click('[data-a=pre]'); assert.match(await getMd(p), /^```\nAlpha\n```$/); await synced(p, '(pre)');
  await setMd(p, 'Alpha'); await p.evaluate(() => { src.focus(); src.setSelectionRange(5, 5); });
  await p.click('[data-a=tbl]'); assert.equal(await p.locator('#pre table').count(), 1); await synced(p, '(tbl)');
  await setMd(p, 'Alpha'); await p.evaluate(() => { src.focus(); src.setSelectionRange(5, 5); });
  await p.click('[data-a=hr]'); assert.match(await getMd(p), /---/); assert.equal(await p.locator('#pre hr').count(), 1); await synced(p, '(hr)');
}));

test('bouton œil parcourt les trois présentations de panneaux', () => withPage(async (p) => {
  const main = p.locator('#editor-main');
  const visible = () => p.evaluate(() => [getComputedStyle(left).display !== 'none', getComputedStyle(right).display !== 'none']);
  const eye = p.locator('#pane-view');
  assert.deepEqual(await visible(), [true, true]);
  await eye.click(); assert.deepEqual(await visible(), [true, false]);
  await eye.click(); assert.deepEqual(await visible(), [false, true]);
  await eye.click(); assert.deepEqual(await visible(), [true, true]);
  assert.equal(await main.getAttribute('data-view'), 'both');
}));

test('tableau : flèches haut/bas, Tab, Maj+Tab, ajout de ligne en fin de tableau', () => withPage(async (p) => {
  await setMd(p, TABLE);
  await p.locator('#pre tbody tr').first().locator('td').nth(1).click();   // ligne 1, colonne B
  assert.deepEqual(await cellPos(p), [1, 1]);
  await p.keyboard.press('ArrowDown');  assert.deepEqual(await cellPos(p), [2, 1], '↓ : cellule du dessous');
  await p.keyboard.press('ArrowUp');    assert.deepEqual(await cellPos(p), [1, 1], '↑ : cellule du dessus');
  await p.keyboard.press('ArrowUp');    assert.deepEqual(await cellPos(p), [0, 1], '↑ : jusqu\'à l\'en-tête');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
  assert.deepEqual(await cellPos(p), [2, 1]);
  await p.keyboard.press('Tab');                                              // B -> C (dernière cellule)
  assert.deepEqual(await cellPos(p), [2, 2]);
  await p.keyboard.press('Tab');                                              // Tab dans la dernière cellule
  assert.equal(await rowCount(p), 4, 'une ligne doit être ajoutée');
  assert.deepEqual(await cellPos(p), [3, 0], 'curseur dans la 1re cellule de la nouvelle ligne');
  await p.keyboard.type('x'); await p.keyboard.press('Shift+Tab');
  assert.deepEqual(await cellPos(p), [2, 2]);
  await synced(p, '(navigation de tableau)');
  assert.match(await getMd(p), /^\| x \|  \|  \|$/m);
}));

test('tableau : barre d\'édition (lignes, colonnes, suppression)', () => withPage(async (p) => {
  await setMd(p, TABLE);
  const cell = () => p.locator('#pre tbody tr').first().locator('td').nth(1);
  const op = async (a) => { await cell().click(); await p.locator('#tbar').waitFor({ state: 'visible' }); await p.click(`[data-t=${a}]`); await synced(p, '(' + a + ')'); };
  const cols = () => p.locator('#pre thead th').count();
  await op('ra'); assert.equal(await rowCount(p), 4);
  await op('rb'); assert.equal(await rowCount(p), 5);
  await op('ca'); assert.equal(await cols(), 4);
  await op('cb'); assert.equal(await cols(), 5);
  await op('dc'); assert.equal(await cols(), 4);
  await op('dr'); assert.equal(await rowCount(p), 4);
  await op('dt'); assert.equal(await p.locator('#pre table').count(), 0);
  assert.ok(!(await getMd(p)).includes('|'), 'le Markdown ne doit plus contenir de tableau');
}));

test('annuler / refaire (Ctrl+Z / Ctrl+Y) : opérations de tableau, saisie, boutons', () => withPage(async (p) => {
  await setMd(p, TABLE);
  await p.evaluate(() => { H = [{ md: src.value, c: caret() }]; hi = 0; last = src.value; });   // historique propre
  await p.locator('#pre tbody td').first().click();
  await p.click('[data-t=rb]');
  assert.equal(await rowCount(p), 4);
  await p.keyboard.press('Control+z');
  assert.equal(await rowCount(p), 3, 'annulation de l\'ajout de ligne');
  assert.equal(await getMd(p), TABLE);
  await p.keyboard.press('Control+y');
  assert.equal(await rowCount(p), 4, 'rétablissement');
  await synced(p, '(annuler/refaire)');
  await p.click('[data-a=undo]');
  assert.equal(await rowCount(p), 3, 'bouton Annuler');

  await setMd(p, ''); await p.evaluate(() => { H = [{ md: '', c: caret() }]; hi = 0; last = ''; });
  await p.click('#src'); await p.keyboard.type('abc'); await p.waitForTimeout(800); await p.keyboard.type('def');
  await p.keyboard.press('Control+z');
  assert.equal(await getMd(p), 'abc', 'la saisie est annulée par paquets');
  await p.keyboard.press('Control+y');
  assert.equal(await getMd(p), 'abcdef');
}));

test('liens : boîte de dialogue (insertion, Échap, Annuler, modification, retrait)', () => withPage(async (p) => {
  await setMd(p, 'Bonjour monde');
  const select = () => p.evaluate(() => { const t = pre.querySelector('p').firstChild; const r = document.createRange(); r.setStart(t, 8); r.setEnd(t, 13); const s = getSelection(); s.removeAllRanges(); s.addRange(r); pre.focus(); });
  const dlgHidden = () => p.locator('#dlg').isHidden();
  await select(); await p.keyboard.press('Control+k');
  assert.equal(await dlgHidden(), false, 'la boîte doit s\'ouvrir');
  await p.keyboard.press('Escape');
  assert.equal(await dlgHidden(), true, 'Échap ferme la boîte');
  assert.equal(await p.locator('#pre a').count(), 0);

  await select(); await p.click('[data-a=a]'); await p.click('#dcancel');
  assert.equal(await dlgHidden(), true, 'Annuler ferme la boîte');

  await select(); await p.click('[data-a=a]');
  await p.fill('#d2', 'https://example.org/x'); await p.keyboard.press('Enter');
  assert.equal(await dlgHidden(), true);
  assert.equal(await p.locator('#pre a[href="https://example.org/x"]').textContent(), 'monde');
  assert.equal((await getMd(p)).trim(), 'Bonjour [monde](https://example.org/x)');
  await synced(p, '(lien inséré)');

  await p.locator('#pre a').click(); await p.keyboard.press('Control+k');
  assert.equal(await p.inputValue('#d2'), 'https://example.org/x', 'adresse préremplie');
  await p.fill('#d2', 'https://example.org/y'); await p.click('#dok');
  assert.match(await getMd(p), /\(https:\/\/example\.org\/y\)/);

  await p.locator('#pre a').click(); await p.keyboard.press('Control+k'); await p.click('#drm');
  assert.equal(await p.locator('#pre a').count(), 0, 'lien retiré');
  assert.equal((await getMd(p)).trim(), 'Bonjour monde');
}));

const readClipboard = (p) => p.evaluate(async () => {
  const it = (await navigator.clipboard.read())[0];
  return { types: it.types, html: it.types.includes('text/html') ? await (await it.getType('text/html')).text() : '', text: it.types.includes('text/plain') ? await (await it.getType('text/plain')).text() : '' };
});

test('copier pour Word : titres h1/h2 conservés, sans style en ligne', () => withPage(async (p) => {
  await setMd(p, REF);
  await p.click('#word');
  const c = await readClipboard(p);
  assert.match(c.html, /<h1>Guide de référence/);
  assert.match(c.html, /<h2>1\. Présentation générale<\/h2>/);
  assert.match(c.html, /<h6>/);
  assert.ok(!/\sstyle=|contenteditable|<input/.test(c.html), 'HTML sobre');
  assert.ok(c.html.includes('\u2611') && c.html.includes('<table border="1"'));
  assert.equal(c.text, REF, 'le texte brut du presse-papiers est le Markdown source');
}));

test('bouton Word : une sélection du rendu copie uniquement le fragment sélectionné', () => withPage(async (p) => {
  await setMd(p, '# Titre hors sélection\n\nPremier paragraphe à garder hors copie.\n\nDeuxième **paragraphe sélectionné**.\n\nDernier paragraphe hors copie.');
  await p.evaluate(() => { const node = pre.querySelectorAll('p')[1], r = document.createRange(); r.selectNodeContents(node); const s = getSelection(); s.removeAllRanges(); s.addRange(r); pre.focus(); });
  await p.click('#word');
  await p.waitForFunction(() => document.getElementById('msg').textContent.startsWith('Copié :'));
  const copied = await readClipboard(p);
  assert.match(copied.html, /Deuxième <strong>paragraphe sélectionné<\/strong>/);
  assert.doesNotMatch(copied.html, /Titre hors sélection|Premier paragraphe|Dernier paragraphe/);
  assert.match(copied.text, /Deuxième \*\*paragraphe sélectionné\*\*/);
  assert.doesNotMatch(copied.text, /Titre hors sélection|Premier paragraphe|Dernier paragraphe/);
}));

test('Ctrl+C sur une sélection du rendu : HTML propre + Markdown de la sélection', () => withPage(async (p) => {
  await setMd(p, '## Titre\n\nUn **gras** et une liste :\n\n- un\n- deux\n');
  await p.evaluate(() => { const r = document.createRange(); r.setStartBefore(pre.firstElementChild); r.setEndAfter(pre.lastElementChild); const s = getSelection(); s.removeAllRanges(); s.addRange(r); pre.focus(); });
  await p.keyboard.press('Control+c');
  const c = await readClipboard(p);
  assert.match(c.html, /<h2>Titre<\/h2>/);
  assert.match(c.html, /<strong>gras<\/strong>/);
  assert.ok(!/\sstyle=/.test(c.html));
  assert.match(c.text, /^## Titre/);
  assert.match(c.text, /- un\n- deux/);
}));

test('impression A4 : seul le rendu est imprimé, pagination correcte', () => withPage(async (p) => {
  await setMd(p, REF);
  await p.emulateMedia({ media: 'print' });
  assert.equal(await p.locator('#left').isHidden(), true);
  assert.equal(await p.locator('header').isHidden(), true);
  assert.equal(await p.locator('#pre').isVisible(), true);
  const css = await p.evaluate(() => ({ h2: getComputedStyle(pre.querySelector('h2')).breakAfter, tr: getComputedStyle(pre.querySelector('tr')).breakInside, pre: getComputedStyle(pre.querySelector('pre')).breakInside }));
  assert.deepEqual(css, { h2: 'avoid', tr: 'avoid', pre: 'avoid' });
  const pdf = await p.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  assert.ok(pdf.subarray(0, 4).toString() === '%PDF');
  assert.ok(pages >= 3 && pages <= 6, 'pages A4 : ' + pages);
}));

test('source colorée : la couche est alignée sur le textarea (retours à la ligne, défilement, largeur)', () => withPage(async (p) => {
  await setMd(p, REF);
  const geo = () => p.evaluate(() => ({ hs: hl.scrollHeight, ss: src.scrollHeight, hw: hl.clientWidth, sw: src.clientWidth, same: hl.textContent === src.value + '\n', color: getComputedStyle(src).color, titres: hl.querySelectorAll('.np-head').length }));
  let g = await geo();
  assert.equal(g.same, true, 'même texte');
  assert.equal(g.hs, g.ss, 'même hauteur (mêmes retours à la ligne)');
  assert.equal(g.hw, g.sw, 'même largeur utile');
  assert.equal(g.color, 'rgba(0, 0, 0, 0)', 'texte du textarea transparent');
  assert.ok(g.titres >= 10, 'titres colorés : ' + g.titres);
  await p.setViewportSize({ width: 800, height: 600 });                       // fenêtre étroite : plus de retours à la ligne
  g = await geo(); assert.equal(g.hs, g.ss, 'même hauteur en fenêtre étroite');
  await p.evaluate(() => { src.scrollTop = 321; });
  await p.waitForFunction(() => hl.scrollTop === src.scrollTop && src.scrollTop > 0, null, { timeout: 3000 });   // la couche suit le textarea
  await p.click('#src'); await p.keyboard.press('Control+End'); await p.keyboard.type('\n## Ajout **gras**');
  assert.equal((await geo()).same, true, 'la couche suit la saisie');
  assert.equal(await p.locator('#hl .np-head').last().textContent(), '## Ajout **gras**', 'dernier titre coloré en entier');
}));

test('permuter les volets : sens inversé, mémorisé, séparateur cohérent', () => withPage(async (p) => {
  const xs = () => p.evaluate(() => [left.getBoundingClientRect().left, right.getBoundingClientRect().left]);
  let [s, r] = await xs(); assert.ok(s < r, 'source à gauche au départ');
  await p.click('#swap');
  [s, r] = await xs(); assert.ok(s > r, 'source à droite après permutation');
  await p.reload();
  [s, r] = await xs(); assert.ok(s > r, 'choix mémorisé après rechargement');
  const d = await p.locator('#div').boundingBox();
  await p.mouse.move(d.x + 3, d.y + 100); await p.mouse.down(); await p.mouse.move(400, d.y + 100, { steps: 5 }); await p.mouse.up();
  const w = await p.evaluate(() => [left.getBoundingClientRect().width, right.getBoundingClientRect().width]);
  assert.ok(w[0] > w[1] + 300, 'séparateur à x=400 : la source (à droite) devient la plus large : ' + w);
  await p.click('#swap');
  [s, r] = await xs(); assert.ok(s < r, 'retour à la disposition d\'origine');
}));

test('documents : créer, basculer, annuler/confirmer la fermeture, recharger et télécharger', () => withPage(async (p) => {
  await p.click('#docs');
  await p.getByRole('button',{name:'Nouveau document'}).click();
  await setMd(p,'Document secondaire non exporté');
  await p.waitForTimeout(380);
  await p.click('#docs');
  assert.equal(await p.locator('.doc-row').count(),2,'le document initial et le nouveau sont ouverts');
  await p.locator('.doc-row:not(.current) .doc-select').click();
  assert.match(await getMd(p),/^# Le gâteau au chocolat/,'basculer restaure le document initial');
  await p.click('#docs');
  await p.locator('.doc-row:not(.current) .doc-select').click();
  assert.equal(await getMd(p),'Document secondaire non exporté','basculer retrouve les modifications du second document');
  await p.click('#docs');
  const dismissed=p.waitForEvent('dialog').then(dialog=>dialog.dismiss());
  await p.locator('.doc-row.current .doc-close').click();
  await dismissed;
  assert.equal(await p.locator('.doc-row.current .doc-select').textContent(),'Sans titre.md','annuler garde le document ouvert');
  assert.equal(await getMd(p),'Document secondaire non exporté');
  const accepted=p.waitForEvent('dialog').then(dialog=>dialog.accept());
  await p.locator('.doc-row.current .doc-close').click();
  await accepted;
  assert.match(await getMd(p),/^# Le gâteau au chocolat/,'confirmer ferme le document et revient au précédent');

  await p.getByRole('button',{name:'Nouveau document'}).click();
  await setMd(p,'Texte conservé après rechargement');
  await p.waitForTimeout(380);
  await p.reload();
  assert.equal(await getMd(p),'Texte conservé après rechargement','le brouillon local est restauré');
  const downloadPromise=p.waitForEvent('download');
  await p.click('#save');
  const download=await downloadPromise;
  assert.equal(download.suggestedFilename(),'Sans titre.md');
  await p.waitForFunction(()=>document.getElementById('s-file').textContent.includes('Enregistré dans ce navigateur'));
  await p.locator('#file').setInputFiles({name:'ouvert.md',mimeType:'text/markdown',buffer:Buffer.from('# Fichier ouvert\n\nContenu importé.')});
  await p.waitForFunction(()=>document.getElementById('s-file').textContent.includes('[ouvert.md]'));
  assert.equal(await getMd(p),'# Fichier ouvert\n\nContenu importé.','ouvrir un fichier charge sa source');
}));

test('bouton Word : icône seule (infobulle) et message de collage complet', () => withPage(async (p) => {
  await setMd(p, REF);
  assert.equal(await p.locator('#word span').count(), 0, 'pas de libellé dans le bouton (le W fait partie du dessin de l\'icône)');
  assert.equal(await p.locator('#word svg').count(), 1);
  assert.match(await p.getAttribute('#word', 'title'), /Word/);
  await p.click('#word');
  assert.equal(await p.textContent('#msg'), 'Copié : collez dans Word avec Ctrl + V ou Coller / Collage spécial / Format HTML');
}));

test('barre d\'état : lettres, mots, lignes, position du curseur et sélection', () => withPage(async (p) => {
  await setMd(p, 'Bonjour le monde\nLigne 2');
  await p.waitForFunction(() => /Lettres : 19/.test(document.getElementById('s-doc').textContent));
  assert.match(await p.textContent('#s-doc'), /Caractères : 24\s+Lettres : 19\s+Mots : 5\s+Lignes : 2/);
  await p.click('#src'); await p.keyboard.press('Control+Home'); await p.keyboard.press('ArrowDown');
  for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight');
  await p.waitForFunction(() => /Ln : 2\s+Col : 4\s+Pos : 21/.test(document.getElementById('s-pos').textContent));
  await p.keyboard.press('Shift+ArrowRight'); await p.keyboard.press('Shift+ArrowRight');
  await p.waitForFunction(() => document.getElementById('s-sel').textContent === 'Sél : 2');
  await p.locator('#pre p').first().click();                                    // volet de rendu
  await p.keyboard.press('Control+a');
  await p.waitForFunction(() => /^Rendu/.test(document.getElementById('s-pos').textContent) && /Sél : (?!0$)\d+/.test(document.getElementById('s-sel').textContent));
  await p.click('#src'); await p.keyboard.type('é');                            // la saisie met les statistiques à jour
  await p.waitForFunction(() => /Lettres : \d+/.test(document.getElementById('s-doc').textContent));
  await setMd(p, 'A 😀\n!');
  await p.waitForFunction(() => /Caractères : 5\s+Lettres : 1/.test(document.getElementById('s-doc').textContent));
}));

test('thème : système, clair et sombre pour les volets, les barres et la source colorée', () => withPage(async (p) => {
  await p.emulateMedia({ colorScheme: 'dark' });
  const colors = () => p.evaluate(() => ['#left','#right','header','#sb','#hl .np-head'].map(selector=>{
    const style = getComputedStyle(document.querySelector(selector));
    return selector.startsWith('#hl') ? style.color : style.backgroundColor;
  }));
  await p.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  const dark = await colors();
  await p.click('#theme');
  assert.equal(await p.getAttribute('html', 'data-theme'), 'light');
  (await colors()).forEach((color, i) => assert.notEqual(color, dark[i]));
  await p.reload();
  assert.equal(await p.getAttribute('html', 'data-theme'), 'light');
  await p.click('#theme');
  assert.deepEqual(await colors(), dark);
  await p.click('#theme');
  await p.emulateMedia({ colorScheme: 'light' });
  await p.waitForFunction(() => document.documentElement.dataset.theme === 'light');
}));

test('image HTML : aperçu, insertion en HTML et modification depuis le rendu', () => withPage(async (p) => {
  const pixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  await setMd(p, '');
  await p.click('#src');
  await p.click('[data-a=imgHtml]');
  await p.fill('#image-src', pixel);
  await p.fill('#image-alt', 'Un pixel');
  await p.fill('#image-width', '60');
  await p.fill('#image-height', '40');
  await p.selectOption('#image-presets', { label: 'Cadre noir et coins arrondis' });
  await p.waitForFunction(() => document.querySelector('#image-preview img')?.naturalWidth === 1);
  assert.match(await p.getAttribute('#image-preview img', 'style'), /border-radius: 10px/);
  await p.click('#image-editor [data-apply]');
  assert.match(await getMd(p), /^<img.*alt="Un pixel".*width="60".*height="40"/);
  await p.click('#pre img[data-image-html]');
  await p.click('[data-a=imgHtml]');
  assert.equal(await p.inputValue('#image-width'), '60');
  await p.fill('#image-width', '70');
  await p.click('#image-editor [data-apply]');
  assert.match(await getMd(p), /width="70"/);
  await synced(p);
}));

test('images locales relatives : association d’un dossier, aperçu et conservation des chemins Markdown', () => withPage(async (p) => {
  const md = '<a href="https://example.test/"><img src="media/capture.gif" alt="Capture" width="320"></a>\n\n![Logo](media/logo.gif)';
  await setMd(p, md);
  await p.click('#docs');
  await p.getByRole('button', { name: 'Dossier images' }).click();
  await p.setInputFiles('#assets', path.resolve(__dirname, '../fixtures/local-images'));
  await p.waitForFunction(() => [...document.querySelectorAll('#pre img')].length === 2 && [...document.querySelectorAll('#pre img')].every(img => img.complete && img.naturalWidth === 1));
  await p.locator('#pre a img').dblclick();
  await p.waitForFunction(() => document.querySelector('#image-preview img')?.complete && document.querySelector('#image-preview img')?.naturalWidth === 1);
  assert.equal(await p.inputValue('#image-src'), 'media/capture.gif');
  await p.click('#image-editor [data-cancel]');
  const result = await p.evaluate(() => ({
    sources: [...document.querySelectorAll('#pre img')].map(img => img.getAttribute('src')),
    markdown: html2md(pre),
  }));
  assert.ok(result.sources.every(src => src.startsWith('blob:')));
  assert.match(result.markdown, /src="media\/capture\.gif"/);
  assert.ok(result.markdown.includes('![Logo](media/logo.gif)'));
  await p.click('#word');
  await p.waitForFunction(() => document.getElementById('msg').textContent.startsWith('Copié :'));
  const copied = await readClipboard(p);
  assert.match(copied.html, /data:image\/gif;base64,/i, 'les images blob locales sont embarquées dans le HTML copié; formats: ' + copied.types);
  assert.doesNotMatch(copied.html, /blob:/i, 'aucune URL temporaire blob ne fuit dans le presse-papiers');
}));

test('image liée : double-clic pour modifier ou suivre le lien, retirer le lien ou supprimer l’image', () => withPage(async (p) => {
  await setMd(p, '<a href="https://old.example.test/"><img src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt="Vignette"></a>');
  await p.locator('#pre a img').dblclick();
  assert.equal(await p.inputValue('#image-link'), 'https://old.example.test/');
  await p.fill('#image-link', 'https://new.example.test/page');
  await p.waitForFunction(() => document.getElementById('image-preview').querySelector('img')?.naturalWidth === 1);
  await p.evaluate(() => { window.open = (url) => { window.__openedLink = url; return null; }; });
  await p.click('#image-follow-link');
  assert.equal(await p.evaluate(() => window.__openedLink), 'https://new.example.test/page');
  await p.click('#image-editor [data-apply]');
  assert.equal(await p.locator('#pre a').getAttribute('href'), 'https://new.example.test/page');
  assert.match(await getMd(p), /https:\/\/new\.example\.test\/page/);

  await p.locator('#pre a img').dblclick();
  await p.click('#image-editor [data-result="remove-link"]');
  assert.equal(await p.locator('#pre a img').count(), 0);
  assert.equal(await p.locator('#pre img').count(), 1, 'l’image reste après le retrait du lien');
  assert.doesNotMatch(await getMd(p), /https:\/\/new\.example\.test\/page/);

  await p.locator('#pre img').dblclick();
  await p.click('#image-editor [data-result="delete-image"]');
  assert.equal(await p.locator('#pre img').count(), 0);
}));

test('Mermaid : rendu hors ligne et édition du code depuis le crayon', () => withPage(async (p) => {
  await setMd(p, '```mermaid\nflowchart LR\n  A[Entrée] --> B[Sortie]\n```');
  await p.waitForFunction(() => document.querySelector('#pre .mermaid-block img')?.naturalWidth > 0);
  await p.click('#word');
  await p.waitForFunction(() => document.getElementById('msg').textContent.startsWith('Copié :'));
  const copied = await readClipboard(p);
  assert.match(copied.html, /<img[^>]+src="data:image\/png;base64,/i, 'le schéma Mermaid est copié en PNG pour les applications bureautiques');
  assert.doesNotMatch(copied.html, /data:image\/svg\+xml/i);
  const rasterSize = await p.evaluate(async (html) => { const src = new DOMParser().parseFromString(html, 'text/html').querySelector('img')?.src || ''; const image = new Image(); image.src = src; await image.decode(); return { width: image.naturalWidth, height: image.naturalHeight }; }, copied.html);
  assert.ok(rasterSize.width >= 1000 && rasterSize.height >= 200, `PNG haute résolution attendu, reçu ${rasterSize.width}×${rasterSize.height}`);
  await p.click('#pre .mermaid-edit');
  assert.match(await p.inputValue('#diagram-code'), /B\[Sortie\]/);
  await p.fill('#diagram-code', 'flowchart LR\n  A --> B[Terminé]');
  await p.waitForFunction(() => decodeURIComponent(document.querySelector('#diagram-preview img')?.src||'').includes('Terminé'));
  await p.click('#diagram-editor [data-apply]');
  assert.match(await getMd(p), /B\[Terminé\]/);
  await synced(p);
}));

test('Mermaid 12.4 : flowchart évalué, séquence et agentflow', () => withPage(async (p) => {
  await setMd(p, MERMAID_EVAL);
  await p.waitForFunction(() => document.querySelectorAll('#pre .mermaid-block img').length === 2);
  assert.equal(await p.locator('#pre .mermaid-block').count(), 2);
  assert.equal(await p.locator('#pre .mermaid-block img').count(), 2, 'les blocs du fichier d’évaluation sont rendus');
  assert.equal(await p.getByText('Diagramme Mermaid non valide.').count(), 0);

  await setMd(p, '```mermaid\nagentflow TB\n  flow reviewer["Review Agent"]\n    changes["Gather changes"]@{ shape: input }\n    analyse["Analyse diff"]@{ shape: task }\n    ok["Clean?"]@{ shape: decision }\n    changes --> analyse --> ok\n  end\n```');
  await p.waitForFunction(() => document.querySelector('#pre .mermaid-block img')?.naturalWidth > 0);
  assert.equal(await p.locator('#pre .mermaid-block img').count(), 1, 'le diagramme agentflow ajouté en Mermaid 12.3 est pris en charge');
}));

test('barrer un mot sélectionné avec un espace final : première action valide, seconde action retire le format', () => withPage(async (p) => {
  const original = 'avant mot après';
  await setMd(p, original);
  await p.evaluate(() => { src.focus(); src.setSelectionRange(6, 10); }); // « mot » suivi d’une espace
  await p.click('[data-a=s]');
  assert.equal(await getMd(p), 'avant ~~mot~~ après');
  assert.equal(await p.locator('#pre del').textContent(), 'mot');
  await synced(p, '(barré une fois)');
  await p.click('[data-a=s]');
  assert.equal(await getMd(p), original, 'un second clic retire le marquage au lieu de l’imbriquer');
  assert.equal(await p.locator('#pre del').count(), 0);
  await synced(p, '(barré retiré)');
}));

test('un message dans la barre d\'état ne déplace plus aucun bouton ni la mise en page', () => withPage(async (p) => {
  await setMd(p, REF);
  const geo = () => p.evaluate(() => ({
    boutons: [...document.querySelectorAll('#tb button, #fb button')].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width)]; }),
    main: Math.round(document.querySelector('main').getBoundingClientRect().height),
    barre: Math.round(document.getElementById('sb').getBoundingClientRect().height) }));
  const avant = await geo();
  await p.click('#copy'); await p.waitForSelector('#msg.hl');
  assert.deepEqual(await geo(), avant, 'après « Copier le Markdown »');
  await p.click('#word'); await p.waitForFunction(() => /collez dans Word/.test(document.getElementById('msg').textContent));
  assert.deepEqual(await geo(), avant, 'après « Word » (message le plus long)');
}));

test('coche verte superposée au bouton pendant 1,5 s', () => withPage(async (p) => {
  await setMd(p, REF);
  await p.click('#copy');
  await p.waitForSelector('#copy svg.fb.ok');
  assert.equal(await p.locator('#copy').evaluate((b) => b.classList.contains('fl')), true, 'icône d\'origine atténuée');
  await p.clock.fastForward(1400);
  assert.equal(await p.locator('#copy svg.fb').count(), 1, 'encore visible à 1,4 s');
  await p.clock.fastForward(200);
  assert.equal(await p.locator('#copy svg.fb').count(), 0, 'disparue après 1,5 s');
  assert.equal(await p.locator('#copy').evaluate((b) => b.classList.contains('fl')), false);
}, { clock: true }));

test('message de la barre d\'état : surbrillance douce pendant 7 s puis retour à l\'état d\'enregistrement', () => withPage(async (p) => {
  await setMd(p, REF);
  await p.click('#copy');
  await p.waitForSelector('#msg.hl');
  assert.equal(await p.textContent('#msg'), 'Markdown copié dans le presse-papiers');
  await p.clock.fastForward(6800);
  assert.equal(await p.locator('#msg.hl').count(), 1, 'toujours en surbrillance à 6,8 s');
  await p.clock.fastForward(400);
  assert.equal(await p.locator('#msg.hl').count(), 0, 'surbrillance retirée après 7 s');
  assert.equal(await p.textContent('#msg'), 'Enregistré dans ce navigateur');
}, { clock: true }));

test('copier (Word / Markdown) ne fait perdre ni le focus ni la sélection du volet actif', () => withPage(async (p) => {
  await setMd(p, 'Bonjour le monde\nLigne 2');
  await p.click('#src'); await p.keyboard.press('Control+Home');
  for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Shift+ArrowRight'); await p.keyboard.press('Shift+ArrowRight');
  const sel = () => p.evaluate(() => [document.activeElement.id, src.selectionStart, src.selectionEnd]);
  assert.deepEqual(await sel(), ['src', 3, 5]);
  await p.click('#word');  assert.deepEqual(await sel(), ['src', 3, 5], 'après Word');
  await p.click('#copy');  assert.deepEqual(await sel(), ['src', 3, 5], 'après Copier le Markdown');
  await p.waitForFunction(() => /Col : 4\s+Pos : 4/.test(document.getElementById('s-pos').textContent) && document.getElementById('s-sel').textContent === 'Sél : 2');
  // volet de rendu : le curseur reste là où il était
  await p.locator('#pre p').first().click(); await p.keyboard.press('End');
  const where = () => p.evaluate(() => [document.activeElement.id, getSelection().anchorOffset, getSelection().isCollapsed]);
  const avant = await where();
  await p.click('#word');
  assert.deepEqual(await where(), avant, 'curseur du rendu conservé');
  await p.keyboard.type('!');
  assert.match(await getMd(p), /Ligne 2!\n/, 'la frappe continue au bon endroit (les deux lignes forment un seul paragraphe)');
}));

test('couleurs de Notepad++ : en-têtes orange gras, tableaux bleu-violet gras ; le gras ne décale pas le texte', () => withPage(async (p) => {
  await setMd(p, '# Titre\n\n| A | B |\n| --- | --- |\n| 1 | **x** |\n');
  const css = await p.evaluate(() => {
    const st = (sel) => { const e = hl.querySelector(sel), c = getComputedStyle(e); return [c.color, c.fontWeight, c.fontStyle]; };
    return { head: st('.np-head'), op: st('.np-op'), num: st('.np-num'), b: st('.np-b'), plain: hl.classList.contains('plain-metrics') };
  });
  assert.deepEqual(css.head, ['rgb(255, 128, 0)', '700', 'normal'], 'en-tête FF8000 gras');
  assert.deepEqual(css.op, ['rgb(128, 128, 255)', '700', 'normal'], 'opérateurs 8080FF gras');
  assert.deepEqual(css.num[0], 'rgb(0, 128, 255)', 'nombres 0080FF');
  assert.deepEqual(css.b, ['rgb(0, 0, 128)', '700', 'normal'], 'gras 000080');
  // métriques : une ligne en gras/italique a exactement la même largeur que la même ligne en normal
  const w = await p.evaluate(() => {
    const probe = (txt, fw, fs) => { const s = document.createElement('span'); s.style.cssText = `position:absolute;left:-9999px;white-space:pre;font:14px/1.6 ui-monospace,Consolas,Menlo,monospace;font-weight:${fw};font-style:${fs}`; s.textContent = txt; document.body.append(s); const r = s.getBoundingClientRect().width; s.remove(); return r; };
    const t = '# Titre | **x** : 2026 -- iiMMWW'; return [probe(t, 'normal', 'normal'), probe(t, 'bold', 'normal'), probe(t, 'normal', 'italic'), probe(t, 'bold', 'italic')];
  });
  if (!css.plain) assert.ok(w.every((x) => Math.abs(x - w[0]) < 0.05), 'largeurs différentes : ' + w);
  else assert.ok(w.some((x) => Math.abs(x - w[0]) >= 0.05), 'plain-metrics activé à tort : ' + w);
}));

test('thème sombre : palette sombre de Notepad++ (Zenburn)', async () => {
  const ctx = await browser.newContext({ colorScheme: 'dark', viewport: { width: 1200, height: 700 } });
  const p = await ctx.newPage(); await p.goto(URL);
  await setMd(p, '# Titre\n\n| A |\n| - |\n');
  const c = await p.evaluate(() => ({ head: getComputedStyle(hl.querySelector('.np-head')).color, op: getComputedStyle(hl.querySelector('.np-op')).color, def: getComputedStyle(hl).color }));
  assert.deepEqual(c, { head: 'rgb(255, 128, 64)', op: 'rgb(223, 196, 125)', def: 'rgb(220, 220, 204)' });
  await ctx.close();
});

test('menu « À propos » : version, liens juridiques, fermeture (Échap, bouton, clic extérieur)', () => withPage(async (p) => {
  const REPO = 'https://github.com/TontonTatillon/miroitier';
  const version = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../package.json'), 'utf8')).version;
  assert.equal(await p.locator('#about').isHidden(), true, 'fermé au départ');
  await p.click('#info');
  assert.equal(await p.locator('#about').isVisible(), true);
  assert.equal(await p.textContent('#ab-v'), version, 'version du package.json');
  const links = await p.locator('#about a').evaluateAll((a) => a.map((x) => [x.getAttribute('href'), x.getAttribute('rel'), x.getAttribute('target')]));
  assert.deepEqual(links.map((l) => l[0]), [`${REPO}/blob/main/LICENSE.md`, `${REPO}/blob/main/legal/CGU.md`, `${REPO}/blob/main/legal/TERMS.md`, `${REPO}/blob/main/legal/THIRD-PARTY-NOTICES.md`, REPO]);
  assert.ok(links.every((l) => l[1] === 'noopener noreferrer' && l[2] === '_blank'), 'liens sûrs, ouverts dans un nouvel onglet');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#about').isHidden(), true, 'Échap');
  await p.click('#info'); await p.click('#ab-close');
  assert.equal(await p.locator('#about').isHidden(), true, 'bouton Fermer');
  await p.click('#info'); await p.mouse.click(5, 300);
  assert.equal(await p.locator('#about').isHidden(), true, 'clic hors de la fenêtre');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'info', 'le focus revient sur le bouton');
}));
