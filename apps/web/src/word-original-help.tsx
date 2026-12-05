import './word-original-help.css';

export function WordOriginalHelp({id}:{id:string}){
 return <div className="word-original-help">
  <p id={id}><strong>Word je pracovní text.</strong> Pokud zadavatel vyžaduje vlastní cenovou tabulku, Word ji nenahrazuje.</p>
  <details>
   <summary>Co udělat s cenovou tabulkou?</summary>
   <ol>
    <li><strong>Najděte správnou verzi.</strong> Na profilu ověřte část, změny zadání a kde se vyplňuje cena: v příloze, v nástroji, nebo obojí.</li>
    <li><strong>Doplňte jen určená pole.</strong> V předepsaném souboru bez pokynu neměňte vzorce, strukturu ani jednotky.</li>
    <li><strong>Porovnejte část, měnu, DPH a součet.</strong> Fiktivní část B: 3 kusy × 1 200 Kč bez DPH = 3 600 Kč bez DPH. Je-li cena i ve Wordu, porovnejte ji. Rozdíl nejdřív vysvětlete.</li>
   </ol>
   <p>Tendr tabulku neotevírá, nevyplňuje ani neověřuje; nic tím nepodáváte.</p>
  </details>
 </div>;
}
