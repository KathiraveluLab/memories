// Real OpenStreetMap Lisbon street-network pathfinder & HTML escaping helpers.
// Uses a quantized vertex graph over OSM_ROADS with Dijkstra shortest paths and safe direct fallback.

import { OSM_ROADS, findNearestOsmRoad } from '../data.js';
import {
  isOverworldPositionValid,
  isPointInVehicleLane,
  nudgeToValidOverworldPosition
} from '../engine.js';

export const HORIZONTAL_SIDEWALKS = [];
export const VERTICAL_SIDEWALKS = [];

export function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function isSegmentWalkable(ax, ay, bx, by, { allowLanes = true, stepSize = 18 } = {}) {
  const dist = Math.hypot(bx - ax, by - ay);
  const steps = Math.max(2, Math.ceil(dist / stepSize));
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    if (!isOverworldPositionValid(x, y, 13)) return false;
    if (!allowLanes && i > 0 && i < steps && isPointInVehicleLane(x, y)) return false;
  }
  return true;
}

// Lazily build a compact, connected Lisbon street-intersection graph from OSM_ROADS (bucket = 28 units ~= 14m)
let cachedGraph = null;
const BUCKET = 28;

function getOsmGraph() {
  if (cachedGraph) return cachedGraph;
  const nodeMap = new Map();
  const nodes = [];
  const adj = [];

  const getOrCreate = (x, y) => {
    const bx = Math.round(x / BUCKET);
    const by = Math.round(y / BUCKET);
    const key = `${bx},${by}`;
    let id = nodeMap.get(key);
    if (id === undefined) {
      id = nodes.length;
      nodeMap.set(key, id);
      nodes.push({ x: bx * BUCKET, y: by * BUCKET });
      adj.push([]);
    }
    return id;
  };

  for (let ri = 0; ri < OSM_ROADS.length; ri += 1) {
    const pts = OSM_ROADS[ri].pts;
    if (!pts || pts.length < 2) continue;
    let prevId = getOrCreate(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) {
      const curId = getOrCreate(pts[i][0], pts[i][1]);
      if (curId === prevId) continue;
      const w = Math.hypot(nodes[curId].x - nodes[prevId].x, nodes[curId].y - nodes[prevId].y);
      adj[prevId].push({ to: curId, w });
      adj[curId].push({ to: prevId, w });
      prevId = curId;
    }
  }

  cachedGraph = { nodes, adj, nodeMap };
  return cachedGraph;
}

// Binary min-heap for fast O((V + E) log V) Dijkstra across 10,000+ real OSM Lisbon intersections
class MinHeap {
  constructor() { this.items = []; }
  get size() { return this.items.length; }
  push(node, dist) {
    const items = this.items;
    items.push({ node, dist });
    let i = items.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (items[p].dist <= items[i].dist) break;
      const tmp = items[p]; items[p] = items[i]; items[i] = tmp;
      i = p;
    }
  }
  pop() {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      const n = items.length;
      while (true) {
        let s = i;
        const l = 2 * i + 1;
        const r = l + 1;
        if (l < n && items[l].dist < items[s].dist) s = l;
        if (r < n && items[r].dist < items[s].dist) s = r;
        if (s === i) break;
        const tmp = items[s]; items[s] = items[i]; items[i] = tmp;
        i = s;
      }
    }
    return top;
  }
}

