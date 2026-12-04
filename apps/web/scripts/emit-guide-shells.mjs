import { log } from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';

const root = new URL('../', import.meta.url);
const dist = new URL('./dist/', root);
const { home, pages } = JSON.parse(await readFile(new URL('./src/guides-meta.json', root), 'utf8'));
const index = await readFile(new URL('./index.html', dist), 'utf8');
const titleTag = /<title>[^<]*<\/title>/g;
const descriptionTag = /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/g;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const shell = (title, description) => {
 if ([...index.matchAll(titleTag)].length !== 1 || [...index.matchAll(descriptionTag)].length !== 1) {
  throw new Error('Expected exactly one title and description in the built Vite shell');
 }
 return index.replace(titleTag, () => '<title>' + escapeHtml(title) + '</title>')
  .replace(descriptionTag, () => '<meta name="description" content="' + escapeHtml(description) + '">');
};

if (shell(home.title,home.description).replace(/\s*\/?>/g,'>') !== index.replace(/\s*\/?>/g,'>')) {
 throw new Error('Homepage HTML metadata differs from guides-meta.json; keep the two in sync');
}
for (const [route, metadata] of Object.entries(pages)) {
 if (!/^\/pruvodce(?:\/[a-z0-9-]+)?$/.test(route) || !metadata.title || !metadata.description) {
  throw new Error('Invalid public guide route metadata: ' + route);
 }
 // Workers static assets default auto-trailing-slash maps /foo to foo.html.
 const entry = new URL('./' + route.slice(1) + '.html', dist);
 await mkdir(new URL('./', entry), { recursive: true });
 await writeFile(entry, shell(metadata.title + ' | tendr.ai', metadata.description));
 log('Guide metadata: ' + route);
}

// Production crawl URLs must use the owned Worker hostname, not the product name.
const publicOrigin = 'https://tendr-ai.valentinjamesmidas.workers.dev';
const publicRoutes = ['/', '/nastroje', '/ukazka-nabidky', ...Object.keys(pages)];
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
