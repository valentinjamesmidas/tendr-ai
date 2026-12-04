import {describe,expect,it} from 'vitest';
import type {NenAnalysis} from '../../packages/schemas/src/index';
import {buildOfferReviewHandoff,maxReviewHandoffBytes,offerReviewItems} from '../../apps/web/src/offer-review-handoff';

const generatedAt='2026-12-03T22:00:00Z';
const quote='Předložte průkaz. <img src="/literal">\nPodpis & razítko.';
const quoted='  | '+quote.replaceAll('\n','\n  | ');
const finding:NenAnalysis['findings'][number]={
 id:'f1',title:'Podepsat formulář',category:'submission',severity:'high',requirement:'Použijte původní formulář.',
 impact:'Hrozí neúplnost.',action:'Ověřte předepsaný podpis.',
 evidence:[{documentId:'zd-1',version:'verze 2',locator:'str. 7',quote}],
};
const report:NenAnalysis={
 reference:'N006/26/V00015697',title:'Železniční zabezpečení',authority:null,checkedAt:'2026-12-01T10:00:00Z',
 bibliography:[{id:'zd-1',fileId:'original-2',version:'verze 2',name:'Výzva.pdf',locator:'str. 7'}],
 files:[{id:'file-3',name:'Příloha.pdf',status:'partial',notes:['Nedočtená strana 2']}],
 findings:[finding],gaps:['Zkontrolujte vysvětlení č. 2.'],rejectedFindings:0,
};
function downloaded(input:NenAnalysis,completed:string[]=[]){
 const result=buildOfferReviewHandoff(input,completed,generatedAt);
 if(!result.ok)throw Error(result.reason);
 return result.text;
}
describe('internal offer review handoff',()=>{
 it('uses only known marked IDs, pending work, exact literal evidence and independent coverage gaps',()=>{
  const text=downloaded(report,['review-documents','obsolete-id','review-documents']);
  expect(text).toContain('Označeno v návrhu: 1 z 4');
  expect(text).not.toContain('K ověření: Prověřit úplnost podkladů');
  expect(text).toContain('K ověření: Podepsat formulář');
  expect(text).toContain('Analýza z (UTC): 2026-12-01T10:00:00Z');
  expect(text).toContain('Podklad: Výzva.pdf\nIdentifikátor souboru: original-2\nIdentifikátor dokumentu: zd-1\nVerze v analýze: verze 2\nUmístění: str. 7\nCitace zaznamenaná v analýze:\n'+quoted);
  expect(text).toContain('Přečteno částečně: Příloha.pdf');
  expect(text).toContain('Mezera uvedená v analýze: Zkontrolujte vysvětlení č. 2.');
  const submit=offerReviewItems(report).find(item=>item.id==='submit');
  expect(submit?.task).toContain('Zveřejnění v NEN neurčuje, kde ani jak nabídku podat.');
  expect(submit?.task).toContain('V aktuálním originálu zadání a jeho změnách ověřte stav řízení, platnou lhůtu a předepsaný kanál podání.');
  expect(submit?.task).toContain('Pokud se údaje liší, rozpor vyjasněte se zadavatelem před podáním.');
  expect(text).toContain('Další krok: '+submit?.task);
  expect(downloaded(report,['submit'])).toContain('Tento přehled nic nepodává.');
  expect(text).not.toContain('podat jej v NEN');
  expect(text).toContain('nikoli nabídka k podání');
 });
 it('does not attach a mismatched or ambiguous source and never infers all clear',()=>{
  const mismatch={...report,bibliography:report.bibliography.map(source=>({...source,version:'verze 3',name:'Novější.pdf'}))};
  const text=downloaded(mismatch);
  expect(text).toContain('Podklad nelze jednoznačně přiřadit');
  expect(text).toContain('Verze v analýze: verze 2');
  expect(text).toContain(quoted);
  expect(text).not.toContain('Novější.pdf');
  expect(downloaded({...report,bibliography:[...report.bibliography,...report.bibliography]})).toContain('Podklad nelze jednoznačně přiřadit');
  const empty={...report,findings:[],files:[],gaps:[]};
  expect(downloaded(empty,offerReviewItems(empty).map(item=>item.id))).toContain('Nejde o potvrzení připravenosti.');
  expect(downloaded(empty)).toContain('Neznamená to, že dokumentace je úplná');
 });
 it('makes all continuation lines visibly literal and refuses an invalid reference before making a URL',()=>{
  const text=downloaded({...report,title:'Název\nOtevřené kroky: podvržený titulek',
   findings:[{...finding,action:'Ověřit\r\nOtevřené kroky: podvržený úkol',
    evidence:[{...finding.evidence[0],quote:'Původní znění.\nOtevřené kroky: podvržená citace.'}]}],
   gaps:['Ověřit zdroj\u2028Otevřené kroky: podvržená mezera']});
  expect(text.match(/^Otevřené kroky:/gm)).toEqual(['Otevřené kroky:']);
  for(const label of ['podvržený titulek','podvržený úkol','podvržená citace.','podvržená mezera']){
   expect(text).toContain('  | Otevřené kroky: '+label);
  }
  expect(text).toContain('  | Původní znění.');
  const invalid={...report,reference:'N006/26/V00015697?target=other'};
  expect(buildOfferReviewHandoff(invalid,[],generatedAt)).toEqual({ok:false,reason:'unreliable'});
  expect(buildOfferReviewHandoff({...report,title:'Název\u202e podvržení'},[],generatedAt)).toEqual({ok:false,reason:'unreliable'});
 });
 it('enforces the full UTF-8 byte budget without truncation and rejects unsafe/ambiguous inputs',()=>{
  const encoder=new TextEncoder();
  const base={...report,title:''};
  const room=maxReviewHandoffBytes-encoder.encode(downloaded(base)).byteLength;
  const title='ě'.repeat(Math.floor(room/2))+(room%2?'x':'');
  const limit=downloaded({...base,title});
  expect(encoder.encode(limit).byteLength).toBe(maxReviewHandoffBytes);
  expect(buildOfferReviewHandoff({...base,title:title+'a'},[],generatedAt)).toEqual({ok:false,reason:'too-large'});
  expect(buildOfferReviewHandoff({...report,gaps:Array.from({length:201},()=> 'Mezera')},[],generatedAt)).toEqual({ok:false,reason:'too-large'});
  expect(buildOfferReviewHandoff({...report,title:'Title\x1b[31m'},[],generatedAt)).toEqual({ok:false,reason:'unreliable'});
  expect(buildOfferReviewHandoff({...report,findings:[{...finding,id:'review-documents'}]},[],generatedAt)).toEqual({ok:false,reason:'unreliable'});
 });
});
