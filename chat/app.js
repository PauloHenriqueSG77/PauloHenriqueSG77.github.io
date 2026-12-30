'use strict';

// Demo local de chat (GitHub Pages, sem servidor): perfis são chatbots
// fictícios que respondem nesta página. Nada sai deste navegador.
// Toda saída de usuário entra com textContent (barreira contra XSS).

const PEOPLE = {
  carla:  { name: 'Carla (teste)', role: 'Logística fictícia', status: 'online', color: '#c239b3',
            topic: 'almoxarifado e operação',
            lines: ['No almoxarifado, número bom é número conferido na prateleira.',
                    'Se o estoque não bate, primeiro a gente conta de novo, depois discute o sistema.'] },
  felipe: { name: 'Felipe (teste)', role: 'Suporte fictício', status: 'online', color: '#038387',
            topic: 'atendimento e organização',
            lines: ['Organização boa é aquela que outra pessoa entende sem você do lado.',
                    'Anotou, priorizou, executou. O resto é conversa.'] },
  ana:    { name: 'Ana (teste)', role: 'Dados fictícia', status: 'away', color: '#8764b8',
            topic: 'SQL e análise de dados',
            lines: ['SQL bom responde pergunta de negócio, não só roda sem erro.',
                    'Antes do gráfico, eu confiro se o total fecha. Sempre.'] },
  bruno:  { name: 'Bruno (teste)', role: 'Java fictício', status: 'away', color: '#ca5010',
            topic: 'Java e backend',
            lines: ['Backend bom é o que não deixa o estoque ficar negativo nem com dez cliques ao mesmo tempo.',
                    'Teste que não cobre o caso feio é só enfeite.'] },
  elisa:  { name: 'Elisa (teste)', role: 'BI fictícia', status: 'offline', color: '#498205',
            topic: 'Power BI e dashboards',
            lines: ['Dashboard bom o gestor lê em 30 segundos e decide.',
                    'Se precisa de legenda para explicar o gráfico, o gráfico falhou.'] },
  gabi:   { name: 'Gabi (teste)', role: 'Estudos fictícia', status: 'offline', color: '#986f0b',
            topic: 'estudos e rotina',
            lines: ['25 minutos por dia vencem 5 horas uma vez por mês.',
                    'Constância pequena ganha de empolgação grande.'] },
  diego:  { name: 'Diego (teste)', role: 'Operação fictícia', status: 'away', color: '#69797e',
            topic: 'operação e obra',
            lines: ['Na obra, quem mede duas vezes corta uma vez só.',
                    'Segurança primeiro, pressa depois.'] },
};

const CONVERSATIONS = [
  { id: 'tempo-real', type: 'real', name: 'Sala geral · tempo real', members: [], unread: 0, color: '#237b4b',
    seed: [['sistema', 'Sala de pessoas de verdade quando o servidor WebSocket estiver hospedado. Sem servidor, esta conversa avisa e as outras seguem com chatbots.']] },
  { id: 'carla', type: 'direct', members: ['carla'], unread: 0,
    seed: [['carla', 'Oi, Paulo! Sou a Carla, perfil fictício de logística. Manda uma mensagem que eu respondo.']] },
  { id: 'felipe', type: 'direct', members: ['felipe'], unread: 1,
    seed: [['felipe', 'Fala, Paulo! Felipe aqui, também fictício e online. Testa aí.']] },
  { id: 'grupo-dados', type: 'group', name: 'Equipe de Dados', members: ['ana', 'elisa', 'carla'], unread: 2, color: '#5b5fc7',
    seed: [['ana', 'Pessoal, o RFM mostrou recompra de só 3%.'],
           ['elisa', 'E o cohort confirmou: mês 1 com 0,48% de retenção.'],
           ['carla', 'Então o problema não é atrair, é fazer voltar.']] },
  { id: 'ana', type: 'direct', members: ['ana'], unread: 0,
    seed: [['ana', 'Oi! Ana, de dados. Pergunta de SQL, Pandas, o que quiser testar.']] },
  { id: 'grupo-backend', type: 'group', name: 'Backend Java', members: ['bruno', 'gabi', 'felipe'], unread: 0, color: '#464775',
    seed: [['bruno', 'A correção do estoque com UPDATE atômico ficou redonda.'],
           ['felipe', 'E o teste de concorrência provou: nunca fica negativo.']] },
  { id: 'bruno', type: 'direct', members: ['bruno'], unread: 0,
    seed: [['bruno', 'Bruno, Java. Fala de Spring Boot, teste, concorrência…']] },
  { id: 'elisa', type: 'direct', members: ['elisa'], unread: 0,
    seed: [['elisa', 'Elisa, de BI. Dashboard, Power BI, KPI — manda aí.']] },
  { id: 'grupo-operacao', type: 'group', name: 'Geral da operação', members: ['carla', 'felipe', 'diego'], unread: 0, color: '#237b4b',
    seed: [['diego', 'Bom dia, equipe! Hoje a entrega chega às 9h.'],
           ['carla', 'Conferência do almoxarifado feita, tudo batendo.']] },
  { id: 'gabi', type: 'direct', members: ['gabi'], unread: 0,
    seed: [['gabi', 'Oi, Gabi aqui. Estudos, rotina, inglês — o que manda?']] },
];

