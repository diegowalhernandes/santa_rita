/**
 * Santa Rita – script.js
 * Responsável por:
 *  - Carregar dados do data.json via fetch
 *  - Renderizar profissionais, categorias e depoimentos dinamicamente
 *  - Sistema de busca e filtro por categoria
 *  - Favoritos com localStorage
 *  - Modal de perfil
 *  - Navbar responsiva (hamburger)
 *  - Scroll reveal animado
 *  - Header sticky com sombra
 */

/* ============================================================
   ESTADO GLOBAL
   ============================================================ */
const state = {
  profissionais: [],
  categorias: [],
  depoimentos: [],
  filtroAtivo: 'todas',
  termoBusca: '',
  favoritos: new Set(),
};

/* ============================================================
   INICIALIZAÇÃO
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  carregarFavoritos();
  carregarDados();
  iniciarNavbar();
  iniciarScrollReveal();
  iniciarHeaderScroll();
  iniciarModal();
});

/* ============================================================
   FETCH – carregar data.json
   ============================================================ */
async function carregarDados() {
  try {
    const res = await fetch('data.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const dados = await res.json();

    state.profissionais = dados.profissionais || [];
    state.categorias    = dados.categorias    || [];
    state.depoimentos   = dados.depoimentos   || [];

    // Renderizar tudo
    renderizarCategorias();
    renderizarFilterBar();
    renderizarProfissionais();
    renderizarDepoimentos();

  } catch (err) {
    console.error('Erro ao carregar data.json:', err);
    mostrarErroPagina();
  } finally {
    esconderLoading();
  }
}

/* ============================================================
   LOADING SCREEN
   ============================================================ */
function esconderLoading() {
  const el = document.getElementById('loading-screen');
  if (!el) return;
  // Pequeno delay intencional para dar sensação de carregamento
  setTimeout(() => {
    el.classList.add('fade-out');
    el.addEventListener('transitionend', () => el.remove(), { once: true });
  }, 800);
}

function mostrarErroPagina() {
  const grids = ['categorias-grid', 'profissionais-grid'];
  grids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = `<p style="color:var(--gray-600);grid-column:1/-1;text-align:center;padding:2rem">Erro ao carregar dados. Verifique o arquivo data.json.</p>`;
  });
}

/* ============================================================
   CATEGORIAS
   ============================================================ */
function renderizarCategorias() {
  const grid = document.getElementById('categorias-grid');
  if (!grid) return;

  grid.innerHTML = state.categorias.map(cat => `
    <div
      class="category-card reveal"
      role="button"
      tabindex="0"
      aria-label="Filtrar por ${cat.nome}"
      data-categoria="${cat.nome}"
    >
      <span class="category-card__icon" aria-hidden="true">${cat.icone}</span>
      <h3 class="category-card__name">${cat.nome}</h3>
      <p class="category-card__desc">${cat.descricao}</p>
    </div>
  `).join('');

  // Delegação de eventos nos cards de categoria
  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.category-card');
    if (!card) return;
    const cat = card.dataset.categoria;
    aplicarFiltro(cat);
    // Scroll até profissionais
    document.getElementById('profissionais').scrollIntoView({ behavior: 'smooth' });
  });
  grid.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const card = e.target.closest('.category-card');
      if (card) card.click();
    }
  });

  // Re-observar novos elementos
  observarElementos();
}

/* ============================================================
   FILTER BAR
   ============================================================ */
function renderizarFilterBar() {
  const bar = document.getElementById('filter-bar');
  if (!bar) return;

  // Botão "Todas" já está no HTML; adicionar os outros
  state.categorias.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'filter-btn';
    btn.dataset.filter = cat.nome;
    btn.textContent = cat.nome;
    bar.appendChild(btn);
  });

  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    aplicarFiltro(btn.dataset.filter);
  });
}

function aplicarFiltro(categoria) {
  state.filtroAtivo = categoria;
  state.termoBusca  = '';

  // Limpar busca visualmente
  const searchInput = document.getElementById('search-input');
  if (searchInput) searchInput.value = '';

  // Atualizar botões ativos
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('filter-btn--active', btn.dataset.filter === categoria);
  });

  renderizarProfissionais();
}

/* ============================================================
   BUSCA
   ============================================================ */
const searchInput = document.getElementById('search-input');
const searchBtn   = document.getElementById('search-btn');
const clearBtn    = document.getElementById('clear-search');

if (searchBtn) {
  searchBtn.addEventListener('click', executarBusca);
}
if (searchInput) {
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') executarBusca();
  });
}
if (clearBtn) {
  clearBtn.addEventListener('click', limparBusca);
}

