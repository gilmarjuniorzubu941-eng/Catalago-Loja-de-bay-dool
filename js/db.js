/**
 * NURIÊ • BOUTIQUE ÍNTIMA & SLEEPWEAR
 * db.js - Motor de Banco de Dados Permanente (IndexedDB + LocalStorage Sync)
 * Suporte a CRUD completo, armazenamento de imagens base64/blob e sincronização em tempo real.
 */

const NURIE_DB_NAME = 'NurieCatalogDB';
const NURIE_DB_VERSION = 1;

// Broadcast channel para sincronizar vitrine e painel em tempo real entre abas
const syncChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('nurie_sync_channel') : null;

class NurieDatabase {
  constructor() {
    this.db = null;
    this.initPromise = null;
  }

  /**
   * Inicializa o banco de dados IndexedDB
   */
  async init() {
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(NURIE_DB_NAME, NURIE_DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Tabela de Produtos
        if (!db.objectStoreNames.contains('products')) {
          const productStore = db.createObjectStore('products', { keyPath: 'id' });
          productStore.createIndex('category', 'category', { unique: false });
          productStore.createIndex('code', 'code', { unique: true });
          productStore.createIndex('featured', 'featured', { unique: false });
          productStore.createIndex('isNew', 'isNew', { unique: false });
        }

        // Tabela de Categorias
        if (!db.objectStoreNames.contains('categories')) {
          db.createObjectStore('categories', { keyPath: 'id' });
        }

        // Tabela de Configurações da Loja
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      };

      request.onsuccess = async (event) => {
        this.db = event.target.result;
        try {
          await this.seedInitialDataIfEmpty();
          // Garante os 3 produtos oficiais com fotos reais por ângulo e controle de tamanhos
          const prodCount = await this.countItems('products');
          if (prodCount === 0 || localStorage.getItem('nurie_3_products_v4') !== 'true') {
            await this.seed3OfficialProducts();
            localStorage.setItem('nurie_3_products_v4', 'true');
          }

          // Remove os dois preços dos produtos já cadastrados no IndexedDB
          if (localStorage.getItem('nurie_remove_both_prices_v1') !== 'true') {
            const allProducts = await this.getProducts();
            for (const p of allProducts) {
              p.price = null;
              p.originalPrice = null;
              await this.saveProduct(p, false);
            }
            localStorage.setItem('nurie_remove_both_prices_v1', 'true');
          }

          // Atualiza o Instagram oficial da NURIÊ
          if (localStorage.getItem('nurie_update_instagram_v2') !== 'true') {
            const currentSettings = await this.getSettings();
            if (currentSettings) {
              currentSettings.instagram = 'https://www.instagram.com/nuriestore_?hvrq=cTNobjJ4dnFlazhv&utm_source=qr';
              await this.saveSettings(currentSettings, false);
            }
            localStorage.setItem('nurie_update_instagram_v2', 'true');
          }
        } catch (e) {
          console.error('Erro no seed inicial:', e);
        }
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error('Erro ao abrir IndexedDB:', event.target.error);
        reject(event.target.error);
      };
    });

    return this.initPromise;
  }

  /**
   * Helper para transações no IndexedDB
   */
  async getStore(storeName, mode = 'readonly') {
    if (!this.db) {
      await this.init();
    }
    const transaction = this.db.transaction(storeName, mode);
    return transaction.objectStore(storeName);
  }

  /**
   * Popula dados iniciais caso o banco esteja vazio
   */
  async seedInitialDataIfEmpty() {
    const categoriesCount = await this.countItems('categories');
    if (categoriesCount === 0) {
      console.log('Populando dados iniciais da boutique NURIÊ...');

      // Categorias Iniciais
      const initialCategories = [
        { id: 'baby-dolls', name: 'Baby dolls', slug: 'baby-dolls', order: 1, active: true, description: 'Modelos delicados em seda, cetim e renda francesa.' },
        { id: 'conjuntos', name: 'Conjuntos', slug: 'conjuntos', order: 2, active: true, description: 'Conjuntos refinados de cropped, short doll e robe.' },
        { id: 'lancamentos', name: 'Lançamentos', slug: 'lancamentos', order: 3, active: true, description: 'As mais recentes novidades e criações exclusivas.' },
        { id: 'promocoes', name: 'Promoções', slug: 'promocoes', order: 4, active: true, description: 'Peças selecionadas com condições e valores especiais.' }
      ];

      for (const cat of initialCategories) {
        await this.saveCategory(cat, false);
      }

      // Produtos Iniciais: vazios a pedido da proprietária para início limpo
      const initialProducts = [];

      for (const prod of initialProducts) {
        await this.saveProduct(prod, false);
      }

      // Configurações Padrão
      const defaultSettings = {
        key: 'general',
        storeName: 'NURIÊ',
        tagline: 'Baby Dolls & Moda Íntima de Luxo',
        whatsapp: '5511999999999',
        whatsappDisplay: '(11) 99999-9999',
        whatsappMessage: 'Olá, Nuriê! ✨ Vi o catálogo digital e gostaria de consultar a disponibilidade do seguinte modelo:\n\n*Modelo:* {product_name}\n*Código:* {product_code}\n*Tamanho:* {size}\n*Cor:* {color}\n\nPoderia me informar mais detalhes sobre disponibilidade e entrega?',
        whatsappGeneralMessage: 'Olá, Nuriê! ✨ Vim através do catálogo digital e gostaria de tirar algumas dúvidas sobre a coleção.',
        instagram: 'https://www.instagram.com/nuriestore_?hvrq=cTNobjJ4dnFlazhv&utm_source=qr',
        bannerTitle: 'Sua beleza merece momentos especiais.',
        bannerSubtitle: 'Conforto, delicadeza e elegância em cada detalhe.',
        bannerButtonText: 'Conheça nossa coleção',
        bannerImage: 'assets/images/placeholder-banner.svg',
        aboutTitle: 'A Essência da NURIÊ',
        aboutText: 'A NURIÊ nasceu da paixão por transformar a intimidade feminina em um momento de puro encanto, autoestima e relaxamento.\n\nEspecializada em baby dolls e moda íntima de luxo, nossa boutique seleciona criteriosamente tecidos nobres com toque sedoso, rendas finas e modelagens que abraçam as curvas femininas com leveza impecável.\n\nCada detalhe é pensado para proporcionar uma experiência que transcende o vestir — é o abraço acolhedor de uma peça feita para você se sentir deslumbrante, confiante e confortável.',
        adminPassword: 'nurie2026', // Senha padrão inicial (pode ser alterada)
        lastUpdated: new Date().toISOString()
      };

      await this.saveSettings(defaultSettings, false);
    }
  }

  /**
   * Cadastra os 3 produtos reais com fotos organizadas por ângulo (Frente / Costas / Detalhes)
   * e tamanhos (P veste 36/38, M veste 40/42, G veste 44/46, GG veste 48/50)
   */
  async seed3OfficialProducts() {
    await this.clearAllProducts(false);

    const official3Products = [
      {
        id: 'prod_vermelho_01',
        name: 'Baby Doll Cetim & Renda — Vermelho Paixão',
        code: 'NR-01',
        category: 'baby-dolls',
        price: null,
        originalPrice: null,
        description: 'Confeccionado em cetim toque de seda com brilho delicado e renda floral branca no busto. Alças finas reguláveis, caimento evasê e short doll anatômico com elástico suave na cintura.',
        photos: {
          frente: 'assets/images/produtos/babydoll-vermelho-frente.jpg',
          costas: 'assets/images/produtos/babydoll-vermelho-costas.jpg',
          detalhes: null
        },
        images: [
          'assets/images/produtos/babydoll-vermelho-frente.jpg',
          'assets/images/produtos/babydoll-vermelho-costas.jpg'
        ],
        sizes: [
          { code: 'P', label: '36/38', available: true },
          { code: 'M', label: '40/42', available: true },
          { code: 'G', label: '44/46', available: true },
          { code: 'GG', label: '48/50', available: true }
        ],
        colors: [
          { name: 'Vermelho Rubi', hex: '#A81829' }
        ],
        isNew: true,
        featured: true,
        inStock: true,
        order: 1,
        createdAt: new Date().toISOString()
      },
      {
        id: 'prod_preto_02',
        name: 'Baby Doll Cetim & Renda — Preto Noite',
        code: 'NR-02',
        category: 'baby-dolls',
        price: null,
        originalPrice: null,
        description: 'Elegância atemporal em preto noite com sobreposição de renda chantilly branca no busto. Costas cavadas com alças reguláveis e shortinho de cintura média superconfortável.',
        photos: {
          frente: 'assets/images/produtos/babydoll-preto-frente.jpg',
          costas: 'assets/images/produtos/babydoll-preto-costas.jpg',
          detalhes: 'assets/images/produtos/babydoll-preto-detalhe.jpg'
        },
        images: [
          'assets/images/produtos/babydoll-preto-frente.jpg',
          'assets/images/produtos/babydoll-preto-costas.jpg',
          'assets/images/produtos/babydoll-preto-detalhe.jpg'
        ],
        sizes: [
          { code: 'P', label: '36/38', available: true },
          { code: 'M', label: '40/42', available: true },
          { code: 'G', label: '44/46', available: true },
          { code: 'GG', label: '48/50', available: false } // Demonstração de tamanho esgotado
        ],
        colors: [
          { name: 'Preto Noite', hex: '#1A1715' }
        ],
        isNew: true,
        featured: true,
        inStock: true,
        order: 2,
        createdAt: new Date().toISOString()
      },
      {
        id: 'prod_lilas_03',
        name: 'Baby Doll Cetim & Renda — Lilás Romântico',
        code: 'NR-03',
        category: 'baby-dolls',
        price: null,
        originalPrice: null,
        description: 'Feminilidade em tom lilás lavanda suave com renda floral branca no busto. Toque sedoso e refrescante para momentos relaxantes com extremo charme e elegância.',
        photos: {
          frente: 'assets/images/produtos/babydoll-lilas-frente.jpg',
          costas: 'assets/images/produtos/babydoll-lilas-costas.jpg',
          detalhes: 'assets/images/produtos/babydoll-lilas-detalhe.jpg'
        },
        images: [
          'assets/images/produtos/babydoll-lilas-frente.jpg',
          'assets/images/produtos/babydoll-lilas-costas.jpg',
          'assets/images/produtos/babydoll-lilas-detalhe.jpg'
        ],
        sizes: [
          { code: 'P', label: '36/38', available: true },
          { code: 'M', label: '40/42', available: true },
          { code: 'G', label: '44/46', available: true },
          { code: 'GG', label: '48/50', available: true }
        ],
        colors: [
          { name: 'Lilás Romântico', hex: '#A58CBF' }
        ],
        isNew: true,
        featured: true,
        inStock: true,
        order: 3,
        createdAt: new Date().toISOString()
      }
    ];

    for (const prod of official3Products) {
      await this.saveProduct(prod, false);
    }
  }

  /**
   * Conta itens de uma tabela
   */
  async countItems(storeName) {
    const store = await this.getStore(storeName, 'readonly');
    return new Promise((resolve) => {
      const request = store.count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(0);
    });
  }

  // ==========================================
  // OPERAÇÕES DE PRODUTOS
  // ==========================================

  async getProducts(filter = {}) {
    const store = await this.getStore('products', 'readonly');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        let items = request.result || [];

        // Filtro por Categoria
        if (filter.category && filter.category !== 'all') {
          if (filter.category === 'lancamentos') {
            items = items.filter(p => p.isNew);
          } else if (filter.category === 'promocoes') {
            items = items.filter(p => p.category === 'promocoes' || (p.originalPrice && p.originalPrice > p.price));
          } else {
            items = items.filter(p => p.category === filter.category);
          }
        }

        // Filtro por Lançamentos
        if (filter.isNew !== undefined) {
          items = items.filter(p => p.isNew === filter.isNew);
        }

        // Filtro por Destaque / Mais Desejados
        if (filter.featured !== undefined) {
          items = items.filter(p => p.featured === filter.featured);
        }

        // Filtro por Visibilidade / Estoque
        if (filter.inStock !== undefined) {
          items = items.filter(p => p.inStock === filter.inStock);
        }

        // Busca por Nome ou Código
        if (filter.search && filter.search.trim() !== '') {
          const q = filter.search.toLowerCase().trim();
          items = items.filter(p => 
            p.name.toLowerCase().includes(q) || 
            (p.code && p.code.toLowerCase().includes(q)) ||
            (p.description && p.description.toLowerCase().includes(q))
          );
        }

        // Ordenação
        if (filter.sort) {
          switch (filter.sort) {
            case 'price-asc':
              items.sort((a, b) => (a.price || 0) - (b.price || 0));
              break;
            case 'price-desc':
              items.sort((a, b) => (b.price || 0) - (a.price || 0));
              break;
            case 'name-asc':
              items.sort((a, b) => a.name.localeCompare(b.name));
              break;
            case 'newest':
            default:
              items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
              break;
          }
        }

        resolve(items);
      };
      request.onerror = (e) => reject(e.target.error);
    });
  }

  async getProductById(id) {
    const store = await this.getStore('products', 'readonly');
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = (e) => reject(e.target.error);
    });
  }

  async saveProduct(product, broadcast = true) {
    if (!product.id) {
      product.id = 'prod_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    }
    if (!product.createdAt) {
      product.createdAt = new Date().toISOString();
    }
    product.updatedAt = new Date().toISOString();

    const store = await this.getStore('products', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(product);
      request.onsuccess = () => {
        if (broadcast) this.broadcast('product_updated', product);
        resolve(product);
      };
      request.onerror = (e) => reject(e.target.error);
    });
  }

  async deleteProduct(id, broadcast = true) {
    const store = await this.getStore('products', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => {
        if (broadcast) this.broadcast('product_deleted', { id });
        resolve(true);
      };
      request.onerror = (e) => reject(e.target.error);
    });
  }

  async clearAllProducts(broadcast = true) {
    const store = await this.getStore('products', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onsuccess = () => {
        if (broadcast) this.broadcast('all_products_cleared', {});
        resolve(true);
      };
      request.onerror = (e) => reject(e.target.error);
    });
  }

  // ==========================================
  // OPERAÇÕES DE CATEGORIAS
  // ==========================================

  async getCategories() {
    const store = await this.getStore('categories', 'readonly');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        const cats = request.result || [];
        cats.sort((a, b) => (a.order || 99) - (b.order || 99));
        resolve(cats);
      };
      request.onerror = (e) => reject(e.target.error);
    });
  }

  async saveCategory(category, broadcast = true) {
    if (!category.id) {
      category.id = (category.slug || category.name)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '-');
    }
    category.updatedAt = new Date().toISOString();

    const store = await this.getStore('categories', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(category);
      request.onsuccess = () => {
        if (broadcast) this.broadcast('category_updated', category);
        resolve(category);
      };
      request.onerror = (e) => reject(e.target.error);
    });
  }

  async deleteCategory(id, broadcast = true) {
    const store = await this.getStore('categories', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => {
        if (broadcast) this.broadcast('category_deleted', { id });
        resolve(true);
      };
      request.onerror = (e) => reject(e.target.error);
    });
  }

  // ==========================================
  // CONFIGURAÇÕES DA LOJA
  // ==========================================

  async getSettings() {
    const store = await this.getStore('settings', 'readonly');
    return new Promise((resolve, reject) => {
      const request = store.get('general');
      request.onsuccess = () => {
        resolve(request.result || {
          whatsapp: '5511999999999',
          adminPassword: 'nurie2026'
        });
      };
      request.onerror = (e) => reject(e.target.error);
    });
  }

  async saveSettings(settings, broadcast = true) {
    settings.key = 'general';
    settings.lastUpdated = new Date().toISOString();

    const store = await this.getStore('settings', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(settings);
      request.onsuccess = () => {
        if (broadcast) this.broadcast('settings_updated', settings);
        resolve(settings);
      };
      request.onerror = (e) => reject(e.target.error);
    });
  }

  // ==========================================
  // SINCRONIZAÇÃO EM TEMPO REAL ENTRE ABAS
  // ==========================================

  broadcast(action, data) {
    const payload = { action, data, timestamp: Date.now() };
    if (syncChannel) {
      try { syncChannel.postMessage(payload); } catch (e) { /* ignore */ }
    }
    // Fallback via LocalStorage para navegadores ou contextos isolados
    try {
      localStorage.setItem('nurie_sync_pulse', JSON.stringify(payload));
    } catch (e) { /* ignore */ }
  }

  onSync(callback) {
    if (syncChannel) {
      syncChannel.onmessage = (event) => callback(event.data);
    }
    window.addEventListener('storage', (event) => {
      if (event.key === 'nurie_sync_pulse' && event.newValue) {
        try {
          const payload = JSON.parse(event.newValue);
          callback(payload);
        } catch (e) { /* ignore */ }
      }
    });
  }

  // ==========================================
  // EXPORTAR & IMPORTAR BACKUP (JSON)
  // ==========================================

  async exportDatabase() {
    const products = await this.getProducts();
    const categories = await this.getCategories();
    const settings = await this.getSettings();

    const backup = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      store: 'NURIÊ',
      data: {
        products,
        categories,
        settings
      }
    };

    return JSON.stringify(backup, null, 2);
  }

  async importDatabase(jsonData) {
    const parsed = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
    if (!parsed || !parsed.data) {
      throw new Error('Formato de arquivo de backup inválido.');
    }

    const { products, categories, settings } = parsed.data;

    // Limpa e reinsere
    if (categories && Array.isArray(categories)) {
      const catStore = await this.getStore('categories', 'readwrite');
      await new Promise(res => { const req = catStore.clear(); req.onsuccess = res; });
      for (const cat of categories) {
        await this.saveCategory(cat, false);
      }
    }

    if (products && Array.isArray(products)) {
      const prodStore = await this.getStore('products', 'readwrite');
      await new Promise(res => { const req = prodStore.clear(); req.onsuccess = res; });
      for (const prod of products) {
        await this.saveProduct(prod, false);
      }
    }

    if (settings) {
      await this.saveSettings(settings, false);
    }

    this.broadcast('database_restored', {});
    return true;
  }

  async resetToDefaults() {
    const pStore = await this.getStore('products', 'readwrite');
    await new Promise(res => { const req = pStore.clear(); req.onsuccess = res; });

    const cStore = await this.getStore('categories', 'readwrite');
    await new Promise(res => { const req = cStore.clear(); req.onsuccess = res; });

    const sStore = await this.getStore('settings', 'readwrite');
    await new Promise(res => { const req = sStore.clear(); req.onsuccess = res; });

    await this.seedInitialDataIfEmpty();
    await this.seed3OfficialProducts();
    this.broadcast('database_reset', {});
    return true;
  }
}

// Instância global acessível por qualquer script da aplicação
window.nurieDB = new NurieDatabase();
