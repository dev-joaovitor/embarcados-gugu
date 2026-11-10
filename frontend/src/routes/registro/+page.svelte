<script lang="ts">
  import { apiFetch } from "$lib/api";
  import Icons from "$lib/components/Icons.svelte";

  let name = "";
  let email = "";
  let phone = "";
  let password = "";
  let errorMessage = "";
  let successMessage = "";
  let isLoading = false;

  async function handleRegister(event: Event) {
    event.preventDefault();
    errorMessage = "";
    successMessage = "";
    isLoading = true;

    try {
      const res = await apiFetch<{ message: string }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, phone, password }),
      });

      successMessage = res.message;
    } catch (err: any) {
      errorMessage = err.message || "Erro ao realizar cadastro.";
    } finally {
      isLoading = false;
    }
  }
</script>

<svelte:head>
  <title>Criar Conta - Embarcados Gugu</title>
</svelte:head>

<div class="auth-page">
  <div class="auth-card">
    <div class="auth-header">
      <img src="/images/mini-logo.svg" alt="Embarcados Gugu" class="auth-logo" />
      <h2>Cadastre-se na Plataforma</h2>
      <p>Crie sua conta de desenvolvedor maker</p>
    </div>

    {#if successMessage}
      <div class="success-box">
        <div class="icon-wrap">
          <Icons name="check" size={32} />
        </div>
        <h3>Cadastro Submetido com Sucesso!</h3>
        <p>{successMessage}</p>
        <div class="notice">
          <strong>Atenção:</strong> Por políticas internas e controle de estoque de componentes, todo novo consumidor passa por aprovação manual de um administrador antes do primeiro login ser habilitado.
        </div>
        <a href="/login" class="btn-goto-login">Ir para a tela de Login</a>
      </div>
    {:else}
      {#if errorMessage}
        <div class="alert-error">{errorMessage}</div>
      {/if}

      <div class="info-alert">
        <strong>Aviso Importante:</strong> Após preencher seus dados, sua solicitação de cadastro será analisada e aprovada pela nossa equipe antes que seu login seja liberado.
      </div>

      <form on:submit={handleRegister} class="auth-form">
        <div class="form-group">
          <label for="name">Nome Completo</label>
          <input
            id="name"
            type="text"
            required
            placeholder="Ex: Gabriel Gustavo"
            bind:value={name}
          />
        </div>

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
          <label for="phone">Telefone / WhatsApp (DDD 49)</label>
          <input
            id="phone"
            type="tel"
            placeholder="(49) 99999-9999"
            bind:value={phone}
          />
        </div>

        <div class="form-group">
          <label for="password">Senha de Acesso</label>
          <input
            id="password"
            type="password"
            required
            minlength="6"
            placeholder="Mínimo 6 caracteres"
            bind:value={password}
          />
        </div>

        <button type="submit" class="btn-submit" disabled={isLoading}>
          {isLoading ? "Enviando cadastro..." : "Solicitar Cadastro"}
        </button>
      </form>

      <div class="auth-footer">
        <span>Já possui uma conta?</span>
        <a href="/login">Fazer login</a>
      </div>
    {/if}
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
    max-width: 480px;
    padding: 2.5rem;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
  }
  .auth-header {
    text-align: center;
    margin-bottom: 1.5rem;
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
  .info-alert {
    background: #f0f9ff;
    border: 1px solid #bae6fd;
    color: #0369a1;
    font-size: 0.85rem;
    padding: 0.75rem 1rem;
    border-radius: 6px;
    margin-bottom: 1.25rem;
    line-height: 1.4;
  }
  .alert-error {
    background: #fee2e2;
    border: 1px solid #fca5a5;
    color: #991b1b;
    padding: 0.75rem 1rem;
    border-radius: 6px;
    font-size: 0.9rem;
    margin-bottom: 1.25rem;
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
    padding: 0.8rem;
    font-size: 1rem;
    font-weight: 700;
    cursor: pointer;
    margin-top: 0.5rem;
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
  .success-box {
    text-align: center;
    padding: 1rem 0;
  }
  .icon-wrap {
    width: 60px;
    height: 60px;
    background: #dcfce7;
    color: #16a34a;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 1.25rem auto;
  }
  .success-box h3 {
    margin: 0 0 0.75rem 0;
    color: #0f172a;
    font-size: 1.25rem;
  }
  .success-box p {
    color: #475569;
    font-size: 0.95rem;
    line-height: 1.5;
  }
  .notice {
    background: #fffbeb;
    border: 1px solid #fef3c7;
    color: #92400e;
    font-size: 0.85rem;
    padding: 0.85rem;
    border-radius: 6px;
    margin: 1.5rem 0;
    text-align: left;
    line-height: 1.5;
  }
  .btn-goto-login {
    display: inline-block;
    background: #0284c7;
    color: white;
    padding: 0.75rem 1.5rem;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 700;
  }
</style>
