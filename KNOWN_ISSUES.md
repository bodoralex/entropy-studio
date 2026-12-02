# Nyitott korlátok

- Az export és a kompatibilitási próba Chromium 158.0.8127.0-n futott Linux alatt. A WebGL2 összehasonlítás SwiftShaderrel készült. Fizikai GPU-n, Firefoxban, Safariban és fizikai mobilon további minősítés szükséges.
- Az animáció WebM-rögzítése valós idejű. Nagy számításigénynél a kódolt képkockasebesség elmaradhat a céltól.
- A helyi galéria és az evolúciós családfa a böngésző profiljához tartozik.
- A memória- és méretkorlátokat a docs/EXPORT.md és docs/GRAPH.md tartalmazza. A hosszú, szinkron főszálas tartalékutak a kép elkészültéig késleltethetik a bevitelt.
