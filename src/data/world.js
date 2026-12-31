import {
  LISBOA_ORIGIN,
  UNITS_PER_DEG_LAT,
  UNITS_PER_DEG_LON,
  OSM_WORLD_MIN_X,
  OSM_WORLD_MAX_X,
  OSM_WORLD_MIN_Y,
  OSM_WORLD_MAX_Y,
  latLonToWorld,
  worldToLatLon,
  TAGUS_COASTLINE,
  TAGUS_EAST_SHORE_X,
  getTagusCoastYAtX,
  isPointInTagusRiver,
  OSM_ROAD_SEGMENTS,
  queryNearbyOsmRoads,
  findNearestOsmRoad,
  isPointOnOsmRoad,
  pointToSegmentProjection,
  OCCUPIED_BUILDING_RECTS,
  registerOccupiedRect,
  resetOccupiedRects,
  isBuildingRectFree,
  snapBuildingBesideOsmRoad,
  OSM_STREET_TREES,
  OSM_STREET_LAMPS,
  OSM_STREET_PROPS,
  indexResidentialBuildings,
  queryNearbyResidentialBuildings,
  indexOsmStreetTrees,
  queryNearbyOsmStreetTrees,
  indexOsmStreetLamps,
  queryNearbyOsmStreetLamps,
  indexOsmStreetProps,
  queryNearbyOsmStreetProps
} from './lisboaProjection.js';
import { OSM_ROADS } from './osmRoads.js';

export {
  LISBOA_ORIGIN,
  UNITS_PER_DEG_LAT,
  UNITS_PER_DEG_LON,
  latLonToWorld,
  worldToLatLon,
  TAGUS_COASTLINE,
  TAGUS_EAST_SHORE_X,
  getTagusCoastYAtX,
  isPointInTagusRiver,
  OSM_ROADS,
  OSM_ROAD_SEGMENTS,
  queryNearbyOsmRoads,
  findNearestOsmRoad,
  isPointOnOsmRoad,
  pointToSegmentProjection,
  OCCUPIED_BUILDING_RECTS,
  registerOccupiedRect,
  resetOccupiedRects,
  isBuildingRectFree,
  snapBuildingBesideOsmRoad,
  OSM_STREET_TREES,
  OSM_STREET_LAMPS,
  OSM_STREET_PROPS,
  indexResidentialBuildings,
  queryNearbyResidentialBuildings,
  indexOsmStreetTrees,
  queryNearbyOsmStreetTrees,
  indexOsmStreetLamps,
  queryNearbyOsmStreetLamps,
  indexOsmStreetProps,
  queryNearbyOsmStreetProps
};

export const WORLD_MIN_X = OSM_WORLD_MIN_X;
export const WORLD_MAX_X = OSM_WORLD_MAX_X;
export const WORLD_MIN_Y = OSM_WORLD_MIN_Y;
export const WORLD_MAX_Y = OSM_WORLD_MAX_Y;
export const WORLD_WIDTH = OSM_WORLD_MAX_X - OSM_WORLD_MIN_X;
export const WORLD_HEIGHT = OSM_WORLD_MAX_Y - OSM_WORLD_MIN_Y;
export const EAST_TAGUS_SHORE_X = TAGUS_EAST_SHORE_X;

export const INTERIOR_WIDTH = 760;
export const INTERIOR_HEIGHT = 460;

export const NEIGHBORHOODS = [
  {
    id: 'bairro-alto',
    name: 'Bairro Alto',
    minX: 0,
    maxX: 840,
    accent: '#b84a32',
    groundTint: '#e9dfd1',
    subtitle: 'Bohemian hillside lanes, fado taverns, and terraced viewpoints (served by Tram 28E, buses, and footwalks).'
  },
  {
    id: 'chiado',
    name: 'Chiado',
    minX: 840,
    maxX: 1660,
    accent: '#1b4d89',
    groundTint: '#ece6db',
    subtitle: 'Pombaline plazas, Cafe A Brasileira, Livraria Bertrand, and Baixa-Chiado Metro.'
  },
  {
    id: 'alfama',
    name: 'Alfama',
    minX: 1660,
    maxX: 2400,
    accent: '#0f766e',
    groundTint: '#e6e0d4',
    subtitle: 'Azulejo alleys, Se de Lisboa, Portas do Sol, and waterfront Metro access at Santa Apolonia.'
  }
];

