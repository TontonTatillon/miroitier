/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Miroitier — Copyright (C) 2026 Adrien LANGLOIS — voir LICENSE.md */
/* ============ Application ============ */
const $=id=>document.getElementById(id), src=$('src'), hl=$('hl'), pre=$('pre'), right=$('right'), left=$('left'), editorMain=$('editor-main');
const pre2md=()=>html2md(pre);
const KEY='editeur-md-v2';
const TABS_KEY='miroitier-documents-v1';
const DEMO={{DEMO}};
let tm;
/* ============ Barre d'état ============ */
const msg=$('msg'),sDoc=$('s-doc'),sPos=$('s-pos'),sSel=$('s-sel'),sFile=$('s-file');
let base='Prêt',msgT,stT,raf=0;
let documents=[],currentDocument='';
let localAssetMap=new Map(),localAssetUrls=[];
function persistDocuments(){try{localStorage.setItem(TABS_KEY,JSON.stringify({current:currentDocument,documents}))}catch(e){}}
function updateFileStatus(){const d=documents.find(x=>x.id===currentDocument),dirty=d&&d.content!==d.savedContent;sFile.textContent=d?'['+d.name+'] · '+(dirty?'Modifications à enregistrer':'Enregistré dans ce navigateur'):'';sFile.title=d?d.name:''}
function saveCurrentDocument(){const d=documents.find(x=>x.id===currentDocument);if(d){d.content=src.value;persistDocuments();updateFileStatus()}}
function markCurrentDocumentSaved(){const d=documents.find(x=>x.id===currentDocument);if(d){d.content=src.value;d.savedContent=src.value;persistDocuments();updateFileStatus()}}
function say(t){clearTimeout(msgT);msg.textContent=t;msg.title=t;msg.classList.add('hl');msgT=setTimeout(()=>{msg.classList.remove('hl');msg.textContent=base;msg.title=''},7000)}
function flash(b,ok=true){   /* coche verte (ou croix rouge) superposée au bouton pendant 1,5 s */
  clearTimeout(b._ft);const old=b.querySelector('.fb');if(old)old.remove();
  b.classList.add('fl');
  b.insertAdjacentHTML('beforeend','<svg class="fb '+(ok?'ok':'ko')+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(ok?'M5 12.5l4.5 4.5L19 7.5':'M6 6l12 12M18 6L6 18')+'"/></svg>');
  b._ft=setTimeout(()=>{b.classList.remove('fl');const x=b.querySelector('.fb');if(x)x.remove()},1500);
}
const nf=n=>n.toLocaleString('fr-FR'),GAP='\u00a0\u00a0\u00a0\u00a0';   /* espaces insécables : le navigateur ne les écrase pas */
const RE_LET=/\p{L}/gu,RE_WORD=/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu;
function docStats(){
  const v=src.value,l=(v.match(RE_LET)||[]).length,w=(v.match(RE_WORD)||[]).length;
  let characters=0;
  for(const character of v)characters++;
  sDoc.textContent=['Caractères : '+nf(characters),'Lettres : '+nf(l),'Mots : '+nf(w),'Lignes : '+nf(v.split('\n').length)].join(GAP);
  sDoc.title='Espaces, sauts de ligne et symboles Markdown compris';
}
function posStats(){
  if(active=='pre'&&document.activeElement===pre){
    const s=getSelection();
    sPos.textContent='Rendu · Pos : '+nf(preOff()+1);sPos.title='Position dans le texte du rendu (le numéro de ligne et de colonne n\'a de sens que dans la source)';
    sSel.textContent='Sél : '+nf(s.isCollapsed?0:s.toString().length);return;
  }
  const v=src.value,a=src.selectionStart,b=src.selectionEnd,before=v.slice(0,a);
  sPos.textContent=['Ln : '+nf(before.split('\n').length),'Col : '+nf(a-before.lastIndexOf('\n')),'Pos : '+nf(a+1)].join(GAP);sPos.title='';
  sSel.textContent='Sél : '+nf(b-a);
}
function updateStatus(){
  if(!raf)raf=requestAnimationFrame(()=>{raf=0;posStats()});
  clearTimeout(stT);stT=setTimeout(docStats,120);
}
function saved(){try{localStorage.setItem(KEY,src.value)}catch(e){}saveCurrentDocument();base='Enregistré dans ce navigateur';if(!msg.classList.contains('hl'))msg.textContent=base}
function paintHl(){hl.innerHTML=hlMd(src.value);hl.scrollTop=src.scrollTop}
function checkMono(){   /* le gras/italique de la couche colorée ne doit pas décaler le curseur : on vérifie que la police a la même largeur de glyphes */
  const t=document.createElement('span');
  t.style.cssText='position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;font:14px/1.6 ui-monospace,Consolas,Menlo,monospace';
  t.textContent='iiiiMMMMWWWW0123456789';document.body.append(t);
  const w=()=>t.getBoundingClientRect().width,w0=w();let bad=false;
  for(const [fw,fs] of [['bold','normal'],['normal','italic'],['bold','italic']]){t.style.fontWeight=fw;t.style.fontStyle=fs;if(Math.abs(w()-w0)>0.05)bad=true}
  t.remove();hl.classList.toggle('plain-metrics',bad);
}
function later(){paintHl();updateStatus();clearTimeout(tm);tm=setTimeout(saved,300)}
let H=[],hi=0,last='',ht,dirtyPre=false,mj=null,tt;
const isTyping=e=>!!(e&&e.inputType&&/^(insertText|insertCompositionText|deleteContent|deleteWord)/.test(e.inputType));
function localAssetKey(value){
  let path=String(value||'').split(/[?#]/,1)[0].replace(/\\/g,'/');
  try{path=decodeURIComponent(path)}catch(e){}
  const parts=[];for(const part of path.split('/')){if(!part||part==='.')continue;if(part==='..')parts.pop();else parts.push(part.toLowerCase())}
  return parts.join('/');
}
function applyLocalAssets(){
  if(!localAssetMap.size)return 0;
  let matched=0;
  pre.querySelectorAll('img').forEach(img=>{
    const raw=img.dataset.localAssetPath||img.getAttribute('src')||'';
    if(!raw||/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(raw))return;
    const key=localAssetKey(raw);if(!key)return;
    const hit=[...localAssetMap].find(([path])=>path===key||path.endsWith('/'+key));
    if(!hit)return;
    img.dataset.localAssetPath=raw;img.setAttribute('src',hit[1]);matched++;
  });
  return matched;
}
function localAssetUrl(value){
  const raw=String(value||'');if(!raw||/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(raw))return raw;
  const key=localAssetKey(raw),hit=[...localAssetMap].find(([path])=>path===key||path.endsWith('/'+key));
  return hit?hit[1]:raw;
}
function render(){pre.innerHTML=md2html(src.value);dirtyPre=false;pre.querySelectorAll('img').forEach(img=>img.addEventListener('load',()=>requestAnimationFrame(()=>sync(lastSync,lastSync===src?right:src)),{once:true}));applyLocalAssets();typeset();renderDiagrams(pre)}
function typeset(){
  if(!pre.querySelector('.math'))return;
  clearTimeout(tt);tt=setTimeout(()=>{
    if(!mj)mj=new Promise(r=>{
      window.MathJax={startup:{typeset:false},svg:{fontCache:'none'}};
      const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-svg.js';
      sc.onload=()=>MathJax.startup.promise.then(()=>r(MathJax),()=>r(null));sc.onerror=()=>r(null);document.head.append(sc)});
    mj.then(M=>{if(!M)return;pre.querySelectorAll('.math:not([data-done])').forEach(el=>{
      try{el.replaceChildren(M.tex2svg(el.dataset.tex,{display:el.classList.contains('block')}));el.dataset.done='1';document.dispatchEvent(new Event('miroitier-layout'))}catch(e){}})});
  },120);
}
function preOff(){const s=getSelection();if(!s.rangeCount||!pre.contains(s.anchorNode))return 0;const r=document.createRange();r.selectNodeContents(pre);r.setEnd(s.anchorNode,s.anchorOffset);return r.toString().length}
function setPreOff(o){
  const w=document.createTreeWalker(pre,NodeFilter.SHOW_TEXT),r=document.createRange(),s=getSelection();let n,c=0;
  while(n=w.nextNode()){if(c+n.length>=o){r.setStart(n,o-c);r.collapse(true);s.removeAllRanges();s.addRange(r);return}c+=n.length}
  r.selectNodeContents(pre);r.collapse(false);s.removeAllRanges();s.addRange(r);
}
const caret=()=>({a:src.selectionStart,b:src.selectionEnd,o:preOff()});
function push(md){if(H[hi]&&H[hi].md==md)return;H.length=hi+1;H.push({md,c:caret()});hi=H.length-1;if(H.length>500){H.shift();hi--}}
function track(md,typing){
  if(typing){last=md;clearTimeout(ht);ht=setTimeout(()=>push(last),600)}
  else{clearTimeout(ht);push(last);push(md);last=md}
}
function go(d){
  clearTimeout(ht);push(last);
  const n=hi+d;if(n<0||n>=H.length)return;
  const pane=active;hi=n;const h=H[hi];last=h.md;src.value=h.md;render();later();
  if(pane=='pre'){pre.focus();setPreOff(h.c.o)}else{src.focus();src.setSelectionRange(h.c.a,h.c.b)}
}
document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||!dlg.hidden)return;
  if(e.target!==src&&e.target!==pre&&!pre.contains(e.target))return;
  const k=e.key.toLowerCase();
  if(k=='z'&&!e.shiftKey){e.preventDefault();go(-1)}else if(k=='y'||(k=='z'&&e.shiftKey)){e.preventDefault();go(1)}
},true);
[src,pre].forEach(el=>el.addEventListener('beforeinput',e=>{
  if(e.inputType=='historyUndo'){e.preventDefault();go(-1)}else if(e.inputType=='historyRedo'){e.preventDefault();go(1)}}));
