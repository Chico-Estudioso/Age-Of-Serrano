import { AnimatedSprite, Container, type Spritesheet, type Texture } from 'pixi.js';
import { type Direction, resolveDirection } from './directions';

/** Metadatos propios que tools/art/postprocess.py añade al atlas. */
export interface AtlasMeta {
  directions: string[];
  mirrored: Record<string, string>;
  fps: Record<string, number>;
  /** Lo que se ve en algún fotograma, respecto al punto de apoyo (px). */
  bounds?: { x: number; y: number; w: number; h: number };
  /** Arriba de lo que se ve en reposo (px desde el punto de apoyo, negativo hacia arriba). */
  restTop?: number;
}

export function atlasMeta(sheet: Spritesheet): AtlasMeta {
  return sheet.data.meta as unknown as AtlasMeta;
}

/**
 * Sprite de dos capas sincronizadas: la base y la capa de equipo (gris)
 * teñida con el color del jugador. Elige dirección y refleja si hace falta.
 */
export class LayeredSprite extends Container {
  private readonly base: AnimatedSprite;
  private readonly team: AnimatedSprite;
  private readonly meta: AtlasMeta;
  private current = '';

  constructor(
    private readonly sheet: Spritesheet,
    private readonly assetId: string,
    teamColor: string,
  ) {
    super();
    this.meta = atlasMeta(sheet);
    const placeholder = this.texturesFor(
      Object.keys(this.meta.fps)[0] ?? '',
      this.meta.directions[0] ?? '',
    );
    this.base = new AnimatedSprite({ textures: placeholder.base, updateAnchor: true });
    this.team = new AnimatedSprite({ textures: placeholder.team, updateAnchor: true });
    this.team.tint = teamColor;
    this.addChild(this.base, this.team);
  }

  /** ¿Tiene el atlas esta animación? */
  has(anim: string): boolean {
    return anim in this.meta.fps;
  }

  /** Reproduce una animación mirando hacia `direction` (8 direcciones de pantalla). */
  play(anim: string, direction: Direction): void {
    const resolved = resolveDirection(direction, this.meta.directions, this.meta.mirrored);
    this.scale.x = resolved.flip ? -1 : 1;
    const key = `${anim}/${resolved.direction}`;
    if (key === this.current) return;
    this.current = key;

    const textures = this.texturesFor(anim, resolved.direction);
    const speed = (this.meta.fps[anim] ?? 8) / 60;
    for (const [sprite, frames] of [
      [this.base, textures.base],
      [this.team, textures.team],
    ] as const) {
      sprite.textures = frames;
      sprite.animationSpeed = speed;
      sprite.gotoAndPlay(0);
    }
  }

  private texturesFor(anim: string, direction: string): { base: Texture[]; team: Texture[] } {
    const key = `${this.assetId}/${anim}/${direction}`;
    const base = this.sheet.animations[key];
    const team = this.sheet.animations[`${key}/equipo`];
    if (!base || !team) throw new Error(`El atlas no tiene la animación ${key}`);
    return { base, team };
  }
}
