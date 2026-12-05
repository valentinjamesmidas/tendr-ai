import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { toolsPath } from './tools-route';
import { ArrowLeft, ArrowRight, Download, GitCompareArrows, RotateCcw, ShieldCheck } from 'lucide-react';
import { buildTenderChangeNote, compareTenderLines, comparisonIssue, countComparisonLines, maxComparisonCharacters, maxComparisonLines, type LineComparison } from './tender-change-diff';
import './tender-changes.css';

const number=new Intl.NumberFormat('cs-CZ');
const labels={
 added:{name:'Přidáno',sign:'+'},
 removed:{name:'Odebráno',sign:'−'},
 unchanged:{name:'Beze změny',sign:'='},
};
const sample={
 original:'1. Doklady\nPřiložte dvě reference.\nPodání probíhá elektronicky.\nPovinná je podepsaná příloha.',
 revised:'1. Doklady\nPřiložte tři reference.\nPodání probíhá elektronicky.\nPřiložte také harmonogram.\nPovinná je podepsaná příloha.',
};
const issueText={
 characters:`Text může mít nejvýše ${number.format(maxComparisonCharacters)} znaků. Vložte kratší úsek; obsah nebyl zkrácen.`,
 lines:`Text může mít nejvýše ${maxComparisonLines} řádků. Vložte kratší úsek; obsah nebyl zkrácen.`,
};
type InputIssue=keyof typeof issueText|null;

function PassageInput({name,label,placeholder,text,issue,onText,onIssue}:{
 name:'original'|'revised';label:string;placeholder:string;text:string;issue:InputIssue;
 onText:(value:string)=>void;onIssue:(value:InputIssue)=>void;
}) {
 const id='compare-'+name;
 function paste(event:ClipboardEvent<HTMLTextAreaElement>){
  const incoming=event.clipboardData.getData('text');
  const current=event.currentTarget;
  const limit=incoming.length>maxComparisonCharacters ? 'characters' : comparisonIssue(
   text.slice(0,current.selectionStart)+incoming+text.slice(current.selectionEnd)
  );
  if(limit){event.preventDefault();onIssue(limit);}
 }
 return <div className="changed-passage">
  <label htmlFor={id}>{label}</label>
  <textarea id={id} rows={8} spellCheck={false} autoComplete="off" autoCorrect="off" placeholder={placeholder} value={text}
   aria-invalid={!!issue} aria-describedby={id+'-count'+(issue?' '+id+'-error':'')}
   onPaste={paste} onChange={event=>{
    const value=event.currentTarget.value;const limit=comparisonIssue(value);
    if(limit)onIssue(limit);
    else {onText(value);onIssue(null);}
   }}/>
  <div className="changed-passage-limit" id={id+'-count'}>
   {number.format(text.length)} / {number.format(maxComparisonCharacters)} znaků · {countComparisonLines(text)} / {maxComparisonLines} řádků
  </div>
  {issue&&<p id={id+'-error'} role="alert" className="changed-passage-error">{issueText[issue]}</p>}
 </div>;
}

