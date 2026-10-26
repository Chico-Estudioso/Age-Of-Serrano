# Guiños familiares y contenido con nombre propio

Todo lo que pone el autor, con guiños a la familia, y dónde va en el juego. Rellena lo que quieras debajo de cada apartado, a mano o en una lista. Con eso se mete en el juego por datos, sin tocar código.

Las casillas `[ ]` son lo que falta; márcalas `[x]` cuando esté.

Lo de las razas (héroes, tropas a distancia, personajes del respeto, mascotas y decoraciones) está ordenado, con lo que falta por decidir, en `docs/RACES_DESIGN.md`.

## 1. Héroes y villanos

- [X] **Héroes:** nombre, de qué raza son, cómo son (aspecto, arma) y su habilidad. Van en la Fase 4 ("Héroes con habilidades"), que espera este diseño.
      Todas tendrán 4 héroes. tendríamos que crear 
      Sergones: humanos-->1)Durotan:Protagonista principal, tiene un ataque fuerte que es un Pie golpeando cada 3 golpes que empuja tropas. 2)Carterista:Se mueve un 10% más rápido y roba vida al pegar. 3)Gominolo: Dispara a distancia una bala que golpea en Área. 
      4)Trofollo: Un tanque con mucha vida que se mueve más lento y puede darle vida a otros que recuperará lentamente
      Lohloboh: hombres lobo-->1)Titoh:Se vuelve un hombre lobo Rojo en vez de uno normal 2)RolCa:Su habilidad permite darle a otros pizza y curarlos un poco 3)Elma:Es capaz de compartir parte de su vida para curar tropas ya que el la recupera más rápido 4)Ledal: Cada       4 golpes ataca a la cabeza y stunnea 
      Querberos: cultistas del infierno-->1)VINAGRE: 2)LaYahYah 3)Optimus Teeth 4)Silvidos del Campanario
      Sevix: extraterrestres-->1)Yeti:Tiene más vida y más daño pero se mueve más lento 2)Perla:Puede curar tropas cercanas en area 3)TheHitano:Roba vida y puede ocultarse durante breves segundos en edificios enemigos 4)Habitación: Tiene un 40% más de daño a Edificios
- [X] **Villanos de la campaña:** nombre y quién son.
- Dónde van: en las misiones (`src/data/characters.json`, retrato y nombre en los diálogos) y en las unidades del juego.
Los villanos en la campaña serán otros Héroes que en ciertos momentos pueden cambiar de bando o ser jugables etc etc como en Warcraft
## 2. Personajes que se desbloquean con respeto

Unidades especiales que sustituyen a otra al entrenar (docs/VILLAGE_DESIGN.md, apartado 6). Para cada uno:

- [X] nombre (con guiño, si quieres);
      Sergones: humanos-->Tropa ExtraDesbloqueable(Esta se añadirá como extra y será barata ya que será la tropa a distancia de esta raza, no reemplazará ninguna):Pistolero, Polifemo:Tanque con algo más de vida y daño algo aumentado pero se mueve más lento.
      Lohloboh: hombres lobo-->Tropa ExtraDesbloqueable(Esta se añadirá como extra y será barata ya que será la tropa a distancia de esta raza, no reemplazará ninguna):Colmillar, Cerbero:Menos vida pero salen 3 por cada 1 que entrenas
      Querberos: cultistas del infierno-->Tropa ExtraDesbloqueable(Esta se añadirá como extra y será barata ya que será la tropa a distancia de esta raza, no reemplazará ninguna):BlodPum, AceiteQuePalma-->Demonio que tiene una habilidad usable que rocia aceite en area       delante y hace que sean más lentos.
      Sevix: extraterrestres-->Tropa ExtraDesbloqueable(Esta se añadirá como extra y será barata ya que será la tropa a distancia de esta raza, no reemplazará ninguna):Orbital, MiloBético:Perro grande de color verde y blanco que tiene un ladrido que stunea
- [ ] a qué unidad sustituye (soldado, lancero, arquero, jinete, galera… o las de cada raza); Las de cada raza
- [ ] en qué es mejor que ella (más vida, más ataque, otra arma…);
- [ ] aspecto: qué lleva para que se distinga. Adáptalos a lo que se describe

Los umbrales de respeto los pongo yo, para que al final del juego estén todos.

## 3. Decoraciones de la aldea
Añade objetos de decoración como murallas, y muchos objetos así para poder usar en el editor posteriormente
Estatuas, mascotas, fuentes, banderas… Solo adornan la aldea (docs/VILLAGE_DESIGN.md). Para cada una: qué es y de quién es el guiño.

- [ ] Estatuas (¿de quién?):
- [ ] Mascotas de la familia que se pasean por la aldea (nombre, animal, color):
    Milo: Perro Schnauzer color Sal y pimienta
    Karuna: Pastor Alemán
    Tritonman: Un triton que va de pie
    ChicoPercebe: Un percebe que va dando saltos
    Nero: Gato negro
    Gansito: Ganso que camina blanco
- [ ] Otras decoraciones (fuentes, banderas, carteles con nombres…):
Incluye todas las propuestas de decoraciones, cuantas más mejor

## 4. Mascotas

- [ ] **Mascotas de la familia:** nombre, animal y color. Pueden salir en la aldea, en las misiones (como animales del mapa) o como compañeras de un héroe.
Inclúyelas todas y únicamente Milo acompañará a Durotan, el resto de animales no acompañarán

## 5. Caras y retratos en pixel art

- [ ] **Quién tiene retrato:** los personajes de los diálogos y los héroes.
- [ ] **De qué foto o dibujo sale cada uno.**
- Formato: PNG en `public/retratos/` (`docs/EDITOR.md`, "Personajes y diálogos").

## 6. Voces

- [ ] **Quién graba a quién:** personaje y persona de la familia.
- Se graban en el editor, línea a línea, con "● Grabar" (`docs/EDITOR.md`, "Grabar las voces"). Si falta una, sale el subtítulo.| Que se puedan subir también archivos de voz por si acaso si?

## 7. Nombres con guiño

- [ ] **Tecnologías:** "Edad de Diamante serrano", armas y escudos de bronce, plata…; las de cada raza. El árbol de cada raza también está pendiente (ROADMAP, "Pendiente del autor").
- [ ] **Edificios de la aldea:** casa del héroe, mercado de abastecimiento, tiendas de guerra… si quieres otro nombre.
- [ ] **La aldea:** ¿tiene nombre?
- [ ] **Lugares de las misiones:** valles, ríos, colinas con nombre de sitios de la familia.

## 8. Chistes internos

- [ ] Frases, motes o momentos para los diálogos y cinemáticas de la campaña.| Esto lo haré yo manualmente en el editor

## 9. La historia de la campaña

- [ ] El argumento y sus misiones. La hace el autor en el editor: Archivo → Campañas… para ordenarlas y `node tools/campaigns/install.ts` para meterla en el juego (`docs/EDITOR.md`, "Campañas").
- [ ] Dónde van los pasos de aldea entre las misiones.
