import {expect,test} from '@playwright/test';

const primary={id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'erste@example.test',credits:2};
const other={id:'d1462abc-1dbe-4b79-9d39-d0844a016efd',email:'other@example.test',credits:0};
const latest={id:'621cf789-cb93-43a7-b515-ebc6ba4ca6b7',reference:'N006/26/V00015697',title:'Železniční zabezpečení',revision:2,updatedAt:new Date().toISOString()};
const old={id:'7e295448-02fc-4ed8-85df-50a07dd42412',reference:'N006/26/V00034418',title:'Studie vozovky',revision:1,updatedAt:'2026-01-01T10:00:00Z'};

test('private workspace signs in, filters, opens, switches accounts, and hands off NEN on mobile',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 let customer:typeof primary|null=null;
 let listRequests=0;
 const report={reference:latest.reference,title:latest.title,authority:null,checkedAt:latest.updatedAt,bibliography:[],files:[],findings:[],gaps:[],rejectedFindings:0};
 await page.route('**/api/account',async route=>{
  if(route.request().method()==='POST'){
   const body=route.request().postDataJSON();
   customer=body.action==='logout'?null:body.email===primary.email?primary:other;
  }
  await route.fulfill({json:{customer}});
 });
 await page.route('**/api/customer-offers',async route=>{
  listRequests++;
  await route.fulfill({status:customer?200:401,json:{offers:customer?.id===primary.id?[old,latest]:[]}});
 });
 await page.route('**/api/customer-offers/'+latest.id,async route=>{
  expect(customer?.id).toBe(primary.id);
  await route.fulfill({json:{...latest,report,draft:'Vlastní soukromý pracovní návrh',completed:[]}});
 });
 await page.route('**/api/nen/analysis',async route=>{
  if(route.request().method()==='POST') {
   expect(route.request().postDataJSON()).toEqual({reference:latest.reference});
   await route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'result',report})+'\n'});
  }else await route.fulfill({json:{available:true}});
 });
 const login=async(email:string)=>{
  const dialog=page.getByRole('dialog',{name:'Přihlásit se'});
  await dialog.getByLabel('E-mail',{exact:true}).fill(email);
  await dialog.getByLabel('Heslo',{exact:true}).fill('only-used-by-local-test');
  await dialog.getByRole('button',{name:'Přihlásit se',exact:true}).click();
 };
 await page.goto('/app');
 await page.getByRole('button',{name:'Přihlásit se',exact:true}).waitFor();
 expect(listRequests).toBe(0);
 await page.getByRole('button',{name:'Přihlásit se',exact:true}).click();
 await login(primary.email);
 await expect(page.getByRole('heading',{name:'Přehled',exact:true})).toBeFocused();
 await expect(page.getByText('Uložené návrhy',{exact:true}).locator('..')).toContainText('2');
 await expect(page.getByText('Upravené za 7 dní').locator('..')).toContainText('1');
 await expect(page.getByRole('link',{name:'Export osobních údajů'})).toHaveAttribute('href','/api/account/privacy');
 await page.getByRole('link',{name:'Moje nabídky',exact:true}).click();
 const search=page.getByRole('searchbox',{name:'Hledat nabídku'});
 await search.fill('zeleznicni');
 await expect(page.getByRole('button',{name:'Otevřít '+latest.title})).toBeVisible();
 await expect(page.getByRole('button',{name:'Otevřít '+old.title})).toHaveCount(0);
 await search.clear();
 await page.getByLabel('Naposledy upraveno').selectOption('week');
 await expect(page.getByRole('button',{name:'Otevřít '+old.title})).toHaveCount(0);
 await page.getByRole('button',{name:'Otevřít '+latest.title}).click();
 await expect(page.getByRole('dialog').getByRole('textbox').first()).toHaveValue('Vlastní soukromý pracovní návrh');
 await page.getByRole('dialog').getByRole('button',{name:'Zavřít',exact:true}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
 await page.getByRole('button',{name:/Můj účet/}).click();
 await page.getByRole('button',{name:'Odhlásit se'}).click();
 await expect(page.getByRole('heading',{name:'Pracovní prostor',exact:true})).toBeVisible();
 await expect(page.getByText(latest.title)).toHaveCount(0);
 await page.getByRole('button',{name:'Přihlásit se',exact:true}).click();
 await login(other.email);
 await expect(page.getByText('Zatím nemáte uložené návrhy.')).toBeVisible();
 await expect(page.getByText(latest.title)).toHaveCount(0);
 await page.reload();
 await expect(page.getByText('Zatím nemáte uložené návrhy.')).toBeVisible();
 await page.getByRole('navigation',{name:'Pracovní prostor'}).getByRole('link',{name:'Nová nabídka'}).click();
 await expect(page).toHaveURL(/\/app\/nova$/);
 await page.getByRole('textbox',{name:/Číslo veřejné zakázky/}).fill(latest.reference);
 await page.getByRole('button',{name:'Zpracovat podklady k nabídce'}).click();
 await expect(page.getByRole('dialog').getByText(latest.title,{exact:true})).toBeVisible();
});

