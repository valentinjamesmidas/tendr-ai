import {useId, useState} from 'react';

const choices=[
 {id:'old',label:'Použít starý ceník, protože nová smlouva už je otevřená.',
  feedback:'Starý ceník nenahrazuje novou přílohu. Zaznamenejte otevřený bod a nechte kalkulanta ověřit aktuální originál.'},
 {id:'open',label:'Rozpracovat nezasažené části, ale nechat cenu k ověření.',
  feedback:'Správně. Uveďte konkrétní revizi, odpovědnou osobu a termín kontroly. Cenu schvalte až po ověření nové přílohy.'},
 {id:'deadline',label:'Schválit cenu podle nového termínu a soubor dořešit později.',
  feedback:'Termín nepředstavuje důkaz správnosti kalkulace. Oddělte položku „termín ověřen“ od položky „cena otevřená“.'},
] as const;

export function EzakRevisionExercise(){
 const group=useId();
 const [selection,setSelection]=useState<typeof choices[number]['id']>();
 const answer=choices.find(choice=>choice.id===selection);
 return <div className="guide-worksheet ezak-revision">
  <fieldset>
   <legend>Jak budete postupovat?</legend>
   {choices.map(({id,label})=><p key={id}><label>
    <input type="radio" name={group} value={id} checked={selection===id} onChange={()=>setSelection(id)}/> {label}
   </label></p>)}
  </fieldset>
  <p role="status">{answer?.feedback??''}</p>
 </div>;
}
