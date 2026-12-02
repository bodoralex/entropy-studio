# Mérések

Linux, headless Chromium 158.0.8127.0. Egy-egy minta 2026. december 1-jén, tiszta böngészőprofilban. Az export ideje a felületi indítástól a letöltés átvételéig tart. A CPU-terhelés és az egyéb futó folyamatok eltérést okozhatnak.

| Minta | Eredmény |
|---|---|
| Selyemáram alapbeállítás, 7680 × 4320 PNG | 1,52 s |
| Rezonáns lemez alapbeállítás, 15360 × 8640 sávos PNG | 26,95 s, 44,2 MiB |
| 1000 darab 48 × 32-es PNG és manifest egy ZIP-ben | 1,42 s, fájlnevek és CRC ellenőrizve |
| Radiális szövőszék, Worker Canvas 2D, 3840 × 2160 | 29,0 ms render + 54,7 ms PNG-kódolás |
| Radiális szövőszék, Worker Canvas 2D, 7680 × 4320 | 205,1 ms render + 164,7 ms PNG-kódolás |

Mindegyik az alapértelmezett seedet és palettát használja. A két utolsó sor a beépített teljesítménymérőből származik. Hat GPU-előnézet 18 mintájában a legnagyobb átlagos csatornaeltérés 0,083/255 volt a CPU-referenciához képest. Ez a mérés ANGLE SwiftShader szoftveres WebGL2-t használt.

Reprodukció: CHROMIUM_PATH=/út/a/chromiumhoz python3 scripts/browser-tests.py --large
