import { CATALOG } from '../data/catalog';
import { CHARACTERS, portraitImageUrl, voiceUrl } from '../data/characters';
import type { MapFile } from '../data/map-format';
import { TEAMS } from '../data/teams';
import { looksLike, mediaType } from '../game/media-store';
import { button, download, element } from './dom';
import {
  addCharacter,
  addDialog,
  addLine,
  fillAudioNames,
  type MapCharacter,
  type MapDialog,
  removeCharacter,
  removeDialog,
  removeLine,
  recordingScript,
  suggestedAudio,
  updateCharacter,
  updateDialog,
  updateLine,
} from './dialog-doc';
import type { PanelForm } from './mission-panel';
import { variableName } from './trigger-doc';
import { voiceForStore } from './voice-file';
import { recordButton } from './voice-recorder';

/**
 * Guarda en el navegador la voz de una línea con su ruta: el `.m4a` tal cual o,
 * en otro formato, convertida a WAV para que suene también en el iPad. Dice el
 * motivo si no se puede.
 */
async function saveVoice(form: PanelForm, path: string, file: Blob): Promise<boolean> {
  const store = await form.media();
  if (!store) {
    alert('Este navegador no deja guardar archivos.');
    return false;
  }
  try {
    await store.put(path, await voiceForStore(file));
    return true;
  } catch (error) {
    alert(`No se puede guardar la voz: ${error instanceof Error ? error.message : error}.`);
    return false;
  }
}

/**
 * Botón para subir al navegador una voz (en cualquier formato de audio) o un
 * retrato (`.png`) con esa ruta: la partida y el paquete de la misión los toman
 * de ahí antes que de `public/`.
 */
function uploadButton(
  form: PanelForm,
  path: string,
  label: string,
  after: () => void = () => {},
): HTMLElement {
  const png = path.endsWith('.png');
  const wrap = element('span');
  const input = element('input');
  input.type = 'file';
  input.hidden = true;
  input.accept = png ? '.png,image/png' : 'audio/*,.m4a,.mp3,.wav,.webm,.ogg,.opus,.flac,.aac';
  input.setAttribute('aria-label', label);
  const b = button('Subir');
  b.title = `${label} (se guarda en este navegador como ${path})`;
  b.addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) void upload(file);
  });
  async function upload(file: File): Promise<void> {
    if (!png) {
      if (await saveVoice(form, path, file)) after();
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!looksLike(path, bytes)) {
      alert('Tiene que ser una imagen PNG.');
      return;
    }
    const store = await form.media();
    if (!store) {
      alert('Este navegador no deja guardar archivos.');
      return;
    }
    await store.put(path, new Blob([bytes as BlobPart], { type: mediaType(path) }));
    after();
  }
  wrap.append(b, input);
  return wrap;
}

/** Reproduce una voz: la subida al navegador o, si no, la del juego. */
async function playVoice(form: PanelForm, path: string): Promise<void> {
  const blob = await (await form.media())?.get(path);
  const url = blob ? URL.createObjectURL(blob) : path;
  await new Audio(url)
    .play()
    .catch(() => alert(`No está ${path}: ni subida a este navegador ni en public/.`));
}

/** El retrato como valor de la lista: '' sin retrato, `unidad:<tipo>` o `imagen`. */
function portraitValue(c: MapCharacter): string {
  if (!c.portrait) return '';
  return 'unit' in c.portrait ? `unidad:${c.portrait.unit}` : 'imagen';
}

