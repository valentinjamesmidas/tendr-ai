/* global URL */
export const version=1;
export const fields=['subject','origin','document','locator','revision','publicFact','ownerRole'];
export const roles=['bidder','person'];
export const owners=['bid','review','team'];
export const blank=()=>Object.fromEntries(fields.map(field=>[field,'']));
const limit=8192;

export function parseCard(source){
 if(typeof source!=='string'||source.length>limit)throw Error('Karta je příliš dlouhá.');
 let parsed;
 try{parsed=JSON.parse(source);}catch{throw Error('Neplatný JSON.');}
 if(!parsed||Array.isArray(parsed)||typeof parsed!=='object'||parsed.version!==version
  ||Object.keys(parsed).length!==fields.length+1||fields.some(field=>!Object.hasOwn(parsed,field))) {
  throw Error('Tento formát karty nepodporujeme.');
 }
 const card=blank();
 for(const key of fields){
  const value=parsed[key];
  if(typeof value!=='string'||[...value].some(char=>char.charCodeAt(0)<32||char.charCodeAt(0)===127)||value.length>(key==='publicFact'?600:320))throw Error('Zkontrolujte délku a formát údajů.');
  card[key]=value.trim();
 }
 if(card.subject&&!roles.includes(card.subject))throw Error('Vyberte, čí zkušenost se má doložit.');
 if(card.ownerRole&&!owners.includes(card.ownerRole))throw Error('Vyberte odpovědnou roli.');
 if(card.revision){
  const date=new Date(card.revision+'T00:00:00.000Z');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(card.revision)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==card.revision)throw Error('Datum revize musí být platné.');
 }
 if(card.origin){
  let url;
  try{url=new URL(card.origin);}catch{throw Error('Použijte přesný veřejný odkaz HTTPS.');}
  if(url.protocol!=='https:'||url.username||url.password||/(?:token|signature|secret|password|auth|api.?key|session)/i.test(url.search))throw Error('Použijte veřejný odkaz HTTPS bez přihlašovacích údajů nebo přístupového klíče.');
 }
 if([card.document,card.locator,card.publicFact].some(text=>/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(text)))throw Error('Do karty nevkládejte kontaktní e-mail.');
 if(!card.subject&&fields.some(key=>key!=='subject'&&card[key]))throw Error('Nejdřív určete, čí zkušenost má požadavek dokládat.');
 return card;
}

export function serializeCard(card){
 const normalized=parseCard(JSON.stringify({...card,version}));
 return JSON.stringify({version,...normalized},null,2)+'\n';
}