const KEYWORDS = [
  [/estoque|almoxarifado|log[ií]stica/i, 'Estoque é onde operação e dado se encontram: se o número da prateleira não bate com o do sistema, alguém está decidindo no escuro.'],
  [/sql|banco|consulta|query/i, 'Em SQL eu penso assim: pergunta de negócio primeiro, JOIN depois. E confiro o total antes de acreditar no resultado.'],
  [/power bi|dashboard|gr[aá]fico|kpi/i, 'Dashboard bom responde em 30 segundos: o que mudou, onde, e o que fazer. O resto é enfeite.'],
  [/java|spring|backend|api/i, 'Backend sério se prova no caso feio: concorrência, erro e entrada inválida. O caminho feliz todo mundo acerta.'],
  [/seguran[çc]a|senha|hack|vulner/i, 'Segurança desde o desenho: validar entrada, nada de segredo no frontend e erro sem vazar detalhe.'],
  [/emprego|vaga|trabalho|curr[ií]culo|entrevista/i, 'Para vaga júnior, portfólio que mostra decisão vale mais que lista de ferramenta. Número conferido e limite honesto.'],
  [/ingl[eê]s|estud|aprender|curso/i, 'Estudo que funciona é o pequeno e diário. 25 minutos todo dia vencem a maratona do domingo.'],
  [/pre[çc]o|quanto|valor|dinheiro|freelancer/i, 'Preço bom é o que cobre seu tempo e ainda deixa o cliente ganhando. Barato demais vira prejuízo dos dois lados.'],
  [/obrigad|valeu/i, 'Imagina! Testar conversando é o melhor jeito de ver se funciona.'],
  [/^(oi|ol[aá]|e a[ií]|fala|bom dia|boa tarde|boa noite)\b/i, 'Oi! Bom te ver por aqui. Manda sua dúvida ou só testa a conversa.'],
  [/\?\s*$/, 'Boa pergunta. Minha resposta curta: depende do contexto — mas começar pelo número conferido nunca erra.'],
];

const appEl = document.querySelector('#app');
const listEl = document.querySelector('#conversation-list');
const searchEl = document.querySelector('#search');
const messagesEl = document.querySelector('#messages');
const typingEl = document.querySelector('#typing');
const panelNameEl = document.querySelector('#panel-name');
const panelMetaEl = document.querySelector('#panel-meta');
const panelAvatarEl = document.querySelector('#panel-avatar');
const composerEl = document.querySelector('#composer');
const textEl = document.querySelector('#text');

const STORE_KEY = 'chat-demo-conversas-v2';
const NAME_KEY = 'chat-demo-nome';
let myName = localStorage.getItem(NAME_KEY) || 'Paulo';
let activeId = 'carla';
let replyCount = 0;
let recentSends = [];

