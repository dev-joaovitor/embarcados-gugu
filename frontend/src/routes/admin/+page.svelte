<script lang="ts">
  import { onMount } from "svelte";
  import { apiFetch } from "$lib/api";
  import { userStore } from "$lib/stores/cart";
  import Icons from "$lib/components/Icons.svelte";

  interface AdminStats {
    pendingUsers: number;
    pendingOrders: number;
    lowStockProducts: number;
    totalProducts: number;
    totalOrders: number;
  }

  let stats: AdminStats | null = null;

  onMount(async () => {
    if ($userStore && $userStore.role !== "ADMIN") {
      window.location.href = "/";
      return;
    }
    try {
      stats = await apiFetch<AdminStats>("/api/admin/stats");
    } catch {
      // Silently ignore if not authenticated yet
    }
  });
</script>

<svelte:head>
  <title>Painel do Administrador - Embarcados Gugu</title>
</svelte:head>

<div class="admin-dashboard">
  <div class="container">
    <div class="dash-header">
      <div>
        <span class="badge-role">Painel de Gerência</span>
        <h1>Administração da Loja</h1>
        <p>Controle de aprovação de clientes, moderação de pedidos e estoque de componentes</p>
      </div>
    </div>

    <div class="cards-grid">
      <a href="/admin/usuarios" class="admin-nav-card">
        <div class="card-icon icon-users">
          <Icons name="user" size={32} />
        </div>
        <div class="card-body">
          <h3>
            Aprovação de Usuários
            {#if stats && stats.pendingUsers > 0}
              <span class="stat-pill stat-warn">{stats.pendingUsers} pendente(s)</span>
            {/if}
          </h3>
          <p>Analise novas solicitações de cadastro. Clientes pendentes só compram após aprovação.</p>
          <span class="card-action">Gerenciar Usuários &rarr;</span>
        </div>
      </a>

      <a href="/admin/pedidos" class="admin-nav-card">
        <div class="card-icon icon-orders">
          <Icons name="box" size={32} />
        </div>
        <div class="card-body">
          <h3>
            Gestão de Pedidos
            {#if stats && stats.pendingOrders > 0}
              <span class="stat-pill stat-warn">{stats.pendingOrders} pendente(s)</span>
            {/if}
          </h3>
          <p>Aceite ou recuse pedidos pendentes. Recusas exigem motivo e liberam o estoque retido.</p>
          <span class="card-action">Gerenciar Pedidos &rarr;</span>
        </div>
      </a>

      <a href="/admin/estoque" class="admin-nav-card">
        <div class="card-icon icon-stock">
          <Icons name="cpu" size={32} />
        </div>
        <div class="card-body">
          <h3>
            Estoque & Produtos
            {#if stats && stats.lowStockProducts > 0}
              <span class="stat-pill stat-alert">{stats.lowStockProducts} estoque baixo</span>
            {/if}
          </h3>
          <p>Cadastre novos componentes, altere preços e mantenha o Elasticsearch atualizado.</p>
          <span class="card-action">Gerenciar Estoque &rarr;</span>
        </div>
      </a>
    </div>
  </div>
</div>

<style>
  .container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 3rem 1rem 5rem 1rem;
  }
  .badge-role {
    background: #fef3c7;
    color: #92400e;
    font-weight: 700;
    font-size: 0.8rem;
    padding: 0.25rem 0.6rem;
    border-radius: 4px;
    text-transform: uppercase;
  }
  .dash-header h1 {
    font-size: 2.2rem;
    font-weight: 800;
    margin: 0.5rem 0;
    color: #0f172a;
  }
  .dash-header p {
    color: #64748b;
    margin: 0 0 2.5rem 0;
    font-size: 1.05rem;
  }
  .cards-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
    gap: 1.75rem;
  }
  .admin-nav-card {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 2rem;
    display: flex;
    gap: 1.5rem;
    text-decoration: none;
    color: inherit;
    transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
  }
  .admin-nav-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
    border-color: #0284c7;
  }
  .card-icon {
    width: 64px;
    height: 64px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .icon-users {
    background: #e0f2fe;
    color: #0284c7;
  }
  .icon-orders {
    background: #fef3c7;
    color: #d97706;
  }
  .icon-stock {
    background: #dcfce7;
    color: #16a34a;
  }
  .card-body h3 {
    margin: 0 0 0.5rem 0;
    font-size: 1.25rem;
    color: #0f172a;
  }
  .card-body p {
    font-size: 0.9rem;
    color: #64748b;
    line-height: 1.5;
    margin: 0 0 1.25rem 0;
  }
  .card-action {
    font-weight: 700;
    color: #0284c7;
    font-size: 0.9rem;
  }
  .stat-pill {
    display: inline-block;
    font-size: 0.72rem;
    font-weight: 700;
    padding: 0.15rem 0.5rem;
    border-radius: 999px;
    margin-left: 0.4rem;
    vertical-align: middle;
  }
  .stat-warn {
    background: #fef3c7;
    color: #92400e;
  }
  .stat-alert {
    background: #fee2e2;
    color: #991b1b;
  }
</style>
