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
  FERRY_TERMINAL,
  SANTA_JUSTA_LIFT,
  OVERWORLD_CITY_GATEWAYS,
  METRO_STATIONS,
  ALL_METRO_STATIONS,
  CITY_DISTRICT_SPOTS,
  LISBOA_CORRIDOR_LANDMARKS,
  TRANSIT_LINES,
  VENUES,
  REST_SPOTS,
  RIVERSIDE_BENCHES,
  CASTANHA_VENDORS,
  FUNICULAR_LINES,
  BAIRRO_ALTO_PARTY_REVELERS,
  isBairroAltoPartyTime,
  getTerrainElevation as getRawTerrainElevation,
  getAllTransitStops,
  getOutfitById,
  getMonthInfo
} from '../../data.js';
import { getDayPhase, computeFunicularCarPose, computeCableCarCabinPose } from '../../engine.js';
import {
  ELEV_3D_SCALE, getTerrainElevation, ALL_STOPS, NEAR_Z, MAX_VIEW_DIST, FOV_DEG, EYE_HEIGHT, STREET_TREES, STREET_LAMPS, clamp, drawRoundedRect, parseHexRgb, shadeColor, getSunShadowVector, getVenueHeight, getVenueWallBaseColor, getVenueTileMode, clipPolyNearZ, clipSegmentNearZ, rayBoxEntryDistance, getBoxViewOrdering, sortOccludersBackToFront, pointInPolygon2D, findNearestStreetName, CALCADA_TEX_SIZE, CALCADA_TEX_MASK, IS_LITTLE_ENDIAN, hash2DInt, buildCalcadaTextureData
} from './constants.js';

class _Mixin {
  drawTransitVehicle3D(ctx, cam, vehicle, isEvening) {
    if (vehicle.mode === 'tram') {
      this.drawVintageTram3D(ctx, cam, vehicle, isEvening);
    } else {
      this.drawModernBus3D(ctx, cam, vehicle, isEvening);
    }
  }

