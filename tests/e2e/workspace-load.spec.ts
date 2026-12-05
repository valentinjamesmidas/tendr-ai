import {expect,test} from '@playwright/test';

const customer={id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'qa@example.test',credits:2};
const workspaceModule=/\/account-workspace(?:\.tsx|-[\w-]+\.js)(?:\?.*)?$/;

test('public landing and signed-out gate do not fetch signed-in workspace code',async({page})=>{
 const requests:string[]=[];
 page.on('request',request=>{if(workspaceModule.test(request.url()))requests.push(request.url());});
 await page.route('**/api/account',route=>route.fulfill({json:{customer:null}}));
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.goto('/');
 await expect(page.getByRole('main').getByRole('heading',{level:1})).toBeVisible();
 await page.goto('/app/nova');
 await expect(page.getByText('Ruční nabídka pro E-ZAK a jiné profily:')).toBeVisible();
 await page.getByRole('button',{name:'Přihlásit se',exact:true}).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 expect(requests).toEqual([]);
});

test('slow workspace code has its own accessible loading view and then mounts manual offer',async({page})=>{
 let resolveLoad!:()=>void;
 const load=new Promise<void>(resolve=>{resolveLoad=resolve;});
 const api:string[]=[];
 page.on('request',req=>{if(new URL(req.url()).pathname.startsWith('/api/'))api.push(req.method()+' '+new URL(req.url()).pathname);});
 await page.route('**/api/account',route=>route.fulfill({json:{customer}}));
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.route(workspaceModule,async route=>{await load;await route.continue();});
 try{
  await page.goto('/app/nova',{waitUntil:'domcontentloaded'});
  const main=page.getByRole('main');
  await expect(main.getByRole('status')).toHaveText('Načítáme pracovní prostor…');
  await expect(main).toHaveAttribute('id','obsah');
  await expect(page.getByRole('button',{name:'Začít ruční nabídku'})).toHaveCount(0);
  expect([...new Set(api)]).toEqual(['GET /api/account']);
 }finally{resolveLoad();}
 const start=page.getByRole('button',{name:'Začít ruční nabídku',exact:true});
 await expect(start).toBeVisible();
 await start.press('Enter');
 await expect(page.getByRole('dialog',{name:'Ruční pracovní nabídka'}).getByRole('heading')).toBeFocused();
 expect(api.every(req=>['GET /api/account','GET /api/nen/analysis'].includes(req))).toBe(true);
});

test('failed workspace code offers a full reload without exposing private data',async({page})=>{
 let attempt=0;
 const api:string[]=[];
 page.on('request',req=>{if(new URL(req.url()).pathname.startsWith('/api/'))api.push(req.method()+' '+new URL(req.url()).pathname);});
 await page.route('**/api/account',route=>route.fulfill({json:{customer}}));
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.route(workspaceModule,route=>++attempt===1?route.abort():route.continue());
 await page.goto('/app/nova');
 await expect(page.getByRole('alert')).toHaveText('Pracovní prostor se nepodařilo zobrazit.');
 await expect(page.getByRole('button',{name:'Začít ruční nabídku'})).toHaveCount(0);
 expect([...new Set(api)]).toEqual(['GET /api/account']);
 await page.getByRole('button',{name:'Obnovit stránku'}).press('Enter');
 await expect(page.getByRole('button',{name:'Začít ruční nabídku'})).toBeVisible();
 expect(attempt).toBe(2);
 expect(api.every(req=>['GET /api/account','GET /api/nen/analysis'].includes(req))).toBe(true);
});