export default function TenderChangesPage() {
 const [original,setOriginal]=useState('');
 const [revised,setRevised]=useState('');
 const [originalIssue,setOriginalIssue]=useState<InputIssue>(null);
 const [revisedIssue,setRevisedIssue]=useState<InputIssue>(null);
 const [result,setResult]=useState<LineComparison|null>(null);
 const [showAll,setShowAll]=useState(false);
 const [exportFailed,setExportFailed]=useState(false);
 const hasText=original.length>0||revised.length>0;
 const resultHeading=useRef<HTMLHeadingElement>(null);

 useEffect(()=>{
  const previous=document.title;
  document.title='Porovnání změn v zadání | tendr.ai';
  return()=>{document.title=previous;};
 },[]);
 useEffect(()=>{if(result)resultHeading.current?.focus();},[result]);

 function fill(pair:{original:string;revised:string}){
  setOriginal(pair.original);setRevised(pair.revised);
  setOriginalIssue(null);setRevisedIssue(null);setResult(null);setShowAll(false);
 }
 function compare(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(hasText&&!originalIssue&&!revisedIssue){setResult(compareTenderLines(original,revised));setShowAll(false);setExportFailed(false);}
 }
 function exportChanges(){
  if(!result||originalIssue||revisedIssue)return;
  setExportFailed(false);
  try {
   const blob=new Blob([buildTenderChangeNote(result)],{type:'text/plain;charset=utf-8'});
   const url=URL.createObjectURL(blob);
   const link=document.createElement('a');
   link.href=url;
   link.download='pracovni-prehled-zmen.txt';
   document.body.append(link);
   try{link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);}
  } catch {setExportFailed(true);}
 }
 const visible=result?.lines.filter(line=>showAll||line.kind!=='unchanged')??[];
 return <div className="change-tool">
  <nav className="change-tool-top" aria-label="Navigace porovnání"><div className="change-tool-width">
   <Link to="/" className="change-tool-home"><ArrowLeft size={17} aria-hidden="true"/> Zpět na tendr.ai</Link> <Link className="change-tool-home" to={toolsPath}>Všechny nástroje</Link>
  </div></nav>
  <main className="change-tool-width change-tool-main" id="obsah" tabIndex={-1}>
   <div className="change-tool-hero">
    <span className="change-tool-icon"><GitCompareArrows size={25} aria-hidden="true"/></span>
    <div><p className="change-tool-kicker">PRACOVNÍ POMŮCKA</p><h1>Porovnání změn</h1>
     <p>Vložte dvě verze stejné části zadání. Uvidíte, které řádky přibyly, které byly odstraněny a které zůstaly stejné.</p></div>
   </div>
   <form onSubmit={compare} className="change-tool-form" aria-label="Dvě verze textu">
    <div className="change-tool-editors">
     <PassageInput name="original" label="Původní znění" placeholder="Vložte původní text…" text={original} issue={originalIssue}
      onText={value=>{setOriginal(value);setResult(null);}} onIssue={value=>{setOriginalIssue(value);if(value)setResult(null);}}/>
     <PassageInput name="revised" label="Nové znění" placeholder="Vložte nový text…" text={revised} issue={revisedIssue}
      onText={value=>{setRevised(value);setResult(null);}} onIssue={value=>{setRevisedIssue(value);if(value)setResult(null);}}/>
    </div>
    <div className="change-tool-actions">
     <button type="submit" className="primary" disabled={!hasText||!!originalIssue||!!revisedIssue}>Porovnat texty <ArrowRight size={17} aria-hidden="true"/></button>
     {!hasText&&!originalIssue&&!revisedIssue&&<button type="button" className="secondary" onClick={()=>fill(sample)}>Vyzkoušet ukázku</button>}
     {(hasText||originalIssue||revisedIssue)&&<button type="button" className="secondary" onClick={()=>fill({original:'',revised:''})}><RotateCcw size={15} aria-hidden="true"/> Vyčistit texty</button>}
    </div>
    <p className="change-tool-result-note">Pokud jednu verzi necháte prázdnou, všechny řádky druhé verze se označí jako přidané nebo odebrané.</p>
    <p className="change-tool-local"><ShieldCheck size={17} aria-hidden="true"/> Tendr vložený text nikam neodesílá ani neukládá. Přehled si můžete stáhnout do svého zařízení.</p>
   </form>
   {result&&<section className="change-tool-results" aria-labelledby="change-tool-results-title">
    <div className="change-tool-result-heading">
     <div><h2 id="change-tool-results-title" ref={resultHeading} tabIndex={-1}>Výsledek porovnání</h2><p role="status">{result.added+result.removed===0?'Žádné změněné řádky.':`Přidáno ${result.added}, odebráno ${result.removed}, beze změny ${result.unchanged}.`}</p></div>
     <label className="change-tool-show"><input type="checkbox" checked={showAll} onChange={event=>setShowAll(event.currentTarget.checked)}/> Zobrazit i nezměněné</label>
    </div>
    <dl className="change-tool-counts" aria-label="Počet řádků podle změny">
     {(['added','removed','unchanged'] as const).map(kind=><div key={kind} className={'change-tool-count '+kind}>
      <dt>{labels[kind].name}</dt><dd>{result[kind]}</dd>
     </div>)}
    </dl>
    {visible.length>0&&<div className="change-tool-table-wrap" role="region" aria-label="Přehled řádků" tabIndex={0}><table className="change-tool-table" aria-label="Porovnání řádků">
     <thead><tr><th scope="col" aria-label="Řádek v původním znění">Pův.</th><th scope="col" aria-label="Řádek v novém znění">Nový</th><th scope="col">Změna</th><th scope="col">Text řádku</th></tr></thead>
     <tbody>{visible.map((line,index)=><tr key={index} data-kind={line.kind}>
      <td>{line.originalLine??'–'}</td><td>{line.revisedLine??'–'}</td>
      <td><span className="change-tool-kind"><span aria-hidden="true">{labels[line.kind].sign}</span>{labels[line.kind].name}</span></td>
      <td className="change-tool-line">{line.text||<span className="change-tool-empty">(prázdný řádek)</span>}</td>
     </tr>)}</tbody>
    </table></div>}
    <p className="change-tool-result-note">Nahrazený řádek se počítá jako odebraný a přidaný. Změny mezer uvnitř řádku se počítají také.</p>
    <div className="change-tool-actions">
     <button type="button" className="secondary" aria-describedby="change-note-help" onClick={exportChanges}>
      <Download size={17} aria-hidden="true"/> Stáhnout přehled změn (.txt)
     </button>
    </div>
    <p id="change-note-help" className="change-tool-result-note">Soubor obsahuje text změněných řádků a místo pro interní kontrolu. Před sdílením zkontrolujte jeho obsah.</p>
    {exportFailed&&<p role="alert" className="changed-passage-error">Přehled se nepodařilo stáhnout. Můžete to zkusit znovu nebo použít výsledky na stránce.</p>}
   </section>}
   <aside className="change-tool-warning"><strong>Pomůcka, ne kontrola zakázky.</strong> Porovnává jen vložený prostý text po řádcích, ne význam, formátování nebo přílohy. Závazné znění a dopad změn ověřte v aktuální dokumentaci zadavatele.</aside>
  </main>
 </div>;
}
