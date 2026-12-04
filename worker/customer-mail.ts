import type { D1Database, RateLimit } from '@cloudflare/workers-types';
import { z } from 'zod';
import { getCustomer } from './customer-account';
import { readBounded } from './nen-files';

export interface MailEnv {
 CUSTOMERS?:D1Database;
 CUSTOMER_RATE_LIMIT?:RateLimit;
 MAIL_PUBLIC_ORIGIN?:string;
 MAIL_TOKEN_ENCRYPTION_KEY?:string;
 GMAIL_CLIENT_ID?:string;
 GMAIL_CLIENT_SECRET?:string;
 OUTLOOK_CLIENT_ID?:string;
 OUTLOOK_CLIENT_SECRET?:string;
}

const providers = ['gmail','outlook'] as const;
const providerSchema = z.enum(providers);
type Provider = z.infer<typeof providerSchema>;
const providerInput = z.object({provider:providerSchema}).strict();
const routes = {
 status:'/api/mail/status',
 connect:'/api/mail/connect',
 callback:'/api/mail/callback',
 disconnect:'/api/mail/disconnect',
 send:'/api/mail/send',
} as const;
const callbackInput = z.object({state:z.string().regex(/^[A-Za-z0-9_-]{43}$/),code:z.string().min(1).max(4096).regex(/^[\x21-\x7e]+$/)}).strict();
const gmailSendScope = 'https://www.googleapis.com/auth/gmail.send';
const outlookSendScope = 'https://graph.microsoft.com/Mail.Send';
const providerOptions = {
 // https://developers.google.com/identity/protocols/oauth2/web-server
 // https://developers.google.com/workspace/gmail/api/guides/sending
 gmail:{authorize:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',
  scope:`openid email ${gmailSendScope}`,send:'https://gmail.googleapis.com/gmail/v1/users/me/messages/send'},
 // https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow
 // https://learn.microsoft.com/en-us/graph/api/user-sendmail?view=graph-rest-1.0
 outlook:{authorize:'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',token:'https://login.microsoftonline.com/common/oauth2/v2.0/token',
  scope:outlookSendScope,send:'https://graph.microsoft.com/v1.0/me/sendMail'},
};
const maximumAttachmentBytes = 2 * 1024 * 1024;
const maximumRequestBytes = 3 * 1024 * 1024;
const stateLifetimeSeconds = 5 * 60;
const maximumConnectionLifetimeSeconds = 60 * 60;
const replayLifetimeSeconds = 24 * 60 * 60;
const sendsPerDay = 20;
const utf8 = new TextEncoder();
const utf8Decoder = new TextDecoder();
const base64Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const unsafeHeaderCharacters = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\uD800-\uDFFF]/u;
const emailSchema = z.string().trim().max(254).pipe(z.email());

function base64DecodedLength(value:string) {
 const padding = value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0;
 return value.length / 4 * 3 - padding;
}

