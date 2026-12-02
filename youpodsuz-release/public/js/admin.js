let token = localStorage.getItem('youpods_admin_token') || '';
let storeData = { hero: null, promos: [], videos: [] };
let adminProducts = [];

async function loadAdminProducts() {
  try {
    const res = await fetch('/api/products');
    const data = await res.json();
    adminProducts = data.productList || [];
    const sel = document.getElementById('videoProductId');
    if (sel) {
      sel.innerHTML = '<option value="">Umumiy (barcha uchun)</option>' +
        adminProducts.map(p => `<option value="${esc(p.productId)}">${esc(p.title)}</option>`).join('');
    }
  } catch {}
}

function authHeaders() {
  return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
}

function esc(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function extractYtId(url) {
  if (!url) return '';
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : '';
}

async function init() {
  if (!token) return showLogin();
  const res = await fetch('/api/admin/store', { headers: authHeaders() });
  if (res.status === 401) {
    localStorage.removeItem('youpods_admin_token');
    token = '';
    return showLogin();
  }
  storeData = await res.json();
  document.getElementById('loginBox').style.display = 'none';
  document.getElementById('adminApp').style.display = 'block';
  document.getElementById('logoutBtn').style.display = 'inline-block';
  populateHeroForm();
  await loadAdminProducts();
  renderPromos();
  renderVideos();
}

function showLogin() {
  document.getElementById('loginBox').style.display = 'block';
  document.getElementById('adminApp').style.display = 'none';
  document.getElementById('logoutBtn').style.display = 'none';
}

function logout() {
  localStorage.removeItem('youpods_admin_token');
  token = '';
  showLogin();
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = document.getElementById('loginPassword').value;
  const errEl = document.getElementById('loginErr');
  errEl.textContent = '';
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  });
  const data = await res.json();
  if (!res.ok) {
    errEl.textContent = data.error || 'Xatolik';
    return;
  }
  token = data.token;
  localStorage.setItem('youpods_admin_token', token);
  init();
});

function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.getElementById('tab-hero').style.display = tab === 'hero' ? 'grid' : 'none';
  document.getElementById('tab-promos').style.display = tab === 'promos' ? 'grid' : 'none';
  document.getElementById('tab-videos').style.display = tab === 'videos' ? 'grid' : 'none';
}

function uploadImageFile(file, onDone) {
  const reader = new FileReader();
  reader.onload = async () => {
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ filename: file.name, dataUrl: reader.result })
    });
    const data = await res.json();
    if (data.url) onDone(data.url);
  };
  reader.readAsDataURL(file);
}

// --- Hero Banner ---
function populateHeroForm() {
  const h = storeData.hero || {};
  document.getElementById('heroActive').checked = Boolean(h.active);
  document.getElementById('heroImageUrl').value = h.imageUrl || '';
  document.getElementById('heroTitleUz').value = h.titleUz || '';
  document.getElementById('heroTitleRu').value = h.titleRu || '';
  document.getElementById('heroPriceText').value = h.priceText || '';
  document.getElementById('heroLinkUrl').value = h.linkUrl || '';
  renderHeroPreview();
}

function renderHeroPreview() {
  const img = document.getElementById('heroImageUrl').value.trim() || '/images/logo.jpg';
  const title = document.getElementById('heroTitleUz').value.trim() || 'Sarlavha';
  const price = document.getElementById('heroPriceText').value.trim();
  const active = document.getElementById('heroActive').checked;
  document.getElementById('heroPreview').innerHTML = `
    <div class="hero-featured-card" style="max-width:420px;opacity:${active ? 1 : 0.55}">
      <img src="${esc(img)}" alt="" onerror="this.src='/images/logo.jpg'">
      <div class="hero-featured-overlay">
        <span class="hero-featured-title">${esc(title)}</span>
        ${price ? `<span class="hero-featured-price">${esc(price)}</span>` : ''}
      </div>
    </div>
    <p style="font-size:12px;color:rgba(255,255,255,0.55);margin-top:10px">
      ${active ? '✅ Maxsus banner faol (bosh sahifada shu ko‘rinadi)' : 'ℹ️ O‘chiq — bosh sahifada avtomatik top mahsulot ko‘rinadi'}
    </p>
  `;
}

