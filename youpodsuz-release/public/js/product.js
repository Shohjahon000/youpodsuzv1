/* ═══════════════════════════════════════════
   YouPods.uz  —  Product Detail Page
   ═══════════════════════════════════════════ */

const T = {
  uz: {
    'nav.catalog':     'Katalog',
    'nav.features':    'Afzalliklar',
    'nav.about':       'Biz haqimizda',
    'nav.care':        'Kafolat',
    'hero.tag':        'Siz uchun yaxshi ovoz',
    'hero.title':      'Siz uchun yaxshi ovoz',
    'cat.reviews':     'sharh',
    'cat.order':       '🛒 Uzumdan buyurtma berish',
    'cat.pcs':         'dona',
    'cat.stock':       'Mavjudligi',
    'cat.soldTotal':   'Sotilgan',
    'cat.weight':      'Vazni',
    'cat.size':        'O\'lchami',
    'cat.color':       'Variant / Rang',
    'detail.back':     'Katalogga qaytish',
    'detail.prev':     '← Oldingi',
    'detail.next':     'Keyingi →',
    'detail.inStock':  'Stokda bor',
    'detail.outStock': 'Hozircha tugagan',
    'reviews.title':   'Xaridorlar sharhlari',
    'reviews.empty':   'Hozircha sharhlar yo\'q',
    'reviews.pros':    'Afzalliklari:',
    'reviews.cons':    'Kamchiliklari:',
    'reviews.comment': 'Izoh:',
    'reviews.reply':   'Do\'kon javobi (youpodsuz):',
    'reviews.anon':    'Xaridor',
    'reviews.loading': 'Sharhlar yuklanmoqda...',
    'reviews.more':    'Ochish ↓',
    'reviews.less':    'Yopish ↑',
    'videos.title':    'Video obzor',
    'footer.rights':   'Barcha huquqlar himoyalangan',
  },
  ru: {
    'nav.catalog':     'Каталог',
    'nav.features':    'Преимущества',
    'nav.about':       'О нас',
    'nav.care':        'Гарантия',
    'hero.tag':        'Хороший звук для вас',
    'hero.title':      'Хороший звук для вас',
    'cat.reviews':     'отзывов',
    'cat.order':       '🛒 Заказать на Uzum',
    'cat.pcs':         'шт.',
    'cat.stock':       'Наличие',
    'cat.soldTotal':   'Купили',
    'cat.weight':      'Вес',
    'cat.size':        'Размер',
    'cat.color':       'Вариант / Цвет',
    'detail.back':     'Назад в каталог',
    'detail.prev':     '← Пред.',
    'detail.next':     'След. →',
    'detail.inStock':  'В наличии',
    'detail.outStock': 'Нет в наличии',
    'reviews.title':   'Отзывы покупателей',
    'reviews.empty':   'Пока нет отзывов',
    'reviews.pros':    'Достоинства:',
    'reviews.cons':    'Недостатки:',
    'reviews.comment': 'Комментарий:',
    'reviews.reply':   'Ответ магазина (youpodsuz):',
    'reviews.anon':    'Покупатель',
    'reviews.loading': 'Загрузка отзывов...',
    'reviews.more':    'Открыть ↓',
    'reviews.less':    'Свернуть ↑',
    'videos.title':    'Видеообзор',
    'footer.rights':   'Все права защищены',
  }
};

let lang = localStorage.getItem('yp_lang') || 'uz';
const t = key => (T[lang] && T[lang][key]) || key;

let productData = null;
let prevId = null;
let nextId = null;
let activeSkuIndex = 0;
let reviewsPage = 0;
const REVIEWS_PAGE_SIZE = 6;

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
  return title.toLowerCase()
    .replace(/[ʻʼ''`]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
function uzumURL(product) {
  const prefix = lang === 'ru' ? 'ru' : 'uz';
  return `https://uzum.uz/${prefix}/product/${slug(product.title)}-${product.productId}`;
}
function formatDate(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'uz-UZ', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  } catch { return ''; }
}
function toHighImg(url) {
  if (!url) return '';
  if (url.includes('/t_product_')) return url;
  return url.replace(/\/$/, '') + '/t_product_540_high.jpg';
}

function applyLang() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.documentElement.lang = lang;
  document.getElementById('langSwitch')?.setAttribute('data-active', lang);
  if (productData) renderProduct(false);
}

