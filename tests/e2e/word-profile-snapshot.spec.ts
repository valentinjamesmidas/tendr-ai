import {expect,test} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {Uint8ArrayReader,TextWriter,ZipReader} from '@zip.js/zip.js';
import type {NenAnalysis,SavedOffer} from '../../packages/schemas/src/index';

const account={id:'b65763da-2610-441e-a27a-31c515790330',email:'cvicny-ucet@example.test',credits:0};
const checkedAt='2026-12-01T10:00:00Z';
const reference='N006/26/V99999993';
const original='https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V99999993';
const title='Servis přístupového systému';
const syntheticText='Pracovní vzor pro příští kolo.';
const profileCases={
 archived:{procedureStatus:'Archiv',deadline:'2026-11-25T10:00'},
 missing:undefined,
 status:{procedureStatus:'neukončen'},
 deadline:{deadline:'2026-10-25T02:30:07'},
} satisfies Record<string,NenAnalysis['profile']>;
const samples=[
 {width:320,testCase:'archived',zone:'Pacific/Honolulu'},
 {width:390,testCase:'archived',zone:'Europe/Prague'},
 {width:1440,testCase:'archived',zone:'Asia/Tokyo'},
 {width:390,testCase:'missing',zone:'Europe/Prague'},
 {width:390,testCase:'status',zone:'Europe/Prague'},
 {width:390,testCase:'deadline',zone:'Asia/Tokyo'},
] as const;

