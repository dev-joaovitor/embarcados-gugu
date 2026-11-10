<script lang="ts">
  import { cart, userStore } from "../stores/cart";
  import { formatPrice } from "../api";
  import Icons from "./Icons.svelte";

  export let hideSearch = false;
  export let categories: { name: string; slug: string }[] = [];

  let searchInput = "";
  let isMenuOpen = false;
  let isCartOpen = false;
  let isUserDropdownOpen = false;

  $: totalItems = $cart.reduce((sum, item) => sum + item.quantity, 0);
  $: subtotalCents = $cart.reduce((sum, item) => sum + item.product.priceCents * item.quantity, 0);

  function handleSearch(event: Event) {
    event.preventDefault();
    if (searchInput.trim()) {
      window.location.href = `/produtos?q=${encodeURIComponent(searchInput.trim())}`;
    }
  }

  async function handleLogout() {
    try {
      await fetch("http://localhost:3001/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      userStore.set(null);
      window.location.href = "/";
    } catch {
      window.location.reload();
    }
  }
</script>

<header class="header">
  <div class="top-bar">
    <div class="container top-bar-content">
      <a href="/" class="logo-link">
        <img src="/images/mini-logo.svg" alt="Embarcados Gugu" class="mini-logo" />
      </a>

      {#if !hideSearch}
        <form class="search-form" on:submit={handleSearch}>
          <input
            type="text"
            bind:value={searchInput}
            placeholder="O que procura hoje? Ex: ESP32, DHT22, jumpers..."
            class="search-input"
          />
          <button type="submit" class="search-button" aria-label="Pesquisar">
            <Icons name="search" size={18} />
          </button>
        </form>
      {/if}

      <div class="actions">
        <div class="action-item">
          <button
            class="action-btn"
            on:click={() => (isUserDropdownOpen = !isUserDropdownOpen)}
            aria-label="Minha Conta"
          >
            <Icons name="user" size={22} />
            <span class="action-text">
              {#if $userStore}
                {$userStore.name.split(" ")[0]}
              {:else}
                Minha Conta
              {/if}
            </span>
          </button>

          {#if isUserDropdownOpen}
            <div class="dropdown-card">
              {#if $userStore}
                <div class="dropdown-header">
                  <strong>{$userStore.name}</strong>
                  <span>{$userStore.email}</span>
                </div>
                {#if $userStore.role === "ADMIN"}
                  <a href="/admin" class="dropdown-link admin-highlight">Painel do Administrador</a>
                {/if}
                <a href="/pedidos" class="dropdown-link">Meus Pedidos</a>
                <button class="dropdown-link logout-btn" on:click={handleLogout}>Sair</button>
              {:else}
                <a href="/login" class="dropdown-link primary-link">Entrar</a>
                <a href="/registro" class="dropdown-link">Criar conta</a>
              {/if}
            </div>
          {/if}
        </div>

        <div class="action-item">
          <button
            class="action-btn cart-btn"
            on:click={() => (isCartOpen = !isCartOpen)}
            aria-label="Carrinho"
          >
            <Icons name="cart" size={22} />
            {#if totalItems > 0}
              <span class="badge">{totalItems}</span>
            {/if}
            <span class="action-text">Carrinho</span>
          </button>

          {#if isCartOpen}
            <div class="dropdown-card cart-dropdown">
              <div class="cart-header">
                <h3>Meu Carrinho ({totalItems})</h3>
              </div>
              {#if $cart.length === 0}
                <p class="empty-msg">Seu carrinho está vazio.</p>
              {:else}
                <div class="cart-items-list">
                  {#each $cart as item}
                    <div class="cart-item-row">
                      <img src={item.product.imageUrl} alt={item.product.name} class="cart-thumb" />
                      <div class="cart-info">
                        <span class="cart-title">{item.product.name}</span>
                        <span class="cart-qty-price">{item.quantity}x {formatPrice(item.product.priceCents)}</span>
                      </div>
                      <button
                        class="remove-btn"
                        on:click={() => cart.removeItem(item.product.id)}
                        aria-label="Remover"
                      >
                        <Icons name="trash" size={16} />
                      </button>
                    </div>
                  {/each}
                </div>
                <div class="cart-footer">
                  <div class="cart-subtotal">
                    <span>Subtotal:</span>
                    <strong>{formatPrice(subtotalCents)}</strong>
                  </div>
                  <a href="/checkout" class="checkout-btn">Finalizar Compra</a>
                </div>
              {/if}
            </div>
          {/if}
        </div>
      </div>
    </div>
  </div>

  <nav class="nav-bar">
    <div class="container nav-content">
      <div class="nav-categories-container">
        <button
          class="nav-categories-btn"
          on:click={() => (isMenuOpen = !isMenuOpen)}
        >
          <Icons name="menu" size={18} />
          <span>Categorias</span>
          <Icons name="chevron-down" size={14} />
        </button>

        {#if isMenuOpen}
          <div class="categories-dropdown">
            <a href="/produtos" class="category-item" on:click={() => (isMenuOpen = false)}>Todos os Produtos</a>
            {#each categories as category}
              <a href="/produtos?category={category.slug}" class="category-item" on:click={() => (isMenuOpen = false)}>
                {category.name}
              </a>
            {/each}
          </div>
        {/if}
      </div>

      <div class="nav-links">
        <a href="/produtos" class="nav-link">Produtos</a>
        {#each categories.slice(0, 4) as cat}
          <a href="/produtos?category={cat.slug}" class="nav-link hide-mobile">{cat.name}</a>
        {/each}
      </div>
    </div>
  </nav>
</header>

<style>
  .header {
    background: #0f172a;
    color: #f8fafc;
    border-bottom: 2px solid #0284c7;
    position: sticky;
    top: 0;
    z-index: 50;
  }
  .container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 1rem;
  }
  .top-bar {
    padding: 0.75rem 0;
  }
  .top-bar-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.5rem;
  }
  .mini-logo {
    height: 40px;
    width: auto;
  }
  .search-form {
    flex: 1;
    max-width: 550px;
    display: flex;
    position: relative;
  }
  .search-input {
    width: 100%;
    padding: 0.6rem 2.8rem 0.6rem 1rem;
    border-radius: 9999px;
    border: 1px solid #334155;
    background: #1e293b;
    color: #f8fafc;
    font-size: 0.95rem;
  }
  .search-input:focus {
    outline: 2px solid #0284c7;
    background: #0f172a;
  }
  .search-button {
    position: absolute;
    right: 0.5rem;
    top: 50%;
    transform: translateY(-50%);
    background: transparent;
    border: none;
    color: #94a3b8;
    cursor: pointer;
    display: flex;
    align-items: center;
    padding: 0.4rem;
  }
  .search-button:hover {
    color: #0284c7;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 1rem;
  }
  .action-item {
    position: relative;
  }
  .action-btn {
    background: transparent;
    border: none;
    color: #f8fafc;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    cursor: pointer;
    padding: 0.5rem;
    font-size: 0.9rem;
    font-weight: 500;
  }
  .action-btn:hover {
    color: #38bdf8;
  }
  .badge {
    position: absolute;
    top: -4px;
    left: 18px;
    background: #ef4444;
    color: white;
    font-size: 0.75rem;
    font-weight: bold;
    border-radius: 9999px;
    padding: 0.1rem 0.4rem;
  }
  .dropdown-card {
    position: absolute;
    right: 0;
    top: 100%;
    margin-top: 0.5rem;
    background: #ffffff;
    color: #0f172a;
    border-radius: 8px;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
    min-width: 220px;
    padding: 0.5rem;
    display: flex;
    flex-direction: column;
    z-index: 60;
  }
  .dropdown-header {
    padding: 0.5rem;
    border-bottom: 1px solid #e2e8f0;
    font-size: 0.85rem;
    display: flex;
    flex-direction: column;
  }
  .dropdown-link {
    padding: 0.6rem 0.8rem;
    text-decoration: none;
    color: #334155;
    border-radius: 4px;
    font-size: 0.9rem;
    display: block;
    text-align: left;
    background: none;
    border: none;
    cursor: pointer;
    width: 100%;
  }
  .dropdown-link:hover {
    background: #f1f5f9;
    color: #0284c7;
  }
  .primary-link {
    background: #0284c7;
    color: white !important;
    text-align: center;
    font-weight: bold;
    margin-bottom: 0.25rem;
  }
  .primary-link:hover {
    background: #0369a1 !important;
  }
  .admin-highlight {
    background: #fef3c7;
    color: #92400e;
    font-weight: bold;
  }
  .cart-dropdown {
    min-width: 340px;
    padding: 1rem;
  }
  .cart-header h3 {
    margin: 0 0 0.75rem 0;
    font-size: 1rem;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 0.5rem;
  }
  .cart-items-list {
    max-height: 260px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .cart-item-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .cart-thumb {
    width: 44px;
    height: 44px;
    border-radius: 4px;
    background: #f1f5f9;
    object-fit: contain;
  }
  .cart-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    font-size: 0.85rem;
  }
  .cart-title {
    font-weight: 500;
    display: -webkit-box;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .cart-qty-price {
    color: #64748b;
  }
  .remove-btn {
    background: none;
    border: none;
    color: #94a3b8;
    cursor: pointer;
  }
  .remove-btn:hover {
    color: #ef4444;
  }
  .cart-footer {
    margin-top: 1rem;
    border-top: 1px solid #e2e8f0;
    padding-top: 0.75rem;
  }
  .cart-subtotal {
    display: flex;
    justify-content: space-between;
    margin-bottom: 0.75rem;
  }
  .checkout-btn {
    display: block;
    text-align: center;
    background: #16a34a;
    color: white;
    text-decoration: none;
    padding: 0.6rem;
    border-radius: 6px;
    font-weight: bold;
  }
  .checkout-btn:hover {
    background: #15803d;
  }
  .nav-bar {
    background: #1e293b;
    border-top: 1px solid #334155;
  }
  .nav-content {
    display: flex;
    align-items: center;
    gap: 1.5rem;
  }
  .nav-categories-container {
    position: relative;
  }
  .nav-categories-btn {
    background: #0284c7;
    color: white;
    border: none;
    padding: 0.6rem 1rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    cursor: pointer;
    font-weight: bold;
    font-size: 0.9rem;
  }
  .categories-dropdown {
    position: absolute;
    top: 100%;
    left: 0;
    background: white;
    min-width: 240px;
    box-shadow: 0 10px 20px rgba(0, 0, 0, 0.2);
    border-radius: 0 0 6px 6px;
    z-index: 55;
  }
  .category-item {
    display: block;
    padding: 0.6rem 1rem;
    color: #334155;
    text-decoration: none;
    font-size: 0.9rem;
    border-bottom: 1px solid #f1f5f9;
  }
  .category-item:hover {
    background: #f8fafc;
    color: #0284c7;
    padding-left: 1.2rem;
  }
  .nav-links {
    display: flex;
    gap: 1.5rem;
  }
  .nav-link {
    color: #cbd5e1;
    text-decoration: none;
    font-size: 0.9rem;
    font-weight: 500;
    padding: 0.6rem 0;
  }
  .nav-link:hover {
    color: #ffffff;
  }
  .empty-msg {
    text-align: center;
    color: #64748b;
    font-size: 0.9rem;
    margin: 1rem 0;
  }
  @media (max-width: 768px) {
    .hide-mobile, .action-text {
      display: none;
    }
  }
</style>