function executarBusca() {
  const termo = searchInput ? searchInput.value.trim().toLowerCase() : '';
  state.termoBusca  = termo;
  state.filtroAtivo = 'todas';

  // Resetar filtro buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('filter-btn--active', btn.dataset.filter === 'todas');
  });

  renderizarProfissionais();

  // Scroll até profissionais
  document.getElementById('profissionais').scrollIntoView({ behavior: 'smooth' });
}

function limparBusca() {
  state.termoBusca = '';
  if (searchInput) searchInput.value = '';
  renderizarProfissionais();
}

/* ============================================================
   PROFISSIONAIS
   ============================================================ */
function renderizarProfissionais() {
  const grid       = document.getElementById('profissionais-grid');
  const emptyState = document.getElementById('empty-state');
  if (!grid) return;

  // Filtrar lista
  const lista = state.profissionais.filter(p => {
    const matchCategoria = state.filtroAtivo === 'todas'
      || p.profissao.toLowerCase().includes(state.filtroAtivo.toLowerCase());
    const matchBusca = !state.termoBusca
      || p.nome.toLowerCase().includes(state.termoBusca)
      || p.profissao.toLowerCase().includes(state.termoBusca)
      || p.cidade.toLowerCase().includes(state.termoBusca)
      || p.servicos.some(s => s.toLowerCase().includes(state.termoBusca));
    return matchCategoria && matchBusca;
  });

  // Estado vazio
  if (lista.length === 0) {
    grid.innerHTML = '';
    emptyState && emptyState.classList.remove('hidden');
    return;
  }
  emptyState && emptyState.classList.add('hidden');

  grid.innerHTML = lista.map(p => cartaoProfissional(p)).join('');

  // Eventos dos cards
  grid.querySelectorAll('.prof-card__fav').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavorito(parseInt(btn.dataset.id), btn);
    });
  });

  grid.querySelectorAll('[data-open-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.openModal);
      abrirModal(id);
    });
  });

  observarElementos();
}

function cartaoProfissional(p) {
  const favoritado = state.favoritos.has(p.id);
  const estrelas   = renderizarEstrelas(p.avaliacao);

  return `
    <article class="prof-card reveal" aria-label="Profissional ${p.nome}">
      <div class="prof-card__img-wrap">
        <img
          src="${p.imagem}"
          alt="Foto de ${p.nome}"
          class="prof-card__img"
          loading="lazy"
          width="400" height="300"
          onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(p.nome)}&background=E2A898&color=fff&size=200'"
        />
        <button
          class="prof-card__fav ${favoritado ? 'favorited' : ''}"
          data-id="${p.id}"
          aria-label="${favoritado ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}"
          aria-pressed="${favoritado}"
        >${favoritado ? '♥' : '♡'}</button>
      </div>

      <div class="prof-card__body">
        <div class="prof-card__header">
          <h3 class="prof-card__name">${p.nome}</h3>
          <span class="prof-card__rating" aria-label="Avaliação ${p.avaliacao} de 5">
            ★ ${p.avaliacao.toFixed(1)}
          </span>
        </div>
        <p class="prof-card__job">${p.profissao}</p>
        <p class="prof-card__city">📍 ${p.cidade}</p>
        <p class="prof-card__desc">${p.descricao}</p>
      </div>

      <div class="prof-card__footer">
        <button
          class="btn btn--primary btn--sm"
          style="width:100%;justify-content:center"
          data-open-modal="${p.id}"
          aria-label="Ver perfil de ${p.nome}"
        >Ver perfil</button>
      </div>
    </article>
  `;
}

function renderizarEstrelas(nota) {
  return '★'.repeat(Math.round(nota)) + '☆'.repeat(5 - Math.round(nota));
}

/* ============================================================
   FAVORITOS – localStorage
   ============================================================ */
function carregarFavoritos() {
  try {
    const saved = localStorage.getItem('santa-rita-favoritos');
    if (saved) {
      const ids = JSON.parse(saved);
      state.favoritos = new Set(ids);
    }
  } catch (_) { /* ignore */ }
}

function salvarFavoritos() {
  try {
    localStorage.setItem('santa-rita-favoritos', JSON.stringify([...state.favoritos]));
  } catch (_) { /* ignore */ }
}

function toggleFavorito(id, btn) {
  if (state.favoritos.has(id)) {
    state.favoritos.delete(id);
    btn.classList.remove('favorited');
    btn.innerHTML = '♡';
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Adicionar aos favoritos');
  } else {
    state.favoritos.add(id);
    btn.classList.add('favorited');
    btn.innerHTML = '♥';
    btn.setAttribute('aria-pressed', 'true');
    btn.setAttribute('aria-label', 'Remover dos favoritos');

    // Animação rápida de pulso
    btn.animate([
      { transform: 'scale(1.4)' },
      { transform: 'scale(1)' }
    ], { duration: 280, easing: 'ease-out' });
  }
  salvarFavoritos();
}

