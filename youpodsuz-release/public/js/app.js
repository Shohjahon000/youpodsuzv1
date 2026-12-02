/* ═══════════════════════════════════════════
   YouPods.uz  —  Home & Catalog (ShopLand Flow)
   ═══════════════════════════════════════════ */

const T = {
  uz: {
    'nav.catalog':     'Katalog',
    'nav.promos':      'Aksiyalar',
    'nav.videos':      'Video obzorlar',
    'nav.about':       'Biz haqimizda',
    'nav.care':        'Kafolat',
    'videos.title':    'Video obzorlar',
    'promos.empty':    'Hozircha faol aksiyalar yo‘q',
    'videos.empty':    'Hozircha video obzorlar yo‘q',
    'hero.eyebrow':    'YouPods.uz · Rasmiy do\'kon',
    'hero.h1a':        'Siz uchun',
    'hero.h1b':        'yaxshi ovoz.',
    'hero.subtitle':   'Premium simsiz quloqchinlar va geymer aksessuarlari. Modelingizni tanlang va Uzum Market’da buyurtma bering.',
    'hero.cta':        'Katalogni ko\'rish ↓',
    'hero.care':       'Kafolat haqida',
    'hero.proof':      'Uzum Market orqali muvaffaqiyatli buyurtmalar',
    'hero.tag':        'Siz uchun yaxshi ovoz',
    'cat.eyebrow':     'Modellar va aksessuarlar',
    'cat.title':       'Katalog',
    'cat.all':         'Barchasi',
    'cat.instock':     'Sotuvda',
    'cat.out':         'Tugadi',
    'cat.reviews':     'sharh',
    'cat.order':       '🛒 Uzumdan buyurtma',
    'cat.detail':      'Batafsil →',
    'about.eyebrow':   'Do\'kon haqida',
    'about.title':     'Biz haqimizda',
    'about.t1':        'YouPods.uz — O\'zbekistondagi ishonchli quloqchinlar va aksessuarlar do\'koni. Biz Uzum Market platformasi orqali sifatli mahsulotlarni qulay narxlarda taqdim etamiz.',
    'about.t2':        'Har bir mahsulot jo\'natilishdan oldin tekshiriladi va rasmiy kafolat bilan yetkaziladi.',
    'about.sold':      'Sotilgan',
    'about.products':  'Mahsulot',
    'about.rating':    'Reyting',
    'feat.w.t':        '6 oy kafolat',
    'feat.w.d':        'Barcha mahsulotlarga rasmiy kafolat beramiz',
    'feat.d.t':        'Tez yetkazib berish',
    'feat.d.d':        'Uzum Market orqali O\'zbekiston bo\'ylab 1 kunda yetkazish',
    'feat.p.t':        'Doimiy aloqa',
    'feat.p.d':        'Savollaringiz bo\'lsa Telegram orqali tezkor yordam',
    'footer.rights':   'Barcha huquqlar himoyalangan',
  },
  ru: {
    'nav.catalog':     'Каталог',
    'nav.promos':      'Акции',
    'nav.videos':      'Видеообзоры',
    'nav.about':       'О нас',
    'nav.care':        'Гарантия',
    'videos.title':    'Видеообзоры',
    'promos.empty':    'Активных акций пока нет',
    'videos.empty':    'Видеообзоров пока нет',
    'hero.eyebrow':    'YouPods.uz · Официальный магазин',
    'hero.h1a':        'Хороший звук',
    'hero.h1b':        'для вас.',
    'hero.subtitle':   'Премиальные беспроводные наушники и геймерские аксессуары. Выберите модель и закажите на Uzum Market.',
    'hero.cta':        'Смотреть каталог ↓',
    'hero.care':       'О гарантии',
    'hero.proof':      'Успешных заказов через Uzum Market',
    'hero.tag':        'Хороший звук для вас',
    'cat.eyebrow':     'Модели и аксессуары',
    'cat.title':       'Каталог',
    'cat.all':         'Все',
    'cat.instock':     'В наличии',
    'cat.out':         'Нет в наличии',
    'cat.reviews':     'отзывов',
    'cat.order':       '🛒 Заказать на Uzum',
    'cat.detail':      'Подробнее →',
    'about.eyebrow':   'О магазине',
    'about.title':     'О нас',
    'about.t1':        'YouPods.uz — надёжный магазин наушников и аксессуаров в Узбекистане. Мы предлагаем качественные товары по доступным ценам через Uzum Market.',
    'about.t2':        'Каждый товар проверяется перед отправкой и поставляется с официальной гарантией.',
    'about.sold':      'Продано',
    'about.products':  'Товаров',
    'about.rating':    'Рейтинг',
    'feat.w.t':        'Гарантия 6 месяцев',
    'feat.w.d':        'Официальная гарантия на все товары',
    'feat.d.t':        'Быстрая доставка',
    'feat.d.d':        'Доставка по Узбекистану через Uzum Market за 1 день',
    'feat.p.t':        'Всегда на связи',
    'feat.p.d':        'Быстрая поддержка в Telegram по любым вопросам',
    'footer.rights':   'Все права защищены',
  }
};

