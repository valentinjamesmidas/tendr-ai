import { expect,test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { BlobReader, TextWriter, ZipReader } from '@zip.js/zip.js';

async function documentPart(path:string){
 const zip=new ZipReader(new BlobReader(new Blob([await readFile(path)])));
 try{
  const entry=(await zip.getEntries()).find(part=>part.filename==='word/document.xml');
  if(!entry||entry.directory)throw Error('Missing document.xml');
  return await entry.getData(new TextWriter());
 }finally{await zip.close();}
}
import { savedOfferSchema, type NenAnalysis, type SavedOffer } from '../../packages/schemas/src/index';

const account={id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'synthetic@example.test',credits:2};
const reference='N006/26/V00034418';
const checkedAt='2026-12-01T10:00:00Z';
const partialName='Neúplný-'+ 'dlouhýnázevsouboru'.repeat(7)+'.docx';
const partialNote='Pouze část textu. <img src="/not-a-source">';
const gap='Model nedokončil čtení druhé skupiny.';
const quote='Splatnost faktury činí 30 dnů.';
const report:NenAnalysis={reference,title:'Zkušební veřejná zakázka',authority:null,checkedAt,
 files:[{id:'F1',name:'Podmínky.pdf',status:'read',notes:[]},
  {id:'F2',name:partialName,status:'partial',notes:[partialNote]},
  {id:'F3',name:'Nečitelná příloha.pdf',status:'unreadable',notes:['Chybí textová vrstva.']}],
 bibliography:[{id:'F1.1',name:'Podmínky.pdf',fileId:'F1',version:'syntetická-verze',locator:'s. 2'}],
 findings:[{id:'R1',method:'source_rule',category:'contract',severity:'low',title:'Splatnost faktury',
  requirement:quote,impact:'Sledujte vlastní splatnost.',action:'Ověřte splatnost v originálu.',
  evidence:[{documentId:'F1.1',version:'syntetická-verze',locator:'s. 2',quote}]}],
 gaps:[gap],rejectedFindings:0};
const offer:SavedOffer={id:'621cf789-cb93-43a7-b515-ebc6ba4ca6b7',reference,title:report.title,updatedAt:'2026-12-03T08:00:00Z',
 revision:2,draft:'Uložený pracovní text bez údajů o pokrytí.',report,completed:[]};

for(const width of [320,390,1440])test(`coverage from the report survives draft edits and reopen at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:width===320?568:width===390?844:900});
 const calls:string[]=[];
 await page.route('**/api/**',route=>{
  const request=route.request();
  const path=new URL(request.url()).pathname;
  calls.push(request.method()+' '+path);
  if(path==='/api/account'&&request.method()==='GET')return route.fulfill({json:{customer:account}});
  if(path==='/api/nen/analysis'&&request.method()==='GET')return route.fulfill({json:{available:true}});
  if(path==='/api/nen/analysis'&&request.method()==='POST'){
   expect(request.postDataJSON()).toEqual({reference});
   return route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'result',report})+'\n'});
  }
  if(path==='/api/customer-offers'&&request.method()==='GET')return route.fulfill({json:{offers:[offer]}});
  if(path==='/api/customer-offers/'+offer.id&&request.method()==='GET')return route.fulfill({json:offer});
  return route.abort();
 });
 const editor=page.getByRole('dialog',{name:'Pracovní nabídka'});
 const coverage=editor.getByRole('region',{name:'Rozsah převzatých podkladů'});
 const draft=editor.getByRole('textbox',{name:'Upravit návrh nabídky'});
 const details=coverage.locator('summary');
 const check=editor.getByRole('button',{name:'Kontrolní seznam'});
 const storage=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 await page.goto('/app/nova');
 await page.getByRole('textbox',{name:/Číslo veřejné zakázky/}).fill(reference);
 await page.getByRole('button',{name:'Zpracovat podklady k nabídce'}).click();
 await expect(coverage).toBeVisible();
 await page.waitForLoadState('networkidle');
 expect(calls.filter(call=>!call.startsWith('GET '))).toEqual(['POST /api/nen/analysis']);
 const justOpened=[...calls];
 const originalStorage=await storage();
 await expect(coverage).toContainText('Ve snímku zůstaly mezery k ruční kontrole.');
 await expect(coverage.locator('time')).toHaveAttribute('datetime',checkedAt);
 await expect(coverage).toContainText('Úplnost ani aktuální verzi zadání tento snímek nepotvrzuje.');
 await expect(coverage.getByText(gap,{exact:true})).toBeHidden();
 await expect(editor.getByRole('button',{name:'Uložit nabídku',exact:true})).toBeEnabled();
 await expect(editor.getByRole('button',{name:'Stáhnout návrh DOCX'})).toBeEnabled();
 await draft.fill('Upravený text nabídky bez varování.');
 await details.focus();
 await page.keyboard.press('Enter');
 await expect(coverage.getByText(gap,{exact:true})).toBeVisible();
 await expect(coverage.getByText('Částečně zpracováno: '+partialName,{exact:true})).toBeVisible();
 await expect(coverage).toContainText('Nezpracováno: Nečitelná příloha.pdf');
 await expect(coverage.getByText(partialNote,{exact:true})).toBeVisible();
 await expect(coverage.locator('img')).toHaveCount(0);
 await check.click();
 await expect(coverage.getByText(gap,{exact:true})).toBeVisible();
 await expect(editor.getByRole('button',{name:'Stáhnout pro interní kontrolu (.txt)'})).toBeVisible();
 expect(await editor.locator('.customer-editor-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(await storage()).toEqual(originalStorage);
 expect(calls).toEqual(justOpened);

 await page.goto('/app/nabidky');
 await page.getByRole('button',{name:'Otevřít '+offer.title}).click();
 await expect(draft).toHaveValue(offer.draft);
 await expect(coverage.locator('time')).toHaveAttribute('datetime',checkedAt);
 await expect(coverage).toContainText('Ve snímku zůstaly mezery k ruční kontrole.');
 await page.waitForLoadState('networkidle');
 const reopened=[...calls];
 await details.click();
 await expect(coverage.getByText(gap,{exact:true})).toBeVisible();
 const attach=editor.getByRole('checkbox',{name:'Přidat interní přílohu se zdroji a mezerami'});
 await expect(attach).not.toBeChecked();
 const button=editor.getByRole('button',{name:'Stáhnout návrh DOCX'});
 const cleanEvent=page.waitForEvent('download');
 await button.click();
 const clean=await cleanEvent;
 expect(clean.suggestedFilename()).toBe('pracovni-nabidka-N006-26-V00034418.docx');
 const plainXml=await documentPart(await clean.path());
 expect(plainXml).toContain(offer.draft);
 expect(plainXml).not.toContain('Interní kontrola zadávacích podkladů');
 await expect(attach).toHaveAccessibleDescription('Platí pro jedno stažení. Příloha je pro interní kontrolu, ne k podání.');
 const label=editor.locator('.offer-docx-source-choice');
 const box=await label.boundingBox();
 expect(box?.height).toBeGreaterThanOrEqual(44);
 expect(box?.x).toBeGreaterThanOrEqual(0);
 expect((box?.x??0)+(box?.width??0)).toBeLessThanOrEqual(width);
 await attach.focus();
 await page.keyboard.press('Space');
 await expect(attach).toBeChecked();
 await expect(label).toHaveCSS('outline-style','solid');
 await expect(button).toHaveAccessibleDescription('Platí pro jedno stažení. Příloha je pro interní kontrolu, ne k podání. Word je pracovní text. Pokud zadavatel vyžaduje vlastní cenovou tabulku, Word ji nenahrazuje.');
 const reviewEvent=page.waitForEvent('download');
 await button.click();
 const review=await reviewEvent;
 expect(review.suggestedFilename()).toBe('pracovni-nabidka-N006-26-V00034418-interni-kontrola.docx');
 const reviewXml=await documentPart(await review.path());
 expect(reviewXml).toContain(plainXml.split('<w:sectPr>')[0].trim());
 expect(reviewXml).toContain('Snímek analýzy (UTC): '+checkedAt);
 expect(reviewXml).toContain('Podmínky.pdf [F1 / F1.1] · Verze: syntetická-verze · Místo: s. 2');
 expect(reviewXml).toContain('K ručnímu ověření: '+gap);
 expect(reviewXml).toContain('Nezpracováno: Nečitelná příloha.pdf [F3]');
 expect(reviewXml).not.toContain(quote);
 expect(reviewXml).not.toContain(partialNote);
 await expect(attach).not.toBeChecked();
 const nextEvent=page.waitForEvent('download');
 await button.click();
 const plainAgain=await nextEvent;
 expect(plainAgain.suggestedFilename()).toBe(clean.suggestedFilename());
 expect(await documentPart(await plainAgain.path())).toBe(plainXml);
 expect(calls).toEqual(reopened);
 expect(calls.filter(call=>!call.startsWith('GET '))).toEqual(['POST /api/nen/analysis']);
});

test('older empty reports and read files without known gaps do not imply completeness',async({page})=>{
 const empty={...offer,id:'8da7a9a0-c5e5-4db4-b3bc-76a8c9fcfa78',title:'Bez doložených bodů',
  report:{...report,title:'Bez doložených bodů',files:[],gaps:[],findings:[],bibliography:[]}};
 const read={...offer,title:'Načtený snímek',
  report:{...report,title:'Načtený snímek',files:report.files.slice(0,1),gaps:[]}};
 const writes:string[]=[];
 await page.route('**/api/**',route=>{
  const request=route.request();
  const path=new URL(request.url()).pathname;
  if(request.method()!=='GET'){writes.push(path);return route.abort();}
  if(path==='/api/account')return route.fulfill({json:{customer:account}});
  if(path==='/api/customer-offers')return route.fulfill({json:{offers:[empty,read]}});
  if(path==='/api/customer-offers/'+empty.id)return route.fulfill({json:empty});
  if(path==='/api/customer-offers/'+read.id)return route.fulfill({json:read});
  return route.abort();
 });
 await page.goto('/app/nabidky');
 const editor=page.getByRole('dialog',{name:'Pracovní nabídka'});
 const coverage=editor.getByRole('region',{name:'Rozsah převzatých podkladů'});
 await page.getByRole('button',{name:'Otevřít '+empty.title}).click();
 await expect(coverage).toContainText('Snímek neobsahuje přehled souborů.');
 await expect(coverage).toContainText('To neznamená, že zakázka nemá požadavky ani povinné přílohy.');
 await expect(coverage.locator('summary')).toHaveCount(0);
 await editor.getByRole('button',{name:'Zavřít',exact:true}).click();
 await page.getByRole('button',{name:'Otevřít '+read.title}).click();
 await expect(coverage).toContainText('Ve snímku nejsou zaznamenané mezery.');
 await expect(coverage).toContainText('Úplnost ani aktuální verzi zadání tento snímek nepotvrzuje.');
 await expect(coverage.locator('summary')).toHaveCount(0);
 expect(writes).toEqual([]);
});

test('keeps an unreadable replacement as a gap when editing and exporting a saved working offer',async({page})=>{
 type PublicAmendment={id:string; replacements:{key:string;old:string;current:string}[]};
 const publicAmendments:PublicAmendment[]=JSON.parse(await readFile(new URL('../../docs/qa/public-amendments/cases.json',import.meta.url),'utf8'));
 const scenario=publicAmendments.find(fixture=>fixture.id==='P26V00000118');
 if(!scenario)throw new Error('Public amendment fixture missing');
 const price=scenario.replacements.find(row=>row.key==='price');
 const contract=scenario.replacements.find(row=>row.key==='contract');
 if(!price||!contract)throw new Error('Expected two separate replacement documents');
 const gap='Aktualizovanou cenovou přílohu nelze přečíst. Kalkulaci ověřte v originálu.';
 // Map the public example's document roles into a synthetic NEN-shaped record.
 // This app only accepts NEN references, not the public E-ZAK reference used in the fixture.
 const snapshot:NenAnalysis={reference,title:'Přejímka změny zadání',authority:null,checkedAt,
  files:[{id:'P1',name:price.old,status:'read',notes:[]},
   {id:'P2',name:price.current,status:'unreadable',notes:['TESTOVACÍ POZNÁMKA NEPATŘÍ DO WORDU']},
   {id:'S2',name:contract.current,status:'read',notes:[]}],
  bibliography:[{id:'D-P1',fileId:'P1',name:price.old,version:'starý snímek',locator:'list 1'},
   {id:'D-S2',fileId:'S2',name:contract.current,version:'revize smlouvy',locator:'s. 2'}],
  findings:[{id:'AM-01',method:'source_rule',category:'contract',severity:'low',title:'Prověřit změnu v návrhu smlouvy',
   requirement:'Zkontrolovat změnu v originálu.',impact:'Dopad na plán realizace.',action:'Prověřit skutečný rozsah.',
   evidence:[{documentId:'D-S2',version:'revize smlouvy',locator:'s. 2',quote:'TESTOVACÍ CITACE NEPATŘÍ DO WORDU'}]}],
  gaps:[gap],rejectedFindings:0};
 const seeded:SavedOffer={...offer,reference,title:snapshot.title,report:snapshot,
  draft:'Původní pracovní návrh s neověřenou kalkulací.'};
 savedOfferSchema.parse(seeded);
 const unsafe:string[]=[];
 await page.setViewportSize({width:320,height:685});
 await page.route('**/*',route=>{
  const req=route.request(), url=new URL(req.url());
  if(url.origin!=='http://127.0.0.1:5173'||req.method()!=='GET'){
   unsafe.push(req.method()+' '+url.pathname);return route.abort();
  }
  if(url.pathname==='/api/account')return route.fulfill({json:{customer:account}});
  if(url.pathname==='/api/customer-offers')return route.fulfill({json:{offers:[seeded]}});
  if(url.pathname==='/api/customer-offers/'+seeded.id)return route.fulfill({json:seeded});
  if(url.pathname.startsWith('/api/')){unsafe.push('GET '+url.pathname);return route.abort();}
  return route.continue();
 });
 await page.goto('/app/nabidky');
 await page.getByRole('button',{name:'Otevřít '+seeded.title}).click();
 const editor=page.getByRole('dialog',{name:'Pracovní nabídka'});
 const coverage=editor.getByRole('region',{name:'Rozsah převzatých podkladů'});
 const textbox=editor.getByRole('textbox',{name:'Upravit návrh nabídky'});
 await expect(textbox).toHaveValue(seeded.draft);
 await page.waitForLoadState('networkidle');
 const handoff='Cena zůstává otevřená; kalkulant musí ověřit aktuální originál.';
 await textbox.fill(handoff);
 await coverage.locator('summary').click();
 await expect(coverage).toContainText('Nezpracováno: '+price.current);
 await expect(coverage).toContainText(gap);
 const button=editor.getByRole('button',{name:'Stáhnout návrh DOCX'});
 const optIn=editor.getByRole('checkbox',{name:'Přidat interní přílohu se zdroji a mezerami'});
 await optIn.check();
 const withSources=page.waitForEvent('download');
 await button.click();
 const internal=await withSources;
 const rich=await documentPart(await internal.path());
 expect(internal.suggestedFilename()).toBe('pracovni-nabidka-N006-26-V00034418-interni-kontrola.docx');
 expect(rich).toContain(handoff);
 expect(rich).toContain('Nezpracováno: '+price.current+' [P2]');
 expect(rich).toContain('K ručnímu ověření: '+gap);
 expect(rich).toContain(contract.current+' [S2 / D-S2] · Verze: revize smlouvy');
 expect(rich).not.toContain('TESTOVACÍ');
 expect(rich).not.toContain('[P1 / D-P1] · Verze');
 expect(rich).not.toContain(seeded.draft);
 await expect(optIn).not.toBeChecked();
 const withoutSources=page.waitForEvent('download');
 await button.click();
 const clean=await withoutSources;
 const plain=await documentPart(await clean.path());
 expect(clean.suggestedFilename()).toBe('pracovni-nabidka-N006-26-V00034418.docx');
 expect(plain).toContain(handoff);
 expect(plain).not.toContain(contract.current);
 expect(plain).not.toContain(price.current);
 expect(plain).not.toContain('Interní kontrola zadávacích podkladů');
 expect(unsafe).toEqual([]);
});
