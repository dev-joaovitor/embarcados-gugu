<script lang="ts">
  import { onMount } from "svelte";
  import { apiFetch, formatPrice, type Order } from "$lib/api";
  import Icons from "$lib/components/Icons.svelte";

  let orders: Order[] = [];
  let isLoading = true;
  let errorMessage = "";
  let rejectingOrderId: string | null = null;
  let rejectionReason = "";

  async function loadOrders() {
    try {
      orders = await apiFetch<Order[]>("/api/admin/orders");
    } catch (err: any) {
      errorMessage = err.message || "Erro ao carregar pedidos.";
    } finally {
      isLoading = false;
    }
  }

  async function acceptOrder(orderId: string) {
    if (!confirm("Deseja aprovar e dar baixa definitiva no pedido?")) return;
    try {
      await apiFetch(`/api/admin/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "ACCEPTED" }),
      });
      await loadOrders();
    } catch (err: any) {
      alert(err.message || "Erro ao aprovar pedido");
    }
  }

  function startReject(orderId: string) {
    rejectingOrderId = orderId;
    rejectionReason = "";
  }

  async function confirmReject() {
    if (!rejectionReason.trim()) {
      alert("O motivo de cancelamento é obrigatório.");
      return;
    }

    try {
      await apiFetch(`/api/admin/orders/${rejectingOrderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "CANCELLED",
          cancellationReason: rejectionReason.trim(),
        }),
      });
      rejectingOrderId = null;
      rejectionReason = "";
      await loadOrders();
    } catch (err: any) {
      alert(err.message || "Erro ao recusar pedido");
    }
  }

  onMount(loadOrders);
</script>

<svelte:head>
  <title>Gestão de Pedidos - Admin Embarcados Gugu</title>
</svelte:head>

