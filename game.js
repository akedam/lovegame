const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const defaultPlayers = ['Người chơi 1', 'Người chơi 2'];
const playerKey = 'hai-minh-players';
const historyKey = 'hai-minh-seen-cards';
const roundSizes = [30, 50, 100];

function readHistory() {
  try {
    const entries = JSON.parse(localStorage.getItem(historyKey));
    if (Array.isArray(entries)) return new Set(entries.filter(entry => typeof entry === 'string'));
  } catch {
    // The game can still track cards while the page stays open.
  }
  return new Set();
}

function readPlayers() {
  try {
    const names = JSON.parse(localStorage.getItem(playerKey) ?? localStorage.getItem('toz-players'));
    if (Array.isArray(names)) {
      return defaultPlayers.map((fallback, i) => typeof names[i] === 'string' && names[i].trim() || fallback);
    }
  } catch {
    // A fresh game still works when browser storage is disabled.
  }
  return [...defaultPlayers];
}

const state = {
  players: readPlayers(),
  seen: readHistory(),
  mode: null,
  pool: [],
  cards: [],
  index: 0,
  scores: [0, 0],
  view: 'home',
  setupFrom: 'home'
};

function show(view) {
  state.view = view;
  $$('.view').forEach(section => section.classList.toggle('active', section.id === view));
  $('#topLeft').style.visibility = ['home', 'game', 'result'].includes(view) ? 'hidden' : 'visible';
  $('#settingsBtn').style.visibility = view === 'setup' ? 'hidden' : 'visible';
  window.scrollTo(0, 0);
}

function makeTile({ title, icon }, count, onClick) {
  const button = document.createElement('button');
  button.className = 'deck-card deep';
  const emoji = document.createElement('span');
  emoji.className = 'emoji';
  emoji.setAttribute('aria-hidden', 'true');
  emoji.textContent = icon || '💬';
  const label = document.createElement('strong');
  label.textContent = title;
  const detail = document.createElement('span');
  detail.className = 'count';
  detail.textContent = count;
  button.append(emoji, label, detail);
  button.addEventListener('click', onClick);
  return button;
}

function buildPool(mode) {
  const unique = new Map();
  for (const topic of mode.topics) {
    for (const card of topic.cards) {
      const { text, note = '' } = typeof card === 'string' ? { text: card } : card;
      const normalized = text.normalize('NFC').toLocaleLowerCase('vi').trim().replace(/\s+/g, ' ');
      const id = JSON.stringify([mode.title, normalized]);
      const existing = unique.get(id);
      if (existing && (!existing.adult || topic.adult)) continue;
      unique.set(id, { id, text, note, topic: topic.title, adult: Boolean(topic.adult) });
    }
  }
  return [...unique.values()];
}

function saveHistory() {
  try {
    localStorage.setItem(historyKey, JSON.stringify([...state.seen]));
  } catch {
    // The in-memory history still prevents repeat cards in this session.
  }
}

function openMode(mode) {
  $('#includeAdult').checked = false;
  state.mode = mode;
  state.pool = buildPool(mode);
  showRoundSetup();
}

function showRoundSetup() {
  $('#modeTitle').textContent = state.mode.title;
  $('#adultOption').hidden = !state.pool.some(card => card.adult);
  renderRoundOptions();
  show('roundSetup');
}

function renderRoundOptions() {
  const includeAdult = $('#includeAdult').checked;
  const eligible = state.pool.filter(card => includeAdult || !card.adult);
  const available = eligible.filter(card => !state.seen.has(card.id));
  const hasHistory = state.pool.some(card => state.seen.has(card.id));
  const options = roundSizes.map(size => makeRoundOption(String(size), 'thẻ', available, size));
  options.push(makeRoundOption('Tất cả', `${available.length} thẻ mới`, available, available.length));
  $('#roundOptions').replaceChildren(...options);
  $('#availableCards').textContent = available.length
    ? `Còn ${available.length} thẻ mới. Thẻ đã xuất hiện sẽ không được rút lại.`
    : 'Đã hết thẻ mới trong lựa chọn này.';
  $('#resetHistory').hidden = !hasHistory;
}

function makeRoundOption(label, detail, available, size) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'round-option';
  const title = document.createElement('strong');
  title.textContent = label;
  const subtitle = document.createElement('span');
  subtitle.textContent = detail;
  button.append(title, subtitle);
  button.disabled = size === 0 || size > available.length;
  button.addEventListener('click', () => startGame(available, size));
  return button;
}

function resetHistory() {
  if (!confirm(`Xóa lịch sử thẻ của “${state.mode.title}”? Những thẻ cũ sẽ có thể xuất hiện lại.`)) return;
  for (const card of state.pool) state.seen.delete(card.id);
  saveHistory();
  renderRoundOptions();
}

function validateCatalog(catalog) {
  const hasText = value => typeof value === 'string' && value.trim().length > 0;
  const all = (items, check) => Array.isArray(items) && items.length > 0 && items.every(check);
  const validCard = card => hasText(card) || (card && hasText(card.text) && (!card.note || hasText(card.note)));
  const validTopic = topic => topic && hasText(topic.title) && all(topic.cards, validCard);
  return all(catalog, mode => mode && hasText(mode.title) && all(mode.topics, validTopic));
}

