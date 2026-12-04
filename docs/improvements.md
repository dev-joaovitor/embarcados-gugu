# Levantamento de Melhorias e Correções

Este documento registra as melhorias e correções implementadas após a revisão inicial do projeto **Embarcados Gugu**, detalhando **o porquê** de cada alteração e **sob quais circunstâncias** ela se fez necessária.

---

## 1. Desacoplamento da Aplicação Express e Tratamento Global de Erros

- **Circunstância:** O arquivo `backend/src/app.ts` misturava a configuração das rotas Express com a inicialização do índice no Elasticsearch e a chamada `app.listen()`. Além disso, não havia um middleware global de erro para capturar falhas inesperadas nas rotas assíncronas do Express 4.
- **Por que foi feito:** Sem separar a criação do app da inicialização do servidor, não era possível executar testes HTTP automatizados sem abrir uma porta fixa ou depender de serviços externos ativos. Da mesma forma, qualquer erro não tratado do Prisma podia derrubar ou travar a requisição sem resposta JSON padronizada.
- **O que mudou:** Extraímos a fábrica `createApp()` para [`backend/src/createApp.ts`](../backend/src/createApp.ts) com middleware global de tratamento de erros, mantendo [`backend/src/app.ts`](../backend/src/app.ts) apenas como ponto de entrada do servidor.

---

## 2. Normalização de E-mail e Validação de Cadastro/Login

- **Circunstância:** Ao testar cadastros com letras maiúsculas ou espaços extras no e-mail (ex.: `Cliente@Gugu.dev`), o banco armazenava a string literal. Em tentativas posteriores de login com tudo em minúsculo, a busca exata falhava; também era possível cadastrar o mesmo e-mail variando maiúsculas/minúsculas ou enviar senhas muito curtas.
- **Por que foi feito:** Evitar falhas de autenticação por diferença de caixa alta/baixa, impedir cadastros duplicados e garantir um padrão mínimo de qualidade nos dados de entrada antes de gerar hash com `bcrypt`.
- **O que mudou:** Em [`backend/src/routes/auth.ts`](../backend/src/routes/auth.ts), adicionamos normalização (`trim().toLowerCase()`), validação de formato de e-mail e exigência de senha com pelo menos 6 caracteres.

---

## 3. Integridade de Estoque e Cancelamento de Pedido pelo Cliente

- **Circunstância:** Na criação de pedidos (`POST /api/orders`), o backend não verificava se `quantity` era um número inteiro e processava itens repetidos com o mesmo `productId` como linhas separadas. Além disso, se um cliente finalizasse um pedido por engano enquanto ele ainda estava `PENDING`, não conseguia cancelar sozinho — ficava dependente de um administrador recusar o pedido para liberar o estoque retido.
- **Por que foi feito:** Quantidades fracionadas corromperiam o cálculo de estoque e total do pedido; e dar autonomia ao cliente para cancelar pedidos ainda não analisados reduz retrabalho administrativo e libera o estoque imediatamente.
- **O que mudou:**
  - Em [`backend/src/routes/orders.ts`](../backend/src/routes/orders.ts), validamos `Number.isInteger(quantity)` > 0, consolidamos quantidades de `productId` duplicados antes da transação e criamos o endpoint `PATCH /api/orders/:id/cancel` (verificando titularidade, status `PENDING` e devolução atômica do estoque).
  - Em [`frontend/src/routes/pedidos/+page.svelte`](../frontend/src/routes/pedidos/+page.svelte), adicionamos o botão **"Cancelar Pedido"** nos pedidos pendentes.

---

## 4. Resumo Operacional no Painel Admin e Tratamento de Erros 404/409

