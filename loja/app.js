'use strict';
// Demo hospedada da loja virtual: tudo roda neste navegador.
// Catálogo de 20 produtos; servidor local tem os mesmos nomes/preços/estoques no seed.
// Estoque e pedidos ficam em localStorage — sem servidor, sem cartão real.
const CATALOG = [
  { id: 1, name: 'Caderno de estudos', category: 'Papelaria', image: 'img/caderno.svg', alt: 'Foto gerada por IA de caderno de estudos laranja', description: 'Caderno pautado para anotações de programação.', price_cents: 2490, stock: 20 },
  { id: 2, name: 'Caneca Oguro', category: 'Acessórios', image: 'img/caneca.svg', alt: 'Foto gerada por IA de caneca escura com assinatura Oguro', description: 'Caneca simples, assinatura discreta no canto.', price_cents: 3990, stock: 12 },
  { id: 3, name: 'Teclado compacto', category: 'Setup', image: 'img/teclado.svg', alt: 'Foto gerada por IA de teclado compacto com teclas azuis', description: 'Teclado para estudar e programar.', price_cents: 14990, stock: 5 },
  { id: 4, name: 'Mouse sem fio', category: 'Setup', image: 'img/mouse.svg', alt: 'Foto gerada por IA de mouse sem fio roxo', description: 'Mouse leve para o dia a dia no computador.', price_cents: 8990, stock: 14 },
  { id: 5, name: 'Suporte para notebook', category: 'Setup', image: 'img/suporte-notebook.svg', alt: 'Foto gerada por IA de notebook em suporte elevado', description: 'Eleva a tela e melhora a postura.', price_cents: 11990, stock: 8 },
  { id: 6, name: 'Garrafa térmica', category: 'Acessórios', image: 'img/garrafa.svg', alt: 'Foto gerada por IA de garrafa térmica verde', description: 'Água ou chá na temperatura por horas.', price_cents: 5490, stock: 18 },
  { id: 7, name: 'Mochila tech', category: 'Acessórios', image: 'img/mochila.svg', alt: 'Foto gerada por IA de mochila tech laranja', description: 'Compartimento para notebook e cabos.', price_cents: 18990, stock: 6 },
  { id: 8, name: 'Fone de ouvido', category: 'Setup', image: 'img/fone.svg', alt: 'Foto gerada por IA de fone de ouvido roxo', description: 'Para aulas, reuniões e foco.', price_cents: 12990, stock: 10 },
  { id: 9, name: 'Luminária de mesa', category: 'Setup', image: 'img/luminaria.svg', alt: 'Foto gerada por IA de luminária de mesa amarela acesa', description: 'Luz para estudar sem forçar a vista.', price_cents: 7990, stock: 9 },
  { id: 10, name: 'Hub USB-C', category: 'Setup', image: 'img/hub-usb.svg', alt: 'Foto gerada por IA de hub USB-C com quatro portas', description: 'Mais portas para periféricos e pendrive.', price_cents: 9990, stock: 11 },
  { id: 11, name: 'SSD externo 512 GB', category: 'Setup', image: 'img/ssd.svg', alt: 'Foto gerada por IA de SSD externo preto e laranja', description: 'Backup rápido dos projetos e estudos.', price_cents: 34990, stock: 4 },
  { id: 12, name: 'Livro de SQL', category: 'Livros', image: 'img/livro-sql.svg', alt: 'Foto gerada por IA de livro azul de SQL', description: 'Consultas, joins e prática de banco de dados.', price_cents: 8990, stock: 15 },
  { id: 13, name: 'Livro de Java', category: 'Livros', image: 'img/livro-java.svg', alt: 'Foto gerada por IA de livro vermelho de Java', description: 'Fundamentos e projetos em Java.', price_cents: 10990, stock: 7 },
  { id: 14, name: 'Planner semanal', category: 'Papelaria', image: 'img/planner.svg', alt: 'Foto gerada por IA de planner semanal rosa com espiral', description: 'Prioridades da semana em uma página.', price_cents: 3490, stock: 22 },
  { id: 15, name: 'Kit de canetas', category: 'Papelaria', image: 'img/canetas.svg', alt: 'Foto gerada por IA de três canetas azuis', description: 'Canetas para anotar e revisar conteúdo.', price_cents: 1990, stock: 30 },
  { id: 16, name: 'Webcam HD', category: 'Setup', image: 'img/webcam.svg', alt: 'Foto gerada por IA de webcam HD', description: 'Imagem clara para reuniões e aulas.', price_cents: 15990, stock: 6 },
  { id: 17, name: 'Apoio de pulso', category: 'Setup', image: 'img/apoio-pulso.svg', alt: 'Foto gerada por IA de apoio de pulso verde', description: 'Conforto para longas sessões no teclado.', price_cents: 4490, stock: 16 },
  { id: 18, name: 'Camiseta dev', category: 'Acessórios', image: 'img/camiseta.svg', alt: 'Foto gerada por IA de camiseta verde com símbolo de código', description: 'Camiseta simples com símbolo de código.', price_cents: 6990, stock: 13 },
  { id: 19, name: 'Adesivos dev', category: 'Papelaria', image: 'img/adesivos.svg', alt: 'Foto gerada por IA de adesivos coloridos de tecnologia', description: 'Adesivos para notebook e caderno.', price_cents: 1490, stock: 40 },
  { id: 20, name: 'Carregador rápido', category: 'Setup', image: 'img/carregador.svg', alt: 'Foto gerada por IA de carregador rápido roxo com raio', description: 'Carga rápida para celular e acessórios.', price_cents: 6490, stock: 17 },
];
const STOCK_KEY = 'loja-demo-estoque';
const ORDERS_KEY = 'loja-demo-pedidos';
const MAX_QTY = 10;
const PAGE_SIZE = 6;
let currentPage = 1;

