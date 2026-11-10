<script lang="ts">
  import { formatPrice, type Product } from "$lib/api";
  import { cart } from "$lib/stores/cart";
  import Icons from "$lib/components/Icons.svelte";

  export let data;

  $: product = data?.product;
  let quantity = 1;
  let added = false;

  function handleAddToCart() {
    if (product.stock <= 0) return;
    cart.addItem(product, quantity);
    added = true;
    setTimeout(() => {
      added = false;
    }, 1800);
  }
</script>

<svelte:head>
  <title>{product ? `${product.name} - Embarcados Gugu` : 'Produto'}</title>
</svelte:head>

<div class="product-detail-page">
  <div class="container">
    {#if product}
      <div class="breadcrumb">
        <a href="/">Início</a>
        <span>/</span>
        <a href="/produtos">Produtos</a>
        {#if product.categoryName}
          <span>/</span>
          <a href="/produtos?category={product.categorySlug}">{product.categoryName}</a>
        {/if}
        <span>/</span>
        <span class="active">{product.name}</span>
      </div>

      <div class="detail-card">
        <div class="gallery">
          <img src={product.imageUrl} alt={product.name} class="main-image" />
        </div>

        <div class="info">
          {#if product.categoryName}
            <span class="category-badge">{product.categoryName}</span>
          {/if}

          <h1 class="title">{product.name}</h1>

          <div class="price-box">
            <div class="price-main">{formatPrice(product.priceCents)}</div>
            <div class="price-sub">Pagamento à vista via PIX, Dinheiro ou Cartão</div>
          </div>

          <div class="stock-info">
            {#if product.stock > 0}
              <span class="in-stock">
                <Icons name="check" size={16} /> Em estoque ({product.stock} disponíveis)
              </span>
            {:else}
              <span class="out-of-stock">
                <Icons name="x" size={16} /> Produto esgotado no momento
              </span>
            {/if}
          </div>

          <div class="purchase-actions">
            <div class="qty-control">
              <button
                type="button"
                disabled={quantity <= 1 || product.stock <= 0}
                on:click={() => quantity = Math.max(1, quantity - 1)}
              >-</button>
              <span class="qty">{quantity}</span>
              <button
                type="button"
                disabled={quantity >= product.stock || product.stock <= 0}
                on:click={() => quantity = Math.min(product.stock, quantity + 1)}
              >+</button>
            </div>

            <button
              class="btn-cart {added ? 'btn-success' : ''}"
              disabled={product.stock <= 0}
              on:click={handleAddToCart}
            >
              {#if added}
                <Icons name="check" size={18} />
                <span>Adicionado ao Carrinho!</span>
              {:else}
                <Icons name="cart" size={18} />
                <span>Adicionar ao Carrinho</span>
              {/if}
            </button>
          </div>

          <div class="description-section">
            <h3>Descrição do Produto</h3>
            <p>{product.description}</p>
          </div>
        </div>
      </div>
    {:else}
      <div class="not-found">
        <h2>Produto não encontrado</h2>
        <a href="/produtos" class="btn-back">Voltar aos produtos</a>
      </div>
    {/if}
  </div>
</div>

<style>
  .container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 1rem;
  }
  .product-detail-page {
    padding: 2rem 0 4rem 0;
  }
  .breadcrumb {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.85rem;
    color: #64748b;
    margin-bottom: 2rem;
  }
  .breadcrumb a {
    text-decoration: none;
    color: #0284c7;
  }
  .breadcrumb a:hover {
    text-decoration: underline;
  }
  .breadcrumb .active {
    color: #334155;
    font-weight: 500;
  }
  .detail-card {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    display: grid;
    grid-template-columns: 1fr 1.2fr;
    gap: 3rem;
    padding: 2.5rem;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
  }
  .gallery {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f8fafc;
    border-radius: 8px;
    padding: 2rem;
    border: 1px solid #f1f5f9;
  }
  .main-image {
    max-width: 100%;
    max-height: 380px;
    object-fit: contain;
  }
  .category-badge {
    display: inline-block;
    color: #0284c7;
    font-size: 0.85rem;
    font-weight: 700;
    text-transform: uppercase;
    margin-bottom: 0.5rem;
  }
  .title {
    font-size: 1.8rem;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.3;
    margin: 0 0 1.5rem 0;
  }
  .price-box {
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    border-radius: 8px;
    padding: 1.25rem;
    margin-bottom: 1.5rem;
  }
  .price-main {
    font-size: 2.2rem;
    font-weight: 800;
    color: #15803d;
  }
  .price-sub {
    font-size: 0.85rem;
    color: #166534;
    margin-top: 0.25rem;
  }
  .stock-info {
    margin-bottom: 1.5rem;
  }
  .in-stock {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: #16a34a;
    font-weight: 600;
    font-size: 0.95rem;
  }
  .out-of-stock {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: #dc2626;
    font-weight: 600;
    font-size: 0.95rem;
  }
  .purchase-actions {
    display: flex;
    gap: 1rem;
    margin-bottom: 2rem;
  }
  .qty-control {
    display: flex;
    align-items: center;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: #f8fafc;
  }
  .qty-control button {
    border: none;
    background: transparent;
    padding: 0.75rem 1rem;
    font-size: 1.1rem;
    font-weight: bold;
    cursor: pointer;
  }
  .qty-control button:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
  .qty {
    min-width: 2.5rem;
    text-align: center;
    font-weight: 700;
    font-size: 1.05rem;
  }
  .btn-cart {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
    background: #0284c7;
    color: white;
    border: none;
    border-radius: 8px;
    padding: 0.85rem 1.5rem;
    font-size: 1rem;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.15s ease;
  }
  .btn-cart:hover:not(:disabled) {
    background: #0369a1;
  }
  .btn-cart:disabled {
    background: #94a3b8;
    cursor: not-allowed;
  }
  .btn-success {
    background: #16a34a !important;
  }
  .description-section {
    border-top: 1px solid #e2e8f0;
    padding-top: 1.5rem;
  }
  .description-section h3 {
    margin: 0 0 0.75rem 0;
    font-size: 1.15rem;
    color: #0f172a;
  }
  .description-section p {
    line-height: 1.7;
    color: #475569;
    margin: 0;
  }
  @media (max-width: 768px) {
    .detail-card {
      grid-template-columns: 1fr;
      padding: 1.5rem;
      gap: 1.5rem;
    }
  }
</style>
