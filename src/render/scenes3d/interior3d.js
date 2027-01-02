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
import {
  drawRealisticDrinkForeground,
  drawRealisticFoodForeground,
  drawRealisticTabletopMeal3D
} from './foodAndDrinkArt.js';
import {
  SUPERMARKET_BRANDS,
  getSupermarketImage,
  drawImageContain,
  drawImageCover
} from '../supermarketMedia.js';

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
  renderInterior3D(ctx, state, nearbyInteraction, animTime = 0) {
    this.lastHitTargets = [];
    const venue = findEnterableVenueById(state.currentVenueId);
    if (!venue) return;

    const theme = venue.interiorTheme || {
      floorPrimary: '#efe6d5',
      floorSecondary: '#e2d6be',
      wall: '#f7f1e3',
      trim: '#1b4d89',
      counter: '#6b4628',
      layout: 'shop'
    };
    const layout = theme.layout || 'shop';
    const isCathedral = layout === 'cathedral';
    const isBar = layout === 'bar';
    const isAquarium = layout === 'aquarium';
    const isMall = layout === 'mall';
    const isUniversity = layout === 'university';
    const isTheatre = layout === 'theatre';
    const isArena = layout === 'arena';
    const isMarket = layout === 'market';
    const isLibrary = layout === 'library';
    const isGarden = layout === 'garden';
    const isZoo = layout === 'zoo';
    const isScience = layout === 'science';
    const isStation = layout === 'station';
    const isPalace = layout === 'palace';
    const isMuseum = layout === 'museum';
    const phase = getDayPhase(state.minutesOfDay);
    const isEvening = phase.id === 'evening';
    const isGolden = phase.id === 'golden';
    const isCozy = layout === 'cafe' || layout === 'restaurant' || layout === 'bakery' || layout === 'bar' || layout === 'bookshop';
    const isBrasileira = venue.id === 'cafe-a-brasileira' || venue.archStyle === 'brasileira';
    const isOrienteGrill = Boolean(theme.orienteGrill || venue.id === 'oriente-marina-restaurante');
    const isHardRock = Boolean(theme.hardRockCondes || venue.id === 'site-hard-rock-restauradores');
    const isCasteloMuseum = Boolean(theme.casteloMuseum || venue.id === 'site-castelo-sao-jorge');
    const isMarinha = Boolean(theme.marinhaMuseum || venue.id === 'site-museu-de-marinha');
    const isJeronimos = Boolean(theme.jeronimosCloister || venue.id === 'site-mosteiro-jeronimos');
    const isCampoPequeno = venue.id === 'campo-pequeno-dome';
    const isSupermarket = layout === 'supermarket';
    const smBrand = isSupermarket ? (SUPERMARKET_BRANDS[theme.supermarketBrand] || SUPERMARKET_BRANDS['pingo-doce']) : null;
    const cam = this.buildCamera(state);

    const xMin = 56;
    const xMax = 704;
    const yMin = 84;
    const yMax = 446;
    const ceilZ = isCathedral || isMall || isArena || isStation || isMarinha || isJeronimos ? 188 : isHardRock ? 166 : isAquarium || isTheatre || isLibrary || isGarden ? 156 : 134;

    // 1. Base ceiling & atmospheric backdrop tailored to each interior experience
    ctx.fillStyle =
      theme.backdrop ||
      (isCathedral ? '#3b3732' : isBar ? '#170d20' : shadeColor(theme.wall, 0.72));
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    // 2. Ceiling plane + skylights, trusses, acoustic strips, or wooden Lisbon ceiling beams
    this.drawPoly3D(
      ctx,
      cam,
      [[xMin, yMin, ceilZ], [xMax, yMin, ceilZ], [xMax, yMax, ceilZ], [xMin, yMax, ceilZ]],
      theme.ceiling || (isCathedral ? '#665f56' : shadeColor(theme.wall, 0.84))
    );
    if (theme.skylight) {
      // Bright glass skylight panels & white steel atrium rafters (Shopping Mall & Botanical Conservatory)
      const skyFill = isGarden ? '#bbf7d0' : '#bae6fd';
      const trussCol = isGarden ? '#166534' : '#64748b';
      for (let by = yMin + 34; by < yMax - 24; by += 58) {
        this.drawPoly3D(
          ctx,
          cam,
          [[xMin + 90, by, ceilZ - 1], [xMax - 90, by, ceilZ - 1], [xMax - 90, by + 38, ceilZ - 1], [xMin + 90, by + 38, ceilZ - 1]],
          skyFill,
          trussCol,
          1.4
        );
      }
    } else if (!theme.noBeams) {
      for (let by = yMin + 48; by < yMax - 20; by += 68) {
        this.drawPoly3D(
          ctx,
          cam,
          [[xMin, by - 5, ceilZ - 6], [xMax, by - 5, ceilZ - 6], [xMax, by + 5, ceilZ - 6], [xMin, by + 5, ceilZ - 6]],
          isCathedral ? '#8c8376' : '#5e3c23'
        );
      }
    } else if (isJeronimos) {
      // Ribbed Manueline star-vault stone ceiling (Mosteiro dos Jeronimos, DSCF1083.JPG)
      for (const [vx, vy] of [[220, 210], [380, 210], [540, 210], [220, 340], [380, 340], [540, 340]]) {
        for (let i = 0; i < 8; i += 1) {
          const ang = (i / 8) * Math.PI * 2;
          this.drawLine3D(ctx, cam, [vx, vy, ceilZ - 2], [vx + Math.cos(ang) * 92, vy + Math.sin(ang) * 74, ceilZ - 14], '#a89a82', 2.4);
        }
        const boss = this.projectWorldPt(cam, vx, vy, ceilZ - 3);
        if (boss && boss.cz > 16) {
          ctx.fillStyle = '#ca8a04';
          ctx.beginPath();
          ctx.arc(boss.x, boss.y, clamp((4.5 * this.focal) / boss.cz, 2, 7), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (isSupermarket) {
      // Bright overhead linear LED light bars typical of Portuguese supermarkets
      for (let by = yMin + 42; by < yMax - 20; by += 72) {
        this.drawPoly3D(ctx, cam, [[xMin + 86, by - 5, ceilZ - 2], [xMax - 86, by - 5, ceilZ - 2], [xMax - 86, by + 5, ceilZ - 2], [xMin + 86, by + 5, ceilZ - 2]], '#ffffff', smBrand?.primary || '#94a3b8', 0.9);
      }
    } else if (isMarinha) {
      // Industrial maritime museum roof trusses + suspended 1922 Santa Cruz Fairey IIID seaplane!
      for (let by = yMin + 46; by < yMax - 20; by += 64) {
        this.drawLine3D(ctx, cam, [xMin, by, ceilZ - 5], [xMax, by, ceilZ - 5], '#475569', 3.4);
      }
      // Suspension wires down to historic Santa Cruz seaplane hovering mid-hall
      const spX = 380;
      const spY = 250;
      const spZ = ceilZ - 42;
      for (const wx of [spX - 48, spX + 48]) {
        this.drawLine3D(ctx, cam, [wx, spY, ceilZ - 4], [wx, spY, spZ + 6], '#94a3b8', 1.2);
      }
      // Biplane upper & lower pale-cream linen wings
      this.drawPoly3D(ctx, cam, [[spX - 88, spY - 12, spZ + 12], [spX + 88, spY - 12, spZ + 12], [spX + 88, spY + 12, spZ + 12], [spX - 88, spY + 12, spZ + 12]], '#f5f0e1', '#475569', 1.2);
      this.drawPoly3D(ctx, cam, [[spX - 82, spY - 10, spZ - 2], [spX + 82, spY - 10, spZ - 2], [spX + 82, spY + 10, spZ - 2], [spX - 82, spY + 10, spZ - 2]], '#e7dfd0', '#475569', 1.2);
      // Crimson-and-navy fuselage + twin wooden pontoons
      this.drawBox3D(ctx, cam, spX - 10, spY - 38, spX + 10, spY + 34, spZ - 4, spZ + 10, { front: '#1e3a8a', side: '#dc2626', top: '#f8fafc', stroke: '#0f172a', lineWidth: 1.1 });
      this.drawBox3D(ctx, cam, spX - 24, spY - 22, spX - 14, spY + 26, spZ - 16, spZ - 10, { front: '#78350f', side: '#92400e', top: '#b45309' });
      this.drawBox3D(ctx, cam, spX + 14, spY - 22, spX + 24, spY + 26, spZ - 16, spZ - 10, { front: '#78350f', side: '#92400e', top: '#b45309' });
    } else if (isCasteloMuseum) {
      // Vaulted raw-brick barrel-arch ceiling courses with warm springline cove uplighting (DSCF1038, DSCF1045)
      const brickCols = ['#b59a84', '#8f7560', '#755e4c'];
      const ribs = 10;
      for (let i = 0; i < ribs; i += 1) {
        const y0 = yMin + ((yMax - yMin) * i) / ribs;
        const y1 = yMin + ((yMax - yMin) * (i + 1)) / ribs;
        this.drawPoly3D(ctx, cam, [[xMin, y0, ceilZ - 26], [xMin + 95, y0, ceilZ - 8], [xMin + 95, y1, ceilZ - 8], [xMin, y1, ceilZ - 26]], brickCols[i % 3], '#5c4b3e', 0.6);
        this.drawPoly3D(ctx, cam, [[xMin + 95, y0, ceilZ - 8], [xMax - 95, y0, ceilZ - 8], [xMax - 95, y1, ceilZ - 8], [xMin + 95, y1, ceilZ - 8]], brickCols[(i + 1) % 3], '#5c4b3e', 0.6);
        this.drawPoly3D(ctx, cam, [[xMax - 95, y0, ceilZ - 8], [xMax, y0, ceilZ - 26], [xMax, y1, ceilZ - 26], [xMax - 95, y1, ceilZ - 8]], brickCols[(i + 2) % 3], '#5c4b3e', 0.6);
      }
      // Hidden warm cove uplight strips along barrel springlines
      for (const sx of [xMin + 14, xMax - 14]) {
        this.drawLine3D(ctx, cam, [sx, yMin + 18, ceilZ - 29], [sx, yMax - 18, ceilZ - 29], 'rgba(255, 244, 200, 0.72)', 3.2);
      }
    } else if (isHardRock) {
      // Iconic upside-down vintage dark Cadillac convertible suspended overhead (IMG00254)
      const cadX0 = 310;
      const cadX1 = 450;
      const cadY0 = 212;
      const cadY1 = 274;
      const cadZ = ceilZ - 22;
      // Steel ceiling suspension cables
      for (const [cxC, cyC] of [[cadX0 + 18, cadY0 + 10], [cadX1 - 18, cadY0 + 10], [cadX0 + 18, cadY1 - 10], [cadX1 - 18, cadY1 - 10]]) {
        this.drawLine3D(ctx, cam, [cxC, cyC, ceilZ], [cxC, cyC, cadZ + 12], '#64748b', 1.4);
      }
      // Glossy dark burgundy-charcoal Cadillac body & underside chassis
      this.drawBox3D(ctx, cam, cadX0, cadY0, cadX1, cadY1, cadZ, cadZ + 12, {
        front: '#2b1818',
        side: '#1c1010',
        top: '#0f0b0b',
        stroke: '#94a3b8',
        lineWidth: 1.2
      });
      // Chrome tailfins & twin bumpers
      this.drawBox3D(ctx, cam, cadX0 - 6, cadY0 + 4, cadX0 + 2, cadY1 - 4, cadZ - 2, cadZ + 10, { front: '#cbd5e1', side: '#94a3b8', top: '#e2e8f0' });
      this.drawBox3D(ctx, cam, cadX1 - 2, cadY0 + 4, cadX1 + 6, cadY1 - 4, cadZ - 2, cadZ + 10, { front: '#cbd5e1', side: '#94a3b8', top: '#e2e8f0' });
      // Inverted windshield arch & twin bench seats facing downward
      this.drawPoly3D(ctx, cam, [[cadX0 + 46, cadY0 + 8, cadZ - 1], [cadX0 + 54, cadY0 + 8, cadZ - 11], [cadX0 + 54, cadY1 - 8, cadZ - 11], [cadX0 + 46, cadY1 - 8, cadZ - 1]], 'rgba(186, 230, 253, 0.55)', '#e2e8f0', 1.2);
      for (const sx of [cadX0 + 62, cadX0 + 92]) {
        this.drawBox3D(ctx, cam, sx, cadY0 + 12, sx + 18, cadY1 - 12, cadZ - 6, cadZ, { front: '#4a1d1d', side: '#3b1515', top: '#280f0f' });
      }
      // Twin warm glowing Cadillac headlights
      for (const hy of [cadY0 + 14, cadY1 - 14]) {
        const hp = this.projectWorldPt(cam, cadX0 - 6, hy, cadZ + 4);
        if (hp && hp.cz > 18) {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(hp.x, hp.y, clamp((3.5 * this.focal) / hp.cz, 1.5, 6), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Sweeping curved icy-blue neon mezzanine ribbon ("LOVE ALL - SERVE ALL - TAKE TIME TO BE KIND")
      const neonPts = [];
      for (let i = 0; i <= 14; i += 1) {
        const t = i / 14;
        const nx = 180 + t * 400;
        const ny = 186 + Math.sin(t * Math.PI) * 108;
        neonPts.push([nx, ny, ceilZ - 30]);
      }
      for (let i = 0; i < neonPts.length - 1; i += 1) {
        this.drawLine3D(ctx, cam, neonPts[i], neonPts[i + 1], '#38bdf8', 4.6);
        this.drawLine3D(ctx, cam, neonPts[i], neonPts[i + 1], '#e0f2fe', 1.8);
      }
    } else if (isArena) {
      // Concert arena steel lighting trusses
      for (let by = yMin + 52; by < yMax - 30; by += 76) {
        this.drawLine3D(ctx, cam, [xMin + 20, by, ceilZ - 8], [xMax - 20, by, ceilZ - 8], '#475569', 3);
      }
    }

    // 3. Perspective-projected tiled / parquet / marine / terrazzo room floor with material seams & sunlit shafts
    const tileS = 44;
    const isWoodFloor = layout === 'cafe' || layout === 'bookshop' || isUniversity;
    const isCeramicFloor = layout === 'restaurant' || layout === 'bakery' || layout === 'azulejo' || layout === 'shop';
    for (let ty = yMin; ty < yMax; ty += tileS) {
      for (let tx = xMin; tx < xMax; tx += tileS) {
        const tx2 = Math.min(xMax, tx + tileS);
        const ty2 = Math.min(yMax, ty + tileS);
        const odd = (Math.floor((tx - xMin) / tileS) + Math.floor((ty - yMin) / tileS)) % 2 === 1;
        let cellColor = isBrasileira
          ? (odd ? '#5b3922' : '#6f462b')
          : odd ? theme.floorSecondary : theme.floorPrimary;
        if (isAquarium) {
          const caustic = Math.sin(animTime * 2.2 + tx * 0.03 + ty * 0.025);
          if (caustic > 0.55) cellColor = '#134e7a';
        }
        this.drawPoly3D(
          ctx,
          cam,
          [[tx, ty, 0], [tx2, ty, 0], [tx2, ty2, 0], [tx, ty2, 0]],
          cellColor,
          isAquarium ? 'rgba(56, 189, 248, 0.14)' : isWoodFloor ? 'rgba(38, 22, 10, 0.22)' : 'rgba(60, 50, 40, 0.14)',
          0.7
        );
        if (isWoodFloor) {
          const midY = (ty + ty2) * 0.5;
          this.drawLine3D(ctx, cam, [tx, midY, 0.15], [tx2, midY, 0.15], 'rgba(38, 22, 10, 0.24)', 0.7);
        } else if (isCeramicFloor && odd) {
          this.drawLine3D(ctx, cam, [tx + 4, ty + 4, 0.15], [tx2 - 12, ty + 4, 0.15], 'rgba(255, 255, 255, 0.20)', 0.75);
        }
      }
    }

    // Soft central lamp floor sheen pool for warm cozy cafes, bakeries & tascas
    if (isCozy && typeof ctx.createRadialGradient === 'function') {
      const floorPoolPt = this.projectWorldPt(cam, 380, 242, 0.4);
      if (floorPoolPt && floorPoolPt.cz > 16) {
        const pr = clamp((130 * this.focal) / floorPoolPt.cz, 38, 260);
        ctx.save();
        ctx.translate(floorPoolPt.x, floorPoolPt.y);
        ctx.scale(1, 0.42);
        const fGrad = ctx.createRadialGradient(0, 0, pr * 0.08, 0, 0, pr);
        fGrad.addColorStop(0, isBar ? 'rgba(236, 72, 153, 0.18)' : 'rgba(255, 224, 150, 0.20)');
        fGrad.addColorStop(1, 'rgba(255, 224, 150, 0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(0, 0, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Campo Pequeno sweeping black-basalt ribbon bands framing cream calcada gallery floor (DSCF0252.JPG)
    if (isCampoPequeno) {
      for (const rx of [165, 585]) {
        this.drawPoly3D(ctx, cam, [[rx - 14, yMin + 8, 0.5], [rx + 14, yMin + 8, 0.5], [rx + 28, yMax - 8, 0.5], [rx, yMax - 8, 0.5]], '#27272a');
      }
    }

    // Daytime / golden-hour angled sunlit trapezoid patches cast through street-facing windows onto floor
    if (!isEvening && !isBar && !isAquarium && !isTheatre && !isArena) {
      const sunCol = isGolden ? 'rgba(253, 210, 128, 0.18)' : 'rgba(255, 248, 220, 0.14)';
      for (const sx of [165, 515]) {
        this.drawPoly3D(ctx, cam, [[sx, yMax - 12, 0.45], [sx + 88, yMax - 12, 0.45], [sx + 56, yMax - 128, 0.45], [sx - 28, yMax - 128, 0.45]], sunCol);
      }
    }

    // 4. Four 3D Interior Walls with ambient-occlusion gradients, corner shadows & authentic Portuguese Azulejo wainscot
    const drawWindowView3D = (wPts, hasVenetianBlinds = false) => {
      const winSky = isEvening ? '#172544' : isGolden ? '#f59e56' : '#6cb4ee';
      const winLower = isEvening ? '#273554' : isGolden ? '#fde68a' : '#e5dfd2';
      this.drawPoly3D(ctx, cam, wPts, winSky, '#2f1e14', 2.0);
      const b0 = wPts[0];
      const b1 = wPts[1];
      const t1 = wPts[2];
      const t0 = wPts[3];
      const midA = [b0[0] + (t0[0] - b0[0]) * 0.42, b0[1] + (t0[1] - b0[1]) * 0.42, b0[2] + (t0[2] - b0[2]) * 0.42];
      const midB = [b1[0] + (t1[0] - b1[0]) * 0.42, b1[1] + (t1[1] - b1[1]) * 0.42, b1[2] + (t1[2] - b1[2]) * 0.42];
      // Opposite Pombaline facade silhouette visible outside the window
      this.drawPoly3D(ctx, cam, [b0, b1, midB, midA], winLower);
      if (isEvening && typeof ctx.createRadialGradient === 'function') {
        const bokehPt = this.projectWorldPt(cam, (b0[0] + b1[0]) * 0.5, (b0[1] + b1[1]) * 0.5, (b0[2] + t0[2]) * 0.44);
        if (bokehPt && bokehPt.cz > 16) {
          const br = clamp((9 * this.focal) / bokehPt.cz, 4, 18);
          const bg = ctx.createRadialGradient(bokehPt.x, bokehPt.y, 1, bokehPt.x, bokehPt.y, br);
          bg.addColorStop(0, 'rgba(255, 224, 130, 0.78)');
          bg.addColorStop(1, 'rgba(255, 190, 90, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(bokehPt.x, bokehPt.y, br, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (hasVenetianBlinds) {
        for (let s = 1; s < 8; s += 1) {
          const frac = s / 8;
          const lA = [b0[0] + (t0[0] - b0[0]) * frac, b0[1] + (t0[1] - b0[1]) * frac, b0[2] + (t0[2] - b0[2]) * frac];
          const lB = [b1[0] + (t1[0] - b1[0]) * frac, b1[1] + (t1[1] - b1[1]) * frac, b1[2] + (t1[2] - b1[2]) * frac];
          this.drawLine3D(ctx, cam, lA, lB, '#334155', 1.4);
        }
      } else {
        const mBot = [(b0[0] + b1[0]) * 0.5, (b0[1] + b1[1]) * 0.5, (b0[2] + b1[2]) * 0.5];
        const mTop = [(t0[0] + t1[0]) * 0.5, (t0[1] + t1[1]) * 0.5, (t0[2] + t1[2]) * 0.5];
        this.drawLine3D(ctx, cam, mBot, mTop, 'rgba(255, 250, 238, 0.65)', 1.2);
      }
    };

    const drawInteriorWall = (a, b, shade, wallKind) => {
      const lerpW = (u, z) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z];
      const baseWallHex = isBrasileira ? '#3c2214' : theme.wall;
      const wallQuad = [lerpW(0, 0), lerpW(1, 0), lerpW(1, ceilZ), lerpW(0, ceilZ)];
      const screenWall = this.projectPolygon(cam, wallQuad);
      if (screenWall) {
        let minY = screenWall[0].y;
        let maxY = screenWall[0].y;
        for (let i = 1; i < screenWall.length; i += 1) {
          if (screenWall[i].y < minY) minY = screenWall[i].y;
          if (screenWall[i].y > maxY) maxY = screenWall[i].y;
        }
        ctx.beginPath();
        ctx.moveTo(screenWall[0].x, screenWall[0].y);
        for (let i = 1; i < screenWall.length; i += 1) {
          ctx.lineTo(screenWall[i].x, screenWall[i].y);
        }
        ctx.closePath();
        if (typeof ctx.createLinearGradient === 'function' && maxY - minY > 4) {
          const wGrad = ctx.createLinearGradient(0, minY, 0, maxY);
          wGrad.addColorStop(0, shadeColor(baseWallHex, shade * 0.78));
          wGrad.addColorStop(0.28, shadeColor(baseWallHex, shade * 1.04));
          wGrad.addColorStop(0.76, shadeColor(baseWallHex, shade * 0.96));
          wGrad.addColorStop(1, shadeColor(baseWallHex, shade * 0.72));
          ctx.fillStyle = wGrad;
        } else {
          ctx.fillStyle = shadeColor(baseWallHex, shade);
        }
        ctx.fill();
        ctx.strokeStyle = isBrasileira ? '#d4af37' : shadeColor(theme.trim, 0.7);
        ctx.lineWidth = isBrasileira ? 1.6 : 1.4;
        ctx.stroke();
      }
      // Subtle vertical corner ambient occlusion shadow bands
      this.drawPoly3D(ctx, cam, [lerpW(0, 0), lerpW(0.035, 0), lerpW(0.035, ceilZ), lerpW(0, ceilZ)], 'rgba(10, 8, 6, 0.16)');
      this.drawPoly3D(ctx, cam, [lerpW(0.965, 0), lerpW(1, 0), lerpW(1, ceilZ), lerpW(0.965, ceilZ)], 'rgba(10, 8, 6, 0.16)');
      // Lower wainscot dado band (cobalt/teal azulejo tiles, IST mahogany panels, Oriente walnut dado, or dark Cafe Art Deco paneling)
      const wainscotH = isCathedral ? 48 : 38;
      this.drawPoly3D(
        ctx,
        cam,
        [lerpW(0, 0), lerpW(1, 0), lerpW(1, wainscotH), lerpW(0, wainscotH)],
        isBrasileira ? shadeColor('#2f1a0f', shade) : isOrienteGrill ? shadeColor('#4a2818', shade) : isUniversity ? shadeColor('#5c311b', shade) : isCathedral ? shadeColor('#c7beae', shade) : shadeColor(theme.trim, shade * 0.92)
      );
      if (isOrienteGrill) {
        // Horizontal burgundy timber plank grooves across the dining hall walls (IMG00146.jpg)
        for (let gzLine = wainscotH + 10; gzLine < ceilZ - 12; gzLine += 11) {
          this.drawLine3D(ctx, cam, lerpW(0, gzLine), lerpW(1, gzLine), 'rgba(40, 10, 12, 0.36)', 0.9);
        }
      }
      if (isCasteloMuseum) {
        // Irregular medieval rubble-limestone masonry blocks along Castelo chamber walls (DSCF1038, DSCF1045)
        for (let rz = wainscotH + 8; rz < ceilZ - 16; rz += 18) {
          const shift = ((rz / 18) % 2) * 0.05;
          for (let pu = 0.06 + shift; pu < 0.90; pu += 0.14) {
            this.drawPoly3D(ctx, cam, [lerpW(pu, rz), lerpW(pu + 0.11, rz), lerpW(pu + 0.11, rz + 12), lerpW(pu, rz + 12)], 'rgba(92, 82, 70, 0.14)', 'rgba(68, 60, 52, 0.25)', 0.7);
          }
        }
      }
      if (isUniversity) {
        // Warm mahogany wood-panel vertical grooves (Tecnico Lisboa lounge / seminar wainscoting)
        for (let pu = 0.08; pu < 0.96; pu += 0.12) {
          this.drawLine3D(ctx, cam, lerpW(pu, 2), lerpW(pu, wainscotH - 2), 'rgba(36, 16, 8, 0.52)', 1.2);
        }
      }
      // Glazed blue-and-white azulejo diamond tile grid along dado for authentic Portuguese cafes/restaurants/shops/bakeries
      if (!isBrasileira && !isOrienteGrill && !isHardRock && !isCathedral && !isBar && !isAquarium && !isMall && !isUniversity && !isArena && (layout === 'cafe' || layout === 'restaurant' || layout === 'bakery' || layout === 'shop')) {
        const tiles = 12;
        for (let ti = 0; ti < tiles; ti += 1) {
          const u0 = ti / tiles;
          const u1 = (ti + 1) / tiles;
          const um = (u0 + u1) * 0.5;
          this.drawPoly3D(
            ctx,
            cam,
            [lerpW(um, 6), lerpW(u1 - 0.015, 19), lerpW(um, 32), lerpW(u0 + 0.015, 19)],
            'rgba(240, 249, 255, 0.28)',
            'rgba(27, 77, 137, 0.34)',
            0.7
          );
          const glPt = this.projectWorldPt(cam, ...lerpW(um, 25));
          if (glPt && glPt.cz > 24 && glPt.cz < 480) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.fillRect(glPt.x, glPt.y, 1.8, 1.8);
          }
        }
      }
      // Cafe A Brasileira gleaming vertical hammered brass Art Deco pilasters
      if (isBrasileira) {
        for (const pu of [0.06, 0.34, 0.66, 0.94]) {
          this.drawPoly3D(ctx, cam, [lerpW(pu - 0.012, 0), lerpW(pu + 0.012, 0), lerpW(pu + 0.012, ceilZ - 9), lerpW(pu - 0.012, ceilZ - 9)], '#d4af37', '#785616', 0.9);
        }
      }
      this.drawLine3D(ctx, cam, lerpW(0, wainscotH), lerpW(1, wainscotH), isBrasileira ? '#eab308' : '#fef3c7', 1.6);
      // Upper cornice frieze
      this.drawPoly3D(ctx, cam, [lerpW(0, ceilZ - 9), lerpW(1, ceilZ - 9), lerpW(1, ceilZ), lerpW(0, ceilZ)], isBrasileira ? '#29150b' : shadeColor(theme.trim, shade * 0.8));

      // Venue-specific 3D wall art, bookshelves, oven, rose window, or exit door!
      if (wallKind === 'north') {
        if (isHardRock) {
          // 1951 Cinema Condes Hall (IMG00255, IMG00259, IMG00261): giant rock-concert projection screen, icy-blue neon strips, glowing gold ring & LED-backlit liquor wall!
          // Dark mahogany architectural back-hall columns flanking the projection screen
          for (const [cu0, cu1] of [[0.24, 0.28], [0.72, 0.76]]) {
            this.drawPoly3D(ctx, cam, [lerpW(cu0, 34), lerpW(cu1, 34), lerpW(cu1, ceilZ - 8), lerpW(cu0, ceilZ - 8)], '#24140e', '#5c3826', 1.0);
          }
          // Giant central Cinema Condes rock-concert projection screen (u = 0.30..0.70, z = 70..150)
          this.drawPoly3D(ctx, cam, [lerpW(0.30, 70), lerpW(0.70, 70), lerpW(0.70, 150), lerpW(0.30, 150)], '#1d2b3a', '#475569', 1.6);
          // Cool stage-spotlight gradient glow inside screen
          this.drawPoly3D(ctx, cam, [lerpW(0.33, 74), lerpW(0.67, 74), lerpW(0.67, 146), lerpW(0.33, 146)], '#334e68');
          this.drawPoly3D(ctx, cam, [lerpW(0.38, 86), lerpW(0.62, 86), lerpW(0.60, 140), lerpW(0.40, 140)], '#627d98');
          // Silhouetted live rock drummer & guitarist stage performers + cymbals
          this.drawPoly3D(ctx, cam, [lerpW(0.41, 74), lerpW(0.46, 74), lerpW(0.45, 114), lerpW(0.42, 114)], '#0f172a');
          this.drawPoly3D(ctx, cam, [lerpW(0.51, 74), lerpW(0.56, 74), lerpW(0.55, 122), lerpW(0.52, 122)], '#0f172a');
          this.drawLine3D(ctx, cam, lerpW(0.53, 98), lerpW(0.61, 108), '#0f172a', 2.4);
          this.drawPoly3D(ctx, cam, [lerpW(0.46, 108), lerpW(0.51, 108), lerpW(0.50, 113), lerpW(0.47, 113)], '#cbd5e1');
          // Subtle screen corner badge
          const sbPt = this.projectWorldPt(cam, ...lerpW(0.63, 78));
          if (sbPt && sbPt.cz > 20 && sbPt.cz < 640) {
            ctx.save();
            ctx.font = `italic 800 ${Math.max(5, Math.round((7.5 * this.focal) / sbPt.cz))}px Georgia, serif`;
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
            ctx.fillText('Hard Rock', sbPt.x, sbPt.y);
            ctx.restore();
          }
          // Twin tall glowing icy-blue vertical neon lettering strips flanking the projection screen
          for (const nu of [0.292, 0.708]) {
            this.drawLine3D(ctx, cam, lerpW(nu, 62), lerpW(nu, 152), '#38bdf8', 5.2);
            this.drawLine3D(ctx, cam, lerpW(nu, 62), lerpW(nu, 152), '#e0f2fe', 2.0);
          }
          // Glowing warm-gold backlit circular medallion ring right beneath the screen (IMG00255)
          const ringPt = this.projectWorldPt(cam, ...lerpW(0.50, 62));
          if (ringPt && ringPt.cz > 20 && ringPt.cz < 680) {
            const rr = clamp((13 * this.focal) / ringPt.cz, 6, 28);
            ctx.save();
            if (typeof ctx.createRadialGradient === 'function') {
              const rg = ctx.createRadialGradient(ringPt.x, ringPt.y, rr * 0.5, ringPt.x, ringPt.y, rr * 1.9);
              rg.addColorStop(0, 'rgba(253, 224, 71, 0.58)');
              rg.addColorStop(1, 'rgba(251, 146, 60, 0)');
              ctx.fillStyle = rg;
              ctx.beginPath();
              ctx.arc(ringPt.x, ringPt.y, rr * 1.9, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.strokeStyle = '#fde68a';
            ctx.lineWidth = Math.max(2, rr * 0.16);
            ctx.beginPath();
            ctx.arc(ringPt.x, ringPt.y, rr, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          // Bright frosted-white LED-backlit double-tier liquor bottle bar wall (IMG00259)
          this.drawPoly3D(ctx, cam, [lerpW(0.14, 34), lerpW(0.86, 34), lerpW(0.86, 56), lerpW(0.14, 56)], '#16100d', '#6b4226', 1.2);
          for (const sz of [35.5, 45.5]) {
            this.drawPoly3D(ctx, cam, [lerpW(0.16, sz), lerpW(0.84, sz), lerpW(0.84, sz + 2.2), lerpW(0.16, sz + 2.2)], '#f8fafc', '#bae6fd', 0.8);
          }
          const hrcBottles = ['#d97706', '#059669', '#dc2626', '#cbd5e1', '#16a34a', '#b45309', '#f59e0b', '#0284c7', '#991b1b'];
          for (let bi = 0; bi < 18; bi += 1) {
            const bu = 0.175 + bi * 0.0365;
            const col = hrcBottles[bi % hrcBottles.length];
            this.drawPoly3D(ctx, cam, [lerpW(bu, 37.5), lerpW(bu + 0.015, 37.5), lerpW(bu + 0.015, 44.5), lerpW(bu, 44.5)], col, 'rgba(255,255,255,0.4)', 0.5);
            this.drawPoly3D(ctx, cam, [lerpW(bu, 47.5), lerpW(bu + 0.014, 47.5), lerpW(bu + 0.014, 54), lerpW(bu, 54)], hrcBottles[(bi + 3) % hrcBottles.length], 'rgba(255,255,255,0.35)', 0.5);
          }
          // Flanking illuminated gold-framed electric guitar shadowboxes (IMG00255, IMG00271)
          for (const gu of [0.12, 0.88]) {
            this.drawPoly3D(ctx, cam, [lerpW(gu - 0.055, 62), lerpW(gu + 0.055, 62), lerpW(gu + 0.055, 114), lerpW(gu - 0.055, 114)], '#fef3c7', '#b48a3e', 2.2);
            this.drawPoly3D(ctx, cam, [lerpW(gu - 0.035, 68), lerpW(gu + 0.035, 68), lerpW(gu + 0.035, 86), lerpW(gu - 0.035, 86)], '#991b1b', '#450a0a', 1.0);
            this.drawLine3D(ctx, cam, lerpW(gu, 85), lerpW(gu, 108), '#1f2937', 2.6);
            this.drawPoly3D(ctx, cam, [lerpW(gu - 0.012, 107), lerpW(gu + 0.012, 107), lerpW(gu + 0.012, 112), lerpW(gu - 0.012, 112)], '#d97706');
          }
        } else if (layout === 'bakery') {
          // Glowing brick wood-fired bread oven on back wall
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 22), lerpW(0.28, 22), lerpW(0.28, 86), lerpW(0.08, 86)], '#8c3b28', '#472d1b', 1.6);
          const flicker = 0.85 + Math.sin(animTime * 11) * 0.15;
          this.drawPoly3D(ctx, cam, [lerpW(0.12, 30), lerpW(0.24, 30), lerpW(0.24, 62), lerpW(0.12, 62)], '#1f120b');
          this.drawPoly3D(ctx, cam, [lerpW(0.14, 31), lerpW(0.22, 31), lerpW(0.2, 46 + flicker * 10), lerpW(0.16, 46 + flicker * 8)], '#f97316');
          this.drawPoly3D(ctx, cam, [lerpW(0.155, 31), lerpW(0.205, 31), lerpW(0.18, 42 + flicker * 6)], '#fde047');
        } else if (isJeronimos) {
          // Mosteiro dos Jeronimos (DSCF1090, DSCF1095, DSCF1101, DSCF1112, DSCF1151):
          // Sunlit two-tier honey-gold Lioz Manueline Cloister arcades, tall stained-glass lancet window,
          // blue-and-yellow Baroque azulejo dado frieze & dark-slate Fernando Pessoa tomb plaque!
          // Inner sunlit cloister sky + green lawn courtyard + stone fountain behind the arches
          this.drawPoly3D(ctx, cam, [lerpW(0.06, 36), lerpW(0.94, 36), lerpW(0.94, 152), lerpW(0.06, 152)], '#bae6fd', '#8a7f6d', 1.6);
          this.drawPoly3D(ctx, cam, [lerpW(0.06, 36), lerpW(0.94, 36), lerpW(0.94, 62), lerpW(0.06, 62)], '#3f7d3a');
          this.drawPoly3D(ctx, cam, [lerpW(0.36, 40), lerpW(0.64, 40), lerpW(0.60, 48), lerpW(0.40, 48)], '#e7dfd0', '#78716c', 1.2);

          // Lower & upper Manueline honey-gold limestone cloister tiers (4 rhythmic trefoil arches!)
          this.drawPoly3D(ctx, cam, [lerpW(0.05, 86), lerpW(0.95, 86), lerpW(0.95, 96), lerpW(0.05, 96)], '#dfd3bc', '#8c7d65', 1.2);
          this.drawPoly3D(ctx, cam, [lerpW(0.05, 140), lerpW(0.95, 140), lerpW(0.95, 152), lerpW(0.05, 152)], '#e7dcc5', '#8c7d65', 1.2);
          for (const au of [0.18, 0.40, 0.62, 0.84]) {
            // Dark shaded cloister gallery vault depth + crisp limestone piers
            this.drawPoly3D(ctx, cam, [lerpW(au - 0.085, 36), lerpW(au + 0.085, 36), lerpW(au + 0.085, 76), lerpW(au, 84), lerpW(au - 0.085, 76)], '#29221c', '#d8cbb2', 1.8);
            this.drawPoly3D(ctx, cam, [lerpW(au - 0.085, 96), lerpW(au + 0.085, 96), lerpW(au + 0.085, 128), lerpW(au, 136), lerpW(au - 0.085, 128)], '#362d26', '#dfd3bc', 1.8);
            // Slender twin colonnette mullions inside each arch
            for (const mu of [-0.03, 0.03]) {
              this.drawLine3D(ctx, cam, lerpW(au + mu, 36), lerpW(au + mu, 80), '#e7dcc5', 1.8);
              this.drawLine3D(ctx, cam, lerpW(au + mu, 96), lerpW(au + mu, 132), '#e7dcc5', 1.6);
            }
            // Tall conical white Manueline roof pinnacle above each pier
            const pu = au - 0.11;
            this.drawPoly3D(ctx, cam, [lerpW(pu - 0.015, 152), lerpW(pu + 0.015, 152), lerpW(pu, 174)], '#faf6ee', '#8c7d65', 1.0);
          }
          // Glowing tall stained-glass lancet window on left bay (DSCF1095)
          this.drawPoly3D(ctx, cam, [lerpW(0.06, 56), lerpW(0.14, 56), lerpW(0.14, 132), lerpW(0.10, 144), lerpW(0.06, 132)], '#fef9c3', '#78716c', 1.8);
          this.drawPoly3D(ctx, cam, [lerpW(0.075, 64), lerpW(0.125, 64), lerpW(0.125, 122), lerpW(0.075, 122)], '#38bdf8', '#d97706', 1.1);
          this.drawPoly3D(ctx, cam, [lerpW(0.085, 76), lerpW(0.115, 76), lerpW(0.115, 102), lerpW(0.085, 102)], '#dc2626');

          // Blue-and-yellow Baroque azulejo dado frieze along lower gallery wall (DSCF1151)
          this.drawPoly3D(ctx, cam, [lerpW(0.05, 0), lerpW(0.95, 0), lerpW(0.95, 36), lerpW(0.05, 36)], '#eab308', '#1e3a8a', 1.4);
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 6), lerpW(0.92, 6), lerpW(0.92, 30), lerpW(0.08, 30)], '#f8fafc', '#1d4ed8', 1.2);
          for (const zu of [0.22, 0.5, 0.78]) {
            this.drawPoly3D(ctx, cam, [lerpW(zu - 0.09, 9), lerpW(zu + 0.09, 9), lerpW(zu + 0.09, 27), lerpW(zu - 0.09, 27)], '#1d4ed8', '#eab308', 1.0);
          }

          // Dark-slate engraved Tumulo de Fernando Pessoa (1888-1935) memorial plaque (DSCF1112)
          this.drawPoly3D(ctx, cam, [lerpW(0.75, 48), lerpW(0.93, 48), lerpW(0.93, 92), lerpW(0.75, 92)], '#475569', '#e2e8f0', 1.6);
          const fpPt = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * 0.84, a[1] + 2, 74);
          if (fpPt && fpPt.cz < 580) {
            const sc = clamp(this.focal / fpPt.cz, 0.42, 1.15);
            ctx.save();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#f8fafc';
            ctx.font = `700 ${Math.max(6, Math.round(7.4 * sc))}px Georgia, serif`;
            ctx.fillText('TUMULO DE', fpPt.x, fpPt.y - 6 * sc);
            ctx.fillText('FERNANDO PESSOA', fpPt.x, fpPt.y + 4 * sc);
            ctx.font = `600 ${Math.max(5, Math.round(6.2 * sc))}px Georgia, serif`;
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText('1888 - 1935', fpPt.x, fpPt.y + 13 * sc);
            ctx.restore();
          }
        } else if (isCathedral) {
          // Soaring Stained-Glass Rose Window & Pipe Organ pipes on apse wall!
          const rosePt = this.projectWorldPt(cam, 380, yMin + 1, 134);
          if (rosePt) {
            const rr = clamp((30 * this.focal) / rosePt.cz, 12, 72);
            ctx.fillStyle = '#1e3a8a';
            ctx.beginPath();
            ctx.arc(rosePt.x, rosePt.y, rr, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(rosePt.x, rosePt.y, rr * 0.56, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(rosePt.x, rosePt.y, rr * 0.28, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#e5ddcf';
            ctx.lineWidth = Math.max(2, rr * 0.12);
            ctx.beginPath();
            ctx.arc(rosePt.x, rosePt.y, rr, 0, Math.PI * 2);
            ctx.stroke();
          }
          // Flanking golden pipe organ ranks
          for (const ox of [150, 172, 194, 566, 588, 610]) {
            this.drawPoly3D(ctx, cam, [[ox - 6, yMin + 2, 54], [ox + 6, yMin + 2, 54], [ox + 6, yMin + 2, 146], [ox - 6, yMin + 2, 146]], '#d4a74a', '#785616', 1);
          }
        } else if (layout === 'bookshop') {
          // Floor-to-ceiling Livraria Bertrand walnut bookshelves with colorful book spines
          for (let shelf = 0; shelf < 4; shelf += 1) {
            const sz = 44 + shelf * 19;
            this.drawPoly3D(ctx, cam, [lerpW(0.08, sz), lerpW(0.92, sz), lerpW(0.92, sz + 3), lerpW(0.08, sz + 3)], '#5c3a21');
            const bookColors = ['#b84a32', '#1b4d89', '#0f766e', '#a16207', '#6d3257', '#334155'];
            for (let bIdx = 0; bIdx < 16; bIdx += 1) {
              const bu0 = 0.09 + bIdx * 0.051;
              this.drawPoly3D(ctx, cam, [lerpW(bu0, sz + 3), lerpW(bu0 + 0.042, sz + 3), lerpW(bu0 + 0.042, sz + 16), lerpW(bu0, sz + 16)], bookColors[(bIdx + shelf) % bookColors.length]);
            }
          }
        } else if (layout === 'restaurant' && isOrienteGrill) {
          // Oriente waterfront grill interior (IMG00146.jpg): 5 arched warm-oak wine alcoves, left glass partition, brass sconces & nautical prints!
          // Continuous warm-oak upper wine gallery frame (u = 0.04..0.96, z = 78..120)
          this.drawPoly3D(ctx, cam, [lerpW(0.04, 78), lerpW(0.96, 78), lerpW(0.96, 120), lerpW(0.04, 120)], '#9a6b3e', '#6b4423', 1.4);
          const bays = 5;
          const baySpan = 0.92 / bays;
          for (let bi = 0; bi < bays; bi += 1) {
            const bu0 = 0.04 + bi * baySpan + 0.014;
            const bu1 = 0.04 + (bi + 1) * baySpan - 0.014;
            const bMid = (bu0 + bu1) * 0.5;
            // Lower rectangular backlit bottle shelf (z = 80..95)
            this.drawPoly3D(ctx, cam, [lerpW(bu0, 80), lerpW(bu1, 80), lerpW(bu1, 95), lerpW(bu0, 95)], '#1f1512', '#6b4423', 0.9);
            // Upper recessed semicircular arch bay (z = 98..116)
            const archPts = [];
            archPts.push(lerpW(bu0, 98));
            archPts.push(lerpW(bu1, 98));
            for (let ai = 0; ai <= 6; ai += 1) {
              const ang = (ai / 6) * Math.PI;
              archPts.push(lerpW(bMid + Math.cos(ang) * ((bu1 - bu0) * 0.5), 98 + Math.sin(ang) * 18));
            }
            this.drawPoly3D(ctx, cam, archPts, '#1f1512', '#6b4423', 0.9);
            // Rows of standing dark-green wine bottles with cream labels inside lower & upper shelves
            for (let row = 0; row < 2; row += 1) {
              const rz0 = row === 0 ? 80.5 : 98.5;
              const rz1 = row === 0 ? 92.5 : 109.5;
              const bottles = row === 0 ? 6 : 5;
              for (let k = 0; k < bottles; k += 1) {
                const ku = bu0 + ((bu1 - bu0) * (k + 0.5)) / bottles;
                const bw = (bu1 - bu0) / (bottles * 2.9);
                this.drawPoly3D(ctx, cam, [lerpW(ku - bw, rz0), lerpW(ku + bw, rz0), lerpW(ku + bw, rz1), lerpW(ku - bw, rz1)], '#1e3322', '#2f4f36', 0.4);
                this.drawPoly3D(ctx, cam, [lerpW(ku - bw * 0.9, rz0 + 2.8), lerpW(ku + bw * 0.9, rz0 + 2.8), lerpW(ku + bw * 0.9, rz0 + 7.6), lerpW(ku - bw * 0.9, rz0 + 7.6)], '#fef3c7');
              }
            }
          }
          // Left angled glass partition into warm backlit lounge (u = 0.04..0.34, z = 12..68) + crimson Bar neon mark
          this.drawPoly3D(ctx, cam, [lerpW(0.04, 12), lerpW(0.34, 12), lerpW(0.34, 34), lerpW(0.04, 68)], 'rgba(255, 224, 150, 0.24)', '#2b211a', 2.0);
          this.drawLine3D(ctx, cam, lerpW(0.19, 12), lerpW(0.19, 51), '#2b211a', 1.6);
          const barNeonPt = this.projectWorldPt(cam, ...lerpW(0.09, 54));
          if (barNeonPt && barNeonPt.cz > 24 && barNeonPt.cz < 620) {
            ctx.save();
            ctx.font = `italic 700 ${Math.max(8, Math.round((11 * this.focal) / barNeonPt.cz))}px Georgia, serif`;
            ctx.fillStyle = '#fb7185';
            ctx.shadowColor = '#e11d48';
            ctx.shadowBlur = 8;
            ctx.fillText('Bar', barNeonPt.x, barNeonPt.y);
            ctx.restore();
          }
          // 2 warm brass wall sconces at u = 0.30 and u = 0.74, z = 68 casting glowing halos on burgundy planks
          for (const su of [0.30, 0.74]) {
            this.drawPoly3D(ctx, cam, [lerpW(su - 0.012, 62), lerpW(su + 0.012, 62), lerpW(su + 0.012, 67), lerpW(su - 0.012, 67)], '#d4a74a', '#785616', 0.8);
            const sp = this.projectWorldPt(cam, ...lerpW(su, 70));
            if (sp && sp.cz > 18 && sp.cz < 700) {
              const sr = clamp((9 * this.focal) / sp.cz, 4, 22);
              if (typeof ctx.createRadialGradient === 'function') {
                const sg = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, sr * 4.4);
                sg.addColorStop(0, 'rgba(255, 248, 210, 0.78)');
                sg.addColorStop(0.35, 'rgba(251, 191, 36, 0.28)');
                sg.addColorStop(1, 'rgba(251, 191, 36, 0)');
                ctx.fillStyle = sg;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, sr * 4.4, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = '#fffbeb';
              ctx.beginPath();
              ctx.arc(sp.x, sp.y, sr * 0.65, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          // 2 framed nautical sailboat prints at u = 0.44 and u = 0.84, z = 42..64
          for (const pu of [0.44, 0.84]) {
            this.drawPoly3D(ctx, cam, [lerpW(pu - 0.048, 42), lerpW(pu + 0.048, 42), lerpW(pu + 0.048, 64), lerpW(pu - 0.048, 64)], '#f8fafc', '#2b1710', 2.0);
            this.drawPoly3D(ctx, cam, [lerpW(pu - 0.036, 45), lerpW(pu + 0.036, 45), lerpW(pu + 0.036, 61), lerpW(pu - 0.036, 61)], '#1e3a8a');
            this.drawPoly3D(ctx, cam, [lerpW(pu - 0.018, 48), lerpW(pu + 0.022, 48), lerpW(pu + 0.002, 59)], '#fef3c7');
            this.drawPoly3D(ctx, cam, [lerpW(pu - 0.036, 45), lerpW(pu + 0.036, 45), lerpW(pu + 0.036, 48.5), lerpW(pu - 0.036, 48.5)], '#0284c7');
          }
        } else if (layout === 'restaurant') {
          // Underlit frosted-white LED glass bar shelf with jewel-toned bottles, inverted glassware & carved dark-wood relief panel!
          for (let s = 0; s < 3; s += 1) {
            const sz = 52 + s * 18;
            this.drawPoly3D(ctx, cam, [lerpW(0.12, sz), lerpW(0.88, sz), lerpW(0.88, sz + 3), lerpW(0.12, sz + 3)], '#5c3a21');
          }
          // Bright frosted-white backlit LED back-bar strip illuminating glowing jewel bottles
          this.drawPoly3D(ctx, cam, [lerpW(0.30, 54.5), lerpW(0.70, 54.5), lerpW(0.70, 57.5), lerpW(0.30, 57.5)], '#f8fafc', '#bae6fd', 1.1);
          const rBottles = ['#d97706', '#059669', '#dc2626', '#0284c7', '#9333ea', '#f59e0b', '#10b981', '#be123c'];
          for (let bi = 0; bi < 8; bi += 1) {
            const bu = 0.32 + bi * 0.047;
            this.drawPoly3D(ctx, cam, [lerpW(bu, 57.5), lerpW(bu + 0.022, 57.5), lerpW(bu + 0.022, 68.5), lerpW(bu, 68.5)], rBottles[bi % rBottles.length], 'rgba(255,255,255,0.45)', 0.7);
          }
          // Neat row of inverted wine glasses & tumblers along lower timber shelf
          for (let gi = 0; gi < 8; gi += 1) {
            const gu = 0.33 + gi * 0.045;
            this.drawPoly3D(ctx, cam, [lerpW(gu, 45), lerpW(gu + 0.018, 45), lerpW(gu + 0.018, 51.5), lerpW(gu, 51.5)], 'rgba(224, 242, 254, 0.55)', '#ffffff', 0.7);
          }
          if (venue.id === 'tasca-do-fado') {
            // Red velvet Fado acoustic backdrop panel + carved dark-wood filigree plaque
            this.drawPoly3D(ctx, cam, [lerpW(0.72, 38), lerpW(0.94, 38), lerpW(0.94, 112), lerpW(0.72, 112)], '#7f1d1d', '#f59e0b', 1.6);
          } else {
            // Glowing charcoal sardine grill hood on back left
            this.drawPoly3D(ctx, cam, [lerpW(0.08, 38), lerpW(0.28, 38), lerpW(0.28, 86), lerpW(0.08, 86)], '#334155', '#94a3b8', 1.4);
            this.drawPoly3D(ctx, cam, [lerpW(0.11, 40), lerpW(0.25, 40), lerpW(0.25, 50), lerpW(0.11, 50)], '#f97316');
          }
          // Ornate carved dark-wood decorative wall relief plaque (Restaurante Kathmandu / tavern inspiration)
          this.drawPoly3D(ctx, cam, [lerpW(0.41, 86), lerpW(0.59, 86), lerpW(0.59, 108), lerpW(0.41, 108)], '#2b1b12', '#8c5a36', 1.5);
          this.drawLine3D(ctx, cam, lerpW(0.43, 88), lerpW(0.57, 106), '#6b4226', 1.2);
          this.drawLine3D(ctx, cam, lerpW(0.57, 88), lerpW(0.43, 106), '#6b4226', 1.2);
        } else if (isBar) {
          // Illuminated frosted-white LED backlit Bairro Alto liquor & ginjinha bottle wall (Hard Rock photo)
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 38), lerpW(0.92, 38), lerpW(0.92, 106), lerpW(0.08, 106)], '#160c20', '#e879f9', 1.8);
          // Bright frosted-white LED shelf underglow illuminating jewel-toned bottles from below
          const bottleCols = ['#dc2626', '#d97706', '#059669', '#0284c7', '#9333ea', '#ca8a04'];
          for (let shelf = 0; shelf < 3; shelf += 1) {
            const sz = 45 + shelf * 20;
            this.drawPoly3D(ctx, cam, [lerpW(0.1, sz), lerpW(0.9, sz), lerpW(0.9, sz + 3.2), lerpW(0.1, sz + 3.2)], shelf === 1 ? '#f8fafc' : '#e0f2fe', '#7dd3fc', 0.9);
            if (shelf === 1 && typeof ctx.createRadialGradient === 'function') {
              const bGlowPt = this.projectWorldPt(cam, 380, yMin + 2, sz + 4);
              if (bGlowPt && bGlowPt.cz > 24) {
                const bg = ctx.createRadialGradient(bGlowPt.x, bGlowPt.y, 4, bGlowPt.x, bGlowPt.y, 130);
                bg.addColorStop(0, 'rgba(240, 249, 255, 0.34)');
                bg.addColorStop(1, 'rgba(240, 249, 255, 0)');
                ctx.fillStyle = bg;
                ctx.beginPath();
                ctx.arc(bGlowPt.x, bGlowPt.y, 130, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            for (let bi = 0; bi < 16; bi += 1) {
              const bu = 0.12 + bi * 0.049;
              const col = bottleCols[(bi + shelf * 2) % bottleCols.length];
              // Bottle body
              this.drawPoly3D(ctx, cam, [lerpW(bu, sz + 2.8), lerpW(bu + 0.019, sz + 2.8), lerpW(bu + 0.019, sz + 12.2), lerpW(bu, sz + 12.2)], col, 'rgba(255,255,255,0.35)', 0.6);
              // Tapered bottle neck & foil cap
              this.drawPoly3D(ctx, cam, [lerpW(bu + 0.006, sz + 12.2), lerpW(bu + 0.013, sz + 12.2), lerpW(bu + 0.013, sz + 16.5), lerpW(bu + 0.006, sz + 16.5)], col);
              this.drawPoly3D(ctx, cam, [lerpW(bu + 0.005, sz + 16.2), lerpW(bu + 0.014, sz + 16.2), lerpW(bu + 0.014, sz + 17.6), lerpW(bu + 0.005, sz + 17.6)], '#fde047');
              // Cream vintage label on bottle belly
              this.drawPoly3D(ctx, cam, [lerpW(bu + 0.003, sz + 5.5), lerpW(bu + 0.016, sz + 5.5), lerpW(bu + 0.016, sz + 9.5), lerpW(bu + 0.003, sz + 9.5)], '#fef3c7');
            }
          }
        } else if (layout === 'airport') {
          // Aeroporto Humberto Delgado (LIS) Terminal 1: Panoramic Glass Runway Window + Live Takeoff Jet + LED Flight Departures Board!
          // 1) Wide panoramic airport terminal glass wall overlooking sky & Runway 03/21
          this.drawPoly3D(ctx, cam, [lerpW(0.06, 40), lerpW(0.56, 40), lerpW(0.56, 118), lerpW(0.06, 118)], '#38bdf8', '#1e293b', 2);
          this.drawPoly3D(ctx, cam, [lerpW(0.06, 40), lerpW(0.56, 40), lerpW(0.56, 62), lerpW(0.06, 62)], '#475569');
          // Runway dashes & animated climbing jetliner visible through Terminal 1 glass!
          const jetU = 0.14 + ((animTime * 0.09) % 0.36);
          const jetZ = 72 + ((animTime * 0.09) % 0.36) * 58;
          this.drawPoly3D(ctx, cam, [lerpW(jetU, jetZ), lerpW(jetU + 0.08, jetZ), lerpW(jetU + 0.07, jetZ + 7), lerpW(jetU, jetZ + 7)], '#ffffff', '#334155', 1);
          this.drawPoly3D(ctx, cam, [lerpW(jetU, jetZ + 6), lerpW(jetU + 0.025, jetZ + 6), lerpW(jetU + 0.01, jetZ + 16), lerpW(jetU - 0.005, jetZ + 16)], '#dc2626');
          // Glass window steel mullions
          for (const mu of [0.18, 0.31, 0.44]) {
            this.drawLine3D(ctx, cam, lerpW(mu, 40), lerpW(mu, 118), '#1e293b', 2.4);
          }
          // 2) Illuminated LED PARTIDAS / DEPARTURES Flight Information Board on right wall!
          this.drawPoly3D(ctx, cam, [lerpW(0.6, 42), lerpW(0.95, 42), lerpW(0.95, 116), lerpW(0.6, 116)], '#0f172a', '#dc2626', 2.2);
          const boardPt = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * 0.775, a[1] + 2, 102);
          if (boardPt && boardPt.cz < 480) {
            const sc = clamp(this.focal / boardPt.cz, 0.55, 1.3);
            ctx.save();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#facc15';
            ctx.font = `800 ${Math.max(8, Math.round(9 * sc))}px "Segoe UI", sans-serif`;
            ctx.fillText('PARTIDAS / DEPARTURES (LIS)', boardPt.x, boardPt.y);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = `700 ${Math.max(7, Math.round(7.5 * sc))}px monospace`;
            const rows = [
              'TP 1042  MADRID    GATE A12  BOARDING',
              'TP  432  PARIS     GATE A14  ON TIME ',
              'TP 1354  LONDON    GATE A16  ON TIME ',
              'TP  209  NEW YORK  GATE B04  16:40   ',
              'TP  089  SAO PAULO GATE B08  17:15   '
            ];
            rows.forEach((r, idx) => {
              ctx.fillStyle = idx === 0 ? '#4ade80' : '#f8fafc';
              ctx.fillText(r, boardPt.x, boardPt.y + (12 + idx * 11) * sc);
            });
            ctx.restore();
          }
        } else if (isZoo) {
          // Jardim Zoologico de Lisboa (Sete Rios): Golden-ochre meerkat savanna (DSCF0850.JPG), overhead Teleferico & Dolphin Bay!
          this.drawPoly3D(ctx, cam, [lerpW(0.05, 36), lerpW(0.95, 36), lerpW(0.95, 128), lerpW(0.05, 128)], '#bae6fd', '#78350f', 2.4);
          // Dolphin Bay teal water on right side
          this.drawPoly3D(ctx, cam, [lerpW(0.68, 36), lerpW(0.95, 36), lerpW(0.95, 72), lerpW(0.68, 72)], '#0284c7');
          // Golden-ochre sandy African meerkat savanna dunes on left/center
          this.drawPoly3D(ctx, cam, [lerpW(0.05, 36), lerpW(0.68, 36), lerpW(0.68, 86), lerpW(0.50, 94), lerpW(0.28, 80), lerpW(0.05, 88)], '#d99b52');
          this.drawPoly3D(ctx, cam, [lerpW(0.05, 36), lerpW(0.68, 36), lerpW(0.68, 58), lerpW(0.05, 58)], '#c27d38');
          // Cylindrical tan shelter rock & dark burrow opening
          this.drawPoly3D(ctx, cam, [lerpW(0.11, 52), lerpW(0.20, 52), lerpW(0.20, 102), lerpW(0.11, 102)], '#a68c72', '#6b5642', 1.2);
          this.drawPoly3D(ctx, cam, [lerpW(0.46, 60), lerpW(0.54, 60), lerpW(0.52, 68), lerpW(0.48, 68)], '#452c14');
          // 3 upright sentinel meerkats (suricatas) standing watch on the sand
          for (const mu of [0.28, 0.42, 0.58]) {
            const mp = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * mu, a[1] + 2, 68);
            if (mp && mp.cz > 24 && mp.cz < 560) {
              const ms = clamp(this.focal / mp.cz, 0.4, 1.4);
              ctx.fillStyle = '#8d6e4c';
              ctx.beginPath();
              ctx.ellipse(mp.x, mp.y + 4 * ms, 4.2 * ms, 10.5 * ms, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#e7d5b8';
              ctx.beginPath();
              ctx.ellipse(mp.x + 1.1 * ms, mp.y + 5 * ms, 2.5 * ms, 7.2 * ms, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#a68762';
              ctx.beginPath();
              ctx.arc(mp.x, mp.y - 7.5 * ms, 3.6 * ms, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#291e14';
              ctx.fillRect(mp.x - 3.6 * ms, mp.y - 9.0 * ms, 1.8 * ms, 1.8 * ms);
              ctx.fillRect(mp.x + 1.8 * ms, mp.y - 9.0 * ms, 1.8 * ms, 1.8 * ms);
            }
          }
          // Overhead red Teleferico cable car crossing the zoo sky
          this.drawLine3D(ctx, cam, lerpW(0.06, 114), lerpW(0.94, 114), '#334155', 1.6);
          const cabU = 0.14 + ((animTime * 0.08) % 0.72);
          this.drawPoly3D(ctx, cam, [lerpW(cabU, 102), lerpW(cabU + 0.05, 102), lerpW(cabU + 0.05, 111), lerpW(cabU, 111)], '#dc2626', '#ffffff', 1);
        } else if (layout === 'stadium') {
          // Estadio da Luz / Estadio Jose Alvalade: Panoramic Glass Concourse overlooking the Football Pitch & Tiered Stands!
          const clubCol = theme.clubColor || '#dc2626';
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 38), lerpW(0.92, 38), lerpW(0.92, 118), lerpW(0.08, 118)], '#38bdf8', '#1e293b', 2);
          // Tiered stadium seating bowl
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 66), lerpW(0.92, 66), lerpW(0.92, 92), lerpW(0.08, 92)], clubCol, '#ffffff', 1.2);
          // Lush green football pitch with white touchline & center circle
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 38), lerpW(0.92, 38), lerpW(0.92, 66), lerpW(0.08, 66)], '#16a34a', '#ffffff', 1.4);
          this.drawLine3D(ctx, cam, lerpW(0.5, 38), lerpW(0.5, 66), '#ffffff', 2.2);
          this.drawLine3D(ctx, cam, lerpW(0.12, 52), lerpW(0.88, 52), 'rgba(255,255,255,0.6)', 1.5);
        } else if (layout === 'tower') {
          // Torre Vasco da Gama / Torre de Belem / Obelisco Panoramic Observation Gallery overlooking Tagus & Sky
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 42), lerpW(0.92, 42), lerpW(0.92, 116), lerpW(0.08, 116)], '#38bdf8', '#334155', 2);
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 42), lerpW(0.92, 42), lerpW(0.92, 74), lerpW(0.08, 74)], '#1a6494');
          for (const mu of [0.28, 0.5, 0.72]) {
            this.drawLine3D(ctx, cam, lerpW(mu, 42), lerpW(mu, 116), '#475569', 2.2);
          }
        } else if (isAquarium) {
          // Oceanario de Lisboa: Five-Million-Liter Global Ocean Acrylic Window with Vertical Gradient, Volumetric Caustic Sunbeams, Sharks, Manta Rays, Sunfish & Kelp!
          const tankQuad = [lerpW(0.04, 34), lerpW(0.96, 34), lerpW(0.96, 136), lerpW(0.04, 136)];
          const tankPoly = this.projectPolygon(cam, tankQuad);
          if (tankPoly && typeof ctx.createLinearGradient === 'function') {
            let tMinY = tankPoly[0].y;
            let tMaxY = tankPoly[0].y;
            for (let i = 1; i < tankPoly.length; i += 1) {
              if (tankPoly[i].y < tMinY) tMinY = tankPoly[i].y;
              if (tankPoly[i].y > tMaxY) tMaxY = tankPoly[i].y;
            }
            ctx.beginPath();
            ctx.moveTo(tankPoly[0].x, tankPoly[0].y);
            for (let i = 1; i < tankPoly.length; i += 1) ctx.lineTo(tankPoly[i].x, tankPoly[i].y);
            ctx.closePath();
            const oGrad = ctx.createLinearGradient(0, tMinY, 0, Math.max(tMinY + 2, tMaxY));
            oGrad.addColorStop(0, '#0284c7');
            oGrad.addColorStop(0.55, '#073b66');
            oGrad.addColorStop(1, '#08203e');
            ctx.fillStyle = oGrad;
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.stroke();
          } else {
            this.drawPoly3D(ctx, cam, tankQuad, '#0369a1', '#0f172a', 3);
          }
          // 4 shimmering diagonal volumetric caustic sunlight shafts slicing from surface down through the ocean tank
          for (let ci = 0; ci < 4; ci += 1) {
            const cu = 0.14 + ci * 0.21 + Math.sin(animTime * 0.9 + ci) * 0.02;
            this.drawPoly3D(ctx, cam, [lerpW(cu, 135), lerpW(cu + 0.08, 135), lerpW(cu + 0.02, 42), lerpW(cu - 0.06, 42)], 'rgba(186, 230, 253, 0.15)');
          }
          this.drawPoly3D(ctx, cam, [lerpW(0.04, 34), lerpW(0.96, 34), lerpW(0.96, 46), lerpW(0.04, 46)], '#1e3a5f');
          // Rising translucent air bubble columns
          for (let bi = 0; bi < 10; bi += 1) {
            const bu = 0.12 + (bi % 5) * 0.18;
            const bz = 44 + (((animTime * 22) + bi * 14) % 86);
            const bp = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * bu, a[1] + 2, bz);
            if (bp && bp.cz < 540) {
              ctx.fillStyle = 'rgba(224, 242, 254, 0.56)';
              ctx.beginPath();
              ctx.arc(bp.x, bp.y, clamp((2.6 * this.focal) / bp.cz, 1.2, 4.8), 0, Math.PI * 2);
              ctx.fill();
            }
          }
          // Swaying emerald kelp forest rising from the sandy reef floor
          for (const ku of [0.11, 0.16, 0.44, 0.78, 0.84, 0.89]) {
            const sway = Math.sin(animTime * 2.1 + ku * 15) * 0.015;
            this.drawLine3D(ctx, cam, lerpW(ku, 36), lerpW(ku + sway, 94), '#10b981', 3.4);
          }
          // Animated grey reef shark gliding across the Global Ocean tank
          const sharkU = 0.12 + ((animTime * 0.075) % 0.72);
          this.drawPoly3D(ctx, cam, [lerpW(sharkU, 96), lerpW(sharkU + 0.11, 98), lerpW(sharkU + 0.08, 104), lerpW(sharkU - 0.02, 101)], '#cbd5e1', '#475569', 1);
          this.drawPoly3D(ctx, cam, [lerpW(sharkU + 0.04, 103), lerpW(sharkU + 0.065, 103), lerpW(sharkU + 0.05, 113)], '#94a3b8');
          // Graceful diamond manta ray & round Mola mola ocean sunfish
          const rayU = 0.82 - ((animTime * 0.055) % 0.68);
          const wing = Math.sin(animTime * 3.2) * 5;
          this.drawPoly3D(ctx, cam, [lerpW(rayU - 0.06, 70 + wing), lerpW(rayU, 75), lerpW(rayU + 0.06, 70 + wing), lerpW(rayU, 64)], '#1e293b', '#7dd3fc', 1);
          const molaPt = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * 0.52, a[1] + 2, 78 + Math.sin(animTime * 1.6) * 4);
          if (molaPt && molaPt.cz < 520) {
            const mr = clamp((13 * this.focal) / molaPt.cz, 6, 26);
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.ellipse(molaPt.x, molaPt.y, mr, mr * 1.18, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(molaPt.x + mr * 0.45, molaPt.y - mr * 0.2, Math.max(1.5, mr * 0.14), 0, Math.PI * 2);
            ctx.fill();
          }
          // Shimmering school of golden-orange anthias & rising air bubbles
          for (let fi = 0; fi < 7; fi += 1) {
            const fu = 0.18 + ((fi * 0.11 + animTime * 0.09) % 0.66);
            const fz = 54 + (fi % 3) * 14 + Math.sin(animTime * 3 + fi) * 3;
            this.drawPoly3D(ctx, cam, [lerpW(fu, fz), lerpW(fu + 0.022, fz + 2), lerpW(fu, fz + 4.5)], fi % 2 === 0 ? '#fb923c' : '#fde047');
          }
          // Glowing chartreuse-green hanging kelp curtains framing upper tank corners (DSCF0681.JPG)
          for (const [kStart, kEnd] of [[0.05, 0.16], [0.84, 0.95]]) {
            for (let ki = 0; ki < 4; ki += 1) {
              const ku = kStart + ((kEnd - kStart) * ki) / 3;
              const sway = Math.sin(animTime * 1.9 + ki * 1.1) * 0.012;
              this.drawLine3D(ctx, cam, lerpW(ku, 136), lerpW(ku + sway, 98 - (ki % 2) * 14), '#bef264', 2.8);
            }
          }
          // Turquoise-lit sandy seabed with dark volcanic reef outcrops & vibrant Indo-Pacific coral reef (DSCF0692, DSCF0719, DSCF0872)
          this.drawPoly3D(ctx, cam, [lerpW(0.04, 34), lerpW(0.96, 34), lerpW(0.96, 48), lerpW(0.04, 48)], '#2dd4bf');
          for (const [ru, rw, rh, col] of [
            [0.14, 0.06, 22, '#22c55e'], // emerald pillar coral
            [0.24, 0.07, 14, '#eab308'], // golden brain coral
            [0.34, 0.06, 16, '#f9a8d4'], // soft pink coral fan
            [0.64, 0.07, 16, '#f9a8d4'],
            [0.74, 0.06, 24, '#22c55e'],
            [0.84, 0.07, 14, '#eab308']
          ]) {
            this.drawPoly3D(ctx, cam, [lerpW(ru - rw * 0.5, 42), lerpW(ru + rw * 0.5, 42), lerpW(ru + rw * 0.3, 42 + rh), lerpW(ru - rw * 0.3, 42 + rh)], col, '#064e3b', 0.8);
          }
          // Spotted tawny Zebra / Nurse Shark gliding low over sandy reef floor (DSCF0719.JPG)
          const zsU = 0.72 - ((animTime * 0.05) % 0.52);
          this.drawPoly3D(ctx, cam, [lerpW(zsU - 0.08, 48), lerpW(zsU + 0.08, 49), lerpW(zsU + 0.06, 55), lerpW(zsU - 0.07, 54)], '#b59461', '#78350f', 1.0);
          this.drawPoly3D(ctx, cam, [lerpW(zsU + 0.04, 52), lerpW(zsU + 0.14, 50), lerpW(zsU + 0.13, 56)], '#a3804e');
          // Darting pink-and-gold anthias reef fish around the corals (DSCF0872.JPG)
          for (let ai = 0; ai < 6; ai += 1) {
            const au = 0.10 + ((ai * 0.14 + animTime * 0.07) % 0.80);
            const az = 56 + (ai % 2) * 10 + Math.sin(animTime * 3.4 + ai) * 2.5;
            this.drawPoly3D(ctx, cam, [lerpW(au, az), lerpW(au + 0.022, az + 1.8), lerpW(au, az + 3.6)], ai % 2 === 0 ? '#f472b6' : '#facc15');
          }
          // Heavy aquarium acrylic mullions
          for (const mu of [0.34, 0.66]) {
            this.drawLine3D(ctx, cam, lerpW(mu, 34), lerpW(mu, 136), '#0f172a', 3.4);
          }
        } else if (isMall) {
          // Centro Comercial Vasco da Gama / Colombo: Multi-Level Atrium Storefronts, Glass Balconies & Moving Escalators!
          // Ground & Mezzanine Illuminated Storefronts
          const stores = [
            { u0: 0.05, u1: 0.31, col: '#ec4899', bg: '#fdf2f8', lbl: 'MODA LISBOA' },
            { u0: 0.35, u1: 0.65, col: '#0284c7', bg: '#f0f9ff', lbl: 'TECH & LIVRARIA' },
            { u0: 0.69, u1: 0.95, col: '#f59e0b', bg: '#fffbeb', lbl: 'FOOD COURT & CINEMA' }
          ];
          for (const st of stores) {
            // Lower boutique window
            this.drawPoly3D(ctx, cam, [lerpW(st.u0, 38), lerpW(st.u1, 38), lerpW(st.u1, 82), lerpW(st.u0, 82)], st.bg, st.col, 1.8);
            // Upper mezzanine boutique window
            this.drawPoly3D(ctx, cam, [lerpW(st.u0, 96), lerpW(st.u1, 96), lerpW(st.u1, 142), lerpW(st.u0, 142)], '#ffffff', st.col, 1.6);
            const sp = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * ((st.u0 + st.u1) * 0.5), a[1] + 2, 134);
            if (sp && sp.cz < 540) {
              const sc = clamp(this.focal / sp.cz, 0.45, 1.2);
              ctx.save();
              ctx.font = `800 ${Math.max(7, Math.round(8.5 * sc))}px "Segoe UI", sans-serif`;
              ctx.fillStyle = st.col;
              ctx.textAlign = 'center';
              ctx.fillText(st.lbl, sp.x, sp.y);
              ctx.restore();
            }
          }
          // Second-floor mezzanine slab with emerald-green wrought-iron balcony railing, steel handrail, brass finials & potted palms (Colombo DSCF4650.JPG)
          this.drawPoly3D(ctx, cam, [lerpW(0.02, 84), lerpW(0.98, 84), lerpW(0.98, 92), lerpW(0.02, 92)], '#cbd5e1', '#64748b', 1.2);
          this.drawPoly3D(ctx, cam, [lerpW(0.02, 92), lerpW(0.98, 92), lerpW(0.98, 103), lerpW(0.02, 103)], 'rgba(20, 83, 45, 0.35)', '#14532d', 1.4);
          this.drawLine3D(ctx, cam, lerpW(0.02, 103.5), lerpW(0.98, 103.5), '#e2e8f0', 2.4);
          for (let bu = 0.06; bu <= 0.94; bu += 0.08) {
            this.drawLine3D(ctx, cam, lerpW(bu, 92), lerpW(bu, 103.5), '#14532d', 1.5);
            const fPt = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * bu, a[1] + 2, 105);
            if (fPt && fPt.cz > 24 && fPt.cz < 580 && Math.round(bu * 100) % 16 === 6) {
              ctx.fillStyle = '#d4af37';
              ctx.beginPath();
              ctx.arc(fPt.x, fPt.y, clamp((2.6 * this.focal) / fPt.cz, 1.4, 4.5), 0, Math.PI * 2);
              ctx.fill();
            }
          }
          // Potted tropical indoor palms along mezzanine balcony
          for (const pu of [0.14, 0.50, 0.86]) {
            this.drawPoly3D(ctx, cam, [lerpW(pu - 0.02, 92), lerpW(pu + 0.02, 92), lerpW(pu + 0.025, 100), lerpW(pu - 0.025, 100)], '#334155');
            this.drawPoly3D(ctx, cam, [lerpW(pu - 0.06, 108), lerpW(pu, 122), lerpW(pu + 0.06, 108)], '#15803d');
          }
          // Suspended sculptural Discoveries Caravel sail installation with crimson Order of Christ cross (Colombo DSCF4650.JPG)
          if (venue.id === 'site-centro-colombo-benfica' || isMall) {
            this.drawLine3D(ctx, cam, [380, 175, ceilZ], [380, 175, 118], '#d4af37', 1.8);
            this.drawPoly3D(ctx, cam, [[310, 178, 88], [362, 178, 88], [356, 170, 126], [318, 170, 122]], '#fef3c7', '#b45309', 1.4);
            this.drawPoly3D(ctx, cam, [[398, 178, 86], [452, 178, 86], [444, 170, 124], [404, 170, 120]], '#fef3c7', '#b45309', 1.4);
            // Crimson Cross of the Order of Christ emblem on main suspended caravel sail
            this.drawLine3D(ctx, cam, [336, 175, 96], [336, 175, 118], '#dc2626', 3.0);
            this.drawLine3D(ctx, cam, [324, 175, 107], [348, 175, 107], '#dc2626', 3.0);
            this.drawLine3D(ctx, cam, [424, 175, 94], [424, 175, 116], '#dc2626', 2.8);
            this.drawLine3D(ctx, cam, [412, 175, 105], [436, 175, 105], '#dc2626', 2.8);
          }
          // Diagonal moving atrium escalator with animated treads!
          this.drawPoly3D(ctx, cam, [lerpW(0.24, 38), lerpW(0.30, 38), lerpW(0.46, 92), lerpW(0.40, 92)], '#334155', '#94a3b8', 1.6);
          for (let stepI = 0; stepI < 6; stepI += 1) {
            const t = ((stepI / 6) + (animTime * 0.25)) % 1;
            const su = 0.26 + t * 0.16;
            const sz = 40 + t * 50;
            this.drawLine3D(ctx, cam, lerpW(su, sz), lerpW(su + 0.04, sz), '#facc15', 2.0);
          }
        } else if (isUniversity) {
          // Instituto Superior Tecnico (IST) / ULisboa: Green Chalkboard, Illuminated Pull-Down Projection Screen & Cork Notice Board!
          this.drawPoly3D(ctx, cam, [lerpW(0.06, 42), lerpW(0.42, 42), lerpW(0.42, 104), lerpW(0.06, 104)], '#14532d', '#78350f', 2.4);
          this.drawLine3D(ctx, cam, lerpW(0.06, 42), lerpW(0.42, 42), '#d6d3d1', 3);
          // Drawn white chalk sine wave on left chalkboard
          for (let i = 0; i < 8; i += 1) {
            const u0 = 0.22 + i * 0.02;
            const u1 = u0 + 0.02;
            this.drawLine3D(ctx, cam, lerpW(u0, 62 + Math.sin(i * 0.9) * 9), lerpW(u1, 62 + Math.sin((i + 1) * 0.9) * 9), '#fef08a', 1.7);
          }
          // Illuminated pull-down projection screen (Tecnico Lisboa PhD seminar room photo, IMG_8792.JPG)
          this.drawPoly3D(ctx, cam, [lerpW(0.44, 54), lerpW(0.76, 54), lerpW(0.76, 110), lerpW(0.44, 110)], '#f8fafc', '#334155', 2.2);
          this.drawPoly3D(ctx, cam, [lerpW(0.44, 102), lerpW(0.76, 102), lerpW(0.76, 110), lerpW(0.44, 110)], '#0284c7');
          const eqPt = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * 0.60, a[1] + 2, 105);
          if (eqPt && eqPt.cz < 560) {
            const sc = clamp(this.focal / eqPt.cz, 0.45, 1.2);
            ctx.save();
            ctx.fillStyle = '#f8fafc';
            ctx.font = `800 ${Math.max(6, Math.round(7.6 * sc))}px "Segoe UI", sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('TECNICO LISBOA - SEMINARIO', eqPt.x, eqPt.y);
            ctx.restore();
          }
          // Crisp engineering diagram bars on projection screen
          this.drawPoly3D(ctx, cam, [lerpW(0.49, 64), lerpW(0.55, 64), lerpW(0.55, 92), lerpW(0.49, 92)], '#0284c7');
          this.drawPoly3D(ctx, cam, [lerpW(0.57, 64), lerpW(0.63, 64), lerpW(0.63, 84), lerpW(0.57, 84)], '#0ea5e9');
          this.drawPoly3D(ctx, cam, [lerpW(0.65, 64), lerpW(0.71, 64), lerpW(0.71, 96), lerpW(0.65, 96)], '#1d4ed8');
          // Cork Campus Notice Board on right with pinned seminar flyers
          this.drawPoly3D(ctx, cam, [lerpW(0.78, 46), lerpW(0.95, 46), lerpW(0.95, 100), lerpW(0.78, 100)], '#b45309', '#451a03', 1.8);
          for (const [fu, fz, fc] of [[0.80, 78, '#fef9c3'], [0.88, 76, '#bae6fd'], [0.82, 54, '#bbf7d0'], [0.89, 56, '#fecdd3']]) {
            this.drawPoly3D(ctx, cam, [lerpW(fu, fz), lerpW(fu + 0.045, fz), lerpW(fu + 0.045, fz + 15), lerpW(fu, fz + 15)], fc);
          }
        } else if (isTheatre) {
          // Teatro Tivoli / Camoes: Gilded Proscenium Arch, Pleated Crimson Velvet Curtains & Warm Stage Footlights!
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 36), lerpW(0.92, 36), lerpW(0.92, 134), lerpW(0.08, 134)], '#1c0a0c', '#eab308', 3.0);
          // Center lit stage backdrop
          this.drawPoly3D(ctx, cam, [lerpW(0.24, 38), lerpW(0.76, 38), lerpW(0.76, 118), lerpW(0.24, 118)], '#fef3c7');
          // Left & right draped crimson velvet curtains + top pelmet valance
          this.drawPoly3D(ctx, cam, [lerpW(0.09, 38), lerpW(0.28, 38), lerpW(0.24, 132), lerpW(0.09, 132)], '#dc2626', '#991b1b', 1.4);
          this.drawPoly3D(ctx, cam, [lerpW(0.72, 38), lerpW(0.91, 38), lerpW(0.91, 132), lerpW(0.76, 132)], '#dc2626', '#991b1b', 1.4);
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 116), lerpW(0.92, 116), lerpW(0.92, 134), lerpW(0.08, 134)], '#b91c1c', '#facc15', 1.6);
          // Warm golden footlights along stage lip
          for (let lu = 0.22; lu <= 0.78; lu += 0.08) {
            this.drawPoly3D(ctx, cam, [lerpW(lu - 0.015, 38), lerpW(lu + 0.015, 38), lerpW(lu + 0.01, 44), lerpW(lu - 0.01, 44)], '#fde047');
          }
        } else if (isArena && isCampoPequeno) {
          // Campo Pequeno golden-ochre vaulted gallery bays, crimson-burgundy shop portals & circular red dining disc sign (DSCF0252.JPG)
          this.drawPoly3D(ctx, cam, [lerpW(0.04, 38), lerpW(0.96, 38), lerpW(0.96, 152), lerpW(0.04, 152)], '#e0c97f', '#9a6b3e', 1.4);
          // Dark crimson-burgundy gallery fascia band
          this.drawPoly3D(ctx, cam, [lerpW(0.04, 96), lerpW(0.96, 96), lerpW(0.96, 112), lerpW(0.04, 112)], '#271a18', '#7f1d1d', 1.2);
          for (const bu of [0.18, 0.50, 0.82]) {
            // Crimson-burgundy arched shop portals
            this.drawPoly3D(ctx, cam, [lerpW(bu - 0.11, 0), lerpW(bu + 0.11, 0), lerpW(bu + 0.11, 78), lerpW(bu, 92), lerpW(bu - 0.11, 78)], '#2b1d1b', '#7f1d1d', 2.4);
            this.drawPoly3D(ctx, cam, [lerpW(bu - 0.08, 6), lerpW(bu + 0.08, 6), lerpW(bu + 0.08, 70), lerpW(bu - 0.08, 70)], 'rgba(255, 224, 150, 0.34)', '#9f1239', 1.2);
          }
          // Circular hanging red dining disc sign
          const discPt = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * 0.28, a[1] + 6, 128);
          if (discPt && discPt.cz > 24 && discPt.cz < 580) {
            const dr = clamp((10 * this.focal) / discPt.cz, 5, 20);
            ctx.fillStyle = '#b91c1c';
            ctx.beginPath();
            ctx.arc(discPt.x, discPt.y, dr, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(1.2, dr * 0.14);
            ctx.beginPath();
            ctx.moveTo(discPt.x - dr * 0.25, discPt.y - dr * 0.4);
            ctx.lineTo(discPt.x - dr * 0.25, discPt.y + dr * 0.4);
            ctx.moveTo(discPt.x + dr * 0.25, discPt.y - dr * 0.4);
            ctx.lineTo(discPt.x + dr * 0.25, discPt.y + dr * 0.4);
            ctx.stroke();
          }
        } else if (isArena) {
          // MEO Arena / Campo Pequeno: Pulsing Concert LED Stage Wall, Equalizer Bars & Sweeping Laser Beams!
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 38), lerpW(0.92, 38), lerpW(0.92, 138), lerpW(0.08, 138)], '#090d16', '#a855f7', 2.4);
          const eqCols = ['#ec4899', '#8b5cf6', '#06b6d4', '#22c55e', '#facc15', '#f97316'];
          for (let bi = 0; bi < 14; bi += 1) {
            const bu = 0.12 + bi * 0.054;
            const bh = 18 + Math.abs(Math.sin(animTime * 4.5 + bi * 0.7)) * 68;
            this.drawPoly3D(ctx, cam, [lerpW(bu, 42), lerpW(bu + 0.04, 42), lerpW(bu + 0.04, 42 + bh), lerpW(bu, 42 + bh)], eqCols[bi % eqCols.length]);
          }
          // Sweeping concert laser beams from stage truss
          const sweep = Math.sin(animTime * 2.2) * 0.16;
          this.drawLine3D(ctx, cam, lerpW(0.3, 136), lerpW(0.18 + sweep, 40), '#22d3ee', 2.2);
          this.drawLine3D(ctx, cam, lerpW(0.7, 136), lerpW(0.82 - sweep, 40), '#f472b6', 2.2);
        } else if (isMarket) {
          // Mercado da Ribeira / Alvalade / Arroios: Striped Green-and-White Stall Awnings & Fresh Produce Crates!
          for (let s = 0; s < 8; s += 1) {
            const su = 0.06 + s * 0.11;
            this.drawPoly3D(ctx, cam, [lerpW(su, 92), lerpW(su + 0.105, 92), lerpW(su + 0.105, 112), lerpW(su, 112)], s % 2 === 0 ? '#16a34a' : '#ffffff', '#14532d', 1);
          }
          const crateCols = ['#f97316', '#dc2626', '#eab308', '#22c55e'];
          for (let ci = 0; ci < 6; ci += 1) {
            const cu = 0.09 + ci * 0.135;
            this.drawPoly3D(ctx, cam, [lerpW(cu, 42), lerpW(cu + 0.11, 42), lerpW(cu + 0.11, 72), lerpW(cu, 72)], '#78350f', '#451a03', 1.2);
            this.drawPoly3D(ctx, cam, [lerpW(cu + 0.01, 56), lerpW(cu + 0.10, 56), lerpW(cu + 0.10, 74), lerpW(cu + 0.01, 74)], crateCols[ci % crateCols.length]);
          }
        } else if (isLibrary) {
          // Biblioteca Nacional / Culturgest: Tall Grand Reading-Room Oak Book Stacks (5 tiers)
          for (let shelf = 0; shelf < 5; shelf += 1) {
            const sz = 40 + shelf * 20;
            this.drawPoly3D(ctx, cam, [lerpW(0.05, sz), lerpW(0.95, sz), lerpW(0.95, sz + 3), lerpW(0.05, sz + 3)], '#451a03');
            const bookCols = ['#7f1d1d', '#1e3a8a', '#14532d', '#92400e', '#581c87', '#334155'];
            for (let bIdx = 0; bIdx < 18; bIdx += 1) {
              const bu0 = 0.06 + bIdx * 0.049;
              this.drawPoly3D(ctx, cam, [lerpW(bu0, sz + 3), lerpW(bu0 + 0.04, sz + 3), lerpW(bu0 + 0.04, sz + 17), lerpW(bu0, sz + 17)], bookCols[(bIdx + shelf) % bookCols.length]);
            }
          }
        } else if (isGarden) {
          // Estufa Fria / Gulbenkian / Park Pavilion: Glasshouse Conservatory Windows, Tree Ferns & Bloomingbeds!
          this.drawPoly3D(ctx, cam, [lerpW(0.05, 38), lerpW(0.95, 38), lerpW(0.95, 132), lerpW(0.05, 132)], '#dcfce7', '#166534', 2);
          for (const pu of [0.14, 0.30, 0.50, 0.70, 0.86]) {
            this.drawLine3D(ctx, cam, lerpW(pu, 38), lerpW(pu, 98), '#78350f', 4);
            this.drawPoly3D(ctx, cam, [lerpW(pu - 0.07, 86), lerpW(pu, 122), lerpW(pu + 0.07, 86)], '#16a34a');
            this.drawPoly3D(ctx, cam, [lerpW(pu - 0.05, 40), lerpW(pu + 0.05, 40), lerpW(pu + 0.04, 54), lerpW(pu - 0.04, 54)], pu > 0.4 ? '#a855f7' : '#ec4899');
          }
        } else if (isScience) {
          // Pavilhao do Conhecimento: Interactive Space & Planetarium Mural with Ringed Saturn & Orbit Tracks!
          this.drawPoly3D(ctx, cam, [lerpW(0.06, 40), lerpW(0.94, 40), lerpW(0.94, 118), lerpW(0.06, 118)], '#0f172a', '#f97316', 2.4);
          const satPt = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * 0.5, a[1] + 2, 82);
          if (satPt && satPt.cz < 520) {
            const sr = clamp((16 * this.focal) / satPt.cz, 7, 28);
            ctx.save();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = Math.max(2, sr * 0.22);
            ctx.beginPath();
            ctx.ellipse(satPt.x, satPt.y, sr * 2.1, sr * 0.55, -0.22, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.arc(satPt.x, satPt.y, sr, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        } else if (isStation) {
          // Gare do Oriente / Santa Apolonia: Arched Railway Concourse Glass + Split-Flap COMBOIOS CP Departure Board!
          this.drawPoly3D(ctx, cam, [lerpW(0.06, 40), lerpW(0.52, 40), lerpW(0.52, 132), lerpW(0.06, 132)], '#bae6fd', '#334155', 2);
          // Sleek Alfa Pendular train nose parked at platform
          this.drawPoly3D(ctx, cam, [lerpW(0.14, 42), lerpW(0.44, 42), lerpW(0.42, 88), lerpW(0.16, 88)], '#e2e8f0', '#dc2626', 2);
          this.drawPoly3D(ctx, cam, [lerpW(0.18, 66), lerpW(0.40, 66), lerpW(0.39, 80), lerpW(0.19, 80)], '#0f172a');
          // Split-flap Comboios de Portugal departure board
          this.drawPoly3D(ctx, cam, [lerpW(0.56, 46), lerpW(0.95, 46), lerpW(0.95, 122), lerpW(0.56, 122)], '#0f172a', '#eab308', 2);
          const cpPt = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * 0.755, a[1] + 2, 108);
          if (cpPt && cpPt.cz < 500) {
            const sc = clamp(this.focal / cpPt.cz, 0.5, 1.3);
            ctx.save();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fde047';
            ctx.font = `800 ${Math.max(7, Math.round(8.5 * sc))}px monospace`;
            ctx.fillText('PARTIDAS CP - COMBOIOS DE PORTUGAL', cpPt.x, cpPt.y);
            ['AP 123  PORTO CAMPANHA  LINHA 2', 'IC 511  FARO / ALGARVE  LINHA 4', 'U  402  SINTRA          LINHA 1', 'IR 814  COIMBRA-B       LINHA 3'].forEach((r, idx) => {
              ctx.fillStyle = idx === 0 ? '#4ade80' : '#f8fafc';
              ctx.fillText(r, cpPt.x, cpPt.y + (12 + idx * 11) * sc);
            });
            ctx.restore();
          }
        } else if (isPalace) {
          // Palacio Fronteira / Baldaya: Cobalt-Blue Narrative Azulejo Panels & Gilded Noble Portraits!
          for (const u of [0.18, 0.5, 0.82]) {
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.11, 44), lerpW(u + 0.11, 44), lerpW(u + 0.11, 108), lerpW(u - 0.11, 108)], '#dbeafe', '#d97706', 2.4);
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.08, 52), lerpW(u + 0.08, 52), lerpW(u + 0.08, 98), lerpW(u - 0.08, 98)], '#1d4ed8');
          }
        } else if (isMarinha) {
          // Museu de Marinha: Deep maritime navy gallery wall, framed 16th c. Portolan charts,
          // gilded 18th c. Galeota Real (Royal Barge) with crimson canopy & oars, and illuminated Caravela showcase!
          this.drawPoly3D(ctx, cam, [lerpW(0.04, 34), lerpW(0.96, 34), lerpW(0.96, 138), lerpW(0.04, 138)], '#162b4d', '#ca8a04', 2.0);
          // Framed antique Portolan maritime charts & golden armillary emblem
          for (const cu of [0.18, 0.82]) {
            this.drawPoly3D(ctx, cam, [lerpW(cu - 0.11, 68), lerpW(cu + 0.11, 68), lerpW(cu + 0.11, 124), lerpW(cu - 0.11, 124)], '#efe4c8', '#b45309', 2.2);
            this.drawLine3D(ctx, cam, lerpW(cu - 0.08, 76), lerpW(cu + 0.08, 114), '#1d4ed8', 1.4);
            this.drawLine3D(ctx, cam, lerpW(cu - 0.08, 110), lerpW(cu + 0.08, 82), '#dc2626', 1.2);
          }
          // Centerpiece gilded 18th-century Galeota Real (Royal Barge) hull with crimson velvet canopy
          this.drawPoly3D(ctx, cam, [lerpW(0.30, 38), lerpW(0.70, 38), lerpW(0.74, 56), lerpW(0.26, 56)], '#ca8a04', '#422006', 2.0);
          this.drawPoly3D(ctx, cam, [lerpW(0.38, 56), lerpW(0.62, 56), lerpW(0.60, 82), lerpW(0.40, 82)], '#991b1b', '#eab308', 1.6);
          // Curved gilded royal oars radiating downward along the barge hull
          for (let oi = 0; oi < 8; oi += 1) {
            const ou = 0.34 + oi * 0.046;
            this.drawLine3D(ctx, cam, lerpW(ou, 48), lerpW(ou - 0.02, 24), '#fde047', 1.5);
          }
          // Illuminated glass showcase on upper center displaying 3-masted Portuguese Caravela
          this.drawPoly3D(ctx, cam, [lerpW(0.36, 92), lerpW(0.64, 92), lerpW(0.64, 130), lerpW(0.36, 130)], '#0c4a6e', '#bae6fd', 1.5);
          this.drawPoly3D(ctx, cam, [lerpW(0.42, 98), lerpW(0.58, 98), lerpW(0.56, 105), lerpW(0.44, 105)], '#78350f');
          for (const mu of [0.46, 0.54]) {
            this.drawPoly3D(ctx, cam, [lerpW(mu - 0.025, 106), lerpW(mu + 0.025, 106), lerpW(mu + 0.02, 124), lerpW(mu - 0.02, 124)], '#f8fafc', '#cbd5e1', 0.8);
            this.drawLine3D(ctx, cam, lerpW(mu, 109), lerpW(mu, 121), '#dc2626', 1.8);
            this.drawLine3D(ctx, cam, lerpW(mu - 0.014, 115), lerpW(mu + 0.014, 115), '#dc2626', 1.6);
          }
          // Gallery header banner
          const marPt = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * 0.5, a[1] + 2, 136);
          if (marPt && marPt.cz < 580) {
            const sc = clamp(this.focal / marPt.cz, 0.45, 1.2);
            ctx.save();
            ctx.fillStyle = '#fde047';
            ctx.font = `800 ${Math.max(7, Math.round(8.8 * sc))}px Georgia, serif`;
            ctx.textAlign = 'center';
            ctx.fillText('MUSEU DE MARINHA  •  GALEOTAS REAIS', marPt.x, marPt.y);
            ctx.restore();
          }
        } else if (isMuseum && isCasteloMuseum) {
          // Castelo de Sao Jorge Nucleo Museologico: illuminated white archaeological vitrines + 17th c. cobalt-blue azulejo panel (DSCF1038, DSCF1045, DSCF1048)
          for (const vu of [0.22, 0.50]) {
            this.drawPoly3D(ctx, cam, [lerpW(vu - 0.12, 34), lerpW(vu + 0.12, 34), lerpW(vu + 0.12, 92), lerpW(vu - 0.12, 92)], '#f8fafc', '#94a3b8', 1.6);
            this.drawPoly3D(ctx, cam, [lerpW(vu - 0.10, 42), lerpW(vu + 0.10, 42), lerpW(vu + 0.10, 86), lerpW(vu - 0.10, 86)], 'rgba(224, 242, 254, 0.65)', '#cbd5e1', 1.0);
            // Illuminated Islamic pottery bowls & ceramic shards
            for (const sox of [-0.055, 0, 0.055]) {
              this.drawPoly3D(ctx, cam, [lerpW(vu + sox - 0.018, 48), lerpW(vu + sox + 0.018, 48), lerpW(vu + sox + 0.012, 60), lerpW(vu + sox - 0.012, 60)], '#b48a5c', '#5c4033', 0.7);
              this.drawPoly3D(ctx, cam, [lerpW(vu + sox - 0.016, 68), lerpW(vu + sox + 0.016, 68), lerpW(vu + sox + 0.012, 78), lerpW(vu + sox - 0.012, 78)], '#9e7f5a', '#4a3525', 0.7);
            }
          }
          // Framed 17th-century cobalt-blue & white antique azulejo panel with scalloped border & bird/floral tiles (DSCF1048)
          this.drawPoly3D(ctx, cam, [lerpW(0.68, 42), lerpW(0.94, 42), lerpW(0.94, 98), lerpW(0.68, 98)], '#ffffff', '#64748b', 1.6);
          for (let row = 0; row < 3; row += 1) {
            const tz0 = 48 + row * 15;
            for (let col = 0; col < 5; col += 1) {
              const tu0 = 0.70 + col * 0.044;
              this.drawPoly3D(ctx, cam, [lerpW(tu0, tz0), lerpW(tu0 + 0.038, tz0), lerpW(tu0 + 0.038, tz0 + 13), lerpW(tu0, tz0 + 13)], '#f8fafc', '#1e3a8a', 0.9);
              this.drawPoly3D(ctx, cam, [lerpW(tu0 + 0.008, tz0 + 3), lerpW(tu0 + 0.030, tz0 + 3), lerpW(tu0 + 0.019, tz0 + 10)], '#1d4ed8');
            }
          }
        } else if (isMuseum) {
          // Spotlit Museum Gallery Wall with Large Framed Modernist & Maritime Canvases
          const artCols = ['#0284c7', '#dc2626', '#d97706'];
          [0.2, 0.5, 0.8].forEach((u, idx) => {
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.11, 48), lerpW(u + 0.11, 48), lerpW(u + 0.11, 102), lerpW(u - 0.11, 102)], '#fafaf9', '#1e293b', 2.0);
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.08, 55), lerpW(u + 0.08, 55), lerpW(u + 0.08, 95), lerpW(u - 0.08, 95)], artCols[idx]);
          });
        } else if (isSupermarket && smBrand) {
          // Authentic Portuguese Supermarket Back Wall: Brand Header, Real Logo Lightbox, Real Store Photos & Chilled Dairy/Drinks Coolers
          const logoImg = getSupermarketImage(smBrand.key, 'logo');
          const storeImg = getSupermarketImage(smBrand.key, 'store');
          this.drawPoly3D(ctx, cam, [lerpW(0, 92), lerpW(1, 92), lerpW(1, 132), lerpW(0, 132)], smBrand.primary, smBrand.dark, 1.4);
          this.drawPoly3D(ctx, cam, [lerpW(0, 88), lerpW(1, 88), lerpW(1, 92), lerpW(0, 92)], smBrand.accent);
          const paintWallImage = (u0, u1, z0, z1, img, mode, fallbackFill, fallbackText) => {
            const pts = this.drawPoly3D(ctx, cam, [lerpW(u0, z0), lerpW(u1, z0), lerpW(u1, z1), lerpW(u0, z1)], fallbackFill, '#1e293b', 1.4);
            if (!pts || pts.length < 3) return;
            let minX = pts[0].x, maxX = pts[0].x, minY = pts[0].y, maxY = pts[0].y;
            for (let i = 1; i < pts.length; i += 1) {
              if (pts[i].x < minX) minX = pts[i].x;
              if (pts[i].x > maxX) maxX = pts[i].x;
              if (pts[i].y < minY) minY = pts[i].y;
              if (pts[i].y > maxY) maxY = pts[i].y;
            }
            const rw = maxX - minX, rh = maxY - minY;
            if (rw < 10 || rh < 8) return;
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
            ctx.closePath();
            ctx.clip();
            if (img) {
              if (mode === 'cover') drawImageCover(ctx, img, minX, minY, rw, rh);
              else drawImageContain(ctx, img, minX + 4, minY + 3, rw - 8, rh - 6);
            } else if (fallbackText) {
              ctx.fillStyle = smBrand.logoBg === '#000000' ? '#ffffff' : smBrand.primary;
              ctx.font = `800 ${clamp(Math.round(rh * 0.45), 9, 20)}px "Segoe UI", sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(fallbackText, minX + rw * 0.5, minY + rh * 0.5);
            }
            ctx.restore();
          };
          paintWallImage(0.31, 0.69, 95, 129, logoImg, 'contain', smBrand.logoBg, smBrand.label);
          paintWallImage(0.04, 0.27, 42, 85, storeImg, 'cover', '#e2e8f0', null);
          paintWallImage(0.73, 0.96, 42, 85, storeImg, 'cover', '#e2e8f0', null);
          this.drawPoly3D(ctx, cam, [lerpW(0.31, 20), lerpW(0.69, 20), lerpW(0.69, 82), lerpW(0.31, 82)], '#dbeafe', '#334155', 1.6);
          const bottleCols = ['#ef4444', '#f59e0b', '#22c55e', '#0284c7', '#f8fafc', '#16a34a'];
          for (let row = 0; row < 3; row += 1) {
            const rz = 26 + row * 18;
            this.drawLine3D(ctx, cam, lerpW(0.32, rz), lerpW(0.68, rz), '#475569', 1.6);
            for (let bi = 0; bi < 10; bi += 1) {
              const bu = 0.34 + bi * 0.033;
              this.drawPoly3D(ctx, cam, [lerpW(bu, rz + 1), lerpW(bu + 0.022, rz + 1), lerpW(bu + 0.022, rz + 13), lerpW(bu, rz + 13)], bottleCols[(bi + row * 2) % bottleCols.length]);
            }
          }
        } else if (isBrasileira) {
          // Iconic 1905 Cafe A Brasileira beveled brass-framed wall mirrors reflecting warm amber light streaks
          for (const u of [0.2, 0.5, 0.8]) {
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.11, 48), lerpW(u + 0.11, 48), lerpW(u + 0.11, 102), lerpW(u - 0.11, 102)], '#3a2a1e', '#d4af37', 2.4);
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.088, 52), lerpW(u + 0.088, 52), lerpW(u + 0.088, 98), lerpW(u - 0.088, 98)], '#524438');
            this.drawLine3D(ctx, cam, lerpW(u - 0.06, 56), lerpW(u + 0.04, 94), 'rgba(255, 224, 150, 0.48)', 2.4);
            this.drawLine3D(ctx, cam, lerpW(u - 0.01, 56), lerpW(u + 0.07, 86), 'rgba(255, 246, 210, 0.28)', 1.4);
          }
        } else {
          // Framed Lisbon azulejo panels, mirrors, or boutique shelves on back wall
          for (const u of [0.2, 0.5, 0.8]) {
            this.drawPoly3D(
              ctx,
              cam,
              [lerpW(u - 0.1, 52), lerpW(u + 0.1, 52), lerpW(u + 0.1, 98), lerpW(u - 0.1, 98)],
              layout === 'cafe' ? '#fef3c7' : '#e8f1fa',
              '#b45309',
              1.6
            );
          }
        }

        // Venue Name Plaque mounted high on back wall (skip for supermarkets so real brand logo lightbox stays unobstructed)
        const np = this.projectWorldPt(cam, 380, yMin + 1, isCathedral ? 82 : 112);
        if (!isSupermarket && !isHardRock && np && np.cz > 24) {
          const fs = clamp(Math.round((11 * this.focal) / np.cz), 9, 17);
          ctx.save();
          ctx.font = `700 ${fs}px Georgia, serif`;
          const txt = venue.name.toUpperCase();
          const tw = ctx.measureText(txt).width + 20;
          const th = fs + 10;
          drawRoundedRect(ctx, np.x - tw * 0.5, np.y - th * 0.5, tw, th, 5);
          ctx.fillStyle = 'rgba(18, 34, 56, 0.88)';
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(txt, np.x, np.y + fs * 0.34);
          ctx.restore();
        }
      } else if (wallKind === 'south') {
        // Exit doorway back to sunlit Lisboa street!
        const exitPoly = this.drawPoly3D(
          ctx,
          cam,
          [[332, yMax - 1, 0], [428, yMax - 1, 0], [428, yMax - 1, 66], [332, yMax - 1, 66]],
          nearbyInteraction?.type === 'exit' ? '#d97706' : '#5a351e',
          '#fde047',
          2
        );
        this.drawPoly3D(ctx, cam, [[344, yMax - 1.5, 42], [416, yMax - 1.5, 42], [416, yMax - 1.5, 60], [344, yMax - 1.5, 60]], isEvening ? '#1e293b' : isGolden ? '#fde68a' : '#bae6fd');
        if (isHardRock) {
          // Twin cast-brass electric guitar door handles inside the exit glass doors (IMG00272)
          for (const side of [-1, 1]) {
            const hx = 380 + side * 10;
            this.drawPoly3D(ctx, cam, [[hx - 4, yMax - 1.8, 18], [hx + 4, yMax - 1.8, 18], [hx + 4.5, yMax - 1.8, 28], [hx - 4.5, yMax - 1.8, 28]], '#ca8a04', '#fef08a', 0.9);
            this.drawLine3D(ctx, cam, [hx, yMax - 2.0, 28], [hx, yMax - 2.0, 44], '#eab308', 2.4);
          }
        }
        // Flanking street-facing storefront windows looking out to real time-of-day Lisboa
        if (!isBar && !isHardRock && !isAquarium && !isTheatre && !isArena) {
          drawWindowView3D([[122, yMax - 1.2, 42], [274, yMax - 1.2, 42], [274, yMax - 1.2, 98], [122, yMax - 1.2, 98]], isUniversity);
          drawWindowView3D([[486, yMax - 1.2, 42], [638, yMax - 1.2, 42], [638, yMax - 1.2, 98], [486, yMax - 1.2, 98]], isUniversity);
        }
        if (exitPoly) this.lastHitTargets.push({ kind: 'exit-venue', poly: exitPoly });
        const ep = this.projectWorldPt(cam, 380, yMax - 2, 74);
        if (ep) {
          ctx.save();
          ctx.font = '700 11px "Segoe UI", sans-serif';
          const tw = 116;
          drawRoundedRect(ctx, ep.x - tw * 0.5, ep.y - 10, tw, 20, 5);
          ctx.fillStyle = '#0f5c52';
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText('EXIT TO STREET [E]', ep.x, ep.y + 4);
          ctx.restore();
        }
      } else {
        // Side wall decorative frames / jellyfish tanks / mall balconies / library shelves / windows
        if (isHardRock) {
          if (wallKind === 'west') {
            // Curved cream-and-mahogany Art Deco mezzanine balcony (IMG00260), staircase (IMG00269) & Soulfly 1998 signed football (IMG00263)
            this.drawPoly3D(ctx, cam, [lerpW(0.24, 86), lerpW(0.98, 86), lerpW(0.98, 114), lerpW(0.24, 114)], '#dfd6c5', '#5c3826', 1.4);
            this.drawPoly3D(ctx, cam, [lerpW(0.24, 114), lerpW(0.98, 114), lerpW(0.98, 128), lerpW(0.24, 128)], 'rgba(186, 230, 253, 0.24)', '#b48a3e', 1.2);
            this.drawLine3D(ctx, cam, lerpW(0.24, 128), lerpW(0.98, 128), '#6b4226', 3.0);
            for (const su of [0.36, 0.56, 0.76, 0.90]) {
              const dp = this.projectWorldPt(cam, ...lerpW(su, 100));
              if (dp && dp.cz > 20 && dp.cz < 640) {
                const dr = clamp((6.5 * this.focal) / dp.cz, 3, 14);
                ctx.fillStyle = '#f5ecd7';
                ctx.beginPath();
                ctx.arc(dp.x, dp.y, dr, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath();
                ctx.arc(dp.x, dp.y, dr * 0.45, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            for (let si = 0; si < 9; si += 1) {
              const sz = 6 + si * 9;
              const su0 = 0.04 + si * 0.022;
              this.drawPoly3D(ctx, cam, [lerpW(su0, sz), lerpW(su0 + 0.09, sz), lerpW(su0 + 0.09, sz + 3.2), lerpW(su0, sz + 3.2)], '#1e1916', '#f8fafc', 1.0);
            }
            this.drawLine3D(ctx, cam, lerpW(0.04, 24), lerpW(0.24, 102), '#cbd5e1', 2.4);
            this.drawPoly3D(ctx, cam, [lerpW(0.32, 42), lerpW(0.45, 42), lerpW(0.45, 72), lerpW(0.32, 72)], '#581c2c', '#b48a3e', 2.0);
            const fbPt = this.projectWorldPt(cam, ...lerpW(0.385, 57));
            if (fbPt && fbPt.cz > 20 && fbPt.cz < 620) {
              const fr = clamp((8.2 * this.focal) / fbPt.cz, 3.5, 16);
              ctx.fillStyle = '#f8fafc';
              ctx.beginPath();
              ctx.arc(fbPt.x, fbPt.y, fr, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#18181b';
              ctx.beginPath();
              ctx.arc(fbPt.x, fbPt.y, fr * 0.36, 0, Math.PI * 2);
              ctx.fill();
            }
            for (const pu of [0.54, 0.72, 0.88]) {
              this.drawPoly3D(ctx, cam, [lerpW(pu - 0.06, 134), lerpW(pu + 0.06, 134), lerpW(pu + 0.06, 158), lerpW(pu - 0.06, 158)], '#fef3c7', '#b48a3e', 1.4);
              this.drawPoly3D(ctx, cam, [lerpW(pu - 0.04, 138), lerpW(pu + 0.04, 138), lerpW(pu + 0.04, 154), lerpW(pu - 0.04, 154)], '#3b2319');
            }
          } else {
            // East Memorabilia Gallery Wall (IMG00267, IMG00270, IMG00271)
            for (const pu of [0.06, 0.32, 0.62, 0.92]) {
              this.drawPoly3D(ctx, cam, [lerpW(pu - 0.018, 0), lerpW(pu + 0.018, 0), lerpW(pu + 0.018, ceilZ - 8), lerpW(pu - 0.018, ceilZ - 8)], '#22130e', '#5c3826', 0.8);
            }
            this.drawPoly3D(ctx, cam, [lerpW(0.11, 52), lerpW(0.26, 52), lerpW(0.26, 128), lerpW(0.11, 128)], '#fef3c7', '#b48a3e', 2.0);
            this.drawPoly3D(ctx, cam, [lerpW(0.14, 60), lerpW(0.23, 60), lerpW(0.23, 82), lerpW(0.14, 82)], '#15803d', '#052e16', 1.0);
            this.drawLine3D(ctx, cam, lerpW(0.185, 80), lerpW(0.185, 118), '#1c1917', 2.6);
            this.drawPoly3D(ctx, cam, [lerpW(0.38, 40), lerpW(0.56, 40), lerpW(0.56, 126), lerpW(0.38, 126)], '#f5ecd7', '#b48a3e', 2.2);
            this.drawPoly3D(ctx, cam, [lerpW(0.41, 48), lerpW(0.53, 48), lerpW(0.53, 98), lerpW(0.41, 98)], '#4e2f1a', '#29150b', 1.0);
            this.drawPoly3D(ctx, cam, [lerpW(0.43, 94), lerpW(0.51, 94), lerpW(0.50, 112), lerpW(0.44, 112)], '#6b4226', '#fef08a', 0.8);
            this.drawPoly3D(ctx, cam, [lerpW(0.68, 86), lerpW(0.86, 86), lerpW(0.86, 124), lerpW(0.68, 124)], '#291810', '#d4a74a', 2.0);
            const cymPt = this.projectWorldPt(cam, ...lerpW(0.77, 105));
            if (cymPt && cymPt.cz > 20 && cymPt.cz < 620) {
              const cr = clamp((9.2 * this.focal) / cymPt.cz, 4, 18);
              ctx.fillStyle = '#eab308';
              ctx.beginPath();
              ctx.arc(cymPt.x, cymPt.y, cr, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#78350f';
              ctx.beginPath();
              ctx.arc(cymPt.x, cymPt.y, cr * 0.22, 0, Math.PI * 2);
              ctx.fill();
            }
            this.drawPoly3D(ctx, cam, [lerpW(0.69, 44), lerpW(0.85, 44), lerpW(0.85, 76), lerpW(0.69, 76)], '#18181b', '#d4a74a', 1.8);
            this.drawPoly3D(ctx, cam, [lerpW(0.72, 60), lerpW(0.82, 60), lerpW(0.82, 72), lerpW(0.72, 72)], '#e2e8f0');
            this.drawPoly3D(ctx, cam, [lerpW(0.72, 48), lerpW(0.755, 48), lerpW(0.755, 57), lerpW(0.72, 57)], '#dc2626');
            this.drawPoly3D(ctx, cam, [lerpW(0.785, 48), lerpW(0.82, 48), lerpW(0.82, 57), lerpW(0.785, 57)], '#2563eb');
          }
        } else if (isAquarium) {
          if (wallKind === 'west') {
            // Antarctic Magellanic Penguin Habitat (Oceanario DSCF0786.JPG): striated basalt cliff, pale rocky shelf, turquoise splash pool & 3 Magellanic penguins
            this.drawPoly3D(ctx, cam, [lerpW(0.08, 36), lerpW(0.92, 36), lerpW(0.92, 128), lerpW(0.08, 128)], '#334155', '#0f172a', 2.0);
            for (const cu of [0.22, 0.42, 0.62, 0.8]) {
              this.drawLine3D(ctx, cam, lerpW(cu, 44), lerpW(cu - 0.04, 124), '#1e293b', 2.6);
            }
            this.drawPoly3D(ctx, cam, [lerpW(0.08, 36), lerpW(0.92, 36), lerpW(0.92, 56), lerpW(0.08, 56)], '#cbd5e1', '#64748b', 1.2);
            this.drawPoly3D(ctx, cam, [lerpW(0.08, 36), lerpW(0.92, 36), lerpW(0.92, 43), lerpW(0.08, 43)], '#0ea5e9');
            for (const pu of [0.28, 0.50, 0.72]) {
              const pPt = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * pu, a[1] + (b[1] - a[1]) * pu, 64);
              if (pPt && pPt.cz > 24 && pPt.cz < 540) {
                const ps = clamp(this.focal / pPt.cz, 0.4, 1.35);
                // Black back & flippers
                ctx.fillStyle = '#0f172a';
                ctx.beginPath();
                ctx.ellipse(pPt.x, pPt.y, 6.2 * ps, 11.5 * ps, 0, 0, Math.PI * 2);
                ctx.fill();
                // Crisp white belly
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath();
                ctx.ellipse(pPt.x + 1.2 * ps, pPt.y + 1.5 * ps, 4.1 * ps, 8.6 * ps, 0, 0, Math.PI * 2);
                ctx.fill();
                // Subtle pink neck patch & red wing band
                ctx.fillStyle = '#f9a8d4';
                ctx.fillRect(pPt.x - 2.6 * ps, pPt.y - 7.8 * ps, 4.2 * ps, 2.1 * ps);
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(pPt.x - 5.2 * ps, pPt.y - 1.5 * ps, 2.2 * ps, 1.6 * ps);
              }
            }
          } else {
            // North Atlantic Puffin Sea-Cave Habitat (Oceanario DSCF1862.JPG): mossy coastal rock, dark cave arch, reflective tide pool, perched puffins & compact jellyfish cylinder
            this.drawPoly3D(ctx, cam, [lerpW(0.06, 36), lerpW(0.72, 36), lerpW(0.72, 128), lerpW(0.06, 128)], '#44403c', '#1c1917', 2.0);
            this.drawPoly3D(ctx, cam, [lerpW(0.08, 108), lerpW(0.70, 108), lerpW(0.68, 128), lerpW(0.10, 128)], '#4d7c0f');
            // Mysterious dark sea-cave arch
            this.drawPoly3D(ctx, cam, [lerpW(0.24, 46), lerpW(0.54, 46), lerpW(0.52, 92), lerpW(0.39, 102), lerpW(0.26, 92)], '#090d16');
            // Shimmering dark teal tide pool with golden-white ripples
            this.drawPoly3D(ctx, cam, [lerpW(0.06, 36), lerpW(0.72, 36), lerpW(0.72, 48), lerpW(0.06, 48)], '#0d3b46');
            this.drawLine3D(ctx, cam, lerpW(0.18, 41), lerpW(0.46, 41), 'rgba(254, 240, 138, 0.52)', 1.4);
            // Perched Atlantic puffins on sunlit rock shelf
            for (const pu of [0.16, 0.61]) {
              const pp = this.projectWorldPt(cam, a[0] + (b[0] - a[0]) * pu, a[1] + (b[1] - a[1]) * pu, 58);
              if (pp && pp.cz > 24 && pp.cz < 540) {
                const ps = clamp(this.focal / pp.cz, 0.35, 1.2);
                ctx.fillStyle = '#0f172a';
                ctx.beginPath();
                ctx.ellipse(pp.x, pp.y, 4 * ps, 6.2 * ps, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#f8fafc';
                ctx.fillRect(pp.x - 2 * ps, pp.y - 2 * ps, 4 * ps, 5 * ps);
                ctx.fillStyle = '#f97316';
                ctx.fillRect(pp.x + 2 * ps, pp.y - 4.8 * ps, 3.2 * ps, 2.0 * ps);
              }
            }
            // Compact glowing bioluminescent jellyfish cylinder beside cave
            this.drawPoly3D(ctx, cam, [lerpW(0.78, 36), lerpW(0.94, 36), lerpW(0.94, 126), lerpW(0.78, 126)], '#082f49', '#38bdf8', 1.8);
            const jz = 64 + Math.sin(animTime * 2.0) * 16;
            this.drawPoly3D(ctx, cam, [lerpW(0.82, jz), lerpW(0.90, jz), lerpW(0.88, jz + 12), lerpW(0.84, jz + 12)], '#f0abfc');
          }
        } else if (isMall) {
          // Side-wall mall storefronts + upper mezzanine glass walkway
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 84), lerpW(0.92, 84), lerpW(0.92, 92), lerpW(0.08, 92)], '#cbd5e1');
          this.drawPoly3D(ctx, cam, [lerpW(0.08, 92), lerpW(0.92, 92), lerpW(0.92, 104), lerpW(0.08, 104)], 'rgba(125, 211, 252, 0.4)', '#0284c7', 1);
          for (const [u, col] of [[0.28, '#38bdf8'], [0.72, '#fb7185']]) {
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.14, 38), lerpW(u + 0.14, 38), lerpW(u + 0.14, 80), lerpW(u - 0.14, 80)], '#f8fafc', col, 1.6);
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.14, 96), lerpW(u + 0.14, 96), lerpW(u + 0.14, 138), lerpW(u - 0.14, 138)], '#ffffff', col, 1.4);
          }
        } else if (isZoo) {
          // Botanical Lisbon Zoo side windows overlooking palms & warm terracotta savanna walkways
          for (const u of [0.28, 0.72]) {
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.14, 42), lerpW(u + 0.14, 42), lerpW(u + 0.14, 108), lerpW(u - 0.14, 108)], '#d1fae5', '#15803d', 1.8);
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.14, 42), lerpW(u + 0.14, 42), lerpW(u + 0.14, 62), lerpW(u - 0.14, 62)], '#d99b52');
            this.drawLine3D(ctx, cam, lerpW(u, 42), lerpW(u, 88), '#78350f', 2.8);
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.08, 82), lerpW(u, 102), lerpW(u + 0.08, 82)], '#15803d');
          }
        } else if (isUniversity) {
          // IST Tecnico Lisboa dark-framed horizontal Venetian blinds over side windows (July 2019 photo)
          for (const u of [0.28, 0.72]) {
            drawWindowView3D([lerpW(u - 0.14, 46), lerpW(u + 0.14, 46), lerpW(u + 0.14, 96), lerpW(u - 0.14, 96)], true);
          }
        } else if (isSupermarket && smBrand) {
          // Stocked supermarket grocery aisle shelving rows along both side walls!
          this.drawPoly3D(ctx, cam, [lerpW(0.05, 16), lerpW(0.95, 16), lerpW(0.95, 102), lerpW(0.05, 102)], '#e2e8f0', '#64748b', 1.4);
          this.drawPoly3D(ctx, cam, [lerpW(0.05, 102), lerpW(0.95, 102), lerpW(0.95, 114), lerpW(0.05, 114)], smBrand.primary, smBrand.dark, 1.0);
          const pkgCols = ['#dc2626', '#f59e0b', '#16a34a', '#2563eb', '#eab308', '#9333ea', '#f97316', '#0d9488'];
          for (let row = 0; row < 4; row += 1) {
            const rz = 22 + row * 20;
            this.drawLine3D(ctx, cam, lerpW(0.06, rz), lerpW(0.94, rz), '#475569', 1.8);
            for (let pi = 0; pi < 14; pi += 1) {
              const pu = 0.08 + pi * 0.061;
              const col = pkgCols[(pi + row * 3 + (wallKind === 'east' ? 2 : 0)) % pkgCols.length];
              this.drawPoly3D(ctx, cam, [lerpW(pu, rz + 1), lerpW(pu + 0.044, rz + 1), lerpW(pu + 0.044, rz + 14), lerpW(pu, rz + 14)], col, 'rgba(15,23,42,0.28)', 0.6);
            }
          }
        } else if (isBrasileira) {
          // Beveled brass-framed side mirrors inside Cafe A Brasileira
          for (const u of [0.28, 0.72]) {
            this.drawPoly3D(ctx, cam, [lerpW(u - 0.12, 46), lerpW(u + 0.12, 46), lerpW(u + 0.12, 94), lerpW(u - 0.12, 94)], '#443528', '#d4af37', 2.2);
            this.drawLine3D(ctx, cam, lerpW(u - 0.08, 52), lerpW(u + 0.06, 88), 'rgba(255, 224, 150, 0.44)', 2.0);
          }
        } else {
          for (const u of [0.28, 0.72]) {
            if (layout === 'cafe' || layout === 'restaurant' || layout === 'bakery' || layout === 'shop') {
              drawWindowView3D([lerpW(u - 0.12, 46), lerpW(u + 0.12, 46), lerpW(u + 0.12, 92), lerpW(u - 0.12, 92)], false);
            } else {
              this.drawPoly3D(
                ctx,
                cam,
                [lerpW(u - 0.12, 46), lerpW(u + 0.12, 46), lerpW(u + 0.12, 92), lerpW(u - 0.12, 92)],
                layout === 'bookshop' || isLibrary ? '#5c3a21' : isCathedral ? '#94a3b8' : isTheatre || isArena ? '#7f1d1d' : '#fef9c3',
                shadeColor(theme.trim, 0.8),
                1.4
              );
            }
          }
        }
      }
    };

    drawInteriorWall([xMin, yMin], [xMax, yMin], 0.98, 'north');
    drawInteriorWall([xMin, yMax], [xMin, yMin], 0.9, 'west');
    drawInteriorWall([xMax, yMin], [xMax, yMax], 0.84, 'east');
    drawInteriorWall([xMax, yMax], [xMin, yMax], 0.88, 'south');

    // 5. Floor hover Street View oval ring
    if (this.hoverWorld) {
      const pts = [];
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        pts.push([this.hoverWorld.x + Math.cos(a) * 14, this.hoverWorld.y + Math.sin(a) * 14, 0.5]);
      }
      this.drawPoly3D(ctx, cam, pts, 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0.85)', 2);
    }

    // 6. Depth-sorted 3D Interior Furniture, Staff, Food/Pastry Displays, Tables & LAN Peers
    const items = [];

    // Uniformed Proprietor & Cashier standing behind the counter
    const activeAct = state.indoorActivity && state.indoorActivity.venueId === venue.id ? state.indoorActivity : null;
    const seatedMeal = state.seatedDining && state.seatedDining.venueId === venue.id ? state.seatedDining : null;
    items.push({
      dist: Math.hypot(345 - cam.camX, 114 - cam.camY),
      draw: () => this.drawPersonSprite3D(ctx, cam, {
        x: 345,
        y: 114,
        primaryColor: layout === 'bakery' ? '#ffffff' : isCathedral ? '#4c1d95' : theme.trim,
        secondaryColor: '#f8fafc',
        apron: layout === 'bakery' || layout === 'restaurant' || layout === 'cafe',
        chefHat: layout === 'bakery' || layout === 'restaurant',
        behindCounter: true,
        waveArm: Boolean(activeAct),
        emoteText: activeAct ? 'audio' : '',
        label: `${venue.proprietor} (${venue.proprietorRole})`
      })
    });
    if (venue.cashierName) {
      items.push({
        dist: Math.hypot(468 - cam.camX, 114 - cam.camY),
        draw: () => this.drawPersonSprite3D(ctx, cam, {
          x: 468,
          y: 114,
          primaryColor: '#1e3a5f',
          secondaryColor: '#fef3c7',
          apron: true,
          behindCounter: true,
          waveArm: activeAct?.type === 'souvenir' || activeAct?.type === 'toast',
          label: `${venue.cashierName} (${venue.cashierRole || 'Cashier'})`
        })
      });
    }

    // Main 3D Proprietor Counter (or Cathedral High Altar) + Brass Cash Register + Espresso Machine / Pastry Trays!
    items.push({
      dist: Math.hypot(380 - cam.camX, 154 - cam.camY),
      draw: () => {
        const counterH = 22;
        const counterStroke =
          activeAct?.type === 'dialogue' || activeAct?.type === 'souvenir' || nearbyInteraction?.type === 'counter'
            ? '#facc15'
            : '#3b2414';
        this.drawBox3D(
          ctx,
          cam,
          225,
          126,
          535,
          178,
          0,
          counterH,
          { front: theme.counter, back: theme.counter, side: theme.counter, top: isCathedral ? '#f8fafc' : '#e7dcc8', stroke: counterStroke, lineWidth: nearbyInteraction?.type === 'counter' || activeAct?.type === 'souvenir' ? 2.4 : 1.3 },
          { kind: 'counter' }
        );
        // Vintage Brass Cash Register on far right end of counter (unobstructed beside cashier)
        if (isCathedral) {
          for (const cx of [270, 320, 440, 490]) {
            this.drawLine3D(ctx, cam, [cx, 152, counterH], [cx, 152, counterH + 14], '#d97706', 3);
            const fl = this.projectWorldPt(cam, cx, 152, counterH + 17);
            if (fl) {
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.arc(fl.x, fl.y, clamp((3.5 * this.focal) / fl.cz, 2, 6), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else {
          this.drawBox3D(ctx, cam, 494, 142, 524, 166, counterH, counterH + 11, { front: '#ca8a04', side: '#a16207', top: '#eab308', stroke: '#422006', lineWidth: 1.2 });
          if (isSupermarket && smBrand) {
            // Modern supermarket checkout conveyor belt, barcode scanner & lane divider bar
            this.drawBox3D(ctx, cam, 244, 134, 412, 170, counterH, counterH + 3.2, { front: '#1e293b', side: '#0f172a', top: '#1e293b', stroke: '#475569', lineWidth: 1.0 });
            this.drawBox3D(ctx, cam, 424, 138, 456, 166, counterH, counterH + 5, { front: smBrand.primary, side: smBrand.dark, top: smBrand.accent, stroke: '#0f172a', lineWidth: 0.9 });
            // Checkout lane number sign pole
            this.drawLine3D(ctx, cam, [522, 132, counterH], [522, 132, counterH + 46], '#475569', 2.4);
            this.drawBox3D(ctx, cam, 512, 128, 532, 136, counterH + 44, counterH + 58, { front: smBrand.primary, side: smBrand.dark, top: smBrand.accent, stroke: '#f8fafc', lineWidth: 1.0 });
          } else if (isHardRock) {
            // Hard Rock Cafe bar counter: gleaming chrome beer tap towers & chilled citrus cocktails on white cocktail napkins (IMG00257)
            for (const tx of [254, 286]) {
              this.drawBox3D(ctx, cam, tx - 5, 146, tx + 5, 158, counterH, counterH + 22, { front: '#e2e8f0', side: '#94a3b8', top: '#f8fafc', stroke: '#334155', lineWidth: 1.0 });
            }
            for (const [gx, col] of [[324, '#facc15'], [358, '#fb923c'], [404, '#fde047']]) {
              this.drawBox3D(ctx, cam, gx - 8, 148, gx + 8, 162, counterH, counterH + 1.2, { front: '#f8fafc', side: '#e2e8f0', top: '#ffffff' });
              this.drawBox3D(ctx, cam, gx - 4.5, 151, gx + 4.5, 159, counterH + 1.2, counterH + 9.5, { front: col, side: col, top: '#fef9c3', stroke: '#ffffff', lineWidth: 0.9 });
            }
          } else if (layout === 'cafe') {
            // Gleaming brass espresso machine + animated steam puffs
            this.drawBox3D(ctx, cam, 244, 138, 286, 164, counterH, counterH + 16, { front: '#d97706', side: '#b45309', top: '#fde047', stroke: '#451a03' });
            const stPt = this.projectWorldPt(cam, 265, 150, counterH + 22 + ((animTime * 14) % 16));
            if (stPt) {
              ctx.fillStyle = 'rgba(255,255,255,0.65)';
              ctx.beginPath();
              ctx.arc(stPt.x, stPt.y, clamp((5 * this.focal) / stPt.cz, 2, 10), 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (layout === 'bakery') {
            // Golden trays of Pasteis de Nata & Pao de Mafra loaves on the bakery counter
            for (const bx of [256, 284, 312, 386, 414]) {
              this.drawBox3D(ctx, cam, bx - 10, 146, bx + 10, 164, counterH, counterH + 4.5, { front: '#d97706', side: '#b45309', top: '#f59e0b', stroke: '#78350f' });
            }
          } else if (isBar) {
            // Gleaming brass beer tap tower & colorful ginjinha/caipirinha glasses on the bar counter!
            this.drawBox3D(ctx, cam, 246, 142, 274, 162, counterH, counterH + 18, { front: '#eab308', side: '#ca8a04', top: '#fef08a', stroke: '#78350f' });
            for (const [gx, col] of [[310, '#f59e0b'], [334, '#ef4444'], [360, '#10b981'], [410, '#ec4899']]) {
              this.drawBox3D(ctx, cam, gx - 5, 150, gx + 5, 160, counterH, counterH + 7, { front: col, side: col, top: '#fffbeb', stroke: '#ffffff', lineWidth: 0.8 });
            }
          }
        }

        // Visible 3D Souvenir Package wrapped with crimson-and-gold ribbon on the counter when purchased!
        if (activeAct?.type === 'souvenir') {
          this.drawBox3D(ctx, cam, 370, 152, 390, 166, counterH, counterH + 8, {
            front: '#f59e0b',
            side: '#d97706',
            top: '#fef3c7',
            stroke: '#dc2626',
            lineWidth: 1.8
          });
          this.drawLine3D(ctx, cam, [380, 152, counterH + 8.2], [380, 166, counterH + 8.2], '#dc2626', 2.4);
          this.drawLine3D(ctx, cam, [370, 159, counterH + 8.2], [390, 159, counterH + 8.2], '#dc2626', 2.4);
          const gPt = this.projectWorldPt(cam, 380, 159, counterH + 15);
          if (gPt) {
            ctx.save();
            ctx.font = '700 10px "Segoe UI", sans-serif';
            const txt = `WRAPPED FOR SATCHEL: ${activeAct.itemName}`;
            const tw = ctx.measureText(txt).width + 16;
            drawRoundedRect(ctx, gPt.x - tw * 0.5, gPt.y - 11, tw, 20, 5);
            ctx.fillStyle = 'rgba(20, 50, 88, 0.94)';
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.textAlign = 'center';
            ctx.fillText(txt, gPt.x, gPt.y + 3);
            ctx.restore();
          }
        }
      }
    });

    // Left 3D Display Vitrine / Touch Pool / Fashion Window / Robotics Lab Bench (matches SOLID_INTERIOR_RECTS[0]: x 62..134, y 204..322)
    items.push({
      dist: Math.hypot(98 - cam.camX, 263 - cam.camY),
      draw: () => {
        const isInspecting = activeAct?.type === 'inspect';
        const dispStroke = isInspecting || nearbyInteraction?.type === 'display' ? '#facc15' : '#472d1b';
        this.drawBox3D(
          ctx,
          cam,
          64,
          204,
          134,
          322,
          0,
          24,
          { front: theme.counter, side: theme.counter, top: isAquarium ? '#0284c7' : isGarden ? '#0ea5e9' : '#e7dcc8', stroke: dispStroke, lineWidth: isInspecting || nearbyInteraction?.type === 'display' ? 2.6 : 1.3 },
          { kind: 'display' }
        );
        if (isAquarium) {
          // Giant Japanese Spider Crab resting on cobalt-blue pebbles inside glowing showcase (DSCF0855.JPG)!
          this.drawBox3D(ctx, cam, 68, 210, 130, 316, 24, 29, { front: '#1e3a8a', side: '#1d4ed8', top: '#2563eb', stroke: '#bae6fd', lineWidth: 1.4 });
          // Smooth cobalt-blue pebbles floor accent
          for (const [px, py, pc] of [[80, 228, '#1e40af'], [114, 242, '#1d4ed8'], [82, 292, '#3b82f6'], [116, 298, '#1e3a8a'], [96, 224, '#3b82f6']]) {
            this.drawBox3D(ctx, cam, px - 5, py - 5, px + 5, py + 5, 29, 30.8, { front: pc, side: pc, top: pc });
          }
          // Crimson-orange spotted carapace
          const crabX = 99;
          const crabY = 264 + Math.sin(animTime * 1.1) * 2.5;
          this.drawBox3D(ctx, cam, crabX - 9, crabY - 9, crabX + 9, crabY + 9, 30.5, 35.5, { front: '#b91c1c', side: '#991b1b', top: '#dc2626', stroke: '#fecaca', lineWidth: 0.9 });
          // Long spindly crimson-and-white-jointed spider crab legs radiating onto pebbles
          for (const [lx, ly] of [[-24, -22], [-26, -6], [-26, 8], [-22, 22], [24, -22], [26, -6], [26, 8], [22, 22]]) {
            this.drawLine3D(ctx, cam, [crabX, crabY, 33], [crabX + lx * 0.55, crabY + ly * 0.55, 36.5], '#dc2626', 2.0);
            this.drawLine3D(ctx, cam, [crabX + lx * 0.55, crabY + ly * 0.55, 36.5], [crabX + lx, crabY + ly, 29.8], '#f8fafc', 1.6);
          }
        } else if (isHardRock) {
          // Illuminated rock memorabilia glass showcase: miniature electric guitar, gold vinyl disc & Xutos & Pontapes cymbal
          this.drawBox3D(ctx, cam, 68, 210, 130, 316, 24, 42, { front: 'rgba(254, 243, 199, 0.34)', side: 'rgba(254, 243, 199, 0.28)', top: '#fef9c3', stroke: '#b48a3e', lineWidth: 1.6 });
          this.drawBox3D(ctx, cam, 82, 224, 114, 250, 25, 32, { front: '#991b1b', side: '#7f1d1d', top: '#b91c1c', stroke: '#fde047', lineWidth: 0.9 });
          this.drawLine3D(ctx, cam, [98, 248, 30], [98, 274, 30], '#18181b', 2.8);
          this.drawBox3D(ctx, cam, 86, 282, 112, 306, 25, 29, { front: '#ca8a04', side: '#a16207', top: '#eab308', stroke: '#fef08a', lineWidth: 0.9 });
        } else if (isMall) {
          // Boutique Fashion Display Platform with two dressed mannequins!
          this.drawBox3D(ctx, cam, 68, 210, 130, 316, 24, 54, { front: 'rgba(224,242,254,0.45)', side: 'rgba(186,230,253,0.45)', top: '#f8fafc', stroke: '#94a3b8', lineWidth: 1 });
          this.drawPersonSprite3D(ctx, cam, { x: 98, y: 238, z: 24, primaryColor: '#ec4899', secondaryColor: '#fde047' });
          this.drawPersonSprite3D(ctx, cam, { x: 98, y: 288, z: 24, primaryColor: '#0284c7', secondaryColor: '#f8fafc' });
        } else if (isUniversity) {
          // IST Robotics & Electronics Lab Bench: CRT Oscilloscope + Yellow Articulated Robotic Arm!
          this.drawBox3D(ctx, cam, 76, 218, 122, 254, 24, 40, { front: '#1e293b', side: '#334155', top: '#475569', stroke: '#22c55e', lineWidth: 1.4 });
          // Articulated yellow student robot arm
          const armSwing = Math.sin(animTime * 2.8) * 6;
          this.drawLine3D(ctx, cam, [98, 292, 24], [98, 292, 42], '#facc15', 4.2);
          this.drawLine3D(ctx, cam, [98, 292, 42], [108, 292 + armSwing, 50], '#f97316', 3.4);
        } else if (isScience) {
          // Glowing purple lightning Plasma Globe!
          const gp = this.projectWorldPt(cam, 98, 263, 36);
          if (gp) {
            const gr = clamp((14 * this.focal) / gp.cz, 6, 28);
            ctx.save();
            const glow = ctx.createRadialGradient(gp.x, gp.y, 2, gp.x, gp.y, gr);
            glow.addColorStop(0, '#fde047');
            glow.addColorStop(0.5, '#c084fc');
            glow.addColorStop(1, 'rgba(88, 28, 135, 0.85)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(gp.x, gp.y, gr, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        } else {
          // Glass vitrine showcase top with colorful goods inside (breads/pastries/tiles/books/vinyls/fish on ice)
          this.drawBox3D(
            ctx,
            cam,
            68,
            210,
            130,
            316,
            24,
            40,
            { front: isInspecting ? '#fef08a' : '#e0f2fe', side: '#bae6fd', top: '#f0f9ff', stroke: isInspecting ? '#f59e0b' : '#64748b', lineWidth: isInspecting ? 2 : 1 }
          );
          const goodsColor =
            layout === 'bakery' ? '#d97706'
              : layout === 'azulejo' || isPalace ? '#1d4ed8'
                : layout === 'vinyl' ? '#1e293b'
                  : isMarket ? '#94a3b8'
                    : isGarden ? '#22c55e'
                      : layout === 'restaurant' ? '#dc2626'
                        : '#b45309';
          for (const gy of [228, 263, 298]) {
            this.drawBox3D(ctx, cam, 82, gy - 10, 116, gy + 10, 24.5, 32, { front: goodsColor, side: goodsColor, top: shadeColor(goodsColor, 1.15) });
          }
        }
        if (isInspecting) {
          const sp = this.projectWorldPt(cam, 98, 263, 56);
          if (sp) {
            ctx.save();
            const rad = clamp((28 * this.focal) / sp.cz, 16, 65);
            const g = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, rad);
            g.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
            g.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, rad, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    });

    // Oriente grill foreground charcoal cast-iron pillar with twin brass coat hooks (IMG00146.jpg)
    if (isOrienteGrill) {
      items.push({
        dist: Math.hypot(532 - cam.camX, 278 - cam.camY),
        draw: () => {
          this.drawBox3D(ctx, cam, 526, 272, 538, 284, 0, ceilZ, {
            front: '#3f3d3a',
            side: '#2c2a28',
            top: '#4a4744',
            stroke: '#1e1d1b',
            lineWidth: 1
          });
          // Twin brass coat hooks mounted mid-height
          for (const hx of [523, 541]) {
            this.drawLine3D(ctx, cam, [hx, 278, 66], [hx, 278, 76], '#b48a3e', 2.4);
            this.drawLine3D(ctx, cam, [hx < 532 ? 526 : 538, 278, 70], [hx, 278, 70], '#b48a3e', 2.0);
          }
        }
      });
    }

    // Right-Side 3D Dining Tables / Bistro Tables / Cathedral Pews (matches SOLID_INTERIOR_RECTS[1..2])
    for (const ty of [225, 325]) {
      const isActiveDiningTable = Boolean(seatedMeal && ty === 225);
      // Wooden dining chairs beside each table
      items.push({
        dist: Math.hypot(566 - cam.camX, ty + 27 - cam.camY),
        draw: () => {
          this.drawBox3D(ctx, cam, 556, ty + 15, 576, ty + 39, 0, 13, {
            front: '#6b4226',
            side: '#4e2f1a',
            top: isActiveDiningTable ? '#f59e0b' : '#8b5a34',
            stroke: isActiveDiningTable ? '#fde047' : '#3b2414',
            lineWidth: isActiveDiningTable ? 1.8 : 1
          });
          this.drawBox3D(ctx, cam, 555, ty + 15, 559, ty + 39, 13, 27, {
            front: '#6b4226',
            side: '#4e2f1a',
            top: '#8b5a34',
            stroke: '#3b2414',
            lineWidth: 1
          });
        }
      });

      items.push({
        dist: Math.hypot(636 - cam.camX, ty + 27 - cam.camY),
        draw: () => {
          const topCol =
            isHardRock ? '#221510'
              : isOrienteGrill ? '#3b2316'
              : layout === 'restaurant' ? '#1e3a5f'
                : isCathedral ? '#6b4628'
                  : isBar ? '#3b1c4a'
                    : isAquarium ? '#0c4a6e'
                      : isMall ? '#f8fafc'
                        : isUniversity ? '#d6d3d1'
                          : isTheatre ? '#991b1b'
                            : isArena ? '#1e293b'
                              : isLibrary ? '#78350f'
                                : '#e7dcc8';
          const bodyCol = isHardRock ? '#170f0b' : isOrienteGrill ? '#28170e' : layout === 'restaurant' ? '#162b47' : isAquarium ? '#082f49' : isMall ? '#94a3b8' : isUniversity || isArena ? '#334155' : isTheatre ? '#7f1d1d' : '#5c3a21';
          this.drawBox3D(ctx, cam, 590, ty, 682, ty + 54, 0, isCathedral || isAquarium || isTheatre ? 18 : 24, {
            front: bodyCol,
            side: shadeColor(bodyCol, 0.85),
            top: topCol,
            stroke: isActiveDiningTable ? '#fde047' : isOrienteGrill ? '#6b4423' : layout === 'restaurant' ? '#e2e8f0' : '#3b2414',
            lineWidth: isActiveDiningTable ? 2.4 : 1.2
          });
          // Draped navy-blue woven tablecloth overhang skirt for authentic Portuguese tasca dining (skipped for Oriente dark walnut grill)
          if (layout === 'restaurant' && !isOrienteGrill) {
            this.drawBox3D(ctx, cam, 588, ty - 1, 684, ty + 55, 13, 24.1, {
              front: '#1e3a5f',
              side: '#172e4c',
              top: '#244673',
              stroke: '#93c5fd',
              lineWidth: 0.9
            });
          }
          if (!isActiveDiningTable && isUniversity) {
            // Open silver student laptops & lecture notebooks on amphitheatre desks!
            for (const lx of [606, 646]) {
              this.drawBox3D(ctx, cam, lx, ty + 14, lx + 22, ty + 32, 24, 25.5, { front: '#cbd5e1', side: '#94a3b8', top: '#e2e8f0' });
              this.drawPoly3D(ctx, cam, [[lx, ty + 14, 25.5], [lx + 22, ty + 14, 25.5], [lx + 22, ty + 11, 37], [lx, ty + 11, 37]], '#38bdf8', '#1e293b', 1);
            }
          } else if (!isActiveDiningTable && isLibrary) {
            // Classic emerald-green banker's reading lamps glowing on the quiet library desks!
            for (const lx of [612, 656]) {
              this.drawLine3D(ctx, cam, [lx, ty + 24, 24], [lx, ty + 24, 34], '#ca8a04', 2.2);
              this.drawBox3D(ctx, cam, lx - 8, ty + 18, lx + 8, ty + 30, 34, 39, { front: '#15803d', side: '#166534', top: '#22c55e', stroke: '#fde047', lineWidth: 0.9 });
            }
          }
          if (isActiveDiningTable && seatedMeal && seatedMeal.served !== false) {
            const p = this.projectWorldPt(cam, 622, ty + 27, 25.5);
            if (p) {
              if (typeof ctx.translate === 'function' && typeof ctx.scale === 'function') {
                const mealScale = clamp((0.115 * this.focal) / p.cz, 0.22, 1.25);
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.scale(mealScale, mealScale);
                if (seatedMeal.servingType === 'glass') {
                  drawRealisticDrinkForeground(ctx, seatedMeal, 0, -6, animTime, drawRoundedRect);
                } else {
                  drawRealisticFoodForeground(ctx, venue, seatedMeal, 0, 0, animTime, drawRoundedRect);
                }
                ctx.restore();
              } else {
                const pr = clamp((13 * this.focal) / p.cz, 6, 30);
                drawRealisticTabletopMeal3D(ctx, seatedMeal, p, pr, animTime, drawRoundedRect);
              }
            }
          } else if (isOrienteGrill || layout === 'restaurant') {
            // Set dining tables across ALL Lisbon restaurants & tascas: porcelain/terracotta plates, folded napkins, crystal wine glasses & menu card / olive-oil cruet!
            for (const px of [612, 658]) {
              const p = this.projectWorldPt(cam, px, ty + 27, 25.5);
              if (p) {
                const pr = clamp((6.8 * this.focal) / p.cz, 3, 12);
                ctx.fillStyle = isOrienteGrill ? '#f8fafc' : '#f1ebe0';
                ctx.beginPath();
                ctx.ellipse(p.x, p.y, pr, pr * 0.56, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = isOrienteGrill ? '#cbd5e1' : '#b8532a';
                ctx.lineWidth = 0.85;
                ctx.stroke();
                // Folded white napkin beside plate
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(p.x - pr * 1.35, p.y - pr * 0.25, pr * 0.35, pr * 0.5);
                // Stemmed crystal wine glass
                ctx.strokeStyle = 'rgba(224, 242, 254, 0.88)';
                ctx.lineWidth = Math.max(0.9, pr * 0.1);
                ctx.beginPath();
                ctx.moveTo(p.x + pr * 0.72, p.y - pr * 0.15);
                ctx.lineTo(p.x + pr * 0.72, p.y - pr * 0.95);
                ctx.stroke();
                ctx.fillStyle = 'rgba(240, 249, 255, 0.45)';
                ctx.beginPath();
                ctx.arc(p.x + pr * 0.72, p.y - pr * 1.15, pr * 0.36, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            const mc = this.projectWorldPt(cam, 635, ty + 16, 29);
            if (mc && mc.cz > 24) {
              const ms = clamp(this.focal / mc.cz, 0.4, 1.3);
              if (isOrienteGrill) {
                ctx.fillStyle = '#9f1239';
                ctx.fillRect(mc.x - 3 * ms, mc.y - 6 * ms, 6 * ms, 10 * ms);
                ctx.strokeStyle = '#fef3c7';
                ctx.lineWidth = 0.7;
                ctx.strokeRect(mc.x - 3 * ms, mc.y - 6 * ms, 6 * ms, 10 * ms);
              } else {
                // Classic golden Portuguese olive-oil cruet (azeite) & vinegar bottle
                ctx.fillStyle = '#ca8a04';
                ctx.fillRect(mc.x - 2.4 * ms, mc.y - 6 * ms, 4.8 * ms, 9 * ms);
                ctx.fillStyle = '#15803d';
                ctx.fillRect(mc.x + 3.4 * ms, mc.y - 5 * ms, 3.6 * ms, 8 * ms);
              }
            }
          } else if (layout === 'cafe' || layout === 'bakery') {
            // Plated Portuguese dishes / porcelain cups on the table!
            for (const px of [614, 658]) {
              const p = this.projectWorldPt(cam, px, ty + 27, 25.5);
              if (p) {
                const pr = clamp((6 * this.focal) / p.cz, 2.5, 11);
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.ellipse(p.x, p.y, pr, pr * 0.55, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = layout === 'restaurant' ? '#d97706' : '#78350f';
                ctx.beginPath();
                ctx.ellipse(p.x, p.y, pr * 0.55, pr * 0.3, 0, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
      });
    }

    // Lively Bairro Alto bar patrons enjoying drinks & toasts inside Bar da Noite!
    if (isBar) {
      const barPatrons = [
        { x: 256, y: 204, outfitId: 'alfama-dress', drink: '#f59e0b', drinkType: 'imperial', emote: 'Saude!', phase: 0.4 },
        { x: 492, y: 206, outfitId: 'fado-blazer', drink: '#dc2626', drinkType: 'ginjinha', emote: 'Ginjinha!', phase: 1.9 },
        { x: 284, y: 252, outfitId: 'bohemian-poncho', drink: '#10b981', drinkType: 'caipirinha', emote: 'Boa noite!', phase: 3.1 },
        { x: 472, y: 262, outfitId: 'maritime-striped', drink: '#ec4899', drinkType: 'sangria', emote: 'Que festa!', phase: 4.5 }
      ];
      const activeIdx = Math.floor(animTime / 2.8) % barPatrons.length;
      barPatrons.forEach((bp, idx) => {
        items.push({
          dist: Math.hypot(bp.x - cam.camX, bp.y - cam.camY),
          draw: () => this.drawPersonSprite3D(ctx, cam, {
            x: bp.x,
            y: bp.y,
            outfitId: bp.outfitId,
            holdingDrink: bp.drink,
            drinkType: bp.drinkType,
            partyBob: true,
            animTime,
            phaseOffset: bp.phase,
            emoteText: idx === activeIdx || idx === (activeIdx + 2) % barPatrons.length ? bp.emote : ''
          })
        });
      });
    } else if (isAquarium || isMall || isUniversity || isArena || isMarket) {
      // Experience-specific ambient visitors (Aquarium observers, Mall shoppers, IST students, Concert fans, Market shoppers)
      const visitors = isAquarium
        ? [
          { x: 248, y: 196, outfitId: 'maritime-striped', label: 'Visitor admiring sharks' },
          { x: 504, y: 202, outfitId: 'alfama-dress', label: 'Marine Guest' }
        ]
        : isMall
          ? [
            { x: 262, y: 238, outfitId: 'alfama-dress', label: 'Atrium Shopper' },
            { x: 492, y: 286, outfitId: 'fado-blazer', label: 'Mall Visitor' }
          ]
          : isUniversity
            ? [
              { x: 254, y: 222, outfitId: 'lisbon-trench', label: 'Engineering Student' },
              { x: 496, y: 256, outfitId: 'tile-artisan', label: 'Research Fellow' }
            ]
            : isArena
              ? [
                { x: 256, y: 212, outfitId: 'bohemian-poncho', label: 'Concert Fan', partyBob: true },
                { x: 498, y: 218, outfitId: 'maritime-striped', label: 'Arena Guest', partyBob: true }
              ]
              : [
                { x: 258, y: 226, outfitId: 'tile-artisan', label: 'Market Shopper' },
                { x: 494, y: 248, outfitId: 'alfama-dress', label: 'Local Foodie' }
              ];
      for (const v of visitors) {
        items.push({
          dist: Math.hypot(v.x - cam.camX, v.y - cam.camY),
          draw: () => this.drawPersonSprite3D(ctx, cam, {
            x: v.x,
            y: v.y,
            outfitId: v.outfitId,
            partyBob: Boolean(v.partyBob),
            animTime,
            label: v.label
          })
        });
      }
    }

    // Connected LAN Multiplayer Peers inside the same store
    for (const rp of state.remotePlayers || []) {
      if (rp.mode === 'interior' && rp.currentVenueId === state.currentVenueId) {
        items.push({
          dist: Math.hypot(rp.x - cam.camX, rp.y - cam.camY),
          draw: () => this.drawPersonSprite3D(ctx, cam, {
            x: rp.x,
            y: rp.y,
            outfitId: rp.outfitId,
            walkPhase: rp.walkPhase || 0,
            isMoving: Boolean(rp.isMoving),
            label: rp.name,
            emoteText: rp.emoteText || ''
          })
        });
      }
    }

    // Painter's back-to-front draw of all room items
    items.sort((a, b) => b.dist - a.dist);
    for (const it of items) it.draw();

    // Hanging glowing brass pendant lamps (or colorful twinkling party string lights inside Bar da Noite!)
    if (isBar) {
      const partyCols = ['#f472b6', '#fde047', '#38bdf8', '#fb923c', '#c084fc'];
      for (const sy of [136, 198, 268]) {
        const strandPts = [];
        for (let bi = 0; bi <= 8; bi += 1) {
          const t = bi / 8;
          const bx = xMin + 14 + t * (xMax - xMin - 28);
          const sag = Math.sin(t * Math.PI) * 18;
          const lp = this.projectWorldPt(cam, bx, sy, ceilZ - 14 - sag);
          if (lp) strandPts.push({ lp, bi });
        }
        if (strandPts.length >= 2) {
          ctx.strokeStyle = 'rgba(244, 114, 182, 0.65)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          strandPts.forEach((entry, i) => {
            if (i === 0) ctx.moveTo(entry.lp.x, entry.lp.y);
            else ctx.lineTo(entry.lp.x, entry.lp.y);
          });
          ctx.stroke();
        }
        for (let k = 1; k < strandPts.length - 1; k += 1) {
          const { lp, bi } = strandPts[k];
          const twinkle = 0.75 + 0.25 * Math.sin(animTime * 4.8 + bi * 1.1 + sy * 0.03);
          const r = clamp((4.8 * this.focal) / lp.cz, 2.5, 9) * twinkle;
          const col = partyCols[(bi + Math.round(sy / 60)) % partyCols.length];
          const glow = ctx.createRadialGradient(lp.x, lp.y, 1, lp.x, lp.y, r * 4.2);
          glow.addColorStop(0, col);
          glow.addColorStop(0.45, 'rgba(232, 121, 249, 0.28)');
          glow.addColorStop(1, 'rgba(232, 121, 249, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(lp.x, lp.y, r * 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          ctx.arc(lp.x, lp.y, r * 0.62, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (isPalace) {
      // Sparkling multi-tiered Crystal Salon Chandelier!
      this.drawLine3D(ctx, cam, [380, 240, ceilZ], [380, 240, ceilZ - 28], '#eab308', 2.6);
      const cp = this.projectWorldPt(cam, 380, 240, ceilZ - 32);
      if (cp) {
        const cr = clamp((16 * this.focal) / cp.cz, 6, 26);
        ctx.save();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, cr * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cp.x, cp.y, cr, cr * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (isUniversity) {
      // Recessed rectangular white ceiling light panels (Tecnico Lisboa seminar room photo, IMG_8792.JPG)
      for (const lx of [220, 380, 540]) {
        this.drawPoly3D(ctx, cam, [[lx - 26, 224, ceilZ - 1.5], [lx + 26, 224, ceilZ - 1.5], [lx + 26, 256, ceilZ - 1.5], [lx - 26, 256, ceilZ - 1.5]], '#f8fafc', '#64748b', 1.2);
      }
    } else if (isArena) {
      // Campo Pequeno radial spoked circular glass skylight, metallic fairy-light chandelier ring & draped steel columns (DSCF6530.JPG)
      if (venue.id === 'campo-pequeno-dome') {
        const skPt = this.projectWorldPt(cam, 380, 240, ceilZ - 2);
        if (skPt && skPt.cz > 24) {
          const sr = clamp((92 * this.focal) / skPt.cz, 28, 160);
          ctx.save();
          ctx.translate(skPt.x, skPt.y);
          ctx.scale(1, 0.36);
          ctx.fillStyle = 'rgba(240, 249, 255, 0.72)';
          ctx.beginPath();
          ctx.arc(0, 0, sr, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2.6;
          for (let ri = 0; ri < 12; ri += 1) {
            const ang = (ri / 12) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(ang) * sr, Math.sin(ang) * sr);
            ctx.stroke();
          }
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.arc(0, 0, sr * 0.34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      for (const [cxCol, cyCol] of [[130, 195], [630, 195], [130, 315], [630, 315]]) {
        this.drawLine3D(ctx, cam, [cxCol, cyCol, 0], [cxCol, cyCol, ceilZ], '#94a3b8', 7.5);
        for (let fz = 26; fz < ceilZ - 12; fz += 20) {
          const fp = this.projectWorldPt(cam, cxCol, cyCol, fz);
          if (fp && fp.cz > 18) {
            ctx.fillStyle = (Math.round(fz / 20) + Math.floor(animTime * 4)) % 2 === 0 ? '#fffbeb' : '#fde047';
            ctx.beginPath();
            ctx.arc(fp.x, fp.y, clamp((2.6 * this.focal) / fp.cz, 1.4, 4.0), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    } else if (isHardRock) {
      // Clusters of glowing amber blown-glass horn/trumpet pendant chandeliers above the bar (IMG00258)
      for (const lx of [228, 380, 532]) {
        const ly = lx === 380 ? 162 : 178;
        for (const [dx, drop] of [[-12, 34], [0, 44], [11, 28]]) {
          this.drawLine3D(ctx, cam, [lx + dx * 0.4, ly, ceilZ], [lx + dx, ly, ceilZ - drop], '#b45309', 2.4);
          const hp = this.projectWorldPt(cam, lx + dx, ly, ceilZ - drop - 3);
          if (hp && hp.cz > 18) {
            const hr = clamp((6.8 * this.focal) / hp.cz, 2.8, 14);
            if (typeof ctx.createRadialGradient === 'function') {
              const ag = ctx.createRadialGradient(hp.x, hp.y, 1, hp.x, hp.y, hr * 3.8);
              ag.addColorStop(0, 'rgba(255, 240, 175, 0.78)');
              ag.addColorStop(0.45, 'rgba(245, 158, 11, 0.34)');
              ag.addColorStop(1, 'rgba(217, 119, 6, 0)');
              ctx.fillStyle = ag;
              ctx.beginPath();
              ctx.arc(hp.x, hp.y, hr * 3.8, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(hp.x, hp.y, hr * 0.72, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
      }
    } else if (isMall || isStation) {
      // Clean architectural linear LED ceiling strips
      for (const lx of [220, 380, 540]) {
        this.drawLine3D(ctx, cam, [lx - 26, 240, ceilZ - 4], [lx + 26, 240, ceilZ - 4], '#f8fafc', 3.4);
      }
    } else if (isAquarium) {
      // Subtle bioluminescent ocean-blue recessed ceiling spotlights
      for (const lx of [220, 380, 540]) {
        const lp = this.projectWorldPt(cam, lx, 240, ceilZ - 6);
        if (lp) {
          const r = clamp((5 * this.focal) / lp.cz, 2, 8);
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(lp.x, lp.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      for (const lx of [220, 380, 540]) {
        this.drawLine3D(ctx, cam, [lx, 240, ceilZ], [lx, 240, ceilZ - 24], isBrasileira ? '#d4af37' : '#785616', 1.8);
        const lp = this.projectWorldPt(cam, lx, 240, ceilZ - 26);
        const fp = this.projectWorldPt(cam, lx, 240, 1);
        // Volumetric warm-amber downward light cone & soft radial floor light pool beneath pendant lamps
        if (lp && fp && typeof ctx.createLinearGradient === 'function' && (isCozy || isBrasileira)) {
          const coneHalf = clamp((48 * this.focal) / Math.max(24, fp.cz), 18, 120);
          ctx.save();
          const cGrad = ctx.createLinearGradient(lp.x, lp.y, fp.x, fp.y);
          cGrad.addColorStop(0, isBrasileira ? 'rgba(255, 224, 148, 0.22)' : 'rgba(254, 232, 162, 0.14)');
          cGrad.addColorStop(1, 'rgba(254, 232, 162, 0)');
          ctx.fillStyle = cGrad;
          ctx.beginPath();
          ctx.moveTo(lp.x - 4, lp.y);
          ctx.lineTo(lp.x + 4, lp.y);
          ctx.lineTo(fp.x + coneHalf, fp.y);
          ctx.lineTo(fp.x - coneHalf, fp.y);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        if (lp) {
          const r = clamp(((isBrasileira ? 8.2 : 6) * this.focal) / lp.cz, 2.5, 13);
          if (typeof ctx.createRadialGradient === 'function') {
            const lg = ctx.createRadialGradient(lp.x, lp.y, 1, lp.x, lp.y, r * 3.4);
            lg.addColorStop(0, 'rgba(255, 240, 180, 0.65)');
            lg.addColorStop(1, 'rgba(255, 210, 120, 0)');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.arc(lp.x, lp.y, r * 3.4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = isBrasileira ? '#fff4cc' : '#fef08a';
          ctx.beginPath();
          ctx.arc(lp.x, lp.y, r, 0, Math.PI * 2);
          ctx.fill();
          if (isBrasileira) {
            ctx.strokeStyle = '#d4af37';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
      }
    }

    // 6a. Subtle cinematic edge vignette tailored to venue atmosphere
    if (typeof ctx.createRadialGradient === 'function') {
      const vw = this.viewWidth;
      const vh = this.viewHeight;
      const vig = ctx.createRadialGradient(vw * 0.5, vh * 0.48, Math.min(vw, vh) * 0.30, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.72);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, isBar ? 'rgba(12, 8, 24, 0.30)' : (isAquarium || isCathedral) ? 'rgba(6, 18, 34, 0.22)' : 'rgba(24, 14, 6, 0.24)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, vw, vh);
    }

    // 6b. Foreground 3D Visible Outcome Overlays (Seated Dining Plate & Table View, Wrapped Souvenir, Proprietor Dialogue, Display Spotlight Card, Toast, Cathedral Chime)
    this.drawIndoorActionOutcome3D(ctx, state, venue, activeAct, seatedMeal, nearbyInteraction, animTime);

    // 7. Top-left Room HUD & Top-right Room Mini-Map
    const peersInRoom = (state.remotePlayers || []).filter((r) => r.mode === 'interior' && r.currentVenueId === state.currentVenueId);
    this.drawSceneHud(
      ctx,
      cam,
      `3D INTERIOR  -  ${venue.name}`,
      `${venue.memory.neighborhood}  |  Walk/Click Counter, Display, or Exit`,
      {
        floorRect: { x: xMin, y: yMin, w: xMax - xMin, h: yMax - yMin },
        floorColor: 'rgba(235, 224, 200, 0.24)',
        px: state.player.x,
        py: state.player.y,
        peers: peersInRoom,
        pois: [
          { x: INTERIOR_STATIONS.counter.x, y: INTERIOR_STATIONS.counter.y, color: '#facc15' },
          { x: INTERIOR_STATIONS.display.x, y: INTERIOR_STATIONS.display.y, color: '#38bdf8' },
          { x: 616, y: 252, color: '#f97316' },
          { x: INTERIOR_STATIONS.exitMat.x, y: INTERIOR_STATIONS.exitMat.y, color: '#34d399' }
        ]
      }
    );
  }

  drawIndoorActionOutcome3D(ctx, state, venue, activeAct, seatedMeal, nearbyInteraction = null, animTime = 0) {
    const w = this.viewWidth;
    const h = this.viewHeight;
    const bottomClearance = nearbyInteraction ? 76 : 12;

    // Seated food & drink orders render directly on the 3D tabletop (no duplicate side/bottom tray overlay).
    if (seatedMeal && seatedMeal.served !== false) {
      return;
    }

    // Visual-only ribbon-wrapped keepsake package on the foreground counter edge when buying a souvenir (zero text bubbles; audio speaks out loud!)
    if (activeAct?.type === 'souvenir') {
      ctx.save();
      const bx = Math.round(w * 0.5);
      const by = h - bottomClearance - 42;
      drawRoundedRect(ctx, bx - 32, by - 22, 64, 44, 6);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx, by - 22);
      ctx.lineTo(bx, by + 22);
      ctx.moveTo(bx - 32, by);
      ctx.lineTo(bx + 32, by);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx - 7, by - 25, 6, 0, Math.PI * 2);
      ctx.arc(bx + 7, by - 25, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

}

export const interior3dMethods = {};
for (const key of Object.getOwnPropertyNames(_Mixin.prototype)) {
  if (key !== 'constructor') {
    interior3dMethods[key] = _Mixin.prototype[key];
  }
}
