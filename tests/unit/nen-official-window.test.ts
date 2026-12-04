import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {findInOfficialProfiles} from '../../worker/nen-official';
import worker from '../../worker/index';
import {nenAnalysisEventSchema} from '../../packages/schemas/src/index';
import {type Ai,type D1Database,type RateLimit} from '@cloudflare/workers-types';

const reference='N006/26/V00008919';
const original='https://nen.nipez.cz/file?id=4226343417&typ=.pdf';
const month='2026-08';
const range=(url:URL)=>[url.searchParams.get('od'),url.searchParams.get('do')].join(':');
const early='01082026:31082026';
const fresh='01082026:03122026';
const lookup=async()=>({profile:'uvn',month});
const signal=()=>new AbortController().signal;
const xml=(id:string=reference,file=original,publication='Počáteční výzva')=>
 `<profil xmlns="urn:cz:isvz:mmr:schemas:vz-z-profilu-zadavatele:v100"><zakazka><id_objektu>${id}</id_objektu>
 <nazev_vz>${publication}</nazev_vz><casti_vz><cast_zakazky><zadavaci_postup_casti>
 <lhuty_zadavaciho_postupu><lhuta><druh_lhuty>lhůta podání nabídky</druh_lhuty><datum_konce_lhuty>2026-12-18T09:00:00</datum_konce_lhuty></lhuta></lhuty_zadavaciho_postupu>
 <stav_zadavaciho_postupu>zrušen</stav_zadavaciho_postupu></zadavaci_postup_casti></cast_zakazky></casti_vz>
 <dokumenty><dokument><url>${file.replaceAll('&','&amp;')}</url><typ_dokumentu>zadávací dokumentace</typ_dokumentu></dokument></dokumenty>
 </zakazka></profil>`;
const body=()=>new Response(xml());

