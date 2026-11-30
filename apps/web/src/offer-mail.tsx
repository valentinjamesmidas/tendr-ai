import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowUpRight, Download, Mail, Paperclip, Send } from 'lucide-react';
import type { NenAnalysis } from '@tendr/schemas';
import './offer-mail.css';

const providers=['gmail','outlook'] as const;
type Provider=typeof providers[number];
type MailStatus=Record<Provider,{configured:boolean;connected:boolean}>;
type Attachment={filename:string;contentType:string;base64:string;bytes:number};
const providerLabels={gmail:'Gmail',outlook:'Outlook'};
const limit=2*1024*1024;
const email=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function encode(bytes:Uint8Array) {
 let binary='';
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(binary);
}

const utf8=(value:string)=>new TextEncoder().encode(value);
const mimeLines=(base64:string)=>base64.match(/.{1,76}/g)?.join('\r\n')??'';

function downloadEmail(to:string,subject:string,body:string,attachments:Attachment[]) {
 const boundary=`tendr-${crypto.randomUUID()}`;
 const title=`=?UTF-8?B?${encode(utf8(subject))}?=`;
 const raw=[`To: ${to}`,`Subject: ${title}`,'MIME-Version: 1.0',`Content-Type: multipart/mixed; boundary="${boundary}"`,'',
  `--${boundary}`,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',mimeLines(encode(utf8(body)))];
 for(const file of attachments)raw.push(`--${boundary}`,`Content-Type: ${file.contentType}`,
  `Content-Disposition: attachment; filename*=UTF-8''${encodeURIComponent(file.filename).replace(/['()*]/g,character=>`%${character.charCodeAt(0).toString(16)}`)}`,
  'Content-Transfer-Encoding: base64','',mimeLines(file.base64));
 raw.push(`--${boundary}--`,'');
 const url=URL.createObjectURL(new Blob([raw.join('\r\n')],{type:'message/rfc822'}));
 const anchor=document.createElement('a');anchor.href=url;anchor.download='zprava-tendr-ai.eml';anchor.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function OfferMail({report,draft}:{report:NenAnalysis;draft:string}) {
 const [mode,setMode]=useState<'offer'|'questions'>('offer');
 const [to,setTo]=useState('');
 const [subject,setSubject]=useState(`Nabídka k zakázce ${report.reference}`);
 const [body,setBody]=useState(`Dobrý den,\n\nv příloze zasíláme nabídku k zakázce „${report.title}“.\n\nS pozdravem`);
 const [status,setStatus]=useState<MailStatus>();
 const [provider,setProvider]=useState<Provider>('gmail');
 const [files,setFiles]=useState<Attachment[]>([]);
 const [attachDraft,setAttachDraft]=useState(true);
 const [allowedChannel,setAllowedChannel]=useState(false);
 const [pending,setPending]=useState(false);
 const [notice,setNotice]=useState('');
 const [error,setError]=useState('');
 const popup=useRef<Window|null>(null);
 const sendId=useRef<{content:string;id:string}|null>(null);

 useEffect(()=>{
  const controller=new AbortController();
  const refresh=()=>void fetch('/api/mail/status',{signal:controller.signal}).then(async response=>{
   if(response.ok)setStatus((await response.json()).providers);
  }).catch(()=>{});
  function connected(event:MessageEvent) {
   if(event.origin!==location.origin||!popup.current||event.source!==popup.current||!['tendr-mail-connected','tendr-mail-failed'].includes(event.data))return;
   if(event.data==='tendr-mail-connected')setNotice('Poštovní účet je připojený.');
   else setError('Poštovní účet se nepodařilo připojit.');
   refresh();
  }
  refresh();window.addEventListener('message',connected);
  return ()=>{controller.abort();window.removeEventListener('message',connected);};
 },[]);

 function template(next:'offer'|'questions') {
  setMode(next);setAttachDraft(next==='offer');setAllowedChannel(false);setError('');setNotice('');
  setSubject(`${next==='offer'?'Nabídka':'Žádost o vysvětlení dokumentace'} k zakázce ${report.reference}`);
  const questions=report.findings.filter(f=>f.category==='conflict'||f.severity==='critical').slice(0,8)
   .map((finding,index)=>`${index+1}. ${finding.title}\nProsíme o upřesnění požadavku: ${finding.requirement}\nPodklad – ${finding.evidence[0]?.locator??''}`).join('\n\n');
  setBody(next==='offer'?`Dobrý den,\n\nv příloze zasíláme nabídku k zakázce „${report.title}“.\n\nS pozdravem`
   :`Dobrý den,\n\nk zakázce „${report.title}“ prosíme o vysvětlení následujících bodů.\n\n${questions||'Prosíme o upřesnění níže uvedeného požadavku.'}\n\nDěkujeme.\n\nS pozdravem`);
 }

 async function connect() {
  setError('');setNotice('');
  const target=window.open('about:blank','tendr-mail','popup,width=550,height=720');
  if(!target){setError('Povolte v prohlížeči vyskakovací okno pro přihlášení.');return;}
  popup.current=target;
  try {
   const r=await fetch('/api/mail/connect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider})});
   const data=await r.json();
   if(!r.ok||typeof data.url!=='string')throw new Error(data.message??'Poštu se nepodařilo připojit.');
   const url=new URL(data.url);
   if(!['https://accounts.google.com','https://login.microsoftonline.com'].includes(url.origin))throw new Error('Přihlášení vrátilo neplatný odkaz.');
   target.location.replace(url.href);
  } catch(failure) {target.close();setError(failure instanceof Error?failure.message:'Poštu se nepodařilo připojit.');}
 }

 async function disconnect() {
  setError('');setNotice('');
  try {
   const r=await fetch('/api/mail/disconnect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider})});
   if(!r.ok)throw new Error();
   setStatus(previous=>previous?{...previous,[provider]:{...previous[provider],connected:false}}:previous);
   setNotice('Poštovní účet je odpojený.');
  } catch {setError('Poštu se nepodařilo odpojit.');}
 }

 async function readFiles(event:ChangeEvent<HTMLInputElement>) {
  const incoming=Array.from(event.target.files??[]);
  event.target.value='';setError('');
  if(files.length+incoming.length>5||files.reduce((sum,file)=>sum+file.bytes,0)+incoming.reduce((sum,file)=>sum+file.size,0)>limit){setError('Přidejte nejvýše pět souborů o celkové velikosti do 2 MB.');return;}
  if(incoming.some(file=>file.size===0||utf8(file.name).length>100)){setError('Přílohy musí mít obsah a krátký název.');return;}
  try {
   const next=await Promise.all(incoming.map(async file=>({filename:file.name.replace(/[\r\n\\/]/g,'_').slice(0,140),contentType:/^[\w.+-]+\/[\w.+-]+$/.test(file.type)?file.type:'application/octet-stream',base64:encode(new Uint8Array(await file.arrayBuffer())),bytes:file.size})));
   setFiles([...files,...next]);
  } catch {setError('Přílohu se nepodařilo otevřít.');}
 }

 function buildMessage() {
  const trimmed=to.trim();
  if(!email.test(trimmed)||!subject.trim()||!body.trim()){setError('Vyplňte příjemce, předmět a text zprávy.');return null;}
  const generated=utf8(draft);
  const attachments=attachDraft?[{filename:`nabidka-${report.reference.replaceAll('/','-')}.md`,contentType:'text/markdown',base64:encode(generated),bytes:generated.length},...files]:files;
  if(attachments.reduce((sum,attachment)=>sum+attachment.bytes,0)>limit){setError('Celková velikost příloh může být nejvýše 2 MB.');return null;}
  return {to:trimmed,subject:subject.trim(),body,attachments};
 }

 async function send(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if(!allowedChannel||!status?.[provider].connected||pending)return;
  setError('');setNotice('');
  const data=buildMessage();if(!data)return;
  const payload={provider,...data,attachments:data.attachments.map(({filename,contentType,base64})=>({filename,contentType,base64}))};
  const content=JSON.stringify(payload);
  const id=sendId.current?.content===content?sendId.current.id:crypto.randomUUID();sendId.current={content,id};
  setPending(true);
  try {
   const r=await fetch('/api/mail/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,requestId:id})});
   if(!r.ok){
    const failure=await r.json();
    if(r.status===422)sendId.current=null;
    throw Error(failure.message??'Zprávu se nepodařilo odeslat.');
   }
   setNotice('Poskytovatel zprávu přijal k odeslání.');setAllowedChannel(false);
  } catch(failure) {setError(failure instanceof Error?failure.message:'Výsledek odeslání se nepodařilo ověřit.');}
  finally {setPending(false);}
 }

 return <form className="offer-mail" onSubmit={send}>
  <div className="offer-mail-head"><span><Mail size={21}/></span><div><h3>Připravit zprávu zadavateli</h3><p>Před odesláním ověřte příjemce a komunikační kanál v zadávací dokumentaci.</p></div></div>
  <div className="customer-view-buttons" role="group" aria-label="Typ zprávy"><button type="button" aria-pressed={mode==='offer'} onClick={()=>template('offer')}>Zaslání nabídky</button><button type="button" aria-pressed={mode==='questions'} onClick={()=>template('questions')}>Dotazy k dokumentaci</button></div>
  <div className="offer-mail-providers"><label className="customer-field">Poskytovatel<select value={provider} onChange={event=>setProvider(event.target.value==='outlook'?'outlook':'gmail')}>{providers.map(name=><option key={name} value={name}>{providerLabels[name]}</option>)}</select></label>
   {status?.[provider].configured&&<button type="button" className="secondary" onClick={()=>void(status[provider].connected?disconnect():connect())}>{status[provider].connected?'Odpojit účet':`Připojit ${providerLabels[provider]}`} <ArrowUpRight size={15}/></button>}
   {status?.[provider].connected&&<small>Účet připojený</small>}
  </div>
  {!status?.[provider].configured&&<p className="offer-mail-availability">Přímé odesílání ještě čeká na připojení poskytovatele. Zprávu s přílohami si můžete stáhnout jako soubor .eml.</p>}
  <div className="customer-form"><label className="customer-field">Příjemce<input type="email" required value={to} onChange={event=>setTo(event.target.value)} maxLength={254}/></label><label className="customer-field">Předmět<input required value={subject} onChange={event=>setSubject(event.target.value)} maxLength={180}/></label><label className="customer-field">Text zprávy<textarea rows={6} required value={body} onChange={event=>setBody(event.target.value)} maxLength={32000}/></label></div>
  <div className="offer-mail-attachments"><label><input type="checkbox" checked={attachDraft} onChange={event=>setAttachDraft(event.target.checked)}/> Přiložit pracovní návrh nabídky (.md)</label><label className="offer-mail-upload"><Paperclip size={16}/> Další přílohy <input type="file" multiple onChange={event=>void readFiles(event)}/></label>
   {files.map((file,index)=><div className="offer-mail-file" key={index}><span>{file.filename}</span><button type="button" onClick={()=>setFiles(files.filter((_,position)=>position!==index))}>Odebrat</button></div>)}
  </div>
  {status?.[provider].connected&&<label className="customer-consent"><input type="checkbox" checked={allowedChannel} onChange={event=>setAllowedChannel(event.target.checked)}/><span>Zadavatel připouští zaslání tohoto typu zprávy e-mailem.</span></label>}
  {error&&<p role="alert" className="error">{error}</p>}
  {notice&&<p role="status" className="offer-mail-availability">{notice}</p>}
  <div className="offer-mail-actions"><button type="button" className="secondary" onClick={()=>{setError('');const message=buildMessage();if(message)downloadEmail(message.to,message.subject,message.body,message.attachments);}}><Download size={16}/> Stáhnout zprávu (.eml)</button>
   {status?.[provider].connected&&<button type="submit" className="primary" disabled={!allowedChannel||pending}><Send size={16}/> {pending?'Odesílám…':'Odeslat e-mail'}</button>}</div>
 </form>;
}