try{document.execCommand('defaultParagraphSeparator',false,'p')}catch(e){}
src.addEventListener('input',e=>{render();later();track(src.value,isTyping(e))});
pre.addEventListener('input',e=>{src.value=pre2md();dirtyPre=true;later();track(src.value,isTyping(e))});
pre.addEventListener('change',e=>{if(e.target.type=='checkbox'){e.target.toggleAttribute('checked',e.target.checked);pre.dispatchEvent(new Event('input'))}});
pre.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,(e.clipboardData||window.clipboardData).getData('text/plain'))});
pre.addEventListener('click',e=>{
  const f=e.target.closest('sup.fnref');
  if(f){const li=[...pre.querySelectorAll('.footnotes li')].find(x=>x.dataset.fn==f.dataset.fn);if(li)li.scrollIntoView({block:'center'});return}
  const a=e.target.closest('a');if(a&&(e.ctrlKey||e.metaKey))window.open(a.href,'_blank','noopener')});
function load(t,keep){src.value=t;render();paintHl();if(keep)track(t,false);else{H=[{md:t,c:caret()}];hi=0;last=t}saved()}
let initialTabs;try{initialTabs=JSON.parse(localStorage.getItem(TABS_KEY)||'null')}catch(e){}
if(initialTabs&&Array.isArray(initialTabs.documents)&&initialTabs.documents.length){documents=initialTabs.documents.filter(x=>x&&x.id&&typeof x.content==='string'&&typeof x.name==='string').map(x=>({...x,savedContent:typeof x.savedContent==='string'?x.savedContent:x.content}));currentDocument=documents.some(x=>x.id===initialTabs.current)?initialTabs.current:documents[0]?.id}
if(!documents.length){let init;try{init=localStorage.getItem(KEY)}catch(e){}const content=init!=null?init:DEMO;documents=[{id:'doc-'+Date.now(),name:'Sans titre.md',content,savedContent:content}];currentDocument=documents[0].id}
const firstDocument=documents.find(x=>x.id===currentDocument);load(firstDocument?.content||'',false);updateFileStatus();

