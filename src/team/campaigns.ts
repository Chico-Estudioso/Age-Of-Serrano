import type { Doc, Fields, Firestore } from '../cloud/firestore';
import { parseCampaign } from '../data/campaign-format';
import type { MapFile } from '../data/map-format';
import { buildCampaign, type CampaignDraft, type DraftMap } from '../editor/campaign-doc';
import { buildCampaignPackage, readCampaignPackage } from '../editor/campaign-package';
import { missionMediaPaths } from '../editor/mission-package';
import type { ZipEntry } from '../editor/zip';
import type { CampaignTest } from '../game/editor-test';
import { joinParts, PART_BYTES, splitParts } from './voices';

/**
 * La campaña en desarrollo (docs/TEAM_DESIGN.md, fase 4): el autor publica una
 * campaña de su editor como el paquete que ya sabe exportar (guion, mapas y las
 * voces y retratos que usen, también las voces aceptadas del equipo) y quien
 * puede verla lo descarga y lo juega.
 */

export const CAMPAIGN_COLLECTION = 'campanas';
/** Trozos como mucho (como en las reglas): paquetes de hasta unos 57 MB. */
export const MAX_CAMPAIGN_PARTS = 64;

/** Una campaña publicada (un documento de `campanas`); el paquete va aparte, en trozos. */
export interface PublishedCampaign {
  /** El id de la campaña (sale de su nombre): publicarla otra vez la sustituye. */
  id: string;
  nombre: string;
  descripcion: string;
  /** Los nombres de sus misiones, en orden. */
  misiones: string[];
  partes: number;
  /** Lo que ocupa el paquete, en bytes. */
  tamano: number;
  publicada: number;
}

/** Lo que hay que hacer antes de publicar (o null si se puede). */
export function campaignProblem(draft: CampaignDraft | undefined): string | null {
  if (!draft) return 'Elige una campaña.';
  if (draft.missions.length === 0) return 'La campaña no tiene misiones: añádelas en el editor.';
  return null;
}

/** Por qué no cabe ese paquete en la nube (o null si cabe). */
export function packageProblem(zip: Uint8Array): string | null {
  return splitParts(zip).length > MAX_CAMPAIGN_PARTS
    ? 'La campaña es demasiado grande para la nube (más de 57 MB con sus voces).'
    : null;
}

/** "3 misiones · 1,2 MB" (o "· 45 KB" si no llega al mega). */
export function campaignSummary(campaign: PublishedCampaign): string {
  const n = campaign.misiones.length;
  const size =
    campaign.tamano < 1_000_000
      ? `${Math.max(1, Math.round(campaign.tamano / 1000))} KB`
      : `${(campaign.tamano / 1_000_000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB`;
  return `${n} ${n === 1 ? 'misión' : 'misiones'} · ${size}`;
}

/**
 * El paquete para publicar una campaña del editor: la monta con sus mapas
 * guardados, la comprueba como el editor y mete las voces y retratos que
 * encuentre `find`. Falla con lo que haya que arreglar.
 */
export async function campaignPackage(
  draft: CampaignDraft,
  maps: readonly DraftMap[],
  find: (path: string) => Promise<Uint8Array | null>,
  now: number,
): Promise<{ info: PublishedCampaign; zip: Uint8Array; missing: string[] }> {
  const built = buildCampaign(draft, maps);
  const loaded = parseCampaign(built.campaign, built.maps);
  const ids = Object.keys(built.maps);
  const parsed: Record<string, MapFile> = Object.fromEntries(
    ids.map((id, k) => [id, loaded.maps[k]!]),
  );
  const { zip, missing } = await buildCampaignPackage(
    built.campaign,
    parsed,
    find,
    missionMediaPaths,
  );
  const problem = packageProblem(zip);
  if (problem) throw new Error(problem);
  return {
    info: {
      id: loaded.campaign.id,
      nombre: loaded.campaign.name,
      descripcion: loaded.campaign.description,
      misiones: loaded.maps.map((m) => m.name),
      partes: splitParts(zip).length,
      tamano: zip.length,
      publicada: now,
    },
    zip,
    missing,
  };
}