test('workspace reports refresh failures and expired sessions without stale records',async({page})=>{
 let status=503;
 await page.route('**/api/account',async route=>route.fulfill({json:{customer:primary}}));
 await page.route('**/api/customer-offers',async route=>route.fulfill({status,json:{offers:[latest]}}));
 await page.goto('/app');
 await expect(page.getByRole('alert')).toContainText('Nabídky teď nelze načíst');
 status=200;
 await page.getByRole('button',{name:'Načíst znovu'}).click();
 await expect(page.getByRole('button',{name:'Otevřít '+latest.title})).toBeVisible();
 await page.route('**/api/customer-offers/'+latest.id,async route=>route.fulfill({status:401,json:{}}));
 await page.getByRole('button',{name:'Otevřít '+latest.title}).click();
 await expect(page.getByRole('alert')).toContainText('Přihlášení vypršelo');
 await expect(page.getByText(latest.title)).toHaveCount(0);
});

test('public navigation keeps the workspace and account visible at narrow widths',async({page})=>{
 await page.route('**/api/account',route=>route.fulfill({json:{customer:primary}}));
 for(const width of [1281,1201,1024,760,360]){
  await page.setViewportSize({width,height:800});
  await page.goto('/');
  await expect(page.getByRole('link',{name:'Pracovní prostor',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'2 kredity',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
});

for(const width of [320,1440])test(`saved-offer search matches Czech terms, NEN aliases and validated links locally at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:800});
 const alpha={...latest,title:'Železniční zabezpečení stanice'};
 const beta={...old,title:'Železniční studie vozovky'};
 const list=page.getByRole('region',{name:'Uložené návrhy'});
 const status=list.getByRole('status');
 const search=list.getByRole('searchbox',{name:'Hledat nabídku'});
 const option=list.getByLabel('Naposledy upraveno');
 const alphaRow=list.getByRole('button',{name:'Otevřít '+alpha.title});
 const betaRow=list.getByRole('button',{name:'Otevřít '+beta.title});
 const enquiries:string[]=[];
 let listReads=0;
 await page.route('**/api/account',route=>route.fulfill({json:{customer:primary}}));
 await page.route('**/api/customer-offers',route=>{
  expect(route.request().method()).toBe('GET');
  listReads++;
  return route.fulfill({json:{offers:[beta,alpha]}});
 });
 await page.goto('/app/nabidky');
 await expect(alphaRow).toBeVisible();
 await expect(status).toHaveText('Zobrazeno 2 z 2 uložených návrhů.');
 await page.waitForLoadState('networkidle');
 const storage=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 const stored=await storage();
 const initialListReads=listReads; // React development remount can make more than one initial read.
 expect(initialListReads).toBeGreaterThan(0);
 page.on('request',request=>enquiries.push(request.method()+' '+request.url()));
 for(const value of [
  'STANICE   zeleznicni', 'v00015697 zeleznicni', '26-v00015',
  alpha.reference, alpha.reference.replaceAll('/','-').toLowerCase(),
  'https://nen.nipez.cz/verejne-zakazky/detail-zakazky/'+alpha.reference.replaceAll('/','-'),
 ]){
  await search.fill(value);
  await expect(alphaRow).toBeVisible();
  await expect(betaRow).toHaveCount(0);
  await expect(status).toHaveText('Zobrazeno 1 z 2 uložených návrhů.');
 }
 for(const location of [
  'https://nen.nipez.cz.example.test/verejne-zakazky/detail-zakazky/',
  'https://nen.nipez.cz/nespravna-cesta/',
  'https://nen.nipez.cz@fake.test/verejne-zakazky/detail-zakazky/',
 ]){
  await search.fill(location+alpha.reference.replaceAll('/','-'));
  await expect(status).toContainText('Odkaz nerozpoznán');
  await expect(alphaRow).toHaveCount(0);
 }
 await search.fill('studie neexistuje');
 await expect(status).toHaveText('Zobrazeno 0 z 2 uložených návrhů.');
 await expect(list.getByText('Žádný uložený návrh neodpovídá hledání.')).toBeVisible();
 await search.fill(beta.reference);
 await expect(betaRow).toBeVisible();
 await option.selectOption('week');
 await expect(betaRow).toHaveCount(0);
 await expect(status).toHaveText('Zobrazeno 0 z 2 uložených návrhů.');
 await option.focus();
 await page.keyboard.press('Tab');
 await expect(list.getByRole('button',{name:'Zrušit filtry'})).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(search).toBeFocused();
 await expect(search).toHaveValue('');
 await expect(option).toHaveValue('all');
 await expect(alphaRow).toBeVisible();
 await expect(betaRow).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(await storage()).toEqual(stored);
 expect(listReads).toBe(initialListReads);
 expect(enquiries).toEqual([]);
 await expect(page).toHaveURL(/\/app\/nabidky$/);
});
