import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildOverworldPath } from '../src/app/pathfinding.js';
import { geoToLisboaWorld } from '../src/app/osmMap.js';
import { LisboaStreetView3DRenderer } from '../src/streetview3d.js';
import { computeRiverBridgeVisibility, blendHexWithFog, getSunShadowVector, findNearestStreetName, STREET_TREES, STREET_LAMPS } from '../src/render/street3d/constants.js';

import {
  NEIGHBORHOODS,
  ALL_LISBOA_NEIGHBORHOODS,
  getNeighborhoodAt,
  DECORATIVE_STRUCTURES,
  EXPO98_PARK_STRUCTURES,
  OUTER_LISBOA_PARK_ZONES,
  OUTER_LISBOA_PARK_STRUCTURES,
  AV_LIBERDADE_PARQUE_JACARANDAS,
  JACARANDA_CORRIDOR_ZONES,
  JACARANDA_PETAL_PALETTE,
  isJacarandaDriftSeason,
  getJacarandaCorridorIntensity,
  sampleJacarandaBlossomParticles,
  LISBOA_STAIRCASES,
  MIRADOURO_VIEWPOINTS,
  FADO_TRACKS,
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
  LISBOA_WALKING_NETWORK,
  LISBOA_CITY_MAP_NODES,
  getWalkingAvenuesFrom,
  computeLisboaWalkingRoute,
  computeMetroNetworkRoute,
  getStationLineIds,
  getDirectStationsOnLine,
  VENUES,
  LISBOA_RESIDENTIAL_BUILDINGS,
  REST_SPOTS,
  TRANSIT_LINES,
  AMBIENT_NPCS,
  SEASONAL_CROWD_NPCS,
  RIVERSIDE_JOGGERS,
  RIVERSIDE_BENCHES,
  CASTANHA_VENDORS,
  CASTANHA_CONE_ITEM,
  FUNICULAR_LINES,
  CABLE_CAR_LINES,
  BAIRRO_ALTO_PARTY_REVELERS,
  isBairroAltoPartyTime,
  getTerrainElevation,
  getTerrainSlope,
  OSM_ROADS,
  OSM_STREET_TREES,
  OSM_STREET_LAMPS,
  OSM_STREET_PROPS,
  queryNearbyResidentialBuildings,
  queryNearbyOsmStreetTrees,
  queryNearbyOsmStreetLamps,
  queryNearbyOsmStreetProps,
  isBuildingRectFree,
  pointToSegmentProjection,
  TAGUS_COASTLINE,
  latLonToWorld,
  worldToLatLon,
  getTagusCoastYAtX,
  isPointInTagusRiver,
  LISBOA_MONTHS,
  DEFAULT_MONTH,
  getMonthInfo,
  PLAYER_OUTFITS,
  MULTIPLAYER_SPAWN_POINTS,
  getAllTransitStops,
  getAllMemoryCatalog
} from '../src/data.js';
import {
  MemoriesGameEngine,
  INITIAL_EUROS,
  INITIAL_ENERGY,
  INITIAL_FULLNESS,
  DAY_START_MINUTES,
  OVERNIGHT_COST_EUR,
  LOW_FUND_STIPEND_AMOUNT,
  INTERIOR_STATIONS,
  BASE_WALK_SPEED,
  PLAYER_RADIUS,
  PERSON_SEPARATION_DIST,
  isOverworldPositionValid,
  isInteriorPositionValid,
  isFerryPierPositionValid,
  isCityDistrictPositionValid,
  getCityDistrictById,
  isPointInVehicleLane,
  isPointOnSidewalk,
  pointIntersectsVehicle,
  vehiclesOverlapOBB,
  getVehicleDimensions,
  SOLID_OVERWORLD_RECTS,
  formatClock,
  getDayPhase,
  computeCableCarCabinPose
} from '../src/engine.js';
import { LisboaCanvasRenderer } from '../src/renderer.js';
import { buildCalcadaTextureData } from '../src/streetview3d.js';
import { computeSoundscapeProfile, LisboaSoundEngine, PT_AUDIO_MANIFEST } from '../src/audio.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

