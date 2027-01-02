// Deterministic true 1-to-1 OpenStreetMap Lisboa layout engine.
// Executed once at barrel load inside src/data.js so EVERY Metro station, core venue,
// district spot, landmark, supermarket, residential block, park, monument, transit route,
// funicular, cable car, NPC, and bench sits at its REAL WGS84 (lat, lon) coordinate
// projected through latLonToWorld (2.0 world units = 1.0 real meter, Baixa-Chiado -> 0,0).

import {
  OSM_ROADS,
  latLonToWorld,
  worldToLatLon,
  isPointInTagusRiver,
  getTagusCoastYAtX,
  findNearestOsmRoad,
  isPointOnOsmRoad,
  OCCUPIED_BUILDING_RECTS,
  registerOccupiedRect,
  resetOccupiedRects,
  isBuildingRectFree,
  isPointClearOfTransit,
  isRectClearOfTransit,
  snapBuildingBesideOsmRoad,
  OSM_STREET_TREES,
  OSM_STREET_LAMPS,
  OSM_STREET_PROPS,
  indexResidentialBuildings,
  indexOsmStreetTrees,
  indexOsmStreetLamps,
  indexOsmStreetProps,
  widenOsmRoadForTransit,
  indexTransitSegments,
  pointToSegmentProjection
} from './lisboaProjection.js';
import {
  DECORATIVE_STRUCTURES,
  EXPO98_PARK_STRUCTURES,
  OUTER_LISBOA_PARK_ZONES,
  OUTER_LISBOA_PARK_STRUCTURES,
  LISBOA_STAIRCASES,
  MIRADOURO_VIEWPOINTS,
  AV_LIBERDADE_PARQUE_JACARANDAS,
  JACARANDA_CORRIDOR_ZONES,
  STREETS,
  CROSSWALKS
} from './world.js';
import { FERRY_TERMINAL, SANTA_JUSTA_LIFT } from './ferryAndLifts.js';
import { ALL_METRO_STATIONS, CITY_METRO_WORLD_COORDS } from './metro.js';
import { LISBOA_CITY_DISTRICTS, CITY_DISTRICT_SPOTS } from './districts.js';
import { LISBOA_CORRIDOR_LANDMARKS, ENTERABLE_LANDMARK_VENUES } from './landmarks.js';
import { VENUES, REST_SPOTS, RIVERSIDE_BENCHES, CASTANHA_VENDORS } from './venues.js';
import { LISBOA_RESIDENTIAL_BUILDINGS } from './residential.js';
import { TRANSIT_LINES, FUNICULAR_LINES, CABLE_CAR_LINES } from './transit.js';
import {
  AMBIENT_NPCS,
  SEASONAL_CROWD_NPCS,
  RIVERSIDE_JOGGERS,
  BAIRRO_ALTO_PARTY_REVELERS,
  MULTIPLAYER_SPAWN_POINTS,
  LISBOA_RANDOM_NPC_CORRIDORS,
  LISBOA_RANDOM_JOGGER_CORRIDORS
} from './charactersAndCalendar.js';
import { LISBOA_CITY_MAP_NODES } from './walkingNetwork.js';
import { METRO_STATION_GEO, LISBOA_LANDMARK_GEO_PINS } from './lisboaGeo.js';

// Verified real-world WGS84 coordinates for core historic venues (Bairro Alto, Chiado, Alfama)
const CORE_VENUE_GEO = {
  'bar-bairro-alto': [38.7146, -9.1458],
  'quiosque-sao-pedro': [38.7152, -9.1444],
  'residencial-alto': [38.7141, -9.1469],
  'tasca-do-fado': [38.7124, -9.1466],
  'casa-da-rosa': [38.7129, -9.1445],
  'palacete-loreto': [38.7114, -9.1450],
  'vinil-do-alto': [38.7148, -9.1461],
  'livraria-chiado': [38.7107, -9.1426],
  'galeria-pombalina': [38.7109, -9.1390],
  'cafe-do-poeta': [38.7106, -9.1421],
  'arcadas-chiado': [38.7105, -9.1404],
  'atelier-cortica': [38.7113, -9.1415],
  'se-de-lisboa': [38.7099, -9.1326],
  'oficina-azulejos': [38.7116, -9.1304],
  'taberna-sardinha': [38.7112, -9.1286],
  'conservas-alfama': [38.7104, -9.1310]
};

// Verified real-world WGS84 coordinates for additional major Lisbon landmarks & supermarkets
const EXTRA_LANDMARK_GEO = {
  'site-central-tejo-eletricidade': [38.6956, -9.1948],
  'site-santos-design-district': [38.7073, -9.1544],
  'site-mercado-campo-ourique': [38.7166, -9.1670],
  'site-panoramico-monsanto': [38.7262, -9.1856],
  'site-coliseu-recreios': [38.7168, -9.1406],
  'site-el-corte-ingles-lisboa': [38.7330, -9.1536],
  'site-torreoes-campolide': [38.7294, -9.1566],
  'site-cinemateca-portuguesa': [38.7216, -9.1476],
  'site-universidade-catolica-palma': [38.7484, -9.1672],
  'site-miradouro-graca-convento': [38.7166, -9.1314],
  'site-marvila-fabrica-braco-prata': [38.7385, -9.1045],
  'site-fil-parque-nacoes': [38.7712, -9.0938],
  'site-olaias-plaza-parque': [38.7410, -9.1242],
  'site-parque-oeste-alta-lisboa': [38.7712, -9.1560],
  'site-castelo-sao-jorge': [38.7139, -9.1334],
  'site-praca-martim-moniz': [38.7158, -9.1358],
  'site-cervejaria-ramiro-anjos': [38.7248, -9.1351],
  'site-fabrica-viuva-lamego': [38.7218, -9.1354],
  'site-casa-independente-intendente': [38.7211, -9.1357],
  'site-igreja-anjos-monte-agudo': [38.7268, -9.1328],
  'site-mercado-arroios-chile': [38.7322, -9.1354],
  'site-praca-chile-arroios': [38.7330, -9.1342],
  'site-meo-arena-parque-nacoes': [38.7685, -9.0940],
  'site-pavilhao-conhecimento': [38.7628, -9.0956],
  'site-casino-teatro-camoes': [38.7652, -9.0970],
  'site-jardim-garcia-de-orta': [38.7618, -9.0946],
  'site-telecabine-jardim-ondas': [38.7644, -9.0928],
  'site-torres-sao-gabriel-rafael': [38.7662, -9.0982],
  'site-jardim-agua-cabo-ruivo': [38.7606, -9.0982],
  'oriente-marina-restaurante': [38.7648, -9.0938],
  'oriente-calatrava-telecabine': [38.7678, -9.0988],
  'oriente-oceanario-loja': [38.7634, -9.0944],
  'alameda-esplanada-luminosa': [38.7369, -9.1352],
  'alameda-fonte-luminosa-monument': [38.7372, -9.1325],
  'olaias-galeria-arquitetura': [38.7402, -9.1232],
  'saldanha-cervejaria': [38.7352, -9.1450],
  'avenidas-art-nouveau-shop': [38.7358, -9.1462],
  'site-atrium-saldanha': [38.7344, -9.1462],
  'site-culturgest-campo-pequeno': [38.7438, -9.1422],
  'site-estacao-entrecampos': [38.7445, -9.1482],
  'site-igreja-fatima-berna': [38.7392, -9.1494],
  'site-guimard-picoas': [38.7305, -9.1467],
  'site-palacio-sotto-mayor-picoas': [38.7294, -9.1476],
  'site-pavilhao-carlos-lopes': [38.7290, -9.1520],
  'site-teatro-tivoli-avenida': [38.7196, -9.1456],
  'site-parque-mayer-capitolio': [38.7194, -9.1470],
  'site-palacio-foz-restauradores': [38.7154, -9.1423],
  'rossio-ginjinha-cafe': [38.7142, -9.1368],
  'rossio-chapelaria': [38.7134, -9.1376],
  'avenida-quiosque-ribeira': [38.7224, -9.1476],
  'estufa-fria-boutique': [38.7285, -9.1552],
  'principe-real-esplanada': [38.7164, -9.1488],
  'rato-mae-dagua-24e': [38.7212, -9.1556],
  'rato-ceramica-amalia': [38.7160, -9.1526],
  'gulbenkian-garden-cafe': [38.7376, -9.1544],
  'gulbenkian-zoo-teleferico': [38.7372, -9.1538],
  'gulbenkian-museum-shop': [38.7368, -9.1548],
  'site-baia-golfinhos-zoo': [38.7428, -9.1708],
  'site-estacao-sete-rios': [38.7416, -9.1674],
  'site-teatro-aberto-espanha': [38.7378, -9.1586],
  'site-parque-praca-espanha': [38.7368, -9.1588],
  'site-hospital-santa-maria': [38.7484, -9.1604],
  'site-biblioteca-nacional-torre-tombo': [38.7510, -9.1528],
  'site-jardim-campo-grande-lago': [38.7556, -9.1556],
  'alvalade-pastelaria-universitaria': [38.7536, -9.1448],
  'campo-grande-reitoria-lake': [38.7524, -9.1572],
  'alvalade-livraria-academica': [38.7544, -9.1456],
  'site-mercado-alvalade': [38.7552, -9.1426],
  'site-jardim-fernando-pessa': [38.7498, -9.1416],
  'site-avenida-roma-cinema': [38.7486, -9.1404],
  'site-livraria-barata-roma': [38.7478, -9.1424],
  'site-igreja-sao-joao-de-deus': [38.7424, -9.1388],
  'site-torres-areeiro': [38.7426, -9.1332],
  'site-fonte-monumental-areeiro': [38.7420, -9.1342],
  'site-estacao-santa-apolonia-fado': [38.7138, -9.1225],
  'belem-maritime-shop': [38.6952, -9.2044],
  'aeroporto-pastelaria-t1': [38.7736, -9.1330],
  'aeroporto-dutyfree-loja': [38.7746, -9.1336],
  'site-pingo-doce-almirante-reis': [38.7294, -9.1348],
  'site-pingo-doce-parque-nacoes': [38.7654, -9.0996],
  'site-pingo-doce-belem-alcantara': [38.7042, -9.1774],
  'site-continente-bom-dia-avenidas': [38.7347, -9.1526],
  'site-continente-parque-nacoes': [38.7670, -9.0980],
  'site-continente-bom-dia-alvalade': [38.7552, -9.1502],
  'site-minipreco-estrela-santos': [38.7092, -9.1558],
  'site-minipreco-rato-amoreiras': [38.7218, -9.1592],
  'site-minipreco-olivais-bela-vista': [38.7568, -9.1152],
  'site-parque-bela-vista': [38.7484, -9.1172],
  'site-miradouro-bela-vista': [38.7492, -9.1188],
  'site-vale-chelas-parque': [38.7548, -9.1140],
  'site-convento-chelas-isel': [38.7560, -9.1132],
  'site-vale-do-silencio-olivais': [38.7640, -9.1088],
  'site-quinta-pedagogica-olivais': [38.7622, -9.1112],
  'site-avenida-moscavide': [38.7752, -9.1022],
  'site-parque-tejo-moscavide': [38.7790, -9.0928],
  'site-praca-encarnacao': [38.7750, -9.1152],
  'site-jardins-encarnacao': [38.7760, -9.1144],
  'site-museu-musica-moinhos': [38.7496, -9.1806],
  'site-pastelaria-califa-benfica': [38.7506, -9.1818],
  'site-parque-silva-porto-benfica': [38.7488, -9.1846],
  'site-palacio-fronteira': [38.7406, -9.1798],
  'site-teatro-thalia-laranjeiras': [38.7468, -9.1704],
  'site-chafariz-laranjeiras': [38.7476, -9.1726],
  'site-quinta-telheiras': [38.7604, -9.1660],
  'site-convento-telheiras': [38.7616, -9.1652],
  'site-museu-traje-lumiar': [38.7762, -9.1604],
  'site-museu-teatro-lumiar': [38.7768, -9.1618],
  'site-quinta-conchas-pavilion': [38.7671, -9.1554],
  'site-biblioteca-quinta-conchas': [38.7658, -9.1546],
  'site-reboleira-parque-central': [38.7522, -9.2241],
  'site-aqueduto-reboleira': [38.7534, -9.2232],
  'site-carnide-largo-luz': [38.7592, -9.1927],
  'site-teatro-armando-cortez': [38.7582, -9.1912],
  'site-pavilhao-fidelidade-luz': [38.7536, -9.1856],
  'site-palacio-baldaya-benfica': [38.7514, -9.1942],
  'site-igreja-ameixoeira': [38.7795, -9.1599],
  'site-forte-ameixoeira': [38.7808, -9.1586],
  'site-padrao-senhor-roubado': [38.7858, -9.1717]
};