/** El paquete descargado, listo para jugarlo: la campaña (comprobada) y sus voces y retratos. */
export async function openCampaignPackage(
  zip: Uint8Array,
): Promise<{ test: CampaignTest; id: string; media: ZipEntry[] }> {
  const pack = await readCampaignPackage(zip);
  const loaded = parseCampaign(pack.campaign, pack.maps);
  return {
    test: { campaign: pack.campaign, maps: pack.maps },
    id: loaded.campaign.id,
    media: pack.media,
  };
}

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export function publishedFromDoc(doc: Doc): PublishedCampaign | null {
  const f = doc.fields;
  if (typeof f.nombre !== 'string') return null;
  return {
    id: doc.id,
    nombre: f.nombre.slice(0, 80),
    descripcion: text(f.descripcion, 600),
    misiones: text(f.misiones, 4000)
      .split('\n')
      .filter((name) => name.length > 0),
    partes: Math.min(MAX_CAMPAIGN_PARTS, Math.max(0, Math.floor(num(f.partes)))),
    tamano: num(f.tamano),
    publicada: num(f.publicada),
  };
}

export function publishedFields(campaign: PublishedCampaign): Fields {
  return {
    nombre: campaign.nombre,
    descripcion: campaign.descripcion,
    misiones: campaign.misiones.join('\n'),
    partes: campaign.partes,
    tamano: campaign.tamano,
    publicada: campaign.publicada,
  };
}

/** Las publicadas, la más reciente primero. */
export function sortPublished(campaigns: readonly PublishedCampaign[]): PublishedCampaign[] {
  return [...campaigns].sort((a, b) => b.publicada - a.publicada || a.id.localeCompare(b.id));
}

/**
 * Las campañas publicadas en Firestore: un documento por campaña en `campanas`
 * y su paquete (ZIP) en `campanas/{id}/partes/{n}`. Solo el autor publica y
 * quita; leerlas, el autor y quien puede ver la campaña (las reglas).
 */
export interface CampaignStore {
  all(): Promise<PublishedCampaign[]>;
  /** La publica (o la sustituye si ya estaba). */
  publish(campaign: PublishedCampaign, zip: Uint8Array): Promise<void>;
  /** El paquete tal como está en la nube. */
  download(campaign: PublishedCampaign): Promise<Uint8Array>;
  remove(campaign: PublishedCampaign): Promise<void>;
}

/** `partBytes`: lo que lleva cada trozo (más pequeño en los tests). */
export function firestoreCampaignStore(db: Firestore, partBytes = PART_BYTES): CampaignStore {
  const path = (id: string) => `${CAMPAIGN_COLLECTION}/${id}`;
  const part = (id: string, n: number) => `${CAMPAIGN_COLLECTION}/${id}/partes/${n}`;
  return {
    async all() {
      const docs = await db.list(CAMPAIGN_COLLECTION);
      return sortPublished(docs.flatMap((doc) => publishedFromDoc(doc) ?? []));
    },
    async publish(campaign, zip) {
      const problem = packageProblem(zip);
      if (problem) throw new Error(problem);
      const before = await db.get(path(campaign.id));
      const old = before ? (publishedFromDoc(before)?.partes ?? 0) : 0;
      // El documento primero, con 0 trozos: mientras sube, nadie descarga uno a medias.
      await db.set(path(campaign.id), publishedFields({ ...campaign, partes: 0 }));
      const parts = splitParts(zip, partBytes);
      for (const [n, datos] of parts.entries()) await db.set(part(campaign.id, n), { datos });
      for (let n = parts.length; n < old; n++) await db.remove(part(campaign.id, n));
      await db.update(path(campaign.id), { partes: parts.length });
    },
    async download(campaign) {
      const parts: Uint8Array[] = [];
      for (let n = 0; n < campaign.partes; n++) {
        const doc = await db.get(part(campaign.id, n));
        const datos = doc?.fields.datos;
        if (!(datos instanceof Uint8Array)) throw new Error('falta un trozo de la campaña');
        parts.push(datos);
      }
      if (parts.length === 0) throw new Error('aún se está publicando: prueba en un momento');
      return joinParts(parts);
    },
    async remove(campaign) {
      // También los de una publicación que se cortó (con 0 trozos en el documento).
      const parts = Math.max(campaign.partes, Math.ceil(campaign.tamano / partBytes));
      for (let n = 0; n < Math.min(parts, MAX_CAMPAIGN_PARTS); n++) {
        await db.remove(part(campaign.id, n));
      }
      await db.remove(path(campaign.id));
    },
  };
}
