import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const web = new URL('../../apps/web/', import.meta.url);
const meta = JSON.parse(readFileSync(new URL('src/guides-meta.json', web), 'utf8')) as {
 home: { title: string; description: string };
 pages: Record<string,{ title: string; description: string }>;
};
const origin = 'https://tendr-ai.valentinjamesmidas.workers.dev';
const index = readFileSync(new URL('index.html', web), 'utf8');

function fixture(check: (folder: string) => void, html = index) {
 const folder = mkdtempSync(join(tmpdir(), 'tendr-static-head-'));
 try {
  for (const dir of ['src','scripts','dist']) mkdirSync(join(folder, dir));
  copyFileSync(new URL('src/guides-meta.json', web), join(folder, 'src/guides-meta.json'));
  copyFileSync(new URL('scripts/emit-guide-shells.mjs', web), join(folder, 'scripts/emit-guide-shells.mjs'));
  writeFileSync(join(folder, 'dist/index.html'), html);
  check(folder);
 } finally {
  rmSync(folder, {recursive:true, force:true});
 }
}

function generate(folder: string) {
 return execFileSync(process.execPath,[join(folder,'scripts/emit-guide-shells.mjs')],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
}

describe('static public metadata', () => {
 it('writes unique public heads and owned canonicals without changing routes or SPA fallback', () => {
  fixture(folder => {
   generate(folder);
   const get = (name: string) => readFileSync(join(folder, 'dist', name),'utf8');
   const routes = ['/nastroje','/ukazka-nabidky','/cenik',...Object.keys(meta.pages)];
   expect(get('index.html')).toBe(index);
   expect(get('index.html')).not.toContain('rel="canonical"');
   expect(get('nastroje.html')).toContain('<title>Pracovní nástroje pro veřejné nabídky | tendr.ai</title>');
   expect(get('ukazka-nabidky.html')).toContain('<title>Ukázka pracovní nabídky ke stažení ve Wordu | tendr.ai</title>');
   const descriptions = routes.map(route => {
    const html = get(route.slice(1) + '.html');
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html).toContain(`<link rel="canonical" href="${origin}${route}">`);
    expect(html).not.toContain(`content="${meta.home.description}"`);
    return html.match(/<meta name="description" content="([^"]+)">/)?.[1];
   });
   expect(descriptions.every(Boolean)).toBe(true);
   expect(new Set(descriptions).size).toBe(routes.length);
   expect(Array.from(get('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]))
    .toEqual([origin + '/', ...routes.map(route => origin + route)]);
   expect(get('robots.txt')).toContain(`Sitemap: ${origin}/sitemap.xml`);
   expect(readdirSync(join(folder,'dist'))).not.toContain('app');
   expect(get('cenik.html')).toContain('<title>Ceník přípravy nabídky | tendr.ai</title>');
   expect(readdirSync(join(folder,'dist'))).not.toContain('neexistuje.html');
  });
 });
 it('rejects adding a canonical to the generic fallback', () => {
  fixture(folder => {
   expect(() => generate(folder)).toThrow('The SPA fallback must not ship a canonical');
  }, index.replace('</head>',`<link href='${origin}' rel='canonical' /></head>`));
 });
});