// Build fallback lookup from landmark id -> parent Metro station GPS
const GEO_PIN_MAP = new Map(LISBOA_LANDMARK_GEO_PINS.map((p) => [p.id, [p.lat, p.lon]]));

function findParentStationGeo(spot) {
  const txt = `${spot.id || ''} ${spot.districtId || ''} ${spot.name || ''} ${spot.note || ''}`.toLowerCase();
  for (const st of ALL_METRO_STATIONS) {
    const key = (st.canonicalStopName || '').toLowerCase();
    const g = METRO_STATION_GEO[st.id];
    if (key && key.length >= 4 && txt.includes(key) && g) {
      return [g.lat, g.lon];
    }
  }
  return [38.7107, -9.1400];
}

// Explicit GPS refinements so key landmarks sit right beside their station plaza
const SPOT_GEO_OVERRIDES = {
  'site-arco-rua-augusta': [38.7072, -9.1342],
  'site-estadio-jose-alvalade': [38.7601, -9.1586],
  'site-jardim-campo-grande-lago': [38.7595, -9.1576],
  'aeroporto-terminal1-landmark': [38.7692, -9.1288],
  'site-parque-central-amadora': [38.7586, -9.2170],
  'site-centro-cultural-alfornelos': [38.7606, -9.2036],
  'site-mercado-pontinha': [38.7625, -9.1960],
  'site-mosteiro-odivelas': [38.7934, -9.1722],
  'site-quinta-senhor-roubado': [38.7860, -9.1708],
  'site-museu-traje-lumiar': [38.7736, -9.1588],
  'site-estacao-entrecampos': [38.7478, -9.1474],
  'site-culturgest-campo-pequeno': [38.7410, -9.1458],
  'site-igreja-anjos-monte-agudo': [38.7269, -9.1343],
  'site-quinta-pedagogica-olivais': [38.7610, -9.1112],
  'site-jardim-agua-cabo-ruivo': [38.7633, -9.1044]
};

function resolveSpotGeo(spot, idx) {
  if (SPOT_GEO_OVERRIDES[spot.id]) return SPOT_GEO_OVERRIDES[spot.id];
  if (GEO_PIN_MAP.has(spot.id)) return GEO_PIN_MAP.get(spot.id);
  if (EXTRA_LANDMARK_GEO[spot.id]) return EXTRA_LANDMARK_GEO[spot.id];
  const base = findParentStationGeo(spot);
  const angle = idx * 2.39996;
  const distDeg = 0.0014 + (idx % 3) * 0.0006;
  return [base[0] + Math.sin(angle) * distDeg * 0.85, base[1] + Math.cos(angle) * distDeg];
}

// Re-snap a single coordinate pair onto a dry, non-overlapping point clear of transit lanes
function findWalkableSidewalkNear(x, y, maxR = 420, transitSegments = [], extraPad = 36) {
  for (let r = 0; r <= maxR; r += 22) {
    const steps = r === 0 ? 1 : 12;
    for (let k = 0; k < steps; k += 1) {
      const ang = (k / steps) * Math.PI * 2;
      const cx = Math.round(x + Math.cos(ang) * r);
      const cy = Math.round(y + Math.sin(ang) * r);
      if (isPointInTagusRiver(cx, cy, 18)) continue;
      if (!isBuildingRectFree(cx - 16, cy - 16, 32, 32, 4)) continue;
      if (!isPointClearOfTransit(cx, cy, transitSegments, extraPad)) continue;
      return { x: cx, y: cy };
    }
  }
  return { x: Math.round(x), y: Math.round(y) };
}

