/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Miroitier — Copyright (C) 2026 Adrien LANGLOIS — voir LICENSE.md */
/* Le build ajoute ici clipboardImageHtml(), partagé avec la copie Word de Miroitier. */
const showBookmarkletStatus=(message,duration=3600)=>{
  document.querySelector('[data-miroitier-bookmarklet-status]')?.remove();
  const toast=document.createElement('div');toast.dataset.miroitierBookmarkletStatus='';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');toast.textContent=message;
  toast.style.cssText='position:fixed;z-index:2147483647;left:50%;bottom:24px;transform:translateX(-50%);max-width:90vw;padding:10px 16px;border-radius:8px;background:#1f2937;color:white;font:600 14px system-ui,sans-serif;text-align:center;box-shadow:0 4px 18px #0005';
  document.documentElement.append(toast);if(duration>0)setTimeout(()=>toast.remove(),duration);return toast;
};
const addBookmarkletAction=(toast,label,action)=>{
  const button=document.createElement('button');button.type='button';button.textContent=label;button.style.cssText='display:inline-block;margin:8px 0 0 8px;padding:7px 10px;border:0;border-radius:6px;background:#fff;color:#111827;font:600 13px system-ui,sans-serif;cursor:pointer';button.addEventListener('click',action,{once:true});toast.append(button);return button;
};
showBookmarkletStatus('Préparation pour Word…',0);
void (async()=>{
  const selection=window.getSelection(),hasSelection=!!(selection&&selection.rangeCount&&!selection.isCollapsed),ranges=hasSelection?[...Array(selection.rangeCount)].map((_,index)=>selection.getRangeAt(index).cloneRange()):[],range=ranges[0]||null;
  const pageRoot=hasSelection?null:(document.querySelector('article')||document.querySelector('main')||document.body);
  const fragment=document.createElement('div');
  if(hasSelection)for(const selectedRange of ranges)fragment.append(selectedRange.cloneContents());else fragment.append(pageRoot.cloneNode(true));
  if(!hasSelection){
    const originals=[...pageRoot.querySelectorAll('*')],copies=[...fragment.querySelectorAll('*')];
    const properties=['color','background-color','font-family','font-size','font-weight','font-style','text-decoration','text-align','line-height','vertical-align','white-space','border-top-color','border-top-style','border-top-width','border-right-color','border-right-style','border-right-width','border-bottom-color','border-bottom-style','border-bottom-width','border-left-color','border-left-style','border-left-width','padding-top','padding-right','padding-bottom','padding-left'];
    for(let i=0;i<Math.min(originals.length,copies.length);i++){
      try{const computed=getComputedStyle(originals[i]);for(const property of properties){const value=computed.getPropertyValue(property);if(value&&value!=='normal'&&value!=='none'&&value!=='transparent'&&value!=='rgba(0, 0, 0, 0)')copies[i].style.setProperty(property,value)}}catch(e){}
    }
  }
  const deepQueryAll=(root,selector)=>{const nodes=[...root.querySelectorAll(selector)];for(const host of root.querySelectorAll('*'))if(host.shadowRoot)nodes.push(...deepQueryAll(host.shadowRoot,selector));return [...new Set(nodes)]};
  const deepImages=root=>deepQueryAll(root,'img');
  const selectionRoots=hasSelection?[...new Set(ranges.flatMap(selectedRange=>[selectedRange.commonAncestorContainer,selectedRange.startContainer,selectedRange.endContainer]).map(node=>node.getRootNode?.()).filter(root=>root&&root!==document&&typeof root.querySelectorAll==='function'))]:[];
  const roots=hasSelection?[document,...selectionRoots]:[pageRoot];
  const intersectsSelection=node=>{try{if(selection?.containsNode)return selection.containsNode(node,true)}catch(e){}try{return range.intersectsNode(node)}catch(e){return false}};
  const sourcesFor=selector=>[...new Set(roots.flatMap(root=>deepQueryAll(root,selector)))].filter(node=>!hasSelection||intersectsSelection(node));
  const sourceUrl=image=>{
    const candidates=[image.currentSrc,image.getAttribute('data-src'),image.getAttribute('data-lazy-src'),image.getAttribute('data-original'),image.getAttribute('src')].filter(Boolean),usable=candidates.find(value=>!(value.startsWith('data:')&&value.length<400))||candidates[0]||'';
    try{return usable?new URL(usable,image.baseURI||document.baseURI).href:''}catch(e){return usable}
  };
  let sourceImages=sourcesFor('img'),copyImages=[...fragment.querySelectorAll('img')];
  const selectedImageCount=sourceImages.length;
  let nearbyImageCount=0;
  const appendImageCopies=(sources,marker)=>{
    const container=document.createElement('div'),copies=[];container.setAttribute(marker,'');
    for(const source of sources){const copy=document.createElement('img');container.append(copy);copies.push(copy)}
    if(copies.length)fragment.append(container);return copies;
  };
  const syncImageCopies=()=>{
    copyImages=[...fragment.querySelectorAll('img')];
    if(sourceImages.length>copyImages.length)copyImages=[...copyImages,...appendImageCopies(sourceImages.slice(copyImages.length),'data-miroitier-selected-images')];
    for(let i=0;i<Math.min(sourceImages.length,copyImages.length);i++){
      const source=sourceImages[i],copy=copyImages[i],rect=source.getBoundingClientRect(),existing=copy.getAttribute('src')||'',url=existing.startsWith('data:image/')?existing:sourceUrl(source)||existing;
      if(url)copy.setAttribute('src',url);else copy.removeAttribute('src');
      copy.removeAttribute('srcset');copy.removeAttribute('sizes');copy.removeAttribute('loading');copy.removeAttribute('decoding');
      if(rect.width>0){copy.width=Math.round(rect.width);copy.style.width=`${Math.round(rect.width)}px`}
      if(rect.height>0){copy.height=Math.round(rect.height);copy.style.height=`${Math.round(rect.height)}px`}
    }
    return copyImages;
  };
  if(hasSelection&&!copyImages.length){
    const rects=ranges.flatMap(selectedRange=>[...selectedRange.getClientRects()]),rangeRects=ranges.map(selectedRange=>selectedRange.getBoundingClientRect()),selectionTop=rects.length?Math.min(...rects.map(rect=>rect.top)):Math.min(...rangeRects.map(rect=>rect.top)),selectionBottom=rects.length?Math.max(...rects.map(rect=>rect.bottom)):Math.max(...rangeRects.map(rect=>rect.bottom)),margin=Math.max(500,innerHeight),distance=image=>{const rect=image.getBoundingClientRect();return Math.min(Math.abs(rect.bottom-selectionTop),Math.abs(rect.top-selectionBottom))};
    let parent=range.commonAncestorContainer.nodeType===1?range.commonAncestorContainer:range.commonAncestorContainer.parentElement,candidates=[];
    for(let depth=0;parent&&parent!==document.body&&depth<12;depth++,parent=parent.parentElement){
      candidates=deepImages(parent).filter(image=>{
        const rect=image.getBoundingClientRect(),style=getComputedStyle(image);if(rect.width<48||rect.height<48||style.display==='none'||style.visibility==='hidden'||style.opacity==='0')return false;
        return rect.bottom>=selectionTop-margin&&rect.top<=selectionBottom+margin;
      }).sort((a,b)=>distance(a)-distance(b)).slice(0,12);
      if(candidates.length)break;
    }
    if(!candidates.length)for(const root of selectionRoots){
      candidates=deepImages(root).filter(image=>{
        const rect=image.getBoundingClientRect(),style=getComputedStyle(image);if(rect.width<48||rect.height<48||style.display==='none'||style.visibility==='hidden'||style.opacity==='0')return false;
        return rect.bottom>=selectionTop-margin&&rect.top<=selectionBottom+margin;
      }).sort((a,b)=>distance(a)-distance(b)).slice(0,12);
      if(candidates.length)break;
    }
    if(!candidates.length){
      candidates=deepImages(document).filter(image=>{
        const rect=image.getBoundingClientRect(),style=getComputedStyle(image);if(rect.width<64||rect.height<64||style.display==='none'||style.visibility==='hidden'||style.opacity==='0')return false;
        return rect.bottom>=selectionTop-margin&&rect.top<=selectionBottom+margin;
      }).sort((a,b)=>distance(a)-distance(b)).slice(0,12);
    }
    candidates.sort((a,b)=>{const rectA=a.getBoundingClientRect(),rectB=b.getBoundingClientRect();return rectA.top-rectB.top||rectA.left-rectB.left});
    nearbyImageCount=candidates.length;
    // Keep images matched against the live selection. A failed geometry fallback
    // must not erase images already found with Selection.containsNode().
    if(!sourceImages.length&&candidates.length)sourceImages=candidates;
  }
  let missingSelectedImages=0;
  if(hasSelection&&sourceImages.length){
    const replacements=[];
    for(let index=0;index<sourceImages.length;index++){
      const source=sourceImages[index];if(!source.parentNode)continue;
      const rect=source.getBoundingClientRect(),marker=source.ownerDocument.createElement('span');marker.setAttribute('data-miroitier-image-marker',String(index));marker.style.cssText=`display:inline-block;width:${Math.max(1,Math.round(rect.width))}px;height:${Math.max(1,Math.round(rect.height))}px`;
      replacements.push({source,marker,index,url:sourceUrl(source),width:Math.max(1,Math.round(rect.width||source.width||1)),height:Math.max(1,Math.round(rect.height||source.height||1))});source.replaceWith(marker);
    }
    try{fragment.replaceChildren(...ranges.map(selectedRange=>selectedRange.cloneContents()))}
    finally{for(const replacement of replacements)if(replacement.marker.parentNode)replacement.marker.replaceWith(replacement.source)}
    const replacementByIndex=new Map(replacements.map(replacement=>[replacement.index,replacement])),markerCopies=[...fragment.querySelectorAll('[data-miroitier-image-marker]')];
    missingSelectedImages=Math.max(0,sourceImages.length-markerCopies.length);
    for(const marker of markerCopies){
      const replacement=replacementByIndex.get(Number(marker.getAttribute('data-miroitier-image-marker')));if(!replacement)continue;
      const image=document.createElement('img');if(replacement.url)image.setAttribute('src',replacement.url);image.width=replacement.width;image.height=replacement.height;image.style.width=`${replacement.width}px`;image.style.height=`${replacement.height}px`;marker.replaceWith(image);
    }
  }
  if(hasSelection){
    const element=node=>node.nodeType===1?node:node.parentElement,start=element(range.startContainer)?.closest('h1,h2,h3,h4,h5,h6'),end=element(range.endContainer)?.closest('h1,h2,h3,h4,h5,h6');
    if(start&&start===end&&!fragment.querySelector('h1,h2,h3,h4,h5,h6')){const heading=document.createElement(start.tagName.toLowerCase());if(start.hasAttribute('style'))heading.setAttribute('style',start.getAttribute('style'));heading.append(...fragment.childNodes);fragment.append(heading)}
  }
  syncImageCopies();
  fragment.querySelectorAll('picture source').forEach(node=>node.remove());
  const sourceCanvases=sourcesFor('canvas'),copyCanvases=[...fragment.querySelectorAll('canvas')];
  for(let i=0;i<Math.min(sourceCanvases.length,copyCanvases.length);i++){
    try{
      const source=sourceCanvases[i],rect=source.getBoundingClientRect(),image=document.createElement('img');
      image.src=source.toDataURL('image/png');image.width=Math.max(1,Math.round(rect.width||source.width));image.height=Math.max(1,Math.round(rect.height||source.height));
      image.style.width=`${image.width}px`;image.style.height=`${image.height}px`;copyCanvases[i].replaceWith(image);
    }catch(e){}
  }
  const sourceSvgs=sourcesFor('svg'),copySvgs=[...fragment.querySelectorAll('svg')];
  for(let i=0;i<Math.min(sourceSvgs.length,copySvgs.length);i++){
    const source=sourceSvgs[i],rect=source.getBoundingClientRect(),image=document.createElement('img');
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copySvgs[i]));
    image.width=Math.max(1,Math.round(rect.width||source.width.baseVal.value||24));image.height=Math.max(1,Math.round(rect.height||source.height.baseVal.value||24));
    image.style.width=`${image.width}px`;image.style.height=`${image.height}px`;copySvgs[i].replaceWith(image);
  }
  fragment.querySelectorAll('script,style,noscript,template,iframe,object,embed,button,select,textarea').forEach(node=>node.remove());
  fragment.querySelectorAll('input').forEach(input=>{if(input.type==='checkbox')input.replaceWith(document.createTextNode(input.checked?'☑':'☐'));else input.remove()});
  fragment.querySelectorAll('*').forEach(element=>{
    for(const attribute of [...element.attributes]){
      const name=attribute.name.toLowerCase(),value=attribute.value.trim();
      if(name.startsWith('on')||name==='contenteditable'||name==='spellcheck'||((name==='href'||name==='src')&&/^javascript:/i.test(value)))element.removeAttribute(attribute.name);
    }
  });
  syncImageCopies();
  const bodyHtml=fragment.innerHTML,plain=fragment.innerText||fragment.textContent||'',wrap=html=>'<html><body><!--StartFragment-->'+html+'<!--EndFragment--></body></html>';
  const rtfText=value=>Array.from(String(value),character=>{
    const code=character.codePointAt(0);if(character==='\\'||character==='{'||character==='}')return'\\'+character;if(character==='\n')return'\\line ';if(character==='\r')return'';if(code<128)return character;
    const units=code<=0xffff?[code]:[0xd800+((code-0x10000)>>10),0xdc00+((code-0x10000)&1023)];return units.map(unit=>'\\u'+(unit>32767?unit-65536:unit)+'?').join('');
  }).join('');
  let localRtfFiles=[];
  const buildRtf=async(root,files=[])=>{
    let images=0,embedded=0;
    const addPicture=async(blob,width,height,displayWidth=width,displayHeight=height)=>{
      const type=(blob?.type||'').toLowerCase();if(!blob||!['image/png','image/jpeg'].includes(type))return'';
      const bytes=new Uint8Array(await blob.arrayBuffer()),hex=Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join(''),blip=type==='image/png'?'pngblip':'jpegblip';embedded++;
      return'\\pard\\qc{\\pict\\'+blip+'\\picw'+width+'\\pich'+height+'\\picwgoal'+Math.round(displayWidth*15)+'\\pichgoal'+Math.round(displayHeight*15)+' '+hex+'}\\par\n';
    };
    const visit=async node=>{
      if(node.nodeType===3)return rtfText(node.nodeValue||'');if(node.nodeType!==1)return'';
      const tag=node.tagName.toLowerCase();if(tag==='br')return'\\line ';
      if(tag==='img'){
        const file=files[images++];if(file)try{const bitmap=await createImageBitmap(file),width=bitmap.width,height=bitmap.height;bitmap.close();const displayWidth=Math.max(1,node.width||width),displayHeight=Math.max(1,node.height||height);return await addPicture(file,width,height,displayWidth,displayHeight)}catch(e){return''}
        const src=node.getAttribute('src')||'';try{
          const blob=await fetch(src).then(response=>response.ok?response.blob():null),width=Math.max(1,node.naturalWidth||node.width||1),height=Math.max(1,node.naturalHeight||node.height||1),displayWidth=Math.max(1,node.width||width),displayHeight=Math.max(1,node.height||height);
          return await addPicture(blob,width,height,displayWidth,displayHeight);
        }catch(e){return''}
      }
      const children=(await Promise.all([...node.childNodes].map(visit))).join(''),block=/^(p|div|section|article|li|h[1-6]|tr)$/.test(tag),bold=/^(b|strong|h[1-6])$/.test(tag),italic=/^(i|em)$/.test(tag),prefix=tag==='li'?'\\bullet\\tab ':'';
      return(block?'\\pard ':'')+(bold?'\\b ':'')+(italic?'\\i ':'')+prefix+children+(italic?'\\i0 ':'')+(bold?'\\b0 ':'')+(block?'\\par\n':'');
    };
    let content=(await Promise.all([...root.childNodes].map(visit))).join('');
    return{value:'{\\rtf1\\ansi\\deff0\\uc1{\\fonttbl{\\f0 Arial;}}\\viewkind4\\pard\\f0\\fs20 '+content+'}',images,embedded};
  };
  const saveRtfForWord=async()=>{
    if(localRtfFiles.length&&(missingSelectedImages||localRtfFiles.length!==fragment.querySelectorAll('img').length))throw new Error(`${localRtfFiles.length} fichier(s) sélectionné(s) pour ${sourceImages.length} image(s) repérée(s) ; sélectionne exactement la plage voulue puis les fichiers dans le même ordre de haut en bas`);
    const result=await buildRtf(fragment,localRtfFiles);if(!result.embedded)throw new Error('aucune image accessible : importe les fichiers téléchargés depuis Gemini');
    let handle=null;
    if(window.showSaveFilePicker)handle=await window.showSaveFilePicker({suggestedName:'Miroitier-pour-Word.rtf',types:[{description:'Document RTF pour Word',accept:{'application/rtf':['.rtf']}}]});
    const blob=new Blob([result.value],{type:'application/rtf'});
    if(handle){const writable=await handle.createWritable();await writable.write(blob);await writable.close()}
    else{const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='Miroitier-pour-Word.rtf';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
    return result;
  };
  const addSaveRtfAction=toast=>addBookmarkletAction(toast,'Enregistrer un RTF pour Word',async()=>{
    if(!localRtfFiles.length&&!fragment.querySelector('img[src^="data:image/"]')){toast.textContent='Gemini bloque l’accès direct aux images · clique sur Ajouter des images téléchargées';addLocalRtfImagesAction(toast);return}
    toast.textContent='Choisis où enregistrer le fichier RTF…';try{const result=await saveRtfForWord();showBookmarkletStatus(`RTF créé · ${result.embedded} image(s) intégrée(s)${result.embedded<result.images?` · ${result.images-result.embedded} ignorée(s)`:''} · ouvre le fichier dans Word`,7000)}catch(error){const next=showBookmarkletStatus(error?.name==='AbortError'?'Enregistrement annulé':'RTF indisponible : '+(error?.message||String(error)),0);addLocalRtfImagesAction(next);addSaveRtfAction(next)}
  });
  const addLocalRtfImagesAction=toast=>addBookmarkletAction(toast,'Ajouter des images téléchargées',async()=>{
    toast.textContent='Choisis les images téléchargées depuis Gemini…';try{
      let files=[];
      if(window.showOpenFilePicker){const handles=await window.showOpenFilePicker({multiple:true,types:[{description:'Images pour Word',accept:{'image/jpeg':['.jpg','.jpeg'],'image/png':['.png']}}]});files=await Promise.all(handles.map(handle=>handle.getFile()))}
      else files=await new Promise((resolve,reject)=>{const input=document.createElement('input');input.type='file';input.multiple=true;input.accept='image/jpeg,image/png';input.style.cssText='position:fixed;left:-10000px;top:-10000px';input.addEventListener('change',()=>{const chosen=[...input.files];input.remove();resolve(chosen)},{once:true});input.addEventListener('cancel',()=>{input.remove();reject(new DOMException('Sélection annulée','AbortError'))},{once:true});document.body.append(input);input.click()});
      localRtfFiles=files.filter(file=>['image/png','image/jpeg'].includes((file.type||'').toLowerCase()));
      if(!localRtfFiles.length)throw new Error('aucune image PNG ou JPEG sélectionnée');
      if(missingSelectedImages||localRtfFiles.length!==fragment.querySelectorAll('img').length)throw new Error(`${localRtfFiles.length} fichier(s) sélectionné(s) pour ${sourceImages.length} image(s) repérée(s) ; sélectionne exactement la plage voulue puis les fichiers dans le même ordre de haut en bas`);
      toast.textContent=`${localRtfFiles.length} image(s) prête(s) · intégration dans le texte, ordre de haut en bas · clique sur Enregistrer un RTF pour Word`;
      addSaveRtfAction(toast);
    }catch(error){const next=showBookmarkletStatus(error?.name==='AbortError'?'Sélection annulée':'Images locales indisponibles : '+(error?.message||String(error)),0);addLocalRtfImagesAction(next);if(localRtfFiles.length===fragment.querySelectorAll('img').length&&!missingSelectedImages)addSaveRtfAction(next)}
  });
  const geminiImages=sourceImages.filter(image=>{
    try{return /^lh\d+\.(?:googleusercontent\.com|google\.com)$/i.test(new URL(sourceUrl(image),document.baseURI).hostname)&&!!image.closest('button,a')}catch(e){return false}
  });
  const controlLabel=element=>(element.getAttribute('aria-label')||element.title||element.textContent||'').trim();
  const waitForControl=async(find,timeout=5000)=>{
    const deadline=Date.now()+timeout;while(Date.now()<deadline){const match=find();if(match)return match;await new Promise(resolve=>setTimeout(resolve,80))}throw new Error('Gemini n’a pas affiché le contrôle attendu');
  };
  const geminiLightbox=()=>deepQueryAll(document,'[role="dialog"]').find(dialog=>deepQueryAll(dialog,'button').some(button=>/^(?:plus d[’']options|more options)$/i.test(controlLabel(button))));
  const triggerGeminiDownload=async source=>{
    if(!source?.isConnected)throw new Error('image Gemini introuvable dans la page');
    const existing=geminiLightbox();if(existing){const close=deepQueryAll(existing,'button').find(button=>/^(?:fermer|close)$/i.test(controlLabel(button)));if(close){close.click();await waitForControl(()=>!geminiLightbox(),2500)}}
    (source.closest('button')||source.closest('a')||source).click();
    const dialog=await waitForControl(geminiLightbox),options=deepQueryAll(dialog,'button').find(button=>/^(?:plus d[’']options|more options)$/i.test(controlLabel(button)));
    if(!options)throw new Error('menu des options Gemini introuvable');options.click();
    const download=await waitForControl(()=>deepQueryAll(document,'[role="menuitem"]').find(item=>/^(?:télécharger|download)$/i.test(item.textContent.trim())),3000);
    download.click();
  };
  const addGeminiDownloadAction=(toast,index=0)=>{
    if(index>=geminiImages.length)return;
    const label=index===0?`Télécharger ${geminiImages.length} image(s) Gemini`:`Télécharger l’image ${index+1}/${geminiImages.length}`;
    addBookmarkletAction(toast,label,async()=>{
      toast.textContent=`Ouverture de l’image ${index+1}/${geminiImages.length} dans Gemini…`;
      try{
        await triggerGeminiDownload(geminiImages[index]);
        toast.textContent=`Téléchargement demandé pour l’image ${index+1}/${geminiImages.length} · enregistre le JPEG dans la boîte du navigateur`;
        if(index+1<geminiImages.length)addGeminiDownloadAction(toast,index+1);
        else toast.textContent+=` · enregistre toutes les images dans le même dossier, puis clique sur Ajouter des images téléchargées`;
      }catch(error){
        toast.textContent=`Téléchargement Gemini impossible : ${error?.message||String(error)}`;addGeminiDownloadAction(toast,index);
      }
    });
  };
  const captureImages=async()=>{
    syncImageCopies();
    if(!navigator.mediaDevices?.getDisplayMedia)throw new Error('La capture d’onglet n’est pas disponible dans ce navigateur.');
    const stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false,preferCurrentTab:true,selfBrowserSurface:'include'}),track=stream.getVideoTracks()[0],surface=track?.getSettings?.().displaySurface;
    if(surface&&surface!=='browser'){stream.getTracks().forEach(item=>item.stop());throw new Error('Dans le sélecteur, choisis l’onglet du navigateur contenant Gemini.');}
    const video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream;video.style.cssText='position:fixed;left:-10000px;top:-10000px;width:1px;height:1px;opacity:0;pointer-events:none';document.documentElement.append(video);
    const savedX=window.scrollX,savedY=window.scrollY,scrollNodes=new Map(),savedSelection=window.getSelection(),savedRanges=savedSelection?[...Array(savedSelection.rangeCount)].map((_,index)=>savedSelection.getRangeAt(index).cloneRange()):[];
    for(const source of sourceImages)for(let node=source;node&&node.nodeType===1;node=node.parentElement)if((node.scrollHeight>node.clientHeight+1||node.scrollWidth>node.clientWidth+1)&&!scrollNodes.has(node))scrollNodes.set(node,[node.scrollLeft,node.scrollTop]);
    const waitFrame=()=>new Promise(resolve=>{if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(()=>resolve());else requestAnimationFrame(()=>setTimeout(resolve,100))});
    let captured=0;
    try{
      const metadata=video.readyState>=1?Promise.resolve():new Promise(resolve=>video.addEventListener('loadedmetadata',resolve,{once:true}));await video.play();await metadata;
      savedSelection?.removeAllRanges();
      for(let index=0;index<Math.min(sourceImages.length,copyImages.length);index++){
        const source=sourceImages[index],copy=copyImages[index],currentSrc=sourceUrl(source);if(!source.isConnected||!currentSrc||(copy.getAttribute('src')||'').startsWith('data:image/'))continue;
        try{
          source.scrollIntoView({block:'center',inline:'center',behavior:'auto'});await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));await new Promise(resolve=>setTimeout(resolve,120));await waitFrame();
          const rect=source.getBoundingClientRect();if(rect.width<1||rect.height<1||rect.left<0||rect.top<0||rect.right>innerWidth||rect.bottom>innerHeight)continue;
          const scaleX=video.videoWidth/innerWidth,scaleY=video.videoHeight/innerHeight,canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(rect.width*scaleX));canvas.height=Math.max(1,Math.round(rect.height*scaleY));
          const context=canvas.getContext('2d');if(!context)continue;context.drawImage(video,rect.left*scaleX,rect.top*scaleY,rect.width*scaleX,rect.height*scaleY,0,0,canvas.width,canvas.height);
          copy.src=canvas.toDataURL('image/png');copy.removeAttribute('srcset');copy.removeAttribute('sizes');copy.removeAttribute('loading');copy.removeAttribute('decoding');copy.width=Math.max(1,Math.round(rect.width));copy.height=Math.max(1,Math.round(rect.height));copy.style.width=`${copy.width}px`;copy.style.height=`${copy.height}px`;captured++;
        }catch(e){}
      }
    }finally{
      for(const [node,[left,top]] of scrollNodes){node.scrollLeft=left;node.scrollTop=top}window.scrollTo(savedX,savedY);savedSelection?.removeAllRanges();for(const range of savedRanges)try{savedSelection.addRange(range)}catch(e){}video.pause();video.srcObject=null;video.remove();stream.getTracks().forEach(item=>item.stop());
    }
    return captured;
  };
  const copyUpdatedFragment=async()=>{
    syncImageCopies();
    const html=wrap(fragment.innerHTML),item=window.ClipboardItem?new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([plain],{type:'text/plain'})}):null;
    if(navigator.clipboard?.write&&item){await navigator.clipboard.write([item]);return 'API presse-papiers'}
    const previous=window.getSelection(),oldRanges=previous?[...Array(previous.rangeCount)].map((_,index)=>previous.getRangeAt(index).cloneRange()):[],holder=document.createElement('div');holder.contentEditable='true';holder.style.cssText='position:fixed;left:-100000px;top:0;width:1px;height:1px;overflow:hidden';holder.append(fragment.cloneNode(true));document.body.append(holder);
    const copyEvent=event=>{event.clipboardData.setData('text/html',html);event.clipboardData.setData('text/plain',plain);event.preventDefault()};document.addEventListener('copy',copyEvent,{once:true});let ok=false;
    try{const selection=window.getSelection(),target=document.createRange();target.selectNodeContents(holder);selection.removeAllRanges();selection.addRange(target);ok=document.execCommand('copy')}finally{document.removeEventListener('copy',copyEvent);holder.remove();const selection=window.getSelection();selection?.removeAllRanges();for(const range of oldRanges)try{selection.addRange(range)}catch(e){}}
    if(!ok)throw new Error('Le navigateur a refusé la copie après la capture.');return 'repli de copie';
  };
  const prepared=clipboardImageHtml(fragment,{preserveSvgDisplaySize:true,embedRemoteImages:true});
  let copied=false,copyMethod='';
  if(navigator.clipboard&&navigator.clipboard.write&&window.ClipboardItem){
    try{
      const htmlBlob=prepared.then(html=>new Blob([wrap(html)],{type:'text/html'}));
      const item=new ClipboardItem({'text/html':htmlBlob,'text/plain':new Blob([plain],{type:'text/plain'})});
      await navigator.clipboard.write([item]);copied=true;copyMethod='API presse-papiers';
    }catch(e){}
  }
  if(!copied){
    const html=await prepared.catch(()=>bodyHtml),previous=window.getSelection(),oldRange=previous&&previous.rangeCount?previous.getRangeAt(0).cloneRange():null;
    const holder=document.createElement('div');holder.contentEditable='true';holder.style.cssText='position:fixed;left:-100000px;top:0;width:1px;height:1px;overflow:hidden';holder.append(fragment.cloneNode(true));document.body.append(holder);
    const copyEvent=event=>{event.clipboardData.setData('text/html',wrap(html));event.clipboardData.setData('text/plain',plain);event.preventDefault()};
    document.addEventListener('copy',copyEvent,{once:true});
    try{const target=document.createRange();target.selectNodeContents(holder);previous.removeAllRanges();previous.addRange(target);copied=document.execCommand('copy');if(copied)copyMethod='repli de copie'}catch(e){}
    document.removeEventListener('copy',copyEvent);holder.remove();previous.removeAllRanges();if(oldRange)previous.addRange(oldRange);
  }
  const images=[...fragment.querySelectorAll('img')],embedded=images.filter(image=>(image.getAttribute('src')||'').startsWith('data:image/')).length;
  const details=` · ${copyMethod||'méthode inconnue'} · ${plain.length} caractères · ${selectedImageCount} img ${hasSelection?'dans la sélection':'dans le contenu'} · ${nearbyImageCount} proches · ${images.length} exportées · ${embedded}/${images.length} intégrées`;
  const canCapture=!!(navigator.mediaDevices?.getDisplayMedia&&sourceImages.length),needsCapture=embedded<images.length||images.length<sourceImages.length;
  const status=showBookmarkletStatus(copied?'Copié pour Word'+details:'Copie impossible : presse-papiers refusé ou indisponible',copied&&needsCapture&&canCapture?0:copied?6000:5000);
  if(copied&&images.length){addSaveRtfAction(status);addLocalRtfImagesAction(status);if(geminiImages.length)addGeminiDownloadAction(status)}
  if(copied&&needsCapture&&canCapture)addBookmarkletAction(status,'Capturer les images de l’onglet',async()=>{
    status.textContent='Choisis cet onglet dans le sélecteur de capture…';
    try{
      const count=await captureImages(),capturedImages=syncImageCopies(),nowEmbedded=capturedImages.filter(image=>(image.getAttribute('src')||'').startsWith('data:image/')).length;
      const next=showBookmarkletStatus(count?`${count} image(s) capturée(s) · ${nowEmbedded}/${capturedImages.length} image(s) PNG prêtes · clique pour copier puis recolle dans Word.`:`Aucune image capturée · vérifie que tu as choisi cet onglet et que chaque image tient dans la fenêtre.`,0);
      if(count){addSaveRtfAction(next);addLocalRtfImagesAction(next)}
      if(count)addBookmarkletAction(next,'Copier les captures pour Word',async()=>{next.textContent='Copie des captures…';try{const method=await copyUpdatedFragment();showBookmarkletStatus(`Copié pour Word · ${method} · ${plain.length} caractères · ${nowEmbedded}/${capturedImages.length} images intégrées`,6000)}catch(error){showBookmarkletStatus('Copie des captures impossible : '+(error?.message||String(error)),6000)}});
    }catch(error){showBookmarkletStatus('Capture annulée ou impossible : '+(error?.message||String(error)),6000)}
  });
})().catch(error=>{try{console.error('Miroitier bookmarklet:',error)}catch(e){}showBookmarkletStatus('Erreur du bookmarklet : '+(error?.message||String(error)),6000)});
