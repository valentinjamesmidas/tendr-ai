import {describe,expect,it} from 'vitest';
import {checklistProgress,sourceReviewOutstanding} from '../../apps/web/src/offer-review-handoff';
describe('working checklist before the Word export',()=>{
 const items=[{id:'one'},{id:'two'},{id:'three'}];
 it('counts unique current IDs, not stale or duplicated marks',()=>{
  expect(checklistProgress(items,['one','one','stale'])).toEqual({marked:1,total:3});
 });
 it('does not imply a count for ambiguous identity',()=>{
  expect(checklistProgress([{id:'one'},{id:'one'}],['one'])).toBeNull();
 });
 it('represents no marks and all marks literally',()=>{
  expect(checklistProgress(items,[])).toEqual({marked:0,total:3});
  expect(checklistProgress(items,['one','two','three'])).toEqual({marked:3,total:3});
 });
 const read={id:'f',name:'Výzva.pdf',status:'read' as const,notes:[]};
 const sample={files:[read],gaps:[],rejectedFindings:0};
 it('treats a list of read files as no recorded gap, not completeness',()=>{
  expect(sourceReviewOutstanding(sample)).toBe(false);
 });
 it('independently warns for absence, a partial file, a gap or rejected evidence',()=>{
  expect(sourceReviewOutstanding({...sample,files:[]})).toBe(true);
  expect(sourceReviewOutstanding({...sample,files:[{...read,status:'partial'}]})).toBe(true);
  expect(sourceReviewOutstanding({...sample,gaps:['Nedostupná změna']})).toBe(true);
  expect(sourceReviewOutstanding({...sample,rejectedFindings:1})).toBe(true);
 });
});
