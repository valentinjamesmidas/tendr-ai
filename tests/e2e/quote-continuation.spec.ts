import {expect,test} from '@playwright/test';

for(const width of [320,1440]){
 test(`quote discloses the next step before signup or review at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:820});
  let customer:null|{id:string;email:string;credits:number}=null;
  const writes:string[]=[];
  await page.route('**/api/**',async route=>{
   if(route.request().method()!=='GET'){
    writes.push(route.request().url());
    await route.abort();
    return;
   }
   if(new URL(route.request().url()).pathname==='/api/account'){
    await route.fulfill({json:{customer}});
    return;
   }
   await route.continue();
  });
  await page.goto('/#pricing');
  const section=page.getByRole('region',{name:'Příprava nabídky s asistencí'});
  const input=section.getByRole('textbox',{name:'Číslo NEN nebo odkaz pro poptávku'});
  const next=section.getByRole('button',{name:'Pokračovat k poptávce'});
  await expect(section).toContainText('Formulář nezahajuje online platbu.');
  await expect(next).toHaveAccessibleDescription('Zadáním zakázky jen přejdete k dalšímu kroku. K odeslání poptávky potřebujete účet.');
  await next.click();
  await expect(input).toHaveAccessibleDescription(/potřebujete účet.*Zadejte platné číslo/);
  const example=section.getByRole('link',{name:'Vyzkoušet upravitelnou ukázku bez účtu'});
  await example.click();
  await expect(page.getByRole('heading',{name:'Ukázková pracovní nabídka'})).toBeVisible();

  await page.goto('/#pricing');
  await input.fill('N006/26/V00015697');
  await input.press('Enter');
  const register=page.getByRole('dialog',{name:'Vytvořit účet'});
  await expect(register).toBeVisible();
  await expect(register.getByLabel('IČO',{exact:true})).toBeVisible();
  await expect(register.getByLabel('Telefon',{exact:true})).toBeVisible();
  expect(writes).toEqual([]);

  customer={id:'d561349b-1243-428b-9e7f-e44c647997fb',email:'tester@example.com',credits:1};
  await page.reload();
  await expect(page.getByRole('button',{name:'1 kredit',exact:true})).toBeVisible();
  await input.fill('N006/26/V00015697');
  await next.click();
  const review=page.getByRole('dialog',{name:'Poptávka',exact:true});
  await expect(review.getByRole('button',{name:'Odeslat poptávku'})).toBeVisible();
  await expect(register).toHaveCount(0);
  expect(writes).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 });
}
