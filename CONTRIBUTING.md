# Hozzájárulás

A kiadás egyetlen megnyitható HTML. A szerkeszthető források a src könyvtárban találhatók. A fejlesztés megkezdésekor kövesd az [AGENTS.md](AGENTS.md) munkamenetét.

## Új vizuális világ

1. Válassz tartós, kisbetűs azonosítót és egy olyan matematikai eljárást, amely a katalógust ténylegesen bővíti.
2. A fields.js vagy vectors.js egy meglévő kis generátora alapján írj regisztrációt. A szerződés neveket, kategóriát, leírást, paramétersémát és egy render függvényt ad meg. Új modul felvételekor a scripts/build.py betöltési sorrendjét is bővítsd.
3. A render a kapott vászonmérettel, paraméterekkel, seeddel és ötelemű színpalettával dolgozzon. Kerüld az időtől függő és globális véletlent. Korlátozd a ciklusokat, pixeltárolókat és iterációt. Dokumentáld a képarány és felbontás hatását.
4. Készíts jellemző presetet és kis előnézetet. Adj rövid matematikai magyarázatot. A tudományos hivatkozás és a bemásolt kód licence külön dokumentálandó.
5. Mérd a megismételt default render eltérését, a seed hatását és az összes szabályozó érzékelhető változását. Nézd meg kicsi és nagy vásznon, valamint a szélső paraméterértékekkel.
6. Futtasd a buildet, nyisd meg a kész HTML-t és ellenőrizd a generátort a normál felületen. Az [aktuális tesztparancsokat](TESTING.md) az adott munkamenet környezetében használd.

## Hiba reprodukálása

Őrizd meg a minimális projekt JSON-t, a böngésző verzióját, a seedet, a világ nevét, a paramétereket és a képméretet. Adatvesztési hibánál kizárólag tesztprojekten reprodukálj. Képi hibához csatolj előnézetet és az eltérés helyét. Különítsd el az alapgeometria változását a motorok élsimítási különbségeitől.

## Átadás

A változtatás és az ellenőrző teszt alkosson együtt áttekinthető egységet. A HANDOFF nevezze meg az új belépési pontot, az ellenőrzött környezetet és az ismert korlátot. Függőség hozzáadásakor rögzítsd a pontos verziót, a licencet, a szállított fájlokat és a karbantartási indokot.
