<script lang="ts">
  import { apiFetch, type User } from "$lib/api";
  import { userStore } from "$lib/stores/cart";

  let email = "";
  let password = "";
  let errorMessage = "";
  let isLoading = false;

  async function handleLogin(event: Event) {
    event.preventDefault();
    errorMessage = "";
    isLoading = true;

    try {
      const res = await apiFetch<{ user: User }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      userStore.set(res.user);

      const urlParams = new URLSearchParams(window.location.search);
      const redirect = urlParams.get("redirect") || (res.user.role === "ADMIN" ? "/admin" : "/");
      window.location.href = redirect;
    } catch (err: any) {
      errorMessage = err.message || "Erro ao entrar.";
    } finally {
      isLoading = false;
    }
  }
</script>

<svelte:head>
  <title>Entrar - Embarcados Gugu</title>
</svelte:head>

<div class="auth-page">
  <div class="auth-card">
    <div class="auth-header">
      <img src="/images/mini-logo.svg" alt="Embarcados Gugu" class="auth-logo" />
      <h2>Acesse sua Conta</h2>
      <p>Informe suas credenciais para continuar suas compras</p>
    </div>

    {#if errorMessage}
      <div class="alert-error">{errorMessage}</div>
    {/if}

    <form on:submit={handleLogin} class="auth-form">
      <div class="form-group">
        <label for="email">E-mail</label>
        <input
          id="email"
          type="email"
          required
          placeholder="seuemail@exemplo.com"
          bind:value={email}
        />
      </div>

      <div class="form-group">
        <label for="password">Senha</label>
        <input
          id="password"
          type="password"
          required
          placeholder="••••••••"
          bind:value={password}
        />
      </div>

      <button type="submit" class="btn-submit" disabled={isLoading}>
        {isLoading ? "Entrando..." : "Entrar na Conta"}
      </button>
    </form>

    <div class="auth-footer">
      <span>Não possui uma conta?</span>
      <a href="/registro">Criar cadastro</a>
    </div>
  </div>
</div>

<style>
  .auth-page {
    min-height: calc(100vh - 350px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 3rem 1rem;
  }
  .auth-card {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    width: 100%;
    max-width: 420px;
    padding: 2.5rem;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
  }
  .auth-header {
    text-align: center;
    margin-bottom: 2rem;
  }
  .auth-logo {
    height: 48px;
    margin-bottom: 1rem;
  }
  .auth-header h2 {
    font-size: 1.5rem;
    font-weight: 800;
    margin: 0 0 0.5rem 0;
    color: #0f172a;
  }
  .auth-header p {
    font-size: 0.9rem;
    color: #64748b;
    margin: 0;
  }
  .alert-error {
    background: #fee2e2;
    border: 1px solid #fca5a5;
    color: #991b1b;
    padding: 0.75rem 1rem;
    border-radius: 6px;
    font-size: 0.9rem;
    margin-bottom: 1.5rem;
  }
  .auth-form {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }
  .form-group {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .form-group label {
    font-size: 0.85rem;
    font-weight: 600;
    color: #334155;
  }
  .form-group input {
    padding: 0.65rem 0.85rem;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    font-size: 0.95rem;
  }
  .form-group input:focus {
    outline: 2px solid #0284c7;
    border-color: transparent;
  }
  .btn-submit {
    background: #0284c7;
    color: white;
    border: none;
    border-radius: 6px;
    padding: 0.75rem;
    font-size: 1rem;
    font-weight: 700;
    cursor: pointer;
    margin-top: 0.5rem;
    transition: background 0.15s ease;
  }
  .btn-submit:hover:not(:disabled) {
    background: #0369a1;
  }
  .btn-submit:disabled {
    background: #94a3b8;
    cursor: not-allowed;
  }
  .auth-footer {
    text-align: center;
    margin-top: 1.75rem;
    border-top: 1px solid #f1f5f9;
    padding-top: 1.25rem;
    font-size: 0.9rem;
    color: #64748b;
    display: flex;
    justify-content: center;
    gap: 0.5rem;
  }
  .auth-footer a {
    color: #0284c7;
    font-weight: 700;
    text-decoration: none;
  }
  .auth-footer a:hover {
    text-decoration: underline;
  }
</style>
