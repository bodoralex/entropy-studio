# Tesztelés

2026. december 27. v71. Futtasd a `python3 scripts/browser-tests.py --suite rework_browser --suite quality_browser --suite new_worlds_browser` parancsot. A rework_browser a régi 850713743 seedű, 1,39 zoomú, 0,85 visszacsatolású és 38 000 mintás Ikedát ellenőrzi. Az új képen a referencia háttérértéktől több mint 48 vörös szinttel eltérő pixelek aránya 13,58%. A küszöb 2,5%. Vizsgálja a visszavonást, a megnyitott fájltól független friss köteget, a gyorscsúszkákat és az újratöltés utáni visszalépést.

A `python3 scripts/verify-legacy.py /path/to/v70.html` 79 betöltött alapmű állapotát és képpontjait hasonlítja össze 384 × 216 méreten. A `python3 scripts/quality-audit.py /tmp/studio-review` 72 aktív világot mér 71519 seeddel Full HD-ban, majd 310 és 53129 seeddel 640 × 360 méreten. A négy kontaktlap az első mintát mutatja. A külön kiadási ellenőrzés 14 világ első mintáját a StudioExportTools.renderImage munkaszálával 3840 × 2160 PNG-be írta. Minden fájl dekódolható, különböző és legalább egy színcsatornában 50 szintnél nagyobb terjedelmű. Az ellenőrzés Linuxon, offline Chromium 158-ban futott. A 100 képes 4K kötegnél ebben a körben a becslést és a mintákat vizsgáltuk.

2026. december 26. v70. A paletták kontaktlapjához állítsd az ENTROPY_COLOR_PROOF változót a cél JPEG útvonalára, majd futtasd a `python3 scripts/browser-tests.py --suite palette_sheet_browser` parancsot. A palette_compare_browser a hat bélyegképet, a csillagokat, a lakatok hatását, a megszakítást, két 4K PNG-t, a .entropy importot és a mobilnézetet ellenőrzi. A wallpapers_browser alapesetben 640 × 360 méretben ellenőrzi a 12 kompozíciót. A letölthető példacsomag ismétlése a kész HTML renderelőjével

```sh
ENTROPY_WALLPAPERS_4K=../Entropy-Wallpapers-4K.zip python3 scripts/browser-tests.py --suite wallpapers_browser
```

A v1–v4 regressziós adatok katalógusonként 300 sorsolást fednek le. A v4 eredeti palettáinak sorrendjét és a 258705 seedű 100-as keverést is ellenőrizzük.

2026. december 26. v69. A `python3 scripts/estimate-audit.py ../delivery-v68/Entropy-Studio.html` a 76, 310, 71519, 53129, 0 és 4294967295 kötegseedeket használja. Az eredmény 6 × 32 kevert 384 × 216 PNG, ellenőrzött ZIP és manifest. A nagy próba az ENTROPY_RANDOM_4K=shuffle beállítással futott. A böngészős teszt védi a 6 látható képet és a 12 mért mintát a 258705-ös terven. A súlyok összege a képszám, a mért minták száma legfeljebb 14.

2026. december 26. v68. A `python3 scripts/quality-audit.py ../audit` az aktív világokat 1920 × 1080 méreten a 71519-es, 640 × 360 méreten a 310-es és 53129-es seeddel vizsgálja. A `python3 scripts/quality-proof.py ../proof` a v3 és v4 alapbeállításokat ugyanazzal a palettával és seeddel veti össze, nyolc valódi 3840 × 2160 méretű mezőrészlettel, kilenc kompozícióval és három-három változattal. A Dune Light utolsó sorában a Grain értéke rendre 0, 20 és 100. Mindkét parancs a kész offline HTML-t használja. A böngésző megadható a CHROMIUM_PATH változóval. A `quality_browser` az elrendezést öt ablakméretben, a képkivágást fekvő és álló képeken vizsgálja. A `quality.test.cjs` védi a régi katalógust, a lakatokat és a De Jong pályák kiterjedését.

