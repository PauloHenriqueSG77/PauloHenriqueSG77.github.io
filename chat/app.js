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
const profileListEl = document.querySelector('#profile-list');
const simulatedOnlineEl = document.querySelector('#simulated-online');
const simulatedRepliesInput = document.querySelector('#simulated-replies');
const regNameInput = document.querySelector('#reg-name');
const regRoomInput = document.querySelector('#reg-room');
const regBioInput = document.querySelector('#reg-bio');
const regPasswordInput = document.querySelector('#reg-password');
const registerButton = document.querySelector('#register');
const registerStatusEl = document.querySelector('#register-status');
const localProfileListEl = document.querySelector('#local-profile-list');
const alertVisualInput = document.querySelector('#alert-visual');
const alertSoundInput = document.querySelector('#alert-sound');
const alertNotifyButton = document.querySelector('#alert-notify');
const alertStatusEl = document.querySelector('#alert-status');
const toastsEl = document.querySelector('#toasts');

// Perfis fictícios de teste: não são pessoas reais, não têm senha nem
// conta. Servem para entrar rápido e ver a demo funcionando sozinho.
const TEST_PROFILES = [
  { name: 'Ana (teste)', room: 'dados', role: 'Analista de dados fictícia', bio: 'SQL, Power BI e café — digo, chá.', status: 'online' },
  { name: 'Elisa (teste)', room: 'dados', role: 'Analista fictícia', bio: 'Excel avançado e planilha organizada.', status: 'online' },
  { name: 'Bruno (teste)', room: 'java', role: 'Dev backend fictício', bio: 'Java 21 e Spring Boot.', status: 'online' },
  { name: 'Gabi (teste)', room: 'java', role: 'Dev fictícia', bio: 'API REST e testes automatizados.', status: 'ausente' },
  { name: 'Carla (teste)', room: 'geral', role: 'Logística fictícia', bio: 'Almoxarifado e operação.', status: 'online' },
  { name: 'Felipe (teste)', room: 'geral', role: 'Suporte fictício', bio: 'Atendimento e organização.', status: 'online' },
  { name: 'Diego (teste)', room: 'estudos', role: 'Estudante fictício', bio: 'Inglês 25 minutos por dia.', status: 'online' },
  { name: 'Heitor (teste)', room: 'estudos', role: 'Estudante fictício', bio: 'Programação um projeto de cada vez.', status: 'ausente' },
];

// Mensagens de exemplo por sala, sempre marcadas como exemplo na tela.
const SEED_MESSAGES = {
  geral: [
    ['Carla (teste)', 'Bom dia! Esta é uma mensagem de exemplo da sala geral.'],
    ['Felipe (teste)', 'Oi, Carla (teste). Aqui dá para testar a conversa sem outra pessoa.'],
    ['Carla (teste)', 'Isso. E abrindo outra aba, a conversa entre abas é de verdade.'],
  ],
  dados: [
    ['Ana (teste)', 'Exemplo: conferi o atraso da Olist em SQL e Pandas, bateu 6,77%.'],
    ['Elisa (teste)', 'Boa. Número conferido em duas ferramentas é outra conversa com o gestor.'],
    ['Ana (teste)', 'E o RFM mostrou recompra de só 3%. Reativar vem antes de caçar cliente novo.'],
  ],
  java: [
    ['Bruno (teste)', 'Exemplo: saída simultânea de estoque precisa de UPDATE atômico.'],
    ['Gabi (teste)', 'E teste de concorrência para provar que o saldo nunca fica negativo.'],
    ['Bruno (teste)', 'Exato. Sem teste, é só opinião.'],
  ],
  estudos: [
    ['Diego (teste)', 'Exemplo: hoje foram 25 minutos de inglês, sem roubar o foco do portfólio.'],
    ['Heitor (teste)', 'Constância pequena ganha de maratona rara.'],
    ['Diego (teste)', 'Um passo pequeno combinado, todo dia.'],
  ],
};

