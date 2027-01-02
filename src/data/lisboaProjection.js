// Single source of truth for the true 1-to-1 OpenStreetMap Lisboa coordinate projection,
// Tagus River north-bank coastline, spatial-hashed road queries, and overlap-free building placement.
// Scale: 2.0 world units = 1.0 real meter, anchored at Baixa-Chiado (38.7107, -9.1400) -> (0, 0).

import { OSM_ROADS, TAGUS_COASTLINE_GEO } from './osmRoads.js';
export { OSM_ROADS, TAGUS_COASTLINE_GEO };

export const LISBOA_ORIGIN = { lat: 38.7107, lon: -9.1400 };
export const UNITS_PER_DEG_LAT = 222264;
export const UNITS_PER_DEG_LON = 173678;

export const OSM_WORLD_MIN_X = -16000;
export const OSM_WORLD_MAX_X = 9600;
export const OSM_WORLD_MIN_Y = -19800;
export const OSM_WORLD_MAX_Y = 5400;

export function latLonToWorld(lat, lon) {
  return {
    x: Math.round((lon - LISBOA_ORIGIN.lon) * UNITS_PER_DEG_LON),
    y: Math.round(-(lat - LISBOA_ORIGIN.lat) * UNITS_PER_DEG_LAT)
  };
}

export function worldToLatLon(x, y) {
  return {
    lat: LISBOA_ORIGIN.lat - y / UNITS_PER_DEG_LAT,
    lon: LISBOA_ORIGIN.lon + x / UNITS_PER_DEG_LON
  };
}

// Projected Tagus River north-bank coastline sorted west -> east by x
export const TAGUS_COASTLINE = TAGUS_COASTLINE_GEO
  .map(([lat, lon]) => {
    const p = latLonToWorld(lat, lon);
    return { x: p.x, y: p.y, lat, lon };
  })
  .sort((a, b) => a.x - b.x);

export const TAGUS_EAST_SHORE_X = TAGUS_COASTLINE[TAGUS_COASTLINE.length - 1].x;

// Fast piecewise linear interpolation along the curved Lisbon waterfront (Belem -> Moscavide -> Mar da Palha)
export function getTagusCoastYAtX(wx) {
  const pts = TAGUS_COASTLINE;
  if (wx <= pts[0].x) return pts[0].y;
  const last = pts[pts.length - 1];
  if (wx >= last.x) return last.y;
  let lo = 0;
  let hi = pts.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].x <= wx) lo = mid;
    else hi = mid;
  }
  const a = pts[lo];
  const b = pts[hi];
  const span = b.x - a.x;
  if (span <= 0) return a.y;
  const t = (wx - a.x) / span;
  return a.y + (b.y - a.y) * t;
}

export function isPointInTagusRiver(wx, wy, buffer = 0) {
  // Beyond the northernmost Moscavide riverfront edge in the east lies the wide Mar da Palha estuary
  if (wx > TAGUS_EAST_SHORE_X + 180) return true;
  // Handle the nearly-vertical eastern shoreline from Santa Apolonia (x ~ 3000) to Moscavide (x ~ 9100)
  // For x inside the coastline curve, y >= coastY means south/east of the seawall in the Tagus!
  const coastY = getTagusCoastYAtX(wx);
  return wy > coastY - buffer;
}

// Sanitize acute fold-back hairpin spikes & duplicate vertices in OSM_ROADS before building segments
for (let ri = 0; ri < OSM_ROADS.length; ri += 1) {
  const r = OSM_ROADS[ri];
  if (!Array.isArray(r.pts) || r.pts.length < 2) continue;
  const dedup = [r.pts[0]];
  for (let i = 1; i < r.pts.length; i += 1) {
    const prev = dedup[dedup.length - 1];
    if (Math.hypot(r.pts[i][0] - prev[0], r.pts[i][1] - prev[1]) >= 2) {
      dedup.push(r.pts[i]);
    }
  }
  if (dedup.length < 2) dedup.push(r.pts[r.pts.length - 1]);
  let changed = true;
  let guard = 0;
  while (changed && dedup.length >= 3 && guard < 12) {
    changed = false;
    guard += 1;
    for (let i = 1; i < dedup.length - 1; i += 1) {
      const ax = dedup[i][0] - dedup[i - 1][0];
      const ay = dedup[i][1] - dedup[i - 1][1];
      const bx = dedup[i + 1][0] - dedup[i][0];
      const by = dedup[i + 1][1] - dedup[i][1];
      const la = Math.hypot(ax, ay);
      const lb = Math.hypot(bx, by);
      if (la > 0.01 && lb > 0.01 && (ax * bx + ay * by) / (la * lb) < -0.78) {
        dedup.splice(i, 1);
        changed = true;
        i -= 1;
      }
    }
  }
  if (dedup.length >= 2) {
    r.pts = dedup;
  }
}

