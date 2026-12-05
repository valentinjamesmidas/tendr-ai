import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {Uint8ArrayReader,TextWriter,ZipReader} from '@zip.js/zip.js';
import type {SavedOffer} from '../../packages/schemas/src/index';

const account={id:'d561349b-1243-428b-9e7f-e44c647997fb',email:'qa-not-in-file@example.test',credits:1};
const quote='Dodavatel předloží podepsaný formulář. <img src="/literal">\nOtevřené kroky: Cena & podpis.';
const title='Železniční zabezpečení';
const reference='N006/26/V00015697';
const offer:SavedOffer={
 id:'621cf789-cb93-43a7-b515-ebc6ba4ca6b7',reference,title,revision:1,updatedAt:'2026-12-03T08:00:00Z',
 draft:'SOUKROMÝ TEXT A CENA, které nepatří do interního přehledu.',completed:['prepare-price','prepare-price','stale-id'],
 report:{reference,title,authority:null,checkedAt:'2026-12-01T10:00:00Z',
  bibliography:[{id:'zd-1',fileId:'original-2',version:'verze 2',name:'Výzva.pdf',locator:'str. 7'}],
  files:[{id:'partial-2',name:'Příloha.pdf',status:'partial',notes:['Nedočtená strana 2']}],
  findings:[{id:'f1',title:'Podepsat formulář',category:'submission',severity:'high',requirement:'Použijte původní formulář.',
   impact:'Hrozí neúplnost.',action:'Ověřte předepsaný podpis.',
   evidence:[{documentId:'zd-1',version:'verze 2',locator:'str. 7',quote}]}],
  gaps:['Zkontrolujte vysvětlení č. 2.'],rejectedFindings:0},
};

for(const width of [320,390,1440])test(`keeps Word usable and checklist honest at ${width}px`,async({page},testInfo)=>{
 await page.setViewportSize({width,height:width===320?568:844});
 const writes:string[]=[];
 await page.route('**/api/**',route=>{
  const request=route.request(), name=new URL(request.url()).pathname;
  if(request.method()!=='GET'){writes.push(request.method()+' '+name);return route.abort();}
  if(name==='/api/account')return route.fulfill({json:{customer:account}});
  if(name==='/api/customer-offers')return route.fulfill({json:{offers:[offer]}});
  if(name==='/api/customer-offers/'+offer.id)return route.fulfill({json:offer});
  writes.push('UNEXPECTED '+name);
  return route.abort();
 });
 await page.goto('/app/nabidky');
 await page.getByRole('button',{name:'Otevřít '+title}).click();
 const editor=page.getByRole('dialog',{name:'Pracovní nabídka'});
 const card=editor.getByRole('region',{name:'Než předáte pracovní Word'});
 await expect(card).toContainText('1 z 4 kroků je zaškrtnuto.');
 await expect(card).toContainText('Zkontrolujte podklady.');
 const action=card.getByRole('button',{name:'Projít kroky'});
 await action.focus();
 expect((await action.boundingBox())?.height).toBeGreaterThanOrEqual(44);
 await page.keyboard.press('Enter');
 const checklist=editor.getByRole('region',{name:'Kontrolní seznam nabídky'});
 await expect(checklist.getByRole('heading',{name:'Kroky k ruční kontrole'})).toBeFocused();
 for(const checkbox of await checklist.getByRole('checkbox').all())await checkbox.check();
 await expect(card).toContainText('Všechny kroky v tomto seznamu jsou zaškrtnuté.');
 await expect(card).toContainText('Zaškrtnutí nepotvrzuje správnost ani připravenost k podání.');
 await expect(card).toContainText('Zkontrolujte podklady.');
 await checklist.getByRole('checkbox',{name:/Podepsat formulář/}).uncheck();
 await expect(card).toContainText('3 z 4 kroků je zaškrtnuto.');
 if(process.env.TENDR_WORD_PROOF_DIR)await card.screenshot({path:process.env.TENDR_WORD_PROOF_DIR+'/word-preflight-'+width+'.png'});
 else if(testInfo.retry)await testInfo.attach('Kontrola před Wordem',{body:await card.screenshot(),contentType:'image/png'});
 const before=await page.evaluate(()=>JSON.stringify({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 const download=page.waitForEvent('download');
 await editor.getByRole('button',{name:'Stáhnout návrh DOCX',exact:true}).click();
 const file=await download;
 const zip=new ZipReader(new Uint8ArrayReader(new Uint8Array(await readFile(await file.path()))));
 try {
  const part=(await zip.getEntries()).find(e=>e.filename==='word/document.xml');
  if(!part||part.directory||!part.getData)throw new Error('Missing native Word document');
  const xml=await part.getData(new TextWriter());
  expect(xml).toContain('SOUKROMÝ TEXT A CENA');
  expect(xml).not.toContain('Než předáte pracovní Word');
 } finally {await zip.close();}
 expect(await page.evaluate(()=>JSON.stringify({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}))).toEqual(before);
 expect(await editor.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(writes).toEqual([]);
});
