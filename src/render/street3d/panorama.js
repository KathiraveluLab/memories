import {
  WORLD_MIN_X,
  WORLD_MAX_X,
  WORLD_MIN_Y,
  WORLD_WIDTH,
  WORLD_HEIGHT,
  WATERFRONT_Y,
  NEIGHBORHOODS,
  STREETS,
  CROSSWALKS,
  DECORATIVE_STRUCTURES,
  EXPO98_PARK_STRUCTURES,
  OUTER_LISBOA_PARK_ZONES,
  OUTER_LISBOA_PARK_STRUCTURES,
  JACARANDA_PETAL_PALETTE,
  isJacarandaDriftSeason,
  getJacarandaCorridorIntensity,
  sampleJacarandaBlossomParticles,
  EAST_TAGUS_SHORE_X,
  LISBOA_STAIRCASES,
  MIRADOURO_VIEWPOINTS,
  FERRY_TERMINAL,
  SANTA_JUSTA_LIFT,
  OVERWORLD_CITY_GATEWAYS,
  METRO_STATIONS,
  ALL_METRO_STATIONS,
  CITY_DISTRICT_SPOTS,
  LISBOA_CORRIDOR_LANDMARKS,
  TRANSIT_LINES,
  VENUES,
  LISBOA_RESIDENTIAL_BUILDINGS,
  queryNearbyResidentialBuildings,
  queryNearbyOsmStreetTrees,
  queryNearbyOsmStreetLamps,
  queryNearbyOsmStreetProps,
  REST_SPOTS,
  RIVERSIDE_BENCHES,
  CASTANHA_VENDORS,
  FUNICULAR_LINES,
  BAIRRO_ALTO_PARTY_REVELERS,
  isBairroAltoPartyTime,
  getTerrainElevation as getRawTerrainElevation,
  queryNearbyOsmRoads,
  TAGUS_COASTLINE,
  getAllTransitStops,
  getOutfitById,
  getMonthInfo
} from '../../data.js';
import { getTagusCoastYAtX } from '../../data/lisboaProjection.js';
import { getDayPhase, computeFunicularCarPose, computeCableCarCabinPose } from '../../engine.js';
import {
  ELEV_3D_SCALE, getTerrainElevation, computeRiverBridgeVisibility, ALL_STOPS, NEAR_Z, MAX_VIEW_DIST, FOV_DEG, EYE_HEIGHT, STREET_TREES, STREET_LAMPS, clamp, drawRoundedRect, parseHexRgb, shadeColor, getVenueHeight, getVenueWallBaseColor, getVenueTileMode, clipPolyNearZ, clipSegmentNearZ, rayBoxEntryDistance, getBoxViewOrdering, sortOccludersBackToFront, pointInPolygon2D, findNearestStreetName, CALCADA_TEX_SIZE, CALCADA_TEX_MASK, IS_LITTLE_ENDIAN, hash2DInt, buildCalcadaTextureData
} from './constants.js';

class _Mixin {
  drawSkyAndPanorama(ctx, cam, phase, animTime, monthInfo = getMonthInfo()) {
    const w = this.viewWidth;
    const hy = clamp(cam.horizonY, 60, this.viewHeight - 80);
    const isEvening = phase.id === 'evening';
    const isGolden = phase.id === 'golden';
    const isHeavyRain = (monthInfo.rainIntensity || 0) >= 0.7;
    const isRainy = (monthInfo.rainIntensity || 0) >= 0.35;
    const isBrightSummer = (monthInfo.sunBrightness || 1) >= 1.15;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, hy + 2);
    if (isEvening) {
      skyGrad.addColorStop(0, isHeavyRain ? '#0b1322' : '#0a1630');
      skyGrad.addColorStop(0.58, isHeavyRain ? '#1b273b' : '#172b54');
      skyGrad.addColorStop(1, isHeavyRain ? '#2c3a4f' : '#2b3f6b');
    } else if (isHeavyRain) {
      skyGrad.addColorStop(0, '#3e4f63');
      skyGrad.addColorStop(0.55, '#64778c');
      skyGrad.addColorStop(1, '#9baab8');
    } else if (isRainy && !isGolden) {
      skyGrad.addColorStop(0, '#3e6b99');
      skyGrad.addColorStop(0.58, '#789bb8');
      skyGrad.addColorStop(1, '#c2d3e0');
    } else if (isGolden) {
      skyGrad.addColorStop(0, isBrightSummer ? '#295796' : '#36588f');
      skyGrad.addColorStop(0.55, isBrightSummer ? '#e08448' : '#c97c5d');
      skyGrad.addColorStop(1, isBrightSummer ? '#fde088' : '#f7cf86');
    } else if (isBrightSummer) {
      // Dazzling dry July / August Lisbon cobalt sky
      skyGrad.addColorStop(0, '#0e58b8');
      skyGrad.addColorStop(0.58, '#3ca3ec');
      skyGrad.addColorStop(1, '#e0f6ff');
    } else if (phase.id === 'morning') {
      skyGrad.addColorStop(0, '#2972b8');
      skyGrad.addColorStop(0.65, '#72b7e8');
      skyGrad.addColorStop(1, '#d7effa');
    } else {
      skyGrad.addColorStop(0, '#1f64ad');
      skyGrad.addColorStop(0.62, '#62addf');
      skyGrad.addColorStop(1, '#cdeaf8');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, hy + 2);

