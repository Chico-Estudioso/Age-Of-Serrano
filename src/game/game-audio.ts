import type { AudioData } from '../data/audio';
import { MusicPlayer } from '../audio/music';
import { Synth } from '../audio/synth';
import type { Volumes } from '../audio/volume';
import type { Rules } from '../sim/rules';
import type { Outcome } from '../sim/outcome';
import type { World } from '../sim/world';
import type { MoveMarker } from './controller';
import { SoundWatcher } from './sound-watcher';

/** Cuánto se oye y por qué lado lo que pasa en un punto de la pantalla. */
export interface SpatialMix {
  gain: number;
  pan: number;
}

/** Lo que se oye de la partida: dónde cae cada punto en la pantalla y si se ve. */
export interface AudioView {
  width: number;
  height: number;
  /** Punto de la pantalla de un punto del mapa (casillas). */
  toScreen(x: number, y: number): { x: number; y: number };
  /** Si el jugador lo ve (la niebla). */
  visible(x: number, y: number): boolean;
}

/** Fuera de la pantalla se sigue oyendo un poco, hasta este margen (parte del ancho). */
const MARGIN = 0.25;
/** Lo más a un lado que suena algo. */
const MAX_PAN = 0.6;
/** Cuándo empieza la música tras empezar la partida (s). */
const MUSIC_DELAY = 0.5;

/**
 * Volumen y lado de un punto de la pantalla: a tope dentro, bajando hasta nada a
 * un cuarto de pantalla fuera; null si no se oye.
 */
export function spatialMix(
  sx: number,
  sy: number,
  width: number,
  height: number,
): SpatialMix | null {
  const mx = width * MARGIN;
  const my = height * MARGIN;
  const dx = sx < 0 ? -sx : sx > width ? sx - width : 0;
  const dy = sy < 0 ? -sy : sy > height ? sy - height : 0;
  const gain = Math.min(1 - dx / mx, 1 - dy / my);
  if (gain <= 0) return null;
  const pan = Math.min(Math.max((sx / width) * 2 - 1, -1), 1) * MAX_PAN;
  return { gain, pan };
}

/**
 * Sonido de la partida: efectos de lo que pasa (y se ve), de la interfaz y de los
 * avisos, y la música. Cada efecto respeta su espera para no saturar.
 */
export class GameAudio {
  private readonly synth: Synth;
  private readonly watcher: SoundWatcher;
  private readonly music: MusicPlayer;
  private readonly lastPlayed = new Map<string, number>();
  private readonly heardMarkers = new WeakSet<MoveMarker>();
  private selected = new Set<number>();

  constructor(
    ctx: BaseAudioContext,
    private readonly data: AudioData,
    viewer: number,
    volumes: Volumes,
  ) {
    this.synth = new Synth(ctx, volumes);
    this.watcher = new SoundWatcher(data.triggers, viewer);
    this.music = new MusicPlayer(data.music, (note) =>
      this.synth.play(note.instrument.layers, 'music', {
        when: note.when,
        pitch: note.pitch,
        gain: note.gain,
        sustain: note.instrument.sustain ? note.length : undefined,
      }),
    );
    this.music.start(this.synth.now + MUSIC_DELAY);
  }

  /** Sonidos que han empezado a sonar, música incluida (para los tests e2e). */
  get played(): number {
    return this.synth.played;
  }

  setVolumes(v: Volumes): void {
    this.synth.setVolumes(v);
  }

  /** Un efecto por su id, con su volumen, su variación de tono y su espera. */
  cue(id: string, mix: SpatialMix = { gain: 1, pan: 0 }): boolean {
    const sound = this.data.sounds[id];
    if (!sound) return false;
    const now = this.synth.now;
    const last = this.lastPlayed.get(id);
    if (last !== undefined && now - last < sound.cooldown) return false;
    const cents = sound.vary * (Math.random() * 2 - 1);
    const played = this.synth.play(sound.layers, 'effects', {
      gain: sound.volume * mix.gain,
      pan: mix.pan,
      pitch: 2 ** (cents / 1200),
    });
    if (played) this.lastPlayed.set(id, now);
    return played;
  }

  /** Un botón de la interfaz. */
  button(): void {
    this.cue(this.data.triggers.button);
  }

  /** Un objetivo de la misión cumplido. */
  objective(): void {
    this.cue(this.data.triggers.objective);
  }

  /** Lo de cada fotograma: lo que pasa en la partida, la selección, las órdenes y la música. */
  update(
    world: World,
    rules: Rules,
    view: AudioView,
    selection: readonly number[],
    markers: readonly MoveMarker[],
  ): void {
    const t = this.data.triggers;
    for (const cue of this.watcher.update(world, rules)) {
      if (!cue.at) {
        this.cue(cue.sound);
        continue;
      }
      const p = view.toScreen(cue.at.x, cue.at.y);
      const mix = spatialMix(p.x, p.y, view.width, view.height);
      if (cue.offscreen) {
        // El aviso solo hace falta si no se está viendo.
        if (!mix || mix.gain < 1) this.cue(cue.sound);
      } else if (mix && view.visible(cue.at.x, cue.at.y)) {
        this.cue(cue.sound, mix);
      }
    }

    // Algo nuevo elegido (no cuando sale de la selección porque muere).
    let added = false;
    for (const id of selection) if (!this.selected.has(id)) added = true;
    if (added || selection.length !== this.selected.size) this.selected = new Set(selection);
    if (added) this.cue(t.select);

    for (const marker of markers) {
      if (this.heardMarkers.has(marker)) continue;
      this.heardMarkers.add(marker);
      this.cue(marker.attack ? t.attackOrder : t.order);
    }

    this.music.update(this.synth.now);
  }

  /** Final de la partida: calla la música y suena la victoria o la derrota. */
  end(outcome: Outcome): void {
    this.music.stop();
    this.cue(outcome === 'victoria' ? this.data.triggers.victory : this.data.triggers.defeat);
  }

  /** Para la música (una cinemática que la quiere callada). */
  stopMusic(): void {
    this.music.stop();
  }

  /** Sigue la música (al seguir mirando tras el final). */
  resumeMusic(): void {
    if (!this.music.playing) this.music.start(this.synth.now + MUSIC_DELAY);
  }
}