export const ALL_LISBOA_NEIGHBORHOODS = [
  ...NEIGHBORHOODS,
  {
    id: 'cais-sodre-belem',
    districtId: 'district-cais-sodre-belem',
    name: 'Cais do Sodre & Belem',
    accent: '#16a34a',
    groundTint: '#e8e4d8',
    subtitle: 'Tagus riverfront avenue served by Eletrico 15E, Bus 728, Bus 706, and Linha Verde toward Torre de Belem.'
  },
  {
    id: 'rato-principe-real',
    districtId: 'district-rato-principe-real',
    name: 'Rato & Principe Real',
    accent: '#ca8a04',
    groundTint: '#ebe5d5',
    subtitle: 'Hilltop gardens, Mae d Agua aqueduct reservoir, Eletrico 24E, Bus 706, and Linha Amarela.'
  },
  {
    id: 'rossio-restauradores',
    districtId: 'district-rossio-restauradores',
    name: 'Rossio & Restauradores',
    accent: '#15803d',
    groundTint: '#ede7dc',
    subtitle: 'Pombaline plazas, baroque fountains, Bus 736, Bus 744, and Linha Verde downtown interchange.'
  },
  {
    id: 'marques-pombal-avenida',
    districtId: 'district-marques-pombal-avenida',
    name: 'Marques de Pombal & Avenida',
    accent: '#1d4ed8',
    groundTint: '#eae5da',
    subtitle: 'Avenida da Liberdade grand boulevard, Parque Eduardo VII, Bus 736, Bus 746, and Blue/Yellow Metro hub.'
  },
  {
    id: 'sao-sebastiao-sete-rios',
    districtId: 'district-sao-sebastiao-sete-rios',
    name: 'Sao Sebastiao, Gulbenkian & Zoo',
    accent: '#2563eb',
    groundTint: '#e6eadf',
    subtitle: 'Gulbenkian water gardens, Sete Rios Zoo Teleferico, Bus 746, and Blue/Red Metro interchange.'
  },
  {
    id: 'saldanha-campo-pequeno',
    districtId: 'district-saldanha-campo-pequeno',
    name: 'Saldanha & Campo Pequeno',
    accent: '#d97706',
    groundTint: '#efe5d8',
    subtitle: 'Avenidas Novas boulevards, 1892 Neo-Moorish brick rotunda, Bus 736, Bus 744, and Yellow/Red Metro hub.'
  },
  {
    id: 'campo-grande-alvalade',
    districtId: 'district-campo-grande-alvalade',
    name: 'Campo Grande & Alvalade',
    accent: '#15803d',
    groundTint: '#e4ebe2',
    subtitle: 'Cidade Universitaria campus, Jardim do Campo Grande, Bus 736, Bus 746, and Yellow/Green Metro hub.'
  },
  {
    id: 'alameda-arroios',
    districtId: 'district-alameda-arroios',
    name: 'Alameda & Arroios',
    accent: '#b91c1c',
    groundTint: '#ece2dc',
    subtitle: 'Avenida Almirante Reis, 1948 Fonte Luminosa, Bus 706, Bus 744, and Green/Red Metro interchange.'
  },
  {
    id: 'oriente-parque-nacoes',
    districtId: 'district-oriente-parque-nacoes',
    name: 'Oriente & Parque das Nacoes',
    accent: '#dc2626',
    groundTint: '#e4eaf0',
    subtitle: 'Calatrava Gare do Oriente, Oceanario waterfront, Metro Oriente, Bus 728, and Bus 744.'
  },
  {
    id: 'aeroporto-lisboa',
    districtId: 'district-aeroporto-lisboa',
    name: 'Aeroporto Humberto Delgado',
    accent: '#b91c1c',
    groundTint: '#e2e8f0',
    subtitle: 'Lisbon International Airport Terminal 1, Linha Vermelha eastern terminus (Metro Aeroporto), and Carris Bus 744.'
  }
];

export const WATERFRONT_Y = 4800;

// Real GPS-anchored Seven-Hills Lisbon topographic elevation (1 Z unit ~= 0.65m).
// Computes smooth sea-level rise northward from the real curved Tagus coastline plus Lisbon's real hills & valleys.
const ELEV_HILLS = [
  // [lat, lon, sigmaX_units, sigmaY_units, deltaZ]
  [38.7153, -9.1446, 540, 460, 122],  // Bairro Alto / Miradouro Sao Pedro (~80m)
  [38.7139, -9.1334, 420, 380, 168],  // Castelo de Sao Jorge citadel (~109m)
  [38.7158, -9.1358, 300, 260, -68],  // Martim Moniz valley dip
  [38.7166, -9.1315, 480, 420, 130],  // Graca / Senhora do Monte ridge
  [38.7107, -9.1368, 520, 620, -28],  // Flat Baixa valley (~10m)
  [38.7145, -9.1565, 620, 520, 118],  // Estrela / Rato western hill
  [38.7285, -9.1525, 760, 680, 136],  // Parque Eduardo VII hilltop
  [38.7368, -9.1387, 360, 320, 148],  // Steep IST Alameda Campus hilltop
  [38.7371, -9.1338, 420, 340, 92],   // Alameda / Fonte Luminosa terrace
  [38.7369, -9.1358, 220, 200, -34],  // Alameda central valley dip
  [38.7460, -9.1180, 860, 720, 140],  // Olaias & Bela Vista hills
  [38.7740, -9.1340, 980, 760, 174],  // Aeroporto Humberto Delgado Portela plateau (114m)
  [38.7260, -9.1850, 1400, 1100, 220] // Parque Florestal de Monsanto
].map(([lat, lon, sx, sy, amp]) => {
  const p = latLonToWorld(lat, lon);
  return { cx: p.x, cy: p.y, sx, sy, amp };
});

export function getTerrainElevation(wx, wy) {
  if (isPointInTagusRiver(wx, wy, 0)) return 0;
  const coastY = getTagusCoastYAtX(wx);
  const inlandDist = Math.max(0, coastY - wy);
  if (inlandDist < 18) return 0;
  const rampT = Math.min(1, inlandDist / 420);
  const rampSmooth = rampT * rampT * (3 - 2 * rampT);

  // Flat Parque das Nacoes Expo '98 riverfront (Oriente -> Oceanario -> Moscavide <= 10m)
  const geo = worldToLatLon(wx, wy);
  let pnFade = 1;
  if (geo.lat >= 38.755 && geo.lon >= -9.106) {
    const fLon = Math.min(1, (geo.lon - (-9.106)) / 0.008);
    const fLat = Math.min(1, (geo.lat - 38.755) / 0.008);
    pnFade = 1 - 0.92 * fLon * fLat;
  }

  let z = 14 + Math.min(1, inlandDist / 4500) * 28 * pnFade;
  for (let i = 0; i < ELEV_HILLS.length; i += 1) {
    const h = ELEV_HILLS[i];
    const dx = (wx - h.cx) / h.sx;
    const dy = (wy - h.cy) / h.sy;
    const d2 = dx * dx + dy * dy;
    if (d2 < 9) {
      z += h.amp * Math.exp(-d2) * (h.amp > 0 ? pnFade : 1);
    }
  }
  return Math.max(0, z * rampSmooth);
}

