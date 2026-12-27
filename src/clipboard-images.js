/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Miroitier — Copyright (C) 2026 Adrien LANGLOIS — voir LICENSE.md */
/* Prépare les images temporaires et SVG pour les presse-papiers HTML de Word. */
async function clipboardImageHtml(html,{preserveSvgDisplaySize=false,embedRemoteImages=false}={}){
  const box=html&&html.nodeType===1?html:document.createElement('div');if(box!==html)box.innerHTML=html;
  const dataUrl=blob=>new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>resolve('');r.readAsDataURL(blob)});
  const raster=async(src,scale=1)=>{
    const image=new Image();image.src=src;try{await image.decode()}catch(e){return ''}
    const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;if(!width||!height)return '';
    scale=Math.min(scale,8192/Math.max(width,height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.ceil(width*scale));canvas.height=Math.max(1,Math.ceil(height*scale));
    const ctx=canvas.getContext('2d');if(!ctx)return '';ctx.drawImage(image,0,0,canvas.width,canvas.height);try{return canvas.toDataURL('image/png')}catch(e){return ''}
  };
  const embed=async(image,blob)=>{
    const type=(blob.type||'').toLowerCase();
    if(type==='image/png'||type==='image/jpeg'){const embedded=await dataUrl(blob);if(embedded)image.src=embedded}
    else if(type.startsWith('image/')){const objectUrl=URL.createObjectURL(blob);try{const png=await raster(objectUrl,type==='image/svg+xml'?5:1);if(png)image.src=png}finally{URL.revokeObjectURL(objectUrl)}}
    else{const embedded=await dataUrl(blob);if(embedded)image.src=embedded}
  };
  for(const image of box.querySelectorAll('img')){
    const src=image.getAttribute('src')||'';
    if(src.startsWith('blob:')){
      try{
        const blob=await fetch(src).then(r=>r.ok?r.blob():null);if(blob)await embed(image,blob);
      }catch(e){}
    }else if(embedRemoteImages&&/^https?:\/\//i.test(src)){
      try{
        const blob=await fetch(src,{mode:'cors',credentials:'same-origin',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.blob():null);if(blob&&/^image\//i.test(blob.type))await embed(image,blob);
      }catch(e){}
    }else if(/^data:image\/(?:svg\+xml|svg)(?:;|,)/i.test(src)){
      const width=Math.max(1,image.width||image.naturalWidth),height=Math.max(1,image.height||image.naturalHeight),png=await raster(src,5);
      if(png){image.src=png;if(!preserveSvgDisplaySize){const displayScale=image.hasAttribute('data-math-export')?1:Math.min(680/width,540/height);image.width=Math.round(width*Math.max(1,displayScale));image.height=Math.round(height*Math.max(1,displayScale))}}
    }
  }
  return box.innerHTML;
}
