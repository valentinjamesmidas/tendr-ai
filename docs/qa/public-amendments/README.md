# Přejímací vzorek: jeden novější dokument nestačí

Tři skutečná veřejná řízení po lhůtě pro podání nabídek ze stejného profilu zadavatele, žádná nabídka uchazeče, účet, kontaktní údaje ani placený provoz. Stav záznamů ověřen 4. 12. 2026. Účelem je test pracovní nabídky před předáním, ne výklad práva či seznam všech požadavků řízení. Podklady v `cases.json` jsou ruční parafráze, ne extrakce provedená Tendrem; otevřete odkaz na originál a konkrétní stranu. Označení rolí a kroky kontroly jsou navržený pracovní postup, nikoli instrukce zadavatele.

1. `P26V00000103`: cenový XLSX z 30. 9. 2026 nahrazuje starý; změna výpočtu položky 4 byla důvodem pro nové zpracování ceny. Lhůta 7. → 13. října v 09:00. Nepřepisovat vzorec původního podkladu jako náhradu za oficiální přílohu.
2. `P26V00000118`: nahradit obě označené přílohy současně. Aktualizovaný návrh smlouvy je na veřejném profilu PDF, nikoli nový DOCX k volné úpravě. Změnu místa má prověřit realizace, cenu kalkulant, termín koordinátor. Lhůta 27. října → 5. listopadu v 09:00.
3. `P26V00000142`: zadavatel výslovně neprodlužuje lhůtu. To neznamená nulový dopad na návrh: v odpovědi č. 1 upřesňuje rozsah legislativních aktualizací v paušálu. Zachovat 4. prosince 09:00 z profilu. `previousLocal: null` znamená, že nevytváříme samostatný historický údaj navíc, ne že původní termín neexistoval.

## Opakovatelná přejímka

- Ruční základ: zachyťte identitu řízení, veřejný profil i změnu; při nesouladu, výpadku podkladu nebo neověřené verzi neuzavírejte dotčený krok. Samotná shoda jména nebo doby stažení není zdroj.
- Ve zkušebním návrhu záměrně ponechte staré podklady. Otevřete poslední veřejnou změnu, identifikujte dopad na pracovní dokumenty a zapište ke každé položce roli, zdroj, verzi a konkrétní změnu. Odlišujte interní řízení práce od originálních formulářů a nevymýšlejte cenu ani jiný údaj.
- Otevřete pracovní DOCX a porovnejte jeho dostupné části s potvrzenými změnami; soubor smí být stále označen jako pracovní. Jestliže Tendr nečte XLSX bezpečně nebo vůbec, použijte lidskou kontrolu a evidujte mezeru. Nikdo v této zkoušce nepodává skutečnou nabídku.
- Rozhodnutí: „dotčené položky zkontrolovány“ není „nabídka kompletní“. Zachytit zbylé mezery, nedělat automatický zápis do termínů a nezaměňovat údaje z archivního případu za dnešní lhůtu.
- `node --test docs/qa/public-amendments/review.test.mjs` ověřuje kontrakt ruční kontrolní sady bez sítě. Tři pozitivní kontroly a čtrnáct negativních mutací, plus ověření převodu pražských dat. Neprokazuje, že aplikace už tyto případy umí; to je další samostatný staging test. Zopakujte nad aktuálním originálem, pokud stránka změní stav, a před externím použitím odstraňte interní plán.

Nezávislý prohlížečový test v `tests/e2e/offer-source-coverage.spec.ts` používá formulář pracovní nabídky, skutečné stahování DOCX a uměle nečitelnou novou cenovou přílohu na vzoru druhého řízení. Nepropouští žádné produkční požadavky. Testuje dopad známé mezery a oddělení čistého souboru, nikoli automatické čtení E-ZAK, ceny či revize ve veřejném řízení.

Tato verze Tendru ukládá nabídky s referencemi ve formátu NEN. Číslo řízení E-ZAK se proto nepředává jako ID aplikace a lokální test používá syntetické NEN ID pouze pro ověření toku. Nejde o převod ani import reálné zakázky.
