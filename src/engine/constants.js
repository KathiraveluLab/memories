import {
  WORLD_MIN_X,
  WORLD_MAX_X,
  WORLD_MIN_Y,
  WORLD_WIDTH,
  WORLD_HEIGHT,
  INTERIOR_WIDTH,
  INTERIOR_HEIGHT,
  WATERFRONT_Y,
  NEIGHBORHOODS,
  ALL_LISBOA_NEIGHBORHOODS,
  DECORATIVE_STRUCTURES,
  EXPO98_PARK_STRUCTURES,
  OUTER_LISBOA_PARK_STRUCTURES,
  FERRY_TERMINAL,
  FERRY_DESTINATIONS,
  SANTA_JUSTA_LIFT,
  SANTA_JUSTA_PANORAMA_LANDMARKS,
  METRO_LINE,
  METRO_NETWORK_LINES,
  METRO_STATIONS,
  CITY_METRO_STATIONS,
  ALL_METRO_STATIONS,
  LISBOA_CITY_DISTRICTS,
  CITY_DISTRICT_SPOTS,
  LISBOA_CORRIDOR_LANDMARKS,
  ENTERABLE_LANDMARK_VENUES,
  ALL_ENTERABLE_VENUES,
  findEnterableVenueById,
  CITY_DISTRICT_PORTALS,
  OVERWORLD_CITY_GATEWAYS,
  getWalkingAvenuesFrom,
  getLisboaZoneShortName,
  computeLisboaWalkingRoute,
  getMetroLineById,
  getStationLineIds,
  getDirectStationsOnLine,
  computeMetroNetworkRoute,
  VENUES,
  LISBOA_RESIDENTIAL_BUILDINGS,
  REST_SPOTS,
  TRANSIT_LINES,
  FUNICULAR_LINES,
  CABLE_CAR_LINES,
  MILESTONE_MEMORIES,
  AMBIENT_NPCS,
  SEASONAL_CROWD_NPCS,
  RIVERSIDE_JOGGERS,
  LISBOA_RANDOM_NPC_CORRIDORS,
  LISBOA_RANDOM_JOGGER_CORRIDORS,
  RIVERSIDE_BENCHES,
  CASTANHA_VENDORS,
  CASTANHA_CONE_ITEM,
  isBairroAltoPartyTime,
  DEFAULT_MONTH,
  LISBOA_MONTHS,
  getMonthInfo,
  getTerrainElevation,
  latLonToWorld,
  isPointInTagusRiver,
  pointToSegmentProjection,
  PLAYER_OUTFITS,
  getAllTransitStops,
  getAllMemoryCatalog,
  getNeighborhoodAt,
  getNeighborhoodForX
} from '../data.js';

import {
  VEHICLE_BRAKE_LOOKAHEAD,
  getVehicleDimensions,
  getVehicleLaneOffset,
  getLanePoint,
  getWaypointLaneTarget,
  toVehicleLocal,
  pointIntersectsVehicle,
  isPedestrianAheadOfVehicle,
  vehiclesOverlapOBB,
  shouldYieldToOtherVehicle
} from './vehiclePhysics.js';

export {
  VEHICLE_BRAKE_LOOKAHEAD,
  getVehicleDimensions,
  getVehicleLaneOffset,
  getLanePoint,
  getWaypointLaneTarget,
  toVehicleLocal,
  pointIntersectsVehicle,
  isPedestrianAheadOfVehicle,
  vehiclesOverlapOBB,
  shouldYieldToOtherVehicle
};

export const INITIAL_EUROS = 120.0;
export const INITIAL_ENERGY = 100;
export const INITIAL_FULLNESS = 85;
export const DAY_START_MINUTES = 9 * 60; // 09:00
export const EVENING_SUGGEST_MINUTES = 21 * 60 + 30; // 21:30
export const OVERNIGHT_COST_EUR = 18.0;
export const LOW_FUND_STIPEND_THRESHOLD = 25.0;
export const LOW_FUND_STIPEND_AMOUNT = 25.0;
export const PLAYER_RADIUS = 13;
export const PERSON_SEPARATION_DIST = PLAYER_RADIUS * 2 + 2;
export const VEHICLE_HALF_LEN = 40;
export const VEHICLE_HALF_WIDTH = 10.5;
export const BASE_WALK_SPEED = 64;
export const INTERIOR_WALK_SPEED = 76;
export const INTERACT_DISTANCE = 76;
export const CRITICAL_LOW_ENERGY_THRESHOLD = 20;
export const PROPORTIONAL_SLOWDOWN_THRESHOLD = 70;

export const VENUE_MAP = new Map(ALL_ENTERABLE_VENUES.map((v) => [v.id, v]));
export const METRO_MAP = new Map(ALL_METRO_STATIONS.map((m) => [m.id, m]));
export const CITY_DISTRICT_MAP = new Map(LISBOA_CITY_DISTRICTS.map((d) => [d.id, d]));
export const FERRY_DEST_MAP = new Map(FERRY_DESTINATIONS.map((d) => [d.id, d]));
export const REST_SPOT_MAP = new Map(REST_SPOTS.map((s) => [s.id, s]));
export const RIVERSIDE_BENCH_MAP = new Map(RIVERSIDE_BENCHES.map((b) => [b.id, b]));
export const CASTANHA_VENDOR_MAP = new Map(CASTANHA_VENDORS.map((c) => [c.id, c]));
export const TRANSIT_LINE_MAP = new Map(TRANSIT_LINES.map((l) => [l.id, l]));
export const FUNICULAR_MAP = new Map(FUNICULAR_LINES.map((f) => [f.id, f]));
export const CABLE_CAR_MAP = new Map(CABLE_CAR_LINES.map((c) => [c.id, c]));

export function computeCableCarCabinPose(cc, cabinIndex = 0, { isPlayerRide = false } = {}) {
  const count = Math.max(1, cc.cabinCount || 4);
  let t;
  let laneSign;
  if (isPlayerRide) {
    t = clamp(Number.isFinite(cc.rideProgress) ? cc.rideProgress : 0, 0, 1);
    laneSign = (cc.rideDir || 1) >= 0 ? -1 : 1;
  } else {
    const u = ((cc.phase || 0) + cabinIndex / count) % 1;
    if (cabinIndex % 2 === 0) {
      t = u;
      laneSign = -1;
    } else {
      t = 1 - u;
      laneSign = 1;
    }
  }
  const s0 = cc.startStation;
  const s1 = cc.endStation;
  const latOff = (cc.laneOffset || 6) * laneSign;
  const isEW = cc.axis === 'ew';
  const x = s0.x + (s1.x - s0.x) * t + (isEW ? 0 : latOff);
  const y = s0.y + (s1.y - s0.y) * t + (isEW ? latOff : 0);
  const baseGroundZ = getTerrainElevation(x, y);
  const sag = Math.sin(t * Math.PI) * 6;
  const anchorZ = isEW
    ? baseGroundZ
    : Math.max(getTerrainElevation(s0.x, s0.y), getTerrainElevation(s1.x, s1.y));
  const cableZ = anchorZ + (cc.cableHeightZ || 110) - sag;
  const cabinZ = cableZ - 18;
  return {
    x,
    y,
    cableZ,
    cabinZ,
    groundZ: baseGroundZ,
    altitudeAboveGround: Math.max(10, cabinZ - baseGroundZ),
    t,
    laneSign
  };
}

export function createInitialCableCars() {
  return CABLE_CAR_LINES.map((line) => ({
    ...line,
    phase: 0,
    rideProgress: 0,
    rideDir: 1
  }));
}

export function computeFunicularCarPose(fun, carIndex = 0) {
  const t = clamp(carIndex === 0 ? fun.progress : 1 - fun.progress, 0, 1);
  const y = fun.bottomY + (fun.topY - fun.bottomY) * t;
  const loopSpread = Math.exp(-Math.pow((t - 0.5) / 0.14, 2));
  const side = carIndex === 0 ? -1 : 1;
  const x = fun.trackX + side * (fun.passingHalfOffset || 14) * loopSpread;
  const z = getTerrainElevation(x, y);
  const climbing = carIndex === 0 ? fun.dir > 0 : fun.dir < 0;
  return { x, y, z, t, climbing };
}

