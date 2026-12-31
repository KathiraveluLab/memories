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
  STREETS,
  CROSSWALKS,
  DECORATIVE_STRUCTURES,
  EXPO98_PARK_STRUCTURES,
  OUTER_LISBOA_PARK_ZONES,
  OUTER_LISBOA_PARK_STRUCTURES,
  EAST_TAGUS_SHORE_X,
  LISBOA_STAIRCASES,
  MIRADOURO_VIEWPOINTS,
  FERRY_TERMINAL,
  FERRY_DESTINATIONS,
  SANTA_JUSTA_LIFT,
  SANTA_JUSTA_PANORAMA_LANDMARKS,
  METRO_LINE,
  METRO_NETWORK_LINES,
  METRO_STATIONS,
  ALL_METRO_STATIONS,
  LISBOA_CITY_DISTRICTS,
  CITY_DISTRICT_SPOTS,
  LISBOA_CORRIDOR_LANDMARKS,
  OVERWORLD_CITY_GATEWAYS,
  getWalkingAvenuesFrom,
  VENUES,
  LISBOA_RESIDENTIAL_BUILDINGS,
  queryNearbyResidentialBuildings,
  queryNearbyOsmStreetTrees,
  queryNearbyOsmStreetLamps,
  queryNearbyOsmStreetProps,
  findEnterableVenueById,
  REST_SPOTS,
  RIVERSIDE_BENCHES,
  CASTANHA_VENDORS,
  TRANSIT_LINES,
  FUNICULAR_LINES,
  BAIRRO_ALTO_PARTY_REVELERS,
  AV_LIBERDADE_PARQUE_JACARANDAS,
  JACARANDA_CORRIDOR_ZONES,
  JACARANDA_PETAL_PALETTE,
  isJacarandaDriftSeason,
  getJacarandaCorridorIntensity,
  sampleJacarandaBlossomParticles,
  isBairroAltoPartyTime,
  getTerrainElevation,
  TAGUS_COASTLINE,
  queryNearbyOsmRoads,
  getAllTransitStops,
  getMetroLineById,
  getStationLineIds,
  getOutfitById,
  getMonthInfo
} from '../../data.js';
import { getDayPhase, INTERIOR_STATIONS, METRO_PLATFORM_ZONES, FERRY_PIER_ZONES, computeFunicularCarPose, computeCableCarCabinPose } from '../../engine.js';
import { SUPERMARKET_BRANDS, getSupermarketBrandFromStyle, getSupermarketImage, drawImageContain } from '../supermarketMedia.js';

const ALL_STOPS = getAllTransitStops();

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