export function getTerrainSlope(wx, wy) {
  const eps = 6;
  const dzdx = (getTerrainElevation(wx + eps, wy) - getTerrainElevation(wx - eps, wy)) / (2 * eps);
  const dzdy = (getTerrainElevation(wx, wy + eps) - getTerrainElevation(wx, wy - eps)) / (2 * eps);
  return { dzdx, dzdy };
}

export const STREETS = [
  // Continuous City-Wide Horizontal Boulevards (Reboleira/Amadora/Belem x=-4520 to Parque das Nacoes/Moscavide x=6320)
  { id: 'ave-odivelas-suburbs', x: -4520, y: -3160, w: 10840, h: 110, style: 'bus-road', name: 'Amadora Este / Alfornelos / Pontinha / Odivelas / Senhor Roubado / Ameixoeira' },
  { id: 'ave-northern-ring', x: -4520, y: -2480, w: 10840, h: 110, style: 'bus-road', name: 'Reboleira / Carnide / Colegio Militar-Luz / Telheiras / Lumiar / Quinta das Conchas / Encarnacao' },
  { id: 'ave-campo-grande', x: -4520, y: -1800, w: 10840, h: 110, style: 'bus-road', name: 'Alto dos Moinhos / Laranjeiras / Cidade Universitaria / Entre Campos / Campo Grande / Campo Pequeno / Alvalade / Roma / Areeiro / Aeroporto / Olivais' },
  { id: 'ave-marques-saldanha', x: -4520, y: -1120, w: 10840, h: 110, style: 'bus-road', name: 'Sete Rios Jardim Zoologico / Praca de Espanha / Sao Sebastiao / Parque / Marques de Pombal / Picoas / Saldanha / Arroios / Alameda / Olaias / Bela Vista / Chelas' },
  { id: 'ave-rossio-alameda', x: -4520, y: -440, w: 10840, h: 110, style: 'bus-road', name: 'Largo do Rato / Avenida / Restauradores / Rossio / Intendente / Anjos / Cabo Ruivo / Gare do Oriente / Moscavide' },
  { id: 'ave-north', x: -4520, y: 230, w: 10840, h: 110, style: 'bus-road', name: 'Rua de Sao Pedro / Rua Garrett / Martim Moniz / Mouraria / Alameda dos Oceanos' },
  { id: 'ave-tram', x: -4520, y: 555, w: 10840, h: 110, style: 'tram-avenue', name: 'Calcada da Ajuda / Rua do Loreto / Largo do Chiado / Calcada da Se' },
  { id: 'ave-south', x: -4520, y: 875, w: 10840, h: 115, style: 'bus-road', name: 'Av. da India (Belem) / Av. 24 de Julho / Ribeira / Av. Infante Dom Henrique' },
  // Continuous City-Wide Vertical Connecting Avenues
  { id: 'st-reboleira-west', x: -4412, y: -3160, w: 105, h: 4150, style: 'bus-road', name: 'Avenida de Reboleira & Falagueira' },
  { id: 'st-amadora-pontinha', x: -3112, y: -3160, w: 105, h: 4150, style: 'bus-road', name: 'Avenida de Sete Rios, Benfica & Alfornelos' },
  { id: 'st-amadora-reboleira', x: -2312, y: -3160, w: 105, h: 4150, style: 'bus-road', name: 'Estrada da Luz & Carnide' },
  { id: 'st-belem-west', x: -1512, y: -3160, w: 105, h: 4150, style: 'bus-road', name: 'Avenida da Torre de Belem & Praca de Espanha' },
  { id: 'st-rato-cais', x: -612, y: -3160, w: 105, h: 4150, style: 'bus-road', name: 'Av. Dom Carlos I / Rua de Sao Bento / Sao Sebastiao / Telheiras / Odivelas' },
  { id: 'st-west-edge', x: 110, y: 230, w: 105, h: 760, style: 'bus-road', name: 'Rua da Misericordia Oeste' },
  { id: 'st-bairro-mid', x: 465, y: -440, w: 95, h: 1430, style: 'cobble', name: 'Rua da Rosa / Rua Dom Pedro V (Principe Real)' },
  { id: 'st-av-liberdade', x: 865, y: -3160, w: 170, h: 4150, style: 'plaza', name: 'Avenida da Liberdade / Marques de Pombal / Parque Eduardo VII / Campo Grande / Lumiar' },
  { id: 'st-carmo', x: 1334, y: -440, w: 98, h: 1430, style: 'cobble', name: 'Rua do Carmo / Rua Augusta' },
  { id: 'st-almirante-reis', x: 1680, y: -3160, w: 130, h: 4150, style: 'bus-road', name: 'Av. da Republica / Av. Almirante Reis / Escadinhas da Se' },
  { id: 'st-east-edge', x: 2145, y: -440, w: 145, h: 1430, style: 'bus-road', name: 'Largo das Portas do Sol / Olaias' },
  { id: 'st-parque-nacoes', x: 3308, y: -3160, w: 112, h: 4150, style: 'bus-road', name: 'Alameda dos Oceanos / Av. Berlim (Oriente & Aeroporto)' },
  { id: 'st-aeroporto-east', x: 4300, y: -3160, w: 105, h: 4150, style: 'bus-road', name: 'Avenida de Olivais, Chelas & Encarnacao' },
  { id: 'st-oriente-marina-east', x: 5460, y: -3160, w: 105, h: 4150, style: 'bus-road', name: 'Passeio do Tejo & Moscavide' }
];