export function createInitialFuniculars() {
  return FUNICULAR_LINES.map((line, idx) => ({
    ...line,
    progress: idx === 0 ? 0.05 : 0.94,
    dir: idx === 0 ? 1 : -1,
    dwellRemaining: 0
  }));
}
export const ALL_STOPS = getAllTransitStops();
export const STOP_MAP = new Map(ALL_STOPS.map((s) => [s.stopId, s]));
export const ALL_MEMORIES = getAllMemoryCatalog();

export const SOLID_OVERWORLD_RECTS = [
  ...VENUES.map((v) => ({ x: v.x, y: v.y, w: v.w, h: v.h, id: v.id })),
  ...LISBOA_RESIDENTIAL_BUILDINGS.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, id: b.id })),
  ...DECORATIVE_STRUCTURES.map((d) => ({ x: d.x, y: d.y, w: d.w, h: d.h, id: d.id })),
  ...ALL_METRO_STATIONS.filter((m) => Number.isFinite(m.x)).map((m) => ({ x: m.x, y: m.y, w: m.w, h: m.h, id: m.id })),
  ...CITY_DISTRICT_SPOTS.map((s) => ({ x: s.worldX, y: s.worldY, w: s.w, h: s.h, id: s.id })),
  ...LISBOA_CORRIDOR_LANDMARKS.map((s) => ({ x: s.worldX, y: s.worldY, w: s.w, h: s.h, id: s.id })),
  { x: FERRY_TERMINAL.x, y: FERRY_TERMINAL.y, w: FERRY_TERMINAL.w, h: FERRY_TERMINAL.h, id: FERRY_TERMINAL.id },
  { x: SANTA_JUSTA_LIFT.x, y: SANTA_JUSTA_LIFT.y, w: SANTA_JUSTA_LIFT.w, h: SANTA_JUSTA_LIFT.h, id: SANTA_JUSTA_LIFT.id },
  // Aeroporto Humberto Delgado (LIS) Fenced Airside Runway 03/21 Perimeter (real GPS)
  (() => {
    const rw = latLonToWorld(38.782, -9.146);
    return { x: rw.x, y: rw.y, w: 2800, h: 1200, id: 'aeroporto-runway-fence' };
  })(),
  // Solid outdoor sculptures, water volcanoes, fountains & plaza monuments (prevents players/NPCs walking through Gil or fountains!)
  ...[...EXPO98_PARK_STRUCTURES, ...OUTER_LISBOA_PARK_STRUCTURES]
    .map((s) => {
      if (s.type === 'gil-mascot') return { x: s.x - 14, y: s.y - 9, w: 28, h: 18, id: s.id };
      if (s.type === 'homem-sol') return { x: s.x - 18, y: s.y - 14, w: 36, h: 28, id: s.id };
      if (s.type === 'expo-vent-tower') return { x: s.x - 8, y: s.y - 8, w: 16, h: 16, id: s.id };
      if (s.type === 'water-volcano') {
        const rad = (s.radius || 13) + 5;
        return { x: s.x - rad, y: s.y - rad, w: rad * 2, h: rad * 2, id: s.id };
      }
      if (s.type === 'tagides-fountain') {
        const rad = s.radius || 20;
        return { x: s.x - rad, y: s.y - rad, w: rad * 2, h: rad * 2, id: s.id };
      }
      if (s.type === 'pombal-column') {
        const rad = s.radius || 22;
        return { x: s.x - rad, y: s.y - rad, w: rad * 2, h: rad * 2, id: s.id };
      }
      if (s.type === 'areeiro-rotunda') {
        const rad = 22;
        return { x: s.x - rad, y: s.y - rad, w: rad * 2, h: rad * 2, id: s.id };
      }
      if (s.type === 'sala-thai') {
        return { x: s.x - 32, y: s.y - 24, w: 64, h: 48, id: s.id };
      }
      if ((s.type === 'lynx-sculpture' || s.type === 'estufa-conservatory') && s.w && s.h) {
        return { x: s.x, y: s.y, w: s.w, h: s.h, id: s.id };
      }
      return null;
    })
    .filter(Boolean)
];

export const FERRY_PIER_ZONES = {
  exitY: 168,
  exitHalfWidth: 68,
  gangwayY: 266,
  gangwayHalfWidth: 165
};

export const INTERIOR_STATIONS = {
  counter: { x: 380, y: 205, radius: 74, label: 'Proprietor Counter' },
  display: { x: 175, y: 245, radius: 66, label: 'Local Display' },
  exitMat: { x: 380, y: 416, halfWidth: 60, triggerY: 404 }
};

export const METRO_PLATFORM_ZONES = {
  escalatorTopY: 74,
  escalatorBottomY: 174,
  escalatorExitTriggerY: 172,
  escalatorHalfWidth: 56,
  boardingZoneY: 266,
  boardingHalfWidth: 165,
  transferX: 658,
  transferY: 206,
  transferRadius: 68
};

export const METRO_ESCALATOR_DURATION = 1.0;
export const METRO_TRANSFER_DURATION = 1.1;
export const METRO_RIDE_BASE_DURATION = 3.0;
export const METRO_RIDE_EXTRA_HOP_DURATION = 1.2;
export const SANTA_JUSTA_RIDE_DURATION = 3.2;
export const CITY_AVENUE_WALK_DURATION = 1.45;

export const SOLID_INTERIOR_RECTS = [
  { x: 62, y: 204, w: 72, h: 118 },
  { x: 590, y: 225, w: 92, h: 54 },
  { x: 590, y: 325, w: 92, h: 54 }
];

