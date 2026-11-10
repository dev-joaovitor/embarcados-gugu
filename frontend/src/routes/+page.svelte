<script lang="ts">
  import ProductCard from "$lib/components/ProductCard.svelte";
  import Icons from "$lib/components/Icons.svelte";
  import type { Category, Product } from "$lib/api";

  export let data;

  const categories: Category[] = data?.categories || [];
  const featuredProducts: Product[] = data?.featuredProducts || [];

  const categoryIcons: Record<string, string> = {
    microcontroladores: "cpu",
    sensores: "sensor",
    "displays-atuadores": "display",
    "prototipagem-conexoes": "wire",
    "fontes-reguladores": "power",
  };
</script>

<svelte:head>
  <title>Embarcados Gugu - Início</title>
</svelte:head>

<section class="hero-banner">
  <div class="container hero-content">
    <div class="hero-text">
      <span class="hero-badge">Pronta Entrega em Santa Catarina</span>
      <h1>Hardware & Sistemas Embarcados de Ponta</h1>
      <p>Microcontroladores, módulos, sensores e suprimentos para seus projetos eletrônicos e de IoT com envio rápido.</p>
      <div class="hero-actions">
        <a href="/produtos" class="btn-primary">Ver Catálogo Completo</a>
      </div>
    </div>
    <div class="hero-card">
      <img src="/images/esp32.svg" alt="ESP32" class="hero-img" />
      <div class="hero-card-tag">Destaque da Semana: Módulo ESP32</div>
    </div>
  </div>
</section>

<section class="section categories-section">
  <div class="container">
    <div class="section-header">
      <h2>Navegue por Categorias</h2>
      <p>Encontre exatamente os componentes necessários para a sua bancada</p>
    </div>

    <div class="categories-grid">
      {#each categories as cat}
        <a href="/produtos?category={cat.slug}" class="category-card">
          <div class="icon-circle">
            <Icons name={categoryIcons[cat.slug] || "box"} size={32} />
          </div>
          <span class="cat-title">{cat.name}</span>
        </a>
      {/each}
    </div>
  </div>
</section>

<section class="section products-section">
  <div class="container">
    <div class="section-header-row">
      <div>
        <h2>Produtos em Destaque</h2>
        <p>Os componentes mais buscados por estudantes, makers e engenheiros</p>
      </div>
      <a href="/produtos" class="view-all-link">Ver todos &rarr;</a>
    </div>

    <div class="products-grid">
      {#each featuredProducts as product}
        <ProductCard {product} />
      {/each}
    </div>
  </div>
</section>

<style>
  .container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 1rem;
  }
  .hero-banner {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
    color: white;
    padding: 3.5rem 0;
    border-bottom: 4px solid #0284c7;
  }
  .hero-content {
    display: grid;
    grid-template-columns: 1.3fr 0.9fr;
    align-items: center;
    gap: 3rem;
  }
  .hero-badge {
    background: rgba(2, 132, 199, 0.2);
    color: #38bdf8;
    border: 1px solid #0284c7;
    padding: 0.35rem 0.85rem;
    border-radius: 9999px;
    font-size: 0.85rem;
    font-weight: 700;
    display: inline-block;
    margin-bottom: 1rem;
  }
  .hero-text h1 {
    font-size: 2.5rem;
    font-weight: 800;
    line-height: 1.2;
    margin: 0 0 1rem 0;
  }
  .hero-text p {
    font-size: 1.1rem;
    color: #94a3b8;
    line-height: 1.6;
    margin: 0 0 1.5rem 0;
  }
  .btn-primary {
    display: inline-block;
    background: #0284c7;
    color: white;
    padding: 0.75rem 1.5rem;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 700;
    transition: background 0.15s ease;
  }
  .btn-primary:hover {
    background: #0369a1;
  }
  .hero-card {
    background: #1e293b;
    border: 1px solid #334155;
    border-radius: 12px;
    padding: 2rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
  }
  .hero-img {
    width: 140px;
    height: 140px;
    margin-bottom: 1rem;
  }
  .hero-card-tag {
    background: #0f172a;
    color: #f59e0b;
    font-weight: 700;
    font-size: 0.85rem;
    padding: 0.4rem 0.8rem;
    border-radius: 6px;
  }
  .section {
    padding: 3rem 0;
  }
  .section-header {
    text-align: center;
    margin-bottom: 2.5rem;
  }
  .section-header h2 {
    font-size: 1.8rem;
    font-weight: 800;
    margin: 0 0 0.5rem 0;
    color: #0f172a;
  }
  .section-header p {
    color: #64748b;
    margin: 0;
  }
  .section-header-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: 2rem;
  }
  .section-header-row h2 {
    font-size: 1.8rem;
    font-weight: 800;
    margin: 0 0 0.25rem 0;
    color: #0f172a;
  }
  .section-header-row p {
    color: #64748b;
    margin: 0;
  }
  .view-all-link {
    color: #0284c7;
    font-weight: 700;
    text-decoration: none;
  }
  .view-all-link:hover {
    text-decoration: underline;
  }
  .categories-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 1.25rem;
  }
  .category-card {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 1.5rem 1rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    text-decoration: none;
    color: #0f172a;
    transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
  }
  .category-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    border-color: #0284c7;
  }
  .icon-circle {
    width: 68px;
    height: 68px;
    border-radius: 50%;
    background: #e0f2fe;
    color: #0284c7;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 1rem;
  }
  .cat-title {
    font-weight: 700;
    font-size: 0.95rem;
  }
  .products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 1.5rem;
  }
  @media (max-width: 768px) {
    .hero-content {
      grid-template-columns: 1fr;
    }
    .hero-card {
      display: none;
    }
  }
</style>
