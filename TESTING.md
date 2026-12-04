# Tesztelés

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