async function loadProduct() {
  const m = window.location.pathname.match(/\/product\/(\d+)/);
  if (!m) { window.location.href = '/'; return; }
  const productId = m[1];

  try {
    const res = await fetch(`/api/products/${productId}`);
    if (!res.ok) { window.location.href = '/'; return; }
    const data = await res.json();
    productData = data.product;
    prevId = data.prevId;
    nextId = data.nextId;
    document.title = `${productData.title} — YouPods.uz`;
    renderProduct(true);
  } catch (err) {
    console.error('Failed to load product:', err);
    document.getElementById('productDetailContent').innerHTML =
      '<div class="reviews-empty">Mahsulot topilmadi</div>';
  }
}

function renderProduct(fetchReviewsNow = true) {
  const p = productData;
  const skus = p.skuList || [];
  const sku = skus[activeSkuIndex] || skus[0];
  const dim = sku?.skuDimension;
  const url = uzumURL(p);
  const price = sku?.price ?? p.price;
  const stock = sku?.quantityAvailable ?? p.quantityAvailable;
  const inStock = stock > 0;

  document.getElementById('productPageNav').innerHTML = `
    <a class="page-nav-btn ${!prevId ? 'disabled' : ''}" ${prevId ? `href="/product/${prevId}"` : 'aria-disabled="true"'}>${t('detail.prev')}</a>
    <a class="page-nav-btn ${!nextId ? 'disabled' : ''}" ${nextId ? `href="/product/${nextId}"` : 'aria-disabled="true"'}>${t('detail.next')}</a>
  `;

  const imgs = [];
  if (p.image) imgs.push(p.image);
  skus.forEach(s => {
    const hi = toHighImg(s.previewImage);
    if (hi && !imgs.includes(hi)) imgs.push(hi);
  });

  const carouselHTML = `
    <div class="carousel" id="productCarousel">
      <div class="carousel-track" id="carouselTrack">
        ${imgs.map((src, i) => `
          <div class="carousel-slide">
            <img src="${src}" alt="${esc(p.title)} ${i + 1}">
          </div>
        `).join('')}
      </div>
      ${imgs.length > 1 ? `
        <button class="carousel-btn carousel-prev" onclick="moveCarousel(-1)" aria-label="Previous">‹</button>
        <button class="carousel-btn carousel-next" onclick="moveCarousel(1)" aria-label="Next">›</button>
        <div class="carousel-dots" id="carouselDots">
          ${imgs.map((_, i) => `<button class="carousel-dot ${i === 0 ? 'active' : ''}" onclick="goCarousel(${i})" aria-label="Slide ${i + 1}"></button>`).join('')}
        </div>
      ` : ''}
    </div>
  `;

  const skuChips = skus.length > 1 ? `
    <div class="sku-label">${t('cat.color')}</div>
    <div class="sku-variants">
      ${skus.map((s, i) => `
        <button class="sku-chip ${i === activeSkuIndex ? 'active' : ''}" onclick="selectSku(${i})">
          ${esc(s.characteristics || s.skuTitle || `Variant ${i + 1}`)}
        </button>
      `).join('')}
    </div>
  ` : '';

  document.getElementById('productDetailContent').innerHTML = `
    <div class="detail-grid">
      ${carouselHTML}
      <div class="detail-info">
        <span class="detail-category">${esc(p.category || '')}</span>
        <h1 class="detail-title">${esc(p.title)}</h1>

        <div class="detail-meta">
          <div class="detail-rating">
            <span class="stars">${starsHTML(p.rating)}</span>
            <span><strong>${p.rating || '0'}</strong> (${p.feedbackQuantity} ${t('cat.reviews')})</span>
          </div>
          ${p.quantitySold > 0 ? `<span class="detail-sold-pill">${p.quantitySold * 10} ${t('cat.pcs')} ${t('cat.soldTotal').toLowerCase()}</span>` : ''}
        </div>

        <div class="detail-price-box">
          <span class="detail-price">${fmt(price)} so'm</span>
          <span class="detail-stock ${inStock ? 'in' : 'out'}">
            ${inStock ? `${t('detail.inStock')} (${stock} ${t('cat.pcs')})` : t('detail.outStock')}
          </span>
        </div>

        ${skuChips}

        <div class="specs-card">
          <table class="specs-table">
            <tr><td>${t('cat.stock')}</td><td>${stock} ${t('cat.pcs')}</td></tr>
            <tr><td>${t('cat.soldTotal')}</td><td>${(p.quantitySold || 0) * 10} ${t('cat.pcs')}</td></tr>
            ${dim?.weight ? `<tr><td>${t('cat.weight')}</td><td>${dim.weight} g</td></tr>` : ''}
            ${dim?.length ? `<tr><td>${t('cat.size')}</td><td>${dim.length}×${dim.width}×${dim.height} mm</td></tr>` : ''}
          </table>
        </div>

        <div class="detail-cta-wrap">
          <a href="${url}" target="_blank" rel="noopener" class="btn btn-uzum btn-lg">${t('cat.order')}</a>
        </div>
      </div>
    </div>

    <section class="reviews-section">
      <div class="reviews-header">
        <h2>${t('reviews.title')}</h2>
        <div class="reviews-summary">
          <span class="stars">${starsHTML(p.rating)}</span>
          <span><strong>${p.rating || '0'}</strong> · ${p.feedbackQuantity} ${t('cat.reviews')}</span>
        </div>
      </div>
      <div id="reviewsContainer">
        <div class="reviews-empty">${t('reviews.loading')}</div>
      </div>
      <div class="pagination" id="reviewsPagination"></div>
    </section>

    <section class="videos-section" id="productVideosSection" style="display:none;padding:28px 0 12px">
      <h2 class="section-title-left">${t('videos.title')}</h2>
      <div class="videos-grid" id="productVideosGrid"></div>
    </section>

    <div class="sticky-mobile-cta">
      <span class="sticky-price">${fmt(price)} so'm</span>
      <a href="${url}" target="_blank" rel="noopener" class="btn btn-uzum">${t('cat.order')}</a>
    </div>
  `;

  setupCarouselListeners();
  if (fetchReviewsNow) loadProductReviews(p.productId, reviewsPage);
  loadProductVideos(p.productId);
}

