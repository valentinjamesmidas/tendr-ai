import { BlobWriter, TextReader, ZipWriter } from '@zip.js/zip.js';

export const docxMimeType='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const w='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const packageRel='http://schemas.openxmlformats.org/package/2006/relationships';
const officeRel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const maxDraftLength=1_000_000;
const defaultTitle='Pracovní nabídka';
const workspaceNotice='Pracovní dokument. Před podáním ověřte aktuální zadávací podklady a doplňte požadované formuláře.';

const contentTypes=`${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
 <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
 <Default Extension="xml" ContentType="application/xml"/>
 <Override PartName="/word/document.xml" ContentType="${docxMimeType.replace(/\.document$/u,'.document.main+xml')}"/>
 <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
 <Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>
 <Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
</Types>`;
const rootRelationships=`${xml}<Relationships xmlns="${packageRel}">
 <Relationship Id="rId1" Type="${officeRel}/officeDocument" Target="word/document.xml"/>
</Relationships>`;
const documentRelationships=`${xml}<Relationships xmlns="${packageRel}">
 <Relationship Id="rId1" Type="${officeRel}/styles" Target="styles.xml"/>
 <Relationship Id="rId2" Type="${officeRel}/numbering" Target="numbering.xml"/>
 <Relationship Id="rId3" Type="${officeRel}/footer" Target="footer1.xml"/>
</Relationships>`;

const footer=`${xml}<w:ftr xmlns:w="${w}"><w:p>
 <w:pPr><w:pStyle w:val="Footer"/></w:pPr>
 <w:r><w:t xml:space="preserve">Strana </w:t></w:r>
 <w:r><w:fldChar w:fldCharType="begin"/></w:r>
 <w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>
 <w:r><w:fldChar w:fldCharType="separate"/></w:r>
 <w:r><w:t>1</w:t></w:r>
 <w:r><w:fldChar w:fldCharType="end"/></w:r>
</w:p></w:ftr>`;

const headingStyles=[18,15,13,12].map((size,index)=>{
 const name=index===0?'Title':`Heading${index}`;
 return `<w:style w:type="paragraph" w:styleId="${name}">
  <w:name w:val="${index===0?'Title':`heading ${index}`}"/>
  <w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
  <w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="${index===0?'0':'240'}" w:after="120"/>${index>0?`<w:outlineLvl w:val="${index-1}"/>`:''}</w:pPr>
  <w:rPr><w:b/><w:sz w:val="${size*2}"/><w:szCs w:val="${size*2}"/></w:rPr>
 </w:style>`;
}).join('');
const styles=`${xml}<w:styles xmlns:w="${w}">
 <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/>
  <w:pPr><w:widowControl/><w:spacing w:after="120" w:line="264" w:lineRule="auto"/></w:pPr>
  <w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="cs-CZ"/></w:rPr>
 </w:style>
 ${headingStyles}
 <w:style w:type="paragraph" w:styleId="SourceQuote"><w:name w:val="Citace z podkladu"/><w:basedOn w:val="Normal"/>
  <w:pPr><w:ind w:left="720"/></w:pPr><w:rPr><w:i/></w:rPr>
 </w:style>
 <w:style w:type="paragraph" w:styleId="WorkspaceNotice"><w:name w:val="Poznámka k pracovnímu návrhu"/><w:basedOn w:val="Normal"/>
  <w:pPr><w:spacing w:after="240"/></w:pPr><w:rPr><w:i/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr>
 </w:style>
 <w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/>
  <w:pPr><w:spacing w:after="0"/><w:jc w:val="center"/></w:pPr>
  <w:rPr><w:color w:val="475569"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr>
 </w:style>
</w:styles>`;

type DraftParagraph={text:string;style?:string;literal?:boolean;pageBreak?:boolean;list?:{id:number;level:number}};
type OrderedList={id:number;start:number};

function xmlText(value:string) {
 // XML 1.0 permits the listed controls and scalar ranges; discard lone UTF-16 surrogates.
 const filtered=Array.from(value,character=>{
  const code=character.codePointAt(0)??0;
  return code===0x09||code===0x0A||code===0x0D||(code>=0x20&&code<=0xD7FF)
   ||(code>=0xE000&&code<=0xFFFD)||(code>=0x10000&&code<=0x10FFFF) ? character : '';
 }).join('');
 return filtered.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
}

function textRuns(text:string) {
 return text.split(/(\*\*[^*\n]+\*\*)/u).filter(Boolean).map(part=>{
  const bold=/^\*\*[^*\n]+\*\*$/u.test(part);
  const value=bold?part.slice(2,-2):part;
  const content=value.split('\t').map(chunk=>`<w:t xml:space="preserve">${xmlText(chunk)}</w:t>`).join('<w:tab/>');
  return `<w:r>${bold?'<w:rPr><w:b/></w:rPr>':''}${content}</w:r>`;
 }).join('');
}

function paragraph({text,style,literal,pageBreak,list}:DraftParagraph) {
 const properties=(style?`<w:pStyle w:val="${style}"/>`:'')+
  (pageBreak?'<w:pageBreakBefore/>':'')+
  (list?`<w:numPr><w:ilvl w:val="${list.level}"/><w:numId w:val="${list.id}"/></w:numPr>`:'');
 return `<w:p>${properties?`<w:pPr>${properties}</w:pPr>`:''}${literal?`<w:r><w:t xml:space="preserve">${xmlText(text)}</w:t></w:r>`:textRuns(text)}</w:p>`;
}

