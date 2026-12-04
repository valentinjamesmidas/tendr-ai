import {describe,expect,it} from 'vitest';
import {blank,parseCard,serializeCard} from '../../apps/web/public/karta-reference/model.mjs';

const lfm={...blank(),subject:'person',origin:'https://zakazky.muni.cz/document_154215/ce91b25c19db2fd926f410d2c4491876-1-4-formular-nabidky-docx',document:'1.4 Formulář nabídky',locator:'Bod 4 – osoby zajišťující plnění',publicFact:'Zkušenost osoby, minimálně 300 000 Kč bez DPH.',ownerRole:'team'};
const gfr={...blank(),subject:'bidder',origin:'https://nen.nipez.cz/file?id=4845094352#page=4',document:'Výzva GFŘ',locator:'Část V, s. 4',revision:'2026-12-03',publicFact:'Minimálně jedna obdobná služba za 200 000 Kč bez DPH.',ownerRole:'review'};

describe('portable public-only reference card',()=>{
 it('starts blank and deterministically round-trips the two roles without inferring qualification',()=>{
  expect(Object.values(blank()).every(v=>v==='')).toBe(true);
  for(const sample of [lfm,gfr]){
   const result=serializeCard(sample);
   expect(parseCard(result)).toEqual(sample);
   expect(serializeCard(parseCard(result))).toBe(result);
   expect(result).not.toContain('qualification');
  }
  expect(lfm.subject).not.toBe(gfr.subject);
 });
 it('rejects mixed role, unknown qualification, malicious URL and private-like contact',()=>{
  for(const data of [{...lfm,qualification:'pass'},{...gfr,subject:['bidder','person']},{...lfm,origin:'javascript:alert(1)'},{...lfm,origin:'https://name:secret@example.invalid/'},{...gfr,origin:'https://example.invalid/?access_token=123'},{...gfr,publicFact:'contact@example.invalid'},{...gfr,revision:'2026-02-31'},{...gfr,subject:''}]){
   expect(()=>serializeCard(data)).toThrow();
  }
  expect(()=>parseCard('x'.repeat(8193))).toThrow();
  expect(()=>parseCard('{"version":2}')).toThrow();
 });
});
