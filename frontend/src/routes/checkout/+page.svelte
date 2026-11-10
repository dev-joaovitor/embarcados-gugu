<script lang="ts">
  import { cart, userStore } from "$lib/stores/cart";
  import { formatPrice, apiFetch } from "$lib/api";
  import Icons from "$lib/components/Icons.svelte";

  let paymentMethod: "PIX" | "CASH" | "CREDIT_CARD" = "PIX";
  let isSubmitting = false;
  let errorMessage = "";
  let successOrder: any = null;

  $: subtotalCents = $cart.reduce((sum, item) => sum + item.product.priceCents * item.quantity, 0);

  async function handlePlaceOrder() {
    if (!$userStore) {
      window.location.href = `/login?redirect=/checkout`;
      return;
    }

    if ($cart.length === 0) {
      errorMessage = "Seu carrinho está vazio.";
      return;
    }

    isSubmitting = true;
    errorMessage = "";

    try {
      const payload = {
        items: $cart.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
        })),
        paymentMethod,
      };

      const order = await apiFetch<any>("/api/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      cart.clear();
      successOrder = order;
    } catch (err: any) {
      errorMessage = err.message || "Erro ao realizar o pedido.";
    } finally {
      isSubmitting = false;
    }
  }
</script>

<svelte:head>
  <title>Finalizar Pedido - Embarcados Gugu</title>
</svelte:head>