for(const {width,testCase,zone} of samples)test(`Word retains only recorded profile facts: ${testCase} at ${width}px, ${zone}`,async({browser})=>{
 const context=await browser.newContext({viewport:{width,height:width===320?568:844},timezoneId:zone,serviceWorkers:'block',acceptDownloads:true});
 const page=await context.newPage();
 const seen:string[]=[],bad:string[]=[],errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 const profile=profileCases[testCase];
 const report:NenAnalysis={reference,title,checkedAt,authority:null,files:[{id:'C-file',name:'Servis.pdf',status:'read',notes:[]}],findings:[],
  bibliography:[{id:'C-r1',fileId:'C-file',name:'Servis.pdf',version:'R1',locator:'s. 1'}],gaps:[],rejectedFindings:0,...(profile?{profile}:{})};
 const offer:SavedOffer={id:'b65763da-2610-441e-a27a-31c515790333',reference,title,revision:1,updatedAt:checkedAt,draft:syntheticText,completed:['review-documents','prepare-price','submit'],report};
 try{
  await context.route('**/*',route=>{
   const request=route.request(), url=new URL(request.url());
   if(url.origin!=='http://127.0.0.1:5173'||request.method()!=='GET'){
    bad.push(request.method()+' '+url.origin+url.pathname);return route.abort();
   }
   if(!url.pathname.startsWith('/api/'))return route.continue();
   seen.push(url.pathname);
   if(url.pathname==='/api/account')return route.fulfill({json:{customer:account}});
   if(url.pathname==='/api/customer-offers')return route.fulfill({json:{offers:[offer]}});
   if(url.pathname==='/api/customer-offers/'+offer.id)return route.fulfill({json:offer});
   bad.push('Unexpected: '+url.pathname);return route.abort();
  });
  await page.goto('http://127.0.0.1:5173/app/nabidky');
  await page.getByRole('button',{name:'Otevřít '+title}).click();
  const editor=page.getByRole('dialog',{name:'Pracovní nabídka'});
  const notice=editor.getByRole('region',{name:'Než předáte pracovní Word'});
  const facts=notice.locator('.customer-word-profile');
  await expect(notice).toContainText('Všechny kroky v tomto seznamu jsou zaškrtnuté.');
  await expect(facts).toContainText('Nejde o živý stav.');
  await expect(facts.locator('time').first()).toHaveAttribute('datetime',checkedAt);
  await expect(facts.locator('time').first()).toContainText('11:00');
  const link=facts.getByRole('link',{name:'Ověřit údaje na profilu NEN'});
  await expect(link).toHaveAttribute('href',original);
  await expect(link).toHaveAttribute('target','_blank');
  expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await link.focus();
  await expect(link).toBeFocused();
  if(testCase==='archived'){
   await expect(facts).toContainText('Archiv');
   await expect(facts.locator('time').last()).toHaveAttribute('datetime','2026-11-25T10:00');
   await expect(facts.locator('time').last()).toContainText('10:00');
  }else if(testCase==='deadline'){
   await expect(facts).toContainText('Ve snímku neuveden');
   await expect(facts.locator('time').last()).toContainText('2:30:07');
   await expect(facts.locator('time').last()).toHaveAttribute('datetime','2026-10-25T02:30:07');
  }else if(testCase==='status'){
   await expect(facts).toContainText('neukončen');
   await expect(facts).toContainText('Ve snímku neuvedena');
   await expect(facts.locator('time')).toHaveCount(1);
  }else{
   await expect(facts).toContainText('Snímek neuvádí stav řízení ani lhůtu k podání.');
   await expect(facts.locator('time')).toHaveCount(1);
  }
  await expect(facts).not.toContainText(/lze podat|termín právě uplynul|nabídka je připravena/i);
  const dom=await editor.evaluate(el=>({dialog:el.scrollWidth<=el.clientWidth+1,window:document.documentElement.scrollWidth<=window.innerWidth}));
  expect(dom).toEqual({dialog:true,window:true});
  if(testCase==='archived'){
   const edit=editor.getByRole('textbox',{name:'Upravit návrh nabídky'});
   await edit.fill(syntheticText+'\n\nKontrolní úprava je pouze místní.');
   if(process.env.TENDR_WORD_PROOF_DIR)await notice.screenshot({path:process.env.TENDR_WORD_PROOF_DIR+'/recorded-profile-'+width+'.png'});
   const word=editor.getByRole('button',{name:'Stáhnout návrh DOCX',exact:true});
   const optIn=editor.getByRole('checkbox',{name:'Přidat interní přílohu se zdroji a mezerami'});
   {
    await expect(word).toHaveAccessibleDescription(/Word je pracovní text.*Word ji nenahrazuje/);
    await optIn.check();
    await expect(word).toHaveAccessibleDescription(/Platí pro jedno stažení.*Word je pracovní text/);
    const help=editor.locator('.word-original-help');
    const summary=help.locator('summary');
    await expect(help.locator('ol')).toBeHidden();
    await word.focus();
    await page.keyboard.press('Tab');
    await expect(summary).toBeFocused();
    expect((await summary.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.keyboard.press('Enter');
    await expect(help.locator('ol')).toBeVisible();
    await expect(help).toContainText('nebo obojí');
    await expect(help).toContainText('3 600 Kč bez DPH');
    expect(await help.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    const limit=help.locator('details > p');
    await limit.scrollIntoViewIfNeeded();
    await expect(limit).toBeInViewport({ratio:0.99});
    if(process.env.TENDR_WORD_ORIGINAL_PROOF)await help.screenshot({path:process.env.TENDR_WORD_ORIGINAL_PROOF+'/saved-'+width+'.png'});
    await page.keyboard.press('Enter');
    await expect(help.locator('ol')).toBeHidden();
    await expect(optIn).toBeChecked();
    await optIn.uncheck();
    await expect(edit).toHaveValue(syntheticText+'\n\nKontrolní úprava je pouze místní.');
   }
   const downloaded=page.waitForEvent('download');
   await word.click();
   const file=await downloaded;
   const zip=new ZipReader(new Uint8ArrayReader(new Uint8Array(await readFile(await file.path()))));
   try{
    const part=(await zip.getEntries()).find(entry=>entry.filename==='word/document.xml');
    if(!part||part.directory||!part.getData)throw new Error('Missing native Word document');
    const xml=await part.getData(new TextWriter());
    expect(xml).toContain(syntheticText);
    expect(xml).toContain('Kontrolní úprava je pouze místní.');
    expect(xml).not.toContain('Údaje NEN ze snímku');
    expect(xml).not.toContain('Archiv');
    expect(xml).not.toContain('3 600 Kč bez DPH');
    if(process.env.TENDR_WORD_ORIGINAL_PROOF)await writeFile(process.env.TENDR_WORD_ORIGINAL_PROOF+'/saved-'+width+'.xml',xml);
   }finally{await zip.close();}
  }
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
  expect([...new Set(seen)].sort()).toEqual(['/api/account','/api/customer-offers','/api/customer-offers/'+offer.id].sort());
  expect(seen.filter(path=>path.endsWith(offer.id))).toHaveLength(1);
 }finally{await context.close();}
});
