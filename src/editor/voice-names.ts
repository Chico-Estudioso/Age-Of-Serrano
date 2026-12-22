/**
 * Los nombres de las voces de un diálogo (o de una cinemática). Cada grabación va
 * por el nombre de su línea, así que un nombre no puede pasar de una frase a otra:
 * la segunda sonaría con la voz de la primera. Sin importar nada: lo usan también
 * los scripts que sacan los mapas (tools/campaign-maps/sketch.ts).
 */
const MAX_NAME = 60;

/** Ese nombre o, si ya es de otra línea, el primero libre: `…-02`, `…-02-2`, `…-02-3`. */
export function freeName(base: string, taken: ReadonlySet<string>): string {
  let name = base.slice(0, MAX_NAME);
  for (let n = 2; taken.has(name); n++) {
    const end = `-${n}`;
    name = `${base.slice(0, MAX_NAME - end.length)}${end}`;
  }
  return name;
}

interface Line {
  text: string;
  audio?: string | null;
}

/**
 * Los nombres de voz de unas líneas al cambiar el diálogo. La que no trae el suyo
 * se queda con el que tenía esa misma frase antes, aunque se haya movido; si no
 * estaba, con el de la que ocupaba su sitio (la han corregido), salvo que ya sea
 * de otra. Las que quedan en null son nuevas.
 */
export function carryNames(lines: readonly Line[], before: readonly Line[]): (string | null)[] {
  const names = lines.map((l) => l.audio ?? null);
  const own = new Set(names.filter((n) => n !== null));
  lines.forEach((line, k) => {
    if (names[k] !== null) return;
    const same =
      before[k]?.text === line.text
        ? before[k]
        : before.find((l) => l.audio && l.text === line.text);
    if (same?.audio && !own.has(same.audio)) names[k] = same.audio;
  });
  const used = new Set(names.filter((n) => n !== null));
  lines.forEach((_, k) => {
    const name = before[k]?.audio;
    if (names[k] !== null || !name || used.has(name)) return;
    names[k] = name;
    used.add(name);
  });
  return names;
}
