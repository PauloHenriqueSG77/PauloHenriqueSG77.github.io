'use strict';
// Demo hospedada da loja virtual: tudo roda neste navegador.
// Catálogo igual ao seed do servidor (loja-virtual/src/db.js).
// Estoque e pedidos ficam em localStorage — sem servidor, sem cartão real.
const CATALOG = [
  { id: 1, name: 'Caderno de estudos', description: 'Caderno pautado para anotações de programação.', price_cents: 2490, stock: 20 },
  { id: 2, name: 'Caneca Oguro', description: 'Caneca simples, assinatura discreta no canto.', price_cents: 3990, stock: 12 },
  { id: 3, name: 'Teclado compacto', description: 'Teclado para estudar e programar.', price_cents: 14990, stock: 5 },
];
const STOCK_KEY = 'loja-demo-estoque';
const ORDERS_KEY = 'loja-demo-pedidos';
const MAX_QTY = 10;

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
  for (const p of CATALOG) {
    const card = document.createElement('article');
    card.className = 'card';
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
    card.append(h, d, price, b);
    box.append(card);
  }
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

renderAll();
