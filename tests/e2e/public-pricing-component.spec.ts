import {expect, test} from '@playwright/test';

// Mount the real Vite module in isolation until the public router owns /cenik.
const testPath = '/__pricing_component_test';
const mount = `
import React from '/node_modules/.vite/deps/react.js';
import ReactDom from '/node_modules/.vite/deps/react-dom_client.js';
import {BrowserRouter} from '__ROUTER_MODULE__';
import {PublicPricingPage} from '/src/public-pricing-page.tsx';
ReactDom.createRoot(document.getElementById('root')).render(React.createElement(BrowserRouter, {}, React.createElement(PublicPricingPage)));
`;

for (const viewport of [{width:320,height:568},{width:390,height:844},{width:1440,height:900}]) {
  test(`stand-alone Czech pricing comparison is usable at ${viewport.width}px`, async ({page}) => {
    await page.setViewportSize(viewport);
    await page.route('**/__pricing_component_mount.js', async route => {
      const component = await route.fetch({url:new URL('/src/public-pricing-page.tsx', route.request().url()).href});
      const resolvedRouter = (await component.text()).match(/"([^"]*react-router-dom\.js(?:\?[^"]*)?)"/)?.[1];
      if (!resolvedRouter) throw new Error('Missing Vite router module for the local component mount');
      await route.fulfill({contentType:'text/javascript',body:mount.replace('__ROUTER_MODULE__',resolvedRouter)});
    });
    await page.route('**'+testPath, async route => {
      const index = await route.fetch({url:new URL('/', route.request().url()).href});
      const body = (await index.text()).replace('/src/main.tsx', '/__pricing_component_mount.js');
      await route.fulfill({response:index, body});
    });
    const writes: string[] = [];
    page.on('request', request=>{if (!['GET','HEAD'].includes(request.method())) writes.push(request.url());});
    await page.goto(testPath);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading',{name:'Ceník přípravy nabídky',level:1})).toBeVisible();
    await expect(main.getByRole('article')).toHaveCount(4);
    await expect(main.getByText(/^999\s*Kč/)).toBeVisible();
    await expect(main.getByText(/^9\s*999\s*Kč/)).toBeVisible();
    await expect(main).not.toContainText(/(?:3\s*900|5\s*000|20\s*000)\s*Kč|Enterprise|Předplatné|Zaplatit|Koupit/i);
    await expect(main.locator('form')).toHaveCount(0);
    const actions = [
      ['Upravit ukázku a stáhnout Word','/ukazka-nabidky'],
      ['Začít vlastní nabídku','/app/nova'],
      ['Prohlédnout analýzu z NEN','/#analyza'],
      ['Pokračovat k poptávce','/#pricing'],
    ];
    for (const [name,href] of actions){
      await expect(main.getByRole('link',{name,exact:true})).toHaveAttribute('href',href);
    }
    await expect(main.getByRole('link',{name:'Pokračovat k poptávce'})).toHaveAccessibleDescription(/poptávka bez platby/);
    const bounds = await main.getByRole('article').evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().right));
    expect(bounds.every(right=>right <= viewport.width)).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    for(const [question, answer] of [
      ['Co je zdarma a co potřebuje účet?', /Wordu nebo JSON bez kreditu/],
      ['Co když některé podklady v NEN chybí?', /Úplnost podkladů není zaručena/],
      ['Strhne se mi po odeslání poptávky platba?', /ani asistovaná služba se automaticky neaktivují/],
      ['Kdo nabídku zkontroluje a podá?', /nabídku automaticky neodesílá/],
    ] as const){
      const summary=main.getByText(question,{exact:true});
      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(main.getByText(answer)).toBeVisible();
    }
    const inquiry = main.getByRole('link',{name:'Pokračovat k poptávce'});
    await inquiry.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/#pricing$/);
    expect(writes).toEqual([]);
  });
}
