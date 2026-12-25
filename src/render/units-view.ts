import { Container, Graphics, type Spritesheet } from 'pixi.js';
import { SIM_TICKS_PER_SECOND } from '../sim/constants';
import { isVisibleTo } from '../sim/fog';
import { HEAL_COOLDOWN } from '../sim/healing';
import { isHidden } from '../sim/status';
import { heightAt } from '../sim/terrain';
import type { Unit, World } from '../sim/world';
import { type Direction, directionFromVector } from './directions';
import { HealthBar } from './health-bar';
import { depthOf, mapToWorld } from './iso';
import { atlasMeta, LayeredSprite } from './layered-sprite';
import { selectionPulse, WARM_TINT } from './light';
import { SHADOW_ALPHA, UnitShadow } from './shadows';
import { strikePhase } from './strike';

export interface UnitLooks {
  /** Atlas por id de sprite. */
  sheets: Readonly<Record<string, Spritesheet>>;
  /** Id de sprite por tipo de unidad. */
  spriteOf: Readonly<Record<string, string>>;
  /** Color de equipo (#rrggbb) por jugador. */
  colorOf: Readonly<Record<number, string>>;
  /** Vida máxima por tipo de unidad (sin ella, no lleva barra de vida). */
  hpOf?: Readonly<Record<string, number>>;
  /** Lo que se agranda el dibujo de cada tipo de unidad (los héroes); sin él, 1. */
  scaleOf?: Readonly<Record<string, number>>;
  /** Radio de cada tipo de unidad en casillas (el tamaño de su sombra); sin él, 0,3. */
  radiusOf?: Readonly<Record<string, number>>;
  /**
   * Color del metal del equipo (#rrggbb) de las unidades de un tipo y un dueño,
   * según sus mejoras; null, el de siempre. Sin él, el equipo no cambia.
   */
  metalOf?: (owner: number, kind: string) => string | null;
  /** El escudo entero de una unidad (0 si no tiene: solo las razas con escudos). */
  shieldOf?: (unit: Unit) => number;
  /** Vida máxima de una unidad con su veteranía; sin él, la de `hpOf`. */
  maxHpOf?: (unit: Unit) => number;
  /** Rango de veteranía de una unidad (sus galones); sin él, ninguno. */
  rankOf?: (unit: Unit) => number;
  /**
   * Segundos de un golpe al siguiente por tipo de unidad: con ellos, el golpe
   * del dibujo cae cuando la simulación hace el daño.
   */
  reloadOf?: Readonly<Record<string, number>>;
  /** Pide un dibujo que aún no está cargado (la unidad sale cuando llegue). */
  request?: (spriteId: string) => void;
}

const RING_COLOR = 0xf1e6c4;
/** Tinte de las unidades con furia. */
const RAGE_TINT = 0xff6a5a;
/** Desde qué furia se tiñe: la de una habilidad sí; la de un aura, que dura siempre, no. */
const RAGE_TINT_FROM = 1.25;
/** Ancho de la barra de vida de una unidad (px de mundo). */
const BAR_WIDTH = 26;
/** Color de los galones de veteranía (el oro de la interfaz) y de su borde. */
const STRIPE_COLOR = 0xe8c060;
const STRIPE_EDGE = 0x2a1a08;
/** Lo que tarda en desvanecerse una unidad que desaparece (muerta o cazada), en ms. */
const FADE_MS = 600;
/** Píxeles de radio de sombra por casilla de radio de la unidad. */
const SHADOW_PER_TILE = 64;

interface Tracked {
  node: Container;
  /** Su sombra, en la capa de las sombras (debajo de todo); null si no hay esa capa. */
  shadow: UnitShadow | null;
  ring: Graphics;
  sprite: LayeredSprite;
  bar: HealthBar;
  /** Galones de veteranía, a la izquierda de la barra de vida. */
  stripes: Graphics;
  /** Rango con el que se pintaron los galones. */
  rank: number;
  facing: Direction;
  /** Dueño con el que se pintó (el ganado puede cambiar de dueño). */
  owner: number;
  /** Tipo con el que se pintó (un trigger la puede transformar en otra). */
  kind: string;
}

/**
 * Dibuja las unidades de la simulación, interpolando entre el tick anterior y
 * el actual, en una capa ordenada por profundidad (`layer`) que pueden
 * compartir con los edificios. Con `shadows`, cada una lleva su sombra en esa
 * capa, que va debajo de todas: la sombra de una nunca tapa a la de detrás.
 */
export class UnitsView {
  private readonly tracked = new Map<number, Tracked>();
  /** Tiempo que lleva dibujando (ms): para el brillo de lo elegido. */
  private clock = 0;
  /** Unidades que ya no están, desvaneciéndose (con su sombra): lo que les queda (ms). */
  private readonly fading = new Map<Pick<Tracked, 'node' | 'shadow'>, number>();

  constructor(
    private readonly looks: UnitLooks,
    private readonly layer: Container,
    private readonly shadows?: Container,
  ) {}

