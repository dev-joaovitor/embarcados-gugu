<script lang="ts">
  import { onMount } from "svelte";
  import { apiFetch, formatPrice, type Product, type Category } from "$lib/api";
  import Icons from "$lib/components/Icons.svelte";

  let products: Product[] = [];
  let categories: Category[] = [];
  let isLoading = true;
  let showModal = false;
  let editingId: string | null = null;

  let formName = "";
  let formSlug = "";
  let formDescription = "";
  let formPrice = "";
  let formStock = "";
  let formImageUrl = "";
  let formCategoryId = "";

  async function loadData() {
    try {
      const [prodRes, catRes] = await Promise.all([
        apiFetch<Product[]>("/api/admin/products"),
        apiFetch<Category[]>("/api/admin/categories"),
      ]);
      products = prodRes;
      categories = catRes;
    } catch (err: any) {
      alert(err.message || "Erro ao carregar dados de estoque.");
    } finally {
      isLoading = false;
    }
  }

  function openCreateModal() {
    editingId = null;
    formName = "";
    formSlug = "";
    formDescription = "";
    formPrice = "";
    formStock = "";
    formImageUrl = "/images/esp32.svg";
    formCategoryId = categories[0]?.id || "";
    showModal = true;
  }

  function openEditModal(prod: Product) {
    editingId = prod.id;
    formName = prod.name;
    formSlug = prod.slug;
    formDescription = prod.description;
    formPrice = (prod.priceCents / 100).toFixed(2);
    formStock = String(prod.stock);
    formImageUrl = prod.imageUrl;
    formCategoryId = prod.categoryId;
    showModal = true;
  }

  async function handleSaveProduct(event: Event) {
    event.preventDefault();
    const payload = {
      name: formName,
      slug: formSlug,
      description: formDescription,
      priceCents: Math.round(parseFloat(formPrice) * 100),
      stock: parseInt(formStock, 10),
      imageUrl: formImageUrl || "/images/placeholder.svg",
      categoryId: formCategoryId,
    };

    try {
      if (editingId) {
        await apiFetch(`/api/admin/products/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/api/admin/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      showModal = false;
      await loadData();
    } catch (err: any) {
      alert(err.message || "Erro ao salvar produto");
    }
  }

  async function handleDeleteProduct(id: string) {
    if (!confirm("Tem certeza que deseja excluir este produto do estoque e do Elasticsearch?")) return;
    try {
      await apiFetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });
      await loadData();
    } catch (err: any) {
      alert(err.message || "Erro ao excluir produto");
    }
  }

  function generateSlug() {
    formSlug = formName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
  }

  onMount(loadData);
</script>

<svelte:head>
  <title>Estoque & Produtos - Admin Embarcados Gugu</title>
</svelte:head>

<div class="admin-page">
  <div class="container">
    <div class="page-header">
      <div>
        <a href="/admin" class="back-link">&larr; Voltar ao Painel</a>
        <h1>Gestão de Estoque & Produtos</h1>
        <p>Cadastre componentes e sincronize automaticamente com o Elasticsearch</p>
      </div>
      <button class="btn-new" on:click={openCreateModal}>
        + Cadastrar Novo Componente
      </button>
    </div>

    {#if isLoading}
      <div class="loading">Carregando catálogo de componentes...</div>
    {:else}
      <div class="table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>Foto</th>
              <th>Nome / Slug</th>
              <th>Categoria</th>
              <th>Preço</th>
              <th>Estoque</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {#each products as product}
              <tr>
                <td>
                  <img src={product.imageUrl} alt={product.name} class="table-thumb" />
                </td>
                <td>
                  <strong>{product.name}</strong>
                  <span class="table-slug">slug: {product.slug}</span>
                </td>
                <td>
                  <span class="cat-pill">{product.categoryName || "-"}</span>
                </td>
                <td><strong>{formatPrice(product.priceCents)}</strong></td>
                <td>
                  <span class="stock-num {product.stock <= 5 ? 'low' : ''}">
                    {product.stock} un.
                  </span>
                </td>
                <td>
                  <div class="actions">
                    <button class="btn-edit" on:click={() => openEditModal(product)}>Editar</button>
                    <button class="btn-delete" on:click={() => handleDeleteProduct(product.id)}>Excluir</button>
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</div>

{#if showModal}
  <div class="modal-overlay">
    <div class="modal-card">
      <h3>{editingId ? 'Editar Componente' : 'Novo Componente'}</h3>
      <form on:submit={handleSaveProduct} class="modal-form">
        <div class="form-group">
          <label for="name">Nome do Produto</label>
          <input
            id="name"
            type="text"
            required
            bind:value={formName}
            on:input={() => !editingId && generateSlug()}
            placeholder="Ex: Sensor Barométrico BMP280"
          />
        </div>

        <div class="form-group">
          <label for="slug">Slug (URL amigável)</label>
          <input id="slug" type="text" required bind:value={formSlug} />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="category">Categoria</label>
            <select id="category" bind:value={formCategoryId} required>
              {#each categories as cat}
                <option value={cat.id}>{cat.name}</option>
              {/each}
            </select>
          </div>

          <div class="form-group">
            <label for="price">Preço (R$)</label>
            <input id="price" type="number" step="0.01" required bind:value={formPrice} placeholder="29.90" />
          </div>

          <div class="form-group">
            <label for="stock">Estoque</label>
            <input id="stock" type="number" required bind:value={formStock} placeholder="50" />
          </div>
        </div>

        <div class="form-group">
          <label for="image">Caminho da Imagem SVG</label>
          <input id="image" type="text" bind:value={formImageUrl} placeholder="/images/esp32.svg" />
        </div>

        <div class="form-group">
          <label for="desc">Descrição Completa</label>
          <textarea id="desc" rows="3" required bind:value={formDescription}></textarea>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn-cancel" on:click={() => (showModal = false)}>Cancelar</button>
          <button type="submit" class="btn-save">Salvar no Banco & Elastic</button>
        </div>
      </form>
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
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: 2rem;
  }
  .page-header h1 {
    font-size: 2rem;
    font-weight: 800;
    margin: 0 0 0.25rem 0;
  }
  .page-header p {
    color: #64748b;
    margin: 0;
  }
  .btn-new {
    background: #0284c7;
    color: white;
    border: none;
    padding: 0.75rem 1.25rem;
    border-radius: 6px;
    font-weight: 700;
    cursor: pointer;
  }
  .btn-new:hover {
    background: #0369a1;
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
  .table-thumb {
    width: 44px;
    height: 44px;
    object-fit: contain;
    background: #f8fafc;
    border-radius: 4px;
  }
  .table-slug {
    display: block;
    font-size: 0.8rem;
    color: #64748b;
  }
  .cat-pill {
    background: #e0f2fe;
    color: #0369a1;
    font-size: 0.75rem;
    font-weight: 700;
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
  }
  .stock-num {
    font-weight: 700;
  }
  .stock-num.low {
    color: #dc2626;
  }
  .actions {
    display: flex;
    gap: 0.5rem;
  }
  .btn-edit {
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    color: #334155;
    padding: 0.35rem 0.65rem;
    border-radius: 4px;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
  }
  .btn-delete {
    background: #fee2e2;
    border: 1px solid #fca5a5;
    color: #991b1b;
    padding: 0.35rem 0.65rem;
    border-radius: 4px;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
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
    border-radius: 12px;
    max-width: 600px;
    width: 100%;
    padding: 2rem;
    max-height: 90vh;
    overflow-y: auto;
  }
  .modal-card h3 {
    margin: 0 0 1.5rem 0;
    font-size: 1.4rem;
  }
  .modal-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .form-group {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    flex: 1;
  }
  .form-group label {
    font-size: 0.85rem;
    font-weight: 600;
    color: #334155;
  }
  .form-group input, .form-group select, .form-group textarea {
    padding: 0.6rem;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    font-family: inherit;
    font-size: 0.9rem;
  }
  .form-row {
    display: flex;
    gap: 1rem;
  }
  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
    margin-top: 1rem;
  }
  .btn-cancel {
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    color: #475569;
    padding: 0.6rem 1.25rem;
    border-radius: 6px;
    font-weight: 600;
    cursor: pointer;
  }
  .btn-save {
    background: #0284c7;
    color: white;
    border: none;
    padding: 0.6rem 1.25rem;
    border-radius: 6px;
    font-weight: 700;
    cursor: pointer;
  }
</style>
