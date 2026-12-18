import type { AudioData } from '../data/audio';
import { MusicPlayer } from '../audio/music';
import { Synth } from '../audio/synth';
import { TrackPlayer, type TrackSlot } from '../audio/track-player';
import type { Volumes } from '../audio/volume';
import { copyMusicState, type MusicState, sameMusic } from '../sim/music';
import type { Rules } from '../sim/rules';
import type { Outcome } from '../sim/outcome';
import type { World } from '../sim/world';
import type { MoveMarker } from './controller';
import { CINEMATIC_TRACK_END } from './cinematic';
import { SoundWatcher } from './sound-watcher';

/**
 * Las pistas de música: dónde suenan (sus `<audio>`, por el bus de la música) y
 * de dónde salen. Las dos primeras ranuras son de la misión; las dos siguientes,
 * de las cinemáticas (así la de la misión sigue donde iba al acabar).
 */
export interface GameTracks {
  slots(musicBus: AudioNode): TrackSlot[];
  /** Dirección de una pista: la subida al navegador o la de `public/musica/`. */
  url(track: string): string;
}

/** Lo que hace hablar a alguien: los diálogos de la misión o las cinemáticas. */
export type VoiceSource = 'dialog' | 'cinematic';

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
  private readonly tracks: TrackPlayer | null;
  /** La música propia de las cinemáticas, y el volumen al que se puso. */
  private readonly cinematicTracks: TrackPlayer | null;
  private cinematicVolume = 0;
  /** La música de la partida que ya se ha puesto (null: todavía ninguna). */
  private applied: MusicState | null = null;
  /** Callada por una cinemática o por el final: no suena hasta `resumeMusic`. */
  private held = false;
  /** La pista no se ha podido cargar: suena la del juego en su lugar. */
  private fallback = false;
  /** Lo que tiene una voz sonando ahora (la música está baja mientras haya algo). */
  private readonly speaking = new Set<VoiceSource>();
  private readonly lastPlayed = new Map<string, number>();
  private readonly heardMarkers = new WeakSet<MoveMarker>();
  private selected = new Set<number>();

  constructor(
    ctx: BaseAudioContext,
    private readonly data: AudioData,
    viewer: number,
    volumes: Volumes,
    private readonly trackSource: GameTracks | null = null,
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
    const slots = trackSource?.slots(this.synth.musicBus) ?? [];
    this.tracks =
      slots.length > 0 ? new TrackPlayer(ctx, slots.slice(0, 2), () => this.trackFailed()) : null;
    this.cinematicTracks = slots.length > 2 ? new TrackPlayer(ctx, slots.slice(2, 4)) : null;
  }

  /** La música propia de la cinemática que se ve (para los tests e2e): `nada` o `pista:<dirección>`. */
  get cinematicMusicNow(): string {
    const url = this.cinematicTracks?.playing;
    return url ? `pista:${url}` : 'nada';
  }

  /** Pone la música propia de una cinemática (o ninguna); a cada instante, su volumen. */
  cinematicTrack(track: string | null, volume: number, fade: number): void {
    const player = this.cinematicTracks;
    if (!player || !this.trackSource) return;
    const url = track === null ? null : this.trackSource.url(track);
    if (url !== player.playing) {
      if (url === null) player.stop(fade);
      else player.play(url, volume, fade);
      this.cinematicVolume = volume;
      return;
    }
    // Los tramos y las voces la mueven poco a poco: solo cuando cambia de verdad.
    if (url !== null && Math.abs(volume - this.cinematicVolume) > 0.002) {
      player.play(url, volume, 0);
      this.cinematicVolume = volume;
    }
  }

  /** Acaba la música de la cinemática: se va en un segundo. */
  endCinematicTrack(): void {
    this.cinematicTracks?.stop(CINEMATIC_TRACK_END);
  }

  /** Lo que suena de música (para los tests e2e): `juego`, `nada` o `pista:<dirección>`. */
  get musicNow(): string {
    const c = this.applied?.choice;
    if (this.held) return 'nada';
    if (c?.kind === 'track' && this.tracks && !this.fallback) return `pista:${this.tracks.playing}`;
    if (c?.kind === 'silence') return 'nada';
    return this.music.playing ? 'juego' : 'nada';
  }

  /** Sonidos que han empezado a sonar, música incluida (para los tests e2e). */
  get played(): number {
    return this.synth.played;
  }

  setVolumes(v: Volumes): void {
    this.synth.setVolumes(v);
  }

  /** La música está baja porque habla alguien (para los tests e2e). */
  get musicDucked(): boolean {
    return this.speaking.size > 0;
  }

  /**
   * Empieza (`true`) o acaba (`false`) la voz de un diálogo o de una cinemática:
   * mientras suene alguna, toda la música baja mucho. Decirlo dos veces no cambia nada.
   */
  voice(source: VoiceSource, on: boolean): void {
    const before = this.speaking.size > 0;
    if (on) this.speaking.add(source);
    else this.speaking.delete(source);
    const now = this.speaking.size > 0;
    if (now !== before) this.synth.duckMusic(now);
  }

  /** La voz de la línea de una cinemática. */
  cinematicVoice(on: boolean): void {
    this.voice('cinematic', on);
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

    const wanted = world.music;
    const applied = this.applied;
    if (!applied || applied.tick !== wanted.tick || !sameMusic(applied.choice, wanted.choice)) {
      this.applyMusic(wanted, applied === null);
    }
    this.music.update(this.synth.now);
  }

  /** Pone la música que pide la partida: la del juego, ninguna o una pista, con su fundido. */
  private applyMusic(wanted: MusicState, first: boolean): void {
    this.applied = copyMusicState(wanted);
    this.fallback = false;
    const fade = first ? 0 : wanted.fade;
    const choice = wanted.choice;
    if (choice.kind === 'track' && this.tracks && this.trackSource) {
      this.music.stop();
      this.tracks.play(this.trackSource.url(choice.track), choice.volume, fade);
      return;
    }
    this.tracks?.stop(fade);
    if (choice.kind === 'silence') this.music.stop();
    else this.startSynth();
  }

  /** La pista no se puede cargar (no está o no se entiende): la del juego en su lugar. */
  private trackFailed(): void {
    if (this.applied?.choice.kind !== 'track') return;
    this.fallback = true;
    this.tracks?.stop(0);
    this.startSynth();
  }

  private startSynth(): void {
    if (!this.held && !this.music.playing) this.music.start(this.synth.now + MUSIC_DELAY);
  }

  /** Final de la partida: calla la música y suena la victoria o la derrota. */
  end(outcome: Outcome): void {
    this.stopMusic();
    this.cue(outcome === 'victoria' ? this.data.triggers.victory : this.data.triggers.defeat);
  }

  /** Para la música (una cinemática que la quiere callada): la pista, sin perder por dónde iba. */
  stopMusic(): void {
    this.held = true;
    this.music.stop();
    this.tracks?.pause();
  }

  /** Sigue la música (al acabar la cinemática o al seguir mirando tras el final). */
  resumeMusic(): void {
    this.held = false;
    const choice = this.applied?.choice;
    if (choice?.kind === 'track' && this.tracks && !this.fallback) this.tracks.resume();
    else if (choice?.kind !== 'silence') this.startSynth();
  }
}