function convById(id) { return CONVERSATIONS.find((c) => c.id === id); }
function convName(conv) { return conv.type === 'direct' ? PEOPLE[conv.members[0]].name : conv.name; }
function convColor(conv) { return conv.type === 'direct' ? PEOPLE[conv.members[0]].color : conv.color; }
function initials(name) {
  return name.replace(/\(teste\)/g, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}
function nowTime() {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function loadStore() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
}
const store = loadStore();

function messagesOf(conv) {
  if (!store[conv.id]) {
    store[conv.id] = conv.seed.map(([who, text]) => ({ who, text, time: 'exemplo' }));
  }
  return store[conv.id];
}
function saveStore() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* demo segue sem salvar */ }
}

function makeAvatar(name, color, status) {
  const el = document.createElement('div');
  el.className = 'avatar';
  el.style.background = color;
  el.textContent = initials(name);
  if (status) {
    const dot = document.createElement('span');
    dot.className = `dot ${status}`;
    el.append(dot);
  }
  return el;
}

function renderList() {
  const query = searchEl.value.trim().toLowerCase();
  listEl.replaceChildren();
  const groups = [
    ['Tempo real', CONVERSATIONS.filter((c) => c.type === 'real')],
    ['Conversas', CONVERSATIONS.filter((c) => c.type === 'direct')],
    ['Grupos', CONVERSATIONS.filter((c) => c.type === 'group')],
  ];
  // Online em destaque primeiro nas conversas individuais.
  groups[0][1].sort((a, b) =>
    (PEOPLE[b.members[0]].status === 'online') - (PEOPLE[a.members[0]].status === 'online'));
  for (const [label, convs] of groups) {
    const visible = convs.filter((c) => convName(c).toLowerCase().includes(query));
    if (!visible.length) continue;
    const heading = document.createElement('p');
    heading.className = 'section-label';
    heading.textContent = label;
    listEl.append(heading);
    for (const conv of visible) {
      const msgs = messagesOf(conv);
      const last = msgs[msgs.length - 1];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `conv${conv.id === activeId ? ' active' : ''}`;
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', String(conv.id === activeId));
      const status = conv.type === 'direct' ? PEOPLE[conv.members[0]].status : null;
      button.append(makeAvatar(convName(conv), convColor(conv), status));
      const body = document.createElement('div');
      body.className = 'conv-body';
      const top = document.createElement('div');
      top.className = 'conv-top';
      const name = document.createElement('span');
      name.className = 'conv-name';
      name.textContent = convName(conv);
      const time = document.createElement('span');
      time.className = 'conv-time';
      time.textContent = last ? last.time : '';
      top.append(name, time);
      const preview = document.createElement('div');
      preview.className = 'conv-preview';
      preview.textContent = last
        ? `${last.who === 'me' ? 'Você: ' : conv.type === 'group' && PEOPLE[last.who] ? `${PEOPLE[last.who].name.split(' ')[0]}: ` : last.author ? `${last.author.split(' ')[0]}: ` : ''}${last.text}`
        : '';
      body.append(top, preview);
      button.append(body);
      if (conv.unread > 0 && conv.id !== activeId) {
        const badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = String(conv.unread);
        badge.setAttribute('aria-label', `${conv.unread} mensagens não lidas`);
        button.append(badge);
      }
      button.addEventListener('click', () => openConversation(conv.id));
      listEl.append(button);
    }
  }
  if (!listEl.children.length) {
    const empty = document.createElement('p');
    empty.className = 'section-label';
    empty.textContent = 'Nenhuma conversa encontrada.';
    listEl.append(empty);
  }
}

