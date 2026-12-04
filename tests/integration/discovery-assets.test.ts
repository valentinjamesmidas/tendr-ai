import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { SaxesParser } from 'saxes';
import { expect,test } from 'vitest';
import metadata from '../../apps/web/src/guides-meta.json';

const run=promisify(execFile);
const web=new URL('../../apps/web/',import.meta.url);

test('emits crawler files and exact public routes into the Vite artifact',async()=>{
 const root=await mkdtemp(join(tmpdir(),'tendr-discovery-'));
 try{
  await Promise.all(['scripts','src','dist'].map(dir=>mkdir(join(root,dir))));
  const script=join(root,'scripts','emit-guide-shells.mjs');
  await Promise.all([
   copyFile(new URL('scripts/emit-guide-shells.mjs',web),script),
   copyFile(new URL('src/guides-meta.json',web),join(root,'src','guides-meta.json')),
   copyFile(new URL('index.html',web),join(root,'dist','index.html')),
  ]);
  await run(process.execPath,[script]);

  const origin='https://tendr-ai.valentinjamesmidas.workers.dev';
  const robots=await readFile(join(root,'dist','robots.txt'),'utf8');
  expect(robots).toBe('User-agent: *\nSitemap: '+origin+'/sitemap.xml\n');
  const xml=await readFile(join(root,'dist','sitemap.xml'),'utf8');
  const urls:string[]=[];
  const parser=new SaxesParser({xmlns:true});
  let insideLocation=false;
  parser.on('opentag',tag=>{
   expect(tag.uri).toBe('http://www.sitemaps.org/schemas/sitemap/0.9');
   insideLocation=tag.local==='loc';
  });
  parser.on('closetag',()=>{insideLocation=false;});
  parser.on('text',data=>{if(insideLocation)urls.push(data);});
  parser.write(xml).close();
  expect(urls).toEqual(['/', '/nastroje', '/ukazka-nabidky', '/cenik', ...Object.keys(metadata.pages)].map(path=>origin+path));
  expect(new Set(urls).size).toBe(urls.length);
  const html=await readFile(join(root,'dist','pruvodce','jak-pripravit-nabidku-s-pevnou-cenou.html'),'utf8');
  expect(html).toContain('<title>Jak připravit nabídku s pevnou cenou | tendr.ai</title>');
 }finally{
  await rm(root,{recursive:true,force:true});
 }
});