let lang = localStorage.getItem('yp_lang') || 'uz';
const t = key => (T[lang] && T[lang][key]) || key;

window._products = [];
window._hero = null;
window._promos = [];
window._videos = [];
let activeCategory = 'ALL';
let catalogPage = 1;
const CATALOG_PAGE_SIZE = 6;

const fmt = n => (n ?? 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function starsHTML(rating) {
  const r = parseFloat(rating) || 0;
  let s = '';
  for (let i = 1; i <= 5; i++) s += i <= Math.round(r) ? '★' : '☆';
  return s;
}
function esc(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}
function slug(title) {
  return title.toLowerCase().replace(/[ʻʼ''`]/g, '').replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}
function uzumURL(product) {
  const prefix = lang === 'ru' ? 'ru' : 'uz';
  return `https://uzum.uz/${prefix}/product/${slug(product.title)}-${product.productId}`;
}

function applyLang() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.documentElement.lang = lang;
  document.getElementById('langSwitch')?.setAttribute('data-active', lang);
  renderHeroFeatured();
  if (window._promos.length) renderPromos(window._promos);
  if (window._videos.length) renderVideos(window._videos);
  if (window._products.length) {
    renderCategoryTabs();
    renderCatalog();
  }
}

async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    const data = await res.json();
    if (data.productList) {
      window._products = data.productList;
      renderHeroFeatured();
      renderCategoryTabs();
      renderCatalog();
      updateStats(data.productList);
    }
  } catch (err) {
    console.error('Failed to load products:', err);
    document.getElementById('productsGrid').innerHTML =
      '<p style="text-align:center;color:var(--text2);grid-column:1/-1;padding:40px">Mahsulotlarni yuklashda xatolik</p>';
  }
}

function renderHeroFeatured() {
  const container = document.getElementById('heroFeatured');
  if (!container) return;

  const h = window._hero;
  if (h && h.active && (h.imageUrl || h.titleUz || h.titleRu)) {
    const title = lang === 'ru' ? (h.titleRu || h.titleUz) : (h.titleUz || h.titleRu);
    const img = h.imageUrl || '/images/logo.jpg';
    const price = h.priceText || '';
    const href = h.linkUrl || '';
    const isExt = /^https?:\/\//i.test(href);
    const inner = `
      <img src="${esc(img)}" alt="${esc(title)}">
      ${(title || price) ? `
      <div class="hero-featured-overlay">
        <span class="hero-featured-title">${esc(title)}</span>
        ${price ? `<span class="hero-featured-price">${esc(price)}</span>` : ''}
      </div>` : ''}
    `;
    container.innerHTML = href
      ? `<a href="${esc(href)}" ${isExt ? 'target="_blank" rel="noopener"' : ''} class="hero-featured-card">${inner}</a>`
      : `<div class="hero-featured-card">${inner}</div>`;
    return;
  }

  const top = [...window._products].sort((a, b) => (b.quantitySold || 0) - (a.quantitySold || 0))[0];
  if (!top) return;
  container.innerHTML = `
    <a href="/product/${top.productId}" class="hero-featured-card">
      <img src="${top.image}" alt="${esc(top.title)}">
      <div class="hero-featured-overlay">
        <span class="hero-featured-title">${esc(top.title)}</span>
        <span class="hero-featured-price">${fmt(top.price)} so'm</span>
      </div>
    </a>
  `;
}