function validBase64(value:string) {
 if (value.length % 4!==0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return false;
 if (value.endsWith('==')) return base64Alphabet.indexOf(value.at(-3)??'')%16===0;
 if (value.endsWith('=')) return base64Alphabet.indexOf(value.at(-2)??'')%4===0;
 return true;
}

const attachmentSchema = z.object({
 filename:z.string().trim().min(1).max(100).refine(value=>value!=='.'&&value!=='..'&&Buffer.byteLength(value,'utf8')<=100&&!unsafeHeaderCharacters.test(value)&&!/[/\\]/.test(value)),
 base64:z.string().min(4).max(Math.ceil(maximumAttachmentBytes/3)*4).refine(validBase64),
 contentType:z.string().max(100).regex(/^[a-zA-Z0-9!#$&^_.+-]+\/[a-zA-Z0-9!#$&^_.+-]+$/),
}).strict();
const sendInput = z.object({
 provider:providerSchema,requestId:z.uuid(),to:emailSchema,
 subject:z.string().trim().min(1).max(180).refine(value=>!unsafeHeaderCharacters.test(value)),
 body:z.string().min(1).max(32_000).refine(value=>value.trim().length>0),
 attachments:z.array(attachmentSchema).max(6),
}).strict().refine(input=>input.attachments.reduce((sum,attachment)=>sum+base64DecodedLength(attachment.base64),0)<=maximumAttachmentBytes);
const tokenResponse = z.object({
 access_token:z.string().min(1).max(8192).regex(/^[\x21-\x7e]+$/),
 token_type:z.string().transform(value=>value.toLowerCase()).pipe(z.literal('bearer')),
 expires_in:z.number().int().positive(),scope:z.string().max(2048),
});
const savedToken = z.object({accessToken:tokenResponse.shape.access_token,sender:emailSchema.optional()});
type MailSubmission = z.infer<typeof sendInput>;
type MailToken = z.infer<typeof savedToken>;
type MailStatus = 'pending'|'accepted'|'rejected'|'unknown';
interface ProviderCredentials {clientId:string; clientSecret:string}
interface MailConfiguration {origin:string; keyBytes:Buffer; credentials:Partial<Record<Provider,ProviderCredentials>>}

function configuration(request:Request,env:MailEnv):MailConfiguration|null {
 const origin = new URL(request.url).origin;
 const secret = env.MAIL_TOKEN_ENCRYPTION_KEY;
 if (origin!==env.MAIL_PUBLIC_ORIGIN || !origin.startsWith('https://') || !secret || !/^(?:[A-Za-z0-9_-]{43}|[A-Za-z0-9+/]{43}=)$/.test(secret)) return null;
 const keyBytes = Buffer.from(secret,'base64');
 if (keyBytes.length!==32) return null;
 const credentials:MailConfiguration['credentials'] = {};
 if (env.GMAIL_CLIENT_ID && env.GMAIL_CLIENT_SECRET) credentials.gmail = {clientId:env.GMAIL_CLIENT_ID,clientSecret:env.GMAIL_CLIENT_SECRET};
 if (env.OUTLOOK_CLIENT_ID && env.OUTLOOK_CLIENT_SECRET) credentials.outlook = {clientId:env.OUTLOOK_CLIENT_ID,clientSecret:env.OUTLOOK_CLIENT_SECRET};
 return {origin,keyBytes,credentials};
}

function json(data:object,status=200) {
 return Response.json(data,{status,headers:{'Cache-Control':'no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
}

function mailUnavailable() {
 return json({message:'Napojení e-mailu zatím není nakonfigurováno.'},503);
}

function randomSecret() {
 return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
}

async function digest(value:string) {
 return Buffer.from(await crypto.subtle.digest('SHA-256',utf8.encode(value))).toString('hex');
}

function encryptionKey(config:MailConfiguration) {
 return crypto.subtle.importKey('raw',new Uint8Array(config.keyBytes),'AES-GCM',false,['encrypt','decrypt']);
}

async function encrypt(value:string,key:CryptoKey,context:string) {
 const iv = crypto.getRandomValues(new Uint8Array(12));
 const bytes = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf8.encode(context)},key,utf8.encode(value));
 return `${Buffer.from(iv).toString('base64url')}.${Buffer.from(bytes).toString('base64url')}`;
}

async function decrypt(value:string,key:CryptoKey,context:string) {
 const [iv,ciphertext] = value.split('.');
 if (!iv || !ciphertext) throw new Error('Invalid mail cipher');
 const bytes = await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(Buffer.from(iv,'base64url')),additionalData:utf8.encode(context)},key,new Uint8Array(Buffer.from(ciphertext,'base64url')));
 return utf8Decoder.decode(bytes);
}

function providerContext(config:MailConfiguration,accountId:string,provider:Provider) {
 return `${config.origin}:${accountId}:${provider}`;
}

async function providerJson(url:string,options:RequestInit) {
 const response = await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(12_000)});
 if (!response.ok) {
  await response.body?.cancel();
  throw new Error('Mail provider request failed');
 }
 return JSON.parse(utf8Decoder.decode(await readBounded(response.body,32_768))) as unknown;
}

function oauthCompleteUrl(success:boolean) {
 return `/?mail=${success?'connected':'failed'}#analyza`;
}

