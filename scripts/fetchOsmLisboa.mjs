// One-time script to fetch real OpenStreetMap Lisbon road geometry from Overpass API
// and write a lightweight, offline-bundled ES module at src/data/osmRoads.js.
// Projection: 2.0 world units = 1.0 real meter, anchored at Baixa-Chiado (38.7107, -9.1400) -> (0, 0).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_FILE = path.resolve(__dirname, '..', 'src', 'data', 'osmRoads.js');

const ORIGIN_LAT = 38.7107;
const ORIGIN_LON = -9.1400;
const UNITS_PER_DEG_LAT = 222264;
const UNITS_PER_DEG_LON = 173678;

function latLonToWorld(lat, lon) {
  return [
    Math.round((lon - ORIGIN_LON) * UNITS_PER_DEG_LON),
    Math.round(-(lat - ORIGIN_LAT) * UNITS_PER_DEG_LAT)
  ];
}

// Accurate 36-point Lisbon Tagus River north-bank coastline (Belem -> Alcantara -> Cais do Sodre -> Terreiro do Paco -> Santa Apolonia -> Xabregas -> Parque das Nacoes -> Moscavide)
const TAGUS_COASTLINE_GEO = [
  [38.6908, -9.2300],
  [38.6914, -9.2215],
  [38.6916, -9.2160],
  [38.6926, -9.2102],
  [38.6934, -9.2058],
  [38.6946, -9.1995],
  [38.6955, -9.1942],
  [38.6968, -9.1885],
  [38.6986, -9.1820],
  [38.7008, -9.1760],
  [38.7024, -9.1695],
  [38.7038, -9.1620],
  [38.7048, -9.1552],
  [38.7052, -9.1485],
  [38.7054, -9.1445],
  [38.7059, -9.1402],
  [38.7064, -9.1362],
  [38.7076, -9.1322],
  [38.7096, -9.1275],
  [38.7124, -9.1225],
  [38.7165, -9.1180],
  [38.7208, -9.1135],
  [38.7262, -9.1095],
  [38.7325, -9.1060],
  [38.7392, -9.1028],
  [38.7460, -9.0998],
  [38.7528, -9.0970],
  [38.7586, -9.0942],
  [38.7634, -9.0928],
  [38.7680, -9.0920],
  [38.7732, -9.0906],
  [38.7776, -9.0892],
  [38.7825, -9.0882],
  [38.7880, -9.0875],
  [38.7950, -9.0868]
];

const OVERPASS_QUERY = `
[out:json][timeout:60];
(
  way["highway"~"^(trunk|primary|secondary|tertiary)$"](38.688,-9.230,38.798,-9.088);
  way["highway"~"^(residential|living_street|pedestrian|unclassified)$"](38.705,-9.162,38.723,-9.120);
  way["highway"~"^(residential|living_street|pedestrian|unclassified)$"](38.723,-9.158,38.745,-9.128);
  way["highway"~"^(residential|living_street|pedestrian|unclassified)$"](38.691,-9.218,38.702,-9.190);
  way["highway"~"^(residential|living_street|pedestrian|unclassified)$"](38.760,-9.105,38.777,-9.090);
);
out geom;
`.trim();

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter'
];

