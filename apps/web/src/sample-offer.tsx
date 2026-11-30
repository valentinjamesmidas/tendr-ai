import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, ClipboardCheck, Download, FileText, Layers, ScrollText, UsersRound, Wallet } from 'lucide-react';
import { singleOfferPriceMinor } from '@tendr/schemas';
import { sampleOffer } from './real-offer-example';
import './sample-offer.css';

const chapters = [
 {id:'cover',label:'Krycí list',icon:FileText},
 {id:'methodology',label:'Metodika a výstupy',icon:Layers},
 {id:'schedule',label:'Harmonogram',icon:CalendarDays},
 {id:'team',label:'Realizační tým',icon:UsersRound},
 {id:'price',label:'Nabídková cena',icon:Wallet},
 {id:'attachments',label:'Přílohy a kontrola',icon:ClipboardCheck},
] as const;
type Chapter = typeof chapters[number]['id'];
const currency = new Intl.NumberFormat('cs-CZ',{style:'currency',currency:'CZK',maximumFractionDigits:2,minimumFractionDigits:0});
const money = (minor:number) => currency.format(minor/100);

export function SampleOffer({ onStart, onDownload, exportView=false }: {
 onStart:()=>void; onDownload:()=>void; exportView?:boolean;
}) {
 const data=sampleOffer;
 const [chapter,setChapter]=useState<Chapter>('cover');
 const key=useId();
 const tabRefs=useRef<Array<HTMLButtonElement|null>>([]);
 const net=data.priceItems.reduce((sum,item)=>sum+item.amountMinor,0);
 const tax=Math.round(net*data.taxPercent/100);

 function handleTabKeys(event:KeyboardEvent<HTMLButtonElement>,index:number) {
  const end=chapters.length-1;
  let next:number;
  switch(event.key){
   case 'ArrowDown': case 'ArrowRight':next=index===end?0:index+1;break;
   case 'ArrowUp': case 'ArrowLeft':next=index===0?end:index-1;break;
   case 'Home':next=0;break;
   case 'End':next=end;break;
   default:return;
  }
  event.preventDefault();
  setChapter(chapters[next].id);
  tabRefs.current[next]?.focus();
 }

 const chapterContent:Record<Chapter,React.ReactNode>={
  cover:<>
   <div className="sample-supplier">
    <div><span>Dodavatel</span><strong>{data.supplier.name}</strong><p>{data.supplier.registration}<br/>{data.supplier.address}</p></div>
    <div><span>Kontaktní osoba</span><strong>{data.supplier.contact}</strong><p>{data.supplier.email}</p></div>
   </div>
   <h4 className="sample-subhead">Závazky dodavatele</h4>
   <ul className="sample-commitments">
    {data.commitments.map(item=><li key={item.title}><span className="sample-checkmark"><Check size={17} aria-hidden="true"/></span><div><strong>{item.title}</strong><p>{item.text}</p></div></li>)}
   </ul>
   <div className="sample-signature"><div><span>Oprávněná osoba</span><strong>{data.signature.name}</strong><p>{data.signature.role} · {data.signature.placeDate}</p></div><ScrollText size={27} aria-hidden="true"/></div>
  </>,
  methodology:<ol className="sample-workstreams">
   {data.workstreams.map((item,index)=><li key={item.title}><span className="sample-phase" aria-hidden="true">{String(index+1).padStart(2,'0')}</span><div><h4>{item.title}</h4><p>{item.description}</p><ul>{item.outputs.map(output=><li key={output}><Check size={15} aria-hidden="true"/>{output}</li>)}</ul></div></li>)}
  </ol>,
  schedule:<div className="sample-table-wrap"><table className="sample-table sample-timeline">
   <thead><tr><th scope="col">Období</th><th scope="col">Fáze</th><th scope="col">Výstup pro zadavatele</th></tr></thead>
   <tbody>{data.schedule.map((item,index)=><tr key={`${item.period}-${index}`}><th scope="row"><span>{item.period}</span></th><td><strong>{item.phase}</strong></td><td>{item.output}</td></tr>)}</tbody>
  </table></div>,
  team:<ul className="sample-team">
   {data.team.map(member=><li key={member.name}><span className="sample-avatar" aria-hidden="true">{member.name.split(/\s+/).slice(0,2).map(part=>part[0]).join('')}</span><h4>{member.name}</h4><p className="sample-role">{member.role}</p><p>{member.experience}</p><p className="sample-responsibility">{member.responsibility}</p></li>)}
  </ul>,
  price:<>
   <div className="sample-table-wrap"><table className="sample-table sample-price-table">
    <thead><tr><th scope="col">Položka</th><th scope="col">Cena bez DPH</th></tr></thead>
    <tbody>{data.priceItems.map(item=><tr key={item.title}><th scope="row"><strong>{item.title}</strong><span>{item.detail}</span></th><td>{money(item.amountMinor)}</td></tr>)}</tbody>
    <tfoot><tr><th scope="row">Mezisoučet bez DPH</th><td>{money(net)}</td></tr><tr><th scope="row">DPH {data.taxPercent} %</th><td>{money(tax)}</td></tr><tr className="sample-price-total"><th scope="row">Celková nabídková cena s DPH</th><td>{money(net+tax)}</td></tr></tfoot>
   </table></div>
   <p className="sample-price-note">Částky představují modelovou cenu realizace zakázky.</p>
  </>,
  attachments:<>
   <div className="sample-attachments">
    {data.attachments.map(item=><details key={item.id} open={exportView}><summary><span className="sample-doc-icon"><FileText size={19} aria-hidden="true"/></span><span><small>{item.id} · {item.status}</small><strong>{item.title}</strong></span><ChevronDown size={19} aria-hidden="true"/></summary><div><p>{item.description}</p><ul>{item.details.map(detail=><li key={detail}>{detail}</li>)}</ul></div></details>)}
   </div>
   <h4 className="sample-subhead">Kontrola požadavků</h4>
   <ul className="sample-commitments">
    {data.checks.map(item=><li key={item.title}><span className="sample-checkmark"><ClipboardCheck size={17} aria-hidden="true"/></span><div><strong>{item.title}</strong><p>{item.detail}</p>{item.source&&<p className="sample-check-source">{item.source}</p>}</div></li>)}
   </ul>
  </>,
 };

 return <article className={`sample-offer${exportView?' sample-offer--export':''}`} aria-label="Ukázkový nabídkový balíček">
  <header className="sample-cover">
   <div className="sample-cover-top"><span><ScrollText size={17} aria-hidden="true"/> Modelová nabídka</span><a href={data.sourceUrl} target="_blank" rel="noreferrer">{data.reference} <ArrowUpRight size={16} aria-hidden="true"/></a></div>
   <div className="sample-cover-main">
    <div><h2>{data.title}</h2><p>{data.summary}</p></div>
    <div className="sample-cover-price"><span>Nabídková cena bez DPH</span><strong>{money(net)}</strong><span>{money(net+tax)} s DPH</span></div>
   </div>
   <dl className="sample-cover-meta"><div><dt>Zadavatel</dt><dd>{data.authority}</dd></div><div><dt>Modelový dodavatel</dt><dd>{data.supplier.name}</dd></div><div><dt>Datum nabídky</dt><dd>{data.issueDate}</dd></div></dl>
  </header>
  <div className="sample-layout">
   {!exportView&&<aside className="sample-sidebar">
    <p id={`${key}-content`}>Obsah nabídky</p>
    <div role="tablist" aria-labelledby={`${key}-content`} aria-orientation="vertical" className="sample-tabs">
     {chapters.map(({id,label,icon:Icon},index)=><button key={id} type="button" ref={element=>{tabRefs.current[index]=element;}} id={`${key}-tab-${id}`} role="tab" aria-selected={chapter===id} aria-controls={`${key}-${id}`} tabIndex={chapter===id?0:-1} onClick={()=>setChapter(id)} onKeyDown={event=>handleTabKeys(event,index)}><Icon size={17} aria-hidden="true"/>{label}<ArrowRight size={15} aria-hidden="true"/></button>)}
    </div>
    <label className="sample-mobile-tabs" htmlFor={`${key}-select`}><span>Obsah nabídky</span><select id={`${key}-select`} value={chapter} onChange={event=>setChapter(event.target.value as Chapter)}>{chapters.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
   </aside>}
   <div className="sample-chapters">
    {chapters.map(({id,label,icon:Icon})=><section key={id} id={`${key}-${id}`} className="sample-chapter" role={exportView?undefined:'tabpanel'} aria-labelledby={exportView?`${key}-heading-${id}`:`${key}-tab-${id}`} tabIndex={exportView?undefined:0} hidden={!exportView&&chapter!==id}>
     <header><Icon size={23} aria-hidden="true"/><h3 id={`${key}-heading-${id}`}>{label}</h3></header>{chapterContent[id]}
    </section>)}
   </div>
  </div>
  <p className="sample-provenance">Ukázka vytvořená ze skutečné zakázky zveřejněné v NEN. Dodavatel, tým a ceny jsou modelové. <a href={data.sourceUrl} target="_blank" rel="noreferrer">Otevřít zdroj v NEN <ArrowUpRight size={13} aria-hidden="true"/></a></p>
  {!exportView&&<footer className="sample-actions">
   <div><strong>Příprava nabídky za {money(singleOfferPriceMinor)}</strong><p>Krycí list, rozpočet, harmonogram a přehled příloh pro vaši zakázku.</p></div>
   <div><button type="button" className="secondary" onClick={onDownload}><Download size={17} aria-hidden="true"/> Stáhnout PDF</button><button type="button" className="primary" onClick={onStart}>Připravit moji nabídku <ArrowRight size={17} aria-hidden="true"/></button></div>
  </footer>}
 </article>;
}
