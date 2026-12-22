/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Miroitier — Copyright (C) 2026 Adrien LANGLOIS */
let mermaidEngine,mermaidId=0,mermaidTimer;
let diagramQueue=Promise.resolve();
const diagramImages=new Map();
const darkDiagramTheme=()=>getComputedStyle(document.documentElement).colorScheme==='dark';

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
      image.alt='Diagramme Mermaid';image.src=url;
      target.replaceChildren(image);
      document.dispatchEvent(new Event('miroitier-layout'));
    }catch{
      if(!current())return;
      const fallback=document.createElement('pre');
      fallback.textContent=code;
      const message=document.createElement('p');
      message.textContent='Diagramme Mermaid non valide.';
      target.replaceChildren(message,fallback);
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