A `python3 scripts/verify-legacy.py ../delivery-v67/Entropy-Studio.html` megbízható korábbi kiadásból olvasott 79 projekt beállításait és 384 × 216-os RGBA-képének ellenőrzőösszegét hasonlítja össze az új HTML eredményével. A nagy kötegpróba kizárólag a fájlválasztót helyettesíti a böngésző saját lemezes fájlrendszerével. A privát ablak kisebb tárhelye a ZIP vége előtt betelhet, ezért a nagy teszt külön, ideiglenes lemezes profilt hoz létre, amelyet futás után eltávolít.

2026. december 26. v67. Linux x86-64, Node 24.24.0, Chromium 158.0.8127.0. A keverés teljes méretű tesztje az ENTROPY_RANDOM_4K=shuffle python3 scripts/browser-tests.py --suite random_batch_browser paranccsal futott. Alapértelmezett Silk Stream, 71519 forrásseed, 258705 kötegseed, natív 3840 × 2160, minden világ, lakatok nélkül. Chromium worker, a fájlválasztót helyettesítő OPFS fájl. 100 dekódolt PNG, az első 79 világ egyszer, a második körben 21 különböző világ, nincs közvetlen ismétlés. ZIP 527 997 153 bájt, előzetes becslés 438 605 332 bájt (−16,9%). A mintanézet véglegesítése után a batch_samples, random_pool, export_recipes, random_batch, batch_resume, export_retry, export_quality, export_defaults, world_catalog, png_alpha, export, framing és random_filter böngészős teszt sikeres. A batch_samples_browser a 4K tervet, kis méretben a hat tényleges PNG-t és a teljes ZIP pontos méretét ellenőrzi.

2026. december 26. v66. A `node scripts/field-catalog.cjs` a raszteres referenciákat és a dokumentációt frissíti. Az `ENTROPY_WORLD_SHEET=1 python3 scripts/browser-tests.py --suite world_catalog_browser` a kész offline fájlból építi a docs/world-expansion.jpg kontaktlapot, és 64 darab 256×144-es PNG-t dekódol. A további sikeres programok a palette_catalog, project_file, random_pool, random_batch, batch_resume, random_filter, new_worlds, export_quality, export_defaults, studio, framing, picks és gallery_recovery _browser tesztek.

1. Tiszta offline próba: `python3 scripts/test_offline_build.py`. Reprodukálható build: futtasd kétszer a python3 scripts/build.py parancsot, és hasonlítsd össze az Entropy-Studio.html SHA-256 lenyomatát.
2. npm ci után npm run typecheck ellenőrzi a renderelő SDK és az előnézeti worker típusait. Az npm run lint minden szkriptet szintaktikailag ellenőriz, és megkeresi a duplikált HTML-azonosítókat.
3. Az npm test parancs a Node beépített tesztfuttatóját használja. Többek között fix seedű pixelek, referencia-PNG-k, sávhatárok, paraméterhatások, sorozatos mutációk, előzmények, projektformátum és képkódolás szerepelnek a próbákban.
4. Telepítsd a `tests/requirements.txt` csomagjait, majd futtasd a `python3 scripts/browser-tests.py --large` parancsot. A futtató ellenőrzi a Chromium indíthatóságát, újraépíti a HTML-t, majd minden tesztet külön folyamatban futtat. A `--large` bekapcsolja a 8K, 16K és 1000 képes próbát. A `--suite studio_browser` egyetlen futtatót választ. A képernyőképek alapértelmezésben ideiglenesek, a `--screenshots ./kepek` megőrzi őket.
5. A futtató a Playwright Chromiumot vagy az elérhető rendszerböngészőt is felismeri. Egyéni telepítéshez elég a `CHROMIUM_PATH`. Ha a Playwright letöltése és a rendszerindító sem használható, Linux x86-64 alatt a `python3 scripts/install-test-chromium.py` telepíti a rögzített verziójú Chromiumot és a SwiftShader-t az npm-regiszterből. A következő futások ezt újra használják. A kiadási HTML továbbra is offline fut.

A már letöltött csomagból hálózat nélkül is telepíthető a tesztböngésző:

```sh
python3 scripts/install-test-chromium.py --archive /path/to/sparticuz-chromium-158.0.0.tgz
python3 scripts/test_browser_install.py /path/to/sparticuz-chromium-158.0.0.tgz
```

