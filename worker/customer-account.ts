import type { D1Database, RateLimit } from '@cloudflare/workers-types';
import { scrypt, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { readBounded } from './nen-files';

const sessionCookie = '__Host-tendr_session';
const sessionLifetime = 7 * 86_400;
const holdLifetime = 12 * 60;
const dummySalt = '0'.repeat(32);
const privacyNoticeVersion = '2026-12-03';
// OWASP's scrypt work factor with a 16 MiB memory budget for the Worker.
const scryptOptions = { N:2**14, r:8, p:5, maxmem:32 * 1024 * 1024 };
const passwordSchema = z.string().min(12).max(128);
const credentials = {
 email:z.string().trim().max(254).pipe(z.email()).transform(value=>value.toLowerCase()),
 password:passwordSchema,
};

function validIco(value:string) {
 const checksum = [...value.slice(0,7)].reduce((sum,digit,index)=>sum+Number(digit)*(8-index),0);
 return (11-checksum%11)%10===Number(value[7]);
}

const customerProfile = {
 name:z.string().trim().min(2).max(120).regex(/^[^\p{Cc}]+$/u),
 ico:z.string().max(30).transform(value=>value.replace(/\s/g,'')).pipe(z.string().regex(/^\d{8}$/).refine(validIco)),
 phone:z.string().max(32).transform(value=>{
  const compact = value.replace(/[\s().-]/g,'');
  const local = compact.replace(/^(?:\+420|00420)/,'');
  return `+420${local}`;
 }).pipe(z.string().regex(/^\+420[2-9]\d{8}$/)),
 privacyAccepted:z.literal(true),
 privacyVersion:z.literal(privacyNoticeVersion).optional(),
};

const accountAction = z.discriminatedUnion('action',[
 z.object({action:z.literal('register'),...credentials,...customerProfile}).strict(),
 z.object({action:z.literal('login'),...credentials}).strict(),
 z.object({action:z.literal('logout')}).strict(),
]);
const privacyDeletionSchema = z.object({password:passwordSchema}).strict();
const registrationErrors: Record<string,string> = {
 name:'Zadejte jméno a příjmení.',
 ico:'Zadejte platné české IČO o osmi číslicích.',
 phone:'Zadejte platné české telefonní číslo.',
 privacyAccepted:'Potvrďte seznámení s informacemi o zpracování osobních údajů.',
 privacyVersion:'Podmínky ochrany osobních údajů se změnily. Obnovte stránku a seznamte se s aktuálním zněním.',
};

export interface Customer {
 id:string;
 email:string;
 credits:number;
}

function json(data:unknown,status=200,cookie?:string) {
 const headers = new Headers({'Cache-Control':'no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'});
 if (cookie) headers.set('Set-Cookie',cookie);
 return Response.json(data,{status,headers});
}

function cookieValue(token:string,age:number) {
 return `${sessionCookie}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
}

async function sessionHash(request:Request) {
 const match = /(?:^|;\s*)__Host-tendr_session=([A-Za-z0-9_-]{43})(?:;|$)/.exec(request.headers.get('Cookie')??'');
 return match ? hashToken(match[1]) : null;
}

function hashToken(token:string):Promise<string> {
 return crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)).then(value=>Buffer.from(value).toString('hex'));
}

function passwordHash(password:string,salt:string):Promise<Buffer> {
 return new Promise((resolve,reject)=>{
  scrypt(password,salt,32,scryptOptions,(error,digest)=>error ? reject(error) : resolve(digest));
 });
}

export async function getCustomer(request:Request,db:D1Database):Promise<Customer|null> {
 const token = await sessionHash(request);
 if (!token) return null;
 return db.prepare(`SELECT a.id, a.email, a.credits - (
  SELECT count(*) FROM customer_credit_reservations r
  WHERE r.account_id = a.id AND r.status = 'reserved' AND r.expires_at > unixepoch()
 ) AS credits
 FROM customer_sessions s JOIN customer_accounts a ON a.id = s.account_id
 WHERE s.token_hash = ?1 AND s.expires_at > unixepoch()`)
  .bind(token).first<Customer>();
}

export async function reserveCustomerCredit(accountId:string,db:D1Database):Promise<string|null> {
 const id = crypto.randomUUID();
 const [,reservation] = await db.batch([
  db.prepare(`DELETE FROM customer_credit_reservations
   WHERE account_id = ?1 AND status = 'reserved' AND expires_at <= unixepoch()`).bind(accountId),
  db.prepare(`INSERT INTO customer_credit_reservations (id, account_id, expires_at)
   SELECT ?1, a.id, unixepoch() + ?2 FROM customer_accounts a
   WHERE a.id = ?3 AND a.credits > (
    SELECT count(*) FROM customer_credit_reservations r
    WHERE r.account_id = a.id AND r.status = 'reserved' AND r.expires_at > unixepoch()
   )`).bind(id,holdLifetime,accountId),
 ]);
 return reservation.meta.changes===1 ? id : null;
}

export async function settleCustomerCredit(accountId:string,reservationId:string,consume:boolean,db:D1Database):Promise<void> {
 if (!consume) {
  await db.prepare(`DELETE FROM customer_credit_reservations
   WHERE account_id = ?1 AND id = ?2 AND status = 'reserved'`).bind(accountId,reservationId).run();
  return;
 }
 const [,reservation] = await db.batch<{status:'consumed'|'reserved'}>([
  db.prepare(`UPDATE customer_credit_reservations SET status = 'consumed'
   WHERE account_id = ?1 AND id = ?2 AND status = 'reserved' AND expires_at > unixepoch()`).bind(accountId,reservationId),
  db.prepare('SELECT status FROM customer_credit_reservations WHERE account_id = ?1 AND id = ?2').bind(accountId,reservationId),
 ]);
 if (reservation.results[0]?.status!=='consumed') throw new Error('Credit hold has expired');
}

async function issueSession(request:Request,accountId:string,db:D1Database):Promise<Response> {
 const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
 const [digest,previous] = await Promise.all([hashToken(token),sessionHash(request)]);
 await db.batch([
  db.prepare('DELETE FROM customer_sessions WHERE expires_at <= unixepoch() OR token_hash = ?1').bind(previous),
  db.prepare('INSERT INTO customer_sessions (token_hash, account_id, expires_at) VALUES (?1, ?2, unixepoch() + ?3)')
   .bind(digest,accountId,sessionLifetime),
 ]);
 const authenticated = new Request(request.url,{headers:{Cookie:`${sessionCookie}=${token}`}});
 return json({customer:await getCustomer(authenticated,db)},200,cookieValue(token,sessionLifetime));
}

export async function handleCustomerAccount(request:Request,db:D1Database,rateLimit:RateLimit):Promise<Response> {
 try {
  if (request.method==='GET') return json({customer:await getCustomer(request,db)});
  if (request.method!=='POST') return json({message:'Použijte formulář účtu.'},405);
  if (request.headers.get('Origin')!==new URL(request.url).origin) return json({message:'Vraťte se do aplikace Tendr a zkuste akci znovu.'},403);
  if (request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')
   return json({message:'Použijte formulář účtu.'},415);
  const quota = await rateLimit.limit({key:request.headers.get('CF-Connecting-IP')??'local'});
  if (!quota.success) return json({message:'Příliš mnoho pokusů. Zkuste to za chvíli.'},429);
  let input:z.infer<typeof accountAction>;
  try {
   const body = new TextDecoder().decode(await readBounded(request.body,4096));
   input = accountAction.parse(JSON.parse(body));
  } catch (error) {
   const field = error instanceof z.ZodError ? error.issues[0]?.path[0] : undefined;
   const message = typeof field==='string' ? registrationErrors[field] : undefined;
   return json({message:message??'Zkontrolujte e-mail a heslo o délce alespoň 12 znaků.'},400);
  }
  if (input.action==='logout') {
   const token = await sessionHash(request);
   if (token) await db.prepare('DELETE FROM customer_sessions WHERE token_hash = ?1').bind(token).run();
   return json({customer:null},200,cookieValue('',0));
  }
  if (input.action==='register') {
   const id = crypto.randomUUID();
   const salt = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('hex');
   const digest = await passwordHash(input.password,salt);
   const [account] = await db.batch<{id:string}>([
    db.prepare(`INSERT INTO customer_accounts (id, email, password_salt, password_hash)
     VALUES (?1, ?2, ?3, ?4) ON CONFLICT(email) DO NOTHING RETURNING id`).bind(id,input.email,salt,digest.toString('hex')),
    db.prepare(`INSERT INTO customer_profiles (account_id, name, ico, phone, privacy_version)
     SELECT id, ?2, ?3, ?4, ?5 FROM customer_accounts WHERE id = ?1`)
     .bind(id,input.name,input.ico,input.phone,privacyNoticeVersion),
   ]);
   if (!account.results[0]) return json({message:'Účet se nepodařilo vytvořit. Pokud ho už máte, přihlaste se.'},409);
   return await issueSession(request,id,db);
  }
  const account = await db.prepare('SELECT id, password_salt, password_hash FROM customer_accounts WHERE email = ?1')
   .bind(input.email).first<{id:string; password_salt:string; password_hash:string}>();
  const digest = await passwordHash(input.password,account?.password_salt??dummySalt);
  const valid = timingSafeEqual(digest,Buffer.from(account?.password_hash??'0'.repeat(64),'hex'));
  if (!account||!valid) return json({message:'E-mail nebo heslo nesouhlasí.'},401);
  return await issueSession(request,account.id,db);
 } catch {
  return json({message:'Účet se nepodařilo načíst. Zkuste to za chvíli.'},503);
 }
}

interface PrivacyRecord {
 createdAt:string;
 emailVerifiedAt:string|null;
 name:string|null;
 ico:string|null;
 phone:string|null;
 privacyVersion:string|null;
 privacyAcknowledgedAt:string|null;
}

export async function handleCustomerPrivacy(request:Request,db:D1Database,rateLimit:RateLimit,exportOffers:(db:D1Database,accountId:string)=>Promise<unknown>):Promise<Response> {
 try {
  const method = request.method;
  if (method!=='GET'&&method!=='DELETE') return json({message:'Použijte nastavení ochrany osobních údajů.'},405);
  const url = new URL(request.url);
  if (method==='DELETE'&&request.headers.get('Origin')!==url.origin) return json({message:'Vraťte se do aplikace Tendr a zkuste akci znovu.'},403);
  const customer = await getCustomer(request,db);
  if (!customer) return json({message:'Přihlaste se ke svému účtu.'},401);
  const quota = await rateLimit.limit({key:`privacy:${request.headers.get('CF-Connecting-IP')??'local'}`});
  if (!quota.success) return json({message:'Příliš mnoho pokusů. Zkuste to za chvíli.'},429);
  if (method==='GET') {
   const after = url.searchParams.get('after');
   if (after!==null&&!z.uuid().safeParse(after).success) return json({message:'Odkaz na další část exportu není platný.'},400);
   const pageSize = 500;
   const [record,requests,creditReservations,savedOffers] = await Promise.all([
    db.prepare(`SELECT strftime('%Y-%m-%dT%H:%M:%SZ', a.created_at, 'unixepoch') AS createdAt,
     strftime('%Y-%m-%dT%H:%M:%SZ', a.email_verified_at, 'unixepoch') AS emailVerifiedAt,
     p.name, p.ico, p.phone, p.privacy_version AS privacyVersion,
     strftime('%Y-%m-%dT%H:%M:%SZ', p.privacy_acknowledged_at, 'unixepoch') AS privacyAcknowledgedAt
     FROM customer_accounts a LEFT JOIN customer_profiles p ON p.account_id = a.id WHERE a.id = ?1`)
     .bind(customer.id).first<PrivacyRecord>(),
    db.prepare(`SELECT id, product, billing, reference, email, company, price_minor AS priceMinor,
     strftime('%Y-%m-%dT%H:%M:%SZ', created_at, 'unixepoch') AS createdAt
     FROM customer_purchase_requests WHERE account_id = ?1 AND id > ?2 ORDER BY id LIMIT ?3`)
     .bind(customer.id,after??'',pageSize+1).all<{id:string}>(),
    db.prepare(`SELECT id, status, strftime('%Y-%m-%dT%H:%M:%SZ', expires_at, 'unixepoch') AS expiresAt
     FROM customer_credit_reservations WHERE account_id = ?1 ORDER BY expires_at, id`).bind(customer.id).all(),
    after===null ? exportOffers(db,customer.id) : Promise.resolve(undefined),
   ]);
   if (!record) return json({message:'Přihlaste se ke svému účtu.'},401);
   const purchaseRequests = requests.results.slice(0,pageSize);
   const response = json({
    account:{...customer,createdAt:record.createdAt,emailVerified:record.emailVerifiedAt!==null,emailVerifiedAt:record.emailVerifiedAt},
    profile:record.name===null ? null : {
     name:record.name,ico:record.ico,phone:record.phone,
     privacyVersion:record.privacyVersion,privacyAcknowledgedAt:record.privacyAcknowledgedAt,
    },
    purchaseRequests,
    savedOffers,
    creditReservations:creditReservations.results,
    nextCursor:requests.results.length>pageSize ? purchaseRequests.at(-1)?.id : null,
   });
   response.headers.set('Content-Disposition','attachment; filename="tendr-osobni-udaje.json"');
   return response;
  }
  if (request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')
   return json({message:'Potvrďte smazání účtu ve formuláři.'},415);
  let password:string;
  try {
   const body = new TextDecoder().decode(await readBounded(request.body,1024));
   password = privacyDeletionSchema.parse(JSON.parse(body)).password;
  } catch {
   return json({message:'Zadejte aktuální heslo.'},400);
  }
  const account = await db.prepare('SELECT password_salt, password_hash FROM customer_accounts WHERE id = ?1')
   .bind(customer.id).first<{password_salt:string;password_hash:string}>();
  if (!account) return json({message:'Přihlaste se ke svému účtu.'},401);
  const digest = await passwordHash(password,account.password_salt);
  if (!timingSafeEqual(digest,Buffer.from(account.password_hash,'hex'))) return json({message:'Heslo nesouhlasí.'},401);
  await db.batch([
   db.prepare('DELETE FROM customer_purchase_requests WHERE account_id = ?1').bind(customer.id),
   db.prepare('DELETE FROM customer_accounts WHERE id = ?1').bind(customer.id),
  ]);
  return json({customer:null},200,cookieValue('',0));
 } catch {
  return json({message:'Požadavek se nepodařilo vyřídit. Zkuste to za chvíli.'},503);
 }
}