function buildClearPatrolSegment(anchorX, anchorY, halfSpan = 48, transitSegments = [], axis = 'x') {
  const isClear = (px, py) =>
    !isPointInTagusRiver(px, py, 18) &&
    isBuildingRectFree(px - 15, py - 15, 30, 30, 2) &&
    isPointClearOfTransit(px, py, transitSegments, 36);

  const tryPoint = (cx, cy, targetAxis) => {
    if (!isClear(cx, cy)) return null;
    let neg = 0;
    for (let d = 6; d <= halfSpan; d += 6) {
      const px = targetAxis === 'x' ? cx - d : cx;
      const py = targetAxis === 'y' ? cy - d : cy;
      if (isClear(px, py)) neg = d;
      else break;
    }
    let pos = 0;
    for (let d = 6; d <= halfSpan; d += 6) {
      const px = targetAxis === 'x' ? cx + d : cx;
      const py = targetAxis === 'y' ? cy + d : cy;
      if (isClear(px, py)) pos = d;
      else break;
    }
    if (neg + pos < 28) return null;
    const center = targetAxis === 'x' ? cx : cy;
    const minVal = Math.round(center - neg);
    const maxVal = Math.round(center + pos);
    const midVal = Math.round((minVal + maxVal) * 0.5);
    return {
      patrolAxis: targetAxis,
      x: targetAxis === 'x' ? midVal : cx,
      y: targetAxis === 'y' ? midVal : cy,
      min: minVal,
      max: maxVal
    };
  };

  let best = null;
  for (let r = 0; r <= 560; r += 22) {
    const steps = r === 0 ? 1 : 12;
    for (let k = 0; k < steps; k += 1) {
      const ang = (k / steps) * Math.PI * 2;
      const cx = Math.round(anchorX + Math.cos(ang) * r);
      const cy = Math.round(anchorY + Math.sin(ang) * r);
      const seg = tryPoint(cx, cy, axis);
      if (seg) {
        const span = seg.max - seg.min;
        if (span >= Math.min(halfSpan * 1.4, 60)) return seg;
        if (!best || span > best.max - best.min) best = seg;
      }
    }
    if (best && best.max - best.min >= 36) return best;
  }
  if (best) return best;

  const altAxis = axis === 'x' ? 'y' : 'x';
  for (let r = 0; r <= 560; r += 22) {
    const steps = r === 0 ? 1 : 12;
    for (let k = 0; k < steps; k += 1) {
      const ang = (k / steps) * Math.PI * 2;
      const cx = Math.round(anchorX + Math.cos(ang) * r);
      const cy = Math.round(anchorY + Math.sin(ang) * r);
      const seg = tryPoint(cx, cy, altAxis);
      if (seg) return seg;
    }
  }

  const pt = findWalkableSidewalkNear(anchorX, anchorY, 520, transitSegments, 36);
  const center = axis === 'x' ? pt.x : pt.y;
  return { patrolAxis: axis, x: pt.x, y: pt.y, min: center, max: center };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rebuildResidentialAlongOsmRoads(transitSegments = []) {
  const rng = mulberry32(20261231);
  const parkBoxes = OUTER_LISBOA_PARK_ZONES.map((p) => ({ x: p.x - 16, y: p.y - 16, w: p.w + 32, h: p.h + 32 }));
  const runwayBox = { ...latLonToWorld(38.782, -9.146), w: 2800, h: 2400 };
  const out = [];
  let seq = 1;
  const MAX_BUILDINGS = 4400;

  const palettes = {
    'pombaline-azulejo': { walls: ['#f4e4c3', '#ebd48a', '#d9a85e', '#edd2cb', '#f2e8d5', '#e4eff5', '#d8e4ed'], trims: ['#1b4d89', '#1e3a8a', '#0f766e', '#9a3412', '#b45309'], roofs: ['#b84a32', '#a8422c', '#c25738'], tiles: ['#1d4ed8', '#0284c7', '#0f766e', '#b45309'], minS: 3, maxS: 5 },
    'avenidas-novas': { walls: ['#f3ede0', '#ebd48a', '#ece3d2', '#f0e7d8', '#e8dfd0', '#f4dcd2', '#d8e4ed'], trims: ['#57534e', '#15803d', '#1e3a8a', '#92400e', '#0f766e'], roofs: ['#a3432c', '#8c3c29', '#b45339'], tiles: ['#15803d', '#1e40af', '#ca8a04'], minS: 5, maxS: 7 },
    'alvalade-modernist': { walls: ['#f5ece0', '#ebd48a', '#d9a85e', '#f0dcd3', '#e2ede6', '#d8e4ed', '#f6e4bc'], trims: ['#475569', '#0f766e', '#b45309', '#1d4ed8', '#9a3412'], roofs: ['#b84a32', '#a84c35', '#9e4730', '#7c4a38'], tiles: ['#0284c7', '#ca8a04', '#16a34a', '#ea580c'], minS: 4, maxS: 8 },
    'olivais-suburban': { walls: ['#f1f3f5', '#eae6de', '#e8eef2', '#efece4', '#edd8c9', '#e2ece5', '#ebd48a'], trims: ['#475569', '#334155', '#64748b', '#0f766e', '#b45309'], roofs: ['#64748b', '#94a3b8', '#78716c', '#a8422c'], tiles: ['#dc2626', '#2563eb', '#eab308', '#0d9488'], minS: 5, maxS: 8 },
    'expo98-contemporary': { walls: ['#e8eef4', '#dfe7ef', '#f1f5f9', '#dbe4ed', '#e4eff6'], trims: ['#0284c7', '#334155', '#0f172a', '#0369a1'], roofs: ['#475569', '#64748b', '#334155'], tiles: ['#0284c7', '#38bdf8', '#0e7490'], minS: 6, maxS: 9 }
  };
  const signs = [
    'Pastelaria', 'Padaria', 'Cafetaria', 'Restaurante', 'Tasca', 'Cervejaria',
    'Churrasqueira', 'Farmacia', 'Mercearia', 'Frutaria', 'Mini-Mercado', 'Talho',
    'Peixaria', 'Papelaria', 'Livraria', 'Cabeleireiro', 'Barbearia', 'Tabacaria',
    'Florista', 'Lavandaria', 'Optica', 'Sapataria', 'Banco', 'Clinica'
  ];
  const awningPalette = ['#1b4d89', '#0f766e', '#b91c1c', '#15803d', '#b45309', '#1e40af', '#7c2d12', '#0369a1'];
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];

  const eraForGeo = (lat, lon) => {
    if (lon >= -9.106 && lat >= 38.754) return 'expo98-contemporary';
    if (lat >= 38.746 && lat < 38.768 && lon >= -9.168 && lon < -9.120) return 'alvalade-modernist';
    if (lat >= 38.724 && lat < 38.746 && lon >= -9.160 && lon < -9.126) return 'avenidas-novas';
    if (lat >= 38.760 || lon < -9.180 || lon > -9.112) return 'olivais-suburban';
    return 'pombaline-azulejo';
  };

  // Spatial bucket of Metro stations (cell = 1500u) to prioritize dense urban cores around all 50 stations!
  const STATION_CELL = 1500;
  const stationBuckets = new Map();
  for (const st of ALL_METRO_STATIONS) {
    if (!Number.isFinite(st.x) || !Number.isFinite(st.y)) continue;
    const key = `${Math.floor(st.x / STATION_CELL)},${Math.floor(st.y / STATION_CELL)}`;
    let b = stationBuckets.get(key);
    if (!b) { b = []; stationBuckets.set(key, b); }
    b.push(st);
  }
  const isNearAnyStation = (wx, wy, rad = 1450) => {
    const gx0 = Math.floor((wx - rad) / STATION_CELL);
    const gx1 = Math.floor((wx + rad) / STATION_CELL);
    const gy0 = Math.floor((wy - rad) / STATION_CELL);
    const gy1 = Math.floor((wy + rad) / STATION_CELL);
    const rSq = rad * rad;
    for (let gx = gx0; gx <= gx1; gx += 1) {
      for (let gy = gy0; gy <= gy1; gy += 1) {
        const b = stationBuckets.get(`${gx},${gy}`);
        if (!b) continue;
        for (let i = 0; i < b.length; i += 1) {
          const dx = b[i].x - wx;
          const dy = b[i].y - wy;
          if (dx * dx + dy * dy <= rSq) return true;
        }
      }
    }
    return false;
  };

  const tryPlaceLot = (cx, cy, nx, ny, side, road) => {
    if (out.length >= MAX_BUILDINGS) return false;
    const w = 104 + Math.round(rng() * 52);
    const h = 88 + Math.round(rng() * 38);
    const bx = Math.round(cx - w * 0.5);
    const by = Math.round(cy - h * 0.5);

    // Dry land on all 4 corners
    if (isPointInTagusRiver(bx, by, 16) || isPointInTagusRiver(bx + w, by, 16)) return false;
    if (isPointInTagusRiver(bx, by + h, 16) || isPointInTagusRiver(bx + w, by + h, 16)) return false;
    // Center & all 4 corners strictly off OSM roadways so buildings never block streets
    if (isPointOnOsmRoad(cx, cy, 8)) return false;
    if (isPointOnOsmRoad(bx + 6, by + 6, 4) || isPointOnOsmRoad(bx + w - 6, by + 6, 4)) return false;
    if (isPointOnOsmRoad(bx + 6, by + h - 6, 4) || isPointOnOsmRoad(bx + w - 6, by + h - 6, 4)) return false;
    if (!isRectClearOfTransit(bx, by, w, h, transitSegments, 22)) return false;
    if (bx < runwayBox.x + runwayBox.w && runwayBox.x < bx + w && by < runwayBox.y + runwayBox.h && runwayBox.y < by + h) return false;
    if (parkBoxes.some((pb) => bx < pb.x + pb.w && pb.x < bx + w && by < pb.y + pb.h && pb.y < by + h)) return false;
    // O(1) spatial hash check against ALL Metro stations, venues, doorway aprons, landmarks & earlier residential blocks
    if (!isBuildingRectFree(bx, by, w, h, 10)) return false;

    const geo = worldToLatLon(cx, cy);
    const archEra = eraForGeo(geo.lat, geo.lon);
    const pal = palettes[archEra];
    const hasAzulejo = archEra === 'pombaline-azulejo' ? rng() < 0.55 : archEra === 'avenidas-novas' ? rng() < 0.35 : archEra === 'alvalade-modernist' ? rng() < 0.2 : false;
    const hasGroundShop = rng() < 0.62;
    const shopSign = hasGroundShop ? pick(signs) : null;
    registerOccupiedRect(bx, by, w, h, `res-lisboa-${seq}`);
    out.push({
      id: `res-lisboa-${seq}`,
      name: `Predio de Lisboa #${seq}`,
      isPrivateResidence: true,
      x: bx,
      y: by,
      w,
      h,
      facing: ny * side > 0 ? 'north' : 'south',
      archEra,
      stories: pal.minS + Math.floor(rng() * (pal.maxS - pal.minS + 1)),
      wallColor: pick(pal.walls),
      trimColor: pick(pal.trims),
      roofColor: pick(pal.roofs),
      tileAccent: pick(pal.tiles),
      awningColor: pick(awningPalette),
      hasAzulejo,
      hasBalconies: true,
      hasGroundShop,
      shopSign,
      balconyColor: '#1f2937',
      windowSeed: Math.floor(rng() * 10000),
      _roadW: road.w || 42,
      _nx: nx * side,
      _ny: ny * side
    });
    seq += 1;
    return true;
  };

  // Partition real OSM roads into Pass 1 (near any of the 50 Metro stations!) and Pass 2 (outer avenues infill)
  const coreRoads = [];
  const otherRoads = [];
  for (let ri = 0; ri < OSM_ROADS.length; ri += 1) {
    const road = OSM_ROADS[ri];
    if (road.hw === 'pedestrian' || !road.pts || road.pts.length < 2) continue;
    const mid = road.pts[road.pts.length >> 1];
    if (isNearAnyStation(mid[0], mid[1], 1450)) coreRoads.push(road);
    else otherRoads.push(road);
  }

  const populateRoadPass = (roads, sampleStep) => {
    for (let ri = 0; ri < roads.length && out.length < MAX_BUILDINGS; ri += 1) {
      const road = roads[ri];
      const halfRoad = (road.w || 42) * 0.5;
      for (let pi = 0; pi < road.pts.length - 1 && out.length < MAX_BUILDINGS; pi += 1) {
        const p0 = road.pts[pi];
        const p1 = road.pts[pi + 1];
        const dx = p1[0] - p0[0];
        const dy = p1[1] - p0[1];
        const len = Math.hypot(dx, dy);
        if (len < 90) continue;
        const nx = -dy / len;
        const ny = dx / len;
        const numSlots = Math.max(1, Math.floor(len / sampleStep));
        for (let si = 0; si < numSlots && out.length < MAX_BUILDINGS; si += 1) {
          const t = (si + 0.5) / numSlots;
          const sx = p0[0] + dx * t;
          const sy = p0[1] + dy * t;
          for (const side of [1, -1]) {
            const offset = halfRoad + 74 + Math.round(rng() * 14);
            tryPlaceLot(Math.round(sx + nx * side * offset), Math.round(sy + ny * side * offset), nx, ny, side, road);
          }
        }
      }
    }
  };

  // Pass 1: Dense authentic Lisbon blocks around every Metro station (Telheiras, Lumiar, Carnide, Benfica, Alvalade, Olivais, etc.)
  populateRoadPass(coreRoads, 155);
  // Pass 2: City-wide continuous infill across remaining Lisbon avenues
  populateRoadPass(otherRoads, 220);

  // Ensure all 5 eras are represented even if sampling skips a pocket
  for (const [era, lat, lon] of [
    ['pombaline-azulejo', 38.7120, -9.1560],
    ['avenidas-novas', 38.7320, -9.1470],
    ['alvalade-modernist', 38.7540, -9.1475],
    ['olivais-suburban', 38.7615, -9.1180],
    ['expo98-contemporary', 38.7685, -9.0970]
  ]) {
    if (out.some((b) => b.archEra === era)) continue;
    const p = latLonToWorld(lat, lon);
    const snap = snapBuildingBesideOsmRoad(p.x, p.y, 130, 108, {
      pad: 14,
      transitSegments,
      reserveDoorApron: false
    });
    const pal = palettes[era];
    out.push({
      id: `res-lisboa-${seq}`,
      name: `Predio de Lisboa #${seq}`,
      isPrivateResidence: true,
      x: snap.x,
      y: snap.y,
      w: snap.w,
      h: snap.h,
      facing: snap.doorSide === 'north' ? 'north' : 'south',
      archEra: era,
      stories: pal.minS,
      wallColor: pal.walls[0],
      trimColor: pal.trims[0],
      roofColor: pal.roofs[0],
      tileAccent: pal.tiles[0],
      awningColor: awningPalette[0],
      hasAzulejo: era === 'pombaline-azulejo',
      hasBalconies: true,
      hasGroundShop: true,
      shopSign: signs[0],
      balconyColor: '#1f2937',
      windowSeed: seq * 17
    });
    seq += 1;
  }

  LISBOA_RESIDENTIAL_BUILDINGS.length = 0;
  for (const b of out) LISBOA_RESIDENTIAL_BUILDINGS.push(b);
  indexResidentialBuildings(LISBOA_RESIDENTIAL_BUILDINGS);
}

