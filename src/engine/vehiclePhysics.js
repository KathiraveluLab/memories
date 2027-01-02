// Pure zero-DOM surface transit geometry & collision physics shared by both
// the single-player game engine and the authoritative LAN multiplayer server.

export const DEFAULT_PLAYER_RADIUS = 13;
export const VEHICLE_BRAKE_LOOKAHEAD = 76;

export function getVehicleDimensions(vehicleOrMode) {
  const mode = typeof vehicleOrMode === 'string' ? vehicleOrMode : vehicleOrMode?.mode;
  if (mode === 'tram') {
    return { halfLen: 30, halfWidth: 9.0 };
  }
  // Sleek realistic Carris low-floor bus (~2.5m x 12m scale) so opposing buses pass with generous clearance
  return { halfLen: 40, halfWidth: 10.5 };
}

export function getVehicleLaneOffset(lineOrId) {
  const id = typeof lineOrId === 'string' ? lineOrId : lineOrId?.id;
  // Historic single-track Tram 28E runs along centerline; double-track Tram 15E/24E & buses use right-hand lanes
  if (id === 'tram-28e') return 0;
  // Right-hand lane center (Portuguese driving): 2 * 13.5 = 27 center-to-center vs 21 combined bus width (6 units clear gap)
  return 13.5;
}

export function getLanePoint(wp, segHeading, lineOrId) {
  const off = getVehicleLaneOffset(lineOrId);
  if (!off) return { x: wp.x, y: wp.y };
  return {
    x: wp.x - Math.sin(segHeading) * off,
    y: wp.y + Math.cos(segHeading) * off
  };
}

function getNextWpStepLocal(line, currentIndex, direction) {
  const len = line.waypoints.length;
  if (line.loopType === 'cycle') {
    return { nextIndex: (currentIndex + 1) % len, nextDirection: 1 };
  }
  let nextIdx = currentIndex + direction;
  let nextDir = direction;
  if (nextIdx >= len) {
    nextDir = -1;
    nextIdx = len - 2;
  } else if (nextIdx < 0) {
    nextDir = 1;
    nextIdx = 1;
  }
  return { nextIndex: nextIdx, nextDirection: nextDir };
}

export function getWaypointLaneTarget(line, prevIdx, targetIdx, targetDir) {
  const off = getVehicleLaneOffset(line);
  const targetWp = line.waypoints[targetIdx];
  if (!off || !targetWp) return { x: targetWp?.x || 0, y: targetWp?.y || 0 };
  const prevWp = line.waypoints[prevIdx] || targetWp;
  const seg1 = Math.atan2(targetWp.y - prevWp.y, targetWp.x - prevWp.x);
  const afterStep = getNextWpStepLocal(line, targetIdx, targetDir);
  const afterWp = line.waypoints[afterStep.nextIndex] || targetWp;
  const seg2 = Math.atan2(afterWp.y - targetWp.y, afterWp.x - targetWp.x);
  // Smooth clamped miter bisector between incoming and outgoing right-hand normals at every OSM road bend
  const bx = -Math.sin(seg1) - Math.sin(seg2);
  const by = Math.cos(seg1) + Math.cos(seg2);
  const bLenSq = bx * bx + by * by;
  if (Math.hypot(afterWp.x - targetWp.x, afterWp.y - targetWp.y) > 1 && bLenSq > 0.25) {
    const bLen = Math.sqrt(bLenSq);
    const miterScale = Math.min(1.32, 2 / bLen) * off;
    return {
      x: targetWp.x + (bx / bLen) * miterScale,
      y: targetWp.y + (by / bLen) * miterScale
    };
  }
  return getLanePoint(targetWp, seg1, line);
}

export function toVehicleLocal(px, py, vehicle) {
  const dx = px - vehicle.x;
  const dy = py - vehicle.y;
  const cos = Math.cos(-(vehicle.heading || 0));
  const sin = Math.sin(-(vehicle.heading || 0));
  return {
    localX: dx * cos - dy * sin,
    localY: dx * sin + dy * cos
  };
}

export function pointIntersectsVehicle(px, py, radius, vehicle) {
  const { halfLen, halfWidth } = getVehicleDimensions(vehicle);
  const { localX, localY } = toVehicleLocal(px, py, vehicle);
  const pad = radius + 4;
  return Math.abs(localX) < halfLen + pad && Math.abs(localY) < halfWidth + pad;
}

