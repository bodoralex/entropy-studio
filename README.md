# ENTROPY STUDIO

Az **Entropy-Studio.html** közvetlenül megnyitható egy asztali böngészőben. A szerkesztéshez és a képexporthoz minden kód a fájlban található.

![A stúdió nyitóképe](docs/screenshots/studio.png)

## Első alkotás

1. A műhely a Selyemáram kompozícióval indul. A bal oldali kisképek vagy a jobb oldali világválasztó segítségével válts generátort.
2. Próbálj ki egy presetet, válassz palettát, vagy nyomd meg a Random gombot. A lakat megőrzi az adott értéket véletlenítéskor és preset alkalmazásakor. A Haladó nézetben egyenként visszaállíthatod vagy véletlenítheted a paramétereket.
3. Ha egy változat tetszik, a Galériában névvel elmentheted. A projektfájl letöltéséhez válaszd a Projekt mentése gombot. A böngésző az utolsó szerkesztett állapotot helyben automatikusan is tárolja.
4. Az Exportálás ablakban állítsd be a képarányt, a méretet és a formátumot. Több kép esetén ZIP-et kapsz a képekkel és a reprodukálásukhoz szükséges projektadatokkal.

A **Színlaborban** 115 paletta között kereshetsz, harmóniát generálhatsz vagy egy helyi kép színeit emelheted át. Egyedi színeket a jobb oldali palettacsíkban és a Színlaborban is zárolhatsz. Az **Evolúció** felületen több szülőt jelölhetsz ki, utódokat készíthetsz és újra megnyithatsz egy korábbi generációt.

**R** véletlenítés, **Ctrl/Cmd+Z** visszavonás, **Ctrl/Cmd+Shift+Z** újra, **Ctrl/Cmd+K** parancs- és generátorkeresés. A vásznat húzva eltolhatod, a százalékra kattintva visszaállíthatod a nézetet. Az Escape bezárja az aktív párbeszédablakot.

## Synthwave / Outrun

Az **Összes preset** ablakban keress az „Outrun” szóra. A **Neon Sunset** rózsaszín napkorongot és nyitott neonrácsot rajzol. A **Miami Grid** türkiz rácsát pálmák keretezik, a **Midnight Highway** lilán derengő országútján a sávjelzés a távoli hegyekhez vezet.

![Neon Sunset, Miami Grid és Midnight Highway, balról jobbra](docs/outrun-presets.png)

A horizontot, a nap méretét és a fénylést a fő vezérlők állítják. A **Haladó** nézetben a rácsosztást, az út szélességét és a pálmák méretét is megváltoztathatod. Minden szín a kiválasztott ötszínű palettából származik.

## Fejlesztés

Python 3-mal a `python3 scripts/build.py` parancs előállítja a HTML-t. A Node tesztekhez Node 22 vagy frissebb ajánlott. A szigorú típusellenőrző telepítését a zárolt fejlesztői függőség biztosítja.

```sh
npm ci
npm run build
npm run lint
npm run typecheck
npm test
```

A böngészős tesztelés a TESTING.md-ben, az adat- és exportkorlátok a KNOWN_ISSUES.md-ben találhatók. Folytatáshoz kezdd a HANDOFF.md fájllal. A szállított forráscsomagban a repository.bundle a Git-előzményt is tartalmazza. Munkapéldány létrehozása: `git clone -b studio repository.bundle entropy-studio`.

## Gráf és animáció

A Node-szerkesztőben képeket keverhetsz, maszkot építhetsz és rétegeket rendezhetsz. Az **Animáció** nézetben állíts be kulcskockákat és akár 60 FPS-t. Választhatsz folytonos átmenetet és lágy hurokzárást. A PNG-sorozat és a WebCodecs-képes böngészőben készülő WebM minden ütemezett képkockát külön kirajzol. [Animációs útmutató](docs/ANIMATION.md)