A telepítő ellenőrzi a csomag SHA-256 lenyomatát. A gyorsítótárban ellenőrzi a Chromium pontos verzióját és az öt SwiftShader-fájl meglétét. A hiányos telepítést zárolás mellett javítja. Ha egy korábbi `CHROMIUM_PATH` hiányos böngészőre mutat, töröld ezt a beállítást vagy irányítsd a telepítő által kiírt binárisra.

Az `outrun_browser` a három névvel ellátott tájképet az offline műhelyből nyitja meg, ellenőrzi a lakatokat és mintát hasonlít össze a letöltött 8K PNG-ből. Az `animation_browser` FFprobe jelenlétében dekódolja a 60 FPS-es WebM-et, majd minden képkocka időbélyegét és a fájl időtartamát vizsgálja. Az `animation_sequence_browser` az egy másodperces oda-vissza PNG-sorozat mind a 60 fájlját és a manifest időpontjait ellenőrzi.

A vektoros teszt képernyőpixeleket hasonlít össze ugyanazon Chromium-folyamaton belül. A kis felbontású raszteres referencia-képek pixelenként ellenőrizhetők. A mérési eredmények a BENCHMARKS.md fájlban olvashatók. Más böngészők, natív GPU-k és fizikai mobileszközök külön ellenőrzést igényelnek.

A scripts/checkpoint.py --verify ZIP kapcsoló ideiglenes, üres Git-tárolóban ellenőrzi a csomagot. A scripts/test_checkpoint.py a helyi LATEST mentés másolataiból három sérült csomagot állít elő a visszaállító ellenőrzés próbájához.

Az új generátorhoz adj verziózott alapművet a `tests/fixtures/catalog-artworks-v1.json` fájlban. A projektfájlteszt összeveti a katalógust, a fix referenciaadatot, a műhely új állapotát és az eredeti presetet. Régi művekre ható változás előtt külön vizsgáld a kompatibilitást.

A 100 képes 4K Full random ellenőrzéshez: `ENTROPY_RANDOM_4K=1 python3 scripts/browser-tests.py --suite random_batch_browser`. A próba a rendszerfájl-választót Chromium privát fájlrendszerével helyettesíti, majd az elkészült ZIP minden PNG-jének méretét, épségét és egyediségét ellenőrzi.

## Kódolási minőség és ZIP-méret

A `python3 scripts/browser-tests.py --suite export_quality_browser` parancs a kész HTML-ből, offline ellenőrzi a JPEG és WebP 100% és 90% kimenetét. A kontroll önálló kódolással előállított SHA-256, külön OffscreenCanvas és HTMLCanvasElement esetén. A teszt ellenőrzi a gyors módváltást, a felületet, a PNG/SVG-ágat, a Full random mintákat és a ZIP tényleges bájtméretét is.

A `python3 scripts/browser-tests.py --suite random_batch_browser` alapesetben kis PNG-köteget futtat. Az `ENTROPY_RANDOM_4K=jpg` környezeti változóval 40 teljes minőségű JPEG-et, `ENTROPY_RANDOM_4K=webp` esetén 100 tömörített WebP-t, `ENTROPY_RANDOM_4K=1` esetén 100 PNG-t készít 4K felbontásban. A nagy teszt több percig tart, lemezterületet igényel, és a rendszer fájlválasztóját helyettesíti.

A `python3 scripts/browser-tests.py --suite export_retry_browser` próba két tízképes Full random JPEG-sorozatot szakít meg öt elkészült képnél, majd újraindítja őket. Ellenőrzi a korábbi fájl megőrzését, az első öt projektet, a ZIP CRC-ket, a generátorzárat és a hibás írás utáni sikertelen elvetés jelzését. A fájlválasztót helyettesíti, a sikeres lemezes menetben valódi böngészős fájlt használ.

## B15 · Rácsos világok

A build után a `python3 scripts/grid-audit.py ../matrix` parancs újra elkészíti a mérési CSV-ket és a vizuális táblákat. A célmappa után egy vagy több világazonosító is megadható. A futtató a CHROMIUM_PATH változót vagy a projekt Chromium 158 telepítését használja. Az RSS-méréshez Linux /proc szükséges. A képtáblák első három oszlopa a három felbontás teljes képe, az utolsó kettő a 4K és 8K PNG azonos pixelméretű részlete. Hénon esetén a vízszintes középvonal legvilágosabb ágát követik.

