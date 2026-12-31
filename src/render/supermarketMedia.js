// Real Wikimedia Commons logos and store photographs for Lisbon supermarket chains:
// Pingo Doce, Continente (Bom Dia), and Minipreco.
// Safely returns null in headless Node.js tests where global Image is unavailable.

export const SUPERMARKET_BRANDS = {
  'pingo-doce': {
    key: 'pingo-doce',
    label: 'PINGO DOCE',
    primary: '#15803d',
    dark: '#14532d',
    accent: '#84cc16',
    awning: '#166534',
    logoBg: '#ffffff',
    slogan: 'Sabe bem pagar tao pouco',
    logoPath: './assets/supermarkets/pingo-doce-logo.png',
    storePath: './assets/supermarkets/pingo-doce-store.jpg'
  },
  continente: {
    key: 'continente',
    label: 'CONTINENTE',
    primary: '#dc2626',
    dark: '#991b1b',
    accent: '#f8fafc',
    awning: '#b91c1c',
    logoBg: '#ffffff',
    slogan: 'O que rende e ir ao Continente',
    logoPath: './assets/supermarkets/continente-logo.png',
    storePath: './assets/supermarkets/continente-store.jpg'
  },
  minipreco: {
    key: 'minipreco',
    label: 'MINIPRECO',
    primary: '#d92d20',
    dark: '#1e3a8a',
    accent: '#facc15',
    awning: '#1d4ed8',
    logoBg: '#ffffff',
    slogan: 'Mais perto, mais barato',
    logoPath: './assets/supermarkets/minipreco-logo.png',
    storePath: './assets/supermarkets/minipreco-store.jpg'
  }
};

const imageCache = new Map();

export function getSupermarketBrandFromStyle(styleOrTheme) {
  if (!styleOrTheme) return null;
  if (typeof styleOrTheme === 'string') {
    if (styleOrTheme === 'supermarket-pingo-doce') return 'pingo-doce';
    if (styleOrTheme === 'supermarket-continente') return 'continente';
    if (styleOrTheme === 'supermarket-minipreco') return 'minipreco';
    return null;
  }
  if (styleOrTheme.supermarketBrand && SUPERMARKET_BRANDS[styleOrTheme.supermarketBrand]) {
    return styleOrTheme.supermarketBrand;
  }
  return null;
}

export function getSupermarketImage(brandKey, kind = 'logo') {
  const brand = SUPERMARKET_BRANDS[brandKey];
  if (!brand) return null;
  const src = kind === 'store' ? brand.storePath : brand.logoPath;
  if (!src || typeof Image === 'undefined') return null;

  let entry = imageCache.get(src);
  if (!entry) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    entry = { img, failed: false };
    img.addEventListener?.('error', () => { entry.failed = true; });
    imageCache.set(src, entry);
  }
  if (entry.failed || !entry.img.complete || !(entry.img.naturalWidth > 0)) {
    return null;
  }
  return entry.img;
}

export function preloadAllSupermarketImages() {
  if (typeof Image === 'undefined') return Promise.resolve([]);
  const promises = [];
  for (const brand of Object.values(SUPERMARKET_BRANDS)) {
    for (const src of [brand.logoPath, brand.storePath]) {
      let entry = imageCache.get(src);
      if (!entry) {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        entry = { img, failed: false };
        img.addEventListener?.('error', () => { entry.failed = true; });
        imageCache.set(src, entry);
      }
      if (entry.img.complete) {
        promises.push(Promise.resolve(entry.img));
      } else {
        promises.push(new Promise((resolve) => {
          const done = () => resolve(entry.img);
          entry.img.addEventListener?.('load', done, { once: true });
          entry.img.addEventListener?.('error', done, { once: true });
        }));
      }
    }
  }
  return Promise.all(promises);
}

export function drawImageContain(ctx, img, x, y, w, h) {
  if (!img || !img.naturalWidth || !img.naturalHeight || w <= 0 || h <= 0 || typeof ctx.drawImage !== 'function') {
    return false;
  }
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let dw = w;
  let dh = h;
  let dx = x;
  let dy = y;
  if (imgRatio > boxRatio) {
    dh = w / imgRatio;
    dy = y + (h - dh) * 0.5;
  } else {
    dw = h * imgRatio;
    dx = x + (w - dw) * 0.5;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
  return true;
}

export function drawImageCover(ctx, img, x, y, w, h) {
  if (!img || !img.naturalWidth || !img.naturalHeight || w <= 0 || h <= 0 || typeof ctx.drawImage !== 'function') {
    return false;
  }
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  let sx = 0;
  let sy = 0;
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) * 0.5;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) * 0.5;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
  return true;
}
