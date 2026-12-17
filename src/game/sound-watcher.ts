import type { SoundTriggers } from '../data/audio';
import { isRanged } from '../sim/combat';
import type { Rules } from '../sim/rules';
import { buildingFootprint, footprintCenter } from '../sim/structures';
import type { Point, World } from '../sim/world';

/** Un sonido que toca por algo que ha pasado en la partida. */
export interface SoundCue {
  sound: string;
  /** Dónde ha pasado (casillas); sin sitio, se oye igual en todas partes (avisos). */
  at?: Point;
  /** Solo si pasa fuera de la pantalla: el aviso de que te atacan. */
  offscreen?: boolean;
}

interface UnitSeen {
  frame: number;
  owner: number;
  kind: string;
  x: number;
  y: number;
  damage: number;
  /** Recarga del ataque en curso, o -1 si no ataca. */
  cooldown: number;
  carried: number;
}

interface BuildingSeen {
  frame: number;
  owner: number;
  built: boolean;
  damage: number;
  x: number;
  y: number;
  /** Recarga del disparo (la torre), o -1 si no tiene a nadie a tiro. */
  cooldown: number;
}

/**
 * Mira la partida en cada fotograma y dice qué sonidos tocan comparando con el
 * anterior, como las flechas del dibujo: sin guardar nada nuevo en la partida.
 * La primera vez solo toma nota (al cargar no suena todo de golpe).
 */
export class SoundWatcher {
  private readonly units = new Map<number, UnitSeen>();
  private readonly buildings = new Map<number, BuildingSeen>();
  private techs = 0;
  private frame = 0;

  constructor(
    private readonly triggers: SoundTriggers,
    private readonly viewer: number,
  ) {}

  update(world: World, rules: Rules): SoundCue[] {
    const first = this.frame === 0;
    const frame = ++this.frame;
    const cues: SoundCue[] = [];
    let attacked: Point | null = null;

    for (const b of world.buildings) {
      const seen = this.buildings.get(b.id);
      const mine = b.owner === this.viewer;
      const cooldown = b.shot && b.shot.target !== 0 ? b.shot.cooldown : -1;
      if (!seen) {
        // Los edificios no se mueven: su centro se calcula una vez.
        const c = footprintCenter(buildingFootprint(rules, b));
        this.buildings.set(b.id, {
          frame,
          owner: b.owner,
          built: b.built,
          damage: b.damage,
          x: c.x,
          y: c.y,
          cooldown,
        });
        if (!first && mine && !b.built) cues.push({ sound: this.triggers.placed });
        continue;
      }
      if (mine && b.built && !seen.built) cues.push({ sound: this.triggers.built });
      if (mine && b.damage > seen.damage) attacked ??= { x: seen.x, y: seen.y };
      // La torre acaba de disparar: suena como una tropa a distancia.
      if (cooldown >= 0 && seen.cooldown >= 0 && cooldown > seen.cooldown) {
        cues.push({ sound: this.triggers.attack.ranged, at: { x: seen.x, y: seen.y } });
      }
      seen.frame = frame;
      seen.built = b.built;
      seen.damage = b.damage;
      seen.cooldown = cooldown;
    }

    for (const u of world.units) {
      const task = u.task;
      const cooldown = task?.type === 'attack' ? task.cooldown : -1;
      const carried = u.carry?.amount ?? 0;
      const seen = this.units.get(u.id);
      const mine = u.owner === this.viewer;
      if (!seen) {
        this.units.set(u.id, {
          frame,
          owner: u.owner,
          kind: u.kind,
          x: u.x,
          y: u.y,
          damage: u.damage,
          cooldown,
          carried,
        });
        if (!first && mine) cues.push({ sound: this.triggers.trained });
        continue;
      }
      // La recarga ha vuelto a empezar: acaba de golpear o de disparar.
      if (task?.type === 'attack' && task.phase === 'attacking' && seen.cooldown >= 0) {
        if (cooldown > seen.cooldown) {
          const sound = this.attackSound(rules, u.kind, task.target);
          cues.push({ sound, at: { x: u.x, y: u.y } });
        }
      }
      if (task?.type === 'gather' && task.phase === 'gathering' && carried > seen.carried) {
        const sound = this.triggers.gather[task.resource];
        if (sound) cues.push({ sound, at: { x: u.x, y: u.y } });
      }
      if (mine && u.damage > seen.damage) attacked ??= { x: u.x, y: u.y };
      seen.frame = frame;
      seen.x = u.x;
      seen.y = u.y;
      seen.damage = u.damage;
      seen.cooldown = cooldown;
      seen.carried = carried;
    }

    // Lo que ya no está: muertos y edificios destruidos.
    for (const [id, seen] of this.units) {
      if (seen.frame === frame) continue;
      this.units.delete(id);
      if (rules.units[seen.kind]?.hp) {
        cues.push({ sound: this.triggers.death, at: { x: seen.x, y: seen.y } });
      }
    }
    for (const [id, seen] of this.buildings) {
      if (seen.frame === frame) continue;
      this.buildings.delete(id);
      cues.push({ sound: this.triggers.destroyed, at: { x: seen.x, y: seen.y } });
    }

    if (attacked) cues.push({ sound: this.triggers.underAttack, at: attacked, offscreen: true });

    // Investigaciones y edades acabadas.
    const techs = world.players.find((p) => p.id === this.viewer)?.techs ?? [];
    if (!first) {
      const ages = new Set((rules.ages ?? []).map((a) => a.id));
      for (const tech of techs.slice(this.techs)) {
        cues.push({ sound: ages.has(tech) ? this.triggers.age : this.triggers.researched });
      }
    }
    this.techs = techs.length;
    return cues;
  }

  /** El golpe de cada uno: a distancia, contra un edificio, el suyo propio o uno cualquiera. */
  private attackSound(rules: Rules, kind: string, target: number): string {
    const attack = this.triggers.attack;
    const own = attack.kinds[kind];
    if (isRanged(rules, kind)) return own ?? attack.ranged;
    if (this.buildings.has(target)) return attack.building;
    return own ?? attack.melee;
  }
}