// Respostas automáticas dos perfis fictícios (só nesta aba, marcadas teste).
const SIMULATED_REPLIES = {
  geral: ['Recebido! (resposta simulada de perfil de teste)', 'Boa, a demo está respondendo. Abra outra aba para conversa real entre abas.'],
  dados: ['Anotado! (resposta simulada) Conferiu esse número em outra ferramenta?', 'Boa. (resposta simulada) E qual é a recomendação a partir desse dado?'],
  java: ['Recebido! (resposta simulada) Isso tem teste cobrindo?', 'Boa. (resposta simulada) Estoque nunca negativo, nem com saída simultânea.'],
  estudos: ['Boa! (resposta simulada) Um passo de cada vez.', 'Anotado. (resposta simulada) Constância vence intensidade.'],
};

const tabId = Math.random().toString(36).slice(2) + Date.now().toString(36);
const HISTORY_LIMIT = 100;
const PRESENCE_TTL_MS = 6000;

let channel = null;
let myName = '';
let myRoom = '';
let heartbeat = null;
const peers = new Map(); // tabId -> { name, seenAt }
let recentSends = [];
let joined = false;
let replyTimer = null;
let replyIndex = 0;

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
  if (message.demo) article.classList.add('demo');
  const header = document.createElement('header');
  const author = document.createElement('strong');
  author.textContent = message.name;
  const time = document.createElement('time');
  if (message.demo) {
    time.textContent = 'exemplo';
  } else {
    time.dateTime = message.at;
    time.textContent = new Date(message.at).toLocaleTimeString('pt-BR', {
      hour: '2-digit', minute: '2-digit',
    });
  }
  header.append(author, time);
  if (message.demo) {
    const badge = document.createElement('span');
    badge.className = 'demo-badge';
    badge.textContent = 'perfil fictício';
    header.append(badge);
  }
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

function profilesInRoom(room) {
  return TEST_PROFILES.filter((profile) => profile.room === room);
}

function renderProfiles() {
  profileListEl.replaceChildren();
  for (const profile of TEST_PROFILES) {
    const card = document.createElement('article');
    card.className = 'profile-card';
    if (joined && myName === profile.name && myRoom === profile.room) card.classList.add('selected');

    const top = document.createElement('div');
    top.className = 'profile-top';
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = profile.name.charAt(0);
    const heading = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = profile.name;
    const role = document.createElement('span');
    role.className = 'profile-role';
    role.textContent = profile.role;
    heading.append(name, role);
    top.append(avatar, heading);

    const meta = document.createElement('p');
    meta.className = 'profile-meta';
    const dot = document.createElement('span');
    dot.className = profile.status === 'online' ? 'dot online' : 'dot away';
    dot.setAttribute('aria-hidden', 'true');
    meta.append(dot, document.createTextNode(
      `${profile.status === 'online' ? 'Online' : 'Ausente'} (simulado) · sala ${profile.room}`,
    ));

    const bio = document.createElement('p');
    bio.className = 'profile-bio';
    bio.textContent = profile.bio;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'profile-join';
    button.textContent = `Entrar como ${profile.name.split(' ')[0]}`;
    button.setAttribute('aria-label', `Entrar rápido como ${profile.name}, perfil fictício de teste, na sala ${profile.room}`);
    button.addEventListener('click', () => {
      nameInput.value = profile.name;
      roomInput.value = profile.room;
      join();
    });

    card.append(top, meta, bio, button);
    profileListEl.append(card);
  }
}

function renderSimulatedPresence(room) {
  simulatedOnlineEl.replaceChildren();
  const profiles = profilesInRoom(room);
  if (!profiles.length) {
    const item = document.createElement('li');
    item.className = 'simulated';
    item.textContent = 'Nenhum perfil de teste nesta sala.';
    simulatedOnlineEl.append(item);
    return;
  }
  for (const profile of profiles) {
    const item = document.createElement('li');
    item.className = profile.status === 'online' ? 'simulated is-online' : 'simulated is-away';
    item.textContent = `${profile.name} — ${profile.status} (fictício)`;
    simulatedOnlineEl.append(item);
  }
}

function renderSeedMessages(room) {
  for (const [name, text] of SEED_MESSAGES[room] || []) {
    addMessage({ name, text, demo: true, from: 'perfil-teste' });
  }
}

function previewRoom(room) {
  renderSimulatedPresence(room);
  if (joined) return;
  messagesEl.replaceChildren();
  addSystem(`Prévia da sala ${room}: mensagens de exemplo dos perfis fictícios de teste.`);
  renderSeedMessages(room);
}