export function isPedestrianAheadOfVehicle(vehicle, px, py, radius = DEFAULT_PLAYER_RADIUS) {
  const { halfLen, halfWidth } = getVehicleDimensions(vehicle);
  const { localX, localY } = toVehicleLocal(px, py, vehicle);
  const inFront = localX > -halfLen * 0.2 && localX < halfLen + VEHICLE_BRAKE_LOOKAHEAD;
  const inLane = Math.abs(localY) < halfWidth + radius - 1;
  return inFront && inLane;
}

export function getVehicleCorners(vehicle, pad = 0) {
  const { halfLen, halfWidth } = getVehicleDimensions(vehicle);
  const hl = halfLen + pad;
  const hw = halfWidth + pad;
  const h = vehicle.heading || 0;
  const fx = Math.cos(h);
  const fy = Math.sin(h);
  const rx = -fy;
  const ry = fx;
  return [
    { x: vehicle.x + fx * hl + rx * hw, y: vehicle.y + fy * hl + ry * hw },
    { x: vehicle.x + fx * hl - rx * hw, y: vehicle.y + fy * hl - ry * hw },
    { x: vehicle.x - fx * hl - rx * hw, y: vehicle.y - fy * hl - ry * hw },
    { x: vehicle.x - fx * hl + rx * hw, y: vehicle.y - fy * hl + ry * hw }
  ];
}

export function vehiclesOverlapOBB(a, b, pad = 0) {
  const ca = getVehicleCorners(a, pad);
  const cb = getVehicleCorners(b, pad);
  const axes = [
    { x: ca[0].x - ca[3].x, y: ca[0].y - ca[3].y },
    { x: ca[0].x - ca[1].x, y: ca[0].y - ca[1].y },
    { x: cb[0].x - cb[3].x, y: cb[0].y - cb[3].y },
    { x: cb[0].x - cb[1].x, y: cb[0].y - cb[1].y }
  ];
  for (const ax of axes) {
    const len = Math.hypot(ax.x, ax.y);
    if (len < 1e-6) continue;
    const ux = ax.x / len;
    const uy = ax.y / len;
    let minA = Infinity;
    let maxA = -Infinity;
    let minB = Infinity;
    let maxB = -Infinity;
    for (let i = 0; i < 4; i += 1) {
      const pa = ca[i].x * ux + ca[i].y * uy;
      if (pa < minA) minA = pa;
      if (pa > maxA) maxA = pa;
      const pb = cb[i].x * ux + cb[i].y * uy;
      if (pb < minB) minB = pb;
      if (pb > maxB) maxB = pb;
    }
    if (maxA <= minB || maxB <= minA) return false;
  }
  return true;
}

