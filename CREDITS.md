# Créditos y licencias de assets

Registra aquí CADA asset externo: nombre, autor, origen (enlace), licencia, dónde se usa.

| Asset | Autor | Enlace | Licencia | Uso |
|---|---|---|---|---|
| Cinzel (400 y 700) | The Cinzel Project Authors (Natanael Gama) | https://github.com/NDISCOVER/Cinzel (archivos de https://fontsource.org/fonts/cinzel) | SIL Open Font License 1.1 (`src/ui/theme/fonts/OFL.txt`) | Títulos y botones grandes de la interfaz |
| Cinzel Decorative (900) | Natanael Gama | https://github.com/NDISCOVER/Cinzel (archivos de https://fontsource.org/fonts/cinzel-decorative) | SIL Open Font License 1.1 (`src/ui/theme/fonts/OFL.txt`) | Título de la portada y del final de la partida |

Assets propios (sin licencias de terceros), para tenerlos localizados:

| Asset | Origen | Uso |
|---|---|---|
| Iconos de la PWA | `tools/make-icons.mjs` | Icono de la app y favicon |
| Edificios de la aldea (centro urbano, casa, almacén, granero, granja) | `tools/art/village_models.py`, editables en `art/<id>/modelo/` | Sprites de los edificios |
| Paleta "Serrano 32" | `tools/art/palette.json` | Todos los sprites |
| Modelos low poly (aldeano, soldado, lancero, arquero, jinete, ciervo, cabra, árbol, árbol seco, cristales del Yacimiento, mina, bayas, carne, barco pesquero, galera, muelle, cuartel, puertas malditas, gran lanzallamas, tótem del culto, teletransportador, observatorio, torre de vigilancia, campo de tiro, establo, herrería, mercado, peces, asentamiento abandonado y los 17 edificios propios de cada raza: Lohloboh, Querberos y Sevix) | `tools/art/models.py` y los `*_buildings.py` de su lado, editables en `art/<id>/modelo/` | Sprites de unidades, animales y recursos |
| Taller de asedio, ariete y catapulta | `tools/art/siege_models.py`, editables en `art/<id>/modelo/` | Sprites del asedio |
| Detalles del suelo (matas, helechos, flores, matorrales, piedras, ramas, escoria y tocones) | `tools/art/ground_models.py` | Sprites del suelo |
| Fortaleza | `tools/art/fortress_models.py`, editable en `art/fortaleza/modelo/` | Sprite de la fortaleza |
| Templo y los sanadores (Sanitas, Üngüentista, Matasanos y Nebuloso) | `tools/art/temple_models.py`, editables en `art/<id>/modelo/` | Sprites del templo y de los sanadores |
| Criaturas del templo (Quejo, Cerberin, Sevillista y Antropomorfo) | `tools/art/creature_models.py`, editables en `art/<id>/modelo/` | Sprites de las criaturas |
| Tropas de élite (Buen Bull, Carcelero de Bestias, Poseido y Phosmiko) | `tools/art/elite_models.py`, editables en `art/<id>/modelo/` | Sprites de las tropas de élite |
| Tropas por era (Escudero, Bombardero, Aullador, Rompehuesos, Flagelante, Portador de brasas, Dron de escudo y Trípode) | `tools/art/era_models.py`, editables en `art/<id>/modelo/` | Sprites de las tropas por era |
| Tropas de los Lohloboh, los Querberos (con el carro del tótem) y los Sevix, y el Pistolero | `tools/art/race_models.py`, editables en `art/<id>/modelo/` | Sprites de sus tropas y barcos |
| Los 16 héroes y Milo | `tools/art/hero_models.py`, editables en `art/<id>/modelo/` | Sprites de los héroes |
| Muralla y puerta | `tools/art/wall_models.py`, editables en `art/<id>/modelo/` | Sprites de las murallas |
| Mascotas (Karuna, Nero, Gansito, Tritonman y ChicoPercebe) | `tools/art/pet_models.py`, editables en `art/<id>/modelo/` | Sprites de las mascotas |
| Retratos de las razas | Hechos por `npm run art` (`tools/art/pack.ts`) del dibujo de la tropa de `portrait` | Menú de escaramuza |
| Terreno (tonos, pasos y detalles, también la ceniza, la lava y el agua hirviendo) | Geometría hecha en `src/render/terrain-geometry.ts`, sin imágenes | El suelo de la partida y del editor |
| Marco, filete, textura de los paneles y escudo de la botonera | `src/ui/theme/frame.svg`, `divider.svg`, `grain.svg` y `emblem.svg` | Interfaz |
| Fondo de la portada | `tools/make-title-art.mjs` (genera `src/ui/theme/portada.svg`) | Portada |
| Ilustraciones de las cinemáticas | De momento ninguna en el juego. Cada una que se meta en `public/ilustraciones/` se apunta aquí: si es de otra persona, arriba con su autor y su licencia | Cinemáticas «como un libro» |
| Efectos de sonido y música | Sintetizados en el navegador desde `src/data/sounds.json` y `src/data/music.json` (sin archivos de audio) | Todo el sonido de la partida |

Capturas de pantalla de [Blockbench](https://www.blockbench.net) (GPL-3.0, de JannisX11) en `docs/artistas/blockbench-*.png`, para el guion de `docs/ARTISTAS.md`. Blockbench no forma parte del juego.
