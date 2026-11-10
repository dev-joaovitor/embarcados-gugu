<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import Header from "$lib/components/Header.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import { userStore } from "$lib/stores/cart";
  import { apiFetch, type Category, type User } from "$lib/api";

  export let data;

  let categories: Category[] = data?.categories || [];

  onMount(async () => {
    try {
      const response = await apiFetch<{ user: User | null }>("/api/auth/me");
      userStore.set(response.user);
    } catch {
      userStore.set(null);
    }

    if (categories.length === 0) {
      try {
        categories = await apiFetch<Category[]>("/api/products/categories");
      } catch (e) {
        console.warn("Failed to load categories client side", e);
      }
    }
  });
</script>

<svelte:head>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
</svelte:head>

<div class="app-layout">
  <Header {categories} hideSearch={$page.url.pathname === '/produtos'} />

  <main class="main-content">
    <slot />
  </main>

  <Footer />
</div>

<style>
  :global(*, *::before, *::after) {
    box-sizing: border-box;
  }
  :global(body) {
    margin: 0;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    background-color: #f8fafc;
    color: #0f172a;
    -webkit-font-smoothing: antialiased;
  }
  :global(a) {
    color: inherit;
  }
  .app-layout {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
  }
  .main-content {
    flex: 1;
  }
</style>
