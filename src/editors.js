/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Miroitier — Copyright (C) 2026 Adrien LANGLOIS */
function showEditor(dialog,initial,onApply){
  return new Promise(resolve=>{
    const controls=()=>[...dialog.querySelectorAll('input,textarea,select,button')].filter(el=>!el.disabled&&!el.hidden);
    const areas=[document.querySelector('header'),$('tbar'),document.querySelector('main'),$('sb')];
    const close=value=>{
      dialog.hidden=true;
      areas.forEach(el=>{el.inert=false});
      dialog.removeEventListener('keydown',keys);
      resolve(value);
    };
    const keys=e=>{
      if(e.key==='Escape'){e.preventDefault();close(null)}
      else if(e.key==='Tab'){
        const focusable=controls().filter(el=>!el.disabled);
        const edge=e.shiftKey?focusable.at(-1):focusable[0];
        if(document.activeElement===(e.shiftKey?focusable[0]:focusable.at(-1))){e.preventDefault();edge.focus()}
      }
    };
    dialog.querySelector('[data-apply]').onclick=()=>{
      const value=onApply();
      if(value!=null)close(value);
    };
    dialog.querySelectorAll('[data-result]').forEach(button=>button.onclick=()=>close({action:button.dataset.result}));
    dialog.querySelector('[data-cancel]').onclick=()=>close(null);
    dialog.onmousedown=e=>{if(e.target===dialog){e.preventDefault();close(null)}};
    dialog.addEventListener('keydown',keys);
    areas.forEach(el=>{el.inert=true});
    dialog.hidden=false;
    initial.focus();
  });
}

const imageEditor=$('image-editor'),imagePreview=$('image-preview'),imagePresets=$('image-presets');
const imageFields=Object.fromEntries(['src','alt','width','height','style'].map(k=>[k,$('image-'+k)]));
const imageLink=$('image-link'),imageLinkRow=$('image-link-row'),imageFollowLink=$('image-follow-link');
const imageExamples=[
  ['Cadre fin','border: 1px solid currentColor;'],
  ['Coins arrondis','border-radius: 10px;'],
  ['Cadre noir et coins arrondis','border: 2px solid black; border-radius: 10px;'],
  ['Ombre portée','box-shadow: 0 4px 12px rgba(0, 0, 0, .28);'],
  ['Centrer','display: block; margin: 0 auto;'],
  ['À gauche, texte autour','float: left; margin: 0 1em .6em 0;'],
  ['À droite, texte autour','float: right; margin: 0 0 .6em 1em;'],
  ['Largeur adaptable','width: 100%; max-width: 600px; height: auto;'],
  ['Vignette carrée','width: 120px; height: 120px; object-fit: cover;'],
  ['Niveaux de gris','filter: grayscale(1);'],
];
for(const [title,style] of imageExamples)imagePresets.add(new Option(title,style));

function imageInSource(start,end){
  for(const match of src.value.matchAll(PROTECTED_INLINE)){
    if(!/^<img(?=[\s/>])/i.test(match[0]))continue;
    const at=match.index,after=at+match[0].length;
    if(start===end?at<=start&&start<after:at<=start&&end<=after)return {start:at,end:after,html:match[0]};
  }
  return {start,end,html:''};
}

function imageMarkup(original){
  const image=original?htmlImage(original):document.createElement('img');
  image.removeAttribute('data-image-html');
  for(const [name,input] of Object.entries(imageFields)){
    const value=name==='alt'?input.value:input.value.trim();
    if(name==='alt'||value)image.setAttribute(name,value);
    else image.removeAttribute(name);
  }
  return image.outerHTML;
}

function previewImage(original){
  const image=htmlImage(imageMarkup(original));
  imagePreview.replaceChildren();
  if(!image.hasAttribute('src')){
    imagePreview.textContent=imageFields.src.value.trim()?'Adresse non prise en charge.':'L’aperçu apparaît lorsque tu saisis une adresse.';
    return;
  }
  const resolved=localAssetUrl(image.getAttribute('src'));
  if(resolved!==image.getAttribute('src'))image.setAttribute('src',resolved);
  image.removeAttribute('id');
  image.addEventListener('error',()=>{if(image.isConnected)imagePreview.textContent='Impossible de charger cette image.'});
  imagePreview.append(image);
}

let clickedImage=null;
pre.addEventListener('click',e=>{clickedImage=e.target.closest('img')});
pre.addEventListener('dblclick',e=>{const image=e.target.closest('img');if(image){clickedImage=image;void editHtmlImage('pre',image)}});
pre.addEventListener('keydown',()=>{clickedImage=null});

