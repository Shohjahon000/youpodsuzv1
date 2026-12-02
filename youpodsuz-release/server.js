const express = require('express');
const https = require('https');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.UZUM_API_KEY || '55OCxXJ6HQPkDKsYKGPazkYQgsQ3PBUkmYtgRj3YP3U=';
const SHOP_ID = 132562;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'youpods2026';

const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(STORE_PATH)) {
  fs.writeFileSync(STORE_PATH, JSON.stringify({ promos: [], videos: [] }, null, 2), 'utf8');
}

function readStore() {
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      hero: parsed.hero && typeof parsed.hero === 'object' ? parsed.hero : null,
      promos: Array.isArray(parsed.promos) ? parsed.promos : [],
      videos: Array.isArray(parsed.videos) ? parsed.videos : []
    };
  } catch {
    return { hero: null, promos: [], videos: [] };
  }
}

function writeStore(data) {
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

const adminTokens = new Set();

function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token || !adminTokens.has(token)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

app.use(express.json({ limit: '10mb' }));

// --- Cache ---
let productsCache = null;
let cacheTime = 0;
const reviewsCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 min

// --- Helpers ---
function httpsGetJson(hostname, fullPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname,
      path: fullPath,
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0',
        ...headers
      }
    };
    const req = https.request(opts, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try { resolve(JSON.parse(body)); }
        catch { reject(new Error(`Bad JSON from ${hostname}${fullPath}`)); }
      });
    });
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(); reject(new Error('Timeout')); });
    req.end();
  });
}

function uzumSellerGet(apiPath) {
  return httpsGetJson('api-seller.uzum.uz', '/api/seller-openapi' + apiPath, {
    'Authorization': API_KEY
  });
}

async function getProductsData() {
  const now = Date.now();
  if (productsCache && now - cacheTime < CACHE_TTL) return productsCache;
  const data = await uzumSellerGet(`/v1/product/shop/${SHOP_ID}?page=0&size=100`);
  if (Array.isArray(data.productList)) {
    data.productList = data.productList.filter(p => (p.quantityAvailable || 0) > 0);
    data.totalProductsAmount = data.productList.length;
  }
  productsCache = data;
  cacheTime = now;
  return data;
}

// Serve uploaded banner images
app.use('/uploads', express.static(UPLOADS_DIR));

app.use(express.static(path.join(__dirname, 'public'), {
  etag: false,
  maxAge: 0,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
}));

// --- API routes ---
app.get('/api/products', async (req, res) => {
  try {
    const data = await getProductsData();
    res.json(data);
  } catch (err) {
    console.error('Products error:', err.message);
    if (productsCache) return res.json(productsCache);
    res.status(502).json({ error: 'API unavailable' });
  }
});

app.get('/api/products/:id', async (req, res) => {
  const productId = parseInt(req.params.id, 10);
  if (!productId) return res.status(400).json({ error: 'Invalid product ID' });
  try {
    const data = await getProductsData();
    const list = data.productList || [];
    const idx = list.findIndex(p => p.productId === productId);
    if (idx === -1) return res.status(404).json({ error: 'Product not found' });
    res.json({
      product: list[idx],
      prevId: idx > 0 ? list[idx - 1].productId : null,
      nextId: idx < list.length - 1 ? list[idx + 1].productId : null
    });
  } catch (err) {
    console.error('Product detail error:', err.message);
    res.status(502).json({ error: 'API unavailable' });
  }
});

app.get('/api/products/:id/reviews', async (req, res) => {
  const productId = parseInt(req.params.id, 10);
  const page = Math.max(0, parseInt(req.query.page || '0', 10));
  const size = Math.min(20, Math.max(1, parseInt(req.query.size || '6', 10)));
  if (!productId) return res.status(400).json({ error: 'Invalid product ID' });

  const cacheKey = `${productId}:${page}:${size}`;
  const cached = reviewsCache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_TTL) {
    return res.json(cached.data);
  }

  try {
    const data = await httpsGetJson(
      'api.uzum.uz',
      `/api/product/${productId}/reviews?page=${page}&size=${size}`,
      { 'Accept-Language': 'uz-UZ' }
    );
    reviewsCache.set(cacheKey, { data, time: Date.now() });
    res.json(data);
  } catch (err) {
    console.error('Reviews error:', err.message);
    if (cached) return res.json(cached.data);
    res.status(502).json({ error: 'Reviews unavailable', payload: [] });
  }
});

