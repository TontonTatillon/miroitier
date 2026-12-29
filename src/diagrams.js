/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Miroitier — Copyright (C) 2026 Adrien LANGLOIS */
let mermaidEngine,mermaidId=0,mermaidTimer;
let diagramQueue=Promise.resolve();
const diagramZoomMax=4000;
const diagramImages=new Map();
const darkDiagramTheme=()=>getComputedStyle(document.documentElement).colorScheme==='dark';
let diagramNavigationWatcher=false,diagramResizeObserver;

function refreshDiagramNavigation(){
  document.querySelectorAll('.diagram-viewport').forEach(viewport=>viewport.refreshDiagram?.());
}

function watchDiagramNavigation(){
  if(diagramNavigationWatcher)return;
  diagramNavigationWatcher=true;
  if(typeof ResizeObserver==='function'){
    const pane=document.getElementById('right');
    if(pane){diagramResizeObserver=new ResizeObserver(refreshDiagramNavigation);diagramResizeObserver.observe(pane)}
  }
  window.addEventListener('resize',refreshDiagramNavigation,{passive:true});
  document.addEventListener('miroitier-layout',refreshDiagramNavigation);
}

function diagramButton(label,text,className){
  const button=document.createElement('button');
  button.type='button';button.className=className;button.textContent=text;
  button.title=label;button.setAttribute('aria-label',label);
  return button;
}

function openDiagramFullscreen(sourceImage,initialZoom,opener){
  const dialog=document.createElement('dialog');dialog.className='diagram-fullscreen';
  dialog.setAttribute('aria-label','Diagramme Mermaid en plein écran');
  const panel=document.createElement('section');panel.className='diagram-fullscreen-panel';
  const loading=document.createElement('p');loading.textContent='Ouverture du diagramme…';
  panel.append(loading);dialog.append(panel);document.body.append(dialog);
  const image=document.createElement('img');image.alt=sourceImage.alt;
  let rendered=false;
  const render=()=>{
    if(!dialog.open||rendered)return;
    rendered=true;
    addDiagramNavigation(panel,image,{fullscreen:true,initialZoom,onClose:()=>dialog.close()});
    document.dispatchEvent(new Event('miroitier-layout'));
  };
  image.onload=render;
  image.onerror=()=>{if(dialog.open){loading.textContent='Impossible d’afficher le diagramme.'}};
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>{
    dialog.remove();
    if(opener?.isConnected)opener.focus();
  });
  dialog.addEventListener('cancel',event=>{event.preventDefault();dialog.close()});
  dialog.showModal();
  image.src=sourceImage.src;
  if(image.complete&&image.naturalWidth)render();
}

