# Documentação do Sistema — Embarcados Gugu

## 1. Visão Geral

O **Embarcados Gugu** é uma plataforma de e-commerce acadêmica voltada à venda de componentes eletrônicos para sistemas embarcados (microcontroladores, sensores, displays, atuadores, módulos de alimentação e prototipagem).

O sistema possui dois perfis de acesso:
- **Cliente (`CUSTOMER`)**: realiza cadastro (sujeito à aprovação administrativa), navega no catálogo com busca textual e filtros, gerencia carrinho, finaliza pedidos e acompanha/cancela pedidos pendentes.
- **Administrador (`ADMIN`)**: aprova ou recusa cadastros de clientes, analisa e modera pedidos (aceite ou cancelamento com motivo e estorno de estoque) e gerencia produtos/categorias com sincronização automática no Elasticsearch.

---

## 2. Arquitetura e Stack Tecnológica

| Camada | Tecnologia | Porta Padrão | Responsabilidade |
| :--- | :--- | :--- | :--- |
| **Frontend** | SvelteKit 2 + Svelte 5 + Vite | `3000` | Interface web SSR/SPA, carrinho (`localStorage`), páginas de catálogo, checkout, pedidos e painel admin. |
| **Backend** | Node.js 24 + Express 4 + TypeScript | `3001` | API REST, autenticação baseada em sessões (cookies HTTP-only), regras de negócio transacionais e integração com busca. |
| **Banco de Dados** | PostgreSQL 16 + Prisma ORM | `5432` | Persistência relacional de usuários, sessões, categorias, produtos e pedidos. |
| **Motor de Busca** | Elasticsearch 8.15 | `9200` | Indexação de produtos com analisador em português (`brazilian` stemmer + `asciifolding`) e busca fuzzy. |
| **Orquestração** | Docker Compose | — | Subida integrada dos 4 serviços com healthchecks (`postgres`, `elasticsearch`, `backend`, `frontend`). |

---

## 3. Modelagem de Dados (Prisma)

Definida em [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma):

- **`User`**: `id`, `email` (único), `passwordHash`, `name`, `phone`, `role` (`CUSTOMER` | `ADMIN`), `status` (`PENDING` | `APPROVED` | `REJECTED`).
- **`Session`**: `id`, `userId`, `expiresAt` (expiração de 7 dias).
- **`Category`**: `id`, `name`, `slug` (único), `description`, `iconSvg`.
- **`Product`**: `id`, `name`, `slug` (único), `description`, `priceCents` (inteiro em centavos), `stock`, `imageUrl`, `categoryId`.
- **`Order`**: `id`, `userId`, `status` (`PENDING` | `ACCEPTED` | `CANCELLED`), `paymentMethod` (`PIX` | `CASH` | `CREDIT_CARD`), `cancellationReason`, `totalCents`.
- **`OrderItem`**: `id`, `orderId`, `productId`, `quantity`, `priceCents`.

---

## 4. Endpoints da API REST

### Saúde
- `GET /api/health` — Verifica disponibilidade do backend.

### Autenticação (`/api/auth`)
- `POST /api/auth/register` — Cadastra novo usuário com status `PENDING` (normaliza e-mail e valida formato/tamanho mínimo de senha).
- `POST /api/auth/login` — Autentica usuário `APPROVED` e define cookie `sessionId` HTTP-only.
- `POST /api/auth/logout` — Remove a sessão do banco e limpa o cookie.
- `POST /api/auth/change-password` — Altera a senha do usuário autenticado e revoga as demais sessões ativas.
- `GET /api/auth/me` — Retorna os dados do usuário autenticado ou `null`.

### Produtos e Categorias (`/api/products`)
- `GET /api/products` — Lista produtos via Elasticsearch (com fallback automático para PostgreSQL/Prisma caso o Elasticsearch esteja indisponível). Suporta `q`, `category`, `minPrice`, `maxPrice`, `inStock` (`true`), `page` e `sort` (`relevance`, `price_asc`, `price_desc`, `name_asc`).
- `GET /api/products/categories` — Lista categorias com contagem de produtos.
- `GET /api/products/:slug` — Detalhes de um produto pelo `slug`.

### Pedidos (`/api/orders` — requer autenticação)
- `GET /api/orders` — Lista pedidos do usuário autenticado.
- `GET /api/orders/:id` — Retorna os detalhes de um pedido específico do usuário autenticado (`404` se inexistente ou pertencente a outro usuário).
- `POST /api/orders` — Cria pedido em transação atômica, consolidando itens duplicados e decrementando estoque.
- `PATCH /api/orders/:id/cancel` — Permite ao próprio cliente cancelar um pedido `PENDING`, restaurando o estoque dos itens.

### Administração (`/api/admin` — requer `role === ADMIN`)
- `GET /api/admin/stats` — Retorna contadores resumidos (`pendingUsers`, `pendingOrders`, `lowStockProducts`, `totalProducts`, `totalOrders`).
- `GET /api/admin/users` — Lista usuários cadastrados.
- `PATCH /api/admin/users/:id/status` — Aprova ou recusa usuário (`APPROVED` | `REJECTED`).
- `GET /api/admin/orders` — Lista todos os pedidos (suporta filtro opcional `?status=PENDING|ACCEPTED|CANCELLED`).
- `PATCH /api/admin/orders/:id/status` — Aceita ou cancela pedido `PENDING` (cancelamento exige motivo e devolve estoque).
- `GET /api/admin/products` — Lista produtos cadastrados (suporta filtro opcional `?lowStock=true` para itens com estoque `<= 5`).
- `POST /api/admin/products` — Cria produto e indexa no Elasticsearch.
- `PUT /api/admin/products/:id` — Atualiza produto e reindexa no Elasticsearch.
- `DELETE /api/admin/products/:id` — Remove produto (retorna `409` se houver pedidos vinculados) e remove do Elasticsearch.
- `GET /api/admin/categories` / `POST /api/admin/categories` — Lista e cria categorias.

---

## 5. Execução e Testes

### Subindo todo o ambiente com Docker
```bash
docker compose up --build
```

### Build e Testes Automatizados do Backend
```bash
cd backend
npm run build
npm test
```

A suíte de testes utiliza `node:test` + `tsx` contra uma instância isolada do Express (`createApp()`), cobrindo 24 cenários distribuídos entre `auth`, `products`, `orders` e `admin`.