function renderMessages() {
  const conv = convById(activeId);
  messagesEl.replaceChildren();
  for (const msg of messagesOf(conv)) {
    const mine = msg.who === 'me';
    const person = mine ? null : PEOPLE[msg.who];
    const authorName = mine ? myName : (msg.author || (person ? person.name : 'Sistema'));
    const row = document.createElement('article');
    row.className = `msg${mine ? ' mine' : ''}`;
    row.append(makeAvatar(authorName, mine ? '#5b5fc7' : (person ? person.color : '#237b4b')));
    const wrap = document.createElement('div');
    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    const author = document.createElement('strong');
    author.textContent = authorName;
    meta.append(author, document.createTextNode(` · ${msg.time}${mine || msg.author ? '' : ' · chatbot fictício'}`));
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.textContent = msg.text;
    wrap.append(meta, bubble);
    row.append(wrap);
    messagesEl.append(row);
  }
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function renderPanelHead() {
  const conv = convById(activeId);
  panelNameEl.textContent = convName(conv);
  panelAvatarEl.replaceChildren();
  panelAvatarEl.style.background = convColor(conv);
  panelAvatarEl.textContent = initials(convName(conv));
  if (conv.type === 'real') {
    panelMetaEl.textContent = wsState === 'on'
      ? `conectado · online: ${wsOnline.join(', ') || myName}`
      : 'sem servidor no momento · fallback chatbots nas outras conversas';
  } else if (conv.type === 'group') {
    panelMetaEl.textContent = `${conv.members.length + 1} participantes · grupo com chatbots fictícios`;
  } else {
    const person = PEOPLE[conv.members[0]];
    const statusText = person.status === 'online' ? 'online' : person.status === 'away' ? 'ausente' : 'offline';
    panelMetaEl.textContent = `${statusText} · ${person.role.toLowerCase()} · chatbot fictício`;
    const dot = document.createElement('span');
    dot.className = `dot ${person.status}`;
    panelAvatarEl.append(dot);
  }
}

function openConversation(id) {
  activeId = id;
  convById(id).unread = 0;
  appEl.classList.add('open');
  renderList();
  renderPanelHead();
  renderMessages();
  textEl.focus();
}

function botReply(person, userText) {
  for (const [pattern, answer] of KEYWORDS) {
    if (pattern.test(userText)) return answer;
  }
  const line = person.lines[replyCount % person.lines.length];
  return `Entendi, ${myName.split(' ')[0]}. Falando de ${person.topic}: ${line}`;
}

function scheduleReplies(conv, userText) {
  // Grupo: dois membros respondem em sequência. Individual: o perfil responde.
  const responders = conv.type === 'group'
    ? [conv.members[replyCount % conv.members.length], conv.members[(replyCount + 1) % conv.members.length]]
    : [conv.members[0]];
  replyCount += 1;
  responders.forEach((memberId, index) => {
    const person = PEOPLE[memberId];
    setTimeout(() => {
      if (activeId === conv.id) {
        typingEl.hidden = false;
        typingEl.textContent = `${person.name.split(' ')[0]} está digitando…`;
      }
    }, 500 + index * 1600);
    setTimeout(() => {
      typingEl.hidden = true;
      const text = index === 0
        ? botReply(person, userText)
        : `Concordo com o que foi dito. E completo: ${person.lines[replyCount % person.lines.length]}`;
      messagesOf(conv).push({ who: memberId, text, time: nowTime() });
      saveStore();
      if (activeId === conv.id) renderMessages(); else conv.unread += 1;
      renderList();
    }, 1400 + index * 1600);
  });
}

composerEl.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = textEl.value.trim();
  if (!text || text.length > 500) return;
  const now = Date.now();
  recentSends = recentSends.filter((t) => now - t < 10000);
  if (recentSends.length >= 20) return;
  recentSends.push(now);
  const conv = convById(activeId);
  if (conv.type === 'real') {
    textEl.value = '';
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'message', text }));
    } else {
      messagesOf(conv).push({ who: 'me', text, time: nowTime() });
      messagesOf(conv).push({ who: 'sistema', author: 'Sistema', text: 'Servidor tempo real ainda não conectado — mensagem ficou só aqui. As conversas com chatbots seguem funcionando.', time: nowTime() });
      saveStore(); renderMessages(); renderList();
    }
    return;
  }
  messagesOf(conv).push({ who: 'me', text, time: nowTime() });
  saveStore();
  textEl.value = '';
  renderMessages();
  renderList();
  scheduleReplies(conv, text);
});

searchEl.addEventListener('input', renderList);
document.querySelector('#back').addEventListener('click', () => appEl.classList.remove('open'));

