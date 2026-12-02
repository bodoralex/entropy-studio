# WebGL2-előnézet

A fővászon hat analitikus mezőjéhez külön fragmentshader készült. A megosztott GPU-vászon egy háromszöget rajzol, pixelenként a globális kompozíciókoordinátákat használva. A színátmenetet a CPU-referencia 1024 elemű táblája adja. A magtranszformációkat JavaScript számolja, így az egészértékű hash mindkét útvonalon azonos.

| Generátor | Shaderben számolt mennyiség |
|---|---|
| chladni-plate | Két lemezmódus különbsége és a csomóvonal erőssége |
| saddle-grid | Hiperbolikus szorzatmező sávjai |
| egg-carton | Periodikus felület megvilágított normálja |
| polar-lace | Logaritmikus spirálfázis és sugaras csipke |
| caustic-network | Két hullámfelület közös szintvonala |
| folded-silk | Négy iterációval hajtott szinuszmező |

A hívó az átadott képkockában azonnal átmásolja a visszaadott vásznat. Ismeretlen generátor, hiányzó WebGL2, elveszett kontextus, túlméretes kérés és shaderhiba esetén a függvény nullát ad, amely az általános renderelési útvonalra terel. A kontextus helyreállása után a következő kérés újraépíti a programot és a palettatextúrát. A GPU-vászon felső korlátja négymillió pixel. Az export a reprodukálható CPU-referenciát követi.

## Ellenőrzés

A tests/gpu_preview.py három képarányt, két palettát, három magot és minden generátor alap-, minimum- és maximumértékeit használja. A szoftveres ANGLE/SwiftShader Chromium-mérés 18 képén a legnagyobb átlagos csatornaeltérés 0,083 volt a 0–255 skálán. Az összes vizsgált képpont közül a legnagyobb csatornaeltérés 6 volt. A teszt ellenőrzi a kontextusvesztést, a helyreállítást és a hiányzó kontextust is. A szoftveres mérés a képi megfelelést igazolja. Fizikai GPU-n a sebesség és a driverenkénti pontosság további mérést igényel.

Futtatás a repository gyökeréből, telepített Python Playwrighttal és Chromium böngészővel:

```sh
CHROMIUM_BIN=/path/to/chromium python tests/gpu_preview.py
```