export const CROSSWALKS = [
  // Crosswalks across all 8 horizontal boulevards at every major vertical corridor
  ...[-4384, -3084, -2284, -1484, -584, 488, 882, 1358, 1720, 2190, 3336, 4328, 5488].flatMap((cx) => [
    { x: cx, y: -3138, w: 50, h: 70, orientation: 'vertical' },
    { x: cx, y: -2458, w: 50, h: 70, orientation: 'vertical' },
    { x: cx, y: -1778, w: 50, h: 70, orientation: 'vertical' },
    { x: cx, y: -1098, w: 50, h: 70, orientation: 'vertical' },
    { x: cx, y: -418, w: 50, h: 70, orientation: 'vertical' },
    { x: cx, y: 250, w: 50, h: 70, orientation: 'vertical' },
    { x: cx, y: 575, w: 50, h: 70, orientation: 'vertical' },
    { x: cx, y: 896, w: 50, h: 70, orientation: 'vertical' }
  ])
];

// Walkable carved Lioz limestone Lisbon staircases bridging steep Seven-Hills transitions
// (Alameda <-> IST Campus, Alameda <-> Fonte Luminosa, and Baixa/Almirante Reis <-> Castelo de Sao Jorge)
export const LISBOA_STAIRCASES = [
  {
    id: 'stairs-ist-alameda',
    name: 'Escadaria Monumental do IST (Alameda)',
    x: 2819,
    y: -1012,
    w: 62,
    h: 44,
    steps: 9,
    orientation: 'vertical',
    note: 'Monumental limestone grand staircase climbing steeply from Alameda Dom Afonso Henriques up to Instituto Superior Tecnico.'
  },
  {
    id: 'stairs-fonte-luminosa',
    name: 'Escadinhas da Alameda & Fonte Luminosa',
    x: 2765,
    y: -1164,
    w: 58,
    h: 42,
    steps: 8,
    orientation: 'vertical',
    note: 'Carved stone steps linking the lower Alameda lawn up to the 1948 Fonte Luminosa colonnade.'
  },
  {
    id: 'stairs-graca-castelo',
    name: 'Escadinhas da Graca & Castelo de Sao Jorge',
    x: 2180,
    y: 120,
    w: 58,
    h: 106,
    steps: 14,
    orientation: 'vertical',
    note: 'Steep historic Alfama and Graca stone steps climbing toward Castelo de Sao Jorge and Portas do Sol.'
  },
  {
    id: 'stairs-sao-cristovao-castelo',
    name: 'Escadinhas de Sao Cristovao (Baixa - Castelo)',
    x: 1715,
    y: 344,
    w: 58,
    h: 112,
    steps: 14,
    orientation: 'vertical',
    note: 'Classic steep medieval Lisbon staircase with wrought-iron handrails rising from Baixa toward Castelo de Sao Jorge.'
  },
  {
    id: 'stairs-costa-do-castelo',
    name: 'Escadinhas da Costa do Castelo (Martim Moniz - Castelo)',
    x: 2730,
    y: 64,
    w: 64,
    h: 158,
    steps: 18,
    orientation: 'vertical',
    note: 'Steep historic stone staircase climbing out of the Martim Moniz valley up to the ramparts and miradouro of Castelo de Sao Jorge.'
  }
];

// Interactive wrought-iron Lisbon Miradouro railing viewpoints overlooking steep hillside valleys
export const MIRADOURO_VIEWPOINTS = [
  {
    id: 'miradouro-ist-alameda',
    name: 'Miradouro do Terraco do IST',
    badge: '[ALAMEDA OVERLOOK]',
    x: 2850,
    y: -986,
    railingWidth: 116,
    facing: 'north',
    note: 'Stone terrace and wrought-iron balustrade atop the IST grand staircase gazing down across Alameda Dom Afonso Henriques to Fonte Luminosa.',
    compassSignposts: [
      { dir: 'E', label: 'Fonte Luminosa (1948) & Olaias' },
      { dir: 'N', label: 'Areeiro, Roma & Aeroporto Plateau' },
      { dir: 'W', label: 'Saldanha & Parque Eduardo VII' },
      { dir: 'S', label: 'Castelo de Sao Jorge & Rio Tejo' }
    ]
  },
  {
    id: 'miradouro-fonte-luminosa',
    name: 'Miradouro da Fonte Luminosa',
    badge: '[FOUNTAIN TERRACE]',
    x: 2870,
    y: -1148,
    railingWidth: 112,
    facing: 'south',
    note: 'Elevated limestone balustrade beside the 1948 Fonte Luminosa looking across the Alameda valley up to the twin towers of IST.',
    compassSignposts: [
      { dir: 'W', label: 'IST (Alameda Campus) & Twin Towers' },
      { dir: 'E', label: 'Olaias, Bela Vista & Parque das Nacoes' },
      { dir: 'N', label: 'Areeiro & Alvalade' },
      { dir: 'S', label: 'Arroios & Baixa' }
    ]
  },
  {
    id: 'miradouro-castelo-graca',
    name: 'Miradouro do Castelo de Sao Jorge & Graca',
    badge: '[CASTELO PANORAMA]',
    x: 2688,
    y: 58,
    railingWidth: 108,
    facing: 'south',
    note: 'Wrought-iron hillside lookout along the Castelo de Sao Jorge ridge surveying Baixa, the Tagus Estuary, and Ponte 25 de Abril.',
    compassSignposts: [
      { dir: 'SW', label: 'Ponte 25 de Abril & Cristo Rei' },
      { dir: 'W', label: 'Baixa, Santa Justa & Bairro Alto' },
      { dir: 'S', label: 'Se de Lisboa & Rio Tejo' },
      { dir: 'E', label: 'Panteao Nacional & Alfama' }
    ]
  }
];