/* Défilement synchronisé avec des repères d’images : les images hautes correspondent à leur ligne source. */
let syncing=null,lastSync=src;
function scrollAnchors(){
  const source=src.value,markers=[],re=/(?:!\[[^\]]*\]\([^\n)]*\)|<img\b[^>]*>|```mermaid\b[\s\S]*?```|\$\$[\s\S]*?\$\$)/gi;let m;
  const yAt=offset=>{const walker=document.createTreeWalker(hl,NodeFilter.SHOW_TEXT);let node,seen=0;while(node=walker.nextNode()){if(seen+node.length>offset){const range=document.createRange(),at=offset-seen;range.setStart(node,at);range.setEnd(node,Math.min(node.length,at+1));return Math.max(0,range.getBoundingClientRect().top-hl.getBoundingClientRect().top+hl.scrollTop)}seen+=node.length}return Math.max(0,hl.scrollHeight-hl.clientHeight)};
  while((m=re.exec(source))){const kind=m[0].startsWith('```mermaid')?'mermaid':m[0].startsWith('$$')?'math':'image';markers.push({kind,start:yAt(m.index),end:yAt(Math.max(m.index,m.index+m[0].length-1))})}
  /* Apparier par type : le SVG d’un Mermaid reste dans son wrapper et n’est pas une image Markdown. */
  const targets=[...pre.querySelectorAll('.mermaid-block,.math.block,img')].filter(el=>el.matches('.mermaid-block,.math.block')||!el.closest('.mermaid-block')).map(el=>({kind:el.matches('.mermaid-block')?'mermaid':el.matches('.math.block')?'math':'image',start:Math.max(0,el.getBoundingClientRect().top-pre.getBoundingClientRect().top),end:Math.max(0,el.getBoundingClientRect().bottom-pre.getBoundingClientRect().top)}));
  const used={mermaid:0,math:0,image:0},available={mermaid:targets.filter(x=>x.kind==='mermaid'),math:targets.filter(x=>x.kind==='math'),image:targets.filter(x=>x.kind==='image')};
  const pairs=[[0,0]];for(const marker of markers){const target=available[marker.kind][used[marker.kind]++];if(target){marker.target=target;pairs.push([marker.start,target.start],[marker.end,target.end])}}
  pairs.push([Math.max(0,src.scrollHeight),Math.max(0,pre.scrollHeight)]);
  return {pairs:pairs.sort((a,b)=>a[0]-b[0]),markers};
}
function mapScroll(value,pairs,reverse=false){const ax=p=>p[reverse?1:0],by=p=>p[reverse?0:1];let i=1;while(i<pairs.length&&value>ax(pairs[i]))i++;const a=pairs[Math.max(0,i-1)],b=pairs[Math.min(i,pairs.length-1)],d=ax(b)-ax(a);return d?by(a)+(value-ax(a))*(by(b)-by(a))/d:by(a)}
function sync(a,b){
  if(syncing===a)return;
  lastSync=a;syncing=b;const anchors=scrollAnchors().pairs,center=a.scrollTop+a.clientHeight/2,target=mapScroll(center,anchors,a===right)-b.clientHeight/2;
  b.scrollTop=Math.max(0,Math.min(b.scrollHeight-b.clientHeight,target));
}
/* Les scrolls programmatiques peuvent arriver après un chargement d’image. Ne les renvoyer en boucle ; une action utilisateur sur le volet cible reprend la main. */
[src,right].forEach(el=>{const resume=()=>{if(syncing===el)syncing=null};el.addEventListener('wheel',resume,{passive:true});el.addEventListener('pointerdown',resume);el.addEventListener('keydown',resume)});
src.addEventListener('scroll',()=>{hl.scrollTop=src.scrollTop;hl.scrollLeft=src.scrollLeft});
document.addEventListener('miroitier-layout',()=>{const from=lastSync;sync(from,from===src?right:src)});
src.addEventListener('scroll',()=>sync(src,right));
right.addEventListener('scroll',()=>sync(right,src));