    // Evening stars (hidden under thick Atlantic rain clouds)
    if (isEvening && !isHeavyRain) {
      ctx.fillStyle = 'rgba(255, 251, 235, 0.72)';
      for (let i = 0; i < 28; i += 1) {
        const starAngle = (i * 0.71) % (Math.PI * 2);
        const rel = Math.atan2(Math.sin(starAngle - cam.yaw), Math.cos(starAngle - cam.yaw));
        if (Math.abs(rel) > 1.0) continue;
        const sx = w * 0.5 + rel * this.focal;
        const sy = 18 + ((i * 53) % Math.max(40, Math.floor(hy - 42)));
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    // Sun or Moon positioned authentically on the sky dome (dimmed in heavy November rain, blazing bright in July/August)
    if (!isHeavyRain) {
      const celestialYaw = isEvening ? -1.1 : isGolden ? 2.65 : 0.75;
      const relSun = Math.atan2(Math.sin(celestialYaw - cam.yaw), Math.cos(celestialYaw - cam.yaw));
      if (Math.abs(relSun) < 0.95) {
        const sunX = w * 0.5 + relSun * this.focal;
        const sunY = isGolden ? hy - 48 : isEvening ? 64 : isBrightSummer ? 58 : 74;
        const sunRadius = isBrightSummer && !isEvening ? 88 : 54;
        const glow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, sunRadius);
        if (isEvening) {
          glow.addColorStop(0, 'rgba(241, 245, 249, 0.95)');
          glow.addColorStop(0.4, 'rgba(226, 232, 240, 0.25)');
          glow.addColorStop(1, 'rgba(226, 232, 240, 0)');
        } else if (isBrightSummer) {
          glow.addColorStop(0, 'rgba(255, 254, 232, 0.99)');
          glow.addColorStop(0.32, 'rgba(254, 240, 138, 0.58)');
          glow.addColorStop(0.68, 'rgba(253, 224, 71, 0.18)');
          glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        } else {
          glow.addColorStop(0, isGolden ? 'rgba(255, 237, 160, 0.95)' : 'rgba(255, 250, 220, 0.92)');
          glow.addColorStop(0.42, isGolden ? 'rgba(251, 146, 60, 0.35)' : 'rgba(254, 240, 138, 0.28)');
          glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        }
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Seasonal Atlantic cloud deck (sparse wisps in July/Aug, dense dark grey storm clouds in Nov/Dec)
    const cloudCount = Math.max(2, Math.round(3 + (monthInfo.cloudiness || 0.25) * 11));
    if (!isEvening || isRainy) {
      ctx.fillStyle = isHeavyRain
        ? isEvening
          ? 'rgba(30, 41, 59, 0.72)'
          : 'rgba(92, 108, 126, 0.68)'
        : isRainy
          ? isEvening
            ? 'rgba(42, 56, 78, 0.55)'
            : 'rgba(182, 198, 214, 0.62)'
          : isGolden
            ? 'rgba(255, 232, 198, 0.48)'
            : isBrightSummer
              ? 'rgba(255, 255, 255, 0.34)'
              : 'rgba(255, 255, 255, 0.55)';
      for (let i = 0; i < cloudCount; i += 1) {
        const cloudYaw = (((i * (Math.PI * 2)) / cloudCount) + animTime * (isRainy ? 0.018 : 0.008)) % (Math.PI * 2);
        const rel = Math.atan2(Math.sin(cloudYaw - cam.yaw), Math.cos(cloudYaw - cam.yaw));
        if (Math.abs(rel) > 1.08) continue;
        const cx = w * 0.5 + rel * this.focal;
        const cy = (isHeavyRain ? 30 : 44) + (i % 3) * (isHeavyRain ? 26 : 28);
        const rx = isHeavyRain ? 96 : isRainy ? 72 : 56;
        const ry = isHeavyRain ? 24 : isRainy ? 17 : 13;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + rx * 0.45, cy - ry * 0.35, rx * 0.62, ry * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Distant Lisbon 360-degree Horizon Hills + Factual Tagus Sightline Gating
    // River water & bridges ONLY appear when near the waterfront or on elevated south-facing hills overlooking the Tagus!
    const riverVis = computeRiverBridgeVisibility(cam.camX, cam.camY);
    if (riverVis.canSeeAnyRiver) {
      // 1) Continuous distant Tagus Estuary water band up to the horizon so bridge towers rise from water, never beige ground
      const horizonWaterGrad = ctx.createLinearGradient(0, hy - 6, 0, hy + 18);
      horizonWaterGrad.addColorStop(0, isEvening ? '#0c233d' : isGolden ? '#1f5378' : '#165a8a');
      horizonWaterGrad.addColorStop(1, isEvening ? '#102944' : isGolden ? '#28648c' : '#1d6692');
      ctx.fillStyle = horizonWaterGrad;
      ctx.fillRect(0, hy - 2, w, 20);
    } else {
      // Inland Lisbon (e.g. Campo Grande, Roma, Benfica, Saldanha, Odivelas, Aeroporto): warm urban horizon haze, no river!
      const inlandGrad = ctx.createLinearGradient(0, hy - 6, 0, hy + 18);
      inlandGrad.addColorStop(0, isEvening ? '#1a2438' : isGolden ? '#8c6960' : '#a8b0b8');
      inlandGrad.addColorStop(1, isEvening ? '#263044' : isGolden ? '#a38072' : '#c4bdb2');
      ctx.fillStyle = inlandGrad;
      ctx.fillRect(0, hy - 2, w, 20);
    }

    // 2) Rolling 7-Hills Lisboa & Almada South-Bank Escarpment Silhouette
    ctx.fillStyle = isEvening ? '#182847' : isGolden ? '#7d5964' : '#6989a6';
    ctx.beginPath();
    ctx.moveTo(0, hy + 2);
    for (let sx = 0; sx <= w; sx += 16) {
      const rayAngle = cam.yaw + Math.atan2(sx - w * 0.5, this.focal);
      const isSouth = Math.sin(rayAngle) > 0.2;
      const hillH = isSouth && riverVis.canSeeAnyRiver
        ? 16 + Math.sin(rayAngle * 4.5) * 8 + Math.cos(rayAngle * 2.5) * 6
        : 28 + Math.sin(rayAngle * 4.2) * 13 + Math.cos(rayAngle * 8.5) * 6;
      ctx.lineTo(sx, hy - hillH);
    }
    ctx.lineTo(w, hy + 2);
    ctx.closePath();
    ctx.fill();

    // Soft tree-lined ridge & distant terracotta hillside villages along the horizon hills
    ctx.fillStyle = isEvening ? '#122038' : isGolden ? '#634652' : '#53738f';
    ctx.beginPath();
    ctx.moveTo(0, hy + 2);
    for (let sx = 0; sx <= w; sx += 20) {
      const rayAngle = cam.yaw + Math.atan2(sx - w * 0.5, this.focal);
      const lowH = 9 + Math.sin(rayAngle * 6.5 + 0.8) * 5 + Math.cos(rayAngle * 3.5) * 3;
      ctx.lineTo(sx, hy - lowH);
    }
    ctx.lineTo(w, hy + 2);
    ctx.closePath();
    ctx.fill();

    // Distant Lisbon hillside neighborhood terracotta rooftops & pastel Pombaline blocks along horizon
    for (let sx = -16; sx <= w + 16; sx += 22) {
      const rayAngle = cam.yaw + Math.atan2(sx - w * 0.5, this.focal);
      if (riverVis.canSeeAnyRiver && Math.sin(rayAngle) > 0.18) continue; // Keep south horizon open only when overlooking the Tagus
      const seed = Math.abs(Math.round(rayAngle * 18));
      const bh = 7 + (seed % 7);
      const bw = 16 + (seed % 6);
      const walls = ['#efe6d5', '#f3d8c4', '#e5eef5', '#ebd5da', '#f2e2ba'];
      ctx.fillStyle = isEvening ? '#27364f' : walls[seed % walls.length];
      ctx.fillRect(sx, hy - bh, bw, bh + 1);
      ctx.fillStyle = isEvening ? '#5c2822' : '#b84b32';
      ctx.fillRect(sx - 1, hy - bh - 2.5, bw + 2, 2.8);
    }

    // 3) Factual Tagus Bridge Panorama:
    //    - Western & Central Lisboa Waterfront / High Miradouros: Red suspension Ponte 25 de Abril (1966) + Almada + Cristo Rei
    //    - Eastern Lisboa (Parque das Nacoes / Oriente waterfront): White 12.3 km cable-stayed Ponte Vasco da Gama (1998) across Mar da Palha!
    const bridgeYaw = Math.PI * 0.62;
    const relBridge = Math.atan2(Math.sin(bridgeYaw - cam.yaw), Math.cos(bridgeYaw - cam.yaw));
    if (riverVis.canSeeWestRiver && Math.abs(relBridge) < 0.96) {
      const bx = w * 0.5 + relBridge * this.focal;
      const bridgeCol = isEvening ? '#991b1b' : isGolden ? '#dc2626' : '#c81e32';
      const bridgeDark = isEvening ? '#5c1010' : '#881320';
      const bridgeHighlight = isEvening ? '#f87171' : '#ef4444';
      const t1 = bx - 88;
      const t2 = bx + 80;
      const leftAnchor = bx - 205;
      const rightAnchor = bx + 195;
      const deckY = hy - 22;
      const trussBottomY = hy - 16;
      const towerTopY = hy - 88;
      const waterBaseY = hy + 3;

      ctx.save();

      // Accurate Almada / Cacilhas South-Bank Escarpment Skyline (layered ochre limestone cliffs, green Mediterranean crest, Almada Velha hilltop town, Boca do Vento elevator & Cais do Ginjal)
      // 1) High western Cristo Rei plateau & steep Almada cliff ridge extending east toward Cacilhas
      ctx.fillStyle = isEvening ? '#1c2b40' : isGolden ? '#5b4b44' : '#4a6b54';
      ctx.beginPath();
      ctx.moveTo(bx + 12, hy + 1);
      ctx.lineTo(bx + 54, hy - 22);
      ctx.quadraticCurveTo(bx + 96, hy - 42, bx + 142, hy - 44); // High Cristo Rei 110m ridge
      ctx.lineTo(bx + 196, hy - 37); // Almada Velha hilltop crest
      ctx.lineTo(bx + 258, hy - 32); // Jardim do Castelo & Boca do Vento cliff rim
      ctx.quadraticCurveTo(bx + 306, hy - 26, bx + 345, hy - 10);
      ctx.lineTo(bx + 390, hy + 1);
      ctx.closePath();
      ctx.fill();

      // 2) Stratified ochre-limestone Almada cliff faces below the green pine ridge
      ctx.fillStyle = isEvening ? '#273549' : isGolden ? '#8c6954' : '#9c866d';
      ctx.beginPath();
      ctx.moveTo(bx + 42, hy + 1);
      ctx.lineTo(bx + 86, hy - 24);
      ctx.lineTo(bx + 150, hy - 26);
      ctx.lineTo(bx + 215, hy - 23);
      ctx.lineTo(bx + 266, hy - 19);
      ctx.lineTo(bx + 305, hy + 1);
      ctx.closePath();
      ctx.fill();
      // Sunlit horizontal ochre sandstone escarpment strata lines along Almada cliffs
      ctx.strokeStyle = isEvening ? 'rgba(148, 163, 184, 0.2)' : isGolden ? 'rgba(253, 224, 171, 0.42)' : 'rgba(229, 212, 184, 0.46)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx + 76, hy - 16);
      ctx.lineTo(bx + 258, hy - 13);
      ctx.moveTo(bx + 94, hy - 21);
      ctx.lineTo(bx + 242, hy - 18);
      ctx.stroke();

      // Shadowed rock crevices & green hillside stone-pine clusters on the escarpment
      ctx.fillStyle = isEvening ? '#152236' : isGolden ? '#4c3e36' : '#3d5c45';
      for (const [cx, cy, rx, ry] of [
        [bx + 92, hy - 22, 16, 6],
        [bx + 136, hy - 34, 18, 5],
        [bx + 168, hy - 26, 20, 7],
        [bx + 228, hy - 22, 18, 6],
        [bx + 278, hy - 15, 16, 5]
      ]) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3) Almada Velha hilltop whitewashed & terracotta houses crowning the cliff crest (east of Cristo Rei)
      for (let ax = bx + 168; ax <= bx + 262; ax += 13) {
        const ah = 5 + ((Math.round(ax) * 5) % 5);
        const crestY = hy - 35 + (ax - (bx + 168)) * 0.06;
        ctx.fillStyle = isEvening ? '#94a3b8' : (Math.round(ax) % 2 === 0 ? '#f8f5ef' : '#efe1c6');
        ctx.fillRect(ax, crestY - ah, 10, ah + 1);
        ctx.fillStyle = isEvening ? '#7c2d12' : '#c2410c';
        ctx.fillRect(ax - 1, crestY - ah - 2, 12, 2);
      }

      // 4) Iconic Elevador Panoramico da Boca do Vento (vertical glass-and-steel lift tower + horizontal cliff skybridge!)
      const liftX = bx + 244;
      const liftTopY = hy - 33;
      ctx.fillStyle = isEvening ? '#475569' : '#64748b';
      ctx.fillRect(liftX - 2.2, liftTopY, 4.4, hy - 2 - liftTopY);
      ctx.fillStyle = isEvening ? '#bae6fd' : '#e0f2fe';
      ctx.fillRect(liftX - 1.1, liftTopY + 3, 2.2, hy - 8 - liftTopY);
      // Horizontal panoramic steel bridge connecting tower to Almada Velha cliff rim
      ctx.fillStyle = isEvening ? '#64748b' : '#475569';
      ctx.fillRect(liftX - 14, liftTopY + 1, 16, 2.6);

      // 5) Historic Cais do Ginjal weathered ochre & pastel riverside warehouses along the base of the cliff
      const ginjalWalls = isEvening
        ? ['#475569', '#64748b', '#52525b']
        : ['#e8c589', '#f3ede2', '#d99b72', '#e2dfd5'];
      for (let gx = bx + 148; gx <= bx + 290; gx += 16) {
        const gh = 6 + ((Math.round(gx) * 3) % 4);
        ctx.fillStyle = ginjalWalls[Math.abs(Math.round(gx)) % ginjalWalls.length];
        ctx.fillRect(gx, hy - gh - 1, 14, gh + 1);
        ctx.fillStyle = isEvening ? '#7c2d12' : '#b84a32';
        ctx.fillRect(gx - 0.5, hy - gh - 3, 15, 2.2);
      }
      // Wooden Ponto Final waterfront restaurant jetty jutting out from Cais do Ginjal
      ctx.fillStyle = isEvening ? '#52525b' : '#8b5a34';
      ctx.fillRect(bx + 206, hy - 2, 28, 3);

      // 6) Cacilhas waterfront cottages & historic 3-masted wooden Fragata D. Fernando II e Gloria silhouette
      for (let hx = bx + 42; hx <= bx + 138; hx += 16) {
        const hh = 5 + ((Math.round(hx) * 7) % 5);
        ctx.fillStyle = isEvening ? '#cbd5e1' : '#f8fafc';
        ctx.fillRect(hx, hy - hh - 1, 12, hh);
        ctx.fillStyle = '#c2410c';
        ctx.fillRect(hx - 1, hy - hh - 3, 14, 2.2);
      }
      // Fragata D. Fernando II e Gloria 3-masted silhouette moored at Cacilhas point
      const fragX = bx + 302;
      ctx.fillStyle = isEvening ? '#1e293b' : '#452b1c';
      ctx.fillRect(fragX - 14, hy - 5, 28, 5);
      ctx.strokeStyle = isEvening ? '#64748b' : '#573c28';
      ctx.lineWidth = 1.2;
      for (const mx of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(fragX + mx, hy - 5);
        ctx.lineTo(fragX + mx, hy - 21);
        ctx.moveTo(fragX + mx - 4, hy - 14);
        ctx.lineTo(fragX + mx + 4, hy - 14);
        ctx.stroke();
      }

      // Shimmering bridge tower reflections on the Tagus surface below horizon
      ctx.fillStyle = isEvening ? 'rgba(248, 113, 113, 0.22)' : isGolden ? 'rgba(251, 146, 60, 0.28)' : 'rgba(200, 30, 50, 0.2)';
      for (const tx of [t1, t2]) {
        for (let ry = 2; ry < 26; ry += 4) {
          const rw = 8 + ry * 0.35;
          ctx.fillRect(tx - rw * 0.5 + Math.sin(animTime * 3 + ry) * 2, waterBaseY + ry, rw, 2);
        }
      }

      // Concrete Caisson Foundation Piers emerging from the Tagus River
      for (const tx of [t1, t2]) {
        ctx.fillStyle = isEvening ? '#64748b' : '#dfd8cb';
        ctx.fillRect(tx - 11, waterBaseY - 8, 22, 10);
        ctx.fillStyle = isEvening ? '#475569' : '#9c9488';
        ctx.fillRect(tx - 11, waterBaseY - 3, 22, 4);
        // White water foam ring around each pier
        ctx.fillStyle = 'rgba(240, 249, 255, 0.65)';
        ctx.fillRect(tx - 14, waterBaseY + 1, 28, 1.8);
      }

      // Approach Viaduct Piers on North & South banks
      ctx.fillStyle = isEvening ? '#475569' : '#94a3b8';
      for (const vx of [bx - 172, bx - 142, bx + 132, bx + 164]) {
        ctx.fillRect(vx - 2.5, trussBottomY, 5, waterBaseY - trussBottomY);
      }

      // Main Parabolic Catenary Suspension Cables & Vertical Suspender Cables
      const sampleCableY = (x) => {
        if (x <= t1) {
          const u = clamp((x - leftAnchor) / Math.max(1, t1 - leftAnchor), 0, 1);
          return deckY - Math.pow(u, 1.85) * (deckY - towerTopY);
        }
        if (x >= t2) {
          const u = clamp((rightAnchor - x) / Math.max(1, rightAnchor - t2), 0, 1);
          return deckY - Math.pow(u, 1.85) * (deckY - towerTopY);
        }
        const u = ((x - t1) / Math.max(1, t2 - t1)) * 2 - 1; // -1..1 across main span
        const sagY = deckY - 6;
        return sagY - u * u * (sagY - towerTopY);
      };

      // 28 Vertical Steel Suspender Dropper Cables
      ctx.strokeStyle = isEvening ? 'rgba(220, 38, 38, 0.68)' : 'rgba(185, 28, 28, 0.75)';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      for (let sx = leftAnchor + 10; sx <= rightAnchor - 10; sx += 10) {
        if (Math.abs(sx - t1) < 6 || Math.abs(sx - t2) < 6) continue;
        const cy = sampleCableY(sx);
        if (cy < deckY - 1.5) {
          ctx.moveTo(sx, cy);
          ctx.lineTo(sx, deckY);
        }
      }
      ctx.stroke();

      // Secondary back-span catenary cable (slightly offset for 3D stereo depth)
      ctx.strokeStyle = bridgeDark;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let sx = leftAnchor; sx <= rightAnchor; sx += 6) {
        const cy = sampleCableY(sx) - 1.5;
        if (sx === leftAnchor) ctx.moveTo(sx + 3, cy);
        else ctx.lineTo(sx + 3, cy);
      }
      ctx.stroke();

      // Primary foreground catenary suspension cable
      ctx.strokeStyle = bridgeCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let sx = leftAnchor; sx <= rightAnchor; sx += 5) {
        const cy = sampleCableY(sx);
        if (sx === leftAnchor) ctx.moveTo(sx, cy);
        else ctx.lineTo(sx, cy);
      }
      ctx.stroke();

      // Double-Deck Continuous Warren Truss Span (Upper Highway Deck + Lower Rail Deck + Diagonal Lattice)
      ctx.fillStyle = 'rgba(136, 19, 32, 0.35)';
      ctx.fillRect(leftAnchor, deckY, rightAnchor - leftAnchor, trussBottomY - deckY);

      ctx.strokeStyle = bridgeDark;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let sx = leftAnchor; sx < rightAnchor - 8; sx += 8) {
        ctx.moveTo(sx, deckY);
        ctx.lineTo(sx + 4, trussBottomY);
        ctx.lineTo(sx + 8, deckY);
      }
      ctx.stroke();

      ctx.strokeStyle = bridgeCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(leftAnchor - 10, deckY);
      ctx.lineTo(rightAnchor + 10, deckY);
      ctx.stroke();

      ctx.strokeStyle = bridgeDark;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(leftAnchor - 6, trussBottomY);
      ctx.lineTo(rightAnchor + 6, trussBottomY);
      ctx.stroke();

      // Twin Portal Steel Towers with Tapered Legs & Signature Diamond X-Bracing
      for (const tx of [t1, t2]) {
        // Left & right tapered A-frame tower legs
        ctx.fillStyle = bridgeDark;
        ctx.fillRect(tx - 6.5, towerTopY, 3.8, waterBaseY - 7 - towerTopY);
        ctx.fillStyle = bridgeCol;
        ctx.fillRect(tx + 2.7, towerTopY, 3.8, waterBaseY - 7 - towerTopY);
        ctx.fillStyle = bridgeHighlight;
        ctx.fillRect(tx - 5.5, towerTopY, 1.4, waterBaseY - 7 - towerTopY);

        // Horizontal portal cross-beams & 3 diamond X-bracing bays
        ctx.strokeStyle = bridgeCol;
        ctx.lineWidth = 1.5;
        for (const [yTop, yBot] of [
          [towerTopY + 3, towerTopY + 23],
          [towerTopY + 25, towerTopY + 46],
          [towerTopY + 48, deckY - 2],
          [trussBottomY + 1, waterBaseY - 8]
        ]) {
          ctx.beginPath();
          ctx.moveTo(tx - 6, yTop);
          ctx.lineTo(tx + 6, yTop);
          ctx.moveTo(tx - 6, yTop);
          ctx.lineTo(tx + 6, yBot);
          ctx.moveTo(tx + 6, yTop);
          ctx.lineTo(tx - 6, yBot);
          ctx.stroke();
        }

        // Tower saddle caps & glowing red aviation warning beacons
        ctx.fillStyle = bridgeHighlight;
        ctx.fillRect(tx - 7.5, towerTopY - 2.5, 15, 3);
        ctx.fillStyle = isEvening || isGolden ? '#fef08a' : '#ff4d4d';
        ctx.beginPath();
        ctx.arc(tx - 4.5, towerTopY - 4, 1.8, 0, Math.PI * 2);
        ctx.arc(tx + 4.5, towerTopY - 4, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Santuario de Cristo Rei on the Almada Cliff Escarpment (4-column tapered pedestal + statue with outstretched arms)
      const crX = bx + 138;
      const cliffTopY = hy - 42;
      const pedTopY = cliffTopY - 36;
      // Warm evening sanctuary floodlight glow around Cristo Rei at dusk/night
      if (isEvening || isGolden) {
        const crGlow = ctx.createRadialGradient(crX, pedTopY - 6, 2, crX, pedTopY - 6, 28);
        crGlow.addColorStop(0, 'rgba(254, 243, 199, 0.55)');
        crGlow.addColorStop(0.55, 'rgba(251, 191, 36, 0.16)');
        crGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = crGlow;
        ctx.beginPath();
        ctx.arc(crX, pedTopY - 6, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      // Tapered 4-pillar limestone monument pedestal
      ctx.fillStyle = isEvening ? '#cbd5e1' : isGolden ? '#f3dec3' : '#e7e0d2';
      ctx.beginPath();
      ctx.moveTo(crX - 8.5, cliffTopY);
      ctx.lineTo(crX - 5.6, pedTopY);
      ctx.lineTo(crX + 5.6, pedTopY);
      ctx.lineTo(crX + 8.5, cliffTopY);
      ctx.closePath();
      ctx.fill();
      // Shadowed central archway cleft inside the Cristo Rei pedestal
      ctx.fillStyle = isEvening ? '#1e293b' : '#78716c';
      ctx.beginPath();
      ctx.moveTo(crX - 2.3, cliffTopY);
      ctx.lineTo(crX - 1.7, pedTopY + 7);
      ctx.arc(crX, pedTopY + 7, 1.7, Math.PI, 0);
      ctx.lineTo(crX + 2.3, cliffTopY);
      ctx.closePath();
      ctx.fill();
      // Observation deck cornice
      ctx.fillStyle = isEvening ? '#f1f5f9' : '#f5f0e6';
      ctx.fillRect(crX - 7.5, pedTopY - 2, 15, 2.5);
      // Christ the Redeemer statue with outstretched arms & head silhouette
      ctx.fillStyle = isEvening ? '#fef9c3' : '#faf7f0';
      ctx.fillRect(crX - 2.1, pedTopY - 13.5, 4.2, 11.5);
      ctx.fillRect(crX - 10.5, pedTopY - 11, 21, 2.4);
      ctx.beginPath();
      ctx.arc(crX, pedTopY - 15.2, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Farol de Cacilhas red 1886 cast-iron lighthouse at the water's edge east of Cais do Ginjal
      const farolX = bx + 286;
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(farolX - 2.6, hy - 16, 5.2, 15);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(farolX - 3.2, hy - 18, 6.4, 2.2);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(farolX, hy - 19.6, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // 3A-East) Iconic White 12.3 km Cable-Stayed Ponte Vasco da Gama (1998) across the Eastern Tagus Estuary (Parque das Nacoes / Oriente)
    if (riverVis.canSeeEastRiver) {
      const vascoYaw = Math.PI * 0.24;
      const relVasco = Math.atan2(Math.sin(vascoYaw - cam.yaw), Math.cos(vascoYaw - cam.yaw));
      if (Math.abs(relVasco) < 1.05) {
        const vx = w * 0.5 + relVasco * this.focal;
        const deckY = hy - 14;
        const p1 = vx - 64;
        const p2 = vx + 64;
        const pylonTopY = hy - 94;
        const leftEnd = vx - 250;
        const rightEnd = vx + 290;
        const whiteMain = isEvening ? '#cbd5e1' : isGolden ? '#fff7ed' : '#f8fafc';
        const whiteShade = isEvening ? '#64748b' : '#cbd5e1';
        const cableCol = isEvening ? 'rgba(226, 232, 240, 0.72)' : 'rgba(248, 250, 252, 0.88)';

        ctx.save();
        // Low distant Montijo / Alcochete south-bank salt-flat horizon across wide Mar da Palha estuary
        ctx.fillStyle = isEvening ? '#1e293b' : isGolden ? '#7c6a5c' : '#6c8577';
        ctx.beginPath();
        ctx.moveTo(vx + 70, hy + 1);
        ctx.quadraticCurveTo(vx + 185, hy - 12, vx + 310, hy - 6);
        ctx.lineTo(vx + 350, hy + 1);
        ctx.closePath();
        ctx.fill();

        // Shimmering white pylon reflections on the eastern Tagus Estuary
        ctx.fillStyle = isEvening ? 'rgba(226, 232, 240, 0.22)' : 'rgba(255, 255, 255, 0.32)';
        for (const px of [p1, p2]) {
          for (let ry = 2; ry < 28; ry += 4) {
            const rw = 7 + ry * 0.3;
            ctx.fillRect(px - rw * 0.5 + Math.sin(animTime * 2.6 + ry) * 2, hy + ry, rw, 2);
          }
        }

        // Long sweeping 12.3 km white prestressed concrete viaduct piers stretching across the estuary
        ctx.fillStyle = whiteShade;
        for (let pierX = leftEnd + 16; pierX <= rightEnd - 12; pierX += 22) {
          if (Math.abs(pierX - p1) < 12 || Math.abs(pierX - p2) < 12) continue;
          ctx.fillRect(pierX - 1.5, deckY + 2, 3, hy + 2 - (deckY + 2));
        }

        // Fan-shaped white harp stay cables radiating from both 150m H-shaped concrete pylons
        ctx.strokeStyle = cableCol;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        for (const px of [p1, p2]) {
          for (let k = 1; k <= 8; k += 1) {
            const anchorY = pylonTopY + 8 + k * 4.4;
            const spread = k * 10.5;
            ctx.moveTo(px - 2.5, anchorY);
            ctx.lineTo(px - spread, deckY);
            ctx.moveTo(px + 2.5, anchorY);
            ctx.lineTo(px + spread, deckY);
          }
        }
        ctx.stroke();

        // Sleek white curved highway deck spanning the entire eastern Tagus horizon
        ctx.strokeStyle = whiteMain;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(leftEnd, deckY + 4);
        ctx.quadraticCurveTo(vx, deckY - 4, rightEnd, deckY + 5);
        ctx.stroke();
        ctx.strokeStyle = whiteShade;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(leftEnd, deckY + 6.5);
        ctx.quadraticCurveTo(vx, deckY - 1.5, rightEnd, deckY + 7.5);
        ctx.stroke();

        // Twin 150-meter white concrete H-pylons (signature Ponte Vasco da Gama twin legs + upper portal crossbars)
        for (const px of [p1, p2]) {
          ctx.fillStyle = whiteMain;
          ctx.fillRect(px - 5.2, pylonTopY, 3.0, hy + 2 - pylonTopY);
          ctx.fillRect(px + 2.2, pylonTopY, 3.0, hy + 2 - pylonTopY);
          ctx.fillStyle = whiteShade;
          ctx.fillRect(px - 5.2, pylonTopY + 12, 10.4, 2.8);
          ctx.fillRect(px - 5.2, deckY + 2, 10.4, 3.2);
          // Red aviation beacons atop the 150m pylons
          ctx.fillStyle = isEvening || isGolden ? '#fef08a' : '#ef4444';
          ctx.beginPath();
          ctx.arc(px - 3.7, pylonTopY - 2.2, 1.8, 0, Math.PI * 2);
          ctx.arc(px + 3.7, pylonTopY - 2.2, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Distinctive 145m Torre Vasco da Gama curved steel sail silhouette on the northern Parque das Nacoes shoreline
        const sailX = vx - 178;
        ctx.strokeStyle = isEvening ? '#94a3b8' : '#e2e8f0';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(sailX, hy);
        ctx.lineTo(sailX, hy - 86);
        ctx.stroke();
        ctx.fillStyle = isEvening ? 'rgba(56, 189, 248, 0.35)' : 'rgba(224, 242, 254, 0.72)';
        ctx.beginPath();
        ctx.moveTo(sailX, hy - 82);
        ctx.quadraticCurveTo(sailX + 26, hy - 48, sailX, hy - 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = whiteMain;
        ctx.fillRect(sailX - 10, hy - 74, 22, 5);
        ctx.restore();
      }
    }

    // 3A-Air) Live Commercial Flights taking off & landing over Aeroporto Humberto Delgado (LIS Runway 03/21)!
    if (cam.camX >= 2300 && cam.camY <= -950) {
      const flights = [
        { baseYaw: -Math.PI * 0.42, speed: 0.055, altBase: 74, climb: 38, dir: 1, tailCol: '#dc2626', accentCol: '#16a34a', phase: 0.0 },
        { baseYaw: -Math.PI * 0.22, speed: 0.042, altBase: 118, climb: -32, dir: -1, tailCol: '#1d4ed8', accentCol: '#facc15', phase: 0.42 },
        { baseYaw: -Math.PI * 0.62, speed: 0.048, altBase: 92, climb: 26, dir: 1, tailCol: '#dc2626', accentCol: '#15803d', phase: 0.75 }
      ];
      ctx.save();
      for (let fi = 0; fi < flights.length; fi += 1) {
        const fl = flights[fi];
        const cycle = (animTime * fl.speed + fl.phase) % 1;
        const fYaw = fl.baseYaw + (cycle - 0.5) * 0.85 * fl.dir;
        const relF = Math.atan2(Math.sin(fYaw - cam.yaw), Math.cos(fYaw - cam.yaw));
        if (Math.abs(relF) > 0.98) continue;
        const fx = w * 0.5 + relF * this.focal;
        const fy = hy - (fl.altBase + cycle * fl.climb);
        const sc = 0.85 + (1 - Math.abs(cycle - 0.5) * 1.1) * 0.55;
        const pitchRad = (fl.climb > 0 ? -0.14 : 0.1) * fl.dir;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(pitchRad);
        // Subtle twin jet contrail fading behind aircraft
        const trailGrad = ctx.createLinearGradient(-72 * fl.dir * sc, 0, 0, 0);
        trailGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        trailGrad.addColorStop(1, isEvening ? 'rgba(226, 232, 240, 0.35)' : 'rgba(255, 255, 255, 0.55)');
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = 2.2 * sc;
        ctx.beginPath();
        ctx.moveTo(-72 * fl.dir * sc, 1.5 * sc);
        ctx.lineTo(-10 * fl.dir * sc, 1.5 * sc);
        ctx.stroke();
        // Swept main wings
        ctx.fillStyle = isEvening ? '#94a3b8' : '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(4 * fl.dir * sc, 0);
        ctx.lineTo(-10 * fl.dir * sc, -13 * sc);
        ctx.lineTo(-15 * fl.dir * sc, -13 * sc);
        ctx.lineTo(-5 * fl.dir * sc, 0);
        ctx.lineTo(-15 * fl.dir * sc, 11 * sc);
        ctx.lineTo(-10 * fl.dir * sc, 11 * sc);
        ctx.closePath();
        ctx.fill();
        // Sleek white airliner fuselage
        ctx.fillStyle = isEvening ? '#e2e8f0' : '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, 0, 19 * sc, 3.6 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cockpit windscreen
        ctx.fillStyle = '#0f172a';
        ctx.fillRect((fl.dir > 0 ? 11 : -15) * sc, -2 * sc, 4 * sc, 2 * sc);
        // Portuguese crimson & emerald tail fin
        ctx.fillStyle = fl.tailCol;
        ctx.beginPath();
        ctx.moveTo(-12 * fl.dir * sc, -1 * sc);
        ctx.lineTo(-19 * fl.dir * sc, -10.5 * sc);
        ctx.lineTo(-13 * fl.dir * sc, -10.5 * sc);
        ctx.lineTo(-7 * fl.dir * sc, -1 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = fl.accentCol;
        ctx.fillRect(-17 * fl.dir * sc, -6.5 * sc, 4.5 * sc, 2.2 * sc);
        // Blinking navigation strobe & bright nose landing light
        const strobeOn = Math.floor(animTime * 4 + fi) % 2 === 0;
        if (strobeOn) {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(-12 * fl.dir * sc, -12.5 * sc, 2.1 * sc, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(-12 * fl.dir * sc, 10.5 * sc, 2.1 * sc, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(17 * fl.dir * sc, 0.5 * sc, 2.4 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 3b) Animated Gliding Tagus Seagulls (Gaivotas do Tejo) soaring over the river estuary!
    if (!isEvening && riverVis.canSeeAnyRiver) {
      ctx.save();
      for (let g = 0; g < 8; g += 1) {
        const gullYaw = ((Math.PI * 0.16 + g * 0.24 + animTime * (0.016 + (g % 3) * 0.005)) % (Math.PI * 0.85)) + Math.PI * 0.08;
        const relG = Math.atan2(Math.sin(gullYaw - cam.yaw), Math.cos(gullYaw - cam.yaw));
        if (Math.abs(relG) > 0.96) continue;
        const gx = w * 0.5 + relG * this.focal;
        const gy = hy - 22 - (g % 4) * 26 + Math.sin(animTime * 2.4 + g * 1.3) * 7;
        const wing = Math.sin(animTime * 5.8 + g * 2.1) * 4.5;
        const span = 8 + (g % 3) * 2.5;
        ctx.strokeStyle = isGolden ? '#fff7ed' : '#f8fafc';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(gx - span, gy + wing);
        ctx.quadraticCurveTo(gx - span * 0.45, gy - 4, gx, gy);
        ctx.quadraticCurveTo(gx + span * 0.45, gy - 4, gx + span, gy + wing);
        ctx.stroke();
        // Slate wingtips characteristic of Atlantic yellow-legged Tagus gulls
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(gx - span, gy + wing);
        ctx.lineTo(gx - span * 0.72, gy + wing * 0.65);
        ctx.moveTo(gx + span, gy + wing);
        ctx.lineTo(gx + span * 0.72, gy + wing * 0.65);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4) Detailed Castelo de Sao Jorge & Stone Pine Hilltop + Panteao Nacional Dome when looking North-East
    const castleYaw = -0.78;
    const relCastle = Math.atan2(Math.sin(castleYaw - cam.yaw), Math.cos(castleYaw - cam.yaw));
    if (Math.abs(relCastle) < 0.92) {
      const cx = w * 0.5 + relCastle * this.focal;
      // Green stone-pine crown of Sao Jorge hill
      ctx.fillStyle = isEvening ? '#172e2a' : isGolden ? '#4a5d43' : '#3d6b4c';
      ctx.beginPath();
      ctx.moveTo(cx - 88, hy - 18);
      ctx.quadraticCurveTo(cx, hy - 44, cx + 88, hy - 18);
      ctx.closePath();
      ctx.fill();

      // Moorish limestone curtain walls with vertical rain weathering, diagonal rampart stair & 3 crenellated keep towers
      const wallCol = isEvening ? '#334155' : isGolden ? '#bfa084' : '#c8bfb0';
      const towerCol = isEvening ? '#475569' : isGolden ? '#d4b494' : '#d8d0c2';
      ctx.fillStyle = wallCol;
      ctx.fillRect(cx - 56, hy - 46, 112, 22);
      // Subtle vertical limestone weathering/rain streaks across curtain wall
      ctx.fillStyle = isEvening ? 'rgba(15, 23, 42, 0.35)' : 'rgba(92, 82, 70, 0.22)';
      for (let wx = -48; wx <= 46; wx += 14) {
        ctx.fillRect(cx + wx, hy - 46, 3.5, 22);
      }
      // Diagonal exterior stone rampart staircase & dark wrought-iron handrail climbing castle wall
      ctx.strokeStyle = isEvening ? '#94a3b8' : '#27272a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - 46, hy - 25);
      ctx.lineTo(cx - 10, hy - 45);
      ctx.stroke();
      for (const [tx, tw, th] of [[-58, 22, 34], [-12, 26, 38], [38, 22, 32]]) {
        ctx.fillStyle = towerCol;
        ctx.fillRect(cx + tx, hy - 24 - th, tw, th);
        // Narrow dark medieval arrow slits on towers
        ctx.fillStyle = isEvening ? '#0f172a' : '#292524';
        ctx.fillRect(cx + tx + tw * 0.5 - 1.2, hy - 14 - th, 2.4, 9);
        // Crenellated merlons along each tower top
        ctx.fillStyle = towerCol;
        for (let m = 0; m < tw - 3; m += 6) {
          ctx.fillRect(cx + tx + m, hy - 28 - th, 3.8, 4);
        }
      }
      // Fluttering Portuguese green-and-red flag crowning central keep tower
      ctx.strokeStyle = isEvening ? '#94a3b8' : '#e2e8f0';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + 1, hy - 66);
      ctx.lineTo(cx + 1, hy - 86);
      ctx.stroke();
      ctx.fillStyle = '#006600';
      ctx.fillRect(cx + 1, hy - 86, 6, 9);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(cx + 7, hy - 86, 9, 9);
      if (isEvening && typeof ctx.createRadialGradient === 'function') {
        const cGlow = ctx.createRadialGradient(cx, hy - 42, 8, cx, hy - 42, 92);
        cGlow.addColorStop(0, 'rgba(255, 226, 150, 0.32)');
        cGlow.addColorStop(1, 'rgba(255, 210, 120, 0)');
        ctx.fillStyle = cGlow;
        ctx.beginPath();
        ctx.arc(cx, hy - 42, 92, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let m = -52; m <= 50; m += 9) {
        ctx.fillStyle = wallCol;
        ctx.fillRect(cx + m, hy - 50, 5, 4);
      }
      // Towering gnarled stone-pine trunks & flat Mediterranean umbrella crowns framing Castelo courtyard
      for (const [px, ph] of [[-74, 48], [72, 44]]) {
        ctx.strokeStyle = isEvening ? '#292524' : '#4a3728';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx + px, hy - 14);
        ctx.lineTo(cx + px + (px < 0 ? 4 : -4), hy - 14 - ph);
        ctx.stroke();
        ctx.fillStyle = isEvening ? '#152e27' : isGolden ? '#3b5239' : '#2f5c3e';
        ctx.beginPath();
        ctx.ellipse(cx + px + (px < 0 ? 4 : -4), hy - 14 - ph, 22, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Sunlit cascade of Lisbon terracotta rooftops descending below the castle slope
      for (let rx = -66; rx <= 56; rx += 16) {
        ctx.fillStyle = isEvening ? '#475569' : '#f3ede2';
        ctx.fillRect(cx + rx, hy - 19, 13, 10);
        ctx.fillStyle = isEvening ? '#7c2d12' : '#c2410c';
        ctx.fillRect(cx + rx - 1, hy - 22, 15, 3.2);
      }
    }
  }

  drawGroundAndStreets(ctx, cam, state, isEvening, animTime, monthInfo = getMonthInfo()) {
    const w = this.viewWidth;
    const h = this.viewHeight;
    const hy = clamp(cam.horizonY, 60, h - 80);
    const wet = monthInfo.wetGround || 0;
    const brightSummer = (monthInfo.sunBrightness || 1) >= 1.15;

    // Base warm Lisbon calcada ground plane (shifts to glossy wet slate in rainy months, bright sun-bleached cream in July/August)
    const groundGrad = ctx.createLinearGradient(0, hy, 0, h);
    if (isEvening) {
      groundGrad.addColorStop(0, wet >= 0.4 ? '#2b3446' : '#3a4254');
      groundGrad.addColorStop(0.35, wet >= 0.4 ? '#384254' : '#4c5261');
      groundGrad.addColorStop(1, wet >= 0.4 ? '#454e60' : '#5d606c');
    } else if (wet >= 0.5) {
      groundGrad.addColorStop(0, '#969da6');
      groundGrad.addColorStop(0.28, '#abb1b8');
      groundGrad.addColorStop(1, '#bcc2c7');
    } else if (brightSummer) {
      groundGrad.addColorStop(0, '#dad2c2');
      groundGrad.addColorStop(0.28, '#eee6d6');
      groundGrad.addColorStop(1, '#f8f2e4');
    } else {
      groundGrad.addColorStop(0, '#c7c1b6');
      groundGrad.addColorStop(0.28, '#ddd6c8');
      groundGrad.addColorStop(1, '#eae3d6');
    }
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, hy, w, h - hy);

    // Tagus River Estuary water plane south of WATERFRONT_Y AND along the Eastern Parque das Nacoes riverfront (Mar da Palha)!
    // Only rendered when within realistic riverfront or elevated hill sightlines so inland neighborhoods never see false horizon water.
    const isGolden = getDayPhase(state.minutesOfDay).id === 'golden';
    const riverVis = computeRiverBridgeVisibility(cam.camX, cam.camY);
    if (riverVis.canSeeAnyRiver) {
      const waterDeep = isEvening ? '#0d233a' : isGolden ? '#1b4f72' : '#14527b';
      const waterMid = isEvening ? '#102b47' : isGolden ? '#226188' : '#1a6494';
      const waterNear = isEvening ? '#133354' : isGolden ? '#29729c' : '#1f73a6';
      // Real curved Tagus River north-bank coastline segments within sightline of the camera
      for (let i = 0; i < TAGUS_COASTLINE.length - 1; i += 1) {
        const a = TAGUS_COASTLINE[i];
        const b = TAGUS_COASTLINE[i + 1];
        const midX = (a.x + b.x) * 0.5;
        const midY = (a.y + b.y) * 0.5;
        if (Math.hypot(midX - cam.camX, midY - cam.camY) > 3600) continue;
        // Outward normal pointing south/east into the Tagus estuary
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        // Ensure normal points south/east (into water)
        const s = ny >= 0 ? 1 : -1;
        const wx = nx * s;
        const wy = ny * s;
        this.drawPoly3D(
          ctx,
          cam,
          [
            [a.x, a.y, 0],
            [b.x, b.y, 0],
            [b.x + wx * 6000, b.y + wy * 6000, 0],
            [a.x + wx * 6000, a.y + wy * 6000, 0]
          ],
          waterDeep
        );
        this.drawPoly3D(
          ctx,
          cam,
          [
            [a.x, a.y, 0.02],
            [b.x, b.y, 0.02],
            [b.x + wx * 1600, b.y + wy * 1600, 0.02],
            [a.x + wx * 1600, a.y + wy * 1600, 0.02]
          ],
          waterMid
        );
        this.drawPoly3D(
          ctx,
          cam,
          [
            [a.x, a.y, 0.04],
            [b.x, b.y, 0.04],
            [b.x + wx * 420, b.y + wy * 420, 0.04],
            [a.x + wx * 420, a.y + wy * 420, 0.04]
          ],
          waterNear
        );
      }
      // Eastern Parque das Nacoes Tagus Estuary shoreline (east of x = EAST_TAGUS_SHORE_X) so Oriente & Moscavide look directly out over the Tagus River!
      const eastShoreX = TAGUS_COASTLINE[TAGUS_COASTLINE.length - 1].x;
      if (riverVis.canSeeEastRiver) {
        this.drawPoly3D(
          ctx,
          cam,
          [
            [eastShoreX, -20000, 0.02],
            [WORLD_MAX_X + 14000, -20000, 0.02],
            [WORLD_MAX_X + 14000, WATERFRONT_Y + 2000, 0.02],
            [eastShoreX, WATERFRONT_Y + 2000, 0.02]
          ],
          waterMid
        );
        // Brighter nearshore Tagus band & gentle drifting wave glints right beside Passeio das Tagides boardwalk
        this.drawPoly3D(
          ctx,
          cam,
          [
            [eastShoreX, -20000, 0.04],
            [eastShoreX + 260, -20000, 0.04],
            [eastShoreX + 260, WATERFRONT_Y + 200, 0.04],
            [eastShoreX, WATERFRONT_Y + 200, 0.04]
          ],
          waterNear
        );
        const eastWaveShift = (animTime * 22) % 90;
        const eastWaveCol = isEvening ? 'rgba(186, 230, 253, 0.22)' : 'rgba(224, 242, 254, 0.34)';
        for (let wy = -16000; wy <= -8000; wy += 120) {
          if (Math.abs(wy - cam.camY) > 1550) continue;
          for (let wxOff = 24; wxOff <= 380; wxOff += 88) {
            const gx = eastShoreX + wxOff + ((Math.abs(wy) * 17) % 28);
            const gy = wy + eastWaveShift * 0.35;
            if (Math.hypot(gx - cam.camX, gy - cam.camY) > 1550) continue;
            this.drawLine3D(ctx, cam, [gx, gy, 0.08], [gx + 34, gy + 8, 0.08], eastWaveCol, 1.5);
          }
        }
      }

      // Animated Tagus River wave crests, foam glints & golden sunlight reflection path
      const waveShift = (animTime * 24) % 110;
      const waveCol = isEvening
        ? 'rgba(186, 230, 253, 0.24)'
        : isGolden
          ? 'rgba(254, 215, 170, 0.48)'
          : 'rgba(224, 242, 254, 0.42)';
      const foamCol = isEvening ? 'rgba(224, 242, 254, 0.35)' : 'rgba(255, 255, 255, 0.62)';
      for (let ry = WATERFRONT_Y + 26; ry < WATERFRONT_Y + 1450; ry += Math.max(38, Math.round((ry - WATERFRONT_Y) * 0.22))) {
        const rowOffset = ((ry * 37) % 130) + waveShift * (ry < WATERFRONT_Y + 300 ? 1 : 0.45);
        for (let rx = -300 + rowOffset; rx < WORLD_WIDTH + 300; rx += 135) {
          if (Math.hypot(rx - cam.camX, ry - cam.camY) > 1750) continue;
          const wLen = 36 + ((ry - WATERFRONT_Y) * 0.05);
          this.drawLine3D(ctx, cam, [rx, ry, 0.08], [rx + wLen, ry + 3, 0.08], waveCol, 1.8);
          this.drawLine3D(ctx, cam, [rx + 10, ry - 2, 0.09], [rx + wLen * 0.55, ry - 1, 0.09], foamCol, 1.1);
        }
      }

      // Traditional Tagus Fragata Sailboats & Transtejo Catamaran gliding across the river in 3D
      const boats = [
        { x: 420 + ((animTime * 16) % 1600), y: WATERFRONT_Y + 185, sailCol: '#c2410c', hullCol: '#451a03', dir: 1 },
        { x: 1880 - ((animTime * 13) % 1600), y: WATERFRONT_Y + 380, sailCol: '#f59e0b', hullCol: '#1e3a5f', dir: -1 },
        { x: 1120 + Math.sin(animTime * 0.25) * 380, y: WATERFRONT_Y + 680, sailCol: '#f8fafc', hullCol: '#ea580c', dir: 1 }
      ];
      for (const b of boats) {
        if (Math.hypot(b.x - cam.camX, b.y - cam.camY) > 1650) continue;
        // Night/golden vertical shimmering water reflection columns on dark Tagus surface (Terreiro do Paco ferry view)
        if (isEvening || isGolden) {
          for (let ri = 1; ri <= 7; ri += 1) {
            const ry = b.y + ri * 14;
            const sway = Math.sin(animTime * 3.4 + ri * 0.9 + b.x * 0.01) * (4 + ri * 1.1);
            const halfW = Math.max(4, 18 - ri * 1.6);
            this.drawLine3D(
              ctx,
              cam,
              [b.x - halfW + sway, ry, 0.2],
              [b.x + halfW + sway, ry, 0.2],
              isEvening ? `rgba(255, 214, 128, ${(0.42 - ri * 0.048).toFixed(2)})` : `rgba(253, 186, 116, ${(0.34 - ri * 0.04).toFixed(2)})`,
              2.6
            );
          }
        }
        // White bow & stern wake on water
        this.drawLine3D(ctx, cam, [b.x - b.dir * 38, b.y, 0.2], [b.x + b.dir * 20, b.y, 0.2], 'rgba(240, 249, 255, 0.7)', 2.2);
        // Wooden hull
        this.drawPoly3D(
          ctx,
          cam,
          [
            [b.x - 24, b.y, 0.3],
            [b.x + 24, b.y, 0.3],
            [b.x + 30, b.y, 8.5],
            [b.x - 28, b.y, 8.5]
          ],
          shadeColor(b.hullCol, 1, isEvening),
          '#f8fafc',
          1
        );
        // Warm lit cabin portholes & deck lantern glow on Tagus ferry at evening/golden hour
        if (isEvening || isGolden) {
          for (const pxOff of [-14, -4, 6, 16]) {
            const pPt = this.projectWorldPt(cam, b.x + pxOff, b.y - 0.5, 5.2);
            if (pPt && pPt.cz > 24) {
              ctx.fillStyle = '#fef08a';
              ctx.fillRect(pPt.x - 1.8, pPt.y - 1.2, 3.6, 2.4);
            }
          }
        }
        // Lateen mainsail & jib sail catching the Tagus breeze
        this.drawPoly3D(
          ctx,
          cam,
          [
            [b.x - 16 * b.dir, b.y, 9.5],
            [b.x + 20 * b.dir, b.y, 9.5],
            [b.x - 2 * b.dir, b.y, 52]
          ],
          shadeColor(b.sailCol, 1, isEvening),
          'rgba(255, 255, 255, 0.65)',
          1
        );
        this.drawPoly3D(
          ctx,
          cam,
          [
            [b.x + 4 * b.dir, b.y, 10],
            [b.x + 26 * b.dir, b.y, 10],
            [b.x + 3 * b.dir, b.y, 42]
          ],
          shadeColor('#fef3c7', 0.96, isEvening)
        );
      }
    }

    // Perspective-Correct Hand-Laid Lisbon Calçada Portuguesa & Curved Leque Cobblestone Floor-Caster!
    // Renders true-scale 5cm limestone/basalt mosaic tesserae across every street, sidewalk, plaza, and Tagus promenade.
    const renderedTexGround = this.renderPerspectiveCalcadaGround(ctx, cam, hy, isEvening, isGolden, wet, brightSummer);

    // Outer-Lisbon Landscaped Park Lawns, Parque Eduardo VII Formal Boxwood Parterre Avenue, Gulbenkian & Campo Grande Lakes, and Sete Rios Zoo Grounds!
    for (const pz of OUTER_LISBOA_PARK_ZONES) {
      const pcx = pz.x + pz.w * 0.5;
      const pcy = pz.y + pz.h * 0.5;
      if (Math.hypot(pcx - cam.camX, pcy - cam.camY) > MAX_VIEW_DIST + 420) continue;
      if (pz.kind === 'parque-eduardo-vii') {
        const x0 = pz.parterreX;
        const y0 = pz.parterreY;
        const x1 = x0 + pz.parterreW;
        const y1 = y0 + pz.parterreH;
        const zN = getTerrainElevation((x0 + x1) * 0.5, y0) + 0.32;
        const zS = getTerrainElevation((x0 + x1) * 0.5, y1) + 0.32;
        // Sloped emerald parterre lawn ascending from Marques de Pombal up to Parque summit
        this.drawPoly3D(
          ctx, cam,
          [[x0, y0, zN], [x1, y0, zN], [x1, y1, zS], [x0, y1, zS]],
          isEvening ? '#153827' : '#3a7d4c',
          '#e5ded0',
          1.4
        );
        // Central white limestone promenade & flanking boxwood parterre quadrants
        const mx = pz.rotundaX;
        this.drawPoly3D(
          ctx, cam,
          [[mx - 42, y0, zN + 0.2], [mx + 42, y0, zN + 0.2], [mx + 42, y1, zS + 0.2], [mx - 42, y1, zS + 0.2]],
          isEvening ? '#94a3b8' : '#efe9dc'
        );
        // Circular Marques de Pombal Rotunda turf & mosaic ring
        const rz = getTerrainElevation(pz.rotundaX, pz.rotundaY) + 0.35;
        const rotPts = [];
        for (let k = 0; k < 14; k += 1) {
          const a = (k / 14) * Math.PI * 2;
          rotPts.push([pz.rotundaX + Math.cos(a) * 58, pz.rotundaY + Math.sin(a) * 58, rz]);
        }
        this.drawPoly3D(ctx, cam, rotPts, isEvening ? '#163a2a' : '#2f7a48', '#f5efe2', 1.8);
      } else if (pz.kind === 'jardim-zoologico') {
        // Sete Rios Zoo botanical savanna & garden lawns north and south of Metro Jardim Zoologico
        for (const [bx, by, bw, bh, col] of [
          [pz.x, pz.y, pz.w, 310, isEvening ? '#1b3b2a' : '#4d8a54'],
          [pz.southLawnX, pz.southLawnY, pz.southLawnW, pz.southLawnH, isEvening ? '#173828' : '#3e7c4c']
        ]) {
          const gz = getTerrainElevation(bx + bw * 0.5, by + bh * 0.5) + 0.32;
          this.drawPoly3D(
            ctx, cam,
            [[bx, by, gz], [bx + bw, by, gz], [bx + bw, by + bh, gz], [bx, by + bh, gz]],
            col,
            '#b5835a',
            1.2
          );
        }
      } else if (pz.lakeX != null) {
        // Jardins da Gulbenkian & Jardim do Campo Grande landscaped lawns + shimmering reflecting lakes
        const gz = getTerrainElevation(pcx, pcy) + 0.3;
        this.drawPoly3D(
          ctx, cam,
          [[pz.x, pz.y, gz], [pz.x + pz.w, pz.y, gz], [pz.x + pz.w, pz.y + pz.h, gz], [pz.x, pz.y + pz.h, gz]],
          isEvening ? '#173626' : '#448250'
        );
        const lz = gz + 0.25;
        this.drawPoly3D(
          ctx, cam,
          [[pz.lakeX, pz.lakeY, lz], [pz.lakeX + pz.lakeW, pz.lakeY, lz], [pz.lakeX + pz.lakeW, pz.lakeY + pz.lakeH, lz], [pz.lakeX, pz.lakeY + pz.lakeH, lz]],
          isEvening ? '#0e3a5c' : '#0284c7',
          '#bae6fd',
          1.3
        );
      } else {
        const gz = getTerrainElevation(pcx, pcy) + 0.3;
        this.drawPoly3D(
          ctx, cam,
          [[pz.x, pz.y, gz], [pz.x + pz.w, pz.y, gz], [pz.x + pz.w, pz.y + pz.h, gz], [pz.x, pz.y + pz.h, gz]],
          isEvening ? '#173626' : '#3f7d52',
          '#d6cfc2',
          1.1
        );
      }
      // Subtle organic park lawn details: spring meadow daisies & ducks/ducklings (inspired by Jardim da Estrela)
      const pzDist = Math.hypot(pcx - cam.camX, pcy - cam.camY);
      if (pzDist < 720) {
        const isSpringOrSummer = (monthInfo.month || 5) >= 3 && (monthInfo.month || 5) <= 8;
        const baseGz = getTerrainElevation(pcx, pcy) + 0.55;
        if (isSpringOrSummer) {
          ctx.fillStyle = isEvening ? 'rgba(226, 232, 240, 0.45)' : 'rgba(255, 252, 240, 0.88)';
          for (let di = 0; di < 14; di += 1) {
            const dx = pz.x + ((di * 73 + Math.round(pz.x)) % Math.max(40, Math.round(pz.w * 0.82))) + pz.w * 0.08;
            const dy = pz.y + ((di * 59 + Math.round(pz.y)) % Math.max(40, Math.round(pz.h * 0.82))) + pz.h * 0.08;
            const dp = this.projectWorldPt(cam, dx, dy, getTerrainElevation(dx, dy) + 0.5);
            if (!dp || dp.cz > 560) continue;
            const r = clamp((1.9 * this.focal) / dp.cz, 0.9, 3.0);
            ctx.beginPath();
            ctx.arc(dp.x, dp.y, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Ducks & ducklings near park lawns/lakes (Jardim da Estrela, Gulbenkian, Campo Grande)
        const isDuckPark = pz.lakeX != null || pz.kind === 'jardim-da-estrela' || /estrela|gulbenkian|campo-grande/i.test(pz.id || pz.kind || pz.name || '');
        if (isDuckPark && pzDist < 540) {
          const anchorX = pz.lakeX != null ? pz.lakeX + 24 : pcx;
          const anchorY = pz.lakeY != null ? pz.lakeY - 18 : pcy;
          const ducks = [
            { ox: 0, oy: 0, s: 1.0, col: '#f8fafc' },
            { ox: 14, oy: 8, s: 0.55, col: '#a89f91' },
            { ox: 22, oy: -4, s: 0.52, col: '#b8a894' },
            { ox: -12, oy: 11, s: 0.5, col: '#9e8c76' }
          ];
          for (const d of ducks) {
            const wPt = this.projectWorldPt(cam, anchorX + d.ox + Math.sin(animTime * 0.9 + d.ox) * 3, anchorY + d.oy, baseGz + 1.2);
            if (!wPt || wPt.cz > 420) continue;
            const ds = clamp((4.2 * d.s * this.focal) / wPt.cz, 1.5, 9);
            ctx.fillStyle = shadeColor(d.col, 1.0, isEvening);
            ctx.beginPath();
            ctx.ellipse(wPt.x, wPt.y, ds * 1.25, ds * 0.72, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(wPt.x + ds * 0.9, wPt.y - ds * 0.55, ds * 0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(wPt.x + ds * 1.25, wPt.y - ds * 0.62, ds * 0.38, ds * 0.2);
          }
        }
      }
    }

    // Parque das Nacoes (Expo '98) Jardins da Agua ground-level reflecting pools, stepped cascades & wooden boardwalks
    if (cam.camX >= 2700 && cam.camY >= -700) {
      for (const st of EXPO98_PARK_STRUCTURES) {
        if (st.type !== 'water-garden') continue;
        const zNW = getTerrainElevation(st.x, st.y) + 0.35;
        const zNE = getTerrainElevation(st.x + st.w, st.y) + 0.35;
        const zSE = getTerrainElevation(st.x + st.w, st.y + st.h) + 0.35;
        const zSW = getTerrainElevation(st.x, st.y + st.h) + 0.35;
        const zAt = (wx, wy) => {
          const tx = clamp((wx - st.x) / st.w, 0, 1);
          const ty = clamp((wy - st.y) / st.h, 0, 1);
          const zTop = zNW + (zNE - zNW) * tx;
          const zBot = zSW + (zSE - zSW) * tx;
          return zTop + (zBot - zTop) * ty;
        };
        // Terrain-conforming limestone rim border
        this.drawPoly3D(
          ctx, cam,
          [
            [st.x - 4, st.y - 4, zAt(st.x, st.y)],
            [st.x + st.w + 4, st.y - 4, zAt(st.x + st.w, st.y)],
            [st.x + st.w + 4, st.y + st.h + 4, zAt(st.x + st.w, st.y + st.h)],
            [st.x - 4, st.y + st.h + 4, zAt(st.x, st.y + st.h)]
          ],
          isEvening ? '#475569' : '#d6cfc2',
          '#64748b',
          1
        );
        // Terrain-conforming shimmering turquoise reflecting basin
        this.drawPoly3D(
          ctx, cam,
          [
            [st.x, st.y, zAt(st.x, st.y) + 0.2],
            [st.x + st.w, st.y, zAt(st.x + st.w, st.y) + 0.2],
            [st.x + st.w, st.y + st.h, zAt(st.x + st.w, st.y + st.h) + 0.2],
            [st.x, st.y + st.h, zAt(st.x, st.y + st.h) + 0.2]
          ],
          isEvening ? '#0e3a5c' : '#0ea5e9',
          '#7dd3fc',
          1.2
        );
        // Stepped hydraulic cascade channels & sparkling foam ripples
        for (let cy = st.y + 24; cy < st.y + st.h - 14; cy += 36) {
          const shift = Math.sin(animTime * 3.2 + cy * 0.08) * 6;
          this.drawLine3D(ctx, cam, [st.x + 8, cy, zAt(st.x + 8, cy) + 0.4], [st.x + st.w - 8, cy, zAt(st.x + st.w - 8, cy) + 0.4], 'rgba(224, 242, 254, 0.72)', 2.0);
          this.drawLine3D(ctx, cam, [st.x + 18 + shift, cy + 10, zAt(st.x + 18 + shift, cy + 10) + 0.45], [st.x + st.w - 18 + shift, cy + 10, zAt(st.x + st.w - 18 + shift, cy + 10) + 0.45], 'rgba(255, 255, 255, 0.55)', 1.2);
        }
        // Wooden Expo '98 boardwalk bridges crossing Jardins da Agua
        for (const by of [st.y + 52, st.y + 148]) {
          this.drawPoly3D(
            ctx, cam,
            [
              [st.x - 4, by - 9, zAt(st.x, by - 9) + 1.2],
              [st.x + st.w + 4, by - 9, zAt(st.x + st.w, by - 9) + 1.2],
              [st.x + st.w + 4, by + 9, zAt(st.x + st.w, by + 9) + 1.2],
              [st.x - 4, by + 9, zAt(st.x, by + 9) + 1.2]
            ],
            isEvening ? '#6b4f35' : '#b5835a',
            '#78350f',
            1
          );
        }
      }

      // Caminho da Agua iridescent mosaic canal, flanked wooden walkways, white-legged benches & blue-white striped planters (IMG00149, IMG00153, IMG00156)
      const mosaicCols = ['#7dd3fc', '#a5b4fc', '#c4b5fd', '#67e8f9', '#818cf8', '#93c5fd'];
      for (let sy = -135; sy < 790; sy += 75) {
        const sy2 = Math.min(790, sy + 75);
        const z0 = getTerrainElevation(3434, sy) + 0.35;
        const z1 = getTerrainElevation(3434, sy2) + 0.35;
        // Flanking weathered wooden plank walkways
        this.drawPoly3D(ctx, cam, [[3402, sy, z0 + 0.1], [3422, sy, z0 + 0.1], [3422, sy2, z1 + 0.1], [3402, sy2, z1 + 0.1]], isEvening ? '#453b32' : '#6e5e4f', '#3d342c', 0.8);
        this.drawPoly3D(ctx, cam, [[3446, sy, z0 + 0.1], [3466, sy, z0 + 0.1], [3466, sy2, z1 + 0.1], [3446, sy2, z1 + 0.1]], isEvening ? '#453b32' : '#6e5e4f', '#3d342c', 0.8);
        // Sunken mosaic canal base border
        this.drawPoly3D(ctx, cam, [[3421, sy, z0], [3447, sy, z0], [3447, sy2, z1], [3421, sy2, z1]], isEvening ? '#1e3a5f' : '#334155', '#64748b', 0.7);
        // Iridescent pastel square mosaic tiles (4 columns x 3 rows per segment)
        const rows = 3;
        const tCols = 4;
        for (let r = 0; r < rows; r += 1) {
          const ty0 = sy + ((sy2 - sy) * r) / rows;
          const ty1 = sy + ((sy2 - sy) * (r + 1)) / rows;
          const tz0 = z0 + ((z1 - z0) * r) / rows;
          const tz1 = z0 + ((z1 - z0) * (r + 1)) / rows;
          for (let c = 0; c < tCols; c += 1) {
            const tx0 = 3422 + (24 * c) / tCols;
            const tx1 = 3422 + (24 * (c + 1)) / tCols;
            const col = mosaicCols[(Math.abs(Math.floor(sy / 75) * 3 + r * 5 + c)) % mosaicCols.length];
            this.drawPoly3D(
              ctx, cam,
              [[tx0, ty0, tz0 + 0.05], [tx1, ty0, tz0 + 0.05], [tx1, ty1, tz1 + 0.05], [tx0, ty1, tz1 + 0.05]],
              shadeColor(col, isEvening ? 0.6 : 0.95, isEvening),
              'rgba(255,255,255,0.26)',
              0.4
            );
          }
        }
        // Glossy moving water shimmer line
        const wOff = Math.sin(animTime * 2.8 + sy * 0.05) * 4;
        this.drawLine3D(ctx, cam, [3434 + wOff, sy + 12, z0 + 0.25], [3434 - wOff * 0.5, sy2 - 12, z1 + 0.25], 'rgba(255, 255, 255, 0.58)', 1.2);
      }
      // Periodic white-legged wooden park benches lining the canal walkway
      for (let by = -45; by <= 710; by += 155) {
        const bz = getTerrainElevation(3412, by) + 0.45;
        this.drawLine3D(ctx, cam, [3410, by - 8, bz], [3410, by - 8, bz + 5], '#f1f5f9', 1.8);
        this.drawLine3D(ctx, cam, [3410, by + 8, bz], [3410, by + 8, bz + 5], '#f1f5f9', 1.8);
        this.drawPoly3D(ctx, cam, [[3407, by - 10, bz + 5], [3414, by - 10, bz + 5], [3414, by + 10, bz + 5], [3407, by + 10, bz + 5]], isEvening ? '#574a3e' : '#8d7b68', '#443a31', 0.8);
        this.drawPoly3D(ctx, cam, [[3407, by - 10, bz + 5.2], [3408, by - 10, bz + 10], [3408, by + 10, bz + 10], [3407, by + 10, bz + 5.2]], isEvening ? '#4b4036' : '#7c6c5b', '#443a31', 0.7);
      }
      // Blue-and-white vertically striped Expo '98 square planters/benches (IMG00149, IMG00156)
      for (const py of [-80, 180, 460, 720]) {
        const pz = getTerrainElevation(3394, py) + 0.4;
        for (let si = 0; si < 4; si += 1) {
          const sx0 = 3388 + si * 3;
          const sCol = si % 2 === 0 ? '#f8fafc' : '#1d4ed8';
          this.drawPoly3D(ctx, cam, [[sx0, py + 6, pz], [sx0 + 3, py + 6, pz], [sx0 + 3, py + 6, pz + 9], [sx0, py + 6, pz + 9]], shadeColor(sCol, 1.0, isEvening));
          this.drawPoly3D(ctx, cam, [[sx0, py - 6, pz], [sx0 + 3, py - 6, pz], [sx0 + 3, py - 6, pz + 9], [sx0, py - 6, pz + 9]], shadeColor(sCol, 0.9, isEvening));
        }
        this.drawPoly3D(ctx, cam, [[3388, py - 6, pz + 9], [3400, py - 6, pz + 9], [3400, py + 6, pz + 9], [3388, py + 6, pz + 9]], isEvening ? '#cbd5e1' : '#f1f5f9', '#1e3a8a', 0.8);
      }

      // Passeio das Tagides wooden boardwalk pier, pale concrete seating blocks, white 4-rail guardrail & overhead Telecabine Lisboa!
      const pierX0 = EAST_TAGUS_SHORE_X - 44;
      const pierX1 = EAST_TAGUS_SHORE_X;
      const pierSegZ = (py) => getTerrainElevation(pierX0, py) + 0.45;
      // Terrain-conforming wooden boardwalk segments (prevents burying north slope or floating south end)
      for (let sy = -620; sy < 960; sy += 120) {
        const sy2 = Math.min(960, sy + 120);
        const z0 = pierSegZ(sy);
        const z1 = pierSegZ(sy2);
        this.drawPoly3D(ctx, cam, [[pierX0, sy, z0], [pierX1, sy, z0], [pierX1, sy2, z1], [pierX0, sy2, z1]], isEvening ? '#4b4137' : '#7c6c5b', '#473c32', 1.1);
        for (let px = pierX0 + 8; px < pierX1; px += 9) {
          this.drawLine3D(ctx, cam, [px, sy, z0 + 0.15], [px, sy2, z1 + 0.15], isEvening ? 'rgba(30, 26, 22, 0.5)' : 'rgba(68, 56, 44, 0.48)', 0.9);
        }
        for (const rz of [6, 11, 16, 21.5]) {
          this.drawLine3D(ctx, cam, [pierX1 - 1, sy, z0 + rz], [pierX1 - 1, sy2, z1 + rz], isEvening ? '#cbd5e1' : '#f8fafc', rz > 20 ? 2.2 : 1.3);
        }
      }
      // Solid grounded pale concrete seawall seating blocks & glossy white guardrail stanchions
      for (let by = -560; by <= 880; by += 180) {
        const bz0 = pierSegZ(by);
        const bz1 = pierSegZ(by + 58);
        const topZ0 = bz0 + 8;
        const topZ1 = bz1 + 8;
        this.drawPoly3D(ctx, cam, [[pierX0 - 12, by, topZ0], [pierX0 - 2, by, topZ0], [pierX0 - 2, by + 58, topZ1], [pierX0 - 12, by + 58, topZ1]], isEvening ? '#94a3b8' : '#e2e8f0', '#475569', 1.0);
        this.drawPoly3D(ctx, cam, [[pierX0 - 12, by, bz0], [pierX0 - 12, by + 58, bz1], [pierX0 - 12, by + 58, topZ1], [pierX0 - 12, by, topZ0]], isEvening ? '#64748b' : '#cbd5e1', '#475569', 0.9);
        this.drawPoly3D(ctx, cam, [[pierX0 - 2, by, bz0], [pierX0 - 2, by + 58, bz1], [pierX0 - 2, by + 58, topZ1], [pierX0 - 2, by, topZ0]], isEvening ? '#64748b' : '#cbd5e1', '#475569', 0.9);
        this.drawPoly3D(ctx, cam, [[pierX0 - 12, by + 58, bz1], [pierX0 - 2, by + 58, bz1], [pierX0 - 2, by + 58, topZ1], [pierX0 - 12, by + 58, topZ1]], isEvening ? '#475569' : '#b8c3d0', '#475569', 0.9);
        this.drawPoly3D(ctx, cam, [[pierX0 - 12, by, bz0], [pierX0 - 2, by, bz0], [pierX0 - 2, by, topZ0], [pierX0 - 12, by, topZ0]], isEvening ? '#475569' : '#b8c3d0', '#475569', 0.9);
        this.drawLine3D(ctx, cam, [pierX1 - 1, by, bz0], [pierX1 - 1, by, bz0 + 22], '#f8fafc', 2.0);
      }
      // Sculpted white concrete back-to-back benches with blue-yellow & blue-white vertical stripes + terracotta-cream planters along southern promenade (DSCF0892, DSCF0895)
      for (const [idx, bx] of [3520, 3660, 3820].entries()) {
        const by = 855;
        const bz = getTerrainElevation(bx, by) + 0.4;
        const stripeAlt = idx % 2 === 0 ? '#facc15' : '#f8fafc';
        for (let si = 0; si < 6; si += 1) {
          const sx0 = bx - 15 + si * 5;
          const sCol = si % 2 === 0 ? '#1d4ed8' : stripeAlt;
          this.drawPoly3D(ctx, cam, [[sx0, by + 5, bz], [sx0 + 5, by + 5, bz], [sx0 + 5, by + 5, bz + 9], [sx0, by + 5, bz + 9]], shadeColor(sCol, 1.0, isEvening));
          this.drawPoly3D(ctx, cam, [[sx0, by - 5, bz], [sx0 + 5, by - 5, bz], [sx0 + 5, by - 5, bz + 9], [sx0, by - 5, bz + 9]], shadeColor(sCol, 0.9, isEvening));
        }
        this.drawPoly3D(ctx, cam, [[bx - 15, by - 5, bz + 9], [bx + 15, by - 5, bz + 9], [bx + 15, by + 5, bz + 9], [bx - 15, by + 5, bz + 9]], '#f8fafc', '#1e3a8a', 0.8);
        // Paired terracotta-and-cream striped square shrub planter
        const px = bx + 26;
        for (let pi = 0; pi < 4; pi += 1) {
          const pxs = px - 8 + pi * 4;
          const pCol = pi % 2 === 0 ? '#c2410c' : '#f5efe2';
          this.drawPoly3D(ctx, cam, [[pxs, by + 6, bz], [pxs + 4, by + 6, bz], [pxs + 4, by + 6, bz + 10], [pxs, by + 6, bz + 10]], pCol);
          this.drawPoly3D(ctx, cam, [[pxs, by - 6, bz], [pxs + 4, by - 6, bz], [pxs + 4, by - 6, bz + 10], [pxs, by - 6, bz + 10]], pCol);
        }
        this.drawPoly3D(ctx, cam, [[px - 7, by - 5, bz + 10], [px + 7, by - 5, bz + 10], [px + 7, by + 5, bz + 10], [px - 7, by + 5, bz + 10]], '#15803d', '#14532d', 0.8);
      }

      // Compact turquoise-and-white waterfront kiosk beside Passeio das Tagides (DSCF0889, DSCF0892)
      const kx = EAST_TAGUS_SHORE_X - 58;
      const ky = 140;
      const kz = getTerrainElevation(kx, ky) + 0.4;
      this.drawPoly3D(ctx, cam, [[kx - 14, ky + 14, kz], [kx + 14, ky + 14, kz], [kx + 14, ky + 14, kz + 26], [kx - 14, ky + 14, kz + 26]], '#0891b2', '#f8fafc', 1.1);
      this.drawPoly3D(ctx, cam, [[kx - 14, ky - 14, kz], [kx + 14, ky - 14, kz], [kx + 14, ky - 14, kz + 26], [kx - 14, ky - 14, kz + 26]], '#0e7490', '#f8fafc', 1.1);
      this.drawPoly3D(ctx, cam, [[kx - 14, ky - 14, kz], [kx - 14, ky + 14, kz], [kx - 14, ky + 14, kz + 26], [kx - 14, ky - 14, kz + 26]], '#06b6d4', '#f8fafc', 1.1);
      this.drawPoly3D(ctx, cam, [[kx - 18, ky - 18, kz + 26], [kx + 18, ky - 18, kz + 26], [kx + 18, ky + 18, kz + 26], [kx - 18, ky + 18, kz + 26]], '#f8fafc', '#0891b2', 1.3);

      // Telecabine Lisboa (pylons, twin cables & boardable gondolas) is now rendered live from state.cableCars via drawCableCarLine3D!
      // Perched white-and-grey Lisbon seagulls (gaivotas) atop the Passeio das Tagides white guardrail (IMG00176, IMG00182)
      for (let gy = -480; gy <= 860; gy += 140) {
        const gzRail = pierSegZ(gy) + 22;
        const gPt = this.projectWorldPt(cam, pierX1 - 1, gy, gzRail);
        if (!gPt || gPt.cz > 640) continue;
        const gs = clamp(this.focal / gPt.cz, 0.3, 1.25);
        ctx.save();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(gPt.x, gPt.y - 3 * gs, 4.5 * gs, 2.8 * gs, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.ellipse(gPt.x - 1 * gs, gPt.y - 3.2 * gs, 3.2 * gs, 1.4 * gs, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(gPt.x + 3.5 * gs, gPt.y - 5.2 * gs, 1.8 * gs, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(gPt.x + 5 * gs, gPt.y - 5.6 * gs, 2.0 * gs, 0.9 * gs);
        ctx.restore();
      }
      // Gentle soaring gull silhouettes over the eastern Tagus water
      for (let si = 0; si < 3; si += 1) {
        const sx = EAST_TAGUS_SHORE_X + 75 + si * 28 + Math.sin(animTime * 0.7 + si * 2) * 18;
        const sy = -180 + si * 290 + Math.cos(animTime * 0.5 + si) * 26;
        const sz = 68 + si * 18 + Math.sin(animTime * 1.9 + si) * 4;
        const sp = this.projectWorldPt(cam, sx, sy, sz);
        if (!sp || sp.cz > 860) continue;
        const gs = clamp(this.focal / sp.cz, 0.35, 1.3);
        const flap = Math.sin(animTime * 5.2 + si * 1.7) * 3.5 * gs;
        ctx.save();
        ctx.strokeStyle = isEvening ? '#cbd5e1' : '#f8fafc';
        ctx.lineWidth = Math.max(1.2, 1.8 * gs);
        ctx.beginPath();
        ctx.moveTo(sp.x - 9 * gs, sp.y + flap);
        ctx.quadraticCurveTo(sp.x - 3 * gs, sp.y - 4 * gs, sp.x, sp.y);
        ctx.quadraticCurveTo(sp.x + 3 * gs, sp.y - 4 * gs, sp.x + 9 * gs, sp.y + flap);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Aeroporto Humberto Delgado (LIS) Clear Runway 03/21 Tarmac, Security Perimeter Fence & Parked/Departing Jetliners
    // Drawn cleanly ABOVE the calcada ground layer so the runway markings and perimeter fence are 100% crisp!
    if (cam.camX >= 2300 && cam.camY <= -1100) {
      const rwZ = getTerrainElevation(3550, -2160) + 0.35;
      this.drawPoly3D(
        ctx,
        cam,
        [[2880, -2340, rwZ], [4260, -2340, rwZ], [4260, -2005, rwZ], [2880, -2005, rwZ]],
        isEvening ? '#1e293b' : '#2d3748',
        '#94a3b8',
        1.8
      );
      // Runway 03/21 white dashed centerline & threshold piano-key markings
      for (let rx = 2940; rx <= 4180; rx += 90) {
        this.drawLine3D(ctx, cam, [rx, -2175, rwZ + 0.3], [rx + 52, -2175, rwZ + 0.3], '#f8fafc', 3.2);
      }
      for (const ty of [-2255, -2225, -2195, -2155, -2125, -2095]) {
        this.drawLine3D(ctx, cam, [2910, ty, rwZ + 0.3], [2965, ty, rwZ + 0.3], '#f8fafc', 2.6);
        this.drawLine3D(ctx, cam, [4175, ty, rwZ + 0.3], [4230, ty, rwZ + 0.3], '#f8fafc', 2.6);
      }
      // Illuminated blue taxiway edge lights along the apron
      for (let lx = 2960; lx <= 4160; lx += 150) {
        const lp = this.projectWorldPt(cam, lx, -2020, rwZ + 2);
        if (lp && lp.cz < 1100) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(lp.x, lp.y, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 3D Airport Security Perimeter Fence along southern runway edge (y = -2002) preventing anyone from entering the runway!
      const fenceY = -2002;
      const fenceH = 28;
      this.drawLine3D(ctx, cam, [2880, fenceY, rwZ + fenceH], [4260, fenceY, rwZ + fenceH], '#cbd5e1', 2.0);
      this.drawLine3D(ctx, cam, [2880, fenceY, rwZ + fenceH * 0.62], [4260, fenceY, rwZ + fenceH * 0.62], '#94a3b8', 1.4);
      this.drawLine3D(ctx, cam, [2880, fenceY, rwZ + fenceH * 0.28], [4260, fenceY, rwZ + fenceH * 0.28], '#94a3b8', 1.4);
      for (let fx = 2880; fx <= 4260; fx += 60) {
        this.drawLine3D(ctx, cam, [fx, fenceY, rwZ], [fx, fenceY, rwZ + fenceH + 4], '#64748b', 2.2);
        if (fx % 300 === 0) {
          this.drawPoly3D(ctx, cam, [[fx - 12, fenceY + 0.5, rwZ + 12], [fx + 12, fenceY + 0.5, rwZ + 12], [fx + 12, fenceY + 0.5, rwZ + 22], [fx - 12, fenceY + 0.5, rwZ + 22]], '#dc2626', '#ffffff', 1.2);
        }
      }
      // 2 Parked Airliners at Terminal 1 gates + 1 Rolling/Climbing Takeoff Flight on Runway 03/21!
      const takeoffProgress = (animTime * 0.14) % 1;
      const rollingX = 2980 + takeoffProgress * 1240;
      const rollingZ = rwZ + 12 + (takeoffProgress > 0.55 ? Math.pow((takeoffProgress - 0.55) / 0.45, 1.8) * 140 : 0);
      const apronJets = [
        { x: 3260, y: -2055, z: rwZ + 12, tailCol: '#dc2626', accentCol: '#16a34a' },
        { x: 3780, y: -2055, z: rwZ + 12, tailCol: '#1d4ed8', accentCol: '#facc15' },
        { x: rollingX, y: -2175, z: rollingZ, tailCol: '#dc2626', accentCol: '#16a34a' }
      ];
      for (const jet of apronJets) {
        this.drawPoly3D(ctx, cam, [[jet.x - 46, jet.y, jet.z], [jet.x + 54, jet.y, jet.z], [jet.x + 48, jet.y, jet.z + 15], [jet.x - 44, jet.y, jet.z + 15]], isEvening ? '#cbd5e1' : '#f8fafc', '#475569', 1.2);
        this.drawPoly3D(ctx, cam, [[jet.x - 6, jet.y - 38, jet.z + 6], [jet.x + 14, jet.y, jet.z + 6], [jet.x - 6, jet.y + 38, jet.z + 6], [jet.x - 18, jet.y, jet.z + 6]], isEvening ? '#94a3b8' : '#e2e8f0', '#475569', 1);
        this.drawPoly3D(ctx, cam, [[jet.x - 44, jet.y, jet.z + 14], [jet.x - 24, jet.y, jet.z + 14], [jet.x - 38, jet.y, jet.z + 36], [jet.x - 48, jet.y, jet.z + 36]], jet.tailCol, jet.accentCol, 1.3);
      }
    }

    // Walkable Lioz Limestone Lisbon Staircases (Escadinhas) with Wrought-Iron Handrails along Steep Transitions
    for (const st of LISBOA_STAIRCASES) {
      const scx = st.x + st.w * 0.5;
      const scy = st.y + st.h * 0.5;
      if (Math.hypot(scx - cam.camX, scy - cam.camY) > MAX_VIEW_DIST) continue;
      const steps = st.steps || 10;
      const stepH = st.h / steps;
      for (let i = 0; i < steps; i += 1) {
        const sy0 = st.y + i * stepH;
        const sy1 = sy0 + stepH;
        const z0 = getTerrainElevation(scx, sy0) + 0.5;
        const z1 = getTerrainElevation(scx, sy1) + 0.5;
        const treadCol = isEvening ? (i % 2 === 0 ? '#64748b' : '#475569') : (i % 2 === 0 ? '#efe9dc' : '#ddd4c2');
        this.drawPoly3D(ctx, cam, [[st.x, sy0, z0], [st.x + st.w, sy0, z0], [st.x + st.w, sy1, z1], [st.x, sy1, z1]], treadCol, '#78716c', 0.9);
      }
      // Dark green-iron Lisbon staircase handrails on both flanks
      const zStart = getTerrainElevation(scx, st.y) + 0.5;
      const zEnd = getTerrainElevation(scx, st.y + st.h) + 0.5;
      const railH = 18;
      for (const rx of [st.x + 2, st.x + st.w - 2]) {
        this.drawLine3D(ctx, cam, [rx, st.y, zStart + railH], [rx, st.y + st.h, zEnd + railH], '#1e3a2f', 2.6);
        this.drawLine3D(ctx, cam, [rx, st.y, zStart + railH * 0.5], [rx, st.y + st.h, zEnd + railH * 0.5], '#334155', 1.4);
        for (let p = 0; p <= 4; p += 1) {
          const py = st.y + (st.h * p) / 4;
          const pz = getTerrainElevation(scx, py) + 0.5;
          this.drawLine3D(ctx, cam, [rx, py, pz], [rx, py, pz + railH], '#1e3a2f', 2.0);
        }
      }
    }

    // Wrought-Iron Lisbon Miradouro Railing Viewpoints & Enamel Panorama Plaques
    for (const vp of MIRADOURO_VIEWPOINTS) {
      if (Math.hypot(vp.x - cam.camX, vp.y - cam.camY) > MAX_VIEW_DIST) continue;
      const halfW = (vp.railingWidth || 108) * 0.5;
      const gz = getTerrainElevation(vp.x, vp.y) + 0.5;
      const railH = 20;
      const x0 = vp.x - halfW;
      const x1 = vp.x + halfW;
      // Top & mid wrought-iron balustrade bars + vertical pickets + limestone corner piers
      this.drawLine3D(ctx, cam, [x0, vp.y, gz + railH], [x1, vp.y, gz + railH], '#14532d', 3.0);
      this.drawLine3D(ctx, cam, [x0, vp.y, gz + railH * 0.45], [x1, vp.y, gz + railH * 0.45], '#1e3a2f', 1.5);
      for (let rx = x0; rx <= x1; rx += 14) {
        this.drawLine3D(ctx, cam, [rx, vp.y, gz], [rx, vp.y, gz + railH], '#1e3a2f', 1.6);
      }
      for (const px of [x0, x1]) {
        this.drawLine3D(ctx, cam, [px, vp.y, gz], [px, vp.y, gz + railH + 5], '#e5ded0', 5.0);
      }
      // Brass-and-enamel Lisbon Panoramic Compass Signpost pedestal centered on the miradouro railing
      this.drawLine3D(ctx, cam, [vp.x, vp.y, gz], [vp.x, vp.y, gz + railH + 7], '#d6cfc2', 6.5);
      this.drawPoly3D(ctx, cam, [[vp.x - 16, vp.y - 4, gz + railH + 7], [vp.x + 16, vp.y - 4, gz + railH + 7], [vp.x + 16, vp.y + 4, gz + railH + 9], [vp.x - 16, vp.y + 4, gz + railH + 9]], '#b45309', '#fef08a', 1.4);

      if (vp.id === 'miradouro-castelo-graca') {
        // 2 black cast-iron Castelo cannons on rough granite boulders facing SW toward Tagus (DSCF0958)
        for (const cxOff of [-38, 38]) {
          const bx = vp.x + cxOff;
          this.drawPoly3D(ctx, cam, [[bx - 7, vp.y - 6, gz], [bx + 7, vp.y - 6, gz], [bx + 5, vp.y - 6, gz + 9], [bx - 5, vp.y - 6, gz + 9]], '#78716c', '#292524', 0.9);
          this.drawLine3D(ctx, cam, [bx, vp.y - 6, gz + 9], [bx - 11, vp.y + 6, gz + 15], '#18181b', 4.8);
        }
        // 1963 polychrome azulejo rooftop panorama tile plaque with tiny terracotta roofs & cobalt border (DSCF0967)
        this.drawPoly3D(ctx, cam, [[vp.x - 24, vp.y - 2, gz + 2], [vp.x + 24, vp.y - 2, gz + 2], [vp.x + 24, vp.y - 2, gz + 17], [vp.x - 24, vp.y - 2, gz + 17]], '#e0f2fe', '#1e3a8a', 1.3);
        this.drawPoly3D(ctx, cam, [[vp.x - 24, vp.y - 1.8, gz + 2], [vp.x + 24, vp.y - 1.8, gz + 2], [vp.x + 24, vp.y - 1.8, gz + 4.8], [vp.x - 24, vp.y - 1.8, gz + 4.8]], '#1e3a8a');
        for (let tx = vp.x - 20; tx <= vp.x + 16; tx += 7.5) {
          this.drawPoly3D(ctx, cam, [[tx, vp.y - 1.7, gz + 6], [tx + 5.5, vp.y - 1.7, gz + 6], [tx + 5.5, vp.y - 1.7, gz + 10.5], [tx, vp.y - 1.7, gz + 10.5]], Math.round(tx) % 2 === 0 ? '#b91c1c' : '#475569');
          this.drawPoly3D(ctx, cam, [[tx, vp.y - 1.7, gz + 11.5], [tx + 5.5, vp.y - 1.7, gz + 11.5], [tx + 5.5, vp.y - 1.7, gz + 15], [tx, vp.y - 1.7, gz + 15]], Math.round(tx) % 2 === 0 ? '#0284c7' : '#d97706');
        }
      }

      const sp = this.projectWorldPt(cam, vp.x, vp.y, gz + railH + 14);
      if (sp && sp.cz < 620 && sp.y > 54) {
        const sc = clamp(this.focal / sp.cz, 0.5, 1.15);
        const fs = Math.max(8, Math.round(9 * sc));
        ctx.save();
        ctx.font = `700 ${fs}px Georgia, serif`;
        const lbl = `${vp.name.toUpperCase()} (${Math.round(getTerrainElevation(vp.x, vp.y) / 0.62 * 0.65)}m) [E]`;
        const tw = ctx.measureText(lbl).width + 14 * sc;
        const th = 18 * sc;
        drawRoundedRect(ctx, sp.x - tw * 0.5, sp.y - th * 0.5, tw, th, 4);
        ctx.fillStyle = 'rgba(20, 83, 45, 0.9)';
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(lbl, sp.x, sp.y + fs * 0.34);

        // Directional panoramic compass signposts naming visible Lisbon hills & monuments when standing near the railing
        if (sp.cz < 280 && Array.isArray(vp.compassSignposts) && vp.compassSignposts.length > 0) {
          const sfs = Math.max(7.5, Math.round(8.2 * sc));
          ctx.font = `700 ${sfs}px "Segoe UI", sans-serif`;
          const lines = vp.compassSignposts.slice(0, 4).map((c) => `${c.dir} -> ${c.label}`);
          const boxW = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 16 * sc;
          const lineH = 12 * sc;
          const boxH = lines.length * lineH + 10 * sc;
          const bx = sp.x - boxW * 0.5;
          const by = sp.y + th * 0.5 + 5 * sc;
          drawRoundedRect(ctx, bx, by, boxW, boxH, 4);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.fill();
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#fef3c7';
          ctx.textAlign = 'left';
          lines.forEach((lineTxt, idx) => {
            ctx.fillText(lineTxt, bx + 8 * sc, by + (idx + 1) * lineH + 1 * sc);
          });
        }
        ctx.restore();
      }
    }

    // Alameda Dom Afonso Henriques broad manicured emerald lawn & white floodlight masts on terracotta granite bases (DSCF0272, DSCF0276)
    if (cam.camX >= 1550 && cam.camX <= 2850 && cam.camY >= -1100 && cam.camY <= 120) {
      for (let ly = -610; ly < -475; ly += 45) {
        const ly2 = Math.min(-475, ly + 45);
        const z00 = getTerrainElevation(2085, ly) + 0.35;
        const z10 = getTerrainElevation(2295, ly) + 0.35;
        const z11 = getTerrainElevation(2295, ly2) + 0.35;
        const z01 = getTerrainElevation(2085, ly2) + 0.35;
        this.drawPoly3D(ctx, cam, [[2085, ly, z00], [2295, ly, z10], [2295, ly2, z11], [2085, ly2, z01]], isEvening ? '#1d4029' : '#3a7d44', '#dfd8c8', 1.0);
      }
      for (const mx of [2115, 2190, 2265]) {
        const mz = getTerrainElevation(mx, -482) + 0.4;
        this.drawPoly3D(ctx, cam, [[mx - 4, -480, mz], [mx + 4, -480, mz], [mx + 2, -480, mz + 10], [mx - 2, -480, mz + 10]], '#9e554d', '#5c2f29', 0.8);
        this.drawLine3D(ctx, cam, [mx, -482, mz + 10], [mx, -482, mz + 98], '#f1f5f9', 2.4);
        this.drawLine3D(ctx, cam, [mx - 7, -482, mz + 98], [mx + 7, -482, mz + 98], isEvening ? '#fef08a' : '#cbd5e1', 3.0);
      }
    }

    // Rossio December giant glowing crimson-and-white Christmas star bauble & wooden market chalets (IMG00115, IMG00122)
    if (state?.month === 12 && cam.camX >= 600 && cam.camX <= 1500 && cam.camY >= -750 && cam.camY <= 50) {
      const bz = getTerrainElevation(1005, -445) + 0.4;
      const bPt = this.projectWorldPt(cam, 1005, -445, bz + 34);
      if (bPt && bPt.cz > 24 && bPt.cz < 840) {
        const br = clamp((28 * this.focal) / bPt.cz, 10, 260);
        ctx.save();
        if (isEvening && typeof ctx.createRadialGradient === 'function') {
          const rg = ctx.createRadialGradient(bPt.x, bPt.y, 4, bPt.x, bPt.y, br * 2.1);
          rg.addColorStop(0, 'rgba(239, 68, 68, 0.52)');
          rg.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(bPt.x, bPt.y, br * 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        // Crimson bauble sphere
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(bPt.x, bPt.y, br, 0, Math.PI * 2);
        ctx.fill();
        // Golden crown cap & white hanging loop
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bPt.x - br * 0.28, bPt.y - br * 1.18, br * 0.56, br * 0.22);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.4, br * 0.08);
        ctx.beginPath();
        ctx.arc(bPt.x, bPt.y - br * 1.32, br * 0.22, 0, Math.PI * 2);
        ctx.stroke();
        // Crisp glowing white star outlines across sphere
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.0, br * 0.055);
        for (const [ox, oy, sr] of [[-0.4, -0.15, 0.22], [0.32, 0.1, 0.24], [0.05, 0.48, 0.18], [-0.08, -0.45, 0.16]]) {
          ctx.beginPath();
          for (let k = 0; k < 10; k += 1) {
            const ang = (k / 10) * Math.PI * 2 - Math.PI * 0.5;
            const rad = (k % 2 === 0 ? sr : sr * 0.42) * br;
            const px = bPt.x + ox * br + Math.cos(ang) * rad;
            const py = bPt.y + oy * br + Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      }
      // Row of 3 warm timber December market chalets with white scalloped eaves
      for (const chX of [1075, 1125, 1175]) {
        const cz = getTerrainElevation(chX, -455) + 0.4;
        this.drawPoly3D(ctx, cam, [[chX - 18, -445, cz], [chX + 18, -445, cz], [chX + 18, -445, cz + 30], [chX - 18, -445, cz + 30]], '#78350f', '#451a03', 1.0);
        this.drawPoly3D(ctx, cam, [[chX - 21, -444, cz + 30], [chX + 21, -444, cz + 30], [chX, -455, cz + 44]], '#5c280b', '#fef3c7', 1.1);
        this.drawLine3D(ctx, cam, [chX - 20, -444, cz + 30], [chX + 20, -444, cz + 30], '#f8fafc', 2.4);
      }
    }

    // Render real 1-to-1 OpenStreetMap Lisbon road network seamlessly (2-pass rounded joints: ZERO seam lines or turn wedge gaps!)
    // Use full MAX_VIEW_DIST so distant buses & trams always have asphalt road drawn directly beneath them.
    const osmSegs = queryNearbyOsmRoads(cam.camX, cam.camY, MAX_VIEW_DIST);
    const roadFill = isEvening ? '#4b5563' : '#6f7278';
    const pedFill = isEvening ? '#646872' : '#ded6c7';
    const curbCol = isEvening ? '#334155' : '#cfc7b8';
    const visibleSubs = [];
    const jointMap = new Map();
    const recordJoint = (jx, jy, curbR, pedR, roadR) => {
      const key = `${Math.round(jx)},${Math.round(jy)}`;
      let j = jointMap.get(key);
      if (!j) {
        j = { x: jx, y: jy, curbR: 0, pedR: 0, roadR: 0 };
        jointMap.set(key, j);
      }
      if (curbR > j.curbR) j.curbR = curbR;
      if (pedR > j.pedR) j.pedR = pedR;
      if (roadR > j.roadR) j.roadR = roadR;
    };
    const isPointHiddenByHill = (wx, wy, wz) => {
      if (!this.terrainHorizonReady) return false;
      const p = this.projectWorldPt(cam, wx, wy, wz);
      if (!p || p.cz <= 55) return false;
      return p.y > this.getTerrainOccluderY(p.x, p.cz) + 4;
    };
    const drawRoadDisc3D = (vx, vy, rad, zOff, fill) => {
      if (rad <= 0) return;
      const z = getTerrainElevation(vx, vy) + zOff;
      if (isPointHiddenByHill(vx, vy, z)) return;
      const pts = [];
      for (let k = 0; k < 8; k += 1) {
        const ang = (k / 8) * Math.PI * 2;
        pts.push([vx + Math.cos(ang) * rad, vy + Math.sin(ang) * rad, z]);
      }
      this.drawPoly3D(ctx, cam, pts, fill, null);
    };

    for (let i = 0; i < osmSegs.length; i += 1) {
      const s = osmSegs[i];
      const dx = s.x1 - s.x0;
      const dy = s.y1 - s.y0;
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      const mx = (s.x0 + s.x1) * 0.5;
      const my = (s.y0 + s.y1) * 0.5;
      if ((mx - cam.camX) * cam.fx + (my - cam.camY) * cam.fy < -len * 0.6 - 60) continue;
      const isPed = s.hw === 'pedestrian' || s.hw === 'living_street';
      const isMajor = !isPed && (s.hw === 'primary' || s.hw === 'secondary' || s.hw === 'trunk');
      const ux = dx / len;
      const uy = dy / len;
      const steps = len > 85 ? Math.ceil(len / 75) : 1;
      const curbHW = s.halfW + 3.5;
      for (let k = 0; k < steps; k += 1) {
        const t0 = k / steps;
        const t1 = (k + 1) / steps;
        const sx0 = s.x0 + dx * t0;
        const sy0 = s.y0 + dy * t0;
        const sx1 = s.x0 + dx * t1;
        const sy1 = s.y0 + dy * t1;
        const smx = (sx0 + sx1) * 0.5;
        const smy = (sy0 + sy1) * 0.5;
        const smz = getTerrainElevation(smx, smy);
        if (isPointHiddenByHill(smx, smy, smz + 0.2)) continue;
        visibleSubs.push({
          x0: sx0,
          y0: sy0,
          x1: sx1,
          y1: sy1,
          z0: getTerrainElevation(sx0, sy0),
          z1: getTerrainElevation(sx1, sy1),
          nx: -uy,
          ny: ux,
          halfW: s.halfW,
          curbHW,
          isPed,
          isMajor,
          midDist: Math.hypot(smx - cam.camX, smy - cam.camY)
        });
      }
      recordJoint(s.x0, s.y0, curbHW, isPed ? s.halfW : 0, isPed ? 0 : s.halfW);
      recordJoint(s.x1, s.y1, curbHW, isPed ? s.halfW : 0, isPed ? 0 : s.halfW);
    }

    // Sort back-to-front so valley roads behind a crest never paint over closer hilltop surfaces
    visibleSubs.sort((a, b) => b.midDist - a.midDist);

    // Pass 1: Continuous curb / sidewalk apron ribbons + rounded corner caps
    for (let i = 0; i < visibleSubs.length; i += 1) {
      const sub = visibleSubs[i];
      const cx = sub.nx * sub.curbHW;
      const cy = sub.ny * sub.curbHW;
      this.drawPoly3D(
        ctx,
        cam,
        [
          [sub.x0 + cx, sub.y0 + cy, sub.z0 + 0.12],
          [sub.x1 + cx, sub.y1 + cy, sub.z1 + 0.12],
          [sub.x1 - cx, sub.y1 - cy, sub.z1 + 0.12],
          [sub.x0 - cx, sub.y0 - cy, sub.z0 + 0.12]
        ],
        curbCol,
        null
      );
    }
    for (const v of jointMap.values()) {
      drawRoadDisc3D(v.x, v.y, v.curbR, 0.12, curbCol);
    }

    // Pass 2a: Pedestrian streets + rounded corner caps
    for (let i = 0; i < visibleSubs.length; i += 1) {
      const sub = visibleSubs[i];
      if (!sub.isPed) continue;
      const rx = sub.nx * sub.halfW;
      const ry = sub.ny * sub.halfW;
      this.drawPoly3D(
        ctx,
        cam,
        [
          [sub.x0 + rx, sub.y0 + ry, sub.z0 + 0.16],
          [sub.x1 + rx, sub.y1 + ry, sub.z1 + 0.16],
          [sub.x1 - rx, sub.y1 - ry, sub.z1 + 0.16],
          [sub.x0 - rx, sub.y0 - ry, sub.z0 + 0.16]
        ],
        pedFill,
        null
      );
    }
    for (const v of jointMap.values()) {
      if (v.pedR > 0) drawRoadDisc3D(v.x, v.y, v.pedR, 0.16, pedFill);
    }

    // Pass 2b: Drivable asphalt carriageways + rounded intersection discs (zero seam lines!)
    for (let i = 0; i < visibleSubs.length; i += 1) {
      const sub = visibleSubs[i];
      if (sub.isPed) continue;
      const rx = sub.nx * sub.halfW;
      const ry = sub.ny * sub.halfW;
      this.drawPoly3D(
        ctx,
        cam,
        [
          [sub.x0 + rx, sub.y0 + ry, sub.z0 + 0.2],
          [sub.x1 + rx, sub.y1 + ry, sub.z1 + 0.2],
          [sub.x1 - rx, sub.y1 - ry, sub.z1 + 0.2],
          [sub.x0 - rx, sub.y0 - ry, sub.z0 + 0.2]
        ],
        roadFill,
        null
      );
    }
    for (const v of jointMap.values()) {
      if (v.roadR > 0) drawRoadDisc3D(v.x, v.y, v.roadR, 0.2, roadFill);
    }

    // Pass 3: Crisp dashed centerlines along major Lisbon avenues (primary / secondary / trunk)
    const dashCol = isEvening ? 'rgba(226,232,240,0.45)' : 'rgba(250,246,238,0.68)';
    for (let i = 0; i < osmSegs.length; i += 1) {
      const s = osmSegs[i];
      if (s.hw !== 'primary' && s.hw !== 'secondary' && s.hw !== 'trunk') continue;
      const dx = s.x1 - s.x0;
      const dy = s.y1 - s.y0;
      const len = Math.hypot(dx, dy);
      if (len < 16) continue;
      const mx = (s.x0 + s.x1) * 0.5;
      const my = (s.y0 + s.y1) * 0.5;
      if (Math.hypot(mx - cam.camX, my - cam.camY) > 680) continue;
      const ux = dx / len;
      const uy = dy / len;
      for (let d = 0; d < len; d += 52) {
        const dEnd = Math.min(len, d + 28);
        const ax = s.x0 + ux * d;
        const ay = s.y0 + uy * d;
        const bx = s.x0 + ux * dEnd;
        const by = s.y0 + uy * dEnd;
        const dmx = (ax + bx) * 0.5;
        const dmy = (ay + by) * 0.5;
        if (isPointHiddenByHill(dmx, dmy, getTerrainElevation(dmx, dmy) + 0.28)) continue;
        this.drawLine3D(ctx, cam, [ax, ay, getTerrainElevation(ax, ay) + 0.28], [bx, by, getTerrainElevation(bx, by) + 0.28], dashCol, 1.3);
      }
    }

    // Fallback flat polygons only when running inside headless mock Canvas unit tests without DOM ImageData
    if (false && !renderedTexGround) {
      for (const st of STREETS) {
        const nearX = clamp(cam.camX, st.x, st.x + st.w);
        const nearY = clamp(cam.camY, st.y, st.y + st.h);
        if (Math.hypot(nearX - cam.camX, nearY - cam.camY) > MAX_VIEW_DIST) continue;
        this.drawPoly3D(
          ctx,
          cam,
          [[st.x, st.y, 0.1], [st.x + st.w, st.y, 0.1], [st.x + st.w, st.y + st.h, 0.1], [st.x, st.y + st.h, 0.1]],
          isEvening ? '#60636e' : '#e6dfd1'
        );
      }
      for (const cw of CROSSWALKS) {
        if (Math.hypot(cw.x + cw.w * 0.5 - cam.camX, cw.y + cw.h * 0.5 - cam.camY) > 760) continue;
        for (let sx = cw.x + 3; sx < cw.x + cw.w - 4; sx += 11) {
          this.drawPoly3D(
            ctx,
            cam,
            [[sx, cw.y + 4, 0.25], [sx + 6, cw.y + 4, 0.25], [sx + 6, cw.y + cw.h - 4, 0.25], [sx, cw.y + cw.h - 4, 0.25]],
            isEvening ? 'rgba(218, 224, 232, 0.58)' : 'rgba(248, 244, 236, 0.85)'
          );
        }
      }
    }

    // Vertical stone seawall face dropping down to Tagus water & cast-iron mooring bollards along WATERFRONT_Y (Belem to Parque das Nacoes)
    const seawallMaxX = Math.min(WORLD_MAX_X, EAST_TAGUS_SHORE_X);
    this.drawPoly3D(
      ctx,
      cam,
      [
        [WORLD_MIN_X, WATERFRONT_Y, -8],
        [seawallMaxX, WATERFRONT_Y, -8],
        [seawallMaxX, WATERFRONT_Y, 3],
        [WORLD_MIN_X, WATERFRONT_Y, 3]
      ],
      isEvening ? '#475569' : '#b8afa0',
      '#64748b',
      1
    );
    const minBX = Math.max(WORLD_MIN_X + 80, Math.floor((cam.camX - 580) / 90) * 90);
    const maxBX = Math.min(seawallMaxX - 80, Math.ceil((cam.camX + 580) / 90) * 90);
    if (Math.abs(WATERFRONT_Y - cam.camY) < 680) {
      for (let bx = minBX; bx <= maxBX; bx += 90) {
        if (bx >= FERRY_TERMINAL.x - 16 && bx <= FERRY_TERMINAL.x + FERRY_TERMINAL.w + 16) continue;
        this.drawLine3D(ctx, cam, [bx, WATERFRONT_Y - 2, 0], [bx, WATERFRONT_Y - 2, 11], '#1e293b', 3.2);
        this.drawLine3D(ctx, cam, [bx - 3, WATERFRONT_Y - 2, 10], [bx + 3, WATERFRONT_Y - 2, 10], '#94a3b8', 2.2);
      }
    }

    // Perched Atlantic Yellow-Legged Seagulls (Gaivotas) sitting EXACTLY atop the 90px-spaced cast-iron seawall mooring bollards!
    if (!isEvening) {
      for (const gx of [360, 810, 900, 1080, 1260, 1530, 1800, 1980]) {
        if (gx >= FERRY_TERMINAL.x - 16 && gx <= FERRY_TERMINAL.x + FERRY_TERMINAL.w + 16) continue;
        const d = Math.hypot(gx - cam.camX, WATERFRONT_Y - 2 - cam.camY);
        if (d > 560) continue;
        const footPt = this.projectWorldPt(cam, gx, WATERFRONT_Y - 2, 10.6);
        if (!footPt) continue;
        const s = clamp(this.focal / footPt.cz, 0.35, 10);
        // Orange-yellow gull legs gripping the bollard cap
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = Math.max(1, 1.1 * s);
        ctx.beginPath();
        ctx.moveTo(footPt.x - 1.1 * s, footPt.y);
        ctx.lineTo(footPt.x - 1.1 * s, footPt.y - 2.6 * s);
        ctx.moveTo(footPt.x + 1.1 * s, footPt.y);
        ctx.lineTo(footPt.x + 1.1 * s, footPt.y - 2.6 * s);
        ctx.stroke();
        // Plump white chest & folded slate-grey Atlantic wing
        const by = footPt.y - 4.5 * s;
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(footPt.x, by, 4.4 * s, 2.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.ellipse(footPt.x - 0.8 * s, by - 0.5 * s, 3.6 * s, 1.4 * s, -0.15, 0, Math.PI * 2);
        ctx.fill();
        // Black wing-tip tail
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(footPt.x - 5.4 * s, by - 0.4 * s, 2.0 * s, 1.1 * s);
        // White head, eye & yellow hooked beak
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(footPt.x + 3.6 * s, by - 2.4 * s, 1.85 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(footPt.x + 4.1 * s, by - 2.6 * s, Math.max(0.7, 0.42 * s), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.moveTo(footPt.x + 5.1 * s, by - 2.7 * s);
        ctx.lineTo(footPt.x + 7.4 * s, by - 2.1 * s);
        ctx.lineTo(footPt.x + 5.1 * s, by - 1.6 * s);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Glistening steel streetcar rails following every routed Carris Tram (single-track 28E, double-track 15E & 24E)!
    const railCol = isEvening ? '#7c8a9e' : '#4a5565';
    for (const line of TRANSIT_LINES) {
      if (line.mode !== 'tram') continue;
      const railOffsets = line.id === 'tram-28e' ? [-6.5, 6.5] : [-19, -8, 8, 19];
      const wps = line.waypoints || [];
      const segCount = line.loopType === 'cycle' ? wps.length : wps.length - 1;
      for (let i = 0; i < segCount; i += 1) {
        const a = wps[i];
        const b = wps[(i + 1) % wps.length];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        if (Math.hypot(mx - cam.camX, my - cam.camY) > 740 + len * 0.5) continue;
        const ux = -dy / len;
        const uy = dx / len;
        const steps = len > 46 ? Math.ceil(len / 42) : 1;
        for (let k = 0; k < steps; k += 1) {
          const t0 = k / steps;
          const t1 = (k + 1) / steps;
          const ax = a.x + dx * t0;
          const ay = a.y + dy * t0;
          const bx = a.x + dx * t1;
          const by = a.y + dy * t1;
          if (Math.hypot((ax + bx) * 0.5 - cam.camX, (ay + by) * 0.5 - cam.camY) > 740) continue;
          const zA = getTerrainElevation(ax, ay) + 0.35;
          const zB = getTerrainElevation(bx, by) + 0.35;
          for (let ri = 0; ri < railOffsets.length; ri += 1) {
            const ro = railOffsets[ri];
            this.drawLine3D(ctx, cam, [ax + ux * ro, ay + uy * ro, zA], [bx + ux * ro, by + uy * ro, zB], railCol, 2.3);
          }
          const ho = railOffsets[railOffsets.length - 1];
          this.drawLine3D(ctx, cam, [ax + ux * ho, ay + uy * ho, zA + 0.12], [bx + ux * ho, by + uy * ho, zB + 0.12], 'rgba(255, 255, 255, 0.32)', 0.9);
        }
      }
    }

    // Historic Elevador da Bica & Elevador da Gloria Hillside Funicular Rails, Passing Loop & Central Traction Cable Slot!
    for (const fun of state.funiculars || FUNICULAR_LINES) {
      if (Math.abs(fun.trackX - cam.camX) > 680) continue;
      const stepY = 26;
      for (let fy = fun.topY; fy < fun.bottomY; fy += stepY) {
        const fy2 = Math.min(fun.bottomY, fy + stepY);
        const t1 = (fun.bottomY - fy) / Math.max(1, fun.bottomY - fun.topY);
        const t2 = (fun.bottomY - fy2) / Math.max(1, fun.bottomY - fun.topY);
        const sp1 = Math.exp(-Math.pow((t1 - 0.5) / 0.14, 2)) * (fun.passingHalfOffset || 14);
        const sp2 = Math.exp(-Math.pow((t2 - 0.5) / 0.14, 2)) * (fun.passingHalfOffset || 14);
        const railCol = isEvening ? '#94a3b8' : '#3f4956';
        const slotCol = '#111827';
        for (const side of [-1, 1]) {
          const cx1 = fun.trackX + side * sp1;
          const cx2 = fun.trackX + side * sp2;
          const z1 = getTerrainElevation(cx1, fy) + 0.45;
          const z2 = getTerrainElevation(cx2, fy2) + 0.45;
          this.drawLine3D(ctx, cam, [cx1 - 8, fy, z1], [cx2 - 8, fy2, z2], railCol, 2.2);
          this.drawLine3D(ctx, cam, [cx1 + 8, fy, z1], [cx2 + 8, fy2, z2], railCol, 2.2);
          // Central underground steel traction cable slot characteristic of Lisbon funiculars
          this.drawLine3D(ctx, cam, [cx1, fy, z1 + 0.1], [cx2, fy2, z2 + 0.1], slotCol, 2.0);
        }
      }
    }

    // Wet rain puddles & concentric raindrop ripples across the limestone calcada during rainy months
    if (wet >= 0.38) {
      const puddles = [
        [520, 552], [790, 548], [960, 560], [1160, 550], [1480, 554], [1860, 548],
        [920, 672], [1220, 674], [960, 480], [1040, 986], [1560, 990]
      ];
      for (let i = 0; i < puddles.length; i += 1) {
        const [px, py] = puddles[i];
        if (Math.hypot(px - cam.camX, py - cam.camY) > 620) continue;
        const pgz = getTerrainElevation(px, py);
        const pts = [];
        for (let k = 0; k < 10; k += 1) {
          const a = (k / 10) * Math.PI * 2;
          const vx = px + Math.cos(a) * 18;
          const vy = py + Math.sin(a) * 9;
          pts.push([vx, vy, getTerrainElevation(vx, vy) + 0.38]);
        }
        this.drawPoly3D(
          ctx,
          cam,
          pts,
          isEvening ? 'rgba(96, 132, 178, 0.34)' : 'rgba(130, 166, 198, 0.36)',
          'rgba(224, 242, 254, 0.32)',
          1
        );
        const rp = this.projectWorldPt(cam, px, py, pgz + 0.45);
        if (rp) {
          const rPhase = (animTime * 1.9 + i * 0.43) % 1;
          const rRad = clamp(((3 + rPhase * 12) * this.focal) / rp.cz, 2, 24);
          ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - rPhase) * 0.55})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rRad, rRad * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
  }

  drawGroundIndicators(ctx, cam, state, animTime) {
    const drawGroundRing = (wx, wy, stroke, fill, radius = 14) => {
      const pts = [];
      const segs = 14;
      for (let i = 0; i < segs; i += 1) {
        const a = (i / segs) * Math.PI * 2;
        const rx = wx + Math.cos(a) * radius;
        const ry = wy + Math.sin(a) * radius;
        pts.push([rx, ry, getTerrainElevation(rx, ry) + 0.6]);
      }
      this.drawPoly3D(ctx, cam, pts, fill, stroke, 2.2);
    };

    if (this.hoverWorld) {
      drawGroundRing(
        this.hoverWorld.x,
        this.hoverWorld.y,
        'rgba(255, 255, 255, 0.88)',
        'rgba(255, 255, 255, 0.24)',
        15
      );
    }

    if (state.player.walkTarget) {
      const pulse = 13 + Math.sin(animTime * 6) * 3;
      drawGroundRing(
        state.player.walkTarget.x,
        state.player.walkTarget.y,
        'rgba(56, 189, 248, 0.95)',
        'rgba(56, 189, 248, 0.22)',
        pulse
      );
    }
  }

  collectOccluders(cam, state, nearbyInteraction, monthInfo = getMonthInfo()) {
    const list = [];
    const inRange = (x0, y0, x1, y1) => {
      const nx = clamp(cam.camX, x0, x1);
      const ny = clamp(cam.camY, y0, y1);
      const viewDist = cam.isCableCar ? MAX_VIEW_DIST * 1.38 : MAX_VIEW_DIST;
      if (Math.hypot(nx - cam.camX, ny - cam.camY) > viewDist) return false;
      // Check if at least one corner is ahead of the camera
      const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
      return corners.some(([cx, cy]) => (cx - cam.camX) * cam.fx + (cy - cam.camY) * cam.fy > -20);
    };

    for (const venue of VENUES) {
      if (!inRange(venue.x, venue.y, venue.x + venue.w, venue.y + venue.h)) continue;
      list.push({
        kind: 'venue',
        x0: venue.x,
        y0: venue.y,
        x1: venue.x + venue.w,
        y1: venue.y + venue.h,
        venue,
        visited: state.visitedVenues.includes(venue.id),
        highlighted: nearbyInteraction?.type === 'venue' && nearbyInteraction.id === venue.id
      });
    }

    for (const station of ALL_METRO_STATIONS) {
      if (!Number.isFinite(station.x)) continue;
      if (!inRange(station.x, station.y, station.x + station.w, station.y + station.h)) continue;
      list.push({
        kind: 'metro',
        x0: station.x,
        y0: station.y,
        x1: station.x + station.w,
        y1: station.y + station.h,
        station,
        highlighted:
          (nearbyInteraction?.type === 'metro' && nearbyInteraction.id === station.id) ||
          state.activeMetroStationId === station.id
      });
    }

    if (inRange(FERRY_TERMINAL.x, FERRY_TERMINAL.y, FERRY_TERMINAL.x + FERRY_TERMINAL.w, FERRY_TERMINAL.y + FERRY_TERMINAL.h)) {
      list.push({
        kind: 'ferry',
        x0: FERRY_TERMINAL.x,
        y0: FERRY_TERMINAL.y,
        x1: FERRY_TERMINAL.x + FERRY_TERMINAL.w,
        y1: FERRY_TERMINAL.y + FERRY_TERMINAL.h,
        highlighted: nearbyInteraction?.type === 'ferry'
      });
    }

    if (inRange(SANTA_JUSTA_LIFT.x, SANTA_JUSTA_LIFT.y, SANTA_JUSTA_LIFT.x + SANTA_JUSTA_LIFT.w, SANTA_JUSTA_LIFT.y + SANTA_JUSTA_LIFT.h)) {
      list.push({
        kind: 'santa-justa',
        x0: SANTA_JUSTA_LIFT.x,
        y0: SANTA_JUSTA_LIFT.y,
        x1: SANTA_JUSTA_LIFT.x + SANTA_JUSTA_LIFT.w,
        y1: SANTA_JUSTA_LIFT.y + SANTA_JUSTA_LIFT.h,
        highlighted: nearbyInteraction?.type === 'santa-justa'
      });
    }

    // All Greater Lisboa Open-World Landmarks, Eateries, Cultural Shops & Metro Corridor Iconic Sites!
    for (const spot of [...CITY_DISTRICT_SPOTS, ...LISBOA_CORRIDOR_LANDMARKS]) {
      if (!inRange(spot.worldX, spot.worldY, spot.worldX + spot.w, spot.worldY + spot.h)) continue;
      list.push({
        kind: 'city-district-spot',
        x0: spot.worldX,
        y0: spot.worldY,
        x1: spot.worldX + spot.w,
        y1: spot.worldY + spot.h,
        spot,
        highlighted:
          (nearbyInteraction?.type === 'city-district-spot' && nearbyInteraction.spotId === spot.id) ||
          state.activeCityDistrictSpotId === spot.id
      });
    }

    // Solid non-enterable Lisbon residential & mixed-use commercial blocks (O(1) spatial hash!)
    const nearRes = queryNearbyResidentialBuildings(cam.camX, cam.camY, (cam.isCableCar ? MAX_VIEW_DIST * 1.38 : MAX_VIEW_DIST) + 180);
    for (const bldg of nearRes) {
      if (!inRange(bldg.x, bldg.y, bldg.x + bldg.w, bldg.y + bldg.h)) continue;
      list.push({
        kind: 'residential',
        x0: bldg.x,
        y0: bldg.y,
        x1: bldg.x + bldg.w,
        y1: bldg.y + bldg.h,
        bldg
      });
    }

    for (const struct of DECORATIVE_STRUCTURES) {
      if (!inRange(struct.x, struct.y, struct.x + struct.w, struct.y + struct.h)) continue;
      list.push({
        kind: 'monument',
        x0: struct.x,
        y0: struct.y,
        x1: struct.x + struct.w,
        y1: struct.y + struct.h,
        struct,
        highlighted:
          (nearbyInteraction?.type === 'fountain' || nearbyInteraction?.type === 'statue') &&
          nearbyInteraction.id === struct.id
      });
    }

    // Authentic Parque das Nacoes (Expo '98) outdoor park structures: Water Volcanoes, Flags Plaza, Sculptures & Shade Canopies
    if (cam.camX >= 2550) {
      for (const st of EXPO98_PARK_STRUCTURES) {
        if (st.type === 'water-garden') continue; // Rendered on the ground plane
        if (st.type === 'flags-plaza') {
          for (let i = 0; i < (st.count || 10); i += 1) {
            const fx = st.x + i * (st.spacing || 56);
            const fy = st.y;
            if (!inRange(fx - 12, fy - 12, fx + 12, fy + 12)) continue;
            list.push({
              kind: 'expo98-structure',
              x0: fx - 4,
              y0: fy - 4,
              x1: fx + 4,
              y1: fy + 4,
              struct: { id: `${st.id}-${i}`, type: 'flag-pole', x: fx, y: fy, flagIndex: i }
            });
          }
          continue;
        }
        const halfW = st.w ? st.w * 0.5 : (st.radius || 16);
        const halfH = st.h ? st.h * 0.5 : (st.radius || 16);
        const cx = st.w ? st.x + halfW : st.x;
        const cy = st.h ? st.y + halfH : st.y;
        if (!inRange(cx - halfW - 14, cy - halfH - 14, cx + halfW + 14, cy + halfH + 14)) continue;
        list.push({
          kind: 'expo98-structure',
          x0: cx - halfW,
          y0: cy - halfH,
          x1: cx + halfW,
          y1: cy + halfH,
          struct: st
        });
      }
    }

    // Outer-Lisbon Park Monuments, Parque Eduardo VII Hedges & Columns, and Sete Rios Zoo Animals (Teleferico now rendered live via state.cableCars!)
    for (const st of OUTER_LISBOA_PARK_STRUCTURES) {
      if (st.type === 'zoo-teleferico') {
        continue;
      }
      const halfW = st.w ? st.w * 0.5 : (st.radius || 18);
      const halfH = st.h ? st.h * 0.5 : (st.radius || 18);
      const cx = st.w ? st.x + halfW : st.x;
      const cy = st.h ? st.y + halfH : st.y;
      if (!inRange(cx - halfW - 16, cy - halfH - 16, cx + halfW + 16, cy + halfH + 16)) continue;
      list.push({
        kind: 'outer-park-structure',
        x0: cx - halfW,
        y0: cy - halfH,
        x1: cx + halfW,
        y1: cy + halfH,
        struct: st
      });
    }

    for (const vehicle of state.vehicles) {
      if (state.ridingVehicleId === vehicle.id) continue;
      const r = 34;
      if (!inRange(vehicle.x - r, vehicle.y - r, vehicle.x + r, vehicle.y + r)) continue;
      list.push({
        kind: 'vehicle',
        x0: vehicle.x - 24,
        y0: vehicle.y - 16,
        x1: vehicle.x + 24,
        y1: vehicle.y + 16,
        vehicle
      });
    }

    // Historic Lisbon Cable Funiculars (Elevador da Bica & Elevador da Gloria: twin counterbalancing yellow cars + lower/upper stations!)
    for (const fun of state.funiculars || []) {
      const inCorridorView = Math.abs(cam.camX - fun.trackX) <= 135;
      for (let carIndex = 0; carIndex < 2; carIndex += 1) {
        if (!inCorridorView) continue;
        if (state.ridingFunicularId === fun.id && (state.ridingFunicularCarIndex || 0) === carIndex) continue;
        const pose = computeFunicularCarPose(fun, carIndex);
        if (!inRange(pose.x - 24, pose.y - 36, pose.x + 24, pose.y + 36)) continue;
        list.push({
          kind: 'funicular-car',
          x0: pose.x - 11,
          y0: pose.y - 22,
          x1: pose.x + 11,
          y1: pose.y + 22,
          funicular: fun,
          carIndex,
          pose
        });
      }
      for (const [fromEnd, st] of [['lower', fun.lowerStation], ['upper', fun.upperStation]]) {
        if (!inRange(st.platformX - 18, st.platformY - 18, st.platformX + 18, st.platformY + 18)) continue;
        list.push({
          kind: 'funicular-station',
          x0: st.platformX - 10,
          y0: st.platformY - 10,
          x1: st.platformX + 10,
          y1: st.platformY + 10,
          funicular: fun,
          station: st,
          fromEnd,
          highlighted:
            nearbyInteraction?.type === 'funicular-station' &&
            nearbyInteraction.id === fun.id &&
            nearbyInteraction.fromEnd === fromEnd
        });
      }
    }

    // Aerial Lisboa Cable Cars (Telecabine Lisboa Expo, Passeio das Tagides & Teleferico do Jardim Zoologico)
    for (const cc of state.cableCars || []) {
      const minX = Math.min(cc.startStation.x, cc.endStation.x) - 36;
      const maxX = Math.max(cc.startStation.x, cc.endStation.x) + 36;
      const minY = Math.min(cc.startStation.y, cc.endStation.y) - 36;
      const maxY = Math.max(cc.startStation.y, cc.endStation.y) + 36;
      if (inRange(minX, minY, maxX, maxY)) {
        list.push({
          kind: 'cablecar-line',
          x0: minX,
          y0: minY,
          x1: maxX,
          y1: maxY,
          cableCar: cc
        });
      }
      for (const [fromEnd, st] of [['start', cc.startStation], ['end', cc.endStation]]) {
        if (!inRange(st.platformX - 28, st.platformY - 28, st.platformX + 28, st.platformY + 28)) continue;
        list.push({
          kind: 'cablecar-station',
          x0: st.platformX - 18,
          y0: st.platformY - 18,
          x1: st.platformX + 18,
          y1: st.platformY + 18,
          cableCar: cc,
          station: st,
          fromEnd,
          highlighted:
            nearbyInteraction?.type === 'cablecar-station' &&
            nearbyInteraction.id === cc.id &&
            nearbyInteraction.fromEnd === fromEnd
        });
      }
    }

    for (const tree of STREET_TREES) {
      if (!inRange(tree.x - 16, tree.y - 16, tree.x + 16, tree.y + 16)) continue;
      list.push({
        kind: 'tree',
        x0: tree.x - 10,
        y0: tree.y - 10,
        x1: tree.x + 10,
        y1: tree.y + 10,
        tree
      });
    }

    for (const tree of queryNearbyOsmStreetTrees(cam.camX, cam.camY, MAX_VIEW_DIST + 80)) {
      if (!inRange(tree.x - 16, tree.y - 16, tree.x + 16, tree.y + 16)) continue;
      list.push({
        kind: 'tree',
        x0: tree.x - 10,
        y0: tree.y - 10,
        x1: tree.x + 10,
        y1: tree.y + 10,
        tree
      });
    }

    for (const lamp of STREET_LAMPS) {
      if (!inRange(lamp.x - 10, lamp.y - 10, lamp.x + 10, lamp.y + 10)) continue;
      list.push({
        kind: 'lamp',
        x0: lamp.x - 4,
        y0: lamp.y - 4,
        x1: lamp.x + 4,
        y1: lamp.y + 4,
        lamp
      });
    }

    for (const lamp of queryNearbyOsmStreetLamps(cam.camX, cam.camY, MAX_VIEW_DIST + 80)) {
      if (!inRange(lamp.x - 10, lamp.y - 10, lamp.x + 10, lamp.y + 10)) continue;
      list.push({
        kind: 'lamp',
        x0: lamp.x - 4,
        y0: lamp.y - 4,
        x1: lamp.x + 4,
        y1: lamp.y + 4,
        lamp
      });
    }

    // Urban street props: sidewalk esplanadas & green quiosques
    for (const prop of queryNearbyOsmStreetProps(cam.camX, cam.camY, MAX_VIEW_DIST)) {
      const pr = 16;
      if (!inRange(prop.x - pr, prop.y - pr, prop.x + pr, prop.y + pr)) continue;
      list.push({
        kind: 'street-prop',
        x0: prop.x - pr,
        y0: prop.y - pr,
        x1: prop.x + pr,
        y1: prop.y + pr,
        prop
      });
    }

    // Seasonal 3D Lisbon plaza landmarks & street kiosks (anchored to real OSM Metro plazas!)
    const seasonalProps = [];
    const rossioSt = ALL_METRO_STATIONS.find((s) => s.id === 'metro-rossio');
    const baixaSt = ALL_METRO_STATIONS.find((s) => s.id === 'metro-baixa-chiado');
    const caisSt = ALL_METRO_STATIONS.find((s) => s.id === 'metro-cais-sodre');
    const rossioPl = rossioSt?.spawnOutside || { x: 259, y: -747 };
    const baixaPl = baixaSt?.spawnOutside || { x: 0, y: 0 };
    const caisPl = caisSt?.spawnOutside || { x: -1003, y: 1057 };
    if (monthInfo.decorStyle === 'christmas-lights') {
      seasonalProps.push(
        { type: 'christmas-tree', x: rossioPl.x + 28, y: rossioPl.y - 24, r: 22 },
        { type: 'christmas-tree', x: baixaPl.x - 32, y: baixaPl.y + 18, r: 16 }
      );
    }
    if (monthInfo.hasCastanhaVendors) {
      for (const cv of CASTANHA_VENDORS) {
        seasonalProps.push({
          type: 'chestnut-cart',
          id: cv.id,
          x: cv.x,
          y: cv.y,
          r: 12,
          vendorName: cv.vendorName,
          cry: cv.cry,
          highlighted: nearbyInteraction?.type === 'castanha-cart' && nearbyInteraction.id === cv.id
        });
        // Live Castanha vendor standing warmly beside the smoking chestnut cart shouting "Quentes e boas!"
        const vx = cv.x + 17;
        const vy = cv.y - 4;
        if (inRange(vx - 10, vy - 10, vx + 10, vy + 10)) {
          list.push({
            kind: 'person',
            x0: vx - 6,
            y0: vy - 6,
            x1: vx + 6,
            y1: vy + 6,
            person: {
              x: vx,
              y: vy,
              outfitId: 'tile-artisan',
              walkPhase: 0,
              isMoving: false,
              skipRainUmbrella: true,
              label: `${cv.vendorName} (Castanhas)`,
              emoteText: cv.cry
            }
          });
        }
      }
    }
    if (monthInfo.decorStyle === 'summer-sun' || monthInfo.decorStyle === 'summer-festival') {
      seasonalProps.push(
        { type: 'summer-parasol', x: rossioPl.x + 24, y: rossioPl.y - 18, r: 18, color: '#0284c7' },
        { type: 'summer-parasol', x: baixaPl.x + 36, y: baixaPl.y + 12, r: 18, color: '#d97706' },
        { type: 'summer-parasol', x: caisPl.x + 30, y: caisPl.y - 18, r: 18, color: '#dc2626' },
        { type: 'summer-parasol', x: caisPl.x - 36, y: caisPl.y - 14, r: 18, color: '#0f766e' }
      );
    } else if (monthInfo.decorStyle === 'santos-populares') {
      seasonalProps.push(
        { type: 'manjerico-stall', x: rossioPl.x + 26, y: rossioPl.y - 20, r: 14 },
        { type: 'manjerico-stall', x: baixaPl.x - 28, y: baixaPl.y + 16, r: 14 }
      );
    }

    // Wooden & Lioz Limestone Riverside Promenade Benches overlooking the Tagus River
    for (const rb of RIVERSIDE_BENCHES) {
      if (!inRange(rb.x - 22, rb.y - 10, rb.x + 22, rb.y + 10)) continue;
      list.push({
        kind: 'riverside-bench',
        x0: rb.x - 18,
        y0: rb.y - 6,
        x1: rb.x + 18,
        y1: rb.y + 6,
        bench: rb,
        highlighted: nearbyInteraction?.type === 'riverside-bench' && nearbyInteraction.id === rb.id,
        isSeated: state.seatedBenchId === rb.id
      });
    }

    // Warm-month Tagus Riverside Joggers (May - Oct only!)
    for (const jog of state.joggers || []) {
      if (!inRange(jog.x - 12, jog.y - 12, jog.x + 12, jog.y + 12)) continue;
      list.push({
        kind: 'jogger',
        x0: jog.x - 8,
        y0: jog.y - 8,
        x1: jog.x + 8,
        y1: jog.y + 8,
        jogger: jog
      });
    }
    for (const prop of seasonalProps) {
      if (!inRange(prop.x - prop.r, prop.y - prop.r, prop.x + prop.r, prop.y + prop.r)) continue;
      list.push({
        kind: 'seasonal-prop',
        x0: prop.x - prop.r * 0.5,
        y0: prop.y - prop.r * 0.5,
        x1: prop.x + prop.r * 0.5,
        y1: prop.y + prop.r * 0.5,
        prop,
        highlighted: Boolean(prop.highlighted)
      });
    }

    // Overhead 3D seasonal street decoration arches depth-sorted cleanly behind/in front of buildings
    const decorStyle = monthInfo.decorStyle;
    if (
      decorStyle === 'christmas-lights' ||
      decorStyle === 'janeiras-stars' ||
      decorStyle === 'carnaval' ||
      decorStyle === 'cravos-25-abril' ||
      decorStyle === 'santos-populares' ||
      decorStyle === 'alfama-fado' ||
      decorStyle === 'marathon-banners' ||
      decorStyle === 'autumn-leaves' ||
      decorStyle === 'summer-festival'
    ) {
      const corridors = [
        { y0: 540, y1: 678, z: 102, xs: [360, 560, 760, 960, 1160, 1360, 1560, 1760, 1960] },
        { y0: 224, y1: 352, z: 98, xs: [380, 620, 940, 1180, 1460, 1840] }
      ];
      for (const cor of corridors) {
        for (const x of cor.xs) {
          if (!inRange(x - 6, cor.y0, x + 6, cor.y1)) continue;
          if (Math.hypot(x - cam.camX, (cor.y0 + cor.y1) * 0.5 - cam.camY) > 760) continue;
          list.push({
            kind: 'decor-arch',
            x0: x - 4,
            y0: cor.y0,
            x1: x + 4,
            y1: cor.y1,
            arch: { x, y0: cor.y0, y1: cor.y1, z: cor.z }
          });
        }
      }
    }

    for (const spot of REST_SPOTS) {
      if (!inRange(spot.x - 24, spot.y - 14, spot.x + 24, spot.y + 14)) continue;
      list.push({
        kind: 'bench',
        x0: spot.x - 22,
        y0: spot.y - 10,
        x1: spot.x + 22,
        y1: spot.y + 10,
        spot,
        captured: state.memories.some((m) => m.id === spot.memory.id)
      });
      const perf = (state.miradouroPerformances || []).find((m) => m.spotId === spot.id);
      if (perf) {
        const mx = spot.x + 30;
        const my = spot.y + 2;
        list.push({
          kind: 'person',
          x0: mx - 8,
          y0: my - 8,
          x1: mx + 8,
          y1: my + 8,
          person: {
            x: mx,
            y: my,
            outfitId: perf.musicianOutfitId || spot.musicianOutfitId || 'fado-blazer',
            walkPhase: 0,
            isMoving: false,
            label: `${perf.musicianName}: "${perf.songTitle}"`,
            emoteText: state.miradouroEncore?.spotId === spot.id ? `${perf.instrument}!` : ''
          }
        });
      }
    }

    for (const stop of ALL_STOPS) {
      if (!inRange(stop.platformX - 18, stop.platformY - 14, stop.platformX + 18, stop.platformY + 14)) continue;
      list.push({
        kind: 'stop',
        x0: stop.platformX - 12,
        y0: stop.platformY - 10,
        x1: stop.platformX + 12,
        y1: stop.platformY + 10,
        stop,
        highlighted: nearbyInteraction?.type === 'stop' && nearbyInteraction.id === stop.stopId
      });
    }

    // Top-of-Bairro-Alto Permanent Criss-Cross Party Festoon String Lights (glowing warmly every evening!)
    for (const bx of [82, 165, 255, 350, 455, 575, 695]) {
      if (!inRange(bx - 8, 194, bx + 8, 250)) continue;
      if (Math.hypot(bx - cam.camX, 222 - cam.camY) > 780) continue;
      list.push({
        kind: 'bairro-party-arch',
        x0: bx - 4,
        y0: 194,
        x1: bx + 4,
        y1: 248,
        arch: { x: bx, y0: 194, y1: 248, z: 80 }
      });
    }

    // Evening Bairro Alto Hilltop Party Revelers enjoying drinks outside Bar da Noite & Sao Pedro!
    if (isBairroAltoPartyTime(state.minutesOfDay)) {
      for (let ri = 0; ri < BAIRRO_ALTO_PARTY_REVELERS.length; ri += 1) {
        const rev = BAIRRO_ALTO_PARTY_REVELERS[ri];
        if (!inRange(rev.x - 14, rev.y - 14, rev.x + 14, rev.y + 14)) continue;
        list.push({
          kind: 'person',
          x0: rev.x - 8,
          y0: rev.y - 8,
          x1: rev.x + 8,
          y1: rev.y + 8,
          person: {
            x: rev.x,
            y: rev.y,
            outfitId: rev.outfitId,
            walkPhase: 0,
            isMoving: false,
            holdingDrink: rev.drinkColor,
            drinkType: rev.drinkType,
            partyBob: true,
            phaseOffset: rev.phaseOffset,
            skipRainUmbrella: true,
            label: '',
            emoteText: rev.toastPhrase,
            emoteCycleIndex: ri
          }
        });
      }
    }

    for (const npc of [...(state.npcs || []), ...(state.localWalkers || [])]) {
      if (!inRange(npc.x - 12, npc.y - 12, npc.x + 12, npc.y + 12)) continue;
      list.push({
        kind: 'person',
        x0: npc.x - 8,
        y0: npc.y - 8,
        x1: npc.x + 8,
        y1: npc.y + 8,
        person: {
          x: npc.x,
          y: npc.y,
          outfitId: npc.outfitId,
          styleType: npc.styleType,
          primaryColor: npc.primaryColor || npc.shirt,
          secondaryColor: npc.secondaryColor,
          accentColor: npc.accentColor,
          pantsColor: npc.pantsColor,
          skinColor: npc.skinColor,
          hairColor: npc.hairColor || npc.hair,
          hatType: npc.hatType,
          walkPhase: npc.walkPhase,
          isMoving: npc.isMoving !== false,
          label: '',
          emoteText: ''
        }
      });
    }

    for (const rp of state.remotePlayers || []) {
      if (rp.mode !== 'overworld' || rp.ridingVehicleId) continue;
      if (!inRange(rp.x - 14, rp.y - 14, rp.x + 14, rp.y + 14)) continue;
      list.push({
        kind: 'person',
        x0: rp.x - 9,
        y0: rp.y - 9,
        x1: rp.x + 9,
        y1: rp.y + 9,
        person: {
          x: rp.x,
          y: rp.y,
          outfitId: rp.outfitId,
          walkPhase: rp.walkPhase || 0,
          isMoving: Boolean(rp.isMoving),
          label: rp.name,
          emoteText: rp.emoteText || ''
        }
      });
    }

    return list;
  }


  drawWeatherAtmosphere3D(ctx, cam, monthInfo, phase, animTime) {
    const w = this.viewWidth;
    const h = this.viewHeight;
    const rain = monthInfo?.rainIntensity || 0;
    const style = monthInfo?.decorStyle || '';

    ctx.save();

    // 1. Realistic Atlantic Rainfall Streaks & Soft Misty Wash (strongest in November!)
    if (rain >= 0.14) {
      if (rain >= 0.7) {
        ctx.fillStyle = phase.id === 'evening' ? 'rgba(15, 28, 46, 0.22)' : 'rgba(110, 128, 148, 0.16)';
        ctx.fillRect(0, 0, w, h);
      }
      const dropCount = Math.round(35 + rain * 150);
      ctx.strokeStyle = phase.id === 'evening'
        ? `rgba(186, 224, 255, ${0.22 + rain * 0.28})`
        : `rgba(220, 238, 252, ${0.25 + rain * 0.35})`;
      ctx.lineWidth = rain >= 0.7 ? 1.45 : 1.1;
      ctx.beginPath();
      for (let i = 0; i < dropCount; i += 1) {
        const speed = 380 + (i % 5) * 75 + rain * 220;
        const rx = ((i * 97.3 + animTime * 85) % (w + 80)) - 40;
        const ry = ((i * 53.7 + animTime * speed) % (h + 60)) - 30;
        const len = 10 + rain * 16 + (i % 4) * 3;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - len * 0.22, ry + len);
      }
      ctx.stroke();
    }

    // 2. Dazzling Lisbon Summer Brightness & Diagonal Sunbeams (July & August)
    if ((monthInfo?.sunBrightness || 1) >= 1.15 && phase.id !== 'evening') {
      const beamGrad = ctx.createLinearGradient(w * 0.78, 0, w * 0.22, h * 0.82);
      beamGrad.addColorStop(0, 'rgba(255, 251, 220, 0.22)');
      beamGrad.addColorStop(0.5, 'rgba(254, 240, 138, 0.08)');
      beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // 3. Seasonal Floating Particles (Carnaval confetti, 25 de Abril red carnation petals, May Jacaranda blossoms, Oct autumn leaves)
    if (style === 'carnaval' || style === 'cravos-25-abril' || style === 'jacaranda-bloom' || style === 'autumn-leaves') {
      const pCount = style === 'carnaval' ? 42 : style === 'jacaranda-bloom' ? 14 : 28;
      const pCols =
        style === 'carnaval'
          ? ['#ec4899', '#facc15', '#06b6d4', '#10b981', '#ef4444']
          : style === 'cravos-25-abril'
            ? ['#dc2626', '#ef4444', '#b91c1c']
            : style === 'jacaranda-bloom'
              ? ['#9b72cf', '#b796e6', '#7c55b5']
              : ['#d97706', '#b45309', '#f59e0b', '#9a3412'];
      for (let i = 0; i < pCount; i += 1) {
        const px = ((i * 113.7 + animTime * (28 + (i % 4) * 9) + Math.sin(animTime * 2 + i) * 18) % (w + 40)) - 20;
        const py = ((i * 67.3 + animTime * (36 + (i % 3) * 14)) % (h + 30)) - 15;
        ctx.fillStyle = pCols[i % pCols.length];
        ctx.beginPath();
        ctx.ellipse(px, py, style === 'autumn-leaves' ? 4.2 : 3.2, 1.9, animTime * 1.8 + i, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. May & June Jacaranda Blossom Particle Drift along Avenida da Liberdade and Parque Eduardo VII
    if (isJacarandaDriftSeason(monthInfo?.month)) {
      const isEvening = phase?.id === 'evening';
      const worldParticles = sampleJacarandaBlossomParticles(animTime, monthInfo.month);
      for (let i = 0; i < worldParticles.length; i += 1) {
        const p = worldParticles[i];
        const dist = Math.hypot(p.x - cam.camX, p.y - cam.camY);
        if (dist > MAX_VIEW_DIST * 0.85) continue;
        const gz = getTerrainElevation(p.x, p.y);
        const proj = this.projectWorldPt(cam, p.x, p.y, gz + p.z);
        if (!proj || proj.x < -20 || proj.x > w + 20 || proj.y < -20 || proj.y > h + 20) continue;
        const pScale = clamp(this.focal / Math.max(18, proj.cz), 0.32, 2.35);
        const rx = p.rx * pScale;
        const ry = p.ry * pScale;
        ctx.globalAlpha = p.alpha * clamp(1.12 - dist / (MAX_VIEW_DIST * 0.85), 0.22, 1);
        ctx.fillStyle = isEvening ? shadeColor(p.color, 0.82, true) : p.color;
        ctx.beginPath();
        ctx.ellipse(proj.x, proj.y, rx, ry, p.angle, 0, Math.PI * 2);
        ctx.fill();
        if (p.isTrumpetBell && pScale >= 0.65) {
          ctx.fillStyle = isEvening ? '#a78bfa' : '#ede9fe';
          ctx.beginPath();
          ctx.arc(proj.x + Math.cos(p.angle) * rx * 0.42, proj.y + Math.sin(p.angle) * rx * 0.42, Math.max(0.8, ry * 0.52), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Near-camera wind-borne Jacaranda blossoms when strolling Avenida da Liberdade or Parque Eduardo VII
      const corridorIntensity = getJacarandaCorridorIntensity(cam.camX, cam.camY, monthInfo.month);
      if (corridorIntensity > 0.02) {
        const driftCount = Math.max(4, Math.round(40 * corridorIntensity));
        for (let i = 0; i < driftCount; i += 1) {
          const sway = Math.sin(animTime * 1.65 + i * 0.85) * 26;
          const px = ((i * 89.3 + animTime * (24 + (i % 5) * 7) + sway) % (w + 48)) - 24;
          const py = ((i * 59.1 + animTime * (30 + (i % 4) * 10)) % (h + 36)) - 18;
          const col = JACARANDA_PETAL_PALETTE[i % JACARANDA_PETAL_PALETTE.length];
          const rot = animTime * (1.4 + (i % 3) * 0.4) + i;
          ctx.globalAlpha = (isEvening ? 0.68 : 0.86) * Math.min(1, 0.35 + corridorIntensity * 0.75);
          ctx.fillStyle = isEvening ? shadeColor(col, 0.84, true) : col;
          ctx.beginPath();
          ctx.ellipse(px, py, i % 3 === 0 ? 4.3 : 3.3, i % 3 === 0 ? 2.3 : 1.75, rot, 0, Math.PI * 2);
          ctx.fill();
          if (i % 4 === 0) {
            ctx.fillStyle = isEvening ? '#c4b5fd' : '#f5f3ff';
            ctx.beginPath();
            ctx.ellipse(px - Math.cos(rot) * 1.4, py - Math.sin(rot) * 1.4, 1.5, 1.0, rot, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    // 5. Atmospheric horizon aerial haze band blending distant Lisboa skyline seamlessly into the sky
    if (typeof ctx.createLinearGradient === 'function') {
      const hy = clamp(cam.horizonY, 60, h - 80);
      const hazeBandH = 44;
      const hazeGrad = ctx.createLinearGradient(0, hy - hazeBandH, 0, hy + hazeBandH * 0.65);
      const isEvening = phase?.id === 'evening';
      const isGolden = phase?.id === 'golden';
      if (isEvening) {
        hazeGrad.addColorStop(0, 'rgba(20, 32, 58, 0)');
        hazeGrad.addColorStop(0.55, 'rgba(28, 42, 72, 0.24)');
        hazeGrad.addColorStop(1, 'rgba(20, 32, 58, 0)');
      } else if (isGolden) {
        hazeGrad.addColorStop(0, 'rgba(244, 190, 128, 0)');
        hazeGrad.addColorStop(0.55, 'rgba(244, 190, 128, 0.22)');
        hazeGrad.addColorStop(1, 'rgba(244, 190, 128, 0)');
      } else {
        hazeGrad.addColorStop(0, 'rgba(204, 228, 246, 0)');
        hazeGrad.addColorStop(0.55, 'rgba(204, 228, 246, 0.20)');
        hazeGrad.addColorStop(1, 'rgba(204, 228, 246, 0)');
      }
      ctx.fillStyle = hazeGrad;
      ctx.fillRect(0, hy - hazeBandH, w, hazeBandH * 1.65);
    }

    // 6. Subtle photographic lens vignette framing the Lisboa 3D view
    if (typeof ctx.createRadialGradient === 'function') {
      const isEvening = phase?.id === 'evening';
      const isGolden = phase?.id === 'golden';
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.76);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, isEvening ? 'rgba(10, 18, 34, 0.22)' : isGolden ? 'rgba(255, 245, 220, 0.08)' : 'rgba(14, 24, 38, 0.11)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  renderPerspectiveCalcadaGround(ctx, cam, hy, isEvening, isGolden, wet, brightSummer) {
    if (typeof document === 'undefined' || typeof ctx.drawImage !== 'function') return false;
    const w = this.viewWidth;
    const h = this.viewHeight;

    if (!this.groundCanvas || this.groundCanvas.width !== w || this.groundH !== h) {
      this.groundCanvas = document.createElement('canvas');
      this.groundCanvas.width = w;
      this.groundCanvas.height = h;
      this.groundCtx = this.groundCanvas.getContext('2d');
      this.groundImg = this.groundCtx.createImageData(w, h);
      this.groundU32 = new Uint32Array(this.groundImg.data.buffer);
      this.groundH = h;
    }

    const u32 = this.groundU32;
    u32.fill(0); // Transparent over sky & Tagus River water
    const tex = this.calcadaTex;
    const mask = tex.mask;
    const tMosaic = tex.sidewalkMosaic;
    const tWhite = tex.sidewalkWhite;
    const tBlack = tex.sidewalkBlack;
    const tMar = tex.marLargo;
    const tLeque = tex.lequeRoad;

    const fogR = isEvening ? 54 : wet >= 0.5 ? 148 : brightSummer ? 222 : isGolden ? 204 : 196;
    const fogG = isEvening ? 62 : wet >= 0.5 ? 156 : brightSummer ? 214 : isGolden ? 174 : 190;
    const fogB = isEvening ? 80 : wet >= 0.5 ? 166 : brightSummer ? 198 : isGolden ? 148 : 178;

    const mulR = isEvening ? 0.58 : isGolden ? 1.06 : brightSummer ? 1.08 : wet >= 0.45 ? 0.84 : 1.0;
    const mulG = isEvening ? 0.62 : isGolden ? 0.96 : brightSummer ? 1.06 : wet >= 0.45 ? 0.86 : 1.0;
    const mulB = isEvening ? 0.76 : isGolden ? 0.84 : brightSummer ? 1.03 : wet >= 0.45 ? 0.92 : 1.0;
    const wetSheen = wet >= 0.45 ? (isEvening ? 14 : 20) : 0;

    const camX = cam.camX;
    const camY = cam.camY;
    const camZ = cam.camZ;
    const fx = cam.fx;
    const fy = cam.fy;
    const rx = cam.rx;
    const ry = cam.ry;
    const focal = this.focal;
    const halfW = w * 0.5;
    const horizonY = cam.horizonY;
    const littleEndian = IS_LITTLE_ENDIAN;

    const SIDE_SCALE = 2.45;
    const MAR_SCALE = 2.25;
    const LEQUE_SCALE = 2.35;

    const sampleCalcadaPixel = (wx, wy, cz, slopeShade) => {
      const coastY = getTagusCoastYAtX(wx);
      if (wy >= coastY) {
        return 0; // Transparent over the curved Tagus River so water plane renders cleanly
      }

      let r;
      let g;
      let b;

      if (wy >= coastY - 14) {
        // Warm cream Lioz limestone seawall slabs along the true Tagus shoreline
        const slab = ((wx % 26) + 26) % 26;
        const isEdge = wy >= coastY - 2 || wy < coastY - 12.5 || slab < 1.3;
        r = isEdge ? 142 : 226;
        g = isEdge ? 134 : 218;
        b = isEdge ? 122 : 202;
      } else if (wy >= coastY - 62) {
        // Ribeira das Naus / Cais do Sodre / Terreiro do Paco waterfront Mar Largo wave calcada
        const u = Math.floor(wx * MAR_SCALE) & mask;
        const v = Math.floor(wy * MAR_SCALE) & mask;
        const ti = (v * 128 + u) * 4;
        const onFrame = wy < coastY - 59 || wy > coastY - 17;
        const buf = onFrame ? tBlack : tMar;
        r = buf[ti];
        g = buf[ti + 1];
        b = buf[ti + 2];
      } else if (Math.abs(wx - 259) <= 105 && Math.abs(wy + 747) <= 130) {
        // Iconic Rossio Square (Praca Dom Pedro IV) black-and-white Mar Largo ocean wave mosaic
        const u = Math.floor(wx * MAR_SCALE) & mask;
        const v = Math.floor(wy * MAR_SCALE) & mask;
        const ti = (v * 128 + u) * 4;
        const onPlazaEdge = Math.abs(wx - 259) > 99 || Math.abs(wy + 747) > 124;
        const buf = onPlazaEdge ? tBlack : tMar;
        r = buf[ti];
        g = buf[ti + 1];
        b = buf[ti + 2];
      } else {
        // Classic Lisbon hand-laid Calcada Portuguesa cream limestone & basalt cobblestones everywhere inland
        // (including Cais do Sodre, Rato, Baixa, Chiado, Alfama, Belem, Oriente & Telheiras!)
        const u = Math.floor(wx * SIDE_SCALE) & mask;
        const v = Math.floor(wy * SIDE_SCALE) & mask;
        const ti = (v * 128 + u) * 4;
        r = tMosaic[ti];
        g = tMosaic[ti + 1];
        b = tMosaic[ti + 2];
      }

      const fog = cz <= 210 ? 0 : cz >= 1060 ? 0.78 : ((cz - 210) / 850) * 0.78;
      const invFog = 1 - fog;
      // Sunlit limestone specular sparkle (bright summer/day) & glossy evening calcada stone polish
      const sparkleBoost = brightSummer && !isEvening && r > 175 && g > 168 && cz > 90 && cz < 680 ? 11 : 0;
      const nightPolish = isEvening && (r > 130 || wet >= 0.45) ? 7 : 0;
      const nr = clamp(((r * mulR * slopeShade + sparkleBoost + wetSheen * (r > 120 ? 0.5 : 0.9) + nightPolish * 0.7) * invFog + fogR * fog) | 0, 0, 255);
      const ng = clamp(((g * mulG * slopeShade + sparkleBoost + wetSheen * (g > 120 ? 0.55 : 1.0) + nightPolish * 0.85) * invFog + fogG * fog) | 0, 0, 255);
      const nb = clamp(((b * mulB * slopeShade + sparkleBoost * 0.8 + wetSheen * 1.15 + nightPolish * 1.25) * invFog + fogB * fog) | 0, 0, 255);
      return littleEndian
        ? (0xff000000 | (nb << 16) | (ng << 8) | nr)
        : ((nr << 24) | (ng << 16) | (nb << 8) | 0xff);
    };

    // True 3D Sloped Terrain Column-Heightfield Caster:
    // Front-to-back per-column height ray-march renders Bairro Alto's high plateau, steep 14% funicular streets,
    // Alfama's hillside slope, and exact hill-crest occlusion with razor-sharp interpolated Calcada Portuguesa stones!
    // Also records per-column hill-crest Y per depth bin so valley buildings/humans/buses behind a hill are clipped cleanly!
    const TERRAIN_OCC_BINS = 32;
    const TERRAIN_OCC_BIN_SIZE = 37.5;
    if (!this.terrainHorizonGrid || this.terrainHorizonW !== w || this.terrainHorizonBins !== TERRAIN_OCC_BINS) {
      this.terrainHorizonGrid = new Float32Array(w * TERRAIN_OCC_BINS);
      this.terrainHorizonW = w;
      this.terrainHorizonBins = TERRAIN_OCC_BINS;
      this.terrainHorizonBinSize = TERRAIN_OCC_BIN_SIZE;
    }
    const occGrid = this.terrainHorizonGrid;

    for (let sx = 0; sx < w; sx += 1) {
      const colOff = (sx + 0.5 - halfW) / focal;
      const rdx = fx + rx * colOff;
      const rdy = fy + ry * colOff;

      let topRow = h;
      let filledBin = 0;
      let prevCz = 5.5;
      let prevWx = camX + rdx * prevCz;
      let prevWy = camY + rdy * prevCz;
      let prevGz = getTerrainElevation(prevWx, prevWy);
      let prevSy = horizonY - ((prevGz - camZ) * focal) / prevCz;

      let cz = 5.5;
      while (cz < 1180 && topRow > 0) {
        const step = cz < 45 ? 1.8 : cz < 130 ? 3.8 : cz < 320 ? 8.0 : cz < 660 ? 16.0 : 30.0;
        const nextCz = cz + step;
        const curBin = Math.min(TERRAIN_OCC_BINS, Math.floor(nextCz / TERRAIN_OCC_BIN_SIZE));
        while (filledBin < curBin) {
          occGrid[filledBin * w + sx] = topRow;
          filledBin += 1;
        }
        const wx = camX + rdx * nextCz;
        const wy = camY + rdy * nextCz;

        const coastY = getTagusCoastYAtX(wx);
        const prevCoastY = getTagusCoastYAtX(prevWx);
        if (wy >= coastY || wy >= WATERFRONT_Y) {
          const limitY = Math.min(coastY, WATERFRONT_Y);
          const prevLimitY = Math.min(prevCoastY, WATERFRONT_Y);
          if (prevWy < prevLimitY && rdy > 0.0001) {
            const denom = (wy - prevWy) - (limitY - prevLimitY);
            const tEdge = denom > 0.0001 ? clamp((prevLimitY - prevWy) / denom, 0, 1) : 0.5;
            const edgeCz = prevCz + (nextCz - prevCz) * tEdge;
            const edgeWx = prevWx + (wx - prevWx) * tEdge;
            const edgeWy = prevWy + (wy - prevWy) * tEdge;
            const edgeSy = horizonY - ((0 - camZ) * focal) / edgeCz;
            if (edgeSy < topRow) {
              const yStart = Math.max(0, Math.ceil(edgeSy));
              const yEnd = Math.min(h - 1, topRow - 1);
              const span = Math.max(0.001, prevSy - edgeSy);
              for (let py = yStart; py <= yEnd; py += 1) {
                const frac = clamp((prevSy - py) / span, 0, 1);
                const pCz = prevCz + (edgeCz - prevCz) * frac;
                const pWx = prevWx + (edgeWx - prevWx) * frac;
                const pWy = prevWy + (Math.min(edgeWy, getTagusCoastYAtX(edgeWx) - 0.5) - prevWy) * frac;
                u32[py * w + sx] = sampleCalcadaPixel(pWx, pWy, pCz, 1.0);
              }
              topRow = yStart;
            }
          }
          if (rdy >= 0) break;
          prevCz = nextCz;
          prevWx = wx;
          prevWy = wy;
          prevGz = 0;
          prevSy = horizonY - ((0 - camZ) * focal) / nextCz;
          cz = nextCz;
          continue;
        }

        if (wx >= EAST_TAGUS_SHORE_X && wy >= -2800) {
          if (prevWx < EAST_TAGUS_SHORE_X && rdx > 0.0001) {
            const tEdge = clamp((EAST_TAGUS_SHORE_X - prevWx) / (wx - prevWx), 0, 1);
            const edgeCz = prevCz + (nextCz - prevCz) * tEdge;
            const edgeWy = prevWy + (wy - prevWy) * tEdge;
            const edgeSy = horizonY - ((0 - camZ) * focal) / edgeCz;
            if (edgeSy < topRow) {
              const yStart = Math.max(0, Math.ceil(edgeSy));
              const yEnd = Math.min(h - 1, topRow - 1);
              const span = Math.max(0.001, prevSy - edgeSy);
              for (let py = yStart; py <= yEnd; py += 1) {
                const frac = clamp((prevSy - py) / span, 0, 1);
                const pCz = prevCz + (edgeCz - prevCz) * frac;
                const pWx = prevWx + (EAST_TAGUS_SHORE_X - 0.5 - prevWx) * frac;
                const pWy = prevWy + (edgeWy - prevWy) * frac;
                u32[py * w + sx] = sampleCalcadaPixel(pWx, pWy, pCz, 1.0);
              }
              topRow = yStart;
            }
          }
          if (rdx >= 0) break;
          prevCz = nextCz;
          prevWx = wx;
          prevWy = wy;
          prevGz = 0;
          prevSy = horizonY - ((0 - camZ) * focal) / nextCz;
          cz = nextCz;
          continue;
        }

        const gz = getTerrainElevation(wx, wy);
        const sy = horizonY - ((gz - camZ) * focal) / nextCz;
        if (sy < topRow) {
          const yStart = Math.max(0, Math.ceil(sy));
          const yEnd = Math.min(h - 1, topRow - 1);
          const span = Math.max(0.001, prevSy - sy);
          // Warm sunlight shading on steep uphill slopes makes Bairro Alto & Alfama elevation immediately legible!
          const slopeShade = clamp(1.0 + ((gz - prevGz) / step) * 0.45, 0.8, 1.18);
          for (let py = yStart; py <= yEnd; py += 1) {
            const frac = clamp((prevSy - py) / span, 0, 1);
            const pCz = prevCz + (nextCz - prevCz) * frac;
            const pWx = prevWx + (wx - prevWx) * frac;
            const pWy = prevWy + (wy - prevWy) * frac;
            if (pWx < EAST_TAGUS_SHORE_X || pWy < -2800) {
              u32[py * w + sx] = sampleCalcadaPixel(pWx, pWy, pCz, slopeShade);
            }
          }
          topRow = yStart;
        }

        prevCz = nextCz;
        prevWx = wx;
        prevWy = wy;
        prevGz = gz;
        prevSy = sy;
        cz = nextCz;
      }
      while (filledBin < TERRAIN_OCC_BINS) {
        occGrid[filledBin * w + sx] = topRow;
        filledBin += 1;
      }
    }

    this.terrainHorizonReady = true;
    this.groundCtx.putImageData(this.groundImg, 0, 0);
    ctx.drawImage(this.groundCanvas, 0, 0);
    return true;
  }

  getTerrainOccluderY(sx, cz) {
    if (!this.terrainHorizonReady || !this.terrainHorizonGrid || cz <= 45) {
      return this.viewHeight + 200;
    }
    const bin = clamp(Math.floor((cz - 28) / this.terrainHorizonBinSize), 0, this.terrainHorizonBins - 1);
    const ix = clamp(Math.round(sx), 0, this.terrainHorizonW - 1);
    return this.terrainHorizonGrid[bin * this.terrainHorizonW + ix];
  }

  getTerrainOccluderSpanY(sx0, sx1, cz) {
    if (!this.terrainHorizonReady || cz <= 45) {
      return this.viewHeight + 200;
    }
    const yL = this.getTerrainOccluderY(sx0, cz);
    const yM = this.getTerrainOccluderY((sx0 + sx1) * 0.5, cz);
    const yR = this.getTerrainOccluderY(sx1, cz);
    return Math.max(yL, yM, yR);
  }

  drawHeldCastanhaCone3D(ctx, timer, animTime, isEvening) {
    // Cozy first-person steaming kraft-paper cone of hot roasted Castanhas Assadas in bottom-right corner
    const w = this.viewWidth;
    const h = this.viewHeight;
    const fade = clamp(timer / 2.0, 0, 1);
    const swayX = Math.sin(animTime * 2.2) * 3;
    const swayY = Math.cos(animTime * 2.8) * 2.5;
    const cx = w - 92 + swayX;
    const cy = h - 38 + swayY;

    ctx.save();
    ctx.globalAlpha = fade;

    // Gentle curling steam wisps rising off the hot roasted chestnuts
    for (let i = 0; i < 4; i += 1) {
      const p = (animTime * 0.75 + i * 0.25) % 1;
      const sx = cx - 8 + Math.sin(animTime * 2.4 + i * 1.5) * 10 + i * 5;
      const sy = cy - 68 - p * 48;
      ctx.fillStyle = `rgba(241, 245, 249, ${(1 - p) * 0.42})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 6 + p * 11, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back folded paper cone lip (traditional Lisbon cartucho made from folded newspaper/kraft sheet)
    ctx.fillStyle = shadeColor('#ebd9b7', 0.92, isEvening);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy - 58);
    ctx.lineTo(cx + 12, cy - 84);
    ctx.lineTo(cx + 34, cy - 52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cluster of glossy charred roasted chestnuts dusted with coarse sea salt grains
    for (const [ox, oy, rx, ry] of [
      [-14, -56, 10, 8], [2, -62, 11, 8.5], [16, -54, 10, 8],
      [-6, -48, 10, 8], [10, -48, 10, 8], [1, -55, 9.5, 7.5]
    ]) {
      ctx.fillStyle = shadeColor('#5c240a', 1, isEvening);
      ctx.beginPath();
      ctx.ellipse(cx + ox, cy + oy, rx, ry, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#291004';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Charred roast split & coarse sea salt glint
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(cx + ox - 2, cy + oy - 1.5, rx * 0.42, ry * 0.28, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx + ox + 2, cy + oy - 3, 2, 2);
    }

    // Front rolled kraft-paper cone body wrapping the chestnuts
    ctx.fillStyle = shadeColor('#f5e6c8', 1, isEvening);
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy - 54);
    ctx.lineTo(cx + 32, cy - 50);
    ctx.lineTo(cx + 4, cy + 44);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Diagonal folded seam & subtle Portuguese stamp
    ctx.strokeStyle = 'rgba(146, 64, 14, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 52);
    ctx.lineTo(cx + 4, cy + 36);
    ctx.stroke();
    ctx.fillStyle = '#7c2d12';
    ctx.font = '700 8.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CASTANHAS', cx + 2, cy - 26);
    ctx.fillText('LISBOA', cx + 2, cy - 15);
    ctx.textAlign = 'left';

    ctx.restore();
  }

  drawStreetViewHud(ctx, cam, state, monthInfo = getMonthInfo(state.month)) {
    ctx.save();

    // Top-left Google Street View style address, month, weather & compass bar (auto-sized so text never overflows!)
    const streetName = findNearestStreetName(state.player.x, state.player.y);
    const deg = (((cam.yaw * 180) / Math.PI) % 360 + 360) % 360;
    const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
    const compassLabel = dirs[Math.round(deg / 45) % 8];
    const elevM = cam.isCableCar
      ? state.elevationMeters
      : Math.round(getRawTerrainElevation(state.player.x, state.player.y) * 0.65);
    const line1 = cam.isCableCar
      ? `AERIAL CABLE CAR VIEW  |  ${(cam.cableCar?.shortName || 'TELECABINE').toUpperCase()}  |  ALT ${elevM}m  |  FACING ${compassLabel}`
      : `STREET VIEW 3D  |  ${state.currentNeighborhoodName.toUpperCase()}  |  ELEV ${elevM}m  |  FACING ${compassLabel}`;
    const line2 = `${monthInfo.name.toUpperCase()} (${monthInfo.avgHighC}C, ${monthInfo.weatherLabel})  |  ${monthInfo.eventTag}  |  ${streetName}`;
    ctx.font = '700 11px "Segoe UI", sans-serif';
    const w1 = ctx.measureText(line1).width;
    ctx.font = '600 10px "Segoe UI", sans-serif';
    const w2 = ctx.measureText(line2).width;
    const boxW = Math.max(340, Math.min(620, Math.max(w1, w2) + 28));

    drawRoundedRect(ctx, 14, 14, boxW, 52, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.68)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.fillText(line1, 26, 33, boxW - 22);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 10px "Segoe UI", sans-serif';
    ctx.fillText(line2, 26, 52, boxW - 22);

    // Subtle seated riverside bench pill while relaxing along the Tagus
    if (state.seatedBenchId && state.seatedBench) {
      const seatMsg = `SEATED: ${state.seatedBench.name}  |  Restoring Energy  |  Drag to pan Tagus & Almada  |  [E] or Move to stand`;
      ctx.font = '700 10px "Segoe UI", sans-serif';
      const sw = Math.min(this.viewWidth - 28, ctx.measureText(seatMsg).width + 24);
      drawRoundedRect(ctx, 14, 72, sw, 24, 6);
      ctx.fillStyle = 'rgba(15, 118, 110, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.fillText(seatMsg, 26, 87, sw - 20);
    }

    // Top-right Live Lisboa Radar Mini-Map with Rotating Blue View Cone
    const mapW = 152;
    const mapH = 84;
    const mapX = this.viewWidth - mapW - 14;
    const mapY = 14;
    drawRoundedRect(ctx, mapX, mapY, mapW, mapH, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const spanW = WORLD_MAX_X - WORLD_MIN_X;
    const spanH = WORLD_HEIGHT - WORLD_MIN_Y;
    const sx = (wx) => mapX + 6 + ((wx - WORLD_MIN_X) / spanW) * (mapW - 12);
    const sy = (wy) => mapY + 6 + ((wy - WORLD_MIN_Y) / spanH) * (mapH - 12);

    // Tagus water strip on mini-map
    ctx.fillStyle = 'rgba(14, 116, 144, 0.65)';
    ctx.fillRect(mapX + 6, sy(WATERFRONT_Y), mapW - 12, mapY + mapH - 6 - sy(WATERFRONT_Y));

    // Tiny Lisbon buildings & Greater Lisboa landmarks
    ctx.fillStyle = 'rgba(226, 218, 202, 0.55)';
    for (const v of VENUES) {
      ctx.fillRect(sx(v.x), sy(v.y), 2.2, 2.2);
    }
    ctx.fillStyle = 'rgba(125, 211, 252, 0.65)';
    for (const s of CITY_DISTRICT_SPOTS) {
      ctx.fillRect(sx(s.worldX), sy(s.worldY), 2.4, 2.4);
    }
    ctx.fillStyle = '#e11d48';
    for (const m of ALL_METRO_STATIONS) {
      if (!Number.isFinite(m.doorX)) continue;
      ctx.fillRect(sx(m.doorX) - 1.5, sy(m.doorY) - 1.5, 3, 3);
    }

    // All 9 Live Carris Tram & Bus dots
    for (const v of state.vehicles) {
      ctx.fillStyle = v.mode === 'tram' ? '#facc15' : '#34d399';
      ctx.beginPath();
      ctx.arc(sx(v.x), sy(v.y), 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Remote LAN peers on mini-map
    for (const rp of state.remotePlayers || []) {
      if (rp.mode !== 'overworld') continue;
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(sx(rp.x), sy(rp.y), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player position + Google Street View blue directional sight cone
    const px = sx(state.player.x);
    const py = sy(state.player.y);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 16, cam.yaw - 0.52, cam.yaw + 0.52);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(px, py, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }
}

export const street3dPanoramaMethods = {};
for (const key of Object.getOwnPropertyNames(_Mixin.prototype)) {
  if (key !== 'constructor') {
    street3dPanoramaMethods[key] = _Mixin.prototype[key];
  }
}