function callbackBridge(url:URL,config:MailConfiguration|null) {
 const input = callbackInput.safeParse({state:url.searchParams.get('state'),code:url.searchParams.get('code')});
 const headers = new Headers({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
 if (!config || !input.success || url.searchParams.has('error')) {
  headers.set('Location',oauthCompleteUrl(false));
  return new Response(null,{status:303,headers});
 }
 // The app session uses SameSite=Strict. Re-check it on a same-origin request after returning from the provider.
 const nonce = randomSecret();
 const payload = JSON.stringify(input.data).replace(/</g,'\\u003c');
 headers.set('Content-Type','text/html; charset=utf-8');
 headers.set('Content-Security-Policy',`default-src 'none'; script-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
 return new Response(`<!doctype html><html lang="cs"><meta charset="utf-8"><title>Propojení e-mailu</title><p>Dokončujeme propojení pošty…</p><noscript><p>Propojení vyžaduje JavaScript. Vraťte se do aplikace Tendr a zkuste to znovu.</p></noscript><script nonce="${nonce}">history.replaceState(null,'',${JSON.stringify(routes.callback)});fetch(${JSON.stringify(routes.callback)},{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(${payload}),redirect:'error'}).then(response=>location.replace(response.ok?${JSON.stringify(oauthCompleteUrl(true))}:${JSON.stringify(oauthCompleteUrl(false))})).catch(()=>location.replace(${JSON.stringify(oauthCompleteUrl(false))}));</script></html>`,{headers});
}

async function connectProvider(db:D1Database,config:MailConfiguration,accountId:string,provider:Provider,credentials:ProviderCredentials) {
 const state = randomSecret();
 const verifier = randomSecret();
 const [stateHash,challenge,key] = await Promise.all([digest(state),crypto.subtle.digest('SHA-256',utf8.encode(verifier)),encryptionKey(config)]);
 const context = `${providerContext(config,accountId,provider)}:state:${stateHash}`;
 const sealedVerifier = await encrypt(verifier,key,context);
 await db.batch([
  db.prepare('DELETE FROM customer_mail_oauth_states WHERE expires_at <= unixepoch()'),
  db.prepare(`INSERT INTO customer_mail_oauth_states(state_hash,account_id,provider,verifier_secret,expires_at)
   VALUES (?1,?2,?3,?4,unixepoch()+?5) ON CONFLICT(account_id,provider) DO UPDATE SET
   state_hash=excluded.state_hash,verifier_secret=excluded.verifier_secret,expires_at=excluded.expires_at,claimed=0`)
   .bind(stateHash,accountId,provider,sealedVerifier,stateLifetimeSeconds),
 ]);
 const options = providerOptions[provider];
 const url = new URL(options.authorize);
 url.search = new URLSearchParams({client_id:credentials.clientId,redirect_uri:`${config.origin}${routes.callback}`,response_type:'code',
  scope:options.scope,state,code_challenge:Buffer.from(challenge).toString('base64url'),code_challenge_method:'S256',prompt:'select_account'}).toString();
 if (provider==='gmail') url.searchParams.set('access_type','online');
 else url.searchParams.set('response_mode','query');
 return json({url:url.href});
}

async function exchangeCallback(db:D1Database,config:MailConfiguration,accountId:string,input:z.infer<typeof callbackInput>) {
 const stateHash = await digest(input.state);
 const state = await db.prepare(`UPDATE customer_mail_oauth_states SET claimed=1 WHERE state_hash=?1 AND account_id=?2
  AND claimed=0 AND expires_at>unixepoch() RETURNING provider,verifier_secret`).bind(stateHash,accountId).first<{provider:Provider;verifier_secret:string}>();
 if (!state) return json({message:'Platnost propojení vypršela. Propojte schránku znovu.'},409);
 const {provider} = state;
 const credentials = config.credentials[provider];
 if (!credentials) return mailUnavailable();
 const context = providerContext(config,accountId,provider);
 const key = await encryptionKey(config);
 const verifier = await decrypt(state.verifier_secret,key,`${context}:state:${stateHash}`);
 const params = new URLSearchParams({client_id:credentials.clientId,client_secret:credentials.clientSecret,code:input.code,code_verifier:verifier,
  redirect_uri:`${config.origin}${routes.callback}`,grant_type:'authorization_code'});
 const token = tokenResponse.parse(await providerJson(providerOptions[provider].token,{method:'POST',body:params,headers:{Accept:'application/json'}}));
 const scopes = token.scope.toLowerCase().split(/\s+/);
 const allowed = provider==='gmail'?scopes.includes(gmailSendScope):scopes.includes('mail.send')||scopes.includes(outlookSendScope.toLowerCase());
 if (!allowed) return json({message:'Poskytovatel neudělil oprávnění k odesílání.'},403);
 const data:MailToken = {accessToken:token.access_token};
 if (provider==='gmail') {
  // Gmail needs a From mailbox in the message. Fetch only the verified OpenID email claim.
  const user = await providerJson('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:`Bearer ${data.accessToken}`,Accept:'application/json'}});
  data.sender = z.object({email:emailSchema,email_verified:z.literal(true)}).parse(user).email;
 }
 const secret = await encrypt(JSON.stringify(data),key,`${context}:token`);
 const lifetime = Math.min(token.expires_in,maximumConnectionLifetimeSeconds)-30;
 if (lifetime<=0) return json({message:'Platnost propojení vypršela. Propojte schránku znovu.'},409);
 const [connection] = await db.batch([
  db.prepare(`INSERT INTO customer_mail_connections(account_id,provider,token_secret,expires_at)
   SELECT account_id,provider,?1,unixepoch()+?2 FROM customer_mail_oauth_states
   WHERE state_hash=?3 AND account_id=?4 AND claimed=1 AND expires_at>unixepoch()
   ON CONFLICT(account_id,provider) DO UPDATE SET token_secret=excluded.token_secret,expires_at=excluded.expires_at`)
   .bind(secret,lifetime,stateHash,accountId),
  db.prepare('DELETE FROM customer_mail_oauth_states WHERE state_hash=?1 AND account_id=?2').bind(stateHash,accountId),
 ]);
 return connection.meta.changes===1?json({connected:true}):json({message:'Platnost propojení vypršela. Propojte schránku znovu.'},409);
}

function foldSubject(subject:string) {
 const words:string[] = [];
 let chunk='';
 let bytes=0;
 for (const character of subject) {
  const length = Buffer.byteLength(character,'utf8');
  if (bytes+length>42) {
   words.push(`=?UTF-8?B?${Buffer.from(chunk).toString('base64')}?=`);
   chunk='';
   bytes=0;
  }
  chunk+=character;
  bytes+=length;
 }
 words.push(`=?UTF-8?B?${Buffer.from(chunk).toString('base64')}?=`);
 return words.join('\r\n ');
}

function foldBase64(value:string) {
 const lines:string[] = [];
 for (let start=0;start<value.length;start+=76) lines.push(value.slice(start,start+76));
 return lines.join('\r\n');
}

function gmailBody(input:MailSubmission,sender:string) {
 const boundary = `tendr_${randomSecret()}`;
 const lines = [`From: ${sender}`,`To: ${input.to}`,`Subject: ${foldSubject(input.subject)}`,
  `Date: ${new Date().toUTCString()}`,'MIME-Version: 1.0',`Content-Type: multipart/mixed; boundary="${boundary}"`,'',
  `--${boundary}`,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',foldBase64(Buffer.from(input.body.replace(/\r?\n/g,'\r\n')).toString('base64'))];
 for (const attachment of input.attachments) {
  const fallback = attachment.filename.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^A-Za-z0-9._ -]/g,'_').trim() || 'priloha';
  const filename = encodeURIComponent(attachment.filename).replace(/['()*]/g,char=>`%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  lines.push(`--${boundary}`,`Content-Type: ${attachment.contentType}`,
   `Content-Disposition: attachment; filename="${fallback}";\r\n filename*=UTF-8''${filename}`,
   'Content-Transfer-Encoding: base64','',foldBase64(attachment.base64));
 }
 lines.push(`--${boundary}--`,'');
 return JSON.stringify({raw:Buffer.from(lines.join('\r\n')).toString('base64url')});
}

function outlookBody(input:MailSubmission) {
 return JSON.stringify({message:{subject:input.subject,body:{contentType:'Text',content:input.body},toRecipients:[{emailAddress:{address:input.to}}],
  attachments:input.attachments.map(file=>({'@odata.type':'#microsoft.graph.fileAttachment',name:file.filename,contentType:file.contentType,contentBytes:file.base64}))},saveToSentItems:true});
}

async function sendMail(db:D1Database,config:MailConfiguration,accountId:string,input:MailSubmission) {
 const {provider,requestId} = input;
 const context = providerContext(config,accountId,provider);
 const requestDigest = await digest(JSON.stringify(input));
 const findSubmission = () => db.prepare('SELECT status, request_digest FROM customer_mail_submissions WHERE account_id=?1 AND request_id=?2')
  .bind(accountId,requestId).first<{status:MailStatus;request_digest:string}>();
 function repeated(previous:NonNullable<Awaited<ReturnType<typeof findSubmission>>>) {
  if (previous.request_digest!==requestDigest) return json({message:'Pokus o odeslání neodpovídá této zprávě.'},409);
  if (previous.status==='accepted') return json({sent:true});
  if (previous.status==='rejected') return json({message:'Poskytovatel tento pokus odmítl. Zkontrolujte nastavení schránky a spusťte nové odeslání.'},409);
  return json({message:'Odeslání nelze potvrdit. Před opakováním zkontrolujte složku Odeslaná pošta.',code:'mail_unconfirmed'},409);
 }
 const existing = await findSubmission();
 if (existing) return repeated(existing);
 const connection = await db.prepare('SELECT token_secret FROM customer_mail_connections WHERE account_id=?1 AND provider=?2 AND expires_at>unixepoch()')
  .bind(accountId,provider).first<{token_secret:string}>();
 if (!connection) return json({message:'Nejdřív propojte poštovní schránku.'},409);
 const token = savedToken.parse(JSON.parse(await decrypt(connection.token_secret,await encryptionKey(config),`${context}:token`)));
 if (provider==='gmail'&&!token.sender) return json({message:'Propojte Gmail znovu.'},409);
 const body = provider==='gmail'&&token.sender ? gmailBody(input,token.sender) : outlookBody(input);
 const attempt = await db.prepare(`INSERT INTO customer_mail_submissions(account_id,request_id,provider,request_digest,status)
  SELECT ?1,?2,?3,?4,'pending' WHERE (SELECT count(*) FROM customer_mail_submissions WHERE account_id=?1 AND created_at>unixepoch()-?5) < ?6
  AND EXISTS (SELECT 1 FROM customer_mail_connections WHERE account_id=?1 AND provider=?3 AND token_secret=?7 AND expires_at>unixepoch())
  ON CONFLICT(account_id,request_id) DO NOTHING RETURNING request_id`)
  .bind(accountId,requestId,provider,requestDigest,replayLifetimeSeconds,sendsPerDay,connection.token_secret).first();
 if (!attempt) {
  const again = await findSubmission();
  return again?repeated(again):json({message:'Dosáhli jste denního limitu, nebo propojení schránky vypršelo.'},429);
 }
 const update = (status:MailStatus) => db.prepare('UPDATE customer_mail_submissions SET status=?1 WHERE account_id=?2 AND request_id=?3 AND status=\'pending\'')
  .bind(status,accountId,requestId).run();
 try {
  const response = await fetch(providerOptions[provider].send,{method:'POST',headers:{Authorization:`Bearer ${token.accessToken}`,'Content-Type':'application/json'},
   body,redirect:'error',signal:AbortSignal.timeout(15_000)});
  await response.body?.cancel().catch(()=>{});
  if (response.ok) {
   await update('accepted');
   return json({sent:true});
  }
  if (response.status===401) await db.prepare('DELETE FROM customer_mail_connections WHERE account_id=?1 AND provider=?2 AND token_secret=?3')
   .bind(accountId,provider,connection.token_secret).run();
  if (response.status>=400&&response.status<500&&response.status!==408) {
   await update('rejected');
   return json({message:response.status===401?'Propojení vypršelo. Připojte schránku znovu.':'Poskytovatel zprávu nepřijal. Zkontrolujte údaje a přílohy.'},response.status===401?409:422);
  }
 } catch {
  // Delivery may have occurred before the response was lost. Reserve this request ID instead of retrying the provider.
 }
 await update('unknown').catch(()=>{});
 return json({message:'Odeslání nelze potvrdit. Před opakováním zkontrolujte složku Odeslaná pošta.',code:'mail_unconfirmed'},502);
}

export async function purgeExpiredCustomerMail(db:D1Database) {
 await db.batch([
  db.prepare('DELETE FROM customer_mail_oauth_states WHERE expires_at <= unixepoch()'),
  db.prepare('DELETE FROM customer_mail_connections WHERE expires_at <= unixepoch()'),
  db.prepare('DELETE FROM customer_mail_submissions WHERE created_at <= unixepoch()-?1').bind(replayLifetimeSeconds),
 ]);
}

async function handleMailStatus(db:D1Database,config:MailConfiguration|null,accountId:string) {
 const configured = (provider:Provider) => Boolean(config?.credentials[provider]);
 const connections = new Set<Provider>();
 if (providers.some(configured)) {
  const [,rows] = await db.batch<{provider:Provider}>([
   db.prepare('DELETE FROM customer_mail_connections WHERE account_id=?1 AND expires_at<=unixepoch()').bind(accountId),
   db.prepare('SELECT provider FROM customer_mail_connections WHERE account_id=?1 AND expires_at>unixepoch()').bind(accountId),
  ]);
  for (const {provider} of rows.results) connections.add(provider);
 }
 const status = (provider:Provider) => ({configured:configured(provider),connected:configured(provider)&&connections.has(provider)});
 return json({providers:{gmail:status('gmail'),outlook:status('outlook')}});
}

export async function handleCustomerMail(request:Request,env:MailEnv):Promise<Response> {
 const url = new URL(request.url);
 const path = url.pathname;
 const config = configuration(request,env);
 if (path===routes.callback&&request.method==='GET') return callbackBridge(url,config);
 const db = env.CUSTOMERS;
 if (!db) return mailUnavailable();
 const method = path===routes.status?'GET':'POST';
 if (!Object.values(routes).some(route=>path===route)) return json({message:'Tato funkce není dostupná.'},404);
 if (request.method!==method) return json({message:'Použijte nastavení e-mailu v aplikaci.'},405);
 if (method==='POST'&&request.headers.get('Origin')!==url.origin) return json({message:'Vraťte se do aplikace Tendr a zkuste akci znovu.'},403);
 try {
  const customer = await getCustomer(request,db);
  if (!customer) return json({message:'Přihlaste se ke svému účtu.'},401);
  if (path===routes.status) return await handleMailStatus(db,config,customer.id);
  if (!config||!env.CUSTOMER_RATE_LIMIT) return mailUnavailable();
  if (request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json') return json({message:'Použijte formulář přímo v aplikaci Tendr.'},415);
  const quota = await env.CUSTOMER_RATE_LIMIT.limit({key:`mail:${customer.id}`});
  if (!quota.success) return json({message:'Příliš mnoho pokusů. Zkuste to za chvíli.'},429);
  const limit = path===routes.send?maximumRequestBytes:8192;
  if (Number(request.headers.get('Content-Length'))>limit) return json({message:'Přílohy dohromady mohou mít nejvýše 2 MB.'},413);
  let value:unknown;
  try {
   value = JSON.parse(utf8Decoder.decode(await readBounded(request.body,limit)));
  } catch {
   return json({message:'Zkontrolujte údaje a velikost příloh.'},400);
  }
  if (path===routes.callback) {
   const input = callbackInput.safeParse(value);
   return input.success?await exchangeCallback(db,config,customer.id,input.data):json({message:'Potvrzení propojení není platné.'},400);
  }
  if (path===routes.send) {
   const input = sendInput.safeParse(value);
   if (!input.success) return json({message:'Zkontrolujte adresáta, text a přílohy. Přílohy dohromady mohou mít nejvýše 2 MB.'},400);
   return config.credentials[input.data.provider]?await sendMail(db,config,customer.id,input.data):mailUnavailable();
  }
  const selection = providerInput.safeParse(value);
  if (!selection.success) return json({message:'Vyberte Gmail nebo Outlook.'},400);
  const {provider} = selection.data;
  if (path===routes.disconnect) {
   await db.batch([
    db.prepare('DELETE FROM customer_mail_connections WHERE account_id=?1 AND provider=?2').bind(customer.id,provider),
    db.prepare('DELETE FROM customer_mail_oauth_states WHERE account_id=?1 AND provider=?2').bind(customer.id,provider),
   ]);
   return json({disconnected:true});
  }
  const credentials = config.credentials[provider];
  return credentials?await connectProvider(db,config,customer.id,provider,credentials):mailUnavailable();
 } catch {
  return json({message:'E-mailovou službu se nepodařilo načíst. Zkuste to za chvíli.'},503);
 }
}