<div class="checkout-page">
  <div class="container">
    <h1>Finalizar Compra</h1>

    {#if successOrder}
      <div class="order-success-card">
        <div class="icon-success">
          <Icons name="check" size={48} />
        </div>
        <h2>Pedido #{successOrder.id.slice(0, 8).toUpperCase()} Realizado com Sucesso!</h2>
        <p class="status-notice">
          Status atual: <strong>PENDENTE DE APROVAÇÃO</strong>
        </p>
        <p class="desc-notice">
          O estoque dos itens selecionados foi retido com sucesso para você. Nosso administrador irá conferir seu pedido e notificá-lo assim que for aceito. O pagamento será conferido na entrega ou retirado de acordo com a opção ({paymentMethod}).
        </p>
        <div class="success-actions">
          <a href="/pedidos" class="btn-orders">Ver Meus Pedidos</a>
          <a href="/produtos" class="btn-continue">Continuar Comprando</a>
        </div>
      </div>
    {:else if $cart.length === 0}
      <div class="empty-cart-card">
        <Icons name="cart" size={48} />
        <h2>Seu carrinho está vazio</h2>
        <p>Adicione componentes ao carrinho para finalizar sua compra.</p>
        <a href="/produtos" class="btn-shop">Ir para o Catálogo</a>
      </div>
    {:else}
      {#if !$userStore}
        <div class="auth-warning-banner">
          <div>
            <strong>Identificação necessária</strong>
            <p>Você precisa estar logado com uma conta aprovada para confirmar seu pedido.</p>
          </div>
          <div class="auth-btns">
            <a href="/login?redirect=/checkout" class="btn-auth-login">Entrar</a>
            <a href="/registro" class="btn-auth-reg">Cadastrar-se</a>
          </div>
        </div>
      {/if}

      {#if errorMessage}
        <div class="alert-error">{errorMessage}</div>
      {/if}

      <div class="checkout-grid">
        <div class="items-column">
          <div class="card">
            <h3>Itens do Pedido ({$cart.length})</h3>
            <div class="items-list">
              {#each $cart as item}
                <div class="checkout-item">
                  <img src={item.product.imageUrl} alt={item.product.name} class="item-img" />
                  <div class="item-details">
                    <span class="item-name">{item.product.name}</span>
                    <span class="item-price">{formatPrice(item.product.priceCents)} un.</span>
                  </div>
                  <div class="item-qty-actions">
                    <button
                      type="button"
                      class="btn-qty"
                      on:click={() => cart.updateQuantity(item.product.id, item.quantity - 1)}
                    >-</button>
                    <span class="qty-val">{item.quantity}</span>
                    <button
                      type="button"
                      class="btn-qty"
                      disabled={item.quantity >= item.product.stock}
                      on:click={() => cart.updateQuantity(item.product.id, item.quantity + 1)}
                    >+</button>
                    <button
                      type="button"
                      class="btn-trash"
                      on:click={() => cart.removeItem(item.product.id)}
                      aria-label="Excluir"
                    >
                      <Icons name="trash" size={18} />
                    </button>
                  </div>
                  <div class="item-total">
                    {formatPrice(item.product.priceCents * item.quantity)}
                  </div>
                </div>
              {/each}
            </div>
          </div>
        </div>

        <div class="summary-column">
          <div class="card">
            <h3>Forma de Pagamento</h3>
            <p class="payment-hint">Selecione como deseja efetuar o pagamento após a aprovação do pedido:</p>

            <div class="payment-options">
              <label class="payment-option {paymentMethod === 'PIX' ? 'active' : ''}">
                <input type="radio" bind:group={paymentMethod} value="PIX" />
                <div class="payment-info">
                  <strong>PIX</strong>
                  <span>Chave enviada após conferência do pedido</span>
                </div>
              </label>

              <label class="payment-option {paymentMethod === 'CASH' ? 'active' : ''}">
                <input type="radio" bind:group={paymentMethod} value="CASH" />
                <div class="payment-info">
                  <strong>Dinheiro na Retirada / Entrega</strong>
                  <span>Pagamento físico na sede em Lages/SC</span>
                </div>
              </label>

              <label class="payment-option {paymentMethod === 'CREDIT_CARD' ? 'active' : ''}">
                <input type="radio" bind:group={paymentMethod} value="CREDIT_CARD" />
                <div class="payment-info">
                  <strong>Cartão de Crédito / Débito</strong>
                  <span>Maquininha no momento do envio ou retirada</span>
                </div>
              </label>
            </div>

            <div class="subtotal-box">
              <div class="subtotal-row">
                <span>Total dos Produtos:</span>
                <strong>{formatPrice(subtotalCents)}</strong>
              </div>
              <div class="subtotal-row">
                <span>Frete:</span>
                <span class="free-shipping">A combinar / Retirada</span>
              </div>
              <div class="total-row">
                <span>Total a Pagar:</span>
                <span class="final-price">{formatPrice(subtotalCents)}</span>
              </div>
            </div>

            <button
              class="btn-submit-order"
              disabled={isSubmitting || $cart.length === 0}
              on:click={handlePlaceOrder}
            >
              {#if isSubmitting}
                Processando Pedido...
              {:else}
                Confirmar e Enviar Pedido
              {/if}
            </button>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  .container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 2rem 1rem 4rem 1rem;
  }
  h1 {
    font-size: 2rem;
    font-weight: 800;
    margin: 0 0 1.5rem 0;
  }
  .checkout-grid {
    display: grid;
    grid-template-columns: 1.5fr 1fr;
    gap: 2rem;
  }
  .card {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 1.5rem;
  }
  .card h3 {
    margin: 0 0 1.25rem 0;
    font-size: 1.2rem;
    border-bottom: 1px solid #f1f5f9;
    padding-bottom: 0.75rem;
  }
  .items-list {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }
  .checkout-item {
    display: flex;
    align-items: center;
    gap: 1rem;
    border-bottom: 1px solid #f8fafc;
    padding-bottom: 1rem;
  }
  .item-img {
    width: 60px;
    height: 60px;
    object-fit: contain;
    background: #f8fafc;
    border-radius: 6px;
  }
  .item-details {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  .item-name {
    font-weight: 600;
    font-size: 0.95rem;
    color: #0f172a;
  }
  .item-price {
    font-size: 0.85rem;
    color: #64748b;
  }
  .item-qty-actions {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .btn-qty {
    border: 1px solid #cbd5e1;
    background: white;
    border-radius: 4px;
    width: 28px;
    height: 28px;
    cursor: pointer;
  }
  .qty-val {
    font-weight: 700;
    font-size: 0.9rem;
    width: 20px;
    text-align: center;
  }
  .btn-trash {
    background: none;
    border: none;
    color: #94a3b8;
    cursor: pointer;
    margin-left: 0.5rem;
  }
  .btn-trash:hover {
    color: #ef4444;
  }
  .item-total {
    font-weight: 700;
    font-size: 1rem;
    color: #0284c7;
    min-width: 80px;
    text-align: right;
  }
  .payment-hint {
    font-size: 0.85rem;
    color: #64748b;
    margin-bottom: 1rem;
  }
  .payment-options {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
  }
  .payment-option {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.85rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    cursor: pointer;
    transition: border-color 0.15s ease;
  }
  .payment-option.active {
    border-color: #0284c7;
    background: #f0f9ff;
  }
  .payment-info {
    display: flex;
    flex-direction: column;
  }
  .payment-info strong {
    font-size: 0.95rem;
  }
  .payment-info span {
    font-size: 0.75rem;
    color: #64748b;
  }
  .subtotal-box {
    border-top: 2px solid #f1f5f9;
    padding-top: 1rem;
    margin-bottom: 1.5rem;
  }
  .subtotal-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 0.5rem;
    font-size: 0.95rem;
  }
  .free-shipping {
    color: #16a34a;
    font-weight: 600;
  }
  .total-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 1rem;
    border-top: 1px solid #e2e8f0;
    padding-top: 0.75rem;
  }
  .final-price {
    font-size: 1.6rem;
    font-weight: 800;
    color: #0284c7;
  }
  .btn-submit-order {
    width: 100%;
    background: #16a34a;
    color: white;
    border: none;
    border-radius: 8px;
    padding: 0.9rem;
    font-size: 1.05rem;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.15s ease;
  }
  .btn-submit-order:hover:not(:disabled) {
    background: #15803d;
  }
  .btn-submit-order:disabled {
    background: #94a3b8;
    cursor: not-allowed;
  }
  .auth-warning-banner {
    background: #fffbeb;
    border: 1px solid #fde68a;
    border-radius: 8px;
    padding: 1rem 1.5rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
  }
  .auth-warning-banner p {
    margin: 0.25rem 0 0 0;
    font-size: 0.9rem;
    color: #92400e;
  }
  .auth-btns {
    display: flex;
    gap: 0.75rem;
  }
  .btn-auth-login {
    background: #0284c7;
    color: white;
    padding: 0.5rem 1rem;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 600;
  }
  .btn-auth-reg {
    background: white;
    border: 1px solid #cbd5e1;
    color: #334155;
    padding: 0.5rem 1rem;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 600;
  }
  .alert-error {
    background: #fee2e2;
    color: #991b1b;
    border: 1px solid #fca5a5;
    padding: 0.85rem;
    border-radius: 6px;
    margin-bottom: 1.5rem;
  }
  .order-success-card {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 3rem;
    text-align: center;
    max-width: 650px;
    margin: 2rem auto;
  }
  .icon-success {
    width: 80px;
    height: 80px;
    border-radius: 50%;
    background: #dcfce7;
    color: #16a34a;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 1.5rem auto;
  }
  .status-notice {
    font-size: 1.1rem;
    color: #d97706;
    margin: 1rem 0;
  }
  .desc-notice {
    line-height: 1.6;
    color: #64748b;
    margin-bottom: 2rem;
  }
  .success-actions {
    display: flex;
    justify-content: center;
    gap: 1rem;
  }
  .btn-orders {
    background: #0284c7;
    color: white;
    padding: 0.75rem 1.5rem;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 700;
  }
  .btn-continue {
    background: #f1f5f9;
    color: #334155;
    padding: 0.75rem 1.5rem;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 600;
  }
  .empty-cart-card {
    text-align: center;
    background: white;
    padding: 4rem 2rem;
    border-radius: 12px;
    border: 1px dashed #cbd5e1;
    color: #64748b;
  }
  .btn-shop {
    display: inline-block;
    margin-top: 1rem;
    background: #0284c7;
    color: white;
    padding: 0.75rem 1.5rem;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 700;
  }
  @media (max-width: 768px) {
    .checkout-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
