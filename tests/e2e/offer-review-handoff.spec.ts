import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import type {SavedOffer} from '../../packages/schemas/src/index';

const account={id:'d561349b-1243-428b-9e7f-e44c647997fb',email:'qa-not-in-file@example.test',credits:1};
const quote='Dodavatel předloží podepsaný formulář. <img src="/literal">\nOtevřené kroky: Cena & podpis.';
const title='Železniční zabezpečení';
const reference='N006/26/V00015697';
const offer:SavedOffer={
 id:'621cf789-cb93-43a7-b515-ebc6ba4ca6b7',reference,title,revision:1,updatedAt:'2026-12-03T08:00:00Z',
 draft:'SOUKROMÝ TEXT A CENA, které nepatří do interního přehledu.',completed:['prepare-price','stale-id'],
 report:{reference,title,authority:null,checkedAt:'2026-12-01T10:00:00Z',
  bibliography:[{id:'zd-1',fileId:'original-2',version:'verze 2',name:'Výzva.pdf',locator:'str. 7'}],
  files:[{id:'partial-2',name:'Příloha.pdf',status:'partial',notes:['Nedočtená strana 2']}],
  findings:[{id:'f1',title:'Podepsat formulář',category:'submission',severity:'high',requirement:'Použijte původní formulář.',
   impact:'Hrozí neúplnost.',action:'Ověřte předepsaný podpis.',
   evidence:[{documentId:'zd-1',version:'verze 2',locator:'str. 7',quote}]}],
  gaps:['Zkontrolujte vysvětlení č. 2.'],rejectedFindings:0},
};

for(const width of [320,1440])test(`downloads the current internal review handoff without data mutations at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:800});
 await page.route('**/api/account',route=>route.fulfill({json:{customer:account}}));
 await page.route('**/api/customer-offers',route=>route.fulfill({json:{offers:[offer]}}));
 await page.route('**/api/customer-offers/'+offer.id,route=>route.fulfill({json:offer}));
 await page.goto('/app/nabidky');
 const open=page.getByRole('button',{name:'Otevřít '+title});
 await open.click();
 const editor=page.getByRole('dialog',{name:'Pracovní nabídka'});
 await editor.getByRole('button',{name:'Kontrolní seznam'}).click();
 const panel=editor.getByRole('region',{name:'Kontrolní seznam nabídky'});
 const action=panel.getByRole('button',{name:'Stáhnout pro interní kontrolu (.txt)',exact:true});
 const coverage=panel.getByRole('checkbox',{name:/Prověřit úplnost podkladů/});
 const submit=panel.getByRole('checkbox',{name:/Ověřit lhůtu a způsob podání/});
 await expect(submit).toHaveAccessibleName(/Zveřejnění v NEN neurčuje, kde ani jak nabídku podat.*předepsaný kanál podání.*rozpor vyjasněte se zadavatelem/);
 const submitGuide=await submit.evaluate(input=>input.closest('label')?.textContent?.replace('Ověřit lhůtu a způsob podání','').trim()??'');
 expect(submitGuide).toContain('Zveřejnění v NEN neurčuje');
 expect(submitGuide).not.toContain('podat jej v NEN');
 await expect(action).toBeVisible();
 await page.waitForLoadState('networkidle');
 const previousRequests:string[]=[];
 page.on('request',req=>previousRequests.push(req.method()+' '+req.url()));
 const storage=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 const stored=await storage();
 let downloadCount=0;
 page.on('download',()=>{downloadCount++;});
 await coverage.check();
 expect(downloadCount).toBe(0);
 async function exportText(){
  const download=page.waitForEvent('download');
  await action.focus();
  await page.keyboard.press('Enter');
  const file=await download;
  expect(file.suggestedFilename()).toBe('interni-kontrola-N006-26-V00015697.txt');
  return new TextDecoder('utf-8',{fatal:true}).decode(await readFile(await file.path()));
 }
 const text=await exportText();
 expect(text).toContain('Označeno v návrhu: 2 z 4');
 expect(text).toContain('Podklad: Výzva.pdf\nIdentifikátor souboru: original-2\nIdentifikátor dokumentu: zd-1\nVerze v analýze: verze 2\nUmístění: str. 7');
 expect(text).toContain('  | '+quote.replaceAll('\n','\n  | '));
 expect(text.match(/^Otevřené kroky:/gm)).toEqual(['Otevřené kroky:']);
 expect(text).toContain('Přečteno částečně: Příloha.pdf');
 expect(text).toContain('Mezera uvedená v analýze: Zkontrolujte vysvětlení č. 2.');
 expect(text).toContain('Další krok: '+submitGuide);
 expect(text).toContain('Tento přehled nic nepodává.');
 expect(text).not.toContain('podat jej v NEN');
 expect(text).not.toContain('K ověření: Prověřit úplnost podkladů');
 expect(text).not.toContain(offer.draft);
 expect(text).not.toContain(account.email);
 expect(text).not.toContain(offer.id);
 expect(text).toContain('neuložené změny');
 expect(await editor.evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(await storage()).toEqual(stored);
 expect(previousRequests).toEqual([]);

 await editor.getByRole('button',{name:'Zavřít',exact:true}).click();
 await open.click();
 await editor.getByRole('button',{name:'Kontrolní seznam'}).click();
 await expect(coverage).not.toBeChecked();
 await page.waitForLoadState('networkidle');
 const reopenedReads=[...previousRequests];
 expect(reopenedReads).toContain('GET '+new URL('/api/customer-offers/'+offer.id,page.url()).href);
 expect(reopenedReads.every(call=>[
  'GET '+new URL('/api/customer-offers',page.url()).href,
  'GET '+new URL('/api/customer-offers/'+offer.id,page.url()).href,
 ].includes(call))).toBe(true);
 const reopened=await exportText();
 expect(reopened).toContain('Označeno v návrhu: 1 z 4');
 expect(reopened).toContain('K ověření: Prověřit úplnost podkladů');
 expect(previousRequests).toEqual(reopenedReads);
});

test('rejects an oversized handoff with visible recovery and no partial download',async({page})=>{
 const large={...offer,report:{...offer.report,gaps:['ž'.repeat(140_000)]}};
 await page.route('**/api/account',route=>route.fulfill({json:{customer:account}}));
 await page.route('**/api/customer-offers',route=>route.fulfill({json:{offers:[offer]}}));
 await page.route('**/api/customer-offers/'+offer.id,route=>route.fulfill({json:large}));
 await page.goto('/app/nabidky');
 await page.getByRole('button',{name:'Otevřít '+title}).click();
 const editor=page.getByRole('dialog',{name:'Pracovní nabídka'});
 await editor.getByRole('button',{name:'Kontrolní seznam'}).click();
 let downloadCount=0;page.on('download',()=>{downloadCount++;});
 await editor.getByRole('button',{name:'Stáhnout pro interní kontrolu (.txt)',exact:true}).click();
 await expect(editor.getByRole('alert')).toContainText('Přehled je příliš rozsáhlý. Nebyl stažen žádný neúplný soubor.');
 expect(downloadCount).toBe(0);
 await expect(editor.getByRole('checkbox',{name:/Prověřit úplnost podkladů/})).toBeVisible();
});