/** Los personajes del mapa: nombre, retrato y quitarlos; y añadir otro. */
export function characterItems(doc: MapFile, form: PanelForm): HTMLElement[] {
  const units = Object.values(CATALOG.units).map((u): [string, string] => [
    `unidad:${u.id}`,
    `Como ${u.name.toLowerCase()}`,
  ]);
  const items = doc.characters.map((c) => {
    const box = element('div', 'editor-item-box');
    const key = `personaje-${c.id}`;
    const head = element('div', 'editor-line');
    const name = form.text(c.name, 40, `${key}-nombre`);
    name.setAttribute('aria-label', `Nombre del personaje ${c.id}`);
    name.addEventListener('input', () =>
      form.edit((d) => updateCharacter(d, c.id, { name: name.value.trim() || c.id })),
    );
    const remove = button('Quitar');
    remove.dataset.key = `${key}-quitar`;
    remove.addEventListener('click', () => form.update((d) => removeCharacter(d, c.id)));
    head.append(name, remove);

    const params = element('div', 'editor-params');
    form.choice(
      params,
      'Retrato',
      [['', 'Sin retrato'], ...units, ['imagen', 'Imagen de pixel art']],
      portraitValue(c),
      `${key}-retrato`,
      (v) => {
        const team = c.portrait && 'team' in c.portrait ? c.portrait.team : 'azul';
        const portrait = v.startsWith('unidad:')
          ? { unit: v.slice('unidad:'.length), team }
          : v === 'imagen'
            ? { image: c.id }
            : null;
        form.update((d) => updateCharacter(d, c.id, { portrait }));
      },
    );
    const portrait = c.portrait;
    if (portrait && 'unit' in portrait) {
      form.choice(
        params,
        'Color',
        TEAMS.map((t) => [t.id, t.name]),
        portrait.team,
        `${key}-color`,
        (team) => form.update((d) => updateCharacter(d, c.id, { portrait: { ...portrait, team } })),
      );
    } else if (portrait && 'image' in portrait) {
      const image = form.text(portrait.image, 40, `${key}-imagen`);
      image.setAttribute('aria-label', `Imagen del retrato de ${c.name}`);
      image.title = 'Nombre del archivo en public/retratos/ (sin .png).';
      image.addEventListener('change', () => {
        const file = variableName(image.value) || c.id;
        form.update((d) => updateCharacter(d, c.id, { portrait: { image: file } }));
      });
      const label = element('label');
      const span = element('span');
      span.textContent = 'Archivo';
      label.append(span, image);
      params.append(
        label,
        uploadButton(form, portraitImageUrl(portrait.image), `Subir el retrato de ${c.name}`),
      );
    }
    box.append(head, params);
    return box;
  });
  const note = element('p', 'editor-note');
  note.textContent = `Quien habla en los diálogos. Del juego ya están: ${CHARACTERS.map((c) => c.name).join(', ')}.`;
  const add = element('div', 'editor-line');
  const name = form.text('', 40, 'personaje-nuevo');
  name.setAttribute('aria-label', 'Nombre del personaje nuevo');
  name.placeholder = 'Vigía';
  const addButton = button('Añadir personaje');
  addButton.dataset.key = 'personaje-anadir';
  addButton.addEventListener('click', () => form.update((d) => addCharacter(d, name.value)));
  add.append(name, addButton);
  return [note, ...items, add];
}

/** Los diálogos: su nombre y sus líneas (quién, qué y su audio); y añadir otro. */
export function dialogItems(doc: MapFile, form: PanelForm): HTMLElement[] {
  const speakers = [...doc.characters, ...CHARACTERS].map((c): [string, string] => [c.id, c.name]);
  const items = doc.dialogs.map((dialog, index) => dialogBox(doc, form, dialog, index, speakers));
  if (items.length === 0) {
    const empty = element('p', 'editor-note');
    empty.textContent = 'Los lanza un trigger con la acción "Diálogo".';
    items.push(empty);
  }
  const add = button('Añadir diálogo');
  add.dataset.key = 'dialogo-anadir';
  add.addEventListener('click', () => form.update(addDialog));
  if (doc.dialogs.length === 0) return [...items, add];
  // Para grabar las voces: un nombre de archivo a cada línea y el guion con todas.
  const voices = element('div', 'editor-line');
  const names = button('Poner nombres de voz');
  names.dataset.key = 'voces-nombres';
  names.title = 'Pone el nombre sugerido a las líneas que no tienen audio';
  names.addEventListener('click', () => form.update(fillAudioNames));
  const script = button('Guion para grabar');
  script.dataset.key = 'voces-guion';
  script.title = 'Descarga un texto con cada línea, quién la dice y su archivo';
  script.addEventListener('click', () => {
    const current = form.current();
    const file = `${variableName(current.name) || 'mapa'}-guion-voces.txt`;
    download(new Blob([recordingScript(current)], { type: 'text/plain' }), file);
  });
  voices.append(names, script);
  return [...items, add, voices];
}

