import {describe,expect,it} from 'vitest';
import {lotFeedback,lotParts,type LotId} from '../../apps/web/src/guide-lots-content';

describe('archived lot matching is a scope exercise, not submission validation',()=>{
 const keys=['A','B','C'] as const;
 it.each(keys)('keeps %s pending before selecting a packet', target=>{
  expect(lotFeedback(target,null)).toContain('Zatím nic nevyhodnocujeme');
 });
 it.each(keys)('a match for %s does not certify anything beyond the modelled scope', target=>{
  expect(lotFeedback(target,target)).toContain(`Modelový rozsah sedí pro část ${target}`);
  expect(lotFeedback(target,target)).toContain('neověřuje aktuální revizi, cenu, přílohy ani oprávnění k podání');
 });
 const pairs=keys.flatMap(a=>keys.filter(b=>b!==a).map(b=>[a,b] as [LotId,LotId]));
 it.each(pairs)('detects confusion between requested %s and packet %s', (target,offered)=>{
  expect(lotFeedback(target,offered)).toContain(`Řešíte část ${target}, ale vybraný balíček patří k části ${offered}`);
  expect(lotFeedback(target,offered)).toContain('Společné číslo zakázky rozdíl neřeší');
 });
 it('keeps the quantities and official part profile URLs distinct',()=>{
  expect(keys.map(k=>[lotParts[k].scope,new URL(lotParts[k].href).pathname])).toEqual([
   ['47 počítačů a 42 monitorů','/contract_display_12987.html'],
   ['3 dataprojektory','/contract_display_12988.html'],
   ['4 notebooky','/contract_display_12989.html'],
  ]);
 });
});