async function editHtmlImage(pane,selectedImage=null){
  const editingSource=pane==='src',selection=getSelection();
  const range=selection.rangeCount&&pre.contains(selection.getRangeAt(0).commonAncestorContainer)?selection.getRangeAt(0).cloneRange():null;
  const image=!editingSource?(selectedImage?.isConnected?selectedImage:clickedImage?.isConnected?clickedImage:null):null;
  const target=editingSource?imageInSource(src.selectionStart,src.selectionEnd):null;
  const original=target?.html||(image?(image.dataset.imageHtml||image.outerHTML):'');
  const attributes=original?htmlImage(original):null;
  for(const [name,input] of Object.entries(imageFields))input.value=attributes?.getAttribute(name)||'';
  const anchor=image?.closest('a');
  imageLink.value=anchor?.getAttribute('href')||'';
  imageLinkRow.hidden=editingSource;
  imageEditor.querySelectorAll('[data-result]').forEach(button=>button.hidden=editingSource||!image);
  imageFollowLink.hidden=editingSource||!image;
  const validLink=href=>!/^\s*(?:javascript|data|vbscript):/i.test(href);
  imageFollowLink.disabled=!imageLink.value.trim()||!validLink(imageLink.value);
  imageLink.setCustomValidity('');
  imageLink.oninput=()=>{imageFollowLink.disabled=!imageLink.value.trim()||!validLink(imageLink.value);imageLink.setCustomValidity('')};
  imageFollowLink.onclick=()=>{const href=imageLink.value.trim();if(href&&validLink(href))window.open(href,'_blank','noopener,noreferrer')};
  if(!original)imageFields.alt.value=editingSource?src.value.slice(target.start,target.end):String(selection);
  imagePresets.value='';
  const sourceUrl=imageFields.src;
  sourceUrl.setCustomValidity('');
  let previewTimer;
  const preview=()=>{
    sourceUrl.setCustomValidity('');
    clearTimeout(previewTimer);
    previewTimer=setTimeout(()=>previewImage(original),150);
  };
  imageEditor.oninput=preview;
  imagePresets.onchange=()=>{
    if(imagePresets.value)imageFields.style.value=imagePresets.value;
    preview();
  };
  const resultPromise=showEditor(imageEditor,sourceUrl,()=>{
    const html=imageMarkup(original);
    imageLink.setCustomValidity(validLink(imageLink.value.trim())?'':'Ce type d’adresse de lien n’est pas autorisé.');
    sourceUrl.setCustomValidity(htmlImage(html).hasAttribute('src')?'':'Saisis une adresse d’image valide.');
    if(!sourceUrl.reportValidity()||!imageFields.width.reportValidity()||!imageFields.height.reportValidity()||!imageLink.reportValidity())return null;
    return html;
  });
  previewImage(original);
  const result=await resultPromise;
  clearTimeout(previewTimer);
  imagePreview.replaceChildren();
  if(editingSource){
    src.focus();
    if(result!=null){src.setRangeText(result,target.start,target.end,'select');src.dispatchEvent(new Event('input'))}
    return;
  }
  pre.focus();
  if(range){selection.removeAllRanges();selection.addRange(range)}
  if(result==null)return;
  const action=result&&typeof result==='object'?result.action:'';
  if(action==='delete-image'){
    const parent=image?.parentNode,anchor=image?.closest('a');image?.remove();
    if(anchor){if(anchor.textContent.trim()||anchor.querySelector('img')){while(anchor.firstChild)anchor.parentNode.insertBefore(anchor.firstChild,anchor);anchor.remove()}else anchor.remove()}
    clickedImage=null;pre.dispatchEvent(new Event('input'));return;
  }
  const html=typeof result==='string'?result:imageMarkup(original),replacement=htmlImage(html),href=action==='remove-link'?'':imageLink.value.trim();
  replacement.dataset.imageHtml=html;
  if(image){
    const currentAnchor=image.closest('a');
    if(href){
      if(currentAnchor){currentAnchor.setAttribute('href',href);image.replaceWith(replacement)}
      else{const link=document.createElement('a');link.setAttribute('href',href);link.append(replacement);image.replaceWith(link)}
    }
    else{image.replaceWith(replacement);if(currentAnchor){while(currentAnchor.firstChild)currentAnchor.parentNode.insertBefore(currentAnchor.firstChild,currentAnchor);currentAnchor.remove()}}
  }
  else if(range){range.deleteContents();if(href){const link=document.createElement('a');link.setAttribute('href',href);link.append(replacement);range.insertNode(link)}else range.insertNode(replacement)}
  else if(href){const link=document.createElement('a');link.setAttribute('href',href);link.append(replacement);pre.append(link)}
  else pre.append(replacement);
  clickedImage=replacement;
  selection.collapse(replacement.parentNode,[...replacement.parentNode.childNodes].indexOf(replacement)+1);
  pre.dispatchEvent(new Event('input'));
}

const diagramEditor=$('diagram-editor'),diagramCode=$('diagram-code'),diagramPreview=$('diagram-preview');
pre.addEventListener('click',async e=>{
  const opener=e.target.closest('.mermaid-edit');
  if(!opener)return;
  const block=opener.closest('figure[data-mermaid]'),original=block.dataset.mermaid;
  diagramCode.value=original;
  let previewTimer;
  const resultPromise=showEditor(diagramEditor,diagramCode,()=>diagramCode.value);
  void renderDiagram(diagramPreview,original);
  diagramCode.oninput=()=>{
    diagramPreview.dataset.diagramRequest='';
    clearTimeout(previewTimer);
    previewTimer=setTimeout(()=>renderDiagram(diagramPreview,diagramCode.value),150);
  };
  const result=await resultPromise;
  clearTimeout(previewTimer);
  diagramPreview.dataset.diagramRequest='';
  diagramPreview.replaceChildren();
  if(result!==null&&result!==original){
    block.dataset.mermaid=result;
    void renderDiagram(block.querySelector('.diagram-preview'),result);
    pre.dispatchEvent(new Event('input'));
  }
  opener.focus({preventScroll:true});
});