export const DECORATIVE_STRUCTURES = [
  {
    id: 'monument-camoes',
    neighborhood: 'chiado',
    label: 'Estatua de Luis de Camoes',
    shortLabel: 'LUIS DE CAMOES (1867)',
    x: 924,
    y: 410,
    w: 52,
    h: 52,
    wallColor: '#c5bca9',
    roofColor: '#68736b',
    trimColor: '#4c544e',
    style: 'monument',
    monumentType: 'statue',
    statueStyle: 'camoes',
    sculptor: 'Victor Bastos (1867)',
    note: 'Monumental 4-meter bronze statue of Portugal epic poet Luis Vaz de Camoes holding Os Lusiadas atop an octagonal Lioz limestone pedestal surrounded by eight historical scholars in Praca Luis de Camoes.'
  },
  {
    id: 'statue-poeta-chiado',
    neighborhood: 'chiado',
    label: 'Estatua do Poeta Chiado (Antonio Ribeiro)',
    shortLabel: 'O POETA CHIADO (1925)',
    x: 1361,
    y: 742,
    w: 44,
    h: 44,
    wallColor: '#cfc6b4',
    roofColor: '#4d6b5d',
    trimColor: '#374f45',
    style: 'monument',
    monumentType: 'statue',
    statueStyle: 'poeta-chiado',
    sculptor: 'Costa Mota (1925)',
    note: 'Expressive 1925 bronze statue of the 16th-century satirical poet Antonio Ribeiro ("O Chiado"), poised atop a carved Lioz limestone column with his theatrical cape and verse scroll at Largo do Chiado.'
  },
  {
    id: 'fountain-chafariz-carmo',
    neighborhood: 'chiado',
    label: 'Chafariz do Carmo (1771 Water Fountain)',
    shortLabel: 'CHAFARIZ DO CARMO (1771)',
    x: 1360,
    y: 382,
    w: 46,
    h: 46,
    wallColor: '#e5ddd0',
    roofColor: '#0284c7',
    trimColor: '#64748b',
    style: 'monument',
    monumentType: 'fountain',
    fountainStyle: 'carmo-baroque',
    sculptor: 'Aguas Livres Aqueduct (1771)',
    note: 'Historic 1771 Baroque Lioz limestone water fountain in Largo do Carmo fed by the underground Galeria do Loreto aqueduct, featuring an octagonal basin and four sculpted dolphin spouts.'
  },
  {
    id: 'fountain-chafariz-el-rei',
    neighborhood: 'alfama',
    label: 'Chafariz d\'El-Rei (1282 Alfama Water Fountain)',
    shortLabel: 'CHAFARIZ D\'EL-REI (1282)',
    x: 1706,
    y: 742,
    w: 48,
    h: 48,
    wallColor: '#e7dfd1',
    roofColor: '#0369a1',
    trimColor: '#1d4ed8',
    style: 'monument',
    monumentType: 'fountain',
    fountainStyle: 'alfama-medieval',
    sculptor: 'Dom Dinis Era (1282)',
    note: 'Lisbon oldest public water fountain at the base of Alfama along Cais de Santarem, channeling natural hillside spring water through bronze mascaron spouts beneath a crenellated marble parapet.'
  }
];

// Authentic Parque das Nacoes (Expo '98) outdoor park structures, water features, sculptures & promenade canopies
export const EXPO98_PARK_STRUCTURES = [
  // Vulcoes de Agua (Water Volcanoes along Caminho da Agua / Alameda dos Oceanos)
  { id: 'expo-volcano-1', type: 'water-volcano', name: 'Vulcao de Agua I', x: 3434, y: -110, radius: 13, color: '#8f2532', accent: '#38bdf8', phase: 0.0, scheme: 'indigo-crimson' },
  { id: 'expo-volcano-2', type: 'water-volcano', name: 'Vulcao de Agua II', x: 3434, y: 145, radius: 13, color: '#b44326', accent: '#fbbf24', phase: 1.7, scheme: 'terracotta-gold' },
  { id: 'expo-volcano-3', type: 'water-volcano', name: 'Vulcao de Agua III', x: 3434, y: 445, radius: 13, color: '#8f2532', accent: '#38bdf8', phase: 3.2, scheme: 'indigo-crimson' },
  { id: 'expo-volcano-4', type: 'water-volcano', name: 'Vulcao de Agua IV', x: 3434, y: 765, radius: 13, color: '#b44326', accent: '#fbbf24', phase: 4.8, scheme: 'terracotta-gold' },
  // Iconic Expo 98 Alameda dos Oceanos sculptures, mascot & ventilation columns (IMG00148, IMG00158, IMG00163)
  { id: 'expo-homem-sol', type: 'homem-sol', name: 'Homem-Sol (Jorge Vieira 1998)', x: 3440, y: -230 },
  { id: 'expo-gil-mascot', type: 'gil-mascot', name: 'Gil (Mascote Expo 98)', x: 3434, y: 28 },
  { id: 'expo-vent-tower-1', type: 'expo-vent-tower', name: 'Torre de Ventilacao Expo 98 I', x: 3418, y: 270 },
  { id: 'expo-vent-tower-2', type: 'expo-vent-tower', name: 'Torre de Ventilacao Expo 98 II', x: 3418, y: 610 },
  // Jardins da Agua (Expo 98 Water Gardens: stepped pools, hydraulic cascades & wooden boardwalks)
  { id: 'expo-jardins-agua', type: 'water-garden', name: 'Jardins da Agua (Expo 98)', x: 3172, y: -120, w: 124, h: 210 },
  // Rossio dos Olivais International Flags Plaza (Expo 98 Alameda das Bandeiras)
  { id: 'expo-flags-plaza', type: 'flags-plaza', name: 'Alameda das Bandeiras (Expo 98)', x: 3455, y: -318, count: 10, spacing: 56 },
  // Escultura Lince Iberico (Iberian Lynx by Bordalo II)
  { id: 'expo-lince-iberico', type: 'lynx-sculpture', name: 'Lince Iberico (Bordalo II)', x: 3685, y: 142, w: 34, h: 24 },
  // Escultura As Tagides (Joao Cutileiro, 1998) in turquoise reflecting basin beside Oceanario de Lisboa
  { id: 'expo-as-tagides', type: 'tagides-fountain', name: 'As Tagides (Joao Cutileiro)', x: 3720, y: 526, radius: 20 },
  // Passeio dos Herois do Mar / Parque Tejo White Tensile Shade Canopies (Expo 98 Waterfront Pergolas)
  { id: 'expo-canopy-1', type: 'shade-canopy', name: 'Pergola Expo 98 I', x: 3120, y: 998, w: 68, h: 22 },
  { id: 'expo-canopy-2', type: 'shade-canopy', name: 'Pergola Expo 98 II', x: 3560, y: 998, w: 68, h: 22 },
  { id: 'expo-canopy-3', type: 'shade-canopy', name: 'Pergola Expo 98 III', x: 3920, y: 998, w: 68, h: 22 }
];

