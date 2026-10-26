import ejemplo from './ejemplo/campana.json';
import ejemploAsalto from './ejemplo/el-asalto.json';
import ejemploCuartel from './ejemplo/el-cuartel.json';
import ejemploLlegada from './ejemplo/la-llegada.json';

/** Una campaña tal como va en el juego: su guion (campana.json) y sus mapas por id. */
export interface CampaignData {
  campaign: unknown;
  maps: Readonly<Record<string, unknown>>;
}

/**
 * Campañas del juego por id. Sus mapas van aparte de los de la escaramuza
 * (src/data/maps): solo se juegan dentro de su campaña.
 */
export const CAMPAIGNS: Readonly<Record<string, CampaignData>> = {
  ejemplo: {
    campaign: ejemplo,
    maps: {
      'la-llegada': ejemploLlegada,
      'el-cuartel': ejemploCuartel,
      'el-asalto': ejemploAsalto,
    },
  },
};