// Cadastro local: só o nome, neste navegador.
const regNameEl = document.querySelector('#reg-name');
const regStatusEl = document.querySelector('#register-status');
regNameEl.value = myName === 'Paulo' ? '' : myName;
document.querySelector('#register').addEventListener('click', () => {
  const name = regNameEl.value.trim();
  if (name.length < 2 || name.length > 30) {
    regStatusEl.textContent = 'Nome de 2 a 30 letras.';
    return;
  }
  myName = name;
  try { localStorage.setItem(NAME_KEY, name); } catch { /* segue sem salvar */ }
  regStatusEl.textContent = `Pronto, ${name.split(' ')[0]}. Nome salvo neste navegador.`;
  renderMessages();
  renderList();
});

for (const [buttonId, dialogId] of [['open-register', 'register-dialog'], ['open-info', 'info-dialog']]) {
  const button = document.querySelector(`#${buttonId}`);
  const dialog = document.querySelector(`#${dialogId}`);
  button.addEventListener('click', () => dialog.showModal());
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
}

// --- WebSocket real (opcional, configurável) ---
// Depois de hospedar no Render/Railway, preencha DEFAULT_WS_URL com
// wss://SEU-SERVICO.onrender.com/ws — ou teste com ?ws=wss://... na URL.
const DEFAULT_WS_URL = '';
const wsStatusEl = document.querySelector('#ws-status');
let ws = null;
let wsState = 'demo';
let wsOnline = [];

function configuredWsUrl() {
  const fromQuery = new URLSearchParams(location.search).get('ws');
  const raw = fromQuery || localStorage.getItem('chat-ws-url') || DEFAULT_WS_URL;
  if (!raw) return '';
  try {
    const url = new URL(raw);
    return (url.protocol === 'wss:' || url.protocol === 'ws:') ? url.href : '';
  } catch { return ''; }
}

function setWsStatus(state, label) {
  wsState = state;
  wsStatusEl.textContent = label;
  wsStatusEl.className = `ws-status${state === 'on' ? ' on' : state === 'wait' ? ' wait' : ''}`;
  if (activeId === 'tempo-real') renderPanelHead();
}

function pushRealMessage(author, text, time) {
  const conv = convById('tempo-real');
  messagesOf(conv).push({ who: author === myName ? 'me' : 'real', author, text, time: time || nowTime() });
  saveStore();
  if (activeId === 'tempo-real') renderMessages(); else conv.unread += 1;
  renderList();
}

function connectWebSocket() {
  const url = configuredWsUrl();
  if (!url) { setWsStatus('demo', 'Demo local · chatbots'); return; }
  setWsStatus('wait', 'Conectando ao tempo real…');
  try { ws = new WebSocket(url); } catch { setWsStatus('demo', 'Demo local · chatbots'); return; }
  ws.addEventListener('open', () => {
    ws.send(JSON.stringify({ type: 'join', name: myName, room: 'geral' }));
  });
  ws.addEventListener('message', (event) => {
    let data;
    try { data = JSON.parse(event.data); } catch { return; }
    if (data.type === 'joined') {
      wsOnline = Array.isArray(data.online) ? data.online : [];
      setWsStatus('on', 'Tempo real conectado');
      for (const item of data.history || []) {
        pushRealMessage(item.name, item.text,
          new Date(item.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
      }
    } else if (data.type === 'message' && data.message) {
      pushRealMessage(data.message.name, data.message.text);
    } else if (data.type === 'presence') {
      wsOnline = Array.isArray(data.online) ? data.online : wsOnline;
      if (activeId === 'tempo-real') renderPanelHead();
    } else if (data.type === 'system') {
      pushRealMessage('Sistema', data.text);
    }
  });
  const fallback = () => {
    if (wsState !== 'on') setWsStatus('demo', 'Sem servidor · demo chatbots');
    else setWsStatus('demo', 'Conexão caiu · demo chatbots');
    ws = null;
    setTimeout(connectWebSocket, 30000);
  };
  ws.addEventListener('close', fallback);
  ws.addEventListener('error', () => { try { ws.close(); } catch { /* fallback no close */ } });
}

renderList();
renderPanelHead();
renderMessages();
connectWebSocket();
