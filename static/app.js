(() => {
'use strict';

const $ = sel => document.querySelector(sel);
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

const W = 800, H = 600;
const WS_URL = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
const IS_LOCALHOST = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

// ─────────────────────────── Avatars ───────────────────────────

const INK = '#23233a';
const line = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
const dot = (x, y, r = 4.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`;
const ball = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;

const AVATAR = {
  color: ['#ff6b6b', '#ff9f43', '#ffd23f', '#9be564', '#2ed573', '#1dd1a1', '#48dbfb',
          '#54a0ff', '#a29bfe', '#e056fd', '#ff8cc6', '#c8d6e5', '#c69c6d'],
  eyes: [
    dot(38, 52) + dot(62, 52),
    ball(38, 51, 9, '#fff') + dot(40, 52, 4) + ball(62, 51, 9, '#fff') + dot(64, 52, 4),
    line('M31 54q7-9 14 0') + line('M55 54q7-9 14 0'),
    line('M31 52h14') + line('M55 52h14'),
    dot(38, 52) + line('M55 54q7-9 14 0'),
    dot(38, 53) + dot(62, 53) + line('M30 42l13 5') + line('M70 42l-13 5'),
    ball(50, 50, 11, '#fff') + dot(50, 51, 5),
    ball(38, 51, 9, '#fff') + dot(35, 49, 4) + ball(62, 51, 9, '#fff') + dot(59, 49, 4),
  ],
  mouth: [
    line('M38 70q12 11 24 0'),
    shape('M36 68h28q-1 15-14 15q-13 0-14-15z', '#7a1f2b'),
    line('M40 73h20'),
    `<ellipse cx="50" cy="74" rx="5" ry="6.5" fill="#7a1f2b" stroke="${INK}" stroke-width="3.5"/>`,
    line('M38 70q12 11 24 0') + shape('M46 75v5a5 5 0 0 0 10 0v-5z', '#ff7a90'),
    line('M38 77q12-10 24 0'),
    `<rect x="37" y="67" width="26" height="12" rx="4" fill="#fff" stroke="${INK}" stroke-width="3.5"/>` +
      `<path d="M45.7 67v12M54.3 67v12" stroke="${INK}" stroke-width="2.5"/>`,
    line('M40 73q13 5 22-6'),
  ],
  acc: [
    '',
    shape('M22 37q0-27 28-27q28 0 28 27z', '#e74c3c') + shape('M74 30q14-1 20 7H76z', '#c0392b'),
    shape('M27 32l-4-20 13 9 14-15 14 15 13-9-4 20z', '#ffd23f'),
    shape('M24 36q0-26 26-26q26 0 26 26z', '#ffd23f') +
      `<rect x="17" y="33" width="66" height="8" rx="4" fill="#f5b700" stroke="${INK}" stroke-width="3.5"/>`,
    `<path d="M17 56q-2-44 33-44q35 0 33 44" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` +
      `<rect x="8" y="48" width="13" height="24" rx="6" fill="#57606f" stroke="${INK}" stroke-width="3"/>` +
      `<rect x="79" y="48" width="13" height="24" rx="6" fill="#57606f" stroke="${INK}" stroke-width="3"/>`,
    line('M50 23v-12') + ball(50, 8, 5, '#ff4757'),
    ball(38, 52, 11, 'rgba(255,255,255,.4)') + ball(62, 52, 11, 'rgba(255,255,255,.4)') +
      line('M27 50l-9-4') + line('M73 50l9-4'),
    shape('M50 24l-15-9v18z', '#ff8cc6') + shape('M50 24l15-9v18z', '#ff8cc6') + ball(50, 24, 4.5, '#ff4f9a'),
    shape('M50 2L70 32H30z', '#6c5ce7') +
      `<ellipse cx="50" cy="32" rx="31" ry="6.5" fill="#5946d2" stroke="${INK}" stroke-width="3.5"/>`,
    line('M50 23v-10') + shape('M50 14q-12-2-13-11q12 0 13 11z', '#2ed573') +
      shape('M50 14q12-2 13-11q-12 0-13 11z', '#2ed573'),
  ],
};
const PART_LABELS = { color: 'Colour', eyes: 'Eyes', mouth: 'Mouth', acc: 'Extra' };

function avatarSVG(avatar) {
  const pick = part => {
    const list = AVATAR[part];
    return list[Math.abs((avatar && avatar[part]) | 0) % list.length];
  };
  return '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    `<circle cx="50" cy="58" r="35" fill="${pick('color')}" stroke="${INK}" stroke-width="4"/>` +
    pick('eyes') + pick('mouth') + pick('acc') + '</svg>';
}

function avatarNode(avatar, cls) {
  const node = el('div', 'avatar' + (cls ? ' ' + cls : ''));
  node.innerHTML = avatarSVG(avatar);  // built only from the fixed parts above
  return node;
}

function randomAvatar() {
  const avatar = {};
  for (const part in AVATAR) avatar[part] = Math.floor(Math.random() * AVATAR[part].length);
  return avatar;
}

// ─────────────────────────── Profile ───────────────────────────

const NAME_A = ['Sketchy', 'Wobbly', 'Speedy', 'Sneaky', 'Jolly', 'Dizzy', 'Fuzzy', 'Mighty', 'Sleepy', 'Zappy'];
const NAME_B = ['Panda', 'Diode', 'Otter', 'Robot', 'Wafer', 'Pixel', 'Llama', 'Gecko', 'Chip', 'Volt'];
const fallbackName = NAME_A[Math.floor(Math.random() * NAME_A.length)] + ' ' +
  NAME_B[Math.floor(Math.random() * NAME_B.length)];

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem('sc_profile'));
    if (saved && typeof saved.name === 'string' && saved.avatar) return saved;
  } catch (e) { /* first visit or storage disabled */ }
  return { name: '', avatar: randomAvatar() };
}

const profile = loadProfile();
const currentName = () => profile.name.trim() || fallbackName;
let profileTimer = null;

function profileChanged() {
  $('#avatarPreview').innerHTML = avatarSVG(profile.avatar);
  try { localStorage.setItem('sc_profile', JSON.stringify(profile)); } catch (e) { /* ignore */ }
  clearTimeout(profileTimer);
  if (S) profileTimer = setTimeout(() => send({ t: 'profile', name: currentName(), avatar: profile.avatar }), 250);
}

function setupProfile() {
  const rows = $('#avatarRows');
  for (const part in AVATAR) {
    const row = el('div', 'avatarRow');
    const step = dir => () => {
      const n = AVATAR[part].length;
      profile.avatar[part] = (((profile.avatar[part] | 0) + dir) % n + n) % n;
      profileChanged();
    };
    const prev = el('button', 'arrow', '‹');
    const next = el('button', 'arrow', '›');
    prev.type = next.type = 'button';
    prev.setAttribute('aria-label', 'Previous ' + PART_LABELS[part]);
    next.setAttribute('aria-label', 'Next ' + PART_LABELS[part]);
    prev.onclick = step(-1);
    next.onclick = step(1);
    row.append(prev, el('span', null, PART_LABELS[part]), next);
    rows.append(row);
  }
  $('#randomAvatar').onclick = () => { profile.avatar = randomAvatar(); profileChanged(); };
  const nameInput = $('#nameInput');
  nameInput.value = profile.name;
  nameInput.placeholder = fallbackName;
  nameInput.oninput = () => { profile.name = nameInput.value; profileChanged(); };
  profileChanged();

  // The same editor is reused inside a dialog while in the lobby.
  const dialog = $('#profileDialog');
  $('#editProfileBtn').onclick = () => {
    $('#profileDialogSlot').append($('#profile'));
    dialog.showModal();
  };
  $('#profileDone').onclick = () => dialog.close();
  dialog.onclose = () => $('#profileHomeSlot').append($('#profile'));
}

// ─────────────────────────── Connection ───────────────────────────

let ws = null;
let S = null;            // latest room state from the server
let session = null;      // { room, token } - lets this tab reclaim its seat
let lanUrl = null;
let reconnectTimer = null;

function loadSession() {
  try { return JSON.parse(sessionStorage.getItem('sc_session')); } catch (e) { return null; }
}

function send(msg) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function connect(room) {
  clearTimeout(reconnectTimer);
  if (ws) { ws.onclose = ws.onmessage = null; ws.close(); }
  const sock = ws = new WebSocket(WS_URL);
  sock.onopen = () => send({
    t: 'join',
    room,
    name: currentName(),
    avatar: profile.avatar,
    token: session && session.room === room ? session.token : null,
  });
  sock.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    const fn = handlers[msg.t];
    if (fn) fn(msg);
  };
  sock.onclose = () => {
    if (ws !== sock) return;
    ws = null;
    if (session) {
      $('#banner').hidden = false;
      reconnectTimer = setTimeout(() => connect(session.room), 1500);
    } else {
      homeError('Could not reach the game server. Is it still running?');
    }
  };
}

function leaveLocal() {
  clearTimeout(reconnectTimer);
  session = null;
  S = null;
  try { sessionStorage.removeItem('sc_session'); } catch (e) { /* ignore */ }
  if (ws) { ws.onclose = ws.onmessage = null; ws.close(); ws = null; }
  history.replaceState(null, '', location.pathname);
  $('#banner').hidden = true;
  $('#joinLinkBtn').hidden = true;
  if ($('#profileDialog').open) $('#profileDialog').close();
  resetCanvas();
  clearRoom();
  show('home');
}

const handlers = {
  joined(m) {
    if (!session || session.room !== m.room) {
      $('#chatLog').replaceChildren();
      clearRoom();
    }
    session = { room: m.room, token: m.token };
    lanUrl = m.lan;
    try { sessionStorage.setItem('sc_session', JSON.stringify(session)); } catch (e) { /* ignore */ }
    history.replaceState(null, '', '?room=' + m.room);
    $('#banner').hidden = true;
    homeError('');
  },
  state(m) {
    S = m;
    deadline = performance.now() + m.timeLeft;
    render();
  },
  error(m) {
    if (m.code) {   // the join itself was refused
      leaveLocal();
      homeError(m.msg);
    } else {
      toast(m.msg);
    }
  },
  chat: addChat,
  draw(m) {
    const last = strokes[strokes.length - 1];
    if (last && last.id === m.id) {
      const from = last.p.length;
      for (const v of m.p) last.p.push(v);
      paint(last, from);
    } else {
      const op = { id: m.id, c: m.c, w: m.w, p: m.p };
      strokes.push(op);
      paint(op, 0);
    }
  },
  fill(m) {
    strokes.push({ k: 'f', x: m.x, y: m.y, c: m.c });
    floodFill(m.x, m.y, m.c);
  },
  strokes(m) {
    strokes = m.strokes;
    redraw();
  },
  clear() {
    resetCanvas();
  },
};

// ─────────────────────────── Screens ───────────────────────────

function show(name) {
  for (const id of ['home', 'lobby', 'game']) $('#' + id).hidden = id !== name;
}

function homeError(text) {
  $('#homeError').textContent = text;
  $('#homeError').hidden = !text;
}

let toastTimer = null;
function toast(text) {
  const node = $('#toast');
  node.textContent = text;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.hidden = true; }, 2600);
}

const me = () => S.players.find(p => p.id === S.you);
const playerById = id => S.players.find(p => p.id === id);
const amHost = () => S.hostId === S.you;
const amDrawer = () => S.drawerId === S.you;

let turnKey = '';

function render() {
  const key = S.phase + ':' + S.round + ':' + S.drawerId;
  if (key !== turnKey) {   // a new phase or turn: drop any half-finished stroke
    turnKey = key;
    current = null;
    pending = [];
  }
  if (S.phase === 'lobby') {
    show('lobby');
    renderLobby();
  } else {
    show('game');
    renderGame();
  }
}

function playerItem(p) {
  const li = el('li', 'player');
  if (p.id === S.you) li.classList.add('me');
  if (!p.online) li.classList.add('offline');
  li.append(avatarNode(p.avatar));
  const info = el('div', 'info');
  info.append(el('div', 'name', p.name + (p.id === S.you ? ' (you)' : '')));
  li.append(info);
  li.info = info;
  return li;
}

const seats = new Map();   // player id -> their spot in the lobby room
const MAX_SEATS = 12;

function clearRoom() {
  seats.clear();
  $('#lobbyPlayers').replaceChildren();
}

// The lobby "room": everyone who has joined stands on the floor with their avatar.
// Seats are updated in place so the idle animation doesn't restart on every change.
function renderRoom() {
  const floor = $('#lobbyPlayers');
  const present = new Set(S.players.map(p => p.id));
  for (const [id, seat] of seats) {
    if (!present.has(id)) { seat.remove(); seats.delete(id); }
  }
  for (const node of floor.querySelectorAll('.seat.empty')) node.remove();

  S.players.forEach((p, i) => {
    let seat = seats.get(p.id);
    if (!seat) {
      seat = el('li', 'seat enter');
      seat.append(el('div', 'avatar'), el('div', 'shadow'), el('div', 'tag'), el('div', 'role'));
      seat.addEventListener('animationend', () => seat.classList.remove('enter'), { once: true });
      seat.onclick = () => { if (seat.classList.contains('me')) $('#editProfileBtn').click(); };
      seats.set(p.id, seat);
    }
    const [avatar, , tag, role] = seat.children;
    const look = JSON.stringify(p.avatar);
    if (seat.dataset.look !== look) {
      seat.dataset.look = look;
      avatar.innerHTML = avatarSVG(p.avatar);
    }
    const isMe = p.id === S.you, isHost = p.id === S.hostId;
    seat.style.setProperty('--i', i);
    seat.classList.toggle('me', isMe);
    seat.classList.toggle('host', isHost);
    seat.classList.toggle('offline', !p.online);
    seat.title = isMe ? 'Click to edit your avatar and name' : '';
    tag.textContent = p.name + (isMe ? ' (you)' : '');
    role.textContent = !p.online ? 'Reconnecting…' : isHost ? 'Host' : 'Ready';
    if (floor.children[i] !== seat) floor.insertBefore(seat, floor.children[i] || null);
  });

  // A few open spots show there is room for more people.
  const n = S.players.length;
  const open = n < 4 ? 4 - n : n < MAX_SEATS ? 1 : 0;
  for (let k = 0; k < open; k++) {
    const seat = el('li', 'seat empty');
    seat.append(el('div', 'avatar', '?'), el('div', 'shadow'), el('div', 'tag', 'Open seat'));
    floor.append(seat);
  }

  $('#playerCount').textContent = n === 1 ? '1 player in the room' : `${n} players in the room`;
  $('#boardNote').textContent = n < 2 ? 'Invite a friend to get started'
    : amHost() ? 'Press Start when everyone is in'
    : n >= MAX_SEATS ? 'The room is full' : 'Waiting for the host to start';
}

function renderLobby() {
  $('#roomCode').textContent = S.room;
  const base = IS_LOCALHOST && lanUrl ? lanUrl : location.origin;
  $('#inviteLink').value = base + '/?room=' + S.room;

  renderRoom();

  const host = amHost();
  for (const select of document.querySelectorAll('#settings select')) {
    select.value = String(S.settings[select.dataset.k]);
    select.disabled = !host;
  }
  const online = S.players.filter(p => p.online).length;
  $('#startBtn').hidden = !host;
  $('#startBtn').disabled = online < 2;
  const hostPlayer = playerById(S.hostId);
  $('#lobbyMsg').textContent = host
    ? (online < 2 ? 'Waiting for at least one more player to join…' : '')
    : `Waiting for ${hostPlayer ? hostPlayer.name : 'the host'} to start the game…`;
}

function renderGame() {
  const phase = S.phase;
  const drawing = phase === 'drawing';
  const drawer = playerById(S.drawerId);
  const drawerName = drawer ? drawer.name : 'Someone';
  const self = me();

  $('#roundLabel').textContent = phase === 'gameOver' ? '' : `Round ${S.round} of ${S.settings.rounds}`;

  // Word / status line
  const label = $('#wordLabel'), word = $('#word');
  word.replaceChildren();
  word.classList.toggle('plain', !drawing && phase !== 'turnEnd');
  if (drawing) {
    label.textContent = amDrawer() ? 'Draw this' : self.guessed ? 'You got it!' : 'Guess this';
    renderWord(word, S.hint, !amDrawer() && !self.guessed);
  } else if (phase === 'choosing') {
    label.textContent = '';
    word.textContent = amDrawer() ? 'Choose a word' : `${drawerName} is choosing…`;
  } else if (phase === 'turnEnd') {
    label.textContent = 'The word was';
    renderWord(word, S.result.word, false);
  } else {
    label.textContent = '';
    word.textContent = 'Game over';
  }

  // Players, ranked by score
  const ranked = [...S.players].sort((a, b) => b.score - a.score);
  const list = $('#gamePlayers');
  list.replaceChildren();
  for (const p of S.players) {
    const li = playerItem(p);
    const rank = ranked.findIndex(q => q.score === p.score) + 1;
    li.prepend(el('div', 'rank', '#' + rank));
    li.info.append(el('div', 'sub', p.score + ' pts'));
    if (p.guessed) li.classList.add('guessed');
    if (p.id === S.drawerId && phase !== 'gameOver') {
      li.classList.add('drawer');
      li.append(el('div', 'badge', 'drawing'));
    }
    list.append(li);
  }

  // Drawing tools and chat box
  $('#tools').hidden = !(drawing && amDrawer());
  $('#canvas').classList.toggle('drawable', drawing && amDrawer());
  const input = $('#chatInput');
  input.disabled = drawing && amDrawer();
  input.placeholder = !drawing ? 'Chat with everyone…'
    : amDrawer() ? "You're drawing!"
    : self.guessed ? 'Chat with others who guessed it…'
    : 'Type your guess here…';

  renderOverlay(drawerName);
  tick();
}

function renderWord(node, text, showLengths) {
  for (const ch of text) {
    if (ch === ' ') node.append(el('span', 'gap'));
    else node.append(el('span', ch === '_' ? 'blank' : 'letter', ch === '_' ? '' : ch));
  }
  if (showLengths) {
    const lengths = text.split(' ').map(w => w.length).join(' + ');
    node.append(el('span', 'lengths', lengths));
  }
}

function renderOverlay(drawerName) {
  const overlay = $('#overlay');
  overlay.replaceChildren();
  overlay.hidden = S.phase === 'drawing';
  const box = el('div', 'overlayBox');
  overlay.append(box);

  if (S.phase === 'choosing') {
    if (amDrawer()) {
      box.append(el('h2', null, 'Your turn! Pick a word to draw'));
      const row = el('div', 'choices');
      (S.choices || []).forEach((word, i) => {
        const btn = el('button', 'btn choice', word);
        btn.type = 'button';
        btn.onclick = () => send({ t: 'pick', i });
        row.append(btn);
      });
      box.append(row);
    } else {
      const drawer = playerById(S.drawerId);
      if (drawer) box.append(avatarNode(drawer.avatar, 'large'));
      box.append(el('h2', null, `${drawerName} is choosing a word…`));
    }
  } else if (S.phase === 'turnEnd') {
    const r = S.result;
    const title = r.reason === 'all' ? 'Everyone guessed it!'
      : r.reason === 'left' ? 'The drawer left' : "Time's up!";
    box.append(el('h2', null, title));
    const reveal = el('p', 'reveal', 'The word was ');
    reveal.append(el('b', null, r.word));
    box.append(reveal);
    const gains = el('ul', 'gains');
    const sorted = [...S.players].sort((a, b) => (r.gains[b.id] || 0) - (r.gains[a.id] || 0));
    for (const p of sorted) {
      const gain = r.gains[p.id] || 0;
      const li = el('li', gain ? 'plus' : 'zero');
      li.append(el('span', null, p.name), el('b', null, gain ? '+' + gain : '0'));
      gains.append(li);
    }
    box.append(gains);
  } else if (S.phase === 'gameOver') {
    box.append(el('h2', null, 'Game over!'));
    const ranked = [...S.players].sort((a, b) => b.score - a.score);
    const board = el('ol', 'leaderboard');
    ranked.forEach((p, i) => {
      const place = ranked.findIndex(q => q.score === p.score) + 1;
      const li = el('li', place === 1 ? 'winner' : '');
      li.append(el('span', 'place', String(place)), avatarNode(p.avatar),
        el('span', 'name', p.name), el('b', null, p.score + ' pts'));
      board.append(li);
    });
    box.append(board);
    if (amHost()) {
      const btn = el('button', 'btn primary big', 'Back to lobby');
      btn.type = 'button';
      btn.onclick = () => send({ t: 'again' });
      box.append(btn);
    } else {
      const host = playerById(S.hostId);
      box.append(el('p', 'muted', `Waiting for ${host ? host.name : 'the host'} to start a new game…`));
    }
  }
}

// ─────────────────────────── Timer ───────────────────────────

let deadline = 0;

function tick() {
  if (!S) return;
  const timed = S.phase === 'choosing' || S.phase === 'drawing';
  const left = timed ? Math.max(0, deadline - performance.now()) : 0;
  const timer = $('#timer');
  timer.textContent = timed ? Math.ceil(left / 1000) : '';
  timer.classList.toggle('idle', !timed);
  timer.classList.toggle('urgent', S.phase === 'drawing' && left <= 10000);
  $('#timebarFill').style.width = (timed && S.timeTotal ? left / S.timeTotal * 100 : 0) + '%';
}
setInterval(tick, 200);

// ─────────────────────────── Chat ───────────────────────────

function addChat(m) {
  const log = $('#chatLog');
  const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
  const row = el('div', 'msg ' + (m.kind || ''));
  if (m.name) row.append(el('b', null, m.name + ': '));
  row.append(document.createTextNode(m.text));
  log.append(row);
  while (log.childElementCount > 200) log.firstElementChild.remove();
  if (atBottom) log.scrollTop = log.scrollHeight;
}

// ─────────────────────────── Canvas ───────────────────────────

const canvas = $('#canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const COLORS = ['#000000', '#636e72', '#b2bec3', '#ffffff', '#d63031', '#ff7675', '#e17055',
                '#fdcb6e', '#ffeaa7', '#00b894', '#55efc4', '#0984e3', '#74b9ff', '#273c9e',
                '#6c5ce7', '#a29bfe', '#e84393', '#fd79a8', '#8d5524', '#e0ac69'];
const SIZES = [4, 10, 20, 36];

let strokes = [];       // everything drawn this turn, in order
let current = null;     // stroke being drawn right now by this player
let pending = [];       // points of `current` not yet sent to the server
let strokeSeq = Math.floor(Math.random() * 1e9);
let activePointer = null;
let tool = 'pen', color = COLORS[0], size = SIZES[1];

function resetCanvas() {
  strokes = [];
  current = null;
  pending = [];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
}

function redraw() {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  for (const op of strokes) {
    if (op.k === 'f') floodFill(op.x, op.y, op.c);
    else paint(op, 0);
  }
}

// Draw a stroke's points starting at index `from` (0 = the whole stroke).
function paint(op, from) {
  const p = op.p;
  ctx.strokeStyle = ctx.fillStyle = op.c;
  ctx.lineWidth = op.w;
  ctx.lineCap = ctx.lineJoin = 'round';
  if (from < 2) {
    ctx.beginPath();
    ctx.arc(p[0], p[1], op.w / 2, 0, Math.PI * 2);
    ctx.fill();
    from = 2;
  }
  if (p.length <= from) return;
  ctx.beginPath();
  ctx.moveTo(p[from - 2], p[from - 1]);
  for (let i = from; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  ctx.stroke();
}

function floodFill(x, y, hex) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const image = ctx.getImageData(0, 0, W, H);
  const d = image.data;
  const fr = parseInt(hex.slice(1, 3), 16), fg = parseInt(hex.slice(3, 5), 16), fb = parseInt(hex.slice(5, 7), 16);
  const start = y * W + x;
  const tr = d[start * 4], tg = d[start * 4 + 1], tb = d[start * 4 + 2];
  if (tr === fr && tg === fg && tb === fb) return;

  // Tolerance lets the fill run into the soft anti-aliased edge of strokes.
  const seen = new Uint8Array(W * H);
  const ok = q => {
    if (seen[q]) return false;
    const i = q * 4;
    return Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) <= 96;
  };
  const stack = [start];
  while (stack.length) {
    const q0 = stack.pop();
    if (!ok(q0)) continue;
    const rowStart = Math.floor(q0 / W) * W;
    let left = q0, right = q0;
    while (left > rowStart && ok(left - 1)) left--;
    while (right < rowStart + W - 1 && ok(right + 1)) right++;
    for (let q = left; q <= right; q++) {
      seen[q] = 1;
      const i = q * 4;
      d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255;
      if (q >= W && ok(q - W)) stack.push(q - W);
      if (q < W * H - W && ok(q + W)) stack.push(q + W);
    }
  }
  ctx.putImageData(image, 0, 0);
}

const canDraw = () => S && S.phase === 'drawing' && amDrawer();

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return [
    Math.round((e.clientX - rect.left) / rect.width * W),
    Math.round((e.clientY - rect.top) / rect.height * H),
  ];
}

function flush() {
  if (!current || !pending.length) return;
  for (let i = 0; i < pending.length; i += 400) {
    send({ t: 'draw', id: current.id, c: current.c, w: current.w, p: pending.slice(i, i + 400) });
  }
  pending = [];
}
setInterval(flush, 45);

function addPoint(e) {
  const [x, y] = canvasPoint(e);
  const p = current.p;
  if (p[p.length - 2] === x && p[p.length - 1] === y) return;
  p.push(x, y);
  pending.push(x, y);
  paint(current, p.length - 2);
}

canvas.addEventListener('pointerdown', e => {
  if (!canDraw() || activePointer !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
  e.preventDefault();
  const [x, y] = canvasPoint(e);
  if (tool === 'fill') {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    strokes.push({ k: 'f', x, y, c: color });
    floodFill(x, y, color);
    send({ t: 'fill', x, y, c: color });
    return;
  }
  activePointer = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  const erasing = tool === 'eraser';
  current = { id: ++strokeSeq, c: erasing ? '#ffffff' : color, w: erasing ? size * 2 : size, p: [x, y] };
  strokes.push(current);
  pending = [x, y];
  paint(current, 0);
});

canvas.addEventListener('pointermove', e => {
  if (!current || e.pointerId !== activePointer) return;
  e.preventDefault();
  const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  if (events.length) events.forEach(addPoint); else addPoint(e);
});

function endStroke(e) {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  flush();
  current = null;
}
canvas.addEventListener('pointerup', endStroke);
canvas.addEventListener('pointercancel', endStroke);

function setupTools() {
  const colors = $('#colors');
  for (const c of COLORS) {
    const btn = el('button', 'swatch');
    btn.type = 'button';
    btn.style.background = c;
    btn.dataset.color = c;
    btn.setAttribute('aria-label', 'Colour ' + c);
    btn.onclick = () => {
      color = c;
      if (tool === 'eraser') tool = 'pen';
      refreshTools();
    };
    colors.append(btn);
  }
  const sizes = $('#sizes');
  for (const s of SIZES) {
    const btn = el('button', 'sizeBtn');
    btn.type = 'button';
    btn.dataset.size = s;
    btn.setAttribute('aria-label', 'Brush size ' + s);
    const blob = el('span');
    blob.style.width = blob.style.height = Math.max(4, s * 0.6) + 'px';
    btn.append(blob);
    btn.onclick = () => { size = s; refreshTools(); };
    sizes.append(btn);
  }
  for (const btn of document.querySelectorAll('.tool[data-tool]')) {
    btn.onclick = () => { tool = btn.dataset.tool; refreshTools(); };
  }
  $('#undoBtn').onclick = () => {
    if (!canDraw() || !strokes.length) return;
    flush();
    current = null;
    strokes.pop();
    redraw();
    send({ t: 'undo' });
  };
  $('#clearBtn').onclick = () => {
    if (!canDraw()) return;
    resetCanvas();
    send({ t: 'clear' });
  };
  refreshTools();
}

function refreshTools() {
  for (const btn of document.querySelectorAll('.swatch')) {
    btn.classList.toggle('on', btn.dataset.color === color && tool !== 'eraser');
  }
  for (const btn of document.querySelectorAll('.sizeBtn')) {
    btn.classList.toggle('on', Number(btn.dataset.size) === size);
  }
  for (const btn of document.querySelectorAll('.tool[data-tool]')) {
    btn.classList.toggle('on', btn.dataset.tool === tool);
  }
}

// ─────────────────────────── Wiring ───────────────────────────

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  // Clipboard API needs https; fall back for plain http on a local network.
  const input = $('#inviteLink');
  input.focus();
  input.select();
  const ok = document.execCommand('copy');
  input.blur();
  return ok ? Promise.resolve() : Promise.reject(new Error('copy failed'));
}

function setupUI() {
  const urlRoom = (new URLSearchParams(location.search).get('room') || '').toUpperCase().slice(0, 4);
  const codeInput = $('#codeInput');

  $('#createBtn').onclick = () => { homeError(''); connect(null); };
  $('#joinForm').onsubmit = e => {
    e.preventDefault();
    const code = codeInput.value.trim().toUpperCase();
    if (code.length !== 4) return homeError('Room codes are 4 letters long.');
    homeError('');
    connect(code);
  };
  codeInput.oninput = () => { codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z]/g, ''); };

  if (urlRoom) {
    const btn = $('#joinLinkBtn');
    btn.textContent = 'Join room ' + urlRoom;
    btn.hidden = false;
    btn.onclick = () => { homeError(''); connect(urlRoom); };
    $('#createBtn').classList.remove('primary');
    codeInput.value = urlRoom;
  }

  for (const btn of document.querySelectorAll('.leaveBtn')) {
    btn.onclick = () => {
      if (S && S.phase !== 'lobby' && S.phase !== 'gameOver' && !confirm('Leave the game?')) return;
      send({ t: 'leave' });
      leaveLocal();
    };
  }

  $('#copyBtn').onclick = () => {
    copyText($('#inviteLink').value).then(
      () => toast('Invite link copied!'),
      () => toast('Could not copy. Select the link and copy it manually.'));
  };
  $('#inviteLink').onfocus = e => e.target.select();

  for (const select of document.querySelectorAll('#settings select')) {
    select.onchange = () => {
      const value = 'num' in select.dataset ? Number(select.value) : select.value;
      send({ t: 'settings', settings: { [select.dataset.k]: value } });
    };
  }
  $('#startBtn').onclick = () => send({ t: 'start' });

  $('#chatForm').onsubmit = e => {
    e.preventDefault();
    const input = $('#chatInput');
    const text = input.value.trim();
    if (text) send({ t: 'chat', text });
    input.value = '';
  };

  // Phones drop the connection while the tab sleeps; come back quickly on wake.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && session && (!ws || ws.readyState > 1)) connect(session.room);
  });

  // Reloading the page inside a room puts you straight back in your seat.
  const saved = loadSession();
  if (saved && saved.room && saved.room === urlRoom) {
    session = saved;
    connect(saved.room);
  }
}

setupProfile();
setupTools();
resetCanvas();
setupUI();
})();
