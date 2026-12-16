/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Miroitier — Copyright (C) 2026 Adrien LANGLOIS — voir LICENSE.md */
/* ============ Colorisation syntaxique du Markdown brut ============
   Reproduit le langage « Markdown (preinstalled) » de Notepad++ (markdown._preinstalled.udl.xml et sa variante
   sombre _DM) : en-têtes orange gras, opérateurs | - + : < > en bleu-violet gras (lignes de tableau), nombres bleu clair,
   code vert, liens et adresses violets, **gras** / *italique* bleu marine, commentaires HTML gris italique.
   hlMd(texte) renvoie du HTML dont le TEXTE est exactement la source (+ un saut de ligne final) :
   la couche colorée est superposée au <textarea>, la moindre différence décalerait le curseur. */
const hlEsc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const NP_ALPHA='[\\p{L}\\p{N}]';
const NP_INLINE=new RegExp([
  '(`+)[\\s\\S]*?\\1',                                                              /* code en ligne              → vert */
  '<!--[\\s\\S]*?-->',                                                              /* commentaire HTML           → gris italique */
  '\\\\[<>\\\\`*_{}\\[\\]()#+\\-.!~|]',                                              /* échappements \* \| …       → opérateur */
  '!?\\[[^\\]]*\\]',                                                                /* [texte] ![alt] [^1] [ ]    → violet italique */
  '(?:\\(?(?:https?|ftps?):\\/\\/|\\(?mailto:|\\(?\\.\\.\\/|\\(\\/|(?<![^\\s])\\/)\\S*', /* adresses              → violet */
  '\\*\\*\\*(?!\\s).+?(?<!\\s)\\*\\*\\*|(?<!'+NP_ALPHA+')___(?!\\s).+?(?<!\\s)___(?!'+NP_ALPHA+')',   /* gras italique */
  '\\*\\*(?!\\s).+?(?<!\\s)\\*\\*|(?<!'+NP_ALPHA+')__(?!\\s).+?(?<!\\s)__(?!'+NP_ALPHA+')',           /* gras */
  '\\*(?![\\s*])[^*]+?(?<!\\s)\\*|(?<!'+NP_ALPHA+')_(?![\\s_])[^_]+?(?<!\\s)_(?!'+NP_ALPHA+')',       /* italique */
  '(?<![\\p{L}\\p{N}_])\\d+(?:[.,]\\d+)*\\.?(?![\\p{L}\\p{N}])',                      /* nombres, « 1. »            → bleu clair */
  '[<>|+:\\-]'                                                                      /* opérateurs                 → bleu-violet gras */
].join('|'),'gu');
function npClass(m){
  const c=m[0];
  if(c=='`')return 'np-code';
  if(m.startsWith('<!--'))return 'np-cmt';
  if(c=='\\')return 'np-op';
  if(c=='['||c=='!')return 'np-link';
  if(/^(\(?(https?|ftps?):\/\/|\(?mailto:|\(?\.\.\/|\(\/|\/)/.test(m))return 'np-url';
  if(m.length>1&&(c=='*'||c=='_')){return m.startsWith(c+c+c)?'np-bi':m.startsWith(c+c)?'np-b':'np-i'}
  if(c=='*'||c=='_')return 'np-i';
  if(c>='0'&&c<='9')return 'np-num';
  return 'np-op';
}
function hlInline(s){
  let out='',last=0;
  s.replace(NP_INLINE,(m,_,off)=>{out+=hlEsc(s.slice(last,off))+'<span class="'+npClass(m)+'">'+hlEsc(m)+'</span>';last=off+m.length;return m});
  return out+hlEsc(s.slice(last));
}
function hlMd(src){
  const L=src.split('\n'),out=[];let fence=null,math=false,cmt=false,m;
  const sp=(c,t)=>'<span class="'+c+'">'+hlEsc(t)+'</span>';
  for(const l of L){
    if(fence){out.push(sp('np-code',l));if(new RegExp('^\\s{0,3}'+fence[0]+'{'+fence.length+',}\\s*$').test(l))fence=null;continue}
    if(math){out.push(hlEsc(l));if(l.includes('$$'))math=false;continue}
    if(cmt){out.push(sp('np-cmt',l));if(l.includes('-->'))cmt=false;continue}
    if(m=l.match(/^\s{0,3}(`{3,}|~{3,})/)){fence=m[1];out.push(sp('np-code',l));continue}
    if(/^\s{0,3}\$\$/.test(l)){out.push(hlEsc(l));if(l.indexOf('$$',l.indexOf('$$')+2)<0)math=true;continue}
    if(/^\s{0,3}#{1,6}(\s|$)/.test(l)){out.push(sp('np-head',l));continue}                 /* en-têtes : toute la ligne */
    if(/^\s{0,3}([*_])(\s*\1){2,}\s*$/.test(l)){out.push(sp('np-hr',l));continue}          /* *** ___ */
    if(/^\s{0,3}(-{4,}|={2,})\s*$/.test(l)){out.push(sp('np-setext',l));continue}          /* ---- ==== */
    if(m=l.match(/^(\s*)(\*)(\s.*)$/)){out.push(hlEsc(m[1])+sp('np-i',m[2])+hlInline(m[3]));continue}   /* puce « * » */
    const o=l.indexOf('<!--');
    if(o>=0&&l.indexOf('-->',o+4)<0){out.push(hlInline(l.slice(0,o))+sp('np-cmt',l.slice(o)));cmt=true;continue}   /* commentaire multiligne */
    out.push(hlInline(l));
  }
  return out.join('\n')+'\n';
}
if(typeof module==='object'&&module.exports)module.exports={hlMd};
