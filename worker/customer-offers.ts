import type { D1Database, RateLimit } from '@cloudflare/workers-types';
import { z } from 'zod';
import {
 createSavedOfferSchema, maxSavedOfferRequestBytes, maxSavedOffers, savedOfferSchema, updateSavedOfferSchema,
} from '../packages/schemas/src/index';
import { getCustomer } from './customer-account';
import { readBounded } from './nen-files';

const collectionPath = '/api/customer-offers';
const projection = "id, reference, title, revision, strftime('%Y-%m-%dT%H:%M:%SZ', updated_at, 'unixepoch') AS updatedAt";
interface OfferRecord {
 id:string;
 reference:string;
 title:string;
 revision:number;
 updatedAt:string;
 reportJson:string;
 draft:string;
 completedJson:string;
}

const reply = (data:unknown,status=200) => Response.json(data,{
 status,headers:{'Cache-Control':'no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'},
});
const problem = (message:string,status:number)=>reply({message},status);
const notFound=()=>problem('Uložená nabídka nebyla nalezena.',404);

function decode(row:OfferRecord) {
 return savedOfferSchema.parse({
  ...row,report:JSON.parse(row.reportJson),completed:JSON.parse(row.completedJson),
 });
}

async function listRows(db:D1Database,accountId:string) {
 return await db.prepare(`SELECT ${projection}, report_json AS reportJson, draft, completed_json AS completedJson
  FROM customer_offers WHERE account_id=?1 ORDER BY updated_at DESC,id LIMIT ?2`)
  .bind(accountId,maxSavedOffers).all<OfferRecord>();
}

export async function exportSavedOffers(db:D1Database,accountId:string) {
 const result=await listRows(db,accountId);
 return result.results.map(decode);
}

export async function handleCustomerOffers(request:Request,db:D1Database,rateLimit:RateLimit) {
 const url=new URL(request.url);
 const method=request.method;
 const collection=url.pathname===collectionPath;
 const id=collection ? undefined : url.pathname.slice(collectionPath.length+1);
 if(!collection&&(!id||!z.uuid().safeParse(id).success)) return notFound();
 if(method!=='GET'&&(collection?method!=='POST':method!=='PATCH'&&method!=='DELETE'))
  return problem('Tato akce není dostupná.',405);
 if(method!=='GET'&&request.headers.get('Origin')!==url.origin)
  return problem('Vraťte se do aplikace Tendr a zkuste akci znovu.',403);
 if((method==='POST'||method==='PATCH')&&request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')
  return problem('Uložte formulář nabídky ve formátu JSON.',415);
 try {
  const account=await getCustomer(request,db);
  if(!account)return problem('Přihlaste se ke svému účtu.',401);
  const quota=await rateLimit.limit({key:`offers:${account.id}`});
  if(!quota.success)return problem('Příliš mnoho požadavků. Zkuste to za chvíli.',429);
  if(method==='GET'&&collection){
   const rows=await db.prepare(`SELECT ${projection} FROM customer_offers
    WHERE account_id=?1 ORDER BY updated_at DESC,id LIMIT ?2`).bind(account.id,maxSavedOffers).all();
   return reply({offers:rows.results});
  }
  if(method==='GET'){
   const row=await db.prepare(`SELECT ${projection}, report_json AS reportJson, draft, completed_json AS completedJson
    FROM customer_offers WHERE account_id=?1 AND id=?2`).bind(account.id,id).first<OfferRecord>();
   return row ? reply(decode(row)) : notFound();
  }
  if(method==='DELETE'){
   const revision=z.coerce.number().int().positive().safeParse(url.searchParams.get('revision'));
   if(!revision.success)return problem('Chybí verze nabídky pro smazání.',400);
   const result=await db.prepare('DELETE FROM customer_offers WHERE account_id=?1 AND id=?2 AND revision=?3')
    .bind(account.id,id,revision.data).run();
   if(result.meta.changes===1)return reply({deleted:true});
   const row=await db.prepare('SELECT revision FROM customer_offers WHERE account_id=?1 AND id=?2').bind(account.id,id).first();
   return row ? problem('Nabídka se mezitím změnila. Otevřete její aktuální verzi.',409) : notFound();
  }
  let raw:unknown;
  try {
   raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await readBounded(request.body,maxSavedOfferRequestBytes)));
  } catch {
   return problem('Návrh je příliš velký nebo má neplatný formát.',400);
  }
  if(method==='POST'){
   const input=createSavedOfferSchema.safeParse(raw);
   if(!input.success)return problem('Návrh se nepodařilo ověřit. Zkontrolujte rozsah návrhu.',400);
   const {id:newId, report, draft, completed}=input.data;
   const existing=await db.prepare(`SELECT ${projection}, report_json AS reportJson, draft, completed_json AS completedJson
    FROM customer_offers WHERE account_id=?1 AND id=?2`).bind(account.id,newId).first<OfferRecord>();
   if(existing){
    // Retried POSTs after a lost response must not overwrite edits or mask a mismatch.
    if(existing.revision===1&&existing.draft===draft&&existing.reportJson===JSON.stringify(report)
     &&existing.completedJson===JSON.stringify(completed))return reply(decode(existing),200);
    return problem('Uložená nabídka se mezitím změnila.',409);
   }
   const result=await db.prepare(`INSERT INTO customer_offers(id,account_id,reference,title,report_json,draft,completed_json)
    SELECT ?1,?2,?3,?4,?5,?6,?7 WHERE (SELECT COUNT(*) FROM customer_offers WHERE account_id=?2) < ?8
    ON CONFLICT(id) DO NOTHING RETURNING ${projection}, report_json AS reportJson, draft, completed_json AS completedJson`)
    .bind(newId,account.id,report.reference,report.title,JSON.stringify(report),draft,JSON.stringify(completed),maxSavedOffers)
    .first<OfferRecord>();
   return result ? reply(decode(result),201) : problem('Nabídku nelze uložit. Zkontrolujte limit uložených nabídek nebo to zkuste znovu.',409);
  }
  const input=updateSavedOfferSchema.safeParse(raw);
  if(!input.success)return problem('Návrh se nepodařilo ověřit. Zkontrolujte rozsah návrhu.',400);
  const {revision,draft,completed}=input.data;
  const row=await db.prepare(`UPDATE customer_offers SET draft=?3, completed_json=?4, revision=revision+1, updated_at=unixepoch()
   WHERE account_id=?1 AND id=?2 AND revision=?5 RETURNING ${projection}, report_json AS reportJson, draft, completed_json AS completedJson`)
   .bind(account.id,id,draft,JSON.stringify(completed),revision).first<OfferRecord>();
  if(row)return reply(decode(row));
  const owned=await db.prepare('SELECT revision FROM customer_offers WHERE account_id=?1 AND id=?2').bind(account.id,id).first();
  return owned ? problem('Nabídka se mezitím změnila. Stáhněte své úpravy a otevřete aktuální verzi.',409) : notFound();
 } catch {
  return problem('Uložené nabídky jsou dočasně nedostupné. Zkuste to za chvíli.',503);
 }
}