function nearestGraphNode(px, py, graph) {
  // Fast lookup near the snapped OSM road vertex first
  const hit = findNearestOsmRoad(px, py, 600);
  const qx = hit ? hit.projX : px;
  const qy = hit ? hit.projY : py;
  const bx0 = Math.round(qx / BUCKET);
  const by0 = Math.round(qy / BUCKET);
  for (let r = 0; r <= 10; r += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      for (let dy = -r; dy <= r; dy += 1) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const id = graph.nodeMap.get(`${bx0 + dx},${by0 + dy}`);
        if (id !== undefined) return id;
      }
    }
  }
  // Linear fallback
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < graph.nodes.length; i += 1) {
    const n = graph.nodes[i];
    const d = (n.x - px) * (n.x - px) + (n.y - py) * (n.y - py);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

function buildLocalGridPath(sx, sy, tx, ty, finalAction = null) {
  const STEP = 44;
  const pad = 520;
  const minX = Math.floor((Math.min(sx, tx) - pad) / STEP) * STEP;
  const maxX = Math.ceil((Math.max(sx, tx) + pad) / STEP) * STEP;
  const minY = Math.floor((Math.min(sy, ty) - pad) / STEP) * STEP;
  const maxY = Math.ceil((Math.max(sy, ty) + pad) / STEP) * STEP;
  const cols = Math.max(2, Math.round((maxX - minX) / STEP) + 1);
  const rows = Math.max(2, Math.round((maxY - minY) / STEP) + 1);
  const total = cols * rows;
  if (total > 16000) {
    return [{ x: tx, y: ty, onArriveAction: finalAction }];
  }

  const toIdx = (gx, gy) => gy * cols + gx;
  const sGx = Math.max(0, Math.min(cols - 1, Math.round((sx - minX) / STEP)));
  const sGy = Math.max(0, Math.min(rows - 1, Math.round((sy - minY) / STEP)));
  const gGx = Math.max(0, Math.min(cols - 1, Math.round((tx - minX) / STEP)));
  const gGy = Math.max(0, Math.min(rows - 1, Math.round((ty - minY) / STEP)));
  const startIdx = toIdx(sGx, sGy);
  const goalIdx = toIdx(gGx, gGy);

  const gScore = new Float64Array(total).fill(Infinity);
  const prev = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const heap = new MinHeap();
  gScore[startIdx] = 0;
  heap.push(startIdx, Math.hypot(gGx - sGx, gGy - sGy) * STEP);

  const dirs = [
    [1, 0, STEP], [-1, 0, STEP], [0, 1, STEP], [0, -1, STEP],
    [1, 1, STEP * 1.414], [-1, 1, STEP * 1.414], [1, -1, STEP * 1.414], [-1, -1, STEP * 1.414]
  ];
  let found = false;
  let expansions = 0;
  while (heap.size > 0 && expansions < 3000) {
    const cur = heap.pop().node;
    if (closed[cur]) continue;
    closed[cur] = 1;
    expansions += 1;
    if (cur === goalIdx) {
      found = true;
      break;
    }
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    const baseG = gScore[cur];
    for (let d = 0; d < dirs.length; d += 1) {
      const nx = cx + dirs[d][0];
      const ny = cy + dirs[d][1];
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      const ni = toIdx(nx, ny);
      if (closed[ni]) continue;
      const wx = minX + nx * STEP;
      const wy = minY + ny * STEP;
      const mx = (minX + cx * STEP + wx) * 0.5;
      const my = (minY + cy * STEP + wy) * 0.5;
      if (ni !== goalIdx && (!isOverworldPositionValid(wx, wy, 15) || !isOverworldPositionValid(mx, my, 14))) continue;
      const ng = baseG + dirs[d][2];
      if (ng < gScore[ni]) {
        gScore[ni] = ng;
        prev[ni] = cur;
        heap.push(ni, ng + Math.hypot(gGx - nx, gGy - ny) * STEP);
      }
    }
  }

  if (!found) {
    return [{ x: tx, y: ty, onArriveAction: finalAction }];
  }
  const chain = [];
  for (let cur = goalIdx; cur >= 0; cur = prev[cur]) chain.push(cur);
  chain.reverse();
  const out = [];
  for (let i = 1; i < chain.length - 1; i += 1) {
    const idx = chain[i];
    out.push({ x: minX + (idx % cols) * STEP, y: minY + Math.floor(idx / cols) * STEP, onArriveAction: null });
  }
  out.push({ x: tx, y: ty, onArriveAction: finalAction });
  return out;
}

export function buildOverworldPath(sx, sy, rawTx, rawTy, finalAction = null) {
  const safeStart = isOverworldPositionValid(sx, sy, 13) ? { x: sx, y: sy } : nudgeToValidOverworldPosition(sx, sy, 13);
  const safeGoal = isOverworldPositionValid(rawTx, rawTy, 13) ? { x: rawTx, y: rawTy } : nudgeToValidOverworldPosition(rawTx, rawTy, 13);
  const tx = safeGoal.x;
  const ty = safeGoal.y;

  // Short direct sidewalk walk with zero obstacles and zero vehicle lanes
  if (Math.hypot(tx - safeStart.x, ty - safeStart.y) < 380 && isSegmentWalkable(safeStart.x, safeStart.y, tx, ty, { allowLanes: false })) {
    return [{ x: tx, y: ty, onArriveAction: finalAction }];
  }

  const graph = getOsmGraph();
  const startId = nearestGraphNode(safeStart.x, safeStart.y, graph);
  const goalId = nearestGraphNode(tx, ty, graph);
  if (startId === goalId) {
    return buildLocalGridPath(safeStart.x, safeStart.y, tx, ty, finalAction);
  }

  const n = graph.nodes.length;
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const heap = new MinHeap();
  const goalNode = graph.nodes[goalId];
  dist[startId] = 0;
  heap.push(startId, Math.hypot(goalNode.x - graph.nodes[startId].x, goalNode.y - graph.nodes[startId].y));

  // A* search over real OSM Lisbon road network (fast edge-clearance cache + expansion cap!)
  const MAX_EXPANSIONS = 4500;
  let expansions = 0;
  let found = false;
  while (heap.size > 0 && expansions < MAX_EXPANSIONS) {
    const cur = heap.pop();
    const u = cur.node;
    if (closed[u]) continue;
    closed[u] = 1;
    expansions += 1;
    if (u === goalId) {
      found = true;
      break;
    }
    const edges = graph.adj[u];
    const uNode = graph.nodes[u];
    const du = dist[u];
    const nearEndpoints =
      Math.hypot(uNode.x - safeStart.x, uNode.y - safeStart.y) < 700 ||
      Math.hypot(uNode.x - tx, uNode.y - ty) < 700;
    for (let i = 0; i < edges.length; i += 1) {
      const e = edges[i];
      if (closed[e.to]) continue;
      const vNode = graph.nodes[e.to];
      const blocked = nearEndpoints
        ? !isSegmentWalkable(uNode.x, uNode.y, vNode.x, vNode.y, { allowLanes: true, stepSize: 40 })
        : false;
      const nd = du + e.w + (blocked ? 2400 : 0);
      if (nd < dist[e.to]) {
        dist[e.to] = nd;
        prev[e.to] = u;
        const h = Math.hypot(goalNode.x - vNode.x, goalNode.y - vNode.y);
        heap.push(e.to, nd + h);
      }
    }
  }

  const directDist = Math.hypot(tx - safeStart.x, ty - safeStart.y);
  if (!found || (directDist <= 2200 && dist[goalId] > directDist * 2.4 + 350)) {
    return buildLocalGridPath(safeStart.x, safeStart.y, tx, ty, finalAction);
  }

  const chain = [];
  for (let cur = goalId; cur >= 0; cur = prev[cur]) {
    chain.push(cur);
  }
  chain.reverse();

  // Keep clean waypoints snapped onto valid dry walkable ground and splice local detours around any building clip
  const waypoints = [];
  let prevPt = safeStart;
  for (let i = 0; i < chain.length; i += 1) {
    const raw = graph.nodes[chain[i]];
    const valid = isOverworldPositionValid(raw.x, raw.y, 13) ? raw : nudgeToValidOverworldPosition(raw.x, raw.y, 13);
    if (Math.hypot(valid.x - prevPt.x, valid.y - prevPt.y) < 18) continue;
    if (
      Math.hypot(valid.x - prevPt.x, valid.y - prevPt.y) <= 900 &&
      !isSegmentWalkable(prevPt.x, prevPt.y, valid.x, valid.y, { allowLanes: true, stepSize: 24 })
    ) {
      const detour = buildLocalGridPath(prevPt.x, prevPt.y, valid.x, valid.y, null);
      for (const d of detour) waypoints.push(d);
    } else {
      waypoints.push({ x: valid.x, y: valid.y, onArriveAction: null });
    }
    prevPt = valid;
  }
  if (
    Math.hypot(tx - prevPt.x, ty - prevPt.y) <= 900 &&
    !isSegmentWalkable(prevPt.x, prevPt.y, tx, ty, { allowLanes: true, stepSize: 24 })
  ) {
    const detour = buildLocalGridPath(prevPt.x, prevPt.y, tx, ty, finalAction);
    for (const d of detour) waypoints.push(d);
  } else {
    waypoints.push({ x: tx, y: ty, onArriveAction: finalAction });
  }
  return waypoints;
}
