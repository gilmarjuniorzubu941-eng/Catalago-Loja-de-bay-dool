/**
 * NURIÊ • BOUTIQUE ÍNTIMA & SLEEPWEAR
 * app.js - Lógica do Catálogo Público & Experiência de Compra
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Estado local da vitrine
  const state = {
    settings: null,
    categories: [],
    products: [],
    activeCategory: 'all',
    searchQuery: '',
    sortBy: 'newest',
    selectedProduct: null,
    selectedSize: null,
    selectedColor: null,
    lightboxAngleIndex: 0
  };

  // Helper para ângulos de fotos (Frente / Costas / Detalhes)
  function getProductAngles(product) {
    const angles = [];
    if (product.photos) {
      if (product.photos.frente) angles.push({ label: 'Frente', url: product.photos.frente });
      if (product.photos.costas) angles.push({ label: 'Costas', url: product.photos.costas });
      if (product.photos.detalhes) angles.push({ label: 'Detalhes', url: product.photos.detalhes });
    }
    if (angles.length === 0 && product.images && product.images.length > 0) {
      const labels = ['Frente', 'Costas', 'Detalhes'];
      product.images.forEach((img, idx) => {
        angles.push({ label: labels[idx] || `Foto ${idx + 1}`, url: img });
      });
    }
    if (angles.length === 0) {
      angles.push({ label: 'Frente', url: 'assets/images/placeholder-product.svg' });
    }
    return angles;
  }

  // Helper para tamanhos padronizados da NURIÊ (P 36/38, M 40/42, G 44/46, GG 48/50)
  function getProductSizes(product) {
    const defaultTable = [
      { code: 'P', label: '36/38', available: true },
      { code: 'M', label: '40/42', available: true },
      { code: 'G', label: '44/46', available: true },
      { code: 'GG', label: '48/50', available: true }
    ];

    if (!product.sizes || product.sizes.length === 0) {
      return defaultTable;
    }

    return product.sizes.map(s => {
      if (typeof s === 'string') {
        const found = defaultTable.find(d => d.code === s);
        return { code: s, label: found ? found.label : '', available: true };
      }
      const found = defaultTable.find(d => d.code === s.code);
      return {
        code: s.code || 'P',
        label: s.label || (found ? found.label : ''),
        available: s.available !== false
      };
    });
  }

  // Lightbox de Imagens em Tela Cheia
  function openLightbox(product, initialAngleIndex = 0) {
    state.selectedProduct = product;
    state.lightboxAngleIndex = initialAngleIndex;
    updateLightboxUI();
    const lb = document.getElementById('imageLightbox');
    if (lb) lb.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    const lb = document.getElementById('imageLightbox');
    if (lb) lb.classList.remove('open');
    if (!elements.productModal?.classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  function updateLightboxUI() {
    if (!state.selectedProduct) return;
    const angles = getProductAngles(state.selectedProduct);
    if (state.lightboxAngleIndex >= angles.length) state.lightboxAngleIndex = 0;
    if (state.lightboxAngleIndex < 0) state.lightboxAngleIndex = angles.length - 1;

    const current = angles[state.lightboxAngleIndex];
    const imgEl = document.getElementById('lightboxImage');
    const titleEl = document.getElementById('lightboxTitle');
    const badgeEl = document.getElementById('lightboxAngleBadge');

    if (imgEl) imgEl.src = current.url;
    if (titleEl) titleEl.textContent = state.selectedProduct.name;
    if (badgeEl) badgeEl.textContent = current.label;
  }

  // Elementos do DOM
  const elements = {
    // Header & Navegação
    header: document.querySelector('.site-header'),
    menuToggle: document.querySelector('.menu-toggle'),
    mobileDrawer: document.querySelector('.mobile-drawer'),
    drawerOverlay: document.querySelector('.drawer-overlay'),
    drawerClose: document.querySelector('.drawer-close'),
    btnHeaderWhatsapp: document.getElementById('btnHeaderWhatsapp'),

    // Banner Principal
    heroTitle: document.getElementById('heroTitle'),
    heroSubtitle: document.getElementById('heroSubtitle'),
    heroBtn: document.getElementById('heroBtn'),
    heroFrameImg: document.getElementById('heroFrameImg'),

    // Seção de Lançamentos
    lancamentosGrid: document.getElementById('lancamentosGrid'),

    // Seção de Mais Desejados
    destaquesGrid: document.getElementById('destaquesGrid'),

    // Catálogo Principal
    catalogCategoriesNav: document.getElementById('catalogCategoriesNav'),
    catalogSearchInput: document.getElementById('catalogSearchInput'),
    catalogSortSelect: document.getElementById('catalogSortSelect'),
    catalogCounter: document.getElementById('catalogCounter'),
    catalogGrid: document.getElementById('catalogGrid'),
    catalogEmptyState: document.getElementById('catalogEmptyState'),

    // Seção Sobre a Marca
    aboutTitle: document.getElementById('aboutTitle'),
    aboutDescription: document.getElementById('aboutDescription'),

    // Modal de Detalhes do Produto
    productModal: document.getElementById('productModal'),
    modalCloseBtn: document.getElementById('modalCloseBtn'),
    modalMainImage: document.getElementById('modalMainImage'),
    modalThumbnails: document.getElementById('modalThumbnails'),
    modalCategory: document.getElementById('modalCategory'),
    modalCode: document.getElementById('modalCode'),
    modalTitle: document.getElementById('modalTitle'),
    modalPrice: document.getElementById('modalPrice'),
    modalOriginalPrice: document.getElementById('modalOriginalPrice'),
    modalStockStatus: document.getElementById('modalStockStatus'),
    modalDescription: document.getElementById('modalDescription'),
    modalSizeOptions: document.getElementById('modalSizeOptions'),
    modalColorOptions: document.getElementById('modalColorOptions'),
    modalSelectedSizeHint: document.getElementById('modalSelectedSizeHint'),
    modalSelectedColorHint: document.getElementById('modalSelectedColorHint'),
    btnModalWhatsapp: document.getElementById('btnModalWhatsapp'),

    // WhatsApp Flutuante
    whatsappFloatBtn: document.getElementById('whatsappFloatBtn'),
    whatsappFloatNumberText: document.getElementById('whatsappFloatNumberText'),

    // Rodapé
    footerPhone: document.getElementById('footerPhone'),
    footerInstagram: document.getElementById('footerInstagram'),
    footerYear: document.getElementById('footerYear'),

    // Modal de Login Admin
    adminLoginModal: document.getElementById('adminLoginModal'),
    btnOpenAdminLogin: document.getElementById('btnOpenAdminLogin'),
    btnFooterAdminLogin: document.getElementById('btnFooterAdminLogin'),
    btnCloseAdminLogin: document.getElementById('btnCloseAdminLogin'),
    adminLoginForm: document.getElementById('adminLoginForm'),
    adminPasswordInput: document.getElementById('adminPasswordInput'),
    adminLoginError: document.getElementById('adminLoginError')
  };

  // Inicialização do Banco de Dados e Carregamento
  try {
    await window.nurieDB.init();
    await loadStoreData();
    setupEventListeners();
    setupRealtimeSync();
  } catch (error) {
    console.error('Erro na inicialização da NURIÊ:', error);
  }

  /**
   * Carrega e aplica os dados da loja
   */
  async function loadStoreData() {
    state.settings = await window.nurieDB.getSettings();
    state.categories = await window.nurieDB.getCategories();
    state.products = await window.nurieDB.getProducts();

    applySettingsToUI();
    renderCategoriesNav();
    renderHomeSections();
    renderCatalog();
  }

  /**
   * Aplica textos, banner e contatos das configurações
   */
  function applySettingsToUI() {
    if (!state.settings) return;

    // Banner
    if (elements.heroTitle && state.settings.bannerTitle) {
      elements.heroTitle.textContent = state.settings.bannerTitle;
    }
    if (elements.heroSubtitle && state.settings.bannerSubtitle) {
      elements.heroSubtitle.textContent = state.settings.bannerSubtitle;
    }
    if (elements.heroBtn && state.settings.bannerButtonText) {
      elements.heroBtn.textContent = state.settings.bannerButtonText;
    }
    if (elements.heroFrameImg && state.settings.bannerImage) {
      elements.heroFrameImg.src = state.settings.bannerImage;
    }

    // Sobre a Marca
    if (elements.aboutTitle && state.settings.aboutTitle) {
      elements.aboutTitle.textContent = state.settings.aboutTitle;
    }
    if (elements.aboutDescription && state.settings.aboutText) {
      elements.aboutDescription.textContent = state.settings.aboutText;
    }

    // WhatsApp Geral
    const whatsappNum = (state.settings.whatsapp || '5511999999999').replace(/\D/g, '');
    const generalMsg = encodeURIComponent(state.settings.whatsappGeneralMessage || 'Olá, Nuriê! ✨ Vim através do catálogo e gostaria de tirar dúvidas.');
    const whatsappUrl = `https://wa.me/${whatsappNum}?text=${generalMsg}`;

    if (elements.btnHeaderWhatsapp) {
      elements.btnHeaderWhatsapp.href = whatsappUrl;
      elements.btnHeaderWhatsapp.target = '_blank';
    }
    if (elements.whatsappFloatBtn) {
      elements.whatsappFloatBtn.href = whatsappUrl;
      elements.whatsappFloatBtn.target = '_blank';
    }
    if (elements.footerPhone) {
      elements.footerPhone.textContent = state.settings.whatsappDisplay || formatPhoneDisplay(whatsappNum);
      elements.footerPhone.href = whatsappUrl;
    }

    // Instagram
    if (elements.footerInstagram && state.settings.instagram) {
      const rawInsta = state.settings.instagram.trim();
      let handle = rawInsta;
      let url = rawInsta;

      if (rawInsta.includes('instagram.com/')) {
        const match = rawInsta.match(/instagram\.com\/([a-zA-Z0-9._]+)/);
        if (match && match[1]) {
          handle = match[1];
        }
        url = rawInsta.startsWith('http') ? rawInsta : `https://${rawInsta}`;
      } else {
        handle = rawInsta.replace('@', '').trim();
        url = `https://www.instagram.com/${handle}`;
      }

      elements.footerInstagram.textContent = `@${handle}`;
      elements.footerInstagram.href = url;
      elements.footerInstagram.target = '_blank';

      const drawerInsta = document.getElementById('drawerInstagram');
      if (drawerInsta) {
        drawerInsta.href = url;
        const span = drawerInsta.querySelector('span');
        if (span) span.textContent = `Instagram @${handle}`;
      }
    }

    // Ano do rodapé
    if (elements.footerYear) {
      elements.footerYear.textContent = new Date().getFullYear();
    }
  }

  /**
   * Renderiza as abas/pílulas de categorias no catálogo
   */
  function renderCategoriesNav() {
    if (!elements.catalogCategoriesNav) return;

    elements.catalogCategoriesNav.innerHTML = '';

    // Botão "Todos os produtos"
    const allBtn = document.createElement('button');
    allBtn.className = `category-pill-btn ${state.activeCategory === 'all' ? 'active' : ''}`;
    allBtn.textContent = 'Todos os produtos';
    allBtn.addEventListener('click', () => {
      state.activeCategory = 'all';
      updateCategoriesNavActiveState();
      renderCatalog();
    });
    elements.catalogCategoriesNav.appendChild(allBtn);

    // Categorias cadastradas
    state.categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = `category-pill-btn ${state.activeCategory === cat.slug ? 'active' : ''}`;
      btn.textContent = cat.name;
      btn.addEventListener('click', () => {
        state.activeCategory = cat.slug;
        updateCategoriesNavActiveState();
        renderCatalog();
      });
      elements.catalogCategoriesNav.appendChild(btn);
    });
  }

  function updateCategoriesNavActiveState() {
    const buttons = elements.catalogCategoriesNav.querySelectorAll('.category-pill-btn');
    buttons.forEach(btn => {
      btn.classList.remove('active');
    });

    if (state.activeCategory === 'all') {
      buttons[0]?.classList.add('active');
    } else {
      const activeCat = state.categories.find(c => c.slug === state.activeCategory);
      if (activeCat) {
        buttons.forEach(btn => {
          if (btn.textContent.trim().toLowerCase() === activeCat.name.trim().toLowerCase()) {
            btn.classList.add('active');
          }
        });
      }
    }
  }

  /**
   * Renderiza as seções da Página Inicial: Lançamentos e Mais Desejados
   */
  function renderHomeSections() {
    // 1. Lançamentos (isNew = true)
    if (elements.lancamentosGrid) {
      const lancamentos = state.products.filter(p => p.isNew && p.inStock);
      elements.lancamentosGrid.innerHTML = '';
      if (lancamentos.length === 0) {
        elements.lancamentosGrid.innerHTML = '<p class="text-muted" style="grid-column: 1/-1; text-align: center; padding: 2rem;">Novos lançamentos em breve.</p>';
      } else {
        lancamentos.slice(0, 4).forEach(prod => {
          elements.lancamentosGrid.appendChild(createProductCard(prod));
        });
      }
    }

    // 2. Mais Desejados (featured = true)
    if (elements.destaquesGrid) {
      const destaques = state.products.filter(p => p.featured && p.inStock);
      elements.destaquesGrid.innerHTML = '';
      if (destaques.length === 0) {
        elements.destaquesGrid.innerHTML = '<p class="text-muted" style="grid-column: 1/-1; text-align: center; padding: 2rem;">Novidades em destaque em breve.</p>';
      } else {
        destaques.slice(0, 4).forEach(prod => {
          elements.destaquesGrid.appendChild(createProductCard(prod));
        });
      }
    }
  }

  /**
   * Renderiza o Catálogo Completo com filtros, busca e ordenação
   */
  async function renderCatalog() {
    if (!elements.catalogGrid) return;

    // Aplica filtros locais
    let filtered = [...state.products];

    // Categoria
    if (state.activeCategory !== 'all') {
      if (state.activeCategory === 'lancamentos') {
        filtered = filtered.filter(p => p.isNew);
      } else if (state.activeCategory === 'promocoes') {
        filtered = filtered.filter(p => p.category === 'promocoes' || (p.originalPrice && p.originalPrice > p.price));
      } else {
        filtered = filtered.filter(p => p.category === state.activeCategory);
      }
    }

    // Busca por Nome / Código
    if (state.searchQuery.trim() !== '') {
      const q = state.searchQuery.toLowerCase().trim();
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(q) ||
        (p.code && p.code.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
      );
    }

    // Ordenação
    switch (state.sortBy) {
      case 'price-asc':
        filtered.sort((a, b) => (a.price || 0) - (b.price || 0));
        break;
      case 'price-desc':
        filtered.sort((a, b) => (b.price || 0) - (a.price || 0));
        break;
      case 'name-asc':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'newest':
      default:
        filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        break;
    }

    // Atualiza contador
    if (elements.catalogCounter) {
      elements.catalogCounter.innerHTML = `Mostrando <strong>${filtered.length}</strong> modelo${filtered.length !== 1 ? 's' : ''}`;
    }

    // Renderiza grid
    elements.catalogGrid.innerHTML = '';

    if (filtered.length === 0) {
      elements.catalogGrid.style.display = 'none';
      if (elements.catalogEmptyState) elements.catalogEmptyState.style.display = 'block';
    } else {
      elements.catalogGrid.style.display = 'grid';
      if (elements.catalogEmptyState) elements.catalogEmptyState.style.display = 'none';

      filtered.forEach(prod => {
        elements.catalogGrid.appendChild(createProductCard(prod));
      });
    }
  }

  /**
   * Constrói o elemento HTML do Card de Produto com Galeria por Ângulos e Seleção de Tamanho
   */
  function createProductCard(product) {
    const card = document.createElement('article');
    card.className = 'product-card';

    const angles = getProductAngles(product);
    const sizes = getProductSizes(product);
    let currentAngleIdx = 0;
    let selectedCardSize = null;

    // Categoria legível
    const catObj = state.categories.find(c => c.slug === product.category);
    const categoryName = catObj ? catObj.name : 'Baby doll';

    // Badges
    let badgesHtml = '';
    if (product.isNew) {
      badgesHtml += `<span class="badge badge-new">Novidade</span>`;
    }
    if (product.featured) {
      badgesHtml += `<span class="badge badge-featured">Destaque</span>`;
    }
    if (product.originalPrice && product.originalPrice > product.price) {
      badgesHtml += `<span class="badge badge-promo">Promoção</span>`;
    }

    // Cores preview
    let colorsHtml = '';
    if (product.colors && product.colors.length > 0) {
      colorsHtml = product.colors.slice(0, 4).map(c => 
        `<span class="color-dot" style="background-color: ${c.hex || '#E9DDC9'}" title="${escapeHtml(c.name || '')}"></span>`
      ).join('');
    }

    // Preço (só exibe se houver preço cadastrado)
    let priceRowHtml = '';
    if (product.price || product.originalPrice) {
      const formattedPrice = product.price 
        ? `R$ ${Number(product.price).toFixed(2).replace('.', ',')}` 
        : '';

      const originalPriceHtml = product.originalPrice && product.originalPrice > product.price
        ? `<span class="product-price-original">R$ ${Number(product.originalPrice).toFixed(2).replace('.', ',')}</span>`
        : '';

      if (formattedPrice || originalPriceHtml) {
        priceRowHtml = `
          <div class="product-price-row">
            ${formattedPrice ? `<span class="product-price">${formattedPrice}</span>` : ''}
            ${originalPriceHtml}
          </div>
        `;
      }
    }

    // HTML do Seletor de Tamanhos com veste e estado esgotado
    const sizesHtml = sizes.map(s => {
      if (s.available) {
        return `
          <button type="button" class="size-btn" data-size="${s.code}" title="Tamanho ${s.code} (veste ${s.label})">
            <span class="size-code">${s.code}</span>
            <span class="size-veste">${s.label}</span>
          </button>
        `;
      } else {
        return `
          <button type="button" class="size-btn sold-out" disabled title="Tamanho ${s.code} Esgotado">
            <span class="size-code">${s.code}</span>
            <span class="size-veste">Esgotado</span>
          </button>
        `;
      }
    }).join('');

    // HTML das Pílulas de Ângulo
    const angleTabsHtml = angles.length > 1 ? `
      <div class="card-angle-tabs">
        ${angles.map((a, i) => `
          <button type="button" class="angle-tab-btn ${i === 0 ? 'active' : ''}" data-angle-idx="${i}">
            ${a.label}
          </button>
        `).join('')}
      </div>
    ` : '';

    card.innerHTML = `
      <div class="product-image-wrap">
        <img class="product-image" src="${angles[0].url}" alt="${escapeHtml(product.name)} - ${angles[0].label}" loading="lazy">
        <div class="product-badges">${badgesHtml}</div>
        
        <div class="card-angle-indicator">
          <span class="angle-dot"></span>
          <span class="angle-text">${angles[0].label}</span>
        </div>

        ${angles.length > 1 ? `
          <button type="button" class="card-nav-arrow prev" aria-label="Foto anterior">&#10094;</button>
          <button type="button" class="card-nav-arrow next" aria-label="Próxima foto">&#10095;</button>
        ` : ''}

        <button type="button" class="card-zoom-btn" title="Ampliar imagem (zoom)">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            <line x1="11" y1="8" x2="11" y2="14"></line>
            <line x1="8" y1="11" x2="14" y2="11"></line>
          </svg>
        </button>

        <div class="product-quick-view">✦ Ver Detalhes</div>
      </div>

      ${angleTabsHtml}

      <div class="product-details">
        <div class="product-meta-header">
          <span class="product-code">${product.code || 'NR-000'}</span>
          <span class="product-category-label">${categoryName}</span>
        </div>
        
        <h3 class="product-name">${escapeHtml(product.name)}</h3>
        <p class="product-description-short">${escapeHtml(product.description || '')}</p>

        <div class="product-specs-preview">
          <span style="font-size: 0.72rem; color: #857569; text-transform: uppercase; letter-spacing: 0.8px;">Cores:</span>
          <div class="color-swatches-preview">${colorsHtml}</div>
        </div>

        <!-- Seletor de Tamanhos Exclusivo -->
        <div class="size-selection-block">
          <div class="size-header-row">
            <span class="size-title">Tamanhos Disponíveis:</span>
            <span class="size-prompt-hint">Selecione para pedir</span>
          </div>
          <div class="size-buttons-grid">
            ${sizesHtml}
          </div>
        </div>

        ${priceRowHtml}

        <div class="product-card-actions">
          <button class="btn-card-details" type="button">Ver Detalhes</button>
          <button class="btn-card-whatsapp" type="button">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/>
            </svg>
            Comprar
          </button>
        </div>
      </div>
    `;

    // Elementos internos do card
    const imgWrap = card.querySelector('.product-image-wrap');
    const mainImg = card.querySelector('.product-image');
    const angleText = card.querySelector('.angle-text');
    const angleTabs = card.querySelectorAll('.angle-tab-btn');
    const btnPrev = card.querySelector('.card-nav-arrow.prev');
    const btnNext = card.querySelector('.card-nav-arrow.next');
    const btnZoom = card.querySelector('.card-zoom-btn');
    const sizeBlock = card.querySelector('.size-selection-block');
    const sizeHint = card.querySelector('.size-prompt-hint');
    const sizeButtons = card.querySelectorAll('.size-btn:not(.sold-out)');
    const nameEl = card.querySelector('.product-name');
    const btnDetails = card.querySelector('.btn-card-details');
    const btnWhats = card.querySelector('.btn-card-whatsapp');

    // Alternar ângulo de foto
    function setAngle(idx) {
      if (angles.length === 0) return;
      currentAngleIdx = (idx + angles.length) % angles.length;
      const angle = angles[currentAngleIdx];

      mainImg.style.opacity = '0.4';
      setTimeout(() => {
        mainImg.src = angle.url;
        mainImg.alt = `${product.name} - ${angle.label}`;
        mainImg.style.opacity = '1';
      }, 120);

      if (angleText) angleText.textContent = angle.label;
      angleTabs.forEach(tab => {
        tab.classList.toggle('active', parseInt(tab.dataset.angleIdx, 10) === currentAngleIdx);
      });
    }

    if (btnPrev) {
      btnPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        setAngle(currentAngleIdx - 1);
      });
    }

    if (btnNext) {
      btnNext.addEventListener('click', (e) => {
        e.stopPropagation();
        setAngle(currentAngleIdx + 1);
      });
    }

    angleTabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        e.stopPropagation();
        setAngle(parseInt(tab.dataset.angleIdx, 10));
      });
    });

    // Deslizar com o dedo no celular (Touch Swipe)
    let touchStartX = 0;
    imgWrap.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    imgWrap.addEventListener('touchend', (e) => {
      const touchEndX = e.changedTouches[0].screenX;
      const diffX = touchEndX - touchStartX;
      if (diffX < -35) {
        // Deslizou para a esquerda -> próxima foto (costas)
        setAngle(currentAngleIdx + 1);
      } else if (diffX > 35) {
        // Deslizou para a direita -> foto anterior (frente)
        setAngle(currentAngleIdx - 1);
      }
    }, { passive: true });

    // Ampliar imagem em tela cheia (Zoom Lightbox)
    if (btnZoom) {
      btnZoom.addEventListener('click', (e) => {
        e.stopPropagation();
        openLightbox(product, currentAngleIdx);
      });
    }

    // Clique na imagem: se clicou no centro, abre modal de detalhes
    imgWrap.addEventListener('click', (e) => {
      if (e.target.closest('.card-nav-arrow') || e.target.closest('.card-zoom-btn')) return;
      openProductModal(product);
    });

    nameEl.addEventListener('click', () => openProductModal(product));
    btnDetails.addEventListener('click', () => openProductModal(product));

    // Seleção de tamanho no card
    sizeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const sizeCode = btn.dataset.size;
        selectedCardSize = sizes.find(s => s.code === sizeCode);

        sizeButtons.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');

        sizeBlock.classList.remove('size-required-pulse');
        sizeHint.innerHTML = `<span style="color: var(--color-gold-dark); font-weight: 600;">✓ Tam ${selectedCardSize.code} (${selectedCardSize.label})</span>`;
      });
    });

    // Botão de compra direta pelo WhatsApp
    btnWhats.addEventListener('click', (e) => {
      e.stopPropagation();

      // Validação: Cliente DEVE selecionar um tamanho
      if (!selectedCardSize) {
        sizeBlock.classList.remove('size-required-pulse');
        void sizeBlock.offsetWidth; // trigger reflow
        sizeBlock.classList.add('size-required-pulse');
        sizeHint.innerHTML = `<strong style="color: #9B2226;">⚠️ Escolha seu tamanho</strong>`;
        return;
      }

      openWhatsAppWithDetails(product, selectedCardSize);
    });

    return card;
  }

  /**
   * Dispara abertura do WhatsApp com o modelo e o tamanho especificado
   */
  function openWhatsAppWithDetails(product, selectedSizeObj) {
    const whatsappNum = (state.settings?.whatsapp || '5511999999999').replace(/\D/g, '');
    const sizeText = selectedSizeObj ? `${selectedSizeObj.code} (veste ${selectedSizeObj.label})` : 'P';

    const text = `Olá, NURIÊ! ✨ Vi o baby doll *${product.name}* (Cód: *${product.code || 'N/A'}*) no catálogo digital e gostaria de fazer o pedido no tamanho *${sizeText}*.\nVocês têm disponível para pronta entrega?`;
    const url = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  }

  /**
   * Abre o Modal Detalhado do Produto
   */
  function openProductModal(product) {
    state.selectedProduct = product;
    state.selectedSize = null; // Cliente seleciona explicitamente
    state.selectedColor = (product.colors && product.colors.length > 0) ? product.colors[0] : null;

    // Categoria
    const catObj = state.categories.find(c => c.slug === product.category);
    elements.modalCategory.textContent = catObj ? catObj.name : 'Moda Íntima';
    elements.modalCode.textContent = product.code || 'NR-000';
    elements.modalTitle.textContent = product.name;

    // Preço no modal
    if (product.price || product.originalPrice) {
      elements.modalPrice.style.display = product.price ? 'inline' : 'none';
      elements.modalPrice.textContent = product.price 
        ? `R$ ${Number(product.price).toFixed(2).replace('.', ',')}` 
        : '';

      if (product.originalPrice && product.originalPrice > product.price) {
        elements.modalOriginalPrice.style.display = 'inline';
        elements.modalOriginalPrice.textContent = `R$ ${Number(product.originalPrice).toFixed(2).replace('.', ',')}`;
      } else {
        elements.modalOriginalPrice.style.display = 'none';
      }
    } else {
      elements.modalPrice.style.display = 'none';
      elements.modalOriginalPrice.style.display = 'none';
    }

    // Estoque
    elements.modalStockStatus.innerHTML = product.inStock 
      ? `<span class="status-dot"></span> Disponível em Estoque` 
      : `<span class="status-dot" style="background:#9B2226"></span> Sob Encomenda`;

    // Descrição
    elements.modalDescription.textContent = product.description || 'Modelo de alta costura com acabamento delicado e toque sedoso.';

    // Galeria de Fotos por Ângulo no Modal
    renderModalGalleryAngles(product);

    // Seletores de Tamanho com Veste e Esgotado
    renderModalSizes(product);

    // Seletores de Cores
    renderModalColors(product.colors);

    // Atualiza botão do WhatsApp
    updateModalWhatsappButton();

    // Abre o modal
    elements.productModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeProductModal() {
    elements.productModal.classList.remove('open');
    if (!document.getElementById('imageLightbox')?.classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  /**
   * Renderiza galeria de fotos com ângulos (Frente, Costas, Detalhes) no modal
   */
  function renderModalGalleryAngles(product) {
    const angles = getProductAngles(product);
    let modalAngleIdx = 0;

    elements.modalMainImage.src = angles[0].url;
    elements.modalThumbnails.innerHTML = '';

    // Clique na imagem principal abre o Lightbox
    elements.modalMainImage.onclick = () => openLightbox(product, modalAngleIdx);
    elements.modalMainImage.style.cursor = 'zoom-in';

    angles.forEach((angle, idx) => {
      const thumbBtn = document.createElement('button');
      thumbBtn.className = `modal-thumb-btn ${idx === 0 ? 'active' : ''}`;
      thumbBtn.innerHTML = `
        <img src="${angle.url}" alt="${product.name} - ${angle.label}">
        <span style="display:block; font-size:0.6rem; text-align:center; font-weight:700; color:#332B25; padding: 2px 0; background:#FAF7F2; border-top: 1px solid #E9DDC9;">${angle.label}</span>
      `;
      thumbBtn.addEventListener('click', () => {
        modalAngleIdx = idx;
        elements.modalMainImage.src = angle.url;
        elements.modalThumbnails.querySelectorAll('.modal-thumb-btn').forEach(b => b.classList.remove('active'));
        thumbBtn.classList.add('active');
      });
      elements.modalThumbnails.appendChild(thumbBtn);
    });

    // Touch swipe na imagem do modal
    let touchStartX = 0;
    elements.modalMainImage.ontouchstart = (e) => touchStartX = e.changedTouches[0].screenX;
    elements.modalMainImage.ontouchend = (e) => {
      const diffX = e.changedTouches[0].screenX - touchStartX;
      if (diffX < -35) {
        modalAngleIdx = (modalAngleIdx + 1) % angles.length;
        elements.modalMainImage.src = angles[modalAngleIdx].url;
        updateActiveModalThumb(modalAngleIdx);
      } else if (diffX > 35) {
        modalAngleIdx = (modalAngleIdx - 1 + angles.length) % angles.length;
        elements.modalMainImage.src = angles[modalAngleIdx].url;
        updateActiveModalThumb(modalAngleIdx);
      }
    };

    function updateActiveModalThumb(idx) {
      const thumbs = elements.modalThumbnails.querySelectorAll('.modal-thumb-btn');
      thumbs.forEach((b, i) => b.classList.toggle('active', i === idx));
    }
  }

  /**
   * Renderiza opções de tamanhos com 'veste' e controle de indisponível no modal
   */
  function renderModalSizes(product) {
    const sizes = getProductSizes(product);
    elements.modalSizeOptions.innerHTML = '';
    elements.modalSelectedSizeHint.textContent = 'Selecione um tamanho';
    elements.modalSelectedSizeHint.style.color = 'var(--color-brown-muted)';
    state.selectedSize = null;

    sizes.forEach(sz => {
      const btn = document.createElement('button');
      btn.type = 'button';
      
      if (sz.available) {
        btn.className = 'size-option-btn';
        btn.innerHTML = `<strong>${sz.code}</strong> <small style="display:block; font-size:0.68rem; opacity:0.8;">veste ${sz.label}</small>`;
        btn.addEventListener('click', () => {
          state.selectedSize = sz;
          elements.modalSelectedSizeHint.innerHTML = `<span style="color: var(--color-gold-dark); font-weight:600;">Tam ${sz.code} (veste ${sz.label})</span>`;
          elements.modalSizeOptions.querySelectorAll('.size-option-btn').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
          updateModalWhatsappButton();
        });
      } else {
        btn.className = 'size-option-btn sold-out';
        btn.disabled = true;
        btn.style.opacity = '0.5';
        btn.style.cursor = 'not-allowed';
        btn.innerHTML = `<span style="text-decoration: line-through;">${sz.code}</span> <small style="display:block; font-size:0.65rem; color:#9B2226; font-weight:700;">Esgotado</small>`;
      }

      elements.modalSizeOptions.appendChild(btn);
    });
  }

  /**
   * Renderiza opções de cores no modal
   */
  function renderModalColors(colors) {
    elements.modalColorOptions.innerHTML = '';
    if (!colors || colors.length === 0) {
      elements.modalColorOptions.innerHTML = '<span style="font-size: 0.85rem; color: #857569;">Cor original da foto</span>';
      elements.modalSelectedColorHint.textContent = 'Original';
      state.selectedColor = { name: 'Original' };
      return;
    }

    elements.modalSelectedColorHint.textContent = state.selectedColor ? state.selectedColor.name : colors[0].name;

    colors.forEach(col => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-option-btn ${state.selectedColor && state.selectedColor.name === col.name ? 'selected' : ''}`;
      btn.innerHTML = `
        <span class="color-sample" style="background-color: ${col.hex || '#FAF7F2'}"></span>
        <span>${escapeHtml(col.name)}</span>
      `;
      btn.addEventListener('click', () => {
        state.selectedColor = col;
        elements.modalSelectedColorHint.textContent = col.name;
        elements.modalColorOptions.querySelectorAll('.color-option-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        updateModalWhatsappButton();
      });
      elements.modalColorOptions.appendChild(btn);
    });
  }

  /**
   * Atualiza o link do WhatsApp no modal de produto com os valores selecionados
   */
  function updateModalWhatsappButton() {
    if (!state.selectedProduct || !elements.btnModalWhatsapp) return;

    const prod = state.selectedProduct;
    const whatsappNum = (state.settings?.whatsapp || '5511999999999').replace(/\D/g, '');

    elements.btnModalWhatsapp.onclick = (e) => {
      if (!state.selectedSize) {
        e.preventDefault();
        const sizeBox = elements.modalSizeOptions.parentElement;
        sizeBox.classList.remove('size-required-pulse');
        void sizeBox.offsetWidth;
        sizeBox.classList.add('size-required-pulse');
        elements.modalSelectedSizeHint.innerHTML = `<strong style="color: #9B2226;">⚠️ Escolha seu tamanho</strong>`;
        return false;
      }

      const sizeDesc = `${state.selectedSize.code} (veste ${state.selectedSize.label})`;
      const text = `Olá, NURIÊ! ✨ Vi o baby doll *${prod.name}* (Cód: *${prod.code || 'N/A'}*) no catálogo e gostaria de fazer o pedido no tamanho *${sizeDesc}*.\nVocês têm disponível para entrega?`;
      elements.btnModalWhatsapp.href = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(text)}`;
      return true;
    };
  }

  /**
   * Abre o WhatsApp direto a partir do Card do produto
   */
  function openWhatsAppForProduct(product) {
    const whatsappNum = (state.settings?.whatsapp || '5511999999999').replace(/\D/g, '');
    const firstSize = (product.sizes && product.sizes.length > 0) ? product.sizes[0] : 'Único';
    const firstColor = (product.colors && product.colors.length > 0) ? product.colors[0].name : 'Padrão';

    const text = `Olá, Nuriê! ✨ Gostaria de consultar a disponibilidade do modelo: *${product.name}* (Cód: *${product.code || 'N/A'}*).\nVocê tem disponibilidade no tamanho *${firstSize}* / cor *${firstColor}*?`;
    const url = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  }

  /**
   * Formata número de telefone para exibição: (XX) XXXXX-XXXX
   */
  function formatPhoneDisplay(numberStr) {
    let clean = numberStr.replace(/\D/g, '');
    if (clean.startsWith('55') && clean.length > 10) clean = clean.substring(2);
    if (clean.length === 11) {
      return `(${clean.substring(0, 2)}) ${clean.substring(2, 7)}-${clean.substring(7)}`;
    } else if (clean.length === 10) {
      return `(${clean.substring(0, 2)}) ${clean.substring(2, 6)}-${clean.substring(6)}`;
    }
    return numberStr;
  }

  /**
   * Configura ouvintes de eventos da página
   */
  function setupEventListeners() {
    // Efeito do Header no Scroll
    window.addEventListener('scroll', () => {
      if (window.scrollY > 40) {
        elements.header?.classList.add('scrolled');
      } else {
        elements.header?.classList.remove('scrolled');
      }
    });

    // Menu Mobile Drawer
    if (elements.menuToggle && elements.mobileDrawer && elements.drawerOverlay) {
      elements.menuToggle.addEventListener('click', () => {
        elements.mobileDrawer.classList.add('open');
        elements.drawerOverlay.classList.add('open');
      });

      const closeDrawer = () => {
        elements.mobileDrawer.classList.remove('open');
        elements.drawerOverlay.classList.remove('open');
      };

      elements.drawerClose?.addEventListener('click', closeDrawer);
      elements.drawerOverlay?.addEventListener('click', closeDrawer);
      elements.mobileDrawer.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', closeDrawer);
      });
    }

    // Busca no Catálogo
    if (elements.catalogSearchInput) {
      elements.catalogSearchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderCatalog();
      });
    }

    // Ordenação no Catálogo
    if (elements.catalogSortSelect) {
      elements.catalogSortSelect.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        renderCatalog();
      });
    }

    // Fechar Modal de Produto
    elements.modalCloseBtn?.addEventListener('click', closeProductModal);
    elements.productModal?.addEventListener('click', (e) => {
      if (e.target === elements.productModal) closeProductModal();
    });

    // Controles do Lightbox / Zoom em Tela Cheia
    const lightboxEl = document.getElementById('imageLightbox');
    const lightboxClose = document.getElementById('lightboxCloseBtn');
    const lightboxPrev = document.getElementById('lightboxPrevBtn');
    const lightboxNext = document.getElementById('lightboxNextBtn');

    lightboxClose?.addEventListener('click', closeLightbox);
    lightboxEl?.addEventListener('click', (e) => {
      if (e.target === lightboxEl) closeLightbox();
    });

    lightboxPrev?.addEventListener('click', (e) => {
      e.stopPropagation();
      state.lightboxAngleIndex--;
      updateLightboxUI();
    });

    lightboxNext?.addEventListener('click', (e) => {
      e.stopPropagation();
      state.lightboxAngleIndex++;
      updateLightboxUI();
    });

    // Touch swipe no Lightbox
    let lbTouchStartX = 0;
    lightboxEl?.addEventListener('touchstart', (e) => {
      lbTouchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    lightboxEl?.addEventListener('touchend', (e) => {
      const diffX = e.changedTouches[0].screenX - lbTouchStartX;
      if (diffX < -40) {
        state.lightboxAngleIndex++;
        updateLightboxUI();
      } else if (diffX > 40) {
        state.lightboxAngleIndex--;
        updateLightboxUI();
      }
    }, { passive: true });

    // Teclado
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeLightbox();
        closeProductModal();
        closeAdminLoginModal();
      } else if (lightboxEl?.classList.contains('open')) {
        if (e.key === 'ArrowLeft') {
          state.lightboxAngleIndex--;
          updateLightboxUI();
        } else if (e.key === 'ArrowRight') {
          state.lightboxAngleIndex++;
          updateLightboxUI();
        }
      }
    });

    // Botão Hero para rolar até a coleção
    elements.heroBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
    });

    // Modal de Login do Admin
    const openAdminLogin = () => {
      elements.adminLoginModal?.classList.add('open');
      if (elements.adminPasswordInput) {
        elements.adminPasswordInput.value = '';
        elements.adminPasswordInput.focus();
      }
      if (elements.adminLoginError) elements.adminLoginError.textContent = '';
    };

    const closeAdminLoginModal = () => {
      elements.adminLoginModal?.classList.remove('open');
    };

    elements.btnOpenAdminLogin?.addEventListener('click', openAdminLogin);
    elements.btnFooterAdminLogin?.addEventListener('click', (e) => {
      e.preventDefault();
      openAdminLogin();
    });
    elements.btnCloseAdminLogin?.addEventListener('click', closeAdminLoginModal);
    elements.adminLoginModal?.addEventListener('click', (e) => {
      if (e.target === elements.adminLoginModal) closeAdminLoginModal();
    });

    // Submissão do Login Admin
    elements.adminLoginForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const enteredPass = elements.adminPasswordInput.value.trim();
      const validPass = state.settings?.adminPassword || 'nurie2026';

      if (enteredPass === validPass) {
        sessionStorage.setItem('nurie_admin_auth', 'true');
        window.location.href = 'admin.html';
      } else {
        if (elements.adminLoginError) {
          elements.adminLoginError.textContent = 'Senha incorreta. Tente novamente.';
          elements.adminPasswordInput.focus();
        }
      }
    });
  }

  /**
   * Sincronização em tempo real entre abas / admin
   */
  function setupRealtimeSync() {
    window.nurieDB.onSync(async (payload) => {
      console.log('Sincronização em tempo real recebida na vitrine:', payload.action);
      await loadStoreData();
    });
  }

  /**
   * Helper para sanitizar strings HTML
   */
  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});