app.get('/api/orders/count', async (req, res) => {
  try {
    const data = await uzumSellerGet(`/v2/fbs/orders/count?shopIds=${SHOP_ID}`);
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// --- Public Hero, Promos & Videos ---
app.get('/api/hero', (req, res) => {
  const store = readStore();
  const h = store.hero;
  res.json({ hero: h && h.active ? h : null });
});

app.get('/api/promos', (req, res) => {
  const store = readStore();
  const now = Date.now();
  const active = store.promos.filter(p => {
    if (p.active === false) return false;
    if (p.endDate && new Date(p.endDate).getTime() <= now) return false;
    return true;
  });
  res.json({ promos: active });
});

app.get('/api/videos', (req, res) => {
  const store = readStore();
  let videos = store.videos.filter(v => v.active !== false);
  if (req.query.productId) {
    videos = videos.filter(v => String(v.productId || '') === String(req.query.productId));
  }
  res.json({ videos });
});

// --- Admin API ---

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Noto‘g‘ri parol' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  adminTokens.add(token);
  res.json({ token });
});

app.get('/api/admin/store', requireAdmin, (req, res) => {
  res.json(readStore());
});

app.put('/api/admin/hero', requireAdmin, (req, res) => {
  const store = readStore();
  store.hero = {
    active: Boolean(req.body.active),
    titleUz: String(req.body.titleUz || '').trim(),
    titleRu: String(req.body.titleRu || '').trim(),
    priceText: String(req.body.priceText || '').trim(),
    imageUrl: String(req.body.imageUrl || '').trim(),
    linkUrl: String(req.body.linkUrl || '').trim(),
    updatedAt: new Date().toISOString()
  };
  writeStore(store);
  res.json({ hero: store.hero });
});

app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const { filename, dataUrl } = req.body || {};
  if (!dataUrl || typeof dataUrl !== 'string') {
    return res.status(400).json({ error: 'No image data' });
  }
  const match = dataUrl.match(/^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/i);
  if (!match) {
    return res.status(400).json({ error: 'Invalid image format' });
  }
  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const safeName = (filename || 'banner').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'banner';
  const outName = `${Date.now()}-${safeName}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, outName), Buffer.from(match[2], 'base64'));
  res.json({ url: `/uploads/${outName}` });
});

app.post('/api/admin/promos', requireAdmin, (req, res) => {
  const store = readStore();
  const item = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    titleUz: req.body.titleUz || '',
    titleRu: req.body.titleRu || '',
    descUz: req.body.descUz || '',
    descRu: req.body.descRu || '',
    bannerUrl: req.body.bannerUrl || '',
    linkUrl: req.body.linkUrl || '',
    endDate: req.body.endDate || '',
    active: req.body.active !== false,
    createdAt: new Date().toISOString()
  };
  store.promos.unshift(item);
  writeStore(store);
  res.json({ promo: item });
});

app.put('/api/admin/promos/:id', requireAdmin, (req, res) => {
  const store = readStore();
  const idx = store.promos.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  store.promos[idx] = { ...store.promos[idx], ...req.body, id: req.params.id };
  writeStore(store);
  res.json({ promo: store.promos[idx] });
});

app.delete('/api/admin/promos/:id', requireAdmin, (req, res) => {
  const store = readStore();
  store.promos = store.promos.filter(p => p.id !== req.params.id);
  writeStore(store);
  res.json({ ok: true });
});

app.post('/api/admin/videos', requireAdmin, (req, res) => {
  const store = readStore();
  const item = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    titleUz: req.body.titleUz || '',
    titleRu: req.body.titleRu || '',
    youtubeUrl: req.body.youtubeUrl || '',
    productId: String(req.body.productId || '').trim(),
    active: req.body.active !== false,
    createdAt: new Date().toISOString()
  };
  store.videos.unshift(item);
  writeStore(store);
  res.json({ video: item });
});

app.put('/api/admin/videos/:id', requireAdmin, (req, res) => {
  const store = readStore();
  const idx = store.videos.findIndex(v => v.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  store.videos[idx] = { ...store.videos[idx], ...req.body, id: req.params.id };
  writeStore(store);
  res.json({ video: store.videos[idx] });
});

app.delete('/api/admin/videos/:id', requireAdmin, (req, res) => {
  const store = readStore();
  store.videos = store.videos.filter(v => v.id !== req.params.id);
  writeStore(store);
  res.json({ ok: true });
});

// Admin page
app.get('/admin', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Separate product detail page
app.get('/product/:id', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'public', 'product.html'));
});

app.get('*', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`\n  🎧  YouPods.uz  →  http://localhost:${PORT}\n`));