async function loadCatalog() {
  const status = $('#loadStatus');
  if (location.protocol === 'file:') {
    status.textContent = 'Hãy mở game qua GitHub Pages hoặc máy chủ web trên laptop để tải bộ câu hỏi.';
    return;
  }
  try {
    const response = await fetch('./questions.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const catalog = await response.json();
    if (!validateCatalog(catalog)) throw new Error('Cấu trúc bộ câu hỏi không hợp lệ.');
    const tiles = catalog.map(mode => {
      const count = buildPool(mode).length;
      return makeTile(mode, `${count} thẻ`, () => openMode(mode));
    });
    $('#modeGrid').replaceChildren(...tiles);
    status.hidden = true;
  } catch (error) {
    status.textContent = 'Chưa tải được bộ câu hỏi. Hãy thử tải lại trang.';
    console.error('Không tải được questions.json', error);
  }
}

function shuffle(cards) {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function startGame(available, size) {
  state.cards = shuffle(available).slice(0, size);
  state.index = 0;
  state.scores = [0, 0];
  show('game');
  renderCard();
}

function renderCard() {
  const card = state.cards[state.index];
  if (!state.seen.has(card.id)) {
    state.seen.add(card.id);
    saveHistory();
  }
  const count = state.cards.length;
  $('#turnName').textContent = state.players[state.index % 2];
  $('#turnIndex').textContent = `Lượt ${state.index + 1}`;
  $('#deckLabel').textContent = state.mode.title === 'Thật và thách' ? card.topic : state.mode.title;
  $('#questionNumber').textContent = `${state.index + 1} / ${count}`;
  $('#questionText').textContent = card.text;
  $('#questionGroup').textContent = card.note;
  $('#questionGroup').hidden = !card.note;
  $('#progressBar').style.width = `${100 * (state.index + 1) / count}%`;
  $('#deckProgress').textContent = `${state.index} lượt đã chơi`;
}

function nextCard(success) {
  if (success) state.scores[state.index % 2]++;
  state.index++;
  if (state.index === state.cards.length) showScores();
  else renderCard();
}

function showScores() {
  const ranking = state.players.map((name, i) => ({ name, score: state.scores[i] }))
    .sort((a, b) => b.score - a.score);
  const rows = ranking.map(({ name, score }, i) => {
    const row = document.createElement('div');
    row.className = 'score-row';
    const player = document.createElement('strong');
    player.textContent = name;
    const points = document.createElement('span');
    points.className = 'score';
    points.textContent = `${ranking[0].score === score ? '#1' : `#${i + 1}`} · ${score} điểm`;
    row.append(player, points);
    return row;
  });
  $('#scoreList').replaceChildren(...rows);
  $('#resultCopy').textContent = `Hai bạn đã cùng chơi ${state.index} lượt.`;
  $('#playAgain').textContent = state.index < state.cards.length ? 'Tiếp tục ván' : 'Chọn ván mới';
  show('result');
}

function editNames(selector) {
  const inputs = state.players.map((name, i) => {
    const row = document.createElement('div');
    row.className = 'name-row';
    const input = document.createElement('input');
    input.name = 'player';
    input.maxLength = 24;
    input.value = name;
    input.setAttribute('aria-label', defaultPlayers[i]);
    row.append(input);
    return row;
  });
  $(selector).replaceChildren(...inputs);
}

function saveNames(event) {
  event.preventDefault();
  const names = new FormData(event.currentTarget).getAll('player');
  state.players = defaultPlayers.map((fallback, i) => names[i]?.trim() || fallback);
  try {
    localStorage.setItem(playerKey, JSON.stringify(state.players));
  } catch {
    // The names remain available for this session.
  }
  if (state.view === 'game') renderCard();
  if (state.view === 'result') showScores();
}

const settings = $('#settingsModal');
function openSettings() {
  editNames('#modalNames');
  settings.classList.add('open');
  $('#modalNames input').focus();
}
function closeSettings() {
  settings.classList.remove('open');
}

$('#topLeft').addEventListener('click', () => show(state.view === 'setup' ? state.setupFrom : 'home'));
$('#playersBtn').addEventListener('click', () => {
  state.setupFrom = state.view;
  editNames('#setupNames');
  show('setup');
  $('#setupNames input').focus();
});
$('#setupForm').addEventListener('submit', event => {
  saveNames(event);
  show(state.setupFrom);
});
$('#modalForm').addEventListener('submit', event => {
  saveNames(event);
  closeSettings();
});
$('#settingsBtn').addEventListener('click', openSettings);
$('#gameMenu').addEventListener('click', openSettings);
$('#closeSettings').addEventListener('click', closeSettings);
settings.addEventListener('click', event => {
  if (event.target === settings) closeSettings();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && settings.classList.contains('open')) closeSettings();
});
$('#includeAdult').addEventListener('change', renderRoundOptions);
$('#resetHistory').addEventListener('click', resetHistory);
$('#backGame').addEventListener('click', showRoundSetup);
$('#skipBtn').addEventListener('click', () => nextCard(false));
$('#successBtn').addEventListener('click', () => nextCard(true));
$('#scoreBtn').addEventListener('click', showScores);
$('#playAgain').addEventListener('click', () => {
  if (state.index < state.cards.length) show('game');
  else showRoundSetup();
});
$$('[data-home]').forEach(button => button.addEventListener('click', () => show('home')));

loadCatalog();
if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => {
      console.warn('Không bật được chế độ offline', error);
    });
  });
}
