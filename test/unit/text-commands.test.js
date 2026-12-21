const test=require('node:test');
const assert=require('node:assert/strict');
const {toggleMarkdownWrap}=require('../../src/text-commands.js');

test('un marqueur inline entoure le texte sélectionné et garde les espaces à l’extérieur',()=>{
  const r=toggleMarkdownWrap('avant mot après',6,10,'~~');
  assert.equal(r.value,'avant ~~mot~~ après');
  assert.equal(r.value.slice(r.start,r.end),'~~mot~~');
  assert.equal(r.wrapped,false);
});

test('le même bouton retire son marqueur au lieu de créer un format imbriqué',()=>{
  const first=toggleMarkdownWrap('avant mot après',6,10,'~~');
  const second=toggleMarkdownWrap(first.value,first.start,first.end,'~~');
  assert.equal(second.value,'avant mot après');
  assert.equal(second.value.slice(second.start,second.end),'mot');
  assert.equal(second.wrapped,true);
});

test('gras, italique, barré et code inline se basculent sans perdre les espaces',()=>{
  for(const marker of ['**','*','~~','`']){
    const first=toggleMarkdownWrap('a  mot  b',3,8,marker);
    assert.equal(first.value,`a  ${marker}mot${marker}  b`,marker);
    const second=toggleMarkdownWrap(first.value,first.start,first.end,marker);
    assert.equal(second.value,'a  mot  b',marker);
  }
});

test('une sélection vide insère un espace réservé formaté',()=>{
  const r=toggleMarkdownWrap('avant après',5,5,'**');
  assert.equal(r.value,'avant**texte** après');
  assert.equal(r.value.slice(r.start,r.end),'**texte**');
});

test('une sélection partiellement marquée est enveloppée, pas supprimée',()=>{
  const r=toggleMarkdownWrap('a ~mot~ b',2,6,'~~');
  assert.equal(r.value,'a ~~~mot~~~ b');
  assert.equal(r.wrapped,false);
});