// Rich Outdoor Greater Lisboa Parks, Botanical Gardens & Sete Rios Zoo Grounds (rendered vividly in both 3D Street View & 2D Overworld!)
export const OUTER_LISBOA_PARK_ZONES = [
  {
    id: 'park-eduardo-vii',
    kind: 'parque-eduardo-vii',
    name: 'Parque Eduardo VII & Rotunda do Marques de Pombal',
    x: 180,
    y: -1630,
    w: 1320,
    h: 470,
    rotundaX: 820,
    rotundaY: -1210,
    parterreX: 430,
    parterreY: -1610,
    parterreW: 1020,
    parterreH: 290
  },
  {
    id: 'park-jardim-zoologico',
    kind: 'jardim-zoologico',
    name: 'Jardim Zoologico de Lisboa (Sete Rios - 1884)',
    x: -3010,
    y: -1630,
    w: 690,
    h: 470,
    southLawnX: -2990,
    southLawnY: -985,
    southLawnW: 650,
    southLawnH: 270,
    cableX0: -2960,
    cableX1: -2360,
    cableY: -1465
  },
  {
    id: 'park-gulbenkian',
    kind: 'gulbenkian-gardens',
    name: 'Jardins da Fundacao Calouste Gulbenkian',
    x: -1080,
    y: -1620,
    w: 940,
    h: 305,
    lakeX: -940,
    lakeY: -1560,
    lakeW: 360,
    lakeH: 170
  },
  {
    id: 'park-campo-grande',
    kind: 'campo-grande-garden',
    name: 'Jardim M. Bordalo Pinheiro (Campo Grande)',
    x: 610,
    y: -1645,
    w: 960,
    h: 260,
    lakeX: 920,
    lakeY: -1590,
    lakeW: 310,
    lakeH: 130
  },
  {
    id: 'park-quinta-conchas',
    kind: 'woodland-park',
    name: 'Mata & Relvados da Quinta das Conchas',
    x: 1080,
    y: -2995,
    w: 580,
    h: 310
  },
  {
    id: 'park-bela-vista',
    kind: 'woodland-park',
    name: 'Colinas do Parque da Bela Vista',
    x: 3680,
    y: -1625,
    w: 580,
    h: 300
  },
  {
    id: 'park-alameda-lawn',
    kind: 'alameda-lawn',
    name: 'Alameda Dom Afonso Henriques',
    x: 2480,
    y: -1178,
    w: 485,
    h: 52
  },
  {
    id: 'park-belem-imperio',
    kind: 'belem-imperio',
    name: 'Jardim da Praca do Imperio (Belem)',
    x: -2140,
    y: 660,
    w: 620,
    h: 205,
    fountainX: -1830,
    fountainY: 762
  },
  {
    id: 'park-jardim-vasco-da-gama',
    kind: 'jardim-vasco-da-gama',
    name: 'Jardim Vasco da Gama & Pavilhao Sala Thai (Belem)',
    x: -1955,
    y: 375,
    w: 215,
    h: 135
  }
];

