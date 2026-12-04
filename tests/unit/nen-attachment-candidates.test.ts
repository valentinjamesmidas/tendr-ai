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
  const header='Nabídka musí obsahovat následující přílohy:';
  const page=part(`${header} 1. Vyplněný krycí list dle přílohy č. 1. 2. PODMÍNKY PO VÝBĚRU Dodavatel doplní návrh smlouvy před jejím podpisem.`);
  expect(findAttachmentCandidates([page])).toEqual([expect.objectContaining({quote:expect.stringContaining('přílohy č. 1'),supportingQuote:header})]);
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

describe('synthetic offer sections and cover-sheet roles',()=>{
 it('requires explicit proof of the cover itself, not its price or contact fields',()=>{
  const direct='Nabídka musí obsahovat vyplněný krycí list.';
  const inside='Dodavatel uvede v krycím listu nabídky celkovou cenu a kontakt.';
  const price='Dodavatel musí v nabídce uvést cenu v krycím listu nabídky.';
  const membership='Krycí list je povinnou součástí nabídky.';
  expect(findAttachmentCandidates([part(inside+' '+price)])).toEqual([]);
  expect(findAttachmentCandidates([part(inside+' '+direct)]).map(item=>item.quote)).toEqual([direct]);
  expect(findAttachmentCandidates([part(membership)]).map(item=>item.quote)).toEqual([membership]);
 });

 it('finds two terse named items only with the explicit mandatory same-page heading',()=>{
  const heading='Povinné součásti nabídky:';
  const ask=part(heading+' 1. Krycí list; 2. Návrh smlouvy.');
  const result=findAttachmentCandidates([ask]);
  expect(result).toHaveLength(2);
  expect(result.map(item=>item.quote)).toEqual(['1. Krycí list;','2. Návrh smlouvy.']);
  expect(result.every(item=>item.supportingQuote===heading&&ask.content.includes(item.quote))).toBe(true);
 });

 it('does not promote bare attachment names in optional lists, examples or unmarked prose',()=>{
  for(const sentence of [
   'Doporučené přílohy: 1. Krycí list; 2. Návrh smlouvy.',
   'Příklady: Nabídka musí obsahovat: 1. Krycí list; 2. Návrh smlouvy.',
   'Příklad: Nabídka musí obsahovat vyplněný krycí list.',
   'Ukázka nabídky – Nabídka musí obsahovat vyplněný krycí list.',
   'Nabídka může být řazena v souladu s následujícím členěním: 1. Krycí list; 2. Návrh smlouvy.',
   'Povinné součásti nabídky: Krycí list a návrh smlouvy.',
   'Povinné součásti nabídky: 1. Ukázkový vzor smlouvy.',
   'Povinné součásti nabídky: 1. Jméno a telefon v krycím listu nabídky.',
  ])expect(findAttachmentCandidates([part(sentence)]),sentence).toEqual([]);
 });

 it('stops scope at a different stage, optional subsection, or proxy qualification branch',()=>{
  const heading='Povinné přílohy nabídky: 1. Krycí list;';
  for(const next of [
   'Volitelné vzory: 2. Návrh smlouvy.',
   'Doklady po výběru: 2. Návrh smlouvy.',
   'Prokazování kvalifikace prostřednictvím jiné osoby: 2. Návrh smlouvy.',
   '2. Návrh smlouvy pouze při zastoupení.',
  ])expect(findAttachmentCandidates([part(heading+' '+next)]).map(item=>item.quote),next).toEqual(['1. Krycí list;']);
 });

 it('suppresses an explicitly withdrawn neighboring item but does not infer a cross-document change',()=>{
  const heading='Nabídka musí obsahovat tyto přílohy:';
  const list=heading+' • Krycí list; • Návrh smlouvy.';
  const withdrawal='Požadavek na návrh smlouvy se tímto ruší.';
  expect(findAttachmentCandidates([part(list+' '+withdrawal)]).map(item=>item.quote)).toEqual(['• Krycí list;']);
  const amendment={...part(withdrawal,'Strana 1','F2.1','new'),kind:'clarification' as const};
  expect(findAttachmentCandidates([part(list),amendment]).map(item=>item.quote)).toEqual(['• Krycí list;','• Návrh smlouvy.']);
 });
});
