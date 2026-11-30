# NURIÊ • Boutique Íntima & Catálogo Digital de Luxo

Catálogo digital premium e painel administrativo exclusivo desenvolvido para a marca **NURIÊ**, especializada em baby dolls e moda íntima feminina sofisticada.

---

## 💎 Identidade Visual Oficial
- **Branco Marfim:** `#FAF7F2` (Fundo nobre, suavidade e luminosidade)
- **Dourado Champagne:** `#C49A45` (Acentos de luxo, botões e detalhes finos)
- **Bege Claro:** `#E9DDC9` (Bordas delicadas e cartões quentes)
- **Marrom Elegante:** `#332B25` (Tipografia editorial de alta costura)
- **Branco Puro:** `#FFFFFF` (Superfícies de contraste e modais)

---

## 🚀 Como Iniciar o Projeto

### Opção 1: Servidor Local Automático (Recomendado)
Basta dar dois cliques no arquivo:
```
start-server.bat
```
Ou no terminal PowerShell:
```powershell
powershell -ExecutionPolicy Bypass -File .\start-server.ps1
```
O servidor iniciará em `http://localhost:5500/` e abrirá diretamente no seu navegador.

### Opção 2: Abertura Direta
Você também pode abrir o arquivo `index.html` ou `admin.html` diretamente em qualquer navegador moderno (Chrome, Edge, Opera, Safari, Firefox). O banco de dados IndexedDB e o armazenamento de imagens funcionam 100% nativamente.

---

## 🌟 Estrutura do Projeto

```
nurie/
├── index.html                 # Catálogo Digital Público & Boutique NURIÊ
├── admin.html                 # Painel Administrativo da Proprietária
├── start-server.bat           # Inicializador com 2 cliques para Windows
├── start-server.ps1           # Script do servidor local em PowerShell
├── css/
│   ├── variables.css          # Paleta de cores, tipografia e sombras
│   ├── style.css              # Estilos da vitrine de luxo e modais
│   └── admin.css              # Estilos do painel de controle administrativo
├── js/
│   ├── db.js                  # Banco de dados permanente (IndexedDB + Backup JSON + Sync)
│   ├── app.js                 # Lógica da vitrine, busca, filtros e WhatsApp
│   └── admin.js               # Lógica do painel de controle da proprietária
└── assets/
    └── images/
        ├── logo.svg               # Logotipo oficial em ouro champagne
        ├── logo-white.svg         # Logotipo versão clara/rodapé
        ├── placeholder-banner.svg # Espaço para foto do banner principal
        ├── placeholder-product.svg   # Foto principal neutra do modelo
        ├── placeholder-product-2.svg # Foto detalhe/tecido neutra
        └── placeholder-product-3.svg # Foto caimento/corpo neutra
```

---

## 🔐 Acesso ao Painel Administrativo
- **URL Direta:** `http://localhost:5500/admin.html` (ou clique no ícone de cadeado no cabeçalho ou rodapé da vitrine).
- **Senha Padrão Inicial:** `nurie2026`
- *A senha pode ser alterada a qualquer momento na aba "Configurações da Boutique".*

---

## 📋 Recursos do Painel da Proprietária

1. **Gestão de Produtos:**
   - Adicionar novos baby dolls e conjuntos.
   - Enviar **fotografias reais** tiradas no ateliê ou estúdio (upload direto por arrastar e soltar).
   - Definir qual foto é a principal da galeria.
   - Cadastrar códigos (ex: `NR-101`), descrições completas e preços.
   - Cadastrar tamanhos (PP, P, M, G, GG, XGG ou tamanhos sob medida).
   - Cadastrar cores disponíveis com seletor visual e nome da cor.
   - Marcar como "Lançamento", "Mais Desejado" e "Em Estoque".
   - Excluir ou ocultar produtos.

2. **Categorias Dinâmicas:**
   - Criar novas categorias para a loja (ex: *Robes de Seda*, *Noivas & Lua de Mel*, etc.).
   - As categorias aparecem automaticamente nos filtros do catálogo público.

3. **Configurações da Boutique:**
   - Alterar os textos do Banner Principal da página inicial.
   - Trocar a fotografia de capa do Banner.
   - Configurar o número do WhatsApp da loja e a mensagem pré-formatada.
   - Atualizar o link do Instagram (@nurie.oficial).
   - Atualizar a história e apresentação da marca NURIÊ.

4. **Backup e Segurança:**
   - **Exportar Backup (.JSON):** Baixa todo o catálogo e imagens para guardar em segurança.
   - **Restaurar Backup:** Carrega seu arquivo de backup em qualquer computador.
   - **Restaurar Demonstração:** Recarrega os 6 modelos de exemplo a qualquer momento.

---

## 💬 Integração WhatsApp Inteligente
Ao clicar em **"Consultar & Fazer Pedido"** em qualquer peça, o WhatsApp da boutique abre automaticamente com uma mensagem pré-preenchida contendo:
- Nome do baby doll escolhido
- Código de referência da peça
- Tamanho selecionado pela cliente
- Cor selecionada pela cliente

Tudo pronto para um atendimento humanizado e conversão de vendas!