A `python3 scripts/browser-tests.py --suite new_worlds_browser --suite project_file_browser` parancs ellenőrzi a főszál, előnézeti worker és 31 soros sávok azonosságát 55 beállítással, továbbá a paraméterek billentyűzetes kezelését, az undo működését és a régi projektfájlok megnyitását.

## F01 és F06

A `node --test tests/registry.test.cjs tests/autosave.test.cjs` próba a kész HTML szkriptjeit használja. A regisztráció ellenőrzése mindkét betöltési sorrendben fut, és hibás modul után a korábbi lista változatlan marad. Az automentés próbája a v0 migráció két írási pontján idéz elő hibát, majd új munkamenetben ellenőrzi a nyers szöveget. A `python3 scripts/browser-tests.py --suite autosave_browser` külön ellenőrzi a v3 dokumentum megőrzését az előző állapot szerkesztése és újratöltése után.

## X08 és X10

A `python3 scripts/browser-tests.py --suite batch_resume_browser` kétféle tízképes pár manifestjét és dekódolt pixelhash-eit hasonlítja össze. Valódi oldal-újratöltés, Pause, tárhelykvóta, zárolás, sérült CRC és törlés is szerepel. Az `ENTROPY_RESUME_4K=1 python3 scripts/browser-tests.py --suite batch_resume_browser` ideiglenes Chromium-profilt és böngészőn belüli helyi fájlt (OPFS) használ a natív mentésválasztó helyén. 100 darab 3840 × 2160 PNG-t dekódol, ellenőrzi az egyediséget és a visszatöltött, illetve újrarenderelt sorszámokat.

## QoL-03

A `python3 scripts/browser-tests.py --suite export_recipes_browser` offline ellenőrzi a receptek mentését, újratöltését, gyorsindítását, a két különböző 4K PNG dekódolását és a szerkesztett mű változatlanságát. A nagy X10 próba a mentett receptet indítja újonnan lezárt palettával. Mind a 100 projektben ellenőrzi a zárolt értéket.

## QoL-01

A `node --test tests/model.test.cjs` száz seedelt sorsolást és kötegtervet, az eredeti teljes katalógust, a lakatokat és az egyelemű készletet vizsgálja. A `python3 scripts/browser-tests.py --suite random_pool_browser` három világot és két palettát választ, ellenőriz száz 160 × 90 PNG-bejegyzést, majd szüneteltetés, másik készlet és újratöltés után összeveti a két manifestet. Az üres és az elavult lista, a kézi választás, a szűrő billentyűzetes elérése és a 360 pixeles ablak is szerepel.

Az `ENTROPY_POOL_4K=1 ENTROPY_RESUME_4K=1 python3 scripts/browser-tests.py --suite batch_resume_browser` a mentett recept elkészítése után Truchet Tiles, Divided Space és Sunflower Disc világokra szűkít. A kijelölt palettától eltérő aktuális palettát lezárja. Ellenőrzi a manifestet, a világokat, az összes palettát, a visszatöltés sorszámait és a 100 dekódolt 4K PNG különbözőségét.

## Export alapértékek

A `python3 scripts/browser-tests.py --suite export_defaults_browser --suite export_retry_browser` a 16∶9 induló arányt, a közvetlen képszám-emelést, négy hatképes JPEG/WebP ZIP becsült és tényleges méretét, a világokat, a lakatjelzést és a félidei méretadatokat ellenőrzi. A nagy JPEG próba az `ENTROPY_RANDOM_4K=jpg python3 scripts/browser-tests.py --suite random_batch_browser` paranccsal ismételhető.

## Random history

A `python3 scripts/browser-tests.py --suite picks_browser` offline, 25 gyors sorsolásból 20 friss és egy rögzített jelöltet vizsgál. Ellenőrzi a bélyegképek sorrendjét és pixeleit, a visszanyitott képet, képarányt, projektet, a változatlan graph és animációs állapotot, undo/redo, újratöltés, galéria, törlés, 10 pin, tárhelyhiba és mobil szélesség mellett is.

## PNG és SVG

