export const publicOfferReference='P26V00002347';

export const publicOfferSources=[
 {id:'profil',label:'Oficiální profil SPÚ',href:'https://zakazky.spucr.cz/contract_display_54707.html'},
 {id:'vyzva',label:'Původní výzva',href:'https://zakazky.spucr.cz/document_download_322625.html'},
 {id:'smlouva',label:'Upravený návrh smlouvy',href:'https://zakazky.spucr.cz/document_download_322628.html'},
 {id:'vysvetleni-3',label:'Vysvětlení č. 3',href:'https://zakazky.spucr.cz/contract_display_inbox_270415.html'},
 {id:'vysvetleni-4',label:'Vysvětlení č. 4',href:'https://zakazky.spucr.cz/contract_display_inbox_270720.html'},
] as const;

export const publicOfferRequirements=[
 {id:'R1',title:'Celková cena bez DPH',source:'vyzva',location:'Výzva § 2.2–2.3 a § 5; smlouva čl. 9.1',action:'Finance ověří limit a formát ceny. Stejná schválená částka musí být v krycím listu i návrhu smlouvy.',gap:'Chybí schválená kalkulace.'},
 {id:'R2',title:'Krycí list a způsobilost',source:'vyzva',location:'Výzva § 3 a § 6.2',action:'Použít originální přílohu č. 1. Oprávněná osoba doplní doklady a ověří prohlášení. Prověří také poddodavatele, jsou-li relevantní.',gap:'Chybí údaje a doklady firmy.'},
 {id:'R3',title:'Aktuální návrh smlouvy',source:'vysvetleni-3',location:'Výzva § 4.1; aktualizace 22. 7. 2026',action:'Použít upravený závazný vzor po vysvětlení č. 3. Doplnit pouze vyžádané údaje a zajistit kontrolu oprávněnou osobou.',gap:'Chybí schválený originál v sadě dodavatele.'},
 {id:'R4',title:'Implementace a servis',source:'smlouva',location:'Návrh smlouvy čl. 4–5 a příloha č. 1',action:'Ke každému technickému požadavku přiřadit důkaz. Odlišit dodávku do tří měsíců od účinnosti od 60 měsíců podpory od akceptace.',gap:'Chybí potvrzená kapacita a důkazy.'},
 {id:'R5',title:'Podání a poslední verze',source:'profil',location:'Profil; výzva § 6.1–6.2',action:'Před lidským podáním zkontrolovat celou historii změn, formát a finální přílohy. Výzva uváděla E-ZAK a úplnou elektronickou verzi jako PDF.',gap:'Částečně doloženo, nezkontrolovány všechny změny.'},
 {id:'R6',title:'Provozní závazky po vysvětlení',source:'vysvetleni-4',location:'Vysvětlení č. 4, odpovědi č. 5 a 8',action:'Provoz prověří požadavky na export dat, náhradní řešení a následnou opravu. Finance ověří, zda se závazky vejdou do ceny.',gap:'Chybí stanovisko garanta a kalkulace.'},
] as const;

export const publicOfferDraft=[
 {id:'plneni',title:'Předmět plnění',text:'Navrhujeme dodat nástroj [NÁZEV A VERZE ŘEŠENÍ] pro analýzu dopadů a řízení rizik. Technický garant doplní pouze doložené funkce a u každé uvede dokument nebo jiný ověřitelný důkaz. Nesoulad označí k vyřešení.'},
 {id:'implementace',title:'Implementace a předání',text:'Projekt rozdělíme na přípravu, konfiguraci a migraci dat, ověření proti technické příloze a školení s předáním dokumentace. Plán personálu, termíny a odpovědnosti: [DOPLNIT]. Přijímací testy potvrdí technický garant a projektový vedoucí.'},
 {id:'podpora',title:'Podpora a cena',text:'Provozní garant doplní pokrytí služeb podle přílohy. Finance zvlášť ocení dodávku, licence, migraci, školení a podporu podle smluvního formuláře. Bez DPH: [DOPLNIT]. DPH: [DOPLNIT]. Včetně DPH: [DOPLNIT].'},
] as const;