function scheduleSimulatedReply() {
  if (!simulatedRepliesInput.checked) return;
  const candidates = profilesInRoom(myRoom).filter((profile) => profile.name !== myName);
  const replies = SIMULATED_REPLIES[myRoom] || [];
  if (!candidates.length || !replies.length) return;
  const profile = candidates[replyIndex % candidates.length];
  const text = replies[replyIndex % replies.length];
  replyIndex += 1;
  const roomAtSend = myRoom;
  clearTimeout(replyTimer);
  replyTimer = setTimeout(() => {
    if (!joined || myRoom !== roomAtSend) return;
    addMessage({ name: profile.name, text, demo: true, from: 'perfil-teste' });
    alertUser(`Perfil de teste respondeu (${roomAtSend})`, `${profile.name}: ${text.slice(0, 120)}`);
  }, 900);
}

// ---- Alertas de uso (só neste navegador, página aberta) ----
// Sem servidor não há push: uso em outro aparelho ou com a página
// fechada não alerta. Aqui alertamos outra aba e perfil de teste.
const ALERT_SETTINGS_KEY = 'chat-demo-alertas';
const baseTitle = document.title;
let unreadAlerts = 0;
let audioContext = null;

function loadAlertSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(ALERT_SETTINGS_KEY) || '{}');
    if (typeof saved.visual === 'boolean') alertVisualInput.checked = saved.visual;
    if (typeof saved.sound === 'boolean') alertSoundInput.checked = saved.sound;
  } catch { /* sem armazenamento: usa o padrão da página */ }
}

function saveAlertSettings() {
  try {
    localStorage.setItem(ALERT_SETTINGS_KEY, JSON.stringify({
      visual: alertVisualInput.checked, sound: alertSoundInput.checked,
    }));
  } catch { /* idem */ }
}

function updateAlertStatus() {
  if (typeof Notification === 'undefined') {
    alertStatusEl.textContent = 'Este navegador não suporta notificações; ficam o alerta visual e o som opcional.';
  } else if (Notification.permission === 'granted') {
    alertStatusEl.textContent = 'Notificações do navegador ativadas (só com esta página aberta, neste aparelho).';
  } else if (Notification.permission === 'denied') {
    alertStatusEl.textContent = 'Notificações bloqueadas no navegador; ficam o alerta visual e o som opcional.';
  } else {
    alertStatusEl.textContent = 'Notificações do navegador ainda não ativadas.';
  }
}

function playAlertSound() {
  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.08, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.25);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.25);
  } catch { /* som é opcional: falhar em silêncio */ }
}

function showToast(title, body) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  const strong = document.createElement('strong');
  strong.textContent = title;
  const text = document.createElement('span');
  text.textContent = body;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Fechar alerta');
  close.addEventListener('click', () => toast.remove());
  toast.append(strong, text, close);
  toastsEl.append(toast);
  setTimeout(() => toast.remove(), 8000);
}

function alertUser(title, body) {
  if (alertVisualInput.checked) showToast(title, body);
  if (alertSoundInput.checked) playAlertSound();
  if (document.hidden) {
    unreadAlerts += 1;
    document.title = `(${unreadAlerts}) ${baseTitle}`;
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try { new Notification(title, { body }); } catch { /* notificação é bônus */ }
    }
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { unreadAlerts = 0; document.title = baseTitle; }
});
window.addEventListener('focus', () => { unreadAlerts = 0; document.title = baseTitle; });

// Monitora as salas conhecidas para alertar uso em outra aba mesmo
// antes de entrar em uma sala. Sala já aberta é tratada pelo canal
// principal, então o monitor ignora a sala atual para não duplicar.
const MONITORED_ROOMS = ['geral', 'dados', 'java', 'estudos'];
const monitorSeen = new Map(); // tabId -> seenAt
function startRoomMonitors() {
  if (typeof BroadcastChannel === 'undefined') return;
  for (const room of MONITORED_ROOMS) {
    const monitor = new BroadcastChannel(`chat-demo:${room}`);
    monitor.addEventListener('message', (event) => {
      const data = event.data;
      if (!data || data.from === tabId || data.room !== room) return;
      if (joined && myRoom === room) return;
      if (data.type === 'presence' && validText(data.name, 30)) {
        const seenAt = monitorSeen.get(data.from) || 0;
        monitorSeen.set(data.from, Date.now());
        if (Date.now() - seenAt > PRESENCE_TTL_MS) {
          alertUser('Alguém entrou no chat', `${data.name} entrou na sala ${room} (outra aba deste navegador).`);
        }
      } else if (data.type === 'message' && validText(data.name, 30) && validText(data.text, 500)) {
        alertUser(`Mensagem na sala ${room}`, `${data.name}: ${data.text.slice(0, 120)}`);
      }
    });
  }
}