describe('indexed official NEN transport',()=>{
 beforeEach(()=>{
  vi.useFakeTimers({toFake:['Date']});
  vi.setSystemTime(new Date('2026-12-03T10:00:00Z'));
 });
 afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();});

 it('starts on the indexed month, but uses only the newer successful export',async()=>{
  const remote=vi.fn(async (url:URL)=>range(url)===early ? body()
   : new Response(xml(reference,'https://nen.nipez.cz/file?id=48&typ=.pdf','Aktualizovaná výzva')));
  vi.stubGlobal('fetch',remote);
  const result=await findInOfficialProfiles(reference,[],lookup,signal());
  expect(remote.mock.calls.map(([url])=>range(url))).toEqual([early,fresh]);
  expect(result).toMatchObject({title:'Aktualizovaná výzva',complete:true,profile:{procedureStatus:'zrušen'},documents:[{downloadUrl:'https://nen.nipez.cz/file?id=48&typ=.pdf'}]});
  expect(result).not.toHaveProperty('indexedFallbackMonth');
 });

 it('treats a successful current export omitting the reference as authoritative',async()=>{
  const remote=vi.fn(async (url:URL)=>range(url)===early ? body():new Response(xml('N006/26/V00012345')));
  vi.stubGlobal('fetch',remote);
  expect(await findInOfficialProfiles(reference,[],lookup,signal())).toBeNull();
 });

 it('returns a clearly partial analysis without stale deadline or status on the Worker entry used by intake',async()=>{
  const remote=vi.fn(async (url:URL)=>{
   if(url.pathname==='/file')return new Response('Veřejná výzva k podání nabídek.',{headers:{'Content-Disposition':'attachment; filename="Vyzva.txt"'}});
   if(range(url)===early)return body();
   return new Response('NEN temporarily unavailable',{status:503});
  });
  vi.stubGlobal('fetch',remote);
  const operation={
   bind:()=>operation,
   first:async()=>({id:'synthetic-local',email:'synthetic@example.test',credits:1}),
   run:async()=>({meta:{changes:1}}),
  };
  const db={prepare:()=>operation,batch:async()=>[{meta:{changes:1}},{meta:{changes:1}}]} as unknown as D1Database;
  const rate={limit:async()=>({success:true})} as RateLimit;
  const authCookie='__Host-tendr_session='+Buffer.alloc(32,42).toString('base64url');
  const response=await worker.fetch(new Request('https://tendr.example/api/nen/analysis',{
   method:'POST',headers:{'Content-Type':'application/json',Cookie:authCookie},body:JSON.stringify({reference}),
  }),{
   NEN_PUBLIC_INDEX:'enabled',NEN_RATE_LIMIT:rate,CUSTOMERS:db,
   ASSETS:{fetch:async()=>Response.json({[reference]:['uvn',month]})},
   AI:{run:async()=>({response:{findings:[]}})} as unknown as Ai,
  },{waitUntil:vi.fn()});
  expect(response.status).toBe(200);
  expect(response.headers.get('Content-Type')).toContain('application/x-ndjson');
  const events=(await response.text()).trim().split('\n').map(line=>nenAnalysisEventSchema.parse(JSON.parse(line)));
  const result=events.find(event=>event.type==='result');
  if(!result)throw new Error(JSON.stringify(events));
  const {report}=result;
  expect(remote.mock.calls.map(([url])=>url.pathname==='/file'?'file':range(url))).toEqual([early,fresh,'file']);
  expect(report.profile).toBeUndefined();
  expect(report.files).toMatchObject([{name:'Vyzva.txt',status:'read'}]);
  expect(report.gaps).toContain('Zdroj nepotvrdil úplnost seznamu příloh a vysvětlení.');
  expect(report.gaps.some(gap=>gap.includes('(2026-08)')&&gap.includes('pozdější změny a vysvětlení'))).toBe(true);
 });

 it('keeps a shared byte budget even when both bodies fit their old standalone limit',async()=>{
  const recent=new TextEncoder().encode(xml()).byteLength;
  const oversizedForRemainder=4*1024*1024-recent+1;
  const remote=vi.fn(async (url:URL)=>range(url)===early?body()
   :new Response(xml(reference,original,'This body must not be used'),{headers:{'Content-Length':String(oversizedForRemainder)}}));
  vi.stubGlobal('fetch',remote);
  expect(await findInOfficialProfiles(reference,[],lookup,signal())).toMatchObject({title:'Počáteční výzva',indexedFallbackMonth:month,complete:false});
 });

 it('uses one 16-second total deadline for both windows and propagates aborts',async()=>{
  const total=new AbortController();
  const earlyTimeout=new AbortController();
  const timeout=vi.spyOn(AbortSignal,'timeout').mockImplementation(ms=>ms===16_000?total.signal:earlyTimeout.signal);
  const remote=vi.fn(async (url:URL,init:RequestInit)=>{
   if(range(url)===early)return body();
   total.abort();
   expect(init.signal?.aborted).toBe(true);
   throw init.signal?.reason;
  });
  vi.stubGlobal('fetch',remote);
  expect(await findInOfficialProfiles(reference,[],lookup,signal())).toMatchObject({indexedFallbackMonth:month});
  expect(timeout.mock.calls.map(([ms])=>ms)).toEqual([16_000,6_000]);
  remote.mockClear();
  timeout.mockImplementation(()=>new AbortController().signal);
  const outside=new AbortController();
  remote.mockImplementation(async ()=>{outside.abort();return body();});
  await expect(findInOfficialProfiles(reference,[],lookup,outside.signal)).rejects.toMatchObject({name:'AbortError'});
  expect(remote).toHaveBeenCalledTimes(1);
 });

 it('does not open a second shared timeout for another indexed profile',async()=>{
  const total=new AbortController();
  const timeout=vi.spyOn(AbortSignal,'timeout').mockImplementation(ms=>ms===16_000?total.signal:new AbortController().signal);
  const remote=vi.fn(async (url:URL)=>{
   if(range(url)===early)return new Response(xml('N006/26/V00012345'));
   total.abort();
   return new Response(null,{status:503});
  });
  vi.stubGlobal('fetch',remote);
  await expect(findInOfficialProfiles(reference,[],async()=>({profile:'uvn,mmr',month}),signal())).rejects.toThrow('NEN XML unavailable');
  expect(timeout.mock.calls.map(([ms])=>ms)).toEqual([16_000,6_000]);
  expect(remote.mock.calls.map(([url])=>url.pathname)).toEqual(['/profil/uvn/XMLdataVZ','/profil/uvn/XMLdataVZ']);
 });

 it.each([
  'https://outside.example/profil/uvn/XMLdataVZ?od=01082026&do=31082026',
  'https://nen.nipez.cz/profil/uvn/XMLdataVZ?od=01082025&do=31082026',
 ])('rejects unapproved redirect %s and still tries the current window',async(location)=>{
  const remote=vi.fn(async (url:URL)=>range(url)===early
   ?new Response(null,{status:302,headers:{Location:location}})
   :body());
  vi.stubGlobal('fetch',remote);
  expect(await findInOfficialProfiles(reference,[],lookup,signal())).not.toHaveProperty('indexedFallbackMonth');
  expect(remote.mock.calls.map(([url])=>[url.hostname,range(url)])).toEqual([['nen.nipez.cz',early],['nen.nipez.cz',fresh]]);
 });

 it('does not duplicate a current-month range and preserves the unindexed historical search',async()=>{
  const remote=vi.fn(async (url:URL)=>range(url)==='01122026:03122026' ? body():new Response(xml('N006/26/V00012345')));
  vi.stubGlobal('fetch',remote);
  expect(await findInOfficialProfiles(reference,[],async()=>({profile:'uvn',month:'2026-12'}),signal())).not.toBeNull();
  expect(remote.mock.calls.map(([url])=>range(url))).toEqual(['01122026:03122026']);
  remote.mockClear();
  expect(await findInOfficialProfiles(reference,['uvn'],undefined,signal())).toBeNull();
  expect(remote).toHaveBeenCalledTimes(2);
  expect(range(remote.mock.calls[0][0])).toBe('04092026:03122026');
  expect(range(remote.mock.calls[1][0])).toBe('03122025:03092026');
 });
});