function renderCategoryTabs() {
  const cats = [...new Set(window._products.map(p => p.category).filter(Boolean))];
  const tabs = document.getElementById('categoryTabs');
  if (!tabs) return;
  tabs.innerHTML = [
    `<button class="cat-tab ${activeCategory === 'ALL' ? 'active' : ''}" onclick="setCategory('ALL')">${t('cat.all')}</button>`,
    ...cats.map(c => `<button class="cat-tab ${activeCategory === c ? 'active' : ''}" onclick="setCategory('${esc(c)}')">${esc(c)}</button>`)
  ].join('');
}

function setCategory(cat) {
  activeCategory = cat;
  catalogPage = 1;
  renderCategoryTabs();
  renderCatalog();
}

function renderCatalog() {
  const filtered = activeCategory === 'ALL'
    ? window._products
    : window._products.filter(p => p.category === activeCategory);

  const totalPages = Math.max(1, Math.ceil(filtered.length / CATALOG_PAGE_SIZE));
  if (catalogPage > totalPages) catalogPage = totalPages;
  const start = (catalogPage - 1) * CATALOG_PAGE_SIZE;
  const slice = filtered.slice(start, start + CATALOG_PAGE_SIZE);

  document.getElementById('productsGrid').innerHTML = slice.map(p => {
    const inStock = p.quantityAvailable > 0;
    const badgeClass = inStock ? 'badge-instock' : 'badge-out';
    const badgeText = inStock ? t('cat.instock') : t('cat.out');
    const url = uzumURL(p);
    return `
      <div class="product-card" onclick="window.location.href='/product/${p.productId}'">
        <div class="product-img">
          <img src="${p.image}" alt="${esc(p.title)}" loading="lazy">
          <span class="product-badge ${badgeClass}">${badgeText}</span>
        </div>
        <div class="product-info">
          <span class="product-category">${esc(p.category || '')}</span>
          <h3 class="product-title">${esc(p.title)}</h3>
          <div class="product-rating">
            <span class="stars">${starsHTML(p.rating)}</span>
            <span class="rating-count">(${p.feedbackQuantity} ${t('cat.reviews')})</span>
          </div>
          <div class="product-price">${fmt(p.price)} so'm</div>
          <div class="product-actions">
            <a href="/product/${p.productId}" class="btn-detail" onclick="event.stopPropagation()">${t('cat.detail')}</a>
            <a href="${url}" target="_blank" rel="noopener" class="btn btn-uzum" onclick="event.stopPropagation()">${t('cat.order')}</a>
          </div>
        </div>
      </div>`;
  }).join('');

  const pag = document.getElementById('catalogPagination');
  if (totalPages <= 1) { pag.innerHTML = ''; return; }
  let html = `<button class="page-btn" ${catalogPage <= 1 ? 'disabled' : ''} onclick="changeCatalogPage(${catalogPage - 1})">‹</button>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<button class="page-btn ${i === catalogPage ? 'active' : ''}" onclick="changeCatalogPage(${i})">${i}</button>`;
  }
  html += `<button class="page-btn" ${catalogPage >= totalPages ? 'disabled' : ''} onclick="changeCatalogPage(${catalogPage + 1})">›</button>`;
  pag.innerHTML = html;
}

