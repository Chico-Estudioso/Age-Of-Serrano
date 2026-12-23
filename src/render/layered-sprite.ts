import { AnimatedSprite, Container, type Spritesheet, type Texture } from 'pixi.js';
import { type Direction, resolveDirection } from './directions';

/** Metadatos propios que tools/art/postprocess.py añade al atlas. */
export interface AtlasMeta {
  directions: string[];
  mirrored: Record<string, string>;
  fps: Record<string, number>;
  /** En qué parte (de 0 a 1) de cada animación de golpear cae el golpe. */
  hits?: Record<string, number>;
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
  /** Sprites creados: reparte por dónde empieza cada uno sus animaciones. */
  private static created = 0;
  private readonly base: AnimatedSprite;
  private readonly team: AnimatedSprite;
  private readonly metal: AnimatedSprite | null;
  private readonly meta: AtlasMeta;
  private current = '';
  private anim = '';
  /** Parada en el fotograma que se le pide (`pose`), en vez de reproduciéndose. */
  private posed = false;
  /** Por dónde empieza (0 a 1) lo que se repite: si no, todas irían al mismo paso. */
  private readonly offset = (LayeredSprite.created++ * 0.618) % 1;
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

  /** Lo que dura una animación, en segundos. */
  lengthOf(anim: string): number {
    const frames = this.texturesFor(anim, this.meta.directions[0] ?? '').base.length;
    return frames / (this.meta.fps[anim] ?? 8);
  }

  /** En qué parte (de 0 a 1) de una animación cae el golpe; undefined si no lo dice. */
  hitOf(anim: string): number | undefined {
    return this.meta.hits?.[anim];
  }

  /**
   * Reproduce una animación mirando hacia `direction` (8 direcciones de
   * pantalla). Al girar sin cambiar de animación sigue por el fotograma que iba.
   */
  play(anim: string, direction: Direction): void {
    const same = anim === this.anim;
    const frame = this.base.currentFrame;
    if (!this.show(anim, direction) && !this.posed) return;
    this.posed = false;
    // El gesto de golpear empieza por el principio; lo demás, cada una por un sitio.
    const from = anim === 'atacar' ? 0 : Math.floor(this.offset * this.base.totalFrames);
    const speed = (this.meta.fps[anim] ?? 8) / 60;
    for (const sprite of this.layers()) {
      sprite.animationSpeed = speed;
      sprite.gotoAndPlay(same ? frame : from);
    }
  }

  /** Enseña un momento (de 0 a 1) de una animación, sin reproducirla. */
  pose(anim: string, direction: Direction, phase: number): void {
    this.show(anim, direction);
    this.posed = true;
    const total = this.base.totalFrames;
    const frame = Math.min(total - 1, Math.max(0, Math.floor(phase * total)));
    for (const sprite of this.layers()) sprite.gotoAndStop(frame);
  }

  /** Pone los fotogramas de una animación y una dirección; false si ya los tenía. */
  private show(anim: string, direction: Direction): boolean {
    const resolved = resolveDirection(direction, this.meta.directions, this.meta.mirrored);
    this.scale.set(resolved.flip ? -this.size : this.size, this.size);
    const key = `${anim}/${resolved.direction}`;
    if (key === this.current) return false;
    this.current = key;
    this.anim = anim;
    const textures = this.texturesFor(anim, resolved.direction);
    this.base.textures = textures.base;
    this.team.textures = textures.team;
    if (this.metal && textures.metal) this.metal.textures = textures.metal;
    return true;
  }

  private layers(): AnimatedSprite[] {
    return this.metal ? [this.base, this.team, this.metal] : [this.base, this.team];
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