/* Icônes et boutons */
const S=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
const T=(x,y,sz,t,ex='')=>'<text x="'+x+'" y="'+y+'" font-size="'+sz+'" font-weight="700" fill="currentColor" stroke="none" '+ex+'>'+t+'</text>';
const IC={
 h1:S(T(1,17,15,'H')+T(15,20,11,'1')),h2:S(T(1,17,15,'H')+T(15,20,11,'2')),h3:S(T(1,17,15,'H')+T(15,20,11,'3')),h4:S(T(1,17,15,'H')+T(15,20,11,'4')),
 undo:S('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),redo:S('<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
 ul:S('<circle cx="4" cy="6" r="1.2"/><circle cx="4" cy="12" r="1.2"/><circle cx="4" cy="18" r="1.2"/><path d="M9 6h12M9 12h12M9 18h12"/>'),
 ol:S(T(1,8,8,'1')+T(1,14,8,'2')+T(1,20,8,'3')+'<path d="M9 6h12M9 12h12M9 18h12"/>'),
 task:S('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 12l3 3 5-6"/>'),
 q:S(T(3,22,30,'“','font-family="Georgia,serif"')),
 c:S('<path d="M9 7l-5 5 5 5M15 7l5 5-5 5M13 5l-2 14"/>'),
 pre:S('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 10l-2 2 2 2M16 10l2 2-2 2"/>'),
 a:S('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
 img:S('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'),
 imgHtml:S(T(1,7,7,'HTML','textLength="22" lengthAdjust="spacingAndGlyphs"')+'<rect x="3" y="10" width="18" height="12" rx="2"/><circle cx="9" cy="14" r="1"/><path d="M21 20l-5-5-7 7"/>'),
 tbl:S('<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>'),
 hr:S('<path d="M3 12h18"/>'),
  info:S('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01" stroke-width="3"/>'),
  swap:S('<path d="M7 7h13M16 3l4 4-4 4M17 17H4M8 13l-4 4 4 4"/>'),
 word:S(T(1,7.5,8,'HTML','textLength="22" lengthAdjust="spacingAndGlyphs"')+'<path d="M16 12v-1a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/><rect x="9" y="10" width="12" height="13" rx="2"/><path d="M12 15h6m-6 4h6"/>'),
 docs:S('<rect x="2.5" y="7" width="10" height="13" rx="1" fill="var(--pane)"/><path d="M5 11h5"/> <rect x="6.5" y="4" width="10" height="13" rx="1" fill="var(--pane)"/><path d="M9 8h5"/> <rect x="11" y="7" width="10.5" height="14" rx="1" fill="var(--pane)"/><path d="M13.5 11h5.5"/>'),
 newDoc:S('<path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M12 12v6m-3-3h6"/>'),
 demo:S('<circle cx="12" cy="10" r="6.5"/><path d="M12 3.5v13M5.5 10h13M7.4 5.4l9.2 9.2m0-9.2-9.2 9.2M12 16.5 7.5 21m4.5-4.5 4.5 4.5M6.5 21h11"/><rect x="11" y="1.5" width="2" height="2" rx=".4"/><rect x="2.8" y="9" width="2" height="2" rx=".4"/><rect x="19.2" y="9" width="2" height="2" rx=".4"/><rect x="11" y="16.5" width="2" height="2" rx=".4"/>'),
 open:S('<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>'),
 save:S('<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8 3v5h8V3"/><path d="M7 21v-8h10v8"/>'),
 copy:S('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'),
 system:S('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>'),
 light:S('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'),
 dark:S('<path d="M20.5 15.5A9 9 0 0 1 8.5 3.5a9.3 9.3 0 1 0 12 12Z"/>')
};
IC.view=S('<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M12 4v16"/><path d="M5.5 12s2.3-4 6.5-4 6.5 4 6.5 4-2.3 4-6.5 4-6.5-4-6.5-4Z"/><circle cx="12" cy="12" r="1.7"/>');
const BTN=[['undo','Annuler (Ctrl+Z)',IC.undo],['redo','Refaire (Ctrl+Y)',IC.redo],'|',['b','Gras (Ctrl+B)','<b>B</b>'],['i','Italique (Ctrl+I)','<i style="font-family:Georgia,serif">I</i>'],['s','Barré','<s>S</s>'],['c','Code en ligne',IC.c],'|',
 ['h1','Titre 1',IC.h1],['h2','Titre 2',IC.h2],['h3','Titre 3',IC.h3],['h4','Titre 4',IC.h4],'|',['ul','Liste à puces',IC.ul],['ol','Liste numérotée',IC.ol],['task','Case à cocher',IC.task],'|',
 ['q','Citation',IC.q],['pre','Bloc de code',IC.pre],'|',['a','Lien (Ctrl+K)',IC.a],['img','Image',IC.img],['imgHtml','Image HTML (dimensions et style)',IC.imgHtml],['tbl','Tableau',IC.tbl],['hr','Ligne horizontale',IC.hr]];
const add=(box,b,k)=>b=='|'?box.insertAdjacentHTML('beforeend','<i class="sep"></i>'):box.insertAdjacentHTML('beforeend','<button '+k+'="'+b[0]+'" title="'+b[1]+'" aria-label="'+b[1]+'">'+b[2]+'</button>');
BTN.forEach(b=>add($('tb'),b,'data-a'));
[['info','À propos de Miroitier : licence, CGU, composants tiers',IC.info],['theme','Changer le thème',IC.system],['pane-view','Affichage : deux panneaux · cliquer pour afficher la source Markdown seule',IC.view],['swap','Permuter les volets (source / rendu)',IC.swap],['open','Ouvrir un fichier Markdown',IC.open],['docs','Documents ouverts',IC.docs],['save','Enregistrer en .md',IC.save],['copy','Copier le Markdown',IC.copy],['word','Copier le rendu pour Word (titres compris)',IC.word]].forEach(b=>add($('fb'),b,'id'));
const paneViewButton=$('pane-view'),PANE_VIEWS=['both','source','preview'],PANE_VIEW_LABELS={both:'deux panneaux',source:'source Markdown seule',preview:'aperçu mis en forme seul'};
let paneViewIndex=0;
function updatePaneView(){
  const view=PANE_VIEWS[paneViewIndex],next=PANE_VIEW_LABELS[PANE_VIEWS[(paneViewIndex+1)%PANE_VIEWS.length]];
  editorMain.dataset.view=view;
  const label='Affichage : '+PANE_VIEW_LABELS[view]+' · cliquer pour afficher '+next;
  paneViewButton.title=label;paneViewButton.setAttribute('aria-label',label);
}
paneViewButton.onclick=()=>{paneViewIndex=(paneViewIndex+1)%PANE_VIEWS.length;updatePaneView()};
updatePaneView();
const themeLabel={system:'Système',light:'Clair',dark:'Sombre'};
const nextTheme=()=>THEMES[(THEMES.indexOf(theme)+1)%THEMES.length];
function showTheme(){
  applyTheme();
  const button=$('theme');
  button.innerHTML=IC[theme];
  button.title='Thème : '+themeLabel[theme]+' · Passer à '+themeLabel[nextTheme()];
  button.setAttribute('aria-label',button.title);
  renderDiagrams(pre);
}
$('theme').onclick=()=>{
  theme=nextTheme();
  try{localStorage.setItem(THEME_KEY,theme)}catch(e){}
  showTheme();
};
SYSTEM_DARK.addEventListener('change',()=>{if(theme==='system')showTheme()});
showTheme();
const GR='<rect x="3" y="5" width="18" height="14" rx="1" opacity=".55"/><path d="M3 12h18M12 5v14" opacity=".55"/>';
const TI=h=>S(GR+'<path stroke-width="3.5" d="'+h+'"/>');
const LB=t=>'<span style="margin-left:6px;font-size:13px">'+t+'</span>';
[['ra','Insérer une ligne au-dessus',TI('M3 5h18')+LB('Ligne au-dessus')],['rb','Insérer une ligne en dessous',TI('M3 19h18')+LB('Ligne en dessous')],
 ['ca','Insérer une colonne à gauche',TI('M3 5v14')+LB('Colonne à gauche')],['cb','Insérer une colonne à droite',TI('M21 5v14')+LB('Colonne à droite')],
 ['dr','Supprimer la ligne',TI('M3 12h18')+LB('Supprimer la ligne')],['dc','Supprimer la colonne',TI('M12 5v14')+LB('Supprimer la colonne')],
 ['dt','Supprimer le tableau',S(GR+'<path d="M7 8l10 8M17 8L7 16"/>')+LB('Supprimer le tableau')]].forEach(b=>add($('tbar'),b,'data-t'));
document.querySelectorAll('button').forEach(b=>b.addEventListener('mousedown',e=>e.preventDefault()));

/* Boîte de dialogue (remplace prompt(), non supporté) */
const dlg=$('dlg');
function ask(title,l1,v1,l2,v2,rm){
  return new Promise(res=>{
    $('dh').textContent=title;$('l1').textContent=l1;$('l2').textContent=l2;$('d1').value=v1||'';$('d2').value=v2||'';
    $('drm').hidden=!rm;
    const done=v=>{dlg.hidden=true;document.removeEventListener('keydown',kd,true);res(v)};
    const ok=()=>done({t:$('d1').value,u:$('d2').value.trim()});
    const kd=e=>{
      if(e.key=='Escape'){e.preventDefault();done(null)}
      else if(e.key=='Enter'&&e.target.tagName=='INPUT'){e.preventDefault();ok()}
    };
    $('dok').onclick=ok;$('dcancel').onclick=()=>done(null);$('drm').onclick=()=>done({rm:1});
    dlg.onmousedown=e=>{if(e.target===dlg)done(null)};
    document.addEventListener('keydown',kd,true);
    dlg.hidden=false;$('d2').focus();$('d2').select();
  });
}

/* Actions sur le volet actif */
let active='src';
src.addEventListener('focus',()=>{active='src';if(dirtyPre)render()});
pre.addEventListener('focus',()=>active='pre');
const up=t=>{let n=getSelection().anchorNode;while(n&&n!==pre){if(n.nodeName==t)return n;n=n.parentNode}return null};
const cellOf=()=>up('TD')||up('TH');
const wrapMd={b:['**','**'],i:['*','*'],s:['~~','~~'],c:['`','`']};
const prefix={h1:'# ',h2:'## ',h3:'### ',h4:'#### ',ul:'- ',ol:'1. ',q:'> ',task:'- [ ] '};
const SKEL='\n\n| Colonne 1 | Colonne 2 | Colonne 3 |\n| --- | --- | --- |\n|  |  |  |\n|  |  |  |\n\n';
async function actSrc(a){
  const v=src.value,s=src.selectionStart,e=src.selectionEnd,sel=v.slice(s,e);let r;
  if(wrapMd[a]){const next=toggleMarkdownWrap(v,s,e,wrapMd[a][0]);src.value=next.value;src.setSelectionRange(next.start,next.end);src.dispatchEvent(new Event('input'));return}
  else if(a=='a'||a=='img'){
    const q=a=='a'?await ask('Insérer un lien','Texte à afficher',sel,'Adresse (URL)','https://'):await ask('Insérer une image','Texte alternatif',sel,'Adresse de l\'image','https://');
    src.focus();if(!q||q.rm||!q.u)return;r=(a=='img'?'!':'')+'['+(q.t||q.u)+']('+q.u+')'}
  else if(a=='pre')r='```\n'+(sel||'code')+'\n```';
  else if(a=='tbl')r=SKEL;
  else if(a=='hr')r='\n\n---\n\n';
  else{const ls=v.lastIndexOf('\n',s-1)+1;src.setRangeText(prefix[a],ls,ls,'end');src.dispatchEvent(new Event('input'));return}
  src.setRangeText(r,s,e,'select');src.dispatchEvent(new Event('input'));
}
async function linkPre(img){
  const sel=getSelection(),r=sel.rangeCount?sel.getRangeAt(0).cloneRange():null,an=img?null:up('A');
  const q=img?await ask('Insérer une image','Texte alternatif',String(sel),'Adresse de l\'image','https://')
    :await ask(an?'Modifier le lien':'Insérer un lien','Texte à afficher',an?an.textContent:String(sel),'Adresse (URL)',an?an.getAttribute('href'):'https://',!!an);
  pre.focus();sel.removeAllRanges();if(r)sel.addRange(r);
  if(!q)return;
  if(q.rm){const g=document.createRange();g.selectNodeContents(an);sel.removeAllRanges();sel.addRange(g);document.execCommand('unlink')}
  else if(!q.u)return;
  else if(an){an.setAttribute('href',safe(q.u));if(q.t&&q.t!=an.textContent)an.textContent=q.t;pre.dispatchEvent(new Event('input'))}
  else document.execCommand('insertHTML',false,img?'<img alt="'+esc(q.t).replace(/"/g,'&quot;')+'" src="'+attr(q.u)+'">':'<a href="'+attr(q.u)+'">'+esc(q.t||q.u)+'</a>');
}
function actPre(a){
  if(!allowed(a))return;
  const x=(c,v)=>document.execCommand(c,false,v),blk=t=>x('formatBlock','<'+(up(t.toUpperCase())?'p':t)+'>');
  const sel=String(getSelection());
  ({b:()=>x('bold'),i:()=>x('italic'),s:()=>x('strikeThrough'),
    c:()=>{const k=up('CODE');if(k){k.replaceWith(...k.childNodes);pre.dispatchEvent(new Event('input'))}else x('insertHTML','<code>'+esc(sel||'code')+'</code>')},
    h1:()=>blk('h1'),h2:()=>blk('h2'),h3:()=>blk('h3'),h4:()=>blk('h4'),q:()=>blk('blockquote'),pre:()=>blk('pre'),
    ul:()=>x('insertUnorderedList'),ol:()=>x('insertOrderedList'),
    task:()=>{let li=up('LI');if(!li){x('insertUnorderedList');li=up('LI')}if(li){const c=li.querySelector(':scope>input[type=checkbox]');if(c)c.remove();else li.prepend(Object.assign(document.createElement('input'),{type:'checkbox'}),' ');pre.dispatchEvent(new Event('input'))}},
    a:()=>linkPre(),img:()=>linkPre(1),hr:()=>x('insertHorizontalRule'),
    tbl:()=>x('insertHTML','<table><thead><tr><th>Colonne 1</th><th>Colonne 2</th><th>Colonne 3</th></tr></thead><tbody>'+('<tr>'+'<td><br></td>'.repeat(3)+'</tr>').repeat(2)+'</tbody></table><p><br></p>')})[a]();
}
document.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',()=>{
  const k=b.dataset.a;if(k=='undo'||k=='redo')return go(k=='undo'?-1:1);
  if(k==='imgHtml')return editHtmlImage(active);
  if(active=='pre'){pre.focus();actPre(k)}else{src.focus();actSrc(k)}}));
src.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey))return;
  const k={b:'b',i:'i',k:'a'}[e.key.toLowerCase()];if(k){e.preventDefault();actSrc(k)}});