// 3D & 2D Outdoor Park Monuments, Parterre Hedges, Sete Rios Zoo Animals, Teleferico Gondolas & Botanical Features
export const OUTER_LISBOA_PARK_STRUCTURES = [
  // 1) Marques de Pombal & Parque Eduardo VII (Rotunda Column + Sculpted Boxwood Parterres + Estufa Fria Dome + Summit Twin Pillars & Portuguese Flag)
  { id: 'pombal-rotunda-column', type: 'pombal-column', name: 'Monumento ao Marques de Pombal (1934)', x: 820, y: -1210, radius: 22 },
  { id: 'parque-boxwood-1', type: 'boxwood-parterre', name: 'Sebes Geometricas do Parque Eduardo VII', x: 710, y: -1385, w: 110, h: 72 },
  { id: 'parque-boxwood-2', type: 'boxwood-parterre', name: 'Sebes Geometricas do Parque Eduardo VII', x: 1060, y: -1385, w: 110, h: 72 },
  { id: 'parque-boxwood-3', type: 'boxwood-parterre', name: 'Sebes Geometricas do Parque Eduardo VII', x: 710, y: -1495, w: 110, h: 72 },
  { id: 'parque-boxwood-4', type: 'boxwood-parterre', name: 'Sebes Geometricas do Parque Eduardo VII', x: 1060, y: -1495, w: 110, h: 72 },
  { id: 'parque-summit-pillar-w', type: 'park-summit-pillar', name: 'Coluna Monumental Parque Eduardo VII', x: 825, y: -1585, flag: false },
  { id: 'parque-summit-pillar-e', type: 'park-summit-pillar', name: 'Miradouro & Bandeira Parque Eduardo VII', x: 1065, y: -1585, flag: true },
  { id: 'parque-estufa-dome', type: 'estufa-conservatory', name: 'Estufa Fria Slatted Conservatory', x: 520, y: -1490, w: 136, h: 86 },

  // 2) Jardim Zoologico de Lisboa at Sete Rios (Giraffes, Elephants, Flamingo Lagoon, Dolphin Bay, Teleferico Pylons & Gliding Cable Cars!)
  { id: 'zoo-teleferico-line', type: 'zoo-teleferico', name: 'Teleferico do Jardim Zoologico (1994)', x0: -2960, x1: -2370, y: -1465, x: -2665, w: 590, h: 28 },
  { id: 'zoo-giraffe-1', type: 'zoo-giraffe', name: 'Girafa de Angola (Savana Sete Rios)', x: -2885, y: -1430, scale: 1.0, phase: 0.2 },
  { id: 'zoo-giraffe-2', type: 'zoo-giraffe', name: 'Girafa do Jardim Zoologico', x: -2835, y: -1475, scale: 0.84, phase: 1.9 },
  { id: 'zoo-elephant-1', type: 'zoo-elephant', name: 'Elefante Africano (Jardim Zoologico)', x: -2675, y: -1440, scale: 1.0, phase: 0.7 },
  { id: 'zoo-elephant-2', type: 'zoo-elephant', name: 'Cria de Elefante (Sete Rios)', x: -2622, y: -1482, scale: 0.72, phase: 2.3 },
  { id: 'zoo-flamingo-lagoon', type: 'zoo-flamingos', name: 'Lago dos Flamingos (Entrada Sete Rios)', x: -2470, y: -1425, radius: 34 },
  { id: 'zoo-dolphin-pool', type: 'zoo-dolphin-pool', name: 'Baia dos Golfinhos (Jardim Zoologico)', x: -2510, y: -810, radius: 42 },

  // 3) Gulbenkian Reflecting Lake Pagoda, Campo Grande Lake Gazebo, Praca do Imperio Fountain & Areeiro (Praca Francisco Sa Carneiro)
  { id: 'gulbenkian-duck-pond', type: 'park-fountain-jet', name: 'Lago dos Jardins da Gulbenkian', x: -760, y: -1475, radius: 24 },
  { id: 'campo-grande-boat-pier', type: 'park-fountain-jet', name: 'Lago dos Barcos do Campo Grande', x: 1075, y: -1525, radius: 24 },
  { id: 'belem-imperio-fountain', type: 'park-fountain-jet', name: 'Fonte Luminosa da Praca do Imperio (Belem)', x: -1830, y: 762, radius: 28 },
  { id: 'belem-sala-thai', type: 'sala-thai', name: 'Pavilhao Sala Thai (Jardim Vasco da Gama, 2012)', x: -1848, y: 442, w: 68, h: 52 },
  { id: 'belem-rosa-dos-ventos', type: 'rosa-dos-ventos', name: 'Rosa dos Ventos (Padrao dos Descobrimentos)', x: -1950, y: 856, radius: 24 },
  { id: 'areeiro-sa-carneiro-rotunda', type: 'areeiro-rotunda', name: 'Rotunda & Monumento a Francisco Sa Carneiro (Areeiro)', x: 2860, y: -1896, radius: 52 },
  { id: 'areeiro-metro-oculus', type: 'areeiro-oculus', name: 'Claraboia Circular do Metro do Areeiro', x: 2954, y: -1820, radius: 14 }
];

// Double-row Jacaranda mimosifolia trees lining Avenida da Liberdade and Parque Eduardo VII promenades
export const AV_LIBERDADE_PARQUE_JACARANDAS = [
  // Avenida da Liberdade western & eastern calcada portuguesa promenade rows (Restauradores -> Marques de Pombal)
  ...[-980, -840, -700, -560, -300, -160, -20, 120].flatMap((ty) => [
    { x: 852, y: ty, c: '#7a58ab', shadow: '#54387d', highlight: '#b79ae0', jacaranda: true, corridor: 'avenida-liberdade' },
    { x: 1048, y: ty, c: '#7a58ab', shadow: '#54387d', highlight: '#b79ae0', jacaranda: true, corridor: 'avenida-liberdade' }
  ]),
  // Parque Eduardo VII central parterre curbs & Feira do Livro lateral Jacaranda alleys
  ...[-1580, -1500, -1420, -1340, -1260].flatMap((ty) => [
    { x: 675, y: ty, c: '#7a58ab', shadow: '#54387d', highlight: '#b79ae0', jacaranda: true, corridor: 'parque-eduardo-vii' },
    { x: 845, y: ty, c: '#7a58ab', shadow: '#54387d', highlight: '#b79ae0', jacaranda: true, corridor: 'parque-eduardo-vii' },
    { x: 1055, y: ty, c: '#7a58ab', shadow: '#54387d', highlight: '#b79ae0', jacaranda: true, corridor: 'parque-eduardo-vii' },
    { x: 1215, y: ty, c: '#7a58ab', shadow: '#54387d', highlight: '#b79ae0', jacaranda: true, corridor: 'parque-eduardo-vii' }
  ])
];

