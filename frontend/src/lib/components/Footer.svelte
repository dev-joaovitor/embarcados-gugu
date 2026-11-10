<footer class="footer">
  <div class="container footer-content">
    <div class="footer-col brand-col">
      <img src="/images/logo.svg" alt="Embarcados Gugu" class="footer-logo" />
      <p class="slogan">Sua referência em componentes eletrônicos, kits de desenvolvimento e IoT na Serra Catarinense.</p>
    </div>

    <div class="footer-col">
      <h4>Navegação</h4>
      <ul>
        <li><a href="/">Início</a></li>
        <li><a href="/produtos">Catálogo de Produtos</a></li>
        <li><a href="/pedidos">Acompanhar Pedido</a></li>
      </ul>
    </div>

    <div class="footer-col">
      <h4>Contato & Localização</h4>
      <p><strong>Endereço:</strong> Av. Dom Pedro II, 1450 - Sala 302</p>
      <p>Centro Universitário Unifacvest - Lages / SC</p>
      <p><strong>Telefone / WhatsApp:</strong> (49) 3221-5000</p>
      <p><strong>Suporte Técnico:</strong> (49) 99876-5432</p>
      <p><strong>E-mail:</strong> contato@embarcadosgugu.com.br</p>
    </div>
  </div>

  <div class="footer-bottom">
    <div class="container bottom-content">
      <p>&copy; 2026 Embarcados Gugu. Todos os direitos reservados. Projeto Acadêmico.</p>
      <p>Desenvolvido para Sistemas Embarcados & IoT</p>
    </div>
  </div>
</footer>

<style>
  .footer {
    background: #090e17;
    color: #94a3b8;
    border-top: 3px solid #0284c7;
    margin-top: auto;
    font-size: 0.9rem;
  }
  .container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 1rem;
  }
  .footer-content {
    display: grid;
    grid-template-columns: 2fr 1fr 1.5fr;
    gap: 3rem;
    padding: 3rem 1rem 2rem 1rem;
  }
  .footer-logo {
    height: 55px;
    margin-bottom: 1rem;
  }
  .slogan {
    line-height: 1.6;
    max-width: 340px;
  }
  .footer-col h4 {
    color: #f8fafc;
    font-size: 1.05rem;
    margin-bottom: 1rem;
  }
  .footer-col ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .footer-col a {
    color: #94a3b8;
    text-decoration: none;
  }
  .footer-col a:hover {
    color: #38bdf8;
  }
  .footer-col p {
    margin: 0.35rem 0;
    line-height: 1.5;
  }
  .footer-bottom {
    border-top: 1px solid #1e293b;
    padding: 1.25rem 0;
    font-size: 0.8rem;
  }
  .bottom-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  @media (max-width: 768px) {
    .footer-content {
      grid-template-columns: 1fr;
      gap: 2rem;
    }
  }
</style>
