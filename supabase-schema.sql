-- ==============================================================================
-- NURIÊ BOUTIQUE • SCRIPT SQL PARA SUPABASE
-- Banco de dados com Políticas de Segurança RLS (Row Level Security)
-- ==============================================================================
-- Este script configura o banco de dados completo na Supabase:
-- 1. Criação das tabelas (categories, products, settings)
-- 2. Habilitação de RLS (Row Level Security) em todas as tabelas
-- 3. Políticas de Segurança:
--    - Leitura pública (qualquer cliente pode ver produtos, categorias e configurações)
--    - Modificação restrita (somente usuário autenticado/administrador pode criar, editar ou excluir)
-- 4. Triggers automáticos para 'updated_at'
-- 5. Configuração do Storage para upload de fotos das peças (bucket 'produtos')
-- 6. Povoamento (Seed) com os dados oficiais (categorias e os 3 produtos)
-- ==============================================================================

-- Habilita extensão UUID se necessário
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. TABELA DE CATEGORIAS (categories)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    order_num INTEGER DEFAULT 0,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 2. TABELA DE PRODUTOS (products)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    category_id TEXT REFERENCES public.categories(id) ON DELETE SET NULL,
    price NUMERIC(10,2),
    original_price NUMERIC(10,2),
    description TEXT,
    photos JSONB DEFAULT '{"frente": null, "costas": null, "detalhes": null}'::jsonb,
    images JSONB DEFAULT '[]'::jsonb,
    sizes JSONB DEFAULT '[
        {"code": "P", "label": "36/38", "available": true},
        {"code": "M", "label": "40/42", "available": true},
        {"code": "G", "label": "44/46", "available": true},
        {"code": "GG", "label": "48/50", "available": true}
    ]'::jsonb,
    colors JSONB DEFAULT '[]'::jsonb,
    is_new BOOLEAN DEFAULT false,
    featured BOOLEAN DEFAULT false,
    in_stock BOOLEAN DEFAULT true,
    order_num INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Índices de consulta rápida
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_in_stock ON public.products(in_stock);
CREATE INDEX IF NOT EXISTS idx_products_order ON public.products(order_num);

