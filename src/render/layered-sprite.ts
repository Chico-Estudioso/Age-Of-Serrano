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
 * Sprite de capas sincronizadas: la base y la capa de equipo (gris) teñida con
 * el color del jugador. Si el atlas la tiene, también la de metal (armas,
 * escudos), que se tiñe con el material de las mejoras y solo se ve con una.
 * Elige dirección y refleja si hace falta.
 */
export class LayeredSprite extends Container {
  private readonly base: AnimatedSprite;
  private readonly team: AnimatedSprite;
  private readonly metal: AnimatedSprite | null;
  private readonly meta: AtlasMeta;
  private current = '';
  private metalColor: string | null = null;
  private baseTint = 0xffffff;

  constructor(
    private readonly sheet: Spritesheet,
    private readonly assetId: string,
    teamColor: string,
    /** Lo que se agranda el dibujo (los héroes). */
    private readonly size = 1,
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
    this.metal = placeholder.metal
      ? new AnimatedSprite({ textures: placeholder.metal, updateAnchor: true })
      : null;
    this.addChild(this.base, this.team);
    if (this.metal) {
      this.metal.visible = false;
      this.addChild(this.metal);
    }
  }

  /** Tiñe el dibujo (por ejemplo, de rojo con furia); blanco, como es. */
  setTint(color: number): void {
    if (color === this.baseTint) return;
    this.baseTint = color;
    this.base.tint = color;
  }

  /** Color del material del equipo (#rrggbb), o null para el metal de siempre. */
  setMetal(color: string | null): void {
    if (!this.metal || color === this.metalColor) return;
    this.metalColor = color;
    this.metal.visible = color !== null;
    if (color !== null) this.metal.tint = color;
  }

  /** Los fotogramas que enseña ahora la base y la capa de equipo (no se pisan): su silueta. */
  silhouette(): readonly [Texture, Texture] {
    return [this.base.texture, this.team.texture];
  }

  /** ¿Tiene el atlas esta animación? */
  has(anim: string): boolean {
    return anim in this.meta.fps;
  }

  /** Reproduce una animación mirando hacia `direction` (8 direcciones de pantalla). */
  play(anim: string, direction: Direction): void {
    const resolved = resolveDirection(direction, this.meta.directions, this.meta.mirrored);
    this.scale.set(resolved.flip ? -this.size : this.size, this.size);
    const key = `${anim}/${resolved.direction}`;
    if (key === this.current) return;
    this.current = key;

    const textures = this.texturesFor(anim, resolved.direction);
    const speed = (this.meta.fps[anim] ?? 8) / 60;
    const layers: [AnimatedSprite, Texture[]][] = [
      [this.base, textures.base],
      [this.team, textures.team],
    ];
    if (this.metal && textures.metal) layers.push([this.metal, textures.metal]);
    for (const [sprite, frames] of layers) {
      sprite.textures = frames;
      sprite.animationSpeed = speed;
      sprite.gotoAndPlay(0);
    }
  }

  private texturesFor(
    anim: string,
    direction: string,
  ): { base: Texture[]; team: Texture[]; metal?: Texture[] } {
    const key = `${this.assetId}/${anim}/${direction}`;
    const base = this.sheet.animations[key];
    const team = this.sheet.animations[`${key}/equipo`];
    if (!base || !team) throw new Error(`El atlas no tiene la animación ${key}`);
    const metal = this.sheet.animations[`${key}/metal`];
    return metal ? { base, team, metal } : { base, team };
  }
}
