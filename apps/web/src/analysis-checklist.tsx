import { useId, useState } from 'react';
import { Check, ChevronDown, ClipboardList, Download, FileText, ShieldAlert, TriangleAlert } from 'lucide-react';
import type { NenAnalysis, NenFinding } from '@tendr/schemas';
import './analysis-checklist.css';

interface ChecklistItem {
 id:string;
 title:string;
 action?:string;
 evidence?:NenFinding['evidence'];
 sourceUrl?:string;
}

const sorting = {critical:0,high:1,medium:2,low:3};
const profileDateFormat = new Intl.DateTimeFormat('cs-CZ',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'});
const groups = [
 {id:'critical',title:'Kritické požadavky',icon:ShieldAlert},
 {id:'requirements',title:'Další požadavky',icon:ClipboardList},
 {id:'review',title:'Ruční ověření podkladů',icon:TriangleAlert},
] as const;

const filters = [
 {id:'all',label:'Všechny'},
 {id:'remaining',label:'Zbývá'},
 {id:'done',label:'Hotové'},
] as const;

function checklistItems(report:NenAnalysis) {
 const result:Record<typeof groups[number]['id'],ChecklistItem[]> = {critical:[],requirements:[],review:[]};
 if(report.profile?.deadline&&!report.findings.some(finding=>finding.category==='submission')){
  const deadline=profileDateFormat.format(new Date(`${report.profile.deadline}Z`));
  result.critical.push({id:'profile-deadline',title:`Ověřit lhůtu podání ${deadline}`,
   action:'Porovnejte lhůtu v NEN s aktuální dokumentací a ověřte způsob podání.',
   sourceUrl:`https://nen.nipez.cz/verejne-zakazky/detail-zakazky/${report.reference.replaceAll('/','-')}`});
 }
 [...report.findings].sort((a,b)=>sorting[a.severity]-sorting[b.severity]).forEach((finding,index)=>{
  const group = finding.severity==='critical'?'critical':'requirements';
  result[group].push({id:`finding-${index}`,title:finding.title,action:finding.action,evidence:finding.evidence});
 });
 report.files.forEach((file,index)=>{
  if(file.status!=='read')result.review.push({id:`file-${index}`,title:`Dočíst soubor ${file.name}`,action:file.notes.join(' ')||'Ověřte obsah přílohy v detailu zakázky.'});
 });
 report.gaps.forEach((gap,index)=>{
  result.review.push({id:`gap-${index}`,title:gap});
 });
 return result;
}

function markdownText(text:string) {
 return text.replace(/\s+/g,' ').replace(/([\\`*_[\]<>])/g,'\\$1');
}

function exportChecklist(report:NenAnalysis, items:ReturnType<typeof checklistItems>, completed:Set<string>, sources:Map<string,string>) {
 const lines = [`# Checklist před podáním – ${markdownText(report.title)}`,report.reference,'',
  'Stav odpovídá vašemu označení v prohlížeči. Splnění podmínek ověřte podle zadávací dokumentace.'];
 for(const group of groups){
  if(!items[group.id].length)continue;
  lines.push('',`## ${group.title}`,'');
  for(const item of items[group.id]){
   lines.push(`- [${completed.has(item.id)?'x':' '}] ${markdownText(item.title)}`);
   if(item.action)lines.push(`  ${markdownText(item.action)}`);
   if(item.sourceUrl)lines.push(`  - [Detail v NEN](${item.sourceUrl})`);
   for(const evidence of item.evidence??[]){
    const source = sources.get(evidence.documentId);
    if(source)lines.push(`  - ${markdownText(source)} · ${markdownText(evidence.locator)}`);
   }
  }
 }
 const url = URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/markdown;charset=utf-8'}));
 const link = document.createElement('a');
 link.href = url;
 link.download = `checklist-${report.reference.replaceAll('/','-')}.md`;
 link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function AnalysisChecklist({report,active=true}:{report:NenAnalysis;active?:boolean}) {
 const id = useId();
 const [completed,setCompleted] = useState<Set<string>>(()=>new Set());
 const [filter,setFilter] = useState<typeof filters[number]['id']>('all');
 if(!active)return null;

 const items = checklistItems(report);
 const allItems = Object.values(items).flat();
 const total = allItems.length;
 const done = allItems.filter(item=>completed.has(item.id)).length;
 const counts = {all:total,remaining:total-done,done};
 const sources = new Map(report.bibliography.map(source=>[source.id,source.name]));

 function update(itemId:string,checked:boolean) {
  setCompleted(previous=>{
   const next = new Set(previous);
   if(checked)next.add(itemId);
   else next.delete(itemId);
   return next;
  });
 }

 return <section className="analysis-checklist" aria-labelledby={`${id}-title`}>
  <div className="analysis-checklist-overview">
   <div className="analysis-checklist-intro">
    <span className="analysis-checklist-emblem"><ClipboardList size={25}/></span>
    <div>
     <h3 id={`${id}-title`}>Checklist před podáním</h3>
     <p>Označte vyřízené body. Přehled si můžete stáhnout.</p>
    </div>
   </div>
   {total>0&&<div className="analysis-checklist-progress">
    <div><strong role="status">{done} z {total} hotovo</strong><span>{Math.round(done/total*100)} %</span></div>
    <progress aria-label="Postup checklistu" max={total} value={done}/>
   </div>}
  </div>
  {total>0?<>
   <div className="analysis-checklist-toolbar">
    <div className="analysis-checklist-filters" role="group" aria-label="Stav úkolů">
     {filters.map(option=><button key={option.id} type="button" aria-pressed={filter===option.id} onClick={()=>setFilter(option.id)}>
      {option.label} <span>{counts[option.id]}</span>
     </button>)}
    </div>
    <button type="button" className="secondary" onClick={()=>exportChecklist(report,items,completed,sources)}><Download size={16}/> Stáhnout checklist</button>
   </div>
   {counts[filter]>0?groups.map(group=>{
    const groupItems = items[group.id];
    const visible = filter==='all'?groupItems:groupItems.filter(item=>completed.has(item.id)===(filter==='done'));
    if(!visible.length)return null;
    const Icon = group.icon;
    return <section key={group.id} className={`analysis-checklist-group analysis-checklist-group--${group.id}`} aria-labelledby={`${id}-${group.id}`}>
     <div className="analysis-checklist-group-title">
      <Icon size={19}/><h4 id={`${id}-${group.id}`}>{group.title}</h4><span>{visible.length}</span>
     </div>
     <ul>{visible.map(item=><li key={item.id} data-complete={completed.has(item.id)}>
      <label className="analysis-checklist-task">
       <span className="analysis-checklist-toggle"><input type="checkbox" checked={completed.has(item.id)} onChange={event=>update(item.id,event.target.checked)}/><Check size={15} aria-hidden="true"/></span>
       <span><strong>{item.title}</strong>{item.action&&<span>{item.action}</span>}</span>
      </label>
      {item.sourceUrl&&<a className="analysis-checklist-profile-link" href={item.sourceUrl} target="_blank" rel="noreferrer">Detail v NEN</a>}
      {item.evidence&&<details className="analysis-checklist-evidence">
       <summary><FileText size={15}/> Dokumentace <ChevronDown size={15}/></summary>
       {item.evidence.map((evidence,index)=><div key={index}>
        <p>{sources.get(evidence.documentId)??evidence.documentId} · {evidence.locator}</p>
        <blockquote>{evidence.quote}</blockquote>
       </div>)}
      </details>}
     </li>)}</ul>
    </section>;
   }):<p className="analysis-checklist-empty">{filter==='done'?'Zatím jste žádný bod neoznačili jako hotový.':'Všechny body checklistu jsou hotové.'}</p>}
  </>:<p className="analysis-checklist-empty">V analýze nejsou žádné body k převodu do checklistu.</p>}
 </section>;
}
