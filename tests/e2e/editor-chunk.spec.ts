import {expect,test,type Page} from '@playwright/test';

const customer={id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'qa@example.test',credits:2};
const reference='N006/26/V00015697';
const title='Modelová zakázka';
const receipt={id:'621cf789-cb93-43a7-b515-ebc6ba4ca6b7',reference,title,revision:1,updatedAt:'2026-12-03T08:00:00Z'};
const draft='Lokální testovací nabídka.';
const offer={...receipt,draft,completed:[],report:{reference,title,authority:null,checkedAt:receipt.updatedAt,bibliography:[],files:[],findings:[],gaps:[],rejectedFindings:0}};
const moduleUrl=/\/live-offer-dialog(?:\.tsx|-[\w-]+\.js)(?:\?.*)?$/;

async function workspace(page:Page){
 const unexpected:string[]=[];
 await page.route('**/api/**',route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  if(req.method()==='GET'){
   if(path==='/api/account')return route.fulfill({json:{customer}});
   if(path==='/api/customer-offers')return route.fulfill({json:{offers:[receipt]}});
   if(path==='/api/customer-offers/'+receipt.id)return route.fulfill({json:offer});
  }
  unexpected.push(req.method()+' '+path);return route.abort();
 });
 return unexpected;
}

test('editor code waits for an actual offer and a slow load preserves dialog focus',async({page})=>{
 const unexpected=await workspace(page);
 const moduleRequests:string[]=[];
 page.on('request',req=>{if(moduleUrl.test(req.url()))moduleRequests.push(req.url());});
 let release!:()=>void;
 const loading=new Promise<void>(resolve=>{release=resolve;});
 await page.route(moduleUrl,async route=>{await loading;await route.continue();});
 await page.setViewportSize({width:320,height:670});
 await page.goto('/app/nabidky');
 const trigger=page.getByRole('button',{name:'Otevřít '+title});
 await expect(trigger).toBeVisible();
 expect(moduleRequests).toEqual([]);
 const wait=page.getByRole('dialog',{name:'Otevíráme pracovní nabídku'});
 try{
  await trigger.press('Enter');
  await expect(wait.getByRole('heading')).toBeFocused();
  await expect(wait.getByRole('status')).toContainText('Načítáme editor');
  expect(moduleRequests).toHaveLength(1);
  expect(await page.locator('dialog[open]').count()).toBe(1);
 }finally{release();}
 const dialog=page.getByRole('dialog',{name:'Pracovní nabídka',exact:true});
 await expect(dialog.getByRole('heading',{name:'Pracovní nabídka',exact:true})).toBeFocused();
 await expect(dialog.getByRole('textbox',{name:'Upravit návrh nabídky'})).toHaveValue(draft);
 await expect(wait).toHaveCount(0);
 await expect(page.locator('dialog[open]')).toHaveCount(1);
 await page.keyboard.press('Escape');
 await expect(trigger).toBeFocused();
 expect(unexpected).toEqual([]);
});

test('closing a pending editor does not reopen it when the bundle arrives',async({page})=>{
 const unexpected=await workspace(page);
 let release!:()=>void;
 const loading=new Promise<void>(resolve=>{release=resolve;});
 await page.route(moduleUrl,async route=>{await loading;await route.continue();});
 await page.goto('/app/nabidky');
 const trigger=page.getByRole('button',{name:'Otevřít '+title});
 const wait=page.getByRole('dialog',{name:'Otevíráme pracovní nabídku'});
 try{
  await trigger.press('Enter');
  await expect(wait).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
 }finally{release();}
 await page.waitForLoadState('networkidle');
 await expect(page.locator('dialog[open]')).toHaveCount(0);
 await trigger.press('Enter');
 await expect(page.getByRole('dialog',{name:'Pracovní nabídka',exact:true}).getByRole('textbox')).toHaveValue(draft);
 expect(unexpected).toEqual([]);
});

test('failed editor asset gives a clear recoverable notice instead of removing the page',async({page})=>{
 const unexpected=await workspace(page);let attempts=0;
 await page.route(moduleUrl,route=>++attempts===1?route.abort():route.continue());
 await page.goto('/app/nabidky');
 const trigger=page.getByRole('button',{name:'Otevřít '+title});
 await trigger.press('Enter');
 const error=page.getByRole('dialog',{name:'Pracovní nabídku nelze otevřít'});
 await expect(error.getByRole('heading')).toBeFocused();
 await expect(error.getByRole('alert')).toContainText('Editor se nenačetl.');
 await expect(error.getByText('Obnovení stránky zahodí případné neuložené změny.')).toBeVisible();
 await error.getByRole('button',{name:'Obnovit stránku'}).press('Enter');
 await expect(trigger).toBeVisible();
 await trigger.press('Enter');
 await expect(page.getByRole('dialog',{name:'Pracovní nabídka',exact:true}).getByRole('textbox')).toHaveValue(draft);
 expect(attempts).toBe(2);expect(unexpected).toEqual([]);
});
