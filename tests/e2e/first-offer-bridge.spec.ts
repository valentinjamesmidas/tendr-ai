import {expect,test} from '@playwright/test';

const customer={id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'qa@example.test',credits:2};
const ownReference='N006/26/V00034418';
const marker='SOUKROMÝ TEST ZMĚNY UKÁZKY';
const report={reference:ownReference,title:'Samostatná pracovní nabídka',authority:null,checkedAt:'2026-12-03T10:00:00Z',bibliography:[],files:[],findings:[],gaps:[],rejectedFindings:0};

test('guest starts a clean private offer after signing in without copying the public example',async({page})=>{
 await page.setViewportSize({width:320,height:780});
 let signedIn=false;
 const writes:string[]=[];
 page.on('request',request=>{if(request.method()!=='GET')writes.push(request.url()+' '+(request.postData()??''));});
 await page.route('**/api/account',async route=>{
  if(route.request().method()==='POST')signedIn=true;
  await route.fulfill({json:{customer:signedIn?customer:null}});
 });
 await page.route('**/api/customer-offers**',route=>route.fulfill({json:{offers:[]}}));
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.goto('/ukazka-nabidky');
 await page.getByRole('textbox',{name:'Předmět plnění'}).fill(marker);
 const handoff=page.getByRole('region',{name:'Máte vlastní zakázku z NEN?'});
 await expect(handoff).toContainText('vaše úpravy ukázky se do účtu nepřenesou');
 const action=handoff.getByRole('link',{name:'Začít přípravu vlastní nabídky'});
 await action.focus();
 await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/\/app\/nova$/);
 await expect(page.getByRole('heading',{name:'Pracovní prostor',exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'Zpět k veřejné ukázce'})).toHaveAttribute('href','/ukazka-nabidky');
 expect(writes).toEqual([]);
 await page.getByRole('button',{name:'Přihlásit se',exact:true}).click();
 const login=page.getByRole('dialog',{name:'Přihlásit se'});
 await login.getByLabel('E-mail',{exact:true}).fill(customer.email);
 await login.getByLabel('Heslo',{exact:true}).fill('only-used-by-local-qa');
 await login.getByRole('button',{name:'Přihlásit se',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Nová nabídka',exact:true})).toBeFocused();
 await expect(page).toHaveURL(/\/app\/nova$/);
 await expect(page.getByRole('textbox',{name:/Číslo veřejné zakázky/})).toHaveValue('');
 await expect(page.getByRole('dialog')).toHaveCount(0);
 expect(writes).toHaveLength(1);
 expect(writes[0]).toContain('/api/account');
 expect(writes.join(' ')).not.toContain(marker);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('first-run workspace links both paths and authenticated navigation never starts or saves an offer',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const writes:string[]=[];
 page.on('request',request=>{if(request.method()!=='GET')writes.push(request.url()+' '+(request.postData()??''));});
 await page.route('**/api/account',route=>route.fulfill({json:{customer}}));
 await page.route('**/api/customer-offers**',route=>route.fulfill({json:{offers:[]}}));
 await page.route('**/api/nen/analysis',async route=>{
  if(route.request().method()==='POST'){
   expect(route.request().postDataJSON()).toEqual({reference:ownReference});
   await route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'result',report})+'\n'});return;
  }
  await route.fulfill({json:{available:true}});
 });
 await page.goto('/app');
 const first=page.getByRole('region',{name:'Začněte vlastní zakázkou z NEN'});
 await expect(first.getByRole('listitem')).toHaveCount(3);
 await expect(first.getByRole('link',{name:'Zadat vlastní zakázku'})).toHaveAttribute('href','/app/nova');
 await first.getByRole('link',{name:'Nejdřív si projít veřejnou ukázku'}).click();
 const editor=page.getByRole('textbox',{name:'Předmět plnění'});
 await editor.fill(marker);
 await page.getByRole('navigation',{name:'Navigace ukázky'}).getByRole('link',{name:'Připravit vlastní nabídku'}).click();
 await expect(page).toHaveURL(/\/app\/nova$/);
 const reference=page.getByRole('textbox',{name:/Číslo veřejné zakázky/});
 await expect(reference).toHaveValue('');
 await expect(page.getByText('Samotné otevření stránky', {exact:false})).toBeVisible();
 expect(writes).toEqual([]);
 await reference.fill(ownReference);
 await page.getByRole('button',{name:'Zpracovat podklady k nabídce'}).click();
 const draft=page.getByRole('dialog',{name:'Pracovní nabídka'}).getByRole('textbox',{name:'Upravit návrh nabídky'});
 await expect(draft).toHaveValue(/N006\/26\/V00034418/);
 await expect(draft).not.toHaveValue(new RegExp(marker));
 expect(writes).toHaveLength(1);
 expect(writes[0]).toContain('/api/nen/analysis');
 expect(writes[0]).not.toContain(marker);
 await page.keyboard.press('Escape');
 await page.getByRole('navigation',{name:'Pracovní prostor'}).getByRole('link',{name:'Moje nabídky'}).click();
 await expect(page.getByRole('region',{name:'Začněte vlastní zakázkou z NEN'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

for(const viewport of [{width:320,height:568},{width:1440,height:900}])test(`new offer entry explains both real paths before and after authentication at ${viewport.width}px`,async({page})=>{
 await page.setViewportSize(viewport);
 let signedIn=false;
 const writes:string[]=[];
 const apiPaths:string[]=[];
 await page.route('**/api/**',route=>{
  const request=route.request();
  const path=new URL(request.url()).pathname;
  apiPaths.push(path);
  if(request.method()!=='GET'){
   writes.push(request.method()+' '+path);
   return route.abort();
  }
  if(path==='/api/account')return route.fulfill({json:{customer:signedIn?customer:null}});
  if(path==='/api/nen/analysis')return route.fulfill({json:{available:true}});
  return route.abort();
 });
 await page.goto('/app/nova');
 const gate=page.getByRole('main');
 const affordances=gate.getByRole('list',{name:'Způsoby přípravy nabídky'});
 await expect(gate.getByRole('heading',{name:'Pracovní prostor',exact:true})).toBeVisible();
 await expect(affordances.getByRole('listitem')).toHaveCount(2);
 await expect(affordances.getByRole('listitem').nth(0)).toContainText('AI pomůže připravit návrh z dostupných podkladů. Analýza využívá kredity.');
 await expect(affordances.getByRole('listitem').nth(1)).toContainText('Začnete vlastním textem bez kreditu. Do účtu se neukládá. Word nebo zálohu JSON stáhnete ručně.');
 await expect(gate).toContainText('Text ani údaje z veřejné ukázky se nepřenášejí. Kontrolu a podání zajišťujete vy.');
 const signIn=gate.getByRole('button',{name:'Přihlásit se',exact:true});
 await expect(signIn).toBeVisible();
 await signIn.focus();
 await expect(signIn).toBeFocused();
 await expect(gate.getByRole('button',{name:'Začít ruční nabídku'})).toHaveCount(0);
 await expect(gate.getByRole('button',{name:'Zpracovat podklady k nabídce'})).toHaveCount(0);
 await page.waitForLoadState('networkidle');
 expect(apiPaths.length).toBeGreaterThan(0);
 expect(apiPaths.every(path=>path==='/api/account')).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);

 signedIn=true;
 await page.reload();
 await expect(page).toHaveURL(/\/app\/nova$/);
 await expect(gate.getByRole('heading',{name:'Nová nabídka',exact:true})).toBeVisible();
 await expect(gate).toContainText('nebo začněte ruční nabídkou');
 await expect(gate.getByRole('textbox',{name:/Číslo veřejné zakázky/})).toHaveValue('');
 await expect(gate.getByRole('button',{name:'Zpracovat podklady k nabídce'})).toBeVisible();
 await expect(gate.getByRole('dialog')).toHaveCount(0);
 await page.waitForLoadState('networkidle');
 const expectedReads=[...apiPaths];
 const startManual=gate.getByRole('button',{name:'Začít ruční nabídku',exact:true});
 await startManual.focus();
 await page.keyboard.press('Enter');
 const manual=page.getByRole('dialog',{name:'Ruční pracovní nabídka'});
 await expect(manual.getByRole('textbox',{name:'Text nabídky',exact:true})).toHaveValue('');
 await expect(manual).toContainText('nečerpá kredit');
 await expect(manual.getByRole('button',{name:'Stáhnout zálohu JSON'})).toBeDisabled();
 await expect(manual.getByRole('button',{name:'Připravit Word ke stažení'})).toBeDisabled();
 expect(await manual.evaluate(dialog=>dialog.scrollWidth<=dialog.clientWidth+1)).toBe(true);
 await page.keyboard.press('Escape');
 await expect(manual).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
 expect(expectedReads).toContain('/api/nen/analysis');
 expect(expectedReads.every(path=>['/api/account','/api/nen/analysis'].includes(path))).toBe(true);
 expect(apiPaths).toEqual(expectedReads);
 expect(writes).toEqual([]);
});
