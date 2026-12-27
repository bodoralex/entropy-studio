# Projektfájl és randomizálás

Catalog v6 preserves the artwork schema and uses 250 palettes and 72 active generators. A v5 job can still use all 74 generators from that edition. Gabor Weave and Orbit Trap stay available to old artwork. Stored artwork, ordinary exports, variations and resumed jobs use their recorded version. New world and preset selections, Entire composition, Switch generator and new Full random batches use v6. Export upgrades a copy. Update this artwork explicitly upgrades the editor state, including remembered parameters. It raises unlocked legacy orbit or thread detail values of zero to 100. Undo restores the previous state.

Version 1 defaults to 130 palettes and versions 2–4 to 160. Explicit pools can opt into newer palettes. Branching Canopy remains available to v4 replay and old files. New UI draws filter all seven archived worlds. The comparison ZIP stores a single validated artwork per .entropy file, plus its pixel dimensions and palette ID in manifest.json.

A hordozható dokumentum UTF-8 JSON. A fájl a jelenlegi kompozíciót és a meglátogatott generátorok értékeit rögzíti. A visszavonási verem az aktuális szerkesztési munkamenethez tartozik.

| Kulcs | Tartalom |
| --- | --- |
| version | Az aktuális egész verziószám 1. |
| generator | A regisztrált, aktív generátor azonosítója. |
| seed | Előjel nélküli 32 bites egész. A renderelő ebből építi fel a képet. |
| palette | Beépített palettaazonosító vagy custom. |
| customColors | Opcionális, öt darab, egyenként hatjegyű hexadecimális RGB-szín sötéttől világosig. Custom kiválasztásakor kötelező. |
| params | Az aktív generátor sémája szerinti kulcs-érték párok. |
| locks | Bekapcsolt lakatok. A generator, seed, palette és az öt opcionális color-1…color-5 kulcs globális. A többi név az aktív paraméteré. |
| sequence | A következő seedelt variáció számlálója. A végeredményhez vezető újabb kattintások is reprodukálhatók a mentésből. |
| memory | Korábban szerkesztett generátorazonosítók, mindegyikhez params és locks. |

A beolvasó a hiányzó paramétereknél az adott séma alapértékét alkalmazza. Az ismeretlen paramétereket elhagyja. Hibás verzió, ismeretlen aktív generátor vagy paletta, érvénytelen szám, aktuális tartományon kívüli érték és UTF-8 kódolással 1 MiB-nál nagyobb kompozíciószöveg hibát ad. A v0 fejlesztői tesztformátum a world és settings mezőket használta. A beolvasás ezt generator és params alakra migrálja.

A négy pályasűrűséget használó világban a hiányzó `params.orbitDetail` értéke importkor 0. Ez a v47-es pályaszámítást adja a tárolt világbeállításokban, a gráfban és az idővonalon is. A pozitív értékek felbontásfüggő számítást választanak. Új művek és gyári presetek alapértéke 100. A Dune Light hiányzó `grain` értéke importkor 100, új műnél 20.

## Lakatok és visszajátszás

A globális Random csak olyan másik generátort választhat, amely valamennyi jelenleg zárolt paraméter értékét pontosan képes megjeleníteni. Ha nincs ilyen, az aktuális generátor marad kiválasztva. A zárolt paletta, seed és generátor érintetlen marad. A színenkénti lakat őrzi az adott helyen lévő színt a katalógus, Random, preset, procedurális paletta és képes színkinyerés használata közben. A vegyes eredmény saját palettaként mentődik. A korábbi fájlokban a hiányzó kulcsok feloldott színeket jelentenek. Kézi generátorváltásnál a rendszer külön menti az elhagyott generátor beállításait.

A paramétermintavételezés háromszögeloszlást használ. Az eloszlás módusza a generátor szerzője által adott alapérték. A mutáció erőssége lineárisan interpolál a korábbi és a mintavételezett érték között. A végeredmény a séma lépésközére kerekítődik. Nulla erősségnél a számláló sem változik. A színváltozat új palettát választ, a variáció mód kizárólag a numerikus paramétereket módosítja. A felosztás alapja az opcionális param.group vagy a paraméternév. Üres paramétercsoportnál a kép változatlan maradhat.