/* ============================================================
   DEPOIMENTOS
   ============================================================ */
function renderizarDepoimentos() {
  const grid = document.getElementById('depoimentos-grid');
  if (!grid) return;

  grid.innerHTML = state.depoimentos.map(d => `
    <div class="testimonial-card reveal" aria-label="Depoimento de ${d.nome}">
      <span class="testimonial-card__quote" aria-hidden="true">"</span>
      <p class="testimonial-card__text">${d.texto}</p>
      <div class="testimonial-card__author">
        <img
          src="${d.foto}"
          alt="Foto de ${d.nome}"
          width="48" height="48"
          loading="lazy"
          onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(d.nome)}&background=E2A898&color=fff&size=96'"
        />
        <div class="testimonial-card__author-info">
          <span class="testimonial-card__author-name">${d.nome}</span>
          <span class="testimonial-card__author-city">${d.cidade}</span>
          <span class="testimonial-card__stars" aria-label="${d.avaliacao} estrelas">${'★'.repeat(d.avaliacao)}</span>
        </div>
      </div>
    </div>
  `).join('');

  observarElementos();
}

/* ============================================================
   MODAL DE PERFIL
   ============================================================ */
function iniciarModal() {
  const overlay = document.getElementById('modal-overlay');
  const closeBtn = document.getElementById('modal-close');

  if (!overlay) return;

  // Fechar ao clicar no overlay
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) fecharModal();
  });

  // Fechar ao clicar no botão
  closeBtn && closeBtn.addEventListener('click', fecharModal);

  // Fechar com ESC
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) fecharModal();
  });
}

function abrirModal(id) {
  const p = state.profissionais.find(p => p.id === id);
  if (!p) return;

  const overlay = document.getElementById('modal-overlay');
  const content = document.getElementById('modal-content');
  if (!overlay || !content) return;

  content.innerHTML = `
    <img
      src="${p.imagem}"
      alt="Foto de ${p.nome}"
      class="modal-profile__img"
      onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(p.nome)}&background=E2A898&color=fff&size=400'"
    />
    <div class="modal-profile__body">
      <h2 class="modal-profile__name" id="modal-name">${p.nome}</h2>
      <p class="modal-profile__job">${p.profissao}</p>
      <p class="modal-profile__meta">📍 ${p.cidade} &nbsp;·&nbsp; ★ ${p.avaliacao.toFixed(1)} &nbsp;·&nbsp; ${p.experiencia} de experiência</p>
      <p class="modal-profile__desc">${p.descricao}</p>

      <div class="modal-profile__services">
        <h4>Serviços oferecidos</h4>
        <div class="modal-profile__tags">
          ${p.servicos.map(s => `<span class="modal-profile__tag">${s}</span>`).join('')}
        </div>
      </div>

      <p class="modal-profile__exp">Experiência: <strong>${p.experiencia}</strong></p>

      <a
        href="https://wa.me/5511999999999?text=Olá! Vi seu perfil na Santa Rita e gostaria de contratar um serviço."
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn--primary"
        style="width:100%;justify-content:center"
        aria-label="Agendar serviço com ${p.nome} via WhatsApp"
      >💬 Agendar serviço</a>
    </div>
  `;

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  overlay.focus();
}

function fecharModal() {
  const overlay = document.getElementById('modal-overlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  document.body.style.overflow = '';
}

/* ============================================================
   NAVBAR – hamburger mobile
   ============================================================ */
function iniciarNavbar() {
  const hamburger  = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  if (!hamburger || !mobileMenu) return;

  hamburger.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.toggle('open');
    hamburger.classList.toggle('open', isOpen);
    hamburger.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  // Fechar ao clicar em um link
  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mobileMenu.classList.remove('open');
      hamburger.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });
}

/* ============================================================
   HEADER – sombra no scroll
   ============================================================ */
function iniciarHeaderScroll() {
  const header = document.getElementById('header');
  if (!header) return;

  const observer = new IntersectionObserver(
    ([entry]) => header.classList.toggle('scrolled', !entry.isIntersecting),
    { rootMargin: '-72px 0px 0px 0px', threshold: 0 }
  );

  const hero = document.getElementById('inicio');
  if (hero) observer.observe(hero);
}

/* ============================================================
   SCROLL REVEAL – Intersection Observer
   ============================================================ */
let revealObserver;

function iniciarScrollReveal() {
  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  observarElementos();
}

function observarElementos() {
  if (!revealObserver) return;
  document.querySelectorAll('.reveal:not(.visible)').forEach(el => {
    revealObserver.observe(el);
  });
}

/* ============================================================
   SMOOTH SCROLL – links de nav com âncoras
   ============================================================ */
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', (e) => {
    const targetId = link.getAttribute('href').slice(1);
    const target   = document.getElementById(targetId);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});
