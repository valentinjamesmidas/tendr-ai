import { log } from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';

const root = new URL('../', import.meta.url);
const dist = new URL('./dist/', root);
const { home, pages } = JSON.parse(await readFile(new URL('./src/guides-meta.json', root), 'utf8'));
// The root HTML is also the SPA fallback. Only explicit static public shells get a canonical.
const publicOrigin = 'https://tendr-ai.valentinjamesmidas.workers.dev';
const publicStandalonePages = {
 '/nastroje': {
  title: 'Pracovní nástroje pro veřejné nabídky',
  description: 'Porovnejte dvě verze zadání, sestavte vlastní mapu příloh nebo si vyzkoušejte upravitelný návrh nabídky.',
 },
 '/ukazka-nabidky': {
  title: 'Ukázka pracovní nabídky ke stažení ve Wordu',
  description: 'Bez účtu upravte pracovní návrh k archivní zakázce a stáhněte jej jako editovatelný Word. Ukázka není určená k podání.',
 },
 '/cenik': {
  title: 'Ceník přípravy nabídky',
  description: 'Srovnejte ukázku zdarma, ruční nabídku bez kreditu, analýzu podkladů NEN a přípravu s asistencí. Poptávka není online platba.',
 },
};
const index = await readFile(new URL('./index.html', dist), 'utf8');
const titleTag = /<title>[^<]*<\/title>/g;
const descriptionTag = /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/g;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
if (/<link\b[^>]*\brel\s*=\s*(?:"canonical"|'canonical'|canonical)(?:\s|\/?>)/i.test(index)) {
 throw new Error('The SPA fallback must not ship a canonical for an unknown or private path');
}
const shell = (title, description, canonical) => {
 if ([...index.matchAll(titleTag)].length !== 1 || [...index.matchAll(descriptionTag)].length !== 1) {
  throw new Error('Expected exactly one title and description in the built Vite shell');
 }
 return index.replace(titleTag, () => '<title>' + escapeHtml(title) + '</title>')
  .replace(descriptionTag, () => '<meta name="description" content="' + escapeHtml(description) + '">'
   + (canonical ? '\n    <link rel="canonical" href="' + escapeHtml(canonical) + '">' : ''));
};

if (shell(home.title,home.description).replace(/\s*\/?>/g,'>') !== index.replace(/\s*\/?>/g,'>')) {
 throw new Error('Homepage HTML metadata differs from guides-meta.json; keep the two in sync');
}
const writePublicShell = async (route, metadata) => {
 const entry = new URL('./' + route.slice(1) + '.html', dist);
 await mkdir(new URL('./', entry), { recursive: true });
 await writeFile(entry, shell(metadata.title + ' | tendr.ai', metadata.description, new URL(route, publicOrigin).href));
 log('Public metadata: ' + route);
};

for (const [route, metadata] of Object.entries(publicStandalonePages)) {
 await writePublicShell(route, metadata);
}
for (const [route, metadata] of Object.entries(pages)) {
 if (!/^\/pruvodce(?:\/[a-z0-9-]+)?$/.test(route) || !metadata.title || !metadata.description) {
  throw new Error('Invalid public guide route metadata: ' + route);
 }
 // Workers static assets default auto-trailing-slash maps /foo to foo.html.
 await writePublicShell(route, metadata);
}

// Production crawl URLs must use the owned Worker hostname, not the product name.
const publicRoutes = ['/', ...Object.keys(publicStandalonePages), ...Object.keys(pages)];
const sitemapUrl = new URL('/sitemap.xml', publicOrigin).href;
const sitemap = [
 '<?xml version="1.0" encoding="UTF-8"?>',
 '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
 ...publicRoutes.map(route => '  <url><loc>' + escapeHtml(new URL(route, publicOrigin).href) + '</loc></url>'),
 '</urlset>',
 '',
].join('\n');
await Promise.all([
 writeFile(new URL('./robots.txt', dist), ['User-agent: *', 'Sitemap: ' + sitemapUrl, ''].join('\n')),
 writeFile(new URL('./sitemap.xml', dist), sitemap),
]);
