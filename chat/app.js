'use strict';

// Demo hospedada (GitHub Pages, sem servidor): BroadcastChannel conversa
// entre abas do MESMO navegador. Não é multiusuário entre aparelhos —
// essa versão é o servidor WebSocket do repositório chat-tempo-real.
// Toda saída de usuário entra com textContent (barreira contra XSS).

const nameInput = document.querySelector('#name');
const roomInput = document.querySelector('#room');
const joinButton = document.querySelector('#join');
const statusEl = document.querySelector('#status');
const onlineEl = document.querySelector('#online');
const onlineCountEl = document.querySelector('#online-count');
const messagesEl = document.querySelector('#messages');
const textInput = document.querySelector('#text');
const sendButton = document.querySelector('#send');

const tabId = Math.random().toString(36).slice(2) + Date.now().toString(36);
const HISTORY_LIMIT = 100;
const PRESENCE_TTL_MS = 6000;

let channel = null;
let myName = '';
let myRoom = '';
let heartbeat = null;
const peers = new Map(); // tabId -> { name, seenAt }
let recentSends = [];

function setStatus(text) { statusEl.textContent = text; }

function setComposerEnabled(enabled) {
  textInput.disabled = !enabled;
  sendButton.disabled = !enabled;
  if (enabled) textInput.focus();
}

function scrollToEnd() { messagesEl.scrollTop = messagesEl.scrollHeight; }

function addSystem(text) {
  const el = document.createElement('div');
  el.className = 'system';
  el.textContent = text;
  messagesEl.append(el);
  scrollToEnd();
}

function addMessage(message) {
  const article = document.createElement('article');
  article.className = message.from === tabId ? 'message mine' : 'message';
  const header = document.createElement('header');
  const author = document.createElement('strong');
  author.textContent = message.name;
  const time = document.createElement('time');
  time.dateTime = message.at;
  time.textContent = new Date(message.at).toLocaleTimeString('pt-BR', {
    hour: '2-digit', minute: '2-digit',
  });
  header.append(author, time);
  const body = document.createElement('p');
  body.textContent = message.text;
  article.append(header, body);
  messagesEl.append(article);
  scrollToEnd();
}

function renderOnline() {
  const now = Date.now();
  for (const [id, peer] of peers) {
    if (now - peer.seenAt > PRESENCE_TTL_MS) peers.delete(id);
  }
  const names = [myName, ...[...peers.values()].map((p) => p.name)].filter(Boolean);
  onlineEl.replaceChildren();
  onlineCountEl.textContent = String(names.length);
  for (const name of names) {
    const item = document.createElement('li');
    item.textContent = name;
    onlineEl.append(item);
  }
}

function historyKey(room) { return `chat-demo-historico:${room}`; }

function loadHistory(room) {
  try {
    const parsed = JSON.parse(localStorage.getItem(historyKey(room)) || '[]');
    return Array.isArray(parsed) ? parsed.slice(-HISTORY_LIMIT) : [];
  } catch { return []; }
}

function saveToHistory(room, message) {
  try {
    const history = loadHistory(room);
    if (!history.some((m) => m.id === message.id)) history.push(message);
    localStorage.setItem(historyKey(room), JSON.stringify(history.slice(-HISTORY_LIMIT)));
  } catch { /* armazenamento cheio/indisponível: demo segue sem histórico */ }
}

function validText(value, max) {
  return typeof value === 'string' && value.trim().length >= 1 && value.length <= max;
}

function handleEvent(data) {
  if (!data || data.room !== myRoom || data.from === tabId) return;
  if (data.type === 'presence' && validText(data.name, 30)) {
    const isNew = !peers.has(data.from);
    peers.set(data.from, { name: data.name, seenAt: Date.now() });
    if (isNew) addSystem(`${data.name} entrou na sala ${myRoom}.`);
    renderOnline();
  } else if (data.type === 'leave' && validText(data.name, 30)) {
    peers.delete(data.from);
    addSystem(`${data.name} saiu da sala ${myRoom}.`);
    renderOnline();
  } else if (data.type === 'message' && validText(data.name, 30) && validText(data.text, 500)) {
    addMessage(data);
    saveToHistory(myRoom, data);
  }
}

function announce(type) {
  if (channel) channel.postMessage({ type, room: myRoom, name: myName, from: tabId });
}

function join() {
  const name = nameInput.value.trim();
  const room = roomInput.value.trim().toLowerCase();
  if (name.length < 2 || name.length > 30) { setStatus('Digite um apelido de 2 a 30 letras.'); return; }
  if (!/^[a-z0-9-]{2,30}$/.test(room)) { setStatus('Sala: 2 a 30 letras minúsculas, números ou hífen.'); return; }
  if (typeof BroadcastChannel === 'undefined') {
    setStatus('Este navegador não suporta a demo entre abas (BroadcastChannel).');
    return;
  }

  if (channel && myRoom) announce('leave');
  if (channel) channel.close();
  clearInterval(heartbeat);
  peers.clear();

  myName = name;
  myRoom = room;
  channel = new BroadcastChannel(`chat-demo:${room}`);
  channel.addEventListener('message', (event) => handleEvent(event.data));

  messagesEl.replaceChildren();
  for (const message of loadHistory(room)) {
    if (validText(message.name, 30) && validText(message.text, 500)) addMessage(message);
  }
  renderOnline();
  setStatus(`Na sala “${room}” como ${name} (demo entre abas deste navegador).`);
  setComposerEnabled(true);
  addSystem(`Você entrou na sala ${room}. Abra outra aba nesta página para conversar.`);
  announce('presence');
  heartbeat = setInterval(() => { announce('presence'); renderOnline(); }, 2000);
}

function sendMessage() {
  const text = textInput.value.trim();
  if (!text || text.length > 500 || !channel) return;
  const now = Date.now();
  recentSends = recentSends.filter((t) => now - t < 10000);
  if (recentSends.length >= 20) { setStatus('Calma: limite de 20 mensagens a cada 10 segundos.'); return; }
  recentSends.push(now);
  const message = {
    type: 'message', room: myRoom, name: myName, text,
    from: tabId, id: `${tabId}-${now}`, at: new Date(now).toISOString(),
  };
  addMessage(message);
  saveToHistory(myRoom, message);
  channel.postMessage(message);
  textInput.value = '';
  textInput.focus();
}

joinButton.addEventListener('click', join);
sendButton.addEventListener('click', sendMessage);
textInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') sendMessage(); });
nameInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') join(); });
roomInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') join(); });
window.addEventListener('beforeunload', () => announce('leave'));
