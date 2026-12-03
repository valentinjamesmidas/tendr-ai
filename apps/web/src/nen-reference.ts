import { referenceSchema } from '@tendr/schemas';

export function parseNenInput(value:string) {
 const text=value.trim();
 const direct=referenceSchema.safeParse(text.toUpperCase().replaceAll('-','/'));
 if(direct.success)return direct;
 try {
  const url = new URL(text);
  if(url.origin==='https://nen.nipez.cz') {
   const match = /^\/verejne-zakazky\/detail-zakazky\/([A-Z0-9-]+)\/?$/i.exec(url.pathname);
   if(match)return referenceSchema.safeParse(match[1].toUpperCase().replaceAll('-','/'));
  }
 } catch { /* An incomplete URL should use the existing field validation message. */ }
 return direct;
}