const money = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const el = (id) => document.getElementById(id);

function loadStock() {
  try {
    const saved = JSON.parse(localStorage.getItem(STOCK_KEY) || 'null');
    if (saved && CATALOG.every((p) => Number.isInteger(saved[p.id]) && saved[p.id] >= 0)) return saved;
  } catch { /* dado corrompido: volta ao catálogo */ }
  return Object.fromEntries(CATALOG.map((p) => [p.id, p.stock]));
}
function loadOrders() {
  try {
    const saved = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    if (Array.isArray(saved)) return saved;
  } catch { /* idem */ }
  return [];
}

let stock = loadStock();
let orders = loadOrders();
const cart = new Map();

function saveStock() { localStorage.setItem(STOCK_KEY, JSON.stringify(stock)); }
function saveOrders() { localStorage.setItem(ORDERS_KEY, JSON.stringify(orders)); }

function renderProducts() {
  const box = el('products');
  box.replaceChildren();
  const query = (el('search').value || '').trim().toLowerCase();
  const category = el('category').value;
  const visible = CATALOG.filter((p) =>
    (category === 'Todas' || p.category === category) &&
    (!query || `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(query)));
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  currentPage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = visible.slice(start, start + PAGE_SIZE);
  el('count').textContent = visible.length
    ? `Mostrando ${start + 1}–${start + pageItems.length} de ${visible.length} produtos · Página ${currentPage} de ${totalPages}`
    : `0 de ${CATALOG.length} produtos`;
  renderPagination(totalPages);
  if (!visible.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Nenhum produto encontrado. Tente outra busca ou categoria.';
    box.append(empty);
    return;
  }
  for (const p of pageItems) {
    const card = document.createElement('article');
    card.className = 'card';
    const img = document.createElement('img');
    img.className = 'product-img';
    img.src = p.image;
    img.alt = p.alt;
    img.width = 440;
    img.height = 587;
    img.loading = 'lazy';
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = p.category;
    const h = document.createElement('h3');
    h.textContent = p.name;
    const d = document.createElement('p');
    d.textContent = p.description;
    const price = document.createElement('p');
    price.className = 'price';
    price.textContent = `${money(p.price_cents)} · estoque ${stock[p.id]}`;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = stock[p.id] > 0 ? 'Adicionar ao carrinho' : 'Sem estoque';
    b.disabled = stock[p.id] < 1;
    b.addEventListener('click', () => {
      const next = Math.min(MAX_QTY, stock[p.id], (cart.get(p.id) || 0) + 1);
      cart.set(p.id, next);
      renderCart();
    });
    card.append(img, tag, h, d, price, b);
    box.append(card);
  }
}

function renderPagination(totalPages) {
  const nav = el('pagination');
  nav.replaceChildren();
  if (totalPages <= 1) return;
  const makeButton = (label, page, { disabled = false, current = false } = {}) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = current ? 'page-btn current' : 'page-btn ghost';
    b.textContent = label;
    b.disabled = disabled;
    if (current) b.setAttribute('aria-current', 'page');
    if (!disabled && !current) {
      b.addEventListener('click', () => {
        currentPage = page;
        renderProducts();
        const target = [...el('pagination').querySelectorAll('button')]
          .find((x) => x.textContent === label) || el('pagination').querySelector('[aria-current="page"]');
        if (target) target.focus();
      });
    }
    return b;
  };
  nav.append(makeButton('Anterior', currentPage - 1, { disabled: currentPage === 1 }));
  for (let page = 1; page <= totalPages; page += 1) {
    const b = makeButton(String(page), page, { current: page === currentPage });
    b.setAttribute('aria-label', `Página ${page}`);
    nav.append(b);
  }
  nav.append(makeButton('Próxima', currentPage + 1, { disabled: currentPage === totalPages }));
}

function renderCart() {
  const list = el('cart');
  list.replaceChildren();
  let total = 0;
  for (const [id, qty] of cart) {
    const p = CATALOG.find((x) => x.id === id);
    total += p.price_cents * qty;
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = `${p.name} × ${qty} — ${money(p.price_cents * qty)}`;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'ghost small';
    remove.textContent = 'Remover';
    remove.setAttribute('aria-label', `Remover ${p.name} do carrinho`);
    remove.addEventListener('click', () => { cart.delete(id); renderCart(); });
    li.append(label, remove);
    list.append(li);
  }
  el('total').textContent = cart.size ? `Total: ${money(total)}` : 'Carrinho vazio';
}

function renderOrders() {
  const list = el('orders');
  list.replaceChildren();
  if (!orders.length) {
    const li = document.createElement('li');
    li.textContent = 'Nenhum pedido de teste ainda.';
    list.append(li);
    return;
  }
  for (const order of [...orders].reverse()) {
    const li = document.createElement('li');
    li.textContent = `Pedido ${order.id} · ${money(order.total_cents)} · pago em teste · ${order.items}`;
    list.append(li);
  }
}

function renderAll() { renderProducts(); renderCart(); renderOrders(); }

el('checkout').addEventListener('click', () => {
  const message = el('message');
  if (!cart.size) { message.textContent = 'Adicione um produto ao carrinho.'; return; }
  // Mesma regra do servidor: conferir saldo de tudo antes de baixar qualquer item.
  for (const [id, qty] of cart) {
    if (qty > stock[id]) {
      message.textContent = 'Estoque insuficiente para um dos itens. Nada foi cobrado nem baixado.';
      return;
    }
  }
  if (el('payment').value !== 'tok_teste_aprovado') {
    message.textContent = 'Pagamento de teste recusado. Estoque e carrinho ficaram como estavam.';
    return;
  }
  let total = 0;
  const parts = [];
  for (const [id, qty] of cart) {
    const p = CATALOG.find((x) => x.id === id);
    stock[id] -= qty;
    total += p.price_cents * qty;
    parts.push(`${p.name} × ${qty}`);
  }
  const order = {
    id: `DEMO-${orders.length + 1}`,
    total_cents: total,
    items: parts.join(', '),
  };
  orders.push(order);
  saveStock();
  saveOrders();
  cart.clear();
  message.textContent = `Pedido ${order.id} pago em teste (${money(total)}). Ficou salvo só neste navegador.`;
  renderAll();
});

el('reset').addEventListener('click', () => {
  stock = Object.fromEntries(CATALOG.map((p) => [p.id, p.stock]));
  saveStock();
  el('message').textContent = 'Estoque da demo restaurado.';
  renderAll();
});

el('search').addEventListener('input', () => { currentPage = 1; renderProducts(); });
el('category').addEventListener('change', () => { currentPage = 1; renderProducts(); });
renderAll();

const infoDialog = el('info-dialog');
el('info-open').addEventListener('click', () => infoDialog.showModal());
el('info-close').addEventListener('click', () => infoDialog.close());
infoDialog.addEventListener('click', (event) => {
  if (event.target === infoDialog) infoDialog.close();
});

// Ano Novo: fogos leves atrás dos cards (canvas z-index 0, conteúdo z-index 1), sem
// capturar clique. Começa desligado só se o sistema pede menos movimento e a pessoa
// nunca escolheu; se ela ligar no botão Fogos, a escolha fica salva neste navegador e
// continua ligada nas próximas visitas, mesmo com prefers-reduced-motion.
(function celebration() {
  const canvas = el('celebration');
  const toggle = el('fireworks-toggle');
  if (!canvas) return;
  const STORAGE_KEY = 'oguro-shop-fireworks';
  let saved = null;
  try { saved = window.localStorage.getItem(STORAGE_KEY); } catch (e) { saved = null; }
  let enabled = saved !== null
    ? saved === 'on'
    : !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');
  const colors = ['#F97316', '#DC2626', '#FACC15', '#A78BFA', '#34D399', '#22D3EE', '#F472B6', '#FFFFFF'];
  let particles = [];
  let rockets = [];
  let running = true;
  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);
  function launch() {
    rockets.push({
      x: canvas.width * (0.15 + Math.random() * 0.7),
      y: canvas.height,
      vy: -(canvas.height * 0.011 + Math.random() * 3),
      targetY: canvas.height * (0.15 + Math.random() * 0.3),
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }
  function burst(r) {
    for (let i = 0; i < 80; i += 1) {
      const angle = (Math.PI * 2 * i) / 80 + Math.random() * 0.15;
      const speed = 1.8 + Math.random() * 3.6;
      particles.push({
        x: r.x, y: r.y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 1, decay: 0.005 + Math.random() * 0.006,
        size: 2.2 + Math.random() * 2.4, color: r.color,
      });
    }
  }
  let lastLaunch = 0;
  function frame(now) {
    if (!running) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (now - lastLaunch > 650 && rockets.length < 5) { launch(); lastLaunch = now; }
    rockets = rockets.filter((r) => {
      r.y += r.vy;
      ctx.globalAlpha = 0.9; ctx.fillStyle = r.color;
      ctx.beginPath(); ctx.arc(r.x, r.y, 3, 0, Math.PI * 2); ctx.fill();
      if (r.y <= r.targetY) { burst(r); return false; }
      return true;
    });
    particles = particles.filter((p) => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.035; p.life -= p.decay;
      if (p.life <= 0) return false;
      ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      return true;
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { running = false; }
    else if (enabled && !running) { running = true; requestAnimationFrame(frame); }
  });
  function syncToggle() {
    if (!toggle) return;
    toggle.textContent = enabled ? 'Fogos: ligados' : 'Fogos: desligados';
    toggle.setAttribute('aria-pressed', String(enabled));
  }
  function start() {
    running = true;
    canvas.style.display = '';
    // Explosões já na abertura: animação visível no primeiro segundo, sem esperar foguete subir.
    [0.22, 0.5, 0.78].forEach((fx, i) => burst({ x: canvas.width * fx, y: canvas.height * (0.2 + i * 0.12), color: colors[i * 2] }));
    launch(); launch();
    requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    particles = []; rockets = [];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.style.display = 'none';
  }
  if (toggle) toggle.addEventListener('click', () => {
    enabled = !enabled;
    try { window.localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off'); } catch (e) { /* sem armazenamento, vale só nesta visita */ }
    syncToggle();
    if (enabled) start(); else stop();
  });
  syncToggle();
  if (enabled) start(); else stop();
})();
