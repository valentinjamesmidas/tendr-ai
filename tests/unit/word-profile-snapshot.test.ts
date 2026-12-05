import {describe,expect,it} from 'vitest';
import {wordProfileSnapshot} from '../../apps/web/src/word-profile-snapshot';
import type {NenAnalysis} from '../../packages/schemas/src/index';

const checkedAt='2026-03-29T04:07:00Z';
const read=(profile?:NenAnalysis['profile'])=>wordProfileSnapshot({checkedAt,profile});
describe('Word profile snapshot does not decide whether a tender is actionable',()=>{
 it('keeps archive and documented unusual status as source labels',()=>{
  expect(read({procedureStatus:'  Archiv  '}).status).toBe('Archiv');
  expect(read({procedureStatus:'neukončen'}).status).toBe('neukončen');
  expect(read({procedureStatus:'  přerušená\n  fáze  '}).status).toBe('přerušená fáze');
 });
 it('keeps independently absent data absent, including an empty profile',()=>{
  expect(read()).toMatchObject({status:null,deadline:null});
  expect(read({})).toEqual(read());
  expect(read({procedureStatus:'\t  '})).toEqual(read());
  expect(read({procedureStatus:'dokončen'}).deadline).toBeNull();
  expect(read({deadline:'2026-12-01T10:27'}).status).toBeNull();
 });
 it.each([
  ['2026-03-29T02:30','2:30'], // not a real Prague clock instant, but an opaque recorded clock value
  ['2026-10-25T02:30:07','2:30:07'],
  ['2026-11-25T10:00:00','10:00'],
  ['2020-02-29T00:00','0:00'],
 ])('renders recorded clock %s with no client zone shift', (deadline,clock)=>{
  const facts=read({deadline});
  expect(facts.deadline).toMatchObject({dateTime:deadline});
  expect(facts.deadline?.label.endsWith(clock)).toBe(true);
  if(deadline.endsWith(':00:00'))expect(facts.deadline?.label).not.toContain('10:00:00');
  expect(facts.snapshotLabel).toContain('6:07');
 });
 it.each(['2026-02-30T09:00','2026-03-29T25:30','2026-03-29T02:30Z','2026-03-29T02:30+01:00','x'])('does not guess malformed or zoned deadlines %s',deadline=>{
  expect(read({deadline}).deadline).toBeNull();
 });
 it('rejects hidden control text rather than making it look authoritative',()=>{
  expect(read({procedureStatus:'a\u202e'}).status).toBeNull();
  expect(read({procedureStatus:'a\u0000b'}).status).toBeNull();
  expect(read({procedureStatus:'a'.repeat(101)}).status).toBeNull();
 });
});