  drawVintageTram3D(ctx, cam, vehicle, isEvening) {
    // Authentic 1930s Carris Remodelado wooden streetcar (28E / 15E / 24E):
    // Narrower/shorter vintage Brill profile, clerestory monitor roof, exposed rail bogie & steel wheels,
    // front/rear cowcatchers (salva-vidas), canary yellow + creamy white upper band, 6 narrow wooden-mullioned
    // sash windows, single central round brass headlamp, red-and-white Carris crest, and dual pantograph + rear trolley pole.
    const halfL = 30;
    const halfW = 9.0;
    const baseZ = 5.5;
    const beltZ = 22.5;
    const topZ = 45.5;
    const monTopZ = 51.5;
    const fx = Math.cos(vehicle.heading || 0);
    const fy = Math.sin(vehicle.heading || 0);
    const rx = -fy;
    const ry = fx;

    const pt = (l, w, z) => {
      const px = vehicle.x + fx * l + rx * w;
      const py = vehicle.y + fy * l + ry * w;
      return [px, py, getTerrainElevation(px, py) + z];
    };

    const routeNum = vehicle.routeNumber || '28E';
    const fleetNum = routeNum === '15E' ? '568' : routeNum === '24E' ? '572' : '544';
    const yellowBody = '#eab308';
    const creamUpper = '#fdfbf7';
    const woodFrame = '#5c3a21';
    const roofCol = '#cbd5e1';
    const monRoofCol = '#e2e8f0';
    const winCol = isEvening ? '#fef08a' : '#2b3f54';

    // Ground contact shadow
    this.drawPoly3D(ctx, cam, [pt(halfL + 3, -halfW - 1, 0.25), pt(halfL + 3, halfW + 1, 0.25), pt(-halfL - 3, halfW + 1, 0.25), pt(-halfL - 3, -halfW - 1, 0.25)], 'rgba(15, 23, 42, 0.36)');

    // Exposed dark cast-iron rail bogie undercarriage & steel rail wheels (narrower than body)
    const bogL = 18;
    const bogW = 8.6;
    const bg = (l, w, z) => pt(l, w, z);
    this.drawPoly3D(ctx, cam, [bg(bogL, -bogW, 0.6), bg(bogL, bogW, 0.6), bg(bogL, bogW, baseZ + 0.6), bg(bogL, -bogW, baseZ + 0.6)], '#1e293b', '#0f172a', 0.9);
    this.drawPoly3D(ctx, cam, [bg(-bogL, bogW, 0.6), bg(-bogL, -bogW, 0.6), bg(-bogL, -bogW, baseZ + 0.6), bg(-bogL, bogW, baseZ + 0.6)], '#1e293b', '#0f172a', 0.9);
    this.drawPoly3D(ctx, cam, [bg(bogL, bogW, 0.6), bg(-bogL, bogW, 0.6), bg(-bogL, bogW, baseZ + 0.6), bg(bogL, bogW, baseZ + 0.6)], '#0f172a', '#334155', 0.9);
    this.drawPoly3D(ctx, cam, [bg(-bogL, -bogW, 0.6), bg(bogL, -bogW, 0.6), bg(bogL, -bogW, baseZ + 0.6), bg(-bogL, -bogW, baseZ + 0.6)], '#0f172a', '#334155', 0.9);
    // Steel flanged rail wheels at x = +-14 (gated on side-facing dot product so they never poke past the body when viewed head-on!)
    for (const sideSign of [-1, 1]) {
      const sideMid = pt(0, sideSign * bogW, 3.2);
      const vcx = cam.camX - sideMid[0];
      const vcy = cam.camY - sideMid[1];
      const vcl = Math.hypot(vcx, vcy) || 1;
      const sideDot = (vcx * (rx * sideSign) + vcy * (ry * sideSign)) / vcl;
      if (sideDot < 0.28) continue;
      const wy = sideSign * (bogW + 0.6);
      for (const wx of [-13.5, 13.5]) {
        const wp = this.projectWorldPt(cam, ...pt(wx, wy, 3.2));
        if (wp) {
          const wr = clamp((3.1 * this.focal) / wp.cz, 1.5, 8);
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(wp.x, wp.y, wr, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = Math.max(0.8, wr * 0.25);
          ctx.stroke();
        }
      }
    }

    // Black latticed metal cowcatchers (salva-vidas) projecting front and rear
    for (const endSign of [1, -1]) {
      const xIn = endSign * halfL;
      const xOut = endSign * (halfL + 4.8);
      this.drawPoly3D(ctx, cam, [pt(xIn, -halfW + 1.2, 5.8), pt(xIn, halfW - 1.2, 5.8), pt(xOut, halfW - 1.6, 1.8), pt(xOut, -halfW + 1.6, 1.8)], 'rgba(24, 24, 27, 0.82)', '#18181b', 1.2);
      for (const slatW of [-6.5, -3.2, 0, 3.2, 6.5]) {
        this.drawLine3D(ctx, cam, pt(xIn, slatW, 5.8), pt(xOut, slatW * 0.92, 1.8), '#52525b', 1.0);
      }
    }

    const fl0 = pt(halfL, -halfW, baseZ);
    const fr0 = pt(halfL, halfW, baseZ);
    const br0 = pt(-halfL, halfW, baseZ);
    const bl0 = pt(-halfL, -halfW, baseZ);
    const fl1 = pt(halfL, -halfW, topZ);
    const fr1 = pt(halfL, halfW, topZ);
    const br1 = pt(-halfL, halfW, topZ);
    const bl1 = pt(-halfL, -halfW, topZ);

    const faces = [
      { pts: [fl0, fr0, fr1, fl1], mid: pt(halfL, 0, topZ * 0.5), isFront: true, shade: 1.0 },
      { pts: [br0, bl0, bl1, br1], mid: pt(-halfL, 0, topZ * 0.5), isBack: true, shade: 0.82 },
      { pts: [fr0, br0, br1, fr1], mid: pt(0, halfW, topZ * 0.5), isSide: true, sideSign: 1, shade: 0.94 },
      { pts: [bl0, fl0, fl1, bl1], mid: pt(0, -halfW, topZ * 0.5), isSide: true, sideSign: -1, shade: 0.86 },
      { pts: [fl1, fr1, br1, bl1], mid: pt(0, 0, topZ), isRoof: true, shade: 1.0 }
    ];
    faces.sort((a, b) => Math.hypot(b.mid[0] - cam.camX, b.mid[1] - cam.camY) - Math.hypot(a.mid[0] - cam.camX, a.mid[1] - cam.camY));

    for (const f of faces) {
      if (f.isRoof) {
        this.drawPoly3D(ctx, cam, f.pts, shadeColor(roofCol, 1, isEvening), '#64748b', 1.0);
        // Elevated clerestory monitor roof inset on sides and ends
        const mL = halfL - 5.5;
        const mW = halfW - 3.0;
        const mfl0 = pt(mL, -mW, topZ);
        const mfr0 = pt(mL, mW, topZ);
        const mbr0 = pt(-mL, mW, topZ);
        const mbl0 = pt(-mL, -mW, topZ);
        const mfl1 = pt(mL, -mW, monTopZ);
        const mfr1 = pt(mL, mW, monTopZ);
        const mbr1 = pt(-mL, mW, monTopZ);
        const mbl1 = pt(-mL, -mW, monTopZ);
        this.drawPoly3D(ctx, cam, [mfr0, mbr0, mbr1, mfr1], shadeColor('#b45309', 0.85, isEvening), '#451a03', 0.9);
        this.drawPoly3D(ctx, cam, [mbl0, mfl0, mfl1, mbl1], shadeColor('#b45309', 0.78, isEvening), '#451a03', 0.9);
        this.drawPoly3D(ctx, cam, [mfl0, mfr0, mfr1, mfl1], shadeColor('#92400e', 0.9, isEvening), '#451a03', 0.9);
        this.drawPoly3D(ctx, cam, [mbr0, mbl0, mbl1, mbr1], shadeColor('#92400e', 0.8, isEvening), '#451a03', 0.9);
        this.drawPoly3D(ctx, cam, [mfl1, mfr1, mbr1, mbl1], shadeColor(monRoofCol, 1, isEvening), '#475569', 1.0);
        continue;
      }

      const p0 = f.pts[0];
      const p1 = f.pts[1];
      const lerpF = (u, zLocal) => {
        const fracZ = (zLocal - baseZ) / (topZ - baseZ);
        const bx = p0[0] + (p1[0] - p0[0]) * u;
        const by = p0[1] + (p1[1] - p0[1]) * u;
        const zBot = p0[2] + (p1[2] - p0[2]) * u;
        const zTop = f.pts[3][2] + (f.pts[2][2] - f.pts[3][2]) * u;
        return [bx, by, zBot + (zTop - zBot) * fracZ];
      };

      // Glossy canary yellow lower skirt + black pinstripe + creamy-white upper band
      this.drawPoly3D(ctx, cam, [p0, p1, lerpF(1, beltZ), lerpF(0, beltZ)], shadeColor(yellowBody, f.shade, isEvening), '#422006', 1.1);
      this.drawPoly3D(ctx, cam, [lerpF(0, beltZ - 1.3), lerpF(1, beltZ - 1.3), lerpF(1, beltZ + 0.5), lerpF(0, beltZ + 0.5)], '#18181b');
      this.drawPoly3D(ctx, cam, [lerpF(0, beltZ + 0.5), lerpF(1, beltZ + 0.5), f.pts[2], f.pts[3]], shadeColor(creamUpper, f.shade, isEvening), '#57534e', 1.0);
      // Narrow brown wooden drip-rail roof edge
      this.drawPoly3D(ctx, cam, [lerpF(0, topZ - 1.8), lerpF(1, topZ - 1.8), f.pts[2], f.pts[3]], woodFrame);

      if (f.isSide) {
        // Folding wooden end doors at both corners
        for (const [du0, du1] of [[0.03, 0.13], [0.87, 0.97]]) {
          this.drawPoly3D(ctx, cam, [lerpF(du0, baseZ + 2), lerpF(du1, baseZ + 2), lerpF(du1, topZ - 3.5), lerpF(du0, topZ - 3.5)], '#713f12', '#292524', 0.9);
          this.drawPoly3D(ctx, cam, [lerpF(du0 + 0.015, beltZ + 3), lerpF(du1 - 0.015, beltZ + 3), lerpF(du1 - 0.015, topZ - 5.5), lerpF(du0 + 0.015, topZ - 5.5)], winCol);
        }
        // 6 narrow vertical wooden-mullioned sash windows
        for (let wIdx = 0; wIdx < 6; wIdx += 1) {
          const u0 = 0.16 + wIdx * 0.115;
          const u1 = u0 + 0.09;
          this.drawPoly3D(ctx, cam, [lerpF(u0, beltZ + 2.2), lerpF(u1, beltZ + 2.2), lerpF(u1, topZ - 4.5), lerpF(u0, topZ - 4.5)], winCol, woodFrame, 1.15);
          // Wooden sash crossbar
          this.drawLine3D(ctx, cam, lerpF(u0, 34), lerpF(u1, 34), woodFrame, 0.9);
        }
        // White painted vintage fleet number centered on lower yellow skirt (only when side face clearly faces camera)
        const svx = cam.camX - f.mid[0];
        const svy = cam.camY - f.mid[1];
        const svl = Math.hypot(svx, svy) || 1;
        const sideDot = (svx * (rx * f.sideSign) + svy * (ry * f.sideSign)) / svl;
        const fnPt = sideDot > 0.30 ? this.projectWorldPt(cam, ...lerpF(0.5, 13.5)) : null;
        if (fnPt && fnPt.cz < 360) {
          const fs = Math.max(6, Math.round(clamp((7.5 * this.focal) / fnPt.cz, 6, 12)));
          ctx.fillStyle = '#fffbeb';
          ctx.font = `700 ${fs}px Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.fillText(fleetNum, fnPt.x, fnPt.y + fs * 0.32);
          ctx.textAlign = 'left';
        }
      } else {
        // 3-pane wooden-framed vintage windshield
        for (let pIdx = 0; pIdx < 3; pIdx += 1) {
          const u0 = 0.11 + pIdx * 0.27;
          const u1 = u0 + 0.24;
          this.drawPoly3D(ctx, cam, [lerpF(u0, beltZ + 2), lerpF(u1, beltZ + 2), lerpF(u1, topZ - 6.5), lerpF(u0, topZ - 6.5)], winCol, woodFrame, 1.15);
        }
        // Red-and-white Carris heraldic crest shield below center windshield
        const sh = lerpF(0.5, 18.2);
        const shPt = this.projectWorldPt(cam, ...sh);
        if (shPt && shPt.cz < 340) {
          const sr = clamp((3.0 * this.focal) / shPt.cz, 1.8, 6);
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(shPt.x, shPt.y, sr, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(0.8, sr * 0.35);
          ctx.stroke();
        }
        if (f.isFront) {
          // Single central round brass-rimmed headlamp
          const hp = this.projectWorldPt(cam, ...lerpF(0.5, 11.2));
          if (hp) {
            const hr = clamp((4.2 * this.focal) / hp.cz, 2.2, 8.5);
            if (isEvening) {
              ctx.fillStyle = 'rgba(254, 240, 138, 0.32)';
              ctx.beginPath();
              ctx.arc(hp.x, hp.y, hr * 2.1, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(hp.x, hp.y, hr, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = Math.max(1.2, hr * 0.28);
            ctx.stroke();
          }
          // Classic black-on-white destination route box at brow
          const bp = this.projectWorldPt(cam, ...lerpF(0.5, 42.2));
          if (bp) {
            const fs = Math.max(7, Math.round(clamp((8.2 * this.focal) / bp.cz, 7, 13)));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(bp.x - fs * 1.45, bp.y - fs * 0.62, fs * 2.9, fs * 1.18);
            ctx.strokeStyle = '#18181b';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(bp.x - fs * 1.45, bp.y - fs * 0.62, fs * 2.9, fs * 1.18);
            ctx.fillStyle = '#09090b';
            ctx.font = `900 ${fs}px "Segoe UI", sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(routeNum, bp.x, bp.y + fs * 0.34);
            ctx.textAlign = 'left';
          }
        } else if (f.isBack) {
          // Single vintage red tail brake lamp
          const tp = this.projectWorldPt(cam, ...lerpF(0.5, 11.2));
          if (tp) {
            const tr = clamp((vehicle.yielding ? 4.2 : 2.8) * this.focal / tp.cz, 1.8, 7.5);
            ctx.fillStyle = vehicle.yielding ? '#ff4d4d' : '#991b1b';
            ctx.beginPath();
            ctx.arc(tp.x, tp.y, tr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // Dual authentic Remodelado roof pickups: forward single-arm pantograph + rear diagonal trolley pole
    // Forward single-arm Z-pantograph
    this.drawLine3D(ctx, cam, pt(8, 0, monTopZ), pt(16, 0, 62), '#334155', 2.0);
    this.drawLine3D(ctx, cam, pt(16, 0, 62), pt(8, 0, 72), '#334155', 1.8);
    this.drawLine3D(ctx, cam, pt(8, -9, 72), pt(8, 9, 72), '#0f172a', 2.4);
    // Rear diagonal trolley pole reaching backward toward overhead wire
    this.drawLine3D(ctx, cam, pt(-6, 0, monTopZ), pt(-29, 0, 66), '#475569', 1.7);
    this.drawLine3D(ctx, cam, pt(-29, -2.5, 66), pt(-29, 2.5, 66), '#b45309', 2.0);
  }

  drawModernBus3D(ctx, cam, vehicle, isEvening) {
    // Authentic Modern Carris Low-Floor City Bus (MAN Lion's City / Mercedes Citaro / CaetanoBus):
    // Longer/wider sleek low-floor silhouette, dark charcoal-slate lower skirt & wheel arches with visible
    // black rubber tires & metallic alloy wheel hubs, vibrant Carris yellow lower body with orange/amber/teal
    // dot-matrix fade band & white/blue interlocking carris ring logo, continuous edge-to-edge flush dark
    // tinted panoramic windows, white aerodynamic rooftop AC/CNG hump pod (NO pantograph/pole),
    // full-width windshield, amber LED destination board, twin white-LED headlights & protruding wing mirrors.
    const halfL = 40;
    const halfW = 10.5;
    const baseZ = 2.6;
    const skirtZ = 8.4;
    const beltZ = 18.6;
    const winTopZ = 39.6;
    const topZ = 44.5;
    const fx = Math.cos(vehicle.heading || 0);
    const fy = Math.sin(vehicle.heading || 0);
    const rx = -fy;
    const ry = fx;

    const pt = (l, w, z) => {
      const px = vehicle.x + fx * l + rx * w;
      const py = vehicle.y + fy * l + ry * w;
      return [px, py, getTerrainElevation(px, py) + z];
    };

    const routeNum = vehicle.routeNumber || '737';
    const busYellow = '#facc15';
    const charcoalSkirt = '#374151';
    const roofWhite = '#f1f5f9';
    const glassCol = isEvening ? '#334155' : '#0f172a';
    const glassRefl = isEvening ? 'rgba(253, 224, 71, 0.25)' : 'rgba(148, 163, 184, 0.26)';

    // Ground contact shadow
    this.drawPoly3D(ctx, cam, [pt(halfL + 1.5, -halfW - 1.5, 0.25), pt(halfL + 1.5, halfW + 1.5, 0.25), pt(-halfL - 1.5, halfW + 1.5, 0.25), pt(-halfL - 1.5, -halfW - 1.5, 0.25)], 'rgba(15, 23, 42, 0.42)');

    // Solid dark underbody plinth right down near asphalt
    this.drawPoly3D(ctx, cam, [pt(halfL - 1, -halfW + 0.8, 0.8), pt(halfL - 1, halfW - 0.8, 0.8), pt(halfL - 1, halfW - 0.8, baseZ), pt(halfL - 1, -halfW + 0.8, baseZ)], '#1f2937');
    this.drawPoly3D(ctx, cam, [pt(-halfL + 1, halfW - 0.8, 0.8), pt(-halfL + 1, -halfW + 0.8, 0.8), pt(-halfL + 1, -halfW + 0.8, baseZ), pt(-halfL + 1, halfW - 0.8, baseZ)], '#1f2937');

    const fl0 = pt(halfL, -halfW, baseZ);
    const fr0 = pt(halfL, halfW, baseZ);
    const br0 = pt(-halfL, halfW, baseZ);
    const bl0 = pt(-halfL, -halfW, baseZ);
    const fl1 = pt(halfL, -halfW, topZ);
    const fr1 = pt(halfL, halfW, topZ);
    const br1 = pt(-halfL, halfW, topZ);
    const bl1 = pt(-halfL, -halfW, topZ);

    const faces = [
      { pts: [fl0, fr0, fr1, fl1], mid: pt(halfL, 0, topZ * 0.5), isFront: true, shade: 1.0 },
      { pts: [br0, bl0, bl1, br1], mid: pt(-halfL, 0, topZ * 0.5), isBack: true, shade: 0.84 },
      { pts: [fr0, br0, br1, fr1], mid: pt(0, halfW, topZ * 0.5), isSide: true, isCurb: true, sideSign: 1, shade: 0.96 },
      { pts: [bl0, fl0, fl1, bl1], mid: pt(0, -halfW, topZ * 0.5), isSide: true, isCurb: false, sideSign: -1, shade: 0.88 },
      { pts: [fl1, fr1, br1, bl1], mid: pt(0, 0, topZ), isRoof: true, shade: 1.0 }
    ];
    faces.sort((a, b) => Math.hypot(b.mid[0] - cam.camX, b.mid[1] - cam.camY) - Math.hypot(a.mid[0] - cam.camX, a.mid[1] - cam.camY));

    for (const f of faces) {
      if (f.isRoof) {
        this.drawPoly3D(ctx, cam, f.pts, shadeColor('#e2e8f0', 1, isEvening), '#64748b', 1.0);
        // Aerodynamic white rooftop AC / CNG hump pod (characteristic modern Carris bus silhouette!)
        const pL0 = -22;
        const pL1 = 20;
        const pW = halfW - 3.2;
        const podZ = 50.2;
        this.drawPoly3D(ctx, cam, [pt(pL1, -pW, topZ), pt(pL1, pW, topZ), pt(pL1 - 4, pW - 0.8, podZ), pt(pL1 - 4, -pW + 0.8, podZ)], '#cbd5e1', '#64748b', 0.9);
        this.drawPoly3D(ctx, cam, [pt(pL0, pW, topZ), pt(pL0, -pW, topZ), pt(pL0 + 4, -pW + 0.8, podZ), pt(pL0 + 4, pW - 0.8, podZ)], '#94a3b8', '#475569', 0.9);
        this.drawPoly3D(ctx, cam, [pt(pL1, pW, topZ), pt(pL0, pW, topZ), pt(pL0 + 4, pW - 0.8, podZ), pt(pL1 - 4, pW - 0.8, podZ)], '#e2e8f0', '#64748b', 0.9);
        this.drawPoly3D(ctx, cam, [pt(pL0, -pW, topZ), pt(pL1, -pW, topZ), pt(pL1 - 4, -pW + 0.8, podZ), pt(pL0 + 4, -pW + 0.8, podZ)], '#cbd5e1', '#64748b', 0.9);
        this.drawPoly3D(ctx, cam, [pt(pL1 - 4, -pW + 0.8, podZ), pt(pL1 - 4, pW - 0.8, podZ), pt(pL0 + 4, pW - 0.8, podZ), pt(pL0 + 4, -pW + 0.8, podZ)], shadeColor(roofWhite, 1, isEvening), '#94a3b8', 0.9);
        // Dark HVAC vent louver grille on top of AC pod
        this.drawPoly3D(ctx, cam, [pt(4, -5.5, podZ + 0.15), pt(4, 5.5, podZ + 0.15), pt(-10, 5.5, podZ + 0.15), pt(-10, -5.5, podZ + 0.15)], '#334155');
        continue;
      }

      const p0 = f.pts[0];
      const p1 = f.pts[1];
      const lerpF = (u, zLocal) => {
        const fracZ = (zLocal - baseZ) / (topZ - baseZ);
        const bx = p0[0] + (p1[0] - p0[0]) * u;
        const by = p0[1] + (p1[1] - p0[1]) * u;
        const zBot = p0[2] + (p1[2] - p0[2]) * u;
        const zTop = f.pts[3][2] + (f.pts[2][2] - f.pts[3][2]) * u;
        return [bx, by, zBot + (zTop - zBot) * fracZ];
      };

      // 1. Dark charcoal-slate lower skirt & molded bumper
      this.drawPoly3D(ctx, cam, [p0, p1, lerpF(1, skirtZ), lerpF(0, skirtZ)], shadeColor(charcoalSkirt, f.shade, isEvening), '#1f2937', 1.0);
      // 2. Vibrant Carris yellow lower body panel
      this.drawPoly3D(ctx, cam, [lerpF(0, skirtZ), lerpF(1, skirtZ), lerpF(1, beltZ), lerpF(0, beltZ)], shadeColor(busYellow, f.shade, isEvening), '#854d0e', 1.0);
      // 3. Continuous flush dark tinted panoramic glass band (NO white upper band!)
      this.drawPoly3D(ctx, cam, [lerpF(0, beltZ), lerpF(1, beltZ), lerpF(1, winTopZ), lerpF(0, winTopZ)], glassCol, '#09090b', 1.0);
      // 4. Sleek yellow top roof brow
      this.drawPoly3D(ctx, cam, [lerpF(0, winTopZ), lerpF(1, winTopZ), f.pts[2], f.pts[3]], shadeColor(busYellow, f.shade, isEvening), '#854d0e', 1.0);

      if (f.isSide) {
        const svx = cam.camX - f.mid[0];
        const svy = cam.camY - f.mid[1];
        const svl = Math.hypot(svx, svy) || 1;
        const sideDot = (svx * (rx * f.sideSign) + svy * (ry * f.sideSign)) / svl;
        // Modern Carris orange / amber / teal diagonal fade accent stripe along yellow side panel
        this.drawPoly3D(ctx, cam, [lerpF(0.06, skirtZ + 0.8), lerpF(0.32, skirtZ + 0.8), lerpF(0.28, skirtZ + 3.4), lerpF(0.06, skirtZ + 3.4)], '#f97316');
        this.drawPoly3D(ctx, cam, [lerpF(0.32, skirtZ + 0.8), lerpF(0.54, skirtZ + 0.8), lerpF(0.50, skirtZ + 3.4), lerpF(0.28, skirtZ + 3.4)], '#0d9488');
        // White & blue interlocking Carris ring logo emblem on yellow body (only when facing camera)
        const logoPt = sideDot > 0.30 ? this.projectWorldPt(cam, ...lerpF(0.62, (skirtZ + beltZ) * 0.52)) : null;
        if (logoPt && logoPt.cz < 400) {
          const lr = clamp((3.0 * this.focal) / logoPt.cz, 1.8, 5.5);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.0, lr * 0.36);
          ctx.beginPath();
          ctx.arc(logoPt.x - lr * 0.45, logoPt.y, lr * 0.65, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#1d4ed8';
          ctx.beginPath();
          ctx.arc(logoPt.x + lr * 0.45, logoPt.y, lr * 0.65, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Subtle sky reflection bands & thin black vertical panoramic window mullions
        for (const mu of [0.22, 0.42, 0.62, 0.82]) {
          this.drawLine3D(ctx, cam, lerpF(mu, beltZ), lerpF(mu, winTopZ), '#020617', 1.4);
        }
        this.drawPoly3D(ctx, cam, [lerpF(0.24, beltZ + 3), lerpF(0.36, beltZ + 3), lerpF(0.39, winTopZ - 2), lerpF(0.27, winTopZ - 2)], glassRefl);
        this.drawPoly3D(ctx, cam, [lerpF(0.65, beltZ + 3), lerpF(0.76, beltZ + 3), lerpF(0.79, winTopZ - 2), lerpF(0.68, winTopZ - 2)], glassRefl);

        // Full-height double-leaf pneumatic boarding doors on the curb side
        if (f.isCurb) {
          for (const [du0, du1] of [[0.06, 0.16], [0.46, 0.56]]) {
            this.drawPoly3D(ctx, cam, [lerpF(du0, baseZ + 1.5), lerpF(du1, baseZ + 1.5), lerpF(du1, winTopZ - 1), lerpF(du0, winTopZ - 1)], '#1e293b', '#09090b', 1.1);
            this.drawLine3D(ctx, cam, lerpF((du0 + du1) * 0.5, baseZ + 1.5), lerpF((du0 + du1) * 0.5, winTopZ - 1), '#94a3b8', 0.9);
          }
        }

        // Visible dark wheel-arch cutouts with black rubber tires & metallic silver alloy wheel hubs
        // (foreshortened horizontally as ellipses and hidden when grazing head-on so they never stick out!)
        if (sideDot > 0.25) {
          const foreshorten = clamp(sideDot * 1.15, 0.28, 1.0);
          for (const axU of [0.20, 0.78]) {
            const whWorld = lerpF(axU, 5.2);
            const wp = this.projectWorldPt(cam, ...whWorld);
            if (wp) {
              const wr = clamp((5.2 * this.focal) / wp.cz, 2.5, 13);
              const rxW = wr * foreshorten;
              ctx.fillStyle = '#09090b';
              ctx.beginPath();
              ctx.ellipse(wp.x, wp.y, rxW * 1.14, wr * 1.14, 0, Math.PI, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#111827';
              ctx.beginPath();
              ctx.ellipse(wp.x, wp.y, rxW, wr, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#cbd5e1';
              ctx.beginPath();
              ctx.ellipse(wp.x, wp.y, rxW * 0.52, wr * 0.52, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#334155';
              ctx.beginPath();
              ctx.ellipse(wp.x, wp.y, rxW * 0.2, wr * 0.2, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      } else if (f.isFront) {
        // Diagonal panoramic windshield glare glint
        this.drawPoly3D(ctx, cam, [lerpF(0.18, beltZ + 3), lerpF(0.36, beltZ + 3), lerpF(0.45, winTopZ - 3), lerpF(0.27, winTopZ - 3)], glassRefl);
        // Dark horizontal front bumper grille
        this.drawPoly3D(ctx, cam, [lerpF(0.22, skirtZ + 1.2), lerpF(0.78, skirtZ + 1.2), lerpF(0.78, skirtZ + 5.8), lerpF(0.22, skirtZ + 5.8)], '#111827', '#374151', 0.9);
        // Twin sleek rectangular white-LED headlights + amber corner turn signals
        for (const [hu0, hu1, turnU0, turnU1] of [[0.08, 0.22, 0.02, 0.08], [0.78, 0.92, 0.92, 0.98]]) {
          this.drawPoly3D(ctx, cam, [lerpF(hu0, skirtZ + 2.2), lerpF(hu1, skirtZ + 2.2), lerpF(hu1, skirtZ + 5.6), lerpF(hu0, skirtZ + 5.6)], isEvening ? '#ffffff' : '#f8fafc', '#475569', 0.8);
          this.drawPoly3D(ctx, cam, [lerpF(turnU0, skirtZ + 2.5), lerpF(turnU1, skirtZ + 2.5), lerpF(turnU1, skirtZ + 5.4), lerpF(turnU0, skirtZ + 5.4)], '#f97316');
        }
        // Wide glowing amber LED dot-matrix destination display across top brow
        this.drawPoly3D(ctx, cam, [lerpF(0.08, winTopZ - 5.2), lerpF(0.92, winTopZ - 5.2), lerpF(0.92, winTopZ - 0.6), lerpF(0.08, winTopZ - 0.6)], '#09090b');
        const bp = this.projectWorldPt(cam, ...lerpF(0.5, winTopZ - 2.9));
        if (bp) {
          const fs = Math.max(7, Math.round(clamp((8.8 * this.focal) / bp.cz, 7, 14)));
          ctx.fillStyle = '#f59e0b';
          ctx.font = `900 ${fs}px "Consolas", "Segoe UI", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(routeNum, bp.x, bp.y + fs * 0.34);
          ctx.textAlign = 'left';
        }
        // Protruding black side wing mirrors extending outward from both front corners
        for (const sideS of [-1, 1]) {
          this.drawLine3D(ctx, cam, pt(halfL - 1, sideS * halfW, 34), pt(halfL + 3.0, sideS * (halfW + 3.6), 34), '#111827', 2.8);
          this.drawPoly3D(ctx, cam, [pt(halfL + 3.0, sideS * (halfW + 2.4), 26.5), pt(halfL + 3.0, sideS * (halfW + 4.4), 26.5), pt(halfL + 3.0, sideS * (halfW + 4.4), 34.5), pt(halfL + 3.0, sideS * (halfW + 2.4), 34.5)], '#09090b', '#334155', 0.9);
        }
      } else if (f.isBack) {
        // Rear engine vent louver panel
        this.drawPoly3D(ctx, cam, [lerpF(0.20, skirtZ + 1.5), lerpF(0.80, skirtZ + 1.5), lerpF(0.80, beltZ - 1.5), lerpF(0.20, beltZ - 1.5)], '#1f2937', '#111827', 0.9);
        // Twin vertical red LED taillight strips (brighter when yielding/braking!)
        const tailCol = vehicle.yielding ? '#ff4d4d' : '#dc2626';
        for (const [tu0, tu1] of [[0.04, 0.11], [0.89, 0.96]]) {
          this.drawPoly3D(ctx, cam, [lerpF(tu0, skirtZ + 1.2), lerpF(tu1, skirtZ + 1.2), lerpF(tu1, beltZ + 4.5), lerpF(tu0, beltZ + 4.5)], tailCol);
        }
        // Small glowing amber rear LED route board
        const rb = this.projectWorldPt(cam, ...lerpF(0.5, winTopZ - 3.2));
        if (rb && rb.cz < 400) {
          const fs = Math.max(6, Math.round(clamp((7.0 * this.focal) / rb.cz, 6, 11)));
          ctx.fillStyle = '#09090b';
          ctx.fillRect(rb.x - fs * 1.3, rb.y - fs * 0.55, fs * 2.6, fs * 1.1);
          ctx.fillStyle = '#f59e0b';
          ctx.font = `800 ${fs}px "Consolas", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(routeNum, rb.x, rb.y + fs * 0.34);
          ctx.textAlign = 'left';
        }
      }
    }
  }

  drawFunicularCar3D(ctx, cam, fun, carIndex, pose, isEvening) {
    // Iconic Lisbon Historic Cable Funicular (Elevador da Bica / Elevador da Gloria):
    // Features authentic stepped wedge iron undercarriage so the yellow wooden passenger cabin stays LEVEL on the steep 14% hill!
    const cx = pose.x;
    const cy = pose.y;
    const halfL = 22; // Compact north-south funicular cabin length along the hillside street
    const halfW = 10.5;
    const zNorth = getTerrainElevation(cx, cy - halfL); // Uphill end
    const zSouth = getTerrainElevation(cx, cy + halfL); // Downhill end
    const cabinFloorZ = Math.max(zNorth, zSouth) + 3.5;
    const cabinMidZ = cabinFloorZ + 19;
    const cabinTopZ = cabinFloorZ + 38;
    const roofPeakZ = cabinTopZ + 5.5;

    // 1. Sloped Dark-Iron Wedged Stepped Chassis Truss hugging the steep Bairro Alto hill flush to the rails!
    const chassisCol = '#1e293b';
    const chassisTrim = '#475569';
    // Contact shadow along the hillside track
    this.drawPoly3D(
      ctx,
      cam,
      [[cx - halfW, cy - halfL, zNorth + 0.3], [cx + halfW, cy - halfL, zNorth + 0.3], [cx + halfW, cy + halfL, zSouth + 0.3], [cx - halfW, cy + halfL, zSouth + 0.3]],
      'rgba(15, 23, 42, 0.42)'
    );
    // Uphill north & downhill south solid undercarriage skirts flush to the rails
    this.drawPoly3D(
      ctx,
      cam,
      [[cx - halfW + 0.8, cy - halfL, zNorth + 0.4], [cx + halfW - 0.8, cy - halfL, zNorth + 0.4], [cx + halfW - 0.8, cy - halfL, cabinFloorZ], [cx - halfW + 0.8, cy - halfL, cabinFloorZ]],
      chassisCol,
      chassisTrim,
      1.1
    );
    // West & East triangular wedged chassis underframes flush to the rails (taller at downhill south end, snug at uphill north end!)
    for (const sx of [cx - halfW + 0.8, cx + halfW - 0.8]) {
      this.drawPoly3D(
        ctx,
        cam,
        [[sx, cy - halfL, zNorth + 0.4], [sx, cy + halfL, zSouth + 0.4], [sx, cy + halfL, cabinFloorZ], [sx, cy - halfL, cabinFloorZ]],
        chassisCol,
        chassisTrim,
        1.2
      );
      // Cross-bracing iron struts & wheel axles inside the tilted wedge chassis
      this.drawLine3D(ctx, cam, [sx, cy - halfL + 4, zNorth + 0.8], [sx, cy + halfL - 4, cabinFloorZ], '#64748b', 1.4);
      this.drawLine3D(ctx, cam, [sx, cy + halfL - 4, zSouth + 0.8], [sx, cy - halfL + 4, cabinFloorZ], '#64748b', 1.4);
    }
    // Downhill south undercarriage apron & steel steps flush to the rails
    this.drawPoly3D(
      ctx,
      cam,
      [[cx - halfW + 0.8, cy + halfL, zSouth + 0.4], [cx + halfW - 0.8, cy + halfL, zSouth + 0.4], [cx + halfW - 0.8, cy + halfL, cabinFloorZ], [cx - halfW + 0.8, cy + halfL, cabinFloorZ]],
      chassisCol,
      chassisTrim,
      1.2
    );

    // 2. Level Bright-Yellow & Cream Historic Carris Wooden Cabin (stays horizontal while climbing!)
    const bodyCol = fun.bodyColor || '#eab308';
    const upperCol = fun.upperColor || '#fffbeb';
    const accentCol = fun.accentColor || '#92400e';
    const winCol = isEvening ? '#fef08a' : '#1e3a5f';

    const faces = [
      { a: [cx - halfW, cy + halfL], b: [cx + halfW, cy + halfL], isEnd: true, shade: 1.0, mid: [cx, cy + halfL] },
      { a: [cx + halfW, cy - halfL], b: [cx - halfW, cy - halfL], isEnd: true, shade: 0.84, mid: [cx, cy - halfL] },
      { a: [cx - halfW, cy - halfL], b: [cx - halfW, cy + halfL], isEnd: false, shade: 0.92, mid: [cx - halfW, cy] },
      { a: [cx + halfW, cy + halfL], b: [cx + halfW, cy - halfL], isEnd: false, shade: 0.8, mid: [cx + halfW, cy] }
    ];
    faces.sort((u, v) => Math.hypot(v.mid[0] - cam.camX, v.mid[1] - cam.camY) - Math.hypot(u.mid[0] - cam.camX, u.mid[1] - cam.camY));

    for (const f of faces) {
      const [ax, ay] = f.a;
      const [bx, by] = f.b;
      const lw = (u, z) => [ax + (bx - ax) * u, ay + (by - ay) * u, z];
      const lowerPoly = this.drawPoly3D(
        ctx,
        cam,
        [lw(0, cabinFloorZ), lw(1, cabinFloorZ), lw(1, cabinMidZ), lw(0, cabinMidZ)],
        shadeColor(bodyCol, f.shade, isEvening),
        '#334155',
        1.1
      );
      const upperPoly = this.drawPoly3D(
        ctx,
        cam,
        [lw(0, cabinMidZ), lw(1, cabinMidZ), lw(1, cabinTopZ), lw(0, cabinTopZ)],
        shadeColor(upperCol, f.shade, isEvening),
        '#334155',
        1.1
      );
      if (lowerPoly) this.lastHitTargets.push({ kind: 'funicular', id: fun.id, funicular: fun, poly: lowerPoly });
      if (upperPoly) this.lastHitTargets.push({ kind: 'funicular', id: fun.id, funicular: fun, poly: upperPoly });
      // Signature Carris accent stripe below windows
      this.drawPoly3D(ctx, cam, [lw(0, cabinMidZ - 3.5), lw(1, cabinMidZ - 3.5), lw(1, cabinMidZ), lw(0, cabinMidZ)], shadeColor(accentCol, f.shade, isEvening));

      if (!f.isEnd) {
        // 4 arched wooden-framed side cabin windows
        for (let wi = 0; wi < 4; wi += 1) {
          const u0 = 0.08 + wi * 0.22;
          const u1 = u0 + 0.16;
          this.drawPoly3D(ctx, cam, [lw(u0, cabinMidZ + 2), lw(u1, cabinMidZ + 2), lw(u1, cabinTopZ - 3), lw(u0, cabinTopZ - 3)], winCol, '#78350f', 1.0);
        }
      } else {
        // Front / Rear driver vestibule glazing + gleaming brass headlamp!
        this.drawPoly3D(ctx, cam, [lw(0.14, cabinMidZ + 2), lw(0.86, cabinMidZ + 2), lw(0.86, cabinTopZ - 3), lw(0.14, cabinTopZ - 3)], winCol, '#78350f', 1.1);
        const lampPt = this.projectWorldPt(cam, ...lw(0.5, cabinFloorZ + 11));
        if (lampPt) {
          const lr = clamp((4.2 * this.focal) / lampPt.cz, 2, 8);
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(lampPt.x, lampPt.y, lr, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
    }

    // Curved Clerestory Wooden Roof + Overhead Electric Trolley Pole reaching exact hillside power wire!
    this.drawPoly3D(
      ctx,
      cam,
      [[cx - halfW - 1, cy - halfL - 1, cabinTopZ], [cx + halfW + 1, cy - halfL - 1, cabinTopZ], [cx + halfW + 1, cy + halfL + 1, cabinTopZ], [cx - halfW - 1, cy + halfL + 1, cabinTopZ]],
      shadeColor('#d6d3d1', 1.0, isEvening),
      '#57534e',
      1.1
    );
    this.drawPoly3D(
      ctx,
      cam,
      [[cx - halfW * 0.65, cy - halfL * 0.78, roofPeakZ], [cx + halfW * 0.65, cy - halfL * 0.78, roofPeakZ], [cx + halfW * 0.65, cy + halfL * 0.78, roofPeakZ], [cx - halfW * 0.65, cy + halfL * 0.78, roofPeakZ]],
      shadeColor('#a8a29e', 1.0, isEvening),
      '#44403c',
      1.0
    );
    const wireZ = Math.max(roofPeakZ + 14, getTerrainElevation(fun.trackX, cy) + 84);
    this.drawLine3D(ctx, cam, [cx, cy, roofPeakZ], [cx, cy, wireZ], '#334155', 2.0);
    this.drawLine3D(ctx, cam, [cx - 6, cy, wireZ], [cx + 6, cy, wireZ], '#1e293b', 2.2);

    // Unclipped Carris Emerald-and-Gold Destination Crest Board drawn cleanly atop the visible vestibule roof edge
    const crestY = cam.camY >= cy ? cy + halfL : cy - halfL;
    const badgePt = this.projectWorldPt(cam, cx, crestY, cabinTopZ + 5.5);
    if (badgePt && badgePt.cz < 390) {
      const fs = Math.max(7, Math.round(clamp((8.8 * this.focal) / badgePt.cz, 7, 13)));
      const label = fun.id === 'funicular-bica' ? 'BICA' : 'GLORIA';
      ctx.save();
      ctx.font = `800 ${fs}px Georgia, serif`;
      const tw = ctx.measureText(label).width + 10;
      const th = fs * 1.3;
      drawRoundedRect(ctx, badgePt.x - tw * 0.5, badgePt.y - th * 0.5, tw, th, 2.5);
      ctx.fillStyle = '#14532d';
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(label, badgePt.x, badgePt.y + fs * 0.34);
      ctx.restore();
    }
  }

  drawFunicularStation3D(ctx, cam, fun, station, fromEnd, highlighted, isEvening) {
    const px = station.platformX;
    const py = station.platformY;
    const gz = getTerrainElevation(px, py);
    this.drawLine3D(ctx, cam, [px, py, gz], [px, py, gz + 54], '#1e293b', 2.8);
    const sign = this.projectWorldPt(cam, px, py, gz + 55);
    if (!sign) return;
    const s = clamp(this.focal / sign.cz, 0.4, 1.45);
    const bw = 46 * s;
    const bh = 20 * s;
    drawRoundedRect(ctx, sign.x - bw * 0.5, sign.y - bh * 0.5, bw, bh, 4);
    ctx.fillStyle = highlighted ? '#b45309' : '#14532d';
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = highlighted ? 2.2 : 1.4;
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = `800 ${Math.max(7, Math.round(8.2 * s))}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(fun.id === 'funicular-bica' ? 'BICA' : 'GLORIA', sign.x, sign.y - 1 * s);
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.max(6, Math.round(6.6 * s))}px "Segoe UI", sans-serif`;
    ctx.fillText(fromEnd === 'lower' ? 'UP HILL' : 'DOWN HILL', sign.x, sign.y + 7.2 * s);
    ctx.textAlign = 'left';
    const hitPoly = [
      { x: sign.x - bw * 0.6, y: sign.y - bh * 0.6 },
      { x: sign.x + bw * 0.6, y: sign.y - bh * 0.6 },
      { x: sign.x + bw * 0.6, y: sign.y + bh * 1.4 },
      { x: sign.x - bw * 0.6, y: sign.y + bh * 1.4 }
    ];
    this.lastHitTargets.push({ kind: 'funicular-station', id: fun.id, fromEnd, funicular: fun, station, poly: hitPoly });
  }

  drawCableCarStation3D(ctx, cam, cc, station, fromEnd, highlighted, isEvening) {
    const px = station.platformX;
    const py = station.platformY;
    const gz = getTerrainElevation(px, py);
    const isZoo = cc.cabinStyle === 'zoo-basket';
    const deckColor = isEvening ? '#334155' : '#64748b';
    const canopyColor = isZoo ? (isEvening ? '#166534' : '#15803d') : (isEvening ? '#0369a1' : '#0284c7');
    const trimColor = highlighted ? '#fde047' : '#f8fafc';

    // Raised boarding pavilion deck & slender corner steel columns
    this.drawPoly3D(ctx, cam, [[px - 22, py - 16, gz + 0.6], [px + 22, py - 16, gz + 0.6], [px + 22, py + 16, gz + 0.6], [px - 22, py + 16, gz + 0.6]], deckColor, trimColor, 1.2);
    for (const [ox, oy] of [[-18, -12], [18, -12], [-18, 12], [18, 12]]) {
      this.drawLine3D(ctx, cam, [px + ox, py + oy, gz], [px + ox, py + oy, gz + 38], isEvening ? '#cbd5e1' : '#e2e8f0', 2.4);
    }
    this.drawPoly3D(ctx, cam, [[px - 24, py - 18, gz + 38], [px + 24, py - 18, gz + 38], [px + 24, py + 18, gz + 38], [px - 24, py + 18, gz + 38]], canopyColor, trimColor, 1.6);

    // Tall illuminated boarding totem sign
    this.drawLine3D(ctx, cam, [px, py, gz + 38], [px, py, gz + 66], '#0f172a', 3.0);
    const sign = this.projectWorldPt(cam, px, py, gz + 68);
    if (!sign) return;
    const s = clamp(this.focal / sign.cz, 0.42, 1.5);
    const bw = 96 * s;
    const bh = 28 * s;
    drawRoundedRect(ctx, sign.x - bw * 0.5, sign.y - bh * 0.5, bw, bh, 5);
    ctx.fillStyle = highlighted ? '#b45309' : (isZoo ? '#14532d' : '#0c4a6e');
    ctx.fill();
    ctx.strokeStyle = highlighted ? '#fef08a' : '#38bdf8';
    ctx.lineWidth = highlighted ? 2.4 : 1.5;
    ctx.stroke();

    const dirLabel = cc.axis === 'ew'
      ? (fromEnd === 'start' ? 'BOARD EAST' : 'BOARD WEST')
      : (fromEnd === 'start' ? 'BOARD NORTH' : 'BOARD SOUTH');
    ctx.fillStyle = '#fef08a';
    ctx.font = `800 ${Math.max(7, Math.round(8.2 * s))}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(isZoo ? 'TELEFERICO DO ZOO' : 'TELECABINE LISBOA', sign.x, sign.y - 2 * s);
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.max(6, Math.round(6.8 * s))}px "Segoe UI", sans-serif`;
    ctx.fillText(`${dirLabel}  •  ${cc.fareEur.toFixed(2)} EUR`, sign.x, sign.y + 8.4 * s);
    ctx.textAlign = 'left';

    const hitPoly = [
      { x: sign.x - bw * 0.65, y: sign.y - bh * 0.65 },
      { x: sign.x + bw * 0.65, y: sign.y - bh * 0.65 },
      { x: sign.x + bw * 0.65, y: sign.y + bh * 2.2 },
      { x: sign.x - bw * 0.65, y: sign.y + bh * 2.2 }
    ];
    this.lastHitTargets.push({ kind: 'cablecar-station', id: cc.id, fromEnd, cableCar: cc, station, poly: hitPoly });
  }

  drawCableCarLine3D(ctx, cam, cc, state, isEvening, animTime) {
    const isEW = cc.axis === 'ew';
    const isZoo = cc.cabinStyle === 'zoo-basket';
    const s0 = cc.startStation;
    const s1 = cc.endStation;
    const anchorZ = isEW
      ? null
      : Math.max(getTerrainElevation(s0.x, s0.y), getTerrainElevation(s1.x, s1.y));
    const pylonZAt = (px, py) => (isEW ? getTerrainElevation(px, py) + cc.cableHeightZ : anchorZ + cc.cableHeightZ);

    // Terrain-grounded steel pylons & crossarms
    for (const p of cc.pylons || []) {
      const pgz = getTerrainElevation(p.x, p.y);
      const topZ = pylonZAt(p.x, p.y);
      this.drawLine3D(ctx, cam, [p.x, p.y, pgz], [p.x, p.y, topZ + 10], isZoo ? '#475569' : '#f8fafc', isZoo ? 3.8 : 4.4);
      const off = (cc.laneOffset || 6) + 6;
      if (isEW) {
        this.drawLine3D(ctx, cam, [p.x, p.y - off, topZ + 5], [p.x, p.y + off, topZ + 5], '#1e293b', 3.0);
      } else {
        this.drawLine3D(ctx, cam, [p.x - off, p.y, topZ + 5], [p.x + off, p.y, topZ + 5], '#e2e8f0', 3.2);
      }
    }

    // Twin overhead steel haul cables following gentle catenary sag
    const segs = 10;
    const latOff = cc.laneOffset || 6;
    for (const sign of [-1, 1]) {
      for (let i = 0; i < segs; i += 1) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const x0 = s0.x + (s1.x - s0.x) * t0 + (isEW ? 0 : latOff * sign);
        const y0 = s0.y + (s1.y - s0.y) * t0 + (isEW ? latOff * sign : 0);
        const x1 = s0.x + (s1.x - s0.x) * t1 + (isEW ? 0 : latOff * sign);
        const y1 = s0.y + (s1.y - s0.y) * t1 + (isEW ? latOff * sign : 0);
        const z0 = (isEW ? getTerrainElevation(x0, y0) : anchorZ) + cc.cableHeightZ - Math.sin(t0 * Math.PI) * 6;
        const z1 = (isEW ? getTerrainElevation(x1, y1) : anchorZ) + cc.cableHeightZ - Math.sin(t1 * Math.PI) * 6;
        this.drawLine3D(ctx, cam, [x0, y0, z0], [x1, y1, z1], '#334155', 1.7);
      }
    }

    // Live gliding gondolas synced to state.cableCars
    const count = Math.max(1, cc.cabinCount || 4);
    const ridingThis = state.ridingCableCarId === cc.id;
    for (let i = 0; i < count; i += 1) {
      const pose = computeCableCarCabinPose(cc, i, { isPlayerRide: false });
      if (ridingThis && Math.hypot(pose.x - cam.camX, pose.y - cam.camY) < 28) continue;
      const sway = Math.sin(animTime * 1.4 + i * 1.9) * 1.2;
      const gx = pose.x + (isEW ? 0 : sway * 0.4);
      const gy = pose.y + (isEW ? sway * 0.4 : 0);

      // Steel hanger arm from cable down to cabin roof
      this.drawLine3D(ctx, cam, [pose.x, pose.y, pose.cableZ], [gx, gy, pose.cableZ - 14], '#1e293b', 1.9);

      const cabP = this.projectWorldPt(cam, gx, gy, pose.cableZ - 22);
      if (!cabP || cabP.cz > 1250) continue;
      const sc = clamp(this.focal / cabP.cz, 0.35, 1.85);
      const bw = (isZoo ? 20 : 24) * sc;
      const bh = (isZoo ? 16 : 21) * sc;
      ctx.save();
      if (isZoo) {
        const col = (cc.cabinColors && cc.cabinColors[i % cc.cabinColors.length]) || '#dc2626';
        drawRoundedRect(ctx, cabP.x - bw * 0.5, cabP.y - bh * 0.5, bw, bh, 4 * sc);
        ctx.fillStyle = shadeColor(col, 1, isEvening);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 1.4 * sc);
        ctx.stroke();
        // Open-air upper viewing gap & safety rail
        ctx.fillStyle = isEvening ? '#1e293b' : '#bae6fd';
        ctx.fillRect(cabP.x - bw * 0.36, cabP.y - bh * 0.28, bw * 0.72, bh * 0.36);
      } else {
        // Sleek silver-white Telecabine Lisboa glass gondola (DSCF0889.JPG)
        drawRoundedRect(ctx, cabP.x - bw * 0.5, cabP.y - bh * 0.5, bw, bh, 5 * sc);
        ctx.fillStyle = isEvening ? '#cbd5e1' : '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = Math.max(1.1, 1.5 * sc);
        ctx.stroke();
        // Wide dark-tinted panoramic glass cabin band
        drawRoundedRect(ctx, cabP.x - bw * 0.44, cabP.y - bh * 0.24, bw * 0.88, bh * 0.48, 2 * sc);
        ctx.fillStyle = isEvening ? '#fde047' : '#1e293b';
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = Math.max(0.8, 1.0 * sc);
        ctx.stroke();
        // Crisp horizontal silver roof trim line
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(cabP.x - bw * 0.4, cabP.y + bh * 0.28, bw * 0.8, Math.max(1.4, 2.2 * sc));
      }
      ctx.restore();

      const nearestEnd = pose.t < 0.5 ? 'start' : 'end';
      const nearestStation = nearestEnd === 'start' ? s0 : s1;
      this.lastHitTargets.push({
        kind: 'cablecar-station',
        id: cc.id,
        fromEnd: nearestEnd,
        cableCar: cc,
        station: nearestStation,
        poly: [
          { x: cabP.x - bw * 0.7, y: cabP.y - bh * 0.7 },
          { x: cabP.x + bw * 0.7, y: cabP.y - bh * 0.7 },
          { x: cabP.x + bw * 0.7, y: cabP.y + bh * 0.7 },
          { x: cabP.x - bw * 0.7, y: cabP.y + bh * 0.7 }
        ]
      });
    }
  }

  drawCableCarCabinOverlay3D(ctx, cam, state, animTime, isEvening) {
    const cc = cam.cableCar;
    const pose = cam.cableCarPose;
    if (!cc || !pose) return;
    const w = this.viewWidth;
    const h = this.viewHeight;
    const isZoo = cc.cabinStyle === 'zoo-basket';
    const swayX = Math.sin(animTime * 1.4) * 2.5;
    const swayY = Math.cos(animTime * 0.9) * 1.2;

    ctx.save();
    // Subtle translucent glass tint reflection in top corners (keeps >85% crystal-clear panoramic view!)
    const refl = ctx.createLinearGradient(0, 0, w * 0.3, h * 0.35);
    refl.addColorStop(0, isEvening ? 'rgba(186, 230, 253, 0.08)' : 'rgba(255, 255, 255, 0.14)');
    refl.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = refl;
    ctx.fillRect(0, 0, w * 0.35, h * 0.4);

    // Overhead hanger clamp & roof bar (compact so top-left HUD box stays crisp & unobstructed)
    const roofH = 11 + swayY * 0.5;
    ctx.fillStyle = isZoo ? '#1e293b' : '#0f172a';
    ctx.fillRect(0, 0, w, roofH);
    ctx.fillStyle = isZoo ? '#dc2626' : '#0284c7';
    ctx.fillRect(0, roofH - 3, w, 3);
    ctx.fillStyle = '#475569';
    ctx.fillRect(w * 0.5 - 12 + swayX, 0, 24, roofH + 6);

    // Slender panoramic side mullions
    const frameCol = isZoo ? '#334155' : '#1e293b';
    ctx.strokeStyle = frameCol;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(18 + swayX * 0.4, roofH);
    ctx.lineTo(8, h - 18);
    ctx.moveTo(w - 18 + swayX * 0.4, roofH);
    ctx.lineTo(w - 8, h - 18);
    ctx.stroke();

    // Bottom cabin safety rail & sill
    const sillY = h - 16 + swayY * 0.4;
    ctx.fillStyle = isZoo ? '#334155' : '#0f172a';
    ctx.fillRect(0, sillY, w, h - sillY + 4);
    ctx.fillStyle = isZoo ? '#eab308' : '#38bdf8';
    ctx.fillRect(0, sillY, w, 3);
    ctx.fillStyle = isZoo ? '#cbd5e1' : '#e2e8f0';
    ctx.fillRect(0, sillY - 9, w, 2.5);

    // Compact bottom-center aerial status pill with live altitude & ride progress bar
    // Stacked cleanly above the interaction banner (which occupies h - 58 .. h - 12) so top HUD & skyline stay 100% clear!
    const goingToEnd = state.ridingCableCarTargetEnd === 'end';
    const progress = goingToEnd ? pose.t : 1 - pose.t;
    const altAboveGroundM = Math.round(pose.altitudeAboveGround * 0.65);
    const pillW = Math.min(340, w - 60);
    const pillH = 38;
    const pillX = (w - pillW) * 0.5;
    const pillY = h - 58 - pillH - 10;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fill();
    ctx.strokeStyle = isZoo ? 'rgba(250, 204, 21, 0.8)' : 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '800 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${cc.shortName.toUpperCase()}  |  ALT ${state.elevationMeters}m (+${altAboveGroundM}m AGL)`, w * 0.5, pillY + 13);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 8.5px "Segoe UI", sans-serif';
    ctx.fillText('Drag to look 360° over Lisboa  |  [E] Step off at station', w * 0.5, pillY + 24);

    // Smooth aerial route progress bar
    const barX = pillX + 20;
    const barY = pillY + 29;
    const barW = pillW - 40;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    drawRoundedRect(ctx, barX, barY, barW, 4.5, 2.5);
    ctx.fill();
    ctx.fillStyle = isZoo ? '#facc15' : '#38bdf8';
    drawRoundedRect(ctx, barX, barY, Math.max(8, barW * clamp(progress, 0, 1)), 4.5, 2.5);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.restore();
  }

  drawTree3D(ctx, cam, tree, isEvening, monthInfo = getMonthInfo()) {
    const gz = getTerrainElevation(tree.x, tree.y);
    const base = this.projectWorldPt(cam, tree.x, tree.y, gz);
    const crown = this.projectWorldPt(cam, tree.x, tree.y, gz + 58);
    if (!base || !crown) return;
    const scale = this.focal / base.cz;
    const trunkW = clamp(7.5 * scale, 2.5, 20);
    const canopyR = clamp(28 * scale, 6, 78);
    const trunkH = Math.max(6, base.y - crown.y);
    const isJacaranda = tree.c === '#7a58ab';
    const foliageMode = monthInfo.foliageMode || 'bloom';

    // Seasonal Lisbon tree palette: Jacarandas burst vibrant purple in May/June, green in summer, amber in autumn, crisp olive in winter
    let treeColor = tree.c;
    let treeHighlight = tree.highlight;
    if (isJacaranda) {
      if (foliageMode === 'bloom') {
        treeColor = '#7a58ab';
        treeHighlight = '#b796e6';
      } else if (foliageMode === 'spring') {
        treeColor = (monthInfo.jacarandaBloom || 0) >= 0.3 ? '#766b9e' : '#4a8559';
        treeHighlight = (monthInfo.jacarandaBloom || 0) >= 0.3 ? '#a995d4' : '#79b885';
      } else if (foliageMode === 'lush') {
        treeColor = '#377a4d';
        treeHighlight = '#68b47c';
      } else if (foliageMode === 'autumn') {
        treeColor = '#b86d28';
        treeHighlight = '#e6a545';
      } else {
        treeColor = '#4e6357';
        treeHighlight = '#728a7c';
      }
    } else if (foliageMode === 'autumn') {
      treeColor = '#6f7339';
      treeHighlight = '#b59d4a';
    } else if (foliageMode === 'winter') {
      treeColor = '#3a624a';
      treeHighlight = '#5d8a6e';
    } else if (foliageMode === 'lush') {
      treeColor = '#2f7a48';
      treeHighlight = '#64ba7c';
    }

    // 1. Stone sidewalk tree-well curb ring & directional dappled ground shadow aligned to Lisbon sun vector
    const sunVec = getSunShadowVector(isEvening, (monthInfo.foliageMode || '') === 'autumn');
    ctx.fillStyle = sunVec.tint;
    ctx.beginPath();
    ctx.ellipse(base.x + canopyR * (0.12 + sunVec.dx * 0.45), base.y + 1 + canopyR * sunVec.dy * 0.14, canopyR * 0.96, canopyR * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = shadeColor('#d6cfc0', 0.92, isEvening);
    ctx.strokeStyle = shadeColor('#78716c', 0.9, isEvening);
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, trunkW * 1.45, Math.max(2.5, trunkW * 0.52), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = shadeColor('#4a3728', 0.85, isEvening);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, trunkW * 1.05, Math.max(1.8, trunkW * 0.36), 0, 0, Math.PI * 2);
    ctx.fill();

    // Fallen purple Jacaranda petals (May/June) OR fallen autumn leaves (Oct/Nov) around the tree base
    if (canopyR > 12 && ((isJacaranda && (monthInfo.jacarandaBloom || 0) >= 0.5) || foliageMode === 'autumn')) {
      if (isJacaranda && tree.corridor && (monthInfo.jacarandaBloom || 0) >= 0.8) {
        ctx.save();
        ctx.globalAlpha = isEvening ? 0.34 : 0.46;
        ctx.fillStyle = shadeColor('#a879e0', 0.96, isEvening);
        ctx.beginPath();
        ctx.ellipse(base.x + canopyR * 0.08, base.y + 2, canopyR * 0.84, canopyR * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = shadeColor(foliageMode === 'autumn' ? '#d97706' : '#9b72cf', 0.95, isEvening);
      for (const [px, py] of [[-0.55, 0.08], [0.48, 0.12], [-0.25, 0.16], [0.22, -0.06], [0.62, -0.02], [-0.42, -0.05], [0.06, 0.19]]) {
        ctx.beginPath();
        ctx.arc(base.x + px * canopyR, base.y + py * canopyR, Math.max(1.3, 2.2 * scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Tapered organic bark trunk rising cleanly into the canopy base + 2 lower side boughs
    const forkY = crown.y + canopyR * 0.36;
    ctx.fillStyle = shadeColor('#5c3d28', 0.92, isEvening);
    ctx.beginPath();
    ctx.moveTo(base.x - trunkW * 0.62, base.y);
    ctx.quadraticCurveTo(base.x - trunkW * 0.44, base.y - trunkH * 0.45, base.x - trunkW * 0.38, forkY);
    ctx.lineTo(base.x + trunkW * 0.38, forkY);
    ctx.quadraticCurveTo(base.x + trunkW * 0.44, base.y - trunkH * 0.45, base.x + trunkW * 0.62, base.y);
    ctx.closePath();
    ctx.fill();

    // Sunlit bark highlight ridge on left side of trunk
    ctx.fillStyle = shadeColor('#855b3e', 0.98, isEvening);
    ctx.beginPath();
    ctx.moveTo(base.x - trunkW * 0.52, base.y);
    ctx.quadraticCurveTo(base.x - trunkW * 0.36, base.y - trunkH * 0.45, base.x - trunkW * 0.3, forkY);
    ctx.lineTo(base.x - trunkW * 0.05, forkY);
    ctx.lineTo(base.x - trunkW * 0.16, base.y);
    ctx.closePath();
    ctx.fill();

    // Lower lateral wooden boughs branching seamlessly from the upper trunk into the side foliage clusters
    ctx.strokeStyle = shadeColor('#5c3d28', 0.9, isEvening);
    ctx.lineCap = 'round';
    for (const [startSide, bxOff, byOff, bWidth] of [
      [-0.22, -0.5, 0.2, 0.38],
      [0.22, 0.48, 0.2, 0.36]
    ]) {
      ctx.lineWidth = Math.max(1.4, trunkW * bWidth);
      ctx.beginPath();
      ctx.moveTo(base.x + trunkW * startSide, forkY + canopyR * 0.16);
      ctx.quadraticCurveTo(
        base.x + bxOff * canopyR * 0.52,
        forkY + canopyR * 0.04,
        crown.x + bxOff * canopyR,
        crown.y + byOff * canopyR
      );
      ctx.stroke();
    }

    // 3. Multi-layered volumetric 3D foliage canopy (deep shadow base -> mid clusters -> sunlit crown -> blossom highlights)
    const cDeep = shadeColor(treeColor, 0.72, isEvening);
    const cMain = shadeColor(treeColor, 0.94, isEvening);
    const cHi = shadeColor(treeHighlight, 1.04, isEvening);
    const cSpec = shadeColor(treeHighlight, 1.2, isEvening);

    for (const [ox, oy, mr, col] of [
      // Under-canopy shadow clusters
      [-0.58, 0.24, 0.48, cDeep],
      [0.56, 0.24, 0.46, cDeep],
      [0, 0.26, 0.54, cDeep],
      [-0.3, 0.2, 0.52, cDeep],
      [0.3, 0.2, 0.5, cDeep],
      // Rich mid-canopy bough clusters
      [-0.52, 0.04, 0.54, cMain],
      [0.5, 0.06, 0.52, cMain],
      [-0.24, -0.08, 0.62, cMain],
      [0.24, -0.06, 0.58, cMain],
      [0, -0.22, 0.6, cMain],
      // Sunlit upper crown puffs
      [-0.42, -0.06, 0.38, cHi],
      [0.38, -0.04, 0.36, cHi],
      [-0.12, -0.28, 0.44, cHi],
      [0.16, -0.22, 0.38, cHi],
      // Top blossom / leaf clusters catching direct Lisbon sunlight
      [-0.22, -0.34, 0.24, cSpec],
      [0.08, -0.32, 0.22, cSpec],
      [-0.44, -0.12, 0.2, cSpec],
      [0.34, -0.1, 0.18, cSpec]
    ]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(crown.x + ox * canopyR, crown.y + oy * canopyR, canopyR * mr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawStreetlamp3D(ctx, cam, lamp, isEvening, isGolden) {
    const gz = getTerrainElevation(lamp.x, lamp.y);
    const lampsGlowing = isEvening || isGolden;
    // Crisp daylight pole ground shadow OR warm amber sodium-vapor light pool on calcada at dusk/night (Marques de Pombal photo)
    if (lampsGlowing) {
      this.drawGroundGlowPool3D?.(
        ctx,
        cam,
        lamp.x,
        lamp.y,
        gz + 0.45,
        74,
        34,
        'rgba(255, 212, 118, 0.34)',
        'rgba(251, 146, 60, 0)'
      );
    } else {
      const sunVec = getSunShadowVector(false, false);
      this.drawLine3D(ctx, cam, [lamp.x, lamp.y, gz + 0.35], [lamp.x + sunVec.dx * 52, lamp.y + sunVec.dy * 52, gz + 0.35], sunVec.tint, 2.2);
    }
    // Ornate fluted cast-iron Lisbon lamp post: tapered base plinth, slender column & scrolled bracket
    this.drawLine3D(ctx, cam, [lamp.x, lamp.y, gz], [lamp.x, lamp.y, gz + 12], '#27313d', 4.4);
    this.drawLine3D(ctx, cam, [lamp.x, lamp.y, gz + 12], [lamp.x, lamp.y, gz + 60], '#1e293b', 2.4);
    this.drawLine3D(ctx, cam, [lamp.x - 4.2, lamp.y, gz + 58], [lamp.x + 4.2, lamp.y, gz + 58], '#334155', 1.8);
    const top = this.projectWorldPt(cam, lamp.x, lamp.y, gz + 65);
    if (!top) return;
    const r = clamp((5.6 * this.focal) / top.cz, 2, 11);
    if (lampsGlowing && typeof ctx.createRadialGradient === 'function') {
      const glow = ctx.createRadialGradient(top.x, top.y, 1, top.x, top.y, r * 6.0);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.90)');
      glow.addColorStop(0.42, 'rgba(251, 191, 36, 0.28)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(top.x, top.y, r * 6.0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hexagonal Lisbon wrought-iron lantern glass housing & finial cap
    ctx.fillStyle = lampsGlowing ? '#fef08a' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(top.x - r * 0.72, top.y + r * 0.95);
    ctx.lineTo(top.x + r * 0.72, top.y + r * 0.95);
    ctx.lineTo(top.x + r * 1.0, top.y - r * 0.45);
    ctx.lineTo(top.x, top.y - r * 1.25);
    ctx.lineTo(top.x - r * 1.0, top.y - r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(top.x - r * 1.1, top.y - r * 0.45);
    ctx.lineTo(top.x, top.y - r * 1.55);
    ctx.lineTo(top.x + r * 1.1, top.y - r * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  drawBench3D(ctx, cam, spot, captured, isEvening) {
    const gz = getTerrainElevation(spot.x, spot.y);
    this.drawPoly3D(
      ctx,
      cam,
      [[spot.x - 20, spot.y - 6, gz + 10], [spot.x + 20, spot.y - 6, gz + 10], [spot.x + 20, spot.y + 6, gz + 10], [spot.x - 20, spot.y + 6, gz + 10]],
      shadeColor('#8b5a34', 1, isEvening),
      '#472d1b',
      1.2
    );
    this.drawPoly3D(
      ctx,
      cam,
      [[spot.x - 20, spot.y - 6, gz + 10], [spot.x + 20, spot.y - 6, gz + 10], [spot.x + 20, spot.y - 6, gz + 20], [spot.x - 20, spot.y - 6, gz + 20]],
      shadeColor(captured ? '#0f766e' : '#1b4d89', 1, isEvening),
      '#f8fafc',
      1
    );
    this.drawLine3D(ctx, cam, [spot.x - 16, spot.y, gz], [spot.x - 16, spot.y, gz + 10], '#334155', 2);
    this.drawLine3D(ctx, cam, [spot.x + 16, spot.y, gz], [spot.x + 16, spot.y, gz + 10], '#334155', 2);
  }

  drawRiversideBench3D(ctx, cam, bench, highlighted = false, isSeated = false, isEvening = false) {
    // Classic Ribeira das Naus wooden slat & cast-iron riverside promenade bench facing the Tagus River
    if (isSeated) return; // Avoid clipping the bench seat right in front of the seated first-person camera
    const x = bench.x;
    const y = bench.y;
    const edgeStroke = highlighted ? '#facc15' : '#472d1b';
    const edgeW = highlighted ? 2.2 : 1.1;
    // Contact shadow
    this.drawPoly3D(
      ctx,
      cam,
      [[x - 20, y - 6, 0.3], [x + 20, y - 6, 0.3], [x + 20, y + 6, 0.3], [x - 20, y + 6, 0.3]],
      highlighted ? 'rgba(250, 204, 21, 0.24)' : 'rgba(15, 23, 42, 0.22)'
    );
    // Cast-iron legs & curved armrests
    for (const lx of [x - 16, x + 16]) {
      this.drawLine3D(ctx, cam, [lx, y - 4, 0], [lx, y - 4, 15], '#1e293b', 2.2);
      this.drawLine3D(ctx, cam, [lx, y + 4, 0], [lx, y + 4, 11], '#1e293b', 2.2);
    }
    // Warm cedar seat & backrest slats (backrest on north side so bench looks south over the Tagus!)
    const seatPoly = this.drawPoly3D(
      ctx,
      cam,
      [[x - 19, y - 4, 9], [x + 19, y - 4, 9], [x + 19, y + 5, 9], [x - 19, y + 5, 9]],
      shadeColor('#a16236', 1.0, isEvening),
      edgeStroke,
      edgeW
    );
    const backPoly = this.drawPoly3D(
      ctx,
      cam,
      [[x - 19, y - 5, 11], [x + 19, y - 5, 11], [x + 19, y - 5, 19], [x - 19, y - 5, 19]],
      shadeColor('#8b522c', 0.95, isEvening),
      edgeStroke,
      edgeW
    );
    if (seatPoly) this.lastHitTargets.push({ kind: 'riverside-bench', id: bench.id, bench, poly: seatPoly });
    if (backPoly) this.lastHitTargets.push({ kind: 'riverside-bench', id: bench.id, bench, poly: backPoly });
  }

  drawJogger3D(ctx, cam, jog, isEvening) {
    // Athletic warm-month Lisboa jogger with randomized singlet, chest stripe, shorts, sneakers, cap/sweatband & terrain elevation
    const gz = getTerrainElevation(jog.x, jog.y);
    const foot = this.projectWorldPt(cam, jog.x, jog.y, gz);
    const head = this.projectWorldPt(cam, jog.x, jog.y, gz + 31);
    if (!foot || !head) return;
    const h = Math.max(8, foot.y - head.y);
    const w = h * 0.42;
    const stride = Math.sin(jog.walkPhase || 0) * h * 0.16;
    const bounce = Math.abs(Math.cos(jog.walkPhase || 0)) * h * 0.05;
    const skinTone = jog.skinColor || '#eab996';
    const sneakerCol = jog.shoesColor || '#f8fafc';
    const shortsCol = jog.shorts || '#0f172a';
    const shirtCol = jog.shirt || '#0ea5e9';
    const trimCol = jog.trimColor || '#ffffff';
    const bandCol = jog.headbandColor || '#ffffff';
    const hatType = jog.hatType || 'sweatband';

    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y, w * 0.65, w * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dynamic running legs + randomized athletic sneakers
    ctx.fillStyle = shadeColor(skinTone, 1, isEvening);
    ctx.fillRect(foot.x - w * 0.32, foot.y - h * 0.34 - bounce + stride * 0.6, w * 0.22, h * 0.32);
    ctx.fillRect(foot.x + w * 0.1, foot.y - h * 0.34 - bounce - stride * 0.6, w * 0.22, h * 0.32);
    ctx.fillStyle = shadeColor(sneakerCol, 1, isEvening);
    ctx.fillRect(foot.x - w * 0.36, foot.y - h * 0.06 - bounce + stride * 0.6, w * 0.3, h * 0.07);
    ctx.fillRect(foot.x + w * 0.08, foot.y - h * 0.06 - bounce - stride * 0.6, w * 0.3, h * 0.07);

    // Athletic running shorts & vibrant technical singlet with chest racing stripe
    ctx.fillStyle = shadeColor(shortsCol, 1, isEvening);
    ctx.fillRect(foot.x - w * 0.36, foot.y - h * 0.44 - bounce, w * 0.72, h * 0.16);
    ctx.fillStyle = shadeColor(shirtCol, 1, isEvening);
    drawRoundedRect(ctx, foot.x - w * 0.38, head.y + h * 0.27 - bounce, w * 0.76, h * 0.34, Math.max(2, w * 0.14));
    ctx.fill();
    ctx.fillStyle = shadeColor(trimCol, 1, isEvening);
    ctx.fillRect(foot.x - w * 0.34, head.y + h * 0.38 - bounce, w * 0.68, Math.max(1.5, h * 0.055));

    // Pumping runner arms
    ctx.strokeStyle = shadeColor(skinTone, 1, isEvening);
    ctx.lineWidth = Math.max(1.5, w * 0.18);
    ctx.beginPath();
    ctx.moveTo(foot.x - w * 0.36, head.y + h * 0.34 - bounce);
    ctx.lineTo(foot.x - w * 0.56, head.y + h * 0.46 - bounce - stride * 0.5);
    ctx.moveTo(foot.x + w * 0.36, head.y + h * 0.34 - bounce);
    ctx.lineTo(foot.x + w * 0.56, head.y + h * 0.46 - bounce + stride * 0.5);
    ctx.stroke();

    // Head, hair & optional sweatband or running visor cap
    const headR = h * 0.14;
    ctx.fillStyle = shadeColor(skinTone, 1, isEvening);
    ctx.beginPath();
    ctx.arc(foot.x, head.y + headR - bounce, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shadeColor(jog.hair || jog.hairColor || '#3b2b20', 1, isEvening);
    ctx.beginPath();
    ctx.arc(foot.x, head.y + headR * 0.8 - bounce, headR * 1.04, Math.PI, Math.PI * 2);
    ctx.fill();
    if (hatType === 'sweatband') {
      ctx.fillStyle = shadeColor(bandCol, 1, isEvening);
      ctx.fillRect(foot.x - headR * 0.96, head.y + headR * 0.62 - bounce, headR * 1.92, Math.max(1.5, headR * 0.24));
    } else if (hatType === 'cap') {
      ctx.fillStyle = shadeColor(bandCol, 1, isEvening);
      ctx.beginPath();
      ctx.arc(foot.x, head.y + headR * 0.72 - bounce, headR * 1.06, Math.PI, Math.PI * 2);
      ctx.fill();
      const visorDir = (jog.dir || 1) >= 0 ? 1 : -1;
      ctx.fillRect(
        visorDir > 0 ? foot.x - headR * 0.2 : foot.x - headR * 1.45,
        head.y + headR * 0.56 - bounce,
        headR * 1.65,
        Math.max(1.6, headR * 0.24)
      );
    }
  }

  drawTransitStop3D(ctx, cam, stop, highlighted, isEvening) {
    const px = stop.platformX;
    const py = stop.platformY;
    const gz = getTerrainElevation(px, py);
    const dist = Math.hypot(px - cam.camX, py - cam.camY);

    // Classic yellow Carris bus/tram stop pole, mid-pole timetable & route flag (Castelo / 737 photo)
    const poleCol = stop.mode === 'tram' ? '#eab308' : '#f59e0b';
    this.drawLine3D(ctx, cam, [px, py, gz], [px, py, gz + 50], poleCol, 2.8);
    this.drawPoly3D(ctx, cam, [[px - 3.6, py + 0.3, gz + 20], [px + 3.6, py + 0.3, gz + 20], [px + 3.6, py + 0.3, gz + 34], [px - 3.6, py + 0.3, gz + 34]], '#f8fafc', '#334155', 0.9);

    // Compact slate-and-glass Lisbon bus shelter + backlit ad vitrine + dark-green CML municipal bin
    if (stop.mode !== 'tram' && dist < 520) {
      const sx0 = px + 10;
      const sx1 = px + 46;
      const sy = py - 5;
      // Glass back panel
      this.drawPoly3D(ctx, cam, [[sx0, sy, gz], [sx1, sy, gz], [sx1, sy, gz + 38], [sx0, sy, gz + 38]], isEvening ? 'rgba(148, 163, 184, 0.35)' : 'rgba(186, 230, 253, 0.42)', '#334155', 1.2);
      // Cantilevered dark-slate roof canopy
      this.drawPoly3D(ctx, cam, [[sx0 - 2, sy, gz + 38], [sx1 + 2, sy, gz + 38], [sx1 + 2, sy + 14, gz + 36], [sx0 - 2, sy + 14, gz + 36]], '#334155', '#1e293b', 1.1);
      // Support stanchions
      this.drawLine3D(ctx, cam, [sx0, sy, gz], [sx0, sy, gz + 38], '#1e293b', 2.0);
      this.drawLine3D(ctx, cam, [sx1, sy, gz], [sx1, sy, gz + 38], '#1e293b', 2.0);
      // Backlit vertical ad vitrine box on right edge of shelter
      this.drawPoly3D(ctx, cam, [[sx1 - 10, sy + 0.6, gz + 4], [sx1 - 1, sy + 0.6, gz + 4], [sx1 - 1, sy + 0.6, gz + 34], [sx1 - 10, sy + 0.6, gz + 34]], isEvening ? '#fef3c7' : '#e2e8f0', '#0f172a', 1.0);
      // Dark-green CML municipal street waste bin beside the stop pole
      const bx = px - 10;
      this.drawPoly3D(ctx, cam, [[bx - 3.5, py, gz + 3], [bx + 3.5, py, gz + 3], [bx + 4.0, py, gz + 16], [bx - 4.0, py, gz + 16]], shadeColor('#166534', 1.0, isEvening), '#052e16', 1.0);
      this.drawLine3D(ctx, cam, [bx, py, gz], [bx, py, gz + 17], '#1e293b', 1.4);
    }

    // Glowing blue European "P" parking sign on evening/night Bairro Alto & Chiado curbs
    if (isEvening && dist < 420 && ((Math.round(px) + Math.round(py)) % 3 === 0)) {
      const rx = px - 22;
      this.drawLine3D(ctx, cam, [rx, py, gz], [rx, py, gz + 40], '#475569', 1.6);
      const pSign = this.projectWorldPt(cam, rx, py, gz + 40);
      if (pSign && pSign.cz > 20) {
        const ps = clamp(this.focal / pSign.cz, 0.35, 1.1);
        const bw = 12 * ps;
        drawRoundedRect(ctx, pSign.x - bw * 0.5, pSign.y - bw * 0.5, bw, bw, 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 ${Math.max(6, Math.round(8 * ps))}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('P', pSign.x, pSign.y + 3 * ps);
        ctx.textAlign = 'left';
      }
    }

    const sign = this.projectWorldPt(cam, px, py, gz + 50);
    if (!sign) return;
    const s = clamp(this.focal / sign.cz, 0.35, 1.3);
    const bw = 22 * s;
    const bh = 16 * s;
    drawRoundedRect(ctx, sign.x - bw * 0.5, sign.y - bh * 0.5, bw, bh, 3);
    ctx.fillStyle = stop.mode === 'tram' ? '#eab308' : '#157a5d';
    ctx.fill();
    ctx.strokeStyle = highlighted ? '#fde047' : '#ffffff';
    ctx.lineWidth = highlighted ? 2 : 1.2;
    ctx.stroke();
    ctx.fillStyle = stop.mode === 'tram' ? '#1e293b' : '#ffffff';
    ctx.font = `800 ${Math.max(7, Math.round(8.5 * s))}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(stop.routeNumber || (stop.mode === 'tram' ? '28E' : '737'), sign.x, sign.y + 3 * s);
    ctx.textAlign = 'left';
  }

  drawPerson3D(ctx, cam, person, isEvening, monthInfo = getMonthInfo(), animTime = 0) {
    const gz = getTerrainElevation(person.x, person.y);
    const partyBounce = person.partyBob ? Math.abs(Math.sin(animTime * 4.2 + (person.phaseOffset || 0))) * 1.4 : 0;
    const foot = this.projectWorldPt(cam, person.x, person.y, gz);
    const head = this.projectWorldPt(cam, person.x, person.y, gz + 32 + partyBounce);
    if (!foot || !head) return;
    const h = Math.max(8, foot.y - head.y);
    const w = h * 0.44;
    const outfit = getOutfitById(person.outfitId);
    const styleType = person.styleType || outfit.styleType;
    const primaryColor = person.primaryColor || outfit.primaryColor;
    const secondaryColor = person.secondaryColor || outfit.secondaryColor;
    const accentColor = person.accentColor || outfit.accentColor || '#eab308';
    const pantsColor = person.pantsColor || outfit.pantsColor;
    const skinColor = person.skinColor || outfit.skinColor || '#f1c7a6';
    const hairColor = person.hairColor || outfit.hairColor || '#3b2b20';
    const hatType = person.hatType ?? outfit.hatType;
    const stride = person.isMoving ? Math.sin(person.walkPhase || 0) * h * 0.08 : 0;

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y, w * 0.62, w * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.fillStyle = shadeColor(pantsColor, 1, isEvening);
    ctx.fillRect(foot.x - w * 0.34, foot.y - h * 0.36 + stride * 0.5, w * 0.26, h * 0.36 - stride * 0.5);
    ctx.fillRect(foot.x + w * 0.08, foot.y - h * 0.36 - stride * 0.5, w * 0.26, h * 0.36 + stride * 0.5);

    // Distinct cloth silhouette torso (sundress / poncho / trench / sailor / overalls / blazer)
    const bodyTop = head.y + h * 0.27;
    const bodyH = h * 0.42;
    ctx.fillStyle = shadeColor(primaryColor, 1, isEvening);
    if (styleType === 'dress' || styleType === 'sundress' || styleType === 'poncho') {
      ctx.beginPath();
      ctx.moveTo(foot.x - w * 0.36, bodyTop);
      ctx.lineTo(foot.x + w * 0.36, bodyTop);
      ctx.lineTo(foot.x + w * 0.56, bodyTop + bodyH + h * 0.1);
      ctx.lineTo(foot.x - w * 0.56, bodyTop + bodyH + h * 0.1);
      ctx.closePath();
      ctx.fill();
    } else {
      drawRoundedRect(ctx, foot.x - w * 0.44, bodyTop, w * 0.88, bodyH, Math.max(2, w * 0.16));
      ctx.fill();
    }

    // Style-specific trim (sailor stripes / overalls straps / blazer waistcoat / scarf sash)
    ctx.fillStyle = shadeColor(secondaryColor, 1, isEvening);
    if (styleType === 'sailor') {
      ctx.fillRect(foot.x - w * 0.4, bodyTop + bodyH * 0.18, w * 0.8, Math.max(1.5, bodyH * 0.11));
      ctx.fillRect(foot.x - w * 0.4, bodyTop + bodyH * 0.48, w * 0.8, Math.max(1.5, bodyH * 0.11));
      ctx.fillRect(foot.x - w * 0.4, bodyTop + bodyH * 0.76, w * 0.8, Math.max(1.5, bodyH * 0.11));
    } else if (styleType === 'overalls') {
      ctx.fillRect(foot.x - w * 0.28, bodyTop, Math.max(1.8, w * 0.15), bodyH * 0.55);
      ctx.fillRect(foot.x + w * 0.13, bodyTop, Math.max(1.8, w * 0.15), bodyH * 0.55);
      ctx.fillStyle = shadeColor(accentColor, 1, isEvening);
      ctx.fillRect(foot.x - w * 0.24, bodyTop + bodyH * 0.38, w * 0.48, bodyH * 0.34);
    } else if (styleType === 'blazer') {
      ctx.beginPath();
      ctx.moveTo(foot.x - w * 0.2, bodyTop);
      ctx.lineTo(foot.x + w * 0.2, bodyTop);
      ctx.lineTo(foot.x, bodyTop + bodyH * 0.62);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(foot.x - w * 0.34, bodyTop + bodyH * 0.22, w * 0.68, Math.max(2, bodyH * 0.18));
    }

    // Head & friendly facial eyes when close
    const headR = h * 0.14;
    ctx.fillStyle = shadeColor(skinColor, 1, isEvening);
    ctx.beginPath();
    ctx.arc(foot.x, head.y + headR, headR, 0, Math.PI * 2);
    ctx.fill();
    if (headR >= 5) {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(foot.x - headR * 0.34, head.y + headR * 1.05, Math.max(1.1, headR * 0.14), 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(foot.x + headR * 0.34, head.y + headR * 1.05, Math.max(1.1, headR * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }

    // Hair / Hat silhouette
    ctx.fillStyle = shadeColor(hairColor, 1, isEvening);
    ctx.beginPath();
    ctx.arc(foot.x, head.y + headR * 0.82, headR * 1.04, Math.PI, Math.PI * 2);
    ctx.fill();
    if (hatType === 'sunhat' || hatType === 'fedora') {
      ctx.fillStyle = shadeColor(hatType === 'sunhat' ? '#e5c17b' : '#4b3b2f', 1, isEvening);
      ctx.fillRect(foot.x - headR * 1.45, head.y + headR * 0.25, headR * 2.9, Math.max(2, headR * 0.35));
    } else if (hatType === 'beret') {
      ctx.fillStyle = shadeColor(secondaryColor, 1, isEvening);
      ctx.beginPath();
      ctx.ellipse(foot.x + headR * 0.18, head.y + headR * 0.28, headR * 1.18, headR * 0.45, -0.16, 0, Math.PI * 2);
      ctx.fill();
    } else if (hatType === 'flatcap') {
      ctx.fillStyle = shadeColor('#5c4938', 1, isEvening);
      ctx.fillRect(foot.x - headR * 1.08, head.y + headR * 0.28, headR * 2.25, Math.max(1.8, headR * 0.32));
    } else if (hatType === 'headband') {
      ctx.fillStyle = shadeColor(accentColor, 1, isEvening);
      ctx.fillRect(foot.x - headR * 0.98, head.y + headR * 0.56, headR * 1.96, Math.max(1.6, headR * 0.26));
    }

    // Raised celebratory drink glass / tumbler for Bairro Alto evening street-party revelers!
    if (person.holdingDrink && h > 13) {
      const toastWave = Math.sin(animTime * 3.6 + (person.phaseOffset || 0));
      const lift = (toastWave > 0.25 ? 0.09 : 0.02) * h;
      const gx = foot.x + w * 0.58;
      const gy = head.y + h * 0.42 - lift;
      ctx.strokeStyle = shadeColor(skinColor, 1, isEvening);
      ctx.lineWidth = Math.max(1.5, w * 0.14);
      ctx.beginPath();
      ctx.moveTo(foot.x + w * 0.34, head.y + h * 0.48);
      ctx.lineTo(gx, gy + h * 0.03);
      ctx.stroke();
      const gw = Math.max(3.2, w * 0.22);
      const gh = Math.max(4.8, h * 0.115);
      // Tapered cocktail tumbler / imperial beer glass with subtle garnish or foam cap
      ctx.fillStyle = person.holdingDrink;
      ctx.beginPath();
      ctx.moveTo(gx - gw * 0.55, gy - gh);
      ctx.lineTo(gx + gw * 0.55, gy - gh);
      ctx.lineTo(gx + gw * 0.36, gy);
      ctx.lineTo(gx - gw * 0.36, gy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      if (person.drinkType === 'imperial') {
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(gx - gw * 0.55, gy - gh - Math.max(1.4, gh * 0.22), gw * 1.1, Math.max(1.4, gh * 0.22));
      } else if (person.drinkType === 'caipirinha' || person.drinkType === 'sangria') {
        // Cocktail straw & lime/berry garnish on rim
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = Math.max(1, gw * 0.14);
        ctx.beginPath();
        ctx.moveTo(gx + gw * 0.1, gy - gh * 0.3);
        ctx.lineTo(gx + gw * 0.45, gy - gh * 1.35);
        ctx.stroke();
      }
      // Subtle animated acoustic voice-wave arcs when reveler speaks out loud (zero typed text!)
      const cycleSlot = Math.floor(animTime / 2.6) % 7;
      if (person.emoteText && (person.emoteCycleIndex == null || person.emoteCycleIndex % 3 === cycleSlot % 3) && h > 22) {
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = Math.max(1.2, headR * 0.18);
        for (let a = 1; a <= 3; a += 1) {
          ctx.beginPath();
          ctx.arc(foot.x + headR * 1.15, head.y + headR * 0.85, headR * (0.45 + a * 0.36), -0.55, 0.55);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Pedestrians carry rain umbrellas during rainy Atlantic months (Nov/Dec/Jan/Oct)
    if ((monthInfo.rainIntensity || 0) >= 0.4 && h > 14 && !person.skipRainUmbrella) {
      const uColors = ['#1d4ed8', '#b91c1c', '#0f766e', '#ca8a04', '#4338ca'];
      const uCol = uColors[Math.abs(Math.round(person.x)) % uColors.length];
      const uTop = head.y - h * 0.24;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(1.2, w * 0.08);
      ctx.beginPath();
      ctx.moveTo(foot.x + w * 0.24, head.y + h * 0.38);
      ctx.lineTo(foot.x + w * 0.14, uTop);
      ctx.stroke();
      ctx.fillStyle = shadeColor(uCol, 1, isEvening);
      ctx.beginPath();
      ctx.arc(foot.x + w * 0.14, uTop + h * 0.08, w * 1.15, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Floating LAN multiplayer nameplate & wave bubble
    if (person.label && h > 18) {
      const fs = clamp(Math.round(h * 0.16), 9, 13);
      ctx.save();
      ctx.font = `700 ${fs}px "Segoe UI", sans-serif`;
      const tw = ctx.measureText(person.label).width + 12;
      drawRoundedRect(ctx, foot.x - tw * 0.5, head.y - fs - 10, tw, fs + 6, 4);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(person.label, foot.x, head.y - 8);
      if (person.emoteText) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.4;
        for (let a = 1; a <= 3; a += 1) {
          ctx.beginPath();
          ctx.arc(foot.x + headR * 1.15, head.y + headR * 0.85, headR * (0.45 + a * 0.36), -0.55, 0.55);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  drawOverheadTramWire(ctx, cam, isEvening) {
    const startX = Math.max(200, Math.floor((cam.camX - 700) / 50) * 50);
    const endX = Math.min(2200, Math.ceil((cam.camX + 700) / 50) * 50);
    const col = isEvening ? 'rgba(148, 163, 184, 0.45)' : 'rgba(51, 65, 85, 0.52)';
    for (let wx = startX; wx < endX; wx += 50) {
      const wx2 = Math.min(endX, wx + 50);
      this.drawLine3D(ctx, cam, [wx, 610, getTerrainElevation(wx, 610) + 96], [wx2, 610, getTerrainElevation(wx2, 610) + 96], col, 1.2);
    }
    // Overhead hillside power wires above Elevador da Bica & Elevador da Gloria funicular tracks!
    for (const fun of FUNICULAR_LINES) {
      if (Math.abs(fun.trackX - cam.camX) > 650) continue;
      for (let fy = fun.topY; fy < fun.bottomY; fy += 48) {
        const fy2 = Math.min(fun.bottomY, fy + 48);
        this.drawLine3D(
          ctx,
          cam,
          [fun.trackX, fy, getTerrainElevation(fun.trackX, fy) + 84],
          [fun.trackX, fy2, getTerrainElevation(fun.trackX, fy2) + 84],
          col,
          1.1
        );
      }
    }
  }

  drawSeasonalProp3D(ctx, cam, prop, isEvening, animTime, highlighted = false) {
    const gz = getTerrainElevation(prop.x, prop.y);
    const base = this.projectWorldPt(cam, prop.x, prop.y, gz);
    if (!base) return;
    const scale = this.focal / base.cz;

    if (prop.type === 'christmas-tree') {
      // Grand Lisboa Arvore de Natal with tiered emerald boughs, twinkling fairy lights & golden star topper
      const h = prop.r >= 20 ? 116 : 86;
      const top = this.projectWorldPt(cam, prop.x, prop.y, gz + h);
      if (!top) return;
      const th = Math.max(16, base.y - top.y);
      const tw = th * 0.54;

      // Pedestal pot
      ctx.fillStyle = shadeColor('#881320', 0.95, isEvening);
      ctx.fillRect(base.x - tw * 0.18, base.y - th * 0.1, tw * 0.36, th * 0.1);

      // 4 layered evergreen cones
      for (let tier = 0; tier < 4; tier += 1) {
        const yBot = base.y - th * (0.09 + tier * 0.21);
        const yTip = base.y - th * (0.38 + tier * 0.2);
        const halfW = tw * (0.56 - tier * 0.11);
        ctx.fillStyle = shadeColor(tier % 2 === 0 ? '#14532d' : '#166534', 1.0, isEvening);
        ctx.beginPath();
        ctx.moveTo(base.x - halfW, yBot);
        ctx.lineTo(base.x + halfW, yBot);
        ctx.lineTo(base.x, yTip);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = Math.max(1, scale * 1.4);
        ctx.stroke();
      }

      // Twinkling holiday fairy lights & ornaments
      const bulbCols = ['#fde047', '#ef4444', '#fef9c3', '#38bdf8', '#f59e0b'];
      for (let i = 0; i < 16; i += 1) {
        const u = (i + 1) / 17;
        const spread = (1 - u) * tw * 0.46;
        const bx = base.x + Math.sin(i * 2.4) * spread;
        const by = base.y - th * (0.14 + u * 0.74);
        const twinkle = 0.65 + 0.35 * Math.sin(animTime * 4.5 + i * 1.3);
        const r = Math.max(1.8, tw * 0.045 * twinkle);
        ctx.fillStyle = bulbCols[i % bulbCols.length];
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing golden Christmas star topper
      const starR = Math.max(4, tw * 0.15);
      const glow = ctx.createRadialGradient(top.x, top.y, 1, top.x, top.y, starR * 2.8);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      glow.addColorStop(0.5, 'rgba(250, 204, 21, 0.38)');
      glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(top.x, top.y, starR * 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      for (let k = 0; k < 8; k += 1) {
        const ang = (k * Math.PI) / 4;
        const rad = k % 2 === 0 ? starR : starR * 0.42;
        const sx = top.x + Math.cos(ang) * rad;
        const sy = top.y + Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      return;
    }

    if (prop.type === 'chestnut-cart') {
      // Authentic True-3D Lisbon Castanhas Assadas Charcoal Roaster Cart (Assador de Castanhas)
      const cx = prop.x;
      const cy = prop.y;
      const hw = 10;
      const hd = 6.5;
      const zBot = gz + 4.5;
      const zTop = gz + 18.5;

      // Ground contact shadow
      this.drawPoly3D(
        ctx,
        cam,
        [[cx - hw - 3, cy - hd - 2, gz + 0.25], [cx + hw + 3, cy - hd - 2, gz + 0.25], [cx + hw + 3, cy + hd + 2, gz + 0.25], [cx - hw - 3, cy + hd + 2, gz + 0.25]],
        'rgba(15, 23, 42, 0.28)'
      );

      // Spoked iron cart wheels & push handles
      for (const wx of [cx - hw + 2, cx + hw - 2]) {
        const wPt = this.projectWorldPt(cam, wx, cy + hd * 0.7, gz + 4.2);
        if (wPt) {
          const wr = clamp((4.2 * this.focal) / wPt.cz, 2.5, 16);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = Math.max(1.5, wr * 0.22);
          ctx.beginPath();
          ctx.arc(wPt.x, wPt.y, wr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(wPt.x, wPt.y, Math.max(1, wr * 0.24), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      this.drawLine3D(ctx, cam, [cx - hw, cy - 3, gz + 14], [cx - hw - 8, cy - 3, gz + 16], '#78350f', 2.4);
      this.drawLine3D(ctx, cam, [cx - hw, cy + 3, gz + 14], [cx - hw - 8, cy + 3, gz + 16], '#78350f', 2.4);

      // 3D Iron Firebox Body (back-to-front visible faces) + clickable hit registration
      const bodyDark = shadeColor('#1f2937', 0.9, isEvening);
      const bodySide = shadeColor('#334155', 0.95, isEvening);
      const bodyTrim = highlighted ? '#facc15' : '#9ca3af';
      const trimW = highlighted ? 2.2 : 1.1;
      const pNorth = this.drawPoly3D(
        ctx,
        cam,
        [[cx - hw, cy - hd, zBot], [cx + hw, cy - hd, zBot], [cx + hw, cy - hd, zTop], [cx - hw, cy - hd, zTop]],
        bodyDark,
        bodyTrim,
        trimW
      );
      const pWest = this.drawPoly3D(
        ctx,
        cam,
        [[cx - hw, cy - hd, zBot], [cx - hw, cy + hd, zBot], [cx - hw, cy + hd, zTop], [cx - hw, cy - hd, zTop]],
        bodySide,
        bodyTrim,
        trimW
      );
      const pEast = this.drawPoly3D(
        ctx,
        cam,
        [[cx + hw, cy - hd, zBot], [cx + hw, cy + hd, zBot], [cx + hw, cy + hd, zTop], [cx + hw, cy - hd, zTop]],
        bodySide,
        bodyTrim,
        trimW
      );
      const pSouth = this.drawPoly3D(
        ctx,
        cam,
        [[cx - hw, cy + hd, zBot], [cx + hw, cy + hd, zBot], [cx + hw, cy + hd, zTop], [cx - hw, cy + hd, zTop]],
        bodyDark,
        bodyTrim,
        trimW
      );
      for (const poly of [pNorth, pWest, pEast, pSouth]) {
        if (poly && prop.id) this.lastHitTargets.push({ kind: 'castanha-cart', id: prop.id, prop, poly });
      }

      // Glowing charcoal ember slit on front & west faces of the roaster drum
      this.drawPoly3D(
        ctx,
        cam,
        [[cx - hw - 0.1, cy - 3.5, gz + 9.5], [cx - hw - 0.1, cy + 3.5, gz + 9.5], [cx - hw - 0.1, cy + 3.5, gz + 13], [cx - hw - 0.1, cy - 3.5, gz + 13]],
        '#ea580c',
        '#fde047',
        0.9
      );
      this.drawPoly3D(
        ctx,
        cam,
        [[cx - 5.5, cy - hd - 0.1, gz + 9.5], [cx + 5.5, cy - hd - 0.1, gz + 9.5], [cx + 5.5, cy - hd - 0.1, gz + 13], [cx - 5.5, cy - hd - 0.1, gz + 13]],
        '#ea580c',
        '#fde047',
        0.9
      );

      // Top roasting tray mounded with hot roasted chestnuts & stacked folded kraft paper cones (cartuchos de papel!)
      this.drawPoly3D(
        ctx,
        cam,
        [[cx - hw, cy - hd, zTop], [cx + hw, cy - hd, zTop], [cx + hw, cy + hd, zTop], [cx - hw, cy + hd, zTop]],
        '#451a03',
        '#d97706',
        1.1
      );
      this.drawPoly3D(
        ctx,
        cam,
        [[cx - 6.5, cy - 4, zTop + 0.4], [cx + 5.5, cy - 4, zTop + 0.4], [cx + 5.5, cy + 4, zTop + 0.4], [cx - 6.5, cy + 4, zTop + 0.4]],
        '#7c2d12',
        '#f97316',
        0.9
      );
      // 3 folded white/kraft paper cones brimming with glossy brown roasted chestnuts ready to buy (3.00 EUR)!
      for (const [coneOx, coneOy] of [[-5.5, -2.5], [-2.5, 1.5], [1.5, -2.5]]) {
        const cPt = this.projectWorldPt(cam, cx + coneOx, cy + coneOy, zTop + 1.2);
        if (!cPt) continue;
        const cs = clamp(this.focal / cPt.cz, 0.35, 1.8);
        ctx.fillStyle = '#f5e6c8';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = Math.max(0.9, 0.8 * cs);
        ctx.beginPath();
        ctx.moveTo(cPt.x, cPt.y + 1.5 * cs);
        ctx.lineTo(cPt.x - 2.8 * cs, cPt.y - 5.2 * cs);
        ctx.lineTo(cPt.x + 2.8 * cs, cPt.y - 5.2 * cs);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glossy roasted chestnuts peeking out top of each folded paper cone
        ctx.fillStyle = '#5c2808';
        for (const [nx, ny] of [[-1.2, -5.4], [0.2, -6.0], [1.3, -5.2]]) {
          ctx.beginPath();
          ctx.arc(cPt.x + nx * cs, cPt.y + ny * cs, 1.15 * cs, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Crisp price sign on the roaster ("3 EUR")
      const signPt = this.projectWorldPt(cam, cx - hw * 0.4, cy - hd * 0.5, gz + 15.8);
      if (signPt && signPt.cz < 240) {
        const ss = clamp(this.focal / signPt.cz, 0.5, 1.4);
        const bw = 54 * ss;
        const bh = 13 * ss;
        drawRoundedRect(ctx, signPt.x - bw * 0.5, signPt.y - bh * 0.5, bw, bh, 3);
        ctx.fillStyle = highlighted ? '#fef08a' : '#fff7ed';
        ctx.fill();
        ctx.strokeStyle = '#9a3412';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#7c2d12';
        ctx.font = `800 ${Math.max(7, Math.round(7.5 * ss))}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('CONES 3 EUR', signPt.x, signPt.y + 2.8 * ss);
        ctx.textAlign = 'left';
      }

      // Tall iron chimney smokestack rising from corner of cart + warm curling woodsmoke puffs
      const stackX = cx + hw - 2.5;
      const stackY = cy + hd - 2;
      this.drawLine3D(ctx, cam, [stackX, stackY, zTop], [stackX, stackY, gz + 34], '#334155', Math.max(2.5, scale * 3.2));
      this.drawLine3D(ctx, cam, [stackX - 2, stackY, gz + 34.5], [stackX + 2, stackY, gz + 34.5], '#64748b', 2.2);

      // Striped Portuguese terracotta/cream rain canopy umbrella mounted along the riverfront side of the cart
      const canopyPoleX = cx - 2;
      const canopyPoleY = cy + 6;
      this.drawLine3D(ctx, cam, [canopyPoleX, canopyPoleY, zBot], [canopyPoleX, canopyPoleY, gz + 45], '#64748b', 2.2);
      const canopyTop = this.projectWorldPt(cam, canopyPoleX, canopyPoleY, gz + 46);
      if (canopyTop) {
        const cr = clamp((22 * this.focal) / canopyTop.cz, 8, 92);
        ctx.fillStyle = shadeColor('#b45309', 1, isEvening);
        ctx.beginPath();
        ctx.moveTo(canopyTop.x - cr, canopyTop.y + cr * 0.34);
        ctx.quadraticCurveTo(canopyTop.x, canopyTop.y - cr * 0.24, canopyTop.x + cr, canopyTop.y + cr * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shadeColor('#fef3c7', 0.94, isEvening);
        ctx.beginPath();
        ctx.moveTo(canopyTop.x - cr * 0.36, canopyTop.y + cr * 0.33);
        ctx.lineTo(canopyTop.x, canopyTop.y + cr * 0.02);
        ctx.lineTo(canopyTop.x + cr * 0.36, canopyTop.y + cr * 0.33);
        ctx.closePath();
        ctx.fill();
      }

      const stackTop = this.projectWorldPt(cam, stackX, stackY, gz + 35);
      if (stackTop) {
        const sc = clamp(this.focal / stackTop.cz, 0.4, 2.2);
        for (let s = 0; s < 5; s += 1) {
          const rise = ((animTime * 0.65 + s * 0.2) % 1);
          const sy = stackTop.y - rise * 42 * sc;
          const sx = stackTop.x + Math.sin(animTime * 2.1 + s * 1.6) * 8 * sc;
          ctx.fillStyle = `rgba(226, 232, 240, ${(1 - rise) * 0.46})`;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(2.5, (4.5 + rise * 9.5) * sc), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return;
    }

    if (prop.type === 'summer-parasol') {
      // Striped sunlit Lisbon summer cafe terrace parasol
      const top = this.projectWorldPt(cam, prop.x, prop.y, gz + 52);
      if (!top) return;
      const ph = Math.max(12, base.y - top.y);
      const pr = ph * 0.52;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = Math.max(1.5, ph * 0.05);
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(top.x, top.y);
      ctx.stroke();

      ctx.fillStyle = shadeColor(prop.color || '#0284c7', 1, isEvening);
      ctx.beginPath();
      ctx.moveTo(top.x - pr, top.y + ph * 0.24);
      ctx.quadraticCurveTo(top.x, top.y - ph * 0.12, top.x + pr, top.y + ph * 0.24);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 252, 244, 0.9)';
      ctx.beginPath();
      ctx.moveTo(top.x - pr * 0.35, top.y + ph * 0.23);
      ctx.lineTo(top.x, top.y + ph * 0.02);
      ctx.lineTo(top.x + pr * 0.35, top.y + ph * 0.23);
      ctx.closePath();
      ctx.fill();
      return;
    }

    if (prop.type === 'manjerico-stall') {
      // Santos Populares sweet basil manjerico pots with tiny paper poem flags
      const top = this.projectWorldPt(cam, prop.x, prop.y, gz + 26);
      if (!top) return;
      const sh = Math.max(10, base.y - top.y);
      const sw = sh * 1.1;
      ctx.fillStyle = shadeColor('#b84a32', 1, isEvening);
      ctx.fillRect(base.x - sw * 0.45, base.y - sh * 0.5, sw * 0.9, sh * 0.5);
      for (const ox of [-0.26, 0, 0.26]) {
        const px = base.x + sw * ox;
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(px, base.y - sh * 0.62, sh * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(px - sh * 0.08, base.y - sh * 0.98, sh * 0.22, sh * 0.16);
      }
    }
  }

  drawBairroPartyLights3D(ctx, cam, arch, partyLit, animTime) {
    // Authentic Top-of-Bairro-Alto overhead festoon party light strings spanning outside Bar da Noite & Sao Pedro!
    const { x, y0, y1, z } = arch;
    const steps = 8;
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const wy = y0 + (y1 - y0) * t;
      const sag = Math.sin(t * Math.PI) * 11;
      const wz = getTerrainElevation(x, wy) + z - sag;
      const p = this.projectWorldPt(cam, x, wy, wz);
      if (p) pts.push({ p, t, i });
    }
    if (pts.length < 2) return;

    ctx.strokeStyle = partyLit ? 'rgba(244, 114, 182, 0.65)' : 'rgba(51, 65, 85, 0.45)';
    ctx.lineWidth = partyLit ? 1.8 : 1.1;
    ctx.beginPath();
    pts.forEach((entry, idx) => {
      if (idx === 0) ctx.moveTo(entry.p.x, entry.p.y);
      else ctx.lineTo(entry.p.x, entry.p.y);
    });
    ctx.stroke();

    const cols = ['#fde047', '#f472b6', '#fb923c', '#38bdf8', '#c084fc'];
    for (let i = 1; i < pts.length - 1; i += 1) {
      const { p } = pts[i];
      const s = clamp(this.focal / p.cz, 0.35, 1.5);
      const tw = 0.72 + 0.28 * Math.sin(animTime * 4.6 + x * 0.04 + i * 1.2);
      const col = cols[(i + Math.round(x / 50)) % cols.length];
      const r = Math.max(1.8, (partyLit ? 3.5 : 2.1) * s * tw);
      if (partyLit) {
        const gl = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, r * 4.5);
        gl.addColorStop(0, col);
        gl.addColorStop(0.45, 'rgba(253, 224, 71, 0.26)');
        gl.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = gl;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = partyLit ? '#fffbeb' : col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSeasonalDecorArch3D(ctx, cam, arch, monthInfo, isEvening, animTime) {
    const style = monthInfo?.decorStyle;
    if (!style || !arch) return;
    const { x, y0, y1, z } = arch;

    const buildPts = (zBase, sag) => {
      const pts = [];
      const steps = 10;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const wy = y0 + (y1 - y0) * t;
        const wz = getTerrainElevation(x, wy) + zBase - Math.sin(t * Math.PI) * sag;
        const p = this.projectWorldPt(cam, x, wy, wz);
        if (p) pts.push({ p, t, wy, wz });
      }
      return pts;
    };

    if (style === 'christmas-lights' || style === 'janeiras-stars') {
      const isDec = style === 'christmas-lights';
      const pts = buildPts(z + 8, 12);
      if (pts.length < 2) return;

      // Luminous warm-gold arch cable
      ctx.strokeStyle = isDec ? 'rgba(253, 224, 71, 0.85)' : 'rgba(250, 204, 21, 0.65)';
      ctx.lineWidth = isDec ? 2.2 : 1.5;
      ctx.beginPath();
      pts.forEach((entry, idx) => {
        if (idx === 0) ctx.moveTo(entry.p.x, entry.p.y);
        else ctx.lineTo(entry.p.x, entry.p.y);
      });
      ctx.stroke();

      // Glowing golden LED bulbs & curtain icicles
      for (let i = 0; i < pts.length; i += 1) {
        const { p, t } = pts[i];
        const s = clamp(this.focal / p.cz, 0.3, 1.5);
        const twinkle = 0.72 + 0.28 * Math.sin(animTime * 4.2 + x * 0.03 + i);
        if (isDec) {
          ctx.strokeStyle = `rgba(254, 249, 195, ${0.42 * twinkle})`;
          ctx.lineWidth = Math.max(0.8, 1.1 * s);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x, p.y + (9 + (i % 3) * 5) * s);
          ctx.stroke();
        }
        const bulbR = Math.max(1.8, (isDec ? 3.2 : 2.2) * s * twinkle);
        ctx.fillStyle = i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#fde68a' : '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, bulbR, 0, Math.PI * 2);
        ctx.fill();

        // Hanging 8-point illuminated Lisboa Christmas Star at the center of each arch
        if (Math.abs(t - 0.5) < 0.06) {
          const starR = clamp(12 * s, 4, 22);
          const sy = p.y + starR * 1.15;
          const glow = ctx.createRadialGradient(p.x, sy, 1, p.x, sy, starR * 2.4);
          glow.addColorStop(0, `rgba(254, 240, 138, ${0.9 * twinkle})`);
          glow.addColorStop(0.5, `rgba(250, 204, 21, ${0.32 * twinkle})`);
          glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x, sy, starR * 2.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          for (let k = 0; k < 8; k += 1) {
            const ang = (k * Math.PI) / 4;
            const rad = k % 2 === 0 ? starR : starR * 0.36;
            const sx = p.x + Math.cos(ang) * rad;
            const sy2 = sy + Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(sx, sy2);
            else ctx.lineTo(sx, sy2);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
      return;
    }

    const palettes = {
      carnaval: ['#ec4899', '#facc15', '#06b6d4', '#10b981', '#ef4444'],
      'cravos-25-abril': ['#dc2626', '#15803d', '#dc2626', '#facc15'],
      'santos-populares': ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ffffff'],
      'alfama-fado': ['#881337', '#eab308', '#9f1239', '#fef08a'],
      'marathon-banners': ['#1d4ed8', '#facc15', '#0284c7', '#ffffff'],
      'autumn-leaves': ['#15803d', '#dc2626', '#d97706'],
      'summer-festival': ['#fef08a', '#fb923c', '#38bdf8', '#facc15']
    };
    const cols = palettes[style];
    if (!cols) return;

    const pts = buildPts(z, 14);
    if (pts.length < 2) return;

    ctx.strokeStyle = isEvening ? 'rgba(203, 213, 225, 0.5)' : 'rgba(51, 65, 85, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    pts.forEach((entry, idx) => {
      if (idx === 0) ctx.moveTo(entry.p.x, entry.p.y);
      else ctx.lineTo(entry.p.x, entry.p.y);
    });
    ctx.stroke();

    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i].p;
      const b = pts[i + 1].p;
      const s = clamp(this.focal / ((a.cz + b.cz) * 0.5), 0.25, 1.4);
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const sway = Math.sin(animTime * 3.2 + x * 0.04 + i) * 2.2 * s;

      if (style === 'summer-festival') {
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.arc(mx, my + 3 * s, Math.max(2, 3.6 * s), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(mx + sway, my + 11 * s);
        ctx.closePath();
        ctx.fill();
      }

      if (i === Math.floor((pts.length - 1) / 2)) {
        if (style === 'cravos-25-abril') {
          const crR = clamp(8 * s, 3, 15);
          ctx.fillStyle = '#15803d';
          ctx.fillRect(mx - crR * 0.2, my + crR * 0.8, crR * 0.4, crR * 1.1);
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(mx, my + crR * 0.5, crR, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f87171';
          ctx.beginPath();
          ctx.arc(mx - crR * 0.25, my + crR * 0.25, crR * 0.36, 0, Math.PI * 2);
          ctx.fill();
        } else if (style === 'santos-populares') {
          const lR = clamp(7.5 * s, 3, 14);
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(mx, my + lR * 1.2, lR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
    }
  }

  /**
   * Render authentic Parque das Nacoes (Expo '98) outdoor park structures in 3D:
   * - Vulcoes de Agua (erupting glazed ceramic water volcanoes along Alameda dos Oceanos)
   * - Alameda das Bandeiras (fluttering international Expo '98 flags along Rossio dos Olivais)
   * - Lince Iberico (Bordalo II colorful upcycled Iberian Lynx sculpture)
   * - As Tagides (Joao Cutileiro stone Tagus River nymphs in reflecting pool by Oceanario)
   * - White Expo '98 tensile shade sail canopies along the Tagus waterfront
   */
  drawExpo98Structure3D(ctx, cam, struct, isEvening, animTime = 0) {
    const gz = getTerrainElevation(struct.x, struct.y);

    if (struct.type === 'water-volcano') {
      const r = struct.radius || 13;
      const pr = r + 8;
      // Gleaming wet black-slate square plinth (IMG00153, IMG00160)
      this.drawPoly3D(
        ctx, cam,
        [[struct.x - pr, struct.y - pr, gz + 0.3], [struct.x + pr, struct.y - pr, gz + 0.3], [struct.x + pr, struct.y + pr, gz + 0.3], [struct.x - pr, struct.y + pr, gz + 0.3]],
        isEvening ? '#12161c' : '#1b1f26',
        '#475569',
        1.1
      );
      this.drawPoly3D(
        ctx, cam,
        [[struct.x - pr + 3, struct.y - pr + 3, gz + 0.35], [struct.x + pr - 3, struct.y - pr + 3, gz + 0.35], [struct.x + pr - 3, struct.y - 2, gz + 0.35], [struct.x - pr + 3, struct.y - 2, gz + 0.35]],
        isEvening ? 'rgba(148, 163, 184, 0.12)' : 'rgba(226, 232, 240, 0.16)'
      );

      // 8-sided circular truncated cone built from 5 stacked glazed-ceramic tile rings
      const coneH = 29;
      const topR = 3.6;
      const ringPalette = struct.scheme === 'terracotta-gold'
        ? ['#993524', '#b44326', '#d97706', '#8a3122', '#6b271e']
        : ['#8f2532', '#7b2848', '#52357a', '#324a9e', '#2b55b8'];
      const sides = 8;
      for (let ri = 0; ri < 5; ri += 1) {
        const f0 = ri / 5;
        const f1 = (ri + 1) / 5;
        const r0 = r + (topR - r) * f0;
        const r1 = r + (topR - r) * f1;
        const z0 = gz + 0.4 + coneH * f0;
        const z1 = gz + 0.4 + coneH * f1;
        const baseCol = ringPalette[ri];
        for (let si = 0; si < sides; si += 1) {
          const a0 = (si / sides) * Math.PI * 2;
          const a1 = ((si + 1) / sides) * Math.PI * 2;
          const faceShade = 0.8 + 0.25 * Math.cos(a0 - 0.6);
          this.drawPoly3D(
            ctx, cam,
            [
              [struct.x + Math.cos(a0) * r0, struct.y + Math.sin(a0) * r0, z0],
              [struct.x + Math.cos(a1) * r0, struct.y + Math.sin(a1) * r0, z0],
              [struct.x + Math.cos(a1) * r1, struct.y + Math.sin(a1) * r1, z1],
              [struct.x + Math.cos(a0) * r1, struct.y + Math.sin(a0) * r1, z1]
            ],
            shadeColor(baseCol, faceShade, isEvening),
            'rgba(255, 255, 255, 0.2)',
            0.5
          );
        }
      }
      // Fine glistening translucent water curtain threads cascading down the tile cone
      for (let wi = 0; wi < 8; wi += 1) {
        const ang = (wi / 8) * Math.PI * 2 + Math.sin(animTime * 2.2 + wi) * 0.04;
        this.drawLine3D(
          ctx, cam,
          [struct.x + Math.cos(ang) * (topR + 0.2), struct.y + Math.sin(ang) * (topR + 0.2), gz + coneH],
          [struct.x + Math.cos(ang) * (r + 1.8), struct.y + Math.sin(ang) * (r + 1.8), gz + 0.45],
          isEvening ? 'rgba(186, 230, 253, 0.42)' : 'rgba(240, 249, 255, 0.56)',
          0.9
        );
      }

      // Animated intermittent Expo '98 water jet eruption rising from the crater!
      const cycle = Math.sin(animTime * 1.45 + (struct.phase || 0));
      const jetPower = clamp((cycle + 0.45) / 1.45, 0.18, 1.0);
      const jetH = coneH + 14 + jetPower * 44;
      const baseP = this.projectWorldPt(cam, struct.x, struct.y, gz + coneH);
      const peakP = this.projectWorldPt(cam, struct.x, struct.y, gz + jetH);
      if (baseP && peakP) {
        const sc = clamp(this.focal / baseP.cz, 0.35, 1.5);
        ctx.save();
        ctx.strokeStyle = isEvening ? 'rgba(186, 230, 253, 0.82)' : 'rgba(224, 242, 254, 0.92)';
        ctx.lineWidth = Math.max(2, 4.4 * sc * jetPower);
        ctx.beginPath();
        ctx.moveTo(baseP.x, baseP.y);
        ctx.lineTo(peakP.x, peakP.y);
        ctx.stroke();

        // Sparkling mist plume & cascading water droplets at the peak
        ctx.fillStyle = isEvening ? 'rgba(186, 230, 253, 0.65)' : 'rgba(255, 255, 255, 0.86)';
        for (let d = 0; d < 5; d += 1) {
          const ang = (d / 5) * Math.PI * 2 + animTime * 3.5;
          const dr = (5 + (d % 2) * 4) * sc * jetPower;
          ctx.beginPath();
          ctx.arc(peakP.x + Math.cos(ang) * dr, peakP.y + Math.sin(ang) * dr * 0.65, Math.max(1.5, 2.8 * sc), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      return;
    }

    if (struct.type === 'homem-sol') {
      // Homem-Sol monumental dark rusted Corten-steel sculpture by Jorge Vieira (IMG00148.jpg)
      const cx = struct.x;
      const cy = struct.y;
      const steel = isEvening ? '#1a0e0a' : '#2b1711';
      const rim = isEvening ? '#3f2218' : '#5c3022';
      // 4 splayed arch legs rising to central hub at gz + 24
      for (const [lx, ly] of [[-18, -10], [18, -10], [-14, 12], [14, 12]]) {
        this.drawLine3D(ctx, cam, [cx + lx, cy + ly, gz], [cx + lx * 0.35, cy + ly * 0.35, gz + 24], steel, 6.2);
      }
      // Central slim tapering torso rising to gz + 92
      this.drawPoly3D(ctx, cam, [[cx - 4.5, cy, gz + 22], [cx + 4.5, cy, gz + 22], [cx + 2.2, cy, gz + 92], [cx - 2.2, cy, gz + 92]], steel, rim, 1.0);
      // Asymmetric angular branching arms with pointed fork tips
      const branches = [
        [44, -28, 56, -42, 74],
        [44, 26, 54, 40, 72],
        [62, -20, 72, -30, 86],
        [62, 22, 74, 34, 88],
        [74, -14, 82, -20, 96]
      ];
      for (const [z0, xMid, zMid, xTip, zTip] of branches) {
        this.drawLine3D(ctx, cam, [cx, cy, gz + z0], [cx + xMid, cy, gz + zMid], steel, 3.0);
        this.drawLine3D(ctx, cam, [cx + xMid, cy, gz + zMid], [cx + xTip, cy, gz + zTip], rim, 2.0);
      }
      // 8-ray starburst sun crown at gz + 98 (true 3D projected scale so it grows naturally as you approach!)
      const crownP = this.projectWorldPt(cam, cx, cy, gz + 98);
      const crownTopP = this.projectWorldPt(cam, cx, cy, gz + 116);
      if (crownP && crownTopP && crownP.cz > 16 && crownP.cz < 960) {
        const sc = clamp((crownP.y - crownTopP.y) / 18, 0.08, 12);
        ctx.save();
        ctx.strokeStyle = steel;
        ctx.lineWidth = Math.max(1.4, 2.4 * sc);
        for (let ri = 0; ri < 8; ri += 1) {
          const ang = (ri / 8) * Math.PI * 2;
          const len = (ri % 2 === 0 ? 18 : 13) * sc;
          ctx.beginPath();
          ctx.moveTo(crownP.x, crownP.y);
          ctx.lineTo(crownP.x + Math.cos(ang) * len, crownP.y + Math.sin(ang) * len);
          ctx.stroke();
        }
        ctx.fillStyle = rim;
        ctx.beginPath();
        ctx.arc(crownP.x, crownP.y, 4.5 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return;
    }

    if (struct.type === 'gil-mascot') {
      // Iconic Gil (Expo 98 mascot) waving on a steel footplate bridge (IMG00163.jpg)
      const cx = struct.x;
      const cy = struct.y;
      this.drawPoly3D(ctx, cam, [[cx - 14, cy - 8, gz + 0.55], [cx + 14, cy - 8, gz + 0.55], [cx + 14, cy + 8, gz + 0.55], [cx - 14, cy + 8, gz + 0.55]], '#64748b', '#cbd5e1', 0.9);
      const bp = this.projectWorldPt(cam, cx, cy, gz + 1);
      const tp = this.projectWorldPt(cam, cx, cy, gz + 51);
      if (bp && tp && bp.cz > 16 && bp.cz < 860) {
        // True 3D projected height scaling so Gil grows strictly proportionally to his footplate as you walk closer
        const sc = clamp((bp.y - tp.y) / 50, 0.08, 12);
        ctx.save();
        // Red & white sneakers
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.ellipse(bp.x - 5 * sc, bp.y - 2 * sc, 5.5 * sc, 2.8 * sc, 0, 0, Math.PI * 2);
        ctx.ellipse(bp.x + 5 * sc, bp.y - 2 * sc, 5.5 * sc, 2.8 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(bp.x - 9 * sc, bp.y - 1 * sc, 8 * sc, 1.8 * sc);
        ctx.fillRect(bp.x + 1 * sc, bp.y - 1 * sc, 8 * sc, 1.8 * sc);
        // Aqua-mint legs
        ctx.fillStyle = '#86c5b3';
        ctx.fillRect(bp.x - 6.5 * sc, bp.y - 11 * sc, 3.6 * sc, 8 * sc);
        ctx.fillRect(bp.x + 3 * sc, bp.y - 11 * sc, 3.6 * sc, 8 * sc);
        // Golden-yellow shorts
        ctx.fillStyle = '#d97706';
        ctx.fillRect(bp.x - 8 * sc, bp.y - 18 * sc, 16 * sc, 8 * sc);
        // White Expo 98 t-shirt with cobalt-blue spiral wave emblem
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(bp.x - 10 * sc, bp.y - 18 * sc);
        ctx.lineTo(bp.x - 12 * sc, bp.y - 31 * sc);
        ctx.lineTo(bp.x + 12 * sc, bp.y - 31 * sc);
        ctx.lineTo(bp.x + 10 * sc, bp.y - 18 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1d4ed8';
        ctx.lineWidth = Math.max(1.2, 2.0 * sc);
        ctx.beginPath();
        ctx.arc(bp.x, bp.y - 24.5 * sc, 4.3 * sc, Math.PI * 0.15, Math.PI * 1.75);
        ctx.arc(bp.x + 1.0 * sc, bp.y - 24.5 * sc, 2.0 * sc, Math.PI * 1.6, Math.PI * 0.5, true);
        ctx.stroke();
        // Aqua-mint waving arms
        ctx.strokeStyle = '#86c5b3';
        ctx.lineWidth = Math.max(2, 3.8 * sc);
        ctx.beginPath();
        ctx.moveTo(bp.x - 10 * sc, bp.y - 29 * sc);
        ctx.lineTo(bp.x - 18 * sc, bp.y - 39 * sc);
        ctx.moveTo(bp.x + 10 * sc, bp.y - 29 * sc);
        ctx.lineTo(bp.x + 18 * sc, bp.y - 39 * sc);
        ctx.stroke();
        // Friendly teardrop wave-curl head
        ctx.fillStyle = '#86c5b3';
        ctx.beginPath();
        ctx.arc(bp.x, bp.y - 38 * sc, 7.2 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(bp.x - 4 * sc, bp.y - 43 * sc);
        ctx.quadraticCurveTo(bp.x + 2 * sc, bp.y - 54 * sc, bp.x + 5 * sc, bp.y - 46 * sc);
        ctx.closePath();
        ctx.fill();
        // Eyes & friendly smile
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(bp.x - 2.6 * sc, bp.y - 39 * sc, 1.1 * sc, 0, Math.PI * 2);
        ctx.arc(bp.x + 2.6 * sc, bp.y - 39 * sc, 1.1 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = Math.max(0.9, 1.2 * sc);
        ctx.beginPath();
        ctx.arc(bp.x, bp.y - 36.5 * sc, 3.0 * sc, 0.2, Math.PI - 0.2);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    if (struct.type === 'expo-vent-tower') {
      // Tall slender cylindrical crimson-and-white striped Expo 98 ventilation tower (IMG00158.jpg)
      const cx = struct.x;
      const cy = struct.y;
      const r = 4.5;
      const bands = 12;
      const totalH = 108;
      for (let bi = 0; bi < bands; bi += 1) {
        const z0 = gz + (totalH * bi) / bands;
        const z1 = gz + (totalH * (bi + 1)) / bands;
        const col = bi % 2 === 0 ? '#dc2626' : '#f8fafc';
        this.drawPoly3D(ctx, cam, [[cx - r, cy + r, z0], [cx + r, cy + r, z0], [cx + r, cy + r, z1], [cx - r, cy + r, z1]], shadeColor(col, 1.0, isEvening), '#64748b', 0.4);
        this.drawPoly3D(ctx, cam, [[cx - r, cy - r, z0], [cx + r, cy - r, z0], [cx + r, cy - r, z1], [cx - r, cy - r, z1]], shadeColor(col, 0.86, isEvening), '#64748b', 0.4);
        this.drawPoly3D(ctx, cam, [[cx - r, cy - r, z0], [cx - r, cy + r, z0], [cx - r, cy + r, z1], [cx - r, cy - r, z1]], shadeColor(col, 0.92, isEvening));
        this.drawPoly3D(ctx, cam, [[cx + r, cy - r, z0], [cx + r, cy + r, z0], [cx + r, cy + r, z1], [cx + r, cy - r, z1]], shadeColor(col, 0.82, isEvening));
      }
      return;
    }

    if (struct.type === 'flag-pole') {
      // Brushed aluminum Expo '98 flagpole + fluttering international banner
      const poleH = 84;
      this.drawLine3D(ctx, cam, [struct.x, struct.y, gz], [struct.x, struct.y, gz + poleH], isEvening ? '#94a3b8' : '#e2e8f0', 2.4);
      const topP = this.projectWorldPt(cam, struct.x, struct.y, gz + poleH);
      const botP = this.projectWorldPt(cam, struct.x, struct.y, gz + poleH - 18);
      if (topP && botP && topP.cz < 920) {
        const sc = clamp(this.focal / topP.cz, 0.28, 1.4);
        const palettes = [
          ['#006600', '#dc2626'], // Portugal
          ['#1d4ed8', '#facc15'], // EU / Sweden
          ['#0284c7', '#ffffff'], // Expo '98 Ocean Blue
          ['#dc2626', '#facc15'], // Spain
          ['#16a34a', '#facc15'], // Brazil
          ['#1d4ed8', '#ef4444'], // France / UK
          ['#0f766e', '#ffffff'], // Atlantic Nations
          ['#eab308', '#dc2626'], // Angola / Cabo Verde
          ['#0284c7', '#16a34a'], // Mozambique / Timor
          ['#e11d48', '#ffffff']  // Japan / Switzerland
        ];
        const [c1, c2] = palettes[(struct.flagIndex || 0) % palettes.length];
        const fw = 24 * sc;
        const fh = Math.max(7, Math.abs(botP.y - topP.y));
        const wave = Math.sin(animTime * 4.2 + (struct.flagIndex || 0) * 0.9) * 3.5 * sc;
        ctx.save();
        ctx.fillStyle = shadeColor(c1, 1, isEvening);
        ctx.beginPath();
        ctx.moveTo(topP.x, topP.y);
        ctx.quadraticCurveTo(topP.x + fw * 0.5, topP.y + wave, topP.x + fw, topP.y - wave * 0.5);
        ctx.lineTo(topP.x + fw, topP.y + fh * 0.52 - wave * 0.5);
        ctx.quadraticCurveTo(topP.x + fw * 0.5, topP.y + fh * 0.52 + wave, topP.x, topP.y + fh * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shadeColor(c2, 1, isEvening);
        ctx.beginPath();
        ctx.moveTo(topP.x, topP.y + fh * 0.5);
        ctx.quadraticCurveTo(topP.x + fw * 0.5, topP.y + fh * 0.5 + wave, topP.x + fw, topP.y + fh * 0.5 - wave * 0.5);
        ctx.lineTo(topP.x + fw, topP.y + fh - wave * 0.5);
        ctx.quadraticCurveTo(topP.x + fw * 0.5, topP.y + fh + wave, topP.x, topP.y + fh);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      return;
    }

    if (struct.type === 'lynx-sculpture') {
      // Bordalo II iconic colorful upcycled-art Iberian Lynx (Lince Iberico) on limestone plinth
      const x0 = struct.x;
      const y0 = struct.y;
      const x1 = struct.x + (struct.w || 34);
      const y1 = struct.y + (struct.h || 24);
      const cx = (x0 + x1) * 0.5;
      const cy = (y0 + y1) * 0.5;
      const z0 = gz;
      const z1 = gz + 8;
      const plinthTop = isEvening ? '#475569' : '#d6cfc2';
      const plinthSide = isEvening ? '#334155' : '#b8afa0';
      const plinthDark = isEvening ? '#1e293b' : '#a89f91';
      this.drawPoly3D(ctx, cam, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], plinthSide, '#475569', 0.8);
      this.drawPoly3D(ctx, cam, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], plinthSide, '#475569', 0.8);
      this.drawPoly3D(ctx, cam, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], plinthDark, '#475569', 0.8);
      this.drawPoly3D(ctx, cam, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], plinthDark, '#475569', 0.8);
      this.drawPoly3D(ctx, cam, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], plinthTop, '#475569', 0.8);
      const baseP = this.projectWorldPt(cam, cx, cy, gz + 8);
      const headP = this.projectWorldPt(cam, cx, cy, gz + 44);
      if (baseP && headP && baseP.cz > 16 && baseP.cz < 840) {
        const sc = clamp((baseP.y - headP.y) / 36, 0.08, 12);
        ctx.save();
        // Multi-colored geometric upcycled-art torso (orange, teal, magenta, gold)
        ctx.fillStyle = shadeColor('#f97316', 1, isEvening);
        ctx.beginPath();
        ctx.ellipse(baseP.x, (baseP.y + headP.y) * 0.54, 15 * sc, 17 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = shadeColor('#06b6d4', 1, isEvening);
        ctx.fillRect(baseP.x - 10 * sc, (baseP.y + headP.y) * 0.48, 9 * sc, 11 * sc);
        ctx.fillStyle = shadeColor('#ec4899', 1, isEvening);
        ctx.fillRect(baseP.x + 2 * sc, (baseP.y + headP.y) * 0.56, 8 * sc, 9 * sc);
        // Sculpted Iberian Lynx head with iconic tufted pointed ears
        ctx.fillStyle = shadeColor('#f59e0b', 1, isEvening);
        ctx.beginPath();
        ctx.arc(headP.x, headP.y + 4 * sc, 10.5 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = shadeColor('#0f766e', 1, isEvening);
        ctx.beginPath();
        ctx.moveTo(headP.x - 9 * sc, headP.y - 2 * sc);
        ctx.lineTo(headP.x - 12 * sc, headP.y - 14 * sc);
        ctx.lineTo(headP.x - 2 * sc, headP.y - 6 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(headP.x + 9 * sc, headP.y - 2 * sc);
        ctx.lineTo(headP.x + 12 * sc, headP.y - 14 * sc);
        ctx.lineTo(headP.x + 2 * sc, headP.y - 6 * sc);
        ctx.closePath();
        ctx.fill();
        // Expressive bright emerald/gold eyes
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(headP.x - 3.8 * sc, headP.y + 2 * sc, 2.1 * sc, 0, Math.PI * 2);
        ctx.arc(headP.x + 3.8 * sc, headP.y + 2 * sc, 2.1 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return;
    }

    if (struct.type === 'tagides-fountain') {
      // Joao Cutileiro's "As Tagides" (1998) — sculpted Lioz stone river nymphs rising from turquoise reflecting pool
      const r = struct.radius || 20;
      const poolPts = [];
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        poolPts.push([struct.x + Math.cos(a) * r, struct.y + Math.sin(a) * r, gz + 0.5]);
      }
      this.drawPoly3D(ctx, cam, poolPts, isEvening ? '#0c4a6e' : '#0ea5e9', '#bae6fd', 1.4);
      // Three stone Tagus nymph figures + shimmering water arcs
      for (const [ox, oy, h] of [[-7, -4, 28], [6, 3, 25], [-1, 7, 22]]) {
        this.drawLine3D(ctx, cam, [struct.x + ox, struct.y + oy, gz + 0.6], [struct.x + ox, struct.y + oy, gz + h], isEvening ? '#cbd5e1' : '#f5f0e6', 5.2);
        const neckP = this.projectWorldPt(cam, struct.x + ox, struct.y + oy, gz + h);
        const tipP = this.projectWorldPt(cam, struct.x + ox, struct.y + oy, gz + h + 3.5);
        if (neckP && tipP && tipP.cz > 16 && tipP.cz < 720) {
          const headR = clamp(Math.abs(neckP.y - tipP.y) * 1.15, 1.5, 42);
          ctx.fillStyle = isEvening ? '#e2e8f0' : '#faf7f0';
          ctx.beginPath();
          ctx.arc(tipP.x, tipP.y, headR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return;
    }

    if (struct.type === 'shade-canopy') {
      // Iconic Expo '98 curved golden-ochre / terracotta tensile fabric shade sails (DSCF0662.JPG)
      // suspended from white branching steel masts + blue-and-yellow striped concrete benches below!
      const x0 = struct.x;
      const y0 = struct.y;
      const x1 = struct.x + (struct.w || 68);
      const y1 = struct.y + (struct.h || 22);
      const xm = (x0 + x1) * 0.5;
      const ym = (y0 + y1) * 0.5;
      const h = 44;
      const postCol = isEvening ? '#cbd5e1' : '#f8fafc';
      for (const [px, py] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
        this.drawLine3D(ctx, cam, [px, py, gz], [px, py, gz + h], postCol, 2.8);
      }
      // Sculpted hyperbolic-paraboloid terracotta/ochre tensile fabric sail
      this.drawPoly3D(ctx, cam, [[x0 - 4, y0 - 4, gz + h], [xm, ym, gz + h + 11], [x1 + 4, y0 - 4, gz + h]], isEvening ? '#a16232' : '#c8803c', '#f8fafc', 1.1);
      this.drawPoly3D(ctx, cam, [[x0 - 4, y1 + 4, gz + h], [xm, ym, gz + h + 11], [x1 + 4, y1 + 4, gz + h]], isEvening ? '#b06d38' : '#d99552', '#f8fafc', 1.1);
      this.drawPoly3D(ctx, cam, [[x0 - 4, y0 - 4, gz + h], [xm, ym, gz + h + 11], [x0 - 4, y1 + 4, gz + h]], isEvening ? '#8f552a' : '#ba7434', '#f8fafc', 1.0);
      this.drawPoly3D(ctx, cam, [[x1 + 4, y0 - 4, gz + h], [xm, ym, gz + h + 11], [x1 + 4, y1 + 4, gz + h]], isEvening ? '#8f552a' : '#ba7434', '#f8fafc', 1.0);
      // Dark internal tension fabric rib lines radiating from center peak
      for (const [px, py] of [[x0 - 4, y0 - 4], [x1 + 4, y0 - 4], [x1 + 4, y1 + 4], [x0 - 4, y1 + 4]]) {
        this.drawLine3D(ctx, cam, [xm, ym, gz + h + 11.2], [px, py, gz + h + 0.3], 'rgba(120, 53, 15, 0.55)', 1.2);
      }
      // Signature blue-and-yellow striped Expo '98 bench sitting cleanly beneath the sail
      const bx0 = xm - 14;
      const bx1 = xm + 14;
      const bz = gz + 0.5;
      for (let si = 0; si < 6; si += 1) {
        const sx0 = bx0 + ((bx1 - bx0) * si) / 6;
        const sx1 = bx0 + ((bx1 - bx0) * (si + 1)) / 6;
        const col = si % 2 === 0 ? '#1d4ed8' : '#facc15';
        this.drawPoly3D(ctx, cam, [[sx0, ym - 4, bz], [sx1, ym - 4, bz], [sx1, ym - 4, bz + 9], [sx0, ym - 4, bz + 9]], col);
        this.drawPoly3D(ctx, cam, [[sx0, ym + 4, bz], [sx1, ym + 4, bz], [sx1, ym + 4, bz + 9], [sx0, ym + 4, bz + 9]], col);
      }
      this.drawPoly3D(ctx, cam, [[bx0, ym - 4, bz + 9], [bx1, ym - 4, bz + 9], [bx1, ym + 4, bz + 9], [bx0, ym + 4, bz + 9]], '#f8fafc', '#1e3a8a', 0.9);
    }
  }

  /**
   * Render Greater Lisboa Outdoor Parks, Marques de Pombal / Parque Eduardo VII, and Sete Rios Jardim Zoologico in 3D:
   * - Monumento ao Marques de Pombal (36m Lioz limestone column + bronze Pombal & lion at the rotunda)
   * - Parque Eduardo VII sculpted geometric boxwood parterres, Estufa Fria lathhouse dome & summit twin columns + Portuguese flag
   * - Jardim Zoologico de Lisboa (Sete Rios): 3D Giraffes, Elephants, Flamingo lagoon, Dolphin Bay & gliding overhead Teleferico cable cars!
   */
  drawOuterParkStructure3D(ctx, cam, struct, isEvening, animTime = 0) {
    const sx = Number.isFinite(struct.x) ? struct.x : 0;
    const sy = Number.isFinite(struct.y) ? struct.y : 0;
    const gz = getTerrainElevation(sx, sy);

    if (struct.type === 'pombal-column') {
      // Monumental 36-meter Praca do Marques de Pombal Rotunda Column with Bronze Lion & Statesman!
      const r = struct.radius || 22;
      const basePts = [];
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        basePts.push([sx + Math.cos(a) * (r + 12), sy + Math.sin(a) * (r + 12), gz + 1.2]);
      }
      this.drawPoly3D(ctx, cam, basePts, isEvening ? '#14532d' : '#16a34a', '#f5efe2', 1.5);
      // Stepped Lioz limestone pedestal + tall fluted monument shaft
      const drawPrism = (hw, z0, z1, col, darkCol) => {
        if (cam.camY >= sy - hw) this.drawPoly3D(ctx, cam, [[sx - hw, sy + hw, z0], [sx + hw, sy + hw, z0], [sx + hw, sy + hw, z1], [sx - hw, sy + hw, z1]], col, '#64748b', 1);
        if (cam.camY <= sy + hw) this.drawPoly3D(ctx, cam, [[sx + hw, sy - hw, z0], [sx - hw, sy - hw, z0], [sx - hw, sy - hw, z1], [sx + hw, sy - hw, z1]], darkCol, '#64748b', 1);
        if (cam.camX <= sx + hw) this.drawPoly3D(ctx, cam, [[sx - hw, sy - hw, z0], [sx - hw, sy + hw, z0], [sx - hw, sy + hw, z1], [sx - hw, sy - hw, z1]], darkCol, '#64748b', 1);
        if (cam.camX >= sx - hw) this.drawPoly3D(ctx, cam, [[sx + hw, sy + hw, z0], [sx + hw, sy - hw, z0], [sx + hw, sy - hw, z1], [sx + hw, sy + hw, z1]], col, '#64748b', 1);
      };
      const stoneMain = shadeColor('#f5efe2', 1, isEvening);
      const stoneSide = shadeColor('#d6cfc2', 1, isEvening);
      drawPrism(18, gz + 1, gz + 26, stoneMain, stoneSide);
      drawPrism(10.5, gz + 26, gz + 124, stoneMain, stoneSide);
      drawPrism(13.5, gz + 124, gz + 132, stoneMain, stoneSide);
      // Bronze statue of Marques de Pombal beside his bronze lion atop the capital
      const topP = this.projectWorldPt(cam, sx, sy, gz + 132);
      const headP = this.projectWorldPt(cam, sx, sy, gz + 158);
      if (topP && headP && topP.cz > 16 && topP.cz < 1100) {
        const sc = clamp((topP.y - headP.y) / 26, 0.08, 12);
        ctx.save();
        ctx.fillStyle = '#365347';
        ctx.fillRect(topP.x - 5 * sc, headP.y + 4 * sc, 7 * sc, Math.max(6, topP.y - headP.y - 4 * sc));
        ctx.beginPath();
        ctx.arc(topP.x - 1.5 * sc, headP.y + 2 * sc, 3.4 * sc, 0, Math.PI * 2);
        ctx.fill();
        // Bronze lion standing beside Marques de Pombal
        ctx.fillStyle = '#785616';
        ctx.beginPath();
        ctx.ellipse(topP.x + 7 * sc, topP.y - 5 * sc, 6.5 * sc, 4 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(topP.x + 11 * sc, topP.y - 8 * sc, 3.5 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return;
    }

    if (struct.type === 'boxwood-parterre') {
      // Sculpted geometric boxwood parterre hedge block in Parque Eduardo VII (designed by Keil do Amaral!)
      const x0 = sx;
      const y0 = sy;
      const x1 = sx + (struct.w || 110);
      const y1 = sy + (struct.h || 72);
      const z0 = getTerrainElevation((x0 + x1) * 0.5, (y0 + y1) * 0.5);
      const z1 = z0 + 13;
      const hedgeTop = shadeColor('#22c55e', 0.86, isEvening);
      const hedgeSide = shadeColor('#15803d', 0.92, isEvening);
      this.drawPoly3D(ctx, cam, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], hedgeSide, '#14532d', 1);
      this.drawPoly3D(ctx, cam, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], hedgeSide, '#14532d', 1);
      this.drawPoly3D(ctx, cam, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], hedgeSide, '#14532d', 1);
      this.drawPoly3D(ctx, cam, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], hedgeTop, '#bbf7d0', 1.1);
      // Inner geometric spiral gravel rib on top of the clipped boxwood hedge
      this.drawPoly3D(
        ctx, cam,
        [[x0 + 18, y0 + 14, z1 + 0.4], [x1 - 18, y0 + 14, z1 + 0.4], [x1 - 18, y1 - 14, z1 + 0.4], [x0 + 18, y1 - 14, z1 + 0.4]],
        shadeColor('#166534', 0.95, isEvening),
        '#dcfce7',
        1.0
      );
      return;
    }

    if (struct.type === 'park-summit-pillar') {
      // Monumental Twin Limestone Columns & Giant Fluttering Portuguese Flag crowning Parque Eduardo VII!
      this.drawLine3D(ctx, cam, [sx, sy, gz], [sx, sy, gz + 118], isEvening ? '#cbd5e1' : '#f5efe2', 7.5);
      if (struct.flag) {
        this.drawLine3D(ctx, cam, [sx - 60, sy, gz], [sx - 60, sy, gz + 148], '#e2e8f0', 3.0);
        const fTop = this.projectWorldPt(cam, sx - 60, sy, gz + 146);
        const fBot = this.projectWorldPt(cam, sx - 60, sy, gz + 120);
        if (fTop && fBot && fTop.cz < 1100) {
          const sc = clamp(this.focal / fTop.cz, 0.3, 1.5);
          const fw = 38 * sc;
          const fh = Math.max(10, Math.abs(fBot.y - fTop.y));
          const wave = Math.sin(animTime * 3.8) * 4 * sc;
          ctx.save();
          ctx.fillStyle = '#15803d';
          ctx.fillRect(fTop.x, fTop.y, fw * 0.38, fh);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(fTop.x + fw * 0.38, fTop.y + wave * 0.3, fw * 0.62, fh);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(fTop.x + fw * 0.38, fTop.y + fh * 0.5, Math.max(2.5, 4.5 * sc), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      return;
    }

    if (struct.type === 'estufa-conservatory') {
      // Estufa Fria Curved Wooden-Slat Botanical Lathhouse Dome inside Parque Eduardo VII
      const x0 = sx;
      const y0 = sy;
      const x1 = sx + (struct.w || 136);
      const y1 = sy + (struct.h || 86);
      const z0 = getTerrainElevation((x0 + x1) * 0.5, (y0 + y1) * 0.5);
      this.drawPoly3D(ctx, cam, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], '#14532d');
      this.drawPoly3D(ctx, cam, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z0 + 38], [x0, y1, z0 + 38]], isEvening ? 'rgba(34, 197, 94, 0.45)' : 'rgba(187, 247, 208, 0.72)', '#166534', 1.4);
      this.drawPoly3D(ctx, cam, [[x0 + 12, y0 + 10, z0 + 38], [x1 - 12, y0 + 10, z0 + 38], [x1 - 12, y1 - 10, z0 + 54], [x0 + 12, y1 - 10, z0 + 54]], isEvening ? 'rgba(74, 222, 128, 0.5)' : 'rgba(220, 252, 231, 0.85)', '#15803d', 1.3);
      for (let lx = x0 + 16; lx < x1 - 10; lx += 20) {
        this.drawLine3D(ctx, cam, [lx, y1, z0], [lx, y1, z0 + 38], '#78350f', 1.5);
      }
      return;
    }

    if (struct.type === 'zoo-teleferico') {
      // Rendered live from state.cableCars via drawCableCarLine3D so cabins are boardable and synced
      return;
    }

    if (struct.type === 'zoo-giraffe') {
      // 3D Angolan Giraffe inside Jardim Zoologico Savanna Enclosure (long spotted neck, ossicones & gentle browsing sway!)
      const scMul = struct.scale || 1;
      const footP = this.projectWorldPt(cam, sx, sy, gz);
      const headP = this.projectWorldPt(cam, sx + Math.sin(animTime * 1.4 + (struct.phase || 0)) * 4, sy, gz + 54 * scMul);
      if (footP && headP && footP.cz < 1050) {
        const sc = clamp((this.focal / footP.cz) * scMul, 0.32, 1.6);
        ctx.save();
        // Slender legs
        ctx.strokeStyle = shadeColor('#d97706', 1, isEvening);
        ctx.lineWidth = Math.max(1.6, 2.8 * sc);
        for (const lx of [-8, -3, 4, 9]) {
          ctx.beginPath();
          ctx.moveTo(footP.x + lx * sc, footP.y);
          ctx.lineTo(footP.x + lx * 0.7 * sc, footP.y - 20 * sc);
          ctx.stroke();
        }
        // Spotted golden-ochre body
        ctx.fillStyle = shadeColor('#f59e0b', 1, isEvening);
        ctx.beginPath();
        ctx.ellipse(footP.x, footP.y - 22 * sc, 13 * sc, 7.5 * sc, -0.1, 0, Math.PI * 2);
        ctx.fill();
        // Tall graceful giraffe neck reaching up to headP
        ctx.strokeStyle = shadeColor('#f59e0b', 1, isEvening);
        ctx.lineWidth = Math.max(3, 6.2 * sc);
        ctx.beginPath();
        ctx.moveTo(footP.x + 8 * sc, footP.y - 25 * sc);
        ctx.lineTo(headP.x, headP.y + 4 * sc);
        ctx.stroke();
        // Chestnut giraffe coat spots
        ctx.fillStyle = shadeColor('#78350f', 1, isEvening);
        for (const [ox, oy] of [[-5, -22], [2, -21], [7, -24], [9, -33], [10, -41]]) {
          ctx.beginPath();
          ctx.arc(footP.x + ox * sc, footP.y + oy * sc, Math.max(1.2, 2.2 * sc), 0, Math.PI * 2);
          ctx.fill();
        }
        // Giraffe head & twin ossicone horns
        ctx.fillStyle = shadeColor('#fbbf24', 1, isEvening);
        ctx.beginPath();
        ctx.ellipse(headP.x + 3 * sc, headP.y + 2 * sc, 5.5 * sc, 3.2 * sc, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = Math.max(1, 1.5 * sc);
        ctx.beginPath();
        ctx.moveTo(headP.x, headP.y);
        ctx.lineTo(headP.x - 1 * sc, headP.y - 4.5 * sc);
        ctx.moveTo(headP.x + 2.5 * sc, headP.y);
        ctx.lineTo(headP.x + 3 * sc, headP.y - 4.5 * sc);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    if (struct.type === 'zoo-elephant') {
      // 3D African Elephant inside Sete Rios Zoo (slate-grey body, flapping ears, ivory tusks & swaying trunk!)
      const scMul = struct.scale || 1;
      const footP = this.projectWorldPt(cam, sx, sy, gz);
      const backP = this.projectWorldPt(cam, sx, sy, gz + 34 * scMul);
      if (footP && backP && footP.cz < 1050) {
        const sc = clamp((this.focal / footP.cz) * scMul, 0.32, 1.6);
        const trunkSway = Math.sin(animTime * 1.8 + (struct.phase || 0)) * 4 * sc;
        ctx.save();
        ctx.fillStyle = shadeColor('#64748b', 1, isEvening);
        for (const lx of [-10, -4, 4, 10]) {
          ctx.fillRect(footP.x + lx * sc - 2.5 * sc, footP.y - 14 * sc, 5 * sc, 14 * sc);
        }
        ctx.beginPath();
        ctx.ellipse(footP.x, footP.y - 19 * sc, 17 * sc, 12 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        // Large ear & head
        ctx.fillStyle = shadeColor('#475569', 1, isEvening);
        ctx.beginPath();
        ctx.ellipse(footP.x + 11 * sc, footP.y - 21 * sc, 6.5 * sc, 9 * sc, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = shadeColor('#64748b', 1, isEvening);
        ctx.beginPath();
        ctx.arc(footP.x + 17 * sc, footP.y - 21 * sc, 7.5 * sc, 0, Math.PI * 2);
        ctx.fill();
        // Sweeping trunk & white ivory tusk
        ctx.strokeStyle = shadeColor('#64748b', 1, isEvening);
        ctx.lineWidth = Math.max(2, 4 * sc);
        ctx.beginPath();
        ctx.moveTo(footP.x + 22 * sc, footP.y - 19 * sc);
        ctx.quadraticCurveTo(footP.x + 27 * sc, footP.y - 10 * sc, footP.x + 24 * sc + trunkSway, footP.y - 3 * sc);
        ctx.stroke();
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = Math.max(1.2, 2.1 * sc);
        ctx.beginPath();
        ctx.moveTo(footP.x + 20 * sc, footP.y - 17 * sc);
        ctx.lineTo(footP.x + 26 * sc, footP.y - 14 * sc);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    if (struct.type === 'zoo-flamingos' || struct.type === 'zoo-dolphin-pool' || struct.type === 'park-fountain-jet') {
      const r = struct.radius || 28;
      const poolPts = [];
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        poolPts.push([sx + Math.cos(a) * r, sy + Math.sin(a) * r, gz + 0.45]);
      }
      this.drawPoly3D(ctx, cam, poolPts, isEvening ? '#0c4a6e' : '#0ea5e9', '#bae6fd', 1.4);

      const centerP = this.projectWorldPt(cam, sx, sy, gz + 1);
      if (!centerP || centerP.cz > 980) return;
      const sc = clamp(this.focal / centerP.cz, 0.32, 1.5);
      ctx.save();
      if (struct.type === 'zoo-flamingos') {
        // Coral-pink flamingos wading in the Sete Rios entrance lagoon
        for (const [ox, oy] of [[-12, -3], [-3, 4], [7, -2], [14, 3]]) {
          const fx = centerP.x + ox * sc;
          const fy = centerP.y + oy * sc;
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = Math.max(1, 1.4 * sc);
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx, fy - 8 * sc);
          ctx.moveTo(fx + 2 * sc, fy - 8 * sc);
          ctx.quadraticCurveTo(fx + 5 * sc, fy - 15 * sc, fx + 3 * sc, fy - 17 * sc);
          ctx.stroke();
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.ellipse(fx, fy - 9 * sc, 4.5 * sc, 2.6 * sc, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (struct.type === 'zoo-dolphin-pool') {
        // Animated leaping bottle-nose dolphin in Baia dos Golfinhos!
        const phase = (animTime * 1.35) % (Math.PI * 2);
        const arcX = centerP.x + Math.cos(phase) * 16 * sc;
        const arcY = centerP.y - Math.abs(Math.sin(phase)) * 22 * sc;
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(arcX, arcY, 8.5 * sc, 3.6 * sc, -Math.cos(phase) * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Sparkling vertical park fountain plume (Gulbenkian, Campo Grande, Belem Praca do Imperio)
        const jetH = (18 + Math.sin(animTime * 3.2) * 4) * sc;
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
        ctx.lineWidth = Math.max(2, 3.6 * sc);
        ctx.beginPath();
        ctx.moveTo(centerP.x, centerP.y);
        ctx.lineTo(centerP.x, centerP.y - jetH);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (struct.type === 'areeiro-rotunda') {
      // Praca Francisco Sa Carneiro (Areeiro) Roundabout & Monumento a Francisco Sa Carneiro by Gustavo Bastos (IMG_1203.JPG, IMG_1204.JPG)
      const r = struct.radius || 52;
      // 1. Lush circular grass roundabout island with pale Lioz stone curbing & red/white barrier dashes
      const grassPts = [];
      const curbPts = [];
      for (let i = 0; i < 18; i += 1) {
        const a = (i / 18) * Math.PI * 2;
        grassPts.push([sx + Math.cos(a) * r, sy + Math.sin(a) * r, gz + 0.45]);
        curbPts.push([sx + Math.cos(a) * (r + 3.2), sy + Math.sin(a) * (r + 3.2), gz + 0.35]);
      }
      this.drawPoly3D(ctx, cam, curbPts, isEvening ? '#475569' : '#d6cfc2', '#94a3b8', 1.2);
      this.drawPoly3D(ctx, cam, grassPts, isEvening ? '#1a4731' : '#5e8438', '#4d6f2c', 1.0);
      // Subtle red-and-white temporary roundabout curb segments matching IMG_1203.JPG
      for (let i = 0; i < 18; i += 1) {
        const a0 = (i / 18) * Math.PI * 2;
        const a1 = ((i + 0.72) / 18) * Math.PI * 2;
        this.drawLine3D(
          ctx,
          cam,
          [sx + Math.cos(a0) * (r + 3.2), sy + Math.sin(a0) * (r + 3.2), gz + 2.2],
          [sx + Math.cos(a1) * (r + 3.2), sy + Math.sin(a1) * (r + 3.2), gz + 2.2],
          i % 2 === 0 ? '#dc2626' : '#f8fafc',
          2.8
        );
      }

      // 2. Stepped 3-tier circular white Lioz limestone pedestal
      const drawCylTier = (tr, z0, z1, col, darkCol) => {
        const topPts = [];
        const botPts = [];
        for (let i = 0; i < 12; i += 1) {
          const a = (i / 12) * Math.PI * 2;
          botPts.push([sx + Math.cos(a) * tr, sy + Math.sin(a) * tr, z0]);
          topPts.push([sx + Math.cos(a) * tr, sy + Math.sin(a) * tr, z1]);
        }
        for (let i = 0; i < 12; i += 1) {
          const j = (i + 1) % 12;
          this.drawPoly3D(ctx, cam, [botPts[i], botPts[j], topPts[j], topPts[i]], i % 2 === 0 ? col : darkCol, '#94a3b8', 0.45);
        }
        this.drawPoly3D(ctx, cam, topPts, col, '#cbd5e1', 0.7);
      };
      const limMain = isEvening ? '#cbd5e1' : '#f0ece2';
      const limSide = isEvening ? '#94a3b8' : '#d5cfc2';
      drawCylTier(20, gz + 0.5, gz + 4.2, limMain, limSide);
      drawCylTier(15.5, gz + 4.2, gz + 7.8, limMain, limSide);
      drawCylTier(12.2, gz + 7.8, gz + 30, limMain, limSide);

      // 3. Sculptural curved white limestone sweeping tail base extending west (IMG_1203.JPG)
      this.drawPoly3D(ctx, cam, [[sx - 24, sy - 5, gz + 5], [sx - 8, sy - 5, gz + 5], [sx - 8, sy - 5, gz + 16], [sx - 18, sy - 5, gz + 13]], limSide, '#94a3b8', 0.8);
      this.drawPoly3D(ctx, cam, [[sx - 24, sy + 5, gz + 5], [sx - 8, sy + 5, gz + 5], [sx - 8, sy + 5, gz + 16], [sx - 18, sy + 5, gz + 13]], limMain, '#94a3b8', 0.8);
      this.drawPoly3D(ctx, cam, [[sx - 18, sy - 5, gz + 13], [sx - 8, sy - 5, gz + 16], [sx - 8, sy - 5, gz + 34], [sx - 12, sy - 5, gz + 34]], limSide, '#94a3b8', 0.8);
      this.drawPoly3D(ctx, cam, [[sx - 18, sy + 5, gz + 13], [sx - 8, sy + 5, gz + 16], [sx - 8, sy + 5, gz + 34], [sx - 12, sy + 5, gz + 34]], limMain, '#94a3b8', 0.8);

      // 4. Tall twin vertical white limestone fins flanking recessed carved allegorical relief panel
      const drawSlab = (x0, x1, y0, y1, z0, z1, front, side) => {
        this.drawPoly3D(ctx, cam, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], front, '#94a3b8', 0.7);
        this.drawPoly3D(ctx, cam, [[x1, y0, z0], [x0, y0, z0], [x0, y0, z1], [x1, y0, z1]], side, '#94a3b8', 0.7);
        this.drawPoly3D(ctx, cam, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], side, '#94a3b8', 0.6);
        this.drawPoly3D(ctx, cam, [[x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [x1, y1, z1]], side, '#94a3b8', 0.6);
        this.drawPoly3D(ctx, cam, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], front, '#94a3b8', 0.6);
      };
      // Left & right sculpted vertical pylon blades
      drawSlab(sx - 10, sx - 4.5, sy - 6.5, sy + 6.5, gz + 29, gz + 76, limMain, limSide);
      drawSlab(sx + 4.5, sx + 10, sy - 6.5, sy + 6.5, gz + 29, gz + 76, limMain, limSide);
      // Recessed central grey-stone allegorical relief panel between the twin fins
      drawSlab(sx - 4.5, sx + 4.5, sy - 4.2, sy + 4.2, gz + 31, gz + 64, '#9ca3af', '#6b7280');

      // 5. Prominent dark-bronze portrait bust of Francisco Sa Carneiro & engraved bronze dedication plaque
      const bustBaseP = this.projectWorldPt(cam, sx, sy + 12.6, gz + 20);
      const bustTopP = this.projectWorldPt(cam, sx, sy + 12.6, gz + 31);
      if (bustBaseP && bustTopP && bustBaseP.cz > 16 && bustBaseP.cz < 900) {
        const sc = clamp((bustBaseP.y - bustTopP.y) / 11, 0.08, 12);
        ctx.save();
        ctx.fillStyle = '#292524';
        ctx.beginPath();
        ctx.ellipse(bustBaseP.x, bustBaseP.y - 4.5 * sc, 5.2 * sc, 5.8 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#57534e';
        ctx.beginPath();
        ctx.arc(bustBaseP.x - 1.2 * sc, bustBaseP.y - 6.0 * sc, 1.8 * sc, 0, Math.PI * 2);
        ctx.fill();
        // Engraved plaque below bust
        ctx.fillStyle = '#44403c';
        ctx.fillRect(bustBaseP.x - 6 * sc, bustBaseP.y + 4 * sc, 12 * sc, 6.5 * sc);
        ctx.restore();
      }
      return;
    }

    if (struct.type === 'sala-thai') {
      // Pavilhao Sala Thai in Jardim Vasco da Gama, Belem (DSCF1164.JPG & DSCF1165.JPG):
      // Raised 2-step grey granite plinth, ornate black-and-gold slender columns, emerald-green & gold
      // balustrade railings, bright terracotta-orange tiled tiered gable roof with white bargeboards,
      // gilded swan-tail chofa finials, and triangular filigree pediment with circular royal emblem!
      const hw = (struct.w || 68) * 0.5;
      const hd = (struct.h || 52) * 0.5;
      const x0 = sx - hw;
      const x1 = sx + hw;
      const y0 = sy - hd;
      const y1 = sy + hd;
      // 2-step grey granite base plinth
      this.drawPoly3D(ctx, cam, [[x0 - 4, y0 - 4, gz], [x1 + 4, y0 - 4, gz], [x1 + 4, y1 + 4, gz], [x0 - 4, y1 + 4, gz]], '#9ca3af', '#475569', 1.1);
      this.drawPoly3D(ctx, cam, [[x0, y0, gz + 7], [x1, y0, gz + 7], [x1, y1, gz + 7], [x0, y1, gz + 7]], '#cbd5e1', '#475569', 1.0);
      this.drawPoly3D(ctx, cam, [[x0, y1, gz], [x1, y1, gz], [x1, y1, gz + 7], [x0, y1, gz + 7]], '#6b7280', '#334155', 0.9);
      this.drawPoly3D(ctx, cam, [[x0 - 4, y1 + 4, gz], [x1 + 4, y1 + 4, gz], [x1 + 4, y1 + 4, gz + 3.5], [x0 - 4, y1 + 4, gz + 3.5]], '#9ca3af', '#334155', 0.8);

      // Emerald-green & gold balustrade railings around sides (leaving central front stair opening)
      for (const [rx0, rx1] of [[x0 + 2, sx - 12], [sx + 12, x1 - 2]]) {
        this.drawPoly3D(ctx, cam, [[rx0, y1 - 1, gz + 7], [rx1, y1 - 1, gz + 7], [rx1, y1 - 1, gz + 17], [rx0, y1 - 1, gz + 17]], '#14532d', '#facc15', 1.4);
        this.drawLine3D(ctx, cam, [rx0, y1 - 0.8, gz + 17], [rx1, y1 - 0.8, gz + 17], '#eab308', 2.4);
      }
      this.drawPoly3D(ctx, cam, [[x0 + 1, y0 + 2, gz + 7], [x0 + 1, y1 - 2, gz + 7], [x0 + 1, y1 - 2, gz + 17], [x0 + 1, y0 + 2, gz + 17]], '#14532d', '#facc15', 1.3);
      this.drawPoly3D(ctx, cam, [[x1 - 1, y0 + 2, gz + 7], [x1 - 1, y1 - 2, gz + 7], [x1 - 1, y1 - 2, gz + 17], [x1 - 1, y0 + 2, gz + 17]], '#14532d', '#facc15', 1.3);

      // Four slender black-and-gold carved columns supporting the golden eaves
      for (const [cxP, cyP] of [[x0 + 4, y0 + 4], [x1 - 4, y0 + 4], [x0 + 4, y1 - 4], [x1 - 4, y1 - 4], [sx - 12, y1 - 4], [sx + 12, y1 - 4]]) {
        this.drawLine3D(ctx, cam, [cxP, cyP, gz + 7], [cxP, cyP, gz + 48], '#1c1917', 3.4);
        this.drawLine3D(ctx, cam, [cxP, cyP, gz + 18], [cxP, cyP, gz + 44], '#eab308', 1.3);
      }
      // Golden carved archway lintel beams
      this.drawLine3D(ctx, cam, [x0 + 2, y1 - 3, gz + 46], [x1 - 2, y1 - 3, gz + 46], '#facc15', 3.2);
      this.drawLine3D(ctx, cam, [x0 + 2, y0 + 3, gz + 46], [x1 - 2, y0 + 3, gz + 46], '#facc15', 3.0);

      // Vibrant terracotta-orange tiled tiered Thai gable roof with crisp white bargeboards
      this.drawPoly3D(ctx, cam, [[x0 - 8, y0 - 6, gz + 48], [x1 + 8, y0 - 6, gz + 48], [x1 + 4, sy, gz + 76], [x0 - 4, sy, gz + 76]], '#c2410c', '#f8fafc', 1.8);
      this.drawPoly3D(ctx, cam, [[x0 - 8, y1 + 6, gz + 48], [x1 + 8, y1 + 6, gz + 48], [x1 + 4, sy, gz + 76], [x0 - 4, sy, gz + 76]], '#ea580c', '#f8fafc', 1.8);
      // Higher central cross-gable front facing south
      this.drawPoly3D(ctx, cam, [[sx - 24, y1 + 10, gz + 48], [sx + 24, y1 + 10, gz + 48], [sx, y1 + 10, gz + 86]], '#fef9c3', '#eab308', 2.0);
      this.drawLine3D(ctx, cam, [sx - 26, y1 + 10.5, gz + 46], [sx, y1 + 10.5, gz + 88], '#f8fafc', 2.6);
      this.drawLine3D(ctx, cam, [sx + 26, y1 + 10.5, gz + 46], [sx, y1 + 10.5, gz + 88], '#f8fafc', 2.6);
      // Central royal circular emblem inside golden filigree pediment (DSCF1164)
      const embP = this.projectWorldPt(cam, sx, y1 + 11, gz + 64);
      if (embP && embP.cz < 900) {
        const er = clamp((7.5 * this.focal) / embP.cz, 3.5, 13);
        ctx.save();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(embP.x, embP.y, er, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = Math.max(1.2, 2.0);
        ctx.stroke();
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(embP.x, embP.y, er * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(embP.x + er * 0.12, embP.y - er * 0.1, er * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Upward-curving gilded swan-tail chofa finials at peaks and corners
      this.drawLine3D(ctx, cam, [sx, y1 + 10.5, gz + 86], [sx, y1 + 12, gz + 98], '#facc15', 2.8);
      for (const [fx, fy] of [[x0 - 8, y1 + 6], [x1 + 8, y1 + 6], [x0 - 8, y0 - 6], [x1 + 8, y0 - 6]]) {
        this.drawLine3D(ctx, cam, [fx, fy, gz + 48], [fx + (fx < sx ? -3 : 3), fy, gz + 57], '#facc15', 2.2);
      }
      return;
    }

    if (struct.type === 'rosa-dos-ventos') {
      // Inlaid black-and-white marble Rosa dos Ventos (Compass Rose) plaza mosaic in front of Padrao dos Descobrimentos
      const r = struct.radius || 24;
      const outer = [];
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * Math.PI * 2;
        outer.push([sx + Math.cos(a) * r, sy + Math.sin(a) * r, gz + 0.6]);
      }
      this.drawPoly3D(ctx, cam, outer, isEvening ? '#d6d3d1' : '#f8fafc', '#1e293b', 1.4);
      // 8-pointed nautical compass star
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const tipR = i % 2 === 0 ? r * 0.92 : r * 0.62;
        const aL = a - 0.19;
        const aR = a + 0.19;
        this.drawPoly3D(ctx, cam, [
          [sx, sy, gz + 0.8],
          [sx + Math.cos(aL) * (r * 0.25), sy + Math.sin(aL) * (r * 0.25), gz + 0.8],
          [sx + Math.cos(a) * tipR, sy + Math.sin(a) * tipR, gz + 0.8]
        ], i % 2 === 0 ? '#1e293b' : '#b45309');
        this.drawPoly3D(ctx, cam, [
          [sx, sy, gz + 0.8],
          [sx + Math.cos(a) * tipR, sy + Math.sin(a) * tipR, gz + 0.8],
          [sx + Math.cos(aR) * (r * 0.25), sy + Math.sin(aR) * (r * 0.25), gz + 0.8]
        ], i % 2 === 0 ? '#dc2626' : '#f1f5f9');
      }
      return;
    }

    if (struct.type === 'areeiro-oculus') {
      // Circular dark-glass gridded underground Metro Areeiro skylight oculus ringed in white Lioz limestone (IMG_1203.JPG lower-right)
      const r = struct.radius || 14;
      const curbPts = [];
      const glassPts = [];
      for (let i = 0; i < 14; i += 1) {
        const a = (i / 14) * Math.PI * 2;
        curbPts.push([sx + Math.cos(a) * (r + 3), sy + Math.sin(a) * (r + 3), gz + 2.2]);
        glassPts.push([sx + Math.cos(a) * r, sy + Math.sin(a) * r, gz + 2.4]);
      }
      this.drawPoly3D(ctx, cam, curbPts, isEvening ? '#64748b' : '#ebe5d8', '#94a3b8', 1.2);
      this.drawPoly3D(ctx, cam, glassPts, isEvening ? '#0f172a' : '#1e293b', '#94a3b8', 1.0);
      // Crisp metallic mullion grid lines across the dark glass oculus
      for (const off of [-6, 0, 6]) {
        const span = Math.sqrt(Math.max(0, r * r - off * off));
        this.drawLine3D(ctx, cam, [sx + off, sy - span, gz + 2.6], [sx + off, sy + span, gz + 2.6], '#64748b', 1.1);
        this.drawLine3D(ctx, cam, [sx - span, sy + off, gz + 2.6], [sx + span, sy + off, gz + 2.6], '#64748b', 1.1);
      }
      return;
    }
  }

  drawLocalCar3D(ctx, cam, car, isEvening) {
    const gz = getTerrainElevation(car.x, car.y);
    const dist = Math.hypot(car.x - cam.camX, car.y - cam.camY);
    if (dist > 950) return;

    const fx = Math.cos(car.heading || 0);
    const fy = Math.sin(car.heading || 0);
    const rx = -fy;
    const ry = fx;
    const halfL = 17;
    const halfW = 7.6;
    const pt = (l, w, z) => [car.x + fx * l + rx * w, car.y + fy * l + ry * w, gz + z];

    const isBlackGreenTaxi = car.isTaxi && car.taxiLivery === 'black-green';
    const bodyCol = shadeColor(car.color || (car.isTaxi ? '#111827' : '#cbd5e1'), 1.0, isEvening);
    const roofCol = isBlackGreenTaxi
      ? shadeColor('#5eead4', 1.0, isEvening)
      : shadeColor(car.color || '#f3ebd8', 1.05, isEvening);
    const winCol = isEvening ? '#1e293b' : '#334155';

    // Ground shadow
    this.drawPoly3D(ctx, cam, [pt(halfL + 1, -halfW - 1, 0.25), pt(halfL + 1, halfW + 1, 0.25), pt(-halfL - 1, halfW + 1, 0.25), pt(-halfL - 1, -halfW - 1, 0.25)], 'rgba(15, 23, 42, 0.32)');

    // Lower body box (z: 2.5 -> 10.5)
    const fl0 = pt(halfL, -halfW, 2.5);
    const fr0 = pt(halfL, halfW, 2.5);
    const br0 = pt(-halfL, halfW, 2.5);
    const bl0 = pt(-halfL, -halfW, 2.5);
    const fl1 = pt(halfL, -halfW, 10.5);
    const fr1 = pt(halfL, halfW, 10.5);
    const br1 = pt(-halfL, halfW, 10.5);
    const bl1 = pt(-halfL, -halfW, 10.5);
    const faces = [
      { pts: [fl0, fr0, fr1, fl1], mid: pt(halfL, 0, 6), isFront: true },
      { pts: [br0, bl0, bl1, br1], mid: pt(-halfL, 0, 6), isBack: true },
      { pts: [fr0, br0, br1, fr1], mid: pt(0, halfW, 6) },
      { pts: [bl0, fl0, fl1, bl1], mid: pt(0, -halfW, 6) },
      { pts: [fl1, fr1, br1, bl1], mid: pt(0, 0, 10.5) }
    ];
    faces.sort((a, b) => Math.hypot(b.mid[0] - cam.camX, b.mid[1] - cam.camY) - Math.hypot(a.mid[0] - cam.camX, a.mid[1] - cam.camY));
    for (const f of faces) {
      this.drawPoly3D(ctx, cam, f.pts, bodyCol, 'rgba(15,23,42,0.55)', 0.7);
      if (f.isFront && dist < 480) {
        const lh = this.projectWorldPt(cam, ...pt(halfL + 0.3, -halfW + 2.2, 7.2));
        const rh = this.projectWorldPt(cam, ...pt(halfL + 0.3, halfW - 2.2, 7.2));
        for (const hp of [lh, rh]) {
          if (hp && hp.cz > 12) {
            ctx.fillStyle = isEvening ? '#fef08a' : '#f8fafc';
            ctx.beginPath();
            ctx.arc(hp.x, hp.y, clamp((1.6 * this.focal) / hp.cz, 1, 3.8), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (f.isBack && dist < 480) {
        const lt = this.projectWorldPt(cam, ...pt(-halfL - 0.3, -halfW + 2.2, 7.2));
        const rt = this.projectWorldPt(cam, ...pt(-halfL - 0.3, halfW - 2.2, 7.2));
        for (const tp of [lt, rt]) {
          if (tp && tp.cz > 12) {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(tp.x, tp.y, clamp((1.5 * this.focal) / tp.cz, 1, 3.4), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // Cabin greenhouse (distinct seafoam-green roof for classic Lisbon black-and-green taxis, DSCF0585/DSCF0620!)
    const clF = 7.5;
    const clB = -9.5;
    const cw = 6.2;
    this.drawPoly3D(ctx, cam, [pt(clF, -cw, 10.5), pt(clF, cw, 10.5), pt(clF - 2.5, cw, 16.5), pt(clF - 2.5, -cw, 16.5)], winCol, roofCol, 0.7);
    this.drawPoly3D(ctx, cam, [pt(clB, cw, 10.5), pt(clB, -cw, 10.5), pt(clB + 2.2, -cw, 16.5), pt(clB + 2.2, cw, 16.5)], winCol, roofCol, 0.7);
    this.drawPoly3D(ctx, cam, [pt(clF, cw, 10.5), pt(clB, cw, 10.5), pt(clB + 2.2, cw, 16.5), pt(clF - 2.5, cw, 16.5)], winCol, roofCol, 0.7);
    this.drawPoly3D(ctx, cam, [pt(clB, -cw, 10.5), pt(clF, -cw, 10.5), pt(clF - 2.5, -cw, 16.5), pt(clB + 2.2, -cw, 16.5)], winCol, roofCol, 0.7);
    this.drawPoly3D(ctx, cam, [pt(clF - 2.5, -cw, 16.5), pt(clF - 2.5, cw, 16.5), pt(clB + 2.2, cw, 16.5), pt(clB + 2.2, -cw, 16.5)], roofCol, 'rgba(15,23,42,0.5)', 0.8);

    // Glowing roof TAXI beacon
    if (car.isTaxi && dist < 560) {
      const bp = this.projectWorldPt(cam, ...pt(-1, 0, 18.2));
      if (bp && bp.cz > 14) {
        const bw = clamp((5.2 * this.focal) / bp.cz, 3, 14);
        const bh = clamp((2.4 * this.focal) / bp.cz, 1.8, 7);
        ctx.fillStyle = isEvening ? '#fde047' : '#facc15';
        ctx.fillRect(bp.x - bw * 0.5, bp.y - bh * 0.5, bw, bh);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(bp.x - bw * 0.5, bp.y - bh * 0.5, bw, bh);
      }
    }
  }

  drawStreetProp3D(ctx, cam, prop, isEvening) {
    if (prop.type === 'parked-car') {
      this.drawLocalCar3D(ctx, cam, prop, isEvening);
      return;
    }
    const gz = getTerrainElevation(prop.x, prop.y);
    const dist = Math.hypot(prop.x - cam.camX, prop.y - cam.camY);
    if (dist > 820) return;

    if (prop.type === 'esplanada') {
      // Sidewalk cafe table, two wooden chairs & bright Lisbon parasol (DSCF0935)
      const pTop = this.projectWorldPt(cam, prop.x, prop.y, gz + 25);
      const pBase = this.projectWorldPt(cam, prop.x, prop.y, gz);
      if (!pTop || !pBase) return;
      const sc = clamp(this.focal / Math.max(20, pBase.cz), 0.25, 2.2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.ellipse(pBase.x, pBase.y, 13 * sc, 5 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      // Table pedestal & round cafe tabletop
      ctx.strokeStyle = '#3f2e21';
      ctx.lineWidth = Math.max(1.2, 2.2 * sc);
      ctx.beginPath();
      ctx.moveTo(pBase.x, pBase.y);
      ctx.lineTo(pTop.x, pTop.y);
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.ellipse(pBase.x, pBase.y - 9 * sc, 9 * sc, 3.2 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      // Chairs flanking table
      ctx.fillStyle = '#78350f';
      ctx.fillRect(pBase.x - 11 * sc, pBase.y - 7 * sc, 4 * sc, 7 * sc);
      ctx.fillRect(pBase.x + 7 * sc, pBase.y - 7 * sc, 4 * sc, 7 * sc);
      // Striped Lisbon parasol canopy
      ctx.fillStyle = shadeColor(prop.color || '#1b4d89', 1.0, isEvening);
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y - 6 * sc);
      ctx.lineTo(pTop.x - 17 * sc, pTop.y + 3 * sc);
      ctx.lineTo(pTop.x + 17 * sc, pTop.y + 3 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = Math.max(0.7, 1.0 * sc);
      ctx.stroke();
      return;
    }

    if (prop.type === 'quiosque') {
      // Classic octagonal dark-green & cream Lisbon refreshment kiosk
      const r = 16;
      const topZ = gz + 34;
      const col = shadeColor(prop.color || '#166534', 1.0, isEvening);
      const ptsBot = [];
      const ptsTop = [];
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ptsBot.push([prop.x + Math.cos(a) * r, prop.y + Math.sin(a) * r, gz]);
        ptsTop.push([prop.x + Math.cos(a) * r, prop.y + Math.sin(a) * r, topZ]);
      }
      for (let i = 0; i < 6; i += 1) {
        const ni = (i + 1) % 6;
        this.drawPoly3D(ctx, cam, [ptsBot[i], ptsBot[ni], ptsTop[ni], ptsTop[i]], col, '#052e16', 0.9);
      }
      // Cream window band
      this.drawPoly3D(ctx, cam, [
        [prop.x - r, prop.y + r * 0.4, gz + 12],
        [prop.x + r, prop.y + r * 0.4, gz + 12],
        [prop.x + r, prop.y + r * 0.4, gz + 26],
        [prop.x - r, prop.y + r * 0.4, gz + 26]
      ], isEvening ? '#fde68a' : '#fef9c3', '#1e293b', 0.7);
      // Pagoda green dome roof
      const apex = [prop.x, prop.y, topZ + 18];
      for (let i = 0; i < 6; i += 1) {
        const ni = (i + 1) % 6;
        this.drawPoly3D(ctx, cam, [ptsTop[i], ptsTop[ni], apex], shadeColor('#14532d', i % 2 === 0 ? 1.08 : 0.9, isEvening), '#052e16', 0.7);
      }
    }
  }

}

export const street3dPropMethods = {};
for (const key of Object.getOwnPropertyNames(_Mixin.prototype)) {
  if (key !== 'constructor') {
    street3dPropMethods[key] = _Mixin.prototype[key];
  }
}
