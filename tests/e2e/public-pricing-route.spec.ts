import {expect, test} from '@playwright/test';

for(const width of [320,390,1251,1440]){
 test(`public pricing opens from the real shared navigation at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:width===320?568:900});
  const mutations: string[]=[];
  const privateCommerce: string[]=[];
  // Production would read the guest account/availability on the home page.
  await page.route('**/api/**',route=>{
   const request=route.request();
   const path=new URL(request.url()).pathname;
   if(!['GET','HEAD'].includes(request.method()))mutations.push(path);
   if(path==='/api/account'&&request.method()==='GET')return route.fulfill({json:{customer:null}});
   if(path==='/api/nen/analysis'&&request.method()==='GET')return route.fulfill({json:{available:true}});
   privateCommerce.push(path);
   return route.abort();
  });
  const storage=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
  await page.goto('/nastroje');
  const saved=await storage();
  const header=page.locator('.public-header');
  const navigation=header.getByRole('navigation',{name:'Hlavní navigace'});
  if(width<=1250){
   const menu=header.getByRole('button',{name:'Menu'});
   await expect(menu).toBeVisible();
   await menu.focus();
   await page.keyboard.press('Space');
   await expect(menu).toHaveAttribute('aria-expanded','true');
  }
  const link=navigation.getByRole('link',{name:'Ceník',exact:true});
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/cenik$/);
  const main=page.getByRole('main');
  await expect(main.getByRole('heading',{name:'Ceník přípravy nabídky',level:1})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await expect(page.locator('.site-footer').getByRole('link',{name:'Ceník',exact:true})).toHaveAttribute('href','/cenik');
  if(width<=1250){
   const menu=header.getByRole('button',{name:'Menu'});
   await expect(menu).toHaveAttribute('aria-expanded','false');
   await menu.click();
  }
  await expect(link).toHaveAttribute('aria-current','page');
  await expect(main.getByText(/^999\s*Kč/)).toBeVisible();
  await expect(main.getByText(/^9\s*999\s*Kč/)).toBeVisible();
  await expect(main.locator('form')).toHaveCount(0);
  await expect(main).not.toContainText(/(?:3\s*900|5\s*000|20\s*000)\s*Kč|Enterprise|Zaplatit|Koupit/i);
  await expect(main.getByRole('link',{name:'Prohlédnout analýzu z NEN'})).toHaveAttribute('href','/#analyza');
  await expect(main.getByRole('link',{name:'Upravit ukázku a stáhnout Word'})).toHaveAttribute('href','/ukazka-nabidky');
  const action=main.getByRole('link',{name:'Pokračovat k poptávce'});
  await expect(action).toHaveAccessibleDescription(/poptávka bez platby/);
  await action.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/#pricing$/);
  const quote=page.locator('#pricing');
  const heading=quote.getByRole('heading',{name:'Příprava nabídky s asistencí'});
  const reference=quote.getByRole('textbox',{name:'Číslo NEN nebo odkaz pro poptávku'});
  await expect(heading).toBeInViewport();
  await expect(heading).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(reference).toBeFocused();
  await expect(reference).toHaveValue('');
  await expect(reference).toHaveAccessibleDescription(/Teď poptávku ještě neodesíláte/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await storage()).toEqual(saved);
  expect(mutations).toEqual([]);
  expect(privateCommerce).toEqual([]);
 });
}
