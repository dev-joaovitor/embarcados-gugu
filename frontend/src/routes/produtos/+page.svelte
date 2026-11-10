<script lang="ts">
  import ProductCard from "$lib/components/ProductCard.svelte";
  import Icons from "$lib/components/Icons.svelte";
  import { goto } from "$app/navigation";
  import type { Product, Category } from "$lib/api";

  export let data;

  // Svelte's reactive declarations automatically sync the local variables 
  // whenever SvelteKit updates 'data' via URL parameter changes.
  $: products = data.products as Product[];
  $: categories = data.categories as Category[];
  $: query = data.query;
  $: selectedCategory = data.selectedCategory;
  $: minPrice = data.minPrice;
  $: maxPrice = data.maxPrice;
  $: currentPage = data.currentPage;
  $: totalPages = data.totalPages;
  $: total = data.total;

  let debounceTimer: ReturnType<typeof setTimeout>;

  function performSearch(page: number = 1) {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (selectedCategory) params.set("category", selectedCategory);
    if (minPrice && !isNaN(parseFloat(minPrice))) {
      params.set("minPrice", String(Math.round(parseFloat(minPrice) * 100)));
    }
    if (maxPrice && !isNaN(parseFloat(maxPrice))) {
      params.set("maxPrice", String(Math.round(parseFloat(maxPrice) * 100)));
    }
    if (page > 1) params.set("page", String(page));

    // 'goto' handles browser history natively and triggers the load() function on the server.
    // keepFocus prevents input layout jumps, noScroll lets us handle scrolling manually below.
    goto(`?${params.toString()}`, { keepFocus: true, noScroll: true });
  }

  function handleSearchInput() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      performSearch(1);
    }, 300);
  }

  function handleFilterSubmit(event: Event) {
    event.preventDefault();
    clearTimeout(debounceTimer);
    performSearch(1);
  }

  function clearFilters() {
    query = "";
    selectedCategory = "";
    minPrice = "";
    maxPrice = "";
    performSearch(1);
  }

  function goToPage(page: number) {
    if (page < 1 || page > totalPages) return;
    performSearch(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
</script>

<svelte:head>
  <title>Catálogo de Produtos - Embarcados Gugu</title>
</svelte:head>

<div class="products-page">
  <div class="search-banner">
    <div class="container">
      <form class="big-search-box" on:submit={handleFilterSubmit}>
        <Icons name="search" size={24} />
        <input
          type="text"
          bind:value={query}
          on:input={handleSearchInput}
          placeholder="Pesquisar componentes, sensores, controladores no Elasticsearch..."
          class="big-search-input"
        />
        <button type="submit" class="big-search-btn">Buscar</button>
      </form>
    </div>
  </div>

  <div class="container main-layout">
    <aside class="sidebar">
      <div class="filter-card">
        <div class="filter-header">
          <h3>Filtros</h3>
          {#if query || selectedCategory || minPrice || maxPrice}
            <button class="clear-btn" on:click={clearFilters}>Limpar</button>
          {/if}
        </div>

        <form on:submit={handleFilterSubmit}>
          <div class="filter-group">
            <label class="group-title" for="cat-select">Categoria</label>
            <select
              id="cat-select"
              bind:value={selectedCategory}
              on:change={() => performSearch(1)}
              class="filter-select"
            >
              <option value="">Todas as Categorias</option>
              {#each categories as cat}
                <option value={cat.slug}>{cat.name}</option>
              {/each}
            </select>
          </div>

          <div class="filter-group">
            <span class="group-title">Faixa de Preço (R$)</span>
            <div class="price-inputs">
              <input
                type="number"
                placeholder="Mín"
                bind:value={minPrice}
                on:input={handleSearchInput}
                min="0"
                step="any"
                class="price-field"
              />
              <span class="sep">-</span>
              <input
                type="number"
                placeholder="Máx"
                bind:value={maxPrice}
                on:input={handleSearchInput}
                min="0"
                step="any"
                class="price-field"
              />
            </div>
          </div>

          <button type="submit" class="apply-btn">Aplicar Filtros</button>
        </form>
      </div>
    </aside>

    <main class="catalog">
      <div class="catalog-header">
        <span class="results-count">
          Exibindo <strong>{products.length}</strong> de <strong>{total}</strong> produtos
          {#if query} para "<em>{query}</em>"{/if}
          {#if totalPages > 1} — página <strong>{currentPage}</strong> de <strong>{totalPages}</strong>{/if}
        </span>
      </div>

      {#if products.length === 0}
        <div class="empty-state">
          <Icons name="box" size={48} />
          <h3>Nenhum componente encontrado</h3>
          <p>Tente refinar sua busca no Elasticsearch ou remover os filtros aplicados.</p>
          <button class="btn-reset" on:click={clearFilters}>Ver todos os produtos</button>
        </div>
      {:else}
        <div class="products-grid">
          {#each products as product}
            <ProductCard {product} />
          {/each}
        </div>

        {#if totalPages > 1}
          <nav class="pagination">
            <button class="page-btn" disabled={currentPage <= 1} on:click={() => goToPage(currentPage - 1)}>
              ← Anterior
            </button>

            {#each Array.from({ length: totalPages }, (_, i) => i + 1) as p}
              {#if p === 1 || p === totalPages || (p >= currentPage - 2 && p <= currentPage + 2)}
                <button
                  class="page-btn"
                  class:active={p === currentPage}
                  on:click={() => goToPage(p)}
                >{p}</button>
              {:else if p === currentPage - 3 || p === currentPage + 3}
                <span class="page-ellipsis">…</span>
              {/if}
            {/each}

            <button class="page-btn" disabled={currentPage >= totalPages} on:click={() => goToPage(currentPage + 1)}>
              Próxima →
            </button>
          </nav>
        {/if}
      {/if}
    </main>
  </div>
</div>

<style>
  .container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 1rem;
  }
  .search-banner {
    background: #0f172a;
    padding: 2rem 0;
    border-bottom: 1px solid #1e293b;
  }
  .big-search-box {
    display: flex;
    align-items: center;
    background: #ffffff;
    border-radius: 9999px;
    padding: 0.35rem 0.5rem 0.35rem 1.25rem;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);
    max-width: 800px;
    margin: 0 auto;
    color: #64748b;
  }
  .big-search-input {
    flex: 1;
    border: none;
    outline: none;
    font-size: 1.05rem;
    padding: 0.5rem 0.75rem;
    color: #0f172a;
  }
  .big-search-btn {
    background: #0284c7;
    color: white;
    border: none;
    border-radius: 9999px;
    padding: 0.7rem 1.75rem;
    font-weight: 700;
    cursor: pointer;
    font-size: 0.95rem;
  }
  .big-search-btn:hover {
    background: #0369a1;
  }
  .main-layout {
    display: grid;
    grid-template-columns: 260px 1fr;
    gap: 2rem;
    padding-top: 2rem;
    padding-bottom: 4rem;
  }
  .filter-card {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 1.25rem;
  }
  .filter-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    padding-bottom: 0.75rem;
  }
  .filter-header h3 {
    margin: 0;
    font-size: 1.1rem;
  }
  .clear-btn {
    background: none;
    border: none;
    color: #ef4444;
    font-size: 0.8rem;
    cursor: pointer;
    font-weight: 600;
  }
  .filter-group {
    margin-bottom: 1.25rem;
  }
  .group-title {
    display: block;
    font-size: 0.85rem;
    font-weight: 700;
    color: #475569;
    margin-bottom: 0.5rem;
  }
  .filter-select {
    width: 100%;
    padding: 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: white;
    font-size: 0.9rem;
  }
  .price-inputs {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .price-field {
    width: 100%;
    padding: 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    font-size: 0.9rem;
  }
  .sep {
    color: #94a3b8;
  }
  .apply-btn {
    width: 100%;
    background: #1e293b;
    color: white;
    border: none;
    padding: 0.6rem;
    border-radius: 6px;
    font-weight: 600;
    cursor: pointer;
    margin-top: 0.5rem;
  }
  .apply-btn:hover {
    background: #0f172a;
  }
  .catalog-header {
    margin-bottom: 1.5rem;
    color: #475569;
    font-size: 0.95rem;
  }
  .products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
    gap: 1.5rem;
  }
  .empty-state {
    text-align: center;
    padding: 4rem 1rem;
    background: white;
    border-radius: 8px;
    border: 1px dashed #cbd5e1;
    color: #64748b;
  }
  .empty-state h3 {
    color: #0f172a;
    margin: 1rem 0 0.5rem 0;
  }
  .btn-reset {
    margin-top: 1rem;
    background: #0284c7;
    color: white;
    border: none;
    padding: 0.6rem 1.25rem;
    border-radius: 6px;
    font-weight: 600;
    cursor: pointer;
  }
  @media (max-width: 768px) {
    .main-layout {
      grid-template-columns: 1fr;
    }
  }
  .pagination {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    margin-top: 2.5rem;
    flex-wrap: wrap;
  }
  .page-btn {
    min-width: 2.4rem;
    padding: 0.45rem 0.75rem;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: white;
    color: #0f172a;
    font-size: 0.9rem;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
  }
  .page-btn:hover:not(:disabled) {
    background: #f1f5f9;
    border-color: #94a3b8;
  }
  .page-btn.active {
    background: #0284c7;
    border-color: #0284c7;
    color: white;
    font-weight: 700;
  }
  .page-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .page-ellipsis {
    color: #94a3b8;
    padding: 0 0.25rem;
  }
</style>