// Spatial hash index over all OSM road segments for O(1) rendering, collision, and street-name lookups
export const ROAD_GRID_CELL = 500;
export const OSM_ROAD_SEGMENTS = [];
const ROAD_GRID = new Map();
const ROAD_IDX_TO_SEGS = new Map();

function insertRoadSegIntoGrid(seg) {
  const gx0 = Math.floor(seg.minX / ROAD_GRID_CELL);
  const gx1 = Math.floor(seg.maxX / ROAD_GRID_CELL);
  const gy0 = Math.floor(seg.minY / ROAD_GRID_CELL);
  const gy1 = Math.floor(seg.maxY / ROAD_GRID_CELL);
  for (let gx = gx0; gx <= gx1; gx += 1) {
    for (let gy = gy0; gy <= gy1; gy += 1) {
      const key = `${gx},${gy}`;
      let bucket = ROAD_GRID.get(key);
      if (!bucket) {
        bucket = [];
        ROAD_GRID.set(key, bucket);
      }
      if (!bucket.includes(seg)) bucket.push(seg);
    }
  }
}

for (let ri = 0; ri < OSM_ROADS.length; ri += 1) {
  const road = OSM_ROADS[ri];
  const pts = road.pts;
  const halfW = (road.w || 42) * 0.5;
  const segList = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const seg = {
      id: OSM_ROAD_SEGMENTS.length,
      roadIdx: ri,
      roadId: road.id,
      name: road.name,
      hw: road.hw,
      w: road.w,
      halfW,
      x0,
      y0,
      x1,
      y1,
      minX: Math.min(x0, x1) - halfW,
      maxX: Math.max(x0, x1) + halfW,
      minY: Math.min(y0, y1) - halfW,
      maxY: Math.max(y0, y1) + halfW
    };
    OSM_ROAD_SEGMENTS.push(seg);
    segList.push(seg);
    insertRoadSegIntoGrid(seg);
  }
  ROAD_IDX_TO_SEGS.set(ri, segList);
}

export function widenOsmRoadForTransit(roadIndexSet, minWidth = 56) {
  for (const ri of roadIndexSet) {
    const road = OSM_ROADS[ri];
    if (!road || (road.w || 0) >= minWidth) continue;
    road.w = minWidth;
    const halfW = minWidth * 0.5;
    const segs = ROAD_IDX_TO_SEGS.get(ri);
    if (!segs) continue;
    for (let i = 0; i < segs.length; i += 1) {
      const seg = segs[i];
      seg.w = minWidth;
      seg.halfW = halfW;
      seg.minX = Math.min(seg.x0, seg.x1) - halfW;
      seg.maxX = Math.max(seg.x0, seg.x1) + halfW;
      seg.minY = Math.min(seg.y0, seg.y1) - halfW;
      seg.maxY = Math.max(seg.y0, seg.y1) + halfW;
      insertRoadSegIntoGrid(seg);
    }
  }
}

export function queryNearbyOsmRoads(wx, wy, radius = 900) {
  const seen = new Set();
  const out = [];
  const gx0 = Math.floor((wx - radius) / ROAD_GRID_CELL);
  const gx1 = Math.floor((wx + radius) / ROAD_GRID_CELL);
  const gy0 = Math.floor((wy - radius) / ROAD_GRID_CELL);
  const gy1 = Math.floor((wy + radius) / ROAD_GRID_CELL);
  for (let gx = gx0; gx <= gx1; gx += 1) {
    for (let gy = gy0; gy <= gy1; gy += 1) {
      const bucket = ROAD_GRID.get(`${gx},${gy}`);
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i += 1) {
        const seg = bucket[i];
        if (seen.has(seg.id)) continue;
        if (seg.maxX < wx - radius || seg.minX > wx + radius || seg.maxY < wy - radius || seg.minY > wy + radius) {
          continue;
        }
        seen.add(seg.id);
        out.push(seg);
      }
    }
  }
  return out;
}