// ---- Cadastro local (só neste navegador) ----
// Senha opcional de demonstração: guardamos só hash SHA-256 com salt,
// nunca o texto. Isto não é conta real nem protege contra quem tem
// acesso a este navegador — por isso nada de senha de verdade.
const LOCAL_PROFILES_KEY = 'chat-demo-cadastros-v1';

function loadLocalProfiles() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_PROFILES_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((p) => p && validText(p.name, 30)) : [];
  } catch { return []; }
}

function saveLocalProfiles(profiles) {
  localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(profiles));
}

async function hashPassword(password, salt) {
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomSalt() {
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b) => b.toString(16).padStart(2, '0')).join('');
}

function renderLocalProfiles() {
  const profiles = loadLocalProfiles();
  localProfileListEl.replaceChildren();
  if (!profiles.length) {
    const empty = document.createElement('p');
    empty.className = 'profile-bio';
    empty.textContent = 'Nenhum cadastro local ainda. Crie o primeiro acima — fica só neste navegador.';
    localProfileListEl.append(empty);
    return;
  }
  for (const profile of profiles) {
    const card = document.createElement('article');
    card.className = 'profile-card';
    if (joined && myName === profile.name && myRoom === profile.room) card.classList.add('selected');
    const top = document.createElement('div');
    top.className = 'profile-top';
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = profile.name.charAt(0).toUpperCase();
    const heading = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = profile.name;
    const role = document.createElement('span');
    role.className = 'profile-role';
    role.textContent = profile.hash ? 'Cadastro local com senha da demo' : 'Cadastro local sem senha';
    heading.append(name, role);
    top.append(avatar, heading);
    const meta = document.createElement('p');
    meta.className = 'profile-meta';
    meta.textContent = `Sala favorita: ${profile.room} · só neste navegador`;
    const bio = document.createElement('p');
    bio.className = 'profile-bio';
    bio.textContent = profile.bio || 'Sem bio.';
    const enter = document.createElement('button');
    enter.type = 'button';
    enter.className = 'profile-join';
    enter.textContent = `Entrar como ${profile.name.split(' ')[0]}`;
    enter.addEventListener('click', () => enterAsLocalProfile(profile));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'profile-remove';
    remove.textContent = 'Excluir cadastro local';
    remove.addEventListener('click', () => {
      saveLocalProfiles(loadLocalProfiles().filter((p) => p.name !== profile.name));
      registerStatusEl.textContent = `Cadastro local “${profile.name}” excluído deste navegador.`;
      renderLocalProfiles();
    });
    card.append(top, meta, bio, enter, remove);
    localProfileListEl.append(card);
  }
}

async function enterAsLocalProfile(profile) {
  if (profile.hash) {
    const typed = regPasswordInput.value;
    if (!typed) {
      registerStatusEl.textContent = `“${profile.name}” tem senha da demo: digite no campo de senha acima e clique de novo.`;
      regPasswordInput.focus();
      return;
    }
    if (await hashPassword(typed, profile.salt) !== profile.hash) {
      registerStatusEl.textContent = 'Senha da demo não confere para esse cadastro local.';
      return;
    }
  }
  nameInput.value = profile.name;
  roomInput.value = profile.room;
  join();
  renderLocalProfiles();
}