  /**
   * `alpha` en [0, 1): fracción del tick actual ya transcurrida.
   * `viewer`: jugador que mira; las unidades ajenas que no ve no se dibujan.
   * `selected`: unidades con anillo de selección.
   * `deltaMs`: tiempo desde el último dibujo (para desvanecer lo que desaparece).
   * `offstage`: unidades que no se dibujan (las que hace un actor de la cinemática).
   */
  sync(
    world: World,
    alpha: number,
    viewer?: number,
    selected?: { has(id: number): boolean },
    deltaMs = 0,
    offstage?: { has(id: number): boolean },
  ): void {
    this.clock += deltaMs;
    const pulse = selectionPulse(this.clock);
    for (const [gone, left] of this.fading) {
      const next = left - deltaMs;
      if (next <= 0) {
        gone.node.destroy({ children: true });
        gone.shadow?.destroy();
        this.fading.delete(gone);
      } else {
        gone.node.alpha = next / FADE_MS;
        if (gone.shadow) gone.shadow.alpha = (SHADOW_ALPHA * next) / FADE_MS;
        this.fading.set(gone, next);
      }
    }
    const alive = new Set<number>();
    // Una vez por dueño y tipo en cada dibujo: muchas unidades, pocas combinaciones.
    const metals = new Map<string, string | null>();
    const metalOf = this.looks.metalOf;
    for (const unit of world.units) {
      alive.add(unit.id);
      let entry = this.tracked.get(unit.id);
      if (entry && (entry.owner !== unit.owner || entry.kind !== unit.kind)) {
        entry.node.destroy({ children: true });
        entry.shadow?.destroy();
        this.tracked.delete(unit.id);
        entry = undefined;
      }
      if (!entry) {
        const spriteId = this.looks.spriteOf[unit.kind] ?? unit.kind;
        const sheet = this.looks.sheets[spriteId];
        if (!sheet) {
          this.looks.request?.(spriteId);
          continue;
        }
        const size = this.looks.scaleOf?.[unit.kind] ?? 1;
        const sprite = new LayeredSprite(
          sheet,
          spriteId,
          this.looks.colorOf[unit.owner] ?? '#ffffff',
          size,
        );
        // Anillo de selección: una elipse isométrica a los pies, debajo del sprite.
        // Con un brillo suave dentro, para que se vea bien sobre cualquier suelo.
        const ring = new Graphics()
          .ellipse(0, 0, 20, 10)
          .fill({ color: RING_COLOR, alpha: 0.18 })
          .ellipse(0, 0, 20, 10)
          .stroke({ width: 2, color: RING_COLOR });
        ring.visible = false;
        // Barra de vida justo encima de lo que se ve del sprite.
        const bar = new HealthBar(BAR_WIDTH);
        const meta = atlasMeta(sheet);
        bar.y = (meta.restTop ?? meta.bounds?.y ?? -60) * size - 8;
        const stripes = new Graphics();
        stripes.position.set(-BAR_WIDTH / 2 - 6, bar.y + 2);
        const node = new Container();
        node.addChild(ring, sprite, bar, stripes);
        // Al principio, de medio lado (unas a cada lado): de frente, un animal es solo un palo.
        const facing: Direction = unit.id % 2 === 0 ? 'SO' : 'SE';
        let shadow: UnitShadow | null = null;
        if (this.shadows) {
          const radius = this.looks.radiusOf?.[unit.kind] ?? 0.3;
          shadow = new UnitShadow(Math.min(48, Math.max(10, radius * SHADOW_PER_TILE)) * size);
          this.shadows.addChild(shadow);
        }
        entry = {
          node,
          shadow,
          ring,
          sprite,
          bar,
          stripes,
          rank: 0,
          facing,
          owner: unit.owner,
          kind: unit.kind,
        };
        this.tracked.set(unit.id, entry);
        this.layer.addChild(node);
      }

      if (metalOf) {
        const key = `${unit.owner}/${unit.kind}`;
        let color = metals.get(key);
        if (color === undefined) {
          color = metalOf(unit.owner, unit.kind);
          metals.set(key, color);
        }
        entry.sprite.setMetal(color);
      }

      const x = unit.px + (unit.x - unit.px) * alpha;
      const y = unit.py + (unit.y - unit.py) * alpha;
      // Escondida (en un edificio enemigo): el rival no la ve; su dueño, medio transparente.
      const hidden = isHidden(unit);
      entry.node.visible =
        !offstage?.has(unit.id) &&
        (viewer === undefined ||
          unit.owner === viewer ||
          (isVisibleTo(world, viewer, x, y) && !hidden));
      entry.sprite.alpha = hidden ? 0.45 : 1;
      // Con furia (Titoh, el canto de LaYahYah), en rojo.
      entry.sprite.setTint(
        unit.effects.some((e) => e.type === 'rage' && e.amount >= RAGE_TINT_FROM)
          ? RAGE_TINT
          : WARM_TINT,
      );
      const p = mapToWorld(x, y, heightAt(world.map, x, y));
      entry.node.position.set(Math.round(p.x), Math.round(p.y));
      entry.node.zIndex = depthOf(x, y);
      if (entry.shadow) {
        entry.shadow.visible = entry.node.visible;
        entry.shadow.alpha = hidden ? SHADOW_ALPHA * 0.45 : SHADOW_ALPHA;
        entry.shadow.position.set(Math.round(p.x), Math.round(p.y));
      }
      entry.ring.visible = selected?.has(unit.id) ?? false;
      if (entry.ring.visible) entry.ring.alpha = pulse;
      const hp = this.looks.hpOf?.[unit.kind]
        ? (this.looks.maxHpOf?.(unit) ?? this.looks.hpOf[unit.kind]!)
        : 0;
      const rank = this.looks.rankOf?.(unit) ?? 0;
      if (rank !== entry.rank) {
        drawStripes(entry.stripes, rank);
        entry.rank = rank;
      }
      const shield = this.looks.shieldOf?.(unit) ?? 0;
      entry.bar.update(
        hp > 0 ? 1 - unit.damage / hp : 1,
        hp > 0 && (unit.damage > 0 || unit.shieldLost > 0 || entry.ring.visible),
        shield > 0 ? 1 - unit.shieldLost / shield : undefined,
      );

      const dx = unit.x - unit.px;
      const dy = unit.y - unit.py;
      if (dx !== 0 || dy !== 0) {
        const screen = mapToWorld(dx, dy);
        entry.facing = directionFromVector(screen.x, screen.y);
        entry.sprite.play('andar', entry.facing);
      } else if (attacking(unit)) {
        // Golpeando: mirando al objetivo; sin animación de atacar, la de trabajar.
        const screen = mapToWorld(unit.task!.x - unit.x, unit.task!.y - unit.y);
        entry.facing = directionFromVector(screen.x, screen.y);
        const anim = ['atacar', 'trabajar'].find((a) => entry.sprite.has(a)) ?? 'reposo';
        const hit = entry.sprite.hitOf(anim);
        const reload = this.looks.reloadOf?.[unit.kind];
        if (hit === undefined || reload === undefined) {
          entry.sprite.play(anim, entry.facing);
        } else {
          const toHit = (attackCooldown(unit) - alpha) / SIM_TICKS_PER_SECOND;
          const length = entry.sprite.lengthOf(anim);
          entry.sprite.pose(anim, entry.facing, strikePhase(toHit, reload, length, hit));
        }
      } else if (healing(unit) && entry.sprite.has('atacar')) {
        // Curando (el sanador entre cura y cura): el gesto de atacar, mirando adonde miraba.
        entry.sprite.play('atacar', entry.facing);
      } else if (working(unit) && entry.sprite.has('trabajar')) {
        // Recogiendo o construyendo: mirando al recurso o al edificio.
        const screen = mapToWorld(unit.task!.x - unit.x, unit.task!.y - unit.y);
        entry.facing = directionFromVector(screen.x, screen.y);
        entry.sprite.play('trabajar', entry.facing);
      } else {
        entry.sprite.play('reposo', entry.facing);
      }
      entry.shadow?.follow(entry.sprite);
    }

    for (const [id, entry] of this.tracked) {
      if (alive.has(id)) continue;
      // Ya no está (muerta o cazada): se desvanece donde estaba, sin anillo ni barra.
      entry.ring.visible = false;
      entry.bar.visible = false;
      this.fading.set(entry, FADE_MS);
      this.tracked.delete(id);
    }
  }
}

