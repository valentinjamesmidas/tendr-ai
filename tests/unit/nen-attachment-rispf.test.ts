import {afterEach,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {analyzeNen} from '../../worker/nen-analysis';
import {nenAnalysisSchema} from '../../packages/schemas/src/index';

const folder=process.env.TENDR_RISPF_REGRESSION_DIR;
const reference='N006/26/V00016264';
const fixtures=[
 {key:'R0',name:'Zadavaci-dokumentace-VZD1.pdf',ids:['4536316863','4536311335'],hash:'d981fda3e87f70b9b2cdd1ea3d36117cb6dfd83fd4ed2217af26d87f16eb67c0'},
 {key:'RE',name:'Vysvetleni-1.pdf',ids:['4536311355'],hash:'d8a7b8ea6640411d6f864199e3eaebf83d6d37873f74476c4109242c5101fdc0'},
 {key:'RC',name:'Priloha-1-smlouva.docx',ids:['4536316880','4536311344'],hash:'a933560542f9453af526edc2180e7eca8bc5d98931e1ec49d22308288138cb05'},
 {key:'RP',name:'Priloha-2-kryci-list.xlsx',ids:['4536316885','4536311325'],hash:'4a9ea04dc5856cc0e7e868d5f9e4ccddab9cd0a4f3ad421f5413800b0f7a101d'},
 {key:'RN',name:'Priloha-8-NDA.docx',ids:['4536316872','4536311318'],hash:'a3cd3a915c8e1b55f2b20b6bb829d1aabd629da1efe8ba2e945fd5e28d6ce6fb'},
];
afterEach(()=>vi.unstubAllGlobals());

it.skipIf(!folder)('retains the RISPF primary attachment evidence across two publications without treating a replacement option as required',async()=>{
 const bytes=new Map<string,Uint8Array>();
 for(const item of fixtures)for(const id of item.ids){
  const value=new Uint8Array(readFileSync(resolve(folder!,id)));
  expect(createHash('sha256').update(value).digest('hex')).toBe(item.hash);
  bytes.set(id,value);
 }
 const outputs=[];
 for(const aliases of [false,true]){
  const manifest=fixtures.flatMap(f=>(aliases?f.ids:f.ids.slice(0,1)).map((id,i)=>({
   name:f.name,downloadUrl:'https://nen.nipez.cz/file?id='+id,
   publishedAt:i===0&&f.key!=='RE'?'2026-07-01T15:07:00+02:00':'2026-07-01T15:01:00+02:00',
   kind:i===1||f.key==='RE'?'clarification':'documentation',
  })));
  vi.stubGlobal('fetch',vi.fn(async (url:URL)=>{
   if(url.hostname==='resolver.example')return Response.json({reference,title:'RISPF',complete:false,documents:manifest});
   if(url.hostname==='nen.nipez.cz'&&url.pathname==='/file'){
    const value=bytes.get(url.searchParams.get('id')!);
    if(value)return new Response(value.slice());
   }
   throw Error('External work disallowed');
  }));
  const r=nenAnalysisSchema.parse(await analyzeNen(reference,{providerUrl:'https://resolver.example/input'},async()=>({findings:[]}),async()=>{},new AbortController().signal));
  const candidates=r.attachmentCandidates!;
  expect(candidates).toHaveLength(1);
  expect(candidates[0]).toMatchObject({locator:'Strana 12',version:fixtures[0].hash,quote:expect.stringMatching(/pln[ěé]|bezvýhradně akceptuje/iu)});
  const source=r.bibliography.find(item=>item.id===candidates[0].documentId)!;
  const file=r.files.find(item=>item.id===source.fileId)!;
  expect(file.name).toBe(fixtures[0].name);
  if(aliases){
   expect(r.files).toHaveLength(9);
   expect(file.publication).toMatchObject({kind:'documentation',contentVersion:fixtures[0].hash});
   expect(r.files.find(item=>item.id===file.sameContentAs)?.publication).toMatchObject({kind:'clarification',contentVersion:fixtures[0].hash});
  }
  outputs.push(candidates.map(({quote,locator,version})=>({quote,locator,version})));
  vi.unstubAllGlobals();
 }
 expect(outputs[0]).toEqual(outputs[1]);
},60_000);