pre.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'){e.preventDefault();linkPre()}});

/* Contexte du curseur dans le rendu : on n'active que les commandes que le Markdown sait représenter */
const OFF={
  code:new Set(['b','i','s','c','a','img','imgHtml','h1','h2','h3','h4','ul','ol','task','q','tbl','hr']),
  cell:new Set(['h1','h2','h3','h4','ul','ol','task','q','pre','tbl','hr']),
  flat:new Set(['h1','h2','h3','h4','ul','ol','task','q','pre','tbl','hr']),
  heading:new Set(['ul','ol','task','q','pre','tbl','hr']),
  item:new Set(['h1','h2','h3','h4','q','pre','tbl','hr'])};
function ctxOf(){
  const n=getSelection().anchorNode;if(!n||!pre.contains(n))return null;
  const e=n.nodeType==3?n.parentElement:n;
  if(e.closest('.rawhtml,.math,.mermaid-block'))return 'flat';
  if(up('PRE'))return 'code';
  if(cellOf())return 'cell';
  if(up('DT')||up('DD')||e.closest('.footnotes'))return 'flat';
  if(/^H[1-6]$/.test((e.closest('h1,h2,h3,h4,h5,h6')||{}).nodeName||''))return 'heading';
  if(up('LI'))return 'item';
  return null;
}
const allowed=a=>{const c=ctxOf();return !(c&&OFF[c].has(a))};
function syncToolbar(){
  const on=document.activeElement===pre;
  document.querySelectorAll('[data-a]').forEach(b=>{b.disabled=on&&!allowed(b.dataset.a)});
}

