/* global document, URL, Blob, setTimeout */
import {blank,fields,parseCard,serializeCard} from './model.mjs';

const form=document.querySelector('#card');
const confirmPublic=document.querySelector('#public-only');
const status=document.querySelector('#card-status');
const hint=document.querySelector('#role-hint');
const importBox=document.querySelector('#import-json');
const fromForm=()=>Object.fromEntries(fields.map(field=>[field,form.elements.namedItem(field).value]));
const write=card=>{for(const key of fields)form.elements.namedItem(key).value=card[key];confirmPublic.checked=false;};
const refresh=()=>{
 const role=form.elements.namedItem('subject').value;
 hint.textContent=role==='person'?'Tento řádek popisuje požadavek na osobu. Nedoplňujte jméno, CV ani firemní doklad místo zkušenosti osoby.'
  :role==='bidder'?'Tento řádek popisuje požadavek na dodavatele. Nevypovídá o práci člena týmu.'
   :'Začněte výběrem role. Firemní doklad není doklad práce konkrétní osoby.';
};

form.elements.namedItem('subject').addEventListener('change',()=>{
 const field=form.elements.namedItem('subject');
 const data=fromForm();
 if(fields.some(key=>key!=='subject'&&data[key])){
  write({...blank(),subject:field.value});
  status.textContent='Role byla změněna. Pole se vyprázdnila, aby se důkaz nepřenesl na jiného nositele.';
 }
 refresh();
});
form.addEventListener('input',event=>{if(event.target!==confirmPublic)confirmPublic.checked=false;});
form.addEventListener('submit',event=>event.preventDefault());
document.querySelector('#export-card').addEventListener('click',()=>{
 try{
  const card=fromForm();
  const data=serializeCard(card);
  if(!card.subject||!card.origin||!card.document||!card.locator||!card.publicFact)throw Error('Doplňte roli, veřejný odkaz, dokument, přesné místo a veřejný požadavek.');
  if(!confirmPublic.checked)throw Error('Před stažením potvrďte, že jde jen o veřejné údaje.');
  const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;link.download='tendr-karta-reference.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  status.textContent='Karta byla připravena ke stažení. Stav kvalifikace se neposuzuje.';
 }catch(error){status.textContent=error.message;}
});
document.querySelector('#clear-card').addEventListener('click',()=>{write(blank());importBox.value='';refresh();status.textContent='Karta je prázdná.';});
document.querySelector('#import-card').addEventListener('click',()=>{
 try{
  if(fields.some(field=>fromForm()[field]))throw Error('Načtení nepřepíše rozpracovanou kartu. Nejdřív ji uložte nebo vyprázdněte.');
  const card=parseCard(importBox.value);
  write(card);importBox.value='';refresh();
  status.textContent='Karta je načtená. Před exportem ověřte veřejnost údajů znovu.';
 }catch(error){status.textContent=error.message;}
});
