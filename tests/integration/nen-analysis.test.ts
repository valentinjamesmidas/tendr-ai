import { afterEach, describe, expect, it, vi } from 'vitest';
import { TextReader, Uint8ArrayReader, Uint8ArrayWriter, ZipWriter } from '@zip.js/zip.js';
import { analyzeNen } from '../../worker/nen-analysis';
import { readAttachment } from '../../worker/nen-files';
import { parseNenProfileXml } from '../../worker/nen-official';
import { lookupPublicIndex } from '../../worker/nen-public-index';
import { findSourceFacts } from '../../worker/nen-rules';
import worker from '../../worker';
import { nenAnalysisSchema, type NenAnalysisEvent } from '../../packages/schemas/src/index';

const reference='N006/26/V00018665';
const source='https://resolver.example/public';
async function zip(entries:Record<string,string|Uint8Array>) {
 const writer=new ZipWriter(new Uint8ArrayWriter(),{useWebWorkers:false});
 for (const [name,body] of Object.entries(entries)) {
  await writer.add(name,typeof body==='string' ? new TextReader(body) : new Uint8ArrayReader(body));
 }
 return writer.close();
}
function manifest(documents:object[], complete=true) {
 return Response.json({reference,title:'Oprava knihovny',authority:'Město',complete,documents});
}
const due='Lhůta pro podání nabídek končí 18. 12. 2026 v 9:00.';
const profileXml=`<profil xmlns="urn:cz:isvz:mmr:schemas:vz-z-profilu-zadavatele:v100">
 <zadavatel><nazev_zadavatele>Ministerstvo</nazev_zadavatele></zadavatel>
 <zakazka><id_objektu>N006/26/V00018666</id_objektu><nazev_vz>Jiná zakázka</nazev_vz><dokumenty><dokument><url>https://nen.nipez.cz/file?id=42&amp;typ=.txt</url></dokument></dokumenty></zakazka>
 <zakazka><id_objektu>${reference}</id_objektu><nazev_vz>Knihovna</nazev_vz><casti_vz><cast_zakazky><zadavaci_postup_casti>
 <lhuty_zadavaciho_postupu>
 <lhuta><druh_lhuty>lhůta podání nabídky</druh_lhuty><datum_konce_lhuty>2026-12-18T09:00:00</datum_konce_lhuty></lhuta>
 <lhuta><druh_lhuty>lhůta pro vysvětlení</druh_lhuty><datum_konce_lhuty>2026-12-08T09:00:00</datum_konce_lhuty></lhuta>
 </lhuty_zadavaciho_postupu><stav_zadavaciho_postupu>dokončen</stav_zadavaciho_postupu>
 </zadavaci_postup_casti></cast_zakazky></casti_vz><dokumenty>
 <dokument><url>https://nen.nipez.cz/file?id=18&amp;amp;typ=.txt</url><typ_dokumentu>zadávací dokumentace</typ_dokumentu><cas_vlozeni_na_profil>2026-11-24T12:30:00</cas_vlozeni_na_profil></dokument>
 <dokument><url>https://outside.example/file?id=19</url><typ_dokumentu>vysvětlení zadávací dokumentace</typ_dokumentu></dokument>
 </dokumenty></zakazka></profil>`;
const aiFinding={
 category:'submission',
 severity:'critical',
 title:'Lhůta pro podání',
 requirement:due,
 impact:'Pozdní nabídka se nevyhodnotí.',
 action:'Naplánujte podání před koncem lhůty.',
};

afterEach(()=>vi.unstubAllGlobals());

