/**
 * NURIÊ • BOUTIQUE ÍNTIMA & SLEEPWEAR
 * admin.js - Lógica do Painel Administrativo Exclusivo da Proprietária
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Estado local do painel
  const state = {
    settings: null,
    categories: [],
    products: [],
    editingProductId: null,
    currentPhotos: { frente: null, costas: null, detalhes: null },
    currentProductColors: []  // Array de { name, hex }
  };

  // Elementos do DOM
  const elements = {
    // Autenticação
    authOverlay: document.getElementById('authOverlay'),
    adminLoginForm: document.getElementById('adminLoginForm'),
    adminPasswordInput: document.getElementById('adminPasswordInput'),
    loginErrorMsg: document.getElementById('loginErrorMsg'),
    btnLogout: document.getElementById('btnLogout'),

    // Métricas
    metricTotalProducts: document.getElementById('metricTotalProducts'),
    metricTotalNew: document.getElementById('metricTotalNew'),
    metricTotalFeatured: document.getElementById('metricTotalFeatured'),
    metricTotalCategories: document.getElementById('metricTotalCategories'),

    // Abas
    tabButtons: document.querySelectorAll('.admin-tab-btn'),
    tabPanels: document.querySelectorAll('.tab-panel'),

    // Produtos
    productsTableBody: document.getElementById('productsTableBody'),
    btnOpenAddProductModal: document.getElementById('btnOpenAddProductModal'),
    btnClearAllProducts: document.getElementById('btnClearAllProducts'),
    productModal: document.getElementById('productModal'),
    productModalTitle: document.getElementById('productModalTitle'),
    productForm: document.getElementById('productForm'),
    btnCancelProductModal: document.getElementById('btnCancelProductModal'),
    btnCloseProductModal: document.getElementById('btnCloseProductModal'),

    // Campos do Formulário de Produto
    prodName: document.getElementById('prodName'),
    prodCode: document.getElementById('prodCode'),
    prodCategory: document.getElementById('prodCategory'),
    prodPrice: document.getElementById('prodPrice'),
    prodOriginalPrice: document.getElementById('prodOriginalPrice'),
    prodDescription: document.getElementById('prodDescription'),
    prodIsNew: document.getElementById('prodIsNew'),
    prodFeatured: document.getElementById('prodFeatured'),
    prodInStock: document.getElementById('prodInStock'),
    
    // Fotografias por Ângulo (Frente / Costas / Detalhes)
    fileInputFrente: document.getElementById('fileInputFrente'),
    previewFrenteImg: document.getElementById('previewFrenteImg'),
    placeholderFrente: document.getElementById('placeholderFrente'),

    fileInputCostas: document.getElementById('fileInputCostas'),
    previewCostasImg: document.getElementById('previewCostasImg'),
    placeholderCostas: document.getElementById('placeholderCostas'),

    fileInputDetalhes: document.getElementById('fileInputDetalhes'),
    previewDetalhesImg: document.getElementById('previewDetalhesImg'),
    placeholderDetalhes: document.getElementById('placeholderDetalhes'),

    // Tamanhos Oficiais e Disponibilidade em Estoque
    sizeAvail_P: document.getElementById('sizeAvail_P'),
    label_sizeAvail_P: document.getElementById('label_sizeAvail_P'),
    sizeAvail_M: document.getElementById('sizeAvail_M'),
    label_sizeAvail_M: document.getElementById('label_sizeAvail_M'),
    sizeAvail_G: document.getElementById('sizeAvail_G'),
    label_sizeAvail_G: document.getElementById('label_sizeAvail_G'),
    sizeAvail_GG: document.getElementById('sizeAvail_GG'),
    label_sizeAvail_GG: document.getElementById('label_sizeAvail_GG'),

    // Cores
    colorPickerHex: document.getElementById('colorPickerHex'),
    colorNameInput: document.getElementById('colorNameInput'),
    btnAddColor: document.getElementById('btnAddColor'),
    colorTagsContainer: document.getElementById('colorTagsContainer'),

    // Categorias
    categoriesListContainer: document.getElementById('categoriesListContainer'),
    btnAddCategory: document.getElementById('btnAddCategory'),
    newCategoryName: document.getElementById('newCategoryName'),
    newCategoryDesc: document.getElementById('newCategoryDesc'),

    // Configurações
    settingsForm: document.getElementById('settingsForm'),
    cfgWhatsapp: document.getElementById('cfgWhatsapp'),
    cfgWhatsappDisplay: document.getElementById('cfgWhatsappDisplay'),
    cfgWhatsappMessage: document.getElementById('cfgWhatsappMessage'),
    cfgInstagram: document.getElementById('cfgInstagram'),
    cfgBannerTitle: document.getElementById('cfgBannerTitle'),
    cfgBannerSubtitle: document.getElementById('cfgBannerSubtitle'),
    cfgBannerBtnText: document.getElementById('cfgBannerBtnText'),
    cfgBannerImageDrop: document.getElementById('cfgBannerImageDrop'),
    cfgBannerFileInput: document.getElementById('cfgBannerFileInput'),
    cfgBannerPreview: document.getElementById('cfgBannerPreview'),
    cfgAboutTitle: document.getElementById('cfgAboutTitle'),
    cfgAboutText: document.getElementById('cfgAboutText'),
    cfgCurrentPassword: document.getElementById('cfgCurrentPassword'),
    cfgNewPassword: document.getElementById('cfgNewPassword'),
    btnSaveSettings: document.getElementById('btnSaveSettings'),

    // Backup & Dados
    btnExportBackup: document.getElementById('btnExportBackup'),
    btnImportBackup: document.getElementById('btnImportBackup'),
    importFileInput: document.getElementById('importFileInput'),
    btnResetDefaults: document.getElementById('btnResetDefaults'),

    // Toasts
    toastContainer: document.getElementById('adminToastContainer')
  };

  // Inicialização
  try {
    await window.nurieDB.init();
    state.settings = await window.nurieDB.getSettings();
    checkAuth();
    setupEventListeners();
  } catch (err) {
    console.error('Erro ao inicializar painel administrativo:', err);
    showToast('Erro ao carregar banco de dados.', 'error');
  }

  /**
   * Verifica se a proprietária está autenticada
   */
  function checkAuth() {
    const isAuth = sessionStorage.getItem('nurie_admin_auth') === 'true';
    if (isAuth) {
      if (elements.authOverlay) elements.authOverlay.style.display = 'none';
      loadAdminDashboard();
    } else {
      if (elements.authOverlay) {
        elements.authOverlay.style.display = 'flex';
        elements.adminPasswordInput?.focus();
      }
    }
  }

  /**
   * Carrega todos os dados do painel administrativo
   */
  async function loadAdminDashboard() {
    state.settings = await window.nurieDB.getSettings();
    state.categories = await window.nurieDB.getCategories();
    state.products = await window.nurieDB.getProducts();

    renderMetrics();
    renderProductsTable();
    populateCategoryDropdown();
    renderCategoriesManagement();
    populateSettingsForm();
  }

  /**
   * Renderiza os cartões de métricas do topo
   */
  function renderMetrics() {
    const totalProd = state.products.length;
    const totalNew = state.products.filter(p => p.isNew).length;
    const totalFeatured = state.products.filter(p => p.featured).length;
    const totalCats = state.categories.length;

    if (elements.metricTotalProducts) elements.metricTotalProducts.textContent = totalProd;
    if (elements.metricTotalNew) elements.metricTotalNew.textContent = totalNew;
    if (elements.metricTotalFeatured) elements.metricTotalFeatured.textContent = totalFeatured;
    if (elements.metricTotalCategories) elements.metricTotalCategories.textContent = totalCats;
  }

  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function setAnglePreview(angle, dataUrl) {
    state.currentPhotos[angle] = dataUrl || null;
    const imgEl = elements[`preview${capitalize(angle)}Img`];
    const phEl = elements[`placeholder${capitalize(angle)}`];
    if (imgEl && phEl) {
      if (dataUrl) {
        imgEl.src = dataUrl;
        imgEl.style.display = 'block';
        phEl.style.display = 'none';
      } else {
        imgEl.src = '';
        imgEl.style.display = 'none';
        phEl.style.display = 'block';
      }
    }
  }

  function updateSizeLabel(sizeCode, isChecked) {
    const lbl = elements[`label_sizeAvail_${sizeCode}`];
    if (lbl) {
      if (isChecked) {
        lbl.textContent = 'Em Estoque';
        lbl.style.color = 'var(--color-whatsapp-dark)';
      } else {
        lbl.textContent = 'Esgotado';
        lbl.style.color = '#9B2226';
      }
    }
  }

  /**
   * Renderiza a tabela de produtos
   */
  function renderProductsTable() {
    if (!elements.productsTableBody) return;

    elements.productsTableBody.innerHTML = '';

    if (state.products.length === 0) {
      elements.productsTableBody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 3rem; color: #857569;">
            Nenhum baby doll ou produto cadastrado ainda. Clique em "+ Novo Modelo" para começar.
          </td>
        </tr>
      `;
      return;
    }

    state.products.forEach(prod => {
      const tr = document.createElement('tr');

      const mainImg = (prod.photos && prod.photos.frente) 
        || (prod.images && prod.images.length > 0 ? prod.images[0] : 'assets/images/placeholder-product.svg');

      const catObj = state.categories.find(c => c.slug === prod.category);
      const catName = catObj ? catObj.name : 'Baby doll';

      const priceFmt = prod.price 
        ? `R$ ${Number(prod.price).toFixed(2).replace('.', ',')}` 
        : '<span style="color:#857569; font-size:0.8rem;">Sem preço</span>';

      // Badges
      let tags = '';
      if (prod.isNew) tags += `<span class="badge badge-new" style="margin-right: 4px;">Lançamento</span>`;
      if (prod.featured) tags += `<span class="badge badge-featured" style="margin-right: 4px;">Destaque</span>`;
      if (!prod.inStock) tags += `<span class="badge" style="background: #9B2226; color: #fff;">Indisponível</span>`;

      // Ângulos cadastrados
      const angleCount = prod.photos 
        ? [prod.photos.frente, prod.photos.costas, prod.photos.detalhes].filter(Boolean).length
        : (prod.images ? prod.images.length : 0);

      const hasCostas = prod.photos?.costas || (prod.images && prod.images.length > 1);

      // Tamanhos disponíveis
      const sizesSummary = Array.isArray(prod.sizes) ? prod.sizes.map(s => {
        const code = typeof s === 'object' ? s.code : s;
        const avail = typeof s === 'object' ? s.available !== false : true;
        return `<span style="display:inline-block; font-size:0.7rem; font-weight:700; padding:1px 6px; border-radius:3px; margin:1px; ${avail ? 'background:#E9DDC9; color:#332B25;' : 'background:#FFE5E5; color:#9B2226; text-decoration:line-through;'}" title="${code}: ${avail ? 'Em Estoque' : 'Esgotado'}">${code}</span>`;
      }).join('') : '';

      tr.innerHTML = `
        <td>
          <img class="table-product-thumb" src="${mainImg}" alt="${escapeHtml(prod.name)}">
        </td>
        <td>
          <div class="table-product-info">
            <h5>${escapeHtml(prod.name)}</h5>
            <span>Cód: ${prod.code || 'NR-000'}</span>
            <div style="margin-top: 5px; display:flex; flex-wrap:wrap; gap:2px;">${sizesSummary}</div>
          </div>
        </td>
        <td><span class="badge" style="background:#FAF7F2; border:1px solid #E9DDC9; color:#332B25;">${catName}</span></td>
        <td><strong>${priceFmt}</strong></td>
        <td>${tags || '<span style="color:#857569; font-size:0.75rem;">Padrão</span>'}</td>
        <td>
          <span style="font-size: 0.78rem; color: #857569; display:flex; flex-direction:column; gap:2px;">
            <strong>${angleCount} foto(s)</strong>
            <small style="color: var(--color-gold-dark);">${hasCostas ? 'Frente + Costas' : 'Frente'}</small>
          </span>
        </td>
        <td>
          <div class="table-actions">
            <button class="btn-icon-action btn-edit" title="Editar este modelo" data-id="${prod.id}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            </button>
            <button class="btn-icon-action btn-delete" title="Excluir produto" data-id="${prod.id}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </div>
        </td>
      `;

      // Eventos de Edição e Exclusão
      tr.querySelector('.btn-edit').addEventListener('click', () => openEditProductModal(prod.id));
      tr.querySelector('.btn-delete').addEventListener('click', () => confirmDeleteProduct(prod.id, prod.name));

      elements.productsTableBody.appendChild(tr);
    });
  }

  /**
   * Preenche o select de categorias no modal de produto
   */
  function populateCategoryDropdown() {
    if (!elements.prodCategory) return;
    elements.prodCategory.innerHTML = '';

    state.categories.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat.slug;
      opt.textContent = cat.name;
      elements.prodCategory.appendChild(opt);
    });
  }

  /**
   * Abre o modal para adicionar um NOVO produto
   */
  function openAddProductModal() {
    state.editingProductId = null;
    state.currentPhotos = { frente: null, costas: null, detalhes: null };
    setAnglePreview('frente', null);
    setAnglePreview('costas', null);
    setAnglePreview('detalhes', null);

    ['P', 'M', 'G', 'GG'].forEach(s => {
      const cb = elements[`sizeAvail_${s}`];
      if (cb) {
        cb.checked = true;
        updateSizeLabel(s, true);
      }
    });

    state.currentProductColors = [
      { name: 'Branco Pérola', hex: '#FDFCF7' },
      { name: 'Preto Clássico', hex: '#1A1715' },
      { name: 'Rosa Champagne', hex: '#E8C8B5' }
    ];

    elements.productModalTitle.textContent = 'Novo Baby Doll / Moda Íntima';
    elements.productForm.reset();

    // Gera código sugestivo
    const nextCode = 'NR-' + (100 + state.products.length + 1);
    elements.prodCode.value = nextCode;

    // Renderiza cores
    renderCurrentProductColors();

    elements.prodInStock.checked = true;
    elements.prodIsNew.checked = true;
    elements.prodFeatured.checked = false;

    elements.productModal.classList.add('open');
  }

  /**
   * Abre o modal para EDITAR um produto existente
   */
  async function openEditProductModal(productId) {
    const prod = await window.nurieDB.getProductById(productId);
    if (!prod) return;

    state.editingProductId = prod.id;
    elements.productModalTitle.textContent = `Editar: ${prod.name}`;

    elements.prodName.value = prod.name || '';
    elements.prodCode.value = prod.code || '';
    elements.prodCategory.value = prod.category || 'baby-dolls';
    elements.prodPrice.value = prod.price || '';
    elements.prodOriginalPrice.value = prod.originalPrice || '';
    elements.prodDescription.value = prod.description || '';

    elements.prodIsNew.checked = Boolean(prod.isNew);
    elements.prodFeatured.checked = Boolean(prod.featured);
    elements.prodInStock.checked = Boolean(prod.inStock);

    // Carrega fotos dos 3 ângulos
    const frentePhoto = prod.photos?.frente || (prod.images && prod.images[0]) || null;
    const costasPhoto = prod.photos?.costas || (prod.images && prod.images[1]) || null;
    const detalhesPhoto = prod.photos?.detalhes || (prod.images && prod.images[2]) || null;

    setAnglePreview('frente', frentePhoto);
    setAnglePreview('costas', costasPhoto);
    setAnglePreview('detalhes', detalhesPhoto);

    // Carrega disponibilidade de tamanhos (P 36/38, M 40/42, G 44/46, GG 48/50)
    ['P', 'M', 'G', 'GG'].forEach(s => {
      const cb = elements[`sizeAvail_${s}`];
      if (cb) {
        let isAvail = true;
        if (Array.isArray(prod.sizes)) {
          const item = prod.sizes.find(sz => (typeof sz === 'object' ? sz.code : sz) === s);
          if (item) {
            isAvail = (typeof item === 'object') ? item.available !== false : true;
          } else {
            isAvail = false;
          }
        }
        cb.checked = isAvail;
        updateSizeLabel(s, isAvail);
      }
    });

    state.currentProductColors = (prod.colors && prod.colors.length > 0) ? [...prod.colors] : [];
    renderCurrentProductColors();

    elements.productModal.classList.add('open');
  }

  function closeProductModal() {
    elements.productModal.classList.remove('open');
    state.editingProductId = null;
  }

  /**
   * Renderiza tags de cores no formulário
   */
  function renderCurrentProductColors() {
    if (!elements.colorTagsContainer) return;
    elements.colorTagsContainer.innerHTML = '';

    state.currentProductColors.forEach((color, index) => {
      const tag = document.createElement('span');
      tag.className = 'badge';
      tag.style.cssText = 'background: #FAF7F2; border: 1px solid #E9DDC9; color: #332B25; display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.35rem 0.7rem; font-size: 0.78rem;';
      tag.innerHTML = `
        <span style="width: 12px; height: 12px; border-radius: 50%; background: ${color.hex}; border: 1px solid rgba(0,0,0,0.2);"></span>
        <span>${escapeHtml(color.name)}</span>
        <button type="button" style="background:none; border:none; color:#9B2226; cursor:pointer; font-weight:bold; font-size:0.9rem;" data-index="${index}">&times;</button>
      `;

      tag.querySelector('button').addEventListener('click', () => {
        state.currentProductColors.splice(index, 1);
        renderCurrentProductColors();
      });

      elements.colorTagsContainer.appendChild(tag);
    });
  }

  /**
   * Salva o produto (Criar ou Atualizar) com ângulos e tamanhos individuais
   */
  async function handleProductSubmit(e) {
    e.preventDefault();

    const name = elements.prodName.value.trim();
    if (!name) {
      showToast('Por favor, informe o nome do modelo.', 'error');
      return;
    }

    if (!state.currentPhotos.frente) {
      showToast('Por favor, adicione ao menos a Foto 1 (Frente da Roupa).', 'error');
      return;
    }

    const angleImages = [
      state.currentPhotos.frente,
      state.currentPhotos.costas,
      state.currentPhotos.detalhes
    ].filter(Boolean);

    // Tamanhos oficiais com disponibilidade individual
    const sizes = [
      { code: 'P', label: '36/38', available: Boolean(elements.sizeAvail_P?.checked) },
      { code: 'M', label: '40/42', available: Boolean(elements.sizeAvail_M?.checked) },
      { code: 'G', label: '44/46', available: Boolean(elements.sizeAvail_G?.checked) },
      { code: 'GG', label: '48/50', available: Boolean(elements.sizeAvail_GG?.checked) }
    ];

    const priceVal = elements.prodPrice.value ? parseFloat(elements.prodPrice.value) : null;
    const origPriceVal = elements.prodOriginalPrice.value ? parseFloat(elements.prodOriginalPrice.value) : null;

    const productData = {
      id: state.editingProductId || undefined,
      name,
      code: elements.prodCode.value.trim() || 'NR-' + Math.floor(Math.random() * 900 + 100),
      category: elements.prodCategory.value,
      price: priceVal,
      originalPrice: origPriceVal,
      description: elements.prodDescription.value.trim(),
      photos: {
        frente: state.currentPhotos.frente,
        costas: state.currentPhotos.costas,
        detalhes: state.currentPhotos.detalhes
      },
      images: angleImages.length > 0 ? angleImages : ['assets/images/placeholder-product.svg'],
      sizes,
      colors: state.currentProductColors,
      isNew: elements.prodIsNew.checked,
      featured: elements.prodFeatured.checked,
      inStock: elements.prodInStock.checked
    };

    try {
      await window.nurieDB.saveProduct(productData);
      showToast(state.editingProductId ? 'Produto e fotos atualizados com sucesso!' : 'Novo modelo cadastrado com sucesso!', 'success');
      closeProductModal();
      await loadAdminDashboard();
    } catch (err) {
      console.error('Erro ao salvar produto:', err);
      showToast('Erro ao salvar produto no banco de dados.', 'error');
    }
  }

  /**
   * Confirma e exclui produto
   */
  async function confirmDeleteProduct(id, name) {
    if (confirm(`Tem certeza que deseja excluir o modelo "${name}" permanentemente do catálogo?`)) {
      try {
        await window.nurieDB.deleteProduct(id);
        showToast(`Modelo "${name}" excluído.`, 'success');
        await loadAdminDashboard();
      } catch (err) {
        showToast('Erro ao excluir produto.', 'error');
      }
    }
  }

  /**
   * Gestão de Categorias
   */
  function renderCategoriesManagement() {
    if (!elements.categoriesListContainer) return;
    elements.categoriesListContainer.innerHTML = '';

    state.categories.forEach(cat => {
      const count = state.products.filter(p => p.category === cat.slug).length;

      const card = document.createElement('div');
      card.style.cssText = 'background: #FAF7F2; border: 1px solid #E9DDC9; border-radius: 8px; padding: 1.2rem; display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.8rem;';

      card.innerHTML = `
        <div>
          <h4 style="font-size: 1.05rem; font-weight: 600; color: #332B25; margin-bottom: 0.2rem;">${escapeHtml(cat.name)}</h4>
          <p style="font-size: 0.8rem; color: #857569;">Slug: <code>${cat.slug}</code> • ${count} produto(s) vinculado(s)</p>
          ${cat.description ? `<p style="font-size: 0.82rem; color: #5A4E45; margin-top: 0.3rem;">${escapeHtml(cat.description)}</p>` : ''}
        </div>
        <div style="display: flex; gap: 0.5rem;">
          <button class="btn-icon-action btn-delete-cat" title="Excluir categoria" data-id="${cat.id}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      `;

      card.querySelector('.btn-delete-cat').addEventListener('click', async () => {
        if (confirm(`Deseja realmente excluir a categoria "${cat.name}"?`)) {
          await window.nurieDB.deleteCategory(cat.id);
          showToast(`Categoria "${cat.name}" excluída.`, 'success');
          await loadAdminDashboard();
        }
      });

      elements.categoriesListContainer.appendChild(card);
    });
  }

  /**
   * Preenche o formulário de configurações
   */
  function populateSettingsForm() {
    if (!state.settings) return;

    if (elements.cfgWhatsapp) elements.cfgWhatsapp.value = state.settings.whatsapp || '';
    if (elements.cfgWhatsappDisplay) elements.cfgWhatsappDisplay.value = state.settings.whatsappDisplay || '';
    if (elements.cfgWhatsappMessage) elements.cfgWhatsappMessage.value = state.settings.whatsappMessage || '';
    if (elements.cfgInstagram) elements.cfgInstagram.value = state.settings.instagram || '';

    if (elements.cfgBannerTitle) elements.cfgBannerTitle.value = state.settings.bannerTitle || '';
    if (elements.cfgBannerSubtitle) elements.cfgBannerSubtitle.value = state.settings.bannerSubtitle || '';
    if (elements.cfgBannerBtnText) elements.cfgBannerBtnText.value = state.settings.bannerButtonText || '';
    if (elements.cfgBannerPreview && state.settings.bannerImage) {
      elements.cfgBannerPreview.src = state.settings.bannerImage;
    }

    if (elements.cfgAboutTitle) elements.cfgAboutTitle.value = state.settings.aboutTitle || '';
    if (elements.cfgAboutText) elements.cfgAboutText.value = state.settings.aboutText || '';
  }

  /**
   * Salva configurações da loja
   */
  async function handleSaveSettings(e) {
    e.preventDefault();

    const currentPassInput = elements.cfgCurrentPassword?.value.trim();
    const newPassInput = elements.cfgNewPassword?.value.trim();

    // Se estiver tentando alterar a senha
    let finalPassword = state.settings.adminPassword || 'nurie2026';
    if (newPassInput) {
      if (currentPassInput !== finalPassword) {
        showToast('A senha atual informada está incorreta.', 'error');
        return;
      }
      finalPassword = newPassInput;
      showToast('Senha de acesso administrativo atualizada com sucesso!', 'success');
      elements.cfgCurrentPassword.value = '';
      elements.cfgNewPassword.value = '';
    }

    const updatedSettings = {
      ...state.settings,
      whatsapp: elements.cfgWhatsapp.value.trim(),
      whatsappDisplay: elements.cfgWhatsappDisplay.value.trim(),
      whatsappMessage: elements.cfgWhatsappMessage.value.trim(),
      instagram: elements.cfgInstagram.value.trim(),
      bannerTitle: elements.cfgBannerTitle.value.trim(),
      bannerSubtitle: elements.cfgBannerSubtitle.value.trim(),
      bannerButtonText: elements.cfgBannerBtnText.value.trim(),
      bannerImage: elements.cfgBannerPreview?.src || state.settings.bannerImage,
      aboutTitle: elements.cfgAboutTitle.value.trim(),
      aboutText: elements.cfgAboutText.value.trim(),
      adminPassword: finalPassword
    };

    try {
      await window.nurieDB.saveSettings(updatedSettings);
      state.settings = updatedSettings;
      showToast('Configurações da loja salvas com sucesso!', 'success');
    } catch (err) {
      showToast('Erro ao salvar configurações.', 'error');
    }
  }

  /**
   * Configuração de ouvintes de eventos
   */
  function setupEventListeners() {
    // Login do Painel
    elements.adminLoginForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const entered = elements.adminPasswordInput.value.trim();
      const valid = state.settings?.adminPassword || 'nurie2026';

      if (entered === valid) {
        sessionStorage.setItem('nurie_admin_auth', 'true');
        elements.authOverlay.style.display = 'none';
        loadAdminDashboard();
        showToast('Bem-vinda ao Painel NURIÊ!', 'success');
      } else {
        if (elements.loginErrorMsg) elements.loginErrorMsg.textContent = 'Senha incorreta. Tente novamente.';
      }
    });

    // Logout
    elements.btnLogout?.addEventListener('click', () => {
      sessionStorage.removeItem('nurie_admin_auth');
      window.location.reload();
    });

    // Navegação por Abas
    elements.tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        elements.tabButtons.forEach(b => b.classList.remove('active'));
        elements.tabPanels.forEach(p => p.classList.remove('active'));

        btn.classList.add('active');
        const targetPanel = document.getElementById(btn.dataset.tab);
        if (targetPanel) targetPanel.classList.add('active');
      });
    });

    // Abrir Modal de Adicionar Produto
    elements.btnOpenAddProductModal?.addEventListener('click', openAddProductModal);
    elements.btnCancelProductModal?.addEventListener('click', closeProductModal);
    elements.btnCloseProductModal?.addEventListener('click', closeProductModal);

    // Limpar Todos os Produtos
    elements.btnClearAllProducts?.addEventListener('click', async () => {
      if (confirm('Atenção: Deseja realmente remover TODOS os produtos cadastrados? O catálogo ficará limpo para novos cadastros.')) {
        await window.nurieDB.clearAllProducts();
        showToast('Todos os produtos foram removidos com sucesso!', 'success');
        await loadAdminDashboard();
      }
    });

    // Submissão do Formulário de Produto
    elements.productForm?.addEventListener('submit', handleProductSubmit);

    // Upload de Imagens por Ângulo (Frente / Costas / Detalhes)
    ['frente', 'costas', 'detalhes'].forEach(angle => {
      const cap = capitalize(angle);
      const input = elements[`fileInput${cap}`];
      const dropzone = document.getElementById(`dropzone${cap}`);

      if (input) {
        input.addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (ev) => {
              setAnglePreview(angle, ev.target.result);
              showToast(`Foto do ângulo "${cap}" carregada com sucesso!`, 'success');
            };
            reader.readAsDataURL(file);
          }
        });
      }

      if (dropzone) {
        dropzone.addEventListener('dragover', (e) => {
          e.preventDefault();
          dropzone.style.borderColor = 'var(--color-gold)';
        });
        dropzone.addEventListener('dragleave', () => {
          dropzone.style.borderColor = '';
        });
        dropzone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropzone.style.borderColor = '';
          const file = e.dataTransfer.files[0];
          if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (ev) => {
              setAnglePreview(angle, ev.target.result);
              showToast(`Foto do ângulo "${cap}" carregada com sucesso!`, 'success');
            };
            reader.readAsDataURL(file);
          }
        });
      }
    });

    // Switches de Estoque dos Tamanhos Oficiais (P, M, G, GG)
    ['P', 'M', 'G', 'GG'].forEach(s => {
      const cb = elements[`sizeAvail_${s}`];
      if (cb) {
        cb.addEventListener('change', () => {
          updateSizeLabel(s, cb.checked);
        });
      }
    });

    // Adicionar Nova Cor
    elements.btnAddColor?.addEventListener('click', () => {
      const name = elements.colorNameInput.value.trim();
      const hex = elements.colorPickerHex.value;
      if (!name) {
        showToast('Informe o nome da cor (ex: Preto Clássico).', 'error');
        return;
      }
      state.currentProductColors.push({ name, hex });
      renderCurrentProductColors();
      elements.colorNameInput.value = '';
    });

    // Criar Nova Categoria
    elements.btnAddCategory?.addEventListener('click', async () => {
      const name = elements.newCategoryName.value.trim();
      const desc = elements.newCategoryDesc.value.trim();
      if (!name) {
        showToast('Informe o nome da nova categoria.', 'error');
        return;
      }

      await window.nurieDB.saveCategory({
        name,
        description: desc,
        order: state.categories.length + 1
      });

      elements.newCategoryName.value = '';
      elements.newCategoryDesc.value = '';
      showToast(`Categoria "${name}" criada com sucesso!`, 'success');
      await loadAdminDashboard();
    });

    // Salvar Configurações
    elements.settingsForm?.addEventListener('submit', handleSaveSettings);

    // Upload da imagem do Banner
    elements.cfgBannerImageDrop?.addEventListener('click', () => elements.cfgBannerFileInput?.click());
    elements.cfgBannerFileInput?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (elements.cfgBannerPreview) elements.cfgBannerPreview.src = ev.target.result;
          showToast('Nova imagem do banner carregada! Clique em "Salvar Configurações".', 'success');
        };
        reader.readAsDataURL(file);
      }
    });

    // Exportar Backup JSON
    elements.btnExportBackup?.addEventListener('click', async () => {
      const jsonStr = await window.nurieDB.exportDatabase();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_catalogo_nurie_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup exportado com sucesso!', 'success');
    });

    // Importar Backup JSON
    elements.btnImportBackup?.addEventListener('click', () => elements.importFileInput?.click());
    elements.importFileInput?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = async (ev) => {
          try {
            await window.nurieDB.importDatabase(ev.target.result);
            showToast('Banco de dados restaurado com sucesso!', 'success');
            await loadAdminDashboard();
          } catch (err) {
            showToast('Arquivo de backup inválido ou corrompido.', 'error');
          }
        };
        reader.readAsText(file);
      }
    });

    // Restaurar Padrões de Fábrica
    elements.btnResetDefaults?.addEventListener('click', async () => {
      if (confirm('Atenção: Deseja restaurar os dados originais de demonstração da NURIÊ?')) {
        await window.nurieDB.resetToDefaults();
        showToast('Dados restaurados com sucesso!', 'success');
        await loadAdminDashboard();
      }
    });
  }

  /**
   * Exibe notificação Toast elegante
   */
  function showToast(message, type = 'success') {
    if (!elements.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `admin-toast ${type}`;
    toast.innerHTML = `
      <span>${type === 'success' ? '✓' : '⚠'}</span>
      <span>${escapeHtml(message)}</span>
    `;

    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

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
