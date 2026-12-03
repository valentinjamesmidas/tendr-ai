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