['heroActive', 'heroImageUrl', 'heroTitleUz', 'heroPriceText'].forEach(id => {
  document.getElementById(id).addEventListener('input', renderHeroPreview);
  document.getElementById(id).addEventListener('change', renderHeroPreview);
});

document.getElementById('heroFile').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  uploadImageFile(file, url => {
    document.getElementById('heroImageUrl').value = url;
    document.getElementById('heroActive').checked = true;
    renderHeroPreview();
  });
});

document.getElementById('heroForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    active: document.getElementById('heroActive').checked,
    imageUrl: document.getElementById('heroImageUrl').value.trim(),
    titleUz: document.getElementById('heroTitleUz').value.trim(),
    titleRu: document.getElementById('heroTitleRu').value.trim(),
    priceText: document.getElementById('heroPriceText').value.trim(),
    linkUrl: document.getElementById('heroLinkUrl').value.trim(),
  };
  const res = await fetch('/api/admin/hero', {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(payload)
  });
  const msgEl = document.getElementById('heroMsg');
  if (res.ok) {
    msgEl.textContent = 'Saqlandi!';
    setTimeout(() => { msgEl.textContent = ''; }, 2500);
    init();
  }
});

// --- Upload banner ---
document.getElementById('promoFile').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  uploadImageFile(file, url => {
    document.getElementById('promoBannerUrl').value = url;
  });
});

// --- Promos ---
document.getElementById('promoForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('promoId').value;
  const payload = {
    titleUz: document.getElementById('promoTitleUz').value.trim(),
    titleRu: document.getElementById('promoTitleRu').value.trim(),
    descUz: document.getElementById('promoDescUz').value.trim(),
    descRu: document.getElementById('promoDescRu').value.trim(),
    endDate: document.getElementById('promoEndDate').value,
    bannerUrl: document.getElementById('promoBannerUrl').value.trim(),
    linkUrl: document.getElementById('promoLinkUrl').value.trim(),
  };
  const url = id ? `/api/admin/promos/${id}` : '/api/admin/promos';
  const method = id ? 'PUT' : 'POST';
  await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(payload) });
  resetPromoForm();
  init();
});

function resetPromoForm() {
  document.getElementById('promoForm').reset();
  document.getElementById('promoId').value = '';
  document.getElementById('promoFormTitle').textContent = 'Yangi aksiya qo‘shish';
}

function editPromo(id) {
  const p = storeData.promos.find(x => x.id === id);
  if (!p) return;
  document.getElementById('promoId').value = p.id;
  document.getElementById('promoTitleUz').value = p.titleUz || '';
  document.getElementById('promoTitleRu').value = p.titleRu || '';
  document.getElementById('promoDescUz').value = p.descUz || '';
  document.getElementById('promoDescRu').value = p.descRu || '';
  document.getElementById('promoEndDate').value = p.endDate || '';
  document.getElementById('promoBannerUrl').value = p.bannerUrl || '';
  document.getElementById('promoLinkUrl').value = p.linkUrl || '';
  document.getElementById('promoFormTitle').textContent = 'Aksiyani tahrirlash';
}

