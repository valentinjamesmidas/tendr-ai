/* global document:readonly */
'use strict';
function measurePilot(manual, assisted, pair, quality, payment) {
  function minutes(raw) {
    const s = String(raw).trim();
    if (!/^\d{1,5}([,.]\d{1,2})?$/.test(s)) return null;
    const value = Number(s.replace(',', '.'));
    return value > 0 && value <= 10080 ? Math.round(value * 100) : null;
  }
  const b = minutes(manual), a = minutes(assisted);
  if (b === null || a === null) return {state:'invalid'};
  if (pair !== 'yes') return {state:'not-comparable'};
  const delta = b-a;
  const enough=delta>=3000 && delta*4>=b;
  const state = quality === 'defect' ? 'defect'
    : quality !== 'passed' ? 'unreviewed'
    : payment !== 'settled' ? 'not-paid'
    : enough ? 'signal' : 'paid-below';
  return {state,minutes:delta/100,percent:100*delta/b};
}
(function () {
  const form = document.getElementById('pilot');
  const output = document.getElementById('output');
  const number = new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:2});
  const messages = {
    'invalid': 'Zadej oba časy: kladná čísla nejvýše 10 080 min.',
    'not-comparable':'Nehodnotitelné. Nejdřív ověř srovnatelnost případu i měření.',
    'unreviewed':'Bez nezávislé přejímky nelze započítat pilotní signál.',
    'defect':'Stop. Kritická vada přebíjí úsporu i případnou platbu.',
    'not-paid':'Výsledek bez potvrzené nevrácené úhrady.',
    'paid-below':'Zaplaceno, časový práh pilotu nebyl splněn.',
    'signal':'Pilotní signál. Splněna kvalita, oba časové prahy i úhrada.'
  };
  form.addEventListener('submit', event => {
    event.preventDefault();
    const get = name => form.elements.namedItem(name).value;
    const r = measurePilot(get('manual'),get('assisted'),get('pair'),get('quality'),get('payment'));
    let result = messages[r.state];
    if ('minutes' in r) {
      const label = r.minutes < 0 ? 'Dodatečný čas: ' : 'Úspora: ';
      result += ' ' + label + number.format(Math.abs(r.minutes)) + ' min (' + number.format(Math.abs(r.percent)) + ' %).';
    }
    output.textContent = result;
  });
  form.addEventListener('reset', () => { output.textContent = 'Zatím nespočítáno.'; });
})();