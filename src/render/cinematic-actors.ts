import { Container, type Spritesheet } from 'pixi.js';
import { heightAt, type MapState } from '../sim/terrain';
import { directionFromVector } from './directions';
import { depthOf, mapToWorld } from './iso';
import { LayeredSprite } from './layered-sprite';

/** Lo que hace falta de un actor para dibujarlo (src/game/cinematic.ts). */
export interface ActorLook {
  id: string;
  kind: string;
  team: string;
  x: number;
  y: number;
  visible: boolean;
  anim: string;
  dx: number;
  dy: number;
}

/**
 * Los actores de una cinemática: sprites de unidad que no son de la
 * simulación, en la misma capa ordenada por profundidad que las unidades.
 */
export class CinematicActors {
  private readonly sprites = new Map<string, LayeredSprite>();

  constructor(
    private readonly layer: Container,
    private readonly sheets: Readonly<Record<string, Spritesheet>>,
    /** Id de sprite por tipo de unidad. */
    private readonly spriteOf: Readonly<Record<string, string>>,
    /** Color (#rrggbb) de cada equipo. */
    private readonly teamColor: Readonly<Record<string, string>>,
    /** Pide un dibujo que aún no está cargado (el actor sale cuando llegue). */
    private readonly request: (spriteId: string) => void = () => {},
  ) {}

  sync(actors: readonly ActorLook[], map: MapState): void {
    for (const a of actors) {
      let sprite = this.sprites.get(a.id);
      if (!sprite) {
        const spriteId = this.spriteOf[a.kind] ?? a.kind;
        const sheet = this.sheets[spriteId];
        if (!sheet) {
          this.request(spriteId);
          continue;
        }
        sprite = new LayeredSprite(sheet, spriteId, this.teamColor[a.team] ?? '#ffffff');
        this.sprites.set(a.id, sprite);
        this.layer.addChild(sprite);
      }
      sprite.visible = a.visible;
      const p = mapToWorld(a.x, a.y, heightAt(map, a.x, a.y));
      sprite.position.set(Math.round(p.x), Math.round(p.y));
      sprite.zIndex = depthOf(a.x, a.y);
      const facing = mapToWorld(a.dx, a.dy);
      // Sin esa animación en su atlas, quieto.
      sprite.play(sprite.has(a.anim) ? a.anim : 'reposo', directionFromVector(facing.x, facing.y));
    }
  }

  /** Quita todos los actores (al acabar la cinemática). */
  clear(): void {
    for (const sprite of this.sprites.values()) sprite.destroy({ children: true });
    this.sprites.clear();
  }
}
