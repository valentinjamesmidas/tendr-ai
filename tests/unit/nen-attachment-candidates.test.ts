import {describe,expect,it} from 'vitest';
import {findAttachmentCandidates} from '../../worker/nen-attachment-candidates';
import {nenAttachmentCandidateLimit, type SourceDocument} from '../../packages/schemas/src/index';

const part=(content:string, locator='Strana 4', id='F1.1', version='sha256-original'):SourceDocument=>({content,locator,id,version,name:'Krycí list.pdf'});
// Paraphrased regression fixtures: they preserve the relevant contrast, not the original documents' wording.
const tdocQualification='Dodavatel předloží v nabídce doklady k prokázání splnění kvalifikace.';
const tdocInsurance='Kopii pojistné smlouvy předloží vybraný dodavatel po výběru před podpisem smlouvy, nikoli v nabídce.';
const spuCover='Nabídka musí obsahovat vyplněný krycí list dle přílohy č. 1.';
const spuSignature='Krycí list není třeba v nabídce samostatně elektronicky podepisovat.';

describe('attachment review candidates',()=>{
 it('keeps the T-DOC qualification mention, not post-selection insurance',()=>{
  expect(findAttachmentCandidates([part(`${tdocQualification} ${tdocInsurance}`)]))
   .toEqual([{documentId:'F1.1',version:'sha256-original',locator:'Strana 4',quote:tdocQualification}]);
 });
 it('keeps the SPÚ cover sheet, not a separate signature requirement',()=>{
  expect(findAttachmentCandidates([part(`${spuCover} ${spuSignature}`)]).map(item=>item.quote)).toEqual([spuCover]);
 });
 it('omits a filename-only clue, an optional attachment, and a negative instruction',()=>{
  const text='Zadávací podmínky. Dodavatel může předložit v nabídce čestné prohlášení. Dodavatel nepřikládá k nabídce kopii pojistné smlouvy.';
  expect(findAttachmentCandidates([part(text)])).toEqual([]);
 });
 it('preserves the literal quote, avoids overlapping duplicates, and bounds the scan and result',()=>{
  const entries = Array.from({length:18},(_,index)=>part(tdocQualification,'Strana 4',`F${index}.1`,`version-${index}`));
  expect(findAttachmentCandidates([entries[0],{...entries[0],id:'F1.2'},...entries.slice(1)])).toHaveLength(nenAttachmentCandidateLimit);
  expect(findAttachmentCandidates([part('x'.repeat(140_001)),part(spuCover)])).toEqual([]);
  expect(findAttachmentCandidates([part(`${tdocQualification.slice(0,-1)} ${'x'.repeat(330)}.`)])).toEqual([]);
 });
});

describe('local source context and positive/negative clause boundaries',()=>{
 it('inherits a named list context only inside the same section and page',()=>{
  const header='Účastník zachová pořadí dokumentů uvedené v těchto pokynech pro zpracování nabídky:';
  const page=part(`${header} 1. Vyplněný krycí list dle přílohy č. 1. 2. PODMÍNKY PO VÝBĚRU Dodavatel doplní návrh smlouvy před jejím podpisem.`);
  expect(findAttachmentCandidates([page])).toEqual([expect.objectContaining({quote:expect.stringContaining('přílohy č. 1'),supportingQuote:expect.stringContaining('pro zpracování nabídky:')})]);
  expect(findAttachmentCandidates([part(header),part('Vyplněný krycí list dle přílohy č. 1.','Strana 5','F1.2')])).toEqual([]);
 });

 it('retains the limited waiver only as part of a positive declaration, hard-rejects unrelated negative conditions',()=>{
  const declaration='Pro splnění základní způsobilosti účastník vyplní čestné prohlášení a vloží jej do své nabídky (dokument nemusí být podepsán).';
  const refusal='Dodavatel nemusí přiložit k nabídce čestné prohlášení (dokument nemusí být podepsán).';
  expect(findAttachmentCandidates([part(declaration)]).map(item=>item.quote)).toEqual([declaration]);
  expect(findAttachmentCandidates([part(refusal)])).toEqual([]);
 });

 it('returns a register condition verbatim and never creates two simultaneous alternative proof tasks',()=>{
  const proof='Účastník prokáže splnění profesní způsobilosti doložením: a) výpisu z obchodního rejstříku, pokud právní předpis zápis vyžaduje; b) případných dokladů jiné osoby.';
  expect(findAttachmentCandidates([part(proof)])).toEqual([expect.objectContaining({condition:'conditional',quote:expect.stringContaining('pokud právní předpis')})]);
 });

 it('preserves direct contract format support with no competing amendment candidate',()=>{
  const contract='Účastník doplní a předloží v nabídce návrh smlouvy.';
  const format='Zadavatel požaduje, aby součástí nabídky bylo i znění kupní smlouvy ve formátu .doc/.docx.';
  const newer={...part('Dodavatel předloží v nabídce nový návrh smlouvy.','Strana 1','F2.1','new'),kind:'clarification' as const};
  const items=findAttachmentCandidates([newer,part(`${contract} ${format}`)]);
  expect(items).toHaveLength(1);
  expect([items[0].quote,items[0].supportingQuote]).toEqual(expect.arrayContaining([contract,format]));
  expect(items[0].version).toBe('sha256-original'); // This is a cited version, not a claim that it is active.
 });
});

it('does not turn a generic option to replace some evidence into a standalone requirement',()=>{
 const optional='Dodavatel je oprávněn v nabídce nahradit předložení některých dokladů čestným prohlášením.';
 const required='Dodavatel je povinen do nabídky předložit písemné čestné prohlášení, že návrh smlouvy plně akceptuje.';
 expect(findAttachmentCandidates([part(`${optional} ${required}`)]).map(item=>item.quote)).toEqual([required]);
 expect(findAttachmentCandidates([part('V nabídce lze nahradit některé doklady čestným prohlášením.')])).toEqual([]);
});
