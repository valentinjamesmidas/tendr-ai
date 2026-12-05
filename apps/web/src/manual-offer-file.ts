const legacyFields={title:200,reference:100,authority:200,body:50_000} as const;
export const manualOfferFieldLimits={...legacyFields,lot:120} as const;
type LegacyDraft=Record<keyof typeof legacyFields,string>;
export type ManualOfferData=LegacyDraft&{lot:string};

// A valid 50k-character field can expand to six bytes per code unit in escaped JSON.
export const maxManualOfferFileBytes=320*1024;
const format='tendr-manual-offer';

type ParseResult={ok:true;data:ManualOfferData}|{ok:false;reason:'too-large'|'invalid'|'unsupported-version'};

function isRecord(value:unknown):value is Record<string,unknown>{
 return typeof value==='object'&&value!==null&&!Array.isArray(value);
}

function hasKeys(value:Record<string,unknown>,keys:readonly string[]){
 return Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
}

export function validManualLot(value:string){
 return value.length<=manualOfferFieldLimits.lot&&!/[\p{Cc}\p{Bidi_Control}\u2028\u2029\uD800-\uDFFF]/u.test(value)
  &&(!value.trim()||!!value.replace(/[\p{Cf}\s]/gu,''));
}

function readDraft(value:unknown,version:1|2):ManualOfferData|null{
 if(!isRecord(value)||!hasKeys(value,Object.keys(version===1?legacyFields:manualOfferFieldLimits)))return null;
 const {title,reference,authority,body}=value;
 const lot=version===1?'':value.lot;
 if(typeof title!=='string'||typeof reference!=='string'||typeof authority!=='string'||typeof body!=='string'
  ||typeof lot!=='string'||!validManualLot(lot)||(version===2&&!lot.trim())
  ||title.length>legacyFields.title||reference.length>legacyFields.reference
  ||authority.length>legacyFields.authority||body.length>legacyFields.body
  ||[title,reference,authority].some(field=>/[\r\n]/u.test(field)))return null;
 return {title,reference,authority,body,lot};
}

export function serializeManualOffer(data:ManualOfferData){
 // Explicit field selection excludes any other state or account metadata. An
 // unscoped draft keeps the legacy v1 envelope and field order byte for byte.
 const {title,reference,authority,body,lot}=data;
 const draft={title,reference,authority,body};
 if(!validManualLot(lot))throw new TypeError('Invalid manual offer lot');
 const version=lot.trim()?2:1;
 const fields=version===2?{...draft,lot}:draft;
 if(!readDraft(fields,version))throw new TypeError('Invalid manual offer fields');
 return JSON.stringify({format,version,draft:fields},null,2)+'\n';
}

export function parseManualOfferFile(bytes:Uint8Array):ParseResult{
 if(bytes.byteLength>maxManualOfferFileBytes)return {ok:false,reason:'too-large'};
 try{
  const value:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(!isRecord(value)||!hasKeys(value,['format','version','draft'])||value.format!==format)
   return {ok:false,reason:'invalid'};
  if(typeof value.version!=='number'||!Number.isInteger(value.version)||value.version<1)
   return {ok:false,reason:'invalid'};
  if(value.version!==1&&value.version!==2)return {ok:false,reason:'unsupported-version'};
  const data=readDraft(value.draft,value.version);
  return data?{ok:true,data}:{ok:false,reason:'invalid'};
 }catch{return {ok:false,reason:'invalid'};}
}

export function manualOfferFilename(extension:'docx'|'json',lot:string){
 const slug=lot.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/[^a-z0-9]+/gu,'-').replace(/^-+|-+$/gu,'').slice(0,40).replace(/-+$/u,'');
 return `rucni-pracovni-nabidka${lot.trim()?`-cast${slug?`-${slug}`:''}`:''}.${extension}`;
}