function selectSku(index) {
  activeSkuIndex = index;
  renderProduct(false);
  loadProductReviews(productData.productId, reviewsPage);
}

function setupCarouselListeners() {
  const track = document.getElementById('carouselTrack');
  if (!track) return;
  track.addEventListener('scroll', () => {
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    document.querySelectorAll('#carouselDots .carousel-dot').forEach((d, i) => {
      d.classList.toggle('active', i === idx);
    });
  }, { passive: true });
}

function goCarousel(index) {
  const track = document.getElementById('carouselTrack');
  if (!track) return;
  track.scrollTo({ left: index * track.clientWidth, behavior: 'smooth' });
}

function moveCarousel(dir) {
  const track = document.getElementById('carouselTrack');
  if (!track) return;
  const total = track.children.length;
  const curr = Math.round(track.scrollLeft / track.clientWidth);
  const next = (curr + dir + total) % total;
  goCarousel(next);
}

async function loadProductReviews(productId, page = 0) {
  reviewsPage = page;
  const container = document.getElementById('reviewsContainer');
  const pag = document.getElementById('reviewsPagination');
  if (!container) return;

  container.innerHTML = `<div class="reviews-empty">${t('reviews.loading')}</div>`;

  try {
    const res = await fetch(`/api/products/${productId}/reviews?page=${page}&size=${REVIEWS_PAGE_SIZE}`);
    const data = await res.json();
    const list = data.payload || [];

    if (!list.length) {
      container.innerHTML = `<div class="reviews-empty">${t('reviews.empty')}</div>`;
      if (pag) pag.innerHTML = '';
      return;
    }

    container.innerHTML = `<div class="reviews-list">${list.map(r => {
      const author = r.isAnonymous || r.customer === '***' ? t('reviews.anon') : esc(r.customer || t('reviews.anon'));
      const photos = (r.photos || []).map(ph => {
        const thumb = ph?.photo?.['240']?.low || ph?.photo?.['540']?.low || '';
        const full = ph?.photo?.['800']?.low || thumb;
        return thumb ? `<img src="${thumb}" alt="review" onclick="openLightbox('${full}')" loading="lazy">` : '';
      }).join('');

      return `
        <div class="review-card">
          <div class="review-top">
            <span class="review-author">${author}</span>
            <span class="review-date">${formatDate(r.date)}</span>
          </div>
          <div class="review-stars">${starsHTML(r.rating)}</div>
          <div class="review-body">
            ${r.pros ? `<div class="review-field"><strong>${t('reviews.pros')}</strong> ${esc(r.pros)}</div>` : ''}
            ${r.cons ? `<div class="review-field"><strong>${t('reviews.cons')}</strong> ${esc(r.cons)}</div>` : ''}
            ${r.content ? `<div class="review-field"><strong>${t('reviews.comment')}</strong> ${esc(r.content)}</div>` : ''}
            ${photos ? `<div class="review-photos">${photos}</div>` : ''}
            ${r.reply?.content ? `
              <div class="review-reply">
                <div class="review-reply-title">${t('reviews.reply')}</div>
                <div>${esc(r.reply.content)}</div>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }).join('')}</div>`;

    container.querySelectorAll('.review-card').forEach(card => {
      const body = card.querySelector('.review-body');
      if (body && body.scrollHeight > 176) {
        body.classList.add('clamped');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'review-toggle-btn';
        btn.textContent = t('reviews.more');
        btn.onclick = () => {
          const exp = card.classList.toggle('expanded');
          btn.textContent = exp ? t('reviews.less') : t('reviews.more');
        };
        card.appendChild(btn);
      }
    });

    const totalReviews = productData?.feedbackQuantity || list.length;
    const totalPages = Math.max(1, Math.ceil(totalReviews / REVIEWS_PAGE_SIZE));
    if (pag && totalPages > 1) {
      let html = `<button class="page-btn" ${page <= 0 ? 'disabled' : ''} onclick="loadProductReviews(${productId}, ${page - 1})">‹</button>`;
      for (let i = 0; i < totalPages; i++) {
        html += `<button class="page-btn ${i === page ? 'active' : ''}" onclick="loadProductReviews(${productId}, ${i})">${i + 1}</button>`;
      }
      html += `<button class="page-btn" ${page >= totalPages - 1 ? 'disabled' : ''} onclick="loadProductReviews(${productId}, ${page + 1})">›</button>`;
      pag.innerHTML = html;
    } else if (pag) {
      pag.innerHTML = '';
    }
  } catch (err) {
    console.error('Reviews error:', err);
    container.innerHTML = `<div class="reviews-empty">${t('reviews.empty')}</div>`;
  }
}

function appendReviewPhotosToCarousel(reviews) {
  const track = document.getElementById('carouselTrack');
  const carousel = document.getElementById('productCarousel');
  if (!track || !carousel) return;
  const extra = [];
  for (const r of reviews) {
    for (const ph of (r.photos || [])) {
      const url = ph?.photo?.['800']?.low || ph?.photo?.['540']?.low;
      if (url && extra.length < 4) extra.push(url);
    }
    if (extra.length >= 4) break;
  }
  if (!extra.length) return;

  extra.forEach((src, i) => {
    const slide = document.createElement('div');
    slide.className = 'carousel-slide';
    slide.innerHTML = `<img src="${src}" alt="Customer photo ${i + 1}" loading="lazy">`;
    track.appendChild(slide);
  });

  const total = track.children.length;
  if (total > 1 && !carousel.querySelector('.carousel-prev')) {
    carousel.insertAdjacentHTML('beforeend', `
      <button class="carousel-btn carousel-prev" onclick="moveCarousel(-1)" aria-label="Previous">‹</button>
      <button class="carousel-btn carousel-next" onclick="moveCarousel(1)" aria-label="Next">›</button>
      <div class="carousel-dots" id="carouselDots"></div>
    `);
  }
  const dots = document.getElementById('carouselDots');
  if (dots) {
    dots.innerHTML = Array.from({ length: total }, (_, i) =>
      `<button class="carousel-dot ${i === 0 ? 'active' : ''}" onclick="goCarousel(${i})" aria-label="Slide ${i + 1}"></button>`
    ).join('');
  }
}

function openLightbox(src) {
  document.getElementById('lightboxImg').src = src;
  document.getElementById('lightbox').classList.add('active');
}
function closeLightbox() {
  document.getElementById('lightbox').classList.remove('active');
}

document.getElementById('hamburger').addEventListener('click', () => {
  document.getElementById('hamburger').classList.toggle('active');
  document.getElementById('navLinks').classList.toggle('open');
});
document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
document.getElementById('lightbox').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeLightbox();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

window.addEventListener('scroll', () => {
  document.getElementById('scrollTop').classList.toggle('visible', window.scrollY > 400);
}, { passive: true });
document.getElementById('scrollTop').addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.getElementById('langSwitch').addEventListener('click', e => {
  const btn = e.target.closest('.lang-btn');
  if (!btn || btn.classList.contains('active')) return;
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  lang = btn.dataset.lang;
  localStorage.setItem('yp_lang', lang);
  applyLang();
});

function extractYtId(url) {
  if (!url) return '';
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : '';
}

async function loadProductVideos(productId) {
  const sec = document.getElementById('productVideosSection');
  const grid = document.getElementById('productVideosGrid');
  if (!sec || !grid) return;
  try {
    const res = await fetch(`/api/videos?productId=${encodeURIComponent(productId)}`);
    const data = await res.json();
    const videos = data.videos || [];
    if (!videos.length) { sec.style.display = 'none'; return; }
    sec.style.display = 'block';
    grid.innerHTML = videos.map(v => {
      const ytId = extractYtId(v.youtubeUrl);
      if (!ytId) return '';
      const title = lang === 'ru' ? (v.titleRu || v.titleUz) : (v.titleUz || v.titleRu);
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
  } catch {}
}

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

document.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('yp_lang');
  if (saved) {
    lang = saved;
    document.querySelectorAll('.lang-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.lang === lang);
    });
  }
  applyLang();
  loadProduct();
});