function changeCatalogPage(p) {
  catalogPage = p;
  renderCatalog();
  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
}

function updateStats(products) {
  const totalSold = products.reduce((s, p) => s + (p.quantitySold || 0), 0) * 10;
  const ratings = products.filter(p => parseFloat(p.rating) > 0).map(p => parseFloat(p.rating));
  const avgRating = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '—';

  const heroProof = document.getElementById('heroProofCount');
  if (heroProof) heroProof.innerHTML = `${fmt(totalSold)}<span>+</span>`;
  animateNumber('statSold', totalSold);
  animateNumber('statProducts', products.length);
  document.getElementById('statRating').textContent = avgRating;
}

function animateNumber(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const step = Math.max(1, Math.ceil(target / 35));
  const timer = setInterval(() => {
    current += step;
    if (current >= target) { current = target; clearInterval(timer); }
    el.textContent = fmt(current);
  }, 30);
}

// UI Listeners
window.addEventListener('scroll', () => {
  document.getElementById('scrollTop').classList.toggle('visible', window.scrollY > 450);
}, { passive: true });

document.getElementById('hamburger').addEventListener('click', () => {
  document.getElementById('hamburger').classList.toggle('active');
  document.getElementById('navLinks').classList.toggle('open');
});
document.getElementById('navLinks').addEventListener('click', e => {
  if (e.target.tagName === 'A') {
    document.getElementById('hamburger').classList.remove('active');
    document.getElementById('navLinks').classList.remove('open');
  }
});

document.getElementById('scrollTop').addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.getElementById('langSwitch').addEventListener('click', e => {
  const btn = e.target.closest('.lang-btn');
  if (!btn || btn.classList.contains('active')) return;
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.remove('active');
    b.setAttribute('aria-pressed', 'false');
  });
  btn.classList.add('active');
  btn.setAttribute('aria-pressed', 'true');
  lang = btn.dataset.lang;
  localStorage.setItem('yp_lang', lang);
  applyLang();
});

const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

document.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('yp_lang');
  if (saved) {
    lang = saved;
    document.querySelectorAll('.lang-btn').forEach(b => {
      const isAct = b.dataset.lang === lang;
      b.classList.toggle('active', isAct);
      b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    });
  }
  applyLang();
  loadProducts();
  document.querySelectorAll('.reveal:not(.visible)').forEach(el => observer.observe(el));
});

// ══════════ PROMOS & VIDEO REVIEWS ══════════
let promoTimerInterval = null;

function extractYtId(url) {
  if (!url) return '';
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : '';
}

async function loadPromosAndVideos() {
  try {
    const [hRes, pRes, vRes] = await Promise.all([
      fetch('/api/hero'),
      fetch('/api/promos'),
      fetch('/api/videos')
    ]);
    const [hData, pData, vData] = await Promise.all([hRes.json(), pRes.json(), vRes.json()]);
    window._hero = hData.hero || null;
    window._promos = pData.promos || [];
    window._videos = vData.videos || [];
    renderHeroFeatured();
    renderPromos(window._promos);
    renderVideos(window._videos);
  } catch (e) {
    console.error('Promos/Videos load error:', e);
  }
}