/** ¿Está golpeando a su objetivo? */
function attacking(unit: Unit): boolean {
  return unit.task?.type === 'attack' && unit.task.phase === 'attacking';
}

/** Ticks que le faltan para su siguiente golpe. */
function attackCooldown(unit: Unit): number {
  return unit.task?.type === 'attack' ? unit.task.cooldown : 0;
}

/** ¿Acaba de curar a alguien (le queda recarga)? */
function healing(unit: Unit): boolean {
  return (unit.cooldowns[HEAL_COOLDOWN] ?? 0) > 0;
}

/** ¿Está trabajando en su sitio (recogiendo o construyendo)? */
function working(unit: Unit): boolean {
  const task = unit.task;
  return task?.type === 'gather' ? task.phase === 'gathering' : task?.phase === 'building';
}

/**
 * Galones de veteranía: uno por rango, en V y uno encima de otro, dorados con
 * borde oscuro para que se vean sobre cualquier suelo.
 */
function drawStripes(g: Graphics, rank: number): void {
  g.clear();
  for (let k = 0; k < rank; k++) {
    const y = -k * 3.5;
    const points = [-3, y - 1.5, 0, y + 1.5, 3, y - 1.5];
    g.poly(points, false).stroke({ width: 3, color: STRIPE_EDGE, cap: 'round', join: 'round' });
    g.poly(points, false).stroke({ width: 1.5, color: STRIPE_COLOR, cap: 'round', join: 'round' });
  }
}