export function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function formatClock(minutesOfDay) {
  const normalized = ((Math.floor(minutesOfDay) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getDayPhase(minutesOfDay) {
  const m = ((Math.floor(minutesOfDay) % 1440) + 1440) % 1440;
  if (m < 12 * 60) return { id: 'morning', label: 'MORNING' };
  if (m < 17 * 60) return { id: 'afternoon', label: 'AFTERNOON' };
  if (m < 19 * 60 + 30) return { id: 'golden', label: 'GOLDEN HOUR' };
  return { id: 'evening', label: 'EVENING' };
}

export function getPortugueseTimeSalutation(minutesOfDay) {
  const phase = getDayPhase(minutesOfDay);
  if (phase.id === 'morning') return 'Bom dia';
  if (phase.id === 'afternoon') return 'Boa tarde';
  return 'Boa noite';
}

export function hashSpeakerVoiceSeed(nameOrId = '') {
  const s = String(nameOrId || 'Lisboa');
  let h = 7;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) % 499;
  }
  // Always return an even seed >= 4 so host voices alternate cleanly against the player's odd seed (1)
  return Math.max(4, h * 2);
}

export function toSpokenPortugueseItemName(rawName = '') {
  let s = String(rawName || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s*&\s*/g, ' e ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return 'especialidade da casa';

  const exactMap = [
    [/\bVisitor Guide$/i, 'guia de visita'],
    [/^Bairro Alto Illustrated Map$/i, 'mapa ilustrado do Bairro Alto'],
    [/^1755 Lisbon Etching Print$/i, 'gravura historica de Lisboa'],
    [/^Ceramic Andorinha Swallow$/i, 'andorinha de ceramica portuguesa'],
    [/^Tram 28E Linocut Print$/i, 'gravura do eletrico vinte e oito'],
    [/^Fado em Lisboa 7-inch Vinyl$/i, 'disco de vinil de fado em Lisboa'],
    [/^Pocket Book of Lisbon Verse$/i, 'livro de poesia de Lisboa'],
    [/^Chiado Linen Sketchbook$/i, 'caderno de desenho do Chiado'],
    [/^Pombaline Architecture Folio$/i, 'album de arquitetura pombalina'],
    [/^Calcada Wave Stone Coaster$/i, 'base de copo em calcada portuguesa'],
    [/^Tin of Convent Almond Sweets$/i, 'caixa de doces conventuais de amendoa'],
    [/^Cork Travel Journal$/i, 'diario de viagem em cortica'],
    [/^Navegante Cork Sleeve$/i, 'porta-passe de cortica'],
    [/^Cloister e Treasury Visit Pass$/i, 'bilhete para o claustro e tesouro'],
    [/^Illustrated Se de Lisboa Guide$/i, 'guia ilustrado da Se de Lisboa'],
    [/^Cobalt Azulejo Tile$/i, 'azulejo azul pintado a mao'],
    [/^Hand-Painted Azulejo Tile$/i, 'azulejo pintado a mao'],
    [/^Tagus Caravel Mini-Panel$/i, 'painel de azulejos da caravela do Tejo'],
    [/^Illustrated Sardine Conserva$/i, 'lata ilustrada de conserva de sardinha'],
    [/^Fig e Almond Sweet Pack$/i, 'pacote de doces de figo e amendoa'],
    [/^Lisboa Citrus e Mint Refreshment$/i, 'refresco de citrinos e hortela'],
    [/^Lioz Limestone Torre de Belem$/i, 'miniatura da Torre de Belem'],
    [/^Brass Armillary Sphere Charm$/i, 'esfera armilar em latao'],
    [/^Pombaline Brass Tram e Lift Pin Set$/i, 'conjunto de emblemas do eletrico'],
    [/^Estacao do Rossio Horseshoe Arch Print$/i, 'gravura da Estacao do Rossio'],
    [/^Estufa Fria Botanical Folio$/i, 'album botanico da Estufa Fria'],
    [/^Avenida Floral Calcada Plaque$/i, 'placa de calcada portuguesa da Avenida'],
    [/^Cargaleiro Geometric Azulejo Panel$/i, 'painel geometrico de azulejos'],
    [/^Aqueduto das Aguas Livres Arch Print$/i, 'gravura do Aqueduto das Aguas Livres'],
    [/^Concert Tour T-Shirt$/i, 'camisola do concerto'],
    [/^Premio Valmor Lisbon Mansions Guide$/i, 'guia de palacetes de Lisboa'],
    [/^Almada Negreiros Geometric Line Print$/i, 'gravura de Almada Negreiros'],
    [/^Jacaranda Seed Packet$/i, 'saqueta de sementes de jacaranda'],
    [/^Lemon Verbena Tea$/i, 'cha de lucia-lima'],
    [/^Rene Lalique Enamel Dragonfly Replica$/i, 'libelinha de esmalte da colecao Lalique'],
    [/^Julio Pomar Zoo Fauna Ceramic Coaster$/i, 'base de ceramica de Julio Pomar'],
    [/^University Hoodie$/i, 'camisola da universidade'],
    [/^Eduardo Nery Baroque Sentinel Plaque$/i, 'placa de azulejo de Eduardo Nery'],
    [/^Cidade Universitaria Crest Journal$/i, 'caderno da Cidade Universitaria'],
    [/^Olaias Polychrome Vault Art Print$/i, 'gravura policromatica das Olaias'],
    [/^Fonte Luminosa Bas-Relief Coaster$/i, 'base de copo da Fonte Luminosa'],
    [/^Alfa Pendular Ticket Stub$/i, 'bilhete recordacao do Alfa Pendular'],
    [/^Platform Bica e Pastel$/i, 'bica e pastel de nata'],
    [/^Oceanario Sea Otter Ceramic Figure$/i, 'figura de ceramica da lontra marinha'],
    [/^Ponte Vasco da Gama e Calatrava Print$/i, 'gravura da Ponte Vasco da Gama'],
    [/^Terminal 1 Gate Espresso e Pastel$/i, 'bica e pastel de nata'],
    [/^Aeroporto LIS Aviation Tag$/i, 'etiqueta de viagem de Lisboa'],
    [/^Alentejo Cork Luggage Tag e Passport Case$/i, 'porta-passaporte de cortica alentejana'],
    [/^Metro Aeroporto Lisbon Icons Postcard Pack$/i, 'colecao de postais de Lisboa'],
    [/^Salon Tea e Queijada$/i, 'cha e queijada'],
    [/^Bag of Algarve Oranges$/i, 'saco de laranjas do Algarve'],
    [/^Bunch of Market Flowers$/i, 'ramo de flores frescas do mercado'],
    [/^Vintage Playbill Programme$/i, 'programa historico do teatro'],
    [/^Interval Glass of Porto$/i, 'calice de vinho do Porto'],
    [/^Pocket Experiment Kit$/i, 'estojo de experiencias cientificas'],
    [/^Freeze-Dried Astronaut Ice Cream$/i, 'gelado espacial crocante'],
    [/^Lisboa Boutique Shopping Bag$/i, 'saco de compras de Lisboa'],
    [/^Food Court Bifana e Sumol$/i, 'bifana no pao e Sumol'],
    [/^Cinema Ticket e Pipocas$/i, 'bilhete de cinema e pipocas'],
    [/^Sea Otter Plush$/i, 'lontra marinha de peluche'],
    [/^Global Ocean Day Ticket$/i, 'bilhete do Oceanario'],
    [/^Seaside Pastel e Lemonade$/i, 'pastel de nata e limonada'],
    [/^Reader Card$/i, 'cartao de leitor da biblioteca'],
    [/^Pessoa Poetry Volume$/i, 'livro de poesia de Fernando Pessoa'],
    [/^Legendary Lisboa Burger e Fries$/i, 'hamburguer artesanal com batata frita'],
    [/^Avenida Citrus Cooler$/i, 'refresco fresco de citrinos'],
    [/^Teleferico do Zoo Panoramic Ticket$/i, 'bilhete para o teleferico do Jardim Zoologico'],
    [/^Iberian Lynx Plush$/i, 'lince iberico de peluche'],
    [/^Sete Rios Gelado Artesanal$/i, 'gelado artesanal do Jardim Zoologico'],
    [/^Caravela Portuguesa Scale Model$/i, 'maqueta da caravela portuguesa'],
    [/^Astrolabio Nautico de Latao$/i, 'astrolabio nautico de latao'],
    [/^Caderno do Claustro dos Jeronimos$/i, 'caderno do claustro dos Jeronimos'],
    [/^Guia dos Tumulos: Pessoa, Camoes e Vasco da Gama$/i, 'guia dos tumulos de Fernando Pessoa, Camoes e Vasco da Gama'],
    [/^Pasteis de Belem Quentes com Canela$/i, 'pasteis de Belem quentes com canela'],
    [/^Galao de Belem$/i, 'galao de Belem'],
    [/^Comida Fresca Frango Assado Box$/i, 'frango assado da comida fresca'],
    [/^Lata de Sumol Ananas Fresco$/i, 'Sumol de ananas fresco'],
    [/^Azeite Virgem Extra do Alentejo$/i, 'azeite virgem extra do Alentejo'],
    [/^Pastel de Nata e Empada Pack$/i, 'pastel de nata e empada'],
    [/^Agua das Pedras com Limao$/i, 'Agua das Pedras com limao'],
    [/^Cafe Delta Lote Chavena$/i, 'cafe Delta'],
    [/^Conserva de Sardinhas e Pao de Agua$/i, 'conserva de sardinhas com pao de agua'],
    [/^Sumo Compal Classico Pessego$/i, 'sumo Compal de pessego'],
    [/^Bolachas Maria Portuguesas$/i, 'bolachas Maria portuguesas']
  ];

  for (const [rx, pt] of exactMap) {
    if (rx.test(s)) {
      if (rx.source === '\\bVisitor Guide$') {
        s = `guia de visita de ${s.replace(rx, '').trim()}`;
      } else {
        s = pt;
      }
      break;
    }
  }
  return s;
}

export function buildPortugueseOrderRequest(item) {
  const rawName = typeof item === 'string' ? item : item?.name || '';
  const ptItem = toSpokenPortugueseItemName(rawName);
  const firstWord = ptItem.split(/\s+/)[0].toLowerCase();

  const pluralWords = new Set(['pasteis', 'sardinhas', 'empadas', 'gambas', 'croquetes']);
  const feminineWords = new Set([
    'ginjinha', 'imperial', 'arena', 'caipirinha', 'sangria', 'limonada', 'tosta', 'bifana',
    'queijada', 'bica', 'salada', 'quiche', 'flute', 'tarte', 'andorinha', 'gravura', 'base',
    'caixa', 'lata', 'miniatura', 'esfera', 'placa', 'camisola', 'saqueta', 'libelinha',
    'figura', 'etiqueta', 'colecao', 'lontra'
  ]);
  const properNouns = new Set([
    'lisboa', 'chiado', 'alfama', 'belem', 'rossio', 'alentejano', 'algarve',
    'acores', 'dao', 'porto', 'alvarinho', 'gorreana', 'sumol', 'pessoa', 'fernando', 'tejo',
    'serra', 'bras', 'lagareiro', 'berlim', 'mafra', 'oceanario', 'estufa', 'fria', 'lalique',
    'pomar', 'julio', 'almada', 'negreiros', 'eduardo', 'nery', 'olaias', 'calatrava', 'vasco',
    'gama', 'alfa', 'pendular', 'se'
  ]);
  const formattedItem = ptItem
    .split(/\s+/)
    .map((w) => (properNouns.has(w.toLowerCase()) ? w : w.toLowerCase()))
    .join(' ')
    .replace(/\bbairro alto\b/gi, 'Bairro Alto');

  if (pluralWords.has(firstWord)) {
    return `Queria ${formattedItem}, por favor.`;
  }
  if (feminineWords.has(firstWord)) {
    return `Uma ${formattedItem}, por favor.`;
  }
  return `Um ${formattedItem}, por favor.`;
}

export function buildPortugueseProprietorReply(venue, kind = 'talk', { minutesOfDay = 540 } = {}) {
  const salutation = getPortugueseTimeSalutation(minutesOfDay);
  const layout = venue?.interiorTheme?.layout || '';
  const vid = venue?.id || '';

  if (kind === 'enter') {
    if (vid === 'atelier-cortica') return 'Entre, por favor! Sinta como a nossa cortica portuguesa é leve e macia.';
    if (layout === 'bar') return 'Boa noite! Seja muito bem-vindo ao Bairro Alto! Entre e sinta-se em casa.';
    if (layout === 'bakery') return `${salutation}! Entre, o pao e os pasteis acabaram de sair do forno!`;
    if (layout === 'cafe') return `${salutation}! Seja bem-vindo ao nosso cafe! Sente-se onde preferir.`;
    if (layout === 'restaurant') return `${salutation}! Seja muito bem-vindo à nossa tasca!`;
    if (layout === 'vinyl') return `${salutation}! Temos discos de fado historicos para descobrir.`;
    if (layout === 'bookshop') return `${salutation}! Seja bem-vindo à nossa livraria em Lisboa.`;
    if (layout === 'cathedral') return `${salutation}. Seja bem-vindo à Se de Lisboa.`;
    if (layout === 'aquarium') return `${salutation}! Bem-vindo ao Oceanario de Lisboa!`;
    if (layout === 'zoo') return `${salutation}! Bem-vindo ao Jardim Zoologico de Lisboa em Sete Rios!`;
    if (layout === 'mall') return `${salutation}! Bem-vindo ao centro comercial!`;
    if (layout === 'university') return `${salutation}! Bem-vindo à universidade em Lisboa!`;
    return `${salutation}! Seja muito bem-vindo!`;
  }

  if (kind === 'purchase-drink') {
    return layout === 'bar'
      ? 'Com todo o gosto! Aqui tem o seu copo bem fresquinho. Saude!'
      : 'Com certeza! Aqui tem, acabado de preparar. Bom proveito!';
  }
  if (kind === 'purchase-food') {
    return 'Com todo o gosto! Aqui tem o seu pedido quentinho, acabado de servir. Bom apetite!';
  }
  if (kind === 'purchase-souvenir') {
    return 'Com certeza! Embrulhei com todo o cuidado para levar consigo.';
  }
  if (kind === 'inspect') {
    if (vid === 'atelier-cortica') {
      return 'Estas amostras mostram como transformamos a casca do sobreiro em pecas feitas a mao em Portugal.';
    }
    if (layout === 'cathedral') return 'Repare na pedra antiga e nos claustros historicos da nossa catedral.';
    if (layout === 'aquarium') return 'Observe de perto as especies marinhas de todos os oceanos neste grande tanque.';
    if (layout === 'zoo') return 'Daqui pode observar as girafas, os elefantes, os golfinhos e o teleferico do Jardim Zoologico.';
    if (layout === 'bakery' || layout === 'cafe') return 'Preparamos tudo todos os dias segundo a receita tradicional de Lisboa.';
    return 'Esta montra reune pecas tradicionais e memorias da historia de Lisboa.';
  }
  if (kind === 'toast') {
    return layout === 'bar' ? 'Saude! A nossa! Viva o Bairro Alto!' : 'Saude! Viva Lisboa!';
  }

  // Bespoke European Portuguese conversational replies directly answering each venue's question/phrase!
  const bespokeByVenueId = {
    'bar-bairro-alto': 'Com todo o gosto! Duas imperiais bem fresquinhas e uma ginjinha a sair. A nossa!',
    'quiosque-sao-pedro': 'Ja a sair! Uma limonada fresquinha e uma bica com vista para Lisboa.',
    'residencial-alto': 'Claro que sim! Pode deixar a mochila connosco à vontade e aproveitar o passeio.',
    'tasca-do-fado': 'Muito obrigado! Ficamos felizes por ter gostado do nosso caldo verde e do fado.',
    'casa-da-rosa': 'Acabou mesmo de sair do forno a lenha! Aqui tem o seu pao de Mafra estaladico.',
    'palacete-loreto': 'Muito obrigada! Sao gravuras antigas que mostram as colinas e os miradouros de Lisboa.',
    'vinil-do-alto': 'Esse disco de fado custa doze euros e tem uma gravacao historica maravilhosa.',
    'livraria-chiado': 'Sim! Temos edicoes lindissimas de Fernando Pessoa e cronicas antigas do Chiado.',
    'galeria-pombalina': 'É verdade! A gaiola pombalina reconstruiu toda a Baixa com elegancia e seguranca.',
    'cafe-do-poeta': 'Com certeza! Uma bica bem tirada e um pastel de nata estaladico com canela, ja a sair!',
    'arcadas-chiado': 'Excelente escolha! O cha Gorreana vem diretamente da ilha de Sao Miguel nos Acores.',
    'atelier-cortica': 'Sim! Toda a nossa cortica portuguesa é trabalhada a mao em Portugal, sem abater um unico sobreiro.',
    'se-de-lisboa': 'Claro que sim! O claustro gotico e o tesouro da Se estao abertos à visita.',
    'oficina-azulejos': 'Muito obrigado! Pintamos cada azulejo a mao e cozemos tudo aqui no nosso forno.',
    'taberna-sardinha': 'Ja a sair da brasa! Sardinhas assadas bem fresquinhas com pimentos e broa.',
    'conservas-alfama': 'Com todo o gosto! Vou embrulhar para presente com papel tradicional de Alfama.'
  };
  if (bespokeByVenueId[vid]) {
    return bespokeByVenueId[vid];
  }

  if (vid === 'site-pasteis-de-belem') return 'Acabaram de sair quentinhos do forno! Polvilhe com canela e acucar em po.';
  if (venue?.interiorTheme?.marinhaMuseum || vid === 'site-museu-de-marinha') {
    return 'Bem-vindo ao Museu de Marinha! As Galeotas Reais, as caravelas e o hidroaviao Santa Cruz contam a historia dos oceanos.';
  }
  if (venue?.interiorTheme?.jeronimosCloister || vid === 'site-mosteiro-jeronimos') {
    return 'Bem-vindo ao Mosteiro dos Jeronimos! Repare nas abobadas manuelinas, nos azulejos e nos tumulos de Pessoa, Camoes e Vasco da Gama.';
  }
  if (layout === 'aquarium') return 'Bem-vindo ao Oceanario! O nosso tanque central reune lontras, raias e tubaroes.';
  if (layout === 'zoo') return 'Bem-vindo ao Jardim Zoologico! As girafas, a Baia dos Golfinhos e o teleferico estao prontos para visitar.';
  if (layout === 'mall') return 'Seja bem-vindo! As galerias e as lojas do centro comercial estao todas abertas.';
  if (layout === 'university') return 'Bem-vindo ao campus universitario! Os anfiteatros e jardins estao abertos.';
  if (layout === 'theatre' || layout === 'arena') return 'Seja bem-vindo! O espetaculo de hoje celebra a musica e a cultura de Lisboa.';
  if (layout === 'market') return 'Tudo fresquinho hoje no mercado! Fruta, flores e petiscos tradicionais.';
  if (layout === 'supermarket') return 'Bom dia! Temos fruta fresca, pao quente da padaria e todos os produtos portugueses nas prateleiras.';
  if (layout === 'library') return 'Bem-vindo à biblioteca! Temos salas de leitura luminosas e arquivos historicos.';
  if (layout === 'science') return 'Bem-vindo! Todas as experiencias interativas estao prontas para explorar.';
  if (layout === 'station' || layout === 'airport') return 'Boa viagem! Os comboios e ligacoes para toda Lisboa estao a circular a horas.';
  if (layout === 'stadium') return 'Bem-vindo ao estadio! Sinta a energia do futebol em Lisboa.';
  if (layout === 'garden') return 'Aproveite a sombra fresca das arvores e os caminhos tranquilos do jardim.';
  return `${salutation}! Muito gosto em conversar consigo aqui em Lisboa!`;
}

export function getVenueById(venueId) {
  return VENUE_MAP.get(venueId) || null;
}

export function getMetroStationById(stationId) {
  return METRO_MAP.get(stationId) || null;
}

export function getCityDistrictById(districtId) {
  return CITY_DISTRICT_MAP.get(districtId) || null;
}

export function getFerryDestinationById(destId) {
  return FERRY_DEST_MAP.get(destId) || null;
}

export function getRestSpotById(spotId) {
  return REST_SPOT_MAP.get(spotId) || null;
}

export function getStopById(stopId) {
  return STOP_MAP.get(stopId) || null;
}

export function getTransitLineById(lineId) {
  return TRANSIT_LINE_MAP.get(lineId) || null;
}

export function getItemServingType(item) {
  if (!item) return 'plate';
  if (item.servingType === 'glass' || item.servingType === 'plate') {
    return item.servingType;
  }
  if (item.kind === 'drink') return 'glass';
  const idAndName = `${item.id || ''} ${item.name || ''}`.toLowerCase();
  if (
    /\b(ginjinha|imperial|caipirinha|sangria|limonada|vinho|copo|cerveja|galao|sumo|cocktail|drink)\b/.test(
      idAndName
    )
  ) {
    return 'glass';
  }
  return 'plate';
}

export function circleIntersectsRect(cx, cy, radius, rect) {
  const nearestX = clamp(cx, rect.x, rect.x + rect.w);
  const nearestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < radius * radius;
}

// Precompute real-GPS transit polyline segments with a 400u spatial hash for O(1) vehicle-lane checks
const VEHICLE_LANE_CELL = 400;
const VEHICLE_LANE_SEGS = [];
const VEHICLE_LANE_GRID = new Map();
function addVehicleLaneSeg(x0, y0, x1, y1, hw) {
  const seg = [x0, y0, x1, y1, hw];
  VEHICLE_LANE_SEGS.push(seg);
  const pad = hw + 36;
  const gx0 = Math.floor((Math.min(x0, x1) - pad) / VEHICLE_LANE_CELL);
  const gx1 = Math.floor((Math.max(x0, x1) + pad) / VEHICLE_LANE_CELL);
  const gy0 = Math.floor((Math.min(y0, y1) - pad) / VEHICLE_LANE_CELL);
  const gy1 = Math.floor((Math.max(y0, y1) + pad) / VEHICLE_LANE_CELL);
  for (let gx = gx0; gx <= gx1; gx += 1) {
    for (let gy = gy0; gy <= gy1; gy += 1) {
      const key = `${gx},${gy}`;
      let bucket = VEHICLE_LANE_GRID.get(key);
      if (!bucket) {
        bucket = [];
        VEHICLE_LANE_GRID.set(key, bucket);
      }
      bucket.push(seg);
    }
  }
}
for (const line of TRANSIT_LINES) {
  const wps = line.waypoints || [];
  const hw = line.id === 'tram-28e' ? 14 : 25;
  for (let i = 0; i < wps.length - 1; i += 1) {
    addVehicleLaneSeg(wps[i].x, wps[i].y, wps[i + 1].x, wps[i + 1].y, hw);
  }
  if (line.loopType === 'cycle' && wps.length >= 2) {
    addVehicleLaneSeg(wps[wps.length - 1].x, wps[wps.length - 1].y, wps[0].x, wps[0].y, hw);
  }
}

export function isPointInVehicleLane(px, py, extraMargin = 0) {
  const bucket = VEHICLE_LANE_GRID.get(`${Math.floor(px / VEHICLE_LANE_CELL)},${Math.floor(py / VEHICLE_LANE_CELL)}`);
  if (!bucket) return false;
  for (let i = 0; i < bucket.length; i += 1) {
    const s = bucket[i];
    if (pointToSegmentProjection(px, py, s[0], s[1], s[2], s[3]).dist <= s[4] + extraMargin) {
      return true;
    }
  }
  return false;
}

export function isPointOnSidewalk(px, py) {
  if (isPointInVehicleLane(px, py)) return false;
  if (!isOverworldPositionValid(px, py, PLAYER_RADIUS)) return false;
  return true;
}

// Coarse 2D spatial hash over SOLID_OVERWORLD_RECTS for fast collision checks across dense city blocks
const SOLID_GRID_CELL = 400;
const SOLID_RECT_GRID = new Map();
for (const rect of SOLID_OVERWORLD_RECTS) {
  const gx0 = Math.floor(rect.x / SOLID_GRID_CELL);
  const gx1 = Math.floor((rect.x + rect.w) / SOLID_GRID_CELL);
  const gy0 = Math.floor(rect.y / SOLID_GRID_CELL);
  const gy1 = Math.floor((rect.y + rect.h) / SOLID_GRID_CELL);
  for (let gx = gx0; gx <= gx1; gx += 1) {
    for (let gy = gy0; gy <= gy1; gy += 1) {
      const key = `${gx},${gy}`;
      let bucket = SOLID_RECT_GRID.get(key);
      if (!bucket) {
        bucket = [];
        SOLID_RECT_GRID.set(key, bucket);
      }
      bucket.push(rect);
    }
  }
}

export function isOverworldPositionValid(x, y, radius = PLAYER_RADIUS) {
  if (x < WORLD_MIN_X + 40 + radius || x > WORLD_MAX_X - 40 - radius) return false;
  if (y < WORLD_MIN_Y + 6 + radius || y > WATERFRONT_Y - 12 - radius) return false;
  if (isPointInTagusRiver(x, y, radius * 0.5)) return false;
  const gx0 = Math.floor((x - radius) / SOLID_GRID_CELL);
  const gx1 = Math.floor((x + radius) / SOLID_GRID_CELL);
  const gy0 = Math.floor((y - radius) / SOLID_GRID_CELL);
  const gy1 = Math.floor((y + radius) / SOLID_GRID_CELL);
  for (let gx = gx0; gx <= gx1; gx += 1) {
    for (let gy = gy0; gy <= gy1; gy += 1) {
      const bucket = SOLID_RECT_GRID.get(`${gx},${gy}`);
      if (!bucket) continue;
      for (const rect of bucket) {
        if (circleIntersectsRect(x, y, radius, rect)) {
          return false;
        }
      }
    }
  }
  return true;
}

export function isInteriorPositionValid(x, y, radius = PLAYER_RADIUS) {
  if (x < 68 + radius || x > INTERIOR_WIDTH - 68 - radius) return false;
  if (y < 188 + radius || y > INTERIOR_HEIGHT - 24 - radius) return false;
  for (const rect of SOLID_INTERIOR_RECTS) {
    if (circleIntersectsRect(x, y, radius, rect)) {
      return false;
    }
  }
  return true;
}

/**
 * Anti-trap recovery: if a person ever ends up inside or clipping a solid building rect
 * (e.g. Cafe A Brasileira), smoothly nudge them out onto the nearest valid sidewalk point.
 */
export function nudgeToValidOverworldPosition(x, y, radius = PLAYER_RADIUS) {
  const cx = clamp(x, WORLD_MIN_X + 42 + radius, WORLD_MAX_X - 42 - radius);
  const cy = clamp(y, WORLD_MIN_Y + 8 + radius, WATERFRONT_Y - 14 - radius);
  if (isOverworldPositionValid(cx, cy, radius)) return { x: cx, y: cy };
  for (let r = 4; r <= 180; r += 4) {
    for (let k = 0; k < 16; k += 1) {
      const ang = (k / 16) * Math.PI * 2 + Math.PI * 0.5; // Favor stepping south toward street sidewalk first
      const nx = cx + Math.cos(ang) * r;
      const ny = cy + Math.sin(ang) * r;
      if (isOverworldPositionValid(nx, ny, radius) && !isPointInVehicleLane(nx, ny)) {
        return { x: Math.round(nx), y: Math.round(ny) };
      }
    }
  }
  return { x: 950, y: 544 };
}

export function nudgeToValidInteriorPosition(x, y, radius = PLAYER_RADIUS) {
  const cx = clamp(x, 70 + radius, INTERIOR_WIDTH - 70 - radius);
  const cy = clamp(y, 190 + radius, INTERIOR_HEIGHT - 26 - radius);
  if (isInteriorPositionValid(cx, cy, radius)) return { x: cx, y: cy };
  for (let r = 4; r <= 120; r += 4) {
    for (let k = 0; k < 12; k += 1) {
      const ang = (k / 12) * Math.PI * 2;
      const nx = cx + Math.cos(ang) * r;
      const ny = cy + Math.sin(ang) * r;
      if (isInteriorPositionValid(nx, ny, radius)) {
        return { x: Math.round(nx), y: Math.round(ny) };
      }
    }
  }
  return { x: 380, y: 355 };
}

export function isMetroPlatformPositionValid(x, y, radius = PLAYER_RADIUS) {
  // Walkable tiled concourse & platform safely behind the yellow track safety line
  if (x < 64 + radius || x > INTERIOR_WIDTH - 64 - radius) return false;
  if (y < 156 + radius || y > 286 - radius) return false;
  return true;
}

export function isFerryPierPositionValid(x, y, radius = PLAYER_RADIUS) {
  // Walkable Transtejo timber & limestone pier safely north of the Tagus water edge
  if (x < 64 + radius || x > INTERIOR_WIDTH - 64 - radius) return false;
  if (y < 156 + radius || y > 282 - radius) return false;
  return true;
}

export function isCityDistrictPositionValid(x, y, radius = PLAYER_RADIUS) {
  // Walkable calçada portuguesa city district plaza linking eatery, landmark/transit, shop, and Metro entrance
  if (x < 64 + radius || x > INTERIOR_WIDTH - 64 - radius) return false;
  if (y < 156 + radius || y > 282 - radius) return false;
  return true;
}

export function getNextWaypointIndex(line, currentIndex, direction) {
  const len = line.waypoints.length;
  if (line.loopType === 'cycle') {
    return { nextIndex: (currentIndex + 1) % len, nextDirection: 1 };
  }
  let nextIdx = currentIndex + direction;
  let nextDir = direction;
  if (nextIdx >= len) {
    nextDir = -1;
    nextIdx = len - 2;
  } else if (nextIdx < 0) {
    nextDir = 1;
    nextIdx = 1;
  }
  return { nextIndex: nextIdx, nextDirection: nextDir };
}

export function getPrevWaypointIndex(line, currentIndex, direction) {
  const len = line.waypoints.length;
  if (line.loopType === 'cycle') {
    return { prevIndex: (currentIndex - 1 + len) % len, prevDirection: 1 };
  }
  let prevIdx = currentIndex - direction;
  let prevDir = direction;
  if (prevIdx < 0) {
    prevDir = -1;
    prevIdx = 1;
  } else if (prevIdx >= len) {
    prevDir = 1;
    prevIdx = len - 2;
  }
  return { prevIndex: prevIdx, prevDirection: prevDir };
}

export function findUpcomingStopName(line, fromIndex, direction) {
  const len = line.waypoints.length;
  let idx = fromIndex;
  let dir = direction;
  for (let steps = 0; steps < len * 2; steps += 1) {
    const step = getNextWaypointIndex(line, idx, dir);
    idx = step.nextIndex;
    dir = step.nextDirection;
    const wp = line.waypoints[idx];
    if (wp && wp.stopName) {
      return wp.stopName;
    }
  }
  return line.name;
}

export function createInitialVehicles() {
  return TRANSIT_LINES.map((line, i) => {
    const startIdx =
      line.id === 'bus-736'
        ? 2
        : i === 0
          ? 1
          : i === 1
            ? 2
            : Math.min(1, line.waypoints.length - 1);
    const wp = line.waypoints[startIdx];
    const nextStep = getNextWaypointIndex(line, startIdx, 1);
    const nextWp = line.waypoints[nextStep.nextIndex];
    const heading = Math.atan2(nextWp.y - wp.y, nextWp.x - wp.x);
    const lanePos = getLanePoint(wp, heading, line);
    return {
      id: line.id,
      routeNumber: line.routeNumber || line.badge,
      mode: line.mode,
      name: line.name,
      badge: line.badge,
      fareEur: line.fareEur,
      color: line.color,
      trimColor: line.trimColor,
      x: lanePos.x,
      y: lanePos.y,
      heading,
      waypointIndex: startIdx,
      direction: 1,
      dwellRemaining: wp.stopId ? 2.5 : 0,
      yielding: false,
      currentStopId: wp.stopId || null,
      currentStopName: wp.stopName || null,
      nextStopName: findUpcomingStopName(line, startIdx, 1)
    };
  });
}

export function createNpcRecord(npc) {
  return {
    ...npc,
    homeX: npc.x,
    homeY: npc.y,
    dir: 1,
    walkPhase: 0,
    isMoving: true,
    blockedTime: 0,
    avoidSide: 0
  };
}

const RANDOM_SKIN_TONES = [
  '#f5dcc4', '#edd0b4', '#e3be9a', '#d4a373', '#c68b59', '#a46b43', '#845232', '#633b22'
];

const RANDOM_HAIR_COLORS = [
  '#1c1613', '#2c221e', '#3d2b1f', '#5a3d28', '#78492a', '#8c3b2b', '#b07d48', '#c9a26b', '#4b5563', '#9ca3af'
];

const RANDOM_WALKER_PRIMARIES = [
  '#1e4b7a', '#9f3228', '#156552', '#b45309', '#6d28d9', '#be185d', '#0f766e', '#c2410c',
  '#1d4ed8', '#4338ca', '#b91c1c', '#0369a1', '#15803d', '#a16207', '#7e22ce', '#334155',
  '#9a3412', '#0e7490', '#4d7c0f', '#be123c', '#d97706', '#2563eb', '#5b21b6', '#f4efe4'
];

const RANDOM_WALKER_SECONDARIES = [
  '#f59e0b', '#fde68a', '#38bdf8', '#fb7185', '#34d399', '#e2e8f0', '#f97316',
  '#a78bfa', '#facc15', '#2dd4bf', '#fda4af', '#cbd5e1', '#fef08a', '#6ee7b7'
];

const RANDOM_WALKER_ACCENTS = [
  '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#ec4899', '#eab308', '#8b5cf6', '#f97316', '#14b8a6', '#e11d48'
];

const RANDOM_WALKER_PANTS = [
  '#1e293b', '#334155', '#1f2937', '#3f3f46', '#44403c', '#1e3a5f', '#3b2f2f', '#27272a', '#475569', '#292524'
];

const RANDOM_JOGGER_SHIRTS = [
  '#0ea5e9', '#ef4444', '#10b981', '#f97316', '#8b5cf6', '#ec4899', '#eab308', '#06b6d4',
  '#22c55e', '#f43f5e', '#3b82f6', '#14b8a6', '#a855f7', '#fb923c', '#84cc16', '#e11d48'
];

const RANDOM_JOGGER_SHORTS = [
  '#0f172a', '#1e293b', '#334155', '#18181b', '#1e1b4b', '#14532d', '#312e81', '#3f3f46', '#1f2937', '#4c0519'
];

const RANDOM_JOGGER_SNEAKERS = [
  '#f8fafc', '#facc15', '#38bdf8', '#fb7185', '#4ade80', '#fb923c', '#e2e8f0', '#a3e635'
];

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function shuffleList(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function generateRandomPedestrianWardrobe({ isJogger = false, month = DEFAULT_MONTH } = {}) {
  const skinColor = pickRandom(RANDOM_SKIN_TONES);
  const hairColor = pickRandom(RANDOM_HAIR_COLORS);
  const isCoolMonth = month <= 3 || month >= 11;

  if (isJogger) {
    const shirt = pickRandom(RANDOM_JOGGER_SHIRTS);
    const shorts = pickRandom(RANDOM_JOGGER_SHORTS);
    const trimChoices = RANDOM_JOGGER_SNEAKERS.filter((c) => c !== shirt);
    const trimColor = pickRandom(trimChoices.length > 0 ? trimChoices : RANDOM_JOGGER_SNEAKERS);
    const shoesColor = pickRandom(RANDOM_JOGGER_SNEAKERS);
    const headbandColor = pickRandom(RANDOM_WALKER_ACCENTS);
    const hatType = pickRandom(['sweatband', 'cap', 'none', 'sweatband', 'cap']);
    const speed = Math.round((73 + Math.random() * 15) * 10) / 10;
    return {
      shirt,
      shorts,
      trimColor,
      shoesColor,
      headbandColor,
      skinColor,
      hair: hairColor,
      hairColor,
      hatType,
      speed
    };
  }

  const styleChoices = isCoolMonth
    ? ['trench', 'poncho', 'blazer', 'overalls', 'sailor', 'trench', 'poncho']
    : ['trench', 'sundress', 'poncho', 'sailor', 'overalls', 'blazer', 'sundress'];
  const styleType = pickRandom(styleChoices);
  const primaryColor = pickRandom(RANDOM_WALKER_PRIMARIES);
  const secChoices = RANDOM_WALKER_SECONDARIES.filter((c) => c !== primaryColor);
  const secondaryColor = pickRandom(secChoices.length > 0 ? secChoices : RANDOM_WALKER_SECONDARIES);
  const accentColor = pickRandom(RANDOM_WALKER_ACCENTS);
  const pantsColor = pickRandom(RANDOM_WALKER_PANTS);
  const hatChoices = isCoolMonth
    ? ['none', 'beret', 'flatcap', 'fedora', 'none']
    : ['none', 'none', 'sunhat', 'beret', 'headband', 'flatcap', 'fedora'];
  const hatType = pickRandom(hatChoices);
  const speed = Math.round((14.5 + Math.random() * 8.0) * 10) / 10;

  return {
    styleType,
    primaryColor,
    secondaryColor,
    accentColor,
    pantsColor,
    skinColor,
    hairColor,
    hair: hairColor,
    shirt: primaryColor,
    hatType,
    speed
  };
}

/**
 * Randomize an NPC or jogger's sidewalk corridor, starting point, travel direction, stride phase,
 * and procedural wardrobe while guaranteeing strict sidewalk walkability and minimum separation.
 */
export function randomizePedestrianPlacement(
  def,
  occupied = [],
  { isJogger = Boolean(def.isJogger), month = DEFAULT_MONTH, corridorOverride = null } = {}
) {
  const basePool = isJogger ? LISBOA_RANDOM_JOGGER_CORRIDORS : LISBOA_RANDOM_NPC_CORRIDORS;
  const eligiblePool = def.id === 'npc-1'
    ? basePool.filter((c) => (c.patrolAxis || 'x') === 'x')
    : basePool;
  const chosenCorridor =
    corridorOverride && (def.id !== 'npc-1' || (corridorOverride.patrolAxis || 'x') === 'x')
      ? corridorOverride
      : eligiblePool.length > 0
        ? pickRandom(eligiblePool)
        : { patrolAxis: def.patrolAxis || 'x', x: def.x, y: def.y, min: def.min, max: def.max };

  const axis = chosenCorridor.patrolAxis || 'x';
  const lo = chosenCorridor.min + 14;
  const hi = Math.max(lo + 1, chosenCorridor.max - 14);
  let x = axis === 'x' ? chosenCorridor.min : chosenCorridor.x;
  let y = axis === 'x' ? chosenCorridor.y : chosenCorridor.min;

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const along = Math.round(lo + Math.random() * (hi - lo));
    const latJitter = Math.round((Math.random() - 0.5) * 2);
    const cx = axis === 'x' ? along : chosenCorridor.x + latJitter;
    const cy = axis === 'x' ? chosenCorridor.y + latJitter : along;
    if (!isPointOnSidewalk(cx, cy)) continue;
    const clearOfOthers = occupied.every((p) => Math.hypot(cx - p.x, cy - p.y) >= 34);
    if (clearOfOthers || attempt === 23) {
      x = cx;
      y = cy;
      break;
    }
  }

  // Fallback to base corridor midpoint, nudging onto the nearest valid sidewalk if blocked by an outer structure or vehicle lane
  if (!isPointOnSidewalk(x, y)) {
    const mid = Math.round((chosenCorridor.min + chosenCorridor.max) * 0.5);
    const mx = axis === 'x' ? mid : chosenCorridor.x;
    const my = axis === 'x' ? chosenCorridor.y : mid;
    const nudged = nudgeToValidOverworldPosition(mx, my, PLAYER_RADIUS);
    x = nudged.x;
    y = nudged.y;
  }

  const dir = Math.random() < 0.5 ? 1 : -1;
  const walkPhase = Math.random() * Math.PI * 2;
  const wardrobe = generateRandomPedestrianWardrobe({ isJogger, month });
  const record = {
    ...def,
    ...wardrobe,
    patrolAxis: axis,
    min: chosenCorridor.min,
    max: chosenCorridor.max,
    ...(isJogger ? { minX: chosenCorridor.min, maxX: chosenCorridor.max } : {}),
    x,
    y,
    homeX: axis === 'x' ? x : chosenCorridor.x,
    homeY: axis === 'x' ? chosenCorridor.y : y,
    dir,
    walkPhase,
    isMoving: true,
    blockedTime: 0,
    avoidSide: 0
  };
  occupied.push({ x: record.x, y: record.y });
  return record;
}

export function createInitialNpcs(month = DEFAULT_MONTH, extraOccupied = []) {
  const info = getMonthInfo(month);
  const extras = shuffleList(SEASONAL_CROWD_NPCS).slice(0, Math.max(0, info.crowdExtra || 0));
  const occupied = [{ x: 950, y: 544 }, ...extraOccupied];
  const shuffledCorridors = shuffleList(LISBOA_RANDOM_NPC_CORRIDORS);
  return [...AMBIENT_NPCS, ...extras].map((def, idx) => {
    let corridor = shuffledCorridors[idx % shuffledCorridors.length];
    if (def.id === 'npc-1' && (corridor.patrolAxis || 'x') !== 'x') {
      corridor = shuffledCorridors.find((c) => (c.patrolAxis || 'x') === 'x') || corridor;
    }
    return randomizePedestrianPlacement(def, occupied, {
      isJogger: false,
      month: info.month,
      corridorOverride: corridor
    });
  });
}

export function createInitialJoggers(month = DEFAULT_MONTH, extraOccupied = []) {
  const info = getMonthInfo(month);
  const count = Math.max(0, info.warmJoggersCount || 0);
  const occupied = [{ x: 950, y: 544 }, ...extraOccupied];
  const shuffledCorridors = shuffleList(LISBOA_RANDOM_JOGGER_CORRIDORS);
  const shuffledDefs = shuffleList(RIVERSIDE_JOGGERS).slice(0, count);
  return shuffledDefs.map((j, idx) =>
    randomizePedestrianPlacement(j, occupied, {
      isJogger: true,
      month: info.month,
      corridorOverride: shuffledCorridors[idx % shuffledCorridors.length]
    })
  );
}

export function recordLog(state, type, summary) {
  state.journal.unshift({
    id: state.journal.length + 1,
    day: state.day,
    clock: formatClock(state.minutesOfDay),
    type,
    summary
  });
  if (state.journal.length > 60) {
    state.journal.pop();
  }
}

export function recordPhrase(state, phraseObj, sourceLabel) {
  if (!phraseObj || !phraseObj.pt) return false;
  const exists = state.learnedPhrases.some((entry) => entry.pt === phraseObj.pt);
  if (exists) return false;
  state.learnedPhrases.push({
    pt: phraseObj.pt,
    pronunciation: phraseObj.pronunciation || '',
    en: phraseObj.en,
    source: sourceLabel,
    day: state.day
  });
  return true;
}

export function unlockMemory(state, memoryDef) {
  if (!memoryDef || !memoryDef.id) return false;
  const exists = state.memories.some((m) => m.id === memoryDef.id);
  if (exists) return false;
  state.memories.push({
    ...memoryDef,
    day: state.day,
    clock: formatClock(state.minutesOfDay)
  });
  recordLog(state, 'memory', `Captured Memory: ${memoryDef.title}`);
  if (state.memories.length >= ALL_MEMORIES.length && !state.albumCompleted) {
    state.albumCompleted = true;
    recordLog(state, 'milestone', `Lisboa Memory Album complete! All ${ALL_MEMORIES.length} neighborhood memories captured.`);
  }
  return true;
}

export function createInitialState() {
  const chiadoGps = latLonToWorld(38.7107, -9.1418);
  const startPt = nudgeToValidOverworldPosition(chiadoGps.x, chiadoGps.y);
  const startX = startPt.x;
  const startY = startPt.y;
  const startHood = getNeighborhoodAt(startX, startY);

  const state = {
    mode: 'overworld', // 'overworld' | 'interior' | 'metro' | 'ferry'
    viewMode: 'street3d', // 'street3d' | 'overhead'
    cameraYaw: 0.08, // Looking east along Largo do Chiado toward Cafe A Brasileira & Tram 28E
    cameraPitch: 0.03,
    euros: INITIAL_EUROS,
    energy: INITIAL_ENERGY,
    fullness: INITIAL_FULLNESS,
    walkSpeedMultiplier: 1.0,
    needsMealToRecoverSpeed: false,
    gameOver: false,
    gameOverReason: null,
    gameOverSummary: null,
    lastExportedSummaryCard: '',
    month: DEFAULT_MONTH,
    monthInfo: getMonthInfo(DEFAULT_MONTH),
    day: 1,
    minutesOfDay: DAY_START_MINUTES,
    bairroAltoPartyActive: isBairroAltoPartyTime(DAY_START_MINUTES),
    eveningNoticeShown: false,
    player: {
      name: 'Traveler 1',
      outfitId: PLAYER_OUTFITS[0].id,
      emoteText: '',
      emoteTimer: 0,
      x: startX,
      y: startY,
      facing: 'down',
      walkPhase: 0,
      isMoving: false,
      overworldX: startX,
      overworldY: startY,
      walkTarget: null,
      walkQueue: []
    },
    remotePlayers: [],
    currentNeighborhoodId: startHood.id,
    currentNeighborhoodName: startHood.name,
    visitedNeighborhoods: [startHood.id],
    currentVenueId: null,
    visitedVenues: [],
    activeMetroStationId: null,
    visitedMetroStations: [],
    cityDistrictId: null,
    visitedCityDistricts: [],
    activeCityDistrictSpotId: null,
    cityDistrictFeedback: null,
    metro: {
      stationId: null,
      activeLineId: null, // 'linha-azul' | 'linha-amarela' | 'linha-verde' | 'linha-vermelha'
      transferToLineId: null,
      ticketPaid: false,
      phase: null, // 'descending' | 'platform' | 'transferring' | 'riding' | 'ascending'
      phaseProgress: 0,
      fromStationId: null,
      toStationId: null,
      rideDuration: METRO_RIDE_BASE_DURATION,
      direction: 1, // 1 = eastbound/southbound, -1 = westbound/northbound
      trainX: -520,
      trainState: 'waiting', // 'waiting' | 'arriving' | 'boarding' | 'departing'
      trainStateProgress: 0,
      trainWaitRemaining: 4.2,
      doorOpenRatio: 0,
      pendingRide: null,
      arrivalEventSeq: 0,
      tunnelOffset: 0,
      route: null
    },
    ferry: {
      portId: null, // 'cais-do-sodre' | 'cacilhas' | 'seixal' | 'montijo'
      phase: null, // 'terminal' | 'sailing'
      phaseProgress: 0,
      fromPortId: null,
      toPortId: null,
      sailDuration: 4.5,
      waveOffset: 0
    },
    santaJusta: {
      phase: null, // 'lobby' | 'ascending' | 'miradouro' | 'descending'
      phaseProgress: 0,
      altitudeMeters: 0,
      ticketPaid: false,
      returnMode: 'overworld',
      returnDistrictId: null,
      focusedLandmarkId: 'sj-castelo'
    },
    visitedSantaJustaMiradouro: false,
    cityWalk: {
      active: false,
      progress: 0,
      duration: CITY_AVENUE_WALK_DURATION,
      fromZoneId: null,
      toZoneId: null,
      toSlot: null,
      avenueName: '',
      shortLabel: '',
      distanceMeters: 0,
      walkMinutes: 0,
      sceneryStyle: 'grand-boulevard'
    },
    visitedFerryPorts: [],
    activeSouthBankSpotId: null,
    southBankFeedback: null,
    busScrollOffset: 0,
    tramScrollOffset: 0,
    transitAnnouncement: null,
    ferryHornSignal: null,
    metroDoorChime: null,
    miradouroPerformances: REST_SPOTS.map((spot) => ({
      spotId: spot.id,
      spotName: spot.name,
      neighborhood: spot.neighborhood,
      musicianName: spot.musicianName || 'Musico de Lisboa',
      instrument: spot.instrument || 'Guitarra Portuguesa',
      musicianOutfitId: spot.musicianOutfitId || 'fado-blazer',
      songs: Array.isArray(spot.songs) && spot.songs.length > 0 ? spot.songs : ['Serenata de Lisboa'],
      songIndex: 0,
      songTitle: (Array.isArray(spot.songs) && spot.songs[0]) || 'Serenata de Lisboa'
    })),
    miradouroEncore: null,
    sharedToast: null,
    cathedralChime: null,
    sharedPostcard: null,
    postcards: [],
    ridingVehicleId: null,
    alightAtNextStop: false,
    ridingFunicularId: null,
    ridingFunicularCarIndex: 0,
    ridingFunicularTargetEnd: null,
    ridingCableCarId: null,
    ridingCableCarTargetEnd: null,
    elevationMeters: Math.round(getTerrainElevation(950, 544) * 0.65),
    seatedBenchId: null,
    seatedBench: null,
    seatedDining: null,
    indoorActivity: null,
    spokenDialogue: null,
    holdingConeTimer: 0,
    vehicles: createInitialVehicles(),
    funiculars: createInitialFuniculars(),
    cableCars: createInitialCableCars(),
    npcs: createInitialNpcs(),
    joggers: createInitialJoggers(),
    localWalkers: [],
    localTraffic: [],
    localLifeAnchor: null,
    memories: [],
    totalMemoriesPossible: ALL_MEMORIES.length,
    albumCompleted: false,
    satchel: [],
    tastedFoods: [],
    learnedPhrases: [
      {
        pt: 'Bom dia! Estou a explorar Lisboa a pe, de eletrico e de metro.',
        pronunciation: 'Bohm dee-ah! Esh-toh ah esh-ploh-rahr Leesh-boh-ah ah peh, deh eh-leh-tree-koo ee deh meh-troo.',
        en: 'Good morning! I am exploring Lisbon on foot, by tram, and by metro.',
        source: 'Praca Luis de Camoes',
        day: 1
      }
    ],
    journal: [],
    statusMessage: 'Welcome to Lisboa! Walk along the cobblestone sidewalks of Bairro Alto, Chiado, and Alfama, ride Tram 28E, Carris Bus, or Metro de Lisboa, and visit local shops and cafes.',
    stats: {
      distanceWalkedPx: 0,
      tramRides: 0,
      busRides: 0,
      metroRides: 0,
      ferryRides: 0,
      funicularRides: 0,
      venuesEntered: 0,
      mealsEaten: 0,
      castanhaConesBought: 0,
      souvenirsBought: 0,
      restsTaken: 0,
      eurosSpent: 0
    }
  };

  recordLog(state, 'start', 'Arrived at Praca Luis de Camoes on Day 1 at 09:00 with 120.00 EUR.');
  return state;
}
