import {describe,expect,it} from 'vitest';
import {isManualProfileHint,parseNenInput} from '../../apps/web/src/nen-reference';

describe('manual profile routing hint',()=>{
 it.each(['P26V00000118',' p26v00000142 ','\tP26V00000103\n'])('hints on the whole compact identifier %j, without accepting it as NEN',value=>{
  expect(isManualProfileHint(value)).toBe(true);
  expect(parseNenInput(value).success).toBe(false);
 });
 it.each([
  '', 'N006/26/V00018665','P26V0000118','P26V000000118','P26-V00000118','P26V00000118 extra',
  'https://mfcr.ezak.cz/vz00004218','https://fake.example/P26V00000118','text P26V00000118',
  'javascript:P26V00000118','Ｐ26V00000118',
 ])('does not make a provider inference for %j',value=>expect(isManualProfileHint(value)).toBe(false));
 it('keeps canonical NEN acceptance separate',()=>{
  const parsed=parseNenInput('https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00018665');
  expect(parsed.success&&parsed.data).toBe('N006/26/V00018665');
 });
});
