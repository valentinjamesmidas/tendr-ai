export const stages={
 verification:'Ověřit',
 submission:'Při podání',
 selection:'Po výběru',
} as const;
export const statuses={
 pending:'Nezačato',
 collecting:'Zajišťuje se',
 review:'Čeká na ověření',
 ready:'Připraveno (ručně)',
} as const;

export interface AttachmentFields {
 name:string;
 stage:keyof typeof stages;
 source:string;
 sourceUrl:string;
 locator:string;
 version:string;
 owner:string;
 status:keyof typeof statuses;
}
export interface AttachmentRow extends AttachmentFields {id:string}
export const maxAttachmentRows=60;
export const attachmentLimits={name:180,source:240,sourceUrl:1000,locator:100,version:100,owner:100} as const;
export const emptyAttachment:AttachmentFields={
 name:'',stage:'verification',source:'',sourceUrl:'',locator:'',version:'',owner:'',status:'pending',
};

export function safeAttachmentSource(input:string):string|null {
 const value=input.trim();
 if(!/^https:\/\//iu.test(value)||/\s/u.test(value)||value.length>attachmentLimits.sourceUrl)return null;
 try{
  const url=new URL(value);
  return url.protocol==='https:'&&url.hostname&&!url.username&&!url.password ? url.href : null;
 }catch{return null;}
}

export function prepareAttachment(fields:AttachmentFields):AttachmentFields|null {
 const text={...fields};
 for(const key of Object.keys(attachmentLimits) as Array<keyof typeof attachmentLimits>){
  text[key]=text[key].trim();
  if(text[key].length>attachmentLimits[key])return null;
 }
 if(!text.name||!Object.hasOwn(stages,text.stage)||!Object.hasOwn(statuses,text.status))return null;
 const url=text.sourceUrl?safeAttachmentSource(text.sourceUrl):'';
 if(url===null)return null;
 return {...text,sourceUrl:url};
}

const header=['Příloha','Kdy','Zdroj','Odkaz na zdroj','Strana / část','Verze','Odpovědná osoba nebo role','Stav'];
function csvCell(value:string){
 // Keep fields single-line and prevent spreadsheet evaluation even after leading whitespace.
 const plain=Array.from(value,character=>{
  const code=character.codePointAt(0)??0;
  return code<32||(code>=127&&code<=159)?' ':character;
 }).join('').trim();
 const safe=/^[\p{White_Space}\p{Cf}]*[=+\-@＝＋－＠]/u.test(plain)?"'"+plain:plain;
 return '"'+safe.replaceAll('"','""')+'"';
}

export function attachmentMapCsv(rows:readonly AttachmentRow[],selected:ReadonlySet<string>){
 const data=rows.filter(row=>selected.has(row.id)).map(row=>[
  row.name,stages[row.stage],row.source,row.sourceUrl,row.locator,row.version,row.owner,statuses[row.status],
 ]);
 return '\uFEFF'+[header,...data].map(line=>line.map(csvCell).join(';')).join('\r\n')+'\r\n';
}

export const historicalAttachmentSource='https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00008919';
const historicalPdf='https://nen.nipez.cz/file?id=4226343417';
const historicalBase={source:'Původní zadávací dokumentace T-DOC',sourceUrl:historicalPdf,version:'Původní dokument, 31. 3. 2026',status:'review'} as const;
export const historicalAttachments:readonly AttachmentFields[]=[
 {...historicalBase,name:'Krycí list (příloha č. 1)',stage:'submission',locator:'Kap. 12, str. 6–7',owner:'Kompletace nabídky'},
 {...historicalBase,name:'Cenová tabulka (příloha č. 4)',stage:'submission',locator:'Kap. 12, str. 7',owner:'Rozpočet'},
 {...historicalBase,name:'Pojištění – kopie pojistky nebo certifikát',stage:'selection',locator:'Kap. 6, str. 3',owner:'Smlouvy'},
];
