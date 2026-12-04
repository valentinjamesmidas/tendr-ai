import { createHash, randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { D1Database, RateLimit } from '@cloudflare/workers-types';
import { maxSavedOffers, savedOfferSchema } from '../../packages/schemas/src/index';
import worker from '../../worker/index';

const collection='/api/customer-offers';
const password='private-local-test-password';
const html403={message:'Vraťte se do aplikace Tendr a zkuste akci znovu.'};

describe('saved offers Worker and local SQLite persistence',()=>{
 let sqlite:DatabaseSync;
 let env:Parameters<typeof worker.fetch>[1];
 let a:string,b:string;
 const report={
  reference:'N006/26/V00015697',title:'Místní zkušební zakázka',authority:null,
  checkedAt:'2026-12-03T08:00:00Z',bibliography:[],files:[],findings:[],
  gaps:['Ověřit aktuální veřejné podklady.'],rejectedFindings:0,
 };

 beforeEach(()=>{
  // Execute the actual migration and production SQL on a real, local SQLite database. Only the D1 transport is adapted.
  sqlite=new DatabaseSync(':memory:',{enableForeignKeyConstraints:true});
  for(const name of ['customer-account','purchase-requests','customer-account-profile','customer-offers'])
   sqlite.exec(readFileSync(new URL('../../db/'+name+'.sql',import.meta.url),'utf8'));
  const prepare=(sql:string)=>{
   const stmt=sqlite.prepare(sql);
   let values:SQLInputValue[]=[];
   const operation={
    bind:(...bound:SQLInputValue[])=>{values=bound;return operation;},
    first:async()=>stmt.get(...values)??null,
    all:async()=>({results:stmt.all(...values)}),
    run:async()=>({meta:{changes:Number(stmt.run(...values).changes)}}),
   };
   return operation;
  };
  const db={
   prepare,batch:async (statements:ReturnType<typeof prepare>[])=>{
    sqlite.exec('BEGIN');
    try{const changes=await Promise.all(statements.map(stmt=>stmt.run()));sqlite.exec('COMMIT');return changes;}
    catch(error){sqlite.exec('ROLLBACK');throw error;}
   },
  } as unknown as D1Database;
  const rateLimit={limit:async()=>({success:true})} as RateLimit;
  env={ASSETS:{fetch:async()=>new Response('unexpected static fallback',{status:404})},CUSTOMERS:db,CUSTOMER_RATE_LIMIT:rateLimit,OFFER_READ_RATE_LIMIT:rateLimit};
  a=makeAccount('a@example.test');
  b=makeAccount('b@example.test');
 });
 afterEach(()=>sqlite.close());

 function makeAccount(email:string){
  const id=randomUUID();
  const token=randomBytes(32).toString('base64url');
  const salt=randomBytes(16).toString('hex');
  const digest=scryptSync(password,salt,32,{N:2**14,r:8,p:5,maxmem:32*1024*1024}).toString('hex');
  sqlite.prepare('INSERT INTO customer_accounts (id,email,password_salt,password_hash) VALUES (?,?,?,?)').run(id,email,salt,digest);
  sqlite.prepare('INSERT INTO customer_sessions (token_hash,account_id,expires_at) VALUES (?,?,unixepoch()+3600)')
   .run(createHash('sha256').update(token).digest('hex'),id);
  return '__Host-tendr_session='+token;
 }

 function call(path:string,method='GET',session?:string,data?:unknown,origin='https://tendr.test'){
  const headers=new Headers();
  if(session)headers.set('Cookie',session);
  if(method!=='GET')headers.set('Origin',origin);
  if(data!==undefined)headers.set('Content-Type','application/json');
  return worker.fetch(new Request('https://tendr.test'+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data)}),env,{waitUntil:()=>{}});
 }

 it('retains the draft and checklist across requests, and refuses stale updates',async()=>{
  const input={id:randomUUID(),report,draft:'První text',completed:[]};
  const created=await call(collection,'POST',a,input);
  expect(created.status).toBe(201);
  expect(created.headers.get('Cache-Control')).toBe('no-store');
  expect(savedOfferSchema.parse(await created.json())).toMatchObject({revision:1,report,draft:'První text'});
  expect((await call(collection,'POST',a,input)).status).toBe(200);
  const loaded=await call(collection+'/'+input.id,'GET',a);
  expect(savedOfferSchema.parse(await loaded.json())).toMatchObject(input);
  const list=await call(collection,'GET',a);
  const listed=await list.json();
  expect(listed).toMatchObject({offers:[{id:input.id,reference:report.reference,title:report.title,revision:1}]});
  expect(listed.offers[0]).not.toHaveProperty('draft');
  const edit={revision:1,draft:'Nový text',completed:['submit']};
  const updated=await call(collection+'/'+input.id,'PATCH',a,edit);
  expect(savedOfferSchema.parse(await updated.json())).toMatchObject({...edit,revision:2,report});
  expect((await call(collection+'/'+input.id,'PATCH',a,edit)).status).toBe(409);
  expect((await call(collection,'POST',a,input)).status).toBe(409);
  expect((await call(collection+'/'+input.id+'?revision=1','DELETE',a)).status).toBe(409);
  expect((await call(collection+'/'+input.id+'?revision=2','DELETE',a)).status).toBe(200);
  expect((await call(collection+'/'+input.id,'GET',a)).status).toBe(404);
 });

 it('scopes every operation and personal-data export to the owner',async()=>{
  const own={id:randomUUID(),report,draft:'Soukromá nabídka A',completed:[]};
  const other={...own,id:randomUUID(),draft:'Soukromá nabídka B'};
  expect((await call(collection,'GET')).status).toBe(401);
  expect((await call(collection,'POST',a,own)).status).toBe(201);
  expect((await call(collection,'POST',b,other)).status).toBe(201);
  expect((await call(collection+'/'+own.id,'GET',b)).status).toBe(404);
  expect((await call(collection+'/'+own.id,'PATCH',b,{revision:1,draft:'Jiný text',completed:[]})).status).toBe(404);
  expect((await call(collection+'/'+own.id+'?revision=1','DELETE',b)).status).toBe(404);
  const list=await call(collection,'GET',b);
  expect(await list.json()).toMatchObject({offers:[{id:other.id}]});
  const exported=await call('/api/account/privacy','GET',a);
  expect(exported.headers.get('Content-Disposition')).toContain('tendr-osobni-udaje.json');
  expect(await exported.json()).toMatchObject({savedOffers:[own]});
  expect((await call('/api/account/privacy','DELETE',a,{password})).status).toBe(200);
  const rows=sqlite.prepare('SELECT id FROM customer_offers').all();
  expect(rows).toEqual([{id:other.id}]);
 });

 it('keeps bounded reads and authenticated writes on separate quotas',async()=>{
  let reads=0;
  let writes=0;
  env.OFFER_READ_RATE_LIMIT={limit:async()=>({success:++reads<=20})} as RateLimit;
  env.CUSTOMER_RATE_LIMIT={limit:async()=>({success:++writes<=1})} as RateLimit;
  for(let i=0;i<9;i++)expect((await call(collection,'GET',a)).status).toBe(200);
  expect(reads).toBe(9);
  expect(writes).toBe(0);
  expect((await call(collection,'POST',a,{id:randomUUID(),report,draft:'Návrh',completed:[]})).status).toBe(201);
  expect((await call(collection,'POST',a,{id:randomUUID(),report,draft:'Další',completed:[]})).status).toBe(429);
  expect((await call(collection,'GET',a)).status).toBe(200);
  expect(reads).toBe(10);
 });

 it('offers neutral recovery copy from guarded account, purchase, mail and analysis endpoints',async()=>{
  for(const [path,method] of [
   ['/api/account','POST'], ['/api/account/privacy','DELETE'], ['/api/subscription-requests','POST'],
   ['/api/mail/connect','POST'], ['/api/nen/analysis','POST'],
  ] as const){
   const response=await call(path,method,a,{},'https://different.test');
   expect(response.status,path).toBe(403);
   expect(response.headers.get('Cache-Control'),path).toBe('no-store');
   expect(await response.json(),path).toEqual(html403);
  }
  env.MAIL_PUBLIC_ORIGIN='https://tendr.test';
  env.MAIL_TOKEN_ENCRYPTION_KEY=Buffer.alloc(32).toString('base64');
  const appForm=await worker.fetch(new Request('https://tendr.test/api/mail/connect',{
   method:'POST',headers:{Origin:'https://tendr.test',Cookie:a,'Content-Type':'text/plain'},body:'local-test-form',
  }),env,{waitUntil:()=>{}});
  expect(appForm.status).toBe(415);
  expect(await appForm.json()).toEqual({message:'Použijte formulář přímo v aplikaci Tendr.'});
  const callback=await call('/api/mail/callback?state='+'a'.repeat(43)+'&code=synthetic-code');
  expect(callback.status).toBe(200);
  expect(await callback.text()).toContain('<noscript><p>Propojení vyžaduje JavaScript. Vraťte se do aplikace Tendr a zkuste to znovu.</p></noscript>');
  expect(sqlite.prepare('SELECT count(*) AS count FROM customer_purchase_requests').get()?.count).toBe(0);
 });

 it('requires same-origin writes, validates inputs, and enforces a per-account quota',async()=>{
  const input={id:randomUUID(),report,draft:'Návrh',completed:[]};
  const foreign=await call(collection,'POST',a,input,'https://different.test');
  expect(foreign.status).toBe(403);
  expect(await foreign.json()).toEqual(html403);
  expect((await call(collection,'POST',a,{...input,accountId:'not-server-session'})).status).toBe(400);
  expect((await call(collection,'POST',a,{...input,draft:'x'.repeat(530_000)})).status).toBe(400);
  expect((await call(collection,'POST',a,{...input,report:{...report,reference:'invalid'}})).status).toBe(400);
  for(let i=0;i<maxSavedOffers;i++)
   expect((await call(collection,'POST',a,{...input,id:randomUUID()})).status).toBe(201);
  expect((await call(collection,'POST',a,input)).status).toBe(409);
  expect((await call(collection,'POST',b,input)).status).toBe(201);
 });
});
