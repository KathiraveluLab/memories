// Deterministic city-wide Lisbon residential building infill across all 13 Greater Lisboa building rows.
// Fills empty avenue frontages with non-enterable, solid apartment blocks in 5 authentic architectural eras:
// - pombaline-azulejo: historic pastel plaster & cobalt/emerald/ochre glazed tilework (Estrela, Ajuda, Santos, Alfama)
// - avenidas-novas: Belle Epoque & Art Nouveau cream limestone blocks with bay windows & wrought-iron balconies
// - alvalade-modernist: 1940s-50s mid-century salmon/cream/mint apartment slabs with arcade shopfronts
// - olivais-suburban: 1960s-70s white/sand functionalist apartment blocks with colorful balcony panels
// - expo98-contemporary: modern glass/steel/light-grey riverside towers & apartments in Parque das Nacoes

import {
  VENUES,
  REST_SPOTS,
  RIVERSIDE_BENCHES,
  CASTANHA_VENDORS
} from './venues.js';
import {
  DECORATIVE_STRUCTURES,
  EXPO98_PARK_STRUCTURES,
  OUTER_LISBOA_PARK_ZONES,
  OUTER_LISBOA_PARK_STRUCTURES,
  LISBOA_STAIRCASES,
  MIRADOURO_VIEWPOINTS,
  STREETS
} from './world.js';
import { FERRY_TERMINAL, SANTA_JUSTA_LIFT } from './ferryAndLifts.js';
import { ALL_METRO_STATIONS } from './metro.js';
import { CITY_DISTRICT_SPOTS } from './districts.js';
import { LISBOA_CORRIDOR_LANDMARKS } from './landmarks.js';
import { FUNICULAR_LINES, CABLE_CAR_LINES } from './transit.js';

const BUILDING_ROWS = [
  { y: -3344, facing: 'south' },
  { y: -3010, facing: 'north' },
  { y: -2664, facing: 'south' },
  { y: -2330, facing: 'north' },
  { y: -1984, facing: 'south' },
  { y: -1650, facing: 'north' },
  { y: -1304, facing: 'south' },
  { y: -970, facing: 'north' },
  { y: -624, facing: 'south' },
  { y: -290, facing: 'north' },
  { y: 54, facing: 'south' },
  { y: 374, facing: 'north' },
  { y: 700, facing: 'south' }
];

const RESIDENTIAL_H = 132;
const SIDEWALK_CORRIDORS = [-4360, -3060, -2260, -1460, -560, 162, 512, 892, 1014, 1380, 1745, 2215, 3360, 4352, 5512];

const SHOP_SIGNS = [
  'Pastelaria',
  'Mercearia',
  'Farmacia',
  'Cafetaria',
  'Talho',
  'Padaria',
  'Tabacaria',
  'Florista',
  'Lavandaria'
];

