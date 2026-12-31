import {
  INTERIOR_WIDTH,
  INTERIOR_HEIGHT,
  FERRY_TERMINAL,
  FERRY_DESTINATIONS,
  SANTA_JUSTA_LIFT,
  SANTA_JUSTA_PANORAMA_LANDMARKS,
  METRO_STATIONS,
  ALL_METRO_STATIONS,
  LISBOA_CITY_DISTRICTS,
  getWalkingAvenuesFrom,
  getLisboaZoneShortName,
  VENUES,
  findEnterableVenueById,
  getMetroLineById,
  getStationLineIds,
  getOutfitById,
  getMonthInfo
} from '../../data.js';
import { getDayPhase, INTERIOR_STATIONS } from '../../engine.js';

const NEAR_Z = 4.5;
const FOV_DEG = 68;
const EYE_HEIGHT = 32;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function drawRoundedRect(ctx, x, y, w, h, r = 6) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function parseHexRgb(hex) {
  if (!hex || typeof hex !== 'string' || hex[0] !== '#') return [226, 218, 204];
  const h = hex.length === 4
    ? `${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
    : hex.slice(1, 7);
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return [226, 218, 204];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shadeColor(hex, factor) {
  const [r, g, b] = parseHexRgb(hex);
  return `rgb(${clamp(Math.round(r * factor), 0, 255)},${clamp(Math.round(g * factor), 0, 255)},${clamp(Math.round(b * factor), 0, 255)})`;
}

function clipPolyNearZ(camPts) {
  if (!camPts || camPts.length < 3) return [];
  const out = [];
  for (let i = 0; i < camPts.length; i += 1) {
    const a = camPts[i];
    const b = camPts[(i + 1) % camPts.length];
    const aIn = a.cz >= NEAR_Z;
    const bIn = b.cz >= NEAR_Z;
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = (NEAR_Z - a.cz) / (b.cz - a.cz);
      out.push({ cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t, cz: NEAR_Z });
    } else if (!aIn && bIn) {
      const t = (NEAR_Z - a.cz) / (b.cz - a.cz);
      out.push({ cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t, cz: NEAR_Z });
      out.push(b);
    }
  }
  return out;
}

function clipSegmentNearZ(a, b) {
  const aIn = a.cz >= NEAR_Z;
  const bIn = b.cz >= NEAR_Z;
  if (!aIn && !bIn) return null;
  if (aIn && bIn) return [a, b];
  const t = (NEAR_Z - a.cz) / (b.cz - a.cz);
  const mid = { cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t, cz: NEAR_Z };
  return aIn ? [a, mid] : [mid, b];
}

function pointInPolygon2D(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = (yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

class _Mixin {
  drawMetroMuralPanel3D(ctx, cam, muralStyle, panX0, panX1, wallY, z0, z1, reverseX = false) {
    const polyPts = reverseX
      ? [[panX1, wallY, z0], [panX0, wallY, z0], [panX0, wallY, z1], [panX1, wallY, z1]]
      : [[panX0, wallY, z0], [panX1, wallY, z0], [panX1, wallY, z1], [panX0, wallY, z1]];
    const detailY = reverseX ? wallY - 0.3 : wallY + 0.2;

    if (muralStyle === 'siza-limestone-gold') {
      // Baixa-Chiado (Alvaro Siza Vieira Lioz limestone ashlar grid + Angelo de Sousa gleaming gold geometric tile intervention)
      this.drawPoly3D(ctx, cam, polyPts, '#ece6db', '#475569', 1.4);
      for (let gx = panX0 + 24; gx < panX1 - 24; gx += 46) {
        const gPts = reverseX
          ? [[gx + 24, detailY, z0 + 6], [gx, detailY, z0 + 6], [gx, detailY, z1 - 6], [gx + 24, detailY, z1 - 6]]
          : [[gx, detailY, z0 + 6], [gx + 24, detailY, z0 + 6], [gx + 24, detailY, z1 - 6], [gx, detailY, z1 - 6]];
        this.drawPoly3D(ctx, cam, gPts, '#eab308', '#fef08a', 1);
      }
    } else if (muralStyle === 'transparencia-blue-glass') {
      // Terreiro do Paco (Joao Rodrigues Vieira "Transparencia II" layered cobalt, cyan & white glazed geometric light panels)
      this.drawPoly3D(ctx, cam, polyPts, '#0c4a6e', '#38bdf8', 1.5);
      const glassCols = ['#0284c7', '#38bdf8', '#e0f2fe', '#1d4ed8'];
      for (let i = 0; i < 5; i += 1) {
        const gx = panX0 + 12 + i * 42;
        if (gx + 34 > panX1) break;
        const gPts = reverseX
          ? [[gx + 34, detailY, z0 + 4], [gx, detailY, z0 + 4], [gx + 6, detailY, z1 - 4], [gx + 28, detailY, z1 - 4]]
          : [[gx, detailY, z0 + 4], [gx + 34, detailY, z0 + 4], [gx + 26, detailY, z1 - 4], [gx + 6, detailY, z1 - 4]];
        this.drawPoly3D(ctx, cam, gPts, glassCols[i % glassCols.length]);
      }
    } else if (muralStyle === 'dacosta-wonderland-tiles') {
      // Cais do Sodre (Antonio Dacosta giant cobalt-blue Alice-in-Wonderland running rabbit panels on cream azulejos)
      this.drawPoly3D(ctx, cam, polyPts, '#f8fafc', '#16a34a', 1.5);
      for (let i = 0; i < 3; i += 1) {
        const rx = panX0 + 44 + i * 74;
        if (rx > panX1 - 24) break;
        const pPt = this.projectWorldPt(cam, rx, detailY, (z0 + z1) * 0.5);
        if (pPt) {
          const r = clamp((13 * this.focal) / pPt.cz, 5, 22);
          ctx.save();
          ctx.fillStyle = '#1d4ed8';
          ctx.beginPath();
          ctx.ellipse(pPt.x, pPt.y + r * 0.2, r * 0.85, r * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(pPt.x - r * 0.3, pPt.y - r * 0.85, r * 0.2, r * 0.55, -0.2, 0, Math.PI * 2);
          ctx.ellipse(pPt.x + r * 0.25, pPt.y - r * 0.85, r * 0.2, r * 0.55, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(pPt.x + r * 0.5, pPt.y + r * 0.1, r * 0.3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (muralStyle === 'keil-geometric-patterns') {
      // Rossio & Marques de Pombal (Maria Keil mid-century emerald, gold, and cobalt triangular & diamond azulejos)
      this.drawPoly3D(ctx, cam, polyPts, '#ecfdf5', '#15803d', 1.5);
      const cols = ['#16a34a', '#eab308', '#2563eb', '#0f766e'];
      for (let i = 0; i < 6; i += 1) {
        const gx = panX0 + 14 + i * 38;
        if (gx + 30 > panX1) break;
        const midX = gx + 15;
        const midZ = (z0 + z1) * 0.5;
        this.drawPoly3D(
          ctx,
          cam,
          [[midX, detailY, z1 - 5], [gx + 30, detailY, midZ], [midX, detailY, z0 + 5], [gx, detailY, midZ]],
          cols[i % cols.length]
        );
      }
    } else if (muralStyle === 'cargaleiro-polychrome') {
      // Rato (Manuel Cargaleiro vibrant polychrome diagonal mosaic stripes & Vieira da Silva grid)
      this.drawPoly3D(ctx, cam, polyPts, '#fffbeb', '#b45309', 1.5);
      const cols = ['#dc2626', '#2563eb', '#eab308', '#16a34a', '#9333ea'];
      for (let i = 0; i < 6; i += 1) {
        const gx = panX0 + 10 + i * 38;
        if (gx + 32 > panX1) break;
        const gPts = reverseX
          ? [[gx + 30, detailY, z0 + 4], [gx + 8, detailY, z0 + 4], [gx, detailY, z1 - 4], [gx + 22, detailY, z1 - 4]]
          : [[gx, detailY, z0 + 4], [gx + 22, detailY, z0 + 4], [gx + 30, detailY, z1 - 4], [gx + 8, detailY, z1 - 4]];
        this.drawPoly3D(ctx, cam, gPts, cols[i % cols.length]);
      }
    } else if (muralStyle === 'almada-marble-reliefs') {
      // Saldanha (Jorge Vieira & Almada Negreiros sculpted pink/cream Estremoz marble reliefs & terracotta medallions)
      this.drawPoly3D(ctx, cam, polyPts, '#f5ebe0', '#b91c1c', 1.5);
      for (let i = 0; i < 4; i += 1) {
        const rx = panX0 + 34 + i * 54;
        if (rx > panX1 - 20) break;
        const pPt = this.projectWorldPt(cam, rx, detailY, (z0 + z1) * 0.5);
        if (pPt) {
          const r = clamp((13 * this.focal) / pPt.cz, 5, 22);
          ctx.save();
          ctx.strokeStyle = i % 2 === 0 ? '#b91c1c' : '#ca8a04';
          ctx.lineWidth = 2.2;
          ctx.strokeRect(pPt.x - r, pPt.y - r * 0.8, r * 2, r * 1.6);
          ctx.beginPath();
          ctx.arc(pPt.x, pPt.y, r * 0.55, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (muralStyle === 'pomar-zoo-fauna') {
      // Sao Sebastiao / Jardim Zoologico (Julio Pomar lively painted tigers, toucans & fauna frescoes on glazed tiles)
      this.drawPoly3D(ctx, cam, polyPts, '#fef9c3', '#1d4ed8', 1.5);
      const faunaCols = ['#ea580c', '#16a34a', '#2563eb', '#dc2626'];
      for (let i = 0; i < 4; i += 1) {
        const rx = panX0 + 34 + i * 54;
        if (rx > panX1 - 20) break;
        const pPt = this.projectWorldPt(cam, rx, detailY, (z0 + z1) * 0.5);
        if (pPt) {
          const r = clamp((13 * this.focal) / pPt.cz, 5, 22);
          ctx.save();
          ctx.fillStyle = faunaCols[i % faunaCols.length];
          ctx.beginPath();
          ctx.arc(pPt.x, pPt.y, r * 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(pPt.x - r * 0.5, pPt.y - r * 0.3);
          ctx.lineTo(pPt.x + r * 0.5, pPt.y + r * 0.3);
          ctx.moveTo(pPt.x - r * 0.5, pPt.y + r * 0.3);
          ctx.lineTo(pPt.x + r * 0.5, pPt.y - r * 0.3);
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (muralStyle === 'nery-convite-sentinels') {
      // Campo Grande (Eduardo Nery 18th-century blue-and-white baroque Figura de Convite sentinel cutouts)
      this.drawPoly3D(ctx, cam, polyPts, '#eff6ff', '#1e40af', 1.5);
      for (let i = 0; i < 4; i += 1) {
        const gx = panX0 + 26 + i * 54;
        if (gx + 24 > panX1) break;
        const gPts = reverseX
          ? [[gx + 22, detailY, z0 + 4], [gx, detailY, z0 + 4], [gx + 4, detailY, z1 - 4], [gx + 18, detailY, z1 - 4]]
          : [[gx, detailY, z0 + 4], [gx + 22, detailY, z0 + 4], [gx + 18, detailY, z1 - 4], [gx + 4, detailY, z1 - 4]];
        this.drawPoly3D(ctx, cam, gPts, '#1d4ed8', '#93c5fd', 1.2);
      }
    } else if (muralStyle === 'taveira-polychrome-arches') {
      // Olaias & Alameda (Tomas Taveira bold diagonal & vertical polychrome geometric panels above mosaic dado tiles, DSCF3564/3569.JPG)
      this.drawPoly3D(ctx, cam, polyPts, '#f4efe6', '#8c3224', 1.5);
      // Lower speckled mosaic tile dado strip
      const dadoPts = reverseX
        ? [[panX1, detailY, z0], [panX0, detailY, z0], [panX0, detailY, z0 + 14], [panX1, detailY, z0 + 14]]
        : [[panX0, detailY, z0], [panX1, detailY, z0], [panX1, detailY, z0 + 14], [panX0, detailY, z0 + 14]];
      this.drawPoly3D(ctx, cam, dadoPts, '#dfd5c3', '#9a8c76', 0.8);
      const tCols = ['#b91c1c', '#1d4ed8', '#eab308', '#52796f', '#ea580c', '#cbd5e1'];
      for (let i = 0; i < 6; i += 1) {
        const gx = panX0 + 8 + i * 36;
        if (gx + 32 > panX1) break;
        const gPts = i % 2 === 0
          ? (reverseX
            ? [[gx + 32, detailY, z0 + 14], [gx, detailY, z0 + 14], [gx + 8, detailY, z1 - 3], [gx + 28, detailY, z1 - 3]]
            : [[gx, detailY, z0 + 14], [gx + 32, detailY, z0 + 14], [gx + 24, detailY, z1 - 3], [gx + 4, detailY, z1 - 3]])
          : (reverseX
            ? [[gx + 28, detailY, z0 + 14], [gx + 6, detailY, z0 + 14], [gx, detailY, z1 - 3], [gx + 34, detailY, z1 - 3]]
            : [[gx + 6, detailY, z0 + 14], [gx + 28, detailY, z0 + 14], [gx + 34, detailY, z1 - 3], [gx, detailY, z1 - 3]]);
        this.drawPoly3D(ctx, cam, gPts, tCols[i % tCols.length], 'rgba(30,41,59,0.22)', 0.9);
      }
      // Subtle warm top geometric ribbon
      const ribbonPts = reverseX
        ? [[panX1, detailY, z1 - 6], [panX0, detailY, z1 - 6], [panX0, detailY, z1], [panX1, detailY, z1]]
        : [[panX0, detailY, z1 - 6], [panX1, detailY, z1 - 6], [panX1, detailY, z1], [panX0, detailY, z1]];
      this.drawPoly3D(ctx, cam, ribbonPts, '#f59e0b');
    } else if (muralStyle === 'calatrava-oceans-mural') {
      // Oriente (Santiago Calatrava white steel arches + Hundertwasser/Kusama/Zao Wou-Ki five-continent ocean waves)
      this.drawPoly3D(ctx, cam, polyPts, '#e0f2fe', '#0284c7', 1.5);
      const waveCols = ['#0369a1', '#0ea5e9', '#dc2626', '#eab308'];
      for (let i = 0; i < 5; i += 1) {
        const rx = panX0 + 28 + i * 46;
        if (rx > panX1 - 18) break;
        const pPt = this.projectWorldPt(cam, rx, detailY, (z0 + z1) * 0.5);
        if (pPt) {
          const r = clamp((12 * this.focal) / pPt.cz, 5, 20);
          ctx.save();
          ctx.fillStyle = waveCols[i % waveCols.length];
          ctx.beginPath();
          ctx.arc(pPt.x, pPt.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(pPt.x, pPt.y, r * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    } else {
      // Santa Apolonia (Jose Santa Barbara "Homenagem aos Ferroviarios" Viuva Lamego railway wheel & signal relief azulejos)
      this.drawPoly3D(ctx, cam, polyPts, '#fef3c7', '#1d4ed8', 1.5);
      for (let i = 0; i < 4; i += 1) {
        const wx = panX0 + 34 + i * 52;
        if (wx > panX1 - 18) break;
        const wPt = this.projectWorldPt(cam, wx, detailY, (z0 + z1) * 0.5);
        if (wPt) {
          const wr = clamp((12 * this.focal) / wPt.cz, 4, 20);
          ctx.save();
          ctx.strokeStyle = i % 2 === 0 ? '#1d4ed8' : '#b45309';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(wPt.x, wPt.y, wr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.arc(wPt.x, wPt.y, wr * 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  // =========================================================================
  // 2. FULL 3D UNDERGROUND METROPOLITANO DE LISBOA (ESCALATOR, PLATFORM & TUNNEL RIDE)
  // =========================================================================
  renderMetro3D(ctx, state, nearbyInteraction, animTime = 0) {
    this.lastHitTargets = [];
    const m = state.metro;
    const station =
      ALL_METRO_STATIONS.find((s) => s.id === (m.stationId || state.activeMetroStationId)) ||
      METRO_STATIONS[0];
    const theme = station.undergroundTheme;
    const stationLineIds = getStationLineIds(station);
    const activeLineId =
      m.activeLineId && stationLineIds.includes(m.activeLineId)
        ? m.activeLineId
        : stationLineIds[0];
    const activeLine = getMetroLineById(activeLineId);
    const otherLineIds = stationLineIds.filter((id) => id !== activeLineId);
    const otherLine = otherLineIds.length > 0 ? getMetroLineById(otherLineIds[0]) : null;
    const primaryLineColor = activeLine?.color || (station.lineColors && station.lineColors[0]) || '#2563eb';
    const secondaryLineColor = otherLine?.color || null;
    const isOlaias = station.id === 'metro-olaias';
    const isSiza = theme.muralStyle === 'siza-limestone-gold';
    const isCalatrava = theme.muralStyle === 'calatrava-oceans-mural';

    // A) 3D Escalator Shaft Descent / Ascent
    if (m.phase === 'descending' || m.phase === 'ascending') {
      const goingDown = m.phase === 'descending';
      const w = this.viewWidth;
      const h = this.viewHeight;
      const vpX = w * 0.5;
      const vpY = goingDown ? h * 0.58 : h * 0.34;

      // Vaulted azulejo tunnel walls converging to vanishing point
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      if (isOlaias) {
        bg.addColorStop(0, goingDown ? '#7c2d12' : '#fbbf24');
        bg.addColorStop(0.45, '#2b1b14');
        bg.addColorStop(1, '#120d0a');
      } else {
        bg.addColorStop(0, goingDown ? '#1e3a5f' : '#3b82c4');
        bg.addColorStop(1, '#0f172a');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Left & Right tiled escalator shaft walls (Olaias speckled mosaic left + diagonal polychrome right!)
      ctx.fillStyle = isOlaias ? '#cfc3ae' : theme.wallPrimary;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(vpX - 110, vpY - 70);
      ctx.lineTo(vpX - 110, vpY + 60);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isOlaias ? '#e5ddd0' : shadeColor(theme.wallPrimary, 0.88);
      ctx.beginPath();
      ctx.moveTo(w, 0);
      ctx.lineTo(vpX + 110, vpY - 70);
      ctx.lineTo(vpX + 110, vpY + 60);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      if (isOlaias) {
        // Olaias polychrome diagonal color-block panels on right shaft wall & cross-band mosaic left (DSCF3569/3574.JPG)
        const rightBands = ['#b91c1c', '#1d4ed8', '#eab308', '#52796f', '#ea580c'];
        for (let bi = 0; bi < 5; bi += 1) {
          const t0 = bi / 5;
          const t1 = (bi + 0.72) / 5;
          ctx.fillStyle = rightBands[bi];
          ctx.beginPath();
          ctx.moveTo(vpX + 110 + (w - vpX - 110) * t0, vpY - 70 * (1 - t0));
          ctx.lineTo(vpX + 110 + (w - vpX - 110) * t1, vpY - 70 * (1 - t1));
          ctx.lineTo(vpX + 110 + (w - vpX - 110) * t1, vpY + 60 + (h - vpY - 60) * t1);
          ctx.lineTo(vpX + 110 + (w - vpX - 110) * t0, vpY + 60 + (h - vpY - 60) * t0);
          ctx.closePath();
          ctx.fill();
        }
        // Iconic backlit polychrome stained-glass diamond-grid canopy overhead framed by yellow steel trusses (DSCF3572.JPG)
        const glassCols = ['#dc2626', '#2563eb', '#eab308', '#f97316', '#16a34a', '#fef9c3'];
        for (let row = 0; row < 4; row += 1) {
          const r0 = row / 4;
          const r1 = (row + 1) / 4;
          const y0 = r0 * (vpY - 70);
          const y1 = r1 * (vpY - 70);
          const half0 = w * 0.5 - r0 * (w * 0.5 - 110);
          const half1 = w * 0.5 - r1 * (w * 0.5 - 110);
          for (let col = 0; col < 6; col += 1) {
            const c0 = -1 + (col * 2) / 6;
            const c1 = -1 + ((col + 1) * 2) / 6;
            ctx.fillStyle = glassCols[(row * 3 + col) % glassCols.length];
            ctx.beginPath();
            ctx.moveTo(vpX + c0 * half0, y0);
            ctx.lineTo(vpX + c1 * half0, y0);
            ctx.lineTo(vpX + c1 * half1, y1);
            ctx.lineTo(vpX + c0 * half1, y1);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#eab308';
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }
        }
        // Multicolored splayed structural struts fanning upward from left/right riveted terracotta columns (DSCF3574.JPG)
        const strutCols = ['#dc2626', '#eab308', '#2563eb', '#16a34a'];
        for (let si = 0; si < 4; si += 1) {
          ctx.strokeStyle = strutCols[si];
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(vpX - 135, vpY + 55);
          ctx.lineTo(vpX - 240 + si * 48, 8);
          ctx.moveTo(vpX + 135, vpY + 55);
          ctx.lineTo(vpX + 240 - si * 48, 8);
          ctx.stroke();
        }
        // Signature lime-green structural truss beam across mezzanine portal top (DSCF3567.JPG)
        ctx.fillStyle = '#65a30d';
        ctx.fillRect(vpX - 120, vpY - 78, 240, 12);
      } else {
        // Subtle vertical perspective tile joints & active line-color guiding stripe on shaft walls
        for (let ti = 1; ti < 6; ti += 1) {
          const t = ti / 6;
          ctx.strokeStyle = 'rgba(30, 41, 59, 0.16)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo((vpX - 110) * t, (vpY - 70) * t);
          ctx.lineTo((vpX - 110) * t, h + (vpY + 60 - h) * t);
          ctx.moveTo(w + (vpX + 110 - w) * t, (vpY - 70) * t);
          ctx.lineTo(w + (vpX + 110 - w) * t, h + (vpY + 60 - h) * t);
          ctx.stroke();
        }
        ctx.fillStyle = primaryLineColor;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.44);
        ctx.lineTo(vpX - 110, vpY - 6);
        ctx.lineTo(vpX - 110, vpY + 10);
        ctx.lineTo(0, h * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w, h * 0.44);
        ctx.lineTo(vpX + 110, vpY - 6);
        ctx.lineTo(vpX + 110, vpY + 10);
        ctx.lineTo(w, h * 0.52);
        ctx.closePath();
        ctx.fill();
      }

      // Portal opening (warm golden mezzanine glow at Olaias, cool vault or sunlit sky elsewhere)
      const portalGrad = ctx.createLinearGradient(0, vpY - 70, 0, vpY + 60);
      if (isOlaias) {
        portalGrad.addColorStop(0, goingDown ? '#b45309' : '#fde047');
        portalGrad.addColorStop(1, '#f59e0b');
      } else if (goingDown) {
        portalGrad.addColorStop(0, '#0f172a');
        portalGrad.addColorStop(1, '#1e3a5f');
      } else {
        portalGrad.addColorStop(0, '#60a5fa');
        portalGrad.addColorStop(1, '#dbeafe');
      }
      ctx.fillStyle = portalGrad;
      ctx.fillRect(vpX - 110, vpY - 70, 220, 130);

      // Glowing green SAIDA / CAIS exit sign
      drawRoundedRect(ctx, vpX - 42, vpY - 62, 84, 18, 3);
      ctx.fillStyle = '#15803d';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 9px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(goingDown ? 'CAIS / METRO' : 'SAIDA / EXIT', vpX, vpY - 49);

      // Animated moving metallic escalator stair treads in perspective + twin stepped side granite stair lane (Olaias)
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(vpX - 110, vpY + 55);
      ctx.lineTo(vpX + 110, vpY + 55);
      ctx.lineTo(w * 0.84, h);
      ctx.lineTo(w * 0.16, h);
      ctx.closePath();
      ctx.fill();

      const stepShift = (animTime * (goingDown ? 3.5 : -3.5)) % 1;
      for (let i = 0; i < 12; i += 1) {
        const t = ((i + stepShift + 12) % 12) / 12;
        const depth = t * t;
        const sy = vpY + 56 + depth * (h - vpY - 56);
        const halfW = 110 + depth * (w * 0.34 - 110);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.4 + depth * 2;
        ctx.beginPath();
        ctx.moveTo(vpX - halfW, sy);
        ctx.lineTo(vpX + halfW, sy);
        ctx.stroke();
      }

      // Brushed-steel escalator balustrades & black rubber handrails
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(vpX - 108, vpY + 34);
      ctx.lineTo(w * 0.145, h - 10);
      ctx.moveTo(vpX + 108, vpY + 34);
      ctx.lineTo(w * 0.855, h - 10);
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(vpX - 106, vpY + 26);
      ctx.lineTo(w * 0.14, h - 18);
      ctx.moveTo(vpX + 106, vpY + 26);
      ctx.lineTo(w * 0.86, h - 18);
      ctx.stroke();

      // Overhead station badge
      drawRoundedRect(ctx, vpX - 240, 20, 480, 44, 8);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fill();
      ctx.strokeStyle = primaryLineColor;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${station.name.toUpperCase()}  -  ${goingDown ? `DESCENDING TO ${(activeLine?.name || 'PLATFORM').toUpperCase()}` : 'ASCENDING TO STREET'}`,
        vpX,
        46,
        460
      );
      ctx.textAlign = 'left';
      return;
    }

    // A2) 3D Underground Correspondencia Pedestrian Transfer Corridor (between 2 Metro lines at official transfer hub!)
    if (m.phase === 'transferring') {
      const w = this.viewWidth;
      const h = this.viewHeight;
      const vpX = w * 0.5;
      const vpY = h * 0.46;
      const targetLine = getMetroLineById(m.transferToLineId) || otherLine || activeLine;
      const targetColor = targetLine?.color || '#eab308';
      const targetName = targetLine?.name || 'Connecting Line';

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      // Perspective tiled ceiling & corridor stone floor
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(vpX + 120, vpY - 82);
      ctx.lineTo(vpX - 120, vpY - 82);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = theme.platformFloor || '#d4cec2';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(vpX - 120, vpY + 84);
      ctx.lineTo(vpX + 120, vpY + 84);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Left & Right Lisbon Azulejo transfer walls with glowing target-line wayfinding stripe
      ctx.fillStyle = theme.wallPrimary || '#e5dfd3';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(vpX - 120, vpY - 82);
      ctx.lineTo(vpX - 120, vpY + 84);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = shadeColor(theme.wallPrimary || '#e5dfd3', 0.9);
      ctx.beginPath();
      ctx.moveTo(w, 0);
      ctx.lineTo(vpX + 120, vpY - 82);
      ctx.lineTo(vpX + 120, vpY + 84);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Illuminated target-line wayfinding bands guiding traveler down the corridor
      ctx.fillStyle = targetColor;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.44);
      ctx.lineTo(vpX - 120, vpY - 4);
      ctx.lineTo(vpX - 120, vpY + 12);
      ctx.lineTo(0, h * 0.52);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w, h * 0.44);
      ctx.lineTo(vpX + 120, vpY - 4);
      ctx.lineTo(vpX + 120, vpY + 12);
      ctx.lineTo(w, h * 0.52);
      ctx.closePath();
      ctx.fill();

      // Far connecting platform portal glowing in destination line color
      ctx.fillStyle = '#0b1322';
      ctx.fillRect(vpX - 120, vpY - 82, 240, 166);
      ctx.strokeStyle = targetColor;
      ctx.lineWidth = 6;
      ctx.strokeRect(vpX - 120, vpY - 82, 240, 166);

      // Animated walking floor tile seams & directional chevrons
      const walkShift = (animTime * 3.8) % 1;
      for (let i = 0; i < 8; i += 1) {
        const t = ((i + walkShift) % 8) / 8;
        const depth = t * t;
        const fy = vpY + 86 + depth * (h - vpY - 86);
        const halfW = 120 + depth * (w * 0.5 - 120);
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.25)';
        ctx.lineWidth = 1.2 + depth * 1.8;
        ctx.beginPath();
        ctx.moveTo(vpX - halfW, fy);
        ctx.lineTo(vpX + halfW, fy);
        ctx.stroke();

        // Forward transfer chevron in target line color
        const chevW = 24 + depth * 64;
        ctx.strokeStyle = targetColor;
        ctx.lineWidth = 2.2 + depth * 2.4;
        ctx.beginPath();
        ctx.moveTo(vpX - chevW, fy + 10);
        ctx.lineTo(vpX, fy - 4);
        ctx.lineTo(vpX + chevW, fy + 10);
        ctx.stroke();
      }

      // Far archway sign inside tunnel
      drawRoundedRect(ctx, vpX - 102, vpY - 58, 204, 34, 6);
      ctx.fillStyle = targetColor;
      ctx.fill();
      ctx.fillStyle = targetLine?.id === 'linha-amarela' ? '#0f172a' : '#ffffff';
      ctx.font = '800 11.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`CAIS ${targetName.toUpperCase()}`, vpX, vpY - 37, 192);

      // Top Correspondencia HUD Banner
      drawRoundedRect(ctx, vpX - 270, 16, 540, 56, 8);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fill();
      ctx.strokeStyle = targetColor;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px Georgia, serif';
      ctx.fillText(
        `CORRESPONDENCIA AT ${station.name.replace('Metro ', '').toUpperCase()}`,
        vpX,
        38,
        520
      );
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 10.5px "Segoe UI", sans-serif';
      ctx.fillText(
        `WALKING TO ${targetName.toUpperCase()} PLATFORM (${(targetLine?.termini || []).join(' <-> ').toUpperCase()})  |  FREE TRANSFER`,
        vpX,
        58,
        520
      );
      ctx.textAlign = 'left';
      return;
    }

    // B) 3D Inside-the-Metro-Train Tunnel Ride
    if (m.phase === 'riding') {
      const w = this.viewWidth;
      const h = this.viewHeight;
      const vpX = w * 0.5;
      const vpY = h * 0.44;
      const dest = ALL_METRO_STATIONS.find((s) => s.id === m.toStationId);
      const route = m.route;
      const activeLineColor = activeLine?.color || route?.primaryColor || primaryLineColor;
      const activeLineLabel =
        activeLine?.name?.toUpperCase() ||
        route?.linesUsed?.map((l) => l.name.toUpperCase()).join(' -> ') ||
        (station.lines || ['LINHA AZUL']).join(' / ').toUpperCase();

      // Deep dark subterranean tunnel rushing toward viewer
      ctx.fillStyle = '#08101c';
      ctx.fillRect(0, 0, w, h);

      // Animated 3D tunnel rings streaking forward!
      const ringShift = (animTime * 4.8) % 1;
      const [lr, lg, lb] = parseHexRgb(activeLineColor);
      for (let i = 0; i < 10; i += 1) {
        const t = ((i + ringShift) % 10) / 10;
        const scale = 0.08 + t * t * 1.15;
        const rx = 280 * scale;
        const ry = 190 * scale;
        ctx.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${0.18 + t * 0.38})`;
        ctx.lineWidth = 1.5 + t * 3;
        ctx.beginPath();
        ctx.ellipse(vpX, vpY, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Steel subterranean rails converging to tunnel vanishing point
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(vpX - 24, vpY + 24);
      ctx.lineTo(vpX - 180, h);
      ctx.moveTo(vpX + 24, vpY + 24);
      ctx.lineTo(vpX + 180, h);
      ctx.stroke();

      // Panoramic Lisbon Metro Car Front Frame & Illuminated Interior Cabin Sides
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w, 78);
      ctx.fillRect(0, 0, 128, h);
      ctx.fillRect(w - 128, 0, 128, h);
      ctx.fillRect(0, h - 108, w, 108);
      // Active Line Color & Crimson Metropolitano de Lisboa cabin trim
      ctx.fillStyle = activeLineColor;
      ctx.fillRect(128, 72, w - 256, 8);
      ctx.fillStyle = '#c81e32';
      ctx.fillRect(128, h - 114, w - 256, 8);
      // Overhead LED Next-Station display & Synchronized Door-Closing Chime Alert
      const chimeActive = Boolean(state.metroDoorChime);
      drawRoundedRect(ctx, 175, 10, 570, 58, 8);
      ctx.fillStyle = '#090d16';
      ctx.fill();
      ctx.strokeStyle = chimeActive ? '#f97316' : activeLineColor;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = chimeActive ? '#fb923c' : '#38bdf8';
      ctx.font = '700 12.5px "Consolas", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        chimeActive
          ? `ATENCAO AS PORTAS  |  PROXIMA ESTACAO: ${(dest?.name || 'LISBOA').toUpperCase()}`
          : `${activeLineLabel}  |  PROXIMA ESTACAO: ${(dest?.name || 'LISBOA').toUpperCase()}`,
        w * 0.5,
        32,
        546
      );
      ctx.fillStyle = '#fde68a';
      ctx.font = '600 10.5px "Segoe UI", sans-serif';
      const routeDetail = chimeActive
        ? `${(state.metroDoorChime.triggeredBy || 'METRO').toUpperCase()} CHIME: "${state.metroDoorChime.text}"`
        : route?.transferStation
          ? `TRANSFER AT ${route.transferStation.toUpperCase()}  |  VIA: ${route.stationPath.join(' -> ')}`
          : route?.stationPath
            ? `STOPS: ${route.stationPath.join(' -> ')}`
            : 'METROPOLITANO DE LISBOA 4-LINE NETWORK';
      ctx.fillText(routeDetail, w * 0.5, 53, 546);
      const metroPeers = (state.remotePlayers || []).filter(
        (rp) => rp.mode === 'metro' && rp.metroPhase === 'riding'
      );
      if (metroPeers.length > 0) {
        ctx.fillStyle = '#fde68a';
        ctx.font = '700 11px "Segoe UI", sans-serif';
        ctx.fillText(`RIDING TOGETHER WITH: ${metroPeers.map((p) => p.name).join(', ')}`, w * 0.5, h - 82);
      }
      ctx.textAlign = 'left';
      return;
    }

    // C) Full 3D Walkable Underground Metro Platform!
    const cam = this.buildCamera(state);
    const ceilZ = 148;
    ctx.fillStyle = isOlaias ? '#140e0b' : '#0f172a';
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    const drawAoWall = (pts, baseHex, shade, strokeHex = null, lineW = 1.4) => {
      const poly = typeof this.projectPolygon === 'function' ? this.projectPolygon(cam, pts) : null;
      if (poly && typeof ctx.createLinearGradient === 'function') {
        let minY = poly[0].y;
        let maxY = poly[0].y;
        for (let i = 1; i < poly.length; i += 1) {
          if (poly[i].y < minY) minY = poly[i].y;
          if (poly[i].y > maxY) maxY = poly[i].y;
        }
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let i = 1; i < poly.length; i += 1) ctx.lineTo(poly[i].x, poly[i].y);
        ctx.closePath();
        const wg = ctx.createLinearGradient(0, minY, 0, Math.max(minY + 2, maxY));
        wg.addColorStop(0, shadeColor(baseHex, shade * 0.78));
        wg.addColorStop(0.38, shadeColor(baseHex, shade * 1.04));
        wg.addColorStop(1, shadeColor(baseHex, shade * 0.74));
        ctx.fillStyle = wg;
        ctx.fill();
        if (strokeHex) {
          ctx.strokeStyle = strokeHex;
          ctx.lineWidth = lineW;
          ctx.stroke();
        }
      } else {
        this.drawPoly3D(ctx, cam, pts, shadeColor(baseHex, shade), strokeHex, lineW);
      }
    };

    // Vaulted coffered station ceiling & station-specific overhead canopy / fluorescent banks
    this.drawPoly3D(ctx, cam, [[50, 140, ceilZ], [710, 140, ceilZ], [710, 420, ceilZ], [50, 420, ceilZ]], isOlaias ? '#1f1815' : '#1e293b');
    for (let cxRib = 110; cxRib < 700; cxRib += 90) {
      this.drawLine3D(ctx, cam, [cxRib, 140, ceilZ - 1], [cxRib, 420, ceilZ - 1], isOlaias ? 'rgba(234, 179, 8, 0.25)' : 'rgba(15, 23, 42, 0.45)', 2.0);
    }
    if (isOlaias) {
      // Luminous backlit polychrome stained-glass diamond-grid ceiling canopy framed by yellow steel trusses (DSCF3572/3575.JPG)
      const cCols = ['#dc2626', '#2563eb', '#eab308', '#f97316', '#16a34a', '#fef9c3'];
      for (let gx = 0; gx < 8; gx += 1) {
        const px0 = 90 + gx * 65;
        const px1 = px0 + 62;
        for (let gy = 0; gy < 2; gy += 1) {
          const py0 = 152 + gy * 48;
          const py1 = py0 + 44;
          this.drawPoly3D(ctx, cam, [[px0, py0, ceilZ - 2], [px1, py0, ceilZ - 2], [px1, py1, ceilZ - 2], [px0, py1, ceilZ - 2]], cCols[(gx * 3 + gy * 2) % cCols.length], '#eab308', 1.4);
        }
      }
      // Tomas Taveira's iconic glowing stained-glass "Whale / Canoe" sculptural pendant fixture (DSCF3570.JPG)
      this.drawPoly3D(ctx, cam, [[320, 214, ceilZ - 20], [380, 206, ceilZ - 32], [440, 214, ceilZ - 20], [380, 224, ceilZ - 12]], '#facc15', '#78350f', 1.6);
      this.drawPoly3D(ctx, cam, [[334, 214, ceilZ - 19], [362, 209, ceilZ - 27], [362, 220, ceilZ - 15]], '#dc2626');
      this.drawPoly3D(ctx, cam, [[366, 209, ceilZ - 27], [398, 209, ceilZ - 27], [398, 220, ceilZ - 15], [366, 220, ceilZ - 15]], '#16a34a');
      this.drawPoly3D(ctx, cam, [[402, 209, ceilZ - 26], [428, 214, ceilZ - 20], [402, 220, ceilZ - 15]], '#1d4ed8');
      if (typeof ctx.createRadialGradient === 'function') {
        const wPt = this.projectWorldPt(cam, 380, 214, ceilZ - 20);
        if (wPt && wPt.cz > 20) {
          const wr = clamp((58 * this.focal) / wPt.cz, 24, 120);
          const wg = ctx.createRadialGradient(wPt.x, wPt.y, 4, wPt.x, wPt.y, wr);
          wg.addColorStop(0, 'rgba(255, 244, 178, 0.42)');
          wg.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.arc(wPt.x, wPt.y, wr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      for (const lx of [180, 380, 580]) {
        this.drawPoly3D(ctx, cam, [[lx - 55, 200, ceilZ - 2], [lx + 55, 200, ceilZ - 2], [lx + 55, 224, ceilZ - 2], [lx - 55, 224, ceilZ - 2]], '#f0f9ff', '#94a3b8', 1.0);
        if (typeof ctx.createRadialGradient === 'function') {
          const lp = this.projectWorldPt(cam, lx, 212, ceilZ - 2);
          if (lp && lp.cz > 20) {
            const lr = clamp((42 * this.focal) / lp.cz, 16, 90);
            const lg = ctx.createRadialGradient(lp.x, lp.y, 2, lp.x, lp.y, lr);
            lg.addColorStop(0, 'rgba(224, 242, 254, 0.34)');
            lg.addColorStop(1, 'rgba(224, 242, 254, 0)');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.arc(lp.x, lp.y, lr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // Glossy perspective-tiled station floor (Olaias terracotta/slate/charcoal striped stone, DSCF3564/3569.JPG)
    const tileW = 44;
    const tileH = 36;
    for (let ty = 140; ty < 276; ty += tileH) {
      const ty2 = Math.min(276, ty + tileH);
      for (let tx = 50; tx < 710; tx += tileW) {
        const tx2 = Math.min(710, tx + tileW);
        const ix = Math.floor((tx - 50) / tileW);
        const iy = Math.floor((ty - 140) / tileH);
        let floorCol = theme.platformFloor;
        if (isOlaias) {
          floorCol = ((ix + iy * 2) % 4 === 0) ? '#3b3532' : ((ix + iy) % 2 === 0) ? '#b86f46' : '#8c8a85';
        } else {
          floorCol = (ix + iy) % 2 === 0 ? theme.platformFloor : shadeColor(theme.platformFloor, 0.92);
        }
        this.drawPoly3D(ctx, cam, [[tx, ty, 0], [tx2, ty, 0], [tx2, ty2, 0], [tx, ty2, 0]], floorCol, isOlaias ? 'rgba(30,22,18,0.28)' : 'rgba(60,65,75,0.16)', 0.7);
      }
    }
    // Soft overhead specular reflection pool across polished stone floor
    if (typeof ctx.createRadialGradient === 'function') {
      const fp = this.projectWorldPt(cam, 380, 206, 0.2);
      if (fp && fp.cz > 18) {
        const fr = clamp((140 * this.focal) / fp.cz, 42, 240);
        ctx.save();
        ctx.translate(fp.x, fp.y);
        ctx.scale(1, 0.34);
        const fg = ctx.createRadialGradient(0, 0, fr * 0.08, 0, 0, fr);
        fg.addColorStop(0, isOlaias ? 'rgba(255, 224, 150, 0.24)' : 'rgba(224, 242, 254, 0.16)');
        fg.addColorStop(1, 'rgba(255, 224, 150, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, 0, fr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    // Yellow tactile safety curb with ribbed tactile strips
    this.drawPoly3D(ctx, cam, [[50, 276, 0.3], [710, 276, 0.3], [710, 286, 0.3], [50, 286, 0.3]], '#facc15', '#a16207', 0.8);
    this.drawLine3D(ctx, cam, [50, 279, 0.45], [710, 279, 0.45], '#ca8a04', 1.0);
    this.drawLine3D(ctx, cam, [50, 283, 0.45], [710, 283, 0.45], '#ca8a04', 1.0);
    this.drawPoly3D(ctx, cam, [[50, 286, -16], [710, 286, -16], [710, 420, -16], [50, 420, -16]], '#1e2430');
    this.drawLine3D(ctx, cam, [50, 322, -15], [710, 322, -15], '#94a3b8', 2.4);
    this.drawLine3D(ctx, cam, [50, 356, -15], [710, 356, -15], '#94a3b8', 2.4);

    // North Concourse Wall (with AO gradient, station-specific Lisboa Azulejo art mural & true 3D Escalator/Stair Alcove!)
    drawAoWall([[50, 140, 0], [710, 140, 0], [710, 140, ceilZ], [50, 140, ceilZ]], theme.wallPrimary, 1.0, theme.trim, 1.4);
    this.drawPoly3D(ctx, cam, [[50, 140, 0], [710, 140, 0], [710, 140, 44], [50, 140, 44]], theme.tileAccent);
    // Continuous active Metro line color wayfinding frieze along North Concourse Wall
    this.drawPoly3D(ctx, cam, [[50, 140.4, 44], [710, 140.4, 44], [710, 140.4, 54], [50, 140.4, 54]], primaryLineColor);
    if (secondaryLineColor) {
      this.drawPoly3D(ctx, cam, [[50, 140.5, 54], [710, 140.5, 54], [710, 140.5, 59], [50, 140.5, 59]], secondaryLineColor);
    }

    // Station-specific Portuguese Architectural & Azulejo Wall Art Panels (left & right of escalator alcove)
    for (const [panX0, panX1] of [[78, 304], [456, 682]]) {
      this.drawMetroMuralPanel3D(ctx, cam, theme.muralStyle, panX0, panX1, 140.6, 62, 118, false);
    }

    // Stainless-Steel Navegante / Viva Viagem Automatic Fare Gates flanking the escalator alcove
    for (const gx of [214, 250, 286, 474, 510, 546]) {
      this.drawBox3D(ctx, cam, gx - 5, 146, gx + 5, 164, 0, 24, {
        front: '#94a3b8',
        side: '#64748b',
        top: '#cbd5e1',
        stroke: '#1e293b',
        lineWidth: 1
      });
      // Blue Navegante card validator dome & green LED entry arrow
      const vPt = this.projectWorldPt(cam, gx, 164, 21);
      if (vPt) {
        const vr = clamp((3.2 * this.focal) / vPt.cz, 1.8, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(vPt.x, vPt.y - vr * 1.4, vr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(vPt.x, vPt.y + vr * 0.6, vr * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // True 3D Recessed Escalator & Stairway Alcove (DSCF3567/3569.JPG) — clickable to return to street or city district plaza!
    const escPoly = this.drawPoly3D(ctx, cam, [[328, 141, 0], [432, 141, 0], [432, 141, 90], [328, 141, 90]], isOlaias ? '#b45309' : '#0f172a', isOlaias ? '#65a30d' : '#fde047', 2.2);
    if (escPoly) this.lastHitTargets.push({ kind: 'metro-exit', poly: escPoly });
    // Warm golden-amber backlit upper mezzanine glow (Olaias signature!) or cool station stairwell glow
    this.drawPoly3D(ctx, cam, [[330, 141.2, 46], [430, 141.2, 46], [430, 141.2, 88], [330, 141.2, 88]], isOlaias ? '#f59e0b' : '#1e3a5f');
    // Left half: stepped granite staircase with metallic handrails
    for (let si = 0; si < 7; si += 1) {
      const sz = si * 7.2;
      this.drawPoly3D(ctx, cam, [[332, 141.3, sz], [374, 141.3, sz], [374, 141.3, sz + 4.8], [332, 141.3, sz + 4.8]], si % 2 === 0 ? '#78716c' : '#57534e');
    }
    this.drawLine3D(ctx, cam, [332, 141.5, 4], [332, 141.5, 58], isOlaias ? '#eab308' : '#cbd5e1', 1.8);
    this.drawLine3D(ctx, cam, [374, 141.5, 4], [374, 141.5, 58], isOlaias ? '#eab308' : '#cbd5e1', 1.8);
    // Right half: twin dark brushed-steel escalators rising into the lit mezzanine
    this.drawPoly3D(ctx, cam, [[378, 141.3, 0], [428, 141.3, 0], [428, 141.3, 62], [378, 141.3, 62]], '#334155', '#cbd5e1', 1.1);
    this.drawLine3D(ctx, cam, [378, 141.5, 2], [378, 141.5, 64], isOlaias ? '#fde047' : '#cbd5e1', 2.2);
    this.drawLine3D(ctx, cam, [403, 141.5, 2], [403, 141.5, 64], isOlaias ? '#f59e0b' : '#cbd5e1', 2.4);
    this.drawLine3D(ctx, cam, [428, 141.5, 2], [428, 141.5, 64], isOlaias ? '#fde047' : '#cbd5e1', 2.2);
    if (isOlaias) {
      // Signature lime-green structural truss beam across Olaias mezzanine opening (DSCF3567.JPG)
      this.drawPoly3D(ctx, cam, [[322, 141.8, 86], [438, 141.8, 86], [438, 141.8, 94], [322, 141.8, 94]], '#65a30d', '#365314', 1.0);
    }
    const escPt = this.projectWorldPt(cam, 380, 142, isOlaias ? 100 : 94);
    if (escPt) {
      ctx.save();
      ctx.font = '700 10.5px "Segoe UI", sans-serif';
      drawRoundedRect(ctx, escPt.x - 74, escPt.y - 10, 148, 20, 4);
      ctx.fillStyle = '#0f5c52';
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(station.districtId ? 'EXIT TO DISTRICT PLAZA' : 'SAIDA / ESCALATOR', escPt.x, escPt.y + 4);
      ctx.restore();
    }

    // Illuminated vertical advertising mupi lightboxes against concourse wall (DSCF3567.JPG)
    for (const mx of [62, 694]) {
      this.drawBox3D(ctx, cam, mx - 5, 142, mx + 5, 148, 4, 48, {
        front: '#fef3c7',
        side: '#334155',
        top: '#1e293b',
        stroke: '#0f172a',
        lineWidth: 1
      });
    }

    // Monumental 3D Station Columns along concourse (clear of central escalator alcove 328..432)
    for (const colX of [126, 268, 492, 634]) {
      const colY = 212;
      if (isOlaias) {
        // Monumental riveted terracotta-red cylindrical columns with bolted flange rings, rivet dots, gold capitals & multicolored splayed struts (DSCF3564/3574.JPG)
        const cw = 13;
        this.drawBox3D(ctx, cam, colX - cw, colY - cw, colX + cw, colY + cw, 0, 126, {
          front: '#9a3426',
          back: '#7c281d',
          side: '#852b20',
          top: '#6e231a',
          stroke: '#4a1711',
          lineWidth: 1.0
        });
        // Gold collar capital ring near canopy ceiling
        this.drawBox3D(ctx, cam, colX - cw - 1.5, colY - cw - 1.5, colX + cw + 1.5, colY + cw + 1.5, 126, 144, {
          front: '#ca8a04',
          back: '#a16207',
          side: '#b45309',
          top: '#fde047',
          stroke: '#713f12',
          lineWidth: 0.9
        });
        // Horizontal bolted flange rings & rivet boss dots
        for (const fz of [22, 52, 82, 112]) {
          this.drawBox3D(ctx, cam, colX - cw - 1.6, colY - cw - 1.6, colX + cw + 1.6, colY + cw + 1.6, fz, fz + 4.5, {
            front: '#7c281d',
            side: '#641e15',
            top: '#a33b2a',
            stroke: '#4a1711',
            lineWidth: 0.7
          });
          for (const rxOff of [-8, 0, 8]) {
            const rp = this.projectWorldPt(cam, colX + rxOff, colY - cw - 2, fz + 2.2);
            if (rp && rp.cz > 20) {
              ctx.fillStyle = '#4a1711';
              ctx.beginPath();
              ctx.arc(rp.x, rp.y, clamp((1.7 * this.focal) / rp.cz, 0.9, 3.0), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        // Multicolored splayed steel struts fanning upward from column capital into polychrome ceiling canopy
        this.drawLine3D(ctx, cam, [colX, colY, 134], [colX - 38, colY - 30, ceilZ - 2], '#dc2626', 3.4);
        this.drawLine3D(ctx, cam, [colX, colY, 134], [colX + 38, colY - 30, ceilZ - 2], '#eab308', 3.4);
        this.drawLine3D(ctx, cam, [colX, colY, 134], [colX - 30, colY + 34, ceilZ - 2], '#2563eb', 3.2);
        this.drawLine3D(ctx, cam, [colX, colY, 134], [colX + 30, colY + 34, ceilZ - 2], '#16a34a', 3.2);
      } else {
        const pW = isSiza ? 9 : 7.5;
        const pCol = isSiza ? '#ece6db' : isCalatrava ? '#f1f5f9' : shadeColor(theme.wallPrimary, 0.95);
        this.drawBox3D(ctx, cam, colX - pW, colY - pW, colX + pW, colY + pW, 0, ceilZ, {
          front: pCol,
          back: shadeColor(pCol, 0.88),
          side: shadeColor(pCol, 0.92),
          top: pCol,
          stroke: '#475569',
          lineWidth: 0.9
        });
        this.drawBox3D(ctx, cam, colX - pW - 0.5, colY - pW - 0.5, colX + pW + 0.5, colY + pW + 0.5, 44, 54, {
          front: primaryLineColor,
          back: primaryLineColor,
          side: primaryLineColor,
          top: primaryLineColor
        });
      }
    }

    // Two Lisbon Metro brushed-steel & timber platform benches
    for (const bx of [185, 575]) {
      this.drawBox3D(ctx, cam, bx - 22, 232, bx + 22, 244, 0, 11, {
        front: '#64748b',
        side: '#475569',
        top: isOlaias ? '#b45309' : '#94a3b8',
        stroke: '#1e293b',
        lineWidth: 0.9
      });
    }

    // South Far Tunnel Wall across the tracks (with AO gradient, Azulejo murals, red diamond Lisbon Metro M signs & line color frieze!)
    drawAoWall([[710, 420, -16], [50, 420, -16], [50, 420, ceilZ], [710, 420, ceilZ]], theme.wallPrimary, 0.84, null, 1.0);
    this.drawPoly3D(ctx, cam, [[710, 420, 32], [50, 420, 32], [50, 420, 56], [710, 420, 56]], primaryLineColor);
    if (secondaryLineColor) {
      this.drawPoly3D(ctx, cam, [[710, 419.6, 56], [50, 419.6, 56], [50, 419.6, 62], [710, 419.6, 62]], secondaryLineColor);
    }

    // Station-specific Portuguese Architectural & Azulejo Wall Art across the South Track Wall (visible above the train!)
    for (const [panX0, panX1] of [[70, 355], [405, 690]]) {
      this.drawMetroMuralPanel3D(ctx, cam, theme.muralStyle, panX0, panX1, 419.4, 64, 114, true);
    }

    for (const sx of [185, 380, 575]) {
      const metroSignPt = this.projectWorldPt(cam, sx, 418, 120);
      if (metroSignPt) {
        ctx.save();
        ctx.font = '700 10.5px Georgia, serif';
        const shortName = station.name.replace('Metro ', '').toUpperCase();
        const activeLineUpper = (activeLine?.name || station.lines[0] || 'LINHA AZUL').toUpperCase();
        const mTxt = sx === 380 ? `${shortName}  |  ${activeLineUpper} PLATFORM` : shortName;
        const mtw = ctx.measureText(mTxt).width + 38;
        drawRoundedRect(ctx, metroSignPt.x - mtw * 0.5, metroSignPt.y - 12, mtw, 24, 5);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = primaryLineColor;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Authentic Red Diamond "M" Metropolitano de Lisboa logo on left of sign
        const dX = metroSignPt.x - mtw * 0.5 + 15;
        const dY = metroSignPt.y;
        ctx.fillStyle = '#c81e32';
        ctx.beginPath();
        ctx.moveTo(dX, dY - 8);
        ctx.lineTo(dX + 8, dY);
        ctx.lineTo(dX, dY + 8);
        ctx.lineTo(dX - 8, dY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 8px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('M', dX, dY + 3);
        ctx.font = '700 10.5px Georgia, serif';
        ctx.fillText(mTxt, metroSignPt.x + 10, metroSignPt.y + 4);
        ctx.restore();
      }
    }

    // West & East End Walls with Dark Subterranean Tunnel Portals
    this.drawPoly3D(ctx, cam, [[50, 420, -16], [50, 140, -16], [50, 140, ceilZ], [50, 420, ceilZ]], shadeColor(theme.wallPrimary, 0.75));
    this.drawPoly3D(ctx, cam, [[51, 390, -16], [51, 294, -16], [51, 294, 72], [51, 390, 72]], '#050912');
    this.drawPoly3D(ctx, cam, [[710, 140, -16], [710, 420, -16], [710, 420, ceilZ], [710, 140, ceilZ]], shadeColor(theme.wallPrimary, 0.75));
    this.drawPoly3D(ctx, cam, [[709, 294, -16], [709, 390, -16], [709, 390, 72], [709, 294, 72]], '#050912');

    // Official 2-Line Transfer Corridor Arch (Correspondencia) on East Platform Wall - ONLY at the 6 transfer hubs!
    if (otherLine) {
      const trMatPoly = this.drawPoly3D(
        ctx,
        cam,
        [[636, 182, 0.35], [706, 182, 0.35], [706, 232, 0.35], [636, 232, 0.35]],
        'rgba(15, 23, 42, 0.35)',
        otherLine.color,
        2.2
      );
      if (trMatPoly) this.lastHitTargets.push({ kind: 'metro-transfer', lineId: otherLine.id, poly: trMatPoly });

      const trArchPoly = this.drawPoly3D(
        ctx,
        cam,
        [[708.5, 174, 0], [708.5, 240, 0], [708.5, 240, 82], [708.5, 174, 82]],
        '#0c1628',
        otherLine.color,
        3
      );
      if (trArchPoly) this.lastHitTargets.push({ kind: 'metro-transfer', lineId: otherLine.id, poly: trArchPoly });

      // Illuminated target-line guiding stripe inside the transfer arch
      this.drawPoly3D(
        ctx,
        cam,
        [[708.2, 180, 38], [708.2, 234, 38], [708.2, 234, 48], [708.2, 180, 48]],
        otherLine.color
      );

      const trBadgePt = this.projectWorldPt(cam, 704, 207, 92);
      if (trBadgePt) {
        ctx.save();
        ctx.font = '800 10px "Segoe UI", sans-serif';
        const trTxt = `CORRESPONDENCIA -> ${otherLine.name.toUpperCase()} [E]`;
        const trW = ctx.measureText(trTxt).width + 18;
        drawRoundedRect(ctx, trBadgePt.x - trW * 0.5, trBadgePt.y - 11, trW, 22, 5);
        ctx.fillStyle = otherLine.color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = otherLine.id === 'linha-amarela' ? '#0f172a' : '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(trTxt, trBadgePt.x, trBadgePt.y + 3.5);
        ctx.restore();
      }
    }

    // Approaching Train Twin Headlight Bloom in Dark Tunnel Portal (waiting <= 2.2s or arriving!)
    const tState = m.trainState || 'waiting';
    const tDir = m.direction < 0 ? -1 : 1;
    const waitRem = m.trainWaitRemaining ?? 4.0;
    const enterPortalX = tDir > 0 ? 52 : 708;
    const exitPortalX = tDir > 0 ? 708 : 52;
    if ((tState === 'waiting' && waitRem <= 2.2) || (tState === 'arriving' && (m.trainStateProgress || 0) < 0.45)) {
      const intensity = tState === 'waiting' ? clamp(1 - waitRem / 2.2, 0.2, 0.9) : 0.95;
      const glowPt = this.projectWorldPt(cam, enterPortalX + tDir * 4, 336, 12);
      if (glowPt && glowPt.cz > 16 && typeof ctx.createRadialGradient === 'function') {
        const gr = clamp((54 * this.focal) / glowPt.cz, 24, 118) * (0.65 + intensity * 0.65);
        const hg = ctx.createRadialGradient(glowPt.x, glowPt.y, 2, glowPt.x, glowPt.y, gr);
        hg.addColorStop(0, `rgba(255, 250, 220, ${0.85 * intensity})`);
        hg.addColorStop(0.4, `rgba(254, 240, 138, ${0.42 * intensity})`);
        hg.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(glowPt.x, glowPt.y, gr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle headlight reflection along wet steel rails
      this.drawLine3D(ctx, cam, [enterPortalX, 322, -14], [enterPortalX + tDir * 220 * intensity, 322, -14], `rgba(254, 240, 138, ${0.45 * intensity})`, 3.2);
      this.drawLine3D(ctx, cam, [enterPortalX, 356, -14], [enterPortalX + tDir * 220 * intensity, 356, -14], `rgba(254, 240, 138, ${0.45 * intensity})`, 3.2);
    } else if (tState === 'departing' && (m.trainStateProgress || 0) > 0.45) {
      const tailPt = this.projectWorldPt(cam, exitPortalX - tDir * 4, 336, 12);
      if (tailPt && tailPt.cz > 16 && typeof ctx.createRadialGradient === 'function') {
        const tr = clamp((32 * this.focal) / tailPt.cz, 14, 62);
        const tg = ctx.createRadialGradient(tailPt.x, tailPt.y, 2, tailPt.x, tailPt.y, tr);
        tg.addColorStop(0, 'rgba(239, 68, 68, 0.72)');
        tg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.arc(tailPt.x, tailPt.y, tr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Authentic 3-Car Articulated Metropolitano de Lisboa ML95/ML97/ML99/ML20 Stainless-Steel Train!
    // Strictly X-clamped to tunnel portals [52, 708] so the train smoothly emerges from and enters the dark tunnels.
    this.drawMetroTrain3D(ctx, cam, state, station, activeLine, primaryLineColor, animTime);

    // Clickable boarding safety zone on the platform so travelers can queue boarding even while waiting for the train
    const boardMatPoly = this.drawPoly3D(
      ctx,
      cam,
      [[240, 266, 0.35], [520, 266, 0.35], [520, 285, 0.35], [240, 285, 0.35]],
      m.pendingRide ? 'rgba(250, 204, 21, 0.28)' : 'rgba(250, 204, 21, 0.10)',
      m.pendingRide ? '#facc15' : 'rgba(250, 204, 21, 0.48)',
      1.6
    );
    if (boardMatPoly) this.lastHitTargets.push({ kind: 'metro-board', poly: boardMatPoly });

    // Ambient Lisbon commuters waiting calmly behind the yellow tactile safety strip (clear of player spawn x=380)
    const commuters = [
      { x: 168, y: 256, outfitId: 'lisbon-trench' },
      { x: 258, y: 254, outfitId: 'maritime-striped' },
      { x: 512, y: 258, outfitId: 'alfama-dress' }
    ];
    for (const c of commuters) {
      if (Math.hypot(c.x - state.player.x, c.y - state.player.y) < 34) continue;
      this.drawPersonSprite3D(ctx, cam, {
        x: c.x,
        y: c.y,
        outfitId: c.outfitId,
        walkPhase: 0,
        isMoving: false,
        label: ''
      });
    }

    // Suspended LED Proximo Comboio Countdown Boards (live synced to train arrival cycle!)
    const ledTerminusA = (activeLine?.termini?.[1] || theme.nextTrainDest || 'SANTA APOLONIA').toUpperCase();
    const ledTerminusB = (activeLine?.termini?.[0] || theme.oppositeDest || 'REBOLEIRA').toUpperCase();
    const waitDigits = `00:0${Math.max(1, Math.min(9, Math.ceil(waitRem)))}`;
    const primaryStatusText =
      tState === 'arriving'
        ? (Math.floor(animTime * 4) % 2 === 0 ? 'A CHEGAR' : 'CUIDADO')
        : tState === 'boarding'
          ? 'EMBARQUE'
          : tState === 'departing'
            ? '00:06'
            : waitDigits;
    const primaryStatusCol =
      tState === 'boarding' ? '#4ade80' : tState === 'arriving' ? '#fde047' : '#fb923c';
    for (const [bx, destLabel, statusTxt, statusCol] of [
      [300, ledTerminusA, primaryStatusText, primaryStatusCol],
      [460, ledTerminusB, '3 MIN', '#fb923c']
    ]) {
      this.drawLine3D(ctx, cam, [bx - 22, 296, ceilZ], [bx - 22, 296, 56], '#475569', 1.8);
      this.drawLine3D(ctx, cam, [bx + 22, 296, ceilZ], [bx + 22, 296, 56], '#475569', 1.8);
      const bPt = this.projectWorldPt(cam, bx, 296, 53);
      if (bPt && bPt.cz > 25) {
        ctx.save();
        const bw = clamp((86 * this.focal) / bPt.cz, 126, 206);
        const bh = clamp((18 * this.focal) / bPt.cz, 22, 32);
        drawRoundedRect(ctx, bPt.x - bw * 0.5, bPt.y - bh * 0.5, bw, bh, 4);
        ctx.fillStyle = '#090d16';
        ctx.fill();
        ctx.strokeStyle = primaryLineColor;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = statusCol;
        ctx.font = '700 10px "Consolas", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`DEST: ${destLabel}  ${statusTxt}`, bPt.x, bPt.y + 3.5, bw - 10);
        ctx.restore();
      }
    }

    // Hover ring on platform
    if (this.hoverWorld) {
      const pts = [];
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        pts.push([this.hoverWorld.x + Math.cos(a) * 12, this.hoverWorld.y + Math.sin(a) * 12, 0.5]);
      }
      this.drawPoly3D(ctx, cam, pts, 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0.85)', 2);
    }

    // Connected LAN peers on the same underground platform in 3D
    const peersHere = (state.remotePlayers || []).filter(
      (rp) => rp.mode === 'metro' && rp.metroStationId === m.stationId && rp.metroPhase === 'platform'
    );
    for (const rp of peersHere) {
      this.drawPersonSprite3D(ctx, cam, {
        x: rp.x,
        y: rp.y,
        outfitId: rp.outfitId,
        walkPhase: rp.walkPhase || 0,
        isMoving: Boolean(rp.isMoving),
        label: rp.name,
        emoteText: rp.emoteText || ''
      });
    }

    const platformPois = [
      { x: 380, y: 168, color: '#34d399' },
      { x: 380, y: 274, color: primaryLineColor }
    ];
    if (otherLine) {
      platformPois.push({ x: 658, y: 206, color: otherLine.color });
    }

    // Subtle underground atmospheric edge vignette
    if (typeof ctx.createRadialGradient === 'function') {
      const vw = this.viewWidth;
      const vh = this.viewHeight;
      const vig = ctx.createRadialGradient(vw * 0.5, vh * 0.48, Math.min(vw, vh) * 0.30, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.72);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, isOlaias ? 'rgba(20, 10, 6, 0.28)' : 'rgba(8, 12, 24, 0.24)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, vw, vh);
    }

    const activeLineDisplay = activeLine?.name || station.lines[0] || 'Metropolitano de Lisboa';
    this.drawSceneHud(
      ctx,
      cam,
      `3D METRO  -  ${station.name.replace('Metro ', '')} (${activeLineDisplay})`,
      state.metroDoorChime
        ? `${(state.metroDoorChime.triggeredBy || activeLineDisplay).toUpperCase()} CHIME: "${state.metroDoorChime.text}"`
        : otherLine
          ? `Platform: ${activeLineDisplay}  |  East Arch: Transfer to ${otherLine.name} [E]  |  ${m.ticketPaid ? 'Ticket Paid' : '1.80 EUR'}`
          : `${activeLineDisplay} Only  |  Click Train to Board Direct or Escalator to Exit`,
      {
        floorRect: { x: 50, y: 140, w: 660, h: 146 },
        floorColor: 'rgba(148, 163, 184, 0.3)',
        px: state.player.x,
        py: state.player.y,
        peers: peersHere,
        pois: platformPois
      }
    );
  }

  // =========================================================================
  // 2B. AUTHENTIC 3D METROPOLITANO DE LISBOA ML95 / ML97 / ML99 / ML20 TRAIN
  // =========================================================================
  drawMetroTrain3D(ctx, cam, state, station, activeLine, primaryLineColor, animTime = 0) {
    const m = state.metro;
    const tx = Number.isFinite(m.trainX) ? m.trainX : -520;
    const tDir = m.direction < 0 ? -1 : 1;
    const openFrac = clamp(Number.isFinite(m.doorOpenRatio) ? m.doorOpenRatio : 0, 0, 1);
    const tState = m.trainState || 'waiting';
    const minX = 52;
    const maxX = 708;
    // Skip drawing entirely when train is still deep inside dark tunnel
    if (tx + 228 <= minX + 1 || tx - 228 >= maxX - 1) return;

    const clampX = (x) => clamp(x, minX, maxX);
    const yFront = 300;
    const yBack = 374;
    const zBot = -10;
    const zTop = 48;

    const drawClampedBox = (bx0, bx1, by0, by1, bz0, bz1, colors, hitMeta = null) => {
      if (bx1 <= minX + 0.5 || bx0 >= maxX - 0.5) return;
      const cx0 = clampX(bx0);
      const cx1 = clampX(bx1);
      if (cx1 - cx0 < 0.8) return;
      this.drawBox3D(ctx, cam, cx0, by0, cx1, by1, bz0, bz1, colors, hitMeta);
    };
    const drawFrontQuad = (fx0, fx1, fz0, fz1, fill, stroke = null, lw = 1, yOff = 0) => {
      if (fx1 <= minX + 0.5 || fx0 >= maxX - 0.5) return;
      const cx0 = clampX(fx0);
      const cx1 = clampX(fx1);
      if (cx1 - cx0 < 0.6) return;
      const fy = yFront + yOff;
      this.drawPoly3D(ctx, cam, [[cx1, fy, fz0], [cx0, fy, fz0], [cx0, fy, fz1], [cx1, fy, fz1]], fill, stroke, lw);
    };

    const carW = 144;
    const gapW = 12;
    const hitMeta = { kind: 'metro-board' };
    const destText = (activeLine?.termini?.[tDir < 0 ? 0 : 1] || 'LISBOA').toUpperCase().slice(0, 14);

    // Draw articulated cars & pleated gangways strictly back-to-front relative to cam.camX
    // so nearer car end walls never overwrite the doors/windows of closer cars!
    const segments = [
      { kind: 'car', ci: 0, cc: tx - (carW + gapW) },
      { kind: 'gangway', gx: tx - carW * 0.5 - gapW, cc: tx - carW * 0.5 - gapW * 0.5 },
      { kind: 'car', ci: 1, cc: tx },
      { kind: 'gangway', gx: tx + carW * 0.5, cc: tx + carW * 0.5 + gapW * 0.5 },
      { kind: 'car', ci: 2, cc: tx + (carW + gapW) }
    ].sort((a, b) => Math.abs(b.cc - cam.camX) - Math.abs(a.cc - cam.camX));

    const drawCabNose = (isRightEnd) => {
      const endX = isRightEnd ? tx + 228 : tx - 228;
      if (endX < minX + 1.5 || endX > maxX - 1.5) return;
      const facingCam = (!isRightEnd && cam.camX < endX) || (isRightEnd && cam.camX > endX);
      if (!facingCam) return;
      const isLead = (tDir > 0 && isRightEnd) || (tDir < 0 && !isRightEnd);
      const nxSign = isRightEnd ? 1 : -1;
      const noseX = endX + nxSign * 0.4;
      // Vibrant red sculpted lower apron & dark anthracite wraparound windshield mask
      this.drawPoly3D(ctx, cam, [[noseX, yFront, zBot], [noseX, yBack, zBot], [noseX, yBack, 18], [noseX, yFront, 18]], '#c81e32', '#7f1d1d', 1.1);
      this.drawPoly3D(ctx, cam, [[noseX, yFront + 3, 18], [noseX, yBack - 3, 18], [noseX, yBack - 4, zTop - 2], [noseX, yFront + 4, zTop - 2]], '#0f172a', '#334155', 1.1);
      this.drawPoly3D(ctx, cam, [[noseX, yFront, zTop - 2], [noseX, yBack, zTop - 2], [noseX, yBack, zTop], [noseX, yFront, zTop]], '#cbd5e1');

      // White-bordered red diamond "M" emblem on cab apron
      const midY = (yFront + yBack) * 0.5;
      const mPt = this.projectWorldPt(cam, noseX, midY, 10);
      if (mPt && mPt.cz > 20) {
        const dr = clamp((4.8 * this.focal) / mPt.cz, 3, 9);
        ctx.save();
        ctx.fillStyle = '#c81e32';
        ctx.beginPath();
        ctx.moveTo(mPt.x, mPt.y - dr);
        ctx.lineTo(mPt.x + dr, mPt.y);
        ctx.lineTo(mPt.x, mPt.y + dr);
        ctx.lineTo(mPt.x - dr, mPt.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }
      // Twin warm-white LED headlights (leading) or red LED taillights (trailing)
      for (const ly of [yFront + 12, yBack - 12]) {
        const lPt = this.projectWorldPt(cam, noseX, ly, 8);
        if (lPt && lPt.cz > 20) {
          const lr = clamp((3.8 * this.focal) / lPt.cz, 2, 7.5);
          if (isLead && (tState === 'arriving' || tState === 'departing')) {
            ctx.fillStyle = 'rgba(254, 240, 138, 0.34)';
            ctx.beginPath();
            ctx.arc(lPt.x, lPt.y, lr * 2.4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = isLead ? '#fef08a' : '#ef4444';
          ctx.beginPath();
          ctx.arc(lPt.x, lPt.y, lr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Glowing amber LED front headsign above windshield
      if (isLead) {
        const hPt = this.projectWorldPt(cam, noseX, midY, zTop - 6.5);
        if (hPt && hPt.cz > 24 && hPt.cz < 480) {
          ctx.save();
          const fs = Math.max(6, Math.round(clamp((6.5 * this.focal) / hPt.cz, 6, 10)));
          ctx.fillStyle = '#090d16';
          ctx.fillRect(hPt.x - fs * 2.8, hPt.y - fs * 0.7, fs * 5.6, fs * 1.35);
          ctx.fillStyle = '#f59e0b';
          ctx.font = `800 ${fs}px "Consolas", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(destText.slice(0, 9), hPt.x, hPt.y + fs * 0.32);
          ctx.restore();
        }
      }
    };

    for (const seg of segments) {
      if (seg.kind === 'gangway') {
        const gx = seg.gx;
        drawClampedBox(gx, gx + gapW, yFront + 6, yBack - 6, zBot + 3, zTop - 3, {
          front: '#111827',
          back: '#0f172a',
          side: '#1e293b',
          top: '#1f2937',
          stroke: '#09090b',
          lineWidth: 1.0
        });
        for (let px = gx + 3; px < gx + gapW - 1; px += 3.5) {
          if (px > minX + 1 && px < maxX - 1) {
            this.drawLine3D(ctx, cam, [px, yFront + 5.6, zBot + 4], [px, yFront + 5.6, zTop - 4], '#374151', 1.1);
          }
        }
        continue;
      }

      // Articulated brushed stainless-steel carriage (NO pantograph — authentic third-rail Lisbon Metro!)
      const ci = seg.ci;
      const cc = seg.cc;
      const x0 = cc - carW * 0.5;
      const x1 = cc + carW * 0.5;
      if (x1 <= minX + 0.5 || x0 >= maxX - 0.5) continue;

      // Dark underframe bogies & steel wheels sitting cleanly on rails
      for (const bogOff of [-44, 44]) {
        drawClampedBox(cc + bogOff - 16, cc + bogOff + 16, yFront + 8, yBack - 8, -15, zBot, {
          front: '#111827',
          side: '#0f172a',
          top: '#1f2937'
        });
      }

      // Main brushed silver stainless-steel body shell
      drawClampedBox(x0, x1, yFront, yBack, zBot, zTop, {
        front: '#cbd5e1',
        back: '#e2e8f0',
        side: '#94a3b8',
        top: '#64748b',
        stroke: '#334155',
        lineWidth: 1.2
      }, hitMeta);

      // Brushed stainless horizontal metallic sheen band + sleek roof bevel
      drawFrontQuad(x0, x1, zTop - 6, zTop, '#e2e8f0', null, 1, -0.2);
      drawFrontQuad(x0, x1, 14, 17, '#f1f5f9', null, 1, -0.2);
      // Signature Metropolitano de Lisboa royal-blue corporate stripe + thin active-line sill accent
      drawFrontQuad(x0, x1, 2, 11, '#1d4ed8', null, 1, -0.25);
      drawFrontQuad(x0, x1, zBot + 3, 2, primaryLineColor, null, 1, -0.25);
      drawFrontQuad(x0, x1, zBot, zBot + 3, '#334155', null, 1, -0.25);

      // Smoked panoramic passenger windows between the red doors
      for (const wxOff of [-25, 25]) {
        const wx0 = cc + wxOff - 10;
        const wx1 = cc + wxOff + 10;
        drawFrontQuad(wx0, wx1, 20, 40, '#0f172a', '#475569', 0.9, -0.35);
        // Subtle cabin reflection sheen
        drawFrontQuad(wx0 + 2, wx0 + 8, 24, 38, 'rgba(226, 232, 240, 0.22)', null, 1, -0.45);
      }

      // 3 wide bright Metropolitano de Lisboa RED sliding double doors per car (ML99 / Stadler ML20!)
      for (const dOff of [-48, 0, 48]) {
        const dMid = cc + dOff;
        const dHalf = 12;
        const dx0 = dMid - dHalf;
        const dx1 = dMid + dHalf;
        if (dx1 <= minX + 1 || dx0 >= maxX - 1) continue;

        // Warm brightly-lit interior vestibule revealed when red doors slide apart
        const vestibuleCol = state.metroDoorChime ? '#fed7aa' : '#fef9c3';
        drawFrontQuad(dx0, dx1, 0, 41, openFrac > 0.04 ? vestibuleCol : '#1e293b', '#0f172a', 0.9, -0.3);
        if (openFrac > 0.12) {
          // Yellow vertical stainless-steel passenger grab pole & blue/red interior bench hint
          if (dMid > minX + 1 && dMid < maxX - 1) {
            this.drawLine3D(ctx, cam, [dMid, yFront - 0.32, 2], [dMid, yFront - 0.32, 39], '#eab308', 2.4);
          }
          drawFrontQuad(dx0 + 2, dx0 + 7, 4, 15, '#1d4ed8', null, 1, -0.22);
          drawFrontQuad(dx1 - 7, dx1 - 2, 4, 15, '#1d4ed8', null, 1, -0.22);
        }

        // Left & right bright RED sliding door leaves with narrow dark door windows
        const slide = openFrac * 9.5;
        const l0 = dx0 - slide;
        const l1 = dMid - slide;
        const r0 = dMid + slide;
        const r1 = dx1 + slide;
        drawFrontQuad(l0, l1, 0, 41, '#c81e32', '#7f1d1d', 1.0, -0.5);
        drawFrontQuad(l0 + 3, l1 - 2.5, 20, 38, '#0f172a', '#450a0a', 0.7, -0.58);
        drawFrontQuad(r0, r1, 0, 41, '#c81e32', '#7f1d1d', 1.0, -0.5);
        drawFrontQuad(r0 + 2.5, r1 - 3, 20, 38, '#0f172a', '#450a0a', 0.7, -0.58);
      }

      if (ci === 0) drawCabNose(false);
      if (ci === 2) drawCabNose(true);
    }
    void animTime;
  }

  // =========================================================================
  // 3. FULL 3D FERRY PIER, TAGUS BOW-DECK CROSSING & EXPLORABLE SOUTH-BANK TOWNS
  // =========================================================================
}

export const metro3dMethods = {};
for (const key of Object.getOwnPropertyNames(_Mixin.prototype)) {
  if (key !== 'constructor') {
    metro3dMethods[key] = _Mixin.prototype[key];
  }
}