-- ------------------------------------------------------------------------------
-- 3. TABELA DE CONFIGURAÇÕES DA LOJA (settings)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.settings (
    key TEXT PRIMARY KEY DEFAULT 'general',
    store_name TEXT DEFAULT 'NURIÊ',
    tagline TEXT DEFAULT 'Baby Dolls & Pijamas de Luxo',
    whatsapp TEXT DEFAULT '5511999999999',
    whatsapp_display TEXT DEFAULT '',
    whatsapp_message TEXT DEFAULT 'Olá, Nuriê! ✨ Vi o catálogo digital e gostaria de consultar a disponibilidade do seguinte modelo:\n\n*Modelo:* {product_name}\n*Código:* {product_code}\n*Tamanho:* {size}\n*Cor:* {color}\n\nPoderia me informar mais detalhes sobre disponibilidade e entrega?',
    whatsapp_general_message TEXT DEFAULT 'Olá, Nuriê! ✨ Vim através do catálogo digital e gostaria de tirar algumas dúvidas sobre a coleção.',
    instagram TEXT DEFAULT 'https://www.instagram.com/nuriestore_?hvrq=cTNobjJ4dnFlazhv&utm_source=qr',
    banner_title TEXT DEFAULT 'Sua beleza merece momentos especiais.',
    banner_subtitle TEXT DEFAULT 'Conforto, delicadeza e elegância em cada detalhe.',
    banner_button_text TEXT DEFAULT 'Conheça nossa coleção',
    banner_image TEXT DEFAULT 'assets/images/placeholder-banner.svg',
    about_title TEXT DEFAULT 'A Essência da NURIÊ',
    about_text TEXT DEFAULT 'A NURIÊ nasceu da paixão por transformar a intimidade feminina em um momento de puro encanto, autoestima e relaxamento.\n\nEspecializada em baby dolls e moda íntima de luxo, nossa boutique seleciona criteriosamente tecidos nobres com toque sedoso, rendas finas e modelagens que abraçam as curvas femininas com leveza impecável.\n\nCada detalhe é pensado para proporcionar uma experiência que transcende o vestir — é o abraço acolhedor de uma peça feita para você se sentir deslumbrante, confiante e confortável.',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 4. FUNÇÃO E TRIGGERS PARA ATUALIZAÇÃO AUTOMÁTICA DE TIMESTAMP
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_categories_updated_at ON public.categories;
CREATE TRIGGER trigger_categories_updated_at
    BEFORE UPDATE ON public.categories
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_products_updated_at ON public.products;
CREATE TRIGGER trigger_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_settings_updated_at ON public.settings;
CREATE TRIGGER trigger_settings_updated_at
    BEFORE UPDATE ON public.settings
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 5. HABILITAÇÃO DO RLS (ROW LEVEL SECURITY)
-- ------------------------------------------------------------------------------
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 6. POLÍTICAS DE SEGURANÇA (RLS POLICIES)
-- ------------------------------------------------------------------------------

-- === CATEGORIES ===
-- Leitura pública (qualquer visitante pode ver categorias ativas)
DROP POLICY IF EXISTS "Categorias visíveis para todos" ON public.categories;
CREATE POLICY "Categorias visíveis para todos"
    ON public.categories FOR SELECT
    USING (active = true);

-- Apenas administradores autenticados podem criar, atualizar e excluir categorias
DROP POLICY IF EXISTS "Admin gerencia categorias" ON public.categories;
CREATE POLICY "Admin gerencia categorias"
    ON public.categories FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- === PRODUCTS ===
-- Leitura pública (todos os visitantes podem ver produtos do catálogo)
DROP POLICY IF EXISTS "Produtos visíveis para todos" ON public.products;
CREATE POLICY "Produtos visíveis para todos"
    ON public.products FOR SELECT
    USING (true);

-- Apenas administradores autenticados podem criar, atualizar e excluir produtos
DROP POLICY IF EXISTS "Admin gerencia produtos" ON public.products;
CREATE POLICY "Admin gerencia produtos"
    ON public.products FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- === SETTINGS ===
-- Leitura pública das configurações da boutique
DROP POLICY IF EXISTS "Configurações visíveis para todos" ON public.settings;
CREATE POLICY "Configurações visíveis para todos"
    ON public.settings FOR SELECT
    USING (true);

-- Apenas administradores autenticados podem alterar as configurações
DROP POLICY IF EXISTS "Admin gerencia configuracoes" ON public.settings;
CREATE POLICY "Admin gerencia configuracoes"
    ON public.settings FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- ------------------------------------------------------------------------------
-- 7. CONFIGURAÇÃO DO STORAGE PARA FOTOS DOS PRODUTOS (BUCKET 'produtos')
-- ------------------------------------------------------------------------------
-- Criação do Bucket 'produtos' com acesso público de leitura
INSERT INTO storage.buckets (id, name, public)
VALUES ('produtos', 'produtos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Habilita RLS no storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Visitantes podem visualizar as imagens das roupas
DROP POLICY IF EXISTS "Fotos de produtos públicas para visualização" ON storage.objects;
CREATE POLICY "Fotos de produtos públicas para visualização"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'produtos');

-- Apenas admin autenticado pode fazer upload de novas fotos
DROP POLICY IF EXISTS "Admin faz upload de fotos de produtos" ON storage.objects;
CREATE POLICY "Admin faz upload de fotos de produtos"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'produtos');

-- Apenas admin autenticado pode alterar fotos de produtos
DROP POLICY IF EXISTS "Admin altera fotos de produtos" ON storage.objects;
CREATE POLICY "Admin altera fotos de produtos"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id = 'produtos');

-- Apenas admin autenticado pode deletar fotos de produtos
DROP POLICY IF EXISTS "Admin deleta fotos de produtos" ON storage.objects;
CREATE POLICY "Admin deleta fotos de produtos"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'produtos');

-- ------------------------------------------------------------------------------
-- 8. POVOAMENTO INICIAL (SEED DATA OFICIAL)
-- ------------------------------------------------------------------------------