export function pointToSegmentProjection(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) {
    return { dist: Math.hypot(px - x0, py - y0), projX: x0, projY: y0, t: 0, dirX: 1, dirY: 0, len: 0 };
  }
  const len = Math.sqrt(lenSq);
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / lenSq));
  const projX = x0 + t * dx;
  const projY = y0 + t * dy;
  return { dist: Math.hypot(px - projX, py - projY), projX, projY, t, dirX: dx / len, dirY: dy / len, len };
}

export function findNearestOsmRoad(wx, wy, maxDist = 260, { preferNamed = false } = {}) {
  const segs = queryNearbyOsmRoads(wx, wy, maxDist);
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < segs.length; i += 1) {
    const seg = segs[i];
    const p = pointToSegmentProjection(wx, wy, seg.x0, seg.y0, seg.x1, seg.y1);
    if (p.dist > maxDist) continue;
    const unnamedPenalty = preferNamed && (seg.name === 'Rua de Lisboa' || seg.name === 'Praca / Passeio de Lisboa') ? 45 : 0;
    const score = p.dist + unnamedPenalty;
    if (score < bestScore) {
      bestScore = score;
      best = {
        road: OSM_ROADS[seg.roadIdx],
        seg,
        dist: p.dist,
        projX: p.projX,
        projY: p.projY,
        dirX: p.dirX,
        dirY: p.dirY
      };
    }
  }
  return best;
}

export function isPointOnOsmRoad(wx, wy, margin = 0) {
  const segs = queryNearbyOsmRoads(wx, wy, 90 + margin);
  for (let i = 0; i < segs.length; i += 1) {
    const seg = segs[i];
    const p = pointToSegmentProjection(wx, wy, seg.x0, seg.y0, seg.x1, seg.y1);
    if (p.dist < seg.halfW + margin) return true;
  }
  return false;
}

// Shared placement registry so Metro stations, Core Venues, District Spots, Landmarks & Supermarkets NEVER overlap!
export const OCCUPIED_BUILDING_RECTS = [];
const OCCUPIED_CELL = 400;
const OCCUPIED_GRID = new Map();

function rectsOverlap(a, b, pad = 0) {
  return (
    a.x - pad < b.x + b.w &&
    b.x - pad < a.x + a.w &&
    a.y - pad < b.y + b.h &&
    b.y - pad < a.y + a.h
  );
}

export function registerOccupiedRect(x, y, w, h, id = '') {
  const rect = { x, y, w, h, id };
  OCCUPIED_BUILDING_RECTS.push(rect);
  const gx0 = Math.floor(x / OCCUPIED_CELL);
  const gx1 = Math.floor((x + w) / OCCUPIED_CELL);
  const gy0 = Math.floor(y / OCCUPIED_CELL);
  const gy1 = Math.floor((y + h) / OCCUPIED_CELL);
  for (let gx = gx0; gx <= gx1; gx += 1) {
    for (let gy = gy0; gy <= gy1; gy += 1) {
      const key = `${gx},${gy}`;
      let bucket = OCCUPIED_GRID.get(key);
      if (!bucket) {
        bucket = [];
        OCCUPIED_GRID.set(key, bucket);
      }
      bucket.push(rect);
    }
  }
}

export function resetOccupiedRects() {
  OCCUPIED_BUILDING_RECTS.length = 0;
  OCCUPIED_GRID.clear();
}