function parseDraft(text:string) {
 const paragraphs:DraftParagraph[]=[];
 const orderedLists:OrderedList[]=[];
 let expectedNumber:number|null=null;
 let numberedId=0;
 for(const line of text.replace(/\r\n?/gu,'\n').split('\n')) {
  if(!line.trim())continue; // Paragraph styles provide space instead of repeated empty lines.
  const heading=/^\s*(#{1,6})\s+(.+)$/u.exec(line);
  if(!paragraphs.length){
   // Promote only a proper first ATX H1; all other source lines still pass through the body parser.
   if(heading&&heading[1]==='#'&&/^ {0,3}#[ \t]/u.test(line)&&heading[2].trim()&&!/^#+$/u.test(heading[2].trim())){
    paragraphs.push({text:heading[2],style:'Title'},{text:workspaceNotice,style:'WorkspaceNotice'});
    continue;
   }
   paragraphs.push({text:defaultTitle,style:'Title'},{text:workspaceNotice,style:'WorkspaceNotice'});
  }
  if(heading){
   paragraphs.push({text:heading[2],style:`Heading${Math.min(3,Math.max(1,heading[1].length-1))}`});
   expectedNumber=null;
   continue;
  }
  const number=/^(\d{1,8})[.)][ \t]+(.+)$/u.exec(line);
  if(number){
   const value=Number(number[1]);
   if(expectedNumber!==value){
    numberedId=orderedLists.length+2;
    orderedLists.push({id:numberedId,start:value});
   }
   paragraphs.push({text:number[2],list:{id:numberedId,level:0}});
   expectedNumber=value+1;
   continue;
  }
  const bullet=/^([ \t]*)[-+*][ \t]+(.+)$/u.exec(line);
  if(bullet){paragraphs.push({text:bullet[2],list:{id:1,level:bullet[1].length?1:0}});continue;}
  const quote=/^[ \t]*>[ \t]?(.*)$/u.exec(line);
  if(quote){paragraphs.push({text:quote[1],style:'SourceQuote'});continue;}
  expectedNumber=null;
  paragraphs.push({text:line});
 }
 return {paragraphs,orderedLists};
}

function listLevel(level:number,format:'bullet'|'decimal',indent:number) {
 const marker=format==='decimal'?'%1.':'•';
 return `<w:lvl w:ilvl="${level}"><w:start w:val="1"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${marker}"/><w:lvlJc w:val="left"/>
 <w:pPr><w:tabs><w:tab w:val="num" w:pos="${indent}"/></w:tabs><w:ind w:left="${indent}" w:hanging="270"/></w:pPr></w:lvl>`;
}
function numbering(lists:OrderedList[]) {
 return `${xml}<w:numbering xmlns:w="${w}">
 <w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="multilevel"/>${listLevel(0,'bullet',360)}${listLevel(1,'bullet',720)}</w:abstractNum>
 <w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/>${listLevel(0,'decimal',450)}</w:abstractNum>
 <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
 ${lists.map(({id,start})=>`<w:num w:numId="${id}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="${start}"/></w:lvlOverride></w:num>`).join('')}
 </w:numbering>`;
}

export async function makeOfferDocx(draft:string,sourceAppendix?:readonly string[],manualLot?:string) {
 if(!draft.trim())throw new Error('Empty working draft');
 if(draft.length>maxDraftLength)throw new Error('Working draft exceeds size limit');
 const {paragraphs,orderedLists}=parseDraft(draft);
 if(manualLot)paragraphs.splice(2,0,{text:`Část zakázky: ${manualLot}`,literal:true});
 if(sourceAppendix?.length) {
  paragraphs.push({text:'Interní kontrola zadávacích podkladů',style:'Heading1',pageBreak:true});
  for(const text of sourceAppendix)paragraphs.push({text,literal:true});
 }
 const document=`${xml}<w:document xmlns:w="${w}" xmlns:r="${officeRel}"><w:body>${paragraphs.map(paragraph).join('')}
 <w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>
 </w:body></w:document>`;
 // ZIP requires a DOS date per part. Use its fixed minimum instead of the user’s export time.
 const zip=new ZipWriter(new BlobWriter(docxMimeType),{useWebWorkers:false,lastModDate:new Date(1980,0,1),extendedTimestamp:false});
 await zip.add('[Content_Types].xml',new TextReader(contentTypes));
 await zip.add('_rels/.rels',new TextReader(rootRelationships));
 await zip.add('word/document.xml',new TextReader(document));
 await zip.add('word/footer1.xml',new TextReader(footer));
 await zip.add('word/_rels/document.xml.rels',new TextReader(documentRelationships));
 await zip.add('word/styles.xml',new TextReader(styles));
 await zip.add('word/numbering.xml',new TextReader(numbering(orderedLists)));
 return zip.close();
}

export function offerDocxFilename(reference:string,withSources=false) {
 const safe=reference.toUpperCase().replace(/[^A-Z0-9]+/gu,'-').replace(/^-|-$/gu,'');
 return `pracovni-nabidka-${safe||'NEN'}${withSources?'-interni-kontrola':''}.docx`;
}
