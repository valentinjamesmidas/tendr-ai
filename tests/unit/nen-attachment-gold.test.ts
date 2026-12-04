import {afterEach,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {readAttachment} from '../../worker/nen-files';
import {findAttachmentCandidates} from '../../worker/nen-attachment-candidates';
import {analyzeNen} from '../../worker/nen-analysis';

const root=process.env.TENDR_ATTACHMENT_GOLD_DIR;
const reference='N006/26/V00008919';
const fixtures=[
 {id:'T0',pages:9,hash:'80adc3e9b055e1fd2048e556886d361718f0e2a26269ca4909443891f7fecb6c',kind:'documentation',
  targets:[[6,/krycí list nabídky/iu],[5,/čestné prohlášení/iu],[5,/výpisu z obchodního rejstříku/iu],
   [5,/oprávnění k podnikání/iu],[5,/seznamu významných služeb/iu],[7,/návrh smlouvy/iu],[7,/tabulka pro stanovení/iu],[4,/podrobný popis plnění/iu]]},
 {id:'S0',pages:7,hash:'5a9aa890887651b27d11fe72ab68f220708ebdf0bcacec665eed9a619236f2f8',kind:'documentation',
  targets:[[5,/krycí list nabídky/iu],[2,/předložením čestného prohlášení/iu],[2,/požadavky na profesní způsobilost/iu],[2,/podepsaný návrh smlouvy/iu]]},
 {id:'S3',pages:6,hash:'44a4977395657c48953be3f3d9696eb5719637653b9983d8a7d1db237d817a3d',kind:'clarification',targets:[]},
 {id:'S4',pages:6,hash:'e72c452e14cd4af6f7f7779a73705ab0838c960a329ab329599a6108b680f165',kind:'clarification',targets:[]},
] as const;
afterEach(()=>vi.unstubAllGlobals());

it.skipIf(!root)('matches the 12 development-set anchors on four externally downloaded original PDFs',async()=>{
 for(const fixture of fixtures){
  const filename=fixture.id+'.pdf';
  const bytes=new Uint8Array(readFileSync(resolve(root!,filename)));
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(fixture.hash);
  const [file]=await readAttachment(filename,bytes.slice());
  expect(file.notes).toEqual([]);
  expect(file.parts).toHaveLength(fixture.pages);
  const parts=file.parts.map((part,index)=>({...part,id:`F1.${index+1}`,version:fixture.hash,name:filename,kind:fixture.kind}));
  const candidates=findAttachmentCandidates(parts);
  expect(candidates,fixture.id).toHaveLength(fixture.targets.length);
  const assigned=new Set<string>();
  for(const [page,needle] of fixture.targets){
   const match=candidates.filter(candidate=>candidate.locator===`Strana ${page}`&&needle.test(candidate.quote));
   expect(match,`${fixture.id} page ${page} ${needle.source}`).toHaveLength(1);
   assigned.add(match[0].quote);
  }
  expect(assigned.size).toBe(fixture.targets.length);
  for(const candidate of candidates){
   const part=parts.find(item=>item.id===candidate.documentId)!;
   expect(part.content).toContain(candidate.quote);
   expect(candidate.version).toBe(part.version);
   if(candidate.supportingQuote)expect(part.content).toContain(candidate.supportingQuote);
  }
  if(fixture.id==='T0'){
   expect(candidates.find(item=>item.quote.includes('výpisu z obchodního rejstříku'))?.condition).toBe('conditional');
   expect(candidates.find(item=>item.quote.includes('podrobný popis plnění'))?.kind).toBe('content');
   expect(candidates.find(item=>item.quote.includes('návrh smlouvy'))?.supportingQuote).toMatch(/\.doc\/\.docx/);
  }
  vi.stubGlobal('fetch',vi.fn(async (url:URL)=>{
   if(url.hostname==='resolver.example')return Response.json({reference,title:fixture.id,complete:true,documents:[{name:filename,kind:fixture.kind,downloadUrl:'https://nen.nipez.cz/file?id=813'}]});
   if(url.hostname==='nen.nipez.cz'&&url.pathname==='/file')return new Response(bytes);
   throw Error('External work disallowed');
  }));
  // S0/S3/S4 only use a simulated resolver with locally provided bytes, not a supported E-ZAK runtime route.
  const report=await analyzeNen(reference,{providerUrl:'https://resolver.example/input'},async()=>({findings:[]}),async()=>{},new AbortController().signal);
  expect(report.files).toMatchObject([{status:'read'}]);
  expect(report.attachmentCandidates).toEqual(candidates);
  vi.unstubAllGlobals();
 }
});