function perpDist(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function douglasPeucker(pts, eps) {
  if (pts.length <= 2) return pts;
  let maxD = 0;
  let idx = 0;
  const last = pts.length - 1;
  for (let i = 1; i < last; i += 1) {
    const d = perpDist(pts[i], pts[0], pts[last]);
    if (d > maxD) {
      maxD = d;
      idx = i;
    }
  }
  if (maxD > eps) {
    const left = douglasPeucker(pts.slice(0, idx + 1), eps);
    const right = douglasPeucker(pts.slice(idx), eps);
    return left.slice(0, -1).concat(right);
  }
  return [pts[0], pts[last]];
}

function roadWidth(hw) {
  if (hw === 'trunk' || hw === 'primary') return 82;
  if (hw === 'secondary') return 66;
  if (hw === 'tertiary') return 54;
  if (hw === 'pedestrian' || hw === 'living_street') return 34;
  return 42;
}

function polylineLength(pts) {
  let sum = 0;
  for (let i = 1; i < pts.length; i += 1) {
    sum += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return sum;
}

async function fetchData() {
  for (const url of ENDPOINTS) {
    try {
      console.log(`Querying ${url} ...`);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': 'memories-lisboa-rpg/1.0 (https://github.com/kathiravelulab/memories)'
        },
        body: `data=${encodeURIComponent(OVERPASS_QUERY)}`
      });
      if (!res.ok) {
        console.warn(`Failed ${url}: HTTP ${res.status}`);
        continue;
      }
      const json = await res.json();
      if (Array.isArray(json.elements) && json.elements.length > 0) {
        console.log(`Fetched ${json.elements.length} OSM ways from ${url}`);
        return json.elements;
      }
    } catch (err) {
      console.warn(`Error from ${url}:`, err.message);
    }
  }
  throw new Error('All Overpass API endpoints failed');
}

const elements = await fetchData();
const roads = [];
const seen = new Set();

for (const el of elements) {
  if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 2) continue;
  if (seen.has(el.id)) continue;
  seen.add(el.id);

  const tags = el.tags || {};
  const hw = tags.highway || 'residential';
  const name = (tags.name || tags.ref || '').replace(/[\r\n\t]/g, ' ').trim();
  // Skip tiny unnamed service stubs
  const rawPts = el.geometry.map((g) => latLonToWorld(g.lat, g.lon));
  // Simplify within 8 world units (4 real meters) for crisp real curves & compact file size
  const eps = hw === 'primary' || hw === 'secondary' || hw === 'trunk' ? 10 : 8;
  const simp = douglasPeucker(rawPts, eps);
  if (simp.length < 2) continue;
  const len = polylineLength(simp);
  if (len < 30) continue;
  if (!name && len < 90 && (hw === 'residential' || hw === 'unclassified')) continue;

  roads.push({
    id: el.id,
    name: name || (hw === 'pedestrian' ? 'Praca / Passeio de Lisboa' : 'Rua de Lisboa'),
    hw,
    w: roadWidth(hw),
    pts: simp
  });
}

// Keep major roads first so high-priority names render cleanly
const rank = { trunk: 0, primary: 1, secondary: 2, tertiary: 3, residential: 4, unclassified: 5, living_street: 6, pedestrian: 7 };
roads.sort((a, b) => (rank[a.hw] ?? 9) - (rank[b.hw] ?? 9) || b.pts.length - a.pts.length);

// Build compact ES module
const header = `// Auto-generated by scripts/fetchOsmLisboa.mjs from OpenStreetMap (ODbL, OpenStreetMap contributors).
// Projection: 2.0 world units = 1.0 real meter, anchored at Baixa-Chiado (38.7107, -9.1400) -> (0, 0).
// Total roads: ${roads.length}

export const TAGUS_COASTLINE_GEO = ${JSON.stringify(TAGUS_COASTLINE_GEO)};

export const OSM_ROADS = [
`;

const body = roads.map((r) => `  {id:${r.id},name:${JSON.stringify(r.name)},hw:${JSON.stringify(r.hw)},w:${r.w},pts:${JSON.stringify(r.pts)}}`).join(',\n');
const out = `${header}${body}\n];\n`;

fs.writeFileSync(OUT_FILE, out, 'utf8');
console.log(`Wrote ${roads.length} roads (${Math.round(out.length / 1024)} KB) to ${OUT_FILE}`);

const checkNames = ['Rua Garrett', 'Avenida da Liberdade', 'Avenida Almirante Reis', 'Avenida da República', 'Rua Augusta', 'Alameda dos Oceanos', 'Avenida 24 de Julho'];
for (const target of checkNames) {
  const hits = roads.filter((r) => r.name.toLowerCase().includes(target.toLowerCase()));
  console.log(`  Check "${target}": ${hits.length} ways`);
}
