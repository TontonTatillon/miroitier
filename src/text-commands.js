/* SPDX-License-Identifier: GPL-3.0-or-later */
/* Miroitier — Copyright (C) 2026 Adrien LANGLOIS — voir LICENSE.md */
function toggleMarkdownWrap(value,start,end,delimiter,placeholder='texte'){
  value=String(value);delimiter=String(delimiter);
  let a=Math.max(0,Math.min(value.length,start|0)),b=Math.max(0,Math.min(value.length,end|0));
  if(a>b)[a,b]=[b,a];
  const selected=value.slice(a,b);
  let leading=(selected.match(/^[ \t]*/)||[''])[0],trailing=(selected.match(/[ \t]*$/)||[''])[0];
  let core=selected.slice(leading.length,selected.length-trailing.length);
  if(!core){leading=selected;trailing='';core=placeholder}
  const wrapped=core.length>=delimiter.length*2&&core.startsWith(delimiter)&&core.endsWith(delimiter);
  const content=wrapped?core.slice(delimiter.length,-delimiter.length):delimiter+core+delimiter;
  const replacement=leading+content+trailing;
  return {value:value.slice(0,a)+replacement+value.slice(b),start:a+leading.length,end:a+leading.length+content.length,wrapped};
}
if(typeof module!=='undefined'&&module.exports)module.exports={toggleMarkdownWrap};
