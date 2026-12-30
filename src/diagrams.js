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

function diagramAspectRatio(image){
  try{
    const source=decodeURIComponent(image.src.slice(image.src.indexOf(',')+1));
    const viewBox=source.match(/\bviewBox\s*=\s*(["'])(.*?)\1/i)?.[2].trim().split(/[\s,]+/).map(Number);
    if(viewBox?.length===4&&viewBox[2]>0&&viewBox[3]>0)return viewBox[2]/viewBox[3];
  }catch{}
  return (image.naturalWidth||1)/(image.naturalHeight||1);
}

let diagramScrollbarThickness;
function getDiagramScrollbarThickness(){
  if(diagramScrollbarThickness!==undefined)return diagramScrollbarThickness;
  const probe=document.createElement('div');
  probe.style.cssText='position:fixed;left:-100px;top:-100px;width:100px;height:100px;overflow:scroll;visibility:hidden';
  document.body.append(probe);diagramScrollbarThickness=probe.offsetHeight-probe.clientHeight;probe.remove();
  return diagramScrollbarThickness;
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
  const fitFrameWidth=diagramButton('Ajuster en largeur dans le cadre prévu','↔','diagram-fit-frame-width');
  const fitFrameHeight=diagramButton('Ajuster en hauteur dans le cadre prévu','↕','diagram-fit-frame-height');
  const fitScreenHeight=diagramButton('Ajuster en hauteur à toute la fenêtre','↟↡','diagram-fit-screen-height');
  const fitScreenWidth=diagramButton('Ajuster en largeur à toute la fenêtre','','diagram-fit-screen-width');
  const leftArrow=document.createElement('span');leftArrow.textContent='↞';leftArrow.setAttribute('aria-hidden','true');
  const rightArrow=document.createElement('span');rightArrow.textContent='↠';rightArrow.setAttribute('aria-hidden','true');
  fitScreenWidth.append(leftArrow,rightArrow);
  const label=document.createElement('label');label.className='diagram-zoom';
  const caption=document.createElement('span');caption.textContent='Zoom';
  const range=document.createElement('input');range.type='range';range.min='1';range.max=String(diagramZoomMax);range.step='1';range.value='100';
  range.setAttribute('aria-label','Zoom du diagramme');
  const value=document.createElement('output');value.className='diagram-zoom-value';value.value='100 %';value.textContent='100 %';
  label.append(caption,range,value);toolbar.append(zoomOut,label,zoomIn,fitFrameWidth,fitFrameHeight,fitScreenHeight,fitScreenWidth);
  if(fullscreen)toolbar.append(diagramButton('Quitter le plein écran','Quitter','diagram-fullscreen-close'));
  else toolbar.append(diagramButton('Afficher le diagramme en plein écran','Plein écran','diagram-fullscreen-open'));

  const viewport=document.createElement('div');
  viewport.className='diagram-viewport';viewport.tabIndex=0;
  viewport.setAttribute('role','region');viewport.setAttribute('aria-label','Zone de navigation du diagramme Mermaid');
  const stage=document.createElement('div');stage.className='diagram-stage';
  image.draggable=false;image.style.maxWidth='none';
  stage.append(image);viewport.append(stage);target.replaceChildren(toolbar,viewport);

  const naturalWidth=image.naturalWidth||1,naturalHeight=image.naturalHeight||1;
  let zoom=100,fitMode=null,drag=null;
  const applyZoom=(requested,mode=null,resetPosition=false)=>{
    const width=viewport.clientWidth;
    if(!width){zoom=Math.max(1,Math.min(diagramZoomMax,Math.round(requested)));fitMode=mode;return}
    const oldWidth=Math.max(viewport.scrollWidth,width),oldHeight=Math.max(viewport.scrollHeight,viewport.clientHeight);
    const centerX=viewport.scrollLeft+viewport.clientWidth/2,centerY=viewport.scrollTop+viewport.clientHeight/2;
    const widthScale=Math.min(1,width/naturalWidth);
    let next=Math.max(1,Math.min(diagramZoomMax,Math.round(requested)));
    if(mode==='frame-width'){
      next=Math.max(1,Math.min(diagramZoomMax,Math.floor(width/(naturalWidth*widthScale)*100)));
    }else if(mode==='frame-height'){
      let frameHeight=fullscreen?viewport.clientHeight:Math.max(1,Math.min(window.innerHeight*.65,560)-2);
      if(naturalWidth*frameHeight/naturalHeight>width)frameHeight=Math.max(1,frameHeight-getDiagramScrollbarThickness());
      next=Math.max(1,Math.min(diagramZoomMax,Math.floor(frameHeight/(naturalHeight*widthScale)*100)));
    }else if(mode==='screen-width'){
      next=Math.max(1,Math.min(diagramZoomMax,Math.floor(window.innerWidth/(naturalWidth*widthScale)*100)));
    }else if(mode==='screen-height'){
      const screenHeight=document.querySelector('main')?.clientHeight||window.innerHeight;
      next=Math.max(1,Math.min(diagramZoomMax,Math.floor(screenHeight/(naturalHeight*widthScale)*100)));
    }
    zoom=next;fitMode=mode;
    range.value=String(zoom);value.value=zoom+' %';value.textContent=zoom+' %';
    image.style.width=Math.max(1,Math.round(naturalWidth*widthScale*zoom/100))+'px';
    if(resetPosition){viewport.scrollLeft=0;viewport.scrollTop=0}
    else{
      viewport.scrollLeft=Math.max(0,centerX/oldWidth*Math.max(viewport.scrollWidth,width)-viewport.clientWidth/2);
      viewport.scrollTop=Math.max(0,centerY/oldHeight*Math.max(viewport.scrollHeight,viewport.clientHeight)-viewport.clientHeight/2);
    }
  };
  viewport.refreshDiagram=()=>applyZoom(zoom,fitMode);
  zoomOut.addEventListener('click',()=>applyZoom(Math.max(1,Math.min(zoom-1,Math.round(zoom/1.2)))));
  zoomIn.addEventListener('click',()=>applyZoom(Math.min(diagramZoomMax,Math.max(zoom+1,Math.round(zoom*1.2)))));
  range.addEventListener('input',()=>applyZoom(Number(range.value)));
  fitFrameWidth.addEventListener('click',()=>applyZoom(zoom,'frame-width',true));
  fitFrameHeight.addEventListener('click',()=>applyZoom(zoom,'frame-height',true));
  fitScreenHeight.addEventListener('click',()=>applyZoom(zoom,'screen-height',true));
  fitScreenWidth.addEventListener('click',()=>applyZoom(zoom,'screen-width',true));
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
  let initialFitMode=options.initialFitMode;
  if(!fullscreen&&!initialFitMode)initialFitMode=diagramAspectRatio(image)<1?'screen-height':'frame-width';
  watchDiagramNavigation();applyZoom(options.initialZoom||100,initialFitMode,true);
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
