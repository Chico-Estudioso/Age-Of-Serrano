import { Container, Graphics, Text } from 'pixi.js';
import { type MapFile, toMapState } from '../data/map-format';
import { mapToWorld } from '../render/iso';
import { heightAt } from '../sim/terrain';
import { type Area, cornerLevel } from './map-doc';

const REGION_COLOR = 0xf0d050;
const DRAFT_COLOR = 0xffffff;

/**
 * Las regiones del mapa sobre el terreno: su contorno (siguiendo las alturas),
 * un relleno suave y su nombre en medio; y la que se está dibujando.
 */
export class RegionsLayer extends Container {
  private readonly shapes = new Graphics();
  private readonly labels = new Container();
  private readonly draft = new Graphics();

  constructor() {
    super();
    this.addChild(this.shapes, this.labels, this.draft);
  }

  /** Vuelve a dibujar todas las regiones (al cambiarlas o al cambiar las alturas). */
  show(doc: MapFile): void {
    this.shapes.clear();
    for (const label of this.labels.removeChildren()) label.destroy();
    const map = toMapState(doc);
    for (const r of doc.regions) {
      const points = outline(doc, {
        i0: r.x,
        j0: r.y,
        i1: r.x + r.width - 1,
        j1: r.y + r.height - 1,
      });
      this.shapes
        .poly(points)
        .fill({ color: REGION_COLOR, alpha: 0.12 })
        .stroke({ width: 2, color: REGION_COLOR, alpha: 0.9 });
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      const p = mapToWorld(cx, cy, heightAt(map, cx, cy));
      const label = new Text({
        text: r.name,
        style: {
          fontFamily: 'Georgia, serif',
          fontSize: 18,
          fill: 0xf1e6c4,
          stroke: { color: 0x000000, width: 4 },
        },
      });
      label.anchor.set(0.5);
      label.position.set(Math.round(p.x), Math.round(p.y));
      this.labels.addChild(label);
    }
  }

  /** El rectángulo que se está dibujando con la herramienta de regiones, o null. */
  showDraft(doc: MapFile, area: Area | null): void {
    this.draft.clear();
    if (!area) return;
    this.draft
      .poly(outline(doc, area))
      .fill({ color: DRAFT_COLOR, alpha: 0.15 })
      .stroke({ width: 2, color: DRAFT_COLOR });
  }
}

/** Contorno de una zona de casillas pasando por todas las esquinas del borde, a su altura. */
function outline(doc: MapFile, area: Area): number[] {
  const corners: [number, number][] = [];
  for (let ci = area.i0; ci <= area.i1 + 1; ci++) corners.push([ci, area.j0]);
  for (let cj = area.j0 + 1; cj <= area.j1 + 1; cj++) corners.push([area.i1 + 1, cj]);
  for (let ci = area.i1; ci >= area.i0; ci--) corners.push([ci, area.j1 + 1]);
  for (let cj = area.j1; cj > area.j0; cj--) corners.push([area.i0, cj]);
  return corners.flatMap(([ci, cj]) => {
    const p = mapToWorld(ci, cj, cornerLevel(doc, ci, cj));
    return [p.x, p.y];
  });
}
