# Felépítés

A kiadási egység az Entropy-Studio.html. A scripts/build.py a forrásokat meghatározott sorrendben ágyazza be. Az alkalmazás megnyitható file:// címről, így az offline használat első indításkor is működik. A sablon és a felület nyelve angol.

- A boot.js inicializálja a generátorregisztert. A fields.js képpontonként mintavételezhető tereket, a vectors.js felbontásfüggetlen koordinátákon rajzolt alakzatokat ad hozzá. A numerikus séma egyszerre vezérli a felületet, az érvényességi tartományt és a randomizálást.
- A model.js kezeli a projektállapotot, a véletlenszám-sorozatot, a konfigurációk migrációját és az előzményeket. A felület módosításkor új állapotot ad az előzménytárnak. Az import ellenőrzés után cserél projektet.
- A ui.js köti össze az állapotot az űrlapokkal, a vászonnal és a helyi tárolással. A renderelési sorszám megakadályozza, hogy egy korábban indult előnézet felülírja az újabbat. A preview.js külön workerben állít elő képkockát, és szükség esetén a főszál rajzol. A kis katalógusképek a láthatóságuk szerint készülnek.
- A labs.js galéria- és evolúcióadatai külön tárolókulcsot kapnak. A saját paletta a projektfájllal együtt hordozható. Az export.js a projekt pillanatfelvételéből dolgozik, a sorozat képeit egymás után készíti.
- Az SDK renderelési szerződése a src/sdk.d.ts fájlban olvasható. A boot.js és a preview.js típuselemzése szigorú. A registerEntropyGenerators a teljes modult együtt ellenőrzi a korábban regisztrált világokkal. Ütköző azonosító, hiányzó rajzoló, hibás kulcs vagy érvénytelen numerikus tartomány esetén a modul egyetlen eleme sem kerül a listába. A főszál és a workerek ugyanazt a regisztrációt futtatják. A boot.js a mező- és vektormodulok előtt töltendő be.

A generátordokumentációt az ALGORITHM_CATALOG.md, a projektfájl mezőit a docs/PROJECT_FORMAT.md, a méret- és memóriakorlátokat a docs/EXPORT.md ismerteti.