/* Édition de tableaux */
function put(c){const r=document.createRange();r.selectNodeContents(c);r.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(r)}
const mk=(tag,al)=>{const c=document.createElement(tag);c.innerHTML='<br>';if(al)c.style.textAlign=al;return c};
function tbl(a,first){
  const c=cellOf();if(!c)return;
  const tr=c.parentNode,t=c.closest('table'),i=c.cellIndex,rows=[...t.rows];let f=c;
  if(a=='ra'||a=='rb'){
    const n=document.createElement('tr');[...tr.cells].forEach(x=>n.append(mk('TD',x.style.textAlign)));
    const head=tr.parentNode.nodeName=='THEAD';
    if(head){let b=t.tBodies[0];if(!b){b=document.createElement('tbody');t.append(b)}b.prepend(n)}
    else a=='ra'?tr.before(n):tr.after(n);
    f=n.cells[first?0:i];
  }else if(a=='ca'||a=='cb'){
    rows.forEach(r=>{const x=r.cells[i];if(!x)return;const n=mk(x.nodeName,x.style.textAlign);a=='ca'?x.before(n):x.after(n)});
    f=tr.cells[a=='ca'?i:i+1];
  }else if(a=='dr'){
    const k=rows.indexOf(tr);if(rows.length<=2)return tbl('dt');if(k==0)return;
    f=(rows[k+1]||rows[k-1]).cells[i];tr.remove();
  }else if(a=='dc'){
    if(tr.cells.length<=1)return tbl('dt');
    rows.forEach(r=>r.cells[i]&&r.cells[i].remove());f=tr.cells[Math.min(i,tr.cells.length-1)];
  }else if(a=='dt'){const p=document.createElement('p');p.innerHTML='<br>';t.replaceWith(p);f=p}
  if(f)put(f);
  pre.dispatchEvent(new Event('input'));
}
document.querySelectorAll('[data-t]').forEach(b=>b.addEventListener('click',()=>{pre.focus();tbl(b.dataset.t)}));
pre.addEventListener('keydown',e=>{
  if(e.key!='Tab')return;
  const c=cellOf();
  if(c){
    e.preventDefault();
    const all=[...c.closest('table').querySelectorAll('th,td')],k=all.indexOf(c)+(e.shiftKey?-1:1);
    if(k<0)return;if(k>=all.length)tbl('rb',1);else put(all[k]);
  }else if(up('LI')){e.preventDefault();document.execCommand(e.shiftKey?'outdent':'indent')}
});
/* Flèches haut/bas : cellule du dessus / du dessous (seulement quand le curseur est sur la première/dernière ligne de la cellule) */
pre.addEventListener('keydown',e=>{
  if((e.key!='ArrowDown'&&e.key!='ArrowUp')||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return;
  const c=cellOf(),sel=getSelection();
  if(!c||!sel.rangeCount||!sel.isCollapsed)return;
  const down=e.key=='ArrowDown',cs=getComputedStyle(c),lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.5;
  const cr=c.getBoundingClientRect(),rg=sel.getRangeAt(0),rc=rg.getClientRects()[0]||cr;
  const edge=down?cr.bottom-parseFloat(cs.paddingBottom)-rc.bottom:rc.top-(cr.top+parseFloat(cs.paddingTop));
  if(edge>lh*0.6)return;
  const rows=[...c.closest('table').rows],k=rows.indexOf(c.parentNode)+(down?1:-1);
  if(k<0||k>=rows.length)return;
  e.preventDefault();put(rows[k].cells[Math.min(c.cellIndex,rows[k].cells.length-1)]);
});
/* Entrée dans une tâche : la nouvelle ligne reçoit sa propre case à cocher ; Entrée dans une tâche vide la retire */
pre.addEventListener('keydown',e=>{
  if(e.key!='Enter'||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return;
  const li=up('LI');if(!li)return;
  const cb=li.querySelector(':scope>input[type=checkbox]');if(!cb)return;
  if(!li.textContent.trim()){cb.remove();return}
  e.preventDefault();document.execCommand('insertParagraph');
  const n=up('LI');
  if(n&&!n.querySelector(':scope>input[type=checkbox]'))n.prepend(Object.assign(document.createElement('input'),{type:'checkbox'}),' ');
  pre.dispatchEvent(new Event('input'));
});

/* Copier vers Word : rendre autonomes les images locales et rasteriser les SVG Mermaid pour les éditeurs bureautiques. */
async function clipboardImageHtml(html){
  const box=document.createElement('div');box.innerHTML=html;
  const dataUrl=blob=>new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>resolve('');r.readAsDataURL(blob)});
  const rasterSvg=async src=>{
    const image=new Image();image.src=src;try{await image.decode()}catch(e){return ''}
    /* Mermaid-SVG enthält oft eine kleine Vorschaugröße. Für Word mehr Pixel, aber dieselbe logische Größe liefern. */
    const scale=5,width=image.naturalWidth,height=image.naturalHeight,canvas=document.createElement('canvas');canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);
    const ctx=canvas.getContext('2d');if(!ctx)return '';ctx.scale(scale,scale);ctx.drawImage(image,0,0,width,height);try{return canvas.toDataURL('image/png')}catch(e){return ''}
  };
  for(const image of box.querySelectorAll('img')){
    const src=image.getAttribute('src')||'';
    if(src.startsWith('blob:')){try{const blob=await fetch(src).then(r=>r.ok?r.blob():null);if(blob){const embedded=await dataUrl(blob);if(embedded)image.src=embedded}}catch(e){}}
    else if(/^data:image\/svg\+xml(?:;|,)/i.test(src)){const png=await rasterSvg(src);if(png){const width=image.width||image.naturalWidth,height=image.height||image.naturalHeight,displayScale=image.hasAttribute('data-math-export')?1:Math.min(680/width,540/height);image.src=png;image.width=Math.round(width*Math.max(1,displayScale));image.height=Math.round(height*Math.max(1,displayScale))}}
  }
  return box.innerHTML;
}
/* Copier vers Word : HTML propre (h1..h6 conservés, sans style en ligne) + Markdown en texte brut */
function copyRich(html,text){
  const ae=document.activeElement,ss=src.selectionStart,se=src.selectionEnd,sd=src.selectionDirection;   /* le curseur du volet actif doit survivre à la copie */
  const sp=document.createElement('span');sp.textContent='\u00a0';sp.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(sp);
  const s=getSelection(),old=s.rangeCount?s.getRangeAt(0).cloneRange():null,r=document.createRange();
  r.selectNodeContents(sp);s.removeAllRanges();s.addRange(r);
  const h=e=>{e.clipboardData.setData('text/html',html);e.clipboardData.setData('text/plain',text);e.preventDefault()};
  document.addEventListener('copy',h,{once:true});
  let ok=false;try{ok=document.execCommand('copy')}catch(e){}
  document.removeEventListener('copy',h);sp.remove();s.removeAllRanges();
  if(ae&&ae.focus)ae.focus({preventScroll:true});
  if(ae===src)src.setSelectionRange(ss,se,sd);else if(old)s.addRange(old);
  return ok;
}
pre.addEventListener('copy',e=>{
  const s=getSelection();if(!s.rangeCount||s.isCollapsed)return;
  const box=document.createElement('div');box.append(s.getRangeAt(0).cloneContents());
  e.clipboardData.setData('text/html',wordHtml(box));e.clipboardData.setData('text/plain',html2md(box));e.preventDefault();
});
$('word').onclick=async()=>{
  const selection=getSelection(),range=selection.rangeCount&&!selection.isCollapsed?selection.getRangeAt(0):null,selected=range&&pre.contains(range.startContainer)&&pre.contains(range.endContainer),root=selected?(()=>{const box=document.createElement('div');box.append(range.cloneContents());return box})():pre;
  const exportRoot=root.cloneNode(true),visibleMath=[...pre.querySelectorAll('.math')];
  exportRoot.querySelectorAll('.math').forEach((math,index)=>{const svg=math.querySelector('mjx-container svg');if(!svg)return;const markup=new XMLSerializer().serializeToString(svg),image=document.createElement('img'),tex=math.dataset.tex,source=visibleMath.find((node,i)=>i>=index&&node.dataset.tex===tex)||visibleMath.find(node=>node.dataset.tex===tex),rect=source?.getBoundingClientRect();image.dataset.mathExport='1';image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup);image.width=Math.max(1,Math.round(rect?.width||24));image.height=Math.max(1,Math.round(rect?.height||24));math.replaceWith(image)});
  const text=selected?html2md(root):src.value,html=wordHtml(exportRoot),needsImages=[...exportRoot.querySelectorAll('img')].some(i=>{const s=i.getAttribute('src')||'';return s.startsWith('blob:')||/^data:image\/(?:svg\+xml|svg)(?:;|,)/i.test(s)});let ok=needsImages?false:copyRich(html,text),richHtml=html,prepared=null;
  if(!ok&&navigator.clipboard&&window.ClipboardItem){
    try{const rich=needsImages?(prepared=clipboardImageHtml(html)).then(x=>new Blob([x],{type:'text/html'})):new Blob([html],{type:'text/html'}),item=new ClipboardItem({'text/html':rich,'text/plain':new Blob([text],{type:'text/plain'})});await navigator.clipboard.write([item]);ok=true}catch(e){if(prepared)try{richHtml=await prepared}catch(x){}}
  }
  if(!ok&&needsImages&&richHtml===html)try{richHtml=await clipboardImageHtml(html)}catch(e){}
  if(!ok)ok=copyRich(richHtml,text);
  if(ok){flash($('word'));say('Copié : collez dans Word avec Ctrl + V ou Coller / Collage spécial / Format HTML')}
  else{flash($('word'),false);say('Copie impossible ici : sélectionnez une partie du rendu puis Ctrl + C')}
};

