// Pure zero-DOM surface transit geometry & collision physics shared by both
// the single-player game engine and the authoritative LAN multiplayer server.

export const DEFAULT_PLAYER_RADIUS = 13;
export const VEHICLE_BRAKE_LOOKAHEAD = 76;

export function getVehicleDimensions(vehicleOrMode) {
  const mode = typeof vehicleOrMode === 'string' ? vehicleOrMode : vehicleOrMode?.mode;
  if (mode === 'tram') {
    return { halfLen: 31, halfWidth: 12 };
  }
  return { halfLen: 43, halfWidth: 15 };
}

export function getVehicleLaneOffset(lineOrId) {
  const id = typeof lineOrId === 'string' ? lineOrId : lineOrId?.id;
  // Historic Tram 28E runs along its dedicated single-track ridge rail on y = 610
  if (id === 'tram-28e') return 0;
  // All modern Carris buses and shared-corridor trams keep to the right-hand lane (Portuguese driving)
  return 17.5;
}

export function getLanePoint(wp, segHeading, lineOrId) {
  const off = getVehicleLaneOffset(lineOrId);
  if (!off) return { x: wp.x, y: wp.y };
  return {
    x: wp.x - Math.sin(segHeading) * off,
    y: wp.y + Math.cos(segHeading) * off
  };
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
  const inFront = localX > -halfLen - radius - 2 && localX < halfLen + VEHICLE_BRAKE_LOOKAHEAD;
  const inLane = Math.abs(localY) < halfWidth + radius + 3;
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
  const stepX = vehicle.x + fx * (stepDist + 6);
  const stepY = vehicle.y + fy * (stepDist + 6);
  const curRot = { ...vehicle, heading };
  const stepped = { ...vehicle, x: stepX, y: stepY, heading };
  const otherLocal = toVehicleLocal(other.x, other.y, curRot);

  // 1. Hard swept OBB overlap guard (never interpenetrate!)
  if (vehiclesOverlapOBB(stepped, other, 2.5) || vehiclesOverlapOBB(curRot, other, 1.5)) {
    const nextDist = Math.hypot(other.x - stepX, other.y - stepY);
    // Anti-stick escape: if the other vehicle is strictly behind us and stepping forward pulls cleanly apart
    if (otherLocal.localX < -dims.halfLen * 0.35 && nextDist > curDist + 0.05) {
      return { conflict: false, imminent: false };
    }
    return { conflict: true, imminent: true };
  }

  // 2. Forward braking corridor along nextHeading
  const opposing = Math.cos(heading - (other.heading || 0)) < -0.65;
  if (opposing && Math.abs(otherLocal.localY) >= dims.halfWidth + otherDims.halfWidth + 1.5) {
    // Safely passing in opposite right-hand traffic lanes
    return { conflict: false, imminent: false };
  }

  const probePoints = [{ x: other.x, y: other.y }, ...getVehicleCorners(other, 1.5)];
  const maxAhead = dims.halfLen + VEHICLE_BRAKE_LOOKAHEAD;
  const laneHalf = dims.halfWidth + 5;
  for (const pt of probePoints) {
    const loc = toVehicleLocal(pt.x, pt.y, curRot);
    if (loc.localX >= -4 && loc.localX <= maxAhead && Math.abs(loc.localY) <= laneHalf) {
      return { conflict: true, imminent: false };
    }
  }
  return { conflict: false, imminent: false };
}

export function shouldYieldToOtherVehicle(vehicle, other, nextHeading, stepDist = 8) {
  const res = isVehicleAheadOfVehicle(vehicle, other, nextHeading, stepDist);
  if (!res.conflict) return false;
  if (res.imminent) return true;

  // Deterministic deadlock-free priority tie-breaker for simultaneous opposing/crossing conflicts
  const otherRes = isVehicleAheadOfVehicle(other, vehicle, other.heading || 0, stepDist);
  if (otherRes.conflict && !otherRes.imminent && !(other.dwellRemaining > 0)) {
    return String(vehicle.id) > String(other.id);
  }
  return true;
}
