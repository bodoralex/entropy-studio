# Műszaki döntések

| Döntés | Indok és következmény |
|---|---|
| Egyetlen, függőségmentes kiadási HTML | Helyi fájlból is betöltődik. A fejlesztői forrás modulonként szerkeszthető, a kész fájl automatizáltan újraépül. |
| Canvas 2D referencia-renderelő | Ugyanaz a kód fut előnézethez, galériához, teszthez és raszteres exporthoz. Eltérő böngészők vonalélsimítása eltérhet. |
| Sávos PNG nagy mezőképekhez | A mintapontok globális koordinátájúak. A renderelés kis sorpufferekből dolgozik, a tömörített kimenet a felhasználó gépén marad. |
| Verziózott, szöveges projekt | A kis konfigurációk hordozhatók, ellenőrizhetők, JSON-ként menthetők. A galéria helyi példánya profilhoz kötődik. |
| Elkülönített nézetbeállítás | Az előnézeti részletesség és a képernyőn használt képarány az eszközön marad. A fájl a generátor kompozícióját őrzi. |
| Zárolt értékek megőrzése világváltáskor | A véletlen generátorválasztás csak olyan világot választhat, amely a rögzített paramétereket változatlan értékkel képes fogadni. |
