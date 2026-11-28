export const AMAZON_AFFILIATE_TAG = 'bastelar-21';
const AMAZON_ES_ORIGIN = 'https://www.amazon.es';

/**
 * Forces every Amazon recommendation link onto https://www.amazon.es
 * with the required affiliate tag=bastelar-21 parameter.
 */
export function buildAmazonEsUrl(searchQueryOrPath: string): string {
  const trimmed = searchQueryOrPath.trim();
  let url: URL;

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const parsed = new URL(trimmed);
    url = new URL(`${parsed.pathname}${parsed.search}`, AMAZON_ES_ORIGIN);
  } else if (trimmed.startsWith('/')) {
    url = new URL(trimmed, AMAZON_ES_ORIGIN);
  } else {
    url = new URL('/s', AMAZON_ES_ORIGIN);
    url.searchParams.set('k', trimmed);
  }

  url.searchParams.set('tag', AMAZON_AFFILIATE_TAG);
  return url.toString();
}

export interface AffiliateProductItem {
  id: 'wooden_set' | 'digital_clock' | 'tactics_book' | 'travel_set';
  amazonSearchTerms: string;
  priceEur: string;
  ratingText: string;
  imageSrc?: string;
  svgType?: 'clock' | 'book';
}

export const AFFILIATE_PRODUCTS: AffiliateProductItem[] = [
  {
    id: 'wooden_set',
    amazonSearchTerms: 'juego ajedrez madera staunton torneo plegable',
    priceEur: '~39,90 €',
    ratingText: '4.7 ★',
    imageSrc: '/src/assets/images/prod_wooden_chess_set_1795880084514.jpg',
  },
  {
    id: 'digital_clock',
    amazonSearchTerms: 'reloj ajedrez digital profesional fischer',
    priceEur: '~29,95 €',
    ratingText: '4.6 ★',
    svgType: 'clock',
  },
  {
    id: 'tactics_book',
    amazonSearchTerms: 'libro ajedrez tactica estrategia aperturas finales',
    priceEur: '~18,90 €',
    ratingText: '4.8 ★',
    svgType: 'book',
  },
  {
    id: 'travel_set',
    amazonSearchTerms: 'ajedrez magnetico viaje madera compacto',
    priceEur: '~21,50 €',
    ratingText: '4.6 ★',
    imageSrc: '/src/assets/images/prod_magnetic_travel_chess_1795880084391.jpg',
  },
];
