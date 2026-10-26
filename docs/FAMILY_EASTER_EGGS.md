# Guiños familiares y contenido con nombre propio

Todo lo que pone el autor, con guiños a la familia, y dónde va en el juego. Rellena lo que quieras debajo de cada apartado, a mano o en una lista. Con eso se mete en el juego por datos, sin tocar código.

Las casillas `[ ]` son lo que falta; márcalas `[x]` cuando esté.

## 1. Héroes y villanos

- [ ] **Héroes:** nombre, de qué raza son, cómo son (aspecto, arma) y su habilidad. Van en la Fase 4 ("Héroes con habilidades"), que espera este diseño.
- [ ] **Villanos de la campaña:** nombre y quién son.
- Dónde van: en las misiones (`src/data/characters.json`, retrato y nombre en los diálogos) y en las unidades del juego.

## 2. Personajes que se desbloquean con respeto

Unidades especiales que sustituyen a otra al entrenar (docs/VILLAGE_DESIGN.md, apartado 6). Para cada uno:

- [ ] nombre (con guiño, si quieres);
- [ ] a qué unidad sustituye (soldado, lancero, arquero, jinete, galera… o las de cada raza);
- [ ] en qué es mejor que ella (más vida, más ataque, otra arma…);
- [ ] aspecto: qué lleva para que se distinga.

Los umbrales de respeto los pongo yo, para que al final del juego estén todos.

## 3. Decoraciones de la aldea

Estatuas, mascotas, fuentes, banderas… Solo adornan la aldea (docs/VILLAGE_DESIGN.md). Para cada una: qué es y de quién es el guiño.

- [ ] Estatuas (¿de quién?):
- [ ] Mascotas de la familia que se pasean por la aldea (nombre, animal, color):
- [ ] Otras decoraciones (fuentes, banderas, carteles con nombres…):

## 4. Mascotas

- [ ] **Mascotas de la familia:** nombre, animal y color. Pueden salir en la aldea, en las misiones (como animales del mapa) o como compañeras de un héroe.

## 5. Caras y retratos en pixel art

- [ ] **Quién tiene retrato:** los personajes de los diálogos y los héroes.
- [ ] **De qué foto o dibujo sale cada uno.**
- Formato: PNG en `public/retratos/` (`docs/EDITOR.md`, "Personajes y diálogos").

## 6. Voces

- [ ] **Quién graba a quién:** personaje y persona de la familia.
- Se graban en el editor, línea a línea, con "● Grabar" (`docs/EDITOR.md`, "Grabar las voces"). Si falta una, sale el subtítulo.

## 7. Nombres con guiño

- [ ] **Tecnologías:** "Edad de Diamante serrano", armas y escudos de bronce, plata…; las de cada raza. El árbol de cada raza también está pendiente (ROADMAP, "Pendiente del autor").
- [ ] **Edificios de la aldea:** casa del héroe, mercado de abastecimiento, tiendas de guerra… si quieres otro nombre.
- [ ] **La aldea:** ¿tiene nombre?
- [ ] **Lugares de las misiones:** valles, ríos, colinas con nombre de sitios de la familia.

## 8. Chistes internos

- [ ] Frases, motes o momentos para los diálogos y cinemáticas de la campaña.

## 9. La historia de la campaña

- [ ] El argumento y sus misiones. La hace el autor en el editor: Archivo → Campañas… para ordenarlas y `node tools/campaigns/install.ts` para meterla en el juego (`docs/EDITOR.md`, "Campañas").
- [ ] Dónde van los pasos de aldea entre las misiones.
