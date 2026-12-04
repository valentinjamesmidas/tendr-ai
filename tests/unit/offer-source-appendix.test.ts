import { describe,expect,it } from 'vitest';
import type { NenAnalysis } from '../../packages/schemas/src/index';
import { offerSourceAppendix } from '../../apps/web/src/offer-source-appendix';

const report:NenAnalysis={
 reference:'N006/26/V00034418',title:'Syntetický scénář',authority:null,checkedAt:'2026-12-01T10:00:00Z',
 files:[{id:'S1',name:'Příloha.pdf',status:'read',notes:['poznámka bez exportu']},
  {id:'S2',name:'Příloha.pdf',status:'partial',notes:[]}],
 bibliography:[{id:'D1',fileId:'S1',name:'Příloha.pdf',version:'stará',locator:'s. 2'},
  {id:'D2',fileId:'S2',name:'Příloha.pdf',version:'nová',locator:'s. 3'}],
 findings:[{id:'R1',category:'contract',severity:'low',title:'Počet servisních období',requirement:'Ověřit počet',
  impact:'Dopad na cenu',action:'Ověřit původní přílohu',evidence:[{documentId:'D2',version:'nová',locator:'s. 3, čl. 8',quote:'Citace bez exportu'}]}],
 gaps:['Doklad o kvalifikaci nebyl nalezen.'],rejectedFindings:1,
};

describe('internal source appendix for a working Word file',()=>{
 it('keeps same-name files distinct, preserves cited version and locator, and excludes quotes and notes',()=>{
  const text=offerSourceAppendix(report).join('\n');
  expect(text).toContain('Příloha.pdf [S1]');
  expect(text).toContain('Příloha.pdf [S2]');
  expect(text).toContain('[S2 / D2] · Verze: nová · Místo: s. 3, čl. 8');
  expect(text).not.toContain('[S1 / D1] · Verze');
  expect(text).toContain('Doklad o kvalifikaci nebyl nalezen.');
  expect(text).toContain('vynechaná bez ověřitelného podkladu: 1');
  expect(text).not.toContain('bez exportu');
 });
 it('does not silently replace unresolvable evidence with a same-name or different version',()=>{
  const old=report.bibliography[0];
  const duplicate={...report.bibliography[1],fileId:'S3'};
  for(const bibliography of [[old],[{...duplicate,version:'jiná'}],[...report.bibliography,duplicate]]){
   const text=offerSourceAppendix({...report,bibliography}).join('\n');
   expect(text).toContain('Podklad [D2] nelze jednoznačně spárovat');
   expect(text).not.toContain(' · Verze:');
  }
 });
 it('labels old empty snapshots without asserting completeness',()=>{
  const text=offerSourceAppendix({...report,files:[],gaps:[],bibliography:[],findings:[],rejectedFindings:0}).join('\n');
  expect(text).toContain('neobsahuje přehled souborů');
  expect(text).toContain('není to kontrola úplnosti');
 });
 it('refuses to create a partially truncated appendix',()=>{
  expect(()=>offerSourceAppendix({...report,gaps:['A'.repeat(65_000)]})).toThrow('exceeds size limit');
 });
});