describe('NEN ingestion',()=>{
 it('keeps exact candidate evidence with provenance even without a model finding',async()=>{
  const quote='V nabídce dodavatel předkládá doklady k prokázání kvalifikace.';
  const insurance='Kopii pojistky předloží vybraný dodavatel po výběru, nikoli v nabídce.';
  const remote=vi.fn(async (url:URL)=>url.href.startsWith(source)
   ?manifest([{name:'Podmínky.txt',downloadUrl:'https://nen.nipez.cz/file?id=111'}])
   :new Response(`${quote} ${insurance}`));
  vi.stubGlobal('fetch',remote);
  const report=nenAnalysisSchema.parse(await analyzeNen(reference,{providerUrl:source},async()=>({findings:[]}),async()=>{},new AbortController().signal));
  expect(report.attachmentCandidates).toEqual([expect.objectContaining({quote,documentId:'F1.1'})]);
  const candidate=report.attachmentCandidates![0];
  expect(report.bibliography).toContainEqual({name:'Podmínky.txt',fileId:'F1',id:candidate.documentId,version:candidate.version,locator:candidate.locator});
  expect(report.findings.flatMap(item=>item.evidence).map(item=>item.quote)).not.toContain(quote);
 });
 it('uses an explicitly documented publication for attachment evidence of identical bytes without moving verified findings',async()=>{
  const quote='Nabídka musí obsahovat vyplněný krycí list dle přílohy č. 1.';
  const names=['prvni-uvedena.txt','pozdeji-datovana.txt','pruvodni-vysvetleni.txt'];
  const manifestEntries=names.map((name,index)=>({
   name,downloadUrl:`https://nen.nipez.cz/file?id=${index+1}&typ=.txt`,
   publishedAt:['2026-07-01T15:07:00+02:00','2026-07-02T15:07:00+02:00','2026-07-01T15:01:00+02:00'][index],
   kind:index===2?'clarification':'documentation',
  }));
  vi.stubGlobal('fetch',vi.fn(async (url:URL)=>url.hostname==='resolver.example'
   ?manifest(manifestEntries):new Response(`${quote} ${due}`)));
  const report=nenAnalysisSchema.parse(await analyzeNen(reference,{providerUrl:source},async()=>({
   findings:[{...aiFinding,evidence:[{documentId:'F1.1',quote:due}]}],
  }),async()=>{},new AbortController().signal));
  const found=report.attachmentCandidates;
  expect(found).toEqual([expect.objectContaining({documentId:'F3.1',quote})]);
  const version=found![0].version;
  expect(report.files).toEqual([
   expect.objectContaining({id:'F1',publication:{kind:'clarification',publishedAt:'2026-07-01T15:01:00+02:00',contentVersion:version}}),
   expect.objectContaining({id:'F2',sameContentAs:'F1',publication:{kind:'documentation',publishedAt:'2026-07-02T15:07:00+02:00',contentVersion:version}}),
   expect.objectContaining({id:'F3',sameContentAs:'F1',publication:{kind:'documentation',publishedAt:'2026-07-01T15:07:00+02:00',contentVersion:version}}),
  ]);
  expect(report.bibliography).toEqual([
   expect.objectContaining({id:'F1.1',name:names[2],fileId:'F1',version}),
   expect.objectContaining({id:'F3.1',name:names[0],fileId:'F3',version}),
  ]);
  expect(report.findings[0].evidence[0].documentId).toBe('F1.1');
 });

 it('does not promote a clarification merely because identical bytes have a primary-sounding filename or missing/unknown role',async()=>{
  const quote='Nabídka musí obsahovat vyplněný krycí list dle přílohy č. 1.';
  const common='https://nen.nipez.cz/file?id=';
  vi.stubGlobal('fetch',vi.fn(async (url:URL)=>url.hostname==='resolver.example' ?manifest([
   {name:'Vysvětlení.txt',downloadUrl:common+'1',kind:'clarification'},
   {name:'Hlavní zadávací dokumentace.txt',downloadUrl:common+'2'},
   {name:'Závazná výzva.txt',downloadUrl:common+'3',kind:'other'},
   {name:'Dokumentace.txt',downloadUrl:common+'4',kind:'documentation'},
  ]):new Response(url.searchParams.get('id')==='4'?'Nesouvisející verze.':quote)));
  const report=await analyzeNen(reference,{providerUrl:source},async()=>({findings:[]}),async()=>{},new AbortController().signal);
  expect(report.attachmentCandidates).toEqual([]);
  expect(report.files.filter(file=>file.sameContentAs==='F1').map(file=>file.publication?.kind)).toEqual(['other','other']);
 });

 it('returns terse items and their exact mandatory list anchor from normalized source, not cover-sheet fields',async()=>{
  const header='Povinné součásti nabídky:';
  const fields='Dodavatel musí v nabídce uvést cenu a kontakt v krycím listu.';
  const text=`${fields} ${header} 1. Krycí list; 2. Návrh smlouvy.`;
  vi.stubGlobal('fetch',vi.fn(async (url:URL)=>url.hostname==='resolver.example'
   ?manifest([{name:'Výzva.txt',downloadUrl:'https://nen.nipez.cz/file?id=321&typ=.txt',kind:'documentation'}])
   :new Response(text)));
  const report=nenAnalysisSchema.parse(await analyzeNen(reference,{providerUrl:source},async()=>({findings:[]}),async()=>{},new AbortController().signal));
  expect(report.attachmentCandidates).toEqual(['1. Krycí list;','2. Návrh smlouvy.'].map(quote=>expect.objectContaining({quote,supportingQuote:header,locator:'Obsah souboru'})));
  expect(report.bibliography).toContainEqual(expect.objectContaining({id:report.attachmentCandidates![0].documentId,version:report.attachmentCandidates![0].version}));
  // A short quote is intentionally invalid without the exact contextual anchor.
  expect(nenAnalysisSchema.safeParse({...report,attachmentCandidates:[{...report.attachmentCandidates![0],supportingQuote:undefined}]}).success).toBe(false);
 });

 it('uses only URLs belonging to the exact tender in the official XML and reports rejected links',()=>{
  const result=parseNenProfileXml(profileXml,reference);
  expect(result).toMatchObject({reference,title:'Knihovna',authority:'Ministerstvo',complete:false,profile:{deadline:'2026-12-18T09:00:00',procedureStatus:'dokončen'}});
  expect(result?.documents).toEqual([{
   name:'zadávací dokumentace 1.txt',
   downloadUrl:'https://nen.nipez.cz/file?id=18&typ=.txt',
   kind:'documentation',
   publishedAt:'2026-11-24T12:30:00',
  }]);
  expect(parseNenProfileXml(profileXml,'N006/26/V00099999')).toBeNull();
  expect(()=>parseNenProfileXml('<html/>',reference)).toThrow('not NEN profile');
 });

 it('resolves the NEN number through the ISVZ index and analyzes documents returned by the official export',async()=>{
  const assets={fetch:vi.fn(async (request:Request)=>{
   expect(new URL(request.url).pathname).toBe('/nen-index/26.json');
   return Response.json({[reference]:['mmr','2026-10']});
  })};
  const remote=vi.fn(async (url:URL)=>{
   if(url.pathname==='/profil/mmr/XMLdataVZ')return new Response(profileXml,{headers:{'Content-Type':'application/xml'}});
   expect(url.href).toBe('https://nen.nipez.cz/file?id=18&typ=.txt');
   return new Response(due,{headers:{'Content-Disposition':"attachment; filename*=UTF-8''V%C3%BDzva.txt"}});
  });
  vi.stubGlobal('fetch',remote);
  const model=vi.fn(async()=>({findings:[{...aiFinding,evidence:[{documentId:'F1.1',quote:due}]}]}));
  const report=await analyzeNen(reference,{lookupProfile:(ref)=>lookupPublicIndex(assets,'https://tendr.example',ref)},
   model,async()=>{},new AbortController().signal);
  expect(report.files).toEqual([{id:'F1',name:'Výzva.txt',status:'read',notes:[]}]);
  expect(report.profile?.deadline).toBe('2026-12-18T09:00:00');
  expect(report.findings[0].evidence[0].quote).toBe(due);
  expect(remote).toHaveBeenCalledTimes(2);
 });

 it('distinguishes the official deadline from a missing submission procedure in the attachments',async()=>{
  vi.stubGlobal('fetch',vi.fn(async (url:URL)=>url.pathname.endsWith('/XMLdataVZ')
   ?new Response(profileXml,{headers:{'Content-Type':'application/xml'}})
   :new Response('Dokument k zakázce.')));
  const report=await analyzeNen(reference,{profiles:['mmr']},async()=>({findings:[]}),async()=>{},new AbortController().signal);
  expect(report.profile?.deadline).toBe('2026-12-18T09:00:00');
  expect(report.gaps).toContain('Lhůta je uvedena v profilu NEN. Způsob podání ověřte v zadávací dokumentaci.');
  expect(report.gaps).not.toContain('V analýze chybí ověřené zjištění pro oblast lhůta a způsob podání.');
 });

 it('finds a manifest by number, opens ZIP, extracts DOCX and XLSX, and rejects ungrounded findings',async()=>{
  const word=await zip({'word/document.xml':'<w:document xmlns:w="urn:word"><w:body><w:p><w:r><w:t>Doložte dvě reference stavebních prací.</w:t></w:r></w:p></w:body></w:document>'});
  const workbook=await zip({'xl/worksheets/sheet1.xml':'<worksheet><sheetData><row r="3"><c r="A3" t="inlineStr"><is><t>Výkop ve skalním podloží</t></is></c></row></sheetData></worksheet>'});
  const files=await zip({'vyzva.txt':due,'reference.docx':word,'rozpocet.xlsx':workbook,'vykres.dwg':'x'});
  const requests:string[]=[];
  vi.stubGlobal('fetch',vi.fn(async (input:URL)=>{
   requests.push(input.href);
   if (input.origin==='https://resolver.example') return manifest([{name:'prilohy.zip',downloadUrl:'https://nen.nipez.cz/prilohy.zip'}]);
   return new Response(files.slice().buffer);
  }));
  const events:NenAnalysisEvent[]=[];
  const model=vi.fn(async (_system:string, input:string)=>{
   expect(input).toContain('Doložte dvě reference');
   expect(input).toContain('A3 Výkop ve skalním podloží');
   return {findings:[
    {...aiFinding,evidence:[{documentId:'F1.1',quote:due}]},
    {...aiFinding,evidence:[{documentId:'F1.1',quote:'Vymyšlená lhůta pro podání.'}]},
    {...aiFinding,category:'conflict',evidence:[{documentId:'F1.1',quote:due}]},
   ]};
  });
  const report=await analyzeNen(reference,{providerUrl:source},model,async event=>{events.push(event);},new AbortController().signal);
  expect(nenAnalysisSchema.safeParse(report).success).toBe(true);
  expect(new URL(requests[0]).searchParams.get('reference')).toBe(reference);
  expect(report.rejectedFindings).toBe(2);
  expect(report.findings).toHaveLength(1);
  expect(report.findings[0].evidence[0].quote).toBe(due);
  expect(report.bibliography[0].version).toMatch(/^[a-f0-9]{64}$/);
  expect(report.files.map(file=>file.status)).toEqual(['read','read','read','unreadable']);
  expect(events.at(-1)).toMatchObject({type:'progress',stage:'verifying'});
 });

 it('recovers explicit requirements with exact sources when the model yields no valid findings',async()=>{
  const qualification='Zadavatel požaduje prokázání splnění: základní způsobilosti dle § 74 ZZVZ, profesní způsobilosti dle § 77 ZZVZ a technické kvalifikace dle § 79 ZZVZ.';
  const evaluation='Nabídky budou hodnoceny podle nejnižší nabídkové ceny.';
  const text=[due,qualification,evaluation].join(' ');
  vi.stubGlobal('fetch',vi.fn(async (url:URL)=>url.origin==='https://resolver.example'
   ?manifest([{name:'Výzva.txt',downloadUrl:'https://nen.nipez.cz/vyzva.txt'}])
   :new Response(text)));
  const model=vi.fn(async()=>({findings:[{...aiFinding,evidence:[{documentId:'F1.1',quote:'Vymyšlená lhůta pro podání.'}]}]}));
  const report=await analyzeNen(reference,{providerUrl:source},model,async()=>{},new AbortController().signal);
  expect(new Set(report.findings.map(finding=>finding.category))).toEqual(new Set(['submission','qualification','evaluation']));
  expect(report.findings.every(finding=>finding.method==='source_rule')).toBe(true);
  for(const finding of report.findings){
   for(const evidence of finding.evidence){
    expect(text).toContain(evidence.quote);
    expect(report.bibliography).toContainEqual(expect.objectContaining({id:evidence.documentId,version:evidence.version,locator:evidence.locator}));
   }
  }
  expect(report.rejectedFindings).toBe(1);
  expect(report.gaps.some(gap=>gap.includes('přímo v dokumentech'))).toBe(true);
 });

 it('uses the exact location when a quote lands in another section of the same file',async()=>{
  const paragraphs=[...Array.from({length:12},(_,i)=>`Pracovní popis činnosti číslo ${i}.`),due];
  const xml=`<w:document xmlns:w="urn:word"><w:body>${paragraphs.map(p=>`<w:p><w:r><w:t>${p}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`;
  const word=await zip({'word/document.xml':xml});
  vi.stubGlobal('fetch',vi.fn(async (url:URL)=>url.origin==='https://resolver.example'
   ?manifest([{name:'Výzva.docx',downloadUrl:'https://nen.nipez.cz/vyzva.docx'}])
   :new Response(word.slice().buffer)));
  const report=await analyzeNen(reference,{providerUrl:source},async()=>({findings:[{...aiFinding,evidence:[{documentId:'F1.1',quote:due}]}]}),async()=>{},new AbortController().signal);
  expect(report.findings[0]).toMatchObject({method:'ai',evidence:[{documentId:'F1.2',locator:'Text, odstavce 13–13',quote:due}]});
  expect(report.rejectedFindings).toBe(0);
 });

 it('cites different document deadlines without claiming which one is final',()=>{
  const updated='Lhůta pro podání nabídek proto zůstává beze změny, tj. dne 24. 12. 2026 do 10:00 hod';
  const answers=findSourceFacts([
   {id:'F1.1',name:'Výzva.pdf',version:'old',locator:'Strana 2',content:due},
   {id:'F2.1',name:'Vysvětlení.pdf',version:'new',locator:'Strana 1',content:updated},
  ]);
  expect(answers).toHaveLength(1);
  expect(answers[0]).toMatchObject({title:'Různá znění lhůty pro podání nabídek',category:'submission',severity:'critical',evidence:[
   {documentId:'F1.1',version:'old',locator:'Strana 2'},
   {documentId:'F2.1',version:'new',locator:'Strana 1',quote:updated},
  ]});
  expect(answers[0].action).toContain('aktuální lhůtu v NEN');
 });

 it('reports blocked redirects and an incomplete manifest without contacting an unapproved host',async()=>{
  const fetch=vi.fn(async (input:URL)=>{
   if(input.origin==='https://resolver.example') return manifest([{name:'vyzva.pdf',downloadUrl:'https://nen.nipez.cz/priloha'}],false);
   return new Response(null,{status:302,headers:{location:'https://unapproved.example/file'}});
  });
  vi.stubGlobal('fetch',fetch);
  const model=vi.fn();
  const report=await analyzeNen(reference,{providerUrl:source},model,async()=>{},new AbortController().signal);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(model).not.toHaveBeenCalled();
  expect(report.files[0]).toMatchObject({status:'unreadable',notes:['Soubor je mimo schválený zdroj.']});
  expect(report.gaps).toContain('Zdroj nepotvrdil úplnost seznamu příloh a vysvětlení.');
 });

 it('keeps PDF page locators when reading the text layer',async()=>{
  const stream='BT /F1 14 Tf 25 120 Td (Bid deadline 18 December 2026) Tj ET';
  const objects=[
   '<</Type /Catalog /Pages 2 0 R>>',
   '<</Type /Pages /Count 1 /Kids [3 0 R]>>',
   '<</Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources <</Font <</F1 4 0 R>>>> /Contents 5 0 R>>',
   '<</Type /Font /Subtype /Type1 /BaseFont /Helvetica>>',
   `<</Length ${stream.length}>>\nstream\n${stream}\nendstream`,
  ];
  let pdf='%PDF-1.4\n';
  const offsets=[];
  for (const [i,object] of objects.entries()) {
   offsets.push(pdf.length);
   pdf += `${i+1} 0 obj\n${object}\nendobj\n`;
  }
  const entry=pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map(offset=>`${String(offset).padStart(10,'0')} 00000 n \n`).join('')}trailer\n<</Root 1 0 R /Size 6>>\nstartxref\n${entry}\n%%EOF\n`;
  const files=await readAttachment('vyzva.pdf',new TextEncoder().encode(pdf));
  expect(files[0].parts).toEqual([{locator:'Strana 1',content:'Bid deadline 18 December 2026'}]);
 });

 it('fails closed when live source or rate limiting is unavailable',async()=>{
  const response=await worker.fetch(
   new Request('https://tendr.example/api/nen/analysis',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reference})}),
   {ASSETS:{fetch:async()=>new Response()}},
   {waitUntil:vi.fn()},
  );
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({message:expect.stringContaining('schváleného zdroje příloh NEN')});
 });
});
