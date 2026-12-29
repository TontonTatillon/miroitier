/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Miroitier — Copyright (C) 2026 Adrien LANGLOIS — voir LICENSE.md */
/* ============ Markdown -> HTML ============ */
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const safe=u=>/^\s*(javascript|data|vbscript):/i.test(u)?'#':u;
const attr=u=>safe(u).replace(/"/g,'&quot;');
let REFS={},FN={order:[],defs:{}};
const eatt=s=>esc(s).replace(/"/g,'&quot;');
const INLOK=new Set('a abbr b bdi bdo br cite code del dfn em font i img ins kbd mark q s samp small span strike strong sub sup time u var wbr'.split(' '));
const ATTOK=new Set('href src title alt class style id lang dir width height colspan rowspan align rel datetime open'.split(' '));
const BADURL=/^\s*(javascript|vbscript|data(?!:image\/)):/i;
function cleanAttrs(a){
  let o='';
  for(const m of a.matchAll(/([a-zA-Z_:][-\w:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)){
    const n=m[1].toLowerCase();if(!ATTOK.has(n))continue;
    const v=m[2]!=null?m[2]:m[3]!=null?m[3]:m[4]!=null?m[4]:'';
    if((n=='href'||n=='src')&&BADURL.test(v))continue;
    o+=' '+n+'="'+v.replace(/"/g,'&quot;')+'"';
  }
  return o;
}
function cleanHtml(h){
  const t=document.createElement('template');t.innerHTML=h;
  t.content.querySelectorAll('script,style,link,meta,base,iframe,object,embed,form,frame,frameset,svg,math,noscript').forEach(e=>e.remove());
  t.content.querySelectorAll('*').forEach(e=>{for(const a of [...e.attributes]){const n=a.name.toLowerCase();
    if(n.startsWith('on')||((n=='href'||n=='src'||n=='xlink:href'||n=='action'||n=='formaction')&&BADURL.test(a.value)))e.removeAttribute(a.name)}});
  return t.innerHTML;
}
function htmlImage(source){
  const parsed=document.createElement('template');
  parsed.innerHTML=source;
  const img=parsed.content.firstElementChild;
  if(img?.nodeName!=='IMG')return null;
  for(const a of [...img.attributes]){
    const url=a.value.replace(/[\u0000-\u0020]/g,'');
    if(!ATTOK.has(a.name)||a.name==='href'||(a.name==='src'&&BADURL.test(url)))img.removeAttribute(a.name);
  }
  img.dataset.imageHtml=source;
  return img;
}
function unchangedHtmlImage(img){
  if(!img.hasAttribute('data-image-html'))return false;
  const original=htmlImage(img.dataset.imageHtml);if(!original)return false;original.removeAttribute('data-image-html');
  const current=img.cloneNode();current.removeAttribute('data-image-html');
  if(current.hasAttribute('data-local-asset-path')){current.setAttribute('src',current.dataset.localAssetPath);current.removeAttribute('data-local-asset-path')}
  return original.outerHTML===current.outerHTML;
}
function authoredImage(img){
  const copy=img.cloneNode();
  if(copy.hasAttribute('data-local-asset-path')){copy.setAttribute('src',copy.dataset.localAssetPath);copy.removeAttribute('data-local-asset-path')}
  return copy;
}
const LP='\\((?:&lt;(.*?)&gt;|([^)\\s]*))(?:\\s+"([^"]*)")?\\)';
const PROTECTED_INLINE=/(`+)([\s\S]*?[^`])\1(?!`)|<!--[\s\S]*?-->|(?<!\\)(?:\\\\)*<img(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>/gi;
function inl(s,paragraph=false){
  const k=[],hold=h=>'\u0000'+(k.push(h)-1)+'\u0000';
  s=s.replace(PROTECTED_INLINE,(source,fence,code)=>{
    if(fence){const text=paragraph?code.replace(/\s*\n\s*/g,' '):code;return hold('<code>'+esc(text.replace(/^ (.*) $/,'$1'))+'</code>')}
    if(source.startsWith('<!--'))return hold(source);
    const start=source.indexOf('<'),img=htmlImage(source.slice(start));
    return img?source.slice(0,start)+hold(img.outerHTML):source;
  });
  if(paragraph)s=s.replace(/( {2,}|\\)\n/g,'\u0002').replace(/\s*\n\s*/g,' ').trim();
  s=s.replace(/\$\$([^$]+?)\$\$|(?<![\\$])\$(?![\s$])([^$\n]*?[^\s$\\])\$(?!\d)/g,(m,a,b)=>{
    const t=(a!=null?a:b).trim(),d=a!=null;
    return hold('<span class="math'+(d?' block':'')+'" data-tex="'+eatt(t)+'" contenteditable="false">'+(d?'$$':'$')+esc(t)+(d?'$$':'$')+'</span>')});
  s=s.replace(/\\([\\`*_{}\[\]()#+\-.!|~<>&$])/g,(_,c)=>hold(esc(c)));
  s=s.replace(/<!--[\s\S]*?-->/g,m=>hold(m));
  s=s.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^<>]*?)?)\s*(\/?)>/g,(m,cl,nm,at,sc)=>{
    nm=nm.toLowerCase();if(!INLOK.has(nm))return m;
    return hold(cl?'</'+nm+'>':'<'+nm+cleanAttrs(at)+(sc?'/':'')+'>')});
  s=esc(s);
  s=s.replace(/\[\^([^\]\s]+)\]/g,(m,id)=>{
    if(!(id in FN.defs))return m;
    let n=FN.order.indexOf(id)+1;if(!n){FN.order.push(id);n=FN.order.length}
    return hold('<sup class="fnref" data-fn="'+eatt(id)+'" contenteditable="false">'+n+'</sup>')});
  const ti=t=>t?' title="'+hold(t.replace(/"/g,'&quot;'))+'"':'';
  const img=(alt,u,t)=>'<img alt="'+alt+'" src="'+hold(attr(u))+'"'+ti(t)+'>';
  const lnk=(x,u,t)=>'<a href="'+hold(attr(u))+'"'+ti(t)+'>'+x+'</a>';
  s=s.replace(/&lt;((?:https?:\/\/|mailto:)[^\s&]+|[^\s@&]+@[^\s@&]+\.[^\s&]+)&gt;/g,(_,u)=>lnk(hold(u),/^\w+:/.test(u)?u:'mailto:'+u));
  s=s.replace(new RegExp('!\\[([^\\]]*)\\]'+LP,'g'),(_,alt,a,b,t)=>img(alt,a!=null?a:b,t));
  s=s.replace(new RegExp('\\[([^\\]]+)\\]'+LP,'g'),(_,x,a,b,t)=>lnk(x,a!=null?a:b,t));
  s=s.replace(/(!?)\[([^\]]+)\]\[([^\]]*)\]/g,(m,bang,t,id)=>{const r=REFS[(id||t).toLowerCase()];return r?(bang?img(t,r[0],r[1]):lnk(t,r[0],r[1])):m});
  s=s.replace(/(^|[\s(])((?:https?:\/\/|www\.)[^\s<]*[^\s<.,;:!?)])/g,(_,p,u)=>p+lnk(hold(u),/^www/.test(u)?'http://'+u:u));
  s=s.replace(/\*\*\*(?!\s)(.+?)(?<!\s)\*\*\*/g,'<strong><em>$1</em></strong>')
   .replace(/\*\*(?!\s)(.+?)(?<!\s)\*\*|(^|\W)__(?!\s)(.+?)(?<!\s)__(?=\W|$)/g,(m,a,p,b)=>a!=null?'<strong>'+a+'</strong>':p+'<strong>'+b+'</strong>')
   .replace(/\*(?!\s)(.+?)(?<!\s)\*|(^|\W)_(?!\s)(.+?)(?<!\s)_(?=\W|$)/g,(m,a,p,b)=>a!=null?'<em>'+a+'</em>':p+'<em>'+b+'</em>')
   .replace(/~~(?!\s)(.+?)(?<!\s)~~/g,'<del>$1</del>')
   .replace(/\u0002/g,'<br>');
  return s.replace(/\u0000(\d+)\u0000/g,(_,i)=>k[i]);
}
const HR=/^\s{0,3}([-*_])(\s*\1){2,}\s*$/, LI=/^(\s*)([-*+]|\d+[.)])\s+(.*)/;
const SEP=/^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const DEF=/^\s{0,3}\[(?!\^)([^\]]+)\]:\s*<?(\S+?)>?(?:\s+["'(](.*?)["')])?\s*$/;
const RAWB=/^\s{0,3}<(?:(!--)|\/?(div|details|summary|section|article|aside|header|footer|nav|figure|figcaption|center|table|thead|tbody|tr|td|th|ul|ol|li|dl|dt|dd|p|blockquote|pre|h[1-6]|hr|form|address|main))(?=[\s>\/]|$)/i;
const DD=/^\s{0,3}:\s+/, KEEP=/^(details|div|table|section|article|aside|center|figure|pre|ul|ol|dl|blockquote|form|main|nav|header|footer)$/;
const isBlock=l=>/^\s{0,3}(#{1,6}\s|`{3,}|~{3,}|>|\$\$)/.test(l)||HR.test(l)||LI.test(l)||RAWB.test(l);
const cells=s=>s.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(c=>c.trim().replace(/\\\|/g,'|'));
function listHtml(items){
  let h='',st=[];
  for(const it of items){
    while(st.length&&it.d<st[st.length-1].d) h+='</li></'+(st.pop().o?'ol':'ul')+'>';
    let top=st[st.length-1];
    if(top&&it.d==top.d&&it.o!=top.o){h+='</li></'+(st.pop().o?'ol':'ul')+'>';top=st[st.length-1]}
    if(!top||it.d>top.d){h+=(it.o?'<ol'+(it.n!=1?' start="'+it.n+'"':''):'<ul')+'><li>';st.push(it)} else h+='</li><li>';
    const m=it.t.match(/^\[([ xX])\]\s+([\s\S]*)/);
    h+=m?'<input type="checkbox"'+(m[1]==' '?'':' checked')+'> '+inl(m[2]):inl(it.t);
  }
  while(st.length) h+='</li></'+(st.pop().o?'ol':'ul')+'>';
  return h;
}
function mermaidBlock(code){
  const edit='<button type="button" class="mermaid-edit" title="Modifier le diagramme Mermaid" aria-label="Modifier le diagramme Mermaid"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 4.5-1L20 7.5 16.5 4 5 15.5 4 20Zm10-13 3.5 3.5"/></svg></button>';
  return '<figure class="mermaid-block" contenteditable="false" data-mermaid="'+eatt(code)+'">'+edit+'<div class="diagram-preview"><pre><code>'+esc(code)+'</code></pre></div></figure>';
}
function mermaidMarkdown(code){
  const longest=Math.max(2,...(code.match(/`{3,}/g)||[]).map(run=>run.length));
  const fence='`'.repeat(longest+1);
  return fence+'mermaid\n'+code+'\n'+fence;
}
function md2html(src,sub){
  let L=src.replace(/\r/g,'').split('\n');
  if(!sub){REFS={};FN={order:[],defs:{}};let f=null,cur=null;
    L=L.filter(l=>{let m;
      if(f){if(new RegExp('^\\s*'+f).test(l))f=null;return true}
      if(m=l.match(/^\s{0,3}(`{3,}|~{3,})/)){f=m[1];return true}
      if(m=l.match(/^\s{0,3}\[\^([^\]\s]+)\]:\s?(.*)$/)){FN.defs[m[1]]=m[2];cur=m[1];return false}
      if(cur&&/^( {2,}|\t)\S/.test(l)){FN.defs[cur]+=' '+l.trim();return false}
      cur=null;
      if(m=l.match(DEF)){REFS[m[1].toLowerCase()]=[m[2],m[3]];return false}
      return true});}
  const out=[];let i=0,m;
  while(i<L.length){
    const l=L[i];
    if(!l.trim()){i++;continue}
    if(m=l.match(/^\s{0,3}(`{3,}|~{3,})\s*([^`\s]*)[^`]*$/)){
      const f=m[1],lang=m[2],c=[],end=new RegExp('^\\s{0,3}'+f[0]+'{'+f.length+',}\\s*$');
      i++;while(i<L.length&&!end.test(L[i]))c.push(L[i++]);i++;
      const code=c.join('\n');
      out.push(lang.toLowerCase()==='mermaid'?mermaidBlock(code):'<pre><code'+(lang?' class="language-'+eatt(lang)+'"':'')+'>'+esc(code)+'</code></pre>');continue}
    if(m=l.match(/^\s{0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/)){out.push('<h'+m[1].length+'>'+inl(m[2])+'</h'+m[1].length+'>');i++;continue}
    if(HR.test(l)){out.push('<hr>');i++;continue}
    if(m=l.match(/^\s{0,3}\$\$([\s\S]*)$/)){
      const c=[];let t=m[1],k=t.indexOf('$$');i++;
      if(k>=0)c.push(t.slice(0,k));
      else{if(t.trim())c.push(t);while(i<L.length){const x=L[i++];k=x.indexOf('$$');if(k>=0){c.push(x.slice(0,k));break}c.push(x)}}
      const tex=c.join('\n').trim();
      out.push('<div class="math block" data-tex="'+eatt(tex)+'" contenteditable="false">$$'+esc(tex)+'$$</div>');continue}
    if(m=l.match(RAWB)){
      const raw=[];
      if(m[1]){while(i<L.length){raw.push(L[i]);if(/-->/.test(L[i++]))break}}
      else{
        const nm=m[2].toLowerCase(),keep=KEEP.test(nm),o=new RegExp('<'+nm+'(?=[\\s>/])','gi'),c=new RegExp('</'+nm+'\\s*>','gi');let d=0;
        do{const x=L[i++];raw.push(x);d+=(x.match(o)||[]).length-(x.match(c)||[]).length}while(i<L.length&&(L[i].trim()||(keep&&d>0)));
      }
      const h=raw.join('\n');
      out.push('<div class="rawhtml" contenteditable="false" data-raw="'+eatt(h)+'">'+cleanHtml(h)+'</div>');continue}
    if(/^( {4}|\t)/.test(l)){
      const c=[],ind=/^( {4}|\t)/;
      while(i<L.length&&(ind.test(L[i])||(!L[i].trim()&&i+1<L.length&&ind.test(L[i+1]))))c.push(L[i++].replace(ind,''));
      out.push('<pre><code>'+esc(c.join('\n'))+'</code></pre>');continue}
    if(/^\s{0,3}>/.test(l)){const q=[];while(i<L.length&&/^\s{0,3}>/.test(L[i]))q.push(L[i++].replace(/^\s{0,3}>\s?/,''));out.push('<blockquote>'+md2html(q.join('\n'),1)+'</blockquote>');continue}
    if(LI.test(l)){
      const it=[];
      while(i<L.length){
        const n=L[i];
        if(HR.test(n))break;
        if(m=n.match(LI)){it.push({d:m[1].replace(/\t/g,'    ').length,o:/\d/.test(m[2]),n:parseInt(m[2]),t:m[3]});i++;continue}
        if(!n.trim()){let j=i;while(j<L.length&&!L[j].trim())j++;
          if(j<L.length&&(LI.test(L[j])||/^\s{2,}\S/.test(L[j]))&&!HR.test(L[j])){i=j;continue}break}
        if(isBlock(n))break;
        it[it.length-1].t+=' '+n.trim();i++;
      }
      out.push(listHtml(it));continue}
    if(l.includes('|')&&i+1<L.length&&L[i+1].includes('|')&&SEP.test(L[i+1])){
      const head=cells(l),al=cells(L[i+1]).map(c=>/^:-*:$/.test(c)?'center':/-:$/.test(c)?'right':/^:/.test(c)?'left':'');
      i+=2;const rows=[];
      while(i<L.length&&L[i].trim()&&L[i].includes('|'))rows.push(cells(L[i++]));
      const td=(t,c,j)=>'<'+t+(al[j]?' style="text-align:'+al[j]+'"':'')+'>'+inl(c||'')+'</'+t+'>';
      out.push('<table><thead><tr>'+head.map((c,j)=>td('th',c,j)).join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+head.map((_,j)=>td('td',r[j],j)).join('')+'</tr>').join('')+'</tbody></table>');continue}
    if(i+1<L.length&&DD.test(L[i+1])&&!isBlock(l)){
      let h='<dl>';
      while(i+1<L.length&&L[i].trim()&&!DD.test(L[i])&&DD.test(L[i+1])){
        h+='<dt>'+inl(L[i++].trim())+'</dt>';
        while(i<L.length&&DD.test(L[i])){let d=L[i++].replace(DD,'');while(i<L.length&&L[i].trim()&&/^\s{2,}\S/.test(L[i])&&!DD.test(L[i]))d+=' '+L[i++].trim();h+='<dd>'+inl(d)+'</dd>'}
        let j=i;while(j<L.length&&!L[j].trim())j++;
        if(j>i&&j+1<L.length&&L[j].trim()&&!DD.test(L[j])&&DD.test(L[j+1]))i=j;
      }
      out.push(h+'</dl>');continue}
    const p=[];let h=0;
    while(i<L.length&&L[i].trim()){
      if(p.length&&(m=L[i].match(/^\s{0,3}(=+|-+)\s*$/))){h=m[1][0]=='='?1:2;i++;break}
      if(p.length&&isBlock(L[i]))break;
      p.push(L[i++]);
    }
    const t=inl(p.join('\n'),true);
    out.push(h?'<h'+h+'>'+t+'</h'+h+'>':'<p>'+t+'</p>');
  }
  if(!sub){
    const ids=[...FN.order,...Object.keys(FN.defs).filter(k=>!FN.order.includes(k))];
    if(ids.length)out.push('<section class="footnotes"><hr><ol>'+ids.map(id=>'<li data-fn="'+eatt(id)+'">'+inl(FN.defs[id])+'</li>').join('')+'</ol></section>');
  }
  return out.join('\n');
}

/* ============ HTML -> Markdown ============ */
const INL=new Set(['#text','#comment','STRONG','B','EM','I','DEL','S','STRIKE','CODE','A','IMG','BR','SPAN','U','FONT','SMALL','SUB','SUP','MARK','INPUT','KBD','ABBR','INS','Q','CITE','VAR','SAMP','DFN','TIME','BDI','BDO']);
const rawTag=(n,c)=>{
  const t=n.nodeName.toLowerCase();let a='';
  for(const x of n.attributes)if(ATTOK.has(x.name)&&!(x.name=='style'&&!x.value.trim()))a+=' '+x.name+'="'+x.value.replace(/"/g,'&quot;')+'"';
  return c.trim()===''&&!a?c:'<'+t+a+'>'+c+'</'+t+'>';
};
const escT=s=>s.replace(/\\/g,'\\\\').replace(/([`*\[\]<>~|])/g,'\\$1').replace(/(^|\W)_|_(?=\W|$)/g,m=>m.replace('_','\\_'));
const fl=s=>s.replace(/\u0001/g,' ').replace(/\u0004\[[ x]\] /g,'');
const inlAll=n=>[...n.childNodes].map(inlMd).join('');
const pt=n=>n.nodeType==3?n.nodeValue:n.nodeName=='BR'?'\n':[...n.childNodes].map(pt).join('');
function inlMd(n){
  if(n.nodeType==3)return escT(n.nodeValue.replace(/\u00a0/g,' ').replace(/\n/g,' '));
  if(n.nodeType==8)return '<!--'+n.data+'-->';
  if(n.nodeType!=1)return '';
  const c=()=>inlAll(n);
  const wrap=k=>{const x=c().match(/^(\s*)([\s\S]*?)(\s*)$/);return x[2]?x[1]+k+x[2]+k+x[3]:x[0]};
  switch(n.nodeName){
    case 'STRONG':case 'B':return wrap('**');
    case 'EM':case 'I':return wrap('*');
    case 'DEL':case 'S':case 'STRIKE':return wrap('~~');
    case 'CODE':{const t=pt(n).replace(/\n/g,' '),run=Math.max(0,...(t.match(/`+/g)||[]).map(x=>x.length)),d='`'.repeat(run+1);return d+(/^`|`$|^ .* $/.test(t)?' '+t+' ':t)+d}
    case 'A':{const u=n.getAttribute('href')||'',t=n.getAttribute('title');
      if(!n.textContent.trim()&&!n.querySelector('img'))return '';
      if(n.textContent==u&&/^(https?:|mailto:)/.test(u)&&!t)return '<'+u+'>';
      return '['+c()+']('+(/[\s()]/.test(u)?'<'+u+'>':u)+(t?' "'+t.replace(/"/g,"'")+'"':'')+')'}
    case 'IMG':{if(unchangedHtmlImage(n))return n.dataset.imageHtml;
      if(n.hasAttribute('data-image-html')){const copy=authoredImage(n);copy.removeAttribute('data-image-html');return copy.outerHTML}
      const t=n.getAttribute('title'),u=n.dataset.localAssetPath||n.getAttribute('src')||'';return '!['+(n.alt||'').replace(/]/g,'')+']('+(/[\s()]/.test(u)?'<'+u+'>':u)+(t?' "'+t.replace(/"/g,"'")+'"':'')+')'}
    case 'SPAN':
      if(n.classList.contains('math')){const d=n.classList.contains('block')?'$$':'$';return d+n.dataset.tex+d}
      return n.hasAttribute('class')?rawTag(n,c()):c();
    case 'SUP':return n.classList.contains('fnref')?'[^'+n.dataset.fn+']':rawTag(n,c());
    case 'U':case 'SUB':case 'MARK':case 'SMALL':case 'KBD':case 'ABBR':case 'INS':case 'Q':case 'CITE':case 'VAR':case 'SAMP':case 'DFN':case 'TIME':case 'BDI':case 'BDO':return rawTag(n,c());
    case 'BR':return '\u0001';
    case 'INPUT':return n.type=='checkbox'?'\u0004'+(n.checked?'[x] ':'[ ] '):'';
    default:return c();
  }
}
/* Sous-listes d'un <li>, dans l'ordre : <ul>/<ol> imbriqués, et <li> posés directement dans un <li> (structure invalide produite par Chrome) */
function subLists(li,ord){
  const r=[];let pend=[];
  const fl2=()=>{if(pend.length){const t=document.createElement(ord?'ol':'ul');pend.forEach(x=>t.append(x.cloneNode(true)));r.push(t);pend=[]}};
  for(const c of li.childNodes){
    if(c.nodeName=='LI')pend.push(c);
    else{fl2();if(c.nodeName=='UL'||c.nodeName=='OL')r.push(c)}
  }
  fl2();return r;
}
function listMd(el,d){
  const ord=el.nodeName=='OL';let k=+(el.getAttribute('start')||1);const pad='    '.repeat(d),out=[];
  for(const li of el.children){
    const nm=li.nodeName,lvl=out.length?d+1:d;   /* sous-liste sans item parent au même niveau : remontée d'un cran (sinon 4 espaces = bloc de code) */
    if(nm=='UL'||nm=='OL'){out.push(listMd(li,lvl));continue}   /* sous-liste posée directement dans la liste (Chrome) */
    if(nm!='LI')continue;
    const t=[],subs=subLists(li,ord),cb=li.querySelector(':scope>input[type=checkbox]');
    for(const c of li.childNodes){
      if(c.nodeName!='UL'&&c.nodeName!='OL'&&c.nodeName!='LI')t.push(inlMd(c)+(/^(P|DIV)$/.test(c.nodeName)?' ':''));
    }
    const txt=fl(t.join('')).trim();
    if(!txt&&!cb){if(subs.length)out.push(subs.map(c=>listMd(c,lvl)).join('\n'));continue}   /* item vide ou <li> qui n'enveloppe qu'une sous-liste : pas d'item, ses sous-listes sont conservées */
    out.push(pad+(ord?(k++)+'. ':'- ')+(cb?(cb.checked?'[x] ':'[ ] '):'')+txt+(subs.length?'\n'+subs.map(c=>listMd(c,d+1)).join('\n'):''));
  }
  return out.join('\n');
}
function tableMd(t){
  const rows=[...t.rows].map(r=>[...r.cells].map(c=>({t:fl(inlAll(c)).trim().replace(/(?<!\\)\|/g,'\\|'),a:c.style.textAlign||c.getAttribute('align')||''})));
  if(!rows.length)return '';
  const row=r=>'| '+r.map(c=>c.t).join(' | ')+' |';
  const sep=rows[0].map(c=>c.a=='center'?':---:':c.a=='right'?'---:':c.a=='left'?':---':'---');
  return [row(rows[0]),'| '+sep.join(' | ')+' |',...rows.slice(1).map(row)].join('\n');
}
function blocks(p){
  const out=[];let buf=[];
  const flush=()=>{
    let t=buf.map(inlMd).join('').trim().replace(/\u0001+$/,'').replace(/ *\u0001 */g,'\\\n');
    t=t.replace(/^(#{1,6}\s)/,'\\$1').replace(/^([-+]\s)/,'\\$1').replace(/^(\d+)([.)]\s)/,'$1\\$2');
    t=t.replace(/^\u0004(\[[ x]\])\s*/,'- $1 ').replace(/\u0004\[[ x]\]\s*/g,'');
    if(t)out.push(t);buf=[];
  };
  for(const n of p.childNodes){
    const t=n.nodeName;
    if(INL.has(t)&&!(n.querySelector&&n.querySelector('h1,h2,h3,h4,h5,h6,p,div,ul,ol,pre,blockquote,table,hr,dl'))){buf.push(n);continue}
    flush();
    if(/^H[1-6]$/.test(t))out.push('#'.repeat(+t[1])+' '+fl(inlAll(n)).trim());
    else if(t=='UL'||t=='OL')out.push(listMd(n,0));
    else if(t=='BLOCKQUOTE')out.push(blocks(n).split('\n').map(x=>x?'> '+x:'>').join('\n'));
    else if(t=='PRE'){
      const s=pt(n).replace(/\u00a0/g,' ').replace(/\n$/,''),run=Math.max(2,...(s.match(/`+/g)||[]).map(x=>x.length)),f='`'.repeat(run+1);
      const cd=n.querySelector('code'),lg=cd&&cd.className.match(/language-([\w+#.-]+)/);
      out.push(f+(lg?lg[1]:'')+'\n'+s+'\n'+f);}
    else if(n.matches('figure.mermaid-block[data-mermaid]'))out.push(mermaidMarkdown(n.dataset.mermaid));
    else if(n.classList&&n.classList.contains('rawhtml'))out.push(n.dataset.raw);
    else if(n.classList&&n.classList.contains('math'))out.push('$$\n'+n.dataset.tex+'\n$$');
    else if(t=='SECTION'&&n.classList.contains('footnotes')){const seen=new Set();out.push([...n.querySelectorAll('li')].filter(li=>li.textContent.trim()).map((li,k)=>{let id=li.dataset.fn||'n'+(k+1);while(seen.has(id))id+='b';seen.add(id);return '[^'+id+']: '+fl(inlAll(li)).trim()}).join('\n\n'))}
    else if(t=='DL'){
      /* un terme sans définition, ou une définition sans terme, ne peut pas s'écrire en Markdown : il devient un paragraphe */
      const ks=[...n.children].map(c=>({t:c.nodeName=='DT'?'dt':'dd',x:fl(c.nodeName=='DT'||c.nodeName=='DD'?inlAll(c):inlMd(c)).trim()})).filter(c=>c.x);
      const r=[];let term=false;
      ks.forEach((c,i)=>{
        if(c.t=='dt'){if(r.length)r.push('');r.push(c.x);term=!!ks[i+1]&&ks[i+1].t=='dd'}
        else if(term)r.push(': '+c.x);
        else{if(r.length)r.push('');r.push(c.x)}
      });
      out.push(r.join('\n'));
    }
    else if(t=='HR')out.push('---');
    else if(t=='TABLE')out.push(tableMd(n));
    else{const r=blocks(n);if(r)out.push(r)}
  }
  flush();
  return out.join('\n\n');
}
const html2md=root=>{const s=blocks(root).trim();return s?s+'\n':''};

/* ============ Export vers Word : HTML propre (h1..h6 conservés, aucun style en ligne) ============ */
function wordHtml(root){
  const b=root.cloneNode(true);
  b.querySelectorAll('input[type=checkbox]').forEach(i=>i.replaceWith(i.checked?'\u2611':'\u2610'));
  b.querySelectorAll('.math').forEach(m=>{const e=document.createElement(m.nodeName=='DIV'?'p':'i');e.textContent=m.dataset.tex;m.replaceWith(e)});
  b.querySelectorAll('figure.mermaid-block[data-mermaid]').forEach(m=>{
    const diagram=m.querySelector('img');
    if(diagram){diagram.style.removeProperty('width');diagram.style.removeProperty('max-width');m.replaceWith(diagram)}
    else{const e=document.createElement('pre');e.textContent=m.dataset.mermaid;m.replaceWith(e)}
  });
  b.querySelectorAll('.rawhtml').forEach(r=>r.replaceWith(...r.childNodes));
  b.querySelectorAll('table').forEach(t=>{t.setAttribute('border','1');t.setAttribute('cellspacing','0');t.setAttribute('cellpadding','5')});
  b.querySelectorAll('td,th').forEach(c=>{if(c.style.textAlign)c.setAttribute('align',c.style.textAlign)});
  b.querySelectorAll('*').forEach(e=>{for(const a of [...e.attributes]){const n=a.name;
    if(n=='style'||n=='class'||n=='id'||n=='contenteditable'||n=='spellcheck'||n=='type'||n=='checked'||(n.startsWith('data-')&&n!=='data-math-export'))e.removeAttribute(n)}});
  return '<html><body><!--StartFragment-->'+b.innerHTML+'<!--EndFragment--></body></html>';
}

/* ============ Plan structurel d'un DOM (tests : le visuel dit-il la même chose que le Markdown ?) ============ */
function outline(root){
  const out=[],MK={STRONG:'**',B:'**',EM:'*',I:'*',CODE:'`',DEL:'~~',S:'~~',U:'_u_',MARK:'==',SUB:'~sub~',SUP:'^sup^',KBD:'kbd'};
  const norm=s=>s.replace(/[\s\u00a0]+/g,' ').trim();
  const CB=/\u0004\[[ x]\]\s*/g;
  const kids=n=>[...n.childNodes].map(inl).join('').replace(CB,'');   /* hors paragraphe, une case parasite est ignorée (comme à l'écriture) */
  const rawKids=n=>[...n.childNodes].map(inl).join('');
  const defined=new Set([...root.querySelectorAll('.footnotes li')].filter(l=>l.textContent.trim()).map(l=>l.dataset.fn));
  function inl(n){
    if(n.nodeType==3)return n.nodeValue;
    if(n.nodeType!=1)return '';
    const t=n.nodeName;
    if(t=='UL'||t=='OL'||t=='LI')return '';
    if(t=='INPUT')return n.type=='checkbox'?'\u0004'+(n.checked?'[x]':'[ ]'):'';
    if(t=='BR')return ' ';
    if(n.classList.contains('math'))return '$'+n.dataset.tex+'$';
    if(t=='A')return '['+kids(n)+']('+n.getAttribute('href')+')';
    if(t=='IMG')return unchangedHtmlImage(n)?n.dataset.imageHtml:n.hasAttribute('data-image-html')?(()=>{const c=authoredImage(n);c.removeAttribute('data-image-html');return c.outerHTML})():'!['+(n.alt||'')+']('+(n.dataset.localAssetPath||n.getAttribute('src'))+')';
    if(t=='CODE'){const tx=x=>x.nodeType==3?x.nodeValue:x.nodeName=='BR'?' ':[...x.childNodes].map(tx).join('');return '`'+tx(n)+'`'}
    if(t=='SUP'&&n.classList.contains('fnref'))return defined.has(n.dataset.fn)?'^sup^'+n.dataset.fn+'^sup^':'[^'+n.dataset.fn+']';
    const m=MK[t];return m?m+kids(n)+m:kids(n);
  }
  const INLT=/^(STRONG|B|EM|I|CODE|DEL|S|U|MARK|SUB|SUP|KBD|A|IMG|BR|SPAN|FONT|INPUT)$/;
  function list(el,d,q){
    const o=el.nodeName=='OL'?'o':'u';let seen=false;
    for(const li of el.children){
      const lvl=seen?d+1:d;
      if(li.nodeName=='UL'||li.nodeName=='OL'){list(li,lvl,q);seen=true;continue}
      if(li.nodeName!='LI')continue;
      const cb=li.querySelector(':scope>input[type=checkbox]'),txt=norm(kids(li));
      const subs=subLists(li,o=='o');
      if(txt===''&&!cb){if(subs.length){subs.forEach(c=>list(c,lvl,q));seen=true}continue}
      out.push(q+'li'+d+o+(cb?(cb.checked?'[x]':'[ ]'):'')+':'+txt);seen=true;
      subs.forEach(c=>list(c,d+1,q));
    }
  }
  function walk(p,d,q){
    let buf='';const flush=()=>{
      const t=norm(buf),m=t.match(/^\u0004(\[[ x]\])\s*([\s\S]*)$/);   /* case isolée dans un paragraphe = tâche (voir html2md) */
      if(m)out.push(q+'li0u'+m[1]+':'+norm(m[2].replace(CB,'')));else if(t.replace(CB,''))out.push(q+'p:'+norm(t.replace(CB,'')));
      buf='';};
    for(const n of p.childNodes){
      const t=n.nodeName;
      if(n.nodeType==3||(n.nodeType==1&&INLT.test(t)&&!n.querySelector('p,div,ul,ol,h1,h2,h3,h4,h5,h6,pre,blockquote,table'))){buf+=inl(n);continue}
      flush();
      if(n.nodeType!=1)continue;
      if(/^H[1-6]$/.test(t))out.push(q+t.toLowerCase()+':'+norm(kids(n)));
      else if(t=='UL'||t=='OL')list(n,d,q);
      else if(t=='BLOCKQUOTE')walk(n,d,q+'> ');
      else if(t=='PRE')out.push(q+'pre:'+n.textContent.replace(/\n$/,''));
      else if(t=='HR')out.push(q+'hr');
      else if(t=='TABLE')out.push(q+'table:'+[...n.rows].map(r=>[...r.cells].map(c=>norm(kids(c))).join('|')).join('//'));
      else if(n.classList.contains('math'))out.push(q+'math:'+n.dataset.tex);
      else if(n.matches('figure.mermaid-block[data-mermaid]'))out.push(q+'mermaid:'+n.dataset.mermaid);
      else if(n.classList.contains('rawhtml'))out.push(q+'raw:'+n.dataset.raw);
      else if(t=='DL'){
        const ks=[...n.children].map(c=>({t:c.nodeName=='DT'?'dt':'dd',x:norm(kids(c.nodeName=='DT'||c.nodeName=='DD'?c:{childNodes:[c]}))})).filter(c=>c.x);
        let term=false;
        ks.forEach((c,i)=>{
          if(c.t=='dt'){term=!!ks[i+1]&&ks[i+1].t=='dd';out.push(q+(term?'dt:':'p:')+c.x)}
          else out.push(q+(term?'dd:':'p:')+c.x);
        });
      }
      else if(t=='SECTION'){const seen=new Set(),fn=[...n.querySelectorAll('li')].filter(l=>l.textContent.trim()).map((l,k)=>{let id=l.dataset.fn||'n'+(k+1);while(seen.has(id))id+='b';seen.add(id);return q+'fn:'+id+':'+norm(kids(l))});out.push(...fn.sort())}   /* ordre des notes non significatif */
      else walk(n,d,q);
    }
    flush();
  }
  walk(root,0,'');
  return out;
}

if(typeof module==='object'&&module.exports)module.exports={md2html,html2md,wordHtml,outline,cleanHtml};
