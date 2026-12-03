export const manualOfferFieldLimits={title:200,reference:100,authority:200,body:50_000} as const;
export type ManualOfferData=Record<keyof typeof manualOfferFieldLimits,string>;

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

function readDraft(value:unknown):ManualOfferData|null{
 if(!isRecord(value)||!hasKeys(value,Object.keys(manualOfferFieldLimits)))return null;
 const {title,reference,authority,body}=value;
 if(typeof title!=='string'||typeof reference!=='string'||typeof authority!=='string'||typeof body!=='string'
  ||title.length>manualOfferFieldLimits.title||reference.length>manualOfferFieldLimits.reference
  ||authority.length>manualOfferFieldLimits.authority||body.length>manualOfferFieldLimits.body
  ||[title,reference,authority].some(field=>/[\r\n]/u.test(field)))return null;
 return {title,reference,authority,body};
}

export function serializeManualOffer(data:ManualOfferData){
 // Explicit field selection excludes any other state or account metadata.
 const {title,reference,authority,body}=data;
 const draft=readDraft({title,reference,authority,body});
 if(!draft)throw new TypeError('Invalid manual offer fields');
 return JSON.stringify({format,version:1,draft},null,2)+'\n';
}

export function parseManualOfferFile(bytes:Uint8Array):ParseResult{
 if(bytes.byteLength>maxManualOfferFileBytes)return {ok:false,reason:'too-large'};
 try{
  const value:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(!isRecord(value)||!hasKeys(value,['format','version','draft'])||value.format!==format)
   return {ok:false,reason:'invalid'};
  if(typeof value.version!=='number'||!Number.isInteger(value.version)||value.version<1)
   return {ok:false,reason:'invalid'};
  if(value.version!==1)return {ok:false,reason:'unsupported-version'};
  const data=readDraft(value.draft);
  return data?{ok:true,data}:{ok:false,reason:'invalid'};
 }catch{return {ok:false,reason:'invalid'};}
}
