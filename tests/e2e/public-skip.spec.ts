import {expect, test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {URL} from 'node:url';

const inventory=JSON.parse(readFileSync(new URL('../../apps/web/src/guides-meta.json',import.meta.url),'utf8')) as {pages:Record<string,{title:string}>};
const journeys=[
 ['/','/cenik','/nastroje','/mapa-priloh','/porovnani-zmen','/ukazka-nabidky','/ochrana-osobnich-udaju'],
 Object.keys(inventory.pages).slice(0,7),
 Object.keys(inventory.pages).slice(7),
];
for (const width of [320,390,1440]) for (const [group,paths] of journeys.entries()) {
 test(`one public shell and keyboard skip at ${width}px, group ${group+1}`,async({page})=>{
  await page.setViewportSize({width,height:width===320?568:844});
  const writes:string[]=[];
  await page.route('**/api/**',route=>{
   const request=route.request();
   const path=new URL(request.url()).pathname;
   if(request.method()!=='GET'){writes.push(path);return route.abort();}
   if(path==='/api/account')return route.fulfill({json:{customer:null}});
   if(path==='/api/nen/analysis')return route.fulfill({json:{available:true}});
   return route.abort();
  });
  for (const path of paths) await test.step(path,async()=>{
   await page.goto(path);
   await expect(page.getByRole('heading',{level:1})).toBeVisible();
   await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
   await expect(page.getByRole('banner')).toHaveCount(1);
   await expect(page.getByRole('contentinfo')).toHaveCount(1);
   const main=page.getByRole('main');
   await expect(main).toHaveCount(1);
   await expect(page.locator('[id="obsah"]')).toHaveCount(1);
   await expect(main).toHaveAttribute('id','obsah');
   const skip=page.getByRole('link',{name:'Přeskočit na obsah'});
   await page.keyboard.press('Tab');
   await expect(skip).toBeFocused();
   await expect(skip).toBeInViewport();
   await page.keyboard.press('Enter');
   await expect(main).toBeFocused();
   await page.keyboard.press('Tab');
   expect(await page.evaluate(()=>document.querySelector('main')?.contains(document.activeElement))).toBe(true);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
  expect(writes).toEqual([]);
 });
}
