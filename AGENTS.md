# Fejlesztői munkamenet

Az ENTROPY STUDIO offline, determinisztikus procedurális művészeti alkalmazás. A termékkövetelmények a MASTER_SPEC.md fájlban vannak.

1. Olvasd el a HANDOFF.md, ROADMAP.md, PROGRESS.md, BACKLOG.md és TESTING.md aktuális változatát. Futtasd a `git status -sb` és `git log -3 --oneline` parancsokat. Azonosítsd a munkafájlokon másoktól származó módosításokat.
2. Válassz értéket adó, végrehajtható feladatot. Előnyt élveznek az adatbiztonsági és működési hibák, ezután a vizuális minőség és a használhatóság.
3. A forrást a src mappában szerkeszd. Tartsd meg a stabil generátorazonosítókat, seed-szemantikát és régi projektfájlokat. Formátumváltáshoz adj verziót, migrációt és régi fixture-t.
4. A felületre kizárólag használható képességet tegyél. Az új vezérlőhöz legyen billentyűzetes kezelés, súgó és igazolt képi hatás. Tartsd tiszteletben a generátor, a seed, a paletta és a paraméterek lakatait.
5. Új világot dokumentálj működési elvvel, tartománnyal, korláttal, önálló előnézettel és teszttel. Állítsd elő a végleges HTML-t, majd abból futtasd végig a változáshoz tartozó felhasználói útvonalat.
6. Rögzítsd a ténylegesen végrehajtott ellenőrzéseket és azok környezetét. Benchmarknál jegyezd fel a backend, a képméret, a generátor és a paraméterek értékét. A hardveresen ellenőrizendő tételek maradjanak nyitva.
7. Frissítsd a feladat státuszát a backlogban és az ütemtervben, továbbá a PROGRESS, FEATURE_MATRIX, CHANGELOG és HANDOFF dokumentumokat. A jelentős, működő egység kapjon saját Git-mentési pontot.
8. Folytasd a következő független feladattal, amíg a munkamenet kerete engedi. Publikálást, fizetős szolgáltatást vagy idegen változtatások összeolvasztását külön felhatalmazás alapján végezz.

A futó alkalmazás helyben dolgozik, nincs szüksége külső képgenerálásra, telemetriára, fiókra vagy API-kulcsra. Ismeretlen projektadatból kizárólag ellenőrzött séma szerint állíts elő állapotot. Külső bővítmény kódja ne induljon el automatikusan.