export function isVehicleAheadOfVehicle(vehicle, other, nextHeading, stepDist = 8) {
  if (!other || other.id === vehicle.id) return { conflict: false, imminent: false };

  const dims = getVehicleDimensions(vehicle);
  const otherDims = getVehicleDimensions(other);
  const maxReach = dims.halfLen + otherDims.halfLen + VEHICLE_BRAKE_LOOKAHEAD + stepDist + 24;
  const cdx = other.x - vehicle.x;
  const cdy = other.y - vehicle.y;
  const curDist = Math.hypot(cdx, cdy);
  if (curDist > maxReach) return { conflict: false, imminent: false };

  const heading = Number.isFinite(nextHeading) ? nextHeading : vehicle.heading || 0;
  const fx = Math.cos(heading);
  const fy = Math.sin(heading);
  const actualStep = { ...vehicle, x: vehicle.x + fx * stepDist, y: vehicle.y + fy * stepDist, heading };
  const stepX = vehicle.x + fx * (stepDist + 4);
  const stepY = vehicle.y + fy * (stepDist + 4);
  const curRot = { ...vehicle, heading };
  const stepped = { ...vehicle, x: stepX, y: stepY, heading };
  const otherLocal = toVehicleLocal(other.x, other.y, curRot);

  // 1. Hard swept OBB overlap guard on actual step (imminent), plus 4u cushion (yieldable via tie-breaker)
  const oh = other.heading || 0;
  const otherStepped = { ...other, x: other.x + Math.cos(oh) * 4, y: other.y + Math.sin(oh) * 4, heading: oh };
  if (
    vehiclesOverlapOBB(actualStep, other, 0.6) ||
    vehiclesOverlapOBB(curRot, other, 0.4)
  ) {
    const turningNow = Math.cos(heading - (vehicle.heading || 0)) < 0.95;
    const nextDist = Math.hypot(other.x - actualStep.x, other.y - actualStep.y);
    if (!vehiclesOverlapOBB(actualStep, other, 0.15) && nextDist > curDist + 0.05) {
      return { conflict: false, imminent: false };
    }
    if (!turningNow && otherLocal.localX < -dims.halfLen * 0.35 && nextDist > curDist + 0.05) {
      return { conflict: false, imminent: false };
    }
    return { conflict: true, imminent: true };
  }
  if (
    vehiclesOverlapOBB(stepped, other, 1.5) ||
    vehiclesOverlapOBB(stepped, otherStepped, 1.0)
  ) {
    return { conflict: true, imminent: false };
  }

  // 2. Opposing vehicles on parallel right-hand lanes glide smoothly past each other
  // (only when NEITHER vehicle is turning across this intersection!)
  const otherIntent = Number.isFinite(other.intentHeading) ? other.intentHeading : (other.heading || 0);
  const opposing =
    Math.cos(heading - (other.heading || 0)) < -0.55 &&
    Math.cos(heading - otherIntent) < -0.55;
  if (opposing && Math.abs(otherLocal.localY) >= dims.halfWidth + otherDims.halfWidth + 1.0) {
    return { conflict: false, imminent: false };
  }

  // 3. Forward braking corridor along nextHeading
  const probePoints = [{ x: other.x, y: other.y }, ...getVehicleCorners(other, 1.0)];
  const maxAhead = dims.halfLen + VEHICLE_BRAKE_LOOKAHEAD;
  const laneHalf = dims.halfWidth + 4;
  for (const pt of probePoints) {
    const loc = toVehicleLocal(pt.x, pt.y, curRot);
    if (loc.localX >= -2 && loc.localX <= maxAhead && Math.abs(loc.localY) <= laneHalf) {
      return { conflict: true, imminent: false };
    }
  }
  return { conflict: false, imminent: false };
}

export function shouldYieldToOtherVehicle(vehicle, other, nextHeading, stepDist = 8) {
  const res = isVehicleAheadOfVehicle(vehicle, other, nextHeading, stepDist);
  if (!res.conflict) return false;

  const otherHeading = Number.isFinite(other.intentHeading) ? other.intentHeading : (other.heading || 0);
  const otherRes = isVehicleAheadOfVehicle(other, vehicle, otherHeading, Math.max(stepDist, 8));

  if (res.imminent) {
    const fx = Math.cos(nextHeading);
    const fy = Math.sin(nextHeading);
    const actualStep = { ...vehicle, x: vehicle.x + fx * stepDist, y: vehicle.y + fy * stepDist, heading: nextHeading };
    if (vehiclesOverlapOBB(actualStep, other, 0.25)) return true;
    if (other.waitingForUturn || other.reverseTicks > 0 || (other.courtesyHoldRemaining || 0) > 0) return false;
    if (otherRes.conflict && !(other.dwellRemaining > 0)) {
      if (!otherRes.imminent) return true;
      return (
        (vehicle.mode === 'bus' && other.mode === 'tram') ||
        (vehicle.mode === other.mode && String(vehicle.id) > String(other.id))
      );
    }
    return true;
  }

  // If the other vehicle is paused waiting to U-turn at a terminus or reversing in courtesy, let passing traffic clear it cleanly
  if (other.waitingForUturn) return false;
  if (other.reverseTicks > 0 || (other.courtesyHoldRemaining || 0) > 0) return false;

  // Deterministic deadlock-free priority tie-breaker using intended heading so U-turning/turning vehicles never mutually deadlock
  if (otherRes.conflict && !(other.dwellRemaining > 0)) {
    if (otherRes.imminent) return false;
    return String(vehicle.id) > String(other.id);
  }
  return true;
}
