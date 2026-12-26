# Eredet és licencek

## Kiadási jegyzék

A HTML-ben a `studio-components` azonosítójú JSON a sablont, a stílust és 20 saját JavaScript-modult sorol fel. A forrásváltozat azonosítója a fájl SHA-256 értéke. Az eredet ENTROPY STUDIO. A `NOASSERTION` azt jelzi, hogy nincs megadott nyilvános licenc. A `python3 scripts/test_inventory.py` összeveti a jegyzéket a forrásokkal és a beágyazott kóddal. A tesztelési csomagok verzióit a tests/requirements.txt és a package-lock.json rögzíti, nem kerülnek a HTML-be.

## Terjesztett alkalmazás

Az offline HTML a projekt saját JavaScript-, HTML- és CSS-forrásaiból épül. A felület rendszeren elérhető betűkészleteket használ. A kiadásban nincs külön betűkészlet, külső JavaScript-csomag vagy letöltött stockfotó. A katalógus képei a generátorok saját renderelt kimenetei, a felületi képernyőképek a stúdiót mutatják. A MASTER_SPEC.md a felhasználó által átadott termékspecifikáció.

A repository saját forrásainak nyilvános újraterjesztésére a projektgazda egyelőre nem jelölt meg licencet. Új külső komponens felvételekor a komponens pontos verzióját, eredetét, licencszövegét és a csomagba kerülő részeket itt kell rögzíteni.

## Fejlesztői eszközök

A build a Python standard könyvtárát, az egységtesztek a Node beépített tesztfuttatóját használják. A böngészős ellenőrzés külső Playwright-telepítést és Chromiumot használ. Az opcionális Linux x86-64 tartalék Chromium és SwiftShader az npm-regiszter `@sparticuz/chromium@158.0.0` csomagjából települ. A csomagoló MIT licencű. A Chromium és SwiftShader komponensek saját licencét a csomag és a projektek tartalmazzák. Ezek a programok a fejlesztő környezetében futnak. A terjesztett HTML nem tartalmazza a futtatóprogramokat vagy azok binárisait.

A típusellenőrző fordító a Microsoft TypeScript 5.9.3 kiadása, Apache-2.0 licenccel. A verzió és a csomag SHA-512 integritásadata a package-lock.json fájlban szerepel. A fordító kizárólag fejlesztői függőség. [Projekt](https://github.com/microsoft/TypeScript)

## Matematikai háttér

Az alábbi írások a modellek értelmezéséhez és a későbbi algoritmusfejlesztéshez adnak forrást. Az egyes világok tényleges képletei és egyszerűsítései a katalógusban olvashatók.

- Ken Perlin (2002), *Improving Noise*. A gradienszaj interpolációjának és gradiensválasztásának háttere. [Tanulmány](https://doi.org/10.1145/566654.566636)
- Ares Lagae, Sylvain Lefebvre, George Drettakis és Philip Dutré (2009), *Procedural Noise using Sparse Gabor Convolution*. A Gabor-maggal szerkesztett orientált zaj spektrális tulajdonságai. [Szerzői oldal](https://graphics.cs.kuleuven.be/publications/LLDD09PNSGC/)
- Przemysław Prusinkiewicz (1986), *Graphical applications of L-systems*. Átírórendszerek és teknőcgrafika összekapcsolása. [Szerzői oldal](https://algorithmicbotany.org/papers/graphical.gi86.html)
- J. E. Pearson (1993), *Complex Patterns in a Simple System*. Kétkomponensű reakció-diffúziós rendszer mintázatai. [Tanulmány](https://doi.org/10.1126/science.261.5118.189)
