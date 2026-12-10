import type { MapFile } from '../data/map-format';
import { musicUrl } from '../data/soundtrack';
import type { MusicChoice } from '../sim/music';
import { button, element, field } from './dom';
import type { PanelForm } from './mission-panel';
import { musicFromValue, musicOptions, musicValue, saveTrack, trackIdFrom } from './music-library';

/** Lo que se escucha desde el panel (una sola a la vez). */
let preview: { audio: HTMLAudioElement; url: string | null; track: string } | null = null;

/** Escucha una pista (la del navegador o la del juego); otra vez, la para. */
export async function listenTrack(form: Pick<PanelForm, 'media'>, track: string): Promise<boolean> {
  const before = preview;
  stopPreview();
  if (before?.track === track) return false;
  const store = await form.media();
  const blob = await store?.get(musicUrl(track)).catch(() => null);
  const url = blob ? URL.createObjectURL(blob) : null;
  const audio = new Audio(url ?? musicUrl(track));
  preview = { audio, url, track };
  audio.addEventListener('ended', stopPreview);
  await audio.play().catch(() => stopPreview());
  return preview?.audio === audio;
}

/** Para lo que se esté escuchando. */
export function stopPreview(): void {
  if (!preview) return;
  preview.audio.pause();
  if (preview.url) URL.revokeObjectURL(preview.url);
  preview = null;
}

/**
 * Qué música (la del juego, ninguna o una pista) y, si es una pista, su
 * volumen en %. Lo usan la música del mapa y la acción de trigger.
 */
export function musicFields(
  parent: HTMLElement,
  form: PanelForm,
  choice: MusicChoice,
  key: string,
  set: (choice: MusicChoice) => void,
): void {
  form.choice(
    parent,
    'Música',
    musicOptions(choice, form.tracks()),
    musicValue(choice),
    `${key}-musica`,
    (value) => set(musicFromValue(value, choice)),
  );
  if (choice.kind !== 'track') return;
  form.number(
    parent,
    'Volumen (%)',
    Math.round(choice.volume * 100),
    0,
    100,
    `${key}-volumen`,
    (percent) => set({ ...choice, volume: percent / 100 }),
  );
  const listen = button(preview?.track === choice.track ? '■' : '▶');
  listen.title = 'Escuchar la pista';
  listen.setAttribute('aria-label', `Escuchar la música ${choice.track}`);
  listen.dataset.key = `${key}-escuchar`;
  listen.addEventListener('click', () => {
    void listenTrack(form, choice.track).then((playing) => {
      listen.textContent = playing ? '■' : '▶';
    });
  });
  field(parent, 'Escuchar', listen);
}

/** Botón para subir una pista al navegador; `after` recibe su nombre. */
export function uploadTrackButton(
  form: Pick<PanelForm, 'media' | 'refreshTracks'>,
  label: string,
  after: (track: string) => void,
): HTMLElement {
  const wrap = element('span');
  const input = element('input');
  input.type = 'file';
  input.hidden = true;
  input.accept = 'audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac';
  input.setAttribute('aria-label', label);
  const b = button('Subir música…');
  b.title = `${label} (MP3, M4A o WAV; se guarda en este navegador)`;
  b.addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) void upload(file);
  });
  async function upload(file: File): Promise<void> {
    const id = trackIdFrom(file.name);
    const store = await form.media();
    if (!id || !store) {
      alert(id ? 'Este navegador no deja guardar archivos.' : 'Ese nombre de archivo no vale.');
      return;
    }
    try {
      const converted = await saveTrack(store, id, file);
      if (converted) {
        alert(
          'Se ha guardado convertida a WAV, que ocupa mucho más: para el juego, mejor en MP3 o M4A.',
        );
      }
    } catch (error) {
      alert(`No se puede guardar la música: ${error instanceof Error ? error.message : error}.`);
      return;
    }
    await form.refreshTracks();
    after(id);
  }
  wrap.append(b, input);
  return wrap;
}

/** La música del mapa: la que suena al empezar (los triggers la pueden cambiar). */
export function musicItems(doc: MapFile, form: PanelForm): HTMLElement[] {
  const box = element('div', 'editor-params');
  musicFields(box, form, doc.music, 'mapa', (music) => form.update((d) => ({ ...d, music })));
  const line = element('div', 'editor-line');
  line.append(
    uploadTrackButton(form, 'Subir la música del mapa', (track) =>
      form.update((d) => ({
        ...d,
        music: { kind: 'track', track, volume: d.music.kind === 'track' ? d.music.volume : 0.8 },
      })),
    ),
  );
  const note = element('p', 'editor-note');
  note.textContent =
    'La del juego es la de siempre (sintetizada). Una pista suena en bucle; para cambiarla durante la partida, un trigger con la acción «Cambiar la música». Todas las pistas, en el panel de administrador → Audio.';
  return [box, line, note];
}