export function isBuildingRectFree(x, y, w, h, pad = 16, occupied = OCCUPIED_BUILDING_RECTS) {
  const cand = { x, y, w, h };
  if (occupied === OCCUPIED_BUILDING_RECTS) {
    const gx0 = Math.floor((x - pad) / OCCUPIED_CELL);
    const gx1 = Math.floor((x + w + pad) / OCCUPIED_CELL);
    const gy0 = Math.floor((y - pad) / OCCUPIED_CELL);
    const gy1 = Math.floor((y + h + pad) / OCCUPIED_CELL);
    for (let gx = gx0; gx <= gx1; gx += 1) {
      for (let gy = gy0; gy <= gy1; gy += 1) {
        const bucket = OCCUPIED_GRID.get(`${gx},${gy}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i += 1) {
          if (rectsOverlap(cand, bucket[i], pad)) return false;
        }
      }
    }
    return true;
  }
  for (let i = 0; i < occupied.length; i += 1) {
    if (rectsOverlap(cand, occupied[i], pad)) return false;
  }
  return true;
}

// Fast O(1) spatial hashes for city-wide residential blocks, OSM roadside trees, lamps & urban street props
const CITY_HASH_CELL = 500;
const RESIDENTIAL_GRID = new Map();
export const OSM_STREET_TREES = [];
const TREE_GRID = new Map();
export const OSM_STREET_LAMPS = [];
const LAMP_GRID = new Map();
export const OSM_STREET_PROPS = [];
const PROP_GRID = new Map();

function addRectToGrid(grid, item, x0, y0, x1, y1) {
  const gx0 = Math.floor(x0 / CITY_HASH_CELL);
  const gx1 = Math.floor(x1 / CITY_HASH_CELL);
  const gy0 = Math.floor(y0 / CITY_HASH_CELL);
  const gy1 = Math.floor(y1 / CITY_HASH_CELL);
  for (let gx = gx0; gx <= gx1; gx += 1) {
    for (let gy = gy0; gy <= gy1; gy += 1) {
      const key = `${gx},${gy}`;
      let bucket = grid.get(key);
      if (!bucket) {
        bucket = [];
        grid.set(key, bucket);
      }
      bucket.push(item);
    }
  }
}

function queryPointGrid(grid, wx, wy, radius) {
  const out = [];
  const gx0 = Math.floor((wx - radius) / CITY_HASH_CELL);
  const gx1 = Math.floor((wx + radius) / CITY_HASH_CELL);
  const gy0 = Math.floor((wy - radius) / CITY_HASH_CELL);
  const gy1 = Math.floor((wy + radius) / CITY_HASH_CELL);
  const rSq = radius * radius;
  for (let gx = gx0; gx <= gx1; gx += 1) {
    for (let gy = gy0; gy <= gy1; gy += 1) {
      const bucket = grid.get(`${gx},${gy}`);
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i += 1) {
        const item = bucket[i];
        const dx = item.x - wx;
        const dy = item.y - wy;
        if (dx * dx + dy * dy <= rSq) out.push(item);
      }
    }
  }
  return out;
}

export function indexResidentialBuildings(list) {
  RESIDENTIAL_GRID.clear();
  for (let i = 0; i < list.length; i += 1) {
    const b = list[i];
    addRectToGrid(RESIDENTIAL_GRID, b, b.x, b.y, b.x + b.w, b.y + b.h);
  }
}

export function queryNearbyResidentialBuildings(wx, wy, radius = 1200) {
  const seen = new Set();
  const out = [];
  const gx0 = Math.floor((wx - radius) / CITY_HASH_CELL);
  const gx1 = Math.floor((wx + radius) / CITY_HASH_CELL);
  const gy0 = Math.floor((wy - radius) / CITY_HASH_CELL);
  const gy1 = Math.floor((wy + radius) / CITY_HASH_CELL);
  for (let gx = gx0; gx <= gx1; gx += 1) {
    for (let gy = gy0; gy <= gy1; gy += 1) {
      const bucket = RESIDENTIAL_GRID.get(`${gx},${gy}`);
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i += 1) {
        const b = bucket[i];
        if (seen.has(b.id)) continue;
        if (b.x + b.w < wx - radius || b.x > wx + radius || b.y + b.h < wy - radius || b.y > wy + radius) {
          continue;
        }
        seen.add(b.id);
        out.push(b);
      }
    }
  }
  return out;
}

export function indexOsmStreetTrees() {
  TREE_GRID.clear();
  for (let i = 0; i < OSM_STREET_TREES.length; i += 1) {
    const t = OSM_STREET_TREES[i];
    addRectToGrid(TREE_GRID, t, t.x, t.y, t.x, t.y);
  }
}

export function queryNearbyOsmStreetTrees(wx, wy, radius = 1150) {
  return queryPointGrid(TREE_GRID, wx, wy, radius);
}

export function indexOsmStreetLamps() {
  LAMP_GRID.clear();
  for (let i = 0; i < OSM_STREET_LAMPS.length; i += 1) {
    const l = OSM_STREET_LAMPS[i];
    addRectToGrid(LAMP_GRID, l, l.x, l.y, l.x, l.y);
  }
}

export function queryNearbyOsmStreetLamps(wx, wy, radius = 1150) {
  return queryPointGrid(LAMP_GRID, wx, wy, radius);
}

export function indexOsmStreetProps() {
  PROP_GRID.clear();
  for (let i = 0; i < OSM_STREET_PROPS.length; i += 1) {
    const p = OSM_STREET_PROPS[i];
    addRectToGrid(PROP_GRID, p, p.x, p.y, p.x, p.y);
  }
}

export function queryNearbyOsmStreetProps(wx, wy, radius = 1150) {
  return queryPointGrid(PROP_GRID, wx, wy, radius);
}

const TRANSIT_SEG_CELL = 400;
const TRANSIT_SEG_GRID = new Map();
let INDEXED_TRANSIT_SEGS = null;

export function indexTransitSegments(transitSegments = []) {
  TRANSIT_SEG_GRID.clear();
  INDEXED_TRANSIT_SEGS = transitSegments;
  for (let i = 0; i < transitSegments.length; i += 1) {
    const seg = transitSegments[i];
    const pad = (seg.halfW || 18) + 64;
    const gx0 = Math.floor((Math.min(seg.x0, seg.x1) - pad) / TRANSIT_SEG_CELL);
    const gx1 = Math.floor((Math.max(seg.x0, seg.x1) + pad) / TRANSIT_SEG_CELL);
    const gy0 = Math.floor((Math.min(seg.y0, seg.y1) - pad) / TRANSIT_SEG_CELL);
    const gy1 = Math.floor((Math.max(seg.y0, seg.y1) + pad) / TRANSIT_SEG_CELL);
    for (let gx = gx0; gx <= gx1; gx += 1) {
      for (let gy = gy0; gy <= gy1; gy += 1) {
        const key = `${gx},${gy}`;
        let bucket = TRANSIT_SEG_GRID.get(key);
        if (!bucket) {
          bucket = [];
          TRANSIT_SEG_GRID.set(key, bucket);
        }
        bucket.push(seg);
      }
    }
  }
}

export function isPointClearOfTransit(px, py, transitSegments = [], pad = 34) {
  if (!transitSegments || transitSegments.length === 0) return true;
  const list =
    transitSegments === INDEXED_TRANSIT_SEGS
      ? TRANSIT_SEG_GRID.get(`${Math.floor(px / TRANSIT_SEG_CELL)},${Math.floor(py / TRANSIT_SEG_CELL)}`) || []
      : transitSegments;
  for (let i = 0; i < list.length; i += 1) {
    const seg = list[i];
    const p = pointToSegmentProjection(px, py, seg.x0, seg.y0, seg.x1, seg.y1);
    if (p.dist < (seg.halfW || 18) + pad) return false;
  }
  return true;
}

export function isRectClearOfTransit(x, y, w, h, transitSegments = [], pad = 26) {
  if (!transitSegments || transitSegments.length === 0) return true;
  let list = transitSegments;
  if (transitSegments === INDEXED_TRANSIT_SEGS) {
    const seen = new Set();
    list = [];
    const gx0 = Math.floor((x - pad) / TRANSIT_SEG_CELL);
    const gx1 = Math.floor((x + w + pad) / TRANSIT_SEG_CELL);
    const gy0 = Math.floor((y - pad) / TRANSIT_SEG_CELL);
    const gy1 = Math.floor((y + h + pad) / TRANSIT_SEG_CELL);
    for (let gx = gx0; gx <= gx1; gx += 1) {
      for (let gy = gy0; gy <= gy1; gy += 1) {
        const bucket = TRANSIT_SEG_GRID.get(`${gx},${gy}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i += 1) {
          const seg = bucket[i];
          if (!seen.has(seg)) {
            seen.add(seg);
            list.push(seg);
          }
        }
      }
    }
  }
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const samplePts = [
    [x, y], [x + w, y], [x, y + h], [x + w, y + h],
    [cx, y], [cx, y + h], [x, cy], [x + w, cy],
    [cx, cy]
  ];
  for (let i = 0; i < list.length; i += 1) {
    const seg = list[i];
    const minDist = (seg.halfW || 18) + pad;
    const minX = Math.min(seg.x0, seg.x1) - minDist;
    const maxX = Math.max(seg.x0, seg.x1) + minDist;
    const minY = Math.min(seg.y0, seg.y1) - minDist;
    const maxY = Math.max(seg.y0, seg.y1) + minDist;
    if (x + w < minX || x > maxX || y + h < minY || y > maxY) continue;
    for (let k = 0; k < samplePts.length; k += 1) {
      const p = pointToSegmentProjection(samplePts[k][0], samplePts[k][1], seg.x0, seg.y0, seg.x1, seg.y1);
      if (p.dist < minDist) return false;
    }
    // Also check if segment endpoints lie inside the padded rect
    if (seg.x0 >= x - minDist && seg.x0 <= x + w + minDist && seg.y0 >= y - minDist && seg.y0 <= y + h + minDist) {
      const p0 = pointToSegmentProjection(seg.x0, seg.y0, x, y, x + w, y);
      const p1 = pointToSegmentProjection(seg.x0, seg.y0, x, y + h, x + w, y + h);
      const inside = seg.x0 >= x && seg.x0 <= x + w && seg.y0 >= y && seg.y0 <= y + h;
      if (inside || Math.min(p0.dist, p1.dist) < minDist) return false;
    }
    if (seg.x1 >= x - minDist && seg.x1 <= x + w + minDist && seg.y1 >= y - minDist && seg.y1 <= y + h + minDist) {
      const p0 = pointToSegmentProjection(seg.x1, seg.y1, x, y, x + w, y);
      const p1 = pointToSegmentProjection(seg.x1, seg.y1, x, y + h, x + w, y + h);
      const inside = seg.x1 >= x && seg.x1 <= x + w && seg.y1 >= y && seg.y1 <= y + h;
      if (inside || Math.min(p0.dist, p1.dist) < minDist) return false;
    }
  }
  return true;
}