async function registerLocalProfile() {
  const name = regNameInput.value.trim();
  const room = regRoomInput.value.trim().toLowerCase();
  const bio = regBioInput.value.trim().slice(0, 80);
  const password = regPasswordInput.value;
  if (name.length < 2 || name.length > 30) {
    registerStatusEl.textContent = 'Nome do cadastro: 2 a 30 letras.';
    return;
  }
  if (!/^[a-z0-9-]{2,30}$/.test(room)) {
    registerStatusEl.textContent = 'Sala favorita: 2 a 30 letras minúsculas, números ou hífen.';
    return;
  }
  const profiles = loadLocalProfiles();
  if (profiles.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    registerStatusEl.textContent = `Já existe cadastro local “${name}” neste navegador.`;
    return;
  }
  const profile = { name, room, bio, createdAt: new Date().toISOString() };
  if (password) {
    if (!crypto.subtle) {
      registerStatusEl.textContent = 'Este navegador não oferece hash seguro aqui; cadastre sem senha da demo.';
      return;
    }
    profile.salt = randomSalt();
    profile.hash = await hashPassword(password, profile.salt);
  }
  profiles.push(profile);
  try {
    saveLocalProfiles(profiles);
  } catch {
    registerStatusEl.textContent = 'Não consegui salvar neste navegador (armazenamento indisponível).';
    return;
  }
  regPasswordInput.value = '';
  registerStatusEl.textContent = `Cadastro local “${name}” criado neste navegador${profile.hash ? ' com senha da demo guardada só como hash' : ' sem senha'}. Clique em Entrar no card dele.`;
  renderLocalProfiles();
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
    if (isNew) {
      addSystem(`${data.name} entrou na sala ${myRoom}.`);
      alertUser('Alguém entrou no chat', `${data.name} entrou na sala ${myRoom} (outra aba deste navegador).`);
    }
    renderOnline();
  } else if (data.type === 'leave' && validText(data.name, 30)) {
    peers.delete(data.from);
    addSystem(`${data.name} saiu da sala ${myRoom}.`);
    renderOnline();
  } else if (data.type === 'message' && validText(data.name, 30) && validText(data.text, 500)) {
    addMessage(data);
    saveToHistory(myRoom, data);
    alertUser(`Mensagem na sala ${myRoom}`, `${data.name}: ${data.text.slice(0, 120)}`);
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
  clearTimeout(replyTimer);
  peers.clear();

  myName = name;
  myRoom = room;
  joined = true;
  channel = new BroadcastChannel(`chat-demo:${room}`);
  channel.addEventListener('message', (event) => handleEvent(event.data));

  messagesEl.replaceChildren();
  addSystem(`Você entrou na sala ${room} como ${name}. Mensagens marcadas “exemplo” são dos perfis fictícios de teste; abra outra aba para conversa real entre abas.`);
  renderSeedMessages(room);
  for (const message of loadHistory(room)) {
    if (validText(message.name, 30) && validText(message.text, 500)) addMessage(message);
  }
  renderOnline();
  renderSimulatedPresence(room);
  renderProfiles();
  renderLocalProfiles();
  setStatus(`Na sala “${room}” como ${name} (demo entre abas deste navegador; perfis de teste são fictícios).`);
  setComposerEnabled(true);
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
  scheduleSimulatedReply();
}

joinButton.addEventListener('click', join);
sendButton.addEventListener('click', sendMessage);
textInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') sendMessage(); });
nameInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') join(); });
roomInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') join(); });
roomInput.addEventListener('input', () => {
  const room = roomInput.value.trim().toLowerCase();
  if (/^[a-z0-9-]{2,30}$/.test(room)) previewRoom(room);
});
window.addEventListener('beforeunload', () => announce('leave'));

registerButton.addEventListener('click', registerLocalProfile);
alertVisualInput.addEventListener('change', saveAlertSettings);
alertSoundInput.addEventListener('change', () => {
  saveAlertSettings();
  if (alertSoundInput.checked) playAlertSound();
});
alertNotifyButton.addEventListener('click', async () => {
  if (typeof Notification === 'undefined') { updateAlertStatus(); return; }
  try { await Notification.requestPermission(); } catch { /* usuário decide */ }
  updateAlertStatus();
  if (Notification.permission === 'granted') {
    alertUser('Alertas ativados', 'Vou avisar quando alguém usar o chat neste navegador.');
  }
});

loadAlertSettings();
updateAlertStatus();
renderProfiles();
renderLocalProfiles();
previewRoom(roomInput.value.trim().toLowerCase() || 'geral');
startRoomMonitors();