document.addEventListener('selectionchange',()=>{$('tbar').hidden=!cellOf();syncToolbar()});
pre.addEventListener('blur',()=>setTimeout(syncToolbar,0));

/* Permuter les volets (source à droite / rendu à gauche), mémorisé */
const mainEl=document.querySelector('main');
const setSwap=on=>{mainEl.classList.toggle('swapped',on);try{localStorage.setItem('editeur-md-swap',on?'1':'0')}catch(e){}};
try{if(localStorage.getItem('editeur-md-swap')=='1')mainEl.classList.add('swapped')}catch(e){}
$('swap').onclick=()=>setSwap(!mainEl.classList.contains('swapped'));

/* Menu « À propos » : version, licence, CGU, composants tiers (liens exigés par les CGU, article 1) */
const about=$('about');
const closeAbout=()=>{about.hidden=true;$('info').focus({preventScroll:true})};
$('info').onclick=()=>{about.hidden=false;$('ab-close').focus()};
$('ab-close').onclick=closeAbout;
about.addEventListener('mousedown',e=>{if(e.target===about){e.preventDefault();closeAbout()}});   /* preventDefault : sinon le clic ferait perdre le focus rendu au bouton */
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&!about.hidden){e.preventDefault();closeAbout()}},true);

/* Fichiers */
$('open').onclick=()=>$('file').click();
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{saveCurrentDocument();const content=String(r.result),id='doc-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);documents.push({id,name:f.name,content,savedContent:content});currentDocument=id;load(content,false);persistDocuments();renderDocumentPanel();updateFileStatus();updateStatus();flash($('open'));say('Fichier ouvert : '+f.name)};r.readAsText(f);e.target.value=''};
$('assets').onchange=e=>{
  const files=[...e.target.files];if(!files.length)return;
  localAssetUrls.forEach(url=>URL.revokeObjectURL(url));localAssetMap=new Map();localAssetUrls=[];
  files.forEach(file=>{const key=localAssetKey(file.webkitRelativePath||file.name),url=URL.createObjectURL(file);if(key){localAssetMap.set(key,url);localAssetUrls.push(url)}else URL.revokeObjectURL(url)});
  const count=applyLocalAssets();say(count?'Dossier associé : '+count+' image'+(count===1?' locale affichée':'s locales affichées')+'.':'Dossier associé, mais aucune image du document ne correspond aux chemins trouvés.');e.target.value='';
};
$('save').onclick=async()=>{
  const filename=documents.find(d=>d.id===currentDocument)?.name||'document.md';
  let d=null;try{d=window.claude?await window.claude.use('downloads'):null}catch(e){}
  if(d){try{await d.save({filename,data:src.value});markCurrentDocumentSaved();flash($('save'));say('Fichier enregistré')}catch(e){if(!e||e.code!='declined'){flash($('save'),false);say('Enregistrement impossible ici')}}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([src.value],{type:'text/markdown'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);markCurrentDocumentSaved();flash($('save'));say('Téléchargement de '+filename+' lancé')};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(src.value)}catch(e){const s=src.selectionStart,t=src.selectionEnd;src.select();document.execCommand('copy');src.setSelectionRange(s,t)}flash($('copy'));say('Markdown copié dans le presse-papiers')};

/* Documents persistants dans le navigateur */
const docsPanel=$('docs-panel'),docsButton=$('docs');
function makeDocument(name,content){saveCurrentDocument();const id='doc-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);documents.push({id,name,content,savedContent:content});currentDocument=id;load(content,false);persistDocuments();renderDocumentPanel();updateFileStatus();updateStatus();docsPanel.hidden=true}
function renderDocumentPanel(){
  docsPanel.replaceChildren();
  const actions=document.createElement('div');actions.className='docs-actions';
  const actionButton=(icon,label,run)=>{const b=document.createElement('button');b.type='button';b.innerHTML=icon;b.title=label;b.setAttribute('aria-label',label);b.onclick=run;actions.append(b)};
  actionButton(IC.newDoc,'Nouveau document',()=>makeDocument('Sans titre.md',''));
  actionButton(IC.demo,'Ouvrir la démo : recette au chocolat',()=>makeDocument('Recette chocolat.md',DEMO));
  const assets=document.createElement('button');assets.type='button';assets.className='assets-button';assets.title='Associer le dossier des images locales';assets.setAttribute('aria-label','Dossier images');assets.innerHTML='<span class="assets-icons">'+IC.open+IC.img+'</span>';assets.onclick=()=>$('assets').click();actions.append(assets);
  docsPanel.append(actions);
  documents.forEach(doc=>{const row=document.createElement('div');row.className='doc-row'+(doc.id===currentDocument?' current':'');
    const select=document.createElement('button');select.type='button';select.className='doc-select';select.textContent=doc.name;select.title=doc.name;select.onclick=()=>{saveCurrentDocument();currentDocument=doc.id;load(doc.content,false);persistDocuments();updateFileStatus();docsPanel.hidden=true};
    const close=document.createElement('button');close.type='button';close.className='doc-close';close.textContent='×';close.title='Fermer '+doc.name;close.setAttribute('aria-label',close.title);close.onclick=()=>{const index=documents.indexOf(doc),wasCurrent=doc.id===currentDocument;if(wasCurrent)saveCurrentDocument();if(doc.content!==doc.savedContent&&!window.confirm('« '+doc.name+' » contient des modifications qui ne sont pas enregistrées dans un fichier. Le fermer quand même ?'))return;documents.splice(index,1);if(!documents.length)documents.push({id:'doc-'+Date.now(),name:'Sans titre.md',content:'',savedContent:''});if(wasCurrent){const next=documents[Math.max(0,index-1)];currentDocument=next.id;load(next.content,false)}persistDocuments();renderDocumentPanel();updateFileStatus()};row.append(select,close);docsPanel.append(row)
  });
}
docsButton.onclick=()=>{renderDocumentPanel();docsPanel.hidden=!docsPanel.hidden};
document.addEventListener('mousedown',e=>{if(!docsPanel.hidden&&!docsPanel.contains(e.target)&&e.target!==docsButton&&!docsButton.contains(e.target))docsPanel.hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!docsPanel.hidden){docsPanel.hidden=true;docsButton.focus()}});
renderDocumentPanel();

/* Séparateur redimensionnable */
const dv=$('div');
dv.addEventListener('pointerdown',e=>{dv.setPointerCapture(e.pointerId);dv.classList.add('on')});
dv.addEventListener('pointermove',e=>{if(!dv.classList.contains('on'))return;const r=dv.parentElement.getBoundingClientRect(),x=mainEl.classList.contains('swapped')?r.right-e.clientX:e.clientX-r.left;left.style.flexBasis=Math.min(85,Math.max(15,x/r.width*100))+'%'});
['pointerup','pointercancel'].forEach(t=>dv.addEventListener(t,()=>dv.classList.remove('on')));

/* Barre d'état : mise à jour à chaque déplacement du curseur ou changement de sélection */
['keyup','click','mouseup','focus','select','input'].forEach(t=>src.addEventListener(t,updateStatus));
pre.addEventListener('focus',updateStatus);
pre.addEventListener('blur',updateStatus);
document.addEventListener('selectionchange',updateStatus);
updateStatus();
checkMono();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(checkMono);