function addDiagramNavigation(target,image,options={}){
  const fullscreen=!!options.fullscreen;
  const toolbar=document.createElement('div');
  toolbar.className='diagram-controls';toolbar.setAttribute('role','group');
  toolbar.setAttribute('aria-label','Navigation du diagramme Mermaid');
  const zoomOut=diagramButton('Réduire le diagramme','−','diagram-zoom-out');
  const zoomIn=diagramButton('Agrandir le diagramme','+','diagram-zoom-in');
  const fit=diagramButton('Ajuster à la fenêtre','Ajuster','diagram-fit');
  const label=document.createElement('label');label.className='diagram-zoom';
  const caption=document.createElement('span');caption.textContent='Zoom';
  const range=document.createElement('input');range.type='range';range.min='1';range.max=String(diagramZoomMax);range.step='1';range.value='100';
  range.setAttribute('aria-label','Zoom du diagramme');
  const value=document.createElement('output');value.className='diagram-zoom-value';value.value='100 %';value.textContent='100 %';
  label.append(caption,range,value);toolbar.append(zoomOut,label,zoomIn,fit);
  if(fullscreen)toolbar.append(diagramButton('Quitter le plein écran','Quitter','diagram-fullscreen-close'));
  else toolbar.append(diagramButton('Afficher le diagramme en plein écran','Plein écran','diagram-fullscreen-open'));

  const viewport=document.createElement('div');
  viewport.className='diagram-viewport';viewport.tabIndex=0;
  viewport.setAttribute('role','region');viewport.setAttribute('aria-label','Zone de navigation du diagramme Mermaid');
  const stage=document.createElement('div');stage.className='diagram-stage';
  image.draggable=false;image.style.maxWidth='none';
  stage.append(image);viewport.append(stage);target.replaceChildren(toolbar,viewport);

  const naturalWidth=image.naturalWidth||1,naturalHeight=image.naturalHeight||1;
  let zoom=100,fitWindow=false,drag=null;
  const applyZoom=(requested,fitToWindow=false,resetPosition=false)=>{
    const width=viewport.clientWidth;if(!width)return;
    const oldWidth=Math.max(viewport.scrollWidth,width),oldHeight=Math.max(viewport.scrollHeight,viewport.clientHeight);
    const centerX=viewport.scrollLeft+viewport.clientWidth/2,centerY=viewport.scrollTop+viewport.clientHeight/2;
    const widthScale=Math.min(1,width/naturalWidth);
    let next=Math.max(1,Math.min(diagramZoomMax,Math.round(requested)));
    if(fitToWindow){
      const maxHeight=fullscreen?Math.max(1,viewport.clientHeight):Math.min(window.innerHeight*.65,560);
      const fitScale=Math.min(width/naturalWidth,maxHeight/naturalHeight);
      next=Math.max(1,Math.min(diagramZoomMax,Math.floor(fitScale/widthScale*100)));
    }
    zoom=next;fitWindow=fitToWindow;
    range.value=String(zoom);value.value=zoom+' %';value.textContent=zoom+' %';
    image.style.width=Math.max(1,Math.round(naturalWidth*widthScale*zoom/100))+'px';
    if(resetPosition){viewport.scrollLeft=0;viewport.scrollTop=0}
    else{
      viewport.scrollLeft=Math.max(0,centerX/oldWidth*Math.max(viewport.scrollWidth,width)-viewport.clientWidth/2);
      viewport.scrollTop=Math.max(0,centerY/oldHeight*Math.max(viewport.scrollHeight,viewport.clientHeight)-viewport.clientHeight/2);
    }
  };
  viewport.refreshDiagram=()=>applyZoom(zoom,fitWindow);
  zoomOut.addEventListener('click',()=>applyZoom(Math.max(1,Math.min(zoom-1,Math.round(zoom/1.2)))));
  zoomIn.addEventListener('click',()=>applyZoom(Math.min(diagramZoomMax,Math.max(zoom+1,Math.round(zoom*1.2)))));
  range.addEventListener('input',()=>applyZoom(Number(range.value)));
  fit.addEventListener('click',()=>applyZoom(zoom,true,true));
  if(fullscreen)toolbar.querySelector('.diagram-fullscreen-close').addEventListener('click',options.onClose);
  else toolbar.querySelector('.diagram-fullscreen-open').addEventListener('click',event=>openDiagramFullscreen(image,zoom,event.currentTarget));

  viewport.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch'||event.button!==0||viewport.scrollWidth<=viewport.clientWidth&&viewport.scrollHeight<=viewport.clientHeight)return;
    const bounds=viewport.getBoundingClientRect();
    if(event.clientX>=bounds.left+viewport.clientWidth||event.clientY>=bounds.top+viewport.clientHeight)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
    viewport.classList.add('is-panning');viewport.setPointerCapture(event.pointerId);event.preventDefault();
  });
  viewport.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return;
    viewport.scrollLeft=drag.left-(event.clientX-drag.x);viewport.scrollTop=drag.top-(event.clientY-drag.y);event.preventDefault();
  });
  const endPan=()=>{drag=null;viewport.classList.remove('is-panning')};
  viewport.addEventListener('pointerup',endPan);viewport.addEventListener('pointercancel',endPan);viewport.addEventListener('lostpointercapture',endPan);
  watchDiagramNavigation();applyZoom(options.initialZoom||100,false,true);
}

function diagramError(target,code){
  const fallback=document.createElement('pre');fallback.textContent=code;
  const message=document.createElement('p');message.textContent='Diagramme Mermaid non valide.';
  target.replaceChildren(message,fallback);
}

function renderDiagram(target,code){
  const dark=darkDiagramTheme(),key=JSON.stringify([dark,code]);
  target.dataset.diagramRequest=key;
  diagramQueue=diagramQueue.then(async()=>{
    const current=()=>target.isConnected&&!target.closest('[hidden]')&&target.dataset.diagramRequest===key&&dark===darkDiagramTheme();
    if(!current())return;
    try{
      let url=diagramImages.get(key);
      if(!url){
        mermaidEngine??=loadMermaid();
        mermaidEngine.initialize({
          startOnLoad:false,theme:dark?'dark':'default',securityLevel:'strict',
          htmlLabels:false,suppressErrorRendering:true,logLevel:'fatal',
          secure:['secure','securityLevel','startOnLoad','maxTextSize','suppressErrorRendering','maxEdges','htmlLabels','themeCSS','flowchart','logLevel'],
        });
        const {svg}=await mermaidEngine.render('miroitier-diagram-'+(++mermaidId),code);
        url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
        diagramImages.set(key,url);
        if(diagramImages.size>20)diagramImages.delete(diagramImages.keys().next().value);
      }
      if(!current())return;
      const image=document.createElement('img');
      image.alt='Diagramme Mermaid';
      image.onload=()=>{
        if(!current())return;
        if(target.closest('figure.mermaid-block'))addDiagramNavigation(target,image);
        else target.replaceChildren(image);
        document.dispatchEvent(new Event('miroitier-layout'));
      };
      image.onerror=()=>{if(current())diagramError(target,code)};
      image.src=url;
    }catch{
      if(!current())return;
      diagramError(target,code);
    }
  });
  return diagramQueue;
}

function renderDiagrams(root){
  clearTimeout(mermaidTimer);
  if(!root.querySelector('figure.mermaid-block[data-mermaid]'))return;
  mermaidTimer=setTimeout(()=>{
    root.querySelectorAll('figure.mermaid-block[data-mermaid]').forEach(block=>{
      renderDiagram(block.querySelector('.diagram-preview'),block.dataset.mermaid);
    });
  },150);
}
