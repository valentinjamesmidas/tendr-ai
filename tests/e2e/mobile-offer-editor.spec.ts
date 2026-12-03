import { expect,test } from '@playwright/test';

const customer={id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'qa@example.test',credits:2};
const offer={id:'621cf789-cb93-43a7-b515-ebc6ba4ca6b7',reference:'N006/26/V00015697',title:'Test soukromé nabídky',updatedAt:'2026-12-03T10:00:00Z',revision:1};
const report={reference:offer.reference,title:offer.title,authority:null,checkedAt:offer.updatedAt,bibliography:[],files:[],findings:[],gaps:[],rejectedFindings:0};

for(const [width,height] of [[320,420],[360,800],[390,844],[1440,900]]){
 test(`save control remains reachable and restores keyboard focus at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height});
  let writes=0;
  let finish:()=>void=()=>{};
  const waitForSave=new Promise<void>(resolve=>{finish=resolve;});
  await page.route('**/api/account',route=>route.fulfill({json:{customer}}));
  await page.route('**/api/customer-offers',route=>route.fulfill({json:{offers:[offer]}}));
  await page.route('**/api/customer-offers/'+offer.id,async route=>{
   if(route.request().method()==='PATCH'){
    writes++;
    expect(route.request().postDataJSON()).toEqual({draft:'Změněná pracovní verze.',completed:[],revision:1});
    if(writes===1){await waitForSave;await route.fulfill({status:503,json:{message:'Dočasná chyba ukládání.'}});return;}
    await route.fulfill({json:{...offer,revision:2,report,draft:'Změněná pracovní verze.',completed:[]}});
    return;
   }
   await route.fulfill({json:{...offer,report,draft:'Původní pracovní verze.',completed:[]}});
  });
  await page.goto('/app/nabidky');
  await expect(page.getByRole('heading',{name:'Moje nabídky',exact:true})).toBeFocused();
  const opener=page.getByRole('button',{name:'Otevřít '+offer.title});
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Pracovní nabídka'});
  await expect(dialog.getByRole('heading',{name:'Pracovní nabídka',exact:true})).toBeFocused();
  const save=dialog.getByRole('button',{name:'Uložit nabídku',exact:true});
  await expect(save).toBeInViewport();
  await expect(save).toBeDisabled();
  const input=dialog.getByRole('textbox',{name:'Upravit návrh nabídky'});
  await input.fill('Změněná pracovní verze.');
  if(width===360){
   await expect(input).toBeFocused();
   await page.setViewportSize({width,height:380});
   await expect.poll(()=>input.evaluate(field=>{
    const clip=field.closest('.customer-editor-scroll')!.getBoundingClientRect();
    const rect=field.getBoundingClientRect();
    return Math.min(rect.bottom,clip.bottom)-Math.max(rect.top,clip.top);
   })).toBeGreaterThanOrEqual(44);
   await expect(input).toBeFocused();
  }
  await expect(dialog.getByRole('status')).toContainText('Neuložené změny');
  await expect(save).toBeInViewport();
  await save.focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('status')).toContainText('Ukládám');
  await expect(save).toBeFocused();
  await page.keyboard.press('Enter');
  finish();
  await expect(dialog.getByRole('alert')).toContainText('Dočasná chyba ukládání.');
  expect(writes).toBe(1);
  await expect(save).toBeInViewport();
  await expect(save).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('status')).toContainText('Uloženo');
  await expect(save).toBeFocused();
  const last=dialog.getByRole('button',{name:'Poptat přípravu'});
  await last.focus();
  await expect(last).toBeInViewport();
  await expect(save).toBeInViewport();
  const saveRect=await save.boundingBox();
  const lastRect=await last.boundingBox();
  expect(saveRect!.y+saveRect!.height).toBeLessThan(lastRect!.y);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
 });
}
