(() => {
  'use strict';

  const socket = io();

  // ==============================
  // ELEMEN DOM
  // ==============================
  const screens = {
    home: document.getElementById('screen-home'),
    lobby: document.getElementById('screen-lobby'),
    game: document.getElementById('screen-game'),
  };

  const inputName = document.getElementById('input-name');
  const inputCode = document.getElementById('input-code');
  const btnCreate = document.getElementById('btn-create');
  const btnCreateBot = document.getElementById('btn-create-bot');
  const btnJoin = document.getElementById('btn-join');
  const homeError = document.getElementById('home-error');

  const lobbyCode = document.getElementById('lobby-code');
  const btnCopyCode = document.getElementById('btn-copy-code');
  const lobbyCount = document.getElementById('lobby-count');
  const lobbyMax = document.getElementById('lobby-max');
  const playerCountOptions = document.getElementById('player-count-options');
  const mapOptions = document.getElementById('map-options');
  const difficultyOptions = document.getElementById('difficulty-options');
  const difficultyDesc = document.getElementById('difficulty-desc');
  const btnSeekMinus = document.getElementById('btn-seek-minus');
  const btnSeekPlus = document.getElementById('btn-seek-plus');
  const seekDurationLabel = document.getElementById('seek-duration-label');
  const toggleBots = document.getElementById('toggle-bots');
  const lobbyPlayers = document.getElementById('lobby-players');
  const lobbyChatList = document.getElementById('lobby-chat-list');
  const inputChat = document.getElementById('input-chat');
  const btnSendChat = document.getElementById('btn-send-chat');
  const btnStart = document.getElementById('btn-start');
  const lobbyWaitMsg = document.getElementById('lobby-wait-msg');
  const btnLeaveLobby = document.getElementById('btn-leave-lobby');

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const minimapCanvas = document.getElementById('minimap-canvas');
  const minimapCtx = minimapCanvas.getContext('2d');
  const btnResetCam = document.getElementById('btn-reset-cam');

  const hudRolePill = document.getElementById('hud-role-pill');
  const hudRole = document.getElementById('hud-role');
  const hudPhase = document.getElementById('hud-phase');
  const hudTimer = document.getElementById('hud-timer');
  const hudHiders = document.getElementById('hud-hiders');
  const btnMute = document.getElementById('btn-mute');
  const proximityPill = document.getElementById('proximity-pill');
  const proximityIcon = document.getElementById('proximity-icon');
  const proximityText = document.getElementById('proximity-text');
  const toastContainer = document.getElementById('toast-container');
  const spectatorBanner = document.getElementById('spectator-banner');

  const seekerBlindOverlay = document.getElementById('seeker-blind-overlay');
  const blindCountdown = document.getElementById('blind-countdown');
  const desktopActionText = document.getElementById('desktop-action-text');
  const desktopDecoyCount = document.getElementById('desktop-decoy-count');
  const emoteBar = document.getElementById('emote-bar');

  const joystickZone = document.getElementById('joystick-zone');
  const joystickKnob = document.getElementById('joystick-knob');
  const btnDoor = document.getElementById('btn-door');
  const btnDecoy = document.getElementById('btn-decoy');
  const btnAction = document.getElementById('btn-action');
  const btnActionLabel = document.getElementById('btn-action-label');
  const btnActionSub = document.getElementById('btn-action-sub');

  const resultsOverlay = document.getElementById('results-overlay');
  const resultsRoundBadge = document.getElementById('results-round-badge');
  const resultsTitle = document.getElementById('results-title');
  const resultsReason = document.getElementById('results-reason');
  const scoreboardBody = document.getElementById('scoreboard-body');
  const btnPlayAgain = document.getElementById('btn-play-again');
  const resultsWaitMsg = document.getElementById('results-wait-msg');

  // ==============================
  // AUDIO (WEB AUDIO API)
  // ==============================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      btnMute.textContent = this.muted ? '🔇' : '🔊';
    }

    tone(freq, duration, type = 'sine', volume = 0.14, delay = 0) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playTick(urgent = false) {
      this.tone(urgent ? 880 : 620, 0.07, 'triangle', urgent ? 0.12 : 0.06);
    }

    playPhaseSeek() {
      this.tone(440, 0.16, 'sawtooth', 0.1, 0);
      this.tone(587, 0.24, 'sawtooth', 0.12, 0.12);
    }

    playHideEnter() {
      this.tone(240, 0.08, 'triangle', 0.14, 0);
      this.tone(170, 0.11, 'sine', 0.14, 0.05);
    }

    playHideExit() {
      this.tone(220, 0.07, 'sine', 0.12, 0);
      this.tone(360, 0.1, 'triangle', 0.12, 0.05);
    }

    playCatchSwing() {
      this.tone(320, 0.08, 'sine', 0.09, 0);
      this.tone(210, 0.09, 'sine', 0.07, 0.04);
    }

    playCaught() {
      this.tone(520, 0.1, 'square', 0.12, 0);
      this.tone(330, 0.18, 'sawtooth', 0.14, 0.08);
      this.tone(220, 0.25, 'sawtooth', 0.14, 0.18);
    }

    playSpotted() {
      this.tone(740, 0.09, 'sawtooth', 0.14, 0);
      this.tone(587, 0.14, 'sawtooth', 0.14, 0.08);
    }

    playWin() {
      this.tone(523.25, 0.12, 'triangle', 0.14, 0);
      this.tone(659.25, 0.12, 'triangle', 0.14, 0.1);
      this.tone(783.99, 0.14, 'triangle', 0.15, 0.2);
      this.tone(1046.5, 0.28, 'triangle', 0.16, 0.32);
    }

    playLose() {
      this.tone(392, 0.15, 'triangle', 0.12, 0);
      this.tone(349.23, 0.15, 'triangle', 0.12, 0.14);
      this.tone(293.66, 0.28, 'triangle', 0.13, 0.28);
    }

    playHeartbeat(level) {
      if (this.muted || !this.ctx || level <= 0) return;
      const vol = level === 3 ? 0.22 : level === 2 ? 0.14 : 0.08;
      // "Lub-dub" detak jantung lembut frekuensi rendah
      this.tone(68, 0.09, 'sine', vol, 0);
      this.tone(54, 0.12, 'sine', vol * 0.78, 0.13);
    }

    playDoor(open) {
      this.tone(open ? 280 : 180, 0.09, 'triangle', 0.12, 0);
      this.tone(open ? 380 : 130, 0.1, 'sine', 0.1, 0.05);
    }

    playDecoy() {
      this.tone(520, 0.08, 'sine', 0.12, 0);
      this.tone(680, 0.1, 'sine', 0.1, 0.08);
    }
  }

  const sfx = new SoundEngine();

  // ==============================
  // STATE KLIEN
  // ==============================
  const INTERP_DELAY_MS = 65;
  const HIDE_INTERACT_RADIUS = 58;
  const CATCH_RADIUS = 66;

  let selfId = null;
  let currentRoom = null;
  let gameMap = null;
  let currentMapId = 'rumah';
  let visionRadius = 235;

  let snapshots = []; // { recvAt, state }
  let latestState = null;
  let lastCountdownSecond = null;
  let lastHeartbeatAt = 0;

  // Efek visual sementara (swing gelombang pencari, umpan, emote & partikel)
  const pulses = []; // { x, y, createdAt }
  const decoyPulses = []; // { x, y, createdAt }
  const activeEmotes = new Map(); // playerId -> { emoji, expiresAt }
  let doorStates = {}; // doorId -> boolean (true = terbuka)
  const dustParticles = []; // { x, y, vx, vy, r, born, life }
  const fireflies = Array.from({ length: 14 }, (_, i) => ({
    x: 560 + ((i * 97) % 480),
    y: 745 + ((i * 61) % 300),
    phase: i * 1.3,
    speed: 0.7 + (i % 4) * 0.25,
  }));

  // Arah pandang & animasi jalan pemain
  const facingMap = new Map(); // id -> { dx, dy }
  const prevPosMap = new Map(); // id -> { x, y }
  const walkPhaseMap = new Map(); // id -> { phase, speed }

  // Kamera & penggeseran bebas (panning)
  const camera = { x: 800, y: 550, zoom: 1 };
  const panOffset = { x: 0, y: 0 };
  let isMousePanning = false;
  let panLastClient = { x: 0, y: 0 };
  let panTouchId = null;
  let isMinimapDragging = false;

  // Input keyboard & joystick
  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
  };
  let joyInput = { x: 0, y: 0 };
  let lastSentInput = { x: 0, y: 0 };
  let joystickTouchId = null;

  // ==============================
  // NAVIGASI LAYAR & HELPER UI
  // ==============================
  function showScreen(name) {
    Object.values(screens).forEach((el) => el.classList.remove('active'));
    screens[name].classList.add('active');
  }

  function showToast(message, duration = 2800) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    toastContainer.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, duration);
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function renderLobby(room) {
    currentRoom = room;
    lobbyCode.textContent = room.code;
    lobbyCount.textContent = room.players.length;
    lobbyMax.textContent = room.targetPlayers || 8;

    const amHost = room.hostId === selfId;
    const humanCount = room.players.filter((p) => !p.isBot).length;

    toggleBots.checked = Boolean(room.useBots);
    toggleBots.disabled = !amHost;

    const seekSec = room.seekDuration || 90;
    seekDurationLabel.textContent = `${seekSec} detik`;
    btnSeekMinus.disabled = !amHost || seekSec <= 30;
    btnSeekPlus.disabled = !amHost || seekSec >= 300;

    const mapId = room.mapId || 'rumah';
    mapOptions.querySelectorAll('.map-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.map === mapId);
      btn.disabled = !amHost;
    });

    const diff = room.difficulty || 'sedang';
    const diffLabels = {
      mudah: 'Sembunyi 20d • Jarak pandang pencari sempit • Penyembunyi lebih lincah',
      sedang: 'Sembunyi 15d • Jarak pandang sedang • Kecepatan seimbang',
      sulit: 'Sembunyi 10d • Jarak pandang luas • Pencari sangat cepat',
    };
    difficultyDesc.textContent = diffLabels[diff] || diffLabels.sedang;
    difficultyOptions.querySelectorAll('.diff-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.diff === diff);
      btn.disabled = !amHost;
    });

    const countBtns = playerCountOptions.querySelectorAll('.count-pill');
    countBtns.forEach((btn) => {
      const n = Number(btn.dataset.count);
      btn.classList.toggle('active', n === (room.targetPlayers || 8));
      btn.disabled = !amHost || n < humanCount;
    });

    lobbyPlayers.innerHTML = '';
    for (const p of room.players) {
      const li = document.createElement('li');
      li.className = 'player-item';
      const isMe = p.id === selfId;
      const badge = p.isHost
        ? '<span class="host-badge">HOST</span>'
        : p.isBot
        ? '<span class="bot-badge">KOMPUTER</span>'
        : '';

      li.innerHTML = `
        <div class="player-item-left">
          <span class="color-dot" style="background:${p.color}"></span>
          <span>${escapeHtml(p.name)}${isMe ? ' (Kamu)' : ''}</span>
        </div>
        ${badge}
      `;
      lobbyPlayers.appendChild(li);
    }

    if (amHost) {
      btnStart.classList.remove('hidden');
      btnStart.disabled = room.players.length < 2;
      btnStart.textContent =
        room.players.length < 2
          ? 'Butuh 2+ Pemain / Aktifkan Bot'
          : `Mulai Permainan (${room.players.length} Pemain)`;
      lobbyWaitMsg.classList.add('hidden');
    } else {
      btnStart.classList.add('hidden');
      lobbyWaitMsg.classList.remove('hidden');
    }

    // Perbarui tombol Main Lagi jika sedang di layar hasil
    if (!resultsOverlay.classList.contains('hidden')) {
      if (amHost) {
        btnPlayAgain.classList.remove('hidden');
        btnPlayAgain.disabled = room.players.length < 2;
        resultsWaitMsg.classList.add('hidden');
      } else {
        btnPlayAgain.classList.add('hidden');
        resultsWaitMsg.classList.remove('hidden');
      }
    }
  }

  // ==============================
  // EVENT UI LOBBY / HOME
  // ==============================
  const savedName = localStorage.getItem('petak_umpet_name');
  if (savedName) {
    inputName.value = savedName;
  }

  function getEnteredName() {
    const name = inputName.value.trim();
    if (!name) {
      homeError.textContent = 'Masukkan nama pemain terlebih dahulu.';
      inputName.focus();
      return null;
    }
    localStorage.setItem('petak_umpet_name', name);
    homeError.textContent = '';
    return name;
  }

  function createNewRoom(useBots) {
    sfx.unlock();
    const name = getEnteredName();
    if (!name) return;

    btnCreate.disabled = true;
    btnCreateBot.disabled = true;
    socket.emit(
      'room:create',
      { name, useBots, targetPlayers: useBots ? 4 : 8 },
      (res) => {
        btnCreate.disabled = false;
        btnCreateBot.disabled = false;
        if (!res || !res.ok) {
          homeError.textContent = (res && res.error) || 'Gagal membuat room.';
          return;
        }
        selfId = res.playerId;
        gameMap = res.map;
        renderLobby(res.room);
        showScreen('lobby');
      }
    );
  }

  btnCreate.addEventListener('click', () => createNewRoom(false));
  btnCreateBot.addEventListener('click', () => createNewRoom(true));

  playerCountOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.count-pill');
    if (!btn || btn.disabled) return;
    const count = Number(btn.dataset.count);
    socket.emit('room:settings', { targetPlayers: count });
  });

  mapOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.map-pill');
    if (!btn || btn.disabled) return;
    socket.emit('room:settings', { mapId: btn.dataset.map });
  });

  difficultyOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.diff-pill');
    if (!btn || btn.disabled) return;
    socket.emit('room:settings', { difficulty: btn.dataset.diff });
  });

  toggleBots.addEventListener('change', () => {
    socket.emit('room:settings', { useBots: toggleBots.checked });
  });

  btnSeekMinus.addEventListener('click', () => {
    if (!currentRoom || currentRoom.hostId !== selfId) return;
    const next = Math.max(30, (currentRoom.seekDuration || 90) - 15);
    socket.emit('room:settings', { seekDuration: next });
  });

  btnSeekPlus.addEventListener('click', () => {
    if (!currentRoom || currentRoom.hostId !== selfId) return;
    const next = Math.min(300, (currentRoom.seekDuration || 90) + 15);
    socket.emit('room:settings', { seekDuration: next });
  });

  btnJoin.addEventListener('click', () => {
    sfx.unlock();
    const name = getEnteredName();
    if (!name) return;

    const code = inputCode.value.trim().toUpperCase();
    if (code.length !== 4) {
      homeError.textContent = 'Masukkan kode room 4 huruf.';
      inputCode.focus();
      return;
    }

    btnJoin.disabled = true;
    socket.emit('room:join', { name, code }, (res) => {
      btnJoin.disabled = false;
      if (!res || !res.ok) {
        homeError.textContent = (res && res.error) || 'Gagal bergabung ke room.';
        return;
      }
      selfId = res.playerId;
      gameMap = res.map;
      renderLobby(res.room);
      showScreen('lobby');
    });
  });

  inputCode.addEventListener('input', () => {
    inputCode.value = inputCode.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  });

  inputCode.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') btnJoin.click();
  });

  inputName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      if (inputCode.value.trim().length === 4) btnJoin.click();
      else btnCreate.click();
    }
  });

  btnCopyCode.addEventListener('click', async () => {
    if (!currentRoom) return;
    try {
      await navigator.clipboard.writeText(currentRoom.code);
      btnCopyCode.textContent = 'Tersalin!';
      setTimeout(() => (btnCopyCode.textContent = 'Salin'), 1500);
    } catch {
      btnCopyCode.textContent = currentRoom.code;
    }
  });

  btnStart.addEventListener('click', () => {
    sfx.unlock();
    socket.emit('game:start');
  });

  btnPlayAgain.addEventListener('click', () => {
    sfx.unlock();
    socket.emit('game:start');
  });

  btnLeaveLobby.addEventListener('click', () => {
    window.location.reload();
  });

  btnMute.addEventListener('click', () => {
    sfx.unlock();
    sfx.toggleMute();
  });

  function sendLobbyChat() {
    const text = inputChat.value.trim();
    if (!text) return;
    socket.emit('room:chat', { text });
    inputChat.value = '';
  }

  btnSendChat.addEventListener('click', sendLobbyChat);
  inputChat.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendLobbyChat();
  });

  emoteBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.emote-btn');
    if (!btn) return;
    sfx.unlock();
    socket.emit('player:emote', { emoji: btn.dataset.emoji });
  });

  btnDoor.addEventListener('click', () => {
    sfx.unlock();
    socket.emit('player:door');
  });

  btnDecoy.addEventListener('click', () => {
    sfx.unlock();
    socket.emit('player:decoy');
  });

  // ==============================
  // EVENT SOCKET.IO
  // ==============================
  socket.on('room:update', (room) => {
    renderLobby(room);
  });

  socket.on('room:notice', (msg) => {
    showToast(msg);
  });

  socket.on('game:started', (info) => {
    if (info.map) gameMap = info.map;
    currentMapId = info.mapId || 'rumah';
    visionRadius = info.visionRadius || 235;
    snapshots = [];
    latestState = null;
    lastCountdownSecond = null;
    pulses.length = 0;
    decoyPulses.length = 0;
    activeEmotes.clear();
    doorStates = info.doorStates || {};
    resultsOverlay.classList.add('hidden');
    spectatorBanner.classList.add('hidden');
    panOffset.x = 0;
    panOffset.y = 0;
    btnResetCam.classList.add('hidden');
    showScreen('game');
    resizeCanvas();

    const amSeeker = info.seekerId === selfId;
    showToast(
      amSeeker
        ? `Ronde ${info.round}: Kamu jadi PENCARI!`
        : `Ronde ${info.round}: Kamu jadi PENYEMBUNYI! Cepat sembunyi!`,
      3200
    );
  });

  socket.on('game:phaseChange', (data) => {
    if (data.phase === 'seeking') {
      sfx.playPhaseSeek();
      showToast('Waktu sembunyi habis! Pencari mulai mencari!', 3000);
    }
  });

  socket.on('game:seekerAction', (data) => {
    pulses.push({ x: data.x, y: data.y, createdAt: performance.now() });
    if (latestState && latestState.selfRole === 'seeker') {
      sfx.playCatchSwing();
    }
  });

  socket.on('game:caught', (data) => {
    sfx.playCaught();
    showToast(`${data.caughtName} tertangkap oleh ${data.seekerName}!`, 3000);
  });

  socket.on('game:spotted', (data) => {
    sfx.playSpotted();
    showToast(
      data.spottedId === selfId
        ? 'Ketahuan oleh Pencari! Kamu tidak bisa lari!'
        : `${data.spottedName} terlihat oleh Pencari dan tidak bisa lari!`,
      2600
    );
  });

  socket.on('game:sfx', ({ type }) => {
    if (type === 'hide_enter') sfx.playHideEnter();
    else if (type === 'hide_exit') sfx.playHideExit();
    else if (type === 'door_open') sfx.playDoor(true);
    else if (type === 'door_close') sfx.playDoor(false);
    else if (type === 'decoy') sfx.playDecoy();
  });

  socket.on('game:doors', (states) => {
    doorStates = states || {};
  });

  socket.on('game:decoy', (data) => {
    decoyPulses.push({ x: data.x, y: data.y, createdAt: performance.now() });
  });

  socket.on('game:emote', ({ playerId, emoji }) => {
    activeEmotes.set(playerId, { emoji, expiresAt: performance.now() + 2400 });
  });

  socket.on('room:chat', ({ senderName, color, text }) => {
    const div = document.createElement('div');
    div.className = 'chat-msg';
    div.innerHTML = `<strong style="color:${color}">${escapeHtml(senderName)}:</strong> ${escapeHtml(text)}`;
    lobbyChatList.appendChild(div);
    lobbyChatList.scrollTop = lobbyChatList.scrollHeight;
  });

  socket.on('game:state', (state) => {
    const now = performance.now();
    snapshots.push({ recvAt: now, state });
    if (snapshots.length > 12) {
      snapshots.shift();
    }
    latestState = state;
    updateHudFromState(state);
  });

  socket.on('game:ended', (data) => {
    seekerBlindOverlay.classList.add('hidden');
    spectatorBanner.classList.add('hidden');
    proximityPill.classList.add('hidden');

    const amSeeker = latestState && latestState.selfRole === 'seeker';
    const didWin =
      (data.winner === 'seeker' && amSeeker) ||
      (data.winner === 'hiders' && !amSeeker);
    if (didWin) sfx.playWin();
    else sfx.playLose();

    resultsRoundBadge.textContent = `RONDE ${data.round} SELESAI`;
    resultsTitle.textContent =
      data.winner === 'seeker' ? 'Pencari Menang!' : 'Penyembunyi Menang!';
    resultsReason.textContent = data.reason;

    scoreboardBody.innerHTML = '';
    for (const row of data.scoreboard) {
      const tr = document.createElement('tr');
      const roleText = row.role === 'seeker' ? 'Pencari' : 'Penyembunyi';
      const statusText =
        row.role === 'seeker'
          ? 'Aktif'
          : row.caught
          ? 'Tertangkap'
          : 'Selamat';

      tr.innerHTML = `
        <td>
          <div class="score-player">
            <span class="color-dot" style="background:${row.color}"></span>
            <span>${escapeHtml(row.name)}${row.id === selfId ? ' (Kamu)' : ''}${row.isBot ? ' 🤖' : ''}</span>
          </div>
        </td>
        <td>${roleText}</td>
        <td>${statusText}</td>
        <td>
          <strong>${row.score}</strong>
          ${row.roundPoints > 0 ? `<span class="plus-pts">+${row.roundPoints}</span>` : ''}
        </td>
      `;
      scoreboardBody.appendChild(tr);
    }

    const amHost = data.hostId === selfId;
    if (amHost) {
      btnPlayAgain.classList.remove('hidden');
      btnPlayAgain.disabled = currentRoom && currentRoom.players.length < 2;
      resultsWaitMsg.classList.add('hidden');
    } else {
      btnPlayAgain.classList.add('hidden');
      resultsWaitMsg.classList.remove('hidden');
    }

    resultsOverlay.classList.remove('hidden');
  });

  socket.on('game:aborted', ({ reason }) => {
    seekerBlindOverlay.classList.add('hidden');
    resultsOverlay.classList.add('hidden');
    spectatorBanner.classList.add('hidden');
    proximityPill.classList.add('hidden');
    showScreen('lobby');
    showToast(reason, 3500);
  });

  socket.on('disconnect', () => {
    showToast('Koneksi ke server terputus...', 4000);
  });

  // ==============================
  // HUD UPDATE
  // ==============================
  function updateHudFromState(state) {
    // Peran
    hudRolePill.classList.remove('is-seeker', 'is-hider', 'is-caught');
    if (state.selfRole === 'seeker') {
      hudRole.textContent = 'PENCARI';
      hudRolePill.classList.add('is-seeker');
      desktopActionText.textContent = 'Tangkap';
      btnActionLabel.textContent = 'TANGKAP';
      btnActionSub.textContent = '';
      btnAction.classList.remove('is-cooldown');
    } else if (state.selfCaught) {
      hudRole.textContent = 'TERTANGKAP';
      hudRolePill.classList.add('is-caught');
      desktopActionText.textContent = 'Menonton';
      btnActionLabel.textContent = 'PENONTON';
      btnActionSub.textContent = '';
      btnAction.classList.add('is-cooldown');
    } else if (state.selfSpotted) {
      hudRole.textContent = 'KETAHUAN!';
      hudRolePill.classList.add('is-seeker');
      desktopActionText.textContent = 'Terkunci';
      btnActionLabel.textContent = 'TERKUNCI';
      btnActionSub.textContent = '';
      btnAction.classList.add('is-cooldown');
    } else {
      hudRole.textContent = state.selfHiding ? 'BERSEMBUNYI' : 'PENYEMBUNYI';
      hudRolePill.classList.add('is-hider');
      desktopActionText.textContent = state.selfHiding ? 'Keluar' : 'Sembunyi';
      btnActionLabel.textContent = state.selfHiding ? 'KELUAR' : 'SEMBUNYI';

      if (state.hideCooldownLeftMs > 0) {
        const sec = (state.hideCooldownLeftMs / 1000).toFixed(1);
        btnActionSub.textContent = `${sec}d`;
        btnAction.classList.add('is-cooldown');
      } else {
        btnActionSub.textContent = '';
        btnAction.classList.remove('is-cooldown');
      }
    }

    // Fase & Timer
    hudPhase.textContent = state.phase === 'hiding' ? 'SEMBUNYI' : 'MENCARI';
    hudTimer.textContent = `${state.timeLeft}d`;

    if (state.timeLeft !== lastCountdownSecond) {
      lastCountdownSecond = state.timeLeft;
      if (state.timeLeft > 0 && state.timeLeft <= 5) {
        sfx.playTick(true);
      } else if (state.phase === 'hiding' && state.timeLeft > 5) {
        sfx.playTick(false);
      }
    }

    // Sisa penyembunyi & umpan
    hudHiders.textContent = `${state.remainingHiders}/${state.totalHiders}`;
    const decoysLeft = state.selfDecoysLeft || 0;
    desktopDecoyCount.textContent = decoysLeft;
    btnDecoy.textContent = `🔊 Umpan (${decoysLeft})`;
    btnDecoy.disabled =
      state.selfRole !== 'hider' ||
      state.phase !== 'seeking' ||
      state.selfCaught ||
      state.selfSpotted ||
      decoysLeft <= 0;
    btnDoor.disabled = state.selfCaught || state.selfSpotted || state.selfHiding;

    // Overlay gelap pencari saat fase sembunyi
    if (state.phase === 'hiding' && state.selfRole === 'seeker') {
      seekerBlindOverlay.classList.remove('hidden');
      blindCountdown.textContent = state.timeLeft;
    } else {
      seekerBlindOverlay.classList.add('hidden');
    }

    // Banner penonton / ketahuan
    if (state.selfRole === 'hider' && state.selfCaught) {
      spectatorBanner.textContent = 'Kamu tertangkap! Menonton sisa ronde...';
      spectatorBanner.classList.remove('hidden');
    } else if (state.selfRole === 'hider' && state.selfSpotted) {
      spectatorBanner.textContent = 'Ketahuan oleh Pencari! Kamu tidak bisa lari!';
      spectatorBanner.classList.remove('hidden');
    } else {
      spectatorBanner.classList.add('hidden');
    }

    // Indikator Panas-Dingin / Detak Jantung khusus Pencari saat mencari
    if (state.selfRole === 'seeker' && state.phase === 'seeking') {
      const level = state.seekerProximity || 0;
      proximityPill.classList.remove('hidden', 'prox-0', 'prox-1', 'prox-2', 'prox-3');
      proximityPill.classList.add(`prox-${level}`);

      if (level === 3) {
        proximityIcon.textContent = '💓';
        proximityText.textContent = 'PANAS — Sangat Dekat!';
      } else if (level === 2) {
        proximityIcon.textContent = '🔥';
        proximityText.textContent = 'Hangat — Dekat!';
      } else if (level === 1) {
        proximityIcon.textContent = '🌡️';
        proximityText.textContent = 'Samar-samar...';
      } else {
        proximityIcon.textContent = '❄️';
        proximityText.textContent = 'Dingin — Sepi';
      }
    } else {
      proximityPill.classList.add('hidden');
    }
  }

  // ==============================
  // KONTROL KEYBOARD & TOUCH HP
  // ==============================
  function emitCurrentInput(force = false) {
    if (!screens.game.classList.contains('active')) return;

    let x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + joyInput.x;
    let y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0) + joyInput.y;

    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }

    // Bulatkan sedikit agar hemat bandwidth
    x = Math.round(x * 100) / 100;
    y = Math.round(y * 100) / 100;

    if (force || Math.abs(x - lastSentInput.x) > 0.02 || Math.abs(y - lastSentInput.y) > 0.02) {
      lastSentInput = { x, y };
      socket.emit('player:input', lastSentInput);
    }
  }

  function triggerAction() {
    sfx.unlock();
    if (!screens.game.classList.contains('active')) return;
    socket.emit('player:action');
  }

  window.addEventListener('keydown', (e) => {
    if (!screens.game.classList.contains('active')) return;

    const code = e.code;
    if (code === 'ArrowUp' || code === 'KeyW') {
      keys.up = true;
      e.preventDefault();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      keys.down = true;
      e.preventDefault();
    } else if (code === 'ArrowLeft' || code === 'KeyA') {
      keys.left = true;
      e.preventDefault();
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      keys.right = true;
      e.preventDefault();
    } else if (code === 'KeyC') {
      resetCameraPan();
      return;
    } else if (code === 'KeyE') {
      if (!e.repeat) socket.emit('player:door');
      return;
    } else if (code === 'KeyF') {
      if (!e.repeat) socket.emit('player:decoy');
      return;
    } else if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Digit4') {
      if (!e.repeat) {
        const list = ['👋', '😱', '😂', '🤫'];
        socket.emit('player:emote', { emoji: list[Number(code.slice(-1)) - 1] });
      }
      return;
    } else if (code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        triggerAction();
      }
      return;
    }
    emitCurrentInput();
  });

  // ==============================
  // GESER KAMERA (PANNING) & MINIMAP
  // ==============================
  function getCameraAnchor() {
    if (!latestState) return { x: 800, y: 550 };
    const selfP = latestState.players.find((p) => p.id === selfId);
    const seekerP = latestState.players.find((p) => p.role === 'seeker');
    if (latestState.selfCaught && seekerP) return seekerP;
    if (selfP) return selfP;
    return { x: camera.x, y: camera.y };
  }

  function clampPanOffset() {
    if (!gameMap) return;
    const anchor = getCameraAnchor();
    const minX = 120 - anchor.x;
    const maxX = gameMap.width - 120 - anchor.x;
    const minY = 120 - anchor.y;
    const maxY = gameMap.height - 120 - anchor.y;
    panOffset.x = Math.max(minX, Math.min(maxX, panOffset.x));
    panOffset.y = Math.max(minY, Math.min(maxY, panOffset.y));

    if (Math.hypot(panOffset.x, panOffset.y) > 30) {
      btnResetCam.classList.remove('hidden');
    } else {
      btnResetCam.classList.add('hidden');
    }
  }

  function resetCameraPan() {
    panOffset.x = 0;
    panOffset.y = 0;
    btnResetCam.classList.add('hidden');
  }

  btnResetCam.addEventListener('click', () => {
    resetCameraPan();
  });

  // Geser kamera dengan Mouse (Desktop)
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !screens.game.classList.contains('active')) return;
    isMousePanning = true;
    panLastClient = { x: e.clientX, y: e.clientY };
    canvas.classList.add('is-panning');
  });

  window.addEventListener('mousemove', (e) => {
    if (!isMousePanning) return;
    const dx = e.clientX - panLastClient.x;
    const dy = e.clientY - panLastClient.y;
    panLastClient = { x: e.clientX, y: e.clientY };
    panOffset.x -= dx / (camera.zoom || 1);
    panOffset.y -= dy / (camera.zoom || 1);
    clampPanOffset();
  });

  window.addEventListener('mouseup', () => {
    if (!isMousePanning) return;
    isMousePanning = false;
    canvas.classList.remove('is-panning');
  });

  // Geser kamera dengan Sentuhan Jari (HP) di area luar joystick & tombol aksi
  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (!screens.game.classList.contains('active')) return;
      if (panTouchId !== null) return;
      for (const touch of e.changedTouches) {
        if (touch.identifier !== joystickTouchId) {
          panTouchId = touch.identifier;
          panLastClient = { x: touch.clientX, y: touch.clientY };
          break;
        }
      }
    },
    { passive: true }
  );

  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (panTouchId === null) return;
      for (const touch of e.changedTouches) {
        if (touch.identifier === panTouchId) {
          e.preventDefault();
          const dx = touch.clientX - panLastClient.x;
          const dy = touch.clientY - panLastClient.y;
          panLastClient = { x: touch.clientX, y: touch.clientY };
          panOffset.x -= dx / (camera.zoom || 1);
          panOffset.y -= dy / (camera.zoom || 1);
          clampPanOffset();
          break;
        }
      }
    },
    { passive: false }
  );

  function endPanTouch(e) {
    for (const touch of e.changedTouches) {
      if (touch.identifier === panTouchId) {
        panTouchId = null;
        break;
      }
    }
  }

  canvas.addEventListener('touchend', endPanTouch);
  canvas.addEventListener('touchcancel', endPanTouch);

  // Klik / geser pada Minimap untuk langsung melihat ruangan tertentu
  function panToMinimapClientPos(clientX, clientY) {
    if (!gameMap) return;
    const rect = minimapCanvas.getBoundingClientRect();
    const rx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ry = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const worldX = rx * gameMap.width;
    const worldY = ry * gameMap.height;
    const anchor = getCameraAnchor();
    panOffset.x = worldX - anchor.x;
    panOffset.y = worldY - anchor.y;
    clampPanOffset();
  }

  minimapCanvas.addEventListener('mousedown', (e) => {
    e.stopPropagation();
    isMinimapDragging = true;
    panToMinimapClientPos(e.clientX, e.clientY);
  });

  window.addEventListener('mousemove', (e) => {
    if (!isMinimapDragging) return;
    panToMinimapClientPos(e.clientX, e.clientY);
  });

  window.addEventListener('mouseup', () => {
    isMinimapDragging = false;
  });

  minimapCanvas.addEventListener(
    'touchstart',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      const touch = e.changedTouches[0];
      panToMinimapClientPos(touch.clientX, touch.clientY);
    },
    { passive: false }
  );

  minimapCanvas.addEventListener(
    'touchmove',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      const touch = e.changedTouches[0];
      panToMinimapClientPos(touch.clientX, touch.clientY);
    },
    { passive: false }
  );

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'ArrowUp' || code === 'KeyW') keys.up = false;
    else if (code === 'ArrowDown' || code === 'KeyS') keys.down = false;
    else if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
    else if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
    else return;
    emitCurrentInput();
  });

  window.addEventListener('blur', () => {
    keys.up = keys.down = keys.left = keys.right = false;
    joyInput = { x: 0, y: 0 };
    joystickKnob.style.transform = 'translate(0px, 0px)';
    emitCurrentInput(true);
  });

  // Virtual Joystick (Touch)
  function updateJoystickFromTouch(touch) {
    const rect = joystickZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = 42;

    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;

    // Deadzone kecil
    if (dist < 6) {
      joyInput = { x: 0, y: 0 };
    } else {
      joyInput = { x: dx / maxRadius, y: dy / maxRadius };
    }
    emitCurrentInput();
  }

  joystickZone.addEventListener(
    'touchstart',
    (e) => {
      sfx.unlock();
      e.preventDefault();
      if (joystickTouchId !== null) return;
      const touch = e.changedTouches[0];
      joystickTouchId = touch.identifier;
      updateJoystickFromTouch(touch);
    },
    { passive: false }
  );

  joystickZone.addEventListener(
    'touchmove',
    (e) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        if (touch.identifier === joystickTouchId) {
          updateJoystickFromTouch(touch);
          break;
        }
      }
    },
    { passive: false }
  );

  function endJoystickTouch(e) {
    for (const touch of e.changedTouches) {
      if (touch.identifier === joystickTouchId) {
        joystickTouchId = null;
        joyInput = { x: 0, y: 0 };
        joystickKnob.style.transform = 'translate(0px, 0px)';
        emitCurrentInput();
        break;
      }
    }
  }

  joystickZone.addEventListener('touchend', endJoystickTouch);
  joystickZone.addEventListener('touchcancel', endJoystickTouch);

  // Tombol Aksi Sentuh
  let lastTouchActionAt = 0;
  btnAction.addEventListener(
    'touchstart',
    (e) => {
      e.preventDefault();
      lastTouchActionAt = Date.now();
      triggerAction();
    },
    { passive: false }
  );
  btnAction.addEventListener('click', () => {
    if (Date.now() - lastTouchActionAt < 450) return;
    triggerAction();
  });

  // ==============================
  // INTERPOLASI SNAPSHOT
  // ==============================
  function getInterpolatedPlayers(now) {
    if (snapshots.length === 0) return [];

    const renderTime = now - INTERP_DELAY_MS;

    // Cari dua snapshot yang mengapit renderTime
    let s0 = snapshots[0];
    let s1 = snapshots[snapshots.length - 1];

    if (renderTime <= s0.recvAt) {
      s1 = s0;
    } else if (renderTime >= s1.recvAt) {
      s0 = s1;
    } else {
      for (let i = 0; i < snapshots.length - 1; i++) {
        if (snapshots[i].recvAt <= renderTime && snapshots[i + 1].recvAt >= renderTime) {
          s0 = snapshots[i];
          s1 = snapshots[i + 1];
          break;
        }
      }
    }

    const span = s1.recvAt - s0.recvAt;
    const alpha = span > 0.001 ? Math.max(0, Math.min(1, (renderTime - s0.recvAt) / span)) : 1;

    const map0 = new Map(s0.state.players.map((p) => [p.id, p]));
    const result = [];

    for (const p1 of s1.state.players) {
      const p0 = map0.get(p1.id);
      let ix = p1.x;
      let iy = p1.y;
      if (p0) {
        ix = p0.x + (p1.x - p0.x) * alpha;
        iy = p0.y + (p1.y - p0.y) * alpha;
      }

      // Perbarui arah pandang, fase jalan, dan partikel debu
      const prev = prevPosMap.get(p1.id);
      let moveDist = 0;
      if (prev) {
        const vx = ix - prev.x;
        const vy = iy - prev.y;
        moveDist = Math.hypot(vx, vy);
        if (moveDist > 0.25) {
          facingMap.set(p1.id, { dx: vx / moveDist, dy: vy / moveDist });
        }
      }
      prevPosMap.set(p1.id, { x: ix, y: iy });

      const walk = walkPhaseMap.get(p1.id) || { phase: 0, speed: 0 };
      if (moveDist > 0.35 && !p1.hiding && !p1.caught) {
        walk.phase += Math.min(0.45, moveDist * 0.14);
        walk.speed = Math.min(1, moveDist / 4);
        if (Math.random() < 0.22 && dustParticles.length < 70) {
          dustParticles.push({
            x: ix + (Math.random() - 0.5) * 10,
            y: iy + 10 + (Math.random() - 0.5) * 5,
            vx: (Math.random() - 0.5) * 0.4,
            vy: -0.25 - Math.random() * 0.35,
            r: 2.5 + Math.random() * 2.5,
            born: now,
            life: 380 + Math.random() * 180,
          });
        }
      } else {
        walk.speed *= 0.78;
      }
      walkPhaseMap.set(p1.id, walk);

      result.push({
        ...p1,
        x: ix,
        y: iy,
        walkPhase: walk.phase,
        walkSpeed: walk.speed,
      });
    }

    return result;
  }

  // ==============================
  // RENDERING CANVAS 2.5D / 3D
  // ==============================
  const WALL_DEPTH = 24;
  const PILLAR_DEPTH = 30;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resizeCanvas);

  function shadeHex(hex, amount) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
    const b = Math.max(0, Math.min(255, (num & 255) + amount));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function drawRoomFloor3D(room) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(room.x, room.y, room.w, room.h);
    ctx.clip();

    // Gradien lantai agar terasa kedalaman cahaya ruangan
    const floorGrad = ctx.createLinearGradient(room.x, room.y, room.x, room.y + room.h);
    floorGrad.addColorStop(0, shadeHex(room.floorColor, -6));
    floorGrad.addColorStop(0.5, room.floorColor);
    floorGrad.addColorStop(1, shadeHex(room.floorColor, 8));
    ctx.fillStyle = floorGrad;
    ctx.fillRect(room.x, room.y, room.w, room.h);

    if (room.id === 'living' || room.id === 'bedroom' || room.id === 'library') {
      // Pola papan kayu parket
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.lineWidth = 1;
      for (let py = room.y; py < room.y + room.h; py += 22) {
        ctx.beginPath();
        ctx.moveTo(room.x, py);
        ctx.lineTo(room.x + room.w, py);
        ctx.stroke();
      }
      for (let px = room.x; px < room.x + room.w; px += 64) {
        ctx.beginPath();
        ctx.moveTo(px, room.y);
        ctx.lineTo(px, room.y + room.h);
        ctx.stroke();
      }
    } else if (room.id === 'kitchen') {
      // Ubin papan catur dapur
      const tile = 40;
      for (let ty = room.y; ty < room.y + room.h; ty += tile) {
        for (let tx = room.x; tx < room.x + room.w; tx += tile) {
          const odd = (((tx / tile) | 0) + ((ty / tile) | 0)) % 2 === 0;
          if (odd) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
            ctx.fillRect(tx, ty, tile, tile);
          }
        }
      }
    } else if (room.id === 'garden') {
      // Tekstur rumput + batu pijakan taman
      ctx.fillStyle = 'rgba(74, 222, 128, 0.045)';
      for (let gy = room.y + 18; gy < room.y + room.h; gy += 44) {
        for (let gx = room.x + 18; gx < room.x + room.w; gx += 48) {
          ctx.beginPath();
          ctx.arc(gx + ((gy * 7) % 13), gy, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Jalan batu ke air mancur
      const stones = [
        [800, 745],
        [800, 795],
        [670, 895],
        [930, 895],
        [800, 1005],
      ];
      for (const [sx, sy] of stones) {
        ctx.fillStyle = '#475569';
        roundRect(ctx, sx - 22, sy - 12, 44, 24, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    } else {
      // Ubin batu koridor & gudang
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 1;
      for (let gx = room.x; gx <= room.x + room.w; gx += 52) {
        ctx.beginPath();
        ctx.moveTo(gx, room.y);
        ctx.lineTo(gx, room.y + room.h);
        ctx.stroke();
      }
      for (let gy = room.y; gy <= room.y + room.h; gy += 52) {
        ctx.beginPath();
        ctx.moveTo(room.x, gy);
        ctx.lineTo(room.x + room.w, gy);
        ctx.stroke();
      }
    }

    // Dekorasi spesifik sesuai lokasi (Rumah / Sekolah / Taman / Kantor)
    if (currentMapId === 'taman') {
      // Rumput taman bergaris halus + bunga warna-warni
      ctx.fillStyle = 'rgba(74, 222, 128, 0.05)';
      for (let gx = room.x; gx < room.x + room.w; gx += 64) {
        ctx.fillRect(gx, room.y, 32, room.h);
      }
      if (room.id === 'hall') {
        // Jalur setapak batu taman utama
        ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
        roundRect(ctx, 110, 515, 1380, 70, 20);
        ctx.fill();
      } else if (room.id === 'kitchen') {
        // Tikar piknik kotak-kotak merah-putih
        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        roundRect(ctx, 1250, 215, 160, 100, 10);
        ctx.fill();
      } else if (room.id === 'living') {
        // Bunga warna-warni di Taman Bunga
        const flowerColors = ['#f472b6', '#facc15', '#c084fc', '#fb7185'];
        for (let i = 0; i < 16; i++) {
          ctx.fillStyle = flowerColors[i % flowerColors.length];
          ctx.beginPath();
          ctx.arc(room.x + 45 + ((i * 73) % 400), room.y + 45 + ((i * 53) % 260), 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (currentMapId === 'sekolah') {
      if (room.id === 'garden') {
        // Garis lapangan / panggung di Aula
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.18)';
        ctx.lineWidth = 3;
        ctx.strokeRect(room.x + 50, room.y + 40, room.w - 100, room.h - 80);
      } else if (room.id === 'storage') {
        // Simbol palang merah UKS di lantai
        ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
        ctx.fillRect(room.x + 215, room.y + 135, 56, 18);
        ctx.fillRect(room.x + 234, room.y + 116, 18, 56);
      }
    } else if (currentMapId === 'kantor') {
      if (room.id === 'garden') {
        // Aksen LED biru di lantai Ruang Server
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.lineWidth = 2;
        ctx.strokeRect(room.x + 36, room.y + 36, room.w - 72, room.h - 72);
      } else if (room.id === 'hall') {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
        roundRect(ctx, 180, 520, 1240, 60, 10);
        ctx.fill();
      }
    } else {
      // Rumah: dekorasi karpet 2.5D
      if (room.id === 'living') {
        ctx.fillStyle = 'rgba(180, 83, 9, 0.25)';
        roundRect(ctx, 130, 115, 240, 150, 14);
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (room.id === 'library') {
        ctx.fillStyle = 'rgba(153, 27, 27, 0.26)';
        roundRect(ctx, 645, 95, 310, 210, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (room.id === 'bedroom') {
        ctx.fillStyle = 'rgba(124, 58, 237, 0.18)';
        ctx.beginPath();
        ctx.ellipse(250, 900, 125, 85, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (room.id === 'hall') {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.08)';
        roundRect(ctx, 180, 520, 1240, 60, 12);
        ctx.fill();
      }
    }

    // Label nama ruangan di lantai
    ctx.fillStyle = 'rgba(255, 255, 255, 0.085)';
    ctx.font = '800 22px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(room.name.toUpperCase(), room.x + room.w / 2, room.y + room.h - 28);

    // Ambient occlusion lembut di tepi atas ruangan (bayangan dinding atas)
    const topAo = ctx.createLinearGradient(room.x, room.y, room.x, room.y + 26);
    topAo.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
    topAo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topAo;
    ctx.fillRect(room.x, room.y, room.w, 26);

    // Sorotan lampu ruangan hangat di tengah ruangan
    const rcx = room.x + room.w / 2;
    const rcy = room.y + room.h / 2;
    const lampR = Math.min(room.w, room.h) * 0.55;
    const lampGrad = ctx.createRadialGradient(rcx, rcy, 10, rcx, rcy, lampR);
    lampGrad.addColorStop(0, 'rgba(255, 224, 160, 0.075)');
    lampGrad.addColorStop(1, 'rgba(255, 224, 160, 0)');
    ctx.fillStyle = lampGrad;
    ctx.fillRect(room.x, room.y, room.w, room.h);

    ctx.restore();
  }

  function drawDoor3D(door) {
    const isOpen = doorStates[door.id] !== false;
    const isHoriz = door.orientation === 'h';
    ctx.save();

    // Ambang lantai pintu
    ctx.fillStyle = '#5c4030';
    ctx.fillRect(door.x, door.y, door.w, door.h);

    // Kusen pintu kayu 3D di kedua sisi bukaan
    ctx.fillStyle = '#3b2416';
    if (isHoriz) {
      ctx.fillRect(door.x - 4, door.y - WALL_DEPTH, 8, door.h + WALL_DEPTH);
      ctx.fillRect(door.x + door.w - 4, door.y - WALL_DEPTH, 8, door.h + WALL_DEPTH);
    } else {
      ctx.fillRect(door.x, door.y - WALL_DEPTH - 4, door.w, 8);
      ctx.fillRect(door.x, door.y + door.h - 4, door.w, 8);
    }

    if (isOpen) {
      // Garis lengkung ayunan pintu di lantai
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      if (isHoriz) {
        ctx.arc(door.x + 4, door.y + door.h, 68, 0, Math.PI * 0.5);
      } else {
        ctx.arc(door.x + door.w, door.y + 4, 68, 0, Math.PI * 0.5);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Daun pintu 3D yang terbuka 90 derajat ke samping
      if (isHoriz) {
        // Daun pintu menjulur ke bawah dari engsel kiri
        ctx.fillStyle = '#6e4427';
        ctx.fillRect(door.x + 2, door.y + door.h - 6, 12, 70);
        ctx.fillStyle = '#9c663b';
        ctx.fillRect(door.x + 2, door.y + door.h - 14, 12, 66);
        ctx.strokeStyle = '#2d1a0d';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(door.x + 2, door.y + door.h - 14, 12, 66);
        // Gagang kuningan
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(door.x + 12, door.y + door.h + 38, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Daun pintu menjulur ke kanan dari engsel atas
        ctx.fillStyle = '#6e4427';
        ctx.fillRect(door.x + door.w - 4, door.y + 4, 66, 12);
        ctx.fillStyle = '#9c663b';
        ctx.fillRect(door.x + door.w - 4, door.y - 12, 66, 16);
        ctx.strokeStyle = '#2d1a0d';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(door.x + door.w - 4, door.y - 12, 66, 16);
        // Gagang kuningan
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(door.x + door.w + 48, door.y - 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Daun pintu 3D tertutup penuh (dengan panel kayu & gagang)
      const frontGrad = ctx.createLinearGradient(door.x, door.y - WALL_DEPTH, door.x, door.y + door.h);
      frontGrad.addColorStop(0, '#8b5a2b');
      frontGrad.addColorStop(1, '#523218');
      ctx.fillStyle = frontGrad;
      ctx.fillRect(door.x, door.y + door.h - WALL_DEPTH, door.w, WALL_DEPTH);

      // Panel ukiran pintu
      ctx.strokeStyle = 'rgba(45, 26, 13, 0.75)';
      ctx.lineWidth = 2;
      if (isHoriz) {
        ctx.strokeRect(door.x + 12, door.y + door.h - WALL_DEPTH + 4, door.w / 2 - 18, WALL_DEPTH - 8);
        ctx.strokeRect(door.x + door.w / 2 + 6, door.y + door.h - WALL_DEPTH + 4, door.w / 2 - 18, WALL_DEPTH - 8);
      }

      // Sisi atas pintu
      ctx.fillStyle = '#a46e3c';
      ctx.fillRect(door.x, door.y - WALL_DEPTH, door.w, door.h);
      ctx.strokeStyle = '#2d1a0d';
      ctx.lineWidth = 2;
      ctx.strokeRect(door.x, door.y - WALL_DEPTH, door.w, door.h);

      // Gagang pintu kuningan
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(
        isHoriz ? door.x + door.w - 16 : door.x + door.w / 2,
        isHoriz ? door.y + door.h - 10 : door.y + door.h / 2 - WALL_DEPTH + 6,
        3.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    ctx.restore();
  }

  function drawGroundShadows() {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 6, 12, 0.34)';

    for (const wall of gameMap.walls) {
      if (wall.kind === 'wall') {
        ctx.fillRect(wall.x + 8, wall.y + 10, wall.w, wall.h);
      } else {
        roundRect(ctx, wall.x + 10, wall.y + 12, wall.w, wall.h, 10);
        ctx.fill();
      }
    }

    for (const spot of gameMap.hidingSpots) {
      ctx.beginPath();
      ctx.ellipse(spot.x + 7, spot.y + 10, spot.r + 4, spot.r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWall3D(wall) {
    const depth = wall.kind === 'pillar' ? PILLAR_DEPTH : WALL_DEPTH;
    const x = wall.x;
    const y = wall.y;
    const w = wall.w;
    const h = wall.h;

    ctx.save();
    if (wall.kind === 'pillar') {
      // Sisi depan pilar 3D
      const frontGrad = ctx.createLinearGradient(x, y + h - depth, x, y + h);
      frontGrad.addColorStop(0, '#334155');
      frontGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = frontGrad;
      roundRect(ctx, x, y + h - depth - 8, w, depth + 8, 8);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Panel dekoratif di sisi depan pilar
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      roundRect(ctx, x + 12, y + h - depth + 4, w - 24, depth - 10, 4);
      ctx.fill();

      // Tutup atas pilar 3D
      const topGrad = ctx.createLinearGradient(x, y - depth, x + w, y + h - depth);
      topGrad.addColorStop(0, '#64748b');
      topGrad.addColorStop(1, '#475569');
      ctx.fillStyle = topGrad;
      roundRect(ctx, x, y - depth, w, h, 8);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Lis dalam atap pilar
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      roundRect(ctx, x + 10, y - depth + 10, w - 20, h - 20, 5);
      ctx.stroke();
    } else {
      // Sisi depan dinding 3D (menghadap kamera bawah) — tema menyesuaikan lokasi
      const frontTop = y + h - depth;
      const isParkHedge = currentMapId === 'taman' && w < 1400 && h < 900;
      const frontGrad = ctx.createLinearGradient(x, frontTop, x, y + h);
      if (isParkHedge) {
        frontGrad.addColorStop(0, '#166534');
        frontGrad.addColorStop(1, '#052e16');
      } else if (currentMapId === 'sekolah') {
        frontGrad.addColorStop(0, '#475569');
        frontGrad.addColorStop(1, '#1e293b');
      } else {
        frontGrad.addColorStop(0, '#3b485c');
        frontGrad.addColorStop(0.7, '#273244');
        frontGrad.addColorStop(1, '#1a2230');
      }
      ctx.fillStyle = frontGrad;
      ctx.fillRect(x, frontTop, w, depth);

      // Garis lis bawah dinding (baseboard)
      ctx.fillStyle = isParkHedge ? '#052e16' : '#141b26';
      ctx.fillRect(x, y + h - 5, w, 5);

      // Sisi atas dinding 3D (atap dinding / pagar tanaman)
      const capGrad = ctx.createLinearGradient(x, y - depth, x, y + h - depth);
      if (isParkHedge) {
        capGrad.addColorStop(0, '#22c55e');
        capGrad.addColorStop(1, '#15803d');
      } else if (currentMapId === 'sekolah') {
        capGrad.addColorStop(0, '#94a3b8');
        capGrad.addColorStop(1, '#64748b');
      } else if (currentMapId === 'kantor') {
        capGrad.addColorStop(0, '#64748b');
        capGrad.addColorStop(1, '#475569');
      } else {
        capGrad.addColorStop(0, '#71829b');
        capGrad.addColorStop(1, '#55657d');
      }
      ctx.fillStyle = capGrad;
      ctx.fillRect(x, y - depth, w, h);

      // Highlight bevel tepi atas & bawah atap dinding
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(x, y - depth, w, 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(x, y + h - depth - 2, w, 2);

      ctx.strokeStyle = '#18202c';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y - depth, w, h);
    }
    ctx.restore();
  }

  function drawFurniture3D(wall, now) {
    const { x, y, w, h, label } = wall;
    ctx.save();

    if (label === 'Sofa') {
      // Basis depan sofa 3D
      ctx.fillStyle = '#7f1d1d';
      roundRect(ctx, x, y + h - 18, w, 18, 6);
      ctx.fill();
      // Dudukan sofa
      ctx.fillStyle = '#b91c1c';
      roundRect(ctx, x + 4, y - 10, w - 8, h, 8);
      ctx.fill();
      // Sandaran belakang lebih tinggi (3D)
      ctx.fillStyle = '#dc2626';
      roundRect(ctx, x, y - 22, w, 18, 7);
      ctx.fill();
      // Sandaran tangan kiri & kanan
      ctx.fillStyle = '#991b1b';
      roundRect(ctx, x - 4, y - 16, 16, h + 6, 6);
      ctx.fill();
      roundRect(ctx, x + w - 12, y - 16, 16, h + 6, 6);
      ctx.fill();
      // Bantal hias
      ctx.fillStyle = '#fbbf24';
      roundRect(ctx, x + 18, y - 8, 22, 16, 5);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      roundRect(ctx, x + w - 40, y - 8, 22, 16, 5);
      ctx.fill();
    } else if (label === 'Rak Buku') {
      const depth = 34;
      // Sisi depan rak (rak berisi buku warna-warni)
      ctx.fillStyle = '#3f2719';
      roundRect(ctx, x, y + h - depth, w, depth, 6);
      ctx.fill();
      // 2 baris rak buku terlihat dari depan
      const bookColors = ['#ef4444', '#3b82f6', '#eab308', '#22c55e', '#a855f7', '#f97316'];
      for (let row = 0; row < 2; row++) {
        const sy = y + h - depth + 5 + row * 14;
        ctx.fillStyle = '#24140b';
        ctx.fillRect(x + 7, sy, w - 14, 10);
        for (let bx = x + 10, bi = row * 3; bx < x + w - 14; bx += 9, bi++) {
          ctx.fillStyle = bookColors[bi % bookColors.length];
          ctx.fillRect(bx, sy + 1, 7, 9);
        }
      }
      // Atap kayu rak buku
      const topGrad = ctx.createLinearGradient(x, y - depth, x, y + h - depth);
      topGrad.addColorStop(0, '#7c4d32');
      topGrad.addColorStop(1, '#5c3723');
      ctx.fillStyle = topGrad;
      roundRect(ctx, x, y - depth, w, h, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 225, 190, 0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (label === 'Meja Dapur') {
      const depth = 22;
      // Kabinet bawah
      ctx.fillStyle = '#334155';
      roundRect(ctx, x + 2, y + h - depth, w - 4, depth, 6);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Pintu kabinet & gagang
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.strokeRect(x + 12, y + h - depth + 4, (w - 32) / 2, depth - 8);
      ctx.strokeRect(x + w / 2 + 4, y + h - depth + 4, (w - 32) / 2, depth - 8);
      // Permukaan marmer 3D
      const marb = ctx.createLinearGradient(x, y - depth, x + w, y + h - depth);
      marb.addColorStop(0, '#cbd5e1');
      marb.addColorStop(1, '#94a3b8');
      ctx.fillStyle = marb;
      roundRect(ctx, x, y - depth, w, h, 7);
      ctx.fill();
      // Talenan kayu & bak cuci
      ctx.fillStyle = '#b45309';
      roundRect(ctx, x + 14, y - depth + 10, 32, 24, 4);
      ctx.fill();
      ctx.fillStyle = '#475569';
      roundRect(ctx, x + w - 48, y - depth + 10, 32, 24, 4);
      ctx.fill();
    } else if (label === 'Kasur') {
      const depth = 18;
      // Rangka kasur bawah
      ctx.fillStyle = '#452719';
      roundRect(ctx, x, y + h - depth, w, depth, 6);
      ctx.fill();
      // Kasur & selimut ungu
      ctx.fillStyle = '#e2e8f0';
      roundRect(ctx, x + 4, y - depth, w - 8, h, 7);
      ctx.fill();
      ctx.fillStyle = '#6366f1';
      roundRect(ctx, x + 4, y - depth + 22, w - 8, h - 22, 6);
      ctx.fill();
      // Headboard kayu tinggi di atas
      ctx.fillStyle = '#6b3e26';
      roundRect(ctx, x - 2, y - depth - 14, w + 4, 18, 5);
      ctx.fill();
      // Dua bantal empuk
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, x + 14, y - depth + 4, 42, 16, 6);
      ctx.fill();
      roundRect(ctx, x + w - 56, y - depth + 4, 42, 16, 6);
      ctx.fill();
    } else if (label === 'Air Mancur' || label === 'Kolam') {
      const cx = x + w / 2;
      const cy = y + h / 2;
      // Dinding batu kolam 3D
      ctx.fillStyle = '#475569';
      roundRect(ctx, x, y - 10, w, h + 10, 22);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      roundRect(ctx, x, y - 16, w, h, 22);
      ctx.fill();
      // Air biru beriak
      const waterGrad = ctx.createRadialGradient(cx, cy - 16, 6, cx, cy - 16, w * 0.45);
      waterGrad.addColorStop(0, '#38bdf8');
      waterGrad.addColorStop(1, '#0369a1');
      ctx.fillStyle = waterGrad;
      roundRect(ctx, x + 10, y - 6, w - 20, h - 20, 14);
      ctx.fill();

      // Riak animasi air mancur
      const ripple = (now * 0.002) % 1;
      ctx.strokeStyle = `rgba(224, 242, 254, ${0.7 * (1 - ripple)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 16, 10 + ripple * 24, 7 + ripple * 16, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Pilar tengah air mancur
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(cx, cy - 20, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(cx, cy - 23 + Math.sin(now * 0.01) * 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (label === 'Rak Server') {
      const depth = 30;
      ctx.fillStyle = '#0f172a';
      roundRect(ctx, x, y + h - depth, w, depth, 6);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, x, y - depth, w, h, 6);
      ctx.fill();
      // Lampu LED server berkedip
      for (let i = 0; i < 6; i++) {
        const on = Math.sin(now * 0.008 + i * 1.7) > 0;
        ctx.fillStyle = on ? '#22c55e' : '#38bdf8';
        ctx.fillRect(x + 12 + i * 14, y + h - depth + 10, 6, 4);
      }
    } else if (label === 'Gazebo') {
      // Atap gazebo taman 3D
      ctx.fillStyle = '#78350f';
      roundRect(ctx, x, y + h - 18, w, 18, 8);
      ctx.fill();
      ctx.fillStyle = '#b45309';
      roundRect(ctx, x - 4, y - 22, w + 8, h, 10);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      // Peti / meja / furnitur 3D umum berlabel
      const depth = 22;
      ctx.fillStyle = '#473222';
      roundRect(ctx, x, y + h - depth, w, depth, 6);
      ctx.fill();
      ctx.fillStyle = '#7c5338';
      roundRect(ctx, x, y - depth, w, h, 6);
      ctx.fill();
      ctx.strokeStyle = '#2d1c10';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (label) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.font = '700 11.5px Segoe UI, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x + w / 2, y - depth + h / 2);
      }
    }

    ctx.restore();
  }

  function drawHidingSpot3D(spot, isNearby, isMine) {
    const { x, y, type } = spot;

    ctx.save();
    ctx.translate(x, y);

    if (isNearby || isMine) {
      ctx.beginPath();
      ctx.ellipse(0, 2, spot.r + 12, (spot.r + 12) * 0.78, 0, 0, Math.PI * 2);
      ctx.strokeStyle = isMine ? '#22c55e' : 'rgba(255, 202, 58, 0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (type === 'lemari') {
      // Lemari kayu 3D tinggi (berdiri tegak dengan pintu depan terlihat)
      const w = 48;
      const baseH = 22;
      const height = 34;
      // Bagian depan pintu lemari
      const frontGrad = ctx.createLinearGradient(-w / 2, -height, w / 2, baseH / 2);
      frontGrad.addColorStop(0, '#6e4734');
      frontGrad.addColorStop(1, '#4a2e20');
      ctx.fillStyle = frontGrad;
      roundRect(ctx, -w / 2, -height + 8, w, height + 6, 5);
      ctx.fill();
      ctx.strokeStyle = '#26160e';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Garis tengah dua pintu
      ctx.beginPath();
      ctx.moveTo(0, -height + 12);
      ctx.lineTo(0, 12);
      ctx.strokeStyle = '#2a1911';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Gagang pintu kuningan
      ctx.fillStyle = '#fbbf24';
      roundRect(ctx, -6, -12, 3, 8, 1);
      ctx.fill();
      roundRect(ctx, 3, -12, 3, 8, 1);
      ctx.fill();

      // Atap lemari 3D
      ctx.fillStyle = '#8b5e46';
      roundRect(ctx, -w / 2 - 2, -height - 6, w + 4, 16, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 230, 200, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (type === 'semak') {
      // Semak 3D volumetrik berlapis dari gelap (bawah) ke cerah (atas)
      const puffs = [
        { ox: -10, oy: 4, r: 16, c: '#14532d' },
        { ox: 11, oy: 4, r: 15, c: '#166534' },
        { ox: 0, oy: 9, r: 16, c: '#14532d' },
        { ox: -9, oy: -6, r: 15, c: '#15803d' },
        { ox: 9, oy: -6, r: 14, c: '#22c55e' },
        { ox: 0, oy: -12, r: 15, c: '#4ade80' },
      ];
      for (const pf of puffs) {
        const g = ctx.createRadialGradient(pf.ox - 4, pf.oy - 4, 2, pf.ox, pf.oy, pf.r);
        g.addColorStop(0, shadeHex(pf.c, 28));
        g.addColorStop(1, pf.c);
        ctx.beginPath();
        ctx.arc(pf.ox, pf.oy, pf.r, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }
      // Bunga/buah beri kecil di semak
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(-6, -10, 2.5, 0, Math.PI * 2);
      ctx.arc(8, -4, 2.2, 0, Math.PI * 2);
      ctx.arc(2, -16, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Tong kayu silinder 3D
      const r = 20;
      const bodyH = 22;
      // Badan silinder depan
      const cylGrad = ctx.createLinearGradient(-r, 0, r, 0);
      cylGrad.addColorStop(0, '#5c3415');
      cylGrad.addColorStop(0.35, '#9c5d28');
      cylGrad.addColorStop(0.75, '#7c471d');
      cylGrad.addColorStop(1, '#47280e');
      ctx.fillStyle = cylGrad;
      ctx.beginPath();
      ctx.moveTo(-r, -14);
      ctx.lineTo(-r, bodyH - 14);
      ctx.ellipse(0, bodyH - 14, r, 10, 0, Math.PI, 0, true);
      ctx.lineTo(r, -14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#2d1909';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Sabuk besi melingkar di badan tong
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 1, r - 0.5, 9, 0, 0, Math.PI);
      ctx.stroke();

      // Tutup atas tong (elips perspektif 3D)
      ctx.fillStyle = '#b46f34';
      ctx.beginPath();
      ctx.ellipse(0, -14, r, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#47280e';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.strokeStyle = '#7c471d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -14, r - 5, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawPlayer3D(p, isSelf, now) {
    ctx.save();
    ctx.translate(p.x, p.y);

    const hop = p.caught
      ? 6 + Math.sin(now * 0.005) * 3.5
      : p.hiding
      ? 0
      : Math.abs(Math.sin(p.walkPhase || 0)) * 5 * (p.walkSpeed || 0);

    // Bayangan lantai di bawah karakter
    ctx.save();
    const shadowScale = Math.max(0.75, 1 - hop * 0.03);
    ctx.beginPath();
    ctx.ellipse(0, 10, 16 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.caught ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.42)';
    ctx.fill();
    ctx.restore();

    // Lingkaran penanda Pencari / Terkunci di lantai (elips perspektif 3D)
    if (p.role === 'seeker') {
      const pulse = 1 + Math.sin(now * 0.008) * 0.06;
      ctx.beginPath();
      ctx.ellipse(0, 6, 25 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (p.spotted && !p.caught) {
      const pulse = 1 + Math.sin(now * 0.012) * 0.08;
      ctx.beginPath();
      ctx.ellipse(0, 6, 24 * pulse, 14 * pulse, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.95)';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (isSelf && !p.caught) {
      ctx.beginPath();
      ctx.ellipse(0, 6, 22, 13, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    if (p.caught) {
      ctx.globalAlpha = 0.46;
    } else if (p.hiding) {
      ctx.globalAlpha = 0.52;
    }

    // Kaki animasi berjalan (saat tidak bersembunyi / tertangkap)
    if (!p.caught && !p.hiding) {
      const stride = Math.sin(p.walkPhase || 0) * 5 * (p.walkSpeed || 0);
      ctx.fillStyle = shadeHex(p.color, -65);
      ctx.beginPath();
      ctx.ellipse(-6, 8 + stride * 0.5, 5, 3.5, 0, 0, Math.PI * 2);
      ctx.ellipse(6, 8 - stride * 0.5, 5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Badan 3D (kapsul/torse dengan gradien pencahayaan)
    const bodyY = -6 - hop;
    const facing = facingMap.get(p.id) || { dx: 0, dy: 1 };

    // Tas punggung 3D untuk Penyembunyi
    if (p.role === 'hider') {
      const bx = -facing.dx * 10;
      const by = bodyY - 2 - facing.dy * 4;
      ctx.fillStyle = shadeHex(p.color, -45);
      roundRect(ctx, bx - 7, by - 7, 14, 15, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 18, 29, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    const bodyGrad = ctx.createRadialGradient(-5, bodyY - 6, 2, 0, bodyY, 17);
    bodyGrad.addColorStop(0, shadeHex(p.color, 45));
    bodyGrad.addColorStop(0.55, p.color);
    bodyGrad.addColorStop(1, shadeHex(p.color, -55));

    ctx.fillStyle = bodyGrad;
    roundRect(ctx, -14, bodyY - 8, 28, 22, 11);
    ctx.fill();
    ctx.lineWidth = isSelf ? 2.2 : 1.6;
    ctx.strokeStyle = isSelf ? '#ffffff' : 'rgba(15, 18, 29, 0.9)';
    ctx.stroke();

    // Kepala 3D bulat
    const headY = -20 - hop;
    const headGrad = ctx.createRadialGradient(-5, headY - 5, 2, 0, headY, 14);
    headGrad.addColorStop(0, shadeHex(p.color, 65));
    headGrad.addColorStop(0.5, p.color);
    headGrad.addColorStop(1, shadeHex(p.color, -45));

    ctx.beginPath();
    ctx.arc(0, headY, 13.5, 0, Math.PI * 2);
    ctx.fillStyle = headGrad;
    ctx.fill();
    ctx.lineWidth = isSelf ? 2.2 : 1.6;
    ctx.strokeStyle = isSelf ? '#ffffff' : 'rgba(15, 18, 29, 0.9)';
    ctx.stroke();

    // Kilau cahaya (specular highlight) di kepala
    ctx.beginPath();
    ctx.ellipse(-4.5, headY - 6, 4.2, 2.2, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.fill();

    // Topi detektif 3D untuk Pencari
    if (p.role === 'seeker') {
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.ellipse(0, headY - 10, 15, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      roundRect(ctx, -9, headY - 19, 18, 10, 5);
      ctx.fill();
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Mata ekspresif menghadap arah gerak
    const ex = facing.dx * 5;
    const ey = headY + 1 + facing.dy * 4;
    const px = -facing.dy * 4.2;
    const py = facing.dx * 2.5;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + px, ey + py, 3.4, 0, Math.PI * 2);
    ctx.arc(ex - px, ey - py, 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ex + px + facing.dx * 1.1, ey + py + facing.dy * 1.1, 1.8, 0, Math.PI * 2);
    ctx.arc(ex - px + facing.dx * 1.1, ey - py + facing.dy * 1.1, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Label nama melayang di atas kepala 3D
    ctx.globalAlpha = 1;
    const tag = p.caught
      ? `${p.name} (Tertangkap)`
      : p.spotted
      ? `🔒 ${p.name} (Ketahuan!)`
      : p.role === 'seeker'
      ? `🔍 ${p.name}`
      : p.name;
    ctx.font = '700 12px Segoe UI, system-ui, sans-serif';
    const textW = ctx.measureText(tag).width;
    const pillW = textW + 14;
    const pillH = 20;
    const labelY = headY - (p.role === 'seeker' ? 32 : 24);

    ctx.fillStyle = 'rgba(10, 13, 22, 0.85)';
    roundRect(ctx, -pillW / 2, labelY - pillH / 2, pillW, pillH, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = p.role === 'seeker' ? '#fca5a5' : '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, 0, labelY);

    // Gelembung emote aktif di atas nama pemain
    const em = activeEmotes.get(p.id);
    if (em) {
      if (now > em.expiresAt) {
        activeEmotes.delete(p.id);
      } else {
        const floatY = labelY - 26 - Math.sin(((em.expiresAt - now) / 2400) * Math.PI) * 6;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        roundRect(ctx, -16, floatY - 15, 32, 28, 10);
        ctx.fill();
        ctx.font = '18px Segoe UI Emoji, Apple Color Emoji, sans-serif';
        ctx.fillText(em.emoji, 0, floatY);
      }
    }

    ctx.restore();
  }

  function renderFrame(now) {
    requestAnimationFrame(renderFrame);

    if (!screens.game.classList.contains('active') || !gameMap) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    ctx.clearRect(0, 0, vw, vh);

    const players = getInterpolatedPlayers(now);
    const selfPlayer = players.find((p) => p.id === selfId);
    const seekerPlayer = players.find((p) => p.role === 'seeker');

    // Target kamera: ikuti diri sendiri (atau pencari saat tertangkap) + geseran panOffset
    let camTarget = selfPlayer;
    if (latestState && latestState.selfCaught && seekerPlayer) {
      camTarget = seekerPlayer;
    }

    if (camTarget) {
      const targetX = Math.max(120, Math.min(gameMap.width - 120, camTarget.x + panOffset.x));
      const targetY = Math.max(120, Math.min(gameMap.height - 120, camTarget.y + panOffset.y));
      camera.x += (targetX - camera.x) * 0.24;
      camera.y += (targetY - camera.y) * 0.24;
    }

    // Skala zoom responsif agar HP dan laptop punya jarak pandang yang seimbang
    const targetZoom = Math.min(1.08, Math.max(0.65, Math.min(vw / 920, vh / 620)));
    camera.zoom = targetZoom;

    ctx.save();
    ctx.translate(vw / 2, vh / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // 1. Lantai ruangan bertekstur & karpet
    for (const room of gameMap.rooms) {
      drawRoomFloor3D(room);
    }

    // 2. Ambang pintu
    for (const door of gameMap.doors) {
      drawDoor3D(door);
    }

    // 3. Bayangan dasar seluruh objek 3D di lantai
    drawGroundShadows();

    // 4. Partikel debu langkah kaki di lantai
    for (let i = dustParticles.length - 1; i >= 0; i--) {
      const dp = dustParticles[i];
      const age = (now - dp.born) / dp.life;
      if (age >= 1) {
        dustParticles.splice(i, 1);
        continue;
      }
      dp.x += dp.vx;
      dp.y += dp.vy;
      ctx.beginPath();
      ctx.arc(dp.x, dp.y, dp.r * (1 + age * 0.6), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(226, 232, 240, ${0.28 * (1 - age)})`;
      ctx.fill();
    }

    // 5. Gelombang aksi tangkap pencari di lantai
    for (let i = pulses.length - 1; i >= 0; i--) {
      const pulse = pulses[i];
      const age = (now - pulse.createdAt) / 300;
      if (age >= 1) {
        pulses.splice(i, 1);
        continue;
      }
      const rad = 20 + age * (CATCH_RADIUS - 12);
      ctx.beginPath();
      ctx.ellipse(pulse.x, pulse.y + 4, rad, rad * 0.78, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 107, 74, ${0.9 * (1 - age)})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // 5b. Gelombang umpan suara (decoy) di lantai
    for (let i = decoyPulses.length - 1; i >= 0; i--) {
      const dp = decoyPulses[i];
      const age = (now - dp.createdAt) / 1400;
      if (age >= 1) {
        decoyPulses.splice(i, 1);
        continue;
      }
      const rad = 16 + age * 110;
      ctx.beginPath();
      ctx.ellipse(dp.x, dp.y + 4, rad, rad * 0.78, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.85 * (1 - age)})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Cek tempat sembunyi terdekat untuk penyembunyi
    let nearestSpotId = null;
    if (
      selfPlayer &&
      latestState &&
      latestState.selfRole === 'hider' &&
      !latestState.selfCaught &&
      !latestState.selfHiding
    ) {
      let bestD2 = HIDE_INTERACT_RADIUS * HIDE_INTERACT_RADIUS;
      for (const spot of gameMap.hidingSpots) {
        const dx = selfPlayer.x - spot.x;
        const dy = selfPlayer.y - spot.y;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestD2) {
          bestD2 = d2;
          nearestSpotId = spot.id;
        }
      }
    }

    // 6. Y-Sorting semua objek 3D (Dinding, Furnitur, Tempat Sembunyi, Pemain)
    const drawables = [];

    for (const wall of gameMap.walls) {
      drawables.push({
        sortY: wall.y + wall.h,
        draw: () => {
          if (wall.kind === 'furniture') drawFurniture3D(wall, now);
          else drawWall3D(wall);
        },
      });
    }

    for (const spot of gameMap.hidingSpots) {
      const isMine = latestState && latestState.selfHidingSpotId === spot.id;
      drawables.push({
        sortY: spot.y + 12,
        draw: () => drawHidingSpot3D(spot, spot.id === nearestSpotId, isMine),
      });
    }

    for (const p of players) {
      drawables.push({
        sortY: p.y + 12 + (p.id === selfId ? 0.1 : 0),
        draw: () => drawPlayer3D(p, p.id === selfId, now),
      });
    }

    drawables.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawables) {
      item.draw();
    }

    // 7. Kunang-kunang di Taman Dalam (hanya jika tidak tertutup kegelapan pencari)
    for (const ff of fireflies) {
      const fx = ff.x + Math.sin(now * 0.0012 * ff.speed + ff.phase) * 16;
      const fy = ff.y + Math.cos(now * 0.0015 * ff.speed + ff.phase) * 12;
      const alpha = 0.35 + 0.45 * Math.sin(now * 0.004 + ff.phase);
      ctx.beginPath();
      ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(190, 242, 100, ${Math.max(0.1, alpha)})`;
      ctx.fill();
    }

    // Prompt di dekat tempat sembunyi untuk penyembunyi
    if (nearestSpotId && selfPlayer) {
      const spot = gameMap.hidingSpots.find((s) => s.id === nearestSpotId);
      if (spot) {
        ctx.fillStyle = 'rgba(12, 15, 24, 0.9)';
        roundRect(ctx, spot.x - 58, spot.y - 68, 116, 22, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 202, 58, 0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#ffca3a';
        ctx.font = '700 11.5px Segoe UI, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Spasi: Sembunyi', spot.x, spot.y - 57);
      }
    }

    ctx.restore();

    // 8. Efek lingkaran cahaya (Jarak Pandang Terbatas Pencari) & atmosfer
    if (
      latestState &&
      latestState.selfRole === 'seeker' &&
      latestState.phase === 'seeking' &&
      selfPlayer
    ) {
      const sx = vw / 2 + (selfPlayer.x - camera.x) * camera.zoom;
      const sy = vh / 2 + (selfPlayer.y - 10 - camera.y) * camera.zoom;
      const rScreen = visionRadius * camera.zoom;

      // Sorotan lentera hangat di dalam lingkaran pandang
      const warmGlow = ctx.createRadialGradient(sx, sy, 8, sx, sy, rScreen);
      warmGlow.addColorStop(0, 'rgba(255, 210, 130, 0.09)');
      warmGlow.addColorStop(0.65, 'rgba(255, 180, 90, 0.02)');
      warmGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = warmGlow;
      ctx.fillRect(0, 0, vw, vh);

      // Suara & denyut visual detak jantung saat dekat penyembunyi
      const prox = latestState.seekerProximity || 0;
      if (prox > 0) {
        const beatInterval = prox === 3 ? 460 : prox === 2 ? 750 : 1200;
        if (now - lastHeartbeatAt >= beatInterval) {
          lastHeartbeatAt = now;
          sfx.playHeartbeat(prox);
        }

        if (prox >= 2) {
          const beatAge = Math.min(1, (now - lastHeartbeatAt) / 360);
          const throbAlpha = (1 - beatAge) * (prox === 3 ? 0.24 : 0.12);
          const heartGlow = ctx.createRadialGradient(sx, sy, rScreen * 0.45, sx, sy, rScreen);
          heartGlow.addColorStop(0, 'rgba(239, 68, 68, 0)');
          heartGlow.addColorStop(0.85, `rgba(239, 68, 68, ${throbAlpha})`);
          heartGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = heartGlow;
          ctx.fillRect(0, 0, vw, vh);
        }
      }

      // Kegelapan pekat di luar jarak pandang
      const darkGrad = ctx.createRadialGradient(sx, sy, rScreen * 0.62, sx, sy, rScreen);
      darkGrad.addColorStop(0, 'rgba(4, 6, 12, 0)');
      darkGrad.addColorStop(0.8, 'rgba(4, 6, 12, 0.68)');
      darkGrad.addColorStop(1, 'rgba(4, 6, 12, 0.985)');

      ctx.fillStyle = darkGrad;
      ctx.fillRect(0, 0, vw, vh);
    } else {
      // Vignette sinematik tipis untuk penyembunyi / penonton
      const vig = ctx.createRadialGradient(
        vw / 2,
        vh / 2,
        Math.min(vw, vh) * 0.35,
        vw / 2,
        vh / 2,
        Math.max(vw, vh) * 0.78
      );
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(4, 6, 12, 0.36)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, vw, vh);
    }

    // 9. Gambar Peta Kecil (Minimap)
    drawMinimap(players, selfPlayer, vw, vh, now);
  }

  function drawMinimap(players, selfPlayer, vw, vh, now) {
    if (!gameMap || !minimapCtx) return;

    const mw = minimapCanvas.width;
    const mh = minimapCanvas.height;
    const sx = mw / gameMap.width;
    const sy = mh / gameMap.height;

    minimapCtx.clearRect(0, 0, mw, mh);

    // Ruangan pada minimap
    for (const room of gameMap.rooms) {
      minimapCtx.fillStyle = room.floorColor;
      minimapCtx.fillRect(room.x * sx, room.y * sy, room.w * sx, room.h * sy);
    }

    // Pintu
    minimapCtx.fillStyle = '#8b6852';
    for (const door of gameMap.doors) {
      minimapCtx.fillRect(door.x * sx, door.y * sy, Math.max(2, door.w * sx), Math.max(2, door.h * sy));
    }

    // Dinding & furnitur
    for (const wall of gameMap.walls) {
      minimapCtx.fillStyle = wall.kind === 'wall' ? '#64748b' : '#475569';
      minimapCtx.fillRect(
        wall.x * sx,
        wall.y * sy,
        Math.max(1.5, wall.w * sx),
        Math.max(1.5, wall.h * sy)
      );
    }

    // Titik tempat sembunyi kecil
    minimapCtx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    for (const spot of gameMap.hidingSpots) {
      minimapCtx.beginPath();
      minimapCtx.arc(spot.x * sx, spot.y * sy, 1.8, 0, Math.PI * 2);
      minimapCtx.fill();
    }

    // Jika Pencari sedang mencari, beri bayangan gelap di luar jarak pandang pada minimap
    if (
      latestState &&
      latestState.selfRole === 'seeker' &&
      latestState.phase === 'seeking' &&
      selfPlayer
    ) {
      minimapCtx.save();
      minimapCtx.fillStyle = 'rgba(4, 6, 12, 0.72)';
      minimapCtx.beginPath();
      minimapCtx.rect(0, 0, mw, mh);
      minimapCtx.arc(
        selfPlayer.x * sx,
        selfPlayer.y * sy,
        visionRadius * sx,
        0,
        Math.PI * 2,
        true
      );
      minimapCtx.fill();
      minimapCtx.restore();
    }

    // Pemain yang terlihat di snapshot
    for (const p of players) {
      if (p.caught) continue;
      const px = p.x * sx;
      const py = p.y * sy;
      const isMe = p.id === selfId;

      if (isMe) {
        const pulse = 4.2 + Math.sin(now * 0.008) * 1.1;
        minimapCtx.beginPath();
        minimapCtx.arc(px, py, pulse, 0, Math.PI * 2);
        minimapCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        minimapCtx.lineWidth = 1.5;
        minimapCtx.stroke();
      }

      minimapCtx.beginPath();
      minimapCtx.arc(px, py, isMe ? 3.2 : p.role === 'seeker' ? 3.2 : 2.6, 0, Math.PI * 2);
      minimapCtx.fillStyle = p.role === 'seeker' ? '#ef4444' : p.color;
      minimapCtx.fill();
      if (isMe || p.role === 'seeker') {
        minimapCtx.strokeStyle = '#ffffff';
        minimapCtx.lineWidth = 1;
        minimapCtx.stroke();
      }
    }

    // Kotak area kamera yang sedang dilihat (berguna saat digeser kiri/kanan)
    const viewWWorld = vw / (camera.zoom || 1);
    const viewHWorld = vh / (camera.zoom || 1);
    const vx = (camera.x - viewWWorld / 2) * sx;
    const vy = (camera.y - viewHWorld / 2) * sy;
    const vwm = viewWWorld * sx;
    const vhm = viewHWorld * sy;

    minimapCtx.strokeStyle = 'rgba(255, 202, 58, 0.85)';
    minimapCtx.lineWidth = 1.4;
    minimapCtx.strokeRect(vx, vy, vwm, vhm);
  }

  resizeCanvas();
  requestAnimationFrame(renderFrame);
})();
