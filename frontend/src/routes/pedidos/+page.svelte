<script lang="ts">
  import { onMount } from "svelte";
  import { apiFetch, formatPrice, type Order } from "$lib/api";
  import Icons from "$lib/components/Icons.svelte";

  let orders: Order[] = [];
  let isLoading = true;
  let errorMessage = "";
  let cancellingOrderId: string | null = null;
  let actionError = "";

  const statusLabels: Record<string, { label: string; class: string }> = {
    PENDING: { label: "Pendente de Análise", class: "badge-pending" },
    ACCEPTED: { label: "Aceito / Aprovado", class: "badge-accepted" },
    CANCELLED: { label: "Cancelado / Recusado", class: "badge-cancelled" },
  };

  const paymentLabels: Record<string, string> = {
    PIX: "PIX",
    CASH: "Dinheiro",
    CREDIT_CARD: "Cartão",
  };

  onMount(async () => {
    try {
      orders = await apiFetch<Order[]>("/api/orders");
    } catch (err: any) {
      errorMessage = err.message || "Faça login para visualizar seus pedidos.";
    } finally {
      isLoading = false;
    }
  });

  async function cancelOrder(orderId: string) {
    actionError = "";
    cancellingOrderId = orderId;
    try {
      const updated = await apiFetch<Order>(`/api/orders/${orderId}/cancel`, {
        method: "PATCH",
        body: JSON.stringify({}),
      });
      orders = orders.map((o) => (o.id === orderId ? updated : o));
    } catch (err: any) {
      actionError = err.message || "Não foi possível cancelar o pedido.";
    } finally {
      cancellingOrderId = null;
    }
  }
</script>

<svelte:head>
  <title>Meus Pedidos - Embarcados Gugu</title>
</svelte:head>

<div class="orders-page">
  <div class="container">
    <h1>Meus Pedidos</h1>

    {#if isLoading}
      <div class="loading">Carregando pedidos...</div>
    {:else if errorMessage}
      <div class="not-logged-card">
        <Icons name="user" size={48} />
        <h2>Acesso aos Pedidos</h2>
        <p>{errorMessage}</p>
        <a href="/login?redirect=/pedidos" class="btn-login">Entrar na Conta</a>
      </div>
    {:else if orders.length === 0}
      <div class="empty-orders-card">
        <Icons name="box" size={48} />
        <h2>Nenhum pedido realizado ainda</h2>
        <p>Você ainda não realizou compras na Embarcados Gugu.</p>
        <a href="/produtos" class="btn-shop">Ver Produtos</a>
      </div>
    {:else}
      {#if actionError}
        <div class="cancel-notice" style="margin-bottom: 1rem;">
          {actionError}
        </div>
      {/if}
      <div class="orders-list">
        {#each orders as order}
          <div class="order-card">
            <div class="order-header">
              <div>
                <span class="order-id">Pedido #{order.id.slice(0, 8).toUpperCase()}</span>
                <span class="order-date">
                  Realizado em {new Date(order.createdAt).toLocaleDateString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
              <div>
                <span class="status-badge {statusLabels[order.status]?.class}">
                  {statusLabels[order.status]?.label || order.status}
                </span>
              </div>
            </div>

            {#if order.status === "CANCELLED" && order.cancellationReason}
              <div class="cancel-notice">
                <strong>Motivo da recusa/cancelamento:</strong> {order.cancellationReason}
              </div>
            {/if}

            <div class="order-items">
              {#each order.items as item}
                <div class="item-row">
                  <div class="item-main">
                    <span class="item-name">{item.product?.name || "Componente"}</span>
                    <span class="item-qty">{item.quantity} unidade(s)</span>
                  </div>
                  <div class="item-price">
                    {formatPrice(item.priceCents * item.quantity)}
                  </div>
                </div>
              {/each}
            </div>

            <div class="order-footer">
              <div class="payment-method">
                Forma de Pagamento: <strong>{paymentLabels[order.paymentMethod] || order.paymentMethod}</strong>
              </div>
              <div class="footer-right">
                {#if order.status === "PENDING"}
                  <button
                    class="btn-cancel-order"
                    disabled={cancellingOrderId === order.id}
                    on:click={() => cancelOrder(order.id)}
                  >
                    {cancellingOrderId === order.id ? "Cancelando..." : "Cancelar Pedido"}
                  </button>
                {/if}
                <div class="total-box">
                  <span>Subtotal / Total:</span>
                  <strong class="total-amount">{formatPrice(order.totalCents)}</strong>
                </div>
              </div>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .container {
    max-width: 950px;
    margin: 0 auto;
    padding: 2.5rem 1rem 4rem 1rem;
  }
  h1 {
    font-size: 2rem;
    font-weight: 800;
    margin: 0 0 2rem 0;
  }
  .loading {
    text-align: center;
    padding: 4rem;
    color: #64748b;
  }
  .orders-list {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }
  .order-card {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 1.5rem;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);
  }
  .order-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 1px solid #f1f5f9;
    padding-bottom: 1rem;
  }
  .order-id {
    display: block;
    font-weight: 800;
    font-size: 1.1rem;
    color: #0f172a;
  }
  .order-date {
    font-size: 0.85rem;
    color: #64748b;
  }
  .status-badge {
    padding: 0.35rem 0.85rem;
    border-radius: 9999px;
    font-size: 0.85rem;
    font-weight: 700;
  }
  .badge-pending {
    background: #fef3c7;
    color: #92400e;
  }
  .badge-accepted {
    background: #dcfce7;
    color: #166534;
  }
  .badge-cancelled {
    background: #fee2e2;
    color: #991b1b;
  }
  .cancel-notice {
    background: #fef2f2;
    border-left: 4px solid #ef4444;
    padding: 0.75rem 1rem;
    font-size: 0.9rem;
    color: #991b1b;
    margin-top: 1rem;
  }
  .order-items {
    padding: 1rem 0;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .item-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.95rem;
  }
  .item-name {
    font-weight: 500;
    display: block;
  }
  .item-qty {
    font-size: 0.85rem;
    color: #64748b;
  }
  .item-price {
    font-weight: 600;
    color: #334155;
  }
  .order-footer {
    border-top: 1px solid #f1f5f9;
    padding-top: 1rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.95rem;
  }
  .payment-method {
    color: #64748b;
  }
  .total-box {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .total-amount {
    font-size: 1.3rem;
    color: #0284c7;
  }
  .footer-right {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .btn-cancel-order {
    background: white;
    color: #dc2626;
    border: 1px solid #fca5a5;
    padding: 0.45rem 0.9rem;
    border-radius: 6px;
    font-weight: 600;
    font-size: 0.85rem;
    cursor: pointer;
    transition: background 0.15s;
  }
  .btn-cancel-order:hover:not(:disabled) {
    background: #fef2f2;
  }
  .btn-cancel-order:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .not-logged-card, .empty-orders-card {
    text-align: center;
    background: white;
    border: 1px dashed #cbd5e1;
    border-radius: 12px;
    padding: 4rem 2rem;
    color: #64748b;
  }
  .not-logged-card h2, .empty-orders-card h2 {
    color: #0f172a;
    margin: 1rem 0 0.5rem 0;
  }
  .btn-login, .btn-shop {
    display: inline-block;
    margin-top: 1.25rem;
    background: #0284c7;
    color: white;
    padding: 0.75rem 1.5rem;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 700;
  }
</style>
