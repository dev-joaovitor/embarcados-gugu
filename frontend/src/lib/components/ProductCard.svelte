<script lang="ts">
  import { formatPrice, type Product } from "../api";
  import { cart } from "../stores/cart";
  import Icons from "./Icons.svelte";

  export let product: Product;

  let quantity = 1;
  let addedFeedback = false;

  function handleAddToCart(event: Event) {
    event.stopPropagation();
    event.preventDefault();
    if (product.stock <= 0) return;
    cart.addItem(product, quantity);
    addedFeedback = true;
    setTimeout(() => {
      addedFeedback = false;
    }, 1500);
  }

  function handleCardClick() {
    window.location.href = `/produtos/${product.slug}`;
  }
</script>

<div class="product-card" on:click={handleCardClick} role="button" tabindex="0" on:keydown={(e) => e.key === 'Enter' && handleCardClick()}>
  <div class="image-wrapper">
    <img src={product.imageUrl} alt={product.name} class="product-image" loading="lazy" />
    {#if product.stock <= 0}
      <span class="stock-badge out">Esgotado</span>
    {:else if product.stock < 10}
      <span class="stock-badge low">Restam {product.stock} un.</span>
    {/if}
  </div>

  <div class="card-content">
    {#if product.categoryName}
      <span class="category-tag">{product.categoryName}</span>
    {/if}

    <h3 class="product-name" title={product.name}>{product.name}</h3>
    
    <div class="price-section">
      <span class="price-value">{formatPrice(product.priceCents)}</span>
      <span class="installments">à vista no PIX</span>
    </div>

    <div class="cart-action-row" on:click|stopPropagation>
      <div class="qty-selector">
        <button
          type="button"
          class="qty-btn"
          disabled={quantity <= 1 || product.stock <= 0}
          on:click={() => quantity = Math.max(1, quantity - 1)}
        >-</button>
        <span class="qty-number">{quantity}</span>
        <button
          type="button"
          class="qty-btn"
          disabled={quantity >= product.stock || product.stock <= 0}
          on:click={() => quantity = Math.min(product.stock, quantity + 1)}
        >+</button>
      </div>

      <button
        type="button"
        class="add-btn {addedFeedback ? 'added' : ''}"
        disabled={product.stock <= 0}
        on:click={handleAddToCart}
      >
        {#if addedFeedback}
          <Icons name="check" size={16} />
          <span>Adicionado!</span>
        {:else}
          <Icons name="cart" size={16} />
          <span>Comprar</span>
        {/if}
      </button>
    </div>
  </div>
</div>

<style>
  .product-card {
    background: #ffffff;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    transition: transform 0.15s ease, box-shadow 0.15s ease;
    cursor: pointer;
    position: relative;
  }
  .product-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 10px 20px -5px rgba(0, 0, 0, 0.1);
    border-color: #cbd5e1;
  }
  .image-wrapper {
    position: relative;
    width: 100%;
    padding-top: 75%;
    background: #f8fafc;
    border-bottom: 1px solid #f1f5f9;
  }
  .product-image {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    padding: 1rem;
  }
  .stock-badge {
    position: absolute;
    top: 0.5rem;
    left: 0.5rem;
    font-size: 0.75rem;
    font-weight: bold;
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
  }
  .stock-badge.out {
    background: #fee2e2;
    color: #991b1b;
  }
  .stock-badge.low {
    background: #fef3c7;
    color: #92400e;
  }
  .card-content {
    padding: 1rem;
    display: flex;
    flex-direction: column;
    flex: 1;
  }
  .category-tag {
    font-size: 0.75rem;
    text-transform: uppercase;
    font-weight: 700;
    color: #0284c7;
    margin-bottom: 0.4rem;
  }
  .product-name {
    font-size: 0.95rem;
    font-weight: 600;
    color: #0f172a;
    margin: 0 0 0.75rem 0;
    line-height: 1.35;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    height: 2.7rem;
  }
  .price-section {
    margin-bottom: 1rem;
    margin-top: auto;
  }
  .price-value {
    display: block;
    font-size: 1.3rem;
    font-weight: 800;
    color: #0284c7;
  }
  .installments {
    font-size: 0.75rem;
    color: #64748b;
  }
  .cart-action-row {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
  .qty-selector {
    display: flex;
    align-items: center;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    overflow: hidden;
    background: #f8fafc;
  }
  .qty-btn {
    border: none;
    background: transparent;
    padding: 0.4rem 0.6rem;
    cursor: pointer;
    font-weight: bold;
    color: #334155;
  }
  .qty-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .qty-number {
    font-size: 0.85rem;
    font-weight: 600;
    min-width: 1.5rem;
    text-align: center;
  }
  .add-btn {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    background: #0284c7;
    color: white;
    border: none;
    border-radius: 6px;
    padding: 0.5rem;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease;
  }
  .add-btn:hover:not(:disabled) {
    background: #0369a1;
  }
  .add-btn:disabled {
    background: #94a3b8;
    cursor: not-allowed;
  }
  .add-btn.added {
    background: #16a34a;
  }
</style>
