import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('construction journey: bid editing and export with supporting analysis',async({page})=>{
 await page.goto('/?reference=N006%2F26%2FV00018665');
 await expect(page.getByRole('heading',{name:'Dostupná dokumentace'})).toBeVisible();
 await page.getByRole('button',{name:'Připravit ukázkovou nabídku',exact:true}).click();
 await expect(page.getByRole('dialog')).toContainText('Simulovaná platba');
 await expect(page.getByRole('dialog')).toContainText(/9\s999\sKč/);
 await page.getByTestId('simulate-payment').click();
 const attachments=page.getByRole('row',{name:/Povinné přílohy/});
 await expect(attachments).toContainText('položkový rozpočet a harmonogram');
 await attachments.getByRole('button',{name:/Technická specifikace/}).click();
 await expect(page.getByRole('dialog')).toContainText('Nabídka musí obsahovat položkový rozpočet a harmonogram.');
 await page.getByRole('button',{name:'Zavřít zdroj'}).click();
 await expect(page.getByRole('button',{name:'Stáhnout balíček nabídky'})).toHaveCount(0);
 await page.getByRole('button',{name:'Simulovat kontrolu specialistkou'}).click();
 const offer=page.getByRole('textbox',{name:'Upravit návrh nabídky'});
 await expect(offer).toHaveValue(/položkový rozpočet a harmonogram/);
 await offer.fill('Upravený pracovní návrh');
 const bidDownloadPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'Stáhnout balíček nabídky'}).click();
 const bid=await bidDownloadPromise;
 expect(bid.suggestedFilename()).toBe('nabidka-N006-26-V00018665.md');
 expect(await readFile(await bid.path(),'utf8')).toBe('Upravený pracovní návrh');
 await page.emulateMedia({media:'print'});
 await expect(page.locator('.offer-print')).toBeVisible();
 await expect(page.locator('.offer-print')).toHaveText('Upravený pracovní návrh');
 await expect(page.getByRole('heading',{name:'Matice požadavků'})).toBeHidden();
 await expect(offer).toBeHidden();
 await page.emulateMedia({media:'screen'});
 await page.getByRole('tab',{name:'Analýza podkladů'}).click();
 await expect(page.getByRole('heading',{name:'Pokračovat po vyjasnění podmínek'})).toBeVisible();
 await expect(page.locator('.calc-total')).toContainText('727');
 await page.locator('.evidence-links button').first().click();
 await expect(page.getByRole('dialog')).toContainText('SYNTETICKÁ DEMO');
 await page.getByRole('button',{name:'Zavřít zdroj'}).click();
 await page.getByRole('tab',{name:'Kvalifikace',exact:true}).click();
 await expect(page.getByText('Chybí důkaz', {exact:true})).toBeVisible();
 await page.getByRole('tab',{name:'Dotazy zadavateli'}).click();
 await page.getByRole('button',{name:'Vytvořit návrh ze zjištění'}).click();
 await expect(page.getByLabel('Upravit návrh dotazů')).toHaveValue(/N006\/26\/V00018665/);
 const downloadPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'Export JSON'}).click();
 const file=await downloadPromise;
 expect(file.suggestedFilename()).toBe('audit-N006-26-V00018665.json');
 await page.reload();
 await expect(page.getByRole('button',{name:'Připravit ukázkovou nabídku',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Export JSON'})).toHaveCount(0);
});
test('validation and IT fixture on mobile',async({page})=>{
 await page.setViewportSize({width:1024,height:900});await page.goto('/');
 await expect(page.getByRole('heading',{name:/Nabídky do veřejných zakázek s pomocí AI/})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.getByLabel('Číslo veřejné zakázky').fill('not-a-reference');
 await page.getByRole('button',{name:'Zpracovat podklady k nabídce',exact:true}).click();
 await expect(page.getByRole('alert')).toBeVisible();
 await page.goto('/?reference=N006%2F26%2FV00020420');
 await page.getByRole('button',{name:'Připravit ukázkovou nabídku',exact:true}).click();
 await page.getByTestId('simulate-payment').click();
 await page.getByRole('button',{name:'Simulovat kontrolu specialistkou'}).click();
 await expect(page.getByRole('textbox',{name:'Upravit návrh nabídky'})).toHaveValue(/plán migrace/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test('NEN intake sends just the reference and shows the sourced result',async({page})=>{
 const reference='N006/26/V00018665';
 const quote='Lhůta pro podání nabídek končí 18. 12. 2026 v 9:00.';
 await page.route('**/api/nen/analysis',async route=>{
  if (route.request().method()==='GET') {
   await route.fulfill({json:{available:true}});
   return;
  }
  expect(route.request().postDataJSON()).toEqual({reference});
  await route.fulfill({
   contentType:'application/x-ndjson',
   body:[
    {type:'progress',stage:'reading',detail:'Čteme výzvu.'},
    {type:'result',report:{
     reference,title:'Testovací zakázka',authority:null,checkedAt:'2026-11-25T11:00:00.000Z',
     bibliography:[{id:'F1.1',fileId:'F1',name:'Výzva.pdf',version:'1',locator:'Strana 2'}],
     files:[{id:'F1',name:'Výzva.pdf',status:'partial',notes:['Strana 4 vyžaduje OCR.']}],
     gaps:[],rejectedFindings:0,
     findings:[{id:'R1',category:'submission',severity:'critical',title:'Lhůta pro podání',
      requirement:quote,impact:'Po lhůtě se nabídka nevyhodnotí.',action:'Naplánujte podání s předstihem.',
      evidence:[{documentId:'F1.1',version:'1',locator:'Strana 2',quote}]}],
    }},
   ].map(event=>JSON.stringify(event)).join('\n')+'\n',
  });
 });
 await page.goto('/#analyza');
 await page.getByRole('textbox',{name:/Číslo veřejné zakázky/}).fill('n006-26-v00018665');
 await page.getByRole('button',{name:'Zanalyzovat zakázku'}).click();
 await expect(page.getByRole('heading',{name:'Testovací zakázka'})).toBeVisible();
 await expect(page.getByText('Naplánujte podání s předstihem.')).toBeVisible();
 await page.getByText('Výzva.pdf · Strana 2').click();
 await expect(page.locator('blockquote')).toHaveText(quote);
 await expect(page.getByText('Strana 4 vyžaduje OCR.')).toBeVisible();
 await expect(page.getByRole('dialog',{name:'Pracovní nabídka'})).toHaveCount(0);
 await page.getByRole('link',{name:'Příprava nabídky',exact:true}).click();
 await page.getByRole('textbox',{name:/Číslo veřejné zakázky/}).fill('https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00018665');
 await page.getByRole('button',{name:'Zpracovat podklady k nabídce',exact:true}).click();
 const offer=page.getByRole('dialog',{name:'Pracovní nabídka'});
 await expect(offer.getByRole('textbox',{name:'Upravit návrh nabídky'})).toHaveValue(/Strana 2/);
 await offer.getByRole('button',{name:/Kontrolní seznam/}).click();
 await offer.getByRole('checkbox',{name:/Lhůta pro podání/}).check();
 await expect(offer.getByRole('progressbar')).toHaveAttribute('value','1');
 await offer.getByRole('button',{name:'E-mail s přílohami'}).click();
 await offer.getByLabel('Příjemce',{exact:true}).fill('zadavatel@example.invalid');
 const messageDownload=page.waitForEvent('download');
 await offer.getByRole('button',{name:'Stáhnout zprávu (.eml)'}).click();
 const email=await messageDownload;
 expect(await readFile(await email.path(),'utf8')).toContain("filename*=UTF-8''nabidka-N006-26-V00018665.md");
});

test('the public bid sample and quote-only pricing lead to the expected actions',async({page})=>{
 const account={id:'d561349b-1243-428b-9e7f-e44c647997fb',email:'tester@example.com',credits:1};
 await page.route('**/api/account',async route=>{
  if(route.request().method()==='GET'){await route.fulfill({json:{customer:null}});return;}
  expect(route.request().postDataJSON()).toMatchObject({action:'register',email:account.email,ico:'99112230',privacyAccepted:true});
  await route.fulfill({json:{customer:account}});
 });
 await page.route('**/api/subscription-requests',async route=>{
  const body=route.request().postDataJSON();
  expect(body).toMatchObject({selection:{plan:'offer',billing:'once',reference:'N006/26/V00015697'},email:account.email});
  await route.fulfill({status:201,json:{requestId:body.requestId}});
 });
 await page.goto('/');
 await page.getByRole('button',{name:'Otevřít ukázkovou nabídku',exact:true}).click();
 const example=page.getByRole('dialog',{name:'Ukázková nabídka'});
 await expect(example).toContainText('N006/26/V00015697');
 await example.getByRole('tab',{name:'Nabídková cena'}).click();
 await expect(example.getByRole('table')).toContainText(/421\s080\sKč/);
 const sampleDownload=page.waitForEvent('download');
 await example.getByRole('button',{name:'Stáhnout PDF'}).click();
 expect((await sampleDownload).suggestedFilename()).toBe('nabidka-N006-26-V00015697.pdf');
 await example.getByRole('button',{name:'Zavřít',exact:true}).click();
 await expect(page.getByRole('region',{name:'Příprava nabídky s asistencí'})).toContainText('Formulář nezahajuje online platbu.');
 await expect(page.getByRole('article',{name:'Business',exact:true})).toHaveCount(0);
 await page.getByRole('textbox',{name:'Číslo NEN nebo odkaz pro poptávku'}).fill('N006/26/V00015697');
 await page.getByRole('button',{name:'Poptat přípravu nabídky',exact:true}).click();
 const register=page.getByRole('dialog',{name:'Vytvořit účet'});
 await register.getByLabel('Jméno a příjmení',{exact:true}).fill('Alex Evaluační');
 await register.getByLabel('IČO',{exact:true}).fill('99112230');
 await register.getByLabel('Telefon',{exact:true}).fill('+420 777 101 202');
 await register.getByLabel('E-mail',{exact:true}).fill(account.email);
 await register.getByLabel('Heslo',{exact:true}).fill('test-password-not-used-in-production');
 await register.getByRole('checkbox').check();
 await register.getByRole('button',{name:'Vytvořit účet',exact:true}).click();
 const order=page.getByRole('dialog',{name:'Poptávka',exact:true});
 await expect(order).toContainText(/9\s999\sKč/);
 await order.getByRole('button',{name:'Odeslat poptávku'}).click();
 await expect(page.getByRole('dialog',{name:'Poptávka uložena'})).toBeVisible();
 await page.getByRole('button',{name:'Hotovo',exact:true}).click();
 await expect(page.getByRole('button',{name:'1 kredit',exact:true})).toBeVisible();
});

test('a real public report opens without a credit and tracks its checklist',async({page})=>{
 let freshAnalysisRequests=0;
 await page.route('**/api/nen/analysis',async route=>{
  if(route.request().method()==='POST')freshAnalysisRequests++;
  await route.fulfill({json:{available:true}});
 });
 await page.goto('/#ukazky');
 await page.getByRole('button',{name:/Externí evaluace pro projekt Obec pro všechny.*Otevřít uloženou analýzu/}).click();
 const report=page.locator('.nen-report');
 await expect(report.getByText('Uložená analýza',{exact:true})).toBeVisible();
 await expect(report.getByLabel('Údaje z profilu NEN')).toContainText('24. 8. 2026');
 await report.getByRole('button',{name:'Checklist před podáním'}).click();
 await report.getByRole('checkbox',{name:/Lhůta pro podání nabídek/}).check();
 await expect(report.getByRole('progressbar',{name:'Postup checklistu'})).toHaveAttribute('value','1');
 expect(freshAnalysisRequests).toBe(0);
});

test('attachment suggestions reveal exact source evidence but do not become checklist tasks',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 const quote='Výpis z obchodního rejstříku, pokud právní předpis zápis vyžaduje.';
 const context='Dodavatel prokáže splnění profesní způsobilosti doložením:';
 const shortQuote='2. Návrh smlouvy.';
 const shortContext='Povinné součásti nabídky:';
 await page.route('**/nen-examples/15697.json',async route=>{
  const response=await route.fetch();
  const report=await response.json();
  report.bibliography.push({id:'B1.1',fileId:'B1',name:'Podmínky.pdf',version:'review-example',locator:'Strana 4'});
  const contentVersion='a'.repeat(64);
  report.files.push({id:'B0',name:'Původní oznámení.pdf',status:'read',notes:[],publication:{kind:'clarification',publishedAt:'2026-07-01T15:01:00+02:00',contentVersion}});
  report.files.push({id:'B1',name:'Podmínky.pdf',status:'read',notes:[],sameContentAs:'B0',publication:{kind:'documentation',publishedAt:'2026-07-01T15:07:00+02:00',contentVersion}});
  report.attachmentCandidates=[{documentId:'B1.1',version:'review-example',locator:'Strana 4',quote,supportingQuote:context,condition:'conditional'},
   {documentId:'B1.1',version:'review-example',locator:'Strana 4',quote:shortQuote,supportingQuote:shortContext}];
  await route.fulfill({response,json:report});
 });
 await page.goto('/#ukazky');
 await page.getByRole('button',{name:/Externí evaluace pro projekt Obec pro všechny.*Otevřít uloženou analýzu/}).click();
 const candidates=page.getByRole('region',{name:'Možné přílohy k ověření'});
 await expect(candidates).toContainText('ne o potvrzené povinnosti');
 const files=page.getByRole('region',{name:'Přehled souborů'});
 await expect(files.getByText('Typ publikace: Vysvětlení', {exact:false})).toBeVisible();
 await expect(files.getByText('Typ publikace: Zadávací dokumentace', {exact:false})).toBeVisible();
 const source=candidates.locator('summary').first();
 await expect(source).toContainText('Podmínky.pdf · Strana 4');
 await source.focus();
 await page.keyboard.press('Enter');
 await expect(candidates.getByText(quote,{exact:true})).toBeVisible();
 await expect(candidates.getByText(context,{exact:true})).toBeVisible();
 await expect(candidates.getByText('Podmíněné. Ověřte, zda se na vás podmínka vztahuje.')).toBeVisible();
 await candidates.locator('summary').nth(1).click();
 await expect(candidates.getByText(shortQuote,{exact:true})).toBeVisible();
 await expect(candidates.getByText(shortContext,{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Checklist před podáním'}).click();
 await expect(candidates).toHaveCount(0);
 await expect(page.getByRole('checkbox',{name:/Výpis z obchodního rejstříku|2\. Návrh smlouvy\./})).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
