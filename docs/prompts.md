# Registro de Prompts Utilizados

Este documento registra os prompts utilizados durante a análise, evolução, testes e documentação do projeto **Embarcados Gugu**, atendendo à recomendação de rastreabilidade do uso de IA no desenvolvimento.

---

## 1. Levantamento de Melhorias, Testes e Documentação

**Contexto:** Após a entrega inicial do e-commerce (backend Express + Prisma + Elasticsearch e frontend SvelteKit), foi realizado um levantamento de pontos de melhoria no código, incremento de testes automatizados, organização do histórico de commits no Git e documentação técnica detalhada explicando o porquê e as circunstâncias de cada mudança.

**Prompt utilizado:**
> "Analise o projeto atual (backend e frontend), identifique pontos de melhoria de arquitetura, validação e tratamento de erros, implemente as evoluções necessárias, adicione testes automatizados, organize tudo em commits separados no Git e escreva a documentação técnica no diretório `/docs`."

---

## 2. Refatorações e Funcionalidades Derivadas

A partir da análise do código-fonte existente, o trabalho foi dividido nas seguintes entregas incrementais (cada uma com seu respectivo commit):

1. **Arquitetura testável (`createApp`) e error handler global:**
   - Separação entre fábrica do Express e inicialização do servidor para viabilizar testes HTTP isolados.
2. **Validação e normalização em autenticação:**
   - Normalização de e-mail (`trim().toLowerCase()`) e validação de formato/tamanho de senha no cadastro e login.
3. **Integridade de pedidos e auto-cancelamento pelo cliente:**
   - Validação de quantidade inteira, consolidação de itens repetidos no carrinho e novo endpoint `PATCH /api/orders/:id/cancel` com botão na tela *Meus Pedidos*.
4. **Métricas no painel admin e tratamento de erros Prisma (`404`/`409`):**
   - Endpoint `GET /api/admin/stats` exibindo pendências e alertas de estoque baixo diretamente nos cartões do painel administrativo.
5. **Busca resiliente e ordenação de produtos:**
   - Parsing seguro de `minPrice`/`maxPrice`/`page` e suporte ao parâmetro `sort` no Elasticsearch e no fallback do Prisma.
6. **Suíte de testes automatizados:**
   - Criação de 17 testes HTTP automatizados com `node:test` + `tsx` em `backend/tests/`.
7. **Documentação técnica, registro de melhorias e prompts em `/docs`:**
   - Criação de `docs/system-documentation.md`, `docs/improvements.md`, `docs/prompts.md` e atualização do `README.md`.

---

## 3. Correções e Pequenas Funcionalidades (segunda rodada)

Cada item abaixo é escrito como um pedido individual, na ordem em que poderia ter sido solicitado.

### 3.1 Correção — erros assíncronos travavam a requisição

**Prompt utilizado:**
> "No Express 4, se uma rota `async` lançar erro (ex.: banco fora do ar), a requisição fica pendurada e o error handler global nunca é chamado. Corrija isso para todas as rotas (`auth`, `products`, `orders`, `admin`) sem adicionar dependências novas, e adicione um teste que simule falha do banco e espere `500`."

**Resultado:** novo `backend/src/utils/asyncRouter.ts` (router que encaminha promises rejeitadas para `next`) usado nos quatro routers.

### 3.2 Correção — middleware de autenticação sem tratamento de erro

**Prompt utilizado:**
> "O middleware `authenticate` consulta o banco a cada requisição, mas não trata falhas. Garanta que qualquer erro nele seja repassado ao error handler global em vez de derrubar ou travar a requisição."

**Resultado:** `authenticate` agora delega a `resolveSession` dentro de `try/catch` e chama `next(error)`.

### 3.3 Correção — erros internos em `POST /api/orders` retornavam 400

**Prompt utilizado:**
> "Em `POST /api/orders`, qualquer exceção vira `400` com a mensagem crua. Retorne `400` apenas para regras de negócio (produto inexistente, estoque insuficiente) e `500` com mensagem genérica para falhas inesperadas, para não vazar detalhes internos."

**Resultado:** erros de negócio marcados via `businessError()`; demais retornam `500`.

### 3.4 Feature — detalhe de um pedido

**Prompt utilizado:**
> "Adicione `GET /api/orders/:id` para o cliente consultar um de seus pedidos com itens e produtos. Se o pedido não existir ou pertencer a outro usuário, responda `404` igual nos dois casos para não permitir enumeração de ids. Inclua testes."

### 3.5 Feature — troca de senha

**Prompt utilizado:**
> "Adicione `POST /api/auth/change-password` para usuário logado, exigindo `currentPassword` e `newPassword` (mínimo 6 caracteres). Após trocar, encerre todas as outras sessões do usuário mantendo a atual. Inclua testes para: sem login (401), senha atual errada (401), senha curta (400) e sucesso com revogação de sessões."

### 3.6 Ajuste de testes

**Prompt utilizado:**
> "Atualize o mock do Prisma nos testes para suportar `session.deleteMany` com filtro por `userId` e `id: { not }`, e rode toda a suíte."

**Resultado:** 22 testes passando (17 anteriores + 5 novos) e `tsc --noEmit` sem erros.

---

## 4. Filtros de Estoque e Painel Administrativo

### 4.1 Feature — filtro de disponibilidade em estoque (`inStock`)

**Prompt utilizado:**
> "Adicione um filtro opcional `inStock=true` na rota `GET /api/products` para retornar apenas produtos com estoque maior que zero, funcionando tanto no Elasticsearch quanto no fallback do Prisma, com teste automatizado."

### 4.2 Feature — filtros operacionais no painel admin (`lowStock` e `status`)

**Prompt utilizado:**
> "Adicione suporte ao filtro `?lowStock=true` em `GET /api/admin/products` e ao filtro `?status=` em `GET /api/admin/orders` (retornando 400 para status inválido), junto com testes automatizados na suíte admin."

**Resultado:** 24 testes passando e `tsc` sem erros.
