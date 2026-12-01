# Registro de Prompts Utilizados

Este documento registra os prompts utilizados durante a análise, evolução, testes e documentação do projeto **Embarcados Gugu**, atendendo à recomendação de rastreabilidade do uso de IA no desenvolvimento.

---

## 1. Levantamento de Melhorias, Testes e Documentação

**Contexto:** Após a entrega inicial do e-commerce (backend Express + Prisma + Elasticsearch e frontend SvelteKit), o professor solicitou a identificação de pontos de melhoria, incremento de testes, histórico de commits organizado no Git e documentação detalhada explicando o porquê e as circunstâncias de cada mudança.

**Prompt utilizado:**
> "Dado o feedback do professor sobre versionamento no Git, levantamento de melhorias com justificativa (porquê e sob quais circunstâncias), documentação de prompts e evolução do sistema: analise o projeto atual, implemente melhorias reais no backend/frontend, adicione testes automatizados, faça commits separados e organizados por alteração e escreva a documentação no diretório `/docs`."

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