<div class="admin-page">
  <div class="container">
    <div class="page-header">
      <div>
        <a href="/admin" class="back-link">&larr; Voltar ao Painel</a>
        <h1>Gestão de Pedidos</h1>
        <p>Aprove pedidos para despachar ou cancele liberando o estoque retido aos outros clientes</p>
      </div>
    </div>

    {#if errorMessage}
      <div class="alert-error">{errorMessage}</div>
    {/if}

    {#if isLoading}
      <div class="loading">Carregando pedidos...</div>
    {:else if orders.length === 0}
      <div class="empty-card">Nenhum pedido registrado no sistema.</div>
    {:else}
      <div class="orders-list">
        {#each orders as order}
          <div class="order-card {order.status.toLowerCase()}">
            <div class="card-top">
              <div>
                <span class="order-code">Pedido #{order.id.slice(0, 8).toUpperCase()}</span>
                <span class="order-client">Cliente: <strong>{order.user?.name}</strong> ({order.user?.email}) - {order.user?.phone || 'Sem fone'}</span>
                <span class="order-time">{new Date(order.createdAt).toLocaleString("pt-BR")}</span>
              </div>
              <div class="order-status-wrap">
                <span class="badge badge-{order.status.toLowerCase()}">
                  {order.status === 'PENDING' ? 'Pendente de Análise' : order.status === 'ACCEPTED' ? 'Aprovado' : 'Cancelado'}
                </span>
                <span class="payment-tag">Forma: {order.paymentMethod}</span>
              </div>
            </div>

            <div class="items-table-wrap">
              <table class="items-table">
                <thead>
                  <tr>
                    <th>Componente</th>
                    <th>Qtd</th>
                    <th>Valor Unit.</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {#each order.items as item}
                    <tr>
                      <td>{item.product?.name || "Produto"}</td>
                      <td>{item.quantity}</td>
                      <td>{formatPrice(item.priceCents)}</td>
                      <td>{formatPrice(item.priceCents * item.quantity)}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>

            {#if order.status === 'CANCELLED' && order.cancellationReason}
              <div class="cancel-reason">
                <strong>Motivo da Recusa:</strong> {order.cancellationReason}
              </div>
            {/if}

            <div class="card-bottom">
              <div class="total-display">
                Total do Pedido: <strong>{formatPrice(order.totalCents)}</strong>
              </div>

              {#if order.status === 'PENDING'}
                <div class="actions">
                  <button class="btn-accept" on:click={() => acceptOrder(order.id)}>
                    <Icons name="check" size={16} /> Aceitar Pedido
                  </button>
                  <button class="btn-decline" on:click={() => startReject(order.id)}>
                    <Icons name="x" size={16} /> Recusar Pedido
                  </button>
                </div>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

{#if rejectingOrderId}
  <div class="modal-overlay">
    <div class="modal-card">
      <h3>Recusar Pedido</h3>
      <p>O cancelamento do pedido irá <strong>devolver os itens reservados</strong> ao estoque da loja.</p>

      <div class="form-group">
        <label for="reason">Motivo do Cancelamento (obrigatório para notificar o cliente):</label>
        <textarea
          id="reason"
          rows="3"
          placeholder="Ex: Pagamento PIX não identificado dentro do prazo estipulado."
          bind:value={rejectionReason}
        ></textarea>
      </div>

      <div class="modal-actions">
        <button class="btn-cancel-modal" on:click={() => (rejectingOrderId = null)}>Voltar</button>
        <button class="btn-confirm-reject" on:click={confirmReject}>Confirmar Recusa</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 2.5rem 1rem 5rem 1rem;
  }
  .back-link {
    color: #0284c7;
    text-decoration: none;
    font-weight: 600;
    font-size: 0.9rem;
    display: inline-block;
    margin-bottom: 0.5rem;
  }
  .page-header h1 {
    font-size: 2rem;
    font-weight: 800;
    margin: 0 0 0.25rem 0;
  }
  .page-header p {
    color: #64748b;
    margin: 0 0 2rem 0;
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
  }
  .order-card.pending {
    border-left: 5px solid #f59e0b;
  }
  .order-card.accepted {
    border-left: 5px solid #10b981;
  }
  .order-card.cancelled {
    border-left: 5px solid #ef4444;
  }
  .card-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 1px solid #f1f5f9;
    padding-bottom: 1rem;
  }
  .order-code {
    font-size: 1.15rem;
    font-weight: 800;
    display: block;
    color: #0f172a;
  }
  .order-client {
    font-size: 0.9rem;
    color: #334155;
    display: block;
    margin: 0.25rem 0;
  }
  .order-time {
    font-size: 0.8rem;
    color: #64748b;
  }
  .order-status-wrap {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.35rem;
  }
  .badge {
    font-size: 0.8rem;
    font-weight: 700;
    padding: 0.25rem 0.65rem;
    border-radius: 9999px;
  }
  .badge-pending {
    background: #fef3c7;
    color: #b45309;
  }
  .badge-accepted {
    background: #dcfce7;
    color: #15803d;
  }
  .badge-cancelled {
    background: #fee2e2;
    color: #b91c1c;
  }
  .payment-tag {
    font-size: 0.75rem;
    color: #64748b;
  }
  .items-table-wrap {
    margin: 1rem 0;
    overflow-x: auto;
  }
  .items-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
  }
  .items-table th {
    text-align: left;
    color: #64748b;
    font-size: 0.8rem;
    border-bottom: 1px solid #e2e8f0;
    padding: 0.5rem 0;
  }
  .items-table td {
    padding: 0.5rem 0;
    border-bottom: 1px solid #f8fafc;
  }
  .cancel-reason {
    background: #fef2f2;
    border-radius: 6px;
    padding: 0.75rem;
    font-size: 0.85rem;
    color: #991b1b;
    margin-bottom: 1rem;
  }
  .card-bottom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #f1f5f9;
    padding-top: 1rem;
  }
  .total-display strong {
    font-size: 1.3rem;
    color: #0284c7;
    margin-left: 0.5rem;
  }
  .actions {
    display: flex;
    gap: 0.75rem;
  }
  .btn-accept {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    background: #16a34a;
    color: white;
    border: none;
    padding: 0.55rem 1rem;
    border-radius: 6px;
    font-weight: 700;
    font-size: 0.85rem;
    cursor: pointer;
  }
  .btn-accept:hover {
    background: #15803d;
  }
  .btn-decline {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    background: #dc2626;
    color: white;
    border: none;
    padding: 0.55rem 1rem;
    border-radius: 6px;
    font-weight: 700;
    font-size: 0.85rem;
    cursor: pointer;
  }
  .btn-decline:hover {
    background: #b91c1c;
  }
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
    padding: 1rem;
  }
  .modal-card {
    background: white;
    border-radius: 8px;
    max-width: 500px;
    width: 100%;
    padding: 2rem;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3);
  }
  .modal-card h3 {
    margin: 0 0 0.5rem 0;
    font-size: 1.3rem;
    color: #0f172a;
  }
  .modal-card p {
    font-size: 0.9rem;
    color: #64748b;
    margin: 0 0 1.25rem 0;
  }
  .form-group {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    margin-bottom: 1.5rem;
  }
  .form-group label {
    font-size: 0.85rem;
    font-weight: 600;
    color: #334155;
  }
  .form-group textarea {
    padding: 0.65rem;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    font-family: inherit;
    font-size: 0.9rem;
    resize: vertical;
  }
  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
  }
  .btn-cancel-modal {
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    color: #475569;
    padding: 0.6rem 1.2rem;
    border-radius: 6px;
    font-weight: 600;
    cursor: pointer;
  }
  .btn-confirm-reject {
    background: #dc2626;
    color: white;
    border: none;
    padding: 0.6rem 1.2rem;
    border-radius: 6px;
    font-weight: 700;
    cursor: pointer;
  }
</style>
