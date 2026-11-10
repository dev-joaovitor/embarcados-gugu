<script lang="ts">
  import { onMount } from "svelte";
  import { apiFetch, type User } from "$lib/api";
  import Icons from "$lib/components/Icons.svelte";

  let users: User[] = [];
  let isLoading = true;
  let errorMessage = "";

  async function loadUsers() {
    try {
      users = await apiFetch<User[]>("/api/admin/users");
    } catch (err: any) {
      errorMessage = err.message || "Erro ao carregar usuários.";
    } finally {
      isLoading = false;
    }
  }

  async function updateStatus(userId: string, status: "APPROVED" | "REJECTED") {
    try {
      await apiFetch(`/api/admin/users/${userId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadUsers();
    } catch (err: any) {
      alert(err.message || "Erro ao atualizar usuário");
    }
  }

  onMount(loadUsers);
</script>

<svelte:head>
  <title>Aprovação de Usuários - Admin Embarcados Gugu</title>
</svelte:head>

<div class="admin-page">
  <div class="container">
    <div class="page-header">
      <div>
        <a href="/admin" class="back-link">&larr; Voltar ao Painel</a>
        <h1>Aprovação de Usuários</h1>
        <p>Aprove ou recuse os cadastros de clientes para liberar acesso à loja</p>
      </div>
    </div>

    {#if errorMessage}
      <div class="alert-error">{errorMessage}</div>
    {/if}

    {#if isLoading}
      <div class="loading">Carregando usuários...</div>
    {:else}
      <div class="table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>E-mail</th>
              <th>Telefone</th>
              <th>Perfil</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {#each users as user}
              <tr>
                <td><strong>{user.name}</strong></td>
                <td>{user.email}</td>
                <td>{user.phone || "-"}</td>
                <td>
                  <span class="role-badge {user.role === 'ADMIN' ? 'admin' : 'cust'}">
                    {user.role}
                  </span>
                </td>
                <td>
                  <span class="status-badge status-{user.status?.toLowerCase()}">
                    {user.status === 'PENDING' ? 'Pendente' : user.status === 'APPROVED' ? 'Aprovado' : 'Recusado'}
                  </span>
                </td>
                <td>
                  {#if user.role !== 'ADMIN'}
                    <div class="actions-group">
                      {#if user.status !== 'APPROVED'}
                        <button
                          class="btn-action btn-approve"
                          on:click={() => updateStatus(user.id, 'APPROVED')}
                          title="Aprovar usuário"
                        >
                          <Icons name="check" size={14} /> Aprovar
                        </button>
                      {/if}
                      {#if user.status !== 'REJECTED'}
                        <button
                          class="btn-action btn-reject"
                          on:click={() => updateStatus(user.id, 'REJECTED')}
                          title="Recusar usuário"
                        >
                          <Icons name="x" size={14} /> Recusar
                        </button>
                      {/if}
                    </div>
                  {:else}
                    <span class="admin-tag">Administrador</span>
                  {/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</div>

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
  .table-card {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    overflow-x: auto;
  }
  .data-table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
    font-size: 0.9rem;
  }
  .data-table th {
    background: #f8fafc;
    color: #475569;
    padding: 1rem;
    font-weight: 700;
    border-bottom: 1px solid #e2e8f0;
  }
  .data-table td {
    padding: 1rem;
    border-bottom: 1px solid #f1f5f9;
  }
  .role-badge {
    font-size: 0.75rem;
    font-weight: 700;
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
  }
  .role-badge.admin {
    background: #fef3c7;
    color: #92400e;
  }
  .role-badge.cust {
    background: #e0f2fe;
    color: #0369a1;
  }
  .status-badge {
    font-size: 0.75rem;
    font-weight: 700;
    padding: 0.25rem 0.6rem;
    border-radius: 9999px;
  }
  .status-pending {
    background: #fef3c7;
    color: #b45309;
  }
  .status-approved {
    background: #dcfce7;
    color: #15803d;
  }
  .status-rejected {
    background: #fee2e2;
    color: #b91c1c;
  }
  .actions-group {
    display: flex;
    gap: 0.5rem;
  }
  .btn-action {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.35rem 0.65rem;
    font-size: 0.8rem;
    font-weight: 600;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  .btn-approve {
    background: #16a34a;
    color: white;
  }
  .btn-approve:hover {
    background: #15803d;
  }
  .btn-reject {
    background: #dc2626;
    color: white;
  }
  .btn-reject:hover {
    background: #b91c1c;
  }
  .admin-tag {
    color: #64748b;
    font-size: 0.85rem;
  }
  .alert-error {
    background: #fee2e2;
    color: #991b1b;
    padding: 1rem;
    border-radius: 6px;
    margin-bottom: 1.5rem;
  }
</style>
