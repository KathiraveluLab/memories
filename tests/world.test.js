import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_ENTERABLE_VENUES, findEnterableVenueById } from '../src/data.js';
import { LISBOA_LANDMARK_GEO_PINS } from '../src/data/lisboaGeo.js';
import { WORLD_MIN_X, WORLD_MAX_X, WORLD_MIN_Y, WATERFRONT_Y } from '../src/data/world.js';
import { isOverworldPositionValid, createInitialState } from '../src/engine/constants.js';

const venues = ALL_ENTERABLE_VENUES.filter((v) => Number.isFinite(v.x));

test('venue ids are unique', () => {
  const seen = new Set();
  const dupes = ALL_ENTERABLE_VENUES.map((v) => v.id).filter((id) => seen.has(id) || !seen.add(id));
  assert.deepEqual(dupes, []);
});

test('every map pin opens a place', () => {
  const dead = LISBOA_LANDMARK_GEO_PINS
    .filter((pin) => pin.kind !== 'santa-justa' && !findEnterableVenueById(pin.id)?.spawnOutside)
    .map((pin) => pin.id);
  assert.deepEqual(dead, []);
});

test('no two buildings overlap', () => {
  const overlaps = [];
  for (let i = 0; i < venues.length; i++) {
    for (let j = i + 1; j < venues.length; j++) {
      const a = venues[i];
      const b = venues[j];
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) {
        overlaps.push(`${a.id} / ${b.id}`);
      }
    }
  }
  assert.deepEqual(overlaps, []);
});

test('every door sits on the wall it faces', () => {
  const onWall = (v) => ({
    north: v.doorY === v.y && v.doorX >= v.x && v.doorX <= v.x + v.w,
    south: v.doorY === v.y + v.h && v.doorX >= v.x && v.doorX <= v.x + v.w,
    west: v.doorX === v.x && v.doorY >= v.y && v.doorY <= v.y + v.h,
    east: v.doorX === v.x + v.w && v.doorY >= v.y && v.doorY <= v.y + v.h
  })[v.doorSide];
  assert.deepEqual(venues.filter((v) => !onWall(v)).map((v) => v.id), []);
});

test('every venue can be reached on foot from the start', () => {
  const badSpawn = venues
    .filter((v) => !v.spawnOutside || !isOverworldPositionValid(v.spawnOutside.x, v.spawnOutside.y))
    .map((v) => v.id);
  assert.deepEqual(badSpawn, []);

  // Flood fill over a 10px grid of walkable points.
  const step = 10;
  const cols = Math.ceil((WORLD_MAX_X - WORLD_MIN_X) / step);
  const rows = Math.ceil((WATERFRONT_Y - WORLD_MIN_Y) / step);
  const cell = (x, y) => Math.round((x - WORLD_MIN_X) / step) + Math.round((y - WORLD_MIN_Y) / step) * cols;
  const reached = new Uint8Array(cols * rows);
  const { player } = createInitialState();
  const queue = [cell(player.x, player.y)];
  reached[queue[0]] = 1;

  for (let i = 0; i < queue.length; i++) {
    const cx = queue[i] % cols;
    const cy = Math.floor(queue[i] / cols);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const k = nx + ny * cols;
      if (reached[k]) continue;
      reached[k] = 2;
      if (isOverworldPositionValid(WORLD_MIN_X + nx * step, WORLD_MIN_Y + ny * step)) {
        reached[k] = 1;
        queue.push(k);
      }
    }
  }

  // A spawn counts as reached if any grid point within one cell of it was reached.
  const nearReached = ({ x, y }) => {
    for (let dx = -step; dx <= step; dx += step) {
      for (let dy = -step; dy <= step; dy += step) {
        if (reached[cell(x + dx, y + dy)] === 1) return true;
      }
    }
    return false;
  };
  assert.deepEqual(venues.filter((v) => !nearReached(v.spawnOutside)).map((v) => v.id), []);
});
