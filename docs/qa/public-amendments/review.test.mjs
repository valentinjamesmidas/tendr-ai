import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';

const cases=JSON.parse(readFileSync(new URL('./cases.json',import.meta.url),'utf8'));

// Offline reference for test reviewers, not an app algorithm or a verifier of public records.
function review(caseData,candidate){
 const issues=[];
 if(candidate.id!==caseData.id || candidate.notice!==caseData.sources.notice)issues.push('source');
 if(candidate.deadlineEffect!==caseData.deadlineEffect || candidate.profileLocal!==caseData.profileLocal ||
    candidate.previousLocal!==caseData.previousLocal)issues.push('deadline');
 if(candidate.claimsOfferReady!==false)issues.push('readiness');
 if(candidate.attachments.length!==caseData.replacements.length)issues.push('attachment-count');
 for(const {key,current} of caseData.replacements){
  const matching=candidate.attachments.filter(r=>r.key===key);
  if(matching.length!==1 || matching[0]?.reference!==current || matching[0]?.verified!==true)issues.push('version:'+key);
 }
 for(const {key,role} of caseData.checks){
  const matching=candidate.confirmations.filter(r=>r.key===key);
  if(matching.length!==1 || matching[0]?.role!==role || matching[0]?.evidenceReviewed!==true)issues.push('owner:'+key);
 }
 if(candidate.confirmations.length!==caseData.checks.length)issues.push('confirmation-count');
 return issues;
}

function example(c){
 return {id:c.id,notice:c.sources.notice,deadlineEffect:c.deadlineEffect,profileLocal:c.profileLocal,
  previousLocal:c.previousLocal,claimsOfferReady:false,
  attachments:c.replacements.map(({key,current})=>({key,reference:current,verified:true})),
  confirmations:c.checks.map(({key,role})=>({key,role,evidenceReviewed:true}))};
}

const [a,b,c]=cases;
for(const item of cases)test(item.id+' accepts the manually reviewed control case',()=>{
 assert.deepEqual(review(item,example(item)),[]);
});
function fails(name,item,change,reason){
 test(name,()=>{
  const candidate=example(item);
  change(candidate);
  assert.ok(review(item,candidate).includes(reason), 'Expected to block: '+reason);
 });
}
fails('wrong tender URL must not become evidence',a,x=>{x.notice=b.sources.notice;},'source');
fails('wrong tender id must not become evidence',a,x=>{x.id=b.id;},'source');
fails('superseded price file blocks confirmation',a,x=>{x.attachments[0].reference=a.replacements[0].old;},'version:price');
fails('updated price file not validated after download',a,x=>{x.attachments[0].verified=false;},'version:price');
fails('working DOCX is not the published replacement PDF',b,x=>{x.attachments[0].reference='pracovni.docx';},'version:contract');
fails('partial review of both replacements is not complete',b,x=>{x.attachments.pop();},'version:price');
fails('duplicate reference does not substitute for another document',b,x=>{x.attachments[1]=x.attachments[0];},'version:contract');
fails('before/after deadline must not be reversed',a,x=>{[x.profileLocal,x.previousLocal]=[x.previousLocal,x.profileLocal];},'deadline');
fails('fixed summer offset must not be used in November',b,x=>{x.profileLocal=x.profileLocal.replace('+01:00','+02:00');},'deadline');
fails('interpretation alone must not extend an unchanged deadline',c,x=>{x.deadlineEffect='changed';},'deadline');
fails('unchanged deadline must not be invented from the notice date',c,x=>{x.previousLocal='2026-11-26T14:51:00+01:00';},'deadline');
fails('unchanged deadline does not waive review of scope',c,x=>{x.confirmations.shift();},'owner:scope');
fails('internal assignment is not evidence that someone reviewed it',a,x=>{x.confirmations[0].evidenceReviewed=false;},'owner:price');
fails('app must not label a source decision as ready to file',b,x=>{x.claimsOfferReady=true;},'readiness');
test('expected local instants retain the Prague offset across October DST switch',()=>{
 assert.equal(new Date(a.profileLocal).toISOString(),'2026-10-13T07:00:00.000Z');
 assert.equal(new Date(b.profileLocal).toISOString(),'2026-11-05T08:00:00.000Z');
 assert.equal(new Date(c.profileLocal).toISOString(),'2026-12-04T08:00:00.000Z');
});
