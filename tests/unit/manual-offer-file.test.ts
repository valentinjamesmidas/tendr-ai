import {describe,expect,it} from 'vitest';
import {manualOfferFieldLimits,manualOfferFilename,maxManualOfferFileBytes,parseManualOfferFile,serializeManualOffer,validManualLot} from '../../apps/web/src/manual-offer-file';

const legacy={title:'Přípravná nabídka „Žďár“',reference:'E-ZAK & 26',authority:'Svazek obcí',body:'První řádek\n\t<img src="/nedojde-k-nacteni"><script>text</script>'};
const scope='Žďár / B (síť)';
const sample={...legacy,lot:''};
const encoded=(value:string)=>new TextEncoder().encode(value);
const parse=(value:unknown)=>parseManualOfferFile(encoded(JSON.stringify(value)));
const envelope=(draft:unknown=legacy,version=1)=>({format:'tendr-manual-offer',version,draft});

describe('portable local manual offer format',()=>{
 it('round-trips the four plain fields with legacy-equivalent bytes and an empty scope',()=>{
  const text=serializeManualOffer({...sample,...{customer:'not exported'}});
  expect(text).toBe(JSON.stringify(envelope(),null,2)+'\n');
  expect(serializeManualOffer({...sample,lot:' '})).toBe(text);
  expect(parseManualOfferFile(encoded(text))).toEqual({ok:true,data:sample});
 });
 it('round-trips a scoped v2 including its original punctuation and excludes other fields',()=>{
  const draft={...sample,lot:scope+' **doslova** & <B>'};
  const text=serializeManualOffer({...draft,...{customer:'not exported'}});
  expect(JSON.parse(text)).toEqual(envelope(draft,2));
  expect(parseManualOfferFile(encoded(text))).toEqual({ok:true,data:draft});
  expect(parse(envelope(draft,1))).toEqual({ok:false,reason:'invalid'});
  expect(parse(envelope(legacy,2))).toEqual({ok:false,reason:'invalid'});
  expect(parse(envelope({...sample,lot:' '},2))).toEqual({ok:false,reason:'invalid'});
 });
 it('keeps partially edited backups including at all existing text limits',()=>{
  const partial={...sample,title:'',body:''};
  expect(parseManualOfferFile(encoded(serializeManualOffer(partial)))).toEqual({ok:true,data:partial});
  const max={title:'ž'.repeat(manualOfferFieldLimits.title),reference:'x'.repeat(manualOfferFieldLimits.reference),
   authority:'\u0001'.repeat(manualOfferFieldLimits.authority),body:'\u0001'.repeat(manualOfferFieldLimits.body),lot:'ž'.repeat(manualOfferFieldLimits.lot)};
  expect(parseManualOfferFile(encoded(serializeManualOffer(max)))).toEqual({ok:true,data:max});
  for(const field of Object.keys(manualOfferFieldLimits) as Array<keyof typeof manualOfferFieldLimits>){
   const oversized={...max,[field]:'x'.repeat(manualOfferFieldLimits[field]+1)};
   expect(()=>serializeManualOffer(oversized)).toThrow();
   expect(parse(envelope(oversized,2))).toEqual({ok:false,reason:'invalid'});
  }
 });
 it('rejects unseen versions separately, invalid UTF-8 and unexpected data shape',()=>{
  expect(parse(envelope(legacy,3))).toEqual({ok:false,reason:'unsupported-version'});
  expect(parse({...envelope(),version:'1'})).toEqual({ok:false,reason:'invalid'});
  expect(parse({...envelope(),format:'other-app'})).toEqual({ok:false,reason:'invalid'});
  expect(parse(envelope({...legacy,body:24}))).toEqual({ok:false,reason:'invalid'});
  expect(parse(envelope({...legacy,title:'two\nlines'}))).toEqual({ok:false,reason:'invalid'});
  expect(parse(envelope({...legacy,extra:{data:'not expected'}}))).toEqual({ok:false,reason:'invalid'});
  expect(parse({...envelope(),unknown:'not expected'})).toEqual({ok:false,reason:'invalid'});
  expect(parse(envelope([legacy]))).toEqual({ok:false,reason:'invalid'});
  expect(parse(null)).toEqual({ok:false,reason:'invalid'});
  expect(parseManualOfferFile(encoded('not JSON'))).toEqual({ok:false,reason:'invalid'});
  expect(parseManualOfferFile(new Uint8Array([0xc3,0x28]))).toEqual({ok:false,reason:'invalid'});
 });
 it('rejects invisible-only, control, direction override, lone surrogate and multiline scope',()=>{
  for(const lot of ['\u200B','\u200B ','B\nC','B\u2028C','B\u2029C','B\u0007','B\u202E','B\uD800']){
   expect(validManualLot(lot)).toBe(false);
   expect(parse(envelope({...sample,lot},2))).toEqual({ok:false,reason:'invalid'});
  }
  expect(validManualLot('B – Žďár / č. 2')).toBe(true);
  expect(validManualLot('B 🍀')).toBe(true);
  expect(validManualLot('')).toBe(true);
 });
 it('uses separate short filenames as hints, without path segments or invented identifiers',()=>{
  expect(manualOfferFilename('docx','')).toBe('rucni-pracovni-nabidka.docx');
  expect(manualOfferFilename('json',scope)).toBe('rucni-pracovni-nabidka-cast-zdar-b-sit.json');
  expect(manualOfferFilename('docx','../../設備?!')).toBe('rucni-pracovni-nabidka-cast.docx');
  expect(manualOfferFilename('docx','A'.repeat(120))).toBe('rucni-pracovni-nabidka-cast-'+'a'.repeat(40)+'.docx');
 });
 it('rejects oversized bytes before attempting to decode or parse',()=>{
  expect(parseManualOfferFile(new Uint8Array(maxManualOfferFileBytes+1))).toEqual({ok:false,reason:'too-large'});
 });
});