// Spatial envelopes for seasonal May & June Jacaranda blossom particle drift
export const JACARANDA_CORRIDOR_ZONES = [
  {
    id: 'jacaranda-avenida-liberdade',
    name: 'Avenida da Liberdade Jacaranda Promenade',
    x: 780,
    y: -1120,
    w: 340,
    h: 1340,
    falloffPx: 260
  },
  {
    id: 'jacaranda-parque-eduardo-vii',
    name: 'Parque Eduardo VII & Marques de Pombal Jacaranda Alleys',
    x: 180,
    y: -1635,
    w: 1320,
    h: 535,
    falloffPx: 260
  }
];

export const JACARANDA_PETAL_PALETTE = ['#9b72cf', '#b796e6', '#c4b5fd', '#7c55b5', '#ddd6fe'];

export function isJacarandaDriftSeason(month) {
  const m = Number(month);
  return m === 5 || m === 6;
}

export function getJacarandaCorridorIntensity(wx, wy, month) {
  if (!isJacarandaDriftSeason(month)) return 0;
  const monthScale = Number(month) === 5 ? 1.0 : 0.85;
  let best = 0;
  for (const z of JACARANDA_CORRIDOR_ZONES) {
    const dx = wx < z.x ? z.x - wx : wx > z.x + z.w ? wx - (z.x + z.w) : 0;
    const dy = wy < z.y ? z.y - wy : wy > z.y + z.h ? wy - (z.y + z.h) : 0;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0) {
      best = 1;
      break;
    }
    const falloff = z.falloffPx || 260;
    if (dist < falloff) {
      const t = 1 - dist / falloff;
      const smooth = t * t * (3 - 2 * t);
      if (smooth > best) best = smooth;
    }
  }
  return best * monthScale;
}

export function sampleJacarandaBlossomParticles(animTime = 0, month = 5) {
  if (!isJacarandaDriftSeason(month)) return [];
  const densityScale = Number(month) === 5 ? 3 : 2;
  const particles = [];
  const paletteLen = JACARANDA_PETAL_PALETTE.length;
  for (let ti = 0; ti < AV_LIBERDADE_PARQUE_JACARANDAS.length; ti += 1) {
    const tree = AV_LIBERDADE_PARQUE_JACARANDAS[ti];
    for (let k = 0; k < densityScale; k += 1) {
      const seed = ti * 7 + k * 19;
      const cycleSec = 5.4 + (seed % 5) * 0.65;
      const phase = ((animTime + seed * 0.43) % cycleSec) / cycleSec;
      const breezeX = Math.sin(animTime * 1.35 + seed * 0.9) * 18 + phase * (22 + (seed % 3) * 8);
      const breezeY = Math.cos(animTime * 1.05 + seed * 1.1) * 12 + phase * (16 + (seed % 4) * 5);
      const spreadX = ((seed * 37) % 44) - 22;
      const spreadY = ((seed * 29) % 36) - 18;
      const wx = tree.x + spreadX + breezeX;
      const wy = tree.y + spreadY + breezeY;
      const zAboveGround = Math.max(1.5, (1 - phase) * 52);
      const fadeIn = Math.min(1, phase * 5.5);
      const fadeOut = phase > 0.84 ? Math.max(0.18, 1 - (phase - 0.84) / 0.16) : 1;
      particles.push({
        x: wx,
        y: wy,
        z: zAboveGround,
        angle: animTime * (1.7 + (seed % 3) * 0.45) + seed,
        rx: k === 0 ? 3.8 : 3.1,
        ry: k === 0 ? 2.1 : 1.7,
        isTrumpetBell: k === 0 && ti % 2 === 0,
        alpha: fadeIn * fadeOut * (Number(month) === 5 ? 0.92 : 0.84),
        color: JACARANDA_PETAL_PALETTE[seed % paletteLen],
        corridor: tree.corridor
      });
    }
  }
  return particles;
}

export function getNeighborhoodAt(x, y = 0) {
  const byId = (id) => ALL_LISBOA_NEIGHBORHOODS.find((n) => n.id === id) || NEIGHBORHOODS[1];
  const { lat, lon } = worldToLatLon(x, y);
  if (lat >= 38.765 && lon >= -9.146 && lon < -9.115) return byId('aeroporto-lisboa');
  if (lon >= -9.108 && lat >= 38.742) return byId('oriente-parque-nacoes');
  if (lon < -9.152 && lat < 38.716) return byId('cais-sodre-belem');
  if (lat >= 38.705 && lat < 38.7085 && lon >= -9.152 && lon < -9.140) return byId('cais-sodre-belem');
  if (lat < 38.717 && lon >= -9.152 && lon < -9.143) return byId('bairro-alto');
  if (lat >= 38.7085 && lat < 38.713 && lon >= -9.144 && lon < -9.1355) return byId('chiado');
  if (lat >= 38.706 && lat < 38.718 && lon >= -9.1355 && lon < -9.118) return byId('alfama');
  if (lat >= 38.713 && lat < 38.722 && lon >= -9.1445 && lon < -9.1355) return byId('rossio-restauradores');
  if (lat >= 38.7155 && lat < 38.728 && lon >= -9.164 && lon < -9.148) return byId('rato-principe-real');
  if (lat >= 38.721 && lat < 38.732 && lon >= -9.155 && lon < -9.142) return byId('marques-pombal-avenida');
  if (lat >= 38.721 && lat < 38.745 && lon >= -9.142 && lon < -9.114) return byId('alameda-arroios');
  if (lat >= 38.732 && lat < 38.748 && lon >= -9.151 && lon < -9.142) return byId('saldanha-campo-pequeno');
  if (lat >= 38.748 && lon >= -9.176 && lon < -9.120) return byId('campo-grande-alvalade');
  if (lon < -9.151 && lat >= 38.728) return byId('sao-sebastiao-sete-rios');
  return byId('chiado');
}

export function getNeighborhoodForX(x, y = 500) {
  return getNeighborhoodAt(x, y);
}
