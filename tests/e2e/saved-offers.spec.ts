import { expect,test } from '@playwright/test';
import type { SavedOffer } from '../../packages/schemas/src/index';

test('saves an offer and checklist, reopens after reload, and deletes with confirmation',async({page})=>{
 const account={id:'d561349b-1243-428b-9e7f-e44c647997fb',email:'tester@example.com',credits:1};
 let saved:SavedOffer|undefined;
 await page.route('**/api/account',route=>route.fulfill({json:{customer:account}}));
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.route('**/api/customer-offers**',async route=>{
  const request=route.request();
  const path=new URL(request.url());
  if(request.method()==='POST'){
   const body=request.postDataJSON();
   expect(body).toMatchObject({draft:'Soukromý pracovní návrh',completed:['review-documents']});
   saved={...body,reference:body.report.reference,title:body.report.title,revision:1,updatedAt:'2026-12-03T08:00:00Z'};
   return route.fulfill({status:201,json:saved});
  }
  if(request.method()==='PATCH'){
   if(!saved)throw new Error('Offer does not exist');
   const body=request.postDataJSON();
   expect(body).toMatchObject({revision:1,draft:'Druhá verze nabídky',completed:['review-documents']});
   saved={...saved,...body,revision:2};
   return route.fulfill({json:saved});
  }
  if(request.method()==='DELETE'){
   expect(path.pathname).toBe('/api/customer-offers/'+saved?.id);
   expect(path.searchParams.get('revision')).toBe('2');
   saved=undefined;
   return route.fulfill({json:{deleted:true}});
  }
  if(path.pathname==='/api/customer-offers')return route.fulfill({json:{offers:saved?[saved]:[]}});
  expect(path.pathname).toBe('/api/customer-offers/'+saved?.id);
  return route.fulfill({json:saved});
 });
 await page.goto('/#ukazky');
 await page.getByRole('button',{name:/Externí evaluace pro projekt Obec pro všechny.*Otevřít uloženou analýzu/}).click();
 await page.locator('.nen-report .nen-create-offer').click();
 const offer=page.getByRole('dialog',{name:'Pracovní nabídka'});
 await offer.getByRole('textbox',{name:'Upravit návrh nabídky'}).fill('Soukromý pracovní návrh');
 await offer.getByRole('button',{name:'Kontrolní seznam'}).click();
 const review=offer.getByRole('checkbox',{name:/Prověřit úplnost podkladů/});
 await review.check();
 await offer.getByRole('button',{name:'Uložit nabídku'}).click();
 await expect(offer.getByRole('status')).toContainText('Uloženo');
 await page.reload();
 await page.getByRole('button',{name:'1 kredit',exact:true}).click();
 await page.getByRole('button',{name:'Moje nabídky',exact:true}).click();
 const list=page.getByRole('dialog',{name:'Moje nabídky'});
 await list.getByRole('button',{name:/Otevřít Externí evaluace/}).click();
 await expect(offer.getByRole('textbox',{name:'Upravit návrh nabídky'})).toHaveValue('Soukromý pracovní návrh');
 await offer.getByRole('button',{name:'Kontrolní seznam'}).click();
 await expect(review).toBeChecked();
 await offer.getByRole('button',{name:'Návrh nabídky'}).click();
 await offer.getByRole('textbox',{name:'Upravit návrh nabídky'}).fill('Druhá verze nabídky');
 await offer.getByRole('button',{name:'Uložit nabídku'}).click();
 await expect(offer.getByRole('status')).toContainText('Uloženo');
 await offer.getByRole('button',{name:'Zavřít'}).click();
 await page.getByRole('button',{name:'1 kredit',exact:true}).click();
 await page.getByRole('button',{name:'Moje nabídky',exact:true}).click();
 await list.getByRole('button',{name:/Smazat Externí evaluace/}).click();
 await expect(list.getByRole('region',{name:'Potvrzení smazání'})).toBeVisible();
 await list.getByRole('button',{name:'Trvale smazat'}).click();
 await expect(list.getByRole('status')).toContainText('byla smazána');
 await expect(list.getByText('Zatím nemáte žádné uložené nabídky.',{exact:false})).toBeVisible();
});