test('dataset & spatial integrity: all 15 buildings enterable, 3 real Metro stations, Cais do Sodre Ferry Port, realistic speeds, and 26 memories', () => {
  assert.deepEqual(
    NEIGHBORHOODS.map((n) => n.id),
    ['bairro-alto', 'chiado', 'alfama']
  );
  // Every single building on the map is enterable; only the outdoor Camoes bronze monument is non-enterable
  assert.equal(
    DECORATIVE_STRUCTURES.every((s) => s.style === 'monument'),
    true,
    'Every building on the map must be in VENUES so players can enter and explore it'
  );
  assert.equal(VENUES.length, 16);
  assert.ok(VENUES.some((v) => v.id === 'se-de-lisboa'), 'Se de Lisboa must be an enterable venue');
  assert.ok(VENUES.some((v) => v.id === 'bar-bairro-alto'), 'Bar da Noite must be an enterable venue at the top of Bairro Alto');
  assert.equal(METRO_STATIONS.length, 3);
  assert.equal(FERRY_DESTINATIONS.length, 3);
  assert.deepEqual(FERRY_DESTINATIONS.map((d) => d.id), ['cacilhas', 'seixal', 'montijo']);
  assert.equal(REST_SPOTS.length, 3);
  assert.equal(TRANSIT_LINES.length, 9);
  assert.deepEqual(
    TRANSIT_LINES.map((l) => l.routeNumber),
    ['28E', '737', '15E', '24E', '736', '728', '746', '706', '744']
  );
  assert.equal(getAllMemoryCatalog().length, 27);

  // Realistic speeds: walking must be noticeably slower than both Tram 28E and Carris Bus 737/758
  const tramLine = TRANSIT_LINES.find((l) => l.mode === 'tram');
  const busLine = TRANSIT_LINES.find((l) => l.mode === 'bus');
  assert.ok(BASE_WALK_SPEED <= 70, `Expected realistic slow walk speed <= 70 px/s, got ${BASE_WALK_SPEED}`);
  assert.ok(
    BASE_WALK_SPEED * 1.5 < tramLine.speedPxPerSec && tramLine.speedPxPerSec < busLine.speedPxPerSec,
    `Expected walk (${BASE_WALK_SPEED}) * 1.5 < tram (${tramLine.speedPxPerSec}) < bus (${busLine.speedPxPerSec})`
  );

  // Each of the 3 ferry destinations has an explorable waterfront townscape with 3 interactive spots
  for (const dest of FERRY_DESTINATIONS) {
    assert.ok(Array.isArray(dest.townSpots) && dest.townSpots.length === 3, `Expected 3 townSpots in ${dest.id}`);
    assert.ok(dest.townSpots.some((s) => s.kind === 'eatery' && s.items.length >= 2));
    assert.ok(dest.townSpots.some((s) => s.kind === 'landmark'));
    assert.ok(dest.townSpots.some((s) => s.kind === 'shop' && s.items.length >= 2));
  }

  // Cais do Sodre Ferry Terminal sits cleanly at the Tagus riverfront with valid sidewalk approach
  assert.equal(isOverworldPositionValid(FERRY_TERMINAL.spawnOutside.x, FERRY_TERMINAL.spawnOutside.y), true);
  assert.equal(isPointInVehicleLane(FERRY_TERMINAL.spawnOutside.x, FERRY_TERMINAL.spawnOutside.y), false);
  assert.equal(isFerryPierPositionValid(380, 220), true);

  // Public Domain Portuguese Fado MP3s exist on disk and are cited in assets/SOURCES.md
  assert.ok(FADO_TRACKS.length >= 3);
  for (const track of FADO_TRACKS) {
    const absAudio = path.join(ROOT_DIR, track.src.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(absAudio), `Missing Fado audio file: ${absAudio}`);
    assert.ok(fs.statSync(absAudio).size > 100000, `Expected non-empty Fado MP3: ${absAudio}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'assets', 'SOURCES.md')), 'assets/SOURCES.md citation file must exist');

  // Authentic Lisbon geography: no Metro station inside hilltop Bairro Alto
  assert.equal(
    METRO_STATIONS.some((s) => s.neighborhood === 'bairro-alto'),
    false,
    'Bairro Alto should accurately have no underground Metro station inside its hilltop grid'
  );

  for (const station of METRO_STATIONS) {
    assert.ok(
      isOverworldPositionValid(station.spawnOutside.x, station.spawnOutside.y),
      `Metro spawnOutside collides with obstacle for ${station.id}`
    );
    assert.equal(
      isPointInVehicleLane(station.spawnOutside.x, station.spawnOutside.y),
      false,
      `Metro spawnOutside should sit safely on the sidewalk for ${station.id}`
    );
  }

  const allStaffNames = new Set();
  for (const venue of VENUES) {
    assert.ok(
      isOverworldPositionValid(venue.spawnOutside.x, venue.spawnOutside.y),
      `Venue spawnOutside collides with obstacle for ${venue.id}`
    );
    assert.equal(
      isPointInVehicleLane(venue.spawnOutside.x, venue.spawnOutside.y),
      false,
      `Venue spawnOutside should sit safely on the sidewalk for ${venue.id}`
    );
    assert.ok(venue.proprietor && venue.proprietorRole, `Venue ${venue.id} must have a named person in charge`);
    assert.equal(allStaffNames.has(venue.proprietor), false, `Duplicate staff name: ${venue.proprietor}`);
    allStaffNames.add(venue.proprietor);
    if (venue.cashierName) {
      assert.ok(venue.cashierRole, `Venue ${venue.id} cashier must have a role`);
      assert.equal(allStaffNames.has(venue.cashierName), false, `Duplicate cashier name: ${venue.cashierName}`);
      allStaffNames.add(venue.cashierName);
    }
    assert.ok(venue.phrase?.pt && venue.phrase?.pronunciation && venue.phrase?.en);
    assert.ok(venue.memory?.id && venue.memory?.title && venue.memory?.caption);
    assert.ok(Array.isArray(venue.items) && venue.items.length >= 2);
  }

  // Verify bakeries stock breads & pastries and have a dedicated cashier
  const bakery = VENUES.find((v) => v.id === 'casa-da-rosa');
  assert.equal(bakery.interiorTheme.layout, 'bakery');
  assert.ok(bakery.cashierName, 'Casa da Rosa bakery should have a dedicated cashier');
  assert.ok(bakery.items.length >= 4, 'Casa da Rosa bakery should stock breads and pastries');
  assert.ok(bakery.items.some((i) => i.name.includes('Pao de Mafra')));
  assert.ok(bakery.items.some((i) => i.name.includes('Pastel de Nata')));

  const confeitaria = VENUES.find((v) => v.id === 'arcadas-chiado');
  assert.equal(confeitaria.interiorTheme.layout, 'bakery');
  assert.ok(confeitaria.cashierName, 'Arcadas do Chiado confeitaria should have a dedicated cashier');
  assert.ok(confeitaria.items.length >= 3);

  // Verify restaurants stock full Portuguese meals and have a dedicated cashier
  for (const restId of ['tasca-do-fado', 'taberna-sardinha']) {
    const rest = VENUES.find((v) => v.id === restId);
    assert.equal(rest.interiorTheme.layout, 'restaurant');
    assert.ok(rest.cashierName, `Restaurant ${restId} should have a dedicated cashier`);
    const foodItems = rest.items.filter((i) => i.kind === 'food');
    assert.ok(foodItems.length >= 4, `Restaurant ${restId} should serve at least 4 food dishes`);
  }

  for (const stop of getAllTransitStops()) {
    assert.ok(
      isOverworldPositionValid(stop.platformX, stop.platformY),
      `Transit stop platform collides with obstacle for ${stop.stopId}`
    );
    assert.equal(
      isPointInVehicleLane(stop.platformX, stop.platformY),
      false,
      `Transit stop platform should sit safely on the sidewalk for ${stop.stopId}`
    );
  }

  for (const spot of REST_SPOTS) {
    assert.ok(
      isOverworldPositionValid(spot.x, spot.y + 22),
      `Rest bench approach collides with obstacle for ${spot.id}`
    );
  }

  assert.ok(RIVERSIDE_BENCHES.length >= 6, 'Expected Tagus riverside benches along the seawall');
  assert.ok(CASTANHA_VENDORS.length >= 4, 'Expected seasonal Castanha nut vendor locations');
  assert.equal(RIVERSIDE_JOGGERS.length, 5, 'Expected 5 warm-month Tagus riverside joggers (3 historic waterfront + 2 Parque das Nacoes)');
  for (const jogger of RIVERSIDE_JOGGERS) {
    assert.equal(isPointOnSidewalk(jogger.x, jogger.y), true, `Jogger ${jogger.id} start must sit on promenade sidewalk`);
    assert.equal(isPointOnSidewalk(jogger.minX, jogger.y), true, `Jogger ${jogger.id} minX must sit on promenade sidewalk`);
    assert.equal(isPointOnSidewalk(jogger.maxX, jogger.y), true, `Jogger ${jogger.id} maxX must sit on promenade sidewalk`);
    assert.equal(isPointInVehicleLane(jogger.x, jogger.y), false, `Jogger ${jogger.id} must stay clear of vehicle lanes`);
  }

  // All multiplayer spawn points sit safely on the sidewalk off vehicle lanes and do not overlap
  assert.ok(PLAYER_OUTFITS.length >= 6, 'Expected at least 6 distinct traveler cloth styles');
  const outfitIds = new Set(PLAYER_OUTFITS.map((o) => o.id));
  const styleTypes = new Set(PLAYER_OUTFITS.map((o) => o.styleType));
  assert.equal(outfitIds.size, PLAYER_OUTFITS.length, 'Outfit IDs must be unique');
  assert.equal(styleTypes.size, PLAYER_OUTFITS.length, 'Each outfit must have a distinct cloth silhouette styleType');
  assert.ok(MULTIPLAYER_SPAWN_POINTS.length >= 6);
  for (let i = 0; i < MULTIPLAYER_SPAWN_POINTS.length; i += 1) {
    const pt = MULTIPLAYER_SPAWN_POINTS[i];
    assert.equal(isOverworldPositionValid(pt.x, pt.y), true, `Spawn ${i} invalid`);
    assert.equal(isPointInVehicleLane(pt.x, pt.y), false, `Spawn ${i} inside vehicle lane`);
    for (let j = i + 1; j < MULTIPLAYER_SPAWN_POINTS.length; j += 1) {
      const other = MULTIPLAYER_SPAWN_POINTS[j];
      const d = Math.hypot(pt.x - other.x, pt.y - other.y);
      assert.ok(d >= PERSON_SEPARATION_DIST, `Spawn points ${i} and ${j} too close: ${d}`);
    }
  }

  // All ambient Lisbon locals and seasonal crowds patrol strictly on sidewalks (never in the middle of streets)
  for (const npc of [...AMBIENT_NPCS, ...SEASONAL_CROWD_NPCS]) {
    assert.equal(isPointInVehicleLane(npc.x, npc.y), false, `NPC ${npc.id} spawns in vehicle lane`);
    assert.equal(isPointOnSidewalk(npc.x, npc.y), true, `NPC ${npc.id} must spawn on a sidewalk`);
    assert.ok(npc.speed <= 24, `Expected calm strolling NPC speed <= 24 px/s for ${npc.id}, got ${npc.speed}`);
    const mid = (npc.min + npc.max) / 2;
    const pts =
      npc.patrolAxis === 'x'
        ? [[npc.min, npc.y], [mid, npc.y], [npc.max, npc.y]]
        : [[npc.x, npc.min], [npc.x, mid], [npc.x, npc.max]];
    for (const [px, py] of pts) {
      assert.equal(isPointInVehicleLane(px, py), false, `NPC ${npc.id} patrol enters vehicle lane at (${px},${py})`);
      assert.equal(isPointOnSidewalk(px, py), true, `NPC ${npc.id} patrol leaves sidewalk at (${px},${py})`);
    }
  }

  // Verify 12-month Lisboa climate & cultural calendar integrity
  assert.equal(LISBOA_MONTHS.length, 12);
  assert.equal(getMonthInfo(12).decorStyle, 'christmas-lights');
  assert.equal(getMonthInfo(2).decorStyle, 'carnaval');
  assert.equal(getMonthInfo(4).decorStyle, 'cravos-25-abril');
  assert.equal(getMonthInfo(6).decorStyle, 'santos-populares');
  assert.ok(getMonthInfo(7).sunBrightness >= 1.2 && getMonthInfo(7).crowdExtra >= 5);
  assert.ok(getMonthInfo(11).rainIntensity >= 0.85);
});

test('AC-01: initial state, continuous sidewalk walking, collision safety, and neighborhood transitions', () => {
  const engine = new MemoriesGameEngine();
  const state = engine.getState();

  assert.equal(state.mode, 'overworld');
  assert.equal(state.euros, INITIAL_EUROS);
  assert.equal(state.energy, INITIAL_ENERGY);
  assert.equal(state.fullness, INITIAL_FULLNESS);
  assert.equal(state.day, 1);
  assert.equal(state.minutesOfDay, DAY_START_MINUTES);
  assert.equal(state.currentNeighborhoodId, 'chiado');
  assert.equal(isOverworldPositionValid(state.player.x, state.player.y), true);
  assert.equal(isPointInVehicleLane(state.player.x, state.player.y), false);

  // Walk west along Chiado toward Bairro Alto (follow real sidewalk / west)
  for (let i = 0; i < 160 && state.currentNeighborhoodId !== 'bairro-alto'; i += 1) {
    engine.tick(0.1, { x: -1, y: i % 10 < 3 ? -0.4 : 0 });
  }
  assert.equal(state.currentNeighborhoodId, 'bairro-alto');
  assert.ok(state.visitedNeighborhoods.includes('bairro-alto'));
  assert.ok(state.energy < INITIAL_ENERGY);
  assert.ok(state.fullness < INITIAL_FULLNESS);
  assert.ok(state.stats.distanceWalkedPx > 200);

  // Move to Alfama edge sidewalk and walk east into Alfama (continuous overworld)
  const alfamaVenue = VENUES.find((v) => v.id === 'se-de-lisboa');
  engine.setPlayerPosition(alfamaVenue.spawnOutside.x - 40, alfamaVenue.spawnOutside.y);
  for (let i = 0; i < 40 && state.currentNeighborhoodId !== 'alfama'; i += 1) {
    engine.tick(0.1, { x: 1, y: 0 });
  }
  assert.equal(state.currentNeighborhoodId, 'alfama');
  assert.ok(state.visitedNeighborhoods.includes('alfama'));
  assert.equal(isOverworldPositionValid(state.player.x, state.player.y), true);
});

test('AC-02: boarding Tram 28E and Carris Bus, bell & Proxima Paragem announcements, disembarking onto sidewalks, and transit memories', () => {
  const engine = new MemoriesGameEngine();
  const state = engine.getState();

  const tramRes = engine.boardTransitAtStop('stop-tram-camoes', { waitIfApproaching: true });
  assert.equal(tramRes.ok, true);
  assert.equal(state.ridingVehicleId, 'tram-28e');
  assert.equal(state.euros, 120 - 3.1);
  assert.equal(state.stats.tramRides, 1);
  assert.ok(state.memories.some((m) => m.id === 'mem-ride-tram-28e'));

  const startX = state.player.x;
  const scrollBefore = state.tramScrollOffset;
  for (let i = 0; i < 20; i += 1) {
    engine.tick(0.1, { x: 0, y: 0 });
  }
  assert.notEqual(state.player.x, startX);
  assert.ok(state.tramScrollOffset > scrollBefore, 'In-tram cityscape scroll offset should advance while moving');

  // Press [E] while riding Tram 28E between stops -> rings bell and announces "Proxima Paragem: <Next Stop>"
  const tramVehicle = state.vehicles.find((v) => v.id === 'tram-28e');
  assert.equal(tramVehicle.currentStopId, null);
  const tramBellRes = engine.triggerNearbyInteraction();
  assert.equal(tramBellRes.ok, true);
  assert.equal(tramBellRes.alighted, false);
  assert.equal(state.alightAtNextStop, true);
  assert.ok(state.transitAnnouncement);
  assert.equal(state.transitAnnouncement.vehicleMode, 'tram');
  assert.equal(state.transitAnnouncement.ringBell, true);
  assert.ok(state.transitAnnouncement.text.startsWith('Proxima Paragem: '));

  const disembarkRes = engine.disembarkTransit({ immediateToNextStop: true });
  assert.equal(disembarkRes.ok, true);
  assert.equal(disembarkRes.alighted, true);
  assert.equal(state.ridingVehicleId, null);
  assert.equal(isOverworldPositionValid(state.player.x, state.player.y), true);
  assert.equal(isPointInVehicleLane(state.player.x, state.player.y), false);

  const busRes = engine.boardTransitAtStop('stop-bus-santa-luzia', { waitIfApproaching: true });
  assert.equal(busRes.ok, true);
  assert.equal(state.ridingVehicleId, 'bus-737-758');
  assert.equal(state.stats.busRides, 1);
  assert.ok(state.memories.some((m) => m.id === 'mem-ride-carris-bus'));

  // Let bus pull out from stop, then press [E] to ring Carris bus STOP bell & announce Proxima Paragem
  for (let i = 0; i < 18; i += 1) {
    engine.tick(0.1, { x: 0, y: 0 });
  }
  const busBellRes = engine.triggerNearbyInteraction();
  assert.equal(busBellRes.ok, true);
  assert.equal(state.alightAtNextStop, true);
  assert.equal(state.transitAnnouncement.vehicleMode, 'bus');
  assert.equal(state.transitAnnouncement.ringBell, true);
  assert.ok(state.transitAnnouncement.text.startsWith('Proxima Paragem: '));

  const busExit = engine.disembarkTransit({ immediateToNextStop: true });
  assert.equal(busExit.ok, true);
  assert.equal(state.ridingVehicleId, null);
  assert.equal(isPointInVehicleLane(state.player.x, state.player.y), false);
});

test('AC-03 & AC-04: entering Cafe A Brasileira & shops, walking interiors, eating, buying souvenirs, and exiting cleanly', () => {
  const engine = new MemoriesGameEngine();
  const state = engine.getState();

  state.energy = 50;
  state.fullness = 40;

  const enterRes = engine.enterVenue('cafe-do-poeta');
  assert.equal(enterRes.ok, true);
  assert.equal(enterRes.venue.name, 'Cafe A Brasileira');
  assert.equal(state.mode, 'interior');
  assert.equal(state.currentVenueId, 'cafe-do-poeta');
  assert.equal(isInteriorPositionValid(state.player.x, state.player.y), true);
  assert.ok(state.memories.some((m) => m.id === 'mem-cafe-do-poeta'));
  assert.ok(state.learnedPhrases.some((p) => p.source === 'Cafe A Brasileira'));

  const yBefore = state.player.y;
  for (let i = 0; i < 8; i += 1) {
    engine.tick(0.1, { x: 0, y: -1 });
  }
  assert.ok(state.player.y < yBefore);
  assert.equal(isInteriorPositionValid(state.player.x, state.player.y), true);

  const eurosBefore = state.euros;
  const orderRes = engine.purchaseVenueItem('item-bica-nata');
  assert.equal(orderRes.ok, true);
  assert.equal(state.euros, Math.round((eurosBefore - 3.5) * 100) / 100);
  assert.equal(state.fullness, 62);
  assert.equal(state.energy, 80);
  assert.equal(state.stats.mealsEaten, 1);
  assert.ok(state.memories.some((m) => m.id === 'mem-milestone-taste'));
  // Verify ordering food gives a plate and seats the player at the dining table with visible outcome!
  assert.ok(state.seatedDining, 'Ordering food in a restaurant or cafe must create an active seatedDining plate state');
  assert.equal(state.seatedDining.active, true);
  assert.equal(state.seatedDining.itemId, 'item-bica-nata');
  assert.equal(state.player.x, 562);
  assert.equal(state.player.y, 252);
  assert.equal(state.player.facing, 'right');
  assert.equal(isInteriorPositionValid(state.player.x, state.player.y), true);
  assert.equal(state.indoorActivity?.type, 'dining');
  assert.equal(state.seatedDining.servingType, 'plate', 'Ordering food (Bica & Pastel de Nata) must serve a plate');

  // Ordering a drink (Galao Quente em Copo Alto) in the cafe serves a GLASS, not a plate!
  const galaoRes = engine.purchaseVenueItem('item-galao-bolo');
  assert.equal(galaoRes.ok, true);
  assert.equal(state.seatedDining?.servingType, 'glass', 'Ordering a drink must serve a glass');

  // Verify talking to proprietor and inspecting venue display also produce visible indoor outcomes
  const talkRes = engine.talkToProprietor();
  assert.equal(talkRes.ok, true);
  assert.equal(state.indoorActivity?.type, 'dialogue');
  assert.equal(state.indoorActivity?.proprietor, enterRes.venue.proprietor);

  const inspectRes = engine.inspectVenueDisplay();
  assert.equal(inspectRes.ok, true);
  assert.equal(state.indoorActivity?.type, 'inspect');
  assert.equal(state.player.x, 175);
  assert.equal(state.player.y, 245);
  assert.equal(isInteriorPositionValid(state.player.x, state.player.y), true);

  const exitRes = engine.exitVenue();
  assert.equal(exitRes.ok, true);
  assert.equal(state.mode, 'overworld');
  assert.equal(state.currentVenueId, null);
  assert.equal(state.seatedDining, null);
  assert.equal(state.indoorActivity, null);
  assert.equal(isOverworldPositionValid(state.player.x, state.player.y), true);

  assert.equal(engine.enterVenue('oficina-azulejos').ok, true);
  const buyRes = engine.purchaseVenueItem('item-azulejo-coaster');
  assert.equal(buyRes.ok, true);
  assert.equal(state.satchel.length, 1);
  assert.equal(state.satchel[0].name, 'Cobalt Azulejo Tile');
  assert.equal(state.indoorActivity?.type, 'souvenir');
  assert.equal(state.indoorActivity?.itemId, 'item-azulejo-coaster');
  assert.ok(state.memories.some((m) => m.id === 'mem-milestone-keepsake'));
  assert.ok(state.memories.some((m) => m.id === 'mem-oficina-azulejos'));
  assert.equal(engine.exitVenue().ok, true);

  // Enter Se de Lisboa (1147 Cathedral), acquire Cloister pass, and exit cleanly
  const seRes = engine.enterVenue('se-de-lisboa');
  assert.equal(seRes.ok, true);
  assert.equal(seRes.venue.name, 'Se de Lisboa');
  assert.equal(state.mode, 'interior');
  assert.ok(state.memories.some((m) => m.id === 'mem-se-de-lisboa'));
  assert.ok(state.learnedPhrases.some((p) => p.source === 'Se de Lisboa'));
  assert.equal(engine.purchaseVenueItem('item-se-cloister-pass').ok, true);
  assert.equal(engine.exitVenue().ok, true);
  assert.equal(isPointInVehicleLane(state.player.x, state.player.y), false);

  // Verify polite riverside jogger collision avoidance around pedestrians (never running through people!)
  engine.setMonth(7, { silent: true }); // July has warm-month joggers active
  assert.ok(state.joggers.length >= 2, 'Expected warm-month riverside joggers in July');
  const jog = state.joggers[1];
  const jHomeY = jog.y;
  jog.patrolAxis = 'x';
  jog.min = jog.x - 40;
  jog.max = jog.x + 120;
  jog.homeY = jHomeY;
  jog.dir = 1;
  jog.avoidSide = 0;
  const jogStartX = jog.x;
  // Place a stationary pedestrian directly in the jogger's path 44u ahead
  engine.setPlayerPosition(jogStartX + 44, jHomeY);
  let minSepToPlayer = Infinity;
  let maxLatOffset = 0;
  for (let step = 0; step < 35; step += 1) {
    engine.updateJoggers(0.05);
    const d = Math.hypot(jog.x - state.player.x, jog.y - state.player.y);
    if (d < minSepToPlayer) minSepToPlayer = d;
    const lat = Math.abs(jog.y - jHomeY);
    if (lat > maxLatOffset) maxLatOffset = lat;
  }
  assert.ok(jog.x > jogStartX + 58, `Expected jogger to curve around and pass player, reached delta=${(jog.x - jogStartX).toFixed(1)}`);
  assert.ok(maxLatOffset >= 10, `Expected jogger to arc laterally around pedestrian, maxLatOffset=${maxLatOffset}`);
  assert.ok(minSepToPlayer >= 16.5, `Expected jogger never to pass through pedestrian (minSep=${minSepToPlayer})`);

  // Verify authentic Lisboa Metro station characteristics across all 3 stations
  for (const st of METRO_STATIONS) {
    assert.ok(st.undergroundTheme?.architect, `Metro station ${st.id} must specify its Lisbon architect`);
    assert.ok(st.undergroundTheme?.artist, `Metro station ${st.id} must specify its Portuguese azulejo/mural artist`);
    assert.ok(st.undergroundTheme?.muralStyle, `Metro station ${st.id} must specify its muralStyle`);
  }

  // Verify critical Drink -> Glass vs Food -> Plate distinction in both Bar and Restaurant
  assert.equal(engine.enterVenue('bar-bairro-alto').ok, true);
  const barDrinkRes = engine.purchaseVenueItem('item-imperial');
  assert.equal(barDrinkRes.ok, true);
  assert.equal(state.seatedDining?.servingType, 'glass', 'Ordering a drink in Bar da Noite must give a glass');
  assert.ok(state.statusMessage.includes('Received a glass of'), `Expected glass status message, got: ${state.statusMessage}`);
  assert.equal(engine.exitVenue().ok, true);

  assert.equal(engine.enterVenue('tasca-do-fado').ok, true);
  const restFoodRes = engine.purchaseVenueItem('item-caldo-verde');
  assert.equal(restFoodRes.ok, true);
  assert.equal(state.seatedDining?.servingType, 'plate', 'Ordering food in Tasca do Fado restaurant must give a plate');
  assert.ok(state.statusMessage.includes('Received a plate of'), `Expected plate status message, got: ${state.statusMessage}`);
  const restDrinkRes = engine.purchaseVenueItem('item-vinho-tinto-dao');
  assert.equal(restDrinkRes.ok, true);
  assert.equal(state.seatedDining?.servingType, 'glass', 'Ordering a wine drink in Tasca do Fado restaurant must give a glass');
  assert.ok(state.statusMessage.includes('Received a glass of'), `Expected glass status message, got: ${state.statusMessage}`);
  assert.equal(engine.exitVenue().ok, true);

  // Verify accurately placed Lisbon Statues and Chafariz Water Fountains in DECORATIVE_STRUCTURES
  const statues = DECORATIVE_STRUCTURES.filter((s) => s.monumentType === 'statue');
  const fountains = DECORATIVE_STRUCTURES.filter((s) => s.monumentType === 'fountain');
  assert.ok(statues.length >= 2, 'Expected at least 2 historic Lisbon bronze statues (Camoes & Poeta Chiado)');
  assert.ok(fountains.length >= 2, 'Expected at least 2 historic Lisbon water fountains (Chafariz do Carmo & Chafariz d\'El-Rei)');
  for (const struct of DECORATIVE_STRUCTURES) {
    const cx = struct.x + struct.w * 0.5;
    const cy = struct.y + struct.h * 0.5;
    assert.equal(isPointInVehicleLane(cx, cy), false, `Monument ${struct.id} must not sit in a vehicle lane`);
  }
  state.energy = 60;
  const fountRes = engine.interactWithMonument('fountain-chafariz-carmo');
  assert.equal(fountRes.ok, true);
  assert.equal(fountRes.monumentType, 'fountain');
  assert.equal(state.energy, 68);
  const statRes = engine.interactWithMonument('statue-poeta-chiado');
  assert.equal(statRes.ok, true);
  assert.equal(statRes.monumentType, 'statue');
  assert.equal(state.energy, 73);
});

test('AC-05 & AC-06: non-teleporting Metro descent, underground ride, ascent, gentle loop, Transtejo ferries, and 26-memory completion', () => {
  const engine = new MemoriesGameEngine();
  const state = engine.getState();

  // Step 1: Descend escalators into Metro Baixa-Chiado (does NOT teleport)
  const openRes = engine.openMetroStation('metro-baixa-chiado');
  assert.equal(openRes.ok, true);
  assert.equal(state.mode, 'metro');
  assert.equal(state.metro.phase, 'descending');
  assert.equal(state.activeMetroStationId, 'metro-baixa-chiado');

  // Tick escalator descent smoothly to the underground platform
  for (let i = 0; i < 15; i += 1) {
    engine.tick(0.1, { x: 0, y: 0 });
  }
  assert.equal(state.metro.phase, 'platform');
  assert.equal(state.metro.stationId, 'metro-baixa-chiado');

  // Step 2: Board Metro Linha Azul to Santa Apolonia -> enters animated underground 'riding' phase (NOT instant teleport)
  const eurosBeforeMetro = state.euros;
  const metroRes = engine.rideMetro('metro-baixa-chiado', 'metro-santa-apolonia');
  assert.equal(metroRes.ok, true);
  assert.equal(state.mode, 'metro');
  assert.equal(state.metro.phase, 'riding');
  assert.equal(state.metro.fromStationId, 'metro-baixa-chiado');
  assert.equal(state.metro.toStationId, 'metro-santa-apolonia');
  assert.equal(state.euros, Math.round((eurosBeforeMetro - METRO_LINE.fareEur) * 100) / 100);
  assert.equal(state.stats.metroRides, 1);
  assert.ok(state.memories.some((m) => m.id === 'mem-ride-metro-lisboa'));
  assert.ok(state.learnedPhrases.some((p) => p.source === METRO_LINE.name));

  // Mid-ride check: still traveling underground through the tunnel
  for (let i = 0; i < 20; i += 1) {
    engine.tick(0.1, { x: 0, y: 0 });
  }
  assert.equal(state.metro.phase, 'riding');
  assert.ok(state.metro.phaseProgress > 0.3 && state.metro.phaseProgress < 0.85);

  // Finish underground tunnel ride -> arrives smoothly at Santa Apolonia platform
  for (let i = 0; i < 30; i += 1) {
    engine.tick(0.1, { x: 0, y: 0 });
  }
  assert.equal(state.mode, 'metro');
  assert.equal(state.metro.phase, 'platform');
  assert.equal(state.metro.stationId, 'metro-santa-apolonia');

  // Step 3: Take escalator back up to sunlit Alfama sidewalk
  const exitMetroRes = engine.exitMetroStation();
  assert.equal(exitMetroRes.ok, true);
  assert.equal(state.metro.phase, 'ascending');
  for (let i = 0; i < 15; i += 1) {
    engine.tick(0.1, { x: 0, y: 0 });
  }
  assert.equal(state.mode, 'overworld');
  assert.equal(state.currentNeighborhoodId, 'alfama');
  assert.equal(isPointInVehicleLane(state.player.x, state.player.y), false);

  // Free bench rest restores energy and unlocks viewpoint memory
  state.energy = 35;
  const benchRes = engine.restAtBench('bench-bairro-alto');
  assert.equal(benchRes.ok, true);
  assert.equal(state.energy, 65);
  assert.ok(state.memories.some((m) => m.id === 'mem-view-sao-pedro'));

  // Overnight rest with low funds never traps the player and provides gentle stipend
  state.euros = 5.0;
  state.energy = 10;
  state.fullness = 20;
  state.minutesOfDay = 22 * 60;
  assert.equal(getDayPhase(state.minutesOfDay).id, 'evening');
  assert.equal(formatClock(state.minutesOfDay), '22:00');

  const nightRes = engine.restOvernight();
  assert.equal(nightRes.ok, true);
  assert.equal(state.day, 2);
  assert.equal(state.minutesOfDay, DAY_START_MINUTES);
  assert.equal(state.energy, 100);
  assert.equal(state.fullness, 75);
  assert.equal(nightRes.paidEur, 0);
  assert.equal(nightRes.stipendAdded, LOW_FUND_STIPEND_AMOUNT);
  assert.equal(state.euros, 5.0 + LOW_FUND_STIPEND_AMOUNT);

  state.euros = 80.0;
  const paidNight = engine.restOvernight();
  assert.equal(paidNight.paidEur, OVERNIGHT_COST_EUR);
  assert.equal(state.euros, 80.0 - OVERNIGHT_COST_EUR);

  // Collecting all 26 memories (including all 3 Transtejo Tagus ferry routes) marks albumCompleted = true
  for (const venue of VENUES) {
    engine.enterVenue(venue.id);
    if (venue.id === 'cafe-do-poeta') engine.purchaseVenueItem('item-bica-nata');
    if (venue.id === 'oficina-azulejos') engine.purchaseVenueItem('item-azulejo-coaster');
    engine.exitVenue();
  }
  for (const spot of REST_SPOTS) {
    engine.restAtBench(spot.id);
  }
  engine.boardTransitAtStop('stop-tram-camoes', { waitIfApproaching: true });
  engine.disembarkTransit({ immediateToNextStop: true });
  engine.boardTransitAtStop('stop-bus-garrett', { waitIfApproaching: true });
  engine.disembarkTransit({ immediateToNextStop: true });

  // Board Transtejo ferries from Cais do Sodre to Cacilhas, Seixal, and Montijo, explore each south-bank town, and sail back
  state.euros = 120;
  engine.openFerryTerminal();
  assert.equal(state.mode, 'ferry');
  assert.equal(state.ferry.portId, 'cais-do-sodre');
  for (const dest of FERRY_DESTINATIONS) {
    const sailOut = engine.boardFerry(dest.id);
    assert.equal(sailOut.ok, true);
    assert.equal(state.ferry.phase, 'sailing');
    for (let i = 0; i < 60; i += 1) engine.tick(0.1, { x: 0, y: 0 });
    assert.equal(state.ferry.phase, 'terminal');
    assert.equal(state.ferry.portId, dest.id);

    // Explore the south-bank townscape using [E] (triggerNearbyInteraction) at eatery, landmark, shop & return ferry gangway!
    const landmark = dest.townSpots.find((s) => s.kind === 'landmark');
    const eatery = dest.townSpots.find((s) => s.kind === 'eatery');
    const shop = dest.townSpots.find((s) => s.kind === 'shop');

    // 1. Walk to eatery and press [E] -> opens feedback card, selects spot, and quick-orders dish via [1]
    state.player.x = eatery.x;
    state.player.y = 186;
    const nearbyEatery = engine.getNearbyInteraction();
    assert.equal(nearbyEatery.type, 'south-bank-spot');
    assert.equal(nearbyEatery.spotId, eatery.id);
    const eEateryRes = engine.triggerNearbyInteraction();
    assert.equal(eEateryRes.ok, true);
    assert.equal(state.activeSouthBankSpotId, eatery.id);
    assert.ok(state.southBankFeedback && state.southBankFeedback.spotId === eatery.id);
    const dish = eatery.items[0];
    const orderSbRes = engine.purchaseActiveSouthBankItemByIndex(0);
    assert.equal(orderSbRes.ok, true);
    assert.ok(state.tastedFoods.some((f) => f.id === dish.id));

    // 2. Walk to center landmark and press [E] -> restores +25 Energy & shows landmark postcard card
    state.player.x = landmark.x;
    state.player.y = 186;
    state.energy = 60;
    const nearbyLandmark = engine.getNearbyInteraction();
    assert.equal(nearbyLandmark.type, 'south-bank-spot');
    assert.equal(nearbyLandmark.spotId, landmark.id);
    const restLandmarkRes = engine.triggerNearbyInteraction();
    assert.equal(restLandmarkRes.ok, true);
    assert.equal(state.energy, 85);
    assert.ok(state.southBankFeedback && state.southBankFeedback.spotId === landmark.id);

    // 3. Walk to right shop and press [E] -> selects shop & buys souvenir keepsake
    state.player.x = shop.x;
    state.player.y = 186;
    const eShopRes = engine.triggerNearbyInteraction();
    assert.equal(eShopRes.ok, true);
    assert.equal(state.activeSouthBankSpotId, shop.id);
    const keepsake = shop.items.find((i) => i.kind === 'souvenir') || shop.items[0];
    const buySbRes = engine.purchaseSouthBankItem(shop.id, keepsake.id);
    assert.equal(buySbRes.ok, true);
    assert.ok(state.satchel.some((s) => s.id === keepsake.id));

    // 4. Walk to return ferry gangway (380, 255) and press [E] -> MUST board return ferry (never hijacked by center landmark!)
    state.player.x = 380;
    state.player.y = 255;
    const nearbyReturn = engine.getNearbyInteraction();
    assert.equal(nearbyReturn.type, 'ferry-board');
    assert.equal(nearbyReturn.targetPortId, 'cais-do-sodre');
    const sailBack = engine.triggerNearbyInteraction();
    assert.equal(sailBack.ok, true);
    assert.equal(state.ferry.phase, 'sailing');
    for (let i = 0; i < 60; i += 1) engine.tick(0.1, { x: 0, y: 0 });
    assert.equal(state.ferry.portId, 'cais-do-sodre');
  }
  assert.equal(engine.exitFerryTerminal().ok, true);
  assert.equal(state.mode, 'overworld');
  assert.equal(state.memories.length, 27);
  assert.equal(state.albumCompleted, true);

  // Proportional walk-speed slowdown on low energy / fullness, critical low-energy crawl until eating a meal, and Wallet 0.00 EUR Game Over Scorecard
  state.energy = 85;
  state.fullness = 85;
  state.needsMealToRecoverSpeed = false;
  assert.equal(engine.computeWalkSpeedMultiplier(), 1.0);

  // Proportional slowdown as energy or fullness drops below 70
  state.energy = 50;
  state.fullness = 80;
  const speedAtEnergy50 = engine.computeWalkSpeedMultiplier();
  assert.ok(speedAtEnergy50 < 1.0 && speedAtEnergy50 > 0.45, `Expected proportional slowdown at energy=50, got ${speedAtEnergy50}`);

  state.energy = 32;
  const speedAtEnergy32 = engine.computeWalkSpeedMultiplier();
  assert.ok(speedAtEnergy32 < speedAtEnergy50, `Expected slower speed at energy=32 (${speedAtEnergy32}) than energy=50 (${speedAtEnergy50})`);

  state.energy = 85;
  state.fullness = 35;
  const speedAtFullness35 = engine.computeWalkSpeedMultiplier();
  assert.ok(speedAtFullness35 < 1.0 && speedAtFullness35 > 0.4, `Expected proportional slowdown at fullness=35, got ${speedAtFullness35}`);

  // Critical low-energy crawl (energy <= 20): moves really slowly (<= 0.22x) even after bench rest until eating a meal in a bakery or restaurant!
  state.energy = 12;
  state.fullness = 35;
  const crawlSpeed = engine.computeWalkSpeedMultiplier();
  assert.equal(state.needsMealToRecoverSpeed, true);
  assert.ok(crawlSpeed <= 0.22, `Expected critical low-energy crawl <= 0.22, got ${crawlSpeed}`);

  // Resting on a street bench restores energy (+30 -> 42), but player stays in critical slow mode until eating a meal!
  engine.restAtBench('bench-chiado');
  assert.equal(state.needsMealToRecoverSpeed, true);
  assert.ok(engine.computeWalkSpeedMultiplier() <= 0.22);

  // Eating a meal at a bakery (Casa da Rosa) clears needsMealToRecoverSpeed and restores normal walking speed!
  state.euros = 10.0;
  engine.enterVenue('casa-da-rosa');
  const mealRes = engine.purchaseVenueItem('item-pao-mafra'); // 3.20 EUR food item (+28 fullness, +22 energy)
  assert.equal(mealRes.ok, true);
  assert.equal(state.needsMealToRecoverSpeed, false);
  assert.ok(state.walkSpeedMultiplier > 0.65, `Expected walk speed restored after bakery meal, got ${state.walkSpeedMultiplier}`);

  // Spending remaining wallet down to 0.00 EUR triggers Game Over with complete Final Memories Scorecard!
  state.euros = 3.5;
  engine.exitVenue();
  engine.enterVenue('cafe-do-poeta');
  const finalEuroRes = engine.purchaseVenueItem('item-bica-nata'); // 3.50 EUR -> wallet reaches 0.00 EUR
  assert.equal(finalEuroRes.ok, true);
  assert.equal(state.euros, 0);
  assert.equal(state.gameOver, true);
  assert.ok(state.gameOverSummary, 'Expected gameOverSummary scorecard when wallet reaches 0.00 EUR');
  assert.equal(state.gameOverSummary.memoriesCaptured, 27);
  assert.equal(state.gameOverSummary.memoriesTotal, 27);
  assert.equal(state.gameOverSummary.memoriesList.length, 27);
  assert.equal(state.gameOverSummary.venuesVisited, 16);
  assert.ok(state.gameOverSummary.totalScore >= 2600);

  // Verify Comparative Multiplayer End-of-Stroll Scorecard & Exportable Memory Summary Card (.txt and .json)
  engine.setRemotePlayers([
    {
      id: 'peer-2',
      slot: 2,
      name: 'Alice',
      outfitId: 'alfama-dress',
      x: 1151,
      y: 546,
      mode: 'overworld',
      memoriesCaptured: 14,
      venuesVisited: 8,
      mealsEaten: 3,
      souvenirsBought: 2,
      transitRides: 4,
      phrasesLearned: 10,
      postcardsCaptured: 1,
      eurosRemaining: 42.5,
      totalScore: 2160,
      explorerRank: 'Chiado & Alfama Cultural Flaneur',
      gameOver: false
    }
  ], { snap: true });
  assert.equal(state.gameOverSummary.multiplayerComparison.length, 2);
  assert.equal(state.gameOverSummary.multiplayerComparison[0].isLocal, true);
  assert.equal(state.gameOverSummary.multiplayerComparison[0].standing, 1);
  assert.equal(state.gameOverSummary.multiplayerComparison[1].name, 'Alice');
  assert.equal(state.gameOverSummary.multiplayerComparison[1].standing, 2);
  assert.equal(state.gameOverSummary.groupTotals.totalPlayers, 2);
  assert.equal(
    state.gameOverSummary.groupTotals.combinedScore,
    state.gameOverSummary.totalScore + 2160
  );

  const exportedText = engine.exportMemorySummaryCard({ format: 'text' });
  assert.equal(exportedText.ok, true);
  assert.ok(exportedText.cardText.includes('=== MEMORIES: LISBOA EXPLORATION SUMMARY CARD ==='));
  assert.ok(exportedText.cardText.includes('COMPARATIVE MULTIPLAYER SCORECARD (2 Travelers'));
  assert.ok(exportedText.cardText.includes('#2 Alice - 2160 pts'));
  assert.ok(exportedText.cardText.includes('[CAPTURED] Bica at Cafe A Brasileira'));

  const exportedJson = engine.exportMemorySummaryCard({ format: 'json' });
  assert.equal(exportedJson.ok, true);
  const parsedCard = JSON.parse(exportedJson.cardText);
  assert.equal(parsedCard.memoriesCaptured, 27);
  assert.equal(parsedCard.multiplayerComparison.length, 2);

  // Verify Game Over also triggers with the full Final Memories Scorecard when Energy goes to 0, Fullness goes to 0, or both go to 0
  engine.exitVenue();
  engine.setRemotePlayers([], { snap: true });
  state.gameOver = false;
  state.gameOverReason = null;
  state.gameOverSummary = null;
  state.euros = 50;
  state.energy = 0.001;
  state.fullness = 40;
  for (let k = 0; k < 3; k += 1) engine.tick(0.2, { x: 1, y: 0 });
  assert.equal(state.energy, 0);
  assert.equal(state.gameOver, true);
  assert.equal(state.gameOverReason, 'energy');
  assert.equal(state.gameOverSummary.title, 'GAME OVER - Energy Reached 0');
  assert.equal(state.gameOverSummary.memoriesCaptured, 27);

  state.gameOver = false;
  state.gameOverReason = null;
  state.gameOverSummary = null;
  state.energy = 60;
  state.fullness = 0.001;
  for (let k = 0; k < 3; k += 1) engine.tick(0.2, { x: -1, y: 0 });
  assert.equal(state.fullness, 0);
  assert.equal(state.gameOver, true);
  assert.equal(state.gameOverReason, 'fullness');
  assert.equal(state.gameOverSummary.title, 'GAME OVER - Fullness Reached 0');
  assert.equal(state.gameOverSummary.memoriesCaptured, 27);

  state.gameOver = false;
  state.gameOverReason = null;
  state.gameOverSummary = null;
  state.energy = 0.001;
  state.fullness = 0.001;
  for (let k = 0; k < 3; k += 1) engine.tick(0.2, { x: 1, y: 0 });
  assert.equal(state.energy, 0);
  assert.equal(state.fullness, 0);
  assert.equal(state.gameOver, true);
  assert.equal(state.gameOverReason, 'energy-and-fullness');
  assert.equal(state.gameOverSummary.title, 'GAME OVER - Energy & Fullness Reached 0');
  assert.equal(state.gameOverSummary.memoriesCaptured, 27);
});

test('AC-08: directional arrow-key doorway entry for south/north buildings and Metro entrances, plus exit cooldown', () => {
  const engine = new MemoriesGameEngine();
  const state = engine.getState();

  // 1. Walk UP into south-facing Cafe A Brasileira doorway
  const brasileira = VENUES.find((v) => v.id === 'cafe-do-poeta');
  state.player.x = brasileira.doorX;
  state.player.y = brasileira.doorY + 20;
  engine.tick(0.05, { x: 0, y: -1 });
  assert.equal(state.mode, 'interior');
  assert.equal(state.currentVenueId, 'cafe-do-poeta');
  engine.exitVenue();
  assert.equal(state.mode, 'overworld');

  // Advance past exit cooldown
  for (let i = 0; i < 8; i += 1) engine.tick(0.1, { x: 0, y: 0 });

  // 2. Walk into Arcadas do Chiado doorway from its actual street-facing side
  const arcadas = VENUES.find((v) => v.id === 'arcadas-chiado');
  const arcDir = arcadas.doorSide === 'north' ? 1 : arcadas.doorSide === 'south' ? -1 : 0;
  const arcDirX = arcadas.doorSide === 'west' ? 1 : arcadas.doorSide === 'east' ? -1 : 0;
  state.player.x = arcadas.doorX - arcDirX * 20;
  state.player.y = arcadas.doorY - arcDir * 20;
  engine.tick(0.05, { x: arcDirX, y: arcDir });
  assert.equal(state.mode, 'interior');
  assert.equal(state.currentVenueId, 'arcadas-chiado');

  // Exiting sets cooldown so continuing to hold the entry direction does NOT bounce player right back inside
  engine.exitVenue();
  assert.equal(state.mode, 'overworld');
  engine.tick(0.05, { x: arcDirX, y: arcDir });
  assert.equal(state.mode, 'overworld');

  // Advance past cooldown, then walk into Metro Baixa-Chiado entrance from its actual doorSide
  for (let i = 0; i < 8; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  const metro = METRO_STATIONS.find((s) => s.id === 'metro-baixa-chiado');
  const mDirY = metro.doorSide === 'north' ? 1 : metro.doorSide === 'south' ? -1 : 0;
  const mDirX = metro.doorSide === 'west' ? 1 : metro.doorSide === 'east' ? -1 : 0;
  state.player.x = metro.doorX - mDirX * 20;
  state.player.y = metro.doorY - mDirY * 20;
  engine.tick(0.05, { x: mDirX, y: mDirY });
  assert.equal(state.mode, 'metro');
  assert.equal(state.metro.phase, 'descending');
  assert.equal(state.metro.stationId, 'metro-baixa-chiado');
});

test('AC-07: pedestrian & vehicle collision safety (no walking into vehicles, vehicles yield without crashing, no person overlap)', () => {
  const engine = new MemoriesGameEngine();
  const state = engine.getState();

  const tram = state.vehicles.find((v) => v.mode === 'tram');
  assert.ok(tram);

  // Case 1: Player cannot walk downward into a stopped/passing Tram 28E
  tram.x = 960;
  tram.y = 610;
  tram.heading = 0;
  tram.dwellRemaining = 0;
  state.player.x = 960;
  state.player.y = 572; // Just above tram top edge (610 - 17 - 13 - 4 = 576)

  for (let i = 0; i < 15; i += 1) {
    engine.tick(0.05, { x: 0, y: 1 });
  }
  assert.equal(
    pointIntersectsVehicle(state.player.x, state.player.y, PLAYER_RADIUS, tram),
    false,
    'Player must never walk into a vehicle hitbox'
  );

  // Case 2: Tram yields and brakes smoothly when player stands ahead along its real OSM segment
  const tramLine = TRANSIT_LINES.find((l) => l.id === 'tram-28e');
  const wp0 = tramLine.waypoints[0];
  const wp1 = tramLine.waypoints[1];
  const segDx = wp1.x - wp0.x;
  const segDy = wp1.y - wp0.y;
  const segLen = Math.hypot(segDx, segDy);
  const ux = segDx / segLen;
  const uy = segDy / segLen;
  tram.x = wp0.x;
  tram.y = wp0.y;
  tram.heading = Math.atan2(uy, ux);
  tram.direction = 1;
  tram.waypointIndex = 0;
  tram.dwellRemaining = 0;

  state.player.x = wp0.x + ux * 68;
  state.player.y = wp0.y + uy * 68;

  const tramXBefore = tram.x;
  const tramYBefore = tram.y;
  for (let i = 0; i < 15; i += 1) {
    engine.tick(0.1, { x: 0, y: 0 });
  }
  assert.equal(tram.yielding, true, 'Tram should engage safety yield brake when pedestrian is ahead');
  assert.ok(Math.hypot(tram.x - tramXBefore, tram.y - tramYBefore) < 0.5, 'Yielding tram must not advance into the pedestrian');
  assert.equal(pointIntersectsVehicle(state.player.x, state.player.y, PLAYER_RADIUS, tram), false);

  // Once pedestrian steps clear perpendicular off the track, tram resumes cleanly
  state.player.x = wp0.x + ux * 68 - uy * 64;
  state.player.y = wp0.y + uy * 68 + ux * 64;
  engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(tram.yielding, false);
  assert.ok(Math.hypot(tram.x - tramXBefore, tram.y - tramYBefore) > 0.5, 'Tram should resume moving once pedestrian clears the track');

  // Case 3: Player and ambient Lisbon pedestrians cannot overlap / walk through each other
  const npc = state.npcs[0];
  const approachDirs =
    npc.patrolAxis === 'y'
      ? [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ]
      : [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0]
        ];
  const clearDir =
    approachDirs.find(([dx, dy]) => {
      const px = npc.x + dx * (PERSON_SEPARATION_DIST + 4);
      const py = npc.y + dy * (PERSON_SEPARATION_DIST + 4);
      return (
        isOverworldPositionValid(px, py, PLAYER_RADIUS) &&
        !isPointInVehicleLane(px, py) &&
        isBuildingRectFree(px - PLAYER_RADIUS, py - PLAYER_RADIUS, PLAYER_RADIUS * 2, PLAYER_RADIUS * 2, 2)
      );
    }) || approachDirs[0];
  state.player.x = npc.x + clearDir[0] * (PERSON_SEPARATION_DIST + 4);
  state.player.y = npc.y + clearDir[1] * (PERSON_SEPARATION_DIST + 4);
  for (let i = 0; i < 20; i += 1) {
    engine.tick(0.05, { x: -clearDir[0], y: -clearDir[1] });
  }
  const sep = Math.hypot(state.player.x - npc.x, state.player.y - npc.y);
  assert.ok(sep >= PERSON_SEPARATION_DIST - 0.5, `Expected person separation >= ${PERSON_SEPARATION_DIST}, got ${sep}`);

  // Case 4: Multiplayer peer separation (cannot clip through connected peer, yet can step away) & tram yields for peer
  engine.setRemotePlayers([
    {
      id: 'peer-2',
      slot: 2,
      name: 'Traveler 2',
      outfitId: 'alfama-dress',
      x: 984,
      y: 544,
      facing: 'left',
      walkPhase: 0,
      isMoving: false,
      mode: 'overworld',
      currentVenueId: null,
      metroStationId: null,
      metroPhase: null,
      ridingVehicleId: null,
      neighborhoodName: 'Chiado',
      emoteText: 'Ola!'
    }
  ]);
  state.player.x = 950;
  state.player.y = 544;
  for (let i = 0; i < 20; i += 1) {
    engine.tick(0.05, { x: 1, y: 0 });
  }
  const peerSep = Math.hypot(state.player.x - 984, state.player.y - 544);
  assert.ok(peerSep >= PERSON_SEPARATION_DIST - 0.5, `Expected peer separation >= ${PERSON_SEPARATION_DIST}, got ${peerSep}`);

  // Tram yields when remote peer walks on rails ahead of tram
  const tramLine28 = TRANSIT_LINES.find((l) => l.id === tram.id);
  let tramPeerPt = null;
  for (let i = 0; i < tramLine28.waypoints.length - 1; i += 1) {
    const a = tramLine28.waypoints[i];
    const b = tramLine28.waypoints[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (segLen >= 90) {
      const h = Math.atan2(b.y - a.y, b.x - a.x);
      tram.x = a.x;
      tram.y = a.y;
      tram.heading = h;
      tram.direction = 1;
      tram.waypointIndex = i;
      tram.dwellRemaining = 0;
      tramPeerPt = { x: a.x + Math.cos(h) * 68, y: a.y + Math.sin(h) * 68 };
      break;
    }
  }
  assert.ok(tramPeerPt, 'Expected routed tram segment >= 90u for remote peer rail yield check');
  state.player.x = 500;
  state.player.y = 544;
  engine.setRemotePlayers([
    {
      id: 'peer-2',
      slot: 2,
      name: 'Traveler 2',
      outfitId: 'alfama-dress',
      x: tramPeerPt.x,
      y: tramPeerPt.y,
      facing: 'down',
      walkPhase: 0,
      isMoving: false,
      mode: 'overworld',
      currentVenueId: null,
      metroStationId: null,
      metroPhase: null,
      ridingVehicleId: null,
      neighborhoodName: 'Chiado',
      emoteText: ''
    }
  ]);
  engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(tram.yielding, true, 'Tram should yield for remote multiplayer traveler on rails');

  // Case 5: Blocked villager curves AROUND the player and continues in the EXACT SAME direction (never reverses!)
  engine.setRemotePlayers([]);
  const strollNpc = state.npcs[0];
  strollNpc.patrolAxis = 'x';
  strollNpc.min = 590;
  strollNpc.max = 805;
  strollNpc.homeY = 544;
  for (const scenario of [
    { label: 'building-side homeY', startY: 544, playerY: 544 },
    { label: 'dead-center sidewalk', startY: 556, playerY: 556 },
    { label: 'curb-side sidewalk', startY: 570, playerY: 572 }
  ]) {
    strollNpc.x = 610;
    strollNpc.y = scenario.startY;
    strollNpc.dir = 1;
    strollNpc.avoidSide = 0;
    strollNpc.blockedTime = 0;
    state.player.x = 645;
    state.player.y = scenario.playerY;

    let stayedStrictlyOnSidewalk = true;
    let keptSameDirection = true;
    let minPlayerSep = Infinity;
    let maxLatDodge = 0;

    for (let i = 0; i < 60; i += 1) {
      engine.tick(0.1, { x: 0, y: 0 });
      if (!isPointOnSidewalk(strollNpc.x, strollNpc.y)) {
        stayedStrictlyOnSidewalk = false;
      }
      if (strollNpc.dir !== 1) {
        keptSameDirection = false;
      }
      minPlayerSep = Math.min(minPlayerSep, Math.hypot(strollNpc.x - state.player.x, strollNpc.y - state.player.y));
      maxLatDodge = Math.max(maxLatDodge, Math.abs(strollNpc.y - scenario.playerY));
    }

    assert.equal(stayedStrictlyOnSidewalk, true, `[${scenario.label}] Dodging villager must remain strictly on the sidewalk`);
    assert.equal(keptSameDirection, true, `[${scenario.label}] Villager must NOT reverse direction when blocked by player`);
    assert.ok(
      strollNpc.x > 668,
      `[${scenario.label}] Expected villager to walk completely around and past player at x=645, ended at x=${strollNpc.x.toFixed(1)}`
    );
    assert.ok(
      maxLatDodge >= 16,
      `[${scenario.label}] Expected villager to curve laterally around player (maxLatDodge=${maxLatDodge.toFixed(1)})`
    );
    assert.ok(
      minPlayerSep >= 16.5,
      `[${scenario.label}] Expected villager to maintain non-overlapping clearance around player (minSep=${minPlayerSep.toFixed(1)})`
    );
  }
});

test('renderer smoke test: renders overworld phases, Metro stations, yielding vehicles, and all 15 venue interiors cleanly', () => {
  const noop = () => { };
  const mockGradient = { addColorStop: noop };
  let drawCalls = 0;
  const mockCtx = {
    save: noop,
    restore: noop,
    clip: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    clearRect: () => { drawCalls += 1; },
    fillRect: () => { drawCalls += 1; },
    strokeRect: () => { drawCalls += 1; },
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arcTo: noop,
    quadraticCurveTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    fill: () => { drawCalls += 1; },
    stroke: () => { drawCalls += 1; },
    fillText: () => { drawCalls += 1; },
    measureText: (txt) => ({ width: String(txt).length * 7 }),
    setLineDash: noop,
    createLinearGradient: () => mockGradient,
    createRadialGradient: () => mockGradient,
    createPattern: () => ({}),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    globalAlpha: 1
  };
  const mockCanvas = {
    width: 920,
    height: 560,
    getContext: () => mockCtx
  };

  assert.equal(isInteriorPositionValid(INTERIOR_STATIONS.counter.x, INTERIOR_STATIONS.counter.y), true);
  assert.equal(isInteriorPositionValid(INTERIOR_STATIONS.display.x, INTERIOR_STATIONS.display.y), true);

  const engine = new MemoriesGameEngine();
  const renderer = new LisboaCanvasRenderer(mockCanvas);

  // Render Street View 3D perspective across all 4 times of day, camera directions, and screenToWorld ground picking
  assert.equal(engine.getState().viewMode, 'street3d');
  for (const [mins, yaw] of [[9 * 60, 0.08], [14 * 60, Math.PI * 0.52], [18 * 60, Math.PI * 0.95], [21 * 60, -0.75]]) {
    engine.getState().minutesOfDay = mins;
    engine.setCameraAngles(yaw, 0.04);
    engine.tick(0.1, { x: 1, y: 0 });
    renderer.setStreetHover(460, 420, engine.getState());
    renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  }
  const pickedGround = renderer.screenToWorld(460, 420, engine.getState());
  assert.ok(pickedGround && Number.isFinite(pickedGround.x) && Number.isFinite(pickedGround.y));
  assert.equal(engine.toggleViewMode(), 'overhead');
  assert.equal(engine.getState().viewMode, 'overhead');

  for (const mins of [9 * 60, 14 * 60, 18 * 60, 21 * 60]) {
    engine.getState().minutesOfDay = mins;
    engine.tick(0.1, { x: 1, y: 0 });
    renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  }
  assert.equal(engine.toggleViewMode(), 'street3d');

  engine.getState().vehicles[0].yielding = true;
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.getState().vehicles[0].yielding = false;

  // Render panoramic inside-the-tram (Remodelado 28E) view with active Proxima Paragem announcement
  engine.boardTransitAtStop('stop-tram-camoes', { waitIfApproaching: true });
  for (let i = 0; i < 16; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  engine.triggerNearbyInteraction();
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.disembarkTransit({ immediateToNextStop: true });

  // Render panoramic inside-the-bus Lisboa cityscape view (hillside avenue + waterfront + announcement)
  engine.boardTransitAtStop('stop-bus-garrett', { waitIfApproaching: true });
  for (let i = 0; i < 16; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  engine.triggerNearbyInteraction();
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.getState().vehicles.find((v) => v.mode === 'bus').y = 932;
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.disembarkTransit({ immediateToNextStop: true });

  // Render Cais do Sodre Ferry Terminal & animated Tagus crossings to Cacilhas, Seixal & Montijo
  engine.openFerryTerminal();
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  for (const destId of ['cacilhas', 'seixal', 'montijo']) {
    engine.boardFerry(destId);
    engine.tick(0.5, { x: 0, y: 0 });
    renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
    for (let i = 0; i < 60; i += 1) engine.tick(0.1, { x: 0, y: 0 });
    renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
    engine.boardFerry('cais-do-sodre');
    for (let i = 0; i < 60; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  }
  engine.exitFerryTerminal();

  // Render full underground Metro experience (escalator descent, platform, tunnel ride, ascent)
  engine.openMetroStation('metro-baixa-chiado');
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  for (let i = 0; i < 12; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.rideMetro('metro-baixa-chiado', 'metro-santa-apolonia');
  for (let i = 0; i < 22; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  for (let i = 0; i < 28; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  engine.exitMetroStation();
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  for (let i = 0; i < 12; i += 1) engine.tick(0.1, { x: 0, y: 0 });

  // Render all 6 distinct traveler cloth styles + remote multiplayer peers across overworld, transit, Metro, and shared interior
  engine.setRemotePlayers(
    PLAYER_OUTFITS.slice(1).map((outfit, idx) => ({
      id: `peer-${idx + 2}`,
      slot: idx + 2,
      name: `Traveler ${idx + 2}`,
      outfitId: outfit.id,
      x: 984 + idx * 34,
      y: 544,
      facing: 'down',
      walkPhase: 0.4,
      isMoving: true,
      mode: 'overworld',
      currentVenueId: null,
      metroStationId: null,
      metroPhase: null,
      ridingVehicleId: idx === 4 ? 'tram-28e' : null,
      neighborhoodName: 'Chiado',
      emoteText: idx === 0 ? 'Ola!' : ''
    }))
  );
  for (const outfit of PLAYER_OUTFITS) {
    engine.setPlayerProfile({ outfitId: outfit.id });
    renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  }
  engine.setPlayerProfile({ outfitId: PLAYER_OUTFITS[0].id });

  for (const venue of VENUES) {
    engine.enterVenue(venue.id);
    if (venue.id === 'casa-da-rosa') {
      engine.setRemotePlayers([
        {
          id: 'peer-bakery',
          slot: 2,
          name: 'Traveler 2',
          outfitId: 'alfama-dress',
          x: 440,
          y: 260,
          facing: 'up',
          walkPhase: 0,
          isMoving: false,
          mode: 'interior',
          currentVenueId: 'casa-da-rosa',
          metroStationId: null,
          metroPhase: null,
          ridingVehicleId: null,
          neighborhoodName: 'Bairro Alto',
          emoteText: 'Bom dia!'
        }
      ]);
    }
    engine.setViewMode('street3d');
    renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
    const floorPick = renderer.screenToWorld(460, 440, engine.getState());
    assert.ok(floorPick && Number.isFinite(floorPick.x) && Number.isFinite(floorPick.y));
    engine.setViewMode('overhead');
    renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
    engine.setViewMode('street3d');
    engine.exitVenue();
  }

  // Render Street View 3D & 2.5D Overhead across key Lisboa seasonal months (Dec Christmas lights, Feb Carnaval, Apr 25 de Abril, Jul Summer crowds, Nov Atlantic rain)
  for (const m of [12, 2, 4, 6, 7, 11, DEFAULT_MONTH]) {
    engine.setMonth(m);
    assert.equal(engine.getState().month, m);
    engine.setViewMode('street3d');
    renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
    engine.setViewMode('overhead');
    renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  }
  engine.setViewMode('street3d');

  // Verify July summer crowds expand safely beyond winter/November quiet streets,
  // warm-month joggers appear only May-Oct, and Castanha vendors appear only Oct-Feb
  engine.setMonth(11);
  const novCount = engine.getState().npcs.length;
  assert.equal(engine.getState().joggers.length, 0, 'No joggers should run along the riverside in rainy November');
  assert.equal(getMonthInfo(11).hasCastanhaVendors, true, 'Castanha nut vendors should appear in November');
  engine.setPlayerPosition(840, 992);
  engine.setCameraAngles(0.14, 0.02);
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);

  engine.setMonth(1);
  assert.equal(engine.getState().joggers.length, 0, 'No joggers should run in winter January');
  assert.equal(getMonthInfo(1).hasCastanhaVendors, true, 'Castanha nut vendors should appear in January');

  engine.setMonth(5);
  assert.equal(engine.getState().joggers.length, 2, 'Two joggers should appear in warm May');
  assert.equal(getMonthInfo(5).hasCastanhaVendors, false, 'Castanha nut vendors should not appear in warm May');

  engine.setMonth(7);
  const julCount = engine.getState().npcs.length;
  assert.ok(julCount > novCount, `Expected more summer crowds in July (${julCount}) than rainy November (${novCount})`);
  assert.equal(engine.getState().joggers.length, 3, 'Three joggers should run along the Tagus riverside in warm July');
  assert.equal(getMonthInfo(7).hasCastanhaVendors, false, 'Castanha nut vendors should not appear in hot July');
  const blockedSummerCone = engine.buyCastanhaCone('castanha-ribeira');
  assert.equal(blockedSummerCone.ok, false, 'Castanha cones should only be purchasable Oct-Feb');

  // Verify authentic procedural Calcada Portuguesa hand-laid mosaic stone buffers (limestone + basalt contrast)
  const calcada = buildCalcadaTextureData();
  assert.equal(calcada.size, 128);
  for (const key of ['sidewalkMosaic', 'sidewalkWhite', 'sidewalkBlack', 'marLargo', 'lequeRoad']) {
    assert.equal(calcada[key].length, 128 * 128 * 4, `Expected 128x128 RGBA texture for ${key}`);
  }
  let lightStones = 0;
  let darkStones = 0;
  for (let i = 0; i < calcada.marLargo.length; i += 4) {
    const lum = (calcada.marLargo[i] + calcada.marLargo[i + 1] + calcada.marLargo[i + 2]) / 3;
    if (lum > 195) lightStones += 1;
    else if (lum < 95) darkStones += 1;
  }
  assert.ok(lightStones > 3500 && darkStones > 3500, 'Mar Largo Calcada Portuguesa must combine white limestone and black basalt tesserae');

  // Verify purchasable hot paper cones at chestnut carts (Nov) & interactive Tagus riverside seating
  engine.setMonth(11);
  const firstCart = CASTANHA_VENDORS[0];
  engine.setPlayerPosition(firstCart.x, firstCart.y);
  const nearCart = engine.getNearbyInteraction();
  assert.equal(nearCart?.type, 'castanha-cart');
  assert.equal(nearCart?.id, firstCart.id);
  const eurosBeforeCone = engine.getState().euros;
  engine.getState().energy = 40;
  engine.getState().fullness = 40;
  engine.getState().needsMealToRecoverSpeed = true;
  const coneRes = engine.triggerNearbyInteraction();
  assert.equal(coneRes.ok, true);
  assert.equal(coneRes.soundEffect, 'register');
  assert.equal(engine.getState().euros, Number((eurosBeforeCone - CASTANHA_CONE_ITEM.costEur).toFixed(2)));
  assert.equal(engine.getState().stats.castanhaConesBought, 1);
  assert.equal(engine.getState().needsMealToRecoverSpeed, false);
  assert.ok(engine.getState().fullness >= 64);
  assert.ok(engine.getState().energy >= 58);
  assert.ok(engine.getState().holdingConeTimer > 10);

  // Sit on interactive Tagus riverside bench, restore energy while seated, then stand up cleanly on movement or [E]
  const targetBench = RIVERSIDE_BENCHES[2];
  engine.setPlayerPosition(targetBench.x, targetBench.y);
  const nearRvBench = engine.getNearbyInteraction();
  assert.equal(nearRvBench?.type, 'riverside-bench');
  assert.equal(nearRvBench?.id, targetBench.id);
  engine.getState().energy = 50;
  const sitRes = engine.triggerNearbyInteraction();
  assert.equal(sitRes.ok, true);
  assert.equal(engine.getState().seatedBenchId, targetBench.id);
  assert.ok(engine.getState().energy >= 62);
  const seatedEnergyBeforeTick = engine.getState().energy;
  for (let i = 0; i < 10; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.ok(engine.getState().energy > seatedEnergyBeforeTick + 3, 'Energy must recover continuously while seated by the Tagus');
  assert.equal(engine.getNearbyInteraction()?.type, 'stand-up-bench');
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  const standRes = engine.triggerNearbyInteraction();
  assert.equal(standRes.ok, true);
  assert.equal(engine.getState().seatedBenchId, null);

  // Also verify moving stands up automatically from a riverside bench
  engine.sitAtRiversideBench(targetBench.id);
  assert.equal(engine.getState().seatedBenchId, targetBench.id);
  engine.tick(0.1, { x: 1, y: 0 });
  assert.equal(engine.getState().seatedBenchId, null, 'Directional movement should stand player up smoothly from riverside bench');

  engine.setMonth(7);
  const jog0Before = engine.getState().joggers[0].x;
  for (let i = 0; i < 10; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.notEqual(engine.getState().joggers[0].x, jog0Before, 'Warm-month joggers should move along the promenade');
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.setViewMode('overhead');
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.setViewMode('street3d');
  engine.setMonth(DEFAULT_MONTH);

  // Verify Bairro Alto & Alfama terrain elevation at real GPS coordinates
  const pWater = latLonToWorld(38.7052, -9.1445);
  const pChiado = latLonToWorld(38.7107, -9.1415);
  const pBairro = latLonToWorld(38.7145, -9.1462);
  const pAlfama = latLonToWorld(38.7124, -9.1303);
  const pBica = latLonToWorld(38.7095, -9.1464);
  const elevWaterfront = getTerrainElevation(pWater.x, pWater.y);
  const elevChiado = getTerrainElevation(pChiado.x, pChiado.y);
  const elevBairroRidge = getTerrainElevation(pBairro.x, pBairro.y);
  const elevAlfamaRidge = getTerrainElevation(pAlfama.x, pAlfama.y);
  assert.equal(elevWaterfront, 0, 'Tagus waterfront promenade must sit flat at sea level (z=0)');
  assert.ok(elevBairroRidge > 45, `Bairro Alto ridge should sit dramatically elevated above street level (got ${elevBairroRidge.toFixed(1)})`);
  assert.ok(elevBairroRidge > elevChiado + 15, 'Bairro Alto ridge must sit higher than Chiado');
  assert.ok(elevAlfamaRidge > 25, `Alfama ridge should sit noticeably elevated above the waterfront (got ${elevAlfamaRidge.toFixed(1)})`);
  const slopeBica = getTerrainSlope(pBica.x, pBica.y);
  assert.ok(slopeBica.dzdy < -0.004, `Rua da Bica should slope uphill northward (dzdy=${slopeBica.dzdy.toFixed(3)})`);

  // Distinct Lisbon building architecture diversity across all 15 venues
  const distinctArchStyles = new Set(VENUES.map((v) => v.archStyle));
  assert.ok(distinctArchStyles.size >= 14, `Expected distinct Lisbon architectural archetypes across venues, got ${distinctArchStyles.size}`);

  // Verify Elevador da Bica (1892) & Elevador da Gloria (1885) stations and end-to-end hillside funicular ride
  assert.equal(FUNICULAR_LINES.length, 2);
  for (const fun of FUNICULAR_LINES) {
    assert.equal(isOverworldPositionValid(fun.lowerStation.platformX, fun.lowerStation.platformY), true);
    assert.equal(isOverworldPositionValid(fun.upperStation.platformX, fun.upperStation.platformY), true);
  }
  const bica = FUNICULAR_LINES.find((f) => f.id === 'funicular-bica');
  engine.setPlayerPosition(bica.lowerStation.platformX, bica.lowerStation.platformY);
  const nearBica = engine.getNearbyInteraction();
  assert.equal(nearBica?.type, 'funicular-station');
  assert.equal(nearBica?.id, 'funicular-bica');
  assert.equal(nearBica?.fromEnd, 'lower');

  const eurosBeforeFun = engine.getState().euros;
  engine.getState().energy = 60;
  const boardFunRes = engine.triggerNearbyInteraction();
  assert.equal(boardFunRes.ok, true);
  assert.equal(engine.getState().ridingFunicularId, 'funicular-bica');
  assert.equal(engine.getState().euros, Number((eurosBeforeFun - bica.fareEur).toFixed(2)));
  assert.equal(engine.getState().stats.funicularRides, 1);
  assert.ok(engine.getState().energy >= 72);
  const startElevM = engine.getState().elevationMeters;
  // Render both Street View 3D and Overhead 2.5D mid-climb along Rua da Bica
  for (let i = 0; i < 48; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.ok(engine.getState().elevationMeters > startElevM + 6, 'Elevation should climb steadily while riding Elevador da Bica uphill');
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.setViewMode('overhead');
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.setViewMode('street3d');
  // Complete the ride and verify clean arrival on Bairro Alto ridge
  for (let i = 0; i < 60; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(engine.getState().ridingFunicularId, null, 'Funicular should arrive and disembark smoothly at upper Bairro Alto ridge');
  assert.ok(engine.getState().elevationMeters >= 35, `Player should finish on high Bairro Alto ridge (got ${engine.getState().elevationMeters}m)`);
  // Render high Bairro Alto downhill vista in Street View 3D
  engine.setCameraAngles(Math.PI * 0.5, -0.09);
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);

  // Verify Top-of-Bairro-Alto Evening Bar (Bar da Noite) & Street Party Atmosphere with drinks and lights
  const barVenue = VENUES.find((v) => v.id === 'bar-bairro-alto');
  assert.ok(barVenue && barVenue.neighborhood === 'bairro-alto' && barVenue.interiorTheme.layout === 'bar');
  assert.ok(getTerrainElevation(barVenue.doorX, barVenue.doorY) > 70, 'Bar da Noite must sit high atop Bairro Alto ridge');
  assert.ok(BAIRRO_ALTO_PARTY_REVELERS.length >= 6);
  for (const rev of BAIRRO_ALTO_PARTY_REVELERS) {
    assert.equal(isOverworldPositionValid(rev.x, rev.y), true, `Bairro Alto party reveler ${rev.id} must not collide with buildings`);
    assert.equal(isPointInVehicleLane(rev.x, rev.y), false, `Bairro Alto party reveler ${rev.id} must stay off vehicle lanes`);
    assert.ok(rev.drinkColor && rev.toastPhrase, `Bairro Alto party reveler ${rev.id} should hold a drink and toast`);
  }
  assert.equal(isBairroAltoPartyTime(11 * 60), false);
  assert.equal(isBairroAltoPartyTime(20 * 60 + 30), true);

  engine.jumpToEvening();
  assert.equal(engine.getState().bairroAltoPartyActive, true);
  engine.setPlayerPosition(barVenue.spawnOutside.x, barVenue.spawnOutside.y);
  const partyStreetAudio = computeSoundscapeProfile(engine.getState());
  assert.equal(partyStreetAudio.activeLabel, 'Bairro Alto Evening Party');
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.setViewMode('overhead');
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.setViewMode('street3d');

  // Step inside Bar da Noite, order a Bairro Alto Ginjinha / Imperial, and verify bar soundscape & 3D/2D interior renders
  const enterBarRes = engine.enterVenue('bar-bairro-alto');
  assert.equal(enterBarRes.ok, true);
  const barAudio = computeSoundscapeProfile(engine.getState());
  assert.equal(barAudio.activeLabel, 'Bairro Alto Bar & Party');
  const drinkRes = engine.purchaseVenueItem('item-ginjinha');
  assert.equal(drinkRes.ok, true);
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.setViewMode('overhead');
  renderer.render(engine.getState(), engine.getNearbyInteraction(), 0.016);
  engine.setViewMode('street3d');
  engine.exitVenue();

  assert.ok(drawCalls > 600, `Expected substantial canvas draw calls, got ${drawCalls}`);
});

test('AC-09: location-specific soundscapes (bakery oven, Fado, sardine grill, espresso cafe, Metro rumble, Cathedral organ, vinyl, folk guitar, Tagus river)', () => {
  const engine = new MemoriesGameEngine();
  const state = engine.getState();

  // 1. Mid-town Chiado overworld (far from riverfront): quiet streets
  const midtown = computeSoundscapeProfile(state);
  assert.equal(midtown.bakeryFire, 0);
  assert.equal(midtown.fadoMusic, 0);
  assert.equal(midtown.riverWater, 0);

  // 2. Approaching real Tagus Riverfront and arriving at the seawall: smooth water swell
  const coastY = getTagusCoastYAtX(0);
  engine.setPlayerPosition(0, coastY - 140);
  const approachingRiver = computeSoundscapeProfile(state);
  assert.ok(approachingRiver.riverWater > 0.25 && approachingRiver.riverWater < 0.8);
  assert.equal(approachingRiver.bakeryFire, 0);
  assert.equal(approachingRiver.fadoMusic, 0);

  engine.setPlayerPosition(0, coastY - 30);
  const atRiverfront = computeSoundscapeProfile(state);
  assert.equal(atRiverfront.riverWater, 1);
  assert.equal(atRiverfront.activeLabel, 'Tagus Riverfront');

  // 3. Bakeries (Casa da Rosa - Padaria & Arcadas do Chiado): brick oven fire & crackle
  engine.enterVenue('casa-da-rosa');
  const inBakery = computeSoundscapeProfile(state);
  assert.equal(inBakery.bakeryFire, 1);
  assert.equal(inBakery.fadoMusic, 0);
  assert.equal(inBakery.riverWater, 0);
  assert.equal(inBakery.activeLabel, 'Bakery Wood Oven');
  engine.exitVenue();

  engine.enterVenue('arcadas-chiado');
  const inConfeitaria = computeSoundscapeProfile(state);
  assert.ok(inConfeitaria.bakeryFire >= 0.7);
  assert.ok(inConfeitaria.folkGuitar > 0.2);
  engine.exitVenue();

  // 4. Fado Restaurant (Tasca do Fado): Portuguese Fado music
  engine.enterVenue('tasca-do-fado');
  const inFado = computeSoundscapeProfile(state);
  assert.equal(inFado.fadoMusic, 1);
  assert.equal(inFado.bakeryFire, 0);
  assert.equal(inFado.activeLabel, 'Fado Music');
  engine.exitVenue();

  // 5. Alfama Grill Restaurant (Taberna da Sardinha): charcoal sardine grill sizzle + background Fado
  engine.enterVenue('taberna-sardinha');
  const inGrill = computeSoundscapeProfile(state);
  assert.equal(inGrill.grillSizzle, 1);
  assert.ok(inGrill.fadoMusic >= 0.4);
  assert.equal(inGrill.activeLabel, 'Charcoal Grill & Fado');
  engine.exitVenue();

  // 6. Historic Cafe (Cafe A Brasileira): espresso steam & porcelain clinks + gentle guitar
  engine.enterVenue('cafe-do-poeta');
  const inCafe = computeSoundscapeProfile(state);
  assert.equal(inCafe.cafeSteam, 1);
  assert.ok(inCafe.folkGuitar > 0.2);
  assert.equal(inCafe.activeLabel, 'Espresso Steam & Cafe');
  engine.exitVenue();

  // 7. Se de Lisboa Cathedral: resonant stone-nave pipe organ
  engine.enterVenue('se-de-lisboa');
  const inCathedral = computeSoundscapeProfile(state);
  assert.equal(inCathedral.cathedralOrgan, 1);
  assert.equal(inCathedral.activeLabel, 'Se Cathedral Organ');
  engine.exitVenue();

  // 8. Vinyl Shop (Vinil & Gravuras do Alto): Fado vinyl record + warm needle crackle
  engine.enterVenue('vinil-do-alto');
  const inVinyl = computeSoundscapeProfile(state);
  assert.ok(inVinyl.fadoMusic >= 0.8);
  assert.ok(inVinyl.vinylCrackle >= 0.8);
  assert.equal(inVinyl.activeLabel, 'Fado Vinyl & Crackle');
  engine.exitVenue();

  // 9. Bookshop & Tile Atelier: Portuguese cultural folk guitar (+ tile kiln hum in Oficina de Azulejos)
  engine.enterVenue('livraria-chiado');
  const inBookshop = computeSoundscapeProfile(state);
  assert.ok(inBookshop.folkGuitar >= 0.7);
  engine.exitVenue();

  engine.enterVenue('oficina-azulejos');
  const inTileShop = computeSoundscapeProfile(state);
  assert.ok(inTileShop.folkGuitar >= 0.7);
  assert.ok(inTileShop.bakeryFire >= 0.25);
  engine.exitVenue();

  // 10. Underground Metro de Lisboa: station vault hum -> full tunnel train rumble when riding
  engine.openMetroStation('metro-baixa-chiado');
  for (let i = 0; i < 14; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  const metroPlatform = computeSoundscapeProfile(state);
  assert.ok(metroPlatform.metroRumble > 0.5 && metroPlatform.metroRumble < 0.9);
  assert.equal(metroPlatform.metroRiding, false);
  assert.equal(metroPlatform.activeLabel, 'Metro Station Vault');

  engine.rideMetro('metro-baixa-chiado', 'metro-santa-apolonia');
  const metroTunnel = computeSoundscapeProfile(state);
  assert.equal(metroTunnel.metroRumble, 1);
  assert.equal(metroTunnel.metroRiding, true);
  assert.equal(metroTunnel.activeLabel, 'Metro Tunnel Rumble');

  // 11. LisboaSoundEngine Web Audio graph & scheduler smoke test across all 9 buses
  const createMockParam = (initial = 0) => ({
    value: initial,
    setValueAtTime: () => { },
    linearRampToValueAtTime: () => { },
    exponentialRampToValueAtTime: () => { },
    setTargetAtTime(v) { this.value = v; }
  });
  let startedNodes = 0;
  let closed = false;
  const mockAudioCtx = {
    sampleRate: 22050,
    currentTime: 0,
    state: 'running',
    destination: {},
    resume: () => Promise.resolve(),
    close: () => { closed = true; },
    createBuffer: (ch, len) => ({ getChannelData: () => new Float32Array(len) }),
    createGain: () => ({ gain: createMockParam(1), connect: () => { } }),
    createBiquadFilter: () => ({
      type: 'lowpass',
      frequency: createMockParam(440),
      Q: createMockParam(1),
      connect: () => { }
    }),
    createOscillator: () => ({
      type: 'sine',
      frequency: createMockParam(440),
      detune: createMockParam(0),
      connect: () => { },
      start: () => { startedNodes += 1; },
      stop: () => { }
    }),
    createBufferSource: () => ({
      buffer: null,
      loop: false,
      connect: () => { },
      start: () => { startedNodes += 1; },
      stop: () => { }
    })
  };

  const sound = new LisboaSoundEngine({ audioContextFactory: () => mockAudioCtx });
  assert.equal(sound.unlock(), true);
  assert.equal(sound.isUnlocked(), true);

  sound.update(state); // Inside Metro tunnel -> full metroRumble bus
  assert.ok(sound.metroBus.gain.value > 0.5);
  sound.triggerRailClack();

  engine.exitMetroStation({ immediate: true });
  engine.enterVenue('taberna-sardinha');
  sound.update(state); // Alfama Grill -> grillSizzle + warm Fado
  assert.ok(sound.grillBus.gain.value > 0.4);
  assert.ok(sound.fadoBus.gain.value > 0.25);
  sound.triggerGrillPop();

  engine.exitVenue();
  engine.enterVenue('cafe-do-poeta');
  sound.update(state); // Cafe A Brasileira -> espresso steam + cup clinks
  assert.ok(sound.cafeBus.gain.value > 0.5);
  sound.triggerEspressoSteam();
  sound.triggerCupClink();

  engine.exitVenue();
  engine.enterVenue('se-de-lisboa');
  sound.update(state); // Se Cathedral -> pipe organ
  assert.ok(sound.organBus.gain.value > 0.5);

  engine.exitVenue();
  engine.enterVenue('vinil-do-alto');
  sound.update(state); // Vinyl shop -> Fado + vinyl crackle
  assert.ok(sound.vinylBus.gain.value > 0.4);
  sound.triggerVinylTick();

  engine.exitVenue();
  engine.enterVenue('casa-da-rosa');
  sound.update(state); // Bakery -> oven fire + crackle
  assert.ok(sound.bakeryBus.gain.value > 0.4);
  sound.triggerOvenCrackle();

  engine.exitVenue();
  // Entering Bar da Noite or Tasca do Fado from an outdoor guitar street immediately stops all other background music!
  state.minutesOfDay = 21 * 60;
  const barEntrySpot = VENUES.find((v) => v.id === 'bar-bairro-alto').spawnOutside;
  engine.setPlayerPosition(barEntrySpot.x, barEntrySpot.y); // Outdoor Bairro Alto street party (folk guitar active)
  sound.update(state);
  assert.ok(sound.folkBus.gain.value > 0.3, 'Outdoor street guitar should play before entering the bar');
  assert.equal(sound.fadoBus.gain.value, 0, 'Fado music should not overlap outdoor street guitar');

  engine.enterVenue('bar-bairro-alto');
  sound.update(state);
  assert.ok(sound.profile.fadoMusic >= 0.8, 'Fado music should play inside Bar da Noite');
  assert.equal(sound.profile.folkGuitar, 0, 'Other background folk guitar profile must be 0 inside the bar');
  assert.equal(sound.folkBus.gain.value, 0, 'Folk guitar bus must stop immediately when Fado plays inside the bar');
  assert.equal(sound.organBus.gain.value, 0, 'Organ bus must remain 0 when Fado plays inside the bar');

  engine.exitVenue();
  engine.enterVenue('tasca-do-fado');
  sound.update(state);
  assert.equal(sound.folkBus.gain.value, 0, 'Folk guitar bus must stay silent inside Tasca do Fado');
  assert.equal(sound.organBus.gain.value, 0, 'Organ bus must stay silent inside Tasca do Fado');

  engine.exitVenue();
  engine.setPlayerPosition(1420, 1002);
  sound.update(state); // Tagus Riverfront -> water bed
  assert.ok(sound.riverBus.gain.value > 0.35);

  sound.playEffect('door');
  sound.playEffect('register');
  sound.playEffect('tram-bell');
  sound.playEffect('stop-bell');
  sound.playEffect('metro-chime');
  sound.playEffect('ferry-horn');
  sound.announceNextStop('Rua Garrett', { mode: 'bus', ringBell: true });
  sound.announceNextStop('Largo do Chiado', { mode: 'tram', ringBell: true });

  // Verify Ferry soundscape profile (pier, Tagus crossing, and south-bank town) and real Public Domain Fado MP3 playlist rotation
  engine.openFerryTerminal();
  const ferryPierProfile = computeSoundscapeProfile(state);
  assert.ok(ferryPierProfile.riverWater >= 0.8);
  assert.ok(ferryPierProfile.ferryEngine >= 0.35);
  engine.boardFerry('cacilhas');
  const ferrySailProfile = computeSoundscapeProfile(state);
  assert.equal(ferrySailProfile.riverWater, 1);
  assert.equal(ferrySailProfile.ferryEngine, 1);
  sound.update(state);
  assert.ok(sound.ferryBus.gain.value > 0.4);
  const hornTriggerRes = engine.triggerNearbyInteraction();
  assert.equal(hornTriggerRes.ok, true);
  assert.ok(state.ferryHornSignal?.text.includes('Transtejo Foghorn'));
  sound.playEffect('ferry-horn');
  sound.playEffect('metro-door-chime');
  sound.playEffect('miradouro-strum');
  sound.playEffect('cafe-toast');
  sound.playEffect('cathedral-bells');
  sound.playEffect('camera-shutter');
  const cardRes = engine.triggerSharedPostcard();
  assert.equal(cardRes.ok, true);
  assert.equal(state.postcards.length, 1);
  const bellRes = engine.triggerCathedralChime({ hour: 10 });
  assert.equal(bellRes.ok, true);
  assert.equal(state.cathedralChime.clockLabel, '10:00');
  for (let i = 0; i < 60; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  const southBankTownProfile = computeSoundscapeProfile(state);
  assert.ok(southBankTownProfile.riverWater >= 0.6);
  assert.ok(southBankTownProfile.folkGuitar >= 0.4);
  engine.exitFerryTerminal({ immediate: true });

  // Test MP3 playlist auto-rotation with mock HTMLAudioElement
  const listeners = {};
  const mockAudioEl = {
    src: '',
    volume: 0,
    paused: true,
    preload: '',
    loop: false,
    addEventListener(evt, fn) { listeners[evt] = fn; },
    play() { this.paused = false; return Promise.resolve(); },
    pause() { this.paused = true; }
  };
  const mp3Sound = new LisboaSoundEngine({
    audioContextFactory: () => mockAudioCtx,
    audioElementFactory: () => mockAudioEl
  });
  mp3Sound.unlock();
  engine.enterVenue('tasca-do-fado');
  mp3Sound.update(state);
  assert.equal(mp3Sound.isUsingRealFadoAudio(), true);
  const firstTrack = mp3Sound.getCurrentFadoTrack().id;
  assert.ok(mockAudioEl.src.includes('.mp3'));
  listeners.ended?.();
  const secondTrack = mp3Sound.getCurrentFadoTrack().id;
  assert.notEqual(firstTrack, secondTrack, 'Fado playlist must advance to the next recording instead of repeating the same track');
  mp3Sound.dispose();
  engine.exitVenue();

  assert.equal(sound.toggleMute(), true);
  assert.equal(sound.masterGain.gain.value, 0);
  assert.equal(sound.toggleMute(), false);
  assert.ok(sound.masterGain.gain.value > 0.5);

  // Verify November rainy weather activates Lisboa Atlantic Rain soundscape outdoors (inland Chiado)
  engine.setMonth(11);
  const chiadoRainSpot = VENUES.find((v) => v.id === 'cafe-do-poeta').spawnOutside;
  engine.setPlayerPosition(chiadoRainSpot.x, chiadoRainSpot.y);
  const novRainProfile = computeSoundscapeProfile(state);
  assert.ok(novRainProfile.rainLevel >= 0.85, `Expected strong Atlantic rainLevel in November, got ${novRainProfile.rainLevel}`);
  assert.equal(novRainProfile.activeLabel, 'Lisboa Atlantic Rain');
  sound.update(state);
  assert.ok(sound.rainBus.gain.value > 0.35);
  engine.setMonth(DEFAULT_MONTH);

  sound.dispose();
  assert.equal(closed, true);
  assert.ok(startedNodes >= 25, `Expected comprehensive audio nodes started, got ${startedNodes}`);
});

test('Full 4-Line Metropolitano de Lisboa network (56 stops), multi-line transfer routing & walkable city districts', () => {
  // 1. Verify official 4-line Metropolitano de Lisboa topology (metrolisboa.pt)
  assert.equal(METRO_NETWORK_LINES.length, 4);
  assert.deepEqual(
    METRO_NETWORK_LINES.map((l) => l.name),
    ['Linha Azul', 'Linha Amarela', 'Linha Verde', 'Linha Vermelha']
  );

  const azul = METRO_NETWORK_LINES.find((l) => l.id === 'linha-azul');
  const amarela = METRO_NETWORK_LINES.find((l) => l.id === 'linha-amarela');
  const verde = METRO_NETWORK_LINES.find((l) => l.id === 'linha-verde');
  const vermelha = METRO_NETWORK_LINES.find((l) => l.id === 'linha-vermelha');

  assert.equal(azul.stations.length, 18, 'Linha Azul has 18 factual stations (Reboleira to Santa Apolonia)');
  assert.equal(azul.stations[0], 'Reboleira');
  assert.equal(azul.stations[17], 'Santa Apolonia');

  assert.equal(amarela.stations.length, 13, 'Linha Amarela has 13 factual stations (Odivelas to Rato)');
  assert.equal(amarela.stations[0], 'Odivelas');
  assert.equal(amarela.stations[12], 'Rato');

  assert.equal(verde.stations.length, 13, 'Linha Verde has 13 factual stations (Telheiras to Cais do Sodre)');
  assert.equal(verde.stations[0], 'Telheiras');
  assert.equal(verde.stations[12], 'Cais do Sodre');

  assert.equal(vermelha.stations.length, 12, 'Linha Vermelha has 12 factual stations (Sao Sebastiao to Aeroporto)');
  assert.equal(vermelha.stations[0], 'Sao Sebastiao');
  assert.equal(vermelha.stations[11], 'Aeroporto');

  const totalLineStops = METRO_NETWORK_LINES.reduce((sum, l) => sum + l.stations.length, 0);
  assert.equal(totalLineStops, 56, 'All 4 Metropolitano de Lisboa lines sum to 56 factual station stops');

  // Verify EVERY SINGLE ONE of the 50 unique official Metropolitano de Lisboa stations is individually modeled (zero merged stations!)
  const officialUniqueStops = new Set(METRO_NETWORK_LINES.flatMap((l) => l.stations));
  assert.equal(officialUniqueStops.size, 50, 'Metropolitano de Lisboa has 50 unique physical stations across 4 lines');
  const modeledCanonicalStops = new Set(ALL_METRO_STATIONS.map((s) => s.canonicalStopName));
  for (const stopName of officialUniqueStops) {
    assert.ok(modeledCanonicalStops.has(stopName), `Expected individual official Metro station "${stopName}" to be modeled`);
  }

  assert.equal(CITY_METRO_STATIONS.length, 47);
  assert.equal(ALL_METRO_STATIONS.length, 50);
  assert.equal(LISBOA_CITY_DISTRICTS.length, 10);
  assert.ok(ALL_METRO_STATIONS.some((s) => s.id === 'metro-oriente' && s.canonicalStopName === 'Oriente'));
  assert.ok(ALL_METRO_STATIONS.some((s) => s.id === 'metro-aeroporto' && s.canonicalStopName === 'Aeroporto'));
  assert.equal(ALL_METRO_STATIONS.some((s) => s.id === 'metro-oriente-aeroporto'), false, 'Oriente and Aeroporto must be separate stations');

  // Every city district must include both a plate food item and a glass drink item in its eatery
  for (const dist of LISBOA_CITY_DISTRICTS) {
    assert.equal(dist.townSpots.length, 3, `${dist.id} must have eatery, landmark, and shop`);
    const eatery = dist.townSpots.find((s) => s.kind === 'eatery');
    assert.ok(eatery && eatery.items.some((i) => i.servingType === 'plate'), `${dist.id} eatery must serve a plate food item`);
    assert.ok(eatery && eatery.items.some((i) => i.servingType === 'glass'), `${dist.id} eatery must serve a glass drink item`);
  }

  // 2. Verify exact multi-line BFS shortest-path and transfer hub computation
  const directVerde = computeMetroNetworkRoute('metro-baixa-chiado', 'metro-cais-sodre');
  assert.equal(directVerde.transferStation, null);
  assert.equal(directVerde.linesUsed.length, 1);
  assert.equal(directVerde.linesUsed[0].id, 'linha-verde');
  assert.deepEqual(directVerde.stationPath, ['Baixa-Chiado', 'Cais do Sodre']);

  const toOriente = computeMetroNetworkRoute('metro-baixa-chiado', 'metro-oriente');
  assert.equal(toOriente.transferStation, 'Alameda', 'Baixa-Chiado to Oriente transfers at Alameda (Linha Verde -> Linha Vermelha)');
  assert.deepEqual(toOriente.linesUsed.map((l) => l.id), ['linha-verde', 'linha-vermelha']);
  assert.ok(toOriente.stationPath.includes('Olaias'));
  assert.equal(toOriente.stationPath[toOriente.stationPath.length - 1], 'Oriente');

  const orienteToAeroporto = computeMetroNetworkRoute('metro-oriente', 'metro-aeroporto');
  assert.equal(orienteToAeroporto.transferStation, null, 'Oriente to Aeroporto is direct on Linha Vermelha');
  assert.deepEqual(orienteToAeroporto.stationPath, ['Oriente', 'Moscavide', 'Encarnacao', 'Aeroporto']);

  const toRato = computeMetroNetworkRoute('metro-baixa-chiado', 'metro-rato');
  assert.equal(toRato.transferStation, 'Marques de Pombal', 'Baixa-Chiado to Rato transfers at Marques de Pombal (Linha Azul -> Linha Amarela)');
  assert.deepEqual(toRato.linesUsed.map((l) => l.id), ['linha-azul', 'linha-amarela']);

  // 3. Verify strict factual single-line boarding & Correspondencia physical line transfers:
  //    3A) Terreiro do Paco (Linha Azul ONLY) -> MUST reject Yellow Line (Rato) directly -> ride Blue to Marques de Pombal -> Correspondencia to Linha Amarela -> ride Yellow to Rato (single 1.80 EUR ticket covers free transfers!)
  const tpDirectBlueIds = getDirectStationsOnLine('metro-terreiro-paco', 'linha-azul').map((d) => d.station.id);
  assert.ok(tpDirectBlueIds.includes('metro-marques-pombal'));
  assert.ok(tpDirectBlueIds.includes('metro-baixa-chiado'));
  assert.equal(tpDirectBlueIds.includes('metro-rato'), false, 'Rato (Linha Amarela) is NOT directly reachable from Terreiro do Paco (Linha Azul)');
  assert.equal(tpDirectBlueIds.includes('metro-oriente'), false, 'Oriente (Linha Vermelha) is NOT directly reachable from Terreiro do Paco');
  assert.equal(tpDirectBlueIds.includes('metro-aeroporto'), false, 'Aeroporto (Linha Vermelha) is NOT directly reachable from Terreiro do Paco');
  assert.deepEqual(getStationLineIds('metro-terreiro-paco'), ['linha-azul']);
  assert.deepEqual(getStationLineIds('metro-marques-pombal'), ['linha-azul', 'linha-amarela']);

  const engine = new MemoriesGameEngine();
  const state = engine.getState();
  const startEuros = state.euros;

  const openTp = engine.openMetroStation('metro-terreiro-paco');
  assert.equal(openTp.ok, true);
  assert.equal(openTp.activeLineId, 'linha-azul');
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.phase, 'platform');
  assert.equal(state.metro.activeLineId, 'linha-azul');

  // Cannot switch to Linha Amarela at Terreiro do Paco (not an interchange!)
  const badTransferAtTp = engine.transferMetroLine('linha-amarela');
  assert.equal(badTransferAtTp.ok, false);

  // Cannot board Linha Amarela (Rato) directly at Terreiro do Paco!
  const blockedYellow = engine.rideMetro('metro-terreiro-paco', 'metro-rato');
  assert.equal(blockedYellow.ok, false);
  assert.equal(blockedYellow.transferRequired, true);
  assert.equal(blockedYellow.transferStationId, 'metro-marques-pombal');
  assert.equal(blockedYellow.nextLegStationId, 'metro-marques-pombal');

  // Leg 1: Board Linha Azul from Terreiro do Paco to official Blue/Yellow transfer hub Marques de Pombal (pays 1.80 EUR once)
  const leg1Blue = engine.rideMetro('metro-terreiro-paco', 'metro-marques-pombal');
  assert.equal(leg1Blue.ok, true);
  assert.equal(leg1Blue.fareEur, METRO_LINE.fareEur);
  assert.equal(leg1Blue.activeLineId, 'linha-azul');
  for (let i = 0; i < 80; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.phase, 'platform');
  assert.equal(state.metro.stationId, 'metro-marques-pombal');
  assert.equal(state.metro.activeLineId, 'linha-azul');
  assert.equal(state.metro.ticketPaid, true);

  // Still standing on Linha Azul platform at Marques de Pombal -> attempting to board Rato (Linha Amarela) prompts Correspondencia transfer first!
  const needPlatformSwitch = engine.rideMetro('metro-marques-pombal', 'metro-rato');
  assert.equal(needPlatformSwitch.ok, false);
  assert.equal(needPlatformSwitch.platformTransferRequired, true);
  assert.equal(needPlatformSwitch.targetLineId, 'linha-amarela');

  // Walk through free Correspondencia underground passage at Marques de Pombal to Linha Amarela platform!
  const trToYellow = engine.transferMetroLine('linha-amarela');
  assert.equal(trToYellow.ok, true);
  assert.equal(state.metro.phase, 'transferring');
  assert.equal(state.metro.transferToLineId, 'linha-amarela');
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.phase, 'platform');
  assert.equal(state.metro.activeLineId, 'linha-amarela');

  // Leg 2: Board Linha Amarela to Rato with 0.00 EUR transfer fare included!
  const leg2Yellow = engine.rideMetro('metro-marques-pombal', 'metro-rato');
  assert.equal(leg2Yellow.ok, true);
  assert.equal(leg2Yellow.fareEur, 0, 'Connecting Metro leg inside gates must be covered by single 1.80 EUR Navegante ticket');
  assert.equal(leg2Yellow.activeLineId, 'linha-amarela');
  assert.equal(state.euros, Number((startEuros - METRO_LINE.fareEur).toFixed(2)));
  for (let i = 0; i < 80; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.stationId, 'metro-rato');
  assert.equal(state.metro.activeLineId, 'linha-amarela');

  // Exit gates at Rato straight onto unified open-world Principe Real / Rato street (resets ticketPaid, ZERO disjoint rooms!)
  engine.exitMetroStation();
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.mode, 'overworld');
  assert.equal(state.currentNeighborhoodId, 'rato-principe-real');
  assert.ok(state.visitedCityDistricts.includes('district-rato-principe-real'));
  assert.equal(isOverworldPositionValid(state.player.x, state.player.y), true);
  assert.equal(state.metro.ticketPaid, false);

  //    3B) Full factual 2-line transfer journey: Baixa-Chiado (Blue -> Green) -> Alameda (Green -> Red) -> Oriente -> Unified Oriente Street -> Plate vs Glass -> Landmark -> Shop -> Return via Alameda -> Baixa-Chiado
  const openRes = engine.openMetroStation('metro-baixa-chiado');
  assert.equal(openRes.ok, true);
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.phase, 'platform');
  assert.equal(state.metro.activeLineId, 'linha-azul');

  // Direct ride Baixa-Chiado -> Oriente MUST be rejected (Red Line is not served at Baixa-Chiado!)
  const blockedOriente = engine.rideMetro('metro-baixa-chiado', 'metro-oriente');
  assert.equal(blockedOriente.ok, false);
  assert.equal(blockedOriente.transferRequired, true);
  assert.equal(blockedOriente.transferStationId, 'metro-alameda');

  // Switch platform at Baixa-Chiado to Linha Verde -> ride direct to Alameda -> switch to Linha Vermelha -> ride direct to Oriente!
  assert.equal(engine.transferMetroLine('linha-verde').ok, true);
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.activeLineId, 'linha-verde');

  const toAlameda = engine.rideMetro('metro-baixa-chiado', 'metro-alameda');
  assert.equal(toAlameda.ok, true);
  assert.equal(state.metro.phase, 'riding');
  for (let i = 0; i < 80; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.phase, 'platform');
  assert.equal(state.metro.stationId, 'metro-alameda');
  assert.equal(state.metro.activeLineId, 'linha-verde');

  assert.equal(engine.transferMetroLine('linha-vermelha').ok, true);
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.activeLineId, 'linha-vermelha');

  const rideRes = engine.rideMetro('metro-alameda', 'metro-oriente');
  assert.equal(rideRes.ok, true);
  assert.equal(rideRes.fareEur, 0);
  assert.equal(state.metro.phase, 'riding');
  for (let i = 0; i < 80; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.phase, 'platform');
  assert.equal(state.metro.stationId, 'metro-oriente');
  assert.equal(state.metro.activeLineId, 'linha-vermelha');

  // Ascend escalator straight into unified open-world Parque das Nacoes / Gare do Oriente sidewalk!
  const ascRes = engine.exitMetroStation();
  assert.equal(ascRes.ok, true);
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.mode, 'overworld');
  assert.equal(state.currentNeighborhoodId, 'oriente-parque-nacoes');
  assert.ok(state.visitedCityDistricts.includes('district-oriente-parque-nacoes'));
  assert.equal(isOverworldPositionValid(state.player.x, state.player.y), true);

  // Verify soundscape reacts to riverfront Parque das Nacoes Tagus Estuary street
  const orienteSound = computeSoundscapeProfile(state);
  assert.ok(orienteSound.riverWater >= 0.5, 'Oriente riverfront neighborhood should have Tagus river ambience');

  // Order a drink (Glass) at Oriente waterfront eatery directly on the open-world street
  const drinkRes = engine.purchaseCityDistrictItem('oriente-marina-restaurante', 'item-oriente-espumante-glass');
  assert.equal(drinkRes.ok, true);
  assert.equal(state.seatedDining.servingType, 'glass');
  assert.ok(state.statusMessage.includes('Received a glass of'));

  // Order food (Plate) at Oriente waterfront eatery directly on the open-world street
  const foodRes = engine.purchaseCityDistrictItem('oriente-marina-restaurante', 'item-oriente-robalo-plate');
  assert.equal(foodRes.ok, true);
  assert.equal(state.seatedDining.servingType, 'plate');
  assert.ok(state.statusMessage.includes('Received a plate of'));

  // Explore iconic landmark & Telecabine Lisboa (+25 Energy) directly on the open-world street
  state.energy = 60;
  const lmRes = engine.interactWithCityDistrictSpot('oriente-calatrava-telecabine');
  assert.equal(lmRes.ok, true);
  assert.equal(state.energy, 85);
  assert.ok(state.cityDistrictFeedback && state.cityDistrictFeedback.title.includes('Gare do Oriente'));

  // Buy Oceanario keepsake into Satchel directly on the open-world street
  const shopRes = engine.purchaseCityDistrictItem('oriente-oceanario-loja', 'item-oceanario-lontra-keepsake');
  assert.equal(shopRes.ok, true);
  assert.ok(state.satchel.some((s) => s.id === 'item-oceanario-lontra-keepsake'));

  // Walk right back into Metro Oriente entrance -> ride 3 stops north on Linha Vermelha to true terminus Metro Aeroporto -> ascend to Airport Terminal 1 -> return via Alameda to Baixa-Chiado!
  const backMetro = engine.openMetroStation('metro-oriente');
  assert.equal(backMetro.ok, true);
  assert.equal(state.mode, 'metro');
  assert.equal(state.metro.stationId, 'metro-oriente');
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.phase, 'platform');

  const toAeroporto = engine.rideMetro('metro-oriente', 'metro-aeroporto');
  assert.equal(toAeroporto.ok, true);
  for (let i = 0; i < 80; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.stationId, 'metro-aeroporto');
  assert.equal(state.metro.activeLineId, 'linha-vermelha');
  engine.exitMetroStation();
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.mode, 'overworld');
  assert.equal(state.currentNeighborhoodId, 'aeroporto-lisboa');
  assert.ok(state.cameraYaw < 0, 'Exiting Metro Aeroporto should orient camera toward Terminal 1 and live flights');

  assert.equal(engine.openMetroStation('metro-aeroporto').ok, true);
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(engine.rideMetro('metro-aeroporto', 'metro-alameda').ok, true);
  for (let i = 0; i < 80; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.stationId, 'metro-alameda');
  assert.equal(engine.transferMetroLine('linha-verde').ok, true);
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });

  const rideBack = engine.rideMetro('metro-alameda', 'metro-baixa-chiado');
  assert.equal(rideBack.ok, true);
  assert.equal(rideBack.fareEur, 0);
  for (let i = 0; i < 80; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.metro.stationId, 'metro-baixa-chiado');
  engine.exitMetroStation();
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.mode, 'overworld');
  assert.equal(getCityDistrictById('district-marques-pombal-avenida').shortName, 'Marques de Pombal');
});

test('Elevador de Santa Justa (1902): enterable lift on Rua do Carmo & Rossio, 45m climb, and factual 360-degree Lisbon panorama', () => {
  assert.equal(SANTA_JUSTA_LIFT.yearBuilt, 1902);
  assert.equal(SANTA_JUSTA_LIFT.heightMeters, 45);
  assert.equal(isOverworldPositionValid(SANTA_JUSTA_LIFT.spawnOutside.x, SANTA_JUSTA_LIFT.spawnOutside.y), true);
  assert.equal(isPointInVehicleLane(SANTA_JUSTA_LIFT.spawnOutside.x, SANTA_JUSTA_LIFT.spawnOutside.y), false);

  // Verify factual compass bearings of key Lisbon landmarks from Santa Justa 45m summit
  const byId = new Map(SANTA_JUSTA_PANORAMA_LANDMARKS.map((l) => [l.id, l]));
  assert.equal(byId.get('sj-rossio').compassLabel, 'N');
  assert.equal(byId.get('sj-castelo').compassLabel, 'E');
  assert.equal(byId.get('sj-se-panteao').compassLabel, 'SE');
  assert.equal(byId.get('sj-rua-augusta-tejo').compassLabel, 'S');
  assert.equal(byId.get('sj-ponte-cristo-rei').compassLabel, 'SSW');
  assert.equal(byId.get('sj-convento-carmo').compassLabel, 'W');

  const engine = new MemoriesGameEngine();
  const state = engine.getState();
  const startEuros = state.euros;

  // 1. Walk up to Elevador de Santa Justa on Rua do Carmo and enter via [E]
  state.player.x = SANTA_JUSTA_LIFT.spawnOutside.x;
  state.player.y = SANTA_JUSTA_LIFT.spawnOutside.y;
  const nearEntrance = engine.getNearbyInteraction();
  assert.equal(nearEntrance?.type, 'santa-justa');

  const enterRes = engine.triggerNearbyInteraction();
  assert.equal(enterRes.ok, true);
  assert.equal(state.mode, 'santa-justa');
  assert.equal(state.santaJusta.phase, 'lobby');
  assert.equal(state.santaJusta.altitudeMeters, 0);

  // 2. Board mahogany cabin -> animated 45m climb (1.80 EUR) -> open-air 45m miradouro
  const ascendRes = engine.ascendSantaJusta();
  assert.equal(ascendRes.ok, true);
  assert.equal(state.santaJusta.phase, 'ascending');
  assert.equal(state.euros, Number((startEuros - SANTA_JUSTA_LIFT.fareEur).toFixed(2)));
  for (let i = 0; i < 10; i += 1) engine.tick(0.16, { x: 0, y: 0 });
  assert.ok(state.santaJusta.altitudeMeters > 10 && state.santaJusta.altitudeMeters < 45, 'Lift must smoothly climb 0m -> 45m');
  for (let i = 0; i < 30; i += 1) engine.tick(0.15, { x: 0, y: 0 });
  assert.equal(state.santaJusta.phase, 'miradouro');
  assert.equal(state.santaJusta.altitudeMeters, 45);
  assert.equal(state.visitedSantaJustaMiradouro, true);

  // 3. Look around 360 degrees at real factual Lisbon landmarks & verify audio + postcard
  engine.lookAtSantaJustaLandmark('sj-rossio');
  assert.equal(state.santaJusta.focusedLandmarkId, 'sj-rossio');
  engine.lookAtSantaJustaLandmark('sj-rua-augusta-tejo');
  assert.equal(state.santaJusta.focusedLandmarkId, 'sj-rua-augusta-tejo');
  engine.lookAtSantaJustaLandmark('sj-convento-carmo');
  assert.equal(state.santaJusta.focusedLandmarkId, 'sj-convento-carmo');
  engine.lookAtSantaJustaLandmark('sj-castelo');
  assert.equal(state.santaJusta.focusedLandmarkId, 'sj-castelo');

  const sound = computeSoundscapeProfile(state);
  assert.equal(sound.activeLabel, 'Santa Justa 45m Miradouro');
  const pcRes = engine.triggerSharedPostcard();
  assert.equal(pcRes.ok, true);
  assert.ok(pcRes.postcard.locationName.includes('Elevador de Santa Justa'));

  // 4. Descend back to Rua do Carmo free of charge
  const descRes = engine.descendSantaJusta();
  assert.equal(descRes.ok, true);
  assert.equal(state.santaJusta.phase, 'descending');
  for (let i = 0; i < 30; i += 1) engine.tick(0.15, { x: 0, y: 0 });
  assert.equal(state.mode, 'overworld');
  assert.equal(state.euros, Number((startEuros - SANTA_JUSTA_LIFT.fareEur).toFixed(2)), 'Return descent must be free');

  // 5. Verify entering Elevador de Santa Justa from Rossio on unified open-world streets returns cleanly to overworld!
  engine.openMetroStation('metro-rossio');
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  engine.exitMetroStation();
  for (let i = 0; i < 20; i += 1) engine.tick(0.1, { x: 0, y: 0 });
  assert.equal(state.mode, 'overworld');
  assert.equal(state.currentNeighborhoodId, 'rossio-restauradores');

  const fromRossio = engine.interactWithCityDistrictSpot('rossio-santa-justa-lift');
  assert.equal(fromRossio.ok, true);
  assert.equal(state.mode, 'santa-justa');
  assert.equal(state.santaJusta.returnMode, 'overworld');
  engine.descendSantaJusta({ immediate: true });
  assert.equal(state.mode, 'overworld');
});

test('Unified seamless open-world Lisboa: ZERO portals, continuous foot walking, and 9 factual Carris bus & tram routes', () => {
  // 1. All 50 Metro stations and all 30 Greater Lisboa district landmarks/eateries/shops sit on valid non-lane sidewalks on ONE unified map
  assert.equal(ALL_LISBOA_NEIGHBORHOODS.length, 13);
  assert.equal(ALL_METRO_STATIONS.length, 50);
  assert.equal(CITY_DISTRICT_SPOTS.length, 30);
  assert.equal(LISBOA_CITY_MAP_NODES.length, 11);

  for (const station of ALL_METRO_STATIONS) {
    assert.ok(station.spawnOutside, `Missing spawnOutside on ${station.id}`);
    assert.equal(isOverworldPositionValid(station.spawnOutside.x, station.spawnOutside.y), true, `${station.id} spawnOutside must be walkable`);
    assert.equal(isPointInVehicleLane(station.spawnOutside.x, station.spawnOutside.y), false, `${station.id} spawnOutside must stay off vehicle lanes`);
  }
  for (const spot of CITY_DISTRICT_SPOTS) {
    assert.ok(spot.spawnOutside, `Missing spawnOutside on ${spot.id}`);
    assert.equal(isOverworldPositionValid(spot.spawnOutside.x, spot.spawnOutside.y), true, `${spot.id} spawnOutside must be walkable`);
    assert.equal(isPointInVehicleLane(spot.spawnOutside.x, spot.spawnOutside.y), false, `${spot.id} spawnOutside must stay off vehicle lanes`);
  }

  // 2. All 9 real Carris surface routes (28E, 15E, 24E trams & 737, 736, 728, 746, 706, 744 buses) and all 44 stops sit off vehicle lanes on walkable sidewalks
  const expectedRoutes = ['28E', '737', '15E', '24E', '736', '728', '746', '706', '744'];
  assert.deepEqual(TRANSIT_LINES.map((l) => l.routeNumber), expectedRoutes);
  const allStops = getAllTransitStops();
  assert.equal(allStops.length, 44);
  for (const stop of allStops) {
    assert.equal(isOverworldPositionValid(stop.platformX, stop.platformY), true, `Stop ${stop.stopId} sidewalk platform must be walkable`);
    assert.equal(isPointInVehicleLane(stop.platformX, stop.platformY), false, `Stop ${stop.stopId} sidewalk platform must stay off vehicle lanes`);
  }

  // 3. Continuous physical walking on foot from Chiado straight up Avenida da Liberdade into Rossio and Marques de Pombal (ZERO portals!)
  const engine = new MemoriesGameEngine();
  const state = engine.getState();
  const startEuros = state.euros;
  assert.equal(state.vehicles.length, 9, 'All 9 Carris surface transit vehicles must run simultaneously');

  // Stand in Chiado along real Avenida da Liberdade corridor and walk continuously north on foot!
  const pChiadoWalk = latLonToWorld(38.7124, -9.1415);
  engine.setPlayerPosition(pChiadoWalk.x, pChiadoWalk.y);
  assert.equal(state.currentNeighborhoodId, 'chiado');
  for (let i = 0; i < 60 && state.currentNeighborhoodId !== 'rossio-restauradores'; i += 1) {
    state.energy = 100;
    state.fullness = 90;
    engine.tick(0.1, { x: 0, y: -1 });
  }
  assert.equal(state.mode, 'overworld', 'Walking north across Lisbon must remain continuously in overworld with zero portals');
  assert.equal(state.currentNeighborhoodId, 'rossio-restauradores');
  assert.ok(state.visitedCityDistricts.includes('district-rossio-restauradores'), 'Walking naturally into Rossio must mark Rossio visited');

  // Keep walking north along Avenida da Liberdade right into Marques de Pombal!
  const pMarquesEdge = latLonToWorld(38.7205, -9.1460);
  engine.setPlayerPosition(pMarquesEdge.x, pMarquesEdge.y);
  for (let i = 0; i < 80 && state.currentNeighborhoodId !== 'marques-pombal-avenida'; i += 1) {
    state.energy = 100;
    state.fullness = 90;
    engine.tick(0.1, { x: 0, y: -1 });
  }
  assert.equal(state.mode, 'overworld');
  assert.equal(state.currentNeighborhoodId, 'marques-pombal-avenida');
  assert.ok(state.visitedCityDistricts.includes('district-marques-pombal-avenida'));

  // Keep walking continuously north into Campo Grande!
  const pCampoEdge = latLonToWorld(38.7475, -9.1520);
  engine.setPlayerPosition(pCampoEdge.x, pCampoEdge.y);
  for (let i = 0; i < 80 && state.currentNeighborhoodId !== 'campo-grande-alvalade'; i += 1) {
    state.energy = 100;
    state.fullness = 90;
    engine.tick(0.1, { x: 0, y: -1 });
  }
  assert.equal(state.mode, 'overworld');
  assert.equal(state.currentNeighborhoodId, 'campo-grande-alvalade');
  assert.ok(state.visitedCityDistricts.includes('district-campo-grande-alvalade'));
  assert.equal(state.euros, startEuros, 'Walking on foot across Greater Lisboa must be free');

  // 4. Ride real Carris Bus 736 (Baixa - Rossio - Marques de Pombal - Campo Grande - Saldanha) seamlessly across neighborhoods!
  const stop736Rossio = allStops.find((s) => s.stopId === 'stop-bus736-rossio');
  assert.ok(stop736Rossio, 'Carris Bus 736 must serve Rossio');
  engine.setPlayerPosition(stop736Rossio.platformX, stop736Rossio.platformY);
  const board736 = engine.boardTransitAtStop(stop736Rossio.stopId, { waitIfApproaching: true });
  assert.equal(board736.ok, true);
  assert.equal(engine.getRidingVehicle().routeNumber, '736');
  const bus736Audio = computeSoundscapeProfile(state);
  assert.ok(bus736Audio.activeLabel.includes('736'), `Audio label should reflect Bus 736, got ${bus736Audio.activeLabel}`);
  // Ride until Bus 736 reaches the next stop north and step off onto a valid sidewalk!
  const alight736 = engine.disembarkTransit({ immediateToNextStop: true });
  assert.equal(alight736.ok, true);
  assert.equal(state.ridingVehicleId, null);
  assert.equal(isOverworldPositionValid(state.player.x, state.player.y), true);

  // 5. Ride real Carris Bus 728 along the entire Tagus riverfront from Belem to Gare do Oriente!
  const stop728Belem = allStops.find((s) => s.stopId === 'stop-bus728-belem');
  assert.ok(stop728Belem, 'Carris Bus 728 must serve Belem');
  engine.setPlayerPosition(stop728Belem.platformX, stop728Belem.platformY);
  assert.equal(state.currentNeighborhoodId, 'cais-sodre-belem');
  const board728 = engine.boardTransitAtStop(stop728Belem.stopId, { waitIfApproaching: true });
  assert.equal(board728.ok, true);
  assert.equal(engine.getRidingVehicle().routeNumber, '728');
  // Ride across the waterfront and alight cleanly
  engine.disembarkTransit({ immediateToNextStop: true });
  assert.equal(isOverworldPositionValid(state.player.x, state.player.y), true);

  // 6. Ride Eletrico 15E (Belem Waterfront) and Eletrico 24E (Principe Real & Rato) and Buses 746, 706, 744!
  const sampleStops = [
    { stopId: 'stop-tram15-belem', expectedNum: '15E', expectedMode: 'tram' },
    { stopId: 'stop-tram24-rato', expectedNum: '24E', expectedMode: 'tram' },
    { stopId: 'stop-bus746-saoseb', expectedNum: '746', expectedMode: 'bus' },
    { stopId: 'stop-bus706-alameda', expectedNum: '706', expectedMode: 'bus' },
    { stopId: 'stop-bus744-oriente', expectedNum: '744', expectedMode: 'bus' },
    { stopId: 'stop-bus744-aeroporto', expectedNum: '744', expectedMode: 'bus' }
  ];
  for (const sample of sampleStops) {
    const stObj = allStops.find((s) => s.stopId === sample.stopId);
    assert.ok(stObj, `Missing Carris stop ${sample.stopId}`);
    engine.setPlayerPosition(stObj.platformX, stObj.platformY);
    const bRes = engine.boardTransitAtStop(stObj.stopId, { waitIfApproaching: true });
    assert.equal(bRes.ok, true, `Failed boarding ${sample.expectedNum} at ${sample.stopId}: ${bRes.error}`);
    const riding = engine.getRidingVehicle();
    assert.equal(riding.routeNumber, sample.expectedNum);
    assert.equal(riding.mode, sample.expectedMode);
    engine.disembarkTransit({ immediateToNextStop: true });
    assert.equal(isOverworldPositionValid(state.player.x, state.player.y), true, `Alighting ${sample.expectedNum} must land on valid sidewalk`);
  }

  // 7. Verify 2D neighborhood lookup covers Belem, Campo Grande, Oriente, and Historic Core accurately at real GPS
  const nBelem = latLonToWorld(38.6960, -9.2060);
  const nCampo = latLonToWorld(38.7560, -9.1560);
  const nOriente = latLonToWorld(38.7650, -9.0950);
  const nChiado = latLonToWorld(38.7107, -9.1415);
  assert.equal(getNeighborhoodAt(nBelem.x, nBelem.y).id, 'cais-sodre-belem');
  assert.equal(getNeighborhoodAt(nCampo.x, nCampo.y).id, 'campo-grande-alvalade');
  assert.equal(getNeighborhoodAt(nOriente.x, nOriente.y).id, 'oriente-parque-nacoes');
  assert.equal(getNeighborhoodAt(nChiado.x, nChiado.y).id, 'chiado');

  // 8. All non-residential landmarks (including Aeroporto Terminal 1, Estadio da Luz, Torre Vasco da Gama, Centro Comercial Vasco da Gama, Colombo, IST Alameda & Hard Rock Cafe Restauradores) are enterable; private residences are excluded; energy & fullness drain gently!
  assert.equal(LISBOA_CORRIDOR_LANDMARKS.length, 138);
  assert.equal(ENTERABLE_LANDMARK_VENUES.length, 167);
  assert.equal(ALL_ENTERABLE_VENUES.length, VENUES.length + ENTERABLE_LANDMARK_VENUES.length);
  assert.ok(ALL_ENTERABLE_VENUES.every((v) => !v.isPrivateResidence), 'Private residential buildings must not be enterable');

  for (const landmarkId of ['aeroporto-terminal1-landmark', 'site-estadio-da-luz', 'site-torre-vasco-da-gama', 'site-cc-vasco-da-gama', 'site-centro-colombo-benfica', 'site-ist-alameda', 'site-hard-rock-restauradores', 'site-pastelaria-mexicana', 'site-livraria-barata-roma', 'site-oceanario-de-lisboa', 'site-pavilhao-de-portugal', 'belem-torre-15e', 'site-mosteiro-odivelas', 'site-jardim-zoologico-portico', 'site-estufa-fria-conservatory']) {
    const enterRes = engine.enterVenue(landmarkId);
    assert.equal(enterRes.ok, true, `Should be able to enter landmark ${landmarkId}`);
    assert.equal(state.mode, 'interior');
    assert.equal(state.currentVenueId, landmarkId);
    const exitRes = engine.exitVenue();
    assert.equal(exitRes.ok, true);
    assert.equal(state.mode, 'overworld');
  }

  // Aeroporto Humberto Delgado Runway 03/21 is fenced off so pedestrians cannot walk onto active runways!
  const runway = SOLID_OVERWORLD_RECTS.find((r) => r.id === 'aeroporto-runway-fence');
  assert.ok(runway, 'Expected aeroporto-runway-fence in SOLID_OVERWORLD_RECTS');
  assert.equal(isOverworldPositionValid(runway.x + runway.w * 0.5, runway.y + runway.h * 0.5), false, 'Active Airport Runway 03/21 must be fenced off from pedestrians');

  // Factual Lisbon topography at real GPS coordinates: IST Alameda sits higher than Fonte Luminosa & Alameda valley; Aeroporto sits high above sea-level Parque das Nacoes!
  const pIst = latLonToWorld(38.7368, -9.1387);
  const pFonte = latLonToWorld(38.7372, -9.1325);
  const pAlamedaVal = latLonToWorld(38.7371, -9.1342);
  const pAero = latLonToWorld(38.7746, -9.1336);
  const pExpo = latLonToWorld(38.7635, -9.0941);
  const istElevM = Math.round(getTerrainElevation(pIst.x, pIst.y) * 0.65);
  const fonteElevM = Math.round(getTerrainElevation(pFonte.x, pFonte.y) * 0.65);
  const alamedaValleyM = Math.round(getTerrainElevation(pAlamedaVal.x, pAlamedaVal.y) * 0.65);
  const aeroportoElevM = Math.round(getTerrainElevation(pAero.x, pAero.y) * 0.65);
  const parqueNacoesElevM = Math.round(getTerrainElevation(pExpo.x, pExpo.y) * 0.65);
  assert.ok(istElevM - fonteElevM >= 18, `IST (${istElevM}m) should sit considerably higher than Fonte Luminosa (${fonteElevM}m)`);
  assert.ok(istElevM - alamedaValleyM >= 25, `IST (${istElevM}m) should rise sharply above Alameda valley (${alamedaValleyM}m)`);
  assert.ok(aeroportoElevM >= 95 && parqueNacoesElevM <= 12, `Aeroporto (${aeroportoElevM}m) must tower above flat Parque das Nacoes (${parqueNacoesElevM}m)`);

  // Walkable stone staircases & interactive wrought-iron miradouro viewpoints between Alameda, IST, and Castelo de Sao Jorge
  assert.equal(LISBOA_STAIRCASES.length, 5);
  assert.equal(MIRADOURO_VIEWPOINTS.length, 3);
  for (const st of LISBOA_STAIRCASES) {
    assert.equal(isOverworldPositionValid(st.x + st.w * 0.5, st.y + st.h * 0.5), true, `Staircase ${st.id} must be walkable`);
  }
  state.energy = 60;
  const vpRes = engine.admireMiradouroViewpoint('miradouro-ist-alameda');
  assert.equal(vpRes.ok, true);
  assert.equal(state.energy, 75);
  assert.ok(vpRes.signposts.length >= 4 && vpRes.signposts.some((s) => s.label.includes('Fonte Luminosa')));
  for (const vp of MIRADOURO_VIEWPOINTS) {
    assert.ok(Array.isArray(vp.compassSignposts) && vp.compassSignposts.length >= 4, `${vp.id} must define directional compass signposts`);
  }

  // Obstacle-aware OSM A* auto-navigation: walking from real Chiado spawn to EVERY ONE of the 50 Metro stations reaches a valid doorway!
  const navStart = new MemoriesGameEngine().getState().player;
  for (const st of ALL_METRO_STATIONS) {
    const wps = buildOverworldPath(navStart.x, navStart.y, st.spawnOutside.x, st.spawnOutside.y);
    assert.ok(wps.length >= 1, `Expected valid route to ${st.canonicalStopName}`);
    const end = wps[wps.length - 1];
    assert.ok(Math.hypot(end.x - st.spawnOutside.x, end.y - st.spawnOutside.y) <= 24, `Route to ${st.canonicalStopName} must terminate at station doorway`);
    for (const wp of wps) {
      assert.equal(isOverworldPositionValid(wp.x, wp.y, 13), true, `Blocked auto-navigation waypoint on route to ${st.canonicalStopName} at (${Math.round(wp.x)}, ${Math.round(wp.y)})`);
    }
  }

  // 5X longer energy & fullness duration: walking 10 seconds across Lisbon barely nudges stamina!
  const freshEngine = new MemoriesGameEngine();
  const fsState = freshEngine.getState();
  freshEngine.setPlayerPosition(892, 220);
  for (let i = 0; i < 100; i += 1) {
    freshEngine.tick(0.1, { x: 0, y: -1 });
  }
  assert.ok(fsState.energy >= 98, `Energy drained too fast: ${fsState.energy}`);
  assert.ok(fsState.fullness >= 84, `Fullness drained too fast: ${fsState.fullness}`);
});

test('realistic river/bridge sightline gating and lively Expo 98 Parque das Nacoes expansion', () => {
  // 1) Inland Lisbon locations (real GPS) must NOT see Tagus River water or bridges
  const inlandChecks = [
    ['Campo Grande', latLonToWorld(38.7556, -9.1558)],
    ['Roma / Alvalade', latLonToWorld(38.7486, -9.1404)],
    ['Benfica / Colombo', latLonToWorld(38.7536, -9.1856)],
    ['Odivelas', latLonToWorld(38.7932, -9.1732)],
    ['Aeroporto Humberto Delgado', latLonToWorld(38.7686, -9.1285)],
    ['Saldanha', latLonToWorld(38.7352, -9.1456)],
    ['Rossio valley', latLonToWorld(38.7139, -9.1389)]
  ];
  for (const [label, pt] of inlandChecks) {
    const vis = computeRiverBridgeVisibility(pt.x, pt.y);
    assert.equal(vis.canSeeWestRiver, false, `${label} should not see Ponte 25 de Abril`);
    assert.equal(vis.canSeeEastRiver, false, `${label} should not see Ponte Vasco da Gama`);
    assert.equal(vis.canSeeAnyRiver, false, `${label} should not see distant river water`);
  }

  // 2) Western/Central waterfront & high miradouros see Ponte 25 de Abril (and NOT Vasco da Gama)
  for (const [label, pt] of [
    ['Cais do Sodre', latLonToWorld(38.7058, -9.1446)],
    ['Belem Waterfront', latLonToWorld(38.6936, -9.2057)],
    ['Castelo de Sao Jorge', latLonToWorld(38.7139, -9.1334)]
  ]) {
    const vis = computeRiverBridgeVisibility(pt.x, pt.y);
    assert.equal(vis.canSeeWestRiver, true, `${label} should see Ponte 25 de Abril`);
    assert.equal(vis.canSeeEastRiver, false, `${label} should not see Ponte Vasco da Gama`);
    assert.equal(vis.canSeeAnyRiver, true);
  }

  // 3) Eastern Parque das Nacoes waterfront sees Ponte Vasco da Gama (and NOT 25 de Abril)
  for (const [label, pt] of [
    ['Alameda dos Oceanos / Vasco da Gama', latLonToWorld(38.7682, -9.0942)],
    ['Oceanario / Pavilhao de Portugal', latLonToWorld(38.7635, -9.0941)],
    ['Torre Vasco da Gama', latLonToWorld(38.7745, -9.0914)]
  ]) {
    const vis = computeRiverBridgeVisibility(pt.x, pt.y);
    assert.equal(vis.canSeeEastRiver, true, `${label} should see Ponte Vasco da Gama`);
    assert.equal(vis.canSeeWestRiver, false, `${label} should not see Ponte 25 de Abril`);
    assert.equal(vis.canSeeAnyRiver, true);
  }

  // 4) Authentic Expo '98 Parque das Nacoes structures exist & sit off vehicle lanes
  const types = new Set(EXPO98_PARK_STRUCTURES.map((s) => s.type));
  for (const expectedType of ['water-volcano', 'water-garden', 'flags-plaza', 'lynx-sculpture', 'tagides-fountain', 'shade-canopy']) {
    assert.ok(types.has(expectedType), `Expected Expo 98 structure type ${expectedType}`);
  }
  for (const st of EXPO98_PARK_STRUCTURES) {
    assert.ok(st.x >= 2850, `Expo 98 structure ${st.id} should be in Parque das Nacoes`);
    const cx = st.w ? st.x + st.w * 0.5 : st.x;
    const cy = st.h ? st.y + st.h * 0.5 : st.y;
    assert.equal(isPointInVehicleLane(cx, cy), false, `Expo 98 structure ${st.id} must not sit in a vehicle lane`);
  }

  // 5) Lively Parque das Nacoes NPCs & joggers patrol valid sidewalks off vehicle lanes
  const pnNpcs = AMBIENT_NPCS.filter((n) => n.x >= 2850);
  assert.ok(pnNpcs.length >= 6, `Expected >= 6 Parque das Nacoes ambient NPCs, got ${pnNpcs.length}`);
  const pnJoggers = RIVERSIDE_JOGGERS.filter((j) => j.x >= 2850);
  assert.ok(pnJoggers.length >= 2, `Expected >= 2 Parque das Nacoes joggers, got ${pnJoggers.length}`);
  for (const npc of [...pnNpcs, ...pnJoggers]) {
    assert.equal(isPointInVehicleLane(npc.x, npc.y), false, `${npc.id} must patrol off vehicle lanes`);
    assert.equal(isOverworldPositionValid(npc.x, npc.y), true, `${npc.id} starting point must be walkable`);
  }

  // 6) 3D renderer regression check across all Parque das Nacoes viewpoints (must never throw!)
  const engine3d = new MemoriesGameEngine();
  const s3d = engine3d.getState();
  const r3d = new LisboaStreetView3DRenderer(960, 540);
  const noop = () => { };
  const mockCtx = new Proxy(
    {
      measureText: () => ({ width: 50 }),
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
    },
    { get: (t, k) => (k in t ? t[k] : noop), set: () => true }
  );
  for (const [px, py, yaw] of [
    [3234, -456, 0.2],
    [3426, -215, 0.4],
    [3600, 142, 0.0],
    [3680, 540, 0.1],
    [3500, 992, 0.0]
  ]) {
    s3d.player.x = px;
    s3d.player.y = py;
    s3d.cameraYaw = yaw;
    assert.doesNotThrow(() => r3d.render(mockCtx, s3d, null, 2.4));
  }
});

test('Cafe A Brasileira anti-trap guard, randomized NPC/jogger spawns, and bespoke Aquarium/Mall/University interiors', () => {
  // 1) Anti-trap recovery outside/inside Cafe A Brasileira + multiplayer setPlayerPosition guard inside venues
  const eng = new MemoriesGameEngine();
  const st = eng.getState();
  const cafeV = VENUES.find((v) => v.id === 'cafe-do-poeta');
  st.player.x = cafeV.x + cafeV.w * 0.5;
  st.player.y = cafeV.y + cafeV.h * 0.5;
  assert.equal(isOverworldPositionValid(st.player.x, st.player.y), false);
  eng.tick(0.05, { x: 0, y: 1 });
  assert.equal(isOverworldPositionValid(st.player.x, st.player.y), true, 'Anti-trap guard must push player out of Cafe A Brasileira wall');

  // Enter Cafe A Brasileira, then simulate late LAN /api/join calling setPlayerPosition
  st.player.x = cafeV.spawnOutside.x;
  st.player.y = cafeV.spawnOutside.y;
  assert.equal(eng.enterVenue('cafe-do-poeta').ok, true);
  assert.equal(st.mode, 'interior');
  eng.setPlayerPosition(946, 544);
  assert.equal(isInteriorPositionValid(st.player.x, st.player.y), true, 'setPlayerPosition must never corrupt interior coordinates');
  assert.equal(eng.exitVenue().ok, true);

  // Even if an idle remote player stands right outside Cafe A Brasileira's doorway, auto-walk still enters cleanly!
  eng.setRemotePlayers([{ id: 'peer-block', slot: 2, name: 'Idle Peer', outfitId: 'alfama-dress', x: cafeV.spawnOutside.x, y: cafeV.spawnOutside.y, mode: 'overworld' }]);
  st.player.x = cafeV.spawnOutside.x - 60;
  st.player.y = cafeV.spawnOutside.y;
  eng.setWalkTarget(cafeV.spawnOutside.x, cafeV.spawnOutside.y, { type: 'enterVenue', id: 'cafe-do-poeta' });
  for (let i = 0; i < 40 && st.mode === 'overworld'; i += 1) {
    eng.tick(0.05, { x: 0, y: 0 });
  }
  assert.equal(st.mode, 'interior');
  assert.equal(st.currentVenueId, 'cafe-do-poeta');
  assert.equal(eng.exitVenue().ok, true);
  eng.setRemotePlayers([]);

  // 2) Randomized NPC & jogger spawn locations across sessions while strictly staying on sidewalks
  const runsNpcCoords = new Set();
  const runsJogCoords = new Set();
  for (let r = 0; r < 6; r += 1) {
    const e = new MemoriesGameEngine();
    e.setMonth(7, { silent: true });
    const s = e.getState();
    runsNpcCoords.add(s.npcs.map((n) => `${n.x},${n.y}`).join('|'));
    runsJogCoords.add(s.joggers.map((j) => `${j.x},${j.y}`).join('|'));
    for (const person of [...s.npcs, ...s.joggers]) {
      assert.equal(isPointOnSidewalk(person.x, person.y), true, `Randomized ${person.id} must spawn on sidewalk`);
      assert.equal(isPointInVehicleLane(person.x, person.y), false, `Randomized ${person.id} must stay off vehicle lanes`);
    }
  }
  assert.ok(runsNpcCoords.size >= 4, 'Expected NPC spawn coordinates to vary randomly across sessions');
  assert.ok(runsJogCoords.size >= 4, 'Expected jogger spawn coordinates to vary randomly across sessions');

  // 3) Bespoke experiential interiors: Aquarium (Oceanario), Shopping Mall (Vasco da Gama), University (IST) & more!
  const oceanario = findEnterableVenueById('site-oceanario-de-lisboa');
  const mall = findEnterableVenueById('site-cc-vasco-da-gama');
  const ist = findEnterableVenueById('site-ist-alameda');
  assert.equal(oceanario.interiorTheme.layout, 'aquarium');
  assert.equal(mall.interiorTheme.layout, 'mall');
  assert.equal(ist.interiorTheme.layout, 'university');

  const noop = () => { };
  const mockCanvas = {
    width: 960,
    height: 540,
    getContext: () =>
      new Proxy(
        {
          measureText: () => ({ width: 48 }),
          createLinearGradient: () => ({ addColorStop: noop }),
          createRadialGradient: () => ({ addColorStop: noop }),
          createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
        },
        { get: (t, k) => (k in t ? t[k] : noop), set: () => true }
      )
  };
  const fullRenderer = new LisboaCanvasRenderer(mockCanvas);
  for (const vid of [
    'site-oceanario-de-lisboa',
    'site-cc-vasco-da-gama',
    'site-ist-alameda',
    'site-teatro-tivoli-avenida',
    'site-meo-arena-parque-nacoes',
    'site-timeout-mercado-ribeira',
    'site-biblioteca-nacional-torre-tombo',
    'estufa-fria-boutique',
    'site-pavilhao-conhecimento',
    'oriente-calatrava-telecabine',
    'site-palacio-fronteira'
  ]) {
    const v = findEnterableVenueById(vid);
    assert.ok(v, `Expected venue ${vid}`);
    st.player.x = v.spawnOutside.x;
    st.player.y = v.spawnOutside.y;
    assert.equal(eng.enterVenue(vid).ok, true);
    st.viewMode = 'street3d';
    assert.doesNotThrow(() => fullRenderer.render(st, eng.getNearbyInteraction(), 0.05));
    st.viewMode = 'overhead';
    assert.doesNotThrow(() => fullRenderer.render(st, eng.getNearbyInteraction(), 0.05));
    assert.equal(eng.exitVenue().ok, true);
  }
});

test('OpenStreetMap 3-option travel modes: Walk there, Go there by public transport, and Jump / teleport', () => {
  // 1) Arbitrary GPS coordinate inverse-mapping onto valid off-lane sidewalks
  for (const [lat, lon] of [[38.7635, -9.0941], [38.7368, -9.1387], [38.6916, -9.2159]]) {
    const pt = geoToLisboaWorld(lat, lon);
    assert.equal(isOverworldPositionValid(pt.x, pt.y), true);
    assert.equal(isPointInVehicleLane(pt.x, pt.y), false);
  }

  // 2) Option 3: Jump / teleport to the location (from inside a venue directly onto Oceanario sidewalk facing entrance)
  const eng = new MemoriesGameEngine();
  const st = eng.getState();
  const cafeTp = VENUES.find((v) => v.id === 'cafe-do-poeta');
  st.player.x = cafeTp.spawnOutside.x;
  st.player.y = cafeTp.spawnOutside.y;
  assert.equal(eng.enterVenue('cafe-do-poeta').ok, true);
  assert.equal(st.mode, 'interior');

  const oceanario = findEnterableVenueById('site-oceanario-de-lisboa');
  const tpRes = eng.teleportToLocation(oceanario.spawnOutside.x, oceanario.spawnOutside.y, {
    lookAtX: oceanario.doorX,
    lookAtY: oceanario.doorY,
    label: oceanario.name
  });
  assert.equal(tpRes.ok, true);
  assert.equal(st.mode, 'overworld');
  assert.equal(isOverworldPositionValid(st.player.x, st.player.y), true);
  assert.equal(isPointInVehicleLane(st.player.x, st.player.y), false);
  assert.ok(Math.hypot(st.player.x - oceanario.spawnOutside.x, st.player.y - oceanario.spawnOutside.y) <= 16);

  // 3) Option 2: Go there by public transport (Multi-line Metro journey from Chiado -> Oriente -> Oceanario!)
  const engMetro = new MemoriesGameEngine();
  const sm = engMetro.getState();
  const metroJourney = engMetro.travelByPublicTransport(oceanario.spawnOutside.x, oceanario.spawnOutside.y, {
    finalAction: { type: 'enterVenue', id: oceanario.id },
    buildPathFn: buildOverworldPath,
    label: oceanario.name
  });
  assert.equal(metroJourney.ok, true);
  assert.equal(metroJourney.transitMode, 'metro');

  for (let i = 0; i < 1400 && sm.currentVenueId !== oceanario.id; i += 1) {
    engMetro.tick(0.1, { x: 0, y: 0 });
  }
  assert.equal(sm.mode, 'interior', 'Player should arrive inside Oceanario after Metro + last-mile walk');
  assert.equal(sm.currentVenueId, oceanario.id);
  assert.ok(sm.stats.metroRides >= 1, 'Expected at least 1 Metro ride during public transport journey');

  // 4) Option 2: Go there by public transport via Carris Tram 15E along Tagus Waterfront (Cais do Sodre -> Torre de Belem)
  const engTram = new MemoriesGameEngine();
  const stram = engTram.getState();
  const caisMetro = ALL_METRO_STATIONS.find((s) => s.id === 'metro-cais-sodre');
  stram.player.x = caisMetro.spawnOutside.x;
  stram.player.y = caisMetro.spawnOutside.y;
  const belem = findEnterableVenueById('belem-torre-15e');
  const surfJourney = engTram.travelByPublicTransport(belem.spawnOutside.x, belem.spawnOutside.y, {
    finalAction: { type: 'enterVenue', id: belem.id },
    buildPathFn: buildOverworldPath,
    label: belem.name
  });
  assert.equal(surfJourney.ok, true);
  assert.equal(surfJourney.transitMode, 'surface');
  for (let i = 0; i < 6500 && stram.currentVenueId !== belem.id; i += 1) {
    engTram.tick(0.1, { x: 0, y: 0 });
  }
  assert.equal(stram.mode, 'interior', 'Player should arrive inside Torre de Belem after Tram 15E + last-mile walk');
  assert.equal(stram.currentVenueId, belem.id);
  assert.ok(stram.stats.tramRides + stram.stats.busRides >= 1, 'Expected Tram 15E or Bus 728 ride during Belem public transport journey');
});

test('spoken Portuguese greetings without typed speech bubbles and randomized walker/jogger outfits & locations', async () => {
  // 1) Spoken European Portuguese synthesis (pt-PT), accent normalization, voice variation & mute cancellation
  const spokenUtterances = [];
  let cancelledCount = 0;
  const mockSpeechSynth = {
    speaking: false,
    getVoices: () => [
      { name: 'Joana', lang: 'pt-PT' },
      { name: 'Cristiano', lang: 'pt-PT' }
    ],
    speak: (u) => {
      spokenUtterances.push(u);
    },
    cancel: () => {
      cancelledCount += 1;
    }
  };
  const sound = new LisboaSoundEngine({ speechSynth: mockSpeechSynth });
  assert.equal(sound.speakPortuguese('A nossa!', { priority: true, voiceSeed: 3 }), true);
  assert.equal(sound.speakPortuguese('Boa noite!', { priority: true, voiceSeed: 14 }), true);
  assert.equal(sound.speakPortuguese('Saude!', { priority: true, voiceSeed: 27 }), true);
  assert.equal(spokenUtterances.length, 3);
  assert.equal(spokenUtterances[0].lang, 'pt-PT');
  assert.equal(spokenUtterances[0].text, 'À nossa!');
  assert.equal(spokenUtterances[1].text, 'Boa noite!');
  assert.equal(spokenUtterances[2].text, 'Saúde!');
  assert.notEqual(spokenUtterances[0].pitch, spokenUtterances[1].pitch, 'Different speakers should have varied vocal pitch');

  sound.setMuted(true);
  assert.ok(cancelledCount >= 3, 'Muting audio should cancel active speech synthesis');
  assert.equal(sound.speakPortuguese('Bom dia!', { priority: true }), false, 'Muted sound engine must not speak');

  // 2) Zero floating typed speech bubbles rendered on canvas for player greetings or Bairro Alto evening revelers
  const engine = new MemoriesGameEngine();
  engine.setMonth(7, { silent: true });
  const state = engine.getState();
  state.minutesOfDay = 21 * 60; // Evening party time in Bairro Alto
  state.bairroAltoPartyActive = true;
  engine.setPlayerPosition(185, 224); // Right next to Bairro Alto revelers
  engine.triggerEmote('Boa noite!', 3.0);
  engine.setRemotePlayers([
    {
      id: 'peer-greet',
      slot: 2,
      name: 'Traveler 2',
      outfitId: 'alfama-dress',
      x: 205,
      y: 224,
      facing: 'left',
      walkPhase: 0,
      isMoving: false,
      mode: 'overworld',
      emoteText: 'A nossa!'
    }
  ]);

  const drawnTexts = [];
  const noop = () => {};
  const recordingCanvas = {
    width: 960,
    height: 540,
    getContext: () =>
      new Proxy(
        {
          fillText: (txt) => {
            drawnTexts.push(String(txt));
          },
          measureText: (txt) => ({ width: String(txt).length * 6 }),
          createLinearGradient: () => ({ addColorStop: noop }),
          createRadialGradient: () => ({ addColorStop: noop })
        },
        {
          get(target, prop) {
            if (prop in target) return target[prop];
            return noop;
          },
          set(target, prop, val) {
            target[prop] = val;
            return true;
          }
        }
      )
  };
  const renderer = new LisboaCanvasRenderer(recordingCanvas);
  state.viewMode = 'street3d';
  renderer.render(state, engine.getNearbyInteraction(), 0.016);
  state.viewMode = 'overhead';
  renderer.render(state, engine.getNearbyInteraction(), 0.016);

  const forbiddenSpokenPhrases = ['Boa noite!', 'A nossa!', 'Saude!', 'Viva o Bairro Alto!', 'Mais uma imperial!', 'Que festa!'];
  for (const phrase of forbiddenSpokenPhrases) {
    assert.equal(
      drawnTexts.includes(phrase),
      false,
      `Spoken phrase "${phrase}" must be spoken out loud, never typed as a canvas speech bubble`
    );
  }

  // 3) Randomized walker & jogger locations, corridors, speeds, and clothes across sessions, month switches & overnight rests
  const walkerColors = new Set(state.npcs.map((n) => n.primaryColor));
  const walkerStyles = new Set(state.npcs.map((n) => n.styleType));
  const walkerCorridors = new Set(state.npcs.map((n) => `${n.patrolAxis}:${n.y}:${n.min}:${n.max}`));
  assert.ok(walkerColors.size >= 5, `Expected diverse randomized walker clothes colors, got ${walkerColors.size}`);
  assert.ok(walkerStyles.size >= 3, `Expected diverse randomized walker garment silhouettes, got ${walkerStyles.size}`);
  assert.equal(walkerCorridors.size, state.npcs.length, 'Every walker in a session should spawn on a distinct sidewalk corridor');

  const jogShirtsAcrossRuns = new Set();
  const jogCorridorsAcrossRuns = new Set();
  for (let i = 0; i < 6; i += 1) {
    engine.setMonth(7, { silent: true });
    for (const j of engine.getState().joggers) {
      jogShirtsAcrossRuns.add(`${j.shirt}|${j.shorts}|${j.shoesColor}|${j.hatType}`);
      jogCorridorsAcrossRuns.add(`${j.y}:${j.min}:${j.max}`);
      assert.equal(isPointOnSidewalk(j.x, j.y), true, `Randomized jogger ${j.id} must be on a walkable sidewalk`);
    }
  }
  assert.ok(jogShirtsAcrossRuns.size >= 5, 'Joggers should wear varied randomized athletic outfits across runs');
  assert.ok(jogCorridorsAcrossRuns.size >= 4, 'Joggers should appear in varied corridors across Lisbon');

  const beforeRestSnapshot = engine.getState().npcs.map((n) => `${n.x},${n.y},${n.primaryColor}`).join(';');
  engine.restOvernight();
  const afterRestSnapshot = engine.getState().npcs.map((n) => `${n.x},${n.y},${n.primaryColor}`).join(';');
  assert.notEqual(afterRestSnapshot, beforeRestSnapshot, 'Resting overnight should refresh pedestrian locations and wardrobes');

  // 4) Speaking with bartenders & shopkeepers plays multi-turn European Portuguese audio with ZERO text bubbles
  sound.setMuted(false);
  spokenUtterances.length = 0;

  const enterBar = engine.enterVenue('bar-bairro-alto');
  assert.equal(enterBar.ok, true);
  assert.ok(state.spokenDialogue?.turns.length >= 1, 'Entering the bar should queue a Portuguese welcome from the bartender');
  const talkBar = engine.talkToProprietor();
  assert.equal(talkBar.ok, true);
  assert.equal(state.spokenDialogue?.speaker, 'Diogo');
  assert.equal(state.spokenDialogue?.turns.length, 3, 'Talking to the bartender should queue player -> bartender -> Obrigado Portuguese turns');

  assert.equal(sound.speakConversation(state.spokenDialogue.turns), true);
  assert.equal(spokenUtterances.length, 1, 'First turn (player) speaks immediately without overlapping the bartender');
  assert.equal(spokenUtterances[0].lang, 'pt-PT');
  assert.ok(spokenUtterances[0].text.includes('imperiais'), 'Player speaks the bar Portuguese phrase out loud');
  // Simulate end of player utterance -> bartender replies automatically in Portuguese!
  spokenUtterances[0].onend?.();
  await new Promise((r) => setTimeout(r, 290));
  assert.equal(spokenUtterances.length, 2, 'Bartender replies out loud in Portuguese once player finishes speaking');
  assert.equal(spokenUtterances[1].lang, 'pt-PT');
  assert.ok(spokenUtterances[1].text.includes('imperiais'), 'Bartender reply is in European Portuguese');
  assert.notEqual(spokenUtterances[0].pitch, spokenUtterances[1].pitch, 'Bartender has a distinct voice pitch from the player');
  spokenUtterances[1].onend?.();
  await new Promise((r) => setTimeout(r, 270));
  assert.equal(spokenUtterances.length, 3);
  assert.equal(spokenUtterances[2].text, 'Obrigado!');

  // 5) Ordering "Galao Quente em Copo Alto" triggers 3-turn Portuguese audio:
  //    1. "Um galão quente em copo alto, por favor." -> 2. Barista serves in Portuguese -> 3. "Obrigado!"
  engine.exitVenue();
  assert.equal(engine.enterVenue('cafe-do-poeta').ok, true);
  spokenUtterances.length = 0;
  const orderGalao = engine.purchaseVenueItem('item-galao-bolo');
  assert.equal(orderGalao.ok, true);
  // Regression guard: ticking engine while seatedDining is active must never throw or freeze the frame loop!
  for (let t = 0; t < 5; t += 1) {
    engine.tick(0.05, { x: 0, y: 0 });
  }
  assert.equal(Boolean(state.seatedDining), true, 'Player should remain seated calmly while enjoying Galao');
  assert.equal(state.spokenDialogue?.turns.length, 3, 'Ordering an item should queue a 3-turn Portuguese dialogue (order -> serve -> Obrigado)');

  assert.equal(sound.speakConversation(state.spokenDialogue.turns), true);
  assert.equal(spokenUtterances.length, 1);
  assert.equal(spokenUtterances[0].text, 'Um galão quente em copo alto, por favor.');
  spokenUtterances[0].onend?.();
  await new Promise((r) => setTimeout(r, 290));
  assert.equal(spokenUtterances.length, 2, 'Barista serves the Galao in Portuguese after player orders');
  assert.ok(spokenUtterances[1].text.includes('Aqui tem'), 'Barista serves the item warmly in Portuguese');
  spokenUtterances[1].onend?.();
  await new Promise((r) => setTimeout(r, 270));
  assert.equal(spokenUtterances.length, 3, 'Player replies in audio after receiving the item');
  assert.equal(spokenUtterances[2].text, 'Obrigado!');

  // 5b) Atelier de Cortica & Luvas (Chiado): approaching Helena's counter auto-triggers spoken Portuguese
  //     ("Isto é feito à mão em Portugal?" -> Helena answers about Portuguese cork -> "Obrigado!") with ZERO "Speak with Helena" bubbles!
  engine.exitVenue();
  assert.equal(engine.enterVenue('atelier-cortica').ok, true);
  state.player.x = INTERIOR_STATIONS.counter.x;
  state.player.y = INTERIOR_STATIONS.counter.y + 8;
  engine.tick(0.05, { x: 0, y: 0 });
  assert.equal(state.spokenDialogue?.speaker, 'Helena');
  assert.equal(state.spokenDialogue?.turns.length, 3);
  spokenUtterances.length = 0;
  assert.equal(sound.speakConversation(state.spokenDialogue.turns), true);
  assert.equal(spokenUtterances[0].text, 'Isto é feito à mão em Portugal?');
  spokenUtterances[0].onend?.();
  await new Promise((r) => setTimeout(r, 290));
  assert.ok(spokenUtterances[1].text.includes('cortiça portuguesa é trabalhada à mão em Portugal'));
  spokenUtterances[1].onend?.();
  await new Promise((r) => setTimeout(r, 270));
  assert.equal(spokenUtterances[2].text, 'Obrigado!');
  sound.dispose();

  // 6) Static GitHub Pages (https://kathiravelulab.github.io/memories/) + Firefox/Chrome zero-English guard:
  //    Even with NO server backend and ONLY English (en-US) / Brazilian (pt-BR) OS voices installed,
  //    bundled same-origin ./assets/audio/pt/*.mp3 files play authentic European Portuguese (pt-PT)!
  let englishSynthCalled = 0;
  const streamedUrls = [];
  const mockAudioEl = {
    paused: true,
    volume: 1,
    playbackRate: 1,
    src: '',
    onended: null,
    onerror: null,
    pause() {
      this.paused = true;
    },
    play() {
      this.paused = false;
      streamedUrls.push(this.src);
      return Promise.resolve();
    }
  };
  const origWin = globalThis.window;
  try {
    globalThis.window = {
      location: { protocol: 'https:', hostname: 'kathiravelulab.github.io' },
      speechSynthesis: {
        speaking: false,
        paused: false,
        getVoices: () => [
          { name: 'Microsoft David - English (United States)', lang: 'en-US', localService: true },
          { name: 'Google portugues do Brasil', lang: 'pt-BR', localService: false }
        ],
        speak: () => {
          englishSynthCalled += 1;
        },
        cancel: () => {}
      }
    };
    const ghPagesSound = new LisboaSoundEngine({ speechAudioFactory: () => mockAudioEl });
    ghPagesSound.unlock();
    assert.equal(ghPagesSound.speakConversation(state.spokenDialogue.turns), true);
    assert.equal(englishSynthCalled, 0, 'English/pt-BR OS voices must NEVER be used on GitHub Pages or Firefox');
    assert.equal(streamedUrls.length, 1);
    assert.equal(streamedUrls[0], PT_AUDIO_MANIFEST['Isto é feito à mão em Portugal?']);
    assert.equal(
      fs.existsSync(path.join(ROOT_DIR, streamedUrls[0])),
      true,
      `Bundled static pt-PT MP3 must exist on disk: ${streamedUrls[0]}`
    );
    mockAudioEl.onended?.();
    await new Promise((r) => setTimeout(r, 270));
    assert.equal(streamedUrls.length, 2, 'Turn 2 (Helena reply) plays bundled static pt-PT MP3');
    assert.ok(streamedUrls[1].startsWith('./assets/audio/pt/pt-'));
    assert.equal(fs.existsSync(path.join(ROOT_DIR, streamedUrls[1])), true);
    mockAudioEl.onended?.();
    await new Promise((r) => setTimeout(r, 270));
    assert.equal(streamedUrls.length, 3, 'Turn 3 (Obrigado!) plays bundled static pt-PT MP3');
    assert.equal(streamedUrls[2], PT_AUDIO_MANIFEST['Obrigado!']);
    assert.equal(fs.existsSync(path.join(ROOT_DIR, streamedUrls[2])), true);
    ghPagesSound.dispose();
  } finally {
    if (origWin === undefined) delete globalThis.window;
    else globalThis.window = origWin;
  }

  // Render Atelier de Cortica while standing right at Helena's counter in BOTH 3D and 2D -> zero "Speak with Helena" or question text bubbles!
  drawnTexts.length = 0;
  state.viewMode = 'street3d';
  renderer.render(state, engine.getNearbyInteraction(), 0.016);
  state.viewMode = 'overhead';
  renderer.render(state, engine.getNearbyInteraction(), 0.016);

  engine.inspectVenueDisplay();
  state.viewMode = 'street3d';
  renderer.render(state, engine.getNearbyInteraction(), 0.016);
  state.viewMode = 'overhead';
  renderer.render(state, engine.getNearbyInteraction(), 0.016);

  for (const txt of drawnTexts) {
    assert.equal(
      txt.includes('Speak with Helena') ||
        txt.includes('Speak with ') ||
        txt.includes('feito a mao') ||
        txt.includes('feito à mão') ||
        txt.includes('COUNTER [E]') ||
        txt.includes('DISPLAY [E]') ||
        txt.includes('CONVERSATION WITH') ||
        txt.includes('SEATED WITH') ||
        txt.includes('GLASS:') ||
        txt.includes('PLATE:') ||
        txt.includes('SATCHEL +1') ||
        txt.includes('KEEPSAKE WRAPPED') ||
        txt.includes('INSPECTING:') ||
        txt.includes('DISPLAY SHOWCASE') ||
        txt.includes(enterBar.venue.greeting) ||
        txt.includes(enterBar.venue.phrase.pt),
      false,
      `Indoor interactions & orders must be spoken Portuguese audio, never rendered as canvas text bubbles ("${txt}")`
    );
  }
});

test('outer Lisbon & suburban Metro station spacing, station-side landmarks, Parque Eduardo VII, and Sete Rios Jardim Zoologico', () => {
  // 1) Generous pairwise separation across suburban Metro stations (>= 500px), allowing tighter authentic spacing inside the dense central Avenidas Novas / Almirante Reis core (>= 230px)
  const isDenseCentral = (s) => s.x >= 200 && s.x <= 3100 && s.y >= -2000 && s.y <= 200;
  for (let i = 0; i < CITY_METRO_STATIONS.length; i += 1) {
    for (let j = i + 1; j < CITY_METRO_STATIONS.length; j += 1) {
      const a = CITY_METRO_STATIONS[i];
      const b = CITY_METRO_STATIONS[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const minGap = isDenseCentral(a) && isDenseCentral(b) ? 230 : 500;
      assert.ok(
        dist >= minGap,
        `Outer Metro stations ${a.id} and ${b.id} are too close (${Math.round(dist)}px < ${minGap}px)`
      );
    }
  }
  for (let i = 0; i < ALL_METRO_STATIONS.length; i += 1) {
    for (let j = i + 1; j < ALL_METRO_STATIONS.length; j += 1) {
      const a = ALL_METRO_STATIONS[i];
      const b = ALL_METRO_STATIONS[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const minGap = isDenseCentral(a) && isDenseCentral(b) ? 230 : 460;
      assert.ok(
        dist >= minGap,
        `Metro stations ${a.id} and ${b.id} are too close (${Math.round(dist)}px < ${minGap}px)`
      );
    }
  }

  // Geographic sequence checks: Sete Rios / Jardim Zoologico well west of Praca de Espanha; Marques -> Picoas -> Saldanha
  const stZoo = ALL_METRO_STATIONS.find((s) => s.canonicalStopName === 'Jardim Zoologico');
  const stEspanha = ALL_METRO_STATIONS.find((s) => s.canonicalStopName === 'Praca de Espanha');
  const stMarques = ALL_METRO_STATIONS.find((s) => s.canonicalStopName === 'Marques de Pombal');
  const stPicoas = ALL_METRO_STATIONS.find((s) => s.canonicalStopName === 'Picoas');
  const stSaldanha = ALL_METRO_STATIONS.find((s) => s.canonicalStopName === 'Saldanha');
  assert.ok(stEspanha.x - stZoo.x >= 1400, 'Jardim Zoologico must sit well west of Praca de Espanha in Sete Rios');
  assert.ok(stMarques.x < stPicoas.x && stPicoas.x < stSaldanha.x, 'Picoas must sit geographically between Marques de Pombal and Saldanha');

  // 2) Every single Metro station (all 50) has at least one enterable real-world landmark or venue right beside it
  for (const st of ALL_METRO_STATIONS) {
    let nearestDist = Infinity;
    for (const v of ALL_ENTERABLE_VENUES) {
      const d = Math.hypot(v.doorX - st.doorX, v.doorY - st.doorY);
      if (d < nearestDist) nearestDist = d;
    }
    assert.ok(
      nearestDist <= 420,
      `Metro station ${st.id} (${st.canonicalStopName}) is missing a nearby enterable landmark (nearest=${Math.round(nearestDist)}px)`
    );
  }

  // 3) Parque Eduardo VII, Sete Rios Zoo, and outer Lisbon parks & structures sit off vehicle lanes
  const parkIds = new Set(OUTER_LISBOA_PARK_ZONES.map((p) => p.id));
  for (const expectedPark of [
    'park-eduardo-vii',
    'park-jardim-zoologico',
    'park-gulbenkian',
    'park-campo-grande',
    'park-quinta-conchas',
    'park-bela-vista',
    'park-alameda-lawn',
    'park-belem-imperio'
  ]) {
    assert.ok(parkIds.has(expectedPark), `Missing outer Lisbon park zone ${expectedPark}`);
  }
  const structTypes = new Set(OUTER_LISBOA_PARK_STRUCTURES.map((s) => s.type));
  for (const expectedStruct of [
    'pombal-column',
    'boxwood-parterre',
    'park-summit-pillar',
    'estufa-conservatory',
    'zoo-teleferico',
    'zoo-giraffe',
    'zoo-elephant',
    'zoo-flamingos',
    'zoo-dolphin-pool',
    'park-fountain-jet'
  ]) {
    assert.ok(structTypes.has(expectedStruct), `Missing outer Lisbon park structure type ${expectedStruct}`);
  }
  for (const st of OUTER_LISBOA_PARK_STRUCTURES) {
    const cx = st.w ? st.x + st.w * 0.5 : st.x;
    const cy = st.h ? st.y + st.h * 0.5 : st.y;
    assert.equal(isPointInVehicleLane(cx, cy), false, `Outer park structure ${st.id} must not sit in a vehicle lane`);
  }

  // 4) Sete Rios Jardim Zoologico bespoke 'zoo' interior, bundled pt-PT audio, and 3D + 2D rendering at Marques & Zoo
  const zooPortico = findEnterableVenueById('site-jardim-zoologico-portico');
  const dolphinBay = findEnterableVenueById('site-baia-golfinhos-zoo');
  assert.equal(zooPortico.skylineStyle, 'lisbon-zoo-gate');
  assert.equal(zooPortico.interiorTheme.layout, 'zoo');
  assert.equal(dolphinBay.interiorTheme.layout, 'zoo');

  const drawnTexts = [];
  const noop = () => { };
  const mockCtx = new Proxy(
    {
      fillText: (txt) => { drawnTexts.push(String(txt)); },
      strokeText: (txt) => { drawnTexts.push(String(txt)); },
      measureText: (txt) => ({ width: String(txt).length * 7 }),
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
    },
    { get: (t, k) => (k in t ? t[k] : noop), set: () => true }
  );
  const mockCanvas = {
    width: 960,
    height: 540,
    getContext: () => mockCtx
  };
  const renderer = new LisboaCanvasRenderer(mockCanvas);
  const eng = new MemoriesGameEngine();
  const state = eng.getState();

  // Render Marques de Pombal / Parque Eduardo VII and Sete Rios / Jardim Zoologico in both 3D and 2D
  for (const [px, py, yaw] of [
    [950, -1096, -Math.PI * 0.5],
    [-2800, -1096, -Math.PI * 0.5]
  ]) {
    state.player.x = px;
    state.player.y = py;
    state.cameraYaw = yaw;
    state.viewMode = 'street3d';
    assert.doesNotThrow(() => renderer.render(state, eng.getNearbyInteraction(), 0.016));
    state.viewMode = 'overhead';
    assert.doesNotThrow(() => renderer.render(state, eng.getNearbyInteraction(), 0.016));
  }

  // Enter Jardim Zoologico de Lisboa, order first item, verify bundled pt-PT audio & zero text bubbles
  assert.equal(eng.enterVenue('site-jardim-zoologico-portico').ok, true);
  assert.equal(state.mode, 'interior');
  const se = new LisboaSoundEngine();
  const orderRes = eng.purchaseVenueItem(zooPortico.items[0].id);
  assert.equal(orderRes.ok, true);
  assert.equal(state.spokenDialogue?.turns.length, 3);
  for (const turn of state.spokenDialogue.turns) {
    const norm = se.normalizePortugueseSpeech(turn.text);
    const manifestUrl = PT_AUDIO_MANIFEST[norm];
    assert.ok(manifestUrl, `Missing bundled pt-PT clip in PT_AUDIO_MANIFEST for "${norm}"`);
    assert.equal(fs.existsSync(path.join(ROOT_DIR, manifestUrl)), true);
  }
  drawnTexts.length = 0;
  state.viewMode = 'street3d';
  assert.doesNotThrow(() => renderer.render(state, eng.getNearbyInteraction(), 0.016));
  state.viewMode = 'overhead';
  assert.doesNotThrow(() => renderer.render(state, eng.getNearbyInteraction(), 0.016));
  for (const txt of drawnTexts) {
    assert.equal(
      txt.includes('Speak with ') || txt.includes('COUNTER [E]') || txt.includes('KEEPSAKE WRAPPED'),
      false,
      `Unexpected text bubble inside Sete Rios Zoo: "${txt}"`
    );
  }
});

test('seasonal May and June Jacaranda blossom drift along Avenida da Liberdade and Parque Eduardo VII (3D and 2D)', () => {
  // 1) Drift season is May and June only
  for (let m = 1; m <= 12; m += 1) {
    assert.equal(isJacarandaDriftSeason(m), m === 5 || m === 6, `Unexpected drift season flag for month ${m}`);
  }

  // 2) Corridor zones cover Avenida da Liberdade and Parque Eduardo VII
  assert.deepEqual(
    JACARANDA_CORRIDOR_ZONES.map((z) => z.id),
    ['jacaranda-avenida-liberdade', 'jacaranda-parque-eduardo-vii']
  );
  const pAvenida = latLonToWorld(38.7204, -9.1460);
  const pParque = latLonToWorld(38.7284, -9.1536);
  const pAlfamaJ = latLonToWorld(38.7112, -9.1286);
  const pBelemJ = latLonToWorld(38.6936, -9.2057);
  assert.equal(getJacarandaCorridorIntensity(pAvenida.x, pAvenida.y, 5), 1, 'Avenida da Liberdade peaks in May');
  assert.equal(getJacarandaCorridorIntensity(pParque.x, pParque.y, 5), 1, 'Parque Eduardo VII peaks in May');
  assert.equal(getJacarandaCorridorIntensity(pAvenida.x, pAvenida.y, 6), 0.85, 'June keeps a late-bloom drift');
  for (const m of [4, 7, 12]) {
    assert.equal(getJacarandaCorridorIntensity(pAvenida.x, pAvenida.y, m), 0, `No drift on Avenida in month ${m}`);
  }
  assert.equal(getJacarandaCorridorIntensity(pAlfamaJ.x, pAlfamaJ.y, 5), 0, 'Alfama sits outside the Avenida drift corridor');
  assert.equal(getJacarandaCorridorIntensity(pBelemJ.x, pBelemJ.y, 5), 0, 'Belem sits outside the Avenida drift corridor');
  const z0 = JACARANDA_CORRIDOR_ZONES[0];
  const edgeIntensity = getJacarandaCorridorIntensity(z0.x + z0.w + 60, z0.y + z0.h * 0.5, 5);
  assert.ok(edgeIntensity > 0 && edgeIntensity < 1, `Drift fades smoothly past the corridor edge (${edgeIntensity})`);

  // 3) Double-row Jacaranda trees line both corridors and stay off vehicle lanes
  const avenidaTrees = AV_LIBERDADE_PARQUE_JACARANDAS.filter((t) => t.corridor === 'avenida-liberdade');
  const parqueTrees = AV_LIBERDADE_PARQUE_JACARANDAS.filter((t) => t.corridor === 'parque-eduardo-vii');
  assert.ok(avenidaTrees.length >= 12, `Expected >= 12 Avenida Jacarandas, got ${avenidaTrees.length}`);
  assert.ok(parqueTrees.length >= 12, `Expected >= 12 Parque Eduardo VII Jacarandas, got ${parqueTrees.length}`);
  for (const t of AV_LIBERDADE_PARQUE_JACARANDAS) {
    assert.equal(t.jacaranda, true);
    assert.equal(isPointInVehicleLane(t.x, t.y), false, `Jacaranda at (${t.x}, ${t.y}) must not stand in a vehicle lane`);
  }

  // 4) Deterministic particle sampler: denser in May, lighter in June, none outside the season
  const treeCount = AV_LIBERDADE_PARQUE_JACARANDAS.length;
  assert.equal(sampleJacarandaBlossomParticles(1.5, 5).length, treeCount * 3);
  assert.equal(sampleJacarandaBlossomParticles(1.5, 6).length, treeCount * 2);
  assert.equal(sampleJacarandaBlossomParticles(1.5, 4).length, 0);
  assert.equal(sampleJacarandaBlossomParticles(1.5, 7).length, 0);
  assert.deepEqual(sampleJacarandaBlossomParticles(2.25, 5), sampleJacarandaBlossomParticles(2.25, 5));
  const palette = new Set(JACARANDA_PETAL_PALETTE);
  for (const p of sampleJacarandaBlossomParticles(3.7, 5)) {
    assert.ok(palette.has(p.color), `Unexpected petal color ${p.color}`);
    assert.ok(p.alpha >= 0 && p.alpha <= 1, `Petal alpha out of range (${p.alpha})`);
    assert.ok(p.z >= 1.5 && p.z <= 52, `Petal height out of range (${p.z})`);
    const nearest = Math.min(...AV_LIBERDADE_PARQUE_JACARANDAS.map((t) => Math.hypot(t.x - p.x, t.y - p.y)));
    assert.ok(nearest <= 110, `Petal drifted too far from its Jacaranda canopy (${Math.round(nearest)}px)`);
  }

  // 5) Render 3D Street View and 2D Overworld: count petal-colored ellipses per scene
  const noop = () => { };
  const renderPetalCount = (viewMode, month, px, py) => {
    const t = {
      fillStyle: '#000000',
      petalEllipses: 0,
      measureText: (s) => ({ width: String(s).length * 7 }),
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      ellipse: () => {
        if (palette.has(t.fillStyle)) t.petalEllipses += 1;
      }
    };
    const ctx = new Proxy(t, {
      get: (o, k) => (k in o ? o[k] : noop),
      set: (o, k, v) => {
        o[k] = v;
        return true;
      }
    });
    const renderer = new LisboaCanvasRenderer({ width: 960, height: 540, getContext: () => ctx });
    const eng = new MemoriesGameEngine();
    eng.setMonth(month, { silent: true });
    const st = eng.getState();
    st.minutesOfDay = 10 * 60;
    st.player.x = px;
    st.player.y = py;
    st.cameraYaw = -Math.PI * 0.5;
    st.viewMode = viewMode;
    assert.doesNotThrow(() => renderer.render(st, null, 1.3));
    return t.petalEllipses;
  };

  for (const viewMode of ['street3d', 'overhead']) {
    const mayAvenida = renderPetalCount(viewMode, 5, pAvenida.x, pAvenida.y);
    const juneParque = renderPetalCount(viewMode, 6, pParque.x, pParque.y);
    const julyAvenida = renderPetalCount(viewMode, 7, pAvenida.x, pAvenida.y);
    const mayBelem = renderPetalCount(viewMode, 5, pBelemJ.x, pBelemJ.y);
    assert.ok(
      mayAvenida >= mayBelem + 30,
      `${viewMode}: Avenida da Liberdade in May (${mayAvenida}) should drift far more blossoms than Belem (${mayBelem})`
    );
    assert.ok(
      juneParque >= mayBelem + 20,
      `${viewMode}: Parque Eduardo VII in June (${juneParque}) should drift more blossoms than Belem in May (${mayBelem})`
    );
    assert.ok(julyAvenida <= 4, `${viewMode}: Avenida da Liberdade in July should have no blossom drift (${julyAvenida})`);
  }
});

test('Lisboa 3D realism overhaul: fog blending, directional sun shadows, outdoor scenes, and warm interiors render cleanly', () => {
  // 1) Pure atmospheric helpers
  const nearDay = blendHexWithFog('#ffffff', 120, false, false);
  const farDay = blendHexWithFog('#ffffff', 980, false, false);
  const farNight = blendHexWithFog('#f0ead8', 1100, true, false);
  assert.equal(nearDay, 'rgb(255,255,255)');
  assert.notEqual(farDay, nearDay, 'Distant facades should blend toward Atlantic horizon haze');
  assert.notEqual(farNight, farDay, 'Evening fog tint should differ from daytime haze');

  const daySun = getSunShadowVector(false, false);
  const goldenSun = getSunShadowVector(false, true);
  const eveningSun = getSunShadowVector(true, false);
  assert.ok(goldenSun.dx > daySun.dx, 'Golden-hour shadows should stretch longer than midday shadows');
  assert.ok(daySun.dx > eveningSun.dx, 'Evening shadows should contract to soft ambient grounding');

  // 2) Recording mock canvas supporting linear/radial gradients & composite mode
  const makeCtx = () => {
    const stats = { calls: 0, linearGrads: 0, radialGrads: 0, texts: [] };
    const noop = () => { stats.calls += 1; };
    const ctx = {
      fillStyle: '#000',
      strokeStyle: '#000',
      lineWidth: 1,
      font: '12px sans-serif',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      save: noop,
      restore: noop,
      translate: noop,
      scale: noop,
      rotate: noop,
      setLineDash: noop,
      beginPath: noop,
      closePath: noop,
      moveTo: noop,
      lineTo: noop,
      arc: noop,
      arcTo: noop,
      ellipse: noop,
      quadraticCurveTo: noop,
      bezierCurveTo: noop,
      rect: noop,
      fillRect: noop,
      strokeRect: noop,
      clearRect: noop,
      fill: noop,
      stroke: noop,
      clip: noop,
      fillText(txt) {
        stats.calls += 1;
        stats.texts.push(String(txt));
      },
      measureText(txt) {
        return { width: String(txt || '').length * 6.5 };
      },
      createLinearGradient() {
        stats.linearGrads += 1;
        return { addColorStop() {} };
      },
      createRadialGradient() {
        stats.radialGrads += 1;
        return { addColorStop() {} };
      }
    };
    return { ctx, stats };
  };

  // 3) Outdoor 3D renders across Chiado (daytime summer), Alameda (evening), Terreiro do Paco (evening), Jardim da Estrela (spring), IST Campus, Oceanario/Boardwalk, and LX Factory bohemian shop
  const lxVenue = VENUES.find((v) => v.archStyle === 'bohemian-shop');
  const outdoorCases = [
    { name: 'chiado-brasileira-day', x: 960, y: 540, yaw: -Math.PI * 0.45, minutes: 13 * 60, month: 7 },
    { name: 'alameda-fountain-night', x: 2870, y: -1080, yaw: -Math.PI * 0.5, minutes: 22 * 60, month: 5 },
    { name: 'campo-pequeno-dome-day', x: 1515, y: -1740, yaw: Math.PI * 0.5, minutes: 14 * 60, month: 5 },
    { name: 'terreiro-tagus-night', x: 1020, y: 950, yaw: Math.PI * 0.5, minutes: 22 * 60, month: 8 },
    { name: 'estrela-park-spring', x: -340, y: 400, yaw: 0, minutes: 11 * 60, month: 4 },
    { name: 'ist-alameda-campus-day', x: 2850, y: -1040, yaw: Math.PI * 0.5, minutes: 14 * 60, month: 5 },
    { name: 'oceanario-expo98-boardwalk', x: 3865, y: 690, yaw: -Math.PI * 0.35, minutes: 15 * 60, month: 6 },
    { name: 'santa-apolonia-panteao-twilight', x: 2415, y: 960, yaw: -Math.PI * 0.5, minutes: 21 * 60 + 15, month: 5 },
    { name: 'martim-moniz-mundial-night', x: 2488, y: 650, yaw: -Math.PI * 0.5, minutes: 22 * 60, month: 2 },
    { name: 'meo-arena-december', x: 3940, y: -150, yaw: -Math.PI * 0.5, minutes: 20 * 60, month: 12 },
    ...(lxVenue ? [{ name: 'lx-factory-bohemian-shop', x: lxVenue.doorX, y: lxVenue.doorY + 120, yaw: -Math.PI * 0.5, minutes: 14 * 60, month: 6 }] : [])
  ];
  for (const c of outdoorCases) {
    const { ctx, stats } = makeCtx();
    const renderer = new LisboaCanvasRenderer({ width: 920, height: 560, getContext: () => ctx });
    const eng = new MemoriesGameEngine();
    eng.setMonth(c.month, { silent: true });
    const st = eng.getState();
    st.viewMode = 'street3d';
    st.minutesOfDay = c.minutes;
    st.player.x = c.x;
    st.player.y = c.y;
    st.cameraYaw = c.yaw;
    assert.doesNotThrow(() => renderer.render(st, null, 2.4), `Outdoor render failed for ${c.name}`);
    assert.ok(stats.calls > 150, `Expected substantial draw calls for ${c.name}, got ${stats.calls}`);
    assert.ok(stats.linearGrads > 0, `Expected gradient shading for ${c.name}`);
  }

  // 4) Indoor 3D renders: Cafe A Brasileira (day & evening), tasca restaurant (seated meal), IST university, Oceanario (N/W/E habitats), Bar da Noite, Colombo, Campo Pequeno, and Zoo
  const brasileira = findEnterableVenueById('cafe-do-poeta') || VENUES.find((v) => v.archStyle === 'brasileira');
  const tasca = VENUES.find((v) => v.interiorTheme?.layout === 'restaurant');
  const uni = findEnterableVenueById('site-ist-alameda');
  const oceanario = findEnterableVenueById('site-oceanario-de-lisboa');
  const bar = VENUES.find((v) => v.interiorTheme?.layout === 'bar');
  const colombo = findEnterableVenueById('site-centro-colombo-benfica');
  const campoPequeno = findEnterableVenueById('campo-pequeno-dome');
  const zoo = findEnterableVenueById('site-jardim-zoologico-portico');
  assert.ok(brasileira && tasca && uni && oceanario && bar && colombo && campoPequeno && zoo, 'Expected all landmark venues in dataset');

  const indoorCases = [
    { venue: brasileira, minutes: 10 * 60, seated: null, yaw: -Math.PI * 0.5 },
    { venue: brasileira, minutes: 21 * 60 + 30, seated: null, yaw: -Math.PI * 0.5 },
    {
      venue: tasca,
      minutes: 20 * 60,
      seated: { venueId: tasca.id, itemId: 'sardinhas-assadas', itemName: 'Sardinhas Assadas', servingType: 'plate', timer: 3 },
      yaw: -Math.PI * 0.5
    },
    { venue: uni, minutes: 18 * 60, seated: null, yaw: -Math.PI * 0.5 },
    { venue: oceanario, minutes: 14 * 60, seated: null, yaw: -Math.PI * 0.5 },
    { venue: oceanario, minutes: 14 * 60, seated: null, yaw: Math.PI },
    { venue: oceanario, minutes: 14 * 60, seated: null, yaw: 0 },
    { venue: bar, minutes: 22 * 60, seated: null, yaw: -Math.PI * 0.5 },
    { venue: colombo, minutes: 16 * 60, seated: null, yaw: -Math.PI * 0.5 },
    { venue: campoPequeno, minutes: 15 * 60, seated: null, yaw: -Math.PI * 0.5 },
    { venue: zoo, minutes: 13 * 60, seated: null, yaw: -Math.PI * 0.5 }
  ];
  for (const ic of indoorCases) {
    const { ctx, stats } = makeCtx();
    const renderer = new LisboaCanvasRenderer({ width: 920, height: 560, getContext: () => ctx });
    const eng = new MemoriesGameEngine();
    const st = eng.getState();
    st.viewMode = 'street3d';
    st.mode = 'interior';
    st.currentVenueId = ic.venue.id;
    st.minutesOfDay = ic.minutes;
    st.player.x = 380;
    st.player.y = 360;
    st.cameraYaw = ic.yaw;
    st.seatedDining = ic.seated;
    assert.doesNotThrow(() => renderer.render(st, null, 1.8), `Indoor render failed for ${ic.venue.id}`);
    assert.ok(stats.linearGrads >= 2, `Expected AO wall gradients inside ${ic.venue.id}, got ${stats.linearGrads}`);
    assert.ok(stats.radialGrads >= 1, `Expected lamp glow / vignette radial gradients inside ${ic.venue.id}`);
  }

  // 5) Underground Metro 3D station interiors: Metro Olaias showcase, Baixa-Chiado, Oriente, Cais do Sodre
  const metroCases = [
    { stationId: 'metro-olaias', phase: 'platform', yaw: -Math.PI * 0.5, x: 380, y: 266 },
    { stationId: 'metro-olaias', phase: 'platform', yaw: Math.PI * 0.5, x: 380, y: 196 },
    { stationId: 'metro-olaias', phase: 'descending', yaw: -Math.PI * 0.5, x: 380, y: 240 },
    { stationId: 'metro-baixa-chiado', phase: 'platform', yaw: -Math.PI * 0.5, x: 380, y: 266 },
    { stationId: 'metro-baixa-chiado', phase: 'platform', yaw: Math.PI * 0.5, x: 380, y: 196 },
    { stationId: 'metro-oriente', phase: 'platform', yaw: -Math.PI * 0.5, x: 380, y: 266 },
    { stationId: 'metro-cais-sodre', phase: 'transferring', yaw: -Math.PI * 0.5, x: 380, y: 240 }
  ];
  for (const mc of metroCases) {
    const { ctx, stats } = makeCtx();
    const renderer = new LisboaCanvasRenderer({ width: 920, height: 560, getContext: () => ctx });
    const eng = new MemoriesGameEngine();
    const st = eng.getState();
    st.viewMode = 'street3d';
    st.mode = 'metro';
    st.activeMetroStationId = mc.stationId;
    st.metro.stationId = mc.stationId;
    st.metro.phase = mc.phase;
    st.player.x = mc.x;
    st.player.y = mc.y;
    st.cameraYaw = mc.yaw;
    assert.doesNotThrow(() => renderer.render(st, null, 1.5), `Metro 3D render failed for ${mc.stationId} (${mc.phase})`);
    assert.ok(stats.calls > 80, `Expected substantial draw calls for ${mc.stationId} (${mc.phase}), got ${stats.calls}`);
  }
});

test('food and drinks stay hidden until the waiter/order conversation finishes', async () => {
  const { LisboaSoundEngine } = await import('../src/audio.js');
  const eng = new MemoriesGameEngine();
  const state = eng.getState();

  // 1) Ordering food inside Tasca do Fado starts with served === false while waiter conversation plays
  assert.equal(eng.enterVenue('tasca-do-fado').ok, true);
  const foodOrder = eng.purchaseVenueItem('item-caldo-verde');
  assert.equal(foodOrder.ok, true);
  assert.ok(state.seatedDining, 'seatedDining should exist after ordering');
  assert.equal(state.seatedDining.served, false, 'Food must NOT appear on the table while still ordering');
  assert.equal(state.seatedDining.orderDialogueSeq, state.spokenDialogue.seq);
  assert.ok(state.seatedDining.serveDelaySec >= 8.5, 'Fallback timer should wait long enough for audio');

  // Stale dialogue seq must be ignored
  assert.equal(eng.markSeatedMealServed(state.spokenDialogue.seq - 1), false);
  assert.equal(state.seatedDining.served, false);

  // Simulated audio conversation keeps served === false through turns 0 & 1 and fires onComplete ONLY after turn 2 finishes
  let completedCount = 0;
  const spoken = [];
  const mockSynth = {
    getVoices: () => [{ name: 'Joana', lang: 'pt-PT' }],
    cancel: () => {},
    speak: (utt) => {
      spoken.push(utt);
    }
  };
  const audio = new LisboaSoundEngine({ speechSynth: mockSynth });
  audio.setMuted(false);
  const started = audio.speakConversation(state.spokenDialogue.turns, {
    onComplete: () => {
      completedCount += 1;
      eng.markSeatedMealServed(state.spokenDialogue.seq);
    }
  });
  assert.equal(started, true);
  assert.equal(spoken.length, 1);
  assert.equal(state.seatedDining.served, false, 'Food must stay hidden during turn 0 (player order)');
  spoken[0].onend?.();
  await new Promise((r) => setTimeout(r, 290));
  assert.equal(spoken.length, 2);
  assert.equal(state.seatedDining.served, false, 'Food must stay hidden during turn 1 (waiter reply)');
  spoken[1].onend?.();
  await new Promise((r) => setTimeout(r, 270));
  assert.equal(spoken.length, 3);
  assert.equal(state.seatedDining.served, false, 'Food must stay hidden until turn 2 finishes');
  spoken[2].onend?.();
  assert.equal(completedCount, 1, 'onComplete must fire exactly once after all turns finish');
  assert.equal(state.seatedDining.served, true, 'Meal must transition to served === true after conversation finishes');
  audio.dispose();

  // 2) Ordering a drink inside Cafe A Brasileira with muted fallback timer also serves after delay
  assert.equal(eng.exitVenue().ok, true);
  assert.equal(eng.enterVenue('cafe-do-poeta').ok, true);
  const drinkOrder = eng.purchaseVenueItem('item-galao-bolo');
  assert.equal(drinkOrder.ok, true);
  assert.equal(state.seatedDining.served, false, 'Drink must NOT appear before the order finishes');
  assert.equal(eng.setSeatedMealFallbackDelay(state.spokenDialogue.seq, 2.0), true);
  for (let i = 0; i < 20; i += 1) eng.tick(0.05, { x: 0, y: 0 });
  assert.equal(state.seatedDining.served, false, 'Drink should still wait before fallback delay elapses');
  for (let i = 0; i < 24; i += 1) eng.tick(0.05, { x: 0, y: 0 });
  assert.equal(state.seatedDining.served, true, 'Drink should be served once fallback delay completes');
});

test('Castelo hilltop climb above Martim Moniz & zero-collision multi-vehicle + player transit safety', () => {
  // 1) Castelo de Sao Jorge sits far uphill above Martim Moniz with a real climbing staircase
  const martim = ALL_METRO_STATIONS.find((s) => s.id === 'metro-martim-moniz');
  const castelo = LISBOA_CORRIDOR_LANDMARKS.find((s) => s.id === 'site-castelo-sao-jorge');
  assert.ok(martim && castelo);
  const castCx = castelo.worldX + castelo.w * 0.5;
  const castCy = castelo.worldY + castelo.h * 0.5;
  const distToCastelo = Math.hypot(castCx - martim.x, castCy - martim.y);
  assert.ok(distToCastelo >= 280, `Castelo must be >= 280 units from Martim Moniz (got ${distToCastelo.toFixed(1)})`);
  const climbDelta = getTerrainElevation(castCx, castCy) - getTerrainElevation(martim.x, martim.y);
  assert.ok(climbDelta >= 85, `Castelo must sit >= 85 Z above Martim Moniz valley (got ${climbDelta.toFixed(1)})`);
  assert.equal(isOverworldPositionValid(castelo.spawnOutside.x, castelo.spawnOutside.y), true);
  assert.equal(isPointInVehicleLane(castelo.spawnOutside.x, castelo.spawnOutside.y), false);
  assert.ok(LISBOA_STAIRCASES.some((s) => s.id === 'stairs-costa-do-castelo'));

  // 2) Simulate 5000 ticks (250s) of all 9 Carris surface vehicles running simultaneously:
  // ZERO vehicle-to-vehicle OBB overlaps, ZERO deadlocks (<120 yield ticks), ZERO solid/metro overlaps!
  const engine = new MemoriesGameEngine();
  const state = engine.getState();
  // Move player off all vehicle corridors so ambient traffic flows freely
  state.player.x = 950;
  state.player.y = 544;
  const startPositions = state.vehicles.map((v) => ({ id: v.id, x: v.x, y: v.y }));
  const yieldStreak = new Map();
  let movedCount = 0;
  for (let tick = 0; tick < 5000; tick += 1) {
    engine.tick(0.05, { x: 0, y: 0 });
    for (let i = 0; i < state.vehicles.length; i += 1) {
      const a = state.vehicles[i];
      if (a.yielding) {
        const s = (yieldStreak.get(a.id) || 0) + 1;
        yieldStreak.set(a.id, s);
        assert.ok(s < 120, `Vehicle ${a.id} deadlocked yielding for ${s} ticks at tick ${tick} (${a.x.toFixed(1)}, ${a.y.toFixed(1)})`);
      } else {
        yieldStreak.set(a.id, 0);
      }
      for (let j = i + 1; j < state.vehicles.length; j += 1) {
        const b = state.vehicles[j];
        assert.equal(
          vehiclesOverlapOBB(a, b, 0),
          false,
          `Vehicle collision between ${a.id} and ${b.id} at tick ${tick}`
        );
      }
      if (tick < 600) {
        for (const rect of SOLID_OVERWORLD_RECTS) {
          if (String(rect.id || '').startsWith('metro-')) {
            const hitMetro =
              a.x > rect.x - 10 &&
              a.x < rect.x + rect.w + 10 &&
              a.y > rect.y - 10 &&
              a.y < rect.y + rect.h + 10;
            assert.equal(hitMetro, false, `Vehicle ${a.id} clipped Metro entrance ${rect.id} at tick ${tick}`);
          }
        }
      }
    }
  }
  for (let i = 0; i < state.vehicles.length; i += 1) {
    const start = startPositions[i];
    const cur = state.vehicles[i];
    if (Math.hypot(cur.x - start.x, cur.y - start.y) > 40) movedCount += 1;
  }
  assert.ok(movedCount >= 7, `Expected traffic to keep flowing without deadlock (moved=${movedCount})`);

  // 3) Opposing buses on shared corridor y = 932 pass cleanly in opposite right-hand lanes (offset 13.5)
  // 3) Opposing buses passing cleanly on parallel right-hand lanes (ZERO overlap!)
  const passEng = new MemoriesGameEngine();
  const passState = passEng.getState();
  passState.player.x = 950;
  passState.player.y = 544;
  const line728 = TRANSIT_LINES.find((l) => l.id === 'bus-728');
  const line737 = TRANSIT_LINES.find((l) => l.id === 'bus-737-758');
  const bus728 = passState.vehicles.find((v) => v.id === 'bus-728');
  const bus737 = passState.vehicles.find((v) => v.id === 'bus-737-758');
  const wA0 = line728.waypoints[0];
  const wA1 = line728.waypoints[1];
  const hA = Math.atan2(wA1.y - wA0.y, wA1.x - wA0.x);
  const wB0 = line737.waypoints[0];
  const wB1 = line737.waypoints[1];
  const hB = Math.atan2(wB1.y - wB0.y, wB1.x - wB0.x);
  for (const v of passState.vehicles) {
    if (v.id !== 'bus-728' && v.id !== 'bus-737-758') v.dwellRemaining = 999;
  }
  bus728.x = wA0.x - Math.sin(hA) * 13.5;
  bus728.y = wA0.y + Math.cos(hA) * 13.5;
  bus728.heading = hA;
  bus728.waypointIndex = 0;
  bus728.direction = 1;
  bus728.dwellRemaining = 0;
  bus737.x = wB0.x - Math.sin(hB) * 13.5;
  bus737.y = wB0.y + Math.cos(hB) * 13.5;
  bus737.heading = hB;
  bus737.waypointIndex = 0;
  bus737.direction = 1;
  bus737.dwellRemaining = 0;
  const start728X = bus728.x;
  const start728Y = bus728.y;
  const start737X = bus737.x;
  const start737Y = bus737.y;
  for (let t = 0; t < 120; t += 1) {
    passEng.tick(0.05, { x: 0, y: 0 });
    assert.equal(vehiclesOverlapOBB(bus728, bus737, 0), false, `Opposing buses overlapped at tick ${t}`);
  }
  assert.ok(
    Math.hypot(bus728.x - start728X, bus728.y - start728Y) > 100 &&
      Math.hypot(bus737.x - start737X, bus737.y - start737Y) > 100,
    'Buses must move cleanly without overlapping or deadlocking'
  );

  // 4) Two routes running simultaneously: deterministic yielding avoids both collision and deadlock
  const ixEng = new MemoriesGameEngine();
  const ixState = ixEng.getState();
  ixState.player.x = 950;
  ixState.player.y = 544;
  const bus736 = ixState.vehicles.find((v) => v.id === 'bus-736');
  const bus744 = ixState.vehicles.find((v) => v.id === 'bus-744');
  for (const v of ixState.vehicles) {
    if (v.id !== 'bus-736' && v.id !== 'bus-744') v.dwellRemaining = 999;
  }
  bus736.dwellRemaining = 0;
  bus744.dwellRemaining = 0;
  const s736X = bus736.x;
  const s736Y = bus736.y;
  const s744X = bus744.x;
  const s744Y = bus744.y;
  for (let t = 0; t < 120; t += 1) {
    ixEng.tick(0.05, { x: 0, y: 0 });
    assert.equal(vehiclesOverlapOBB(bus736, bus744, 0), false, `Intersection buses overlapped at tick ${t}`);
  }
  assert.ok(
    Math.hypot(bus736.x - s736X, bus736.y - s736Y) > 80 ||
      Math.hypot(bus744.x - s744X, bus744.y - s744Y) > 80,
    'Intersection traffic must clear without deadlocking'
  );

  // 5) Modern Carris Bus yields cleanly before the on-foot player (never overlaps!)
  const pedEng = new MemoriesGameEngine();
  const pedState = pedEng.getState();
  const testBus = pedState.vehicles.find((v) => v.id === 'bus-737-758');
  for (const v of pedState.vehicles) v.dwellRemaining = v.id === testBus.id ? 0 : 999;
  const tb0 = line737.waypoints[0];
  const tb1 = line737.waypoints[1];
  const tbLen = Math.hypot(tb1.x - tb0.x, tb1.y - tb0.y);
  const tbUx = (tb1.x - tb0.x) / tbLen;
  const tbUy = (tb1.y - tb0.y) / tbLen;
  testBus.x = tb0.x;
  testBus.y = tb0.y;
  testBus.heading = Math.atan2(tbUy, tbUx);
  testBus.waypointIndex = 0;
  testBus.direction = 1;
  testBus.dwellRemaining = 0;
  pedState.player.x = tb0.x + tbUx * 82;
  pedState.player.y = tb0.y + tbUy * 82;
  const busStartX = testBus.x;
  const busStartY = testBus.y;
  for (let t = 0; t < 30; t += 1) {
    pedEng.tick(0.05, { x: 0, y: 0 });
    assert.equal(pointIntersectsVehicle(pedState.player.x, pedState.player.y, PLAYER_RADIUS, testBus), false);
  }
  assert.equal(testBus.yielding, true, 'Modern Carris bus must yield before on-foot player');
  assert.ok(Math.hypot(testBus.x - busStartX, testBus.y - busStartY) < 0.5, 'Yielding bus must not advance into the player');

  // 6) Both 3D and 2D renderers draw distinct vintage tram and modern bus without throwing
  const noop = () => {};
  const mockGrad = { addColorStop: noop };
  const mockCtx = {
    save: noop, restore: noop, clip: noop, translate: noop, rotate: noop, scale: noop,
    clearRect: noop, fillRect: noop, strokeRect: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop, arc: noop,
    ellipse: noop, rect: noop, fill: noop, stroke: noop, fillText: noop,
    measureText: (txt) => ({ width: String(txt).length * 7 }),
    setLineDash: noop, createLinearGradient: () => mockGrad,
    createRadialGradient: () => mockGrad, createPattern: () => ({}),
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left', globalAlpha: 1
  };
  const canvas = { width: 920, height: 560, getContext: () => mockCtx };
  const renderer = new LisboaCanvasRenderer(canvas);
  pedState.mode = 'overworld';
  pedState.viewMode = 'street3d';
  renderer.render(pedState, null, 1.0);
  pedState.viewMode = 'topdown2d';
  renderer.render(pedState, null, 1.0);
});

test('Metropolitano de Lisboa realistic waiting -> arriving -> red-door boarding -> departing cycle & ML99/ML20 visuals', () => {
  const eng = new MemoriesGameEngine();
  const st = eng.getState();

  // 1) Descending into Baixa-Chiado lands on an EMPTY platform waiting for the approaching train
  assert.equal(eng.openMetroStation('metro-baixa-chiado').ok, true);
  assert.equal(st.metro.trainState, 'waiting');
  assert.ok(st.metro.trainX < 0, 'Train should start hidden in the dark tunnel during descent');
  for (let i = 0; i < 24; i += 1) eng.tick(0.05, { x: 0, y: 0 });
  assert.equal(st.metro.phase, 'platform');
  assert.equal(st.metro.trainState, 'waiting');
  assert.equal(st.metro.doorOpenRatio, 0);
  assert.ok(st.metro.trainWaitRemaining > 0);

  // 2) Choosing a destination with waitForTrain queues boarding until the train arrives & opens its red doors
  const queued = eng.rideMetro('metro-baixa-chiado', 'metro-santa-apolonia', { waitForTrain: true });
  assert.equal(queued.ok, true);
  assert.equal(queued.waitingForTrain, true);
  assert.equal(st.metro.phase, 'platform');
  assert.ok(st.metro.pendingRide);

  let sawArriving = false;
  let sawBoarding = false;
  for (let i = 0; i < 220; i += 1) {
    eng.tick(0.05, { x: 0, y: 0 });
    if (st.metro.trainState === 'arriving') sawArriving = true;
    if (st.metro.trainState === 'boarding') sawBoarding = true;
    if (st.metro.phase === 'riding') break;
  }
  assert.equal(sawArriving, true, 'Train must visibly arrive out of the tunnel before boarding');
  assert.equal(sawBoarding, true, 'Train must open its doors in boarding state before departure');
  assert.equal(st.metro.phase, 'riding', 'Queued traveler must board automatically once red doors open');
  assert.ok(st.metro.arrivalEventSeq >= 1, 'Arrival chime sequence must increment on arrival');
  assert.ok(st.metroDoorChime, 'Door-closing chime must play when departing');

  // 3) Free-running non-pending cycle: boarding -> closing doors -> departing -> waiting
  const eng2 = new MemoriesGameEngine();
  const st2 = eng2.getState();
  eng2.openMetroStation('metro-olaias');
  for (let i = 0; i < 25; i += 1) eng2.tick(0.05, { x: 0, y: 0 });
  const seenStates = new Set();
  let maxDoor = 0;
  for (let i = 0; i < 420; i += 1) {
    eng2.tick(0.05, { x: 0, y: 0 });
    seenStates.add(st2.metro.trainState);
    if (st2.metro.doorOpenRatio > maxDoor) maxDoor = st2.metro.doorOpenRatio;
  }
  assert.ok(seenStates.has('waiting') && seenStates.has('arriving') && seenStates.has('boarding') && seenStates.has('departing'), `Expected full cycle, saw ${[...seenStates].join(',')}`);
  assert.ok(maxDoor > 0.9, 'Red sliding doors must open fully during boarding dwell');

  // 4) Both 3D and 2D Metro renderers handle all 4 train states cleanly
  const noop = () => {};
  const mockGrad = { addColorStop: noop };
  const mockCtx = {
    save: noop, restore: noop, clip: noop, translate: noop, rotate: noop, scale: noop,
    clearRect: noop, fillRect: noop, strokeRect: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop, arc: noop,
    ellipse: noop, rect: noop, fill: noop, stroke: noop, fillText: noop,
    measureText: (txt) => ({ width: String(txt).length * 7 }),
    setLineDash: noop, createLinearGradient: () => mockGrad,
    createRadialGradient: () => mockGrad, createPattern: () => ({}),
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left', globalAlpha: 1
  };
  const renderer = new LisboaCanvasRenderer({ width: 920, height: 560, getContext: () => mockCtx });
  for (const [tState, trainX, doorOpenRatio] of [['waiting', -520, 0], ['arriving', 120, 0], ['boarding', 380, 1], ['departing', 620, 0]]) {
    st2.mode = 'metro';
    st2.metro.phase = 'platform';
    st2.metro.trainState = tState;
    st2.metro.trainX = trainX;
    st2.metro.doorOpenRatio = doorOpenRatio;
    st2.metro.trainWaitRemaining = 1.6;
    st2.viewMode = 'street3d';
    renderer.render(st2, null, 1.0);
    st2.viewMode = 'topdown2d';
    renderer.render(st2, null, 1.0);
  }
});

test('Parque das Nacoes figurines (Gil & Iberian Lynx) grow monotonically as camera walks closer in 3D', () => {
  const measureMaxRadiusFor = (targetX, targetY, camDist, type) => {
    let maxR = 0;
    const noop = () => {};
    const mockGrad = { addColorStop: noop };
    const ctx = {
      save: noop, restore: noop, clip: noop, translate: noop, rotate: noop, scale: noop,
      clearRect: noop, fillRect: noop, strokeRect: noop, beginPath: noop, closePath: noop,
      moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop,
      arc: (_x, _y, r) => { if (r > maxR) maxR = r; },
      ellipse: (_x, _y, rx, ry) => { if (Math.max(rx, ry) > maxR) maxR = Math.max(rx, ry); },
      rect: noop, fill: noop, stroke: noop, fillText: noop,
      measureText: (txt) => ({ width: String(txt).length * 7 }),
      setLineDash: noop, createLinearGradient: () => mockGrad,
      createRadialGradient: () => mockGrad, createPattern: () => ({}),
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left', globalAlpha: 1
    };
    const eng = new MemoriesGameEngine();
    const st = eng.getState();
    st.mode = 'overworld';
    st.viewMode = 'street3d';
    st.minutesOfDay = 14 * 60;
    const renderer = new LisboaCanvasRenderer({ width: 920, height: 560, getContext: () => ctx });
    const cam = renderer.streetView.buildCamera({
      ...st,
      player: { ...st.player, x: targetX, y: targetY + camDist },
      cameraYaw: -Math.PI * 0.5,
      cameraPitch: 0
    });
    const struct =
      type === 'gil-mascot'
        ? { id: 'expo-gil-mascot', type: 'gil-mascot', x: targetX, y: targetY }
        : { id: 'expo-lince-iberico', type: 'lynx-sculpture', x: targetX - 17, y: targetY - 12, w: 34, h: 24 };
    renderer.streetView.drawExpo98Structure3D(ctx, cam, struct, false, 1.0);
    return maxR;
  };

  for (const [label, tx, ty, type] of [
    ['Gil Mascot', 3434, 28, 'gil-mascot'],
    ['Iberian Lynx', 3702, 154, 'lynx-sculpture']
  ]) {
    const rFar = measureMaxRadiusFor(tx, ty, 320, type);
    const rMid = measureMaxRadiusFor(tx, ty, 160, type);
    const rClose = measureMaxRadiusFor(tx, ty, 80, type);
    assert.ok(rFar > 0 && rMid > rFar * 1.6, `${label} should grow noticeably from 320 to 160 (far=${rFar.toFixed(1)}, mid=${rMid.toFixed(1)})`);
    assert.ok(rClose > rMid * 1.6, `${label} should grow noticeably from 160 to 80 (mid=${rMid.toFixed(1)}, close=${rClose.toFixed(1)})`);
  }

  // Solid collision check: neither players nor NPCs can walk through Gil, Water Volcanoes, or As Tagides
  assert.equal(isOverworldPositionValid(3434, 28), false, 'Gil mascot must be solid');
  assert.equal(isOverworldPositionValid(3434, 145), false, 'Water volcano fountain must be solid');
  assert.equal(isOverworldPositionValid(3720, 526), false, 'As Tagides pool must be solid');
  for (const person of [...AMBIENT_NPCS, ...RIVERSIDE_JOGGERS]) {
    for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
      const p = person.min + (person.max - person.min) * frac;
      const px = person.patrolAxis === 'x' ? p : person.x;
      const py = person.patrolAxis === 'y' ? p : person.y;
      assert.equal(
        isOverworldPositionValid(px, py),
        true,
        `${person.id} (${px.toFixed(0)}, ${py.toFixed(0)}) must not cut through solid buildings or sculptures`
      );
    }
  }
});

test('Smooth Greater Lisboa terrain (zero Oriente/Belem cliffs) & photo-authentic Areeiro plaza', () => {
  // 1) Full-map elevation continuity check: zero vertical terrain walls anywhere in Greater Lisboa
  let maxJump = 0;
  let worstPt = null;
  for (let x = -4500; x <= 6200; x += 40) {
    for (let y = -3160; y <= 1000; y += 20) {
      const z = getTerrainElevation(x, y);
      const j = Math.max(
        Math.abs(getTerrainElevation(x + 20, y) - z),
        Math.abs(getTerrainElevation(x, y + 20) - z)
      );
      if (j > maxJump) {
        maxJump = j;
        worstPt = { x, y };
      }
    }
  }
  assert.ok(maxJump < 16, `Found vertical terrain cliff (${maxJump.toFixed(1)}) at ${JSON.stringify(worstPt)}`);

  // 2) Authentic Areeiro roundabout & circular Metro oculus exist, stay off vehicle lanes, and render cleanly in 3D + 2D
  const rotunda = OUTER_LISBOA_PARK_STRUCTURES.find((s) => s.id === 'areeiro-sa-carneiro-rotunda');
  const oculus = OUTER_LISBOA_PARK_STRUCTURES.find((s) => s.id === 'areeiro-metro-oculus');
  assert.ok(rotunda && oculus, 'Areeiro rotunda and circular Metro oculus must exist');
  assert.equal(isPointInVehicleLane(rotunda.x, rotunda.y), false);
  assert.equal(isPointInVehicleLane(oculus.x, oculus.y), false);

  const noop = () => {};
  const mockGrad = { addColorStop: noop };
  const ctx = {
    save: noop, restore: noop, clip: noop, translate: noop, rotate: noop, scale: noop,
    clearRect: noop, fillRect: noop, strokeRect: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop, arc: noop,
    ellipse: noop, rect: noop, fill: noop, stroke: noop, fillText: noop,
    measureText: (txt) => ({ width: String(txt).length * 7 }),
    setLineDash: noop, createLinearGradient: () => mockGrad,
    createRadialGradient: () => mockGrad, createPattern: () => ({}),
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left', globalAlpha: 1
  };
  const eng = new MemoriesGameEngine();
  const st = eng.getState();
  st.mode = 'overworld';
  st.player.x = 2970;
  st.player.y = -1740;
  st.cameraYaw = -Math.PI * 0.5;
  st.cameraPitch = 0.04;
  const renderer = new LisboaCanvasRenderer({ width: 920, height: 560, getContext: () => ctx });
  st.viewMode = 'street3d';
  renderer.render(st, null, 1.0);
  st.viewMode = 'topdown2d';
  renderer.render(st, null, 1.0);
});

test('boardable cable cars: valid stations, aerial elevation camera, smooth gliding ride, disembark, and 3D+2D rendering', () => {
  assert.equal(CABLE_CAR_LINES.length, 3);
  for (const cc of CABLE_CAR_LINES) {
    for (const [endKey, st] of [['start', cc.startStation], ['end', cc.endStation]]) {
      assert.equal(
        isOverworldPositionValid(st.platformX, st.platformY),
        true,
        `${cc.id} ${endKey} station (${st.platformX}, ${st.platformY}) must be walkable`
      );
      assert.equal(
        isPointInVehicleLane(st.platformX, st.platformY, 20),
        false,
        `${cc.id} ${endKey} station must be outside vehicle lanes`
      );
    }
  }

  const engine = new MemoriesGameEngine();
  const state = engine.getState();
  const street3d = new LisboaStreetView3DRenderer(920, 560);
  const noop = () => {};
  const grad = { addColorStop: noop };
  const ctx = {
    save: noop, restore: noop, beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, ellipse: noop, arcTo: noop, quadraticCurveTo: noop, bezierCurveTo: noop,
    fill: noop, stroke: noop, fillRect: noop, strokeRect: noop, clearRect: noop, rect: noop,
    translate: noop, rotate: noop, scale: noop, clip: noop, setLineDash: noop, drawImage: noop,
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    createPattern: () => ({}), measureText: (t) => ({ width: String(t).length * 7 }),
    fillText: noop, strokeText: noop, setTransform: noop,
    getImageData: (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: noop
  };
  const renderer = new LisboaCanvasRenderer({ width: 920, height: 560, getContext: () => ctx });

  // 1) Telecabine Lisboa (Parque das Nacoes)
  const startEuros = state.euros;
  const resExpo = engine.boardCableCar('cablecar-telecabine-expo', 'start');
  assert.equal(resExpo.ok, true);
  assert.equal(state.ridingCableCarId, 'cablecar-telecabine-expo');
  assert.ok(state.euros < startEuros, 'Boarding must deduct fare');
  assert.ok(state.cameraPitch <= -0.2, 'Aerial camera must tilt downward toward landmarks');
  const camExpo = street3d.buildCamera(state, 0.5);
  assert.equal(camExpo.isCableCar, true);
  assert.ok(camExpo.camZ > camExpo.groundZ + 90, 'Telecabine Lisboa cabin must soar well above ground');

  const yStart = state.player.y;
  for (let i = 0; i < 40; i += 1) engine.tick(0.1);
  assert.ok(state.player.y < yStart - 40, 'Telecabine cabin should glide north toward Torre Vasco da Gama');

  // Render both 3D aerial view & 2D overworld while riding
  state.viewMode = 'street3d';
  renderer.render(state, engine.getNearbyInteraction(), 2.0);
  state.viewMode = 'topdown2d';
  renderer.render(state, engine.getNearbyInteraction(), 2.0);

  // Advance until automatic arrival at northern terminal
  for (let i = 0; i < 300 && state.ridingCableCarId; i += 1) engine.tick(0.1);
  assert.equal(state.ridingCableCarId, null, 'Cable car should auto-disembark at destination station');
  assert.equal(isOverworldPositionValid(state.player.x, state.player.y), true);

  // 2) Teleferico do Jardim Zoologico (Sete Rios)
  const resZoo = engine.boardCableCar('cablecar-zoo-teleferico', 'start');
  assert.equal(resZoo.ok, true);
  const camZoo = street3d.buildCamera(state, 1.0);
  assert.ok(camZoo.camZ > camZoo.groundZ + 60, 'Zoo Teleferico must soar high above giraffes and elephants');
  const poseZoo = computeCableCarCabinPose(resZoo.cableCar, 0, { isPlayerRide: true });
  assert.ok(poseZoo.altitudeAboveGround > 60);
  state.viewMode = 'street3d';
  renderer.render(state, engine.getNearbyInteraction(), 2.5);
  state.viewMode = 'topdown2d';
  renderer.render(state, engine.getNearbyInteraction(), 2.5);

  const dis = engine.disembarkCableCar({ early: true });
  assert.equal(dis.ok, true);
  assert.equal(state.ridingCableCarId, null);
  assert.equal(isOverworldPositionValid(state.player.x, state.player.y), true);
});

test('Expanded Belem district: Museu de Marinha, Mosteiro dos Jeronimos, Sala Thai, Pasteis de Belem, CCB & Planetario', () => {
  const newIds = [
    'site-museu-de-marinha',
    'site-mosteiro-jeronimos',
    'site-pasteis-de-belem',
    'site-museu-nacional-coches',
    'site-ccb-belem',
    'site-planetario-marinha'
  ];
  for (const id of newIds) {
    const v = findEnterableVenueById(id);
    assert.ok(v, `Expected Belem venue ${id} to exist`);
    assert.equal(
      isOverworldPositionValid(v.spawnOutside.x, v.spawnOutside.y),
      true,
      `${id} spawnOutside (${v.spawnOutside.x}, ${v.spawnOutside.y}) must be walkable`
    );
  }
  assert.equal(findEnterableVenueById('site-padrao-descobrimentos-belem').skylineStyle, 'padrao-descobrimentos');
  assert.ok(OUTER_LISBOA_PARK_ZONES.some((p) => p.id === 'park-jardim-vasco-da-gama'));
  assert.ok(OUTER_LISBOA_PARK_STRUCTURES.some((s) => s.id === 'belem-sala-thai'));
  assert.ok(OUTER_LISBOA_PARK_STRUCTURES.some((s) => s.id === 'belem-rosa-dos-ventos'));
  assert.ok(SOLID_OVERWORLD_RECTS.some((r) => r.id === 'belem-sala-thai'), 'Pavilhao Sala Thai must be solid');

  const allStops = getAllTransitStops();
  for (const stopId of ['stop-tram15-jeronimos', 'stop-bus728-marinha']) {
    const st = allStops.find((s) => s.stopId === stopId);
    assert.ok(st, `Expected extended Belem stop ${stopId}`);
    assert.equal(isOverworldPositionValid(st.platformX, st.platformY), true);
  }

  const noop = () => {};
  const grad = { addColorStop: noop };
  const ctx = {
    save: noop, restore: noop, beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, ellipse: noop, arcTo: noop, quadraticCurveTo: noop, bezierCurveTo: noop,
    fill: noop, stroke: noop, fillRect: noop, strokeRect: noop, clearRect: noop, rect: noop,
    translate: noop, rotate: noop, scale: noop, clip: noop, setLineDash: noop, drawImage: noop,
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    createPattern: () => ({}), measureText: (t) => ({ width: String(t).length * 7 }),
    fillText: noop, strokeText: noop, setTransform: noop,
    getImageData: (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: noop
  };
  const renderer = new LisboaCanvasRenderer({ width: 920, height: 560, getContext: () => ctx });
  const engine = new MemoriesGameEngine();
  const state = engine.getState();

  // Render exterior views in 3D & 2D
  engine.setPlayerPosition(-2600, 620);
  state.cameraYaw = -Math.PI * 0.5;
  state.viewMode = 'street3d';
  renderer.render(state, null, 1.5);
  state.viewMode = 'topdown2d';
  renderer.render(state, null, 1.5);

  // Enter Museu de Marinha & Mosteiro dos Jeronimos custom 3D interiors
  for (const [id, flag] of [['site-museu-de-marinha', 'marinhaMuseum'], ['site-mosteiro-jeronimos', 'jeronimosCloister']]) {
    const enterRes = engine.enterVenue(id);
    assert.equal(enterRes.ok, true);
    assert.equal(findEnterableVenueById(id).interiorTheme[flag], true);
    state.viewMode = 'street3d';
    renderer.render(state, null, 1.5);
    engine.exitVenue();
  }

  // Render upgraded Parque das Nacoes (Torres Sao Gabriel & Sao Rafael, ochre shade sails, Oceanario coral reef & spider crab)
  engine.setPlayerPosition(3760, 740);
  state.cameraYaw = -Math.PI * 0.5;
  state.viewMode = 'street3d';
  renderer.render(state, null, 1.5);
  assert.equal(engine.enterVenue('site-oceanario-de-lisboa').ok, true);
  renderer.render(state, null, 1.5);
  engine.exitVenue();
});

test('compliance check: no emojis, no license mentions, and no prohibited internal naming', () => {
  const walkJsFiles = (dir, relBase) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = path.join(relBase, entry.name);
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walkJsFiles(abs, rel));
      else if (entry.name.endsWith('.js')) out.push(rel);
    }
    return out;
  };
  const filesToCheck = [
    'package.json',
    'README.md',
    'server.js',
    'index.html',
    'styles.css',
    ...walkJsFiles(path.join(ROOT_DIR, 'src'), 'src'),
    path.join('tests', 'engine.test.js'),
    path.join('tests', 'multiplayer.test.js')
  ];

  const emojiRegex = /\p{Extended_Pictographic}/u;
  const forbiddenTerms = [
    /\bbmad\b/i,
    /\blicense\b/i,
    /\bpowerhouse\b/i,
    /\bbairavaa\b/i,
    /\bbagavathi\b/i,
    /\bvillu\b/i,
    /\bbadri\b/i,
    /\baathi\b/i,
    /\bdeva\b/i,
    /\bpuli\b/i,
    /\bselva\b/i,
    /\bsivakasi\b/i,
    /\bthirumalai\b/i,
    /\btheri\b/i,
    /\budhaya\b/i,
    /\bbigil\b/i,
    /\bpokkiri\b/i,
    /\bthiruppachi\b/i,
    /\bvelayutham\b/i,
    /\bvaseegara\b/i,
    /\bsenthurapandi\b/i,
    /\bshahjahan\b/i,
    /\bmadurey\b/i
  ];

  for (const relPath of filesToCheck) {
    const absPath = path.join(ROOT_DIR, relPath);
    const content = fs.readFileSync(absPath, 'utf8');
    assert.equal(
      emojiRegex.test(content),
      false,
      `Found prohibited emoji character in ${relPath}`
    );

    if (relPath !== path.join('tests', 'engine.test.js')) {
      for (const pattern of forbiddenTerms) {
        assert.equal(
          pattern.test(content),
          false,
          `Found prohibited term matching ${pattern} in ${relPath}`
        );
      }
    }
  }
});

test('True-Lisboa geographic integrity check', () => {
  const stationById = (id) => ALL_METRO_STATIONS.find((s) => s.id === id);
  const siteById = (id) => LISBOA_CORRIDOR_LANDMARKS.find((s) => s.id === id);
  const spotById = (id) => CITY_DISTRICT_SPOTS.find((s) => s.id === id);

  // 1) Zero Av. Almirante Reis stations or landmarks sit inside Parque das Nacoes (x >= 3000)
  for (const id of ['metro-intendente', 'metro-anjos', 'metro-arroios']) {
    const st = stationById(id);
    assert.ok(st, `Missing station ${id}`);
    assert.ok(st.x < 3000, `${id} (${st.x}) must sit west of Parque das Nacoes`);
  }
  for (const id of [
    'site-cervejaria-ramiro-anjos',
    'site-igreja-anjos-monte-agudo',
    'site-mercado-arroios-chile',
    'site-praca-chile-arroios',
    'site-fabrica-viuva-lamego'
  ]) {
    const site = siteById(id);
    assert.ok(site, `Missing site ${id}`);
    assert.ok(site.worldX < 3000, `${id} (${site.worldX}) must sit west of Parque das Nacoes`);
  }

  const anjos = stationById('metro-anjos');
  const oceanario = siteById('site-oceanario-de-lisboa');
  const distAnjosOceanario = Math.hypot(anjos.x - oceanario.worldX, anjos.y - oceanario.worldY);
  assert.ok(distAnjosOceanario > 1200, `metro-anjos must be far from Oceanario (got ${Math.round(distAnjosOceanario)})`);

  // 2) Av. Almirante Reis runs south-to-north: Martim Moniz -> Intendente / Anjos -> Arroios / Alameda -> Areeiro
  const martim = stationById('metro-martim-moniz');
  const intendente = stationById('metro-intendente');
  const arroios = stationById('metro-arroios');
  const alameda = stationById('metro-alameda');
  const areeiro = stationById('metro-areeiro');
  assert.ok(martim.y > intendente.y && martim.y > anjos.y);
  assert.ok(intendente.y > arroios.y && anjos.y > alameda.y);
  assert.ok(arroios.y > areeiro.y && alameda.y > areeiro.y);

  // 3) Linha Vermelha runs west-to-east: Sao Sebastiao < Saldanha < Alameda < Olaias < Bela Vista < Chelas
  const linhaVermelhaOrder = [
    'metro-sao-sebastiao',
    'metro-saldanha',
    'metro-alameda',
    'metro-olaias',
    'metro-bela-vista',
    'metro-chelas'
  ].map(stationById);
  for (let i = 0; i < linhaVermelhaOrder.length - 1; i += 1) {
    assert.ok(
      linhaVermelhaOrder[i].x < linhaVermelhaOrder[i + 1].x,
      `${linhaVermelhaOrder[i].id} (${linhaVermelhaOrder[i].x}) must be west of ${linhaVermelhaOrder[i + 1].id} (${linhaVermelhaOrder[i + 1].x})`
    );
  }

  // 4) Av. da Republica (Saldanha, Campo Pequeno, Entre Campos) sits west of Alameda / Areeiro
  const saldanha = stationById('metro-saldanha');
  const campoPequeno = stationById('metro-campo-pequeno');
  const entreCampos = stationById('metro-entre-campos');
  for (const rep of [saldanha, campoPequeno, entreCampos]) {
    assert.ok(rep.x < alameda.x && rep.x < areeiro.x, `${rep.id} (${rep.x}) must sit west of Alameda (${alameda.x}) and Areeiro (${areeiro.x})`);
  }

  // 5) Estadio Jose Alvalade sits right beside Metro Campo Grande
  const campoGrande = stationById('metro-campo-grande');
  const alvaladeStadium = siteById('site-estadio-jose-alvalade');
  const stadiumDist = Math.hypot(
    alvaladeStadium.worldX + alvaladeStadium.w * 0.5 - campoGrande.x,
    alvaladeStadium.worldY + alvaladeStadium.h * 0.5 - campoGrande.y
  );
  assert.ok(stadiumDist < 450, `Estadio Jose Alvalade must sit beside Campo Grande (got ${Math.round(stadiumDist)})`);

  // 6) All Parque das Nacoes landmarks sit east of x=3300 and report oriente-parque-nacoes
  for (const item of [
    siteById('site-oceanario-de-lisboa'),
    siteById('site-pavilhao-de-portugal'),
    siteById('site-pavilhao-conhecimento'),
    siteById('site-casino-teatro-camoes'),
    siteById('site-jardim-garcia-de-orta'),
    spotById('oriente-marina-restaurante')
  ]) {
    assert.ok(item, 'Expected Parque das Nacoes landmark/spot to exist');
    assert.ok(item.worldX > 3300, `${item.id} (${item.worldX}) must sit east of x=3300`);
    assert.equal(getNeighborhoodAt(item.worldX + item.w * 0.5, item.worldY + item.h * 0.5).id, 'oriente-parque-nacoes', `${item.id} must report oriente-parque-nacoes`);
  }
  const oceanarioSpot = siteById('site-oceanario-de-lisboa');
  const oceanarioStreet = findNearestStreetName(oceanarioSpot.spawnOutside.x, oceanarioSpot.spawnOutside.y);
  assert.ok(oceanarioStreet.includes('Parque das Nacoes'), `Expected Parque das Nacoes street label, got: ${oceanarioStreet}`);
  assert.equal(/Anjos|Arroios|Intendente/i.test(oceanarioStreet), false, `Street at Oceanario must not mention Anjos/Arroios/Intendente: ${oceanarioStreet}`);

  // 7) Mislabeled Cais do Sodre / Gulbenkian spots no longer claim Belem / Zoo Teleferico
  assert.equal(/Belem/i.test(spotById('belem-confeitaria').name), false, 'Cais do Sodre confeitaria should not claim Belem');
  assert.equal(/Teleferico|Zoo/i.test(spotById('gulbenkian-zoo-teleferico').name), false, 'Gulbenkian spot should not claim Zoo Teleferico');
});

test('Dense Lisbon urban infill: 27 real missing landmarks + city-wide residential blocks have zero overlaps and stay solid/non-enterable', () => {
  // 1) All 5 authentic architectural eras populated across Greater Lisboa
  assert.ok(
    LISBOA_RESIDENTIAL_BUILDINGS.length >= 140,
    `Expected >= 140 residential infill blocks, got ${LISBOA_RESIDENTIAL_BUILDINGS.length}`
  );
  const eras = new Set(LISBOA_RESIDENTIAL_BUILDINGS.map((b) => b.archEra));
  for (const era of [
    'pombaline-azulejo',
    'avenidas-novas',
    'alvalade-modernist',
    'olivais-suburban',
    'expo98-contemporary'
  ]) {
    assert.ok(eras.has(era), `Missing residential architectural era: ${era}`);
  }

  // 2) Zero overlaps between residential blocks and enterable venues, Metro stations, or each other (400u spatial hash)
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const CELL = 400;
  const bucketOf = (map, list) => {
    for (const item of list) {
      const gx0 = Math.floor(item.x / CELL);
      const gx1 = Math.floor((item.x + item.w) / CELL);
      const gy0 = Math.floor(item.y / CELL);
      const gy1 = Math.floor((item.y + item.h) / CELL);
      for (let gx = gx0; gx <= gx1; gx += 1) {
        for (let gy = gy0; gy <= gy1; gy += 1) {
          const key = `${gx},${gy}`;
          let b = map.get(key);
          if (!b) { b = []; map.set(key, b); }
          b.push(item);
        }
      }
    }
  };
  const enterables = ALL_ENTERABLE_VENUES.filter((v) => Number.isFinite(v.x));
  const metros = ALL_METRO_STATIONS.filter((m) => Number.isFinite(m.x));
  const resGrid = new Map();
  const venueGrid = new Map();
  const metroGrid = new Map();
  bucketOf(resGrid, LISBOA_RESIDENTIAL_BUILDINGS);
  bucketOf(venueGrid, enterables);
  bucketOf(metroGrid, metros);
  for (let i = 0; i < LISBOA_RESIDENTIAL_BUILDINGS.length; i += 1) {
    const r = LISBOA_RESIDENTIAL_BUILDINGS[i];
    assert.equal(r.isPrivateResidence, true);
    assert.equal(findEnterableVenueById(r.id), null, `Residential block ${r.id} must not be enterable`);
    assert.equal(
      isOverworldPositionValid(r.x + r.w * 0.5, r.y + r.h * 0.5),
      false,
      `Residential block ${r.id} center must be solid`
    );
    const gx0 = Math.floor(r.x / CELL);
    const gx1 = Math.floor((r.x + r.w) / CELL);
    const gy0 = Math.floor(r.y / CELL);
    const gy1 = Math.floor((r.y + r.h) / CELL);
    for (let gx = gx0; gx <= gx1; gx += 1) {
      for (let gy = gy0; gy <= gy1; gy += 1) {
        const key = `${gx},${gy}`;
        for (const other of resGrid.get(key) || []) {
          if (other.id <= r.id) continue;
          assert.equal(overlap(r, other), false, `Residential overlap: ${r.id} / ${other.id}`);
        }
        for (const v of venueGrid.get(key) || []) {
          assert.equal(overlap(r, v), false, `Residential/venue overlap: ${r.id} / ${v.id}`);
        }
        for (const m of metroGrid.get(key) || []) {
          assert.equal(overlap(r, m), false, `Residential/metro overlap: ${r.id} / ${m.id}`);
        }
      }
    }
  }

  // 3) Key newly added real-world Lisbon landmarks are enterable and render cleanly in 3D street view
  const engine = new MemoriesGameEngine();
  const state = engine.getState();
  const mustExist = [
    'site-maat-belem',
    'site-central-tejo-eletricidade',
    'site-lx-factory-alcantara',
    'site-museu-arte-antiga',
    'site-palacio-ajuda',
    'site-basilica-da-estrela',
    'site-assembleia-sao-bento',
    'site-santos-design-district',
    'site-torres-amoreiras',
    'site-mercado-campo-ourique',
    'site-panoramico-monsanto',
    'site-estacao-rossio-1890',
    'site-teatro-dona-maria-ii',
    'site-coliseu-recreios',
    'site-mesquita-central-lisboa',
    'site-el-corte-ingles-lisboa',
    'site-torreoes-campolide',
    'site-cinemateca-portuguesa',
    'site-iscte-iul-entrecampos',
    'site-universidade-catolica-palma',
    'site-panteao-nacional',
    'site-museu-nacional-azulejo',
    'site-miradouro-graca-convento',
    'site-marvila-fabrica-braco-prata',
    'site-fil-parque-nacoes',
    'site-olaias-plaza-parque',
    'site-parque-oeste-alta-lisboa'
  ];
  for (const id of mustExist) {
    const v = findEnterableVenueById(id);
    assert.ok(v, `Missing new landmark ${id}`);
    assert.equal(isOverworldPositionValid(v.spawnOutside.x, v.spawnOutside.y), true, `Bad spawnOutside for ${id}`);
  }

  // Smoke render 3D street view around each bespoke new facade + surrounding residential blocks
  const noop = () => {};
  const mockCtx = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '12px sans-serif',
    textAlign: 'left', textBaseline: 'alphabetic', globalAlpha: 1, globalCompositeOperation: 'source-over',
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop, setLineDash: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop, arcTo: noop,
    ellipse: noop, quadraticCurveTo: noop, bezierCurveTo: noop, rect: noop,
    fillRect: noop, strokeRect: noop, clearRect: noop, fill: noop, stroke: noop, clip: noop,
    fillText: noop, strokeText: noop, putImageData: noop, drawImage: noop,
    measureText: (t) => ({ width: String(t || '').length * 6.5 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) })
  };
  const r3d = new LisboaStreetView3DRenderer(920, 560);
  const shots = [
    { x: -880, y: 310, yaw: Math.PI * 0.5 },
    { x: -1280, y: 920, yaw: -Math.PI * 0.5 },
    { x: -1020, y: -1080, yaw: Math.PI * 0.5 },
    { x: -1295, y: -420, yaw: -Math.PI * 0.5 },
    { x: 700, y: -410, yaw: Math.PI * 0.5 },
    { x: 2690, y: 920, yaw: -Math.PI * 0.5 }
  ];
  for (const s of shots) {
    state.player.x = s.x;
    state.player.y = s.y;
    state.cameraYaw = s.yaw;
    assert.doesNotThrow(() => r3d.render(mockCtx, state, null, 1.2));
  }
});

test('Lisbon supermarkets (Pingo Doce, Continente, Minipreco): local logo/photo assets, 9 branches, 3D exteriors & supermarket interiors', () => {
  const __filename = fileURLToPath(import.meta.url);
  const rootDir = path.resolve(path.dirname(__filename), '..');

  // 1) All 6 real Wikimedia Commons logo & store image assets exist on disk and are non-empty binaries
  for (const file of [
    'pingo-doce-logo.png',
    'continente-logo.png',
    'minipreco-logo.png',
    'pingo-doce-store.jpg',
    'continente-store.jpg',
    'minipreco-store.jpg'
  ]) {
    const abs = path.join(rootDir, 'assets', 'supermarkets', file);
    assert.ok(fs.existsSync(abs), `Missing supermarket asset: ${file}`);
    const stat = fs.statSync(abs);
    assert.ok(stat.size > 1000, `Supermarket asset too small (${stat.size}B): ${file}`);
  }

  // 2) All 9 supermarket branches exist, are enterable with layout === 'supermarket', valid spawns & purchases
  const branches = [
    ['site-pingo-doce-almirante-reis', 'pingo-doce', 'item-site-pingo-doce-almirante-reis-sumol-ananas'],
    ['site-pingo-doce-parque-nacoes', 'pingo-doce', 'item-site-pingo-doce-parque-nacoes-sumol-ananas'],
    ['site-pingo-doce-belem-alcantara', 'pingo-doce', 'item-site-pingo-doce-belem-alcantara-sumol-ananas'],
    ['site-continente-bom-dia-avenidas', 'continente', 'item-site-continente-bom-dia-avenidas-delta-cafe-pack'],
    ['site-continente-parque-nacoes', 'continente', 'item-site-continente-parque-nacoes-delta-cafe-pack'],
    ['site-continente-bom-dia-alvalade', 'continente', 'item-site-continente-bom-dia-alvalade-delta-cafe-pack'],
    ['site-minipreco-estrela-santos', 'minipreco', 'item-site-minipreco-estrela-santos-biscoitos-maria'],
    ['site-minipreco-rato-amoreiras', 'minipreco', 'item-site-minipreco-rato-amoreiras-biscoitos-maria'],
    ['site-minipreco-olivais-bela-vista', 'minipreco', 'item-site-minipreco-olivais-bela-vista-biscoitos-maria']
  ];

  const engine = new MemoriesGameEngine();
  const state = engine.getState();
  const noop = () => {};
  const mockCtx = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '12px sans-serif',
    textAlign: 'left', textBaseline: 'alphabetic', globalAlpha: 1, globalCompositeOperation: 'source-over',
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop, setLineDash: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop, arcTo: noop,
    ellipse: noop, quadraticCurveTo: noop, bezierCurveTo: noop, rect: noop,
    fillRect: noop, strokeRect: noop, clearRect: noop, fill: noop, stroke: noop, clip: noop,
    fillText: noop, strokeText: noop, putImageData: noop, drawImage: noop,
    measureText: (t) => ({ width: String(t || '').length * 6.5 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) })
  };
  const r3d = new LisboaStreetView3DRenderer(920, 560);
  const fullRenderer = new LisboaCanvasRenderer({ width: 920, height: 560, getContext: () => mockCtx });

  for (const [id, brandKey, sampleItemId] of branches) {
    const v = findEnterableVenueById(id);
    assert.ok(v, `Missing supermarket ${id}`);
    assert.equal(v.interiorTheme.layout, 'supermarket');
    assert.equal(v.interiorTheme.supermarketBrand, brandKey);
    assert.equal(isOverworldPositionValid(v.spawnOutside.x, v.spawnOutside.y), true, `Bad spawnOutside for ${id}`);

    // 3D Street exterior render
    state.mode = 'overworld';
    state.viewMode = 'street3d';
    state.player.x = v.spawnOutside.x;
    state.player.y = v.doorSide === 'north' ? v.y - 120 : v.y + v.h + 120;
    state.cameraYaw = v.doorSide === 'north' ? Math.PI * 0.5 : -Math.PI * 0.5;
    assert.doesNotThrow(() => r3d.render(mockCtx, state, null, 1.0), `3D exterior failed for ${id}`);

    // Enter, render 3D + 2D interior, purchase item, exit
    const enterRes = engine.enterVenue(id);
    assert.equal(enterRes.ok, true, `Failed to enter ${id}`);
    state.viewMode = 'street3d';
    assert.doesNotThrow(() => fullRenderer.render(state, null, 1.0), `3D interior failed for ${id}`);
    state.viewMode = 'overhead2d';
    assert.doesNotThrow(() => fullRenderer.render(state, null, 1.0), `2D interior failed for ${id}`);

    const buyRes = engine.purchaseVenueItem(sampleItemId);
    assert.equal(buyRes.ok, true, `Failed to buy ${sampleItemId} at ${id}`);
    assert.equal(engine.exitVenue().ok, true);
  }
});

test('1-to-1 OpenStreetMap street fidelity: bijective GPS projection, real Lisbon roads, coastline & street-name HUD', () => {
  // 1) Bundled real OpenStreetMap Lisbon street network
  assert.ok(OSM_ROADS.length >= 8000, `Expected >= 8000 real OSM Lisbon roads, got ${OSM_ROADS.length}`);
  const roadNames = new Set(OSM_ROADS.map((r) => r.name));
  for (const requiredStreet of ['Rua Garrett', 'Avenida da Liberdade', 'Avenida Almirante Reis', 'Alameda dos Oceanos']) {
    assert.ok(roadNames.has(requiredStreet), `Expected real OSM road "${requiredStreet}" in bundled dataset`);
  }

  // 2) Exact bijective Mercator GPS <-> world round-trip across Greater Lisboa (< 0.00001 deg ~ 1m error)
  for (const [lat, lon] of [
    [38.7107, -9.1400],
    [38.7253, -9.1500],
    [38.7635, -9.0941],
    [38.6916, -9.2159],
    [38.7746, -9.1336]
  ]) {
    const w = latLonToWorld(lat, lon);
    const back = worldToLatLon(w.x, w.y);
    assert.ok(Math.abs(back.lat - lat) < 0.00001, `Latitude round-trip drift for ${lat}: ${back.lat}`);
    assert.ok(Math.abs(back.lon - lon) < 0.00001, `Longitude round-trip drift for ${lon}: ${back.lon}`);
  }

  // 3) Real Tagus coastline separates dry Lisbon streets from the Tagus Estuary
  assert.ok(TAGUS_COASTLINE.length >= 25, 'Expected detailed real Tagus coastline');
  const dryChiado = latLonToWorld(38.7107, -9.1418);
  const wetTagus = latLonToWorld(38.6980, -9.1400);
  assert.equal(isPointInTagusRiver(dryChiado.x, dryChiado.y), false, 'Chiado must sit on dry land');
  assert.equal(isPointInTagusRiver(wetTagus.x, wetTagus.y), true, 'Mid-Tagus south of Cais do Sodre must be river water');

  // 4) HUD street name resolver returns real OSM street names
  const garrett = latLonToWorld(38.7107, -9.1415);
  assert.equal(findNearestStreetName(garrett.x, garrett.y), 'Rua Garrett');

  // 5) Real A* pathfinding over OSM road network connects Lisbon landmarks cleanly
  const from = findEnterableVenueById('cafe-do-poeta').spawnOutside;
  const to = findEnterableVenueById('site-praca-martim-moniz').spawnOutside;
  const route = buildOverworldPath(from.x, from.y, to.x, to.y);
  assert.ok(route.length >= 2, 'Expected multi-waypoint OSM path between Chiado and Martim Moniz');
  const end = route[route.length - 1];
  assert.ok(Math.hypot(end.x - to.x, end.y - to.y) <= 20, 'Path must end at target doorway');

  // 6) Zero NaN/non-finite coordinates across every station, venue, district spot, landmark, and residential block
  for (const st of ALL_METRO_STATIONS) {
    assert.ok(Number.isFinite(st.x) && Number.isFinite(st.y) && Number.isFinite(st.doorX) && Number.isFinite(st.doorY), `Non-finite metro station ${st.id}`);
  }
  for (const v of VENUES) {
    assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.w) && Number.isFinite(v.h), `Non-finite venue ${v.id}`);
  }
  for (const s of [...CITY_DISTRICT_SPOTS, ...LISBOA_CORRIDOR_LANDMARKS]) {
    assert.ok(Number.isFinite(s.worldX) && Number.isFinite(s.worldY) && Number.isFinite(s.w) && Number.isFinite(s.h), `Non-finite spot ${s.id}`);
  }
  for (const b of LISBOA_RESIDENTIAL_BUILDINGS) {
    assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.w) && Number.isFinite(b.h), `Non-finite residential block ${b.id}`);
  }
});

test('Truthful dense Lisboa urban fabric & living neighborhoods (Telheiras, Benfica, Alvalade, Chiado, Oriente)', () => {
  // 1) City-wide realistic building, commercial ground-floor, tree, lamp, and street-prop density
  assert.ok(LISBOA_RESIDENTIAL_BUILDINGS.length >= 2500, `Expected >= 2500 dense Lisbon blocks, got ${LISBOA_RESIDENTIAL_BUILDINGS.length}`);
  const shopRatio = LISBOA_RESIDENTIAL_BUILDINGS.filter((b) => b.hasGroundShop).length / LISBOA_RESIDENTIAL_BUILDINGS.length;
  assert.ok(shopRatio >= 0.4, `Expected >= 40% mixed-use ground-floor commercial storefronts, got ${(shopRatio * 100).toFixed(1)}%`);
  assert.ok(OSM_STREET_TREES.length >= 2000, `Expected >= 2000 roadside trees, got ${OSM_STREET_TREES.length}`);
  assert.ok(OSM_STREET_LAMPS.length >= 1500, `Expected >= 1500 cast-iron streetlamps, got ${OSM_STREET_LAMPS.length}`);
  assert.ok(OSM_STREET_PROPS.length >= 350, `Expected >= 350 street props (esplanadas/quiosques), got ${OSM_STREET_PROPS.length}`);
  assert.ok(OSM_STREET_PROPS.every((p) => p.type !== 'parked-car'), 'Tiny parked cars must be removed');

  // 2) Jump directly to Telheiras and verify dense urban buildings, shops, streetscape, and living walkers!
  const tel = ALL_METRO_STATIONS.find((s) => s.id === 'metro-telheiras');
  assert.ok(tel, 'Missing Metro Telheiras');
  const nearRes = queryNearbyResidentialBuildings(tel.x, tel.y, 1200);
  const nearShops = nearRes.filter((b) => b.hasGroundShop);
  const nearTrees = queryNearbyOsmStreetTrees(tel.x, tel.y, 1200);
  const nearLamps = queryNearbyOsmStreetLamps(tel.x, tel.y, 1200);
  const nearProps = queryNearbyOsmStreetProps(tel.x, tel.y, 1200);
  assert.ok(nearRes.length >= 35, `Telheiras must be densely built (>= 35 blocks within 1200u), got ${nearRes.length}`);
  assert.ok(nearShops.length >= 15, `Telheiras must have vibrant ground-floor commercial shops, got ${nearShops.length}`);
  assert.ok(nearTrees.length >= 25, `Telheiras must have >= 25 roadside trees, got ${nearTrees.length}`);
  assert.ok(nearLamps.length >= 20, `Telheiras must have >= 20 streetlamps, got ${nearLamps.length}`);
  assert.ok(nearProps.length >= 5, `Telheiras must have >= 5 sidewalk props (esplanadas/quiosques), got ${nearProps.length}`);

  const engine = new MemoriesGameEngine();
  const state = engine.getState();
  engine.teleportToLocation(tel.spawnOutside.x, tel.spawnOutside.y, { label: 'Telheiras' });
  engine.tick(0.1, { x: 0, y: 0 });
  assert.ok(state.localWalkers.length >= 8, `Expected >= 8 local walkers strolling in Telheiras, got ${state.localWalkers.length}`);
  for (const w of state.localWalkers) {
    assert.equal(isOverworldPositionValid(w.x, w.y), true, `Local walker ${w.id} in Telheiras must stand on valid sidewalk`);
  }
  assert.equal(state.localTraffic.length, 0, 'Tiny local cars must be removed');

  // 3) Both 3D Street View and 2D Overhead View render dense Telheiras cleanly without throwing
  const noop = () => {};
  const grad = { addColorStop: noop };
  const mockCtx = new Proxy(
    {
      measureText: (txt) => ({ width: String(txt).length * 7 }),
      createLinearGradient: () => grad,
      createRadialGradient: () => grad,
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
    },
    { get: (t, k) => (k in t ? t[k] : noop), set: () => true }
  );
  const fullRenderer = new LisboaCanvasRenderer({ width: 960, height: 540, getContext: () => mockCtx });
  state.viewMode = 'street3d';
  assert.doesNotThrow(() => fullRenderer.render(state, null, 1.2));
  state.viewMode = 'overhead';
  assert.doesNotThrow(() => fullRenderer.render(state, null, 1.2));
});

test('Road-following transit & smooth streets: all 9 Carris bus & tram routes stay strictly on drivable OSM roads (never on pavements)', () => {
  // 1) Zero acute fold-back hairpin vertices remain in OSM_ROADS
  let acuteCount = 0;
  for (const r of OSM_ROADS) {
    for (let i = 1; i < r.pts.length - 1; i += 1) {
      const ax = r.pts[i][0] - r.pts[i - 1][0];
      const ay = r.pts[i][1] - r.pts[i - 1][1];
      const bx = r.pts[i + 1][0] - r.pts[i][0];
      const by = r.pts[i + 1][1] - r.pts[i][1];
      const la = Math.hypot(ax, ay);
      const lb = Math.hypot(bx, by);
      if (la > 0.01 && lb > 0.01 && (ax * bx + ay * by) / (la * lb) < -0.82) {
        acuteCount += 1;
      }
    }
  }
  assert.equal(acuteCount, 0, `Expected 0 acute hairpin spikes (< -0.82) in OSM_ROADS, got ${acuteCount}`);

  // Spatial bucket over drivable (non-pedestrian) OSM road segments for fast centerline verification
  const CELL = 400;
  const grid = new Map();
  for (const r of OSM_ROADS) {
    if (r.hw === 'pedestrian') continue;
    const hw = (r.w || 42) * 0.5;
    for (let i = 0; i < r.pts.length - 1; i += 1) {
      const s = { x0: r.pts[i][0], y0: r.pts[i][1], x1: r.pts[i + 1][0], y1: r.pts[i + 1][1], hw };
      const gx0 = Math.floor((Math.min(s.x0, s.x1) - 60) / CELL);
      const gx1 = Math.floor((Math.max(s.x0, s.x1) + 60) / CELL);
      const gy0 = Math.floor((Math.min(s.y0, s.y1) - 60) / CELL);
      const gy1 = Math.floor((Math.max(s.y0, s.y1) + 60) / CELL);
      for (let gx = gx0; gx <= gx1; gx += 1) {
        for (let gy = gy0; gy <= gy1; gy += 1) {
          const k = `${gx},${gy}`;
          let b = grid.get(k);
          if (!b) {
            b = [];
            grid.set(k, b);
          }
          b.push(s);
        }
      }
    }
  }
  const nearestDrivable = (px, py) => {
    const bucket = grid.get(`${Math.floor(px / CELL)},${Math.floor(py / CELL)}`) || [];
    let bestD = Infinity;
    let bestHW = 0;
    for (let i = 0; i < bucket.length; i += 1) {
      const s = bucket[i];
      const p = pointToSegmentProjection(px, py, s.x0, s.y0, s.x1, s.y1);
      if (p.dist < bestD) {
        bestD = p.dist;
        bestHW = s.hw;
      }
    }
    return { dist: bestD, halfW: bestHW };
  };

  // 2) Every routed waypoint & segment midpoint across all 9 Carris lines hugs a drivable OSM road
  for (const line of TRANSIT_LINES) {
    const wps = line.waypoints;
    const segCount = line.loopType === 'cycle' ? wps.length : wps.length - 1;
    for (let i = 0; i < segCount; i += 1) {
      const a = wps[i];
      const b = wps[(i + 1) % wps.length];
      const da = nearestDrivable(a.x, a.y);
      assert.ok(da.dist <= 22, `${line.id} wp[${i}] (${a.x},${a.y}) drifted ${da.dist.toFixed(1)}u from nearest drivable OSM road`);
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const dm = nearestDrivable(mx, my);
      assert.ok(dm.dist <= 22, `${line.id} seg[${i}] midpoint drifted ${dm.dist.toFixed(1)}u from nearest drivable OSM road`);
    }
  }

  // 3) Live simulation: stepping all 9 buses & trams keeps every vehicle inside a drivable carriageway (never on pavements!)
  const eng = new MemoriesGameEngine();
  const st = eng.getState();
  st.player.x = -8000;
  st.player.y = -8000;
  for (const v of st.vehicles) v.dwellRemaining = 0;
  for (let tick = 0; tick < 60; tick += 1) {
    eng.tick(0.05, { x: 0, y: 0 });
    for (const v of st.vehicles) {
      const d = nearestDrivable(v.x, v.y);
      const { halfWidth } = getVehicleDimensions(v);
      assert.ok(
        d.dist + halfWidth <= d.halfW + 3,
        `${v.id} at tick ${tick} (${v.x.toFixed(1)},${v.y.toFixed(1)}) overhung pavement: dist=${d.dist.toFixed(1)} + hw=${halfWidth} > roadHW=${d.halfW} + 3`
      );
    }
  }
});

test('Monotonic 3D growth for restaurant umbrellas & props, Cais do Sodre cobblestone sidewalk, and zero sidewalk transit freeze', () => {
  // 1) Monotonic growth of esplanada restaurant umbrella, summer-parasol, and street tree as camera walks closer
  const renderer = new LisboaStreetView3DRenderer(960, 540);
  const measureDrawSpan = (drawFn) => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const recPt = (x, y) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    };
    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      globalAlpha: 1,
      save() {},
      restore() {},
      beginPath() {},
      closePath() {},
      fill() {},
      stroke() {},
      moveTo(x, y) { recPt(x, y); },
      lineTo(x, y) { recPt(x, y); },
      quadraticCurveTo(cx, cy, x, y) { recPt(cx, cy); recPt(x, y); },
      arc(x, y, r) { recPt(x - r, y - r); recPt(x + r, y + r); },
      ellipse(x, y, rx, ry) { recPt(x - rx, y - ry); recPt(x + rx, y + ry); },
      fillRect(x, y, w, h) { recPt(x, y); recPt(x + w, y + h); }
    };
    drawFn(mockCtx);
    return { w: maxX - minX, h: maxY - minY };
  };

  const propX = 0;
  const propY = 0;
  const baseGz = getTerrainElevation(propX, propY);
  const dists = [300, 180, 90, 45];

  const makeCam = (d) => ({
    camX: propX,
    camY: propY + d,
    camZ: baseGz + 34,
    groundZ: baseGz,
    yaw: -Math.PI * 0.5,
    pitch: 0,
    fx: 0,
    fy: -1,
    rx: 1,
    ry: 0,
    horizonY: 540 * 0.48
  });

  const esplanadaSpans = dists.map((d) =>
    measureDrawSpan((ctx) => renderer.drawStreetProp3D(ctx, makeCam(d), { type: 'esplanada', x: propX, y: propY, color: '#1b4d89' }, false))
  );
  const parasolSpans = dists.map((d) =>
    measureDrawSpan((ctx) => renderer.drawSeasonalProp3D(ctx, makeCam(d), { type: 'summer-parasol', x: propX, y: propY, color: '#0284c7' }, false, 0))
  );
  const treeSpans = dists.map((d) =>
    measureDrawSpan((ctx) => renderer.drawTree3D(ctx, makeCam(d), { x: propX, y: propY, c: '#7a58ab', highlight: '#b796e6' }, false))
  );

  for (let i = 1; i < dists.length; i += 1) {
    assert.ok(
      esplanadaSpans[i].w > esplanadaSpans[i - 1].w && esplanadaSpans[i].h > esplanadaSpans[i - 1].h,
      `Esplanada umbrella must grow strictly as camera moves ${dists[i - 1]}u -> ${dists[i]}u: prev=${JSON.stringify(esplanadaSpans[i - 1])} cur=${JSON.stringify(esplanadaSpans[i])}`
    );
    assert.ok(
      parasolSpans[i].w > parasolSpans[i - 1].w && parasolSpans[i].h > parasolSpans[i - 1].h,
      `Summer parasol must grow strictly as camera moves ${dists[i - 1]}u -> ${dists[i]}u: prev=${JSON.stringify(parasolSpans[i - 1])} cur=${JSON.stringify(parasolSpans[i])}`
    );
    assert.ok(
      treeSpans[i].w > treeSpans[i - 1].w && treeSpans[i].h > treeSpans[i - 1].h,
      `Street tree must grow strictly as camera moves ${dists[i - 1]}u -> ${dists[i]}u: prev=${JSON.stringify(treeSpans[i - 1])} cur=${JSON.stringify(treeSpans[i])}`
    );
  }

  // 2) Cais do Sodre sidewalk renders classic bright Lisbon calcada cobblestones (NOT solid black!)
  const prevDocument = globalThis.document;
  let capturedU32 = null;
  const mockCanvasW = 320;
  const mockCanvasH = 180;
  globalThis.document = {
    createElement() {
      return {
        width: mockCanvasW,
        height: mockCanvasH,
        getContext() {
          return {
            createImageData(w, h) {
              const data = new Uint8ClampedArray(w * h * 4);
              return { data, width: w, height: h };
            },
            putImageData(img) {
              capturedU32 = new Uint32Array(img.data.buffer);
            }
          };
        }
      };
    }
  };
  try {
    const caisRenderer = new LisboaStreetView3DRenderer(mockCanvasW, mockCanvasH);
    const cais = ALL_METRO_STATIONS.find((s) => s.id === 'metro-cais-sodre');
    assert.ok(cais, 'Expected metro-cais-sodre station');
    const caisGz = getTerrainElevation(cais.x, cais.y);
    const caisCam = {
      camX: cais.x,
      camY: cais.y,
      camZ: caisGz + 34,
      groundZ: caisGz,
      yaw: 0,
      pitch: 0,
      fx: 1,
      fy: 0,
      rx: 0,
      ry: 1,
      horizonY: mockCanvasH * 0.48
    };
    const drawCtx = { drawImage() {} };
    const ok = caisRenderer.renderPerspectiveCalcadaGround(drawCtx, caisCam, caisCam.horizonY, false, false, 0, false);
    assert.equal(ok, true);
    assert.ok(capturedU32);
    let brightPixels = 0;
    let totalOpaque = 0;
    for (let y = Math.floor(mockCanvasH * 0.65); y < mockCanvasH; y += 1) {
      for (let x = 0; x < mockCanvasW; x += 2) {
        const px = capturedU32[y * mockCanvasW + x];
        const a = (px >>> 24) & 0xff;
        if (a < 200) continue;
        totalOpaque += 1;
        const r = px & 0xff;
        const g = (px >>> 8) & 0xff;
        const b = (px >>> 16) & 0xff;
        if ((r + g + b) / 3 >= 160) brightPixels += 1;
      }
    }
    assert.ok(totalOpaque > 1000, `Expected solid ground pixels near Cais do Sodre (got ${totalOpaque})`);
    const brightRatio = brightPixels / totalOpaque;
    assert.ok(
      brightRatio >= 0.35,
      `Cais do Sodre sidewalk must show bright cream limestone cobblestones, not black (brightRatio=${brightRatio.toFixed(3)})`
    );
  } finally {
    globalThis.document = prevDocument;
  }

  // 3) Sidewalk pedestrian standing next to a bus lane never freezes traffic; stepping into the lane brakes safely!
  const eng = new MemoriesGameEngine();
  const st = eng.getState();
  const bus = st.vehicles.find((v) => v.mode === 'bus');
  const line = TRANSIT_LINES.find((l) => l.id === bus.id);
  for (const v of st.vehicles) {
    if (v.id !== bus.id) v.dwellRemaining = 999;
  }
  bus.dwellRemaining = 0;
  // Find a sidewalk point ~20-34u lateral to bus's forward trajectory (close enough to trigger old unguarded lookahead, outside lane!)
  const h = bus.heading || 0;
  const rx = -Math.sin(h);
  const ry = Math.cos(h);
  const fx = Math.cos(h);
  const fy = Math.sin(h);
  let sidewalkPt = null;
  for (let lat = 30; lat <= 48; lat += 2) {
    for (const side of [1, -1]) {
      const tx = bus.x + fx * 35 + rx * side * lat;
      const ty = bus.y + fy * 35 + ry * side * lat;
      if (!isPointInVehicleLane(tx, ty)) {
        sidewalkPt = { x: tx, y: ty };
        break;
      }
    }
    if (sidewalkPt) break;
  }
  assert.ok(sidewalkPt, 'Expected sidewalk test point adjacent to bus path');
  st.player.x = sidewalkPt.x;
  st.player.y = sidewalkPt.y;
  const bx0 = bus.x;
  const by0 = bus.y;
  eng.tick(0.05, { x: 0, y: 0 });
  assert.ok(
    Math.hypot(bus.x - bx0, bus.y - by0) > 0.5 && !bus.yielding,
    `Bus ${bus.id} must NOT freeze when pedestrian stands safely off-lane on sidewalk`
  );
  // Now step directly onto the bus's forward lane: bus MUST yield safely with zero collision!
  st.player.x = bus.x + fx * 48;
  st.player.y = bus.y + fy * 48;
  eng.tick(0.05, { x: 0, y: 0 });
  assert.equal(bus.yielding, true, `Bus ${bus.id} must yield when pedestrian stands directly in its lane`);
  assert.equal(bus.yieldReason, 'pedestrian');
});

test('Incremental local walker persistence (no sudden disappearing humans) & hill-crest terrain occlusion', () => {
  // 1) Local walkers persist smoothly across the old 460u chunk wipe threshold and only prune beyond 900u
  const eng = new MemoriesGameEngine();
  const st = eng.getState();
  const startX = st.player.x;
  const startY = st.player.y;
  eng.syncLocalNeighborhoodLife(true);
  assert.ok(st.localWalkers.length >= 6, 'Expected initial local walkers');

  // Pick a walker close to the player and shift player 500u in the direction that keeps the walker within 850u
  const keepTarget = st.localWalkers.reduce((best, w) => {
    const d = Math.hypot(w.x - startX, w.y - startY);
    const bestD = best ? Math.hypot(best.x - startX, best.y - startY) : Infinity;
    return d < bestD ? w : best;
  }, null);
  assert.ok(keepTarget, 'Expected nearby walker to track');
  const dx = keepTarget.x - startX;
  const dy = keepTarget.y - startY;
  const dLen = Math.hypot(dx, dy) || 1;
  // Move player 500u along the vector from start toward keepTarget so distance to keepTarget stays well under 900u
  // while distance from old anchor (500u) exceeds both the old 460u wipe threshold and new 240u stream threshold!
  st.player.x = startX + (dx / dLen) * 500;
  st.player.y = startY + (dy / dLen) * 500;
  const distToKept = Math.hypot(keepTarget.x - st.player.x, keepTarget.y - st.player.y);
  assert.ok(distToKept <= 850, `Expected tracked walker within 850u (got ${distToKept.toFixed(1)})`);

  // Also inject a far walker (> 950u away) that SHOULD be pruned cleanly
  st.localWalkers.push({
    id: 'local-w-far-test',
    name: 'Far Local',
    x: st.player.x + 1200,
    y: st.player.y + 1200,
    x0: st.player.x + 1200,
    y0: st.player.y + 1200,
    x1: st.player.x + 1220,
    y1: st.player.y + 1200,
    t: 0,
    dir: 1,
    speed: 15,
    walkPhase: 0,
    isMoving: false
  });

  eng.syncLocalNeighborhoodLife(false);
  assert.ok(
    st.localWalkers.some((w) => w.id === keepTarget.id),
    `Visible walker ${keepTarget.id} must NOT suddenly disappear when player walks 500u`
  );
  assert.equal(
    st.localWalkers.some((w) => w.id === 'local-w-far-test'),
    false,
    'Distant walker > 900u away must be pruned cleanly'
  );

  // 2) Hill-crest terrain occlusion at Quiosque de Sao Pedro looking NW toward Bairro Alto ridge
  const prevDocument = globalThis.document;
  const mockW = 460;
  const mockH = 280;
  globalThis.document = {
    createElement() {
      return {
        width: mockW,
        height: mockH,
        getContext() {
          return {
            createImageData(w, h) {
              return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
            },
            putImageData() {}
          };
        }
      };
    }
  };
  try {
    const q = VENUES.find((v) => v.id === 'quiosque-sao-pedro');
    assert.ok(q, 'Expected quiosque-sao-pedro venue');
    const r = new LisboaStreetView3DRenderer(mockW, mockH);
    const camZ = getTerrainElevation(q.spawnOutside.x, q.spawnOutside.y) * 0.62 + 34;
    const yaw = -2.35;
    const cam = {
      camX: q.spawnOutside.x,
      camY: q.spawnOutside.y,
      camZ,
      groundZ: getTerrainElevation(q.spawnOutside.x, q.spawnOutside.y) * 0.62,
      yaw,
      pitch: -0.22,
      fx: Math.cos(yaw),
      fy: Math.sin(yaw),
      rx: -Math.sin(yaw),
      ry: Math.cos(yaw),
      horizonY: mockH * 0.48 - 0.22 * r.focal * 0.65
    };
    const ok = r.renderPerspectiveCalcadaGround({ drawImage() {} }, cam, cam.horizonY, false, false, 0, false);
    assert.equal(ok, true);
    assert.equal(r.terrainHorizonReady, true, 'terrainHorizonReady must be set after ground render');

    // Valley point ~1000u NW behind the Bairro Alto crest must be strictly occluded (hillY < basePt.y - 10)
    const valleyX = cam.camX + cam.fx * 1000;
    const valleyY = cam.camY + cam.fy * 1000;
    const valleyGz = getTerrainElevation(valleyX, valleyY) * 0.62;
    const valleyPt = r.projectWorldPt(cam, valleyX, valleyY, valleyGz);
    assert.ok(valleyPt && valleyPt.cz > 800);
    const valleyHillY = r.getTerrainOccluderY(valleyPt.x, valleyPt.cz);
    assert.ok(
      valleyHillY < valleyPt.y - 10,
      `Valley point behind Bairro Alto crest must be occluded: hillY=${valleyHillY.toFixed(1)}, basePt.y=${valleyPt.y.toFixed(1)}`
    );

    // Point sitting ON the crest (~350u NW) must NOT be falsely occluded
    const crestX = cam.camX + cam.fx * 350;
    const crestY = cam.camY + cam.fy * 350;
    const crestGz = getTerrainElevation(crestX, crestY) * 0.62;
    const crestPt = r.projectWorldPt(cam, crestX, crestY, crestGz);
    assert.ok(crestPt && crestPt.cz > 300);
    const crestHillY = r.getTerrainOccluderY(crestPt.x, crestPt.cz);
    assert.ok(
      crestHillY >= crestPt.y - 4,
      `Point ON the Bairro Alto crest must stay visible: hillY=${crestHillY.toFixed(1)}, basePt.y=${crestPt.y.toFixed(1)}`
    );
  } finally {
    globalThis.document = prevDocument;
  }
});

test('Zero floating trees, lamps, props, or benches across water, buildings, and vehicle lanes', () => {
  const assertClean = (label, arr, getXY = (o) => [o.x, o.y]) => {
    for (let i = 0; i < arr.length; i += 1) {
      const [x, y] = getXY(arr[i]);
      assert.equal(isPointInTagusRiver(x, y, 4), false, `${label}[${i}] (${x},${y}) is inside Tagus water`);
      assert.equal(isOverworldPositionValid(x, y, 2), true, `${label}[${i}] (${x},${y}) overlaps a building or exits world bounds`);
      assert.equal(isPointInVehicleLane(x, y), false, `${label}[${i}] (${x},${y}) stands inside a vehicle lane`);
    }
  };
  assertClean('STREET_TREES', STREET_TREES);
  assertClean('STREET_LAMPS', STREET_LAMPS);
  assertClean('OSM_STREET_TREES', OSM_STREET_TREES);
  assertClean('OSM_STREET_LAMPS', OSM_STREET_LAMPS);
  assertClean('OSM_STREET_PROPS', OSM_STREET_PROPS);
  assertClean('RIVERSIDE_BENCHES', RIVERSIDE_BENCHES);

  for (const s of OUTER_LISBOA_PARK_STRUCTURES) {
    const cx = s.w ? s.x + s.w * 0.5 : s.x;
    const cy = s.h ? s.y + s.h * 0.5 : s.y;
    assert.equal(isPointInTagusRiver(cx, cy, 4), false, `Outer park structure ${s.id} (${cx},${cy}) is inside Tagus water`);
  }
});

test('Seated dining renders single realistic meal on 3D tabletop with zero duplicate side/bottom tray overlay', async () => {
  const { interior3dMethods } = await import('../src/render/scenes3d/interior3d.js');
  const mockCtxCounter = () => {
    let draws = 0;
    const bump = () => { draws += 1; };
    const ctx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      save() {},
      restore() {},
      translate() {},
      scale() {},
      clearRect() {},
      setLineDash() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      arcTo() {},
      quadraticCurveTo() {},
      bezierCurveTo() {},
      arc() {},
      ellipse() {},
      rect() {},
      clip() {},
      createLinearGradient() { return { addColorStop() {} }; },
      createRadialGradient() { return { addColorStop() {} }; },
      measureText(t) { return { width: String(t || '').length * 6 }; },
      fill: bump,
      stroke: bump,
      fillRect: bump,
      strokeRect: bump,
      fillText: bump,
      drawImage: bump,
      getDraws() { return draws; }
    };
    return ctx;
  };

  const eng = new MemoriesGameEngine();
  const st = eng.getState();

  // 1) Food order inside Tasca do Fado
  assert.equal(eng.enterVenue('tasca-do-fado').ok, true);
  assert.equal(eng.purchaseVenueItem('item-caldo-verde').ok, true);
  eng.markSeatedMealServed(st.spokenDialogue.seq);
  assert.equal(st.seatedDining.served, true);

  const foodOverlayCtx = mockCtxCounter();
  const overlayHost = { viewWidth: 920, viewHeight: 560 };
  interior3dMethods.drawIndoorActionOutcome3D.call(
    overlayHost,
    foodOverlayCtx,
    st,
    VENUES.find((v) => v.id === 'tasca-do-fado'),
    null,
    st.seatedDining,
    null,
    0
  );
  assert.equal(foodOverlayCtx.getDraws(), 0, 'Duplicate side/bottom tray overlay must emit 0 draws for served food orders');

  // 2) Drink order inside Cafe A Brasileira
  assert.equal(eng.exitVenue().ok, true);
  assert.equal(eng.enterVenue('cafe-do-poeta').ok, true);
  assert.equal(eng.purchaseVenueItem('item-galao-bolo').ok, true);
  eng.markSeatedMealServed(st.spokenDialogue.seq);
  assert.equal(st.seatedDining.served, true);

  const drinkOverlayCtx = mockCtxCounter();
  interior3dMethods.drawIndoorActionOutcome3D.call(
    overlayHost,
    drinkOverlayCtx,
    st,
    VENUES.find((v) => v.id === 'cafe-do-poeta'),
    null,
    st.seatedDining,
    null,
    0
  );
  assert.equal(drinkOverlayCtx.getDraws(), 0, 'Duplicate side/bottom tray overlay must emit 0 draws for served drink orders');

  // 3) Full 3D interior render draws the single meal directly on the 3D dining table cleanly
  const fullCtx = mockCtxCounter();
  const renderer = new LisboaCanvasRenderer({
    width: 920,
    height: 560,
    getContext() { return fullCtx; }
  });
  renderer.render(st, eng.getNearbyInteraction(), 0.25);
  assert.ok(fullCtx.getDraws() > 100, `Expected full 3D interior dining render (got ${fullCtx.getDraws()} draws)`);
});

test('Food & drink classification accuracy and realistic plate/cup/glass/bottle/can rendering', async () => {
  const art = await import('../src/render/scenes3d/foodAndDrinkArt.js');
  const drawRR = (ctx, x, y, w, h) => { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.closePath(); };
  const makeCounter = () => {
    let draws = 0;
    const bump = () => { draws += 1; };
    return {
      fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'round', font: '', textAlign: 'left',
      save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, arc() {}, ellipse() {}, rect() {},
      createLinearGradient() { return { addColorStop() {} }; },
      createRadialGradient() { return { addColorStop() {} }; },
      fill: bump, stroke: bump, fillRect: bump, strokeRect: bump, fillText: bump,
      getDraws() { return draws; }
    };
  };

  // 1) Accurate classification including cans, bottles, aeropuerto passionfruit fix, frango & conserva
  assert.equal(art.classifyDrink({ itemId: 'item-site-pingo-doce-almirante-reis-sumol-ananas', itemName: 'Lata de Sumol Ananas Fresco' }), 'can-sumol');
  assert.equal(art.classifyDrink({ itemId: 'item-site-continente-bom-dia-avenidas-agua-castelo-limao', itemName: 'Agua das Pedras com Limao' }), 'bottle-agua-pedras');
  assert.equal(art.classifyDrink({ itemId: 'item-site-minipreco-estrela-santos-compal-pessego', itemName: 'Sumo Compal Classico Pessego' }), 'bottle-compal');
  assert.equal(art.classifyDrink({ itemId: 'item-aeroporto-maracuja-glass', itemName: 'Sumo Natural de Maracuja dos Acores' }), 'juice-cocktail');
  assert.equal(art.classifyDrink({ itemId: 'item-porto-tawny-glass', itemName: 'Calice de Vinho do Porto Tawny' }), 'porto');

  assert.equal(art.classifyDish({ itemId: 'item-site-pingo-doce-almirante-reis-comida-fresca-box', itemName: 'Comida Fresca Frango Assado Box' }), 'frango-assado');
  assert.equal(art.classifyDish({ itemId: 'item-site-minipreco-estrela-santos-sardinhas-tomate', itemName: 'Conserva de Sardinhas & Pao de Agua' }), 'conserva-sardinhas');
  assert.equal(art.classifyDish({ itemId: 'item-pao-mafra', itemName: 'Pao de Mafra (Country Loaf)' }), 'bread-savory');
  assert.equal(art.classifyDish({ itemId: 'item-travesseiro', itemName: 'Travesseiro de Amendoa' }), 'pastry-coffee');

  // 2) Every drink & dish sample renders richly with > 15 draw primitives and zero errors
  const drinks = [
    { itemId: 'item-sumol', itemName: 'Lata de Sumol Ananas Fresco' },
    { itemId: 'item-agua', itemName: 'Agua das Pedras com Limao' },
    { itemId: 'item-compal', itemName: 'Sumo Compal Classico Pessego' },
    { itemId: 'item-espumante', itemName: 'Flute de Espumante Bruto' },
    { itemId: 'item-vinho-verde', itemName: 'Copo de Vinho Verde' },
    { itemId: 'item-vinho-tinto', itemName: 'Copo de Vinho Tinto' },
    { itemId: 'item-porto', itemName: 'Calice de Vinho do Porto' },
    { itemId: 'item-sangria', itemName: 'Sangria de Frutos Tintos' },
    { itemId: 'item-imperial', itemName: 'Imperial Fresquinha' },
    { itemId: 'item-ginjinha', itemName: 'Ginjinha em Copo de Chocolate' },
    { itemId: 'item-galao', itemName: 'Galao Quente' },
    { itemId: 'item-bica', itemName: 'Bica Espresso' },
    { itemId: 'item-mazagran', itemName: 'Mazagran de Cafe' },
    { itemId: 'item-cha', itemName: 'Lemon Verbena Tea' },
    { itemId: 'item-aeroporto-maracuja-glass', itemName: 'Sumo Natural de Maracuja dos Acores' },
    { itemId: 'item-caipirinha', itemName: 'Caipirinha do Bairro Alto' }
  ];
  for (const d of drinks) {
    const ctx = makeCounter();
    art.drawRealisticDrinkForeground(ctx, { ...d, servingType: 'glass' }, 0, 0, 0.5, drawRR);
    assert.ok(ctx.getDraws() >= 10, `Drink ${d.itemName} drew too few primitives (${ctx.getDraws()})`);
    const tCtx = makeCounter();
    art.drawRealisticTabletopMeal3D(tCtx, { ...d, servingType: 'glass' }, { x: 100, y: 100 }, 16, 0.5, drawRR);
    assert.ok(tCtx.getDraws() >= 3, `Tabletop drink ${d.itemName} drew too few primitives`);
  }

  const dishes = [
    { itemId: 'item-frango', itemName: 'Comida Fresca Frango Assado Box' },
    { itemId: 'item-conserva', itemName: 'Conserva de Sardinhas & Pao de Agua' },
    { itemId: 'item-bife-frigideira', itemName: 'Bife na Frigideira' },
    { itemId: 'item-bitoque', itemName: 'Bitoque de Vaca' },
    { itemId: 'item-gambas', itemName: 'Gambas ao Alhinho' },
    { itemId: 'item-sardinhas', itemName: 'Sardinhas Assadas' },
    { itemId: 'item-robalo', itemName: 'Robalo Grelhado' },
    { itemId: 'item-polvo', itemName: 'Polvo a Lagareiro' },
    { itemId: 'item-caldo-verde', itemName: 'Caldo Verde & Broa' },
    { itemId: 'item-pasteis-bacalhau', itemName: 'Pasteis de Bacalhau' },
    { itemId: 'item-bacalhau-bras', itemName: 'Bacalhau a Bras' },
    { itemId: 'item-burger', itemName: 'Legendary Lisboa Burger & Fries' },
    { itemId: 'item-bifana-sumol', itemName: 'Food Court Bifana & Sumol' },
    { itemId: 'item-prego', itemName: 'Prego no Prato' },
    { itemId: 'item-tosta', itemName: 'Tosta Mista' },
    { itemId: 'item-pao-mafra', itemName: 'Pao de Mafra (Country Loaf)' },
    { itemId: 'item-pao-chourico', itemName: 'Pao com Chourico' },
    { itemId: 'item-empada', itemName: 'Empadas de Pato' },
    { itemId: 'item-folhado', itemName: 'Folhado de Queijo da Serra' },
    { itemId: 'item-quiche', itemName: 'Quiche de Espinafres' },
    { itemId: 'item-croquete', itemName: 'Croquetes de Vitela' },
    { itemId: 'item-salada', itemName: 'Salada de Tomate' },
    { itemId: 'item-arroz-doce', itemName: 'Arroz Doce com Canela' },
    { itemId: 'item-gelado', itemName: 'Freeze-Dried Astronaut Ice Cream' },
    { itemId: 'item-travesseiro', itemName: 'Travesseiro de Amendoa' },
    { itemId: 'item-tarte', itemName: 'Tarte de Amendoa & Bola de Berlim' },
    { itemId: 'item-queijada', itemName: 'Queijada de Canela' },
    { itemId: 'item-nata', itemName: 'Bica & Pastel de Nata' },
    { itemId: 'item-lemonade', itemName: 'Seaside Pastel & Lemonade' }
  ];
  const mockVenue = { interiorTheme: { layout: 'restaurant' } };
  for (const d of dishes) {
    const ctx = makeCounter();
    art.drawRealisticFoodForeground(ctx, mockVenue, { ...d, servingType: 'plate' }, 0, 0, 0.5, drawRR);
    assert.ok(ctx.getDraws() >= 15, `Dish ${d.itemName} drew too few primitives (${ctx.getDraws()})`);
    const tCtx = makeCounter();
    art.drawRealisticTabletopMeal3D(tCtx, { ...d, servingType: 'plate' }, { x: 100, y: 100 }, 16, 0.5, drawRR);
    assert.ok(tCtx.getDraws() >= 3, `Tabletop dish ${d.itemName} drew too few primitives`);
  }
});

test('Casa da Rosa back-to-back orders never emit Saude toast and always serve food even if interrupted', async () => {
  const { LisboaSoundEngine } = await import('../src/audio.js');
  const eng = new MemoriesGameEngine();
  const state = eng.getState();
  eng.globalTransitSynced = true;

  assert.equal(eng.enterVenue('casa-da-rosa').ok, true);

  const items = ['item-pao-mafra', 'item-pao-chourico', 'item-padaria-nata', 'item-queijada'];
  const spoken = [];
  const mockSynth = {
    getVoices: () => [{ name: 'Joana', lang: 'pt-PT' }],
    cancel: () => {},
    speak: (utt) => {
      spoken.push(utt);
    }
  };
  const audio = new LisboaSoundEngine({ speechSynth: mockSynth });
  audio.setMuted(false);

  for (let idx = 0; idx < items.length; idx += 1) {
    const itemId = items[idx];
    const prevIntentId = state.lastTransitIntent?.id || 0;
    const res = eng.purchaseVenueItem(itemId);
    assert.equal(res.ok, true, `Order ${idx + 1} (${itemId}) must succeed`);
    assert.notEqual(
      state.lastTransitIntent?.action,
      'cafe-toast',
      `Order ${idx + 1} (${itemId}) must NOT emit cafe-toast`
    );
    assert.equal(
      state.lastTransitIntent?.id || 0,
      prevIntentId,
      `Order ${idx + 1} (${itemId}) must NOT emit any transit intent`
    );
    assert.notEqual(
      state.player.emoteText,
      'Saude!',
      `Order ${idx + 1} (${itemId}) must NOT overwrite order emote with Saude!`
    );
    assert.ok(state.seatedDining, `Order ${idx + 1} (${itemId}) must create seatedDining`);
    assert.equal(state.seatedDining.active, true);
    assert.equal(state.seatedDining.itemId, itemId);
    assert.equal(state.seatedDining.served, false, `Order ${idx + 1} (${itemId}) waits for dialogue`);

    const orderSeq = state.spokenDialogue.seq;
    const orderEmoteBefore = state.player.emoteText;
    let cancelled = false;
    const started = audio.speakConversation(state.spokenDialogue.turns, {
      onComplete: () => {
        eng.markSeatedMealServed(orderSeq);
      },
      onCancel: () => {
        cancelled = true;
        eng.setSeatedMealFallbackDelay(orderSeq, 1.0);
      }
    });
    assert.equal(started, true);
    assert.equal(audio.isConversationActive(), true);

    if (idx === 1) {
      // Simulate incoming remote cafeToast while Pao com Chourico is awaiting waiter dialogue
      eng.syncGlobalTransit({
        cafeToast: {
          id: 901,
          locationKey: 'venue:casa-da-rosa',
          locationName: 'Casa da Rosa - Padaria',
          speakerName: 'Companion',
          itemName: 'Pao com Chourico',
          text: 'Saude! Um brinde a Lisboa at Casa da Rosa - Padaria!'
        }
      });
      assert.equal(
        state.player.emoteText,
        orderEmoteBefore,
        'Incoming remote cafeToast must NOT overwrite player order emote while waiting for food'
      );
      assert.notEqual(state.player.emoteText, 'Saude!');
    }

    if (idx === 3) {
      // Simulate an explicit priority speech interruption during Queijada de Canela dialogue
      assert.equal(audio.speakPortuguese('Ola!', { priority: true, voiceSeed: 1 }), true);
      assert.equal(cancelled, true, 'onCancel must fire when priority speech interrupts an active conversation');
      assert.equal(audio.isConversationActive(), false);
      assert.ok(
        state.seatedDining.serveDelaySec <= 1.0,
        `Expected serveDelaySec <= 1.0 after cancellation, got ${state.seatedDining.serveDelaySec}`
      );
      for (let t = 0; t < 24; t += 1) eng.tick(0.05, { x: 0, y: 0 });
      assert.equal(state.seatedDining.served, true, 'Queijada de Canela must still be served promptly after interruption');
    } else {
      // Walk all 3 dialogue turns cleanly to completion
      const startLen = spoken.length;
      spoken[startLen - 1].onend?.();
      await new Promise((r) => setTimeout(r, 290));
      spoken[startLen].onend?.();
      await new Promise((r) => setTimeout(r, 270));
      spoken[startLen + 1].onend?.();
      assert.equal(audio.isConversationActive(), false);
      assert.equal(state.seatedDining.served, true, `Order ${idx + 1} (${itemId}) must transition to served === true`);
    }
  }

  audio.dispose();
});

test('Hard Rock Cafe Lisboa (1951 Cinema Condes): south Restauradores doorway, exterior facade, interior hall & dining', () => {
  const venue = findEnterableVenueById('site-hard-rock-restauradores');
  assert.ok(venue, 'Hard Rock Cafe Lisboa venue must exist');
  assert.equal(venue.doorSide, 'south', 'Entrance must face south toward Praca dos Restauradores');
  assert.equal(venue.skylineStyle, 'hard-rock-condes', 'Hard Rock Cafe must use dedicated Cinema Condes facade style');
  assert.equal(venue.interiorTheme?.hardRockCondes, true, 'Hard Rock Cafe must use dedicated Cinema Condes interior theme');

  const sp = venue.spawnOutside;
  assert.equal(isOverworldPositionValid(sp.x, sp.y), true, 'Hard Rock spawnOutside must be walkable');
  assert.equal(isPointInVehicleLane(sp.x, sp.y), false, 'Hard Rock spawnOutside must be clear of vehicle lanes');

  const eng = new MemoriesGameEngine();
  const state = eng.getState();
  eng.teleportToLocation(sp.x, sp.y, { lookAtX: venue.doorX, lookAtY: venue.doorY });
  const nearby = eng.getNearbyInteraction();
  assert.equal(nearby?.type, 'venue');
  assert.equal(nearby?.id, 'site-hard-rock-restauradores');

  const makeMockCtx = () => {
    let draws = 0;
    const bump = () => { draws += 1; };
    return {
      fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'round', font: '', textAlign: 'left', textBaseline: 'alphabetic',
      shadowColor: '', shadowBlur: 0, globalAlpha: 1,
      save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, clip() {}, clearRect: bump,
      beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {}, arc() {}, arcTo() {}, ellipse() {}, rect() {},
      setLineDash() {}, measureText(t) { return { width: String(t || '').length * 6 }; },
      createLinearGradient() { return { addColorStop() {} }; },
      createRadialGradient() { return { addColorStop() {} }; },
      fill: bump, stroke: bump, fillRect: bump, strokeRect: bump, fillText: bump,
      drawImage: bump,
      getDraws() { return draws; }
    };
  };

  // Exterior 3D Street View render facing north toward Cinema Condes facade
  const extCtx = makeMockCtx();
  const extRenderer = new LisboaCanvasRenderer({ width: 920, height: 560, getContext() { return extCtx; } });
  extRenderer.render(state, nearby, 0.5);
  assert.ok(extCtx.getDraws() > 120, `Expected rich Cinema Condes 3D exterior (got ${extCtx.getDraws()} draws)`);

  // Enter Hard Rock Cafe Lisboa & render 3D interior hall across all 4 cardinal directions
  assert.equal(eng.enterVenue('site-hard-rock-restauradores').ok, true);
  assert.equal(state.mode, 'interior');
  for (const yaw of [-Math.PI * 0.5, 0, Math.PI * 0.5, Math.PI]) {
    state.cameraYaw = yaw;
    const intCtx = makeMockCtx();
    const intRenderer = new LisboaCanvasRenderer({ width: 920, height: 560, getContext() { return intCtx; } });
    intRenderer.render(state, eng.getNearbyInteraction(), 0.5);
    assert.ok(intCtx.getDraws() > 120, `Expected rich Hard Rock 3D interior at yaw=${yaw.toFixed(2)} (got ${intCtx.getDraws()} draws)`);
  }

  // Ordering food & drink inside Hard Rock Cafe works cleanly
  assert.equal(eng.purchaseVenueItem('item-hrc-burger-plate').ok, true);
  eng.markSeatedMealServed(state.spokenDialogue.seq);
  assert.equal(state.seatedDining.served, true);
  assert.equal(eng.purchaseVenueItem('item-hrc-hurricane-glass').ok, true);
  eng.markSeatedMealServed(state.spokenDialogue.seq);
  assert.equal(state.seatedDining.served, true);
});
