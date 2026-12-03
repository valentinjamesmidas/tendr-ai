import {describe,expect,it} from 'vitest';
import {manualOfferFieldLimits,maxManualOfferFileBytes,parseManualOfferFile,serializeManualOffer} from '../../apps/web/src/manual-offer-file';

const sample={title:'Přípravná nabídka „Žďár“',reference:'E-ZAK & 26',authority:'Svazek obcí',body:'První řádek\n\t<img src="/nedojde-k-nacteni"><script>text</script>'};
const encoded=(value:string)=>new TextEncoder().encode(value);
const envelope=()=>JSON.parse(serializeManualOffer(sample)) as {format:string;version:number;draft:typeof sample};

describe('portable local manual offer format',()=>{
 it('round-trips the four plain fields and excludes any other state',()=>{
  const text=serializeManualOffer({...sample,...{customer:'not exported'}});
  expect(JSON.parse(text)).toEqual({format:'tendr-manual-offer',version:1,draft:sample});
  expect(parseManualOfferFile(encoded(text))).toEqual({ok:true,data:sample});
 });

 it('keeps partially edited backups including at all existing text limits',()=>{
  const partial={...sample,title:'',body:''};
  expect(parseManualOfferFile(encoded(serializeManualOffer(partial)))).toEqual({ok:true,data:partial});
  const max={title:'ž'.repeat(manualOfferFieldLimits.title),reference:'x'.repeat(manualOfferFieldLimits.reference),
   authority:'\u0001'.repeat(manualOfferFieldLimits.authority),body:'\u0001'.repeat(manualOfferFieldLimits.body)};
  expect(parseManualOfferFile(encoded(serializeManualOffer(max)))).toEqual({ok:true,data:max});
  for(const field of Object.keys(manualOfferFieldLimits) as Array<keyof typeof manualOfferFieldLimits>){
   const oversized={...max,[field]:'x'.repeat(manualOfferFieldLimits[field]+1)};
   expect(()=>serializeManualOffer(oversized)).toThrow();
   expect(parseManualOfferFile(encoded(JSON.stringify({...envelope(),draft:oversized})))).toEqual({ok:false,reason:'invalid'});
  }
 });

 it('rejects unsupported version separately from malformed input',()=>{
  const parse=(value:unknown)=>parseManualOfferFile(encoded(JSON.stringify(value)));
  expect(parse({...envelope(),version:2})).toEqual({ok:false,reason:'unsupported-version'});
  expect(parse({...envelope(),version:'1'})).toEqual({ok:false,reason:'invalid'});
  expect(parse({...envelope(),format:'other-app'})).toEqual({ok:false,reason:'invalid'});
  expect(parse({...envelope(),draft:{...sample,body:24}})).toEqual({ok:false,reason:'invalid'});
  expect(parse({...envelope(),draft:{...sample,title:'two\nlines'}})).toEqual({ok:false,reason:'invalid'});
  expect(parse({...envelope(),draft:{...sample,extra:{data:'not expected'}}})).toEqual({ok:false,reason:'invalid'});
  expect(parse({...envelope(),unknown:'not expected'})).toEqual({ok:false,reason:'invalid'});
  expect(parse({...envelope(),draft:[sample]})).toEqual({ok:false,reason:'invalid'});
  expect(parse(null)).toEqual({ok:false,reason:'invalid'});
  expect(parseManualOfferFile(encoded('not JSON'))).toEqual({ok:false,reason:'invalid'});
  expect(parseManualOfferFile(new Uint8Array([0xc3,0x28]))).toEqual({ok:false,reason:'invalid'});
 });

 it('rejects oversized bytes before attempting to decode or parse',()=>{
  expect(parseManualOfferFile(new Uint8Array(maxManualOfferFileBytes+1))).toEqual({ok:false,reason:'too-large'});
 });
});
