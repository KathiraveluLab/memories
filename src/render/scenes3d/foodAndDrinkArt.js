// Realistic Portuguese food & drink rendering shared across ALL restaurants, tascas,
// marisqueiras, cafes, bakeries, bars, markets, and district eateries in Lisboa.

function makeLinGrad(ctx, x0, y0, x1, y1, stops, fallback) {
  if (typeof ctx.createLinearGradient !== 'function') return fallback;
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  return g;
}

function makeRadGrad(ctx, x0, y0, r0, x1, y1, r1, stops, fallback) {
  if (typeof ctx.createRadialGradient !== 'function') return fallback;
  const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  return g;
}

function mealSearchText(seatedMeal) {
  return `${seatedMeal?.itemId || ''} ${seatedMeal?.itemName || ''} ${seatedMeal?.glassStyle || ''}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function classifyDish(seatedMeal) {
  const s = mealSearchText(seatedMeal);
  if (s.includes('frango')) return 'frango-assado';
  if (s.includes('conserva')) return 'conserva-sardinhas';
  if (s.includes('bife') || s.includes('frigideira')) return 'skillet-steak';
  if (s.includes('bitoque') || s.includes('cantina')) return 'bitoque';
  if (s.includes('gambas') || s.includes('marisco')) return 'gambas';
  if (s.includes('prego')) return 'prego';
  if (s.includes('sardinha')) return 'sardinhas';
  if (s.includes('robalo')) return 'robalo';
  if (s.includes('polvo')) return 'polvo';
  if (s.includes('caldo')) return 'caldo-verde';
  if (s.includes('pasteis-bacalhau') || (s.includes('paste') && s.includes('bacalhau'))) return 'pasteis-bacalhau';
  if (s.includes('bacalhau')) return 'bacalhau-bras';
  if (s.includes('burger')) return 'burger';
  if (s.includes('bifana')) return 'bifana';
  if (s.includes('tosta')) return 'tosta';
  if (
    s.includes('chourico') ||
    s.includes('pao-mafra') ||
    s.includes('pao de mafra') ||
    s.includes('croquete') ||
    s.includes('empada') ||
    s.includes('folhado') ||
    s.includes('quiche')
  ) return 'bread-savory';
  if (s.includes('salada') || s.includes('oranges') || s.includes('laranja') || s.includes('figo')) return 'salad-fruit';
  if (s.includes('arroz-doce') || s.includes('arroz doce')) return 'arroz-doce';
  if (s.includes('gelado') || s.includes('icecream') || s.includes('ice cream')) return 'gelado';
  return 'pastry-coffee';
}

export function classifyDrink(seatedMeal) {
  const s = mealSearchText(seatedMeal);
  if (s.includes('sumol') || s.includes('lata')) return 'can-sumol';
  if (s.includes('agua') || s.includes('pedras')) return 'bottle-agua-pedras';
  if (s.includes('compal')) return 'bottle-compal';
  if (s.includes('espumante')) return 'espumante';
  if (s.includes('vinho-verde') || s.includes('vinho verde') || s.includes('wine-white') || s.includes('alvarinho')) return 'wine-white';
  if (s.includes('maracuja')) return 'juice-cocktail';
  if (/\bporto\b/.test(s)) return 'porto';
  if (s.includes('sangria') || s.includes('hibisco')) return 'sangria';
  if (s.includes('wine-red') || s.includes('tinto')) return 'wine-red';
  if (s.includes('imperial') || s.includes('beer')) return 'imperial';
  if (s.includes('ginjinha')) return 'ginjinha';
  if (s.includes('galao') || s.includes('bica') || s.includes('mazagran') || s.includes('cha ') || s.includes('cha-') || s.includes('tea')) return 'galao-coffee-tea';
  return 'juice-cocktail';
}

function drawContactShadow(ctx, x, y, rx, ry, alpha = 0.34) {
  ctx.fillStyle = makeRadGrad(
    ctx,
    x, y, rx * 0.15,
    x, y, rx,
    [[0, `rgba(8, 6, 4, ${alpha})`], [1, 'rgba(8, 6, 4, 0)']],
    `rgba(8, 6, 4, ${alpha * 0.55})`
  );
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSteamWisps(ctx, origins, baseY, animTime, height = 26) {
  const drift = Math.sin(animTime * 4.2) * 4.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < origins.length; i += 1) {
    const sx = origins[i];
    const phase = i % 2 === 0 ? drift : -drift * 0.85;
    ctx.beginPath();
    ctx.moveTo(sx, baseY);
    ctx.quadraticCurveTo(sx + phase, baseY - height * 0.5, sx - phase * 0.5, baseY - height);
    ctx.stroke();
  }
}

function drawLemonWedge(ctx, x, y, r = 9, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.68, 0.08, Math.PI - 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-r * 0.4, r * 0.55);
  ctx.moveTo(0, 0);
  ctx.lineTo(r * 0.4, r * 0.55);
  ctx.stroke();
  ctx.restore();
}

function drawOlive(ctx, x, y, rx = 4.6, ry = 3.2, color = '#1f2937', rot = 0.2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.28, -ry * 0.3, rx * 0.32, ry * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFriesPile(ctx, cx, cy, count = 12, scale = 1) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const rad = (i % 3 === 0 ? 5 : 13) * scale;
    const fx = cx + Math.cos(a) * rad;
    const fy = cy + Math.sin(a) * rad * 0.46;
    const ang = ((i * 37) % 100) * 0.025 - 1.2;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(ang);
    ctx.fillStyle = i % 3 === 0 ? '#d97706' : i % 2 === 0 ? '#facc15' : '#eab308';
    ctx.fillRect(-7.5 * scale, -1.8 * scale, 15 * scale, 3.6 * scale);
    ctx.fillStyle = 'rgba(255, 251, 235, 0.45)';
    ctx.fillRect(-6.5 * scale, -1.4 * scale, 13 * scale, 1.0 * scale);
    ctx.restore();
  }
}

function drawCutleryAndNapkin(ctx, px, py, drawRoundedRect, woodenKnife = false, rightSide = false) {
  const nX = rightSide ? px + 60 : px - 86;
  ctx.fillStyle = '#f8fafc';
  drawRoundedRect(ctx, nX, py - 21, 20, 44, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.85)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Subtle folded linen napkin shadow crease
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(nX + 3, py - 15);
  ctx.lineTo(nX + 17, py - 15);
  ctx.moveTo(nX + 10, py - 20);
  ctx.lineTo(nX + 10, py + 22);
  ctx.stroke();

  if (rightSide) {
    // Wooden-handled steak knife
    ctx.fillStyle = woodenKnife ? '#6b3e26' : '#cbd5e1';
    ctx.fillRect(px + 68, py + 3, 5, 20);
    ctx.fillStyle = makeLinGrad(ctx, px + 68, py - 22, px + 73, py + 3, [[0, '#f8fafc'], [0.5, '#cbd5e1'], [1, '#94a3b8']], '#e2e8f0');
    ctx.beginPath();
    ctx.moveTo(px + 68, py + 3);
    ctx.lineTo(px + 70.5, py - 22);
    ctx.lineTo(px + 73, py + 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(px + 69.5, py - 16);
    ctx.lineTo(px + 69.5, py + 1);
    ctx.stroke();
  } else {
    // Brushed-steel fork on left napkin
    const fx = nX + 10;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(fx, py - 4);
    ctx.lineTo(fx, py + 17);
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(fx - 0.5, py - 3);
    ctx.lineTo(fx - 0.5, py + 16);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.3;
    for (const dx of [-2.4, 0, 2.4]) {
      ctx.beginPath();
      ctx.moveTo(fx + dx, py - 15);
      ctx.lineTo(fx + dx, py - 4);
      ctx.stroke();
    }
    // Dinner knife on right with metallic sheen
    ctx.fillStyle = woodenKnife ? '#6b3e26' : '#94a3b8';
    ctx.fillRect(px + 68, py + 3, 4.6, 18);
    ctx.fillStyle = makeLinGrad(ctx, px + 68, py - 19, px + 73, py + 3, [[0, '#f8fafc'], [0.55, '#cbd5e1'], [1, '#64748b']], '#e2e8f0');
    ctx.beginPath();
    ctx.moveTo(px + 68, py + 3);
    ctx.lineTo(px + 70.5, py - 19);
    ctx.lineTo(px + 72.6, py + 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(px + 69.5, py - 14);
    ctx.lineTo(px + 69.5, py + 1);
    ctx.stroke();
  }
}

function drawCeramicPlate(ctx, px, py, rx, ry, variant = 'porcelain') {
  drawContactShadow(ctx, px + 2, py + 6, rx + 4, ry + 3, 0.34);
  if (variant === 'terracotta') {
    ctx.fillStyle = makeRadGrad(
      ctx,
      px - rx * 0.25, py - ry * 0.25, 6,
      px, py, rx,
      [[0, '#d06a3e'], [0.65, '#b8532a'], [1, '#7c2d12']],
      '#b8532a'
    );
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6c250e';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 224, 190, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(px, py, rx * 0.8, ry * 0.74, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (variant === 'porcelain-cobalt') {
    ctx.fillStyle = makeRadGrad(
      ctx,
      px - rx * 0.22, py - ry * 0.22, 6,
      px, py, rx,
      [[0, '#ffffff'], [0.78, '#f1f5f9'], [1, '#cbd5e1']],
      '#ffffff'
    );
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(px, py, rx * 0.8, ry * 0.74, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = makeRadGrad(
      ctx,
      px - rx * 0.2, py - ry * 0.2, 6,
      px, py, rx,
      [[0, '#ffffff'], [0.8, '#f8fafc'], [1, '#cbd5e1']],
      '#ffffff'
    );
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  // Subtle recessed inner plate well shadow ring & warm ceramic specular crescent
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.ellipse(px, py + 0.6, rx * 0.72, ry * 0.66, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(px, py, rx * 0.9, ry * 0.86, 0, Math.PI * 1.08, Math.PI * 1.62);
  ctx.stroke();
}

function drawAluminumCan(ctx, cx, cy, bodyLeft, bodyMid, bodyRight, stripeCol, labelTxt, drawRoundedRect, w = 28, h = 50) {
  const hw = w * 0.5;
  const topY = cy - h + 14;
  const botY = cy + 14;
  drawContactShadow(ctx, cx + 1, botY + 2, hw + 4, 6, 0.34);

  // Brushed cylindrical metallic body
  ctx.fillStyle = makeLinGrad(
    ctx,
    cx - hw, topY,
    cx + hw, topY,
    [[0, bodyLeft], [0.28, bodyMid], [0.5, '#fef9c3'], [0.78, bodyMid], [1, bodyRight]],
    bodyMid
  );
  drawRoundedRect(ctx, cx - hw, topY + 3, w, h - 5, 4);
  ctx.fill();

  // Brand diagonal/horizontal stripe band
  ctx.fillStyle = stripeCol;
  ctx.fillRect(cx - hw, topY + h * 0.36, w, h * 0.24);
  if (labelTxt && typeof ctx.fillText === 'function') {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(6, Math.round(w * 0.27))}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(labelTxt, cx, topY + h * 0.52);
    ctx.restore();
  }

  // Gleaming vertical specular highlight streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.fillRect(cx - hw * 0.52, topY + 6, Math.max(2, w * 0.14), h - 10);

  // Silver tapered top rim & embossed pull-tab ring
  ctx.fillStyle = makeLinGrad(ctx, cx - hw, topY, cx + hw, topY, [[0, '#94a3b8'], [0.4, '#f8fafc'], [1, '#64748b']], '#cbd5e1');
  ctx.beginPath();
  ctx.ellipse(cx, topY + 4, hw, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.0;
  ctx.stroke();
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.ellipse(cx, topY + 4, hw * 0.72, 3.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(cx + 2, topY + 4, 3.6, 2.0, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Bottom metallic bevel ring
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(cx, botY - 1, hw - 1, 3.2, 0, 0, Math.PI);
  ctx.stroke();

  // Chilled condensation water droplets
  ctx.fillStyle = 'rgba(240, 249, 255, 0.78)';
  for (const [dx, dy, dr] of [[-0.28, 0.24, 1.3], [0.24, 0.72, 1.4], [-0.15, 0.78, 1.0], [0.32, 0.28, 1.1]]) {
    ctx.beginPath();
    ctx.arc(cx + dx * w, topY + dy * h, dr, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEspressoOrTeaCup(ctx, tx, ty, isTea = false) {
  drawContactShadow(ctx, tx + 1, ty + 11, 22, 9, 0.28);
  ctx.fillStyle = makeRadGrad(ctx, tx - 4, ty + 6, 3, tx, ty + 8, 22, [[0, '#ffffff'], [1, '#cbd5e1']], '#f8fafc');
  ctx.beginPath();
  ctx.ellipse(tx, ty + 8, 21, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Cup handle
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(tx + 13, ty + 1, 4.5, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  // Cup body
  ctx.fillStyle = makeLinGrad(ctx, tx - 13, ty, tx + 13, ty, [[0, '#e2e8f0'], [0.4, '#ffffff'], [1, '#cbd5e1']], '#ffffff');
  ctx.beginPath();
  ctx.ellipse(tx, ty - 2, 13, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(tx - 13, ty - 2, 26, 8.5);
  ctx.beginPath();
  ctx.ellipse(tx, ty + 6.5, 11.5, 4.8, 0, 0, Math.PI);
  ctx.fill();

  // Coffee crema or amber tea surface
  ctx.fillStyle = isTea
    ? makeRadGrad(ctx, tx - 2, ty - 2, 2, tx, ty - 2, 11, [[0, '#d97706'], [1, '#78350f']], '#92400e')
    : makeRadGrad(ctx, tx - 2, ty - 2, 2, tx, ty - 2, 11, [[0, '#9a5b25'], [0.7, '#5c3114'], [1, '#2b1508']], '#5c3114');
  ctx.beginPath();
  ctx.ellipse(tx, ty - 2, 10.6, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(tx - 1, ty - 2.5, 6.5, 2.2, 0, 0, Math.PI);
  ctx.stroke();

  // Silver spoon resting across saucer
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tx - 11, ty + 11.5);
  ctx.lineTo(tx + 12, ty + 13.5);
  ctx.stroke();
}

export function drawRealisticDrinkForeground(ctx, seatedMeal, gx, gy, animTime, drawRoundedRect) {
  const drinkType = classifyDrink(seatedMeal);
  const s = mealSearchText(seatedMeal);

  // Small cocktail napkin to left
  ctx.fillStyle = '#fef3c7';
  drawRoundedRect(ctx, gx - 82, gy - 14, 28, 28, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 138, 62, 0.7)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Contact shadow & Lisbon cork/azulejo coaster
  drawContactShadow(ctx, gx + 1, gy + 18, 40, 13, 0.32);
  ctx.fillStyle = makeRadGrad(ctx, gx - 8, gy + 13, 4, gx, gy + 16, 38, [[0, '#d97706'], [0.75, '#b45309'], [1, '#78350f']], '#b45309');
  ctx.beginPath();
  ctx.ellipse(gx, gy + 16, 38, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (drinkType === 'can-sumol') {
    // Iconic chilled golden-yellow & emerald-green SUMOL Ananas aluminum can beside sparkling pineapple glass
    drawAluminumCan(ctx, gx - 24, gy, '#ca8a04', '#facc15', '#a16207', '#15803d', 'SUMOL', drawRoundedRect, 29, 52);
    // Sparkling pineapple soda glass with ice cubes & fizz bubbles
    const sx = gx + 20;
    ctx.fillStyle = makeLinGrad(ctx, sx, gy - 32, sx, gy + 14, [[0, '#fef08a'], [0.55, '#facc15'], [1, '#ca8a04']], '#fde047');
    drawRoundedRect(ctx, sx - 14, gy - 30, 28, 44, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(sx - 8, gy - 20, 7, 7);
    ctx.fillRect(sx + 1, gy - 11, 6.5, 6.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (let i = 0; i < 5; i += 1) {
      const yOff = (animTime * 22 + i * 7) % 30;
      ctx.beginPath();
      ctx.arc(sx - 6 + i * 3, gy + 10 - yOff, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    drawLemonWedge(ctx, sx + 12, gy - 28, 7.5, -0.35);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, sx - 14, gy - 30, 28, 44, 4);
    ctx.stroke();
  } else if (drinkType === 'bottle-agua-pedras') {
    // Classic emerald-green Agua das Pedras sparkling glass bottle + crystal water glass with CO2 bubbles & lemon
    const bx = gx - 24;
    drawContactShadow(ctx, bx + 1, gy + 16, 15, 5.5, 0.34);
    ctx.fillStyle = makeLinGrad(ctx, bx - 12, gy, bx + 12, gy, [[0, '#052e16'], [0.35, '#16a34a'], [0.65, '#15803d'], [1, '#052e16']], '#15803d');
    drawRoundedRect(ctx, bx - 12, gy - 26, 24, 40, 5);
    ctx.fill();
    // Tapered green bottle neck & silver metallic crown cap
    ctx.beginPath();
    ctx.moveTo(bx - 11, gy - 24);
    ctx.quadraticCurveTo(bx - 5, gy - 38, bx - 4.5, gy - 50);
    ctx.lineTo(bx + 4.5, gy - 50);
    ctx.quadraticCurveTo(bx + 5, gy - 38, bx + 11, gy - 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(bx - 5.5, gy - 53, 11, 4.5);
    // Cream oval Portuguese spring label
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(bx, gy - 6, 9.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.0;
    ctx.stroke();
    ctx.fillStyle = '#15803d';
    ctx.fillRect(bx - 6, gy - 8, 12, 3);
    // Crystal glass of sparkling water + lemon slice
    const sx = gx + 19;
    ctx.fillStyle = makeLinGrad(ctx, sx - 13, gy - 26, sx + 13, gy + 14, [[0, 'rgba(224, 242, 254, 0.85)'], [1, 'rgba(125, 211, 252, 0.55)']], '#bae6fd');
    drawRoundedRect(ctx, sx - 13, gy - 26, 26, 40, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    for (let i = 0; i < 6; i += 1) {
      const yOff = (animTime * 25 + i * 6) % 28;
      ctx.beginPath();
      ctx.arc(sx - 7 + (i % 4) * 4.5, gy + 10 - yOff, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    drawLemonWedge(ctx, sx + 11, gy - 24, 8, -0.3);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, sx - 13, gy - 26, 26, 40, 4);
    ctx.stroke();
  } else if (drinkType === 'bottle-compal') {
    // Classic curved Compal glass juice bottle (red twist cap + orchard peach label) + chilled peach nectar tumbler
    const bx = gx - 24;
    drawContactShadow(ctx, bx + 1, gy + 16, 15, 5.5, 0.34);
    ctx.fillStyle = makeLinGrad(ctx, bx - 12, gy, bx + 12, gy, [[0, '#c2410c'], [0.35, '#fb923c'], [0.7, '#ea580c'], [1, '#9a3412']], '#ea580c');
    drawRoundedRect(ctx, bx - 12, gy - 24, 24, 38, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx - 10, gy - 22);
    ctx.quadraticCurveTo(bx - 5.5, gy - 36, bx - 5.5, gy - 46);
    ctx.lineTo(bx + 5.5, gy - 46);
    ctx.quadraticCurveTo(bx + 5.5, gy - 36, bx + 10, gy - 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx - 6.5, gy - 50, 13, 5.5);
    // Compal cream label with peach emblem
    ctx.fillStyle = '#fff7ed';
    ctx.fillRect(bx - 11.5, gy - 14, 23, 18);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx - 11.5, gy - 14, 23, 5);
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(bx, gy - 2, 4.8, 0, Math.PI * 2);
    ctx.fill();
    // Tumbler of velvety peach nectar
    const sx = gx + 19;
    ctx.fillStyle = makeLinGrad(ctx, sx, gy - 28, sx, gy + 14, [[0, '#fdba74'], [0.55, '#fb923c'], [1, '#c2410c']], '#fb923c');
    drawRoundedRect(ctx, sx - 13.5, gy - 26, 27, 40, 4);
    ctx.fill();
    drawLemonWedge(ctx, sx + 11, gy - 24, 7.5, -0.3);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, sx - 13.5, gy - 26, 27, 40, 4);
    ctx.stroke();
  } else if (drinkType === 'espumante') {
    // Tall slender crystal flute with pale-gold sparkling wine & animated bubble streams
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 14, 15, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(gx - 2, gy - 12, 4, 26);

    ctx.fillStyle = makeLinGrad(ctx, gx - 9, gy - 44, gx + 9, gy - 12, [[0, '#fef9c3'], [0.5, '#fde047'], [1, '#d4a72c']], '#fef08a');
    ctx.beginPath();
    ctx.moveTo(gx - 8.5, gy - 42);
    ctx.lineTo(gx + 8.5, gy - 42);
    ctx.lineTo(gx + 6, gy - 12);
    ctx.lineTo(gx - 6, gy - 12);
    ctx.closePath();
    ctx.fill();

    // Animated rising bubble columns
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 6; i += 1) {
      const yOff = ((animTime * 18 + i * 5) % 26);
      const bx = gx + (i % 2 === 0 ? -3 : 2.5) + Math.sin(animTime * 3 + i) * 1.2;
      ctx.beginPath();
      ctx.arc(bx, gy - 14 - yOff, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(gx - 9, gy - 45);
    ctx.lineTo(gx - 6, gy - 12);
    ctx.lineTo(gx + 6, gy - 12);
    ctx.lineTo(gx + 9, gy - 45);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.ellipse(gx, gy - 42, 8.6, 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (drinkType === 'wine-white' || drinkType === 'wine-red' || drinkType === 'porto') {
    const isWhite = drinkType === 'wine-white';
    const isPorto = drinkType === 'porto';
    const bowlRx = isPorto ? 17 : isWhite ? 18 : 22;
    const bowlY = isPorto ? gy - 17 : gy - 18;
    const topColor = isWhite ? '#ecfccb' : isPorto ? '#991b1b' : '#be123c';
    const botColor = isWhite ? '#a3e635' : isPorto ? '#450a0a' : '#4c0519';

    // Stem & crystal foot
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 14, 18, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(gx - 2.3, gy - 4, 4.6, 18);

    // Liquid bowl gradient
    ctx.fillStyle = makeRadGrad(ctx, gx - 5, bowlY - 2, 3, gx, bowlY + 2, bowlRx, [[0, topColor], [1, botColor]], botColor);
    ctx.beginPath();
    ctx.arc(gx, bowlY, bowlRx - 1, -0.05, Math.PI + 0.05);
    ctx.closePath();
    ctx.fill();

    // Gleaming meniscus ellipse
    ctx.fillStyle = makeRadGrad(ctx, gx - 3, bowlY - 1, 2, gx, bowlY, bowlRx, [[0, 'rgba(255,255,255,0.45)'], [1, topColor]], topColor);
    ctx.beginPath();
    ctx.ellipse(gx, bowlY, bowlRx - 1, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // White wine chilled micro-bubbles
    if (isWhite) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      for (const [bx, by] of [[-5, 4], [4, 7], [-1, 10], [6, 2]]) {
        ctx.beginPath();
        ctx.arc(gx + bx, bowlY + by, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crystal glass outline, rim ellipse & soft base/bowl specular reflections
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(gx, bowlY, bowlRx, -0.22 * Math.PI, 1.22 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(gx, bowlY - bowlRx * 0.56, bowlRx * 0.78, 3.0, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gx - bowlRx * 0.56, bowlY - 6);
    ctx.quadraticCurveTo(gx - bowlRx * 0.65, bowlY + 5, gx - bowlRx * 0.34, bowlY + bowlRx * 0.7);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(gx + bowlRx * 0.52, bowlY - 3);
    ctx.quadraticCurveTo(gx + bowlRx * 0.58, bowlY + 6, gx + bowlRx * 0.3, bowlY + bowlRx * 0.55);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(gx, gy + 14, 15, 3.6, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (drinkType === 'sangria') {
    // Wide stemmed balloon glass filled with ruby sangria/hibiscus, orange wheel, berries, ice & mint
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 14, 19, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(gx - 2.5, gy - 2, 5, 16);

    ctx.fillStyle = makeRadGrad(ctx, gx - 6, gy - 22, 4, gx, gy - 14, 26, [[0, '#e11d48'], [0.65, '#9f1239'], [1, '#4c0519']], '#9f1239');
    ctx.beginPath();
    ctx.arc(gx, gy - 18, 23, -0.1, Math.PI + 0.1);
    ctx.closePath();
    ctx.fill();

    // Floating translucent ice cubes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.fillRect(gx - 12, gy - 22, 8, 7);
    ctx.fillRect(gx - 2, gy - 16, 7.5, 6.5);
    // Orange wheel & berries
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(gx + 10, gy - 20, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffedd5';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (const [bx, by] of [[-7, -14], [2, -10], [12, -11]]) {
      ctx.fillStyle = '#881337';
      ctx.beginPath();
      ctx.arc(gx + bx, gy + by, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mint sprig & cinnamon stick
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(gx - 10, gy - 24);
    ctx.lineTo(gx - 18, gy - 44);
    ctx.stroke();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.ellipse(gx - 14, gy - 30, 5.5, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(gx - 6, gy - 31, 5, 2.6, 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(gx, gy - 18, 24, -0.22 * Math.PI, 1.22 * Math.PI);
    ctx.stroke();
  } else if (drinkType === 'imperial') {
    // Tall tapered Lisbon Imperial pilsner with golden-amber gradient, creamy foam crown, bubbles & tremocos saucer!
    ctx.fillStyle = makeLinGrad(ctx, gx - 16, gy - 34, gx + 16, gy + 14, [[0, '#fbbf24'], [0.55, '#f59e0b'], [1, '#b45309']], '#f59e0b');
    ctx.beginPath();
    ctx.moveTo(gx - 17, gy - 34);
    ctx.lineTo(gx + 17, gy - 34);
    ctx.lineTo(gx + 13, gy + 14);
    ctx.lineTo(gx - 13, gy + 14);
    ctx.closePath();
    ctx.fill();

    // Sculpted creamy white foam head
    ctx.fillStyle = makeLinGrad(ctx, gx, gy - 44, gx, gy - 26, [[0, '#ffffff'], [1, '#fef3c7']], '#fffbeb');
    ctx.beginPath();
    ctx.moveTo(gx - 18, gy - 30);
    ctx.quadraticCurveTo(gx - 12, gy - 46, gx, gy - 43);
    ctx.quadraticCurveTo(gx + 12, gy - 46, gx + 18, gy - 30);
    ctx.closePath();
    ctx.fill();

    // Rising carbonation bubbles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (let i = 0; i < 6; i += 1) {
      const yOff = ((animTime * 22 + i * 7) % 36);
      const bx = gx + ((i - 2.5) * 4.5);
      ctx.beginPath();
      ctx.arc(bx, gy + 10 - yOff, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glass rim & specular highlight
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(gx - 17.5, gy - 35);
    ctx.lineTo(gx - 13, gy + 14);
    ctx.lineTo(gx + 13, gy + 14);
    ctx.lineTo(gx + 17.5, gy - 35);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(gx - 11, gy - 26);
    ctx.lineTo(gx - 8, gy + 6);
    ctx.stroke();

    // Small white saucer of yellow tremocos (lupini beans) beside the Imperial!
    const tx = gx + 62;
    const ty = gy + 6;
    drawContactShadow(ctx, tx, ty + 6, 20, 7, 0.25);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(tx, ty + 4, 19, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (const [ox, oy] of [[-7, 1], [-1, 0], [5, 2], [-4, 5], [3, 5], [8, 4]]) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(tx + ox, ty + oy, 3.8, 2.4, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
  } else if (drinkType === 'ginjinha') {
    // Fluted dark-chocolate shot cup brimming with glossy ruby Ginjinha & whole ginja cherry
    ctx.fillStyle = makeLinGrad(ctx, gx - 16, gy - 24, gx + 16, gy + 14, [[0, '#6b2e10'], [0.5, '#451a03'], [1, '#260d02']], '#451a03');
    ctx.beginPath();
    ctx.moveTo(gx - 17, gy - 24);
    ctx.lineTo(gx + 17, gy - 24);
    ctx.lineTo(gx + 13, gy + 14);
    ctx.lineTo(gx - 13, gy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Vertical flutes
    ctx.strokeStyle = 'rgba(255, 210, 140, 0.25)';
    ctx.lineWidth = 1.0;
    for (const fx of [-9, -3, 3, 9]) {
      ctx.beginPath();
      ctx.moveTo(gx + fx, gy - 20);
      ctx.lineTo(gx + fx * 0.78, gy + 12);
      ctx.stroke();
    }

    // Glossy ruby sour-cherry liqueur meniscus
    ctx.fillStyle = makeRadGrad(ctx, gx - 3, gy - 24, 2, gx, gy - 22, 16, [[0, '#f43f5e'], [0.65, '#be123c'], [1, '#4c0519']], '#be123c');
    ctx.beginPath();
    ctx.ellipse(gx, gy - 23, 15.5, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Whole ginja cherry
    ctx.fillStyle = '#6b0f26';
    ctx.beginPath();
    ctx.arc(gx + 3, gy - 23.5, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(gx + 1.4, gy - 25.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (drinkType === 'galao-coffee-tea') {
    if (s.includes('bica') && !s.includes('galao')) {
      drawEspressoOrTeaCup(ctx, gx, gy, false);
      drawSteamWisps(ctx, [gx - 4, gx + 4], gy - 12, animTime, 20);
    } else if (s.includes('mazagran')) {
      // Iced espresso Mazagran with ice cubes & lemon wheel
      drawRoundedRect(ctx, gx - 17, gy - 36, 34, 50, 4);
      ctx.fillStyle = makeLinGrad(ctx, gx, gy - 36, gx, gy + 14, [[0, '#78350f'], [0.55, '#451a03'], [1, '#1c0a02']], '#451a03');
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(gx - 10, gy - 26, 8, 8);
      ctx.fillRect(gx + 1, gy - 14, 8, 8);
      drawLemonWedge(ctx, gx + 14, gy - 32, 9, -0.45);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.0;
      drawRoundedRect(ctx, gx - 17, gy - 36, 34, 50, 4);
      ctx.stroke();
    } else if (s.includes('galao')) {
      // Tall fluted Portuguese Galao glass with layered espresso-caramel milk gradient, microfoam & silver spoon!
      ctx.fillStyle = makeLinGrad(ctx, gx, gy - 38, gx, gy + 14, [[0, '#fffbeb'], [0.22, '#e5c197'], [0.58, '#c68d53'], [1, '#8c5324']], '#c68d53');
      ctx.beginPath();
      ctx.moveTo(gx - 17, gy - 38);
      ctx.lineTo(gx + 17, gy - 38);
      ctx.lineTo(gx + 12.5, gy + 14);
      ctx.lineTo(gx - 12.5, gy + 14);
      ctx.closePath();
      ctx.fill();
      // Leaning long silver spoon
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(gx + 5, gy + 6);
      ctx.lineTo(gx + 16, gy - 49);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(gx - 17.5, gy - 39);
      ctx.lineTo(gx - 12.5, gy + 14);
      ctx.lineTo(gx + 12.5, gy + 14);
      ctx.lineTo(gx + 17.5, gy - 39);
      ctx.stroke();
      drawSteamWisps(ctx, [gx - 6, gx + 1], gy - 41, animTime, 22);
    } else {
      // Warm lemon-verbena herbal tea glass mug with lemon slice & mint
      drawRoundedRect(ctx, gx - 16, gy - 28, 32, 42, 5);
      ctx.fillStyle = makeLinGrad(ctx, gx, gy - 28, gx, gy + 14, [[0, '#fde68a'], [0.55, '#d97706'], [1, '#92400e']], '#d97706');
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gx + 18, gy - 7, 8, -Math.PI * 0.48, Math.PI * 0.48);
      ctx.stroke();
      drawLemonWedge(ctx, gx - 4, gy - 22, 8.5, 0.25);
      drawSteamWisps(ctx, [gx - 4, gx + 5], gy - 31, animTime, 20);
    }
  } else {
    // Vibrant juice / Caipirinha / Limonada / Cooler tumbler
    const isOrange = s.includes('laranja') || s.includes('sumo');
    const isPassion = s.includes('maracuja');
    const isCaipirinha = s.includes('caipirinha');
    const topCol = isOrange ? '#fb923c' : isPassion ? '#fde047' : isCaipirinha ? '#a3e635' : '#bef264';
    const botCol = isOrange ? '#ea580c' : isPassion ? '#d97706' : isCaipirinha ? '#4d7c0f' : '#65a30d';

    ctx.fillStyle = makeLinGrad(ctx, gx, gy - 35, gx, gy + 14, [[0, topCol], [1, botCol]], topCol);
    drawRoundedRect(ctx, gx - 17, gy - 35, 34, 49, 5);
    ctx.fill();

    // Translucent ice cubes & garnish
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(gx - 10, gy - 22, 8.5, 8.5);
    ctx.fillRect(gx + 1, gy - 12, 8.5, 8.5);
    if (isPassion) {
      ctx.fillStyle = '#1e293b';
      for (const [sx, sy] of [[-5, -28], [2, -26], [6, -30], [-1, -20]]) {
        ctx.beginPath();
        ctx.arc(gx + sx, gy + sy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (isCaipirinha) {
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(gx - 5, gy + 2, 7, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#ecfccb';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    // Citrus wheel perched on rim + mint sprig + straw
    drawLemonWedge(ctx, gx + 14, gy - 33, 9.5, -0.35);
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.ellipse(gx - 7, gy - 36, 5.5, 2.8, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(gx - 4, gy - 6);
    ctx.lineTo(gx - 12, gy - 47);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0;
    drawRoundedRect(ctx, gx - 17, gy - 35, 34, 49, 5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(gx - 11, gy - 26);
    ctx.lineTo(gx - 11, gy + 4);
    ctx.stroke();
  }
}

export function drawRealisticFoodForeground(ctx, venue, seatedMeal, px, py, animTime, drawRoundedRect) {
  const dish = classifyDish(seatedMeal);
  const s = mealSearchText(seatedMeal);
  const isRestaurant = venue?.interiorTheme?.layout === 'restaurant' || Boolean(venue?.interiorTheme?.orienteGrill);

  if (dish === 'skillet-steak') {
    // Authentic twin-handled Frigideira copper/stainless skillet (IMG00145.jpg)
    drawEspressoOrTeaCup(ctx, px - 104, py + 2, true);

    // Side brass skillet of golden batatas fritas
    const fx = px + 84;
    const fy = py - 24;
    drawContactShadow(ctx, fx + 1, fy + 6, 33, 16, 0.3);
    ctx.strokeStyle = '#b48a3e';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(fx - 31, fy, 7, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(fx + 31, fy, 7, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    ctx.fillStyle = makeRadGrad(ctx, fx - 8, fy - 4, 4, fx, fy, 32, [[0, '#a88950'], [1, '#665028']], '#8b6f3e');
    ctx.beginPath();
    ctx.ellipse(fx, fy, 32, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    drawFriesPile(ctx, fx, fy, 15, 0.9);

    drawCutleryAndNapkin(ctx, px, py, drawRoundedRect, true, true);
    drawCeramicPlate(ctx, px, py, 58, 34, 'porcelain');

    // Twin brass loop handles
    ctx.strokeStyle = '#b48a3e';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(px - 47, py + 1, 9.5, Math.PI * 0.45, Math.PI * 1.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px + 47, py - 1, 9.5, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();

    // Brushed stainless/copper frigideira pan
    ctx.fillStyle = makeLinGrad(
      ctx, px - 46, py - 26, px + 46, py + 26,
      [[0, '#7a6b5b'], [0.45, '#b0a89f'], [0.7, '#908579'], [1, '#5e5044']],
      '#908579'
    );
    ctx.beginPath();
    ctx.ellipse(px, py, 46, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b48a3e';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    for (const [sx, sy, rot] of [[-13, -4, -0.25], [14, -5, 0.2], [2, 9, -0.1]]) {
      ctx.save();
      ctx.translate(px + sx, py + sy);
      ctx.rotate(rot);
      ctx.fillStyle = '#7c4a32';
      ctx.beginPath();
      ctx.ellipse(0, 0, 19, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3b1d12';
      ctx.lineWidth = 2.0;
      for (const gx of [-10, -2, 6]) {
        ctx.beginPath();
        ctx.moveTo(gx - 3, -6);
        ctx.lineTo(gx + 3, 6);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(px + 22, py + 4);
    ctx.arc(px + 22, py + 4, 11, -0.7, 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fecaca';
    ctx.beginPath();
    ctx.moveTo(px + 22, py + 4);
    ctx.arc(px + 22, py + 4, 6.5, -0.65, 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(px - 6, py + 3, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    drawOlive(ctx, px - 22, py - 9, 4.5, 3.2, '#65a30d', 0.3);
    drawOlive(ctx, px - 15, py - 12, 4.2, 3.0, '#65a30d', -0.2);
    drawSteamWisps(ctx, [px - 14, px + 10], py - 12, animTime, 28);
    return;
  }

  drawCutleryAndNapkin(ctx, px, py, drawRoundedRect, dish === 'bitoque' || dish === 'prego' || dish === 'robalo', false);

  if (dish === 'frango-assado') {
    // Crispy golden-bronze Portuguese piri-piri roast chicken leg & breast, batatas fritas, rice mound & lemon wedge
    drawCeramicPlate(ctx, px, py, 58, 33, 'terracotta');
    drawFriesPile(ctx, px + 22, py + 8, 12, 0.82);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(px + 20, py - 9, 14, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Roasted chicken breast & drumstick with charred piri-piri glaze
    ctx.fillStyle = makeRadGrad(ctx, px - 18, py - 10, 3, px - 12, py - 2, 24, [[0, '#f59e0b'], [0.55, '#b45309'], [1, '#7c2d12']], '#b45309');
    ctx.beginPath();
    ctx.ellipse(px - 14, py - 3, 21, 13, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = makeRadGrad(ctx, px - 10, py + 6, 2, px - 14, py + 9, 16, [[0, '#ea580c'], [0.7, '#9a3412'], [1, '#451a03']], '#9a3412');
    ctx.beginPath();
    ctx.ellipse(px - 15, py + 9, 15, 7.5, 0.22, 0, Math.PI * 2);
    ctx.fill();
    // Drumstick bone tip
    ctx.fillStyle = '#f5e6c8';
    ctx.fillRect(px - 35, py + 5, 9, 3.8);
    // Charred grill stripes & piri-piri herb flecks
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    for (const gxOff of [-22, -14, -6]) {
      ctx.beginPath();
      ctx.moveTo(px + gxOff, py - 10);
      ctx.lineTo(px + gxOff + 4, py + 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(px - 16, py - 7, 3, 2.5);
    ctx.fillRect(px - 9, py - 2, 2.5, 2.5);
    drawLemonWedge(ctx, px + 32, py + 12, 8.2, 0.12);
    drawSteamWisps(ctx, [px - 16, px + 8], py - 13, animTime, 26);
  } else if (dish === 'conserva-sardinhas') {
    // Classic Portuguese rectangular silver sardine tin (conserva) with curled lid + tomato sauce + crusty Pao de Agua
    drawCeramicPlate(ctx, px, py, 58, 33, 'porcelain-cobalt');
    // Curled-back brushed tin lid
    ctx.fillStyle = makeLinGrad(ctx, px - 36, py - 20, px - 10, py - 8, [[0, '#94a3b8'], [0.5, '#f8fafc'], [1, '#64748b']], '#cbd5e1');
    drawRoundedRect(ctx, px - 36, py - 18, 22, 16, 3);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Main rectangular sardine tin rim & rich red tomato sauce bath
    ctx.fillStyle = makeLinGrad(ctx, px - 30, py - 12, px + 18, py + 18, [[0, '#e2e8f0'], [0.5, '#94a3b8'], [1, '#475569']], '#cbd5e1');
    drawRoundedRect(ctx, px - 30, py - 10, 46, 28, 5);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = makeRadGrad(ctx, px - 8, py + 2, 3, px - 7, py + 4, 22, [[0, '#ef4444'], [0.7, '#b91c1c'], [1, '#7f1d1d']], '#dc2626');
    drawRoundedRect(ctx, px - 26, py - 6, 38, 20, 3);
    ctx.fill();
    // 3 packed glistening silver sardines nestled in tomato sauce
    for (const sy of [-2, 4, 10]) {
      ctx.fillStyle = makeLinGrad(ctx, px - 23, py + sy, px + 9, py + sy, [[0, '#475569'], [0.45, '#e2e8f0'], [0.85, '#94a3b8'], [1, '#334155']], '#cbd5e1');
      ctx.beginPath();
      ctx.ellipse(px - 7, py + sy, 16, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crusty flour-dusted Pao de Agua roll beside the tin
    ctx.fillStyle = makeRadGrad(ctx, px + 30, py - 1, 2, px + 33, py + 4, 18, [[0, '#f59e0b'], [0.65, '#d97706'], [1, '#92400e']], '#d97706');
    ctx.beginPath();
    ctx.ellipse(px + 33, py + 3, 16, 12, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 251, 235, 0.58)';
    ctx.beginPath();
    ctx.ellipse(px + 31, py, 9, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (dish === 'bitoque') {
    drawCeramicPlate(ctx, px, py, 56, 32, isRestaurant ? 'terracotta' : 'porcelain-cobalt');
    // Steamed white rice dome + salad garnish
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(px + 22, py + 5, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.ellipse(px + 18, py - 11, 12, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Golden batatas fritas
    drawFriesPile(ctx, px - 20, py + 9, 10, 0.82);
    // Seared beef steak
    ctx.fillStyle = '#7c4a32';
    ctx.beginPath();
    ctx.ellipse(px - 10, py - 6, 22, 12, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b1d12';
    ctx.lineWidth = 1.6;
    for (const gx of [-18, -10, -2]) {
      ctx.beginPath();
      ctx.moveTo(px + gx - 2, py - 13);
      ctx.lineTo(px + gx + 3, py + 1);
      ctx.stroke();
    }
    // Glossy fried egg (ovo a cavalo!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(px - 10, py - 8, 13, 8.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = makeRadGrad(ctx, px - 11, py - 10, 1, px - 9, py - 8, 6.5, [[0, '#fef08a'], [0.45, '#facc15'], [1, '#d97706']], '#facc15');
    ctx.beginPath();
    ctx.arc(px - 9, py - 8.5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    drawSteamWisps(ctx, [px - 14, px + 8], py - 14, animTime, 26);
  } else if (dish === 'gambas') {
    // Sizzling terracotta cacoila dish with garlic olive oil, 5 coral-pink prawns & toasted garlic bread!
    drawCeramicPlate(ctx, px - 10, py + 2, 48, 29, 'terracotta');
    ctx.fillStyle = makeRadGrad(ctx, px - 14, py - 2, 4, px - 10, py + 2, 38, [[0, '#fde047'], [0.65, '#ca8a04'], [1, '#92400e']], '#ca8a04');
    ctx.beginPath();
    ctx.ellipse(px - 10, py + 2, 37, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [ox, oy, rot] of [[-24, -4, 0.3], [-4, -8, 1.1], [10, 2, 2.2], [-18, 9, -0.4], [-2, 10, 0.8]]) {
      ctx.save();
      ctx.translate(px + ox, py + oy);
      ctx.rotate(rot);
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, -0.6, Math.PI * 0.85);
      ctx.stroke();
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#15803d';
    for (const [hx, hy] of [[-12, 1], [-4, -2], [2, 6], [-18, 4]]) {
      ctx.fillRect(px + hx, py + hy, 2.8, 2.2);
    }
    drawLemonWedge(ctx, px + 14, py + 12, 8.5, -0.2);
    // Toasted garlic bread slices tucked beside cacoila
    for (const [bx, by, rot] of [[42, -10, 0.25], [48, 8, -0.18]]) {
      ctx.save();
      ctx.translate(px + bx, py + by);
      ctx.rotate(rot);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawSteamWisps(ctx, [px - 22, px - 6, px + 8], py - 10, animTime, 28);
  } else if (dish === 'sardinhas') {
    drawCeramicPlate(ctx, px, py, 56, 32, 'terracotta');
    // Rustic broa cornbread slice underneath
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.ellipse(px - 6, py + 3, 28, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    // 3 glistening silver-blue char-grilled sardines
    for (const [sy, rot] of [[-9, -0.06], [1, 0.03], [11, -0.04]]) {
      ctx.save();
      ctx.translate(px - 4, py + sy);
      ctx.rotate(rot);
      ctx.fillStyle = makeLinGrad(ctx, -26, 0, 26, 0, [[0, '#475569'], [0.45, '#cbd5e1'], [0.85, '#94a3b8'], [1, '#334155']], '#94a3b8');
      ctx.beginPath();
      ctx.ellipse(0, 0, 25, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6;
      for (const gx of [-11, -3, 5, 12]) {
        ctx.beginPath();
        ctx.moveTo(gx, -3.5);
        ctx.lineTo(gx, 3.5);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Roasted red & green pepper strips + boiled baby potato + lemon
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(px + 18, py - 14, 15, 4.2);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(px + 20, py - 8, 14, 4.0);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(px + 27, py + 2, 7.5, 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    drawLemonWedge(ctx, px + 26, py + 12, 8.5, 0.15);
    drawSteamWisps(ctx, [px - 14, px + 6], py - 12, animTime, 26);
  } else if (dish === 'robalo') {
    drawCeramicPlate(ctx, px, py, 56, 32, 'porcelain');
    // Roasted baby potatoes & green beans + glazed carrots
    for (const [bx, by] of [[18, -8], [28, -2], [20, 7]]) {
      ctx.fillStyle = '#d4a359';
      ctx.beginPath();
      ctx.ellipse(px + bx, py + by, 7.5, 5.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(px - 30, py + 10);
    ctx.lineTo(px - 6, py + 14);
    ctx.moveTo(px - 26, py + 14);
    ctx.lineTo(px - 2, py + 17);
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.fillRect(px + 8, py + 11, 14, 4.2);
    // Golden-seared sea bass fillet with crispy herb-flecked skin
    ctx.fillStyle = makeLinGrad(ctx, px - 30, py - 12, px + 10, py + 4, [[0, '#fef3c7'], [0.45, '#d4a359'], [1, '#78350f']], '#d4a359');
    ctx.beginPath();
    ctx.ellipse(px - 10, py - 4, 24, 11, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawLemonWedge(ctx, px - 28, py - 4, 8, -0.5);
    drawSteamWisps(ctx, [px - 16, px + 2], py - 12, animTime, 24);
  } else if (dish === 'polvo') {
    drawCeramicPlate(ctx, px, py, 56, 32, 'terracotta');
    for (const [bx, by] of [[18, -7], [26, 4], [14, 10]]) {
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.ellipse(px + bx, py + by, 8, 5.5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Coiled caramelized crimson-purple octopus tentacles
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 7.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(px - 14, py - 2, 13, 0.2, Math.PI * 1.45);
    ctx.stroke();
    ctx.strokeStyle = '#be123c';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(px - 4, py + 5, 11, -0.4, Math.PI * 1.1);
    ctx.stroke();
    ctx.fillStyle = '#15803d';
    for (const [hx, hy] of [[-18, -4], [-8, 3], [10, 0]]) {
      ctx.fillRect(px + hx, py + hy, 3, 2.5);
    }
    drawSteamWisps(ctx, [px - 16, px + 6], py - 12, animTime, 26);
  } else if (dish === 'caldo-verde') {
    drawCeramicPlate(ctx, px, py, 56, 32, 'terracotta');
    // Hand-thrown Portuguese tigela soup bowl
    ctx.fillStyle = '#9a3412';
    ctx.beginPath();
    ctx.ellipse(px - 8, py, 30, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = makeRadGrad(ctx, px - 12, py - 4, 4, px - 8, py, 24, [[0, '#65a30d'], [0.7, '#3f6212'], [1, '#1a2e05']], '#4d7c0f');
    ctx.beginPath();
    ctx.ellipse(px - 8, py, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Chourico slice & olive-oil swirl
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(px - 8, py, 14, 0.3, 2.2);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(px - 8, py, 7.5, 5.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(px - 10, py - 1, 2.2, 2.0);
    // 2 golden wedges of broa de milho
    for (const [bx, by, rot] of [[28, -5, 0.3], [28, 7, -0.25]]) {
      ctx.save();
      ctx.translate(px + bx, py + by);
      ctx.rotate(rot);
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawSteamWisps(ctx, [px - 16, px - 2], py - 10, animTime, 28);
  } else if (dish === 'pasteis-bacalhau') {
    drawCeramicPlate(ctx, px, py, 56, 32, 'porcelain-cobalt');
    // 4 crispy golden codfish fritters
    for (const [fx, fy, rot] of [[-16, -6, -0.2], [6, -7, 0.18], [-8, 6, 0.1], [14, 6, -0.15]]) {
      ctx.save();
      ctx.translate(px + fx, py + fy);
      ctx.rotate(rot);
      ctx.fillStyle = makeLinGrad(ctx, -12, -5, 12, 5, [[0, '#d97706'], [0.5, '#b45309'], [1, '#78350f']], '#b45309');
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawOlive(ctx, px - 28, py + 8);
    drawOlive(ctx, px - 22, py + 13);
    drawLemonWedge(ctx, px + 30, py + 10, 8.5, 0.1);
    drawSteamWisps(ctx, [px - 10, px + 8], py - 12, animTime, 22);
  } else if (dish === 'bacalhau-bras') {
    drawCeramicPlate(ctx, px, py, 56, 32, isRestaurant ? 'terracotta' : 'porcelain-cobalt');
    ctx.fillStyle = makeRadGrad(ctx, px - 8, py - 4, 4, px, py, 34, [[0, '#fef08a'], [0.65, '#eab308'], [1, '#b45309']], '#eab308');
    ctx.beginPath();
    ctx.ellipse(px, py, 33, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Crispy batata palha strands
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 8; i += 1) {
      const ox = -18 + (i % 4) * 12;
      const oy = i < 4 ? -5 : 5;
      ctx.beginPath();
      ctx.moveTo(px + ox - 5, py + oy - 2);
      ctx.lineTo(px + ox + 5, py + oy + 2);
      ctx.stroke();
    }
    drawOlive(ctx, px - 13, py - 1);
    drawOlive(ctx, px + 3, py + 4);
    drawOlive(ctx, px + 16, py - 3);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(px - 6, py - 8, 4, 3);
    ctx.fillRect(px + 9, py + 3, 4, 3);
    drawSteamWisps(ctx, [px - 10, px + 8], py - 12, animTime, 26);
  } else if (dish === 'burger') {
    drawCeramicPlate(ctx, px, py, 58, 33, 'porcelain');
    drawFriesPile(ctx, px + 26, py + 4, 12, 0.85);
    // Sesame brioche burger
    const bx = px - 14;
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(bx, py + 7, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.ellipse(bx, py + 2, 21, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bx - 16, py - 3, 32, 4.5);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(bx - 19, py - 6, 38, 4);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx - 15, py - 9, 30, 3.5);
    ctx.fillStyle = makeRadGrad(ctx, bx - 6, py - 14, 2, bx, py - 10, 21, [[0, '#f59e0b'], [1, '#b45309']], '#d97706');
    ctx.beginPath();
    ctx.ellipse(bx, py - 10, 20, 9.5, 0, Math.PI, Math.PI * 2);
    ctx.ellipse(bx, py - 10, 20, 4, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    for (const [sx, sy] of [[-7, -14], [0, -16], [7, -13]]) {
      ctx.beginPath();
      ctx.arc(bx + sx, py + sy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    drawSteamWisps(ctx, [bx - 4, px + 24], py - 14, animTime, 22);
  } else if (dish === 'bifana' || dish === 'prego') {
    drawCeramicPlate(ctx, px, py, 56, 32, isRestaurant ? 'terracotta' : 'porcelain');
    if (s.includes('prato')) {
      drawFriesPile(ctx, px + 20, py + 6, 12, 0.85);
      ctx.fillStyle = '#7c4a32';
      ctx.beginPath();
      ctx.ellipse(px - 14, py, 22, 13, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(px - 22, py - 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Crusty split papo-seco roll stuffed with braised pork/garlic steak
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(px - 6, py + 5, 29, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c4a32';
      ctx.beginPath();
      ctx.ellipse(px - 6, py - 1, 27, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(px - 6, py - 6, 28, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Small ramekin of yellow Portuguese mustard
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(px + 32, py + 4, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(px + 32, py + 4, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Optional chilled mini SUMOL can when ordering Food Court Bifana & Sumol!
    if (s.includes('sumol')) {
      drawAluminumCan(ctx, px + 94, py + 4, '#ca8a04', '#facc15', '#a16207', '#15803d', 'SUMOL', drawRoundedRect, 22, 40);
    }
    drawSteamWisps(ctx, [px - 12, px + 2], py - 13, animTime, 22);
  } else if (dish === 'tosta') {
    drawCeramicPlate(ctx, px, py, 56, 32, 'porcelain');
    // Two diagonal griddled toast triangles with dark press stripes & melted cheese/ham
    for (const [ox, oy, rot] of [[-12, 2, -0.18], [12, -2, 0.22]]) {
      ctx.save();
      ctx.translate(px + ox, py + oy);
      ctx.rotate(rot);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(-20, 12);
      ctx.lineTo(18, 12);
      ctx.lineTo(-16, -15);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.lineTo(-6, -4);
      ctx.moveTo(-2, 8);
      ctx.lineTo(2, -1);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-14, 12, 28, 3);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(-12, 15, 24, 2.5);
      ctx.restore();
    }
    drawSteamWisps(ctx, [px - 10, px + 8], py - 12, animTime, 20);
  } else if (dish === 'bread-savory') {
    drawCeramicPlate(ctx, px, py, 58, 33, isRestaurant ? 'terracotta' : 'porcelain-cobalt');
    if (s.includes('croquete')) {
      for (const [cx, cy, rot] of [[-16, -4, -0.25], [8, -5, 0.22], [-4, 8, -0.08]]) {
        ctx.save();
        ctx.translate(px + cx, py + cy);
        ctx.rotate(rot);
        ctx.fillStyle = makeLinGrad(ctx, -14, -6, 14, 6, [[0, '#d97706'], [0.5, '#b45309'], [1, '#78350f']], '#b45309');
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (s.includes('empada')) {
      // 3 fluted golden Portuguese empadas with crimped rims & glossy egg-wash domes
      for (const [ex, ey] of [[-18, -3], [16, -3], [-1, 9]]) {
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.ellipse(px + ex, py + ey + 3, 13.5, 8.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = makeRadGrad(ctx, px + ex - 3, py + ey - 2, 2, px + ex, py + ey, 13, [[0, '#fde68a'], [0.55, '#d97706'], [1, '#92400e']], '#d97706');
        ctx.beginPath();
        ctx.ellipse(px + ex, py + ey, 12.2, 7.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.includes('folhado')) {
      // Flaky layered diamond puff pastry with melted Queijo da Serra & pink presunto
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(px - 28, py + 4);
      ctx.lineTo(px, py - 14);
      ctx.lineTo(px + 28, py + 4);
      ctx.lineTo(px, py + 17);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(px - 16, py + 3, 32, 4);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(px - 14, py + 1, 28, 3);
      ctx.fillStyle = makeLinGrad(ctx, px - 22, py - 12, px + 22, py + 8, [[0, '#fde68a'], [0.55, '#d97706'], [1, '#92400e']], '#d97706');
      ctx.beginPath();
      ctx.moveTo(px - 26, py);
      ctx.lineTo(px, py - 16);
      ctx.lineTo(px + 26, py);
      ctx.lineTo(px, py + 12);
      ctx.closePath();
      ctx.fill();
    } else if (s.includes('quiche')) {
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(px - 22, py + 12);
      ctx.lineTo(px + 22, py + 4);
      ctx.lineTo(px - 14, py - 15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.moveTo(px - 18, py + 8);
      ctx.lineTo(px + 15, py + 3);
      ctx.lineTo(px - 12, py - 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.fillRect(px - 8, py - 2, 6, 4);
      ctx.fillRect(px + 2, py + 1, 5, 3);
    } else if (s.includes('chourico')) {
      // Wood-oven blistered Pao com Chourico split open revealing glistening smoky chourico slices
      ctx.fillStyle = makeRadGrad(ctx, px - 6, py - 4, 3, px, py, 34, [[0, '#d97706'], [0.65, '#92400e'], [1, '#451a03']], '#b45309');
      ctx.beginPath();
      ctx.ellipse(px, py, 34, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(px, py, 24, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const ox of [-11, -1, 9, 17]) {
        ctx.fillStyle = '#991b1b';
        ctx.beginPath();
        ctx.ellipse(px + ox, py, 6.2, 4.6, 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(px + ox - 2, py - 1, 2, 1.8);
      }
      ctx.fillStyle = 'rgba(255, 251, 235, 0.35)';
      ctx.beginPath();
      ctx.ellipse(px - 8, py - 10, 12, 3.8, -0.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Authentic artisanal Pao de Mafra country sourdough loaf with flour bloom, diagonal baker's ear scores, 2 cut slices & butter pat!
      ctx.fillStyle = makeRadGrad(ctx, px - 18, py - 6, 4, px - 12, py, 26, [[0, '#d97706'], [0.58, '#a16207'], [1, '#6b3410']], '#b45309');
      ctx.beginPath();
      ctx.ellipse(px - 12, py - 1, 25, 16, -0.08, 0, Math.PI * 2);
      ctx.fill();
      // White dusted artisan flour bloom over the crust dome
      ctx.fillStyle = 'rgba(255, 251, 235, 0.42)';
      ctx.beginPath();
      ctx.ellipse(px - 14, py - 5, 16, 9, -0.12, 0, Math.PI * 2);
      ctx.fill();
      // Curved diagonal baker's ear scoring slits with darker toasted edges
      ctx.strokeStyle = '#5c2808';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(px - 26, py - 6);
      ctx.quadraticCurveTo(px - 16, py - 1, px - 6, py + 7);
      ctx.moveTo(px - 20, py - 11);
      ctx.quadraticCurveTo(px - 10, py - 6, px, py + 2);
      ctx.stroke();
      ctx.strokeStyle = '#f5deb3';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px - 24, py - 5);
      ctx.quadraticCurveTo(px - 15, py - 1, px - 7, py + 6);
      ctx.stroke();
      // Two cut rustic bread slices beside the loaf showing dark crust + soft open cream crumb
      for (const [sx, sy, rot] of [[20, -4, 0.22], [26, 7, 0.14]]) {
        ctx.save();
        ctx.translate(px + sx, py + sy);
        ctx.rotate(rot);
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.ellipse(0, 0, 11.2, 5.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(180, 130, 70, 0.35)';
        ctx.fillRect(-4, -1, 2.2, 2.2);
        ctx.fillRect(3, 1, 2.0, 2.0);
        ctx.restore();
      }
      // Small pat of golden Portuguese butter (manteiga) on rim
      ctx.fillStyle = '#fde047';
      drawRoundedRect(ctx, px + 8, py - 17, 11, 7.5, 2);
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    drawSteamWisps(ctx, [px - 14, px + 6], py - 14, animTime, 22);
  } else if (dish === 'salad-fruit') {
    drawCeramicPlate(ctx, px, py, 56, 32, 'porcelain-cobalt');
    if (s.includes('oranges') || s.includes('laranja')) {
      for (const [ox, oy] of [[-16, -2], [8, -4], [-2, 8]]) {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(px + ox, py + oy, 11.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.includes('figo')) {
      for (const [ox, oy] of [[-14, -2], [6, -4], [-4, 8]]) {
        ctx.fillStyle = '#581c87';
        ctx.beginPath();
        ctx.arc(px + ox, py + oy, 9.5, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const [ax, ay] of [[20, 4], [26, -2], [18, -8]]) {
        ctx.fillStyle = '#d4a359';
        ctx.beginPath();
        ctx.ellipse(px + ax, py + ay, 4.5, 2.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (const [ox, oy] of [[-14, 0], [4, -4], [14, 6]]) {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(px + ox, py + oy, 11.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fca5a5';
        ctx.beginPath();
        ctx.arc(px + ox, py + oy, 8.2, 0, Math.PI * 2);
        ctx.fill();
      }
      drawOlive(ctx, px - 2, py + 9);
      drawOlive(ctx, px + 22, py - 5);
    }
  } else if (dish === 'arroz-doce') {
    drawCeramicPlate(ctx, px, py, 54, 31, 'porcelain-cobalt');
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.ellipse(px, py, 34, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cinnamon lattice diamond dusting
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.6;
    for (const o of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(px + o - 10, py - 10);
      ctx.lineTo(px + o + 10, py + 10);
      ctx.moveTo(px + o + 10, py - 10);
      ctx.lineTo(px + o - 10, py + 10);
      ctx.stroke();
    }
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(px - 10, py + 12);
    ctx.lineTo(px + 18, py - 10);
    ctx.stroke();
  } else if (dish === 'gelado') {
    drawContactShadow(ctx, px, py + 16, 26, 9, 0.28);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.beginPath();
    ctx.ellipse(px, py + 14, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(px - 3, py + 2, 6, 12);
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.arc(px - 9, py - 4, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.arc(px + 9, py - 6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(px + 10, py - 8);
    ctx.lineTo(px + 24, py - 24);
    ctx.stroke();
  } else {
    // Differentiated Portuguese pastry & optional espresso/tea/lemonade pairing
    const hasCup = s.includes('bica') || s.includes('espresso') || s.includes('cha') || s.includes('tea');
    if (hasCup) {
      drawEspressoOrTeaCup(ctx, px - 92, py + 2, s.includes('cha') || s.includes('tea'));
    }
    drawCeramicPlate(ctx, px, py, 56, 32, 'porcelain-cobalt');
    if (s.includes('travesseiro')) {
      // Elongated flaky golden Sintra almond pillow dusted with powdered sugar
      ctx.fillStyle = makeLinGrad(ctx, px - 30, py - 10, px + 30, py + 12, [[0, '#fde68a'], [0.55, '#d97706'], [1, '#92400e']], '#d97706');
      drawRoundedRect(ctx, px - 32, py - 12, 64, 24, 9);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(px, py - 2, 24, 7.5, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5deb3';
      for (const [ax, ay] of [[-14, -4], [0, -6], [13, -1], [-4, 3]]) {
        ctx.beginPath();
        ctx.ellipse(px + ax, py + ay, 3.8, 1.8, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.includes('bola de berlim') || s.includes('tarte')) {
      // Plump golden Portuguese Bola de Berlim filled with custard cream + almond tart wedge
      ctx.fillStyle = makeRadGrad(ctx, px - 18, py - 4, 3, px - 14, py + 2, 19, [[0, '#fbbf24'], [0.7, '#d97706'], [1, '#92400e']], '#d97706');
      ctx.beginPath();
      ctx.ellipse(px - 14, py + 2, 18, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(px - 14, py + 1, 14, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.ellipse(px - 14, py - 5, 11, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Caramelized almond tart slice
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 11);
      ctx.lineTo(px + 34, py + 3);
      ctx.lineTo(px + 12, py - 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5deb3';
      for (const [ax, ay] of [[14, -2], [20, 2], [26, 2], [16, 4]]) {
        ctx.beginPath();
        ctx.ellipse(px + ax, py + ay, 3.2, 1.6, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.includes('queijada') || s.includes('feijao')) {
      // Fluted golden cinnamon queijadas / pastel de feijao in crinkled paper cups
      for (const ox of [-15, 14]) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(px + ox, py + 3, 15.5, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = makeRadGrad(ctx, px + ox - 3, py - 2, 2, px + ox, py, 13, [[0, '#fde68a'], [0.6, '#d97706'], [1, '#92400e']], '#d97706');
        ctx.beginPath();
        ctx.ellipse(px + ox, py, 13, 8.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(120, 53, 15, 0.55)';
        ctx.beginPath();
        ctx.ellipse(px + ox, py - 1, 7.5, 4.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Pair of flaky blistered caramelized Pasteis de Nata / Pasteis de Belem
      for (const ox of [-15, 13]) {
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.ellipse(px + ox, py + 1.2, 15.2, 11.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.ellipse(px + ox, py, 13.0, 9.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = makeRadGrad(ctx, px + ox - 2, py - 2, 1.5, px + ox, py, 10.5, [[0, '#fef08a'], [0.6, '#facc15'], [1, '#ca8a04']], '#facc15');
        ctx.beginPath();
        ctx.ellipse(px + ox, py, 10.0, 7.0, 0, 0, Math.PI * 2);
        ctx.fill();
        // Signature dark caramelized custard blister spots
        ctx.fillStyle = '#5c2408';
        ctx.beginPath();
        ctx.ellipse(px + ox - 3, py - 1.5, 3.6, 2.2, 0.3, 0, Math.PI * 2);
        ctx.arc(px + ox + 3.5, py + 1.8, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (s.includes('lemonade')) {
      const lx = px + 92;
      ctx.fillStyle = makeLinGrad(ctx, lx, py - 22, lx, py + 14, [[0, '#fef08a'], [1, '#eab308']], '#fde047');
      drawRoundedRect(ctx, lx - 11, py - 20, 22, 34, 4);
      ctx.fill();
      drawLemonWedge(ctx, lx + 9, py - 18, 6.5, -0.35);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, lx - 11, py - 20, 22, 34, 4);
      ctx.stroke();
    }
    drawSteamWisps(ctx, [px - 14, px + 12], py - 10, animTime, 20);
  }
}

export function drawRealisticTabletopMeal3D(ctx, seatedMeal, p, pr, animTime, drawRoundedRect) {
  ctx.save();
  if (seatedMeal.servingType === 'glass') {
    const dt = classifyDrink(seatedMeal);
    if (dt === 'can-sumol') {
      drawAluminumCan(ctx, p.x, p.y - pr * 0.15, '#ca8a04', '#facc15', '#a16207', '#15803d', '', drawRoundedRect, pr * 0.85, pr * 1.45);
      ctx.restore();
      return;
    }
    if (dt === 'bottle-agua-pedras' || dt === 'bottle-compal') {
      const isAgua = dt === 'bottle-agua-pedras';
      ctx.fillStyle = isAgua ? '#15803d' : '#ea580c';
      drawRoundedRect(ctx, p.x - pr * 0.36, p.y - pr * 1.1, pr * 0.72, pr * 1.18, 3);
      ctx.fill();
      ctx.fillStyle = isAgua ? '#e2e8f0' : '#dc2626';
      ctx.fillRect(p.x - pr * 0.18, p.y - pr * 1.38, pr * 0.36, pr * 0.32);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(p.x - pr * 0.3, p.y - pr * 0.65, pr * 0.6, pr * 0.38);
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + pr * 0.18, pr * 0.62, pr * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const liqCol =
      dt === 'ginjinha' || dt === 'sangria' || dt === 'wine-red' || dt === 'porto' ? '#9f1239'
        : dt === 'imperial' ? '#f59e0b'
          : dt === 'espumante' ? '#fef08a'
            : dt === 'wine-white' ? '#bef264'
              : dt === 'galao-coffee-tea' ? '#c68d53'
                : '#84cc16';

    const gw = dt === 'espumante' ? pr * 0.28 : pr * 0.44;
    const gh = pr * 1.15;
    drawRoundedRect(ctx, p.x - gw, p.y - gh, gw * 2, gh + pr * 0.12, 3);
    ctx.fillStyle = liqCol;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, pr * 0.09);
    ctx.stroke();
    if (dt === 'imperial' || dt === 'galao-coffee-tea') {
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(p.x - gw, p.y - gh, gw * 2, gh * 0.24);
    } else if (dt === 'sangria' || dt === 'juice-cocktail') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(p.x + gw * 0.85, p.y - gh, pr * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(p.x - gw * 0.52, p.y - gh * 0.8);
    ctx.lineTo(p.x - gw * 0.52, p.y - pr * 0.05);
    ctx.stroke();
  } else {
    const dish = classifyDish(seatedMeal);
    if (dish === 'conserva-sardinhas') {
      ctx.fillStyle = '#cbd5e1';
      drawRoundedRect(ctx, p.x - pr * 0.85, p.y - pr * 0.42, pr * 1.3, pr * 0.84, 3);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      drawRoundedRect(ctx, p.x - pr * 0.72, p.y - pr * 0.3, pr * 1.04, pr * 0.6, 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(p.x - pr * 0.58, p.y - pr * 0.08, pr * 0.76, pr * 0.14);
      ctx.restore();
      return;
    }
    const isSkillet = dish === 'skillet-steak';
    const isTerracotta = dish === 'caldo-verde' || dish === 'sardinhas' || dish === 'polvo' || dish === 'gambas' || dish === 'bitoque' || dish === 'frango-assado';
    ctx.fillStyle = isSkillet ? '#908579' : isTerracotta ? '#b8532a' : '#ffffff';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, pr, pr * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isSkillet ? '#b48a3e' : isTerracotta ? '#7c2d12' : '#1d4ed8';
    ctx.lineWidth = Math.max(1.2, pr * 0.11);
    ctx.stroke();
    const dishCol =
      dish === 'caldo-verde' ? '#4d7c0f'
        : dish === 'sardinhas' ? '#94a3b8'
          : dish === 'gambas' ? '#fb7185'
            : dish === 'polvo' ? '#9f1239'
              : dish === 'frango-assado' ? '#b45309'
                : dish === 'skillet-steak' || dish === 'bitoque' ? '#7c4a32'
                  : '#d97706';
    ctx.fillStyle = dishCol;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, pr * 0.65, pr * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    if (dish === 'bitoque') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - pr * 0.06, pr * 0.28, pr * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(p.x, p.y - pr * 0.06, pr * 0.13, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(p.x + pr * 0.18, p.y - pr * 0.08, pr * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    drawSteamWisps(ctx, [p.x - pr * 0.25, p.x + pr * 0.22], p.y - pr * 0.3, animTime, pr * 1.15);
  }
  ctx.restore();
}