class _Mixin {
  renderOverworld(ctx, state, nearbyInteraction) {
    const phase = getDayPhase(state.minutesOfDay);
    const monthInfo = getMonthInfo(state.month);
    const isEvening = phase.id === 'evening';
    const isGolden = phase.id === 'golden';
    const lampsGlowing = isEvening || isGolden || (monthInfo.rainIntensity || 0) >= 0.45 || monthInfo.decorStyle === 'christmas-lights';
    const carryingUmbrella = (monthInfo.rainIntensity || 0) >= 0.4;

    ctx.save();
    ctx.translate(-Math.round(this.camera.x), -Math.round(this.camera.y));

    // 1. Unified full-city Lisboa limestone ground + hillside topographic shading + sidewalk calcada cobblestones
    ctx.fillStyle = '#eae3d6';
    ctx.fillRect(WORLD_MIN_X, WORLD_MIN_Y, WORLD_MAX_X - WORLD_MIN_X, WATERFRONT_Y - WORLD_MIN_Y);
    // Subtle district turf tints across Greater Lisboa parks & squares (Parque Eduardo VII, Campo Grande, Gulbenkian, Sete Rios Zoo, Parque das Nacoes)
    ctx.fillStyle = '#dfe9dc';
    ctx.fillRect(140, -1650, 1460, 860); // Parque Eduardo VII & Marques de Pombal
    ctx.fillRect(-3060, -1650, 2940, 920); // Gulbenkian, Praca de Espanha & Sete Rios Jardim Zoologico
    ctx.fillRect(320, -2040, 2600, 620); // Campo Grande, Cidade Universitaria & Alvalade
    ctx.fillRect(1020, -3040, 720, 720); // Quinta das Conchas
    ctx.fillStyle = '#e3eaf0';
    ctx.fillRect(2820, -1440, EAST_TAGUS_SHORE_X - 2820, WATERFRONT_Y + 1440); // Modern Parque das Nacoes, Oriente & Moscavide
    // Eastern Tagus Estuary shoreline east of Parque das Nacoes (Mar da Palha)
    ctx.fillStyle = '#1e5b82';
    ctx.fillRect(EAST_TAGUS_SHORE_X, -2800, WORLD_MAX_X - EAST_TAGUS_SHORE_X + 600, WATERFRONT_Y + 2800);
    for (const hood of NEIGHBORHOODS) {
      ctx.fillStyle = hood.groundTint;
      ctx.fillRect(hood.minX, 0, hood.maxX - hood.minX, WATERFRONT_Y);
    }
    // Subtle topographic hillside contour bands highlighting Bairro Alto high plateau & Alfama eastern ridge
    ctx.save();
    const baGrad = ctx.createLinearGradient(0, 960, 0, 80);
    baGrad.addColorStop(0, 'rgba(180, 125, 62, 0)');
    baGrad.addColorStop(0.55, 'rgba(180, 125, 62, 0.08)');
    baGrad.addColorStop(1, 'rgba(180, 125, 62, 0.16)');
    ctx.fillStyle = baGrad;
    ctx.fillRect(0, 0, 860, WATERFRONT_Y);
    ctx.strokeStyle = 'rgba(120, 96, 70, 0.16)';
    ctx.lineWidth = 1.2;
    for (const cy of [260, 440, 640, 820]) {
      ctx.beginPath();
      ctx.moveTo(20, cy);
      ctx.lineTo(845, cy);
      ctx.stroke();
    }
    ctx.restore();
    this.drawCalcadaGroundTexture(ctx);

    // 2. Streets, plazas, Alfama escadinhas, crosswalks, walkable stone staircases & miradouro railings
    this.drawStreetsAndPlazas(ctx);
    this.drawCrosswalks(ctx);
    ctx.save();
    for (const st of LISBOA_STAIRCASES) {
      ctx.fillStyle = '#e7dfd0';
      ctx.fillRect(st.x, st.y, st.w, st.h);
      const stepH = st.h / (st.steps || 10);
      ctx.strokeStyle = '#78716c';
      ctx.lineWidth = 1.2;
      for (let i = 0; i <= (st.steps || 10); i += 1) {
        const sy = st.y + i * stepH;
        ctx.beginPath();
        ctx.moveTo(st.x, sy);
        ctx.lineTo(st.x + st.w, sy);
        ctx.stroke();
      }
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(st.x + 2, st.y);
      ctx.lineTo(st.x + 2, st.y + st.h);
      ctx.moveTo(st.x + st.w - 2, st.y);
      ctx.lineTo(st.x + st.w - 2, st.y + st.h);
      ctx.stroke();
    }
    for (const vp of MIRADOURO_VIEWPOINTS) {
      const hw = (vp.railingWidth || 108) * 0.5;
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(vp.x - hw, vp.y);
      ctx.lineTo(vp.x + hw, vp.y);
      ctx.stroke();
      ctx.fillStyle = '#e5ded0';
      ctx.fillRect(vp.x - hw - 3, vp.y - 3, 6, 6);
      ctx.fillRect(vp.x + hw - 3, vp.y - 3, 6, 6);
    }

    // Authentic Parque das Nacoes (Expo '98) Water Gardens, Water Volcanoes, Flags Plaza, Sculptures & Shade Canopies
    for (const st of EXPO98_PARK_STRUCTURES) {
      if (st.type === 'water-garden') {
        ctx.fillStyle = '#d6cfc2';
        ctx.fillRect(st.x - 4, st.y - 4, st.w + 8, st.h + 8);
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(st.x, st.y, st.w, st.h);
        ctx.fillStyle = '#b5835a';
        ctx.fillRect(st.x - 4, st.y + 44, st.w + 8, 16);
        ctx.fillRect(st.x - 4, st.y + 140, st.w + 8, 16);
      } else if (st.type === 'water-volcano') {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(st.x, st.y, (st.radius || 13) + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = st.color || '#ea580c';
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.radius || 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(st.x, st.y, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (st.type === 'flags-plaza') {
        const cols = ['#dc2626', '#1d4ed8', '#0284c7', '#16a34a', '#f59e0b'];
        for (let i = 0; i < (st.count || 10); i += 1) {
          const fx = st.x + i * (st.spacing || 56);
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(fx, st.y, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = cols[i % cols.length];
          ctx.fillRect(fx + 2, st.y - 3, 12, 6);
        }
      } else if (st.type === 'lynx-sculpture') {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(st.x, st.y, st.w || 34, st.h || 24);
        ctx.fillStyle = '#06b6d4';
        ctx.fillRect(st.x + 5, st.y + 4, 10, 10);
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(st.x + 19, st.y + 8, 10, 10);
      } else if (st.type === 'tagides-fountain') {
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.radius || 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5f0e6';
        ctx.beginPath();
        ctx.arc(st.x - 5, st.y - 3, 4, 0, Math.PI * 2);
        ctx.arc(st.x + 5, st.y + 3, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (st.type === 'shade-canopy') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(st.x, st.y, st.w || 68, st.h || 22);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(st.x, st.y, st.w || 68, st.h || 22);
      }
    }
    this.drawOuterLisboaParksAndZoo(ctx, isEvening);
    ctx.restore();

    // 2B. Aeroporto Humberto Delgado (LIS) Runway 03/21 & Security Perimeter Fence (rendered cleanly above calcada layer!)
    ctx.save();
    ctx.fillStyle = '#334155';
    ctx.fillRect(2880, -2340, 1380, 335);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 6]);
    ctx.strokeRect(2880, -2340, 1380, 335);
    ctx.setLineDash([]);
    // Security fence posts along southern perimeter preventing pedestrians from entering active runway
    ctx.fillStyle = '#e2e8f0';
    for (let fx = 2880; fx <= 4260; fx += 45) {
      ctx.fillRect(fx - 2, -2007, 4, 7);
    }
    ctx.fillStyle = '#f8fafc';
    for (let rx = 2950; rx <= 4160; rx += 84) {
      ctx.fillRect(rx, -2179, 48, 8);
    }
    for (const ty of [-2255, -2225, -2195, -2155, -2125, -2095]) {
      ctx.fillRect(2904, ty, 38, 10);
      ctx.fillRect(4198, ty, 38, 10);
    }
    ctx.font = '800 18px "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    ctx.textAlign = 'center';
    ctx.fillText('03', 2980, -2168);
    ctx.fillText('21', 4156, -2168);
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('AEROPORTO HUMBERTO DELGADO (LIS) - RUNWAY 03 / 21', 3570, -2295);
    const depX = 2980 + ((this.animTime * 170) % 1180);
    for (const [ax, ay, tailCol] of [[3260, -2055, '#dc2626'], [3780, -2055, '#1d4ed8'], [depX, -2175, '#dc2626']]) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(ax, ay, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(ax + 6, ay);
      ctx.lineTo(ax - 12, ay - 26);
      ctx.lineTo(ax - 18, ay - 26);
      ctx.lineTo(ax - 6, ay);
      ctx.lineTo(ax - 18, ay + 26);
      ctx.lineTo(ax - 12, ay + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = tailCol;
      ctx.fillRect(ax - 34, ay - 9, 10, 18);
    }
    ctx.textAlign = 'left';
    ctx.restore();

    // 3. Tagus River Waterfront, Cais do Sodre Transtejo Ferry Terminal & Elevador de Santa Justa (1902)
    this.drawTagusWaterfront(ctx, state, nearbyInteraction);
    this.drawFerryTerminal(ctx, nearbyInteraction?.type === 'ferry', isEvening);
    this.drawSantaJustaOverworld(ctx, nearbyInteraction?.type === 'santa-justa', isEvening);

    // 4. Transit corridors (Bus road markings + Steel Tram 28E Rails + Hillside Funicular Tracks)
    this.drawTransitInfrastructure(ctx);
    this.drawFunicularInfrastructure(ctx, nearbyInteraction);

    // 5. Enamel Lisbon street plaques across the unified city
    this.drawLisbonStreetPlaques(ctx);

    // 6. Jacaranda trees, bougainvillea pergolas, and tiled miradouro benches
    this.drawTreesAndBenches(ctx, state);

    // 7. Decorative Portuguese townhouses, Se de Lisboa cathedral, and Camoes monument
    for (const struct of DECORATIVE_STRUCTURES) {
      this.drawDecorativeStructure(ctx, struct, isEvening);
    }

    // 8. All 12 Authentic Metropolitano de Lisboa Street Entrances (4 official lines across unified Lisboa!)
    for (const station of ALL_METRO_STATIONS) {
      if (!Number.isFinite(station.x)) continue;
      const isHighlighted =
        (nearbyInteraction?.type === 'metro' && nearbyInteraction.id === station.id) ||
        state.activeMetroStationId === station.id;
      this.drawMetroStation(ctx, station, isHighlighted, isEvening);
    }

    // 8B. Greater Lisboa Open-World Landmarks, Eateries, Cultural Shops & Metro Corridor Iconic Sites!
    for (const spot of [...CITY_DISTRICT_SPOTS, ...LISBOA_CORRIDOR_LANDMARKS]) {
      const isHi =
        (nearbyInteraction?.type === 'city-district-spot' && nearbyInteraction.spotId === spot.id) ||
        state.activeCityDistrictSpotId === spot.id;
      this.drawCityDistrictSpotOverworld(ctx, spot, isHi, isEvening);
    }

    // 8C. Solid Greater Lisboa Residential & Mixed-Use Commercial Blocks (O(1) spatial hash!)
    const vCx = this.camera.x + this.viewWidth * 0.5;
    const vCy = this.camera.y + this.viewHeight * 0.5;
    const vRad = Math.hypot(this.viewWidth, this.viewHeight) * 0.65 + 220;
    for (const bldg of queryNearbyResidentialBuildings(vCx, vCy, vRad)) {
      this.drawResidentialBuildingOverworld(ctx, bldg, isEvening);
    }

    // 8D. Urban Street Props: sidewalk esplanadas, green Lisbon quiosques & parked European cars / taxis
    for (const prop of queryNearbyOsmStreetProps(vCx, vCy, vRad)) {
      if (prop.type === 'esplanada') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.beginPath();
        ctx.arc(prop.x + 2, prop.y + 3, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = prop.color || '#1b4d89';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (prop.type === 'quiosque') {
        ctx.fillStyle = prop.color || '#166534';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#052e16';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.type === 'parked-car') {
        ctx.save();
        ctx.translate(prop.x, prop.y);
        ctx.rotate(prop.heading || 0);
        ctx.fillStyle = 'rgba(15,23,42,0.28)';
        ctx.fillRect(-13, -5, 28, 14);
        ctx.fillStyle = prop.color || '#cbd5e1';
        ctx.fillRect(-14, -6.5, 28, 13);
        ctx.fillStyle = prop.isTaxi && prop.taxiLivery === 'black-green' ? '#5eead4' : '#334155';
        ctx.fillRect(-6, -5.2, 11, 10.4);
        if (prop.isTaxi) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-2, -3, 4, 6);
        }
        ctx.restore();
      }
    }

    // 9. Bespoke Enterable Shops, Cafes & Restaurants
    for (const venue of VENUES) {
      const visited = state.visitedVenues.includes(venue.id);
      const isHighlighted = nearbyInteraction?.type === 'venue' && nearbyInteraction.id === venue.id;
      this.drawVenueBuilding(ctx, venue, visited, isHighlighted, isEvening);
    }

    // 10. Sidewalk Transit Stops
    for (const stop of ALL_STOPS) {
      const isHighlighted = nearbyInteraction?.type === 'stop' && nearbyInteraction.id === stop.stopId;
      this.drawTransitStop(ctx, stop, isHighlighted, isEvening);
    }

    // 11. Classic wrought-iron Lisbon streetlamps, seasonal street decorations & Bairro Alto hilltop evening party lights
    this.drawLisbonStreetlamps(ctx, isEvening, lampsGlowing);
    this.drawSeasonalOverworldDecor(ctx, monthInfo, isEvening, nearbyInteraction);
    this.drawBairroAltoPartyAtmosphere(ctx, state, isEvening || isGolden);

    // 12. Walk Target Indicator
    if (state.player.walkTarget) {
      const pulse = 8 + Math.sin(this.animTime * 6) * 3;
      ctx.strokeStyle = '#1b4d89';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.player.walkTarget.x, state.player.walkTarget.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 13. Ambient Lisbon Locals, Dynamic Neighborhood Walkers, Seasonal Crowds, Warm-Month Joggers & Bairro Alto Party Revelers
    for (const npc of [...(state.npcs || []), ...(state.localWalkers || [])]) {
      this.drawCharacterSprite(ctx, npc.x, npc.y, {
        facing: npc.patrolAxis === 'x' ? (npc.dir > 0 ? 'right' : 'left') : (npc.dir > 0 ? 'down' : 'up'),
        walkPhase: npc.walkPhase,
        isMoving: npc.isMoving !== false,
        outfitId: npc.outfitId,
        styleType: npc.styleType,
        primaryColor: npc.primaryColor || npc.shirt,
        secondaryColor: npc.secondaryColor,
        accentColor: npc.accentColor,
        pantsColor: npc.pantsColor,
        skinColor: npc.skinColor,
        hairColor: npc.hairColor || npc.hair,
        hatType: npc.hatType,
        hasUmbrella: carryingUmbrella,
        isPlayer: false
      });
    }
    if (isBairroAltoPartyTime(state.minutesOfDay)) {
      const toastSlot = Math.floor(this.animTime / 2.6) % BAIRRO_ALTO_PARTY_REVELERS.length;
      BAIRRO_ALTO_PARTY_REVELERS.forEach((rev, ri) => {
        this.drawCharacterSprite(ctx, rev.x, rev.y, {
          facing: ri % 2 === 0 ? 'down' : 'right',
          walkPhase: this.animTime * 4 + rev.phaseOffset,
          isMoving: false,
          outfitId: rev.outfitId,
          emoteText: ri % 3 === toastSlot % 3 ? rev.toastPhrase : '',
          isPlayer: false
        });
        // Tiny raised drink glass beside each evening party reveler
        ctx.fillStyle = rev.drinkColor;
        ctx.fillRect(rev.x + 8, rev.y - 10, 4, 6);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(rev.x + 8, rev.y - 10, 4, 6);
      });
    }
    for (const jog of state.joggers || []) {
      this.drawCharacterSprite(ctx, jog.x, jog.y, {
        facing: jog.dir > 0 ? 'right' : 'left',
        walkPhase: jog.walkPhase,
        isMoving: true,
        styleType: 'sailor',
        primaryColor: jog.shirt,
        secondaryColor: jog.trimColor || '#ffffff',
        accentColor: jog.headbandColor || '#ffffff',
        pantsColor: jog.shorts || '#0f172a',
        shoesColor: jog.shoesColor,
        skinColor: jog.skinColor,
        hairColor: jog.hair || jog.hairColor,
        hatType: jog.hatType || 'sweatband',
        label: '',
        isPlayer: false
      });
    }

    // 14. Live Transit Vehicles (Remodelado Tram 28E, Carris Bus & Historic Bica/Gloria Funiculars)
    const remoteList = Array.isArray(state.remotePlayers) ? state.remotePlayers : [];
    for (const vehicle of state.vehicles) {
      const playerAboard = state.ridingVehicleId === vehicle.id;
      const remoteAboard = remoteList.filter((rp) => rp.ridingVehicleId === vehicle.id);
      this.drawTransitVehicle(ctx, vehicle, playerAboard, isEvening, remoteAboard);
    }
    // 14B. Calm Local Lisbon Cars & Iconic Black-and-Green / Cream Taxis on real OSM streets
    for (const car of state.localTraffic || []) {
      if (
        car.x < this.camera.x - 40 || car.x > this.camera.x + this.viewWidth + 40 ||
        car.y < this.camera.y - 40 || car.y > this.camera.y + this.viewHeight + 40
      ) continue;
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.heading || 0);
      ctx.fillStyle = 'rgba(15,23,42,0.32)';
      ctx.fillRect(-14, -5.5, 30, 15);
      ctx.fillStyle = car.color || '#cbd5e1';
      ctx.fillRect(-15, -7, 30, 14);
      ctx.fillStyle = car.isTaxi && car.taxiLivery === 'black-green' ? '#5eead4' : '#1e293b';
      ctx.fillRect(-7, -5.5, 12, 11);
      if (car.isTaxi) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-2, -3, 4, 6);
      }
      ctx.restore();
    }
    this.drawFunicularCars(ctx, state, isEvening);
    this.drawCableCarLines2D(ctx, state, nearbyInteraction, isEvening);

    // 15. Local & Connected Multiplayer Travelers on foot (Y-sorted for clean depth layering)
    const overworldTravelers = [];
    if (!state.ridingVehicleId && !state.ridingFunicularId && !state.ridingCableCarId) {
      overworldTravelers.push({
        x: state.player.x,
        y: state.player.y,
        facing: state.player.facing,
        walkPhase: state.player.walkPhase,
        isMoving: state.player.isMoving,
        outfitId: state.player.outfitId,
        label: remoteList.length > 0 ? state.player.name : '',
        emoteText: state.player.emoteText || '',
        isPlayer: true
      });
    }
    for (const rp of remoteList) {
      if (rp.mode === 'overworld' && !rp.ridingVehicleId) {
        overworldTravelers.push({
          x: rp.x,
          y: rp.y,
          facing: rp.facing,
          walkPhase: rp.walkPhase,
          isMoving: rp.isMoving,
          outfitId: rp.outfitId,
          label: rp.name,
          emoteText: rp.emoteText || '',
          isPlayer: false,
          isRemotePlayer: true
        });
      }
    }
    overworldTravelers.sort((a, b) => a.y - b.y);
    for (const traveler of overworldTravelers) {
      this.drawCharacterSprite(ctx, traveler.x, traveler.y, traveler);
    }

    // 15b. May & June Jacaranda blossom drift along Avenida da Liberdade and Parque Eduardo VII
    this.drawJacarandaBlossomDrift2D(ctx, state, monthInfo, isEvening);

    ctx.restore();

    // 16. Time-of-day & seasonal weather atmospheric overlay (Atlantic rain, summer sunbeams, petals/confetti)
    this.drawTimeOfDayOverlay(ctx, phase, monthInfo);

    // 17. Mini-map HUD overlay inside top-right corner
    this.drawMiniMap(ctx, state);

    // 18. Floating Context Interaction Prompt at bottom-center
    if (nearbyInteraction) {
      this.drawInteractionBanner(ctx, nearbyInteraction);
    }
  }

  drawCalcadaGroundTexture(ctx) {
    if (this.patterns.sidewalk) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = this.patterns.sidewalk;
      ctx.fillRect(
        Math.max(WORLD_MIN_X, this.camera.x - 40),
        Math.max(WORLD_MIN_Y, this.camera.y - 40),
        this.viewWidth + 80,
        Math.min(WATERFRONT_Y, this.camera.y + this.viewHeight + 40) - Math.max(WORLD_MIN_Y, this.camera.y - 40)
      );
      ctx.restore();
      return;
    }

    const startX = Math.max(WORLD_MIN_X, Math.floor(this.camera.x / 32) * 32 - 32);
    const endX = Math.min(WORLD_MAX_X, this.camera.x + this.viewWidth + 64);
    const startY = Math.max(WORLD_MIN_Y, Math.floor(this.camera.y / 24) * 24 - 24);
    const endY = Math.min(WATERFRONT_Y, this.camera.y + this.viewHeight + 48);

    ctx.strokeStyle = 'rgba(118, 106, 88, 0.13)';
    ctx.lineWidth = 1;
    for (let gy = startY; gy < endY; gy += 24) {
      ctx.beginPath();
      ctx.moveTo(startX, gy);
      ctx.lineTo(endX, gy);
      ctx.stroke();

      const stagger = ((gy / 24) % 2) * 16;
      for (let gx = startX + stagger; gx < endX; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx, gy + 24);
        ctx.stroke();
      }
    }
  }

  drawStreetsAndPlazas(ctx) {
    // True 1-to-1 OpenStreetMap Lisboa road network rendered with curbs, asphalt/basalt lanes, dashed centerlines & real street names!
    const viewCx = this.camera.x + this.viewWidth * 0.5;
    const viewCy = this.camera.y + this.viewHeight * 0.5;
    const radius = Math.hypot(this.viewWidth, this.viewHeight) * 0.65 + 160;
    const segs = queryNearbyOsmRoads(viewCx, viewCy, radius);

    // Pass 1: Sidewalk/curb borders
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < segs.length; i += 1) {
      const s = segs[i];
      ctx.strokeStyle = '#dfd7c8';
      ctx.lineWidth = s.w + 14;
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0);
      ctx.lineTo(s.x1, s.y1);
      ctx.stroke();
    }
    // Pass 2: Real roadway surface (basalt/asphalt for vehicles, warm calcada for pedestrian streets)
    for (let i = 0; i < segs.length; i += 1) {
      const s = segs[i];
      ctx.strokeStyle = s.hw === 'pedestrian' || s.hw === 'living_street' ? '#dcd4c5' : '#8b8a88';
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0);
      ctx.lineTo(s.x1, s.y1);
      ctx.stroke();
    }
    // Pass 3: Subtle dashed lane divider on primary/secondary/tertiary arterials
    ctx.strokeStyle = 'rgba(248, 244, 236, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 14]);
    for (let i = 0; i < segs.length; i += 1) {
      const s = segs[i];
      if (s.hw !== 'primary' && s.hw !== 'secondary' && s.hw !== 'trunk') continue;
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0);
      ctx.lineTo(s.x1, s.y1);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Pass 4: Real rotated OpenStreetMap street names on longer segments
    const labeled = new Set();
    ctx.font = '700 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < segs.length; i += 1) {
      const s = segs[i];
      if (!s.name || s.name === 'Rua de Lisboa' || labeled.has(s.name)) continue;
      const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
      if (len < 160) continue;
      labeled.add(s.name);
      const mx = (s.x0 + s.x1) * 0.5;
      const my = (s.y0 + s.y1) * 0.5;
      let ang = Math.atan2(s.y1 - s.y0, s.x1 - s.x0);
      if (ang > Math.PI * 0.5 || ang < -Math.PI * 0.5) ang += Math.PI;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.fillText(s.name, 0, 0);
      ctx.restore();
    }
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  _legacyDrawStreetsUnused(ctx) {
    const drawCurb = (x, y, w, h) => {
      ctx.strokeStyle = '#dfd7c8';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = '#7b7368';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    };

    for (const st of STREETS) {
      if (st.style === 'bus-road') {
        ctx.fillStyle = this.patterns.sidewalk || '#ddd6c8';
        ctx.fillRect(st.x, st.y, st.w, st.h);
        ctx.fillStyle = this.patterns.street || '#a69f95';
        ctx.fillRect(st.x + 10, st.y + 18, st.w - 20, st.h - 36);
        drawCurb(st.x + 10, st.y + 18, st.w - 20, st.h - 36);
      } else if (st.style === 'tram-avenue') {
        ctx.fillStyle = this.patterns.sidewalk || '#e0d9cb';
        ctx.fillRect(st.x, st.y, st.w, st.h);
        ctx.fillStyle = this.patterns.street || '#aba49a';
        ctx.fillRect(st.x + 6, st.y + 22, st.w - 12, st.h - 44);
        drawCurb(st.x + 6, st.y + 22, st.w - 12, st.h - 44);
      } else if (st.style === 'plaza') {
        ctx.fillStyle = this.patterns.plaza || '#ede7db';
        ctx.fillRect(st.x, st.y, st.w, st.h);

        ctx.strokeStyle = '#3b424c';
        ctx.lineWidth = 3;
        ctx.strokeRect(st.x + 4, st.y + 4, st.w - 8, st.h - 8);
        ctx.strokeStyle = '#68707d';
        ctx.lineWidth = 1;
        ctx.strokeRect(st.x + 9, st.y + 9, st.w - 18, st.h - 18);

        for (let wy = st.y + 22; wy < st.y + st.h - 18; wy += 24) {
          ctx.fillStyle = 'rgba(46, 54, 66, 0.34)';
          ctx.beginPath();
          for (let wx = st.x + 12; wx <= st.x + st.w - 12; wx += 8) {
            const offset = Math.sin((wx - st.x) * 0.12) * 5;
            if (wx === st.x + 12) ctx.moveTo(wx, wy + offset);
            else ctx.lineTo(wx, wy + offset);
          }
          for (let wx = st.x + st.w - 12; wx >= st.x + 12; wx -= 8) {
            const offset = Math.sin((wx - st.x) * 0.12) * 5;
            ctx.lineTo(wx, wy + 7 + offset);
          }
          ctx.closePath();
          ctx.fill();
        }
      } else {
        ctx.fillStyle = this.patterns.sidewalk || '#dcd4c5';
        ctx.fillRect(st.x, st.y, st.w, st.h);
        ctx.fillStyle = this.patterns.street || '#b2aba0';
        ctx.globalAlpha = 0.65;
        ctx.fillRect(st.x + 10, st.y + 4, st.w - 20, st.h - 8);
        ctx.globalAlpha = 1;
        drawCurb(st.x + 10, st.y + 4, st.w - 20, st.h - 8);

        if (st.id === 'st-se') {
          for (let sy = 365; sy < 530; sy += 14) {
            ctx.fillStyle = sy % 28 === 0 ? '#cfc6b6' : '#e3dccd';
            ctx.fillRect(st.x + 12, sy, st.w - 24, 9);
            ctx.fillStyle = 'rgba(74, 68, 58, 0.32)';
            ctx.fillRect(st.x + 12, sy + 9, st.w - 24, 2);
          }
        }
      }
    }
  }

  drawCrosswalks(ctx) {
    // Crisp white limestone Lisbon zebra crosswalk bars at pedestrian crossings
    ctx.fillStyle = 'rgba(248, 244, 236, 0.82)';
    for (const cw of CROSSWALKS) {
      for (let sx = cw.x + 3; sx < cw.x + cw.w - 4; sx += 11) {
        ctx.fillRect(sx, cw.y + 4, 6, cw.h - 8);
      }
    }
  }

  drawOuterLisboaParksAndZoo(ctx, isEvening) {
    // Rich 2D cartography for Parque Eduardo VII & Marques de Pombal, Sete Rios Jardim Zoologico (animals + Teleferico),
    // Jardins da Gulbenkian, Jardim do Campo Grande, Quinta das Conchas, Parque da Bela Vista, Alameda & Praca do Imperio!
    for (const pz of OUTER_LISBOA_PARK_ZONES) {
      if (pz.kind === 'parque-eduardo-vii') {
        // 1) Sculpted Formal Boxwood Parterre Avenue of Parque Eduardo VII + Praca do Marques de Pombal Rotunda!
        const x0 = pz.parterreX;
        const y0 = pz.parterreY;
        const w = pz.parterreW;
        const h = pz.parterreH;
        ctx.fillStyle = isEvening ? '#183d2b' : '#3a844f';
        drawRoundedRect(ctx, x0, y0, w, h, 10);
        ctx.fill();
        ctx.strokeStyle = '#e5ded0';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Central Calçada Portuguesa ceremonial promenade & twin lateral tree avenues
        const mx = pz.rotundaX;
        ctx.fillStyle = '#efe9dc';
        ctx.fillRect(mx - 38, y0 + 6, 76, h - 12);

        // 8 Symmetric Keil do Amaral Geometric Boxwood Parterre Labyrinths
        for (const bx of [mx - 230, mx - 135, mx + 50, mx + 145]) {
          for (const by of [y0 + 26, y0 + 156]) {
            ctx.fillStyle = '#166534';
            ctx.fillRect(bx, by, 84, 102);
            ctx.strokeStyle = '#bbf7d0';
            ctx.lineWidth = 1.8;
            ctx.strokeRect(bx + 8, by + 8, 68, 86);
            ctx.strokeRect(bx + 20, by + 20, 44, 62);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(bx + 30, by + 32, 24, 38);
          }
        }

        // Estufa Fria slatted botanical conservatory dome on the west slope of Parque Eduardo VII
        ctx.fillStyle = 'rgba(187, 247, 208, 0.85)';
        drawRoundedRect(ctx, 520, -1490, 136, 86, 12);
        ctx.fill();
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2;
        ctx.stroke();
        for (let sx = 534; sx < 646; sx += 16) {
          ctx.beginPath();
          ctx.moveTo(sx, -1488);
          ctx.lineTo(sx, -1406);
          ctx.stroke();
        }
        ctx.fillStyle = '#0f172a';
        ctx.font = '700 8.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ESTUFA FRIA', 588, -1444);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 10px Georgia, serif';
        ctx.fillText('PARQUE EDUARDO VII', mx, y0 + 20);

        // Twin Summit Monumental Columns & Fluttering Portuguese Flag at top of Parque Eduardo VII
        for (const px of [890, 1010]) {
          ctx.fillStyle = '#f5efe2';
          ctx.beginPath();
          ctx.arc(px, -1585, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#475569';
          ctx.stroke();
        }
        ctx.fillStyle = '#15803d';
        ctx.fillRect(mx - 12, -1602, 9, 14);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(mx - 3, -1602, 15, 14);

        // Circular Praca do Marques de Pombal Rotunda & 36m Lion Monument Column
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(pz.rotundaX, pz.rotundaY, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#efe9dc';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.fillStyle = '#f5efe2';
        ctx.beginPath();
        ctx.arc(pz.rotundaX, pz.rotundaY, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#365347';
        ctx.beginPath();
        ctx.arc(pz.rotundaX, pz.rotundaY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.font = '700 8px Georgia, serif';
        ctx.fillText('MARQUES DE POMBAL', pz.rotundaX, pz.rotundaY + 38);
        ctx.textAlign = 'left';
      } else if (pz.kind === 'jardim-zoologico') {
        // 2) Jardim Zoologico de Lisboa (Sete Rios, 1884): Botanical Enclosures, Giraffes, Elephants, Flamingos, Dolphin Bay & Aerial Teleferico!
        ctx.fillStyle = isEvening ? '#1a3d2c' : '#4a8c54';
        drawRoundedRect(ctx, pz.x, pz.y, pz.w, 310, 12);
        ctx.fill();
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        drawRoundedRect(ctx, pz.southLawnX, pz.southLawnY, pz.southLawnW, pz.southLawnH, 12);
        ctx.fill();
        ctx.stroke();

        // Winding sandy Zoo garden pathways
        ctx.strokeStyle = '#ebd9b7';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(pz.x + 30, pz.y + 155);
        ctx.quadraticCurveTo(pz.x + pz.w * 0.5, pz.y + 95, pz.x + pz.w - 30, pz.y + 165);
        ctx.stroke();

        // Giraffe Savanna paddock (spotted giraffes!)
        ctx.fillStyle = '#d9b372';
        drawRoundedRect(ctx, -2965, -1530, 175, 130, 10);
        ctx.fill();
        for (const [gx, gy] of [[-2905, -1455], [-2845, -1480]]) {
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.ellipse(gx, gy, 12, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(gx + 8, gy - 3);
          ctx.lineTo(gx + 16, gy - 22);
          ctx.stroke();
          ctx.fillStyle = '#78350f';
          ctx.fillRect(gx - 4, gy - 2, 3, 3);
          ctx.fillRect(gx + 2, gy, 3, 3);
        }

        // African Elephant habitat
        ctx.fillStyle = '#cbd5b8';
        drawRoundedRect(ctx, -2755, -1530, 175, 130, 10);
        ctx.fill();
        for (const [ex, ey, r] of [[-2685, -1460, 15], [-2630, -1482, 11]]) {
          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          ctx.ellipse(ex, ey, r, r * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(ex + r * 0.85, ey, r * 0.48, 0, Math.PI * 2);
          ctx.fill();
        }

        // Pink Flamingo Lagoon
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.arc(-2470, -1450, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb7185';
        for (const [fx, fy] of [[-2482, -1455], [-2465, -1442], [-2455, -1458]]) {
          ctx.beginPath();
          ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Baia dos Golfinhos (Dolphin Bay Lagoon south of the avenue)
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.ellipse(-2510, -815, 58, 36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        const dAng = this.animTime * 1.6;
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.ellipse(-2510 + Math.cos(dAng) * 22, -815 + Math.sin(dAng) * 12, 10, 4.5, dAng, 0, Math.PI * 2);
        ctx.fill();

        // Zoo Teleferico cable & cabins are rendered live from state.cableCars by drawCableCarLines2D
        ctx.fillStyle = '#fef9c3';
        ctx.font = '800 9.5px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('JARDIM ZOOLOGICO DE LISBOA (SETE RIOS) - TELEFERICO', pz.x + pz.w * 0.5, pz.y + 20);
        ctx.fillText('BAIA DOS GOLFINHOS', -2510, -764);
        ctx.textAlign = 'left';
      } else {
        // 3) Gulbenkian Modernist Water Gardens, Campo Grande Rowing Lake, Quinta das Conchas, Bela Vista, Alameda & Praca do Imperio (Belem)!
        ctx.fillStyle = isEvening ? '#183a29' : '#468955';
        drawRoundedRect(ctx, pz.x, pz.y, pz.w, pz.h, 10);
        ctx.fill();
        ctx.strokeStyle = '#d6cfc2';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (pz.lakeX != null) {
          ctx.fillStyle = '#0284c7';
          drawRoundedRect(ctx, pz.lakeX, pz.lakeY, pz.lakeW, pz.lakeH, 24);
          ctx.fill();
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 2;
          ctx.stroke();
          // Wooded lake island
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.ellipse(pz.lakeX + pz.lakeW * 0.5, pz.lakeY + pz.lakeH * 0.5, 36, 18, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (pz.fountainX != null) {
          // Royal Belem Praca do Imperio central illuminated fountain & cross pathways
          ctx.fillStyle = '#efe9dc';
          ctx.fillRect(pz.x + 12, pz.fountainY - 12, pz.w - 24, 24);
          ctx.fillRect(pz.fountainX - 12, pz.y + 10, 24, pz.h - 20);
          ctx.fillStyle = '#0ea5e9';
          ctx.beginPath();
          ctx.arc(pz.fountainX, pz.fountainY, 32, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#f5efe2';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(254, 249, 195, 0.92)';
        ctx.font = '700 8.5px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(pz.name.toUpperCase(), pz.x + pz.w * 0.5, pz.y + 16);
        ctx.textAlign = 'left';
      }
    }

      // Praca Francisco Sa Carneiro (Areeiro) Roundabout Monument & Circular Metro Skylight Oculus
    for (const st of OUTER_LISBOA_PARK_STRUCTURES) {
      if (st.type === 'sala-thai') {
        // Golden-orange tiered Thai Pavilion roof inside Jardim Vasco da Gama, Belem
        ctx.save();
        ctx.fillStyle = '#9ca3af';
        drawRoundedRect(ctx, st.x - 32, st.y - 24, 64, 48, 4);
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        drawRoundedRect(ctx, st.x - 28, st.y - 20, 56, 40, 3);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.font = '800 6.8px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('SALA THAI', st.x, st.y + 2.5);
        ctx.restore();
        continue;
      }
      if (st.type === 'rosa-dos-ventos') {
        const r = st.radius || 24;
        ctx.save();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.stroke();
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * Math.PI * 2;
          ctx.strokeStyle = i % 2 === 0 ? '#dc2626' : '#1e293b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(st.x + Math.cos(a) * (r * 0.88), st.y + Math.sin(a) * (r * 0.88));
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      if (st.type === 'areeiro-rotunda') {
        const r = st.radius || 52;
        ctx.fillStyle = isEvening ? '#1a4731' : '#5e8438';
        ctx.beginPath();
        ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#efe9dc';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#f0ece2';
        ctx.beginPath();
        ctx.arc(st.x, st.y, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#292524';
        ctx.beginPath();
        ctx.arc(st.x, st.y + 10, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.font = '700 7.5px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('SA CARNEIRO', st.x, st.y + 34);
        ctx.textAlign = 'left';
      } else if (st.type === 'areeiro-oculus') {
        const r = st.radius || 14;
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ebe5d8';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }

  drawTagusWaterfront(ctx, state = null, nearbyInteraction = null) {
    // True curved Lisbon Tagus River north-bank coastline polygon (Belem -> Cais do Sodre -> Santa Apolonia -> Parque das Nacoes -> Moscavide)
    const coast = TAGUS_COASTLINE;
    if (coast && coast.length >= 2) {
      ctx.save();
      const grad = ctx.createLinearGradient(0, coast[0].y - 12000, 0, WATERFRONT_Y);
      grad.addColorStop(0, '#1f6494');
      grad.addColorStop(0.55, '#1e5b82');
      grad.addColorStop(1, '#123d5a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(WORLD_MIN_X - 400, coast[0].y);
      for (let i = 0; i < coast.length; i += 1) {
        ctx.lineTo(coast[i].x, coast[i].y);
      }
      ctx.lineTo(WORLD_MAX_X + 600, coast[coast.length - 1].y);
      ctx.lineTo(WORLD_MAX_X + 600, WATERFRONT_Y + 600);
      ctx.lineTo(WORLD_MIN_X - 400, WATERFRONT_Y + 600);
      ctx.closePath();
      ctx.fill();

      // Limestone Tagus seawall border tracing the exact OpenStreetMap waterfront!
      ctx.strokeStyle = '#d5ccbc';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(WORLD_MIN_X - 400, coast[0].y);
      for (let i = 0; i < coast.length; i += 1) {
        ctx.lineTo(coast[i].x, coast[i].y);
      }
      ctx.lineTo(WORLD_MAX_X + 600, coast[coast.length - 1].y);
      ctx.stroke();
      ctx.strokeStyle = '#1b4d89';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  _legacyDrawTagusWaterfront(ctx, state = null, nearbyInteraction = null) {
    const fullW = WORLD_MAX_X - WORLD_MIN_X;
    // Authentic Mar Largo black-and-white Calcada Portuguesa wave promenade along Ribeira das Naus (Belem to Oriente)
    if (this.patterns.plaza) {
      ctx.fillStyle = this.patterns.plaza;
      ctx.fillRect(WORLD_MIN_X, 974, fullW, WATERFRONT_Y - 990);
      ctx.fillStyle = '#2e3540';
      ctx.fillRect(WORLD_MIN_X, 974, fullW, 3);
      ctx.fillRect(WORLD_MIN_X, WATERFRONT_Y - 19, fullW, 3);
    }
    ctx.fillStyle = '#d5ccbc';
    ctx.fillRect(WORLD_MIN_X, WATERFRONT_Y - 18, fullW, 18);
    ctx.fillStyle = '#1b4d89';
    const tileMinX = Math.max(WORLD_MIN_X, Math.floor((this.camera.x - 40) / 28) * 28);
    const tileMaxX = Math.min(WORLD_MAX_X, this.camera.x + this.viewWidth + 40);
    for (let ax = tileMinX; ax < tileMaxX; ax += 28) {
      ctx.fillRect(ax, WATERFRONT_Y - 14, 14, 4);
    }
    ctx.fillStyle = '#8b8274';
    ctx.fillRect(WORLD_MIN_X, WATERFRONT_Y - 4, fullW, 5);

    const bollardMinX = Math.max(WORLD_MIN_X + 60, Math.floor((this.camera.x - 110) / 110) * 110);
    const bollardMaxX = Math.min(WORLD_MAX_X - 40, this.camera.x + this.viewWidth + 110);
    for (let bx = bollardMinX; bx < bollardMaxX; bx += 110) {
      ctx.fillStyle = '#a89f8e';
      ctx.fillRect(bx - 5, WATERFRONT_Y - 16, 10, 12);
      ctx.fillStyle = '#e5ded0';
      ctx.fillRect(bx - 4, WATERFRONT_Y - 16, 8, 4);
      // Cast-iron mooring bollard cap on the quay edge
      ctx.fillStyle = '#27303f';
      ctx.fillRect(bx + 36, WATERFRONT_Y - 7, 7, 6);
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx + 35, WATERFRONT_Y - 8, 9, 2);
    }

    const grad = ctx.createLinearGradient(0, WATERFRONT_Y, 0, WORLD_HEIGHT);
    grad.addColorStop(0, '#2a6f97');
    grad.addColorStop(0.45, '#1e5b82');
    grad.addColorStop(1, '#123d5a');
    ctx.fillStyle = grad;
    ctx.fillRect(WORLD_MIN_X, WATERFRONT_Y, fullW, WORLD_HEIGHT - WATERFRONT_Y);

    // Subtle sunlit coastal shallow shelf & seawall shadow along the northern quay
    const shelfGrad = ctx.createLinearGradient(0, WATERFRONT_Y, 0, WATERFRONT_Y + 26);
    shelfGrad.addColorStop(0, 'rgba(15, 38, 58, 0.36)');
    shelfGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.14)');
    shelfGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = shelfGrad;
    ctx.fillRect(WORLD_MIN_X, WATERFRONT_Y, fullW, 26);

    // Shimmering Ponte 25 de Abril (1966) red suspension tower reflection on the western/central Tagus waters
    ctx.save();
    ctx.strokeStyle = 'rgba(210, 45, 58, 0.18)';
    ctx.lineWidth = 2;
    for (const tx of [380, 690]) {
      for (let ry = WATERFRONT_Y + 18; ry < WORLD_HEIGHT - 16; ry += 9) {
        const sway = Math.sin(this.animTime * 2.1 + ry * 0.15) * 5;
        ctx.beginPath();
        ctx.moveTo(tx - 10 + sway, ry);
        ctx.lineTo(tx + 10 + sway, ry);
        ctx.stroke();
      }
    }
    // Iconic White 12.3 km Cable-Stayed Ponte Vasco da Gama (1998) extending across the Eastern Tagus Estuary from Parque das Nacoes!
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(4720, WATERFRONT_Y + 18);
    ctx.quadraticCurveTo(5320, WATERFRONT_Y + 72, WORLD_MAX_X + 200, WATERFRONT_Y + 135);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.lineWidth = 1.6;
    for (const [px, py] of [[5080, WATERFRONT_Y + 56], [5460, WATERFRONT_Y + 86]]) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px - 6, py - 24, 4, 34);
      ctx.fillRect(px + 2, py - 24, 4, 34);
      ctx.fillRect(px - 6, py - 18, 12, 3);
      for (let k = 1; k <= 4; k += 1) {
        ctx.beginPath();
        ctx.moveTo(px, py - 20 + k * 2.5);
        ctx.lineTo(px - k * 14, py + 4);
        ctx.moveTo(px, py - 20 + k * 2.5);
        ctx.lineTo(px + k * 14, py + 8);
        ctx.stroke();
      }
    }
    ctx.font = '700 10px "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(240, 249, 255, 0.9)';
    ctx.textAlign = 'center';
    ctx.fillText('PONTE VASCO DA GAMA (1998) - MAR DA PALHA', 5260, WATERFRONT_Y + 114);
    ctx.textAlign = 'left';
    ctx.restore();

    ctx.strokeStyle = 'rgba(218, 240, 255, 0.32)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 5; row += 1) {
      const ry = WATERFRONT_Y + 22 + row * 30;
      for (let rx = 50 + (row % 2) * 70; rx < WORLD_WIDTH - 40; rx += 145) {
        const shift = Math.sin(this.animTime * 1.4 + row + rx * 0.01) * 14;
        ctx.beginPath();
        ctx.moveTo(rx + shift, ry);
        ctx.quadraticCurveTo(rx + shift + 22, ry - 4, rx + shift + 44, ry);
        ctx.stroke();
      }
    }

    const boats = [520, 1280, 1980];
    for (let i = 0; i < boats.length; i += 1) {
      const bx = boats[i] + Math.sin(this.animTime * 0.4 + i * 2) * 16;
      const by = WATERFRONT_Y + 78 + Math.cos(this.animTime * 1.2 + i) * 3;
      // V-wake ripple behind hull
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx - 22, by + 5);
      ctx.lineTo(bx - 42, by + 1);
      ctx.moveTo(bx - 22, by + 6);
      ctx.lineTo(bx - 40, by + 11);
      ctx.stroke();

      // Traditional Tagus fragata timber hull + ochre gunwale stripe
      ctx.fillStyle = '#6e3423';
      ctx.beginPath();
      ctx.moveTo(bx - 22, by);
      ctx.lineTo(bx + 22, by);
      ctx.lineTo(bx + 14, by + 9);
      ctx.lineTo(bx - 15, by + 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(bx - 18, by + 2, 36, 2);

      // Mast, lateen mainsail & forward jib
      ctx.strokeStyle = '#3e2723';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx - 2, by);
      ctx.lineTo(bx - 2, by - 31);
      ctx.stroke();

      ctx.fillStyle = i === 1 ? '#d97648' : '#faf6ee';
      ctx.beginPath();
      ctx.moveTo(bx - 1, by - 3);
      ctx.lineTo(bx - 1, by - 29);
      ctx.lineTo(bx + 18, by - 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(250, 246, 238, 0.88)';
      ctx.beginPath();
      ctx.moveTo(bx - 4, by - 4);
      ctx.lineTo(bx - 3, by - 23);
      ctx.lineTo(bx - 17, by - 4);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(235, 246, 255, 0.65)';
    ctx.font = '600 13px Georgia, serif';
    ctx.fillText('RIO TEJO  -  TAGUS WATERFRONT', 1020, WATERFRONT_Y + 142);

    // Gliding Atlantic Seagulls over the Tagus River
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 1.8;
    for (let g = 0; g < 6; g += 1) {
      const gx = ((220 + g * 380 + this.animTime * (22 + g * 3)) % (WORLD_WIDTH - 80)) + 40;
      const gy = WATERFRONT_Y + 34 + (g % 3) * 32 + Math.sin(this.animTime * 2.5 + g) * 6;
      const wflap = Math.sin(this.animTime * 5.2 + g * 1.7) * 3.5;
      ctx.beginPath();
      ctx.moveTo(gx - 8, gy + wflap);
      ctx.quadraticCurveTo(gx - 3, gy - 3, gx, gy);
      ctx.quadraticCurveTo(gx + 3, gy - 3, gx + 8, gy + wflap);
      ctx.stroke();
    }

    // Wooden & Lioz Limestone Riverside Promenade Benches overlooking the Tagus
    for (const rb of RIVERSIDE_BENCHES) {
      const isHi = nearbyInteraction?.type === 'riverside-bench' && nearbyInteraction.id === rb.id;
      const isSeatedHere = state?.seatedBenchId === rb.id;
      if (isHi || isSeatedHere) {
        ctx.strokeStyle = isSeatedHere ? '#34d399' : '#facc15';
        ctx.lineWidth = 2.4;
        drawRoundedRect(ctx, rb.x - 19, rb.y - 8, 38, 15, 4);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(rb.x - 16, rb.y - 3, 32, 11);
      ctx.fillStyle = '#8b522c';
      drawRoundedRect(ctx, rb.x - 16, rb.y - 5, 32, 9, 2);
      ctx.fill();
      ctx.strokeStyle = isHi ? '#facc15' : '#472d1b';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }

  drawTransitInfrastructure(ctx) {
    // Draw dashed Carris Bus corridors for all 6 factual Lisbon Bus routes (737, 736, 728, 746, 706, 744)
    for (const line of TRANSIT_LINES) {
      if (line.mode !== 'bus') continue;
      ctx.save();
      ctx.strokeStyle = line.color || 'rgba(27, 122, 92, 0.45)';
      ctx.globalAlpha = 0.44;
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      line.waypoints.forEach((wp, idx) => {
        if (idx === 0) ctx.moveTo(wp.x, wp.y);
        else ctx.lineTo(wp.x, wp.y);
      });
      if (line.loopType === 'cycle') ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Draw steel Lisbon streetcar rails for all 3 Carris Tram routes (28E, 15E Belem, 24E Rato)
    for (const line of TRANSIT_LINES) {
      if (line.mode !== 'tram') continue;
      ctx.save();
      ctx.strokeStyle = '#535e6b';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < line.waypoints.length - 1; i += 1) {
        const a = line.waypoints[i];
        const b = line.waypoints[i + 1];
        const horiz = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
        if (horiz) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y - 7);
          ctx.lineTo(b.x, b.y - 7);
          ctx.moveTo(a.x, a.y + 7);
          ctx.lineTo(b.x, b.y + 7);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(a.x - 7, a.y);
          ctx.lineTo(b.x - 7, b.y);
          ctx.moveTo(a.x + 7, a.y);
          ctx.lineTo(b.x + 7, b.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    const tramY = 610;
    ctx.strokeStyle = 'rgba(72, 66, 58, 0.34)';
    ctx.lineWidth = 2;
    for (let tx = 200; tx <= 2200; tx += 16) {
      ctx.beginPath();
      ctx.moveTo(tx, tramY - 10);
      ctx.lineTo(tx, tramY + 10);
      ctx.stroke();
    }
  }

  drawFunicularInfrastructure(ctx, nearbyInteraction) {
    for (const fun of FUNICULAR_LINES) {
      const tx = fun.trackX;
      // Twin steel funicular rails with mid-hill passing loop & central underground traction cable slot
      const steps = 28;
      ctx.save();
      // Central dark traction cable groove slot
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(tx, fun.bottomY);
      ctx.lineTo(tx, fun.topY);
      ctx.stroke();

      // East & West counterbalancing passing-loop rails
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.8;
      for (const side of [-1, 1]) {
        for (const railOff of [-4.5, 4.5]) {
          ctx.beginPath();
          for (let i = 0; i <= steps; i += 1) {
            const t = i / steps;
            const y = fun.bottomY + (fun.topY - fun.bottomY) * t;
            const loopFactor = Math.exp(-Math.pow((t - 0.5) / 0.16, 2));
            const x = tx + side * fun.passingHalfOffset * loopFactor + railOff;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      // Lower & Upper Funicular Station Boarding Platforms (emerald & gold totems)
      for (const [endKey, st] of [['lower', fun.lowerStation], ['upper', fun.upperStation]]) {
        const isHi =
          nearbyInteraction?.type === 'funicular-station' &&
          nearbyInteraction.id === fun.id &&
          nearbyInteraction.fromEnd === endKey;
        const px = st.platformX;
        const py = st.platformY;
        drawRoundedRect(ctx, px - 18, py - 11, 36, 22, 4);
        ctx.fillStyle = isHi ? '#b45309' : '#14532d';
        ctx.fill();
        ctx.strokeStyle = isHi ? '#fde047' : '#eab308';
        ctx.lineWidth = isHi ? 2.4 : 1.5;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = '700 8px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(fun.id === 'funicular-bica' ? 'BICA' : 'GLORIA', px, py - 1);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 6.5px "Segoe UI", sans-serif';
        ctx.fillText(endKey === 'lower' ? 'UP' : 'DOWN', px, py + 7.5);
        ctx.textAlign = 'left';
      }
      ctx.restore();
    }
  }

  drawFunicularCars(ctx, state, isEvening) {
    for (const fun of state.funiculars || []) {
      for (let ci = 0; ci < 2; ci += 1) {
        const pose = computeFunicularCarPose(fun, ci);
        const playerAboard =
          state.ridingFunicularId === fun.id && (state.ridingFunicularCarIndex || 0) === ci;
        ctx.save();
        ctx.translate(pose.x, pose.y);
        // Hillside drop shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
        drawRoundedRect(ctx, -11, -20, 24, 42, 5);
        ctx.fill();
        // Dark stepped iron undercarriage base
        ctx.fillStyle = '#1e293b';
        drawRoundedRect(ctx, -10, -19, 20, 38, 4);
        ctx.fill();
        // Bright yellow Carris wooden funicular cabin
        ctx.fillStyle = isEvening ? '#ca8a04' : (fun.bodyColor || '#eab308');
        drawRoundedRect(ctx, -9, -17, 18, 34, 4);
        ctx.fill();
        ctx.strokeStyle = playerAboard ? '#38bdf8' : '#78350f';
        ctx.lineWidth = playerAboard ? 2.4 : 1.3;
        ctx.stroke();
        // Cream clerestory roof
        ctx.fillStyle = fun.upperColor || '#fffbeb';
        drawRoundedRect(ctx, -6.5, -13, 13, 26, 3);
        ctx.fill();
        // Label & rider dot
        ctx.fillStyle = '#14532d';
        ctx.font = '800 6.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(fun.id === 'funicular-bica' ? 'BICA' : 'GLOR', 0, 2.5);
        if (playerAboard) {
          ctx.fillStyle = '#0284c7';
          ctx.beginPath();
          ctx.arc(0, -7, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  drawCableCarLines2D(ctx, state, nearbyInteraction, isEvening) {
    for (const cc of state.cableCars || []) {
      const isEW = cc.axis === 'ew';
      const isZoo = cc.cabinStyle === 'zoo-basket';
      const latOff = cc.laneOffset || 6;
      const s0 = cc.startStation;
      const s1 = cc.endStation;

      ctx.save();
      ctx.strokeStyle = isEvening ? '#94a3b8' : '#1e293b';
      ctx.lineWidth = 2;
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s0.x + (isEW ? 0 : latOff * sign), s0.y + (isEW ? latOff * sign : 0));
        ctx.lineTo(s1.x + (isEW ? 0 : latOff * sign), s1.y + (isEW ? latOff * sign : 0));
        ctx.stroke();
      }

      // Boarding stations at both ends
      for (const [endKey, st] of [['start', s0], ['end', s1]]) {
        const isHi =
          nearbyInteraction?.type === 'cablecar-station' &&
          nearbyInteraction.id === cc.id &&
          nearbyInteraction.fromEnd === endKey;
        drawRoundedRect(ctx, st.platformX - 24, st.platformY - 12, 48, 24, 5);
        ctx.fillStyle = isHi ? '#b45309' : (isZoo ? '#14532d' : '#0c4a6e');
        ctx.fill();
        ctx.strokeStyle = isHi ? '#fde047' : '#38bdf8';
        ctx.lineWidth = isHi ? 2.6 : 1.6;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = '800 7.2px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isZoo ? 'ZOO' : 'CABLE', st.platformX, st.platformY - 1);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 6.5px "Segoe UI", sans-serif';
        ctx.fillText(isEW ? (endKey === 'start' ? 'E' : 'W') : (endKey === 'start' ? 'N' : 'S'), st.platformX, st.platformY + 8);
        ctx.textAlign = 'left';
      }

      // Moving gondolas synced to live state
      const count = Math.max(1, cc.cabinCount || 4);
      for (let i = 0; i < count; i += 1) {
        const pose = computeCableCarCabinPose(cc, i, { isPlayerRide: false });
        const col = isZoo
          ? ((cc.cabinColors && cc.cabinColors[i % cc.cabinColors.length]) || '#dc2626')
          : '#0284c7';
        ctx.fillStyle = col;
        ctx.fillRect(pose.x - 6, pose.y - 5, 12, 10);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(pose.x - 6, pose.y - 5, 12, 10);
      }

      // Highlighted occupied cabin when the player is riding this cable car
      if (state.ridingCableCarId === cc.id) {
        const rp = computeCableCarCabinPose(cc, 0, { isPlayerRide: true });
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(rp.x - 8, rp.y - 6.5, 16, 13);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        ctx.strokeRect(rp.x - 8, rp.y - 6.5, 16, 13);
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, 13, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawLisbonStreetPlaques(ctx) {
    const plaques = [
      { title: 'BAIRRO ALTO', sub: 'RUA DA ROSA', x: 340, y: 358 },
      { title: 'CHIADO', sub: 'PRACA LUIS DE CAMOES', x: 950, y: 358 },
      { title: 'ALFAMA', sub: 'LARGO DAS PORTAS DO SOL', x: 1955, y: 358 }
    ];
    for (const p of plaques) {
      ctx.font = '700 10px Georgia, serif';
      const w = Math.max(ctx.measureText(p.title).width, ctx.measureText(p.sub).width) + 28;
      const h = 28;
      const px = p.x - w / 2;
      const py = p.y - h / 2;

      ctx.fillStyle = 'rgba(18, 28, 42, 0.16)';
      drawRoundedRect(ctx, px + 2, py + 2, w, h, 4);
      ctx.fill();

      ctx.fillStyle = '#faf8f3';
      drawRoundedRect(ctx, px, py, w, h, 4);
      ctx.fill();
      ctx.strokeStyle = '#1b4d89';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(27, 77, 137, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 3, py + 3, w - 6, h - 6);

      ctx.fillStyle = '#1b4d89';
      ctx.fillRect(px + 4, py + 4, 3, 3);
      ctx.fillRect(px + w - 7, py + 4, 3, 3);
      ctx.fillRect(px + 4, py + h - 7, 3, 3);
      ctx.fillRect(px + w - 7, py + h - 7, 3, 3);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#14375f';
      ctx.font = '700 9.5px Georgia, serif';
      ctx.fillText(p.title, p.x, py + 12);
      ctx.font = '600 8px "Segoe UI", sans-serif';
      ctx.fillStyle = '#3c5a7d';
      ctx.fillText(p.sub, p.x, py + 22);
    }
    ctx.textAlign = 'left';
  }

  drawResidentialBuildingOverworld(ctx, bldg, isEvening) {
    const { x, y, w, h } = bldg;
    const isFlatRoof = bldg.archEra === 'olivais-suburban' || bldg.archEra === 'expo98-contemporary';
    ctx.save();
    ctx.fillStyle = 'rgba(18, 25, 36, 0.16)';
    ctx.fillRect(x + 4, y + 6, w, h);

    if (isFlatRoof) {
      ctx.fillStyle = isEvening ? '#475569' : bldg.roofColor;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = bldg.trimColor;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y, w, h);
      // Subtle rooftop penthouse/skylight
      ctx.fillStyle = isEvening ? '#334155' : bldg.wallColor;
      ctx.fillRect(x + w * 0.34, y + h * 0.34, w * 0.32, h * 0.32);
    } else {
      const roofH = Math.round(h * 0.72);
      ctx.fillStyle = isEvening ? '#9c8f7e' : bldg.wallColor;
      ctx.fillRect(x, y + roofH, w, h - roofH);
      this.drawTerracottaRoof(ctx, x, y, w, roofH, bldg.roofColor, false);
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, w, h);
      if (bldg.hasAzulejo) {
        ctx.fillStyle = bldg.tileAccent;
        ctx.fillRect(x + 6, y + roofH + 4, w - 12, 8);
      }
    }
    if (bldg.hasGroundShop) {
      ctx.fillStyle = bldg.awningColor || bldg.trimColor || '#1b4d89';
      ctx.fillRect(x + 8, y + h - 8, w - 16, 7);
    }
    ctx.restore();
  }

  drawCityDistrictSpotOverworld(ctx, spot, isHighlighted, isEvening) {
    const x = spot.worldX;
    const y = spot.worldY;
    const w = spot.w;
    const h = spot.h;
    const accent = spot.accentColor || '#1b4d89';

    ctx.save();
    ctx.fillStyle = 'rgba(18, 25, 36, 0.22)';
    ctx.fillRect(x + 6, y + 8, w, h);

    if (isHighlighted) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
    }

    if (spot.kind === 'landmark') {
      // Iconic Greater Lisboa open-world monument block (Torre de Belem, Marques de Pombal, Campo Pequeno, Fonte Luminosa, Calatrava Oriente, etc.)
      ctx.fillStyle = spot.skylineStyle === 'campo-pequeno' ? '#9a3412' : spot.skylineStyle === 'oriente-calatrava' ? '#e2e8f0' : '#ebe3d3';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.6;
      ctx.strokeRect(x, y, w, h);

      // Architectural silhouette badge inside roof
      ctx.fillStyle = accent;
      ctx.fillRect(x + 6, y + 6, w - 12, 24);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 8.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(spot.badge || '[LANDMARK]', x + w * 0.5, y + 21, w - 18);

      // Decorative monument centerpiece
      if (spot.skylineStyle === 'alameda-fountain' || spot.skylineStyle === 'rossio-santa-justa') {
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.ellipse(x + w * 0.5, y + h * 0.56, 34, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (spot.skylineStyle === 'campo-pequeno') {
        ctx.fillStyle = '#c2410c';
        ctx.beginPath();
        ctx.arc(x + w * 0.5, y + h * 0.58, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (spot.skylineStyle === 'oriente-calatrava') {
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.4;
        for (const ox of [-44, 0, 44]) {
          ctx.beginPath();
          ctx.arc(x + w * 0.5 + ox, y + h * 0.58, 18, Math.PI, 0);
          ctx.stroke();
        }
      } else if (spot.skylineStyle === 'lisbon-zoo-gate') {
        // Historic 1884 Jardim Zoologico Moorish horseshoe arch & twin ochre turrets
        ctx.fillStyle = '#d97706';
        ctx.fillRect(x + 12, y + 34, 34, 68);
        ctx.fillRect(x + w - 46, y + 34, 34, 68);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(x + w * 0.5, y + 72, 26, Math.PI, 0);
        ctx.lineTo(x + w * 0.5 + 26, y + 102);
        ctx.lineTo(x + w * 0.5 - 26, y + 102);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#d6cbb8';
        ctx.fillRect(x + w * 0.5 - 24, y + h * 0.38, 48, 44);
        ctx.strokeStyle = '#57534e';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x + w * 0.5 - 24, y + h * 0.38, 48, 44);
      }
    } else if (spot.skylineStyle === 'supermarket-pingo-doce' || spot.skylineStyle === 'supermarket-continente' || spot.skylineStyle === 'supermarket-minipreco') {
      const sm = SUPERMARKET_BRANDS[getSupermarketBrandFromStyle(spot.skylineStyle)] || SUPERMARKET_BRANDS['pingo-doce'];
      const logoImg = getSupermarketImage(sm.key, 'logo');
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = sm.primary;
      ctx.fillRect(x, y, w, 26);
      ctx.fillStyle = sm.accent;
      ctx.fillRect(x, y + 26, w, 6);
      ctx.strokeStyle = isHighlighted ? '#facc15' : sm.dark;
      ctx.lineWidth = isHighlighted ? 3.5 : 2.2;
      ctx.strokeRect(x, y, w, h);
      // Centered illuminated logo box on roof
      ctx.fillStyle = sm.logoBg;
      ctx.fillRect(x + 14, y + 40, w - 28, 58);
      if (logoImg) {
        drawImageContain(ctx, logoImg, x + 18, y + 44, w - 36, 50);
      } else {
        ctx.fillStyle = sm.logoBg === '#000000' ? '#ffffff' : sm.primary;
        ctx.font = '800 13px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(sm.label, x + w * 0.5, y + 73);
      }
    } else {
      // Greater Lisboa Eatery or Cultural Shop facade with terracotta roof & striped awning
      const roofH = 42;
      ctx.fillStyle = spot.kind === 'eatery' ? '#f5ead6' : '#eaf2fb';
      ctx.fillRect(x, y + roofH, w, h - roofH);
      this.drawTerracottaRoof(ctx, x, y, w, roofH, spot.kind === 'eatery' ? '#b84a32' : '#1b4d89', false);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y, w, h);

      // Striped Portuguese storefront awning
      for (let i = 0; i < 6; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? accent : '#fef9c3';
        ctx.fillRect(x + 12 + i * ((w - 24) / 6), y + roofH + 4, (w - 24) / 6, 12);
      }
      // Glowing storefront windows & entrance door
      ctx.fillStyle = isEvening ? '#fde68a' : '#dbeafe';
      ctx.fillRect(x + 18, y + roofH + 26, 44, 34);
      ctx.fillRect(x + w - 62, y + roofH + 26, 44, 34);
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(x + w * 0.5 - 16, y + h - 42, 32, 42);
    }

    // Crisp Lisbon enamel plaque above doorway
    drawRoundedRect(ctx, x + 8, y + h - 22, w - 16, 18, 4);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.strokeStyle = isHighlighted ? '#facc15' : accent;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 8.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(spot.name, x + w * 0.5, y + h - 10, w - 24);
    ctx.restore();
  }

  drawOverworldCityGateways(ctx, nearbyInteraction) {
    for (const gw of OVERWORLD_CITY_GATEWAYS) {
      const isHi = nearbyInteraction?.type === 'city-avenue' && nearbyInteraction.targetZoneId === gw.toZoneId;
      const kmTxt = gw.distanceMeters >= 1000 ? `${(gw.distanceMeters / 1000).toFixed(1)}km` : `${gw.distanceMeters}m`;
      const label = `WALK -> ${gw.shortLabel} (${kmTxt})`;
      ctx.save();
      ctx.font = '700 8.5px Georgia, serif';
      const tw = ctx.measureText(label).width + 16;
      const gx = clamp(gw.x, tw * 0.5 + 8, WORLD_WIDTH - tw * 0.5 - 8);
      const gy = gw.y - 20;
      drawRoundedRect(ctx, gx - tw * 0.5, gy - 10, tw, 20, 4);
      ctx.fillStyle = isHi ? '#fef3c7' : '#faf8f3';
      ctx.fill();
      ctx.strokeStyle = isHi ? '#d97706' : '#1b4d89';
      ctx.lineWidth = isHi ? 2.4 : 1.8;
      ctx.stroke();
      ctx.fillStyle = '#14375f';
      ctx.textAlign = 'center';
      ctx.fillText(label, gx, gy + 3);
      // Blue-and-gold directional sidewalk beacon
      ctx.fillStyle = isHi ? '#f59e0b' : '#1b4d89';
      ctx.beginPath();
      ctx.arc(gw.x, gw.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawJacarandaBlossomDrift2D(ctx, state, monthInfo, isEvening) {
    if (!isJacarandaDriftSeason(monthInfo?.month ?? state.month)) return;
    const month = monthInfo?.month ?? state.month;
    const camX0 = this.camera.x - 40;
    const camX1 = this.camera.x + this.viewWidth + 40;
    const camY0 = this.camera.y - 60;
    const camY1 = this.camera.y + this.viewHeight + 40;
    const zoneVisible = JACARANDA_CORRIDOR_ZONES.some(
      (z) => z.x < camX1 && z.x + z.w > camX0 && z.y < camY1 && z.y + z.h > camY0
    );
    if (!zoneVisible) return;

    ctx.save();
    const particles = sampleJacarandaBlossomParticles(this.animTime, month);
    for (const p of particles) {
      if (p.x < camX0 || p.x > camX1 || p.y < camY0 || p.y > camY1) continue;
      // Soft ground shadow so falling blossoms read as airborne in the top-down view
      ctx.globalAlpha = p.alpha * 0.22;
      ctx.fillStyle = '#3b2a55';
      ctx.beginPath();
      ctx.ellipse(p.x + 2, p.y + 2, p.rx * 0.8, p.ry * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();

      const lift = p.z * 0.55;
      ctx.globalAlpha = p.alpha * (isEvening ? 0.78 : 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - lift, p.rx, p.ry, p.angle, 0, Math.PI * 2);
      ctx.fill();
      if (p.isTrumpetBell) {
        ctx.fillStyle = '#f5f3ff';
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(p.angle) * p.rx * 0.4, p.y - lift + Math.sin(p.angle) * p.rx * 0.4, Math.max(0.8, p.ry * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Wind-borne breeze layer: loose blossoms gliding across the corridor between canopies
    const breezeCount = month === 5 ? 48 : 36;
    const spanW = this.viewWidth + 80;
    const spanH = this.viewHeight + 100;
    for (let i = 0; i < breezeCount; i += 1) {
      const sway = Math.sin(this.animTime * 1.6 + i * 0.9) * 22;
      const wx = camX0 + ((i * 97.3 + this.animTime * (22 + (i % 5) * 6) + sway) % spanW);
      const wy = camY0 + ((i * 61.7 + this.animTime * (26 + (i % 4) * 8)) % spanH);
      const local = getJacarandaCorridorIntensity(wx, wy, month);
      if (local < 0.08) continue;
      const rot = this.animTime * (1.5 + (i % 3) * 0.4) + i;
      ctx.globalAlpha = (isEvening ? 0.7 : 0.88) * Math.min(1, 0.3 + local * 0.75);
      ctx.fillStyle = JACARANDA_PETAL_PALETTE[i % JACARANDA_PETAL_PALETTE.length];
      ctx.beginPath();
      ctx.ellipse(wx, wy, i % 3 === 0 ? 3.9 : 3.0, i % 3 === 0 ? 2.1 : 1.6, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawTreesAndBenches(ctx, state) {
    const monthInfo = getMonthInfo(state.month);
    const foliageMode = monthInfo.foliageMode || 'bloom';
    const jacBloom = monthInfo.jacarandaBloom || 0;
    const corridorJacarandas = AV_LIBERDADE_PARQUE_JACARANDAS.filter(
      (t) =>
        t.x > this.camera.x - 40 &&
        t.x < this.camera.x + this.viewWidth + 40 &&
        t.y > this.camera.y - 40 &&
        t.y < this.camera.y + this.viewHeight + 40
    );
    const osmTrees = queryNearbyOsmStreetTrees(
      this.camera.x + this.viewWidth * 0.5,
      this.camera.y + this.viewHeight * 0.5,
      Math.hypot(this.viewWidth, this.viewHeight) * 0.65 + 60
    );
    const trees = [
      ...corridorJacarandas,
      ...osmTrees.map((t) => ({
        x: t.x,
        y: t.y,
        c: t.c,
        shadow: t.jacaranda ? '#54387d' : '#295738',
        highlight: t.highlight,
        jacaranda: t.jacaranda
      })),
      { x: 482, y: 125, c: '#7a58ab', shadow: '#54387d', highlight: '#b79ae0', jacaranda: true },
      { x: 545, y: 125, c: '#7a58ab', shadow: '#54387d', highlight: '#b79ae0', jacaranda: true },
      { x: 890, y: 492, c: '#3f7d52', shadow: '#295738', highlight: '#74b886', jacaranda: false },
      { x: 1010, y: 492, c: '#3f7d52', shadow: '#295738', highlight: '#74b886', jacaranda: false },
      { x: 2178, y: 492, c: '#487f57', shadow: '#2d593a', highlight: '#7ec08d', jacaranda: false },
      { x: 350, y: 984, c: '#3f7d52', shadow: '#295738', highlight: '#74b886', jacaranda: false },
      { x: 545, y: 984, c: '#7a58ab', shadow: '#54387d', highlight: '#b79ae0', jacaranda: true },
      { x: 860, y: 984, c: '#3f7d52', shadow: '#295738', highlight: '#74b886', jacaranda: false },
      { x: 1135, y: 984, c: '#487f57', shadow: '#2d593a', highlight: '#7ec08d', jacaranda: false },
      { x: 1410, y: 984, c: '#7a58ab', shadow: '#54387d', highlight: '#b79ae0', jacaranda: true },
      { x: 1685, y: 984, c: '#3f7d52', shadow: '#295738', highlight: '#74b886', jacaranda: false },
      { x: 1895, y: 984, c: '#7a58ab', shadow: '#54387d', highlight: '#b79ae0', jacaranda: true },
      { x: 2070, y: 984, c: '#3f7d52', shadow: '#295738', highlight: '#74b886', jacaranda: false }
    ];
    for (const t of trees) {
      let cMain = t.c;
      let cShadow = t.shadow;
      let cHi = t.highlight;
      if (t.jacaranda) {
        if (foliageMode === 'bloom') {
          cMain = '#7a58ab';
          cShadow = '#54387d';
          cHi = '#b79ae0';
        } else if (foliageMode === 'spring') {
          cMain = jacBloom >= 0.3 ? '#786ca0' : '#4a8559';
          cShadow = jacBloom >= 0.3 ? '#524970' : '#2f5e3d';
          cHi = jacBloom >= 0.3 ? '#aa96d6' : '#79b885';
        } else if (foliageMode === 'lush') {
          cMain = '#377a4d';
          cShadow = '#245435';
          cHi = '#68b47c';
        } else if (foliageMode === 'autumn') {
          cMain = '#b86d28';
          cShadow = '#804816';
          cHi = '#e6a545';
        } else {
          cMain = '#4e6357';
          cShadow = '#34453c';
          cHi = '#728a7c';
        }
      } else if (foliageMode === 'autumn') {
        cMain = '#707339';
        cShadow = '#4c4f24';
        cHi = '#b59d4a';
      } else if (foliageMode === 'winter') {
        cMain = '#3a624a';
        cShadow = '#254231';
        cHi = '#5d8a6e';
      }

      // Dappled canopy ground shadow
      ctx.fillStyle = 'rgba(22, 28, 38, 0.2)';
      ctx.beginPath();
      ctx.ellipse(t.x + 5, t.y + 10, 21, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Carved Lioz limestone sidewalk planter curb & dark earth tree well
      ctx.fillStyle = '#dfd7c8';
      ctx.strokeStyle = '#8c8273';
      ctx.lineWidth = 1.1;
      ctx.fillRect(t.x - 10, t.y + 4, 20, 10);
      ctx.strokeRect(t.x - 10, t.y + 4, 20, 10);
      ctx.fillStyle = '#473628';
      ctx.fillRect(t.x - 7, t.y + 6, 14, 6);

      // Lilac blossom carpet beneath Avenida da Liberdade & Parque Eduardo VII Jacarandas at peak bloom
      if (t.corridor && jacBloom >= 0.8) {
        ctx.fillStyle = 'rgba(168, 121, 224, 0.28)';
        ctx.beginPath();
        ctx.ellipse(t.x + 3, t.y + 10, 26, 13, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fallen Jacaranda petals (May/June) or golden autumn leaves (Oct/Nov) around sidewalk tree well
      if ((t.jacaranda && jacBloom >= 0.5) || foliageMode === 'autumn') {
        ctx.fillStyle = foliageMode === 'autumn' ? 'rgba(217, 119, 6, 0.58)' : 'rgba(168, 121, 224, 0.55)';
        for (const [px, py] of [[-12, 11], [-5, 14], [7, 13], [13, 9], [-8, 7]]) {
          ctx.beginPath();
          ctx.arc(t.x + px, t.y + py, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Tapered wooden trunk & forked upper branches
      ctx.fillStyle = '#593d28';
      ctx.beginPath();
      ctx.moveTo(t.x - 4.5, t.y + 10);
      ctx.lineTo(t.x + 4.5, t.y + 10);
      ctx.lineTo(t.x + 2.8, t.y - 4);
      ctx.lineTo(t.x - 2.8, t.y - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7d583c';
      ctx.fillRect(t.x - 3.2, t.y - 2, 2, 11);

      ctx.strokeStyle = '#593d28';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(t.x - 1, t.y - 2);
      ctx.lineTo(t.x - 9, t.y - 10);
      ctx.moveTo(t.x + 1, t.y - 2);
      ctx.lineTo(t.x + 9, t.y - 9);
      ctx.stroke();

      // Multi-layered volumetric foliage clusters (deep shadow -> mid -> sunlit top crown)
      ctx.fillStyle = cShadow;
      for (const [dx, dy, r] of [[-11, -4, 10], [11, -4, 10], [0, -2, 12]]) {
        ctx.beginPath();
        ctx.arc(t.x + dx, t.y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = cMain;
      for (const [dx, dy, r] of [[-9, -9, 11], [9, -8, 11], [0, -12, 13.5], [-4, -6, 12]]) {
        ctx.beginPath();
        ctx.arc(t.x + dx, t.y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = cHi;
      for (const [dx, dy, r] of [[-5, -15, 7.5], [5, -13, 6.5], [-10, -10, 5.5], [8, -7, 4.8]]) {
        ctx.beginPath();
        ctx.arc(t.x + dx, t.y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const spot of REST_SPOTS) {
      const captured = state.memories.some((m) => m.id === spot.memory.id);

      ctx.fillStyle = '#f2eee6';
      drawRoundedRect(ctx, spot.x - 32, spot.y - 18, 64, 12, 3);
      ctx.fill();
      ctx.strokeStyle = '#1b4d89';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#1b4d89';
      for (let tx = spot.x - 26; tx <= spot.x + 20; tx += 12) {
        ctx.fillRect(tx, spot.y - 15, 6, 6);
      }

      if (spot.id !== 'bench-chiado') {
        ctx.fillStyle = '#be2f6c';
        ctx.beginPath();
        ctx.arc(spot.x - 28, spot.y - 14, 6, 0, Math.PI * 2);
        ctx.arc(spot.x + 28, spot.y - 14, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ec6ea3';
        ctx.beginPath();
        ctx.arc(spot.x - 29, spot.y - 15, 2.5, 0, Math.PI * 2);
        ctx.arc(spot.x + 27, spot.y - 15, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(25, 30, 35, 0.2)';
      ctx.fillRect(spot.x - 22, spot.y - 3, 44, 15);

      ctx.fillStyle = '#8b5a34';
      drawRoundedRect(ctx, spot.x - 22, spot.y - 7, 44, 13, 3);
      ctx.fill();
      ctx.strokeStyle = '#52321b';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 232, 200, 0.35)';
      ctx.beginPath();
      ctx.moveTo(spot.x - 20, spot.y - 2);
      ctx.lineTo(spot.x + 20, spot.y - 2);
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.fillRect(spot.x - 18, spot.y + 5, 4, 5);
      ctx.fillRect(spot.x + 14, spot.y + 5, 4, 5);

      ctx.font = '700 9px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = captured ? '#0f766e' : '#3d2f22';
      ctx.fillText(captured ? 'MIRADOURO [SAVED]' : 'MIRADOURO BENCH', spot.x, spot.y - 23);
      const perf = (state.miradouroPerformances || []).find((m) => m.spotId === spot.id);
      if (perf) {
        this.drawCharacterSprite(ctx, spot.x + 34, spot.y - 2, {
          facing: 'down',
          walkPhase: this.animTime * 3.2,
          isMoving: false,
          outfitId: perf.musicianOutfitId || spot.musicianOutfitId || 'fado-blazer',
          label: `${perf.musicianName}: "${perf.songTitle}"`,
          emoteText: state.miradouroEncore?.spotId === spot.id ? `${perf.instrument}!` : '',
          isPlayer: false
        });
      }
      ctx.textAlign = 'left';
    }
  }

  drawMetroStation(ctx, station, isHighlighted, isEvening) {
    // Authentic Metropolitano de Lisboa street entrance: stone stair canopy + red/white M mast
    ctx.save();

    if (isHighlighted) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      drawRoundedRect(ctx, station.x - 5, station.y - 5, station.w + 10, station.h + 10, 7);
      ctx.stroke();
    }

    // Drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    drawRoundedRect(ctx, station.x + 4, station.y + 5, station.w, station.h, 5);
    ctx.fill();

    // Limestone & steel headhouse / stairwell enclosure
    ctx.fillStyle = '#e5dfd3';
    drawRoundedRect(ctx, station.x, station.y, station.w, station.h, 5);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Descending escalator steps inside glazed canopy
    const innerX = station.x + 7;
    const innerY = station.y + 8;
    const innerW = station.w - 14;
    const innerH = Math.max(10, station.h - 14);
    ctx.fillStyle = isEvening ? '#1e3a5f' : '#324a66';
    ctx.fillRect(innerX, innerY, innerW, innerH);

    // Subtle descending staircase treads
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
    ctx.lineWidth = 1;
    for (let sy = innerY + 4; sy < innerY + innerH - 2; sy += 5) {
      ctx.beginPath();
      ctx.moveTo(innerX + 3, sy);
      ctx.lineTo(innerX + innerW - 3, sy);
      ctx.stroke();
    }

    // Blue glazed glass canopy roof highlight
    ctx.fillStyle = 'rgba(125, 211, 252, 0.28)';
    ctx.fillRect(innerX, innerY, innerW, Math.min(18, innerH));

    // Iconic Lisbon Metro crimson-and-white "M" totem emblem
    const mx = station.x + station.w / 2;
    const my = station.y - 6;
    ctx.fillStyle = '#c81e32';
    ctx.beginPath();
    ctx.arc(mx, my, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('M', mx, my + 4.2);

    // Line color pills (Linha Azul / Linha Verde)
    const dotStartX = mx - ((station.lineColors.length - 1) * 7);
    station.lineColors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(dotStartX + i * 14, station.y + station.h - 6, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Crisp station name tag
    const shortName = station.name.replace('Metro ', '');
    ctx.font = '700 8.5px "Segoe UI", sans-serif';
    const labelW = ctx.measureText(shortName).width + 10;
    drawRoundedRect(ctx, mx - labelW / 2, station.y + station.h + 2, labelW, 13, 3);
    ctx.fillStyle = 'rgba(18, 34, 56, 0.88)';
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText(shortName, mx, station.y + station.h + 11.5);

    ctx.restore();
  }


  drawLisbonStreetlamps(ctx, isEvening, isGolden) {
    const lamps = [
      ...queryNearbyOsmStreetLamps(
        this.camera.x + this.viewWidth * 0.5,
        this.camera.y + this.viewHeight * 0.5,
        Math.hypot(this.viewWidth, this.viewHeight) * 0.65 + 40
      ),
      { x: 455, y: 220 },
      { x: 878, y: 220 },
      { x: 1028, y: 220 },
      { x: 1425, y: 220 },
      { x: 1810, y: 220 },
      { x: 878, y: 542 },
      { x: 1028, y: 542 },
      { x: 1425, y: 542 },
      { x: 1810, y: 542 },
      { x: 455, y: 868 },
      { x: 1028, y: 868 },
      { x: 1660, y: 868 },
      { x: 2120, y: 868 }
    ];

    for (const lamp of lamps) {
      if (isEvening || isGolden) {
        const glowRadius = isEvening ? 46 : 26;
        const glow = ctx.createRadialGradient(lamp.x, lamp.y - 14, 2, lamp.x, lamp.y - 14, glowRadius);
        glow.addColorStop(0, isEvening ? 'rgba(255, 226, 130, 0.5)' : 'rgba(255, 220, 130, 0.22)');
        glow.addColorStop(1, 'rgba(255, 226, 130, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lamp.x, lamp.y - 14, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#242f3d';
      ctx.fillRect(lamp.x - 1.5, lamp.y - 16, 3, 18);
      ctx.fillRect(lamp.x - 4, lamp.y, 8, 3);
      ctx.fillStyle = isEvening || isGolden ? '#ffe082' : '#d8e4ee';
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y - 18, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  drawSeasonalOverworldDecor(ctx, monthInfo, isEvening, nearbyInteraction = null) {
    const style = monthInfo?.decorStyle;
    if (!style) return;

    ctx.save();
    const xs = [360, 560, 760, 960, 1160, 1360, 1560, 1760, 1960];

    if (style === 'christmas-lights' || style === 'janeiras-stars') {
      const isDec = style === 'christmas-lights';
      for (const x of xs) {
        ctx.strokeStyle = isDec ? 'rgba(253, 224, 71, 0.78)' : 'rgba(250, 204, 21, 0.52)';
        ctx.lineWidth = isDec ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(x, 540);
        ctx.quadraticCurveTo(x + 16, 610, x, 678);
        ctx.stroke();
        for (let k = 0; k <= 6; k += 1) {
          const t = k / 6;
          const by = 540 + t * 138;
          const bx = x + Math.sin(t * Math.PI) * 16;
          ctx.fillStyle = k === 3 ? '#fef08a' : '#fde68a';
          ctx.beginPath();
          ctx.arc(bx, by, k === 3 ? (isDec ? 5.5 : 4) : 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (isDec) {
        // Illuminated Praca Luis de Camoes Christmas Tree in 2D map
        for (const [tx, ty] of [[992, 440], [1855, 536]]) {
          ctx.fillStyle = '#14532d';
          ctx.beginPath();
          ctx.moveTo(tx - 16, ty + 6);
          ctx.lineTo(tx + 16, ty + 6);
          ctx.lineTo(tx, ty - 28);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(tx, ty - 29, 4.5, 0, Math.PI * 2);
          ctx.fill();
          for (const [ox, oy, col] of [[-6, -2, '#ef4444'], [5, -4, '#fde047'], [0, -14, '#38bdf8'], [-4, -10, '#fde047']]) {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(tx + ox, ty + oy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    } else if (
      style === 'carnaval' ||
      style === 'cravos-25-abril' ||
      style === 'santos-populares' ||
      style === 'alfama-fado' ||
      style === 'marathon-banners'
    ) {
      const palettes = {
        carnaval: ['#ec4899', '#facc15', '#06b6d4', '#10b981', '#ef4444'],
        'cravos-25-abril': ['#dc2626', '#15803d', '#dc2626', '#facc15'],
        'santos-populares': ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ffffff'],
        'alfama-fado': ['#881337', '#eab308', '#9f1239', '#fef08a'],
        'marathon-banners': ['#1d4ed8', '#facc15', '#0284c7']
      };
      const cols = palettes[style] || ['#ef4444', '#facc15'];
      for (const x of xs) {
        ctx.strokeStyle = isEvening ? 'rgba(203, 213, 225, 0.45)' : 'rgba(51, 65, 85, 0.48)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, 540);
        ctx.lineTo(x, 678);
        ctx.stroke();
        for (let k = 0; k < 7; k += 1) {
          const fy = 548 + k * 18;
          ctx.fillStyle = cols[k % cols.length];
          ctx.beginPath();
          ctx.moveTo(x, fy);
          ctx.lineTo(x + 9, fy + 5);
          ctx.lineTo(x, fy + 10);
          ctx.closePath();
          ctx.fill();
        }
        if (style === 'cravos-25-abril') {
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(x, 608, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (style === 'summer-sun' || style === 'summer-festival') {
      for (const [px, py, col] of [
        [994, 452, '#0284c7'],
        [1098, 534, '#d97706'],
        [1030, 982, '#dc2626'],
        [1465, 982, '#0f766e']
      ]) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
        ctx.beginPath();
        ctx.arc(px + 3, py + 4, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff9f0';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.arc(px, py, 14, 0, Math.PI * 0.5);
        ctx.lineTo(px, py);
        ctx.arc(px, py, 14, Math.PI, Math.PI * 1.5);
        ctx.fill();
      }
    }
    if (monthInfo.hasCastanhaVendors) {
      for (const cv of CASTANHA_VENDORS) {
        const cx = cv.x;
        const cy = cv.y;
        const isHi = nearbyInteraction?.type === 'castanha-cart' && nearbyInteraction.id === cv.id;
        if (isHi) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.4;
          drawRoundedRect(ctx, cx - 14, cy - 12, 28, 22, 4);
          ctx.stroke();
        }
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(cx - 10, cy - 8, 20, 14);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(cx - 6, cy - 5, 12, 6);
        // Tiny kraft-paper chestnut cones ready for sale (3 EUR)
        ctx.fillStyle = '#f5e6c8';
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 2);
        ctx.lineTo(cx - 10, cy - 8);
        ctx.lineTo(cx - 5, cy - 8);
        ctx.closePath();
        ctx.fill();
        const rise = (this.animTime * 12) % 14;
        ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
        ctx.beginPath();
        ctx.arc(cx, cy - 10 - rise, 5, 0, Math.PI * 2);
        ctx.fill();
        this.drawCharacterSprite(ctx, cx + 18, cy, {
          facing: 'down',
          walkPhase: 0,
          isMoving: false,
          outfitId: 'tile-artisan',
          label: `${cv.vendorName} (Castanhas)`,
          emoteText: cv.cry,
          isPlayer: false
        });
      }
    }
    ctx.restore();
  }

  drawTransitStop(ctx, stop, isHighlighted, isEvening) {
    const px = stop.platformX;
    const py = stop.platformY;
    const isTram = stop.mode === 'tram';
    const postColor = isTram ? '#d9980c' : '#1b7a5c';

    ctx.fillStyle = isHighlighted ? 'rgba(245, 158, 11, 0.28)' : 'rgba(255, 252, 245, 0.65)';
    drawRoundedRect(ctx, px - 28, py - 12, 56, 24, 6);
    ctx.fill();
    ctx.strokeStyle = postColor;
    ctx.lineWidth = isHighlighted ? 2.5 : 1.5;
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.fillRect(px + 18, py - 22, 3, 22);
    ctx.fillStyle = postColor;
    drawRoundedRect(ctx, px + 7, py - 33, 26, 14, 3);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 8.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    const routeTag = stop.routeNumber || (isTram ? '28E' : 'BUS');
    ctx.fillText(routeTag, px + 20, py - 23);

    if (isEvening) {
      ctx.fillStyle = 'rgba(255, 232, 158, 0.24)';
      ctx.beginPath();
      ctx.arc(px, py, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#1e293b';
    ctx.font = '600 9.2px "Segoe UI", sans-serif';
    ctx.fillText(stop.stopName.split(' (')[0], px, py + 20);
    ctx.textAlign = 'left';
  }

  drawTransitVehicle(ctx, vehicle, playerAboard, isEvening, remoteAboard = []) {
    ctx.save();
    ctx.translate(vehicle.x, vehicle.y);
    ctx.rotate(vehicle.heading);

    const isTram = vehicle.mode === 'tram';
    const len = isTram ? 60 : 80;
    const wid = isTram ? 18 : 22;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    drawRoundedRect(ctx, -len / 2 + 3, -wid / 2 + 4, len, wid, isTram ? 6 : 5);
    ctx.fill();

    if (isEvening) {
      const beam = ctx.createLinearGradient(len / 2, 0, len / 2 + (isTram ? 66 : 82), 0);
      beam.addColorStop(0, isTram ? 'rgba(255, 236, 153, 0.54)' : 'rgba(248, 250, 252, 0.58)');
      beam.addColorStop(1, 'rgba(255, 236, 153, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(len / 2, isTram ? -4 : -10);
      ctx.lineTo(len / 2 + (isTram ? 66 : 82), -24);
      ctx.lineTo(len / 2 + (isTram ? 66 : 82), 24);
      ctx.lineTo(len / 2, isTram ? 4 : 10);
      ctx.closePath();
      ctx.fill();
    }

    if (isTram) {
      // Exposed black latticed metal cowcatchers (salva-vidas) front and rear
      ctx.fillStyle = '#18181b';
      ctx.fillRect(len / 2 - 1, -wid / 2 + 4, 5, wid - 8);
      ctx.fillRect(-len / 2 - 4, -wid / 2 + 4, 5, wid - 8);

      // Narrow canary-yellow vintage body
      ctx.fillStyle = '#eab308';
      drawRoundedRect(ctx, -len / 2, -wid / 2, len, wid, 6);
      ctx.fill();
      ctx.strokeStyle = '#422006';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Cream raised clerestory monitor roof
      ctx.fillStyle = '#fdfbf7';
      drawRoundedRect(ctx, -len / 2 + 6, -wid / 2 + 3.5, len - 12, wid - 7, 4);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 6 narrow wooden-framed side windows
      ctx.fillStyle = '#1e3a5f';
      for (let wx = -len / 2 + 8; wx <= len / 2 - 12; wx += 7) {
        ctx.fillRect(wx, -wid / 2 + 0.8, 4.5, 2.2);
        ctx.fillRect(wx, wid / 2 - 3, 4.5, 2.2);
      }

      // Single central round brass headlamp
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(len / 2 - 0.5, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Forward pantograph diamond + rear diagonal trolley pole
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(4, -6);
      ctx.lineTo(12, 0);
      ctx.lineTo(4, 6);
      ctx.moveTo(8, -6);
      ctx.lineTo(8, 6);
      // Rear diagonal trolley pole
      ctx.moveTo(-4, 0);
      ctx.lineTo(-27, 0);
      ctx.stroke();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(-27, 0, 2, 0, Math.PI * 2);
      ctx.fill();

      // Classic black-on-white route badge
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(14, -5.5, 13, 11);
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(14, -5.5, 13, 11);
      ctx.fillStyle = '#09090b';
      ctx.font = '800 6.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(vehicle.routeNumber || '28E', 20.5, 2.5);
    } else {
      // Protruding black wing mirrors at front corners
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(len / 2 - 3, -wid / 2 - 4, 4, 4);
      ctx.fillRect(len / 2 - 3, wid / 2, 4, 4);

      // Modern wide low-floor Carris yellow coach with charcoal-slate trim
      ctx.fillStyle = '#facc15';
      drawRoundedRect(ctx, -len / 2, -wid / 2, len, wid, 5);
      ctx.fill();
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Subtle orange & teal modern Carris fade accent stripes on sides
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-len / 2 + 6, -wid / 2 + 1, 18, 2.2);
      ctx.fillRect(-len / 2 + 6, wid / 2 - 3.2, 18, 2.2);
      ctx.fillStyle = '#0d9488';
      ctx.fillRect(-len / 2 + 24, -wid / 2 + 1, 14, 2.2);
      ctx.fillRect(-len / 2 + 24, wid / 2 - 3.2, 14, 2.2);

      // Prominent aerodynamic white rooftop AC/CNG pod (NO pantograph!)
      ctx.fillStyle = '#f1f5f9';
      drawRoundedRect(ctx, -20, -wid / 2 + 4.5, 40, wid - 9, 4);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.fillRect(-8, -5, 14, 10);

      // Full-width dark panoramic front windshield
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(len / 2 - 7, -wid / 2 + 3, 5.5, wid - 6);

      // Twin sleek white-LED headlights
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(len / 2 - 1.5, -wid / 2 + 3, 2, 5.5);
      ctx.fillRect(len / 2 - 1.5, wid / 2 - 8.5, 2, 5.5);

      // Amber LED route indicator
      ctx.fillStyle = '#09090b';
      ctx.fillRect(23, -6, 12, 12);
      ctx.fillStyle = '#f59e0b';
      ctx.font = '800 7px "Consolas", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(vehicle.routeNumber || '737', 29, 2.6);
    }

    // Brake taillights glowing red when yielding to a pedestrian
    if (vehicle.yielding) {
      ctx.fillStyle = '#ff4d4d';
      ctx.fillRect(-len / 2 - 1.2, -wid / 2 + 3, 2.6, isTram ? 4.5 : 7);
      ctx.fillRect(-len / 2 - 1.2, wid / 2 - (isTram ? 7.5 : 10), 2.6, isTram ? 4.5 : 7);
    }

    if (playerAboard) {
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, -len / 2 - 4, -wid / 2 - 4, len + 8, wid + 8, 10);
      ctx.stroke();

      ctx.fillStyle = '#d4583b';
      ctx.beginPath();
      ctx.arc(-10, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6d5b8';
      ctx.beginPath();
      ctx.arc(-10, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Show connected multiplayer travelers riding aboard this tram or bus
    if (Array.isArray(remoteAboard) && remoteAboard.length > 0) {
      remoteAboard.slice(0, 3).forEach((rp, idx) => {
        const outfit = getOutfitById(rp.outfitId);
        const rx = -22 + idx * 14;
        ctx.fillStyle = outfit.ringColor;
        ctx.beginPath();
        ctx.arc(rx, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = outfit.skinColor;
        ctx.beginPath();
        ctx.arc(rx, 0, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();

    if (vehicle.yielding) {
      const tag = `${vehicle.badge} YIELDING`;
      ctx.font = '700 9px "Segoe UI", sans-serif';
      const tw = ctx.measureText(tag).width + 12;
      drawRoundedRect(ctx, vehicle.x - tw / 2, vehicle.y + 20, tw, 16, 4);
      ctx.fillStyle = 'rgba(153, 27, 27, 0.9)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef2f2';
      ctx.fillText(tag, vehicle.x, vehicle.y + 31);
      ctx.textAlign = 'left';
    } else if (vehicle.currentStopId) {
      const tag = playerAboard ? 'ABOARD - AT STOP' : `${vehicle.badge} AT STOP`;
      ctx.font = '700 9.5px "Segoe UI", sans-serif';
      const tw = ctx.measureText(tag).width + 12;
      drawRoundedRect(ctx, vehicle.x - tw / 2, vehicle.y + 20, tw, 16, 4);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(tag, vehicle.x, vehicle.y + 31);
      ctx.textAlign = 'left';
    }
  }

  drawCharacterSprite(ctx, x, y, opts) {
    const outfit = opts.outfitId ? getOutfitById(opts.outfitId) : null;
    const styleType = opts.styleType || (outfit ? outfit.styleType : 'trench');
    const primary = opts.primaryColor || opts.tunicColor || (outfit ? outfit.primaryColor : '#1b4d89');
    const secondary = opts.secondaryColor || opts.scarfColor || (outfit ? outfit.secondaryColor : '#d4583b');
    const accent = opts.accentColor || (outfit ? outfit.accentColor : '#eab308');
    const pantsColor = opts.pantsColor || (outfit ? outfit.pantsColor : '#3b2b22');
    const shoesColor = opts.shoesColor || pantsColor;
    const hairColor = opts.hairColor || (outfit ? outfit.hairColor : '#2d211b');
    const skinColor = opts.skinColor || (outfit ? outfit.skinColor : '#f2cfb2');
    const ringColor = outfit ? outfit.ringColor : '#d4583b';
    const hatType = opts.hatType ?? (outfit ? outfit.hatType : 'none');
    const isTraveler = Boolean(opts.isPlayer || opts.isRemotePlayer);

    const bob = opts.isMoving ? Math.sin(opts.walkPhase) * 2.5 : 0;
    const legSwing = opts.isMoving ? Math.sin(opts.walkPhase) * 4 : 0;

    ctx.save();

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y + 11, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Highlight ground ring for active players (distinct color per clothing style)
    if (isTraveler) {
      ctx.strokeStyle = opts.isPlayer ? ringColor : ringColor;
      ctx.lineWidth = opts.isPlayer ? 2.0 : 1.7;
      if (opts.isRemotePlayer) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(x, y + 11, 13.5, 6.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Shoes / boots / legs
    ctx.fillStyle = shoesColor;
    ctx.beginPath();
    ctx.arc(x - 4, y + 8 + legSwing * 0.45, 3.4, 0, Math.PI * 2);
    ctx.arc(x + 4, y + 8 - legSwing * 0.45, 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Backpack visible when facing away
    if (isTraveler && opts.facing === 'up') {
      ctx.fillStyle = '#8b4c28';
      drawRoundedRect(ctx, x - 7, y - 5 + bob, 14, 11, 3);
      ctx.fill();
      ctx.strokeStyle = '#3d2514';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Clothing silhouettes: 6 distinct cloth styles
    if (styleType === 'sundress') {
      // Flared pleated Mediterranean sundress with contrasting waist sash
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 7 + bob);
      ctx.lineTo(x + 6, y - 7 + bob);
      ctx.lineTo(x + 11, y + 8 + bob);
      ctx.lineTo(x - 11, y + 8 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3f1d1d';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // White waist sash & bow
      ctx.fillStyle = secondary;
      ctx.fillRect(x - 7.5, y - 1 + bob, 15, 3);
      // Hem lace border
      ctx.fillStyle = secondary;
      ctx.fillRect(x - 10, y + 5.5 + bob, 20, 2);
      // Pleat lines
      ctx.strokeStyle = 'rgba(80, 20, 20, 0.35)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x - 3, y + 2 + bob);
      ctx.lineTo(x - 5, y + 7 + bob);
      ctx.moveTo(x + 3, y + 2 + bob);
      ctx.lineTo(x + 5, y + 7 + bob);
      ctx.stroke();
    } else if (styleType === 'poncho') {
      // Wide triangular-draped bohemian woven poncho cape with gold diamond stripe & fringe tassels
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 7 + bob);
      ctx.lineTo(x + 7, y - 7 + bob);
      ctx.lineTo(x + 12, y + 5 + bob);
      ctx.lineTo(x, y + 8.5 + bob);
      ctx.lineTo(x - 12, y + 5 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f3d33';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Woven golden geometric band
      ctx.fillStyle = secondary;
      ctx.fillRect(x - 9, y - 1 + bob, 18, 3);
      ctx.fillStyle = accent;
      ctx.fillRect(x - 2, y - 1 + bob, 4, 3);
      // Bottom cream fringe tassels
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.1;
      for (let fx = x - 9; fx <= x + 9; fx += 3) {
        ctx.beginPath();
        ctx.moveTo(fx, y + 5.5 + bob);
        ctx.lineTo(fx, y + 8.5 + bob);
        ctx.stroke();
      }
    } else if (styleType === 'sailor') {
      // Classic Breton horizontal-striped maritime knit sweater + neckerchief
      ctx.fillStyle = primary;
      drawRoundedRect(ctx, x - 8, y - 7 + bob, 16, 15, 4.5);
      ctx.fill();
      ctx.fillStyle = secondary;
      ctx.fillRect(x - 7.5, y - 4 + bob, 15, 2.2);
      ctx.fillRect(x - 7.5, y + 0.2 + bob, 15, 2.2);
      ctx.fillRect(x - 7.5, y + 4.4 + bob, 15, 2.2);
      ctx.strokeStyle = '#182436';
      ctx.lineWidth = 1.2;
      drawRoundedRect(ctx, x - 8, y - 7 + bob, 16, 15, 4.5);
      ctx.stroke();
      // Knotted golden-ochre maritime neckerchief
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 7 + bob);
      ctx.lineTo(x + 6, y - 7 + bob);
      ctx.lineTo(x, y - 2 + bob);
      ctx.closePath();
      ctx.fill();
    } else if (styleType === 'overalls') {
      // Collared ochre shirt under indigo denim dungaree overalls with straps & brass buttons
      ctx.fillStyle = secondary;
      drawRoundedRect(ctx, x - 8, y - 7 + bob, 16, 15, 4.5);
      ctx.fill();
      // Denim overalls bib & lower shorts/trousers
      ctx.fillStyle = primary;
      ctx.fillRect(x - 6.5, y - 1 + bob, 13, 9);
      ctx.fillRect(x - 5.5, y - 7 + bob, 3, 7);
      ctx.fillRect(x + 2.5, y - 7 + bob, 3, 7);
      // Center pocket & brass buckles
      ctx.strokeStyle = '#182436';
      ctx.lineWidth = 1.2;
      drawRoundedRect(ctx, x - 8, y - 7 + bob, 16, 15, 4.5);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x - 5, y - 2 + bob, 2, 2);
      ctx.fillRect(x + 3, y - 2 + bob, 2, 2);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x - 3.5, y + 1.5 + bob, 7, 4);
    } else if (styleType === 'blazer') {
      // Tailored cream linen summer jacket with open V-lapels over a plum waistcoat
      ctx.fillStyle = primary;
      drawRoundedRect(ctx, x - 8.5, y - 7 + bob, 17, 15, 4);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Open V waistcoat & crisp white shirt collar
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(x - 4.5, y - 7 + bob);
      ctx.lineTo(x + 4.5, y - 7 + bob);
      ctx.lineTo(x + 3, y + 7 + bob);
      ctx.lineTo(x - 3, y + 7 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(x - 3, y - 7 + bob);
      ctx.lineTo(x + 3, y - 7 + bob);
      ctx.lineTo(x, y - 2 + bob);
      ctx.closePath();
      ctx.fill();
      // Gold lapel pocket square
      ctx.fillStyle = accent;
      ctx.fillRect(x + 4, y - 2 + bob, 3, 2);
    } else {
      // Classic Lisbon double-breasted trench coat with brass buttons & draped hanging scarf
      ctx.fillStyle = primary;
      drawRoundedRect(ctx, x - 8, y - 7 + bob, 16, 15, 4.5);
      ctx.fill();
      ctx.strokeStyle = '#182436';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Brass trench buttons
      ctx.fillStyle = accent;
      ctx.fillRect(x - 3, y + bob, 1.8, 1.8);
      ctx.fillRect(x + 1.5, y + bob, 1.8, 1.8);
      ctx.fillRect(x - 3, y + 4 + bob, 1.8, 1.8);
      ctx.fillRect(x + 1.5, y + 4 + bob, 1.8, 1.8);
      // Draped scarf + vertical scarf tail
      ctx.fillStyle = secondary;
      ctx.fillRect(x - 7, y - 6.5 + bob, 14, 3.8);
      ctx.fillRect(x + 2, y - 3 + bob, 3.5, 8);
    }

    // Long flowing hair behind head for sundress & poncho styles
    if (styleType === 'sundress' || styleType === 'poncho') {
      ctx.fillStyle = hairColor;
      drawRoundedRect(ctx, x - 8.5, y - 16 + bob, 17, 11, 5);
      ctx.fill();
    }

    // Head
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(x, y - 13 + bob, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2b22';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Hair cap
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(x, y - 15.5 + bob, 7.2, Math.PI, Math.PI * 2);
    ctx.fill();

    // Distinct Headwear per clothing style
    if (hatType === 'sunhat') {
      // Wide-brimmed straw sun hat with navy ribbon
      ctx.fillStyle = '#ecd298';
      ctx.beginPath();
      ctx.ellipse(x, y - 19 + bob, 12.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#92672a';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#e6c278';
      ctx.beginPath();
      ctx.arc(x, y - 19.5 + bob, 6.2, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.fillRect(x - 6, y - 20.5 + bob, 12, 2.2);
    } else if (hatType === 'beret') {
      // Angled wool beret with tiny top stem
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.ellipse(x + 1.5, y - 20.5 + bob, 8.8, 4.2, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillRect(x + 1, y - 25.5 + bob, 1.8, 2.5);
    } else if (hatType === 'headband') {
      // Woven colorful bohemian headband
      ctx.fillStyle = secondary;
      ctx.fillRect(x - 7, y - 18.5 + bob, 14, 2.6);
      ctx.fillStyle = primary;
      ctx.fillRect(x - 2, y - 18.5 + bob, 4, 2.6);
    } else if (hatType === 'flatcap') {
      // Tweed newsboy flat cap with forward brim
      ctx.fillStyle = '#5c4938';
      ctx.beginPath();
      ctx.ellipse(x, y - 19.5 + bob, 8.2, 4, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3d2f23';
      ctx.fillRect(x - 7.5, y - 19.5 + bob, 16, 2.5);
    } else if (hatType === 'fedora') {
      // Classic tailored Lisbon fedora with gold hatband
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(x, y - 19 + bob, 11, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      drawRoundedRect(ctx, x - 6.2, y - 26 + bob, 12.4, 7.5, 2.5);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(x - 6, y - 20.8 + bob, 12, 2);
    } else if (hatType === 'sweatband') {
      ctx.fillStyle = accent;
      ctx.fillRect(x - 7, y - 18.2 + bob, 14, 2.4);
    } else if (hatType === 'cap') {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(x, y - 19.2 + bob, 7.8, 3.6, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      const visorX = opts.facing === 'left' ? x - 11.5 : x - 2;
      ctx.fillRect(visorX, y - 19.2 + bob, 13.5, 2.2);
    }

    // Eyes
    ctx.fillStyle = '#1e293b';
    if (opts.facing === 'down') {
      ctx.fillRect(x - 3, y - 13 + bob, 2, 2);
      ctx.fillRect(x + 1.5, y - 13 + bob, 2, 2);
    } else if (opts.facing === 'left') {
      ctx.fillRect(x - 4.5, y - 13 + bob, 2, 2);
    } else if (opts.facing === 'right') {
      ctx.fillRect(x + 2.5, y - 13 + bob, 2, 2);
    }

    // Rain umbrella canopy carried by locals on rainy Atlantic days
    if (opts.hasUmbrella) {
      const uCols = ['#1d4ed8', '#b91c1c', '#0f766e', '#ca8a04', '#4338ca'];
      const uCol = uCols[Math.abs(Math.round(x)) % uCols.length];
      ctx.fillStyle = uCol;
      ctx.beginPath();
      ctx.arc(x, y - 24 + bob, 13, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Crisp player nameplate above head when in multiplayer
    const hatTopY = hatType !== 'none' ? y - 28 + bob : y - 23 + bob;
    if (opts.label) {
      ctx.font = '700 9.5px "Segoe UI", sans-serif';
      const labelW = Math.ceil(ctx.measureText(opts.label).width) + 12;
      const pillY = hatTopY - 16;
      drawRoundedRect(ctx, x - labelW / 2, pillY, labelW, 15, 4);
      ctx.fillStyle = opts.isPlayer ? 'rgba(20, 50, 88, 0.92)' : 'rgba(255, 255, 255, 0.94)';
      ctx.fill();
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = opts.isPlayer ? '#ffffff' : '#143258';
      ctx.fillText(opts.label, x, pillY + 10.5);
    }

    // Subtle wordless voice-wave ripple when speaking out loud (never typed text!)
    if (opts.emoteText) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      for (let a = 1; a <= 3; a += 1) {
        ctx.beginPath();
        ctx.arc(x + 9, y - 14 + bob, 3 + a * 3.2, -0.6, 0.6);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawTimeOfDayOverlay(ctx, phase, monthInfo = getMonthInfo()) {
    const rain = monthInfo?.rainIntensity || 0;
    const style = monthInfo?.decorStyle || '';

    if (phase.id === 'golden') {
      ctx.fillStyle = 'rgba(235, 136, 48, 0.14)';
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    } else if (phase.id === 'evening') {
      ctx.fillStyle = 'rgba(18, 32, 66, 0.34)';
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    } else if ((monthInfo?.sunBrightness || 1) >= 1.15) {
      ctx.fillStyle = 'rgba(255, 248, 214, 0.11)';
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }

    if (rain >= 0.14) {
      ctx.save();
      if (rain >= 0.65) {
        ctx.fillStyle = 'rgba(71, 95, 120, 0.18)';
        ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
      }
      const dropCount = Math.round(30 + rain * 135);
      ctx.strokeStyle = `rgba(214, 236, 252, ${0.28 + rain * 0.34})`;
      ctx.lineWidth = rain >= 0.7 ? 1.4 : 1.05;
      ctx.beginPath();
      for (let i = 0; i < dropCount; i += 1) {
        const speed = 360 + (i % 5) * 70 + rain * 200;
        const rx = ((i * 97.3 + this.animTime * 80) % (this.viewWidth + 60)) - 30;
        const ry = ((i * 53.7 + this.animTime * speed) % (this.viewHeight + 50)) - 25;
        const len = 10 + rain * 15;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - len * 0.22, ry + len);
      }
      ctx.stroke();
      ctx.restore();
    }

    if (style === 'carnaval' || style === 'cravos-25-abril' || style === 'jacaranda-bloom' || style === 'autumn-leaves') {
      ctx.save();
      const cols =
        style === 'carnaval'
          ? ['#ec4899', '#facc15', '#06b6d4', '#10b981', '#ef4444']
          : style === 'cravos-25-abril'
            ? ['#dc2626', '#ef4444', '#b91c1c']
            : style === 'jacaranda-bloom'
              ? ['#9b72cf', '#b796e6']
              : ['#d97706', '#b45309', '#f59e0b'];
      const count = style === 'carnaval' ? 32 : 20;
      for (let i = 0; i < count; i += 1) {
        const px = ((i * 107.1 + this.animTime * 34 + Math.sin(this.animTime * 2 + i) * 16) % (this.viewWidth + 30)) - 15;
        const py = ((i * 63.9 + this.animTime * 40) % (this.viewHeight + 30)) - 15;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.ellipse(px, py, 3.4, 1.8, this.animTime * 2 + i, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawBairroAltoPartyAtmosphere(ctx, state, partyLit) {
    // Criss-crossing overhead festoon party light strings atop Bairro Alto (outside Bar da Noite & Sao Pedro!)
    ctx.save();
    const bulbCols = ['#fde047', '#f472b6', '#fb923c', '#38bdf8', '#c084fc'];
    for (const bx of [82, 165, 255, 350, 455, 575, 695]) {
      ctx.strokeStyle = partyLit ? 'rgba(244, 114, 182, 0.58)' : 'rgba(51, 65, 85, 0.35)';
      ctx.lineWidth = partyLit ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(bx, 196);
      ctx.quadraticCurveTo(bx + 10, 222, bx, 246);
      ctx.stroke();
      for (let i = 1; i <= 4; i += 1) {
        const by = 196 + i * 10;
        const col = bulbCols[(i + Math.round(bx / 50)) % bulbCols.length];
        if (partyLit) {
          const tw = 0.72 + 0.28 * Math.sin(this.animTime * 4.5 + bx + i);
          const gl = ctx.createRadialGradient(bx + 4, by, 1, bx + 4, by, 11 * tw);
          gl.addColorStop(0, col);
          gl.addColorStop(1, 'rgba(244, 114, 182, 0)');
          ctx.fillStyle = gl;
          ctx.beginPath();
          ctx.arc(bx + 4, by, 11 * tw, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = partyLit ? '#fffbeb' : col;
        ctx.beginPath();
        ctx.arc(bx + 4, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawMiniMap(ctx, state) {
    const mw = 178;
    const mh = 102;
    const mx = this.viewWidth - mw - 10;
    const my = 10;
    const spanW = WORLD_MAX_X - WORLD_MIN_X;
    const spanH = WORLD_HEIGHT - WORLD_MIN_Y;
    const pxMap = (wx) => mx + ((wx - WORLD_MIN_X) / spanW) * mw;
    const pyMap = (wy) => my + ((wy - WORLD_MIN_Y) / spanH) * mh;

    ctx.save();
    drawRoundedRect(ctx, mx - 4, my - 4, mw + 8, mh + 22, 8);
    ctx.fillStyle = 'rgba(18, 31, 48, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = 'rgba(232, 224, 210, 0.16)';
    ctx.fillRect(mx, my, mw, pyMap(WATERFRONT_Y) - my);
    ctx.fillStyle = '#256c94';
    ctx.fillRect(mx, pyMap(WATERFRONT_Y), mw, my + mh - pyMap(WATERFRONT_Y));

    for (const line of TRANSIT_LINES) {
      ctx.strokeStyle = line.mode === 'tram' ? 'rgba(250, 204, 21, 0.72)' : 'rgba(52, 211, 153, 0.45)';
      ctx.lineWidth = line.mode === 'tram' ? 1.3 : 1;
      ctx.beginPath();
      line.waypoints.forEach((wp, idx) => {
        if (idx === 0) ctx.moveTo(pxMap(wp.x), pyMap(wp.y));
        else ctx.lineTo(pxMap(wp.x), pyMap(wp.y));
      });
      if (line.loopType === 'cycle') ctx.closePath();
      ctx.stroke();
    }

    for (const venue of VENUES) {
      const visited = state.visitedVenues.includes(venue.id);
      ctx.fillStyle = visited ? '#34d399' : '#fbbf24';
      ctx.fillRect(pxMap(venue.x), pyMap(venue.y), 2.8, 2.8);
    }

    for (const spot of CITY_DISTRICT_SPOTS) {
      ctx.fillStyle = spot.kind === 'landmark' ? '#38bdf8' : '#f59e0b';
      ctx.fillRect(pxMap(spot.worldX), pyMap(spot.worldY), 3, 3);
    }

    for (const st of ALL_METRO_STATIONS) {
      if (!Number.isFinite(st.doorX)) continue;
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(pxMap(st.doorX) - 2, pyMap(st.doorY) - 2, 4, 4);
    }

    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(pxMap(FERRY_TERMINAL.doorX) - 2.5, pyMap(FERRY_TERMINAL.doorY) - 2, 5, 4);

    for (const v of state.vehicles) {
      ctx.fillStyle = v.mode === 'tram' ? '#fde047' : '#34d399';
      ctx.beginPath();
      ctx.arc(pxMap(v.x), pyMap(v.y), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (Array.isArray(state.remotePlayers)) {
      for (const rp of state.remotePlayers) {
        const outfit = getOutfitById(rp.outfitId);
        let rx = rp.x;
        let ry = rp.y;
        if (rp.mode === 'interior' && rp.currentVenueId) {
          const v = findEnterableVenueById(rp.currentVenueId);
          if (v) {
            rx = v.doorX;
            ry = v.doorY;
          }
        } else if (rp.mode === 'metro' && rp.metroStationId) {
          const st = ALL_METRO_STATIONS.find((item) => item.id === rp.metroStationId);
          if (st && Number.isFinite(st.doorX)) {
            rx = st.doorX;
            ry = st.doorY;
          }
        } else if (rp.mode === 'ferry') {
          rx = FERRY_TERMINAL.doorX;
          ry = FERRY_TERMINAL.doorY;
        }
        ctx.fillStyle = outfit.ringColor;
        ctx.beginPath();
        ctx.arc(pxMap(rx), pyMap(ry), 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    const myOutfit = getOutfitById(state.player.outfitId);
    ctx.fillStyle = myOutfit.ringColor;
    ctx.beginPath();
    ctx.arc(pxMap(state.player.x), pyMap(state.player.y), 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 8px "Segoe UI", sans-serif';
    ctx.fillText('BELEM', mx + 4, my + mh + 12);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('CIDADE DE LISBOA', mx + 52, my + mh + 12);
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('ORIENTE', mx + 138, my + mh + 12);
    ctx.restore();
  }

  drawInteractionBanner(ctx, interaction) {
    if (!interaction) return;
    // Conversations with shopkeepers, bartenders, showcase docents & street/waterfront vendors
    // happen in spoken European Portuguese audio rather than canvas text bubbles!
    if (
      interaction.type === 'counter' ||
      interaction.type === 'display' ||
      interaction.type === 'castanha-cart' ||
      interaction.type === 'south-bank-spot'
    ) {
      return;
    }
    const bw = Math.min(540, this.viewWidth - 40);
    const bh = 46;
    const bx = (this.viewWidth - bw) / 2;
    const by = this.viewHeight - bh - 12;

    ctx.save();
    drawRoundedRect(ctx, bx, by, bw, bh, 9);
    ctx.fillStyle = 'rgba(18, 34, 56, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#f5b841';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(interaction.label, this.viewWidth / 2, by + 19, bw - 24);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 11px "Segoe UI", sans-serif';
    ctx.fillText(interaction.sublabel, this.viewWidth / 2, by + 36, bw - 24);
    ctx.restore();
  }

}

export const overworld2dMethods = {};
for (const key of Object.getOwnPropertyNames(_Mixin.prototype)) {
  if (key !== 'constructor') {
    overworld2dMethods[key] = _Mixin.prototype[key];
  }
}