async function togglePromo(id, active) {
  await fetch(`/api/admin/promos/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ active: !active })
  });
  init();
}

async function deletePromo(id) {
  if (!confirm('Aksiyani o‘chirasizmi?')) return;
  await fetch(`/api/admin/promos/${id}`, { method: 'DELETE', headers: authHeaders() });
  init();
}

function renderPromos() {
  const el = document.getElementById('promoList');
  if (!storeData.promos.length) {
    el.innerHTML = '<p style="color:rgba(255,255,255,0.5);font-size:14px">Hozircha aksiyalar yo‘q.</p>';
    return;
  }
  el.innerHTML = storeData.promos.map(p => `
    <div class="item-row">
      <img class="item-thumb" src="${esc(p.bannerUrl || '/images/logo.jpg')}" alt="" onerror="this.src='/images/logo.jpg'">
      <div class="item-info">
        <div class="item-title">${esc(p.titleUz || p.titleRu)}</div>
        <div class="item-meta">${p.endDate ? 'Tugash: ' + esc(p.endDate.replace('T', ' ')) : 'Muddatsiz'}</div>
      </div>
      <div class="item-actions">
        <button class="btn-sm ${p.active !== false ? 'on' : ''}" onclick="togglePromo('${p.id}', ${p.active !== false})">${p.active !== false ? 'Faol' : 'O‘chiq'}</button>
        <button class="btn-sm" onclick="editPromo('${p.id}')">Tahrir</button>
        <button class="btn-sm danger" onclick="deletePromo('${p.id}')">O‘chirish</button>
      </div>
    </div>
  `).join('');
}

// --- Videos ---
document.getElementById('videoForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('videoId').value;
  const payload = {
    youtubeUrl: document.getElementById('videoUrl').value.trim(),
    titleUz: document.getElementById('videoTitleUz').value.trim(),
    titleRu: document.getElementById('videoTitleRu').value.trim(),
    productId: document.getElementById('videoProductId').value,
  };
  const url = id ? `/api/admin/videos/${id}` : '/api/admin/videos';
  const method = id ? 'PUT' : 'POST';
  await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(payload) });
  resetVideoForm();
  init();
});

function resetVideoForm() {
  document.getElementById('videoForm').reset();
  document.getElementById('videoId').value = '';
  document.getElementById('videoFormTitle').textContent = 'Yangi YouTube video qo‘shish';
}

function editVideo(id) {
  const v = storeData.videos.find(x => x.id === id);
  if (!v) return;
  document.getElementById('videoId').value = v.id;
  document.getElementById('videoUrl').value = v.youtubeUrl || '';
  document.getElementById('videoTitleUz').value = v.titleUz || '';
  document.getElementById('videoTitleRu').value = v.titleRu || '';
  document.getElementById('videoProductId').value = v.productId || '';
  document.getElementById('videoFormTitle').textContent = 'Videoni tahrirlash';
}

async function toggleVideo(id, active) {
  await fetch(`/api/admin/videos/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ active: !active })
  });
  init();
}

async function deleteVideo(id) {
  if (!confirm('Videoni o‘chirasizmi?')) return;
  await fetch(`/api/admin/videos/${id}`, { method: 'DELETE', headers: authHeaders() });
  init();
}

function renderVideos() {
  const el = document.getElementById('videoList');
  if (!storeData.videos.length) {
    el.innerHTML = '<p style="color:rgba(255,255,255,0.5);font-size:14px">Hozircha video obzorlar yo‘q.</p>';
    return;
  }
  el.innerHTML = storeData.videos.map(v => {
    const ytId = extractYtId(v.youtubeUrl);
    const thumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '/images/logo.jpg';
    const prod = v.productId ? adminProducts.find(p => String(p.productId) === String(v.productId)) : null;
    const prodLabel = prod ? prod.title : (v.productId ? `Mahsulot #${v.productId}` : 'Umumiy');
    return `
      <div class="item-row">
        <img class="item-thumb" src="${thumb}" alt="">
        <div class="item-info">
          <div class="item-title">${esc(v.titleUz || v.titleRu)}</div>
          <div class="item-meta">${esc(prodLabel)} · ${esc(v.youtubeUrl)}</div>
        </div>
        <div class="item-actions">
          <button class="btn-sm ${v.active !== false ? 'on' : ''}" onclick="toggleVideo('${v.id}', ${v.active !== false})">${v.active !== false ? 'Faol' : 'O‘chiq'}</button>
          <button class="btn-sm" onclick="editVideo('${v.id}')">Tahrir</button>
          <button class="btn-sm danger" onclick="deleteVideo('${v.id}')">O‘chirish</button>
        </div>
      </div>
    `;
  }).join('');
}

init();