// Generate city-wide roadside trees, glowing cast-iron streetlamps, cafe esplanadas & quiosques
function rebuildOsmStreetscape(transitSegments = []) {
  const rng = mulberry32(20260719);
  OSM_STREET_TREES.length = 0;
  OSM_STREET_LAMPS.length = 0;
  OSM_STREET_PROPS.length = 0;

  const parkBoxes = OUTER_LISBOA_PARK_ZONES.map((p) => ({ x: p.x - 10, y: p.y - 10, w: p.w + 20, h: p.h + 20 }));
  const runwayBox = { ...latLonToWorld(38.782, -9.146), w: 2800, h: 2400 };
  const inRunway = (x, y) => x >= runwayBox.x && x <= runwayBox.x + runwayBox.w && y >= runwayBox.y && y <= runwayBox.y + runwayBox.h;
  const inPlayableWorld = (x, y) => x >= -15900 && x <= 9500 && y >= -19700 && y <= 4700;

  const extraStructBoxes = [];
  const pushStructBox = (s) => {
    if (!s) return;
    if (Number.isFinite(s.w) && Number.isFinite(s.h) && Number.isFinite(s.x) && Number.isFinite(s.y)) {
      extraStructBoxes.push({ x: s.x, y: s.y, w: s.w, h: s.h });
    } else if (Number.isFinite(s.radius) && Number.isFinite(s.x) && Number.isFinite(s.y)) {
      extraStructBoxes.push({ x: s.x - s.radius, y: s.y - s.radius, w: s.radius * 2, h: s.radius * 2 });
    }
  };
  for (const s of DECORATIVE_STRUCTURES) pushStructBox(s);
  for (const s of EXPO98_PARK_STRUCTURES) pushStructBox(s);
  for (const s of OUTER_LISBOA_PARK_STRUCTURES) pushStructBox(s);
  pushStructBox(FERRY_TERMINAL);
  pushStructBox(SANTA_JUSTA_LIFT);

  const isClearOfAllStructures = (x, y, pad = 12) => {
    if (!isBuildingRectFree(x - pad, y - pad, pad * 2, pad * 2, 4)) return false;
    for (let i = 0; i < extraStructBoxes.length; i += 1) {
      const b = extraStructBoxes[i];
      if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) {
        return false;
      }
    }
    return true;
  };

  // Lightweight spacing hashes so trees/lamps/props pack neatly without clumping
  const makeSpacer = (cell) => {
    const map = new Map();
    return {
      isFree(x, y, minDist) {
        const gx0 = Math.floor((x - minDist) / cell);
        const gx1 = Math.floor((x + minDist) / cell);
        const gy0 = Math.floor((y - minDist) / cell);
        const gy1 = Math.floor((y + minDist) / cell);
        const dSq = minDist * minDist;
        for (let gx = gx0; gx <= gx1; gx += 1) {
          for (let gy = gy0; gy <= gy1; gy += 1) {
            const b = map.get(`${gx},${gy}`);
            if (!b) continue;
            for (let i = 0; i < b.length; i += 1) {
              const dx = b[i][0] - x;
              const dy = b[i][1] - y;
              if (dx * dx + dy * dy < dSq) return false;
            }
          }
        }
        return true;
      },
      add(x, y) {
        const key = `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
        let b = map.get(key);
        if (!b) { b = []; map.set(key, b); }
        b.push([x, y]);
      }
    };
  };

  const treeSpace = makeSpacer(110);
  const lampSpace = makeSpacer(170);
  const propSpace = makeSpacer(120);
  const treePalette = [
    { c: '#3f7d52', highlight: '#65a676', jacaranda: false },
    { c: '#2f6f44', highlight: '#5d9f70', jacaranda: false },
    { c: '#487f57', highlight: '#73ad82', jacaranda: false },
    { c: '#7a58ab', highlight: '#b093dc', jacaranda: true }
  ];
  const parasolColors = ['#1b4d89', '#b91c1c', '#0f766e', '#eab308', '#ea580c', '#15803d', '#f8fafc'];

  // 1) Sidewalk cafe esplanadas right outside ground-floor commercial Pastelarias / Cafetarias / Restaurantes
  const cafeRx = /Pastelaria|Cafetaria|Restaurante|Cervejaria|Tasca|Churrasqueira/i;
  for (let i = 0; i < LISBOA_RESIDENTIAL_BUILDINGS.length && OSM_STREET_PROPS.length < 700; i += 1) {
    const b = LISBOA_RESIDENTIAL_BUILDINGS[i];
    if (!b.hasGroundShop || !cafeRx.test(b.shopSign || '')) continue;
    const nx = b._nx || 0;
    const ny = b._ny || 1;
    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.5;
    // Step slightly out toward the street curb in front of the shop facade
    const px = Math.round(cx - nx * (Math.max(b.w, b.h) * 0.5 + 18));
    const py = Math.round(cy - ny * (Math.max(b.w, b.h) * 0.5 + 18));
    if (!inPlayableWorld(px, py) || isPointInTagusRiver(px, py, 18) || inRunway(px, py)) continue;
    if (!isClearOfAllStructures(px, py, 6)) continue;
    if (!isPointClearOfTransit(px, py, transitSegments, 24)) continue;
    if (!propSpace.isFree(px, py, 92)) continue;
    propSpace.add(px, py);
    OSM_STREET_PROPS.push({
      id: `prop-esp-${OSM_STREET_PROPS.length + 1}`,
      type: 'esplanada',
      x: px,
      y: py,
      color: parasolColors[Math.floor(rng() * parasolColors.length)]
    });
  }

  // 2) Iconic Lisbon green refreshment quiosques near Metro station plazas
  for (let i = 0; i < ALL_METRO_STATIONS.length; i += 1) {
    const st = ALL_METRO_STATIONS[i];
    if (!Number.isFinite(st.spawnOutside?.x)) continue;
    for (const [ox, oy] of [[78, -56], [-82, -52], [86, 54], [-84, 58]]) {
      const qx = Math.round(st.spawnOutside.x + ox);
      const qy = Math.round(st.spawnOutside.y + oy);
      if (!inPlayableWorld(qx, qy) || isPointInTagusRiver(qx, qy, 20) || inRunway(qx, qy)) continue;
      if (isPointOnOsmRoad(qx, qy, 6)) continue;
      if (!isClearOfAllStructures(qx, qy, 18)) continue;
      if (!isPointClearOfTransit(qx, qy, transitSegments, 28)) continue;
      if (!propSpace.isFree(qx, qy, 140)) continue;
      propSpace.add(qx, qy);
      OSM_STREET_PROPS.push({
        id: `prop-quiosque-${i}`,
        type: 'quiosque',
        x: qx,
        y: qy,
        color: i % 3 === 0 ? '#166534' : '#0f766e'
      });
      break;
    }
  }

  // 3) Roadside trees & classic wrought-iron lamps along real OSM curbs
  const roadStride = Math.max(1, Math.floor(OSM_ROADS.length / 4500));
  for (let ri = 0; ri < OSM_ROADS.length; ri += roadStride) {
    const road = OSM_ROADS[ri];
    if (!road.pts || road.pts.length < 2) continue;
    const halfW = (road.w || 42) * 0.5;
    const isPed = road.hw === 'pedestrian';
    for (let pi = 0; pi < road.pts.length - 1; pi += 1) {
      const p0 = road.pts[pi];
      const p1 = road.pts[pi + 1];
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const len = Math.hypot(dx, dy);
      if (len < 75) continue;
      const nx = -dy / len;
      const ny = dx / len;
      const heading = Math.atan2(dy, dx);
      const count = Math.max(1, Math.floor(len / 120));

      for (let k = 0; k < count; k += 1) {
        const t = (k + 0.45) / count;
        const bx = p0[0] + dx * t;
        const by = p0[1] + dy * t;
        const side = (ri + k) % 2 === 0 ? 1 : -1;

        // Tree along sidewalk edge
        if (OSM_STREET_TREES.length < 4000) {
          const tx = Math.round(bx + nx * side * (halfW + 14));
          const ty = Math.round(by + ny * side * (halfW + 14));
          if (
            inPlayableWorld(tx, ty) &&
            !isPointInTagusRiver(tx, ty, 16) &&
            !inRunway(tx, ty) &&
            !isPointOnOsmRoad(tx, ty, 6) &&
            isClearOfAllStructures(tx, ty, 14) &&
            isPointClearOfTransit(tx, ty, transitSegments, 24) &&
            treeSpace.isFree(tx, ty, 102)
          ) {
            const pickT = rng() < 0.22 ? treePalette[3] : treePalette[Math.floor(rng() * 3)];
            treeSpace.add(tx, ty);
            OSM_STREET_TREES.push({ x: tx, y: ty, c: pickT.c, highlight: pickT.highlight, jacaranda: pickT.jacaranda });
          }
        }

        // Classic cast-iron Lisbon streetlamp
        if (OSM_STREET_LAMPS.length < 3200) {
          const lx = Math.round(bx - nx * side * (halfW + 11));
          const ly = Math.round(by - ny * side * (halfW + 11));
          if (
            inPlayableWorld(lx, ly) &&
            !isPointInTagusRiver(lx, ly, 14) &&
            !inRunway(lx, ly) &&
            !isPointOnOsmRoad(lx, ly, 4) &&
            isClearOfAllStructures(lx, ly, 10) &&
            isPointClearOfTransit(lx, ly, transitSegments, 20) &&
            lampSpace.isFree(lx, ly, 165)
          ) {
            lampSpace.add(lx, ly);
            OSM_STREET_LAMPS.push({ x: lx, y: ly });
          }
        }
      }
    }
  }

  indexOsmStreetTrees();
  indexOsmStreetLamps();
  indexOsmStreetProps();
}

let applied = false;
export function applyTrueOsmLisboaLayout() {
  if (applied) return;
  applied = true;
  resetOccupiedRects();

  // 0) Re-anchor all 9 Carris transit routes onto real Lisbon GPS stop chains FIRST
  // so every Metro station, venue, landmark, monument, Expo '98 sculpture, tree, and residential
  // block can cleanly stay clear of every vehicle lane!
  const routeGeo = {
    'tram-28e': [[38.7107, -9.1462], [38.7105, -9.1436], [38.7106, -9.1419], [38.7099, -9.1326], [38.7124, -9.1303]],
    'bus-737-758': [[38.7152, -9.1444], [38.7124, -9.1398], [38.7118, -9.1306], [38.7082, -9.1292], [38.7064, -9.1410]],
    'tram-15e': [[38.6976, -9.2082], [38.6948, -9.2062], [38.6964, -9.1942], [38.7061, -9.1449], [38.7076, -9.1368]],
    'tram-24e': [[38.7105, -9.1436], [38.7164, -9.1488], [38.7202, -9.1542]],
    'bus-736': [[38.7107, -9.1400], [38.7155, -9.1419], [38.7253, -9.1499], [38.7352, -9.1456], [38.7601, -9.1578]],
    'bus-728': [[38.6972, -9.2098], [38.6966, -9.2040], [38.7060, -9.1448], [38.7078, -9.1362], [38.7138, -9.1225], [38.7636, -9.0938], [38.7678, -9.0994]],
    'bus-746': [[38.7253, -9.1499], [38.7340, -9.1537], [38.7413, -9.1686], [38.7517, -9.1591]],
    'bus-706': [[38.7061, -9.1449], [38.7202, -9.1542], [38.7139, -9.1389], [38.7371, -9.1338], [38.7138, -9.1225]],
    'bus-744': [[38.7155, -9.1419], [38.7352, -9.1456], [38.7426, -9.1338], [38.7686, -9.1285], [38.7678, -9.0994]]
  };
  // Build a stitched drivable OSM road graph (T-junction splitting + 20u node merge) so every
  // Carris bus & tram route strictly follows real Lisbon asphalt streets and NEVER cuts across pavements!
  const nodes = [];
  const adj = [];
  const nodeGrid = new Map();
  const NODE_CELL = 36;
  const addGraphNode = (x, y) => {
    const gx = Math.floor(x / NODE_CELL);
    const gy = Math.floor(y / NODE_CELL);
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        const b = nodeGrid.get(`${gx + dx},${gy + dy}`);
        if (!b) continue;
        for (let k = 0; k < b.length; k += 1) {
          const id = b[k];
          if (Math.hypot(nodes[id].x - x, nodes[id].y - y) <= 20) return id;
        }
      }
    }
    const id = nodes.length;
    nodes.push({ x: Math.round(x), y: Math.round(y) });
    adj.push([]);
    const key = `${gx},${gy}`;
    let b = nodeGrid.get(key);
    if (!b) {
      b = [];
      nodeGrid.set(key, b);
    }
    b.push(id);
    return id;
  };

  const funCorridors = [
    { lo: latLonToWorld(38.7068, -9.1476), hi: latLonToWorld(38.7138, -9.1472) }, // Bica
    { lo: latLonToWorld(38.7158, -9.1422), hi: latLonToWorld(38.7150, -9.1444) }  // Gloria
  ].map(({ lo, hi }) => ({
    trackX: Math.round((lo.x + hi.x) * 0.5),
    topY: Math.min(lo.y, hi.y),
    bottomY: Math.max(lo.y, hi.y)
  }));
  const isNearFunicularCorridor = (x0, y0, x1, y1) => {
    const mx = (x0 + x1) * 0.5;
    const my = (y0 + y1) * 0.5;
    for (let fi = 0; fi < funCorridors.length; fi += 1) {
      const fc = funCorridors[fi];
      if (
        pointToSegmentProjection(x0, y0, fc.trackX, fc.topY, fc.trackX, fc.bottomY).dist <= 34 ||
        pointToSegmentProjection(x1, y1, fc.trackX, fc.topY, fc.trackX, fc.bottomY).dist <= 34 ||
        pointToSegmentProjection(mx, my, fc.trackX, fc.topY, fc.trackX, fc.bottomY).dist <= 34
      ) {
        return true;
      }
    }
    return false;
  };

  const drivableSegs = [];
  for (let ri = 0; ri < OSM_ROADS.length; ri += 1) {
    const r = OSM_ROADS[ri];
    if (r.hw === 'pedestrian') continue;
    const wPen =
      r.hw === 'primary' || r.hw === 'secondary' || r.hw === 'trunk'
        ? 1.0
        : r.hw === 'tertiary'
          ? 1.15
          : r.hw === 'residential'
            ? 1.6
            : 2.4;
    for (let i = 0; i < r.pts.length - 1; i += 1) {
      const x0 = r.pts[i][0];
      const y0 = r.pts[i][1];
      const x1 = r.pts[i + 1][0];
      const y1 = r.pts[i + 1][1];
      const segPen = isNearFunicularCorridor(x0, y0, x1, y1) ? wPen * 14 : wPen;
      drivableSegs.push({
        ri,
        x0,
        y0,
        x1,
        y1,
        wPen: segPen,
        splits: []
      });
    }
  }

  const S_CELL = 220;
  const sGrid = new Map();
  for (let i = 0; i < drivableSegs.length; i += 1) {
    const s = drivableSegs[i];
    const gx0 = Math.floor((Math.min(s.x0, s.x1) - 32) / S_CELL);
    const gx1 = Math.floor((Math.max(s.x0, s.x1) + 32) / S_CELL);
    const gy0 = Math.floor((Math.min(s.y0, s.y1) - 32) / S_CELL);
    const gy1 = Math.floor((Math.max(s.y0, s.y1) + 32) / S_CELL);
    for (let gx = gx0; gx <= gx1; gx += 1) {
      for (let gy = gy0; gy <= gy1; gy += 1) {
        const key = `${gx},${gy}`;
        let b = sGrid.get(key);
        if (!b) {
          b = [];
          sGrid.set(key, b);
        }
        b.push(i);
      }
    }
  }

  for (let i = 0; i < drivableSegs.length; i += 1) {
    const s = drivableSegs[i];
    for (const [px, py] of [[s.x0, s.y0], [s.x1, s.y1]]) {
      const b = sGrid.get(`${Math.floor(px / S_CELL)},${Math.floor(py / S_CELL)}`);
      if (!b) continue;
      for (let j = 0; j < b.length; j += 1) {
        const oi = b[j];
        if (oi === i) continue;
        const o = drivableSegs[oi];
        const proj = pointToSegmentProjection(px, py, o.x0, o.y0, o.x1, o.y1);
        if (proj.dist <= 30 && proj.t > 0.02 && proj.t < 0.98) {
          o.splits.push({ t: proj.t, x: proj.projX, y: proj.projY });
        }
      }
    }
  }

  for (let i = 0; i < drivableSegs.length; i += 1) {
    const s = drivableSegs[i];
    const pts = s.splits.length
      ? [{ t: 0, x: s.x0, y: s.y0 }, ...s.splits, { t: 1, x: s.x1, y: s.y1 }].sort((a, b) => a.t - b.t)
      : [{ x: s.x0, y: s.y0 }, { x: s.x1, y: s.y1 }];
    let prev = addGraphNode(pts[0].x, pts[0].y);
    for (let k = 1; k < pts.length; k += 1) {
      const cur = addGraphNode(pts[k].x, pts[k].y);
      if (cur !== prev) {
        const d = Math.hypot(nodes[cur].x - nodes[prev].x, nodes[cur].y - nodes[prev].y);
        if (d >= 1) {
          adj[prev].push({ to: cur, cost: d * s.wPen, ri: s.ri });
          adj[cur].push({ to: prev, cost: d * s.wPen, ri: s.ri });
        }
      }
      prev = cur;
    }
  }

  const comp = new Int32Array(nodes.length).fill(-1);
  let mainCid = 0;
  let mainSize = 0;
  for (let i = 0; i < nodes.length; i += 1) {
    if (comp[i] !== -1) continue;
    const cid = i;
    const q = [i];
    comp[i] = cid;
    for (let qi = 0; qi < q.length; qi += 1) {
      const edges = adj[q[qi]];
      for (let ei = 0; ei < edges.length; ei += 1) {
        const to = edges[ei].to;
        if (comp[to] === -1) {
          comp[to] = cid;
          q.push(to);
        }
      }
    }
    if (q.length > mainSize) {
      mainSize = q.length;
      mainCid = cid;
    }
  }

  const nearestMainNode = (x, y) => {
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < nodes.length; i += 1) {
      if (comp[i] !== mainCid) continue;
      const d = Math.hypot(nodes[i].x - x, nodes[i].y - y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  };

  const astarRoute = (start, goal, avoidSet = null) => {
    if (start < 0 || goal < 0) return null;
    if (start === goal) return { nodes: [start], ris: [] };
    const gx = nodes[goal].x;
    const gy = nodes[goal].y;
    const gScore = new Float64Array(nodes.length).fill(Infinity);
    const prevNode = new Int32Array(nodes.length).fill(-1);
    const prevRi = new Int32Array(nodes.length).fill(-1);
    gScore[start] = 0;
    const heap = [[Math.hypot(gx - nodes[start].x, gy - nodes[start].y), start]];
    const heapPush = (item) => {
      heap.push(item);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        const tmp = heap[p];
        heap[p] = heap[i];
        heap[i] = tmp;
        i = p;
      }
    };
    const heapPop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        while (true) {
          const l = i * 2 + 1;
          const r = l + 1;
          let s = i;
          if (l < heap.length && heap[l][0] < heap[s][0]) s = l;
          if (r < heap.length && heap[r][0] < heap[s][0]) s = r;
          if (s === i) break;
          const tmp = heap[s];
          heap[s] = heap[i];
          heap[i] = tmp;
          i = s;
        }
      }
      return top;
    };
    while (heap.length) {
      const [, u] = heapPop();
      if (u === goal) break;
      const gu = gScore[u];
      const edges = adj[u];
      for (let i = 0; i < edges.length; i += 1) {
        const e = edges[i];
        const edgeCost = avoidSet && avoidSet.has(e.ri) ? e.cost * 25 : e.cost;
        const ng = gu + edgeCost;
        if (ng < gScore[e.to]) {
          gScore[e.to] = ng;
          prevNode[e.to] = u;
          prevRi[e.to] = e.ri;
          heapPush([ng + Math.hypot(gx - nodes[e.to].x, gy - nodes[e.to].y), e.to]);
        }
      }
    }
    if (prevNode[goal] === -1) return null;
    const outNodes = [];
    const outRis = [];
    for (let c = goal; c !== -1; c = prevNode[c]) {
      outNodes.push(c);
      if (prevRi[c] !== -1) outRis.push(prevRi[c]);
    }
    outNodes.reverse();
    outRis.reverse();
    return { nodes: outNodes, ris: outRis };
  };

  const simplifyCollinearLeg = (nodeIds) => {
    if (nodeIds.length <= 2) return nodeIds;
    const kept = [nodeIds[0]];
    for (let i = 1; i < nodeIds.length - 1; i += 1) {
      const a = nodes[kept[kept.length - 1]];
      const b = nodes[nodeIds[i]];
      const c = nodes[nodeIds[i + 1]];
      const proj = pointToSegmentProjection(b.x, b.y, a.x, a.y, c.x, c.y);
      if (proj.dist >= 2.0) kept.push(nodeIds[i]);
    }
    kept.push(nodeIds[nodeIds.length - 1]);
    return kept;
  };

  const busRoadIndices = new Set();
  const tramRoadIndices = new Set();

  const orderedLines = [
    ...TRANSIT_LINES.filter((l) => l.id === 'tram-28e'),
    ...TRANSIT_LINES.filter((l) => l.id !== 'tram-28e')
  ];
  for (const line of orderedLines) {
    const chain = routeGeo[line.id];
    if (!chain) continue;
    const stopWps = line.waypoints.filter((wp) => wp.stopId);
    const stopCount = Math.min(chain.length, stopWps.length);
    const stopNodeIds = [];
    for (let i = 0; i < stopCount; i += 1) {
      const p = latLonToWorld(chain[i][0], chain[i][1]);
      stopNodeIds.push(nearestMainNode(p.x, p.y));
    }
    const targetSet = line.id === 'tram-28e' ? tramRoadIndices : busRoadIndices;
    const nextWps = [];
    const legCount = line.loopType === 'cycle' ? stopCount : Math.max(0, stopCount - 1);
    for (let i = 0; i < stopCount; i += 1) {
      const wp = stopWps[i];
      const nId = stopNodeIds[i];
      const np = nodes[nId];
      nextWps.push({
        x: np.x,
        y: np.y,
        stopId: wp.stopId,
        stopName: wp.stopName,
        platformX: np.x + 38,
        platformY: np.y - 38
      });
      if (i < legCount) {
        const nextStopIdx = (i + 1) % stopCount;
        const route = astarRoute(nId, stopNodeIds[nextStopIdx], line.mode === 'bus' ? tramRoadIndices : null);
        if (route) {
          for (let rIdx = 0; rIdx < route.ris.length; rIdx += 1) {
            targetSet.add(route.ris[rIdx]);
          }
          const simp = simplifyCollinearLeg(route.nodes);
          for (let k = 1; k < simp.length - 1; k += 1) {
            const mp = nodes[simp[k]];
            const prev = nextWps[nextWps.length - 1];
            if (Math.hypot(mp.x - prev.x, mp.y - prev.y) >= 2) {
              nextWps.push({ x: mp.x, y: mp.y });
            }
          }
        }
      }
    }
    // Remove any accidental zero-length consecutive non-stop duplicates while keeping every stop
    const cleaned = [];
    for (let i = 0; i < nextWps.length; i += 1) {
      const cur = nextWps[i];
      if (cleaned.length > 0 && !cur.stopId) {
        const prev = cleaned[cleaned.length - 1];
        if (Math.hypot(cur.x - prev.x, cur.y - prev.y) < 2) continue;
      }
      cleaned.push(cur);
    }
    if (cleaned.length >= 2) {
      line.waypoints = cleaned;
    }
  }

  // Widen real OSM streets traversed by Carris buses (two-way lane clearance) and trams
  widenOsmRoadForTransit(busRoadIndices, 56);
  widenOsmRoadForTransit(tramRoadIndices, 42);

  const transitSegments = [];
  for (const line of TRANSIT_LINES) {
    const wps = line.waypoints || [];
    const halfW = line.id === 'tram-28e' ? 14 : 25;
    for (let i = 0; i < wps.length - 1; i += 1) {
      transitSegments.push({ x0: wps[i].x, y0: wps[i].y, x1: wps[i + 1].x, y1: wps[i + 1].y, halfW });
    }
    if (line.loopType === 'cycle' && wps.length >= 2) {
      transitSegments.push({ x0: wps[wps.length - 1].x, y0: wps[wps.length - 1].y, x1: wps[0].x, y1: wps[0].y, halfW });
    }
  }
  indexTransitSegments(transitSegments);

  // 1) Ferry Terminal (Cais do Sodre waterfront) & Elevador de Santa Justa (1902)
  const ferryPt = latLonToWorld(38.7058, -9.1446);
  const ferrySnap = snapBuildingBesideOsmRoad(ferryPt.x, Math.min(ferryPt.y, getTagusCoastYAtX(ferryPt.x) - 55), FERRY_TERMINAL.w, FERRY_TERMINAL.h, {
    id: FERRY_TERMINAL.id,
    preferredDoorSide: 'north',
    pad: 18,
    transitSegments
  });
  Object.assign(FERRY_TERMINAL, ferrySnap);

  const sjPt = latLonToWorld(38.7121, -9.1394);
  const sjSnap = snapBuildingBesideOsmRoad(sjPt.x, sjPt.y, SANTA_JUSTA_LIFT.w, SANTA_JUSTA_LIFT.h, {
    id: SANTA_JUSTA_LIFT.id,
    preferredDoorSide: 'south',
    pad: 18,
    transitSegments
  });
  Object.assign(SANTA_JUSTA_LIFT, sjSnap);

  // 2) All 50 official Metropolitano de Lisboa stations at exact real GPS!
  for (const st of ALL_METRO_STATIONS) {
    const geo = METRO_STATION_GEO[st.id];
    if (!geo) continue;
    const p = latLonToWorld(geo.lat, geo.lon);
    const snap = snapBuildingBesideOsmRoad(p.x, p.y, st.w || 68, st.h || 72, {
      id: st.id,
      preferredDoorSide: 'south',
      pad: 14,
      transitSegments
    });
    st.x = snap.x;
    st.y = snap.y;
    st.w = snap.w;
    st.h = snap.h;
    st.doorSide = snap.doorSide;
    st.doorX = snap.doorX;
    st.doorY = snap.doorY;
    st.spawnOutside = snap.spawnOutside;
    if (CITY_METRO_WORLD_COORDS[st.id]) {
      CITY_METRO_WORLD_COORDS[st.id] = { x: snap.x, y: snap.y, w: snap.w, h: snap.h, doorX: snap.doorX, doorY: snap.doorY, spawnOutside: snap.spawnOutside };
    }
  }

  // 3) All 16 core historic venues (Bairro Alto, Chiado, Alfama) at real GPS
  const preferredCoreDoor = {
    'arcadas-chiado': 'north',
    'cafe-do-poeta': 'south'
  };
  for (const v of VENUES) {
    const ll = CORE_VENUE_GEO[v.id] || [38.7107, -9.1400];
    const p = latLonToWorld(ll[0], ll[1]);
    const snap = snapBuildingBesideOsmRoad(p.x, p.y, v.w, v.h, {
      id: v.id,
      preferredDoorSide: preferredCoreDoor[v.id] || 'south',
      pad: 16,
      transitSegments
    });
    v.x = snap.x;
    v.y = snap.y;
    v.w = snap.w;
    v.h = snap.h;
    v.doorSide = snap.doorSide;
    v.doorX = snap.doorX;
    v.doorY = snap.doorY;
    v.spawnOutside = snap.spawnOutside;
  }

  // 4) All 30 City District Spots + 138 Greater Lisboa Landmarks & Supermarkets
  const enterableById = new Map(ENTERABLE_LANDMARK_VENUES.map((v) => [v.id, v]));
  const allSpots = [...CITY_DISTRICT_SPOTS, ...LISBOA_CORRIDOR_LANDMARKS];
  for (let i = 0; i < allSpots.length; i += 1) {
    const spot = allSpots[i];
    const ll = resolveSpotGeo(spot, i);
    const p = latLonToWorld(ll[0], ll[1]);
    const w = spot.w || 180;
    const h = spot.h || 140;
    const snap = snapBuildingBesideOsmRoad(p.x, p.y, w, h, {
      id: spot.id,
      preferredDoorSide: spot.doorSide || 'south',
      pad: 16,
      transitSegments
    });
    spot.worldX = snap.x;
    spot.worldY = snap.y;
    spot.w = snap.w;
    spot.h = snap.h;
    spot.doorSide = snap.doorSide;
    spot.doorX = snap.doorX;
    spot.doorY = snap.doorY;
    spot.spawnOutside = snap.spawnOutside;

    const v = enterableById.get(spot.id);
    if (v) {
      v.x = snap.x;
      v.y = snap.y;
      v.w = snap.w;
      v.h = snap.h;
      v.doorSide = snap.doorSide;
      v.doorX = snap.doorX;
      v.doorY = snap.doorY;
      v.spawnOutside = snap.spawnOutside;
    }
  }

  // Update district worldCenter anchors to their real Metro station spawns
  for (const d of LISBOA_CITY_DISTRICTS) {
    const wc = CITY_METRO_WORLD_COORDS[d.stationId];
    if (wc) d.worldCenter = { x: wc.spawnOutside.x, y: wc.spawnOutside.y };
  }

  // 5) Decorative Monuments, Miradouro Rest Spots, Benches, Castanha Vendors & Staircases
  const decoGeo = {
    'monument-camoes': [38.7105, -9.1436],
    'statue-poeta-chiado': [38.7105, -9.1419],
    'fountain-chafariz-carmo': [38.7121, -9.1404],
    'fountain-chafariz-el-rei': [38.7105, -9.1292]
  };
  for (const d of DECORATIVE_STRUCTURES) {
    const ll = decoGeo[d.id] || [38.7107, -9.1400];
    const p = latLonToWorld(ll[0], ll[1]);
    const snap = snapBuildingBesideOsmRoad(p.x, p.y, d.w, d.h, { id: d.id, pad: 14, transitSegments, reserveDoorApron: false });
    d.x = snap.x;
    d.y = snap.y;
  }

  const restGeo = {
    'bench-bairro-alto': [38.7153, -9.1446],
    'bench-chiado': [38.7105, -9.1434],
    'bench-alfama': [38.7124, -9.1303]
  };
  for (const r of REST_SPOTS) {
    const ll = restGeo[r.id] || [38.7107, -9.1400];
    const p = latLonToWorld(ll[0], ll[1]);
    const pt = findWalkableSidewalkNear(p.x, p.y, 420, transitSegments);
    r.x = pt.x;
    r.y = pt.y;
  }

  // Riverside benches along real curved Tagus embankment from Belem to Santa Apolonia
  const benchLons = [-9.205, -9.180, -9.156, -9.146, -9.140, -9.134, -9.125];
  RIVERSIDE_BENCHES.forEach((b, idx) => {
    const lon = benchLons[idx % benchLons.length];
    const wp = latLonToWorld(38.705, lon);
    const cy = Math.round(getTagusCoastYAtX(wp.x) - 34);
    const pt = findWalkableSidewalkNear(wp.x, cy, 420, transitSegments);
    b.x = pt.x;
    b.y = pt.y;
    registerOccupiedRect(b.x - 20, b.y - 14, 40, 28, b.id);
  });

  const castanhaGeo = [
    [38.7108, -9.1422],
    [38.7138, -9.1392],
    [38.7154, -9.1442],
    [38.7122, -9.1308]
  ];
  CASTANHA_VENDORS.forEach((cv, idx) => {
    const ll = castanhaGeo[idx % castanhaGeo.length];
    const p = latLonToWorld(ll[0], ll[1]);
    const pt = findWalkableSidewalkNear(p.x, p.y, 420, transitSegments);
    cv.x = pt.x;
    cv.y = pt.y;
  });

  // 6) Real GPS Park Zones, Expo '98 Structures, Staircases, Miradouros & Jacaranda Boulevard Trees
  const parkGeo = {
    'park-eduardo-vii': [38.7284, -9.1536, 980, 1280],
    'park-jardim-zoologico': [38.7440, -9.1712, 920, 760],
    'park-gulbenkian': [38.7376, -9.1544, 720, 520],
    'park-campo-grande': [38.7556, -9.1558, 420, 960],
    'park-quinta-conchas': [38.7684, -9.1546, 860, 720],
    'park-bela-vista': [38.7484, -9.1180, 1200, 920],
    'park-alameda-lawn': [38.7370, -9.1354, 620, 140],
    'park-belem-imperio': [38.6964, -9.2066, 620, 320],
    'park-jardim-vasco-da-gama': [38.6956, -9.2044, 340, 220]
  };
  for (const pz of OUTER_LISBOA_PARK_ZONES) {
    const g = parkGeo[pz.id];
    if (!g) continue;
    const p = latLonToWorld(g[0], g[1]);
    pz.x = Math.round(p.x - g[2] * 0.5);
    pz.y = Math.round(p.y - g[3] * 0.5);
    pz.w = g[2];
    pz.h = g[3];
    if (Number.isFinite(pz.lakeX)) {
      pz.lakeX = Math.round(pz.x + pz.w * 0.25);
      pz.lakeY = Math.round(pz.y + pz.h * 0.30);
    }
    if (Number.isFinite(pz.rotundaX)) {
      const rp = latLonToWorld(38.7253, -9.1500);
      pz.rotundaX = rp.x;
      pz.rotundaY = rp.y;
    }
    if (Number.isFinite(pz.parterreX)) {
      pz.parterreX = Math.round(pz.x + pz.w * 0.15);
      pz.parterreY = Math.round(pz.y + pz.h * 0.15);
    }
    if (Number.isFinite(pz.fountainX)) {
      pz.fountainX = p.x;
      pz.fountainY = p.y;
    }
  }

  // Anchor Expo '98 outdoor icons (Gil, Water Volcanoes, As Tagides, Lynx, Homem-Sol, Flags) along real Alameda dos Oceanos
  // kept strictly dry, off transit lanes, non-overlapping, and registered in OCCUPIED_BUILDING_RECTS!
  const oceanosAnchor = latLonToWorld(38.7652, -9.0958);
  EXPO98_PARK_STRUCTURES.forEach((st, idx) => {
    const p = st.type === 'gil-mascot'
      ? oceanosAnchor
      : st.type === 'water-garden'
        ? latLonToWorld(38.7622, -9.0968)
        : latLonToWorld(38.7615 + idx * 0.00055, -9.0948);
    const rad = st.type === 'water-volcano' ? (st.radius || 13) + 5 : st.radius || 14;
    const sw = st.w || (st.radius ? rad * 2 : 28);
    const sh = st.h || (st.radius ? rad * 2 : 28);
    const pt = findWalkableSidewalkNear(p.x, p.y, 520, transitSegments, 40);
    st.x = st.w ? Math.round(pt.x - st.w * 0.5) : pt.x;
    st.y = st.h ? Math.round(pt.y - st.h * 0.5) : pt.y;
    registerOccupiedRect(
      st.w ? st.x : st.x - Math.round(sw * 0.5),
      st.h ? st.y : st.y - Math.round(sh * 0.5),
      sw,
      sh,
      st.id
    );
  });

  // Outer park structures anchored inside their real GPS park zones (and Areeiro plaza kept clear of vehicle lanes)
  const pombal = latLonToWorld(38.7253, -9.1500);
  const areeiro = latLonToWorld(38.7426, -9.1338);
  const belem = latLonToWorld(38.6936, -9.2057);
  const zoo = latLonToWorld(38.7438, -9.1712);
  for (const s of OUTER_LISBOA_PARK_STRUCTURES) {
    if (s.type === 'pombal-column') {
      const pt = findWalkableSidewalkNear(pombal.x, pombal.y, 420, transitSegments);
      s.x = pt.x;
      s.y = pt.y;
      const rad = s.radius || 22;
      registerOccupiedRect(s.x - rad, s.y - rad, rad * 2, rad * 2, s.id);
    } else if (s.type === 'areeiro-rotunda' || s.type === 'areeiro-oculus') {
      const pt = findWalkableSidewalkNear(areeiro.x + (s.type === 'areeiro-oculus' ? 84 : 0), areeiro.y, 480, transitSegments, 44);
      s.x = pt.x;
      s.y = pt.y;
      if (s.type === 'areeiro-rotunda') {
        registerOccupiedRect(s.x - 22, s.y - 22, 44, 44, s.id);
      }
    } else if (s.type === 'rosa-dos-ventos') {
      s.x = belem.x;
      s.y = Math.min(belem.y + 42, Math.round(getTagusCoastYAtX(belem.x) - 36));
    } else if (s.type === 'sala-thai') {
      const st = latLonToWorld(38.6960, -9.2040);
      s.x = st.x;
      s.y = st.y;
      registerOccupiedRect(s.x - 32, s.y - 24, 64, 48, s.id);
    } else if (s.type.startsWith('zoo-')) {
      s.x = zoo.x + ((s.x % 260) - 130);
      s.y = zoo.y + ((s.y % 200) - 100);
      if (Number.isFinite(s.x0)) { s.x0 = zoo.x - 280; s.x1 = zoo.x + 280; }
    } else if (s.type === 'boxwood-parterre' || s.type === 'park-summit-pillar' || s.type === 'estufa-conservatory') {
      const pe = latLonToWorld(38.7284, -9.1536);
      s.x = pe.x + ((s.x % 280) - 140);
      s.y = pe.y + ((s.y % 260) - 130);
    }
    if ((s.type === 'lynx-sculpture' || s.type === 'estufa-conservatory') && s.w && s.h) {
      registerOccupiedRect(s.x, s.y, s.w, s.h, s.id);
    }
  }

  // Staircases & Miradouro Viewpoints at real GPS hills
  const stairsGeo = {
    'stairs-ist-alameda': [38.7368, -9.1376],
    'stairs-fonte-luminosa': [38.7371, -9.1332],
    'stairs-graca-castelo': [38.7152, -9.1326],
    'stairs-sao-cristovao-castelo': [38.7124, -9.1362],
    'stairs-costa-do-castelo': [38.7146, -9.1352]
  };
  for (const st of LISBOA_STAIRCASES) {
    const ll = stairsGeo[st.id];
    if (!ll) continue;
    const p = latLonToWorld(ll[0], ll[1]);
    const pt = findWalkableSidewalkNear(p.x, p.y, 480, transitSegments, 36);
    st.x = Math.round(pt.x - st.w * 0.5);
    st.y = Math.round(pt.y - st.h * 0.5);
  }

  const vpGeo = {
    'miradouro-ist-alameda': [38.7368, -9.1382],
    'miradouro-fonte-luminosa': [38.7372, -9.1324],
    'miradouro-castelo-graca': [38.7140, -9.1338]
  };
  for (const vp of MIRADOURO_VIEWPOINTS) {
    const ll = vpGeo[vp.id];
    if (!ll) continue;
    const p = latLonToWorld(ll[0], ll[1]);
    vp.x = p.x;
    vp.y = p.y;
  }

  // Diagonal Avenida da Liberdade & Parque Eduardo VII Jacaranda rows at true GPS, kept off transit lanes!
  AV_LIBERDADE_PARQUE_JACARANDAS.forEach((t, idx) => {
    const frac = idx / Math.max(1, AV_LIBERDADE_PARQUE_JACARANDAS.length - 1);
    const lat = 38.7160 + frac * (38.7302 - 38.7160);
    const lon = -9.1422 + frac * (-9.1538 - (-9.1422));
    const side = idx % 2 === 0 ? -56 : 56;
    const p = latLonToWorld(lat, lon);
    const pt = findWalkableSidewalkNear(p.x + side, p.y, 420, transitSegments, 40);
    t.x = pt.x;
    t.y = pt.y;
    t.corridor = lat >= 38.7253 ? 'parque-eduardo-vii' : 'avenida-liberdade';
  });
  const av0 = latLonToWorld(38.7255, -9.1510);
  const av1 = latLonToWorld(38.7152, -9.1412);
  JACARANDA_CORRIDOR_ZONES[0].x = Math.min(av0.x, av1.x) - 180;
  JACARANDA_CORRIDOR_ZONES[0].y = Math.min(av0.y, av1.y) - 180;
  JACARANDA_CORRIDOR_ZONES[0].w = Math.abs(av1.x - av0.x) + 360;
  JACARANDA_CORRIDOR_ZONES[0].h = Math.abs(av1.y - av0.y) + 360;
  const pe0 = latLonToWorld(38.7318, -9.1566);
  const pe1 = latLonToWorld(38.7248, -9.1490);
  JACARANDA_CORRIDOR_ZONES[1].x = Math.min(pe0.x, pe1.x) - 160;
  JACARANDA_CORRIDOR_ZONES[1].y = Math.min(pe0.y, pe1.y) - 160;
  JACARANDA_CORRIDOR_ZONES[1].w = Math.abs(pe1.x - pe0.x) + 320;
  JACARANDA_CORRIDOR_ZONES[1].h = Math.abs(pe1.y - pe0.y) + 320;

  // 7) Funiculars (Bica & Gloria) and Aerial Cable Cars (exact IDs!) at real GPS
  const funGeo = {
    'funicular-bica': { lo: [38.7068, -9.1476], hi: [38.7138, -9.1472] },
    'funicular-gloria': { lo: [38.7158, -9.1422], hi: [38.7150, -9.1444] }
  };
  for (const fun of FUNICULAR_LINES) {
    const g = funGeo[fun.id];
    if (!g) continue;
    const lo = latLonToWorld(g.lo[0], g.lo[1]);
    const hi = latLonToWorld(g.hi[0], g.hi[1]);
    fun.trackX = Math.round((lo.x + hi.x) * 0.5);
    fun.bottomY = Math.max(lo.y, hi.y);
    fun.topY = Math.min(lo.y, hi.y);
    fun.passingLoopY = Math.round((fun.bottomY + fun.topY) * 0.5);
    const loS = findWalkableSidewalkNear(fun.trackX - 32, fun.bottomY, 420, transitSegments);
    let hiS = null;
    for (let r = 0; r <= 420 && !hiS; r += 22) {
      const steps = r === 0 ? 1 : 12;
      for (let k = 0; k < steps; k += 1) {
        const ang = (k / steps) * Math.PI * 2;
        const cx = Math.round(fun.trackX + Math.cos(ang) * r);
        const cy = Math.round(fun.topY + Math.sin(ang) * r);
        if (cy > fun.topY || cx < fun.trackX - 10) continue;
        if (isPointInTagusRiver(cx, cy, 18)) continue;
        if (!isBuildingRectFree(cx - 16, cy - 16, 32, 32, 4)) continue;
        if (!isPointClearOfTransit(cx, cy, transitSegments, 36)) continue;
        hiS = { x: cx, y: cy };
        break;
      }
    }
    if (!hiS) hiS = findWalkableSidewalkNear(fun.trackX - 24, fun.topY, 420, transitSegments);
    fun.lowerStation = { ...fun.lowerStation, x: fun.trackX, y: fun.bottomY, platformX: loS.x, platformY: loS.y };
    fun.upperStation = { ...fun.upperStation, x: fun.trackX, y: fun.topY, platformX: hiS.x, platformY: hiS.y };
  }

  const cableGeo = {
    'cablecar-telecabine-expo': { start: [38.7632, -9.0938], end: [38.7734, -9.0916] },
    'cablecar-telecabine-tagides': { start: [38.7618, -9.0942], end: [38.7668, -9.0934] },
    'cablecar-zoo-teleferico': { start: [38.7426, -9.1726], end: [38.7448, -9.1696] }
  };
  for (const cc of CABLE_CAR_LINES) {
    const g = cableGeo[cc.id];
    if (!g) continue;
    const pa = latLonToWorld(g.start[0], g.start[1]);
    const pb = latLonToWorld(g.end[0], g.end[1]);
    const sa = findWalkableSidewalkNear(pa.x, pa.y, 480, transitSegments, 44);
    const sb = findWalkableSidewalkNear(pb.x, pb.y, 480, transitSegments, 44);
    if (cc.startStation) {
      cc.startStation = { ...cc.startStation, x: pa.x, y: pa.y, platformX: sa.x, platformY: sa.y };
    }
    if (cc.endStation) {
      cc.endStation = { ...cc.endStation, x: pb.x, y: pb.y, platformX: sb.x, platformY: sb.y };
    }
    if (Array.isArray(cc.pylons) && cc.pylons.length >= 2) {
      const n = cc.pylons.length;
      cc.pylons = cc.pylons.map((_, idx) => {
        const t = idx / (n - 1);
        return {
          x: Math.round(pa.x + (pb.x - pa.x) * t),
          y: Math.round(pa.y + (pb.y - pa.y) * t)
        };
      });
    }
  }

  // 8) Post-building transit stop platforms on guaranteed walkable, off-lane sidewalks
  for (const line of TRANSIT_LINES) {
    for (const wp of line.waypoints) {
      if (!wp.stopId) continue;
      const plat = findWalkableSidewalkNear(wp.x + 36, wp.y - 36, 420, transitSegments, 24);
      wp.platformX = plat.x;
      wp.platformY = plat.y;
    }
  }

  // 9) Populate legacy STREETS export from major named OSM roads for backwards compatibility
  STREETS.length = 0;
  CROSSWALKS.length = 0;
  for (const r of OSM_ROADS) {
    if (r.hw === 'primary' || r.hw === 'secondary') {
      const xs = r.pts.map((pt) => pt[0]);
      const ys = r.pts.map((pt) => pt[1]);
      const x0 = Math.min(...xs);
      const y0 = Math.min(...ys);
      STREETS.push({ id: `osm-${r.id}`, x: x0, y: y0, w: Math.max(...xs) - x0 + r.w, h: Math.max(...ys) - y0 + r.w, style: 'bus-road', name: r.name });
    }
    if (STREETS.length >= 80) break;
  }

  // 9B) Reserve clear aprons around every funicular, cable car, and bus/tram platform before placing dense residential blocks
  for (const fun of FUNICULAR_LINES) {
    for (const st of [fun.lowerStation, fun.upperStation]) {
      if (st && Number.isFinite(st.platformX)) {
        registerOccupiedRect(st.platformX - 20, st.platformY - 20, 40, 40, `${fun.id}:plat`);
      }
    }
  }
  for (const cc of CABLE_CAR_LINES) {
    for (const st of [cc.startStation, cc.endStation]) {
      if (st && Number.isFinite(st.platformX)) {
        registerOccupiedRect(st.platformX - 20, st.platformY - 20, 40, 40, `${cc.id}:plat`);
      }
    }
  }
  for (const line of TRANSIT_LINES) {
    for (const wp of line.waypoints || []) {
      if (wp.stopId && Number.isFinite(wp.platformX)) {
        registerOccupiedRect(wp.platformX - 18, wp.platformY - 18, 36, 36, `${wp.stopId}:plat`);
      }
    }
  }

  // 10) Rebuild dense, non-overlapping Lisbon residential & mixed-use commercial blocks + roadside trees, lamps & urban props!
  rebuildResidentialAlongOsmRoads(transitSegments);
  rebuildOsmStreetscape(transitSegments);

  // 11) Anchor NPCs, Seasonal Crowds, Joggers, Bairro Alto Party Revelers, Random Corridors, Spawns & City Map Nodes
  const coreNpcPts = [
    [38.7107, -9.1421], [38.7108, -9.1398], [38.7124, -9.1458], [38.7104, -9.1318],
    [38.7152, -9.1444], [38.7138, -9.1390],
    // 6 Parque das Nacoes NPCs (npc-7..npc-12, all x > 2850!)
    [38.7634, -9.0942], [38.7646, -9.0948], [38.7658, -9.0956],
    [38.7672, -9.0964], [38.7684, -9.0944], [38.7696, -9.0952]
  ];
  AMBIENT_NPCS.forEach((actor, idx) => {
    const ll = coreNpcPts[idx % coreNpcPts.length];
    const p = latLonToWorld(ll[0], ll[1]);
    const seg = buildClearPatrolSegment(p.x, p.y, 48, transitSegments, idx % 3 === 1 ? 'y' : 'x');
    actor.patrolAxis = seg.patrolAxis;
    actor.x = seg.x;
    actor.y = seg.y;
    actor.min = seg.min;
    actor.max = seg.max;
  });

  const crowdPts = [
    [38.7106, -9.1415], [38.7112, -9.1304], [38.7062, -9.1442], [38.7132, -9.1410],
    [38.7138, -9.1228], [38.7114, -9.1448], [38.7664, -9.0952], [38.7638, -9.0964]
  ];
  SEASONAL_CROWD_NPCS.forEach((actor, idx) => {
    const ll = crowdPts[idx % crowdPts.length];
    const p = latLonToWorld(ll[0], ll[1]);
    const seg = buildClearPatrolSegment(p.x, p.y, 44, transitSegments, 'x');
    actor.patrolAxis = seg.patrolAxis;
    actor.x = seg.x;
    actor.y = seg.y;
    actor.min = seg.min;
    actor.max = seg.max;
  });

  // First 2 joggers along Tagus waterfront; remaining 2 in Parque das Nacoes (x > 2850)
  const joggerPts = [
    [38.7058, -9.1460],
    [38.7068, -9.1380],
    [38.7638, -9.0940],
    [38.7668, -9.0938]
  ];
  RIVERSIDE_JOGGERS.forEach((j, idx) => {
    const ll = joggerPts[idx % joggerPts.length];
    const wp = latLonToWorld(ll[0], ll[1]);
    const targetY = idx < 2 ? Math.min(wp.y, getTagusCoastYAtX(wp.x) - 42) : wp.y;
    const seg = buildClearPatrolSegment(wp.x, targetY, 80, transitSegments, 'x');
    j.patrolAxis = seg.patrolAxis;
    j.x = seg.x;
    j.y = seg.y;
    j.min = seg.min;
    j.max = seg.max;
    j.minX = seg.min;
    j.maxX = seg.max;
  });

  const barAnchor = latLonToWorld(38.7135, -9.1458);
  BAIRRO_ALTO_PARTY_REVELERS.forEach((rev, idx) => {
    const pt = findWalkableSidewalkNear(barAnchor.x + ((idx % 4) - 1.5) * 34, barAnchor.y + Math.floor(idx / 4) * 32, 420, transitSegments, 36);
    rev.x = pt.x;
    rev.y = pt.y;
  });

  const randomNpcAnchors = [
    [38.7107, -9.1418], [38.7107, -9.1404], [38.7108, -9.1388], [38.7116, -9.1308],
    [38.7124, -9.1456], [38.7146, -9.1444], [38.7139, -9.1392], [38.7155, -9.1422],
    [38.7196, -9.1454], [38.7224, -9.1476], [38.7254, -9.1502], [38.7284, -9.1536],
    [38.7352, -9.1454], [38.7370, -9.1338], [38.7426, -9.1338], [38.7445, -9.1482],
    [38.7556, -9.1558], [38.7376, -9.1544], [38.7438, -9.1712], [38.6962, -9.2054],
    [38.7634, -9.0942], [38.7658, -9.0956], [38.7678, -9.0948], [38.7694, -9.0952]
  ];
  const isSegFullyClear = (seg) => {
    for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
      const val = seg.min + (seg.max - seg.min) * frac;
      const px = seg.patrolAxis === 'x' ? val : seg.x;
      const py = seg.patrolAxis === 'y' ? val : seg.y;
      if (isPointInTagusRiver(px, py, 18)) return false;
      if (!isBuildingRectFree(px - 15, py - 15, 30, 30, 2)) return false;
      if (!isPointClearOfTransit(px, py, transitSegments, 36)) return false;
    }
    return true;
  };

  LISBOA_RANDOM_NPC_CORRIDORS.length = 0;
  for (let i = 0; i < randomNpcAnchors.length; i += 1) {
    const p = latLonToWorld(randomNpcAnchors[i][0], randomNpcAnchors[i][1]);
    const seg = buildClearPatrolSegment(p.x, p.y, 48, transitSegments, 'x');
    if (isSegFullyClear(seg)) LISBOA_RANDOM_NPC_CORRIDORS.push(seg);
  }

  const randomJoggerAnchors = [
    [38.7058, -9.1460], [38.7068, -9.1380], [38.7064, -9.1412], [38.6960, -9.2050],
    [38.7284, -9.1536], [38.7376, -9.1544], [38.7440, -9.1712], [38.7556, -9.1558],
    [38.7638, -9.0940], [38.7668, -9.0938], [38.7686, -9.0944], [38.7484, -9.1180]
  ];
  LISBOA_RANDOM_JOGGER_CORRIDORS.length = 0;
  for (let i = 0; i < randomJoggerAnchors.length; i += 1) {
    const wp = latLonToWorld(randomJoggerAnchors[i][0], randomJoggerAnchors[i][1]);
    const targetY = i < 3 ? Math.min(wp.y, getTagusCoastYAtX(wp.x) - 42) : wp.y;
    const seg = buildClearPatrolSegment(wp.x, targetY, 64, transitSegments, 'x');
    if (isSegFullyClear(seg)) LISBOA_RANDOM_JOGGER_CORRIDORS.push(seg);
  }

  const spawnAnchors = [
    [38.7107, -9.1418],
    [38.7107, -9.1410],
    [38.7109, -9.1400],
    [38.7104, -9.1426],
    [38.7112, -9.1422],
    [38.7114, -9.1408],
    [38.7102, -9.1414],
    [38.7100, -9.1400]
  ];
  const usedSpawns = [];
  MULTIPLAYER_SPAWN_POINTS.forEach((sp, idx) => {
    const p = latLonToWorld(spawnAnchors[idx % spawnAnchors.length][0], spawnAnchors[idx % spawnAnchors.length][1]);
    let pt = findWalkableSidewalkNear(p.x, p.y, 420, transitSegments);
    // Guarantee pairwise separation >= 34u between all 8 multiplayer spawn points
    if (usedSpawns.some((u) => Math.hypot(u.x - pt.x, u.y - pt.y) < 34)) {
      for (let r = 42; r <= 420; r += 26) {
        let found = false;
        for (let k = 0; k < 12; k += 1) {
          const ang = (k / 12) * Math.PI * 2;
          const cx = Math.round(p.x + Math.cos(ang) * r);
          const cy = Math.round(p.y + Math.sin(ang) * r);
          if (isPointInTagusRiver(cx, cy, 18)) continue;
          if (!isBuildingRectFree(cx - 16, cy - 16, 32, 32, 4)) continue;
          if (!isPointClearOfTransit(cx, cy, transitSegments, 36)) continue;
          if (usedSpawns.some((u) => Math.hypot(u.x - cx, u.y - cy) < 34)) continue;
          pt = { x: cx, y: cy };
          found = true;
          break;
        }
        if (found) break;
      }
    }
    usedSpawns.push(pt);
    sp.x = pt.x;
    sp.y = pt.y;
  });

  // Update interactive city map nodes to real Metro station GPS positions
  for (const node of LISBOA_CITY_MAP_NODES) {
    if (node.id === 'overworld') {
      const p = latLonToWorld(38.7107, -9.1418);
      node.worldX = p.x;
      node.worldY = p.y;
      continue;
    }
    const dist = LISBOA_CITY_DISTRICTS.find((d) => d.id === node.id);
    if (dist?.worldCenter) {
      node.worldX = dist.worldCenter.x;
      node.worldY = dist.worldCenter.y;
    }
  }
}