- **Circunstância:** A tela inicial do painel administrativo ([`frontend/src/routes/admin/+page.svelte`](../frontend/src/routes/admin/+page.svelte)) exibia apenas cartões estáticos de navegação. Para saber se havia usuários aguardando aprovação, pedidos pendentes ou itens com estoque baixo, o administrador precisava abrir três páginas diferentes. No backend (`admin.ts`), também faltava validação de preço/estoque positivos e tratamento para IDs inexistentes (`P2025`) ou exclusão de produtos vinculados a pedidos (`P2003`).
- **Por que foi feito:** Reduzir o número de cliques para o administrador identificar pendências urgentes e evitar respostas 500 genéricas ao editar/remover registros inexistentes ou referenciados.
- **O que mudou:**
  - Em [`backend/src/routes/admin.ts`](../backend/src/routes/admin.ts), criamos `GET /api/admin/stats` (consultas paralelas de contagem), validação de inteiros positivos para `priceCents` e `stock`, além de respostas `404` e `409` adequadas.
  - Em [`frontend/src/routes/admin/+page.svelte`](../frontend/src/routes/admin/+page.svelte), integramos `/api/admin/stats` para exibir badges em tempo real nos cartões de Usuários, Pedidos e Estoque.

---

## 5. Sanitização de Filtros e Ordenação na Busca de Produtos

- **Circunstância:** Na listagem de produtos (`GET /api/products`), passar valores não numéricos em `minPrice` ou `maxPrice` gerava `NaN` via `parseInt()`, quebrando a consulta no Elasticsearch e no fallback do Prisma. Além disso, a API não oferecia opção explícita de ordenação por preço ou nome.
- **Por que foi feito:** Tornar a busca resiliente a parâmetros inválidos na URL e permitir ordenação consistente tanto pelo Elasticsearch quanto pelo fallback em PostgreSQL.
- **O que mudou:** Em [`backend/src/routes/products.ts`](../backend/src/routes/products.ts) e [`backend/src/services/search.ts`](../backend/src/services/search.ts), adicionamos parsing seguro de inteiros não negativos (`parseOptionalNonNegInt`) e suporte ao parâmetro `sort` (`relevance`, `price_asc`, `price_desc`, `name_asc`).

---

## 6. Suíte de Testes Automatizados no Backend

- **Circunstância:** O repositório não possuía nenhum teste automatizado; toda verificação dependia de testes manuais com o Docker Compose em execução.
- **Por que foi feito:** Garantir que as regras críticas (autenticação, aprovação de usuários, controle transacional de estoque, fallback de busca e permissões administrativas) possam ser validadas rapidamente a cada alteração de código.
- **O que mudou:** Criamos a suíte em [`backend/tests/`](../backend/tests/) com testes cobrindo `auth`, `products`, `orders` e `admin` (atualmente 24 testes), executáveis via `npm test` sem depender de banco externo.

---

## 7. Filtro de Disponibilidade em Estoque (`inStock=true`)

- **Circunstância:** A listagem pública de produtos (`GET /api/products`) retornava inclusive itens zerados, sem oferecer um filtro direto para exibir apenas produtos disponíveis para compra imediata.
- **Por que foi feito:** Permitir que clientes e integrações filtrem o catálogo por disponibilidade real em estoque tanto na busca indexada quanto no fallback relacional.
- **O que mudou:** Em [`backend/src/routes/products.ts`](../backend/src/routes/products.ts) e [`backend/src/services/search.ts`](../backend/src/services/search.ts), adicionamos o parâmetro booleano `inStock=true` aplicando `stock > 0` no Elasticsearch e no Prisma, com cobertura em [`backend/tests/products.test.ts`](../backend/tests/products.test.ts).

---

## 8. Filtros Operacionais nas Listagens Administrativas

- **Circunstância:** Embora `/api/admin/stats` já destacasse pendências e itens com estoque baixo, `GET /api/admin/products` e `GET /api/admin/orders` retornavam sempre a coleção inteira.
- **Por que foi feito:** Permitir que o painel administrativo consulte diretamente apenas produtos com estoque baixo (`<= 5`) ou pedidos filtrados por status (`PENDING`, `ACCEPTED`, `CANCELLED`), rejeitando valores inválidos com `400`.
- **O que mudou:** Em [`backend/src/routes/admin.ts`](../backend/src/routes/admin.ts), adicionamos `?lowStock=true` em `/products` e `?status=` em `/orders`, cobertos em [`backend/tests/admin.test.ts`](../backend/tests/admin.test.ts).
