import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { toolsPath } from './tools-route';
import { ArrowDownToLine, ArrowLeft, ClipboardList, ExternalLink, Plus } from 'lucide-react';
import { attachmentLimits, attachmentMapCsv, emptyAttachment, historicalAttachments, historicalAttachmentSource, maxAttachmentRows, prepareAttachment, stages, statuses, type AttachmentFields, type AttachmentRow } from './attachment-map-model';
import './attachment-map.css';

const fields=[
 ['name','Název přílohy','Např. podepsaný krycí list'],
 ['source','Zdroj / soubor','Např. Zadávací dokumentace.pdf'],
 ['locator','Strana nebo část','Např. str. 7, kap. 12'],
 ['version','Verze podkladu','Např. aktualizace z 12. 4.'],
 ['owner','Odpovědná osoba nebo role','Např. rozpočtář'],
 ['sourceUrl','Odkaz na zdroj (HTTPS)','https://…'],
] as const;

export default function AttachmentMapPage(){
 const [rows,setRows]=useState<AttachmentRow[]>([]);
 const [chosen,setChosen]=useState<Set<string>>(()=>new Set());
 const [draft,setDraft]=useState<AttachmentFields>(()=>({...emptyAttachment}));
 const [editing,setEditing]=useState<string|null>(null);
 const [lastRemoved,setLastRemoved]=useState<{row:AttachmentRow;index:number;selected:boolean}|null>(null);
 const [historical,setHistorical]=useState(false);
 const [error,setError]=useState('');
 const [status,setStatus]=useState('');
 const nameInput=useRef<HTMLInputElement>(null);

 useEffect(()=>{
  const previous=document.title;
  document.title='Mapa příloh k nabídce | tendr.ai';
  return()=>{document.title=previous;};
 },[]);
 function resetForm(){
  setDraft({...emptyAttachment});setEditing(null);setError('');
 }
 function generateRow(values:AttachmentFields):AttachmentRow{
  return {id:crypto.randomUUID(),...values};
 }
 function fromExample(){
  if(rows.length||editing||!draftBlank||lastRemoved)return;
  const entries=historicalAttachments.map(generateRow);
  setRows(entries);setChosen(new Set(entries.map(row=>row.id)));setHistorical(true);
  setLastRemoved(null);setStatus('Načtena historická ukázka T-DOC.');
 }
 function save(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const values=prepareAttachment(draft);
  if(!values){setError('Zadejte název přílohy a zkontrolujte údaje. Případný odkaz musí být HTTPS bez přihlašovacích údajů.');return;}
  if(editing){
   setRows(previous=>previous.map(row=>row.id===editing?{id:row.id,...values}:row));
   setStatus('Příloha upravena.');
  }else{
   if(rows.length>=maxAttachmentRows)return;
   const added=generateRow(values);
   setRows(previous=>[...previous,added]);setChosen(previous=>new Set([...previous,added.id]));
   setStatus('Příloha přidána do mapy.');
  }
  resetForm();nameInput.current?.focus();
 }
 function edit(row:AttachmentRow){
  const {name,stage,source,sourceUrl,locator,version,owner,status}=row;
  setDraft({name,stage,source,sourceUrl,locator,version,owner,status});
  setEditing(row.id);setError('');setStatus('');
  nameInput.current?.focus();
 }
 function remove(row:AttachmentRow){
  setLastRemoved({row,index:rows.findIndex(item=>item.id===row.id),selected:chosen.has(row.id)});
  setRows(previous=>previous.filter(item=>item.id!==row.id));
  setChosen(previous=>{const next=new Set(previous);next.delete(row.id);return next;});
  if(editing===row.id)resetForm();
  setStatus('Příloha odebrána.');
 }
 function undo(){
  if(!lastRemoved||rows.length>=maxAttachmentRows)return;
  const {row,index,selected}=lastRemoved;
  setRows(previous=>[...previous.slice(0,index),row,...previous.slice(index)]);
  if(selected)setChosen(previous=>new Set([...previous,row.id]));
  setLastRemoved(null);setStatus('Odebraná příloha vrácena.');
 }
 function toggle(id:string,checked:boolean){
  setChosen(previous=>{const next=new Set(previous);if(checked)next.add(id);else next.delete(id);return next;});
 }
 function download(){
  if(!chosen.size)return;
  const url=URL.createObjectURL(new Blob([attachmentMapCsv(rows,chosen)],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download=historical?'mapa-priloh-T-DOC-ukazka.csv':'mapa-priloh.csv';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
 }
 const draftBlank=Object.keys(emptyAttachment).every(key=>draft[key as keyof AttachmentFields]===emptyAttachment[key as keyof AttachmentFields]);
 const needsSource=rows.filter(row=>!(row.source||row.sourceUrl)||!row.locator||!row.version).length;

 return <div className="attachment-map-tool">
  <nav className="attachment-map-top" aria-label="Navigace mapy příloh"><div className="attachment-map-width"><Link to="/" className="attachment-map-home"><ArrowLeft size={17} aria-hidden="true"/> Zpět na tendr.ai</Link> <Link className="attachment-map-home" to={toolsPath}>Všechny nástroje</Link></div></nav>
  <main className="attachment-map-width attachment-map-main" id="obsah" tabIndex={-1}>
   <div className="attachment-map-hero">
    <span className="attachment-map-icon"><ClipboardList size={25} aria-hidden="true"/></span>
    <div><p className="attachment-map-kicker">PRACOVNÍ POMŮCKA</p><h1>Mapa příloh</h1>
     <p>Sepište přílohy, rozlište podání a kroky po výběru a připište zdroj, verzi a odpovědnost. Stav doplňuje váš tým, ne aplikace.</p></div>
   </div>
   <aside className="attachment-map-note"><strong>Před podáním ověřte aktuální podklady zadavatele.</strong> Mapa neověřuje úplnost ani závaznost dokumentů. Údaje zůstávají na stránce a po obnovení zmizí. Chcete-li si je ponechat, stáhněte CSV.</aside>
   {!rows.length&&!editing&&draftBlank&&!lastRemoved&&<button type="button" className="secondary attachment-map-example" onClick={fromExample}>Načíst historickou ukázku T-DOC</button>}
   {historical&&<p className="attachment-map-note"><strong>Historická ukázka.</strong> Zakázka T-DOC <a href={historicalAttachmentSource} target="_blank" rel="noopener noreferrer">N006/26/V00008919 <ExternalLink size={13} aria-label="Otevře se na nové kartě"/></a> byla zrušena. Řádky vycházejí z původního dokumentu, nikoli z poslední verze. Nejsou určeny k podání. Pro vlastní mapu začněte po obnovení stránky znovu.</p>}

   <form onSubmit={save} className="attachment-map-panel" aria-labelledby="attachment-map-editor-title">
    <h2 id="attachment-map-editor-title">{editing?'Upravit přílohu':'Přidat přílohu'}</h2>
    <p className="attachment-map-subtitle">Povinný je název. Pokud nevíte, kdy bude doklad potřeba, ponechte „Ověřit“.</p>
    <div className="attachment-map-fields">
     {fields.map(([name,label,hint])=><label key={name}>
      {label}<input ref={name==='name'?nameInput:undefined} type={name==='sourceUrl'?'url':'text'} placeholder={hint}
       value={draft[name]} required={name==='name'} maxLength={attachmentLimits[name]} autoComplete="off"
       onChange={event=>{setDraft(previous=>({...previous,[name]:event.target.value}));setError('');}}/>
     </label>)}
     <label>Kdy<select value={draft.stage} onChange={event=>setDraft(previous=>({...previous,stage:event.target.value as AttachmentFields['stage']}))}>
      {Object.entries(stages).map(([key,label])=><option key={key} value={key}>{label}</option>)}
     </select></label>
     <label>Stav<select value={draft.status} onChange={event=>setDraft(previous=>({...previous,status:event.target.value as AttachmentFields['status']}))}>
      {Object.entries(statuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}
     </select></label>
    </div>
    {error&&<p role="alert" className="attachment-map-error">{error}</p>}
    <div className="attachment-map-actions">
     <button type="submit" className="primary" disabled={!editing&&rows.length>=maxAttachmentRows}><Plus size={16} aria-hidden="true"/>{editing?'Uložit změny':'Přidat přílohu'}</button>
     {editing&&<button type="button" className="secondary" onClick={resetForm}>Zrušit úpravu</button>}
    </div>
   </form>

   <section aria-labelledby="attachment-map-items-title" className="attachment-map-panel">
    <div className="attachment-map-list-head">
     <div><h2 id="attachment-map-items-title">Pracovní seznam příloh</h2>
      <p className="attachment-map-subtitle">Vybráno k exportu {chosen.size} z {rows.length} · limit {maxAttachmentRows} položek.</p>
      {needsSource>0&&<p className="attachment-map-subtitle">U {needsSource} položek chybí zdroj, strana nebo verze.</p>}</div>
     <button type="button" className="secondary" disabled={!chosen.size} onClick={download}><ArrowDownToLine size={16} aria-hidden="true"/> Stáhnout vybrané CSV</button>
    </div>
    <p role="status" className="attachment-map-status">{status}</p>
    {lastRemoved&&rows.length<maxAttachmentRows&&<button type="button" className="secondary attachment-map-undo" onClick={undo}>Vrátit poslední odebrání</button>}
    {!rows.length?<p className="attachment-map-subtitle">Zatím žádné přílohy. Přidejte první položku výše.</p>:<ul className="attachment-map-rows">
     {rows.map(row=><li key={row.id} className="attachment-map-row"><article aria-label={row.name}>
      <div className="attachment-map-row-head">
       <div><h3>{row.name}</h3><span className="attachment-map-tag" data-stage={row.stage}>{stages[row.stage]}</span><span className="attachment-map-tag">{statuses[row.status]}</span></div>
       <label className="attachment-map-checkbox"><input type="checkbox" checked={chosen.has(row.id)} aria-label={'Exportovat '+row.name} onChange={event=>toggle(row.id,event.currentTarget.checked)}/> Exportovat</label>
      </div>
      <dl className="attachment-map-row-data">
       <div><dt>Zdroj / soubor</dt><dd>{row.source||'Neuveden'} {row.sourceUrl&&<a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">Otevřít zdroj <ExternalLink size={13} aria-label="Otevře se na nové kartě"/></a>}</dd></div>
       <div><dt>Strana nebo část</dt><dd>{row.locator||'Neuvedeno'}</dd></div>
       <div><dt>Verze</dt><dd>{row.version||'Neuvedena'}</dd></div>
       <div><dt>Odpovědnost</dt><dd>{row.owner||'Nepřiřazeno'}</dd></div>
      </dl>
      <div className="attachment-map-actions">
       <button type="button" className="secondary" aria-label={'Upravit '+row.name} onClick={()=>edit(row)}>Upravit</button>
       <button type="button" className="secondary" aria-label={'Odebrat '+row.name} onClick={()=>remove(row)}>Odebrat</button>
      </div>
     </article></li>)}
    </ul>}
   </section>
  </main>
 </div>;
}
