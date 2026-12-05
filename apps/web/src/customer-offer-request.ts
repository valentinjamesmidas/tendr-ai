export const offersPath='/api/customer-offers';

export async function offerRequest(path:string, options?:RequestInit) {
 const response=await fetch(path,{...options,cache:'no-store'});
 if(response.status===401) throw new Error('Relace skončila. Přihlaste se ke svému účtu a zkuste to znovu.');
 const data:unknown=await response.json();
 if(!response.ok){
  if(data&&typeof data==='object'&&'message' in data&&typeof data.message==='string')throw new Error(data.message);
  throw new Error('Pracovní nabídky teď nejsou dostupné. Zkuste to za chvíli.');
 }
 return data;
}

export const offerDate = new Intl.DateTimeFormat('cs-CZ',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Prague'});