-- Inserção das Categorias Padrão
INSERT INTO public.categories (id, name, slug, description, order_num, active) VALUES
('baby-dolls', 'Baby dolls', 'baby-dolls', 'Modelos delicados em seda, cetim e renda francesa.', 1, true),
('conjuntos', 'Conjuntos', 'conjuntos', 'Conjuntos refinados de cropped, short doll e robe.', 2, true),
('lancamentos', 'Lançamentos', 'lancamentos', 'As mais recentes novidades e criações exclusivas.', 3, true),
('promocoes', 'Promoções', 'promocoes', 'Peças selecionadas com condições e valores especiais.', 4, true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    slug = EXCLUDED.slug,
    description = EXCLUDED.description,
    order_num = EXCLUDED.order_num,
    active = EXCLUDED.active;

-- Inserção das Configurações Iniciais da NURIÊ
INSERT INTO public.settings (key, store_name, tagline, instagram)
VALUES (
    'general',
    'NURIÊ',
    'Baby Dolls & Pijamas de Luxo',
    'https://www.instagram.com/nuriestore_?hvrq=cTNobjJ4dnFlazhv&utm_source=qr'
)
ON CONFLICT (key) DO UPDATE SET
    store_name = EXCLUDED.store_name,
    tagline = EXCLUDED.tagline,
    instagram = EXCLUDED.instagram;

-- Inserção dos 3 Produtos Oficiais com Fotos por Ângulo e Tamanhos
INSERT INTO public.products (
    id, name, code, category_id, price, original_price, description,
    photos, images, sizes, colors, is_new, featured, in_stock, order_num
) VALUES
(
    'prod_vermelho_01',
    'Baby Doll Cetim & Renda — Vermelho Paixão',
    'NR-01',
    'baby-dolls',
    NULL,
    NULL,
    'Confeccionado em cetim toque de seda com brilho delicado e renda floral branca no busto. Alças finas reguláveis, caimento evasê e short doll anatômico com elástico suave na cintura.',
    '{"frente": "assets/images/produtos/babydoll-vermelho-frente.jpg", "costas": "assets/images/produtos/babydoll-vermelho-costas.jpg", "detalhes": null}'::jsonb,
    '["assets/images/produtos/babydoll-vermelho-frente.jpg", "assets/images/produtos/babydoll-vermelho-costas.jpg"]'::jsonb,
    '[
        {"code": "P", "label": "36/38", "available": true},
        {"code": "M", "label": "40/42", "available": true},
        {"code": "G", "label": "44/46", "available": true},
        {"code": "GG", "label": "48/50", "available": true}
    ]'::jsonb,
    '[{"name": "Vermelho Rubi", "hex": "#A81829"}]'::jsonb,
    true, true, true, 1
),
(
    'prod_preto_02',
    'Baby Doll Cetim & Renda — Preto Noite',
    'NR-02',
    'baby-dolls',
    NULL,
    NULL,
    'Elegância atemporal em preto noite com sobreposição de renda chantilly branca no busto. Costas cavadas com alças reguláveis e shortinho de cintura média superconfortável.',
    '{"frente": "assets/images/produtos/babydoll-preto-frente.jpg", "costas": "assets/images/produtos/babydoll-preto-costas.jpg", "detalhes": "assets/images/produtos/babydoll-preto-detalhe.jpg"}'::jsonb,
    '["assets/images/produtos/babydoll-preto-frente.jpg", "assets/images/produtos/babydoll-preto-costas.jpg", "assets/images/produtos/babydoll-preto-detalhe.jpg"]'::jsonb,
    '[
        {"code": "P", "label": "36/38", "available": true},
        {"code": "M", "label": "40/42", "available": true},
        {"code": "G", "label": "44/46", "available": true},
        {"code": "GG", "label": "48/50", "available": false}
    ]'::jsonb,
    '[{"name": "Preto Noite", "hex": "#1A1715"}]'::jsonb,
    true, true, true, 2
),
(
    'prod_lilas_03',
    'Baby Doll Cetim & Renda — Lilás Romântico',
    'NR-03',
    'baby-dolls',
    NULL,
    NULL,
    'Feminilidade em tom lilás lavanda suave com renda floral branca no busto. Toque sedoso e refrescante para momentos relaxantes com extremo charme e elegância.',
    '{"frente": "assets/images/produtos/babydoll-lilas-frente.jpg", "costas": "assets/images/produtos/babydoll-lilas-costas.jpg", "detalhes": "assets/images/produtos/babydoll-lilas-detalhe.jpg"}'::jsonb,
    '["assets/images/produtos/babydoll-lilas-frente.jpg", "assets/images/produtos/babydoll-lilas-costas.jpg", "assets/images/produtos/babydoll-lilas-detalhe.jpg"]'::jsonb,
    '[
        {"code": "P", "label": "36/38", "available": true},
        {"code": "M", "label": "40/42", "available": true},
        {"code": "G", "label": "44/46", "available": true},
        {"code": "GG", "label": "48/50", "available": true}
    ]'::jsonb,
    '[{"name": "Lilás Romântico", "hex": "#A58CBF"}]'::jsonb,
    true, true, true, 3
)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    code = EXCLUDED.code,
    category_id = EXCLUDED.category_id,
    description = EXCLUDED.description,
    photos = EXCLUDED.photos,
    images = EXCLUDED.images,
    sizes = EXCLUDED.sizes,
    colors = EXCLUDED.colors,
    in_stock = EXCLUDED.in_stock,
    order_num = EXCLUDED.order_num;