const ERA_PALETTES = {
  'pombaline-azulejo': {
    walls: ['#f4e4c3', '#edd2cb', '#f2e8d5', '#e4eff5', '#e8efe4', '#f6e0b8'],
    trims: ['#1b4d89', '#1e3a8a', '#0f766e', '#9a3412', '#645c50'],
    roofs: ['#b84a32', '#a8422c', '#c25738', '#9e3b28'],
    tiles: ['#1d4ed8', '#0284c7', '#0f766e', '#b45309', '#4338ca'],
    balcony: '#1f2937',
    minStories: 3,
    maxStories: 5
  },
  'avenidas-novas': {
    walls: ['#f3ede0', '#ece3d2', '#f0e7d8', '#e8dfd0', '#efe3d6'],
    trims: ['#57534e', '#78716c', '#15803d', '#1e3a8a', '#92400e'],
    roofs: ['#a3432c', '#8c3c29', '#b45339', '#6e473b'],
    tiles: ['#15803d', '#1e40af', '#ca8a04', '#0f766e'],
    balcony: '#1e293b',
    minStories: 4,
    maxStories: 6
  },
  'alvalade-modernist': {
    walls: ['#f5ece0', '#f0dcd3', '#e2ede6', '#f2ead9', '#eae6dd'],
    trims: ['#475569', '#0f766e', '#b45309', '#1d4ed8'],
    roofs: ['#b84a32', '#a84c35', '#9e4730'],
    tiles: ['#0284c7', '#ca8a04', '#16a34a', '#b84a32'],
    balcony: '#334155',
    minStories: 4,
    maxStories: 6
  },
  'olivais-suburban': {
    walls: ['#f1f3f5', '#eae6de', '#e8eef2', '#efece4', '#f4f1ea'],
    trims: ['#475569', '#334155', '#64748b'],
    roofs: ['#64748b', '#94a3b8', '#78716c'],
    tiles: ['#dc2626', '#2563eb', '#eab308', '#0d9488'],
    balcony: '#334155',
    minStories: 5,
    maxStories: 7
  },
  'expo98-contemporary': {
    walls: ['#e8eef4', '#dfe7ef', '#f1f5f9', '#dbe4ed', '#e4ecf2'],
    trims: ['#0284c7', '#334155', '#0f172a', '#0369a1'],
    roofs: ['#475569', '#64748b', '#334155'],
    tiles: ['#0284c7', '#38bdf8', '#0e7490', '#64748b'],
    balcony: '#475569',
    minStories: 5,
    maxStories: 7
  }
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function classifyEra(cx, cy) {
  if (cx >= 3320 && cy >= -760) return 'expo98-contemporary';
  if (cx >= 3320 && cy < -760) return 'olivais-suburban';
  if (cy < -1450 && cy >= -2800 && cx >= -800 && cx < 3320) return 'alvalade-modernist';
  if (cy < -2200 || cx < -2400) return 'olivais-suburban';
  if (cy < -500 && cx >= -1300 && cx < 3320) return 'avenidas-novas';
  return 'pombaline-azulejo';
}

function makeNeighborhoodPrefix(cx, cy) {
  if (cx >= 3320 && cy >= -760) return 'Edificio Parque das Nacoes';
  if (cx >= 3320 && cy < -760) return 'Bloco dos Olivais';
  if (cy < -2500) return cx < -1200 ? 'Predio de Benfica' : 'Predio do Lumiar';
  if (cy < -1500) return cx < 200 ? 'Residencia de Sete Rios' : 'Predio de Alvalade';
  if (cy < -500) return cx < -1200 ? 'Residencia de Campolide' : 'Predio das Avenidas Novas';
  if (cx < -1400) return 'Predio de Belem e Ajuda';
  if (cx < 0) return 'Predio da Estrela e Santos';
  if (cx >= 2400) return 'Predio da Graca e Marvila';
  return 'Predio de Lisboa';
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function padRect(x, y, w, h, pad) {
  return { x: x - pad, y: y - pad, w: w + pad * 2, h: h + pad * 2 };
}

function buildExclusions() {
  const ex = [];
  const pushBox = (x, y, w, h, pad = 24) => {
    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(w) && Number.isFinite(h)) {
      ex.push(padRect(x, y, w, h, pad));
    }
  };

  for (const v of VENUES) pushBox(v.x, v.y, v.w, v.h, 24);
  for (const s of CITY_DISTRICT_SPOTS) pushBox(s.worldX, s.worldY, s.w, s.h, 24);
  for (const l of LISBOA_CORRIDOR_LANDMARKS) pushBox(l.worldX, l.worldY, l.w, l.h, 24);
  for (const m of ALL_METRO_STATIONS) {
    if (Number.isFinite(m.x)) pushBox(m.x, m.y, m.w, m.h, 26);
  }
  for (const d of DECORATIVE_STRUCTURES) pushBox(d.x, d.y, d.w, d.h, 28);
  pushBox(FERRY_TERMINAL.x, FERRY_TERMINAL.y, FERRY_TERMINAL.w, FERRY_TERMINAL.h, 28);
  pushBox(SANTA_JUSTA_LIFT.x, SANTA_JUSTA_LIFT.y, SANTA_JUSTA_LIFT.w, SANTA_JUSTA_LIFT.h, 28);

  // Preserve all green parks, zoo grounds & plazas wide open
  for (const p of OUTER_LISBOA_PARK_ZONES) {
    pushBox(p.x, p.y, p.w, p.h, 16);
    if (Number.isFinite(p.southLawnX)) {
      pushBox(p.southLawnX, p.southLawnY, p.southLawnW, p.southLawnH, 16);
    }
  }
  for (const s of [...EXPO98_PARK_STRUCTURES, ...OUTER_LISBOA_PARK_STRUCTURES]) {
    if (s.w && s.h) {
      pushBox(s.x, s.y, s.w, s.h, 30);
    } else if (Number.isFinite(s.x) && Number.isFinite(s.y)) {
      const r = (s.radius || 22) + 30;
      pushBox(s.x - r, s.y - r, r * 2, r * 2, 0);
    }
  }

  for (const st of LISBOA_STAIRCASES) pushBox(st.x, st.y, st.w, st.h, 40);
  for (const vp of MIRADOURO_VIEWPOINTS) pushBox(vp.x - 56, vp.y - 40, 112, 80, 40);
  for (const rs of REST_SPOTS) pushBox(rs.x - 24, rs.y - 24, 48, 48, 40);
  for (const rb of RIVERSIDE_BENCHES) pushBox(rb.x - 20, rb.y - 16, 40, 32, 40);
  for (const cv of CASTANHA_VENDORS) pushBox(cv.x - 22, cv.y - 22, 44, 44, 40);

  for (const fun of FUNICULAR_LINES) {
    pushBox(fun.trackX - 36, Math.min(fun.topY, fun.bottomY), 72, Math.abs(fun.bottomY - fun.topY), 28);
    if (fun.lowerStation) pushBox(fun.lowerStation.x - 26, fun.lowerStation.y - 26, 52, 52, 40);
    if (fun.upperStation) pushBox(fun.upperStation.x - 26, fun.upperStation.y - 26, 52, 52, 40);
  }
  for (const cc of CABLE_CAR_LINES) {
    if (cc.stationA) pushBox(cc.stationA.x - 32, cc.stationA.y - 32, 64, 64, 42);
    if (cc.stationB) pushBox(cc.stationB.x - 32, cc.stationB.y - 32, 64, 64, 42);
  }

  // Dedicated protected open zones: Airport runway fence, Castelo hilltop ridge, historic core inner block, and Estrela park test camera
  ex.push({ x: 2840, y: -2370, w: 1460, h: 390 });
  ex.push({ x: 2520, y: -170, w: 430, h: 410 });
  ex.push({ x: 0, y: 0, w: 2400, h: 900 });
  ex.push({ x: -390, y: 350, w: 100, h: 100 });
  // Preserve Martim Moniz / Rossio / Castelo visual climb & Santa Apolonia sightline
  ex.push({ x: 2350, y: 40, w: 210, h: 200 });

  // Vertical streets with >= 26px clearance from street rect
  for (const st of STREETS) {
    if (st.h > st.w) {
      pushBox(st.x, st.y, st.w, st.h, 26);
    }
  }
  // Vertical sidewalk corridors with >= 75px clearance from centerline
  for (const sx of SIDEWALK_CORRIDORS) {
    ex.push({ x: sx - 75, y: -3420, w: 150, h: 4460 });
  }

  return ex;
}

function generateResidentialBuildings() {
  const rng = mulberry32(19980522);
  const exclusions = buildExclusions();
  const out = [];
  let seq = 1;

  for (const row of BUILDING_ROWS) {
    const ry = row.y;
    const minX = -4380;
    const maxX = 5430;
    const rowEx = exclusions
      .filter((r) => r.y < ry + RESIDENTIAL_H && ry < r.y + r.h && r.x + r.w > minX && r.x < maxX)
      .map((r) => [Math.max(minX, r.x), Math.min(maxX, r.x + r.w)])
      .sort((a, b) => a[0] - b[0]);

    // Merge overlapping exclusion intervals along this row
    const merged = [];
    for (const seg of rowEx) {
      if (merged.length === 0 || seg[0] > merged[merged.length - 1][1]) {
        merged.push([seg[0], seg[1]]);
      } else {
        merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], seg[1]);
      }
    }

    // Collect open horizontal segments >= 130px wide
    const openSpans = [];
    let cursor = minX;
    for (const [e0, e1] of merged) {
      if (e0 - cursor >= 130) openSpans.push([cursor, e0]);
      cursor = Math.max(cursor, e1);
    }
    if (maxX - cursor >= 130) openSpans.push([cursor, maxX]);

    for (const [s0, s1] of openSpans) {
      let x = s0 + 4;
      while (x + 115 <= s1 - 4) {
        const remaining = s1 - 4 - x;
        const rawW = Math.round(115 + rng() * 53);
        const w = remaining < 142 ? remaining : Math.min(rawW, remaining - 130 >= 0 ? rawW : remaining);
        const rect = { x, y: ry, w, h: RESIDENTIAL_H };
        // Final safety check against every exclusion rect
        if (exclusions.every((ex) => !rectsOverlap(rect, ex))) {
          const cx = x + w * 0.5;
          const cy = ry + RESIDENTIAL_H * 0.5;
          const archEra = classifyEra(cx, cy);
          const pal = ERA_PALETTES[archEra];
          const pick = (arr) => arr[Math.floor(rng() * arr.length)];
          const stories = pal.minStories + Math.floor(rng() * (pal.maxStories - pal.minStories + 1));
          const hasAzulejo =
            archEra === 'pombaline-azulejo' ? rng() < 0.55
              : archEra === 'avenidas-novas' ? rng() < 0.35
                : false;
          const hasGroundShop = archEra !== 'expo98-contemporary' ? rng() < 0.38 : rng() < 0.28;
          const shopSign = hasGroundShop ? pick(SHOP_SIGNS) : null;

          out.push({
            id: `res-lisboa-${seq}`,
            name: `${makeNeighborhoodPrefix(cx, cy)} #${seq}`,
            isPrivateResidence: true,
            x,
            y: ry,
            w,
            h: RESIDENTIAL_H,
            facing: row.facing,
            archEra,
            stories,
            wallColor: pick(pal.walls),
            trimColor: pick(pal.trims),
            roofColor: pick(pal.roofs),
            tileAccent: pick(pal.tiles),
            hasAzulejo,
            hasGroundShop,
            shopSign,
            balconyColor: pal.balcony,
            windowSeed: Math.floor(rng() * 10000)
          });
          seq += 1;
        }
        const alleyGap = Math.round(14 + rng() * 10);
        x += w + alleyGap;
      }
    }
  }

  return out;
}

export const LISBOA_RESIDENTIAL_BUILDINGS = generateResidentialBuildings();