function dialogBox(
  doc: MapFile,
  form: PanelForm,
  dialog: MapDialog,
  index: number,
  speakers: [string, string][],
): HTMLElement {
  const box = element('div', 'editor-item-box');
  const key = `dialogo-${index}`;
  const head = element('div', 'editor-line');
  const name = form.text(dialog.name, 80, `${key}-nombre`);
  name.setAttribute('aria-label', `Nombre del diálogo ${index + 1}`);
  name.addEventListener('input', () =>
    form.edit((d) => {
      const current = d.dialogs[index];
      return current ? updateDialog(d, index, { ...current, name: name.value }) : d;
    }),
  );
  const remove = button('Quitar');
  remove.dataset.key = `${key}-quitar`;
  remove.addEventListener('click', () => form.update((d) => removeDialog(d, index)));
  head.append(name, remove);
  box.append(head);

  dialog.lines.forEach((line, k) => {
    const row = element('div', 'editor-params editor-row-box');
    const lkey = `${key}-linea-${k}`;
    form.choice(row, `${k + 1}.`, speakers, line.character, `${lkey}-personaje`, (character) =>
      form.update((d) => updateLine(d, index, k, { ...line, character })),
    );
    row
      .querySelector('select')
      ?.setAttribute('aria-label', `Quién dice la línea ${k + 1} del diálogo ${index + 1}`);
    const text = form.text(line.text, 300, `${lkey}-texto`);
    text.setAttribute('aria-label', `Texto de la línea ${k + 1} del diálogo ${index + 1}`);
    text.addEventListener('input', () =>
      form.edit((d) => {
        const current = d.dialogs[index]?.lines[k];
        if (!current) return d;
        return updateLine(d, index, k, { ...current, text: text.value.trim() || current.text });
      }),
    );
    row.append(text);
    const audio = form.text(line.audio ?? '', 60, `${lkey}-audio`);
    audio.setAttribute('aria-label', `Audio de la línea ${k + 1} del diálogo ${index + 1}`);
    audio.placeholder = suggestedAudio(doc, dialog.id, k);
    audio.title = 'Nombre del archivo en public/voces/ (sin .m4a). Vacío: solo subtítulo.';
    audio.addEventListener('change', () => {
      const value = variableName(audio.value);
      form.update((d) => {
        const current = d.dialogs[index]?.lines[k];
        return current ? updateLine(d, index, k, { ...current, audio: value || null }) : d;
      });
    });
    const audioLabel = element('label');
    const span = element('span');
    span.textContent = 'Voz';
    audioLabel.append(span, audio);
    row.append(audioLabel);
    const actions = element('div', 'editor-line');
    // Graba y sube con el nombre que tenga (o el sugerido, que es el que se pondrá).
    const voice = line.audio ?? suggestedAudio(doc, dialog.id, k);
    const record = recordButton(voice, (blob) => {
      void saveVoice(form, voiceUrl(voice)!, blob).then((saved) => {
        if (saved && line.audio === null) {
          form.update((d) => {
            const current = d.dialogs[index]?.lines[k];
            return current ? updateLine(d, index, k, { ...current, audio: voice }) : d;
          });
        }
      });
    });
    const upload = uploadButton(
      form,
      voiceUrl(voice)!,
      `Subir la voz de la línea ${k + 1} del diálogo ${index + 1}`,
      () => {
        // Sin nombre de voz, se queda con el sugerido, que es con el que se ha guardado.
        if (line.audio === null) {
          form.update((d) => {
            const current = d.dialogs[index]?.lines[k];
            return current ? updateLine(d, index, k, { ...current, audio: voice }) : d;
          });
        }
      },
    );
    const listen = button('▶');
    listen.title = 'Escuchar la voz';
    listen.setAttribute('aria-label', `Escuchar la línea ${k + 1} del diálogo ${index + 1}`);
    listen.disabled = line.audio === null;
    listen.addEventListener('click', () => {
      if (line.audio) void playVoice(form, voiceUrl(line.audio)!);
    });
    const removeLineButton = button('Quitar línea');
    removeLineButton.dataset.key = `${lkey}-quitar`;
    removeLineButton.disabled = dialog.lines.length <= 1;
    removeLineButton.addEventListener('click', () => form.update((d) => removeLine(d, index, k)));
    actions.append(record, upload, listen, removeLineButton);
    row.append(actions);
    box.append(row);
  });
  const addLineButton = button('Añadir línea');
  addLineButton.dataset.key = `${key}-anadir-linea`;
  addLineButton.addEventListener('click', () => form.update((d) => addLine(d, index)));
  box.append(addLineButton);
  return box;
}