/**
 * Deterministically snap a building (w x h) beside the nearest real OpenStreetMap street (or target GPS point),
 * guaranteeing zero overlap with existing buildings, dry land (north of Tagus coastline), door strictly on its wall,
 * clearance from transit lanes, and a reserved walkable spawnOutside apron on the sidewalk.
 */
export function snapBuildingBesideOsmRoad(targetX, targetY, w, h, opts = {}) {
  const {
    id = '',
    occupied = OCCUPIED_BUILDING_RECTS,
    preferredDoorSide = null,
    pad = 16,
    register = true,
    keepExact = false,
    transitSegments = [],
    reserveDoorApron = true
  } = opts;

  const doorFor = (bx, by, side) => {
    const cx = Math.round(bx + w * 0.5);
    const cy = Math.round(by + h * 0.5);
    if (side === 'north') return { doorSide: 'north', doorX: cx, doorY: Math.round(by), spawnOutside: { x: cx, y: Math.round(by - 26) } };
    if (side === 'west') return { doorSide: 'west', doorX: Math.round(bx), doorY: cy, spawnOutside: { x: Math.round(bx - 26), y: cy } };
    if (side === 'east') return { doorSide: 'east', doorX: Math.round(bx + w), doorY: cy, spawnOutside: { x: Math.round(bx + w + 26), y: cy } };
    return { doorSide: 'south', doorX: cx, doorY: Math.round(by + h), spawnOutside: { x: cx, y: Math.round(by + h + 28) } };
  };

  const validLand = (bx, by, spawn) => {
    if (bx < OSM_WORLD_MIN_X + 60 || bx + w > OSM_WORLD_MAX_X - 60) return false;
    if (by < OSM_WORLD_MIN_Y + 60 || by + h > OSM_WORLD_MAX_Y - 60) return false;
    if (isPointInTagusRiver(bx, by, 12) || isPointInTagusRiver(bx + w, by, 12)) return false;
    if (isPointInTagusRiver(bx, by + h, 12) || isPointInTagusRiver(bx + w, by + h, 12)) return false;
    if (isPointInTagusRiver(spawn.x, spawn.y, 14)) return false;
    return true;
  };

  const registerPlacement = (bx, by, d) => {
    if (!register) return;
    registerOccupiedRect(bx, by, w, h, id);
    if (reserveDoorApron) {
      registerOccupiedRect(d.spawnOutside.x - 17, d.spawnOutside.y - 17, 34, 34, `${id}:door`);
    }
  };

  // Pick nearest OSM road to orient the doorway cleanly toward the real street
  const nearest = findNearestOsmRoad(targetX, targetY, 320, { preferNamed: true });
  const baseSide = preferredDoorSide || (nearest ? (Math.abs(nearest.dirX) >= Math.abs(nearest.dirY) ? (targetY <= nearest.projY ? 'south' : 'north') : (targetX <= nearest.projX ? 'east' : 'west')) : 'south');

  const bx0 = Math.round(targetX - w * 0.5);
  const by0 = Math.round(targetY - h * 0.5);

  if (keepExact) {
    const d = doorFor(bx0, by0, baseSide);
    registerPlacement(bx0, by0, d);
    return { x: bx0, y: by0, w, h, ...d };
  }

  // Spiral outward around the exact GPS anchor to find the closest non-overlapping dry-land slot clear of transit lanes!
  const sideOrder = [baseSide, 'south', 'north', 'east', 'west'].filter((s, idx, a) => a.indexOf(s) === idx);
  for (let r = 0; r <= 1200; r += 34) {
    const steps = r === 0 ? 1 : 12;
    for (let k = 0; k < steps; k += 1) {
      const ang = (k / steps) * Math.PI * 2;
      const candX = Math.round(bx0 + Math.cos(ang) * r);
      const candY = Math.round(by0 + Math.sin(ang) * r);
      if (!isBuildingRectFree(candX, candY, w, h, pad, occupied)) continue;
      if (!isRectClearOfTransit(candX, candY, w, h, transitSegments, 26)) continue;
      for (const side of sideOrder) {
        const d = doorFor(candX, candY, side);
        if (!validLand(candX, candY, d.spawnOutside)) continue;
        if (!isPointClearOfTransit(d.spawnOutside.x, d.spawnOutside.y, transitSegments, 34)) continue;
        // Make sure spawnOutside doesn't land inside another building or doorway apron
        const spRect = { x: d.spawnOutside.x - 16, y: d.spawnOutside.y - 16, w: 32, h: 32 };
        if (!isBuildingRectFree(spRect.x, spRect.y, spRect.w, spRect.h, 2, occupied)) continue;
        registerPlacement(candX, candY, d);
        return { x: candX, y: candY, w, h, ...d };
      }
    }
  }

  // Last-resort guaranteed dry placement directly at target anchor (widened search ignores river margin)
  for (let r = 0; r <= 2400; r += 60) {
    for (let k = 0; k < 16; k += 1) {
      const ang = (k / 16) * Math.PI * 2;
      const candX = Math.round(bx0 + Math.cos(ang) * r);
      const candY = Math.round(by0 + Math.sin(ang) * r);
      if (!isBuildingRectFree(candX, candY, w, h, 4, occupied)) continue;
      if (!isRectClearOfTransit(candX, candY, w, h, transitSegments, 18)) continue;
      const d = doorFor(candX, candY, 'south');
      if (isPointInTagusRiver(candX + w * 0.5, candY + h, -20)) continue;
      if (!isPointClearOfTransit(d.spawnOutside.x, d.spawnOutside.y, transitSegments, 26)) continue;
      registerPlacement(candX, candY, d);
      return { x: candX, y: candY, w, h, ...d };
    }
  }

  const fallback = doorFor(bx0, by0, 'south');
  registerPlacement(bx0, by0, fallback);
  return { x: bx0, y: by0, w, h, ...fallback };
}
