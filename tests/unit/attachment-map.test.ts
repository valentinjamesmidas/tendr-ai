import { describe,expect,it } from 'vitest';
import { attachmentLimits,attachmentMapCsv,emptyAttachment,historicalAttachments,prepareAttachment,safeAttachmentSource } from '../../apps/web/src/attachment-map-model';

describe('manual attachment work map',()=>{
 it('starts to verify and not ready and does not infer a stage or owner',()=>{
  expect(prepareAttachment({...emptyAttachment,name:'  Čestné prohlášení  '})).toEqual({
   ...emptyAttachment,name:'Čestné prohlášení',
  });
  expect(prepareAttachment({...emptyAttachment,name:'   '})).toBeNull();
  expect(prepareAttachment({...emptyAttachment,name:'x'.repeat(attachmentLimits.name+1)})).toBeNull();
  expect(historicalAttachments.some(row=>row.stage==='selection'&&row.name.includes('Pojištění'))).toBe(true);
  expect(historicalAttachments.every(row=>row.status==='review'&&row.locator&&row.version)).toBe(true);
 });

 it('uses only safe, explicitly provided HTTPS source URLs',()=>{
  const url='https://nen.nipez.cz/file?id=4226343417#page=7';
  expect(safeAttachmentSource(' '+url+' ')).toBe(url);
  for(const value of ['javascript:alert(1)','file:///etc/test','data:text/plain,abc','//example.test/','http://example.test/','https://user:pass@example.test','https://a\tb.example.test/']){
   expect(safeAttachmentSource(value)).toBeNull();
   expect(prepareAttachment({...emptyAttachment,name:'Příloha',sourceUrl:value})).toBeNull();
  }
 });

 it('exports selected rows only with Czech UTF-8 data and safe cells',()=>{
  const a={...emptyAttachment,id:'a',name:'  =1+1 ',source:'Zadání; nová "verze"',locator:'Kap. 12\nStr. 7',owner:'\t@SUM(1;1)',sourceUrl:'https://example.test/a',version:'\u200B＋1'};
  const b={...emptyAttachment,id:'b',name:'Skrytá příloha'};
  const csv=attachmentMapCsv([a,b],new Set(['a']));
  expect(csv.startsWith('\uFEFF"Příloha";"Kdy"')).toBe(true);
  expect(csv).toContain('"\'=1+1";"Ověřit";"Zadání; nová ""verze""";"https://example.test/a";"Kap. 12 Str. 7"');
  expect(csv).toContain('"\'@SUM(1;1)"');
  expect(csv).toContain('"\'\u200B＋1"');
  expect(csv).not.toContain('Skrytá');
  expect(csv.split('\r\n').length).toBe(3);
 });
});