function renderPromos(promos, forceShow = false) {
  const sec = document.getElementById('promosSection');
  const grid = document.getElementById('promosGrid');
  if (!sec || !grid) return;
  if (!promos.length) {
    if (!forceShow) { sec.style.display = 'none'; return; }
    sec.style.display = 'block';
    grid.innerHTML = `<div class="section-empty">${esc(t('promos.empty'))}</div>`;
    return;
  }
  sec.style.display = 'block';
  const isRu = lang === 'ru';
  grid.innerHTML = promos.map(p => {
    const title = isRu ? (p.titleRu || p.titleUz) : (p.titleUz || p.titleRu);
    const desc = isRu ? (p.descRu || p.descUz) : (p.descUz || p.descRu);
    return `
      <div class="promo-card">
        <div>
          <span class="promo-badge">${isRu ? 'Акция' : 'Aksiya'}</span>
          <h3 class="promo-title">${esc(title)}</h3>
          ${desc ? `<p class="promo-desc">${esc(desc)}</p>` : ''}
          ${p.endDate ? `<div class="promo-timer" data-end="${esc(p.endDate)}"></div>` : ''}
          ${p.linkUrl ? `<a href="${esc(p.linkUrl)}" class="btn btn-primary">${isRu ? 'Подробнее →' : 'Batafsil →'}</a>` : ''}
        </div>
        ${p.bannerUrl ? `<img class="promo-banner" src="${esc(p.bannerUrl)}" alt="" onerror="this.style.display='none'">` : ''}
      </div>
    `;
  }).join('');

  if (promoTimerInterval) clearInterval(promoTimerInterval);
  const updateTimers = () => {
    document.querySelectorAll('.promo-timer[data-end]').forEach(el => {
      const diff = new Date(el.dataset.end).getTime() - Date.now();
      if (diff <= 0) { el.innerHTML = ''; return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      el.innerHTML = `
        <div class="timer-box"><strong>${d}</strong><span>kun</span></div>
        <div class="timer-box"><strong>${String(h).padStart(2,'0')}</strong><span>soat</span></div>
        <div class="timer-box"><strong>${String(m).padStart(2,'0')}</strong><span>daq</span></div>
        <div class="timer-box"><strong>${String(s).padStart(2,'0')}</strong><span>son</span></div>
      `;
    });
  };
  updateTimers();
  promoTimerInterval = setInterval(updateTimers, 1000);
}

function renderVideos(videos, forceShow = false) {
  const sec = document.getElementById('videosSection');
  const grid = document.getElementById('videosGrid');
  if (!sec || !grid) return;
  if (!videos.length) {
    if (!forceShow) { sec.style.display = 'none'; return; }
    sec.style.display = 'block';
    grid.innerHTML = `<div class="section-empty">${esc(t('videos.empty'))}</div>`;
    return;
  }
  sec.style.display = 'block';
  const isRu = lang === 'ru';
  grid.innerHTML = videos.map(v => {
    const ytId = extractYtId(v.youtubeUrl);
    if (!ytId) return '';
    const title = isRu ? (v.titleRu || v.titleUz) : (v.titleUz || v.titleRu);
    return `
      <div class="video-card" onclick="openYtModal('${ytId}')">
        <div class="video-thumb-wrap">
          <img src="https://img.youtube.com/vi/${ytId}/hqdefault.jpg" alt="" loading="lazy">
          <div class="video-play"><span>▶</span></div>
        </div>
        <div class="video-title">${esc(title)}</div>
      </div>
    `;
  }).join('');
}

document.querySelectorAll('a[href="#promosSection"], a[href="#videosSection"]').forEach(link => {
  link.addEventListener('click', (e) => {
    const targetId = link.getAttribute('href').slice(1);
    if (targetId === 'promosSection' && !window._promos.length) renderPromos([], true);
    if (targetId === 'videosSection' && !window._videos.length) renderVideos([], true);
  });
});

function openYtModal(ytId) {
  const modal = document.getElementById('ytModal');
  const wrap = document.getElementById('ytFrameWrap');
  wrap.innerHTML = `<iframe src="https://www.youtube.com/embed/${ytId}?autoplay=1" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
  modal.classList.add('open');
}

function closeYtModal(e) {
  if (e && e.target !== e.currentTarget) return;
  const modal = document.getElementById('ytModal');
  modal.classList.remove('open');
  document.getElementById('ytFrameWrap').innerHTML = '';
}

loadPromosAndVideos();