## Importáló és bővítményfejlesztő

A StudioModel.deserialize(text) beolvas és ellenőriz, a validate(object) normalizált másolatot ad. A serialize(state) a mentést is ellenőrzi. Az importált tartalom kizárólag az előre regisztrált generátorkulcsokra hivatkozhat. Az állapotfüggvények új állapotot adnak. A seedelt tesztek futtatásához használd a node --test tests/model.test.cjs parancsot.

A fájl nem tartalmaz előnézeti bitmapet. A renderelők későbbi algoritmusváltozása szükségessé tehet külön renderverziót. A végleges színkimenethez őrizd meg az exportált raszterképet is.

## Több munkaterület egy fájlban

A fejléc **Projekt mentése** gombja egy UTF-8 JSON dokumentumot tölt le `.entropy` kiterjesztéssel. A `kind: "entropy-studio"`, `version: 2` burkoló három kötelező részt tartalmaz.

| Mező | Tartalom |
| --- | --- |
| artwork | A fenti v1 kompozíció, a lakatokkal és a generátormemóriával. |
| graph | A Node-szerkesztő v1 gráfja, a forráscsomópontok saját képeivel. |
| animation | A v1 animáció idővonala, a saját alapkompozíciójával és kulcskockáival. |

A gráf és az animáció egymástól és a főképtől függetlenül szerkeszthető. Új idővonal az Animáció munkaterületen az **Új animáció a műhely képéből** gombbal indítható. Mentéskor a korábbi kiadások helyi gráfját és az aktív képhez tartozó animációs piszkozatot is átveszi a program. Üres munkaterülethez a műhelyképből készül alapgráf vagy idővonal. A galéria, az evolúciós előzmények, a felület beállításai és más képekhez tartozó külön piszkozatok helyi adatok.

A Megnyitás először mindhárom részt ellenőrzi. Hibás gráf, idővonal vagy ismeretlen formátum esetén az éppen nyitott projekt marad aktív. Sikeres ellenőrzés után a program megnyitja a fájlt és egyben próbálja menteni a három munkaterületet. Ha a helyi írás sikertelen, az előző érvényes automentés megmarad, az új munkamenet pedig tovább szerkeszthető és a **Projekt mentése** gombbal letölthető. A munkamenet jelzi az automentési hibát, amíg egy újabb írás nem sikerül. A fájlkorlát 4 MiB. A korábbi v0/v1 kompozíciófájlok megnyithatók. A galéria, a véletlenítés és a gráfcsomópontok továbbra is az önálló kompozícióformátumot használják.

Palette exchange v2 stores exactly five ordered `swatches`, each with a six-digit `hex` color and a single-line `name` (up to 80 UTF-16 code units). Legacy v1 `colors` arrays import with empty names. Artwork accepts the optional five-element `colorNames` array. Existing projects open with unnamed swatches. Palette imports retain locked swatches and reject invalid files before applying any changes.

Artwork records the numeric random stream version in `rngVersion`. Missing values in older artwork select version 1. Version 1 uses the existing Mulberry32 stream for model randomization and procedural palette draws. Its integer samples are the returned values multiplied by 2³². Unsupported versions are rejected on import. Renderer-specific noise and Evolution's parent-selection stream retain their own algorithms.

A Mycelium Flow hiányzó `params.threadDetail` értéke betöltéskor 0, ezzel a v51 képe változatlan marad. Az új képek és mind a négy gyári preset alapértéke 100. A beállítás a világ memóriájában, a gráfban és az idővonalon is érvényes. A fájlformátum verziója változatlan.

A migráció a beolvasott adatokból új állapotot készít. Az első sikeres módosításkor a korábbi érvényes szöveg változtatás nélkül kerül a biztonsági mentésbe. Ha a másolat vagy a fő mentés írása megszakad, a fő kulcsból újraindítható a migráció. Az alkalmazás a teljes, de nem támogatott JSON-dokumentumot a fő és az előző mentés helyén is védi, ilyenkor az új szerkesztés külön kulcsot kap. A szintaktikailag sérült JSON továbbra is javítható az utolsó érvényes példányból. Tárhelyhiba esetén a Save project gombbal hordozható fájl tölthető le.