A `python3 scripts/browser-tests.py --suite png_alpha_browser --suite svg_browser` a kész HTML-ből indul. A PNG-próba méretet, 32 sarokpont alfáját és a teljes kép alfaértékeinek széleit ellenőrzi négy képarányon, továbbá transparent ZIP-et és keskeny képernyős előnézetet vizsgál. Az SVG-próba minden rajzolt világ azonos SVG-jét 192 × 128 és 384 × 256 méretben raszterizálja, majd összehasonlítja a közvetlen Canvas képpel. A megengedett átlagos csatornaeltérés 7/255 alatt van.

## X03 és X06

A `python3 scripts/browser-tests.py --suite framing_browser` nyolc pixelpontos összevetést végez 1∶1, 9∶16, 4∶3 és 21∶9 aránnyal. A teszt ellenőrzi az SVG, ZIP, mentett recept és worker nélküli útvonalakat is. A `ENTROPY_8K=1 python3 scripts/browser-tests.py --suite export_8k_browser` psutil segítségével méri az RSS-t és teljesen dekódolja a két 8K PNG-t. A BENCHMARKS.md tartalmazza a környezetet.

## Szerkesztés és véletlenítés

A `python3 scripts/browser-tests.py --suite editing_browser` húzás közben és elengedés után ellenőrzi a Silk Stream vásznat, majd egyetlen undo és redo után a közvetlen renderrel hasonlítja össze. 360 és 768 px széles érintőképernyős Chromium emulációban érintéssel és billentyűzettel is ment és visszaolvassa a projektet.

A `node --test tests/random_controls.test.cjs` száz eltérő lakatkombinációt próbál négy módban. A 71 világon erősségenként 30 sorsolással a paraméterváltozás abszolút értékét osztja a paraméter tartományával, majd művenként átlagol. A 2130 mintás eloszlás mediánja 5%, 10% és 20% effektív erősségnél rendre 0,588%, 1,365% és 3,250%. A 95. percentilis rendre 1,714%, 3,793% és 7,802%.

## F03 és F10

A `node --test tests/parameter_schema.test.cjs` az egész, lebegőpontos, logaritmikus és felsorolásos paramétereket, valamint a mentett világok hibaútvonalát ellenőrzi. A project_file_browser hibás mezővel is megnyit egy fájlt és összeveti az előtte és utána letöltött projektet. Build után a `python3 scripts/test_inventory.py` a jegyzéket ellenőrzi. A teljes HTML-t az offline build bájtszintű próbája hasonlítja össze.


## P03 és P09

A `node --test tests/color.test.cjs` ellenőrzi a stabil egybeeső megállókat, a végpontokat, az érvénytelen pozíciókat, a tükrözött világossági súlypontot és az átlátszó képpontokat. A `python3 scripts/browser-tests.py --suite gradient_browser --suite color_browser` az offline HTML megállókezelését, mintavételét, lakatokat, újratöltést, 360 px nézetet és a teljes előnézetből függetlenül számított súlypontot ellenőrzi.


## P08

A `python3 scripts/browser-tests.py --suite random_filter_browser` valós lapos és részletes Silk Stream konfigurációt használ. Ellenőrzi a négy elutasítást, a szűrő kikapcsolását, az első és harmadik próbán elfogadott eredményt, a lakatokat, undo-t, 16 elutasítást és négy elfogadott utódot, illetve 360 px nézetet. A harmadik próbás teszt a renderelt előnézet színkészletét változtatja az első két mintához. Az alapból kikapcsolt útvonalat a random_pool_browser és labs_browser is ellenőrzi.


## P10 bővítés

A `node --test tests/palette_catalog.test.cjs` a v64-ben rögzített 300 seedelt (készlet nélküli, teljes és korlátozott) projektstruktúra SHA-256 lenyomatát hasonlítja össze. A 160 paletta azonosítói, nevei és színsorai egyediek; 2000 v2 sorsolás tartalmazza mind a 30 új palettát. A `python3 scripts/browser-tests.py --suite palette_catalog_browser` ellenőrzi a hat új családot, keresést, mentést, v1→v2 átváltást, undo/redo-t és 60 ténylegesen renderelt előnézetet. Az opcionális `ENTROPY_PALETTE_SHEET` környezeti változó a kontaktlap célfájlja.
