import {expect,test} from '@playwright/test';

const workspacePath='/app/nova';
const ref='P26V00000118';
const account={id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'synthetic@example.test',credits:2};

for(const width of [320,390,1440])test(`E-ZAK-shaped ID recovers into manual start at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:820});
 const writes:string[]=[];
 await page.route('**/api/**',route=>{
  const request=route.request();
  const path=new URL(request.url()).pathname;
  if(request.method()!=='GET'){writes.push(path);return route.abort();}
  if(path==='/api/account')return route.fulfill({json:{customer:account}});
  if(path==='/api/nen/analysis')return route.fulfill({json:{available:true}});
  return route.abort();
 });
 await page.goto(workspacePath);
 const field=page.getByRole('textbox',{name:/Číslo veřejné zakázky/});
 const action=page.getByRole('button',{name:'Přejít k ruční nabídce'});
 await field.fill('https://fake.example/'+ref);
 await field.press('Enter');
 await expect(page.getByRole('alert')).toContainText('Zadejte číslo ve formátu');
 await expect(action).toHaveCount(0);
 await field.fill(' '+ref.toLowerCase()+' ');
 await field.press('Enter');
 await expect(page.getByRole('alert')).toContainText('Analýza se nespustila a označení se nepřenese.');
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(action).toBeVisible();
 expect((await action.boundingBox())?.height).toBeGreaterThanOrEqual(44);
 await field.fill(ref+'1');
 await expect(action).toHaveCount(0);
 await field.fill(ref);
 await field.press('Enter');
 await action.focus();
 await page.keyboard.press('Enter');
 const start=page.getByRole('button',{name:'Začít ruční nabídku'});
 await expect(start).toBeFocused();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.keyboard.press('Enter');
 const manual=page.getByRole('dialog',{name:'Ruční pracovní nabídka'});
 await expect(manual).toBeVisible();
 await expect(manual.getByRole('textbox',{name:/Označení zakázky/})).toHaveValue('');
 await expect(manual.getByRole('textbox',{name:'Text nabídky'})).toHaveValue('');
 await expect(page).toHaveURL(new RegExp(workspacePath+'$'));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(writes).toEqual([]);
});

test('from the public home the manual route carries no tender input',async({page})=>{
 const writes:string[]=[];
 await page.route('**/api/**',route=>{
  const request=route.request();
  const path=new URL(request.url()).pathname;
  if(request.method()!=='GET'){writes.push(path);return route.abort();}
  if(path==='/api/account')return route.fulfill({json:{customer:null}});
  if(path==='/api/nen/analysis')return route.fulfill({json:{available:true}});
  return route.abort();
 });
 await page.goto('/#nabidka');
 const field=page.getByRole('textbox',{name:/Číslo veřejné zakázky/});
 await field.fill(ref);
 await field.press('Enter');
 const link=page.getByRole('link',{name:'Možnosti ruční nabídky'});
 await expect(link).toHaveAttribute('href',workspacePath);
 await link.click();
 await expect(page).toHaveURL(new RegExp(workspacePath+'$'));
 await expect(page.getByText('Ruční nabídka pro E-ZAK a jiné profily:')).toBeVisible();
 await expect(page.getByText(ref,{exact:true})).toHaveCount(0);
 expect(writes).toEqual([]);
});
