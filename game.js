// ============================================================================
// CONFIGURACIÓN DE NOTIFICACIÓN POR CORREO (RSVP con Web3Forms)
// ============================================================================
const RSVP_CONFIG = {
  web3formsKey: '4c1dc80e-6018-4ee4-8309-e21047faf792',
  emailDestino: 'alanamorao@gmail.com',
  asunto: '🥩🔥 Parrillada de Cristoherd (27 Dic)',
};

const rootHtml = document.documentElement;
const gameSection = document.getElementById('game-section');
const inviteSection = document.getElementById('invite-section');
const canvas = document.getElementById('pacman-canvas');
const ctx = canvas.getContext('2d');

const overlay = document.getElementById('game-overlay');
const overlayTag = document.getElementById('overlay-tag');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const btnStart = document.getElementById('btn-start');
const btnSkip = document.getElementById('btn-skip');
const btnSkipOverlay = document.getElementById('btn-skip-overlay');
const btnReplay = document.getElementById('btn-replay');

const beerCountEl = document.getElementById('beer-count');
const scoreCountEl = document.getElementById('score-count');
const livesDisplayEl = document.getElementById('lives-display');

const btnTheme = document.getElementById('btn-theme');
const btnThemeInvite = document.getElementById('btn-theme-invite');
const themeIcon = document.getElementById('theme-icon');
const btnFullscreen = document.getElementById('btn-fullscreen');
const btnFullscreenInvite = document.getElementById('btn-fullscreen-invite');
const btnAudio = document.getElementById('btn-audio');
const audioIcon = document.getElementById('audio-icon');

const rotateBanner = document.getElementById('rotate-banner');
const btnDismissRotate = document.getElementById('btn-dismiss-rotate');

const loadingScreen = document.getElementById('loading-screen');
const loadingText = document.getElementById('loading-text');
const loadingBarFill = document.getElementById('loading-bar-fill');
const loadingPercent = document.getElementById('loading-percent');

const rsvpForm = document.getElementById('rsvp-form');
const rsvpStatus = document.getElementById('rsvp-status');
const btnSubmitRsvp = document.getElementById('btn-submit-rsvp');
const rsvpFallback = document.getElementById('rsvp-fallback');
const rsvpMailtoLink = document.getElementById('rsvp-mailto-link');

let theme = 'night';
let rotateDismissed = false;

// ============================================================================
// AUDIO ESTILO PAC-MAN (Intro clásica, Waka-Waka, Modo Poder, Comer Fantasma)
// ============================================================================
let audioCtx = null;
let audioMuted = false;
let sirenInterval = null;
let wakaToggle = false;

function ensureAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function playTone(freq, duration, type = 'square', volume = 0.055, delay = 0, slideTo = null) {
  if (audioMuted || !audioCtx) return;
  const now = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
  }
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

// Melodía clásica de inicio estilo Pac-Man
function playPacIntro() {
  const notes = [
    [493.88, 0.00, 0.11], [987.77, 0.12, 0.11], [739.99, 0.24, 0.11], [622.25, 0.36, 0.11],
    [987.77, 0.48, 0.08], [739.99, 0.58, 0.14], [622.25, 0.74, 0.18],
    [523.25, 0.94, 0.11], [1046.5, 1.06, 0.11], [783.99, 1.18, 0.11], [659.25, 1.30, 0.11],
    [1046.5, 1.42, 0.08], [783.99, 1.52, 0.14], [659.25, 1.68, 0.20],
  ];
  for (const [f, d, dur] of notes) {
    playTone(f, dur, 'square', 0.05, d);
  }
}

// Sirena de fondo estilo Pac-Man (cambia cuando los fantasmas están asustados)
function startMusic() {
  ensureAudio();
  if (sirenInterval) clearInterval(sirenInterval);
  let step = 0;
  sirenInterval = setInterval(() => {
    if (state !== 'playing' || audioMuted) return;
    if (frightTimer > 0) {
      // Sonido rápido de persecución cuando tomaste cerveza
      const f = step % 2 === 0 ? 520 : 660;
      playTone(f, 0.11, 'triangle', 0.04, 0);
    } else {
      // Sirena clásica sutil del laberinto
      const siren = [220, 260, 300, 260];
      playTone(siren[step % siren.length], 0.16, 'sine', 0.028, 0);
    }
    step++;
  }, 190);
}

function stopMusic() {
  if (sirenInterval) {
    clearInterval(sirenInterval);
    sirenInterval = null;
  }
}

// Waka-Waka clásico al comer puntos
function sfxWaka() {
  wakaToggle = !wakaToggle;
  const startF = wakaToggle ? 290 : 440;
  const endF = wakaToggle ? 460 : 270;
  playTone(startF, 0.065, 'triangle', 0.05, 0, endF);
}

function sfxBeer() {
  playTone(523.25, 0.08, 'square', 0.06, 0);
  playTone(659.25, 0.08, 'square', 0.06, 0.07);
  playTone(783.99, 0.12, 'square', 0.07, 0.14);
  playTone(1046.5, 0.16, 'square', 0.07, 0.22);
}

function sfxEatGhost() {
  playTone(300, 0.18, 'sawtooth', 0.06, 0, 920);
}

function sfxHit() {
  playTone(460, 0.12, 'sawtooth', 0.07, 0, 280);
  playTone(300, 0.14, 'sawtooth', 0.07, 0.12, 160);
  playTone(180, 0.25, 'sawtooth', 0.07, 0.26, 80);
}

function sfxWin() {
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
    playTone(f, 0.16, 'square', 0.06, idx * 0.09);
  });
}

btnAudio.addEventListener('click', () => {
  ensureAudio();
  audioMuted = !audioMuted;
  audioIcon.textContent = audioMuted ? '🔇' : '🔊';
});

// ============================================================================
// TEMA DÍA/NOCHE, PANTALLA COMPLETA Y ORIENTACIÓN
// ============================================================================
function toggleTheme() {
  theme = theme === 'night' ? 'day' : 'night';
  rootHtml.setAttribute('data-theme', theme);
  const icon = theme === 'night' ? '☀️' : '🌙';
  themeIcon.textContent = icon;
  document.querySelectorAll('.theme-icon-sync').forEach((el) => (el.textContent = icon));
}

btnTheme.addEventListener('click', toggleTheme);
btnThemeInvite.addEventListener('click', toggleTheme);

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  } else if (document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
}

btnFullscreen.addEventListener('click', toggleFullscreen);
btnFullscreenInvite.addEventListener('click', toggleFullscreen);

function checkOrientationPrompt() {
  if (rotateDismissed || !inviteSection.classList.contains('hidden')) {
    rotateBanner.classList.add('hidden');
    return;
  }
  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const isPortrait = window.innerHeight > window.innerWidth;
  rotateBanner.classList.toggle('hidden', !(isTouch && isPortrait && window.innerWidth <= 1024));
}

window.addEventListener('resize', checkOrientationPrompt);
window.addEventListener('orientationchange', checkOrientationPrompt);
btnDismissRotate.addEventListener('click', () => {
  rotateDismissed = true;
  rotateBanner.classList.add('hidden');
});
checkOrientationPrompt();

// ============================================================================
// PANTALLA DE CARGA
// ============================================================================
function showLoading(label = 'CARGANDO...', durationMs = 550, onDone = null) {
  loadingText.textContent = label;
  loadingScreen.classList.remove('hidden', 'fade-out');
  let progress = 0;
  const stepMs = 25;
  const inc = 100 / Math.max(1, durationMs / stepMs);

  const timer = setInterval(() => {
    progress = Math.min(100, progress + inc);
    const pct = Math.round(progress);
    loadingBarFill.style.width = `${pct}%`;
    loadingPercent.textContent = `${pct}%`;

    if (progress >= 100) {
      clearInterval(timer);
      setTimeout(() => {
        loadingScreen.classList.add('fade-out');
        if (onDone) onDone();
      }, 90);
    }
  }, stepMs);
}

showLoading('CARGANDO LABERINTO...', 650);

// ============================================================================
// LABERINTO PAC-MAN CON TÚNEL LATERAL (fila 5), SÚPER PASTILLAS Y PARRILLADA
// 1 = muro, 0 = punto, 2 = cerveza, 3 = carne bonus, 4 = súper pastilla, 9 = vacío
// ============================================================================
const BASE_MAP = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,2,0,0,4,1,0,0,0,1,4,0,0,2,1],
  [1,0,1,1,0,1,0,1,0,1,0,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,0,1,1,9,9,9,1,1,0,1,0,1],
  [9,2,0,0,0,0,9,9,9,0,0,0,0,2,9],
  [1,0,1,0,1,1,1,1,1,1,1,0,1,0,1],
  [1,0,0,0,0,0,0,9,0,0,0,0,0,0,1],
  [1,0,1,1,0,1,0,1,0,1,0,1,1,0,1],
  [1,2,0,4,0,1,0,0,0,1,0,4,0,2,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

const COLS = 15;
const ROWS = 11;
const TILE = 40;
const TOTAL_BEERS = 6;
const BEER_WORDS = ['¡SALUD!', '¡BIEN FRÍA!', '¡MODO PODER!', '¡OTRA!', '¡CASI!', '¡PARRILLADA!'];

canvas.width = COLS * TILE;
canvas.height = ROWS * TILE;

let grid = [];
let state = 'idle'; // 'idle' | 'playing' | 'gameover' | 'won'
let beersCollected = 0;
let score = 0;
let lives = 3;
let frame = 0;
let invulnTimer = 0;
let ghostWaitTimer = 0;
let frightTimer = 0;
let bonusSpawned = false;
let loopId = null;

let floatingTexts = [];
let sparkles = [];

const DIRS = {
  up: { dx: 0, dy: -1, angle: -Math.PI / 2 },
  down: { dx: 0, dy: 1, angle: Math.PI / 2 },
  left: { dx: -1, dy: 0, angle: Math.PI },
  right: { dx: 1, dy: 0, angle: 0 },
};

const pac = {
  col: 7,
  row: 7,
  targetCol: 7,
  targetRow: 7,
  x: 7 * TILE + TILE / 2,
  y: 7 * TILE + TILE / 2,
  dir: 'right',
  nextDir: 'right',
  speed: 3.25,
};

let ghosts = [];

function createGhost(col, row, dir, color, speed) {
  return {
    homeCol: col,
    homeRow: row,
    col,
    row,
    targetCol: col,
    targetRow: row,
    x: col * TILE + TILE / 2,
    y: row * TILE + TILE / 2,
    dir,
    color,
    speed,
    scared: false,
  };
}

function resetPositions() {
  pac.col = 7;
  pac.row = 7;
  pac.targetCol = 7;
  pac.targetRow = 7;
  pac.x = 7 * TILE + TILE / 2;
  pac.y = 7 * TILE + TILE / 2;
  pac.dir = 'right';
  pac.nextDir = 'right';

  ghosts = [
    createGhost(6, 5, 'left', '#EF4444', 1.7),
    createGhost(7, 4, 'up', '#22D3EE', 1.8),
    createGhost(8, 5, 'right', '#A855F7', 1.7),
  ];
  // Pequeña ventaja al iniciar para que no te maten de una vez
  invulnTimer = 110;
  ghostWaitTimer = 75;
}

function initGame(autoStart = true) {
  grid = BASE_MAP.map((row) => [...row]);
  beersCollected = 0;
  score = 0;
  lives = 3;
  invulnTimer = 0;
  frightTimer = 0;
  bonusSpawned = false;
  floatingTexts = [];
  sparkles = [];
  beerCountEl.textContent = '0';
  scoreCountEl.textContent = '0';
  updateLivesUI();
  resetPositions();

  if (autoStart) {
    state = 'playing';
    overlay.classList.add('hidden');
    canvas.focus({ preventScroll: true });
    playPacIntro();
    startMusic();
  } else {
    state = 'idle';
    overlay.classList.remove('hidden');
    stopMusic();
  }
}

function updateLivesUI() {
  livesDisplayEl.textContent = lives > 0 ? '🟡'.repeat(lives) : '💀';
}

function addScore(pts) {
  score += pts;
  scoreCountEl.textContent = String(score);
}

function isWall(col, row) {
  if (row < 0 || row >= ROWS) return true;
  if (col < 0 || col >= COLS) return row !== 5; // Túnel lateral en la fila 5
  return grid[row][col] === 1;
}

function stepWithTunnel(entity, nc, nr) {
  if (nr === 5 && nc < 0) {
    entity.col = COLS - 1;
    entity.row = 5;
    entity.x = entity.col * TILE + TILE / 2;
    entity.y = entity.row * TILE + TILE / 2;
    entity.targetCol = COLS - 2;
    entity.targetRow = 5;
    return;
  }
  if (nr === 5 && nc >= COLS) {
    entity.col = 0;
    entity.row = 5;
    entity.x = entity.col * TILE + TILE / 2;
    entity.y = entity.row * TILE + TILE / 2;
    entity.targetCol = 1;
    entity.targetRow = 5;
    return;
  }
  entity.targetCol = nc;
  entity.targetRow = nr;
}

function moveTowardsTarget(entity) {
  const tx = entity.targetCol * TILE + TILE / 2;
  const ty = entity.targetRow * TILE + TILE / 2;
  const dx = tx - entity.x;
  const dy = ty - entity.y;
  const dist = Math.hypot(dx, dy);

  const spd = entity.scared ? entity.speed * 0.72 : entity.speed;
  if (dist <= spd) {
    entity.x = tx;
    entity.y = ty;
    entity.col = entity.targetCol;
    entity.row = entity.targetRow;
    return true;
  }

  entity.x += (dx / dist) * spd;
  entity.y += (dy / dist) * spd;
  return false;
}

function spawnSparkles(x, y, color = '#F2C94C') {
  for (let i = 0; i < 12; i++) {
    sparkles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 5.5,
      vy: (Math.random() - 0.5) * 5.5,
      r: 2 + Math.random() * 2.5,
      alpha: 1,
      color,
    });
  }
}

function updatePac() {
  const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' };
  if (pac.nextDir === opposite[pac.dir] && (pac.col !== pac.targetCol || pac.row !== pac.targetRow)) {
    const oldCol = pac.col;
    const oldRow = pac.row;
    pac.col = pac.targetCol;
    pac.row = pac.targetRow;
    pac.targetCol = oldCol;
    pac.targetRow = oldRow;
    pac.dir = pac.nextDir;
  }

  const arrived = moveTowardsTarget(pac);
  if (!arrived) return;

  const cell = grid[pac.row][pac.col];
  if (cell === 0) {
    grid[pac.row][pac.col] = 9;
    addScore(10);
    sfxWaka();
  } else if (cell === 3) {
    grid[pac.row][pac.col] = 9;
    addScore(500);
    floatingTexts.push({ x: pac.x, y: pac.y - 14, text: '+500 PARRILLA', alpha: 1 });
    spawnSparkles(pac.x, pac.y, '#EF4444');
    sfxBeer();
  } else if (cell === 4) {
    grid[pac.row][pac.col] = 9;
    addScore(50);
    floatingTexts.push({ x: pac.x, y: pac.y - 14, text: '¡A COMER!', alpha: 1 });
    spawnSparkles(pac.x, pac.y, '#38BDF8');
    sfxBeer();
    // Súper pastilla: asusta a los fantasmas por ~5.5 segundos
    frightTimer = 330;
    ghosts.forEach((g) => (g.scared = true));
  } else if (cell === 2) {
    grid[pac.row][pac.col] = 9;
    addScore(100);
    const label = BEER_WORDS[Math.min(beersCollected, BEER_WORDS.length - 1)];
    floatingTexts.push({ x: pac.x, y: pac.y - 14, text: label, alpha: 1 });
    spawnSparkles(pac.x, pac.y, '#F2C94C');
    sfxBeer();

    beersCollected++;
    beerCountEl.textContent = String(beersCollected);

    if (beersCollected === 3 && !bonusSpawned) {
      bonusSpawned = true;
      grid[7][7] = 3; // Carne bonus en el centro
    }

    if (beersCollected >= TOTAL_BEERS) {
      sfxWin();
      unlockInvitation(true);
      return;
    }
  }

  const tryDirs = [pac.nextDir, pac.dir];
  for (const dKey of tryDirs) {
    const d = DIRS[dKey];
    const nc = pac.col + d.dx;
    const nr = pac.row + d.dy;
    if (!isWall(nc, nr)) {
      pac.dir = dKey;
      stepWithTunnel(pac, nc, nr);
      break;
    }
  }
}

function updateGhosts() {
  if (ghostWaitTimer > 0) return;
  const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' };

  for (const g of ghosts) {
    const arrived = moveTowardsTarget(g);
    if (arrived) {
      const valid = Object.keys(DIRS).filter((k) => {
        const d = DIRS[k];
        return !isWall(g.col + d.dx, g.row + d.dy);
      });

      const nonReverse = valid.filter((k) => k !== opposite[g.dir]);
      const choices = nonReverse.length > 0 ? nonReverse : valid;

      if (choices.length > 0) {
        if (g.scared) {
          // Huir de Pac-Man cuando está asustado
          choices.sort((a, b) => {
            const da = DIRS[a];
            const db = DIRS[b];
            const distA = Math.hypot(g.col + da.dx - pac.col, g.row + da.dy - pac.row);
            const distB = Math.hypot(g.col + db.dx - pac.col, g.row + db.dy - pac.row);
            return distB - distA;
          });
          g.dir = choices[0];
        } else if (Math.random() < 0.48) {
          choices.sort((a, b) => {
            const da = DIRS[a];
            const db = DIRS[b];
            const distA = Math.hypot(g.col + da.dx - pac.col, g.row + da.dy - pac.row);
            const distB = Math.hypot(g.col + db.dx - pac.col, g.row + db.dy - pac.row);
            return distA - distB;
          });
          g.dir = choices[0];
        } else {
          g.dir = choices[Math.floor(Math.random() * choices.length)];
        }

        const d = DIRS[g.dir];
        stepWithTunnel(g, g.col + d.dx, g.row + d.dy);
      }
    }

    // Colisión con Pac-Man
    const dist = Math.hypot(pac.x - g.x, pac.y - g.y);
    if (dist < TILE * 0.58) {
      if (g.scared) {
        // ¡Pac-Man se come al fantasma!
        addScore(200);
        sfxEatGhost();
        floatingTexts.push({ x: g.x, y: g.y - 12, text: '+200', alpha: 1 });
        spawnSparkles(g.x, g.y, '#38BDF8');
        g.col = g.homeCol;
        g.row = g.homeRow;
        g.targetCol = g.homeCol;
        g.targetRow = g.homeRow;
        g.x = g.homeCol * TILE + TILE / 2;
        g.y = g.homeRow * TILE + TILE / 2;
        g.scared = false;
      } else if (invulnTimer <= 0) {
        lives--;
        updateLivesUI();
        sfxHit();
        spawnSparkles(pac.x, pac.y, '#EF4444');
        if (lives <= 0) {
          showGameOver();
          return;
        }
        resetPositions();
        return;
      }
    }
  }
}

function showGameOver() {
  state = 'gameover';
  stopMusic();
  overlayTag.textContent = 'FIN DE PARTIDA';
  overlayTitle.textContent = 'Te atraparon los fantasmas';
  overlayDesc.textContent = `Lograste ${score} puntos y ${beersCollected} de ${TOTAL_BEERS} cervezas. ¡Dale otra vez!`;
  btnStart.textContent = '↻ Reintentar';
  overlay.classList.remove('hidden');
}

function unlockInvitation(withConfetti = true) {
  state = 'won';
  stopMusic();
  if (loopId) cancelAnimationFrame(loopId);
  gameSection.classList.add('hidden');
  rotateBanner.classList.add('hidden');
  inviteSection.classList.remove('hidden');
  if (withConfetti) launchConfetti();
}

// ============================================================================
// RENDERIZADO DEL LABERINTO (Estilo Pac-Man Clásico Auténtico)
// ============================================================================
function drawMaze() {
  const isNight = theme === 'night';
  ctx.fillStyle = isNight ? '#05060B' : '#ECE6D8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = grid[r][c];
      const x = c * TILE;
      const y = r * TILE;

      if (cell === 1) {
        ctx.fillStyle = isNight ? '#0E1736' : '#DDD4BE';
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        ctx.strokeStyle = isNight ? '#3B82F6' : '#9E6F0A';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
      } else if (cell === 0) {
        ctx.fillStyle = isNight ? '#FDE68A' : '#9E6F0A';
        ctx.beginPath();
        ctx.arc(x + TILE / 2, y + TILE / 2, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (cell === 2) {
        drawBeer(x + TILE / 2, y + TILE / 2);
      } else if (cell === 3) {
        drawSteak(x + TILE / 2, y + TILE / 2);
      } else if (cell === 4) {
        drawPowerPellet(x + TILE / 2, y + TILE / 2);
      }
    }
  }

  // Indicadores visuales de los portales laterales en la fila 5
  ctx.save();
  ctx.fillStyle = isNight ? 'rgba(56, 189, 248, 0.55)' : 'rgba(158, 111, 10, 0.55)';
  ctx.font = '700 12px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⇄', 10, 5 * TILE + TILE / 2);
  ctx.fillText('⇄', COLS * TILE - 10, 5 * TILE + TILE / 2);
  ctx.restore();
}

function drawBeer(cx, cy) {
  const bob = Math.sin(frame * 0.1 + cx) * 2.2;
  ctx.save();
  ctx.translate(cx, cy + bob);

  ctx.fillStyle = 'rgba(242, 201, 76, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#F2C94C';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(7, 1, 4.5, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-7, -5, 13, 15);

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-4, -6, 3.8, 0, Math.PI * 2);
  ctx.arc(0, -7, 4.2, 0, Math.PI * 2);
  ctx.arc(4, -6, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPowerPellet(cx, cy) {
  const pulse = 6.5 + Math.sin(frame * 0.16) * 2;
  ctx.save();
  ctx.shadowColor = '#38BDF8';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, pulse * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSteak(cx, cy) {
  const bob = Math.sin(frame * 0.14) * 2.5;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 8, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FCA5A5';
  ctx.beginPath();
  ctx.arc(-4, -1, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPac() {
  if (invulnTimer > 0 && Math.floor(invulnTimer / 6) % 2 === 0) return;

  const mouth = 0.2 + Math.abs(Math.sin(frame * 0.25)) * 0.24;
  const angle = DIRS[pac.dir].angle;

  ctx.save();
  ctx.translate(pac.x, pac.y);
  ctx.rotate(angle);
  ctx.shadowColor = '#FACC15';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 14, mouth * Math.PI, (2 - mouth) * Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGhosts() {
  const blinking = frightTimer > 0 && frightTimer < 65 && Math.floor(frightTimer / 8) % 2 === 0;

  for (const g of ghosts) {
    ctx.save();
    ctx.translate(g.x, g.y);

    const bodyColor = g.scared ? (blinking ? '#FFFFFF' : '#2563EB') : g.color;
    ctx.shadowColor = bodyColor;
    ctx.shadowBlur = 10;
    ctx.fillStyle = bodyColor;

    ctx.beginPath();
    ctx.arc(0, -2, 13, Math.PI, 0);
    ctx.lineTo(13, 12);
    ctx.lineTo(6, 8);
    ctx.lineTo(0, 12);
    ctx.lineTo(-6, 8);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    if (g.scared) {
      // Carita asustada clásica
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-5, -4, 3, 3);
      ctx.fillRect(2, -4, 3, 3);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, 4);
      ctx.lineTo(-3, 2);
      ctx.lineTo(0, 4);
      ctx.lineTo(3, 2);
      ctx.lineTo(6, 4);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-4.5, -3, 3.5, 0, Math.PI * 2);
      ctx.arc(4.5, -3, 3.5, 0, Math.PI * 2);
      ctx.fill();

      const d = DIRS[g.dir];
      ctx.fillStyle = '#090A10';
      ctx.beginPath();
      ctx.arc(-4.5 + d.dx * 1.4, -3 + d.dy * 1.4, 1.8, 0, Math.PI * 2);
      ctx.arc(4.5 + d.dx * 1.4, -3 + d.dy * 1.4, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawEffects() {
  for (let i = sparkles.length - 1; i >= 0; i--) {
    const p = sparkles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= 0.035;
    if (p.alpha <= 0) {
      sparkles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 0.9;
    ft.alpha -= 0.025;
    if (ft.alpha <= 0) {
      floatingTexts.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = ft.alpha;
    ctx.font = '700 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F2C94C';
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

function gameLoop() {
  frame++;
  if (invulnTimer > 0) invulnTimer--;
  if (ghostWaitTimer > 0) ghostWaitTimer--;
  if (frightTimer > 0) {
    frightTimer--;
    if (frightTimer === 0) ghosts.forEach((g) => (g.scared = false));
  }

  if (state === 'playing') {
    updatePac();
    if (state === 'playing') updateGhosts();
  }

  drawMaze();
  drawPac();
  drawGhosts();
  drawEffects();

  loopId = requestAnimationFrame(gameLoop);
}

initGame(false);
loopId = requestAnimationFrame(gameLoop);

// ============================================================================
// CONTROLES ÁGILES (FLECHAS PC, WASD, SWIPE CONTINUO CON DEDOS Y D-PAD)
// ============================================================================
function setDirection(dir) {
  if (state === 'playing' && pac.nextDir !== dir) {
    pac.nextDir = dir;
  }
}

window.addEventListener('keydown', (e) => {
  const map = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  if (map[e.code] && state === 'playing') {
    e.preventDefault();
    setDirection(map[e.code]);
  }
});

let touchX = null;
let touchY = null;
canvas.addEventListener('touchstart', (e) => {
  touchX = e.touches[0].clientX;
  touchY = e.touches[0].clientY;
}, { passive: true });

canvas.addEventListener('touchmove', (e) => {
  if (touchX === null || touchY === null || state !== 'playing') return;
  const cx = e.touches[0].clientX;
  const cy = e.touches[0].clientY;
  const dx = cx - touchX;
  const dy = cy - touchY;

  if (Math.max(Math.abs(dx), Math.abs(dy)) >= 14) {
    if (Math.abs(dx) > Math.abs(dy)) {
      setDirection(dx > 0 ? 'right' : 'left');
    } else {
      setDirection(dy > 0 ? 'down' : 'up');
    }
    touchX = cx;
    touchY = cy;
  }
}, { passive: true });

canvas.addEventListener('touchend', () => {
  touchX = null;
  touchY = null;
}, { passive: true });

document.querySelectorAll('.dpad-btn').forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    setDirection(btn.dataset.dir);
  });
});

btnStart.addEventListener('click', () => {
  ensureAudio();
  showLoading('INICIANDO PARTIDA...', 350, () => initGame(true));
});
btnSkip.addEventListener('click', () => {
  showLoading('ABRIENDO INVITACIÓN...', 350, () => unlockInvitation(false));
});
btnSkipOverlay.addEventListener('click', () => {
  showLoading('ABRIENDO INVITACIÓN...', 350, () => unlockInvitation(false));
});
btnReplay.addEventListener('click', () => {
  ensureAudio();
  showLoading('CARGANDO LABERINTO...', 350, () => {
    inviteSection.classList.add('hidden');
    gameSection.classList.remove('hidden');
    checkOrientationPrompt();
    initGame(true);
    loopId = requestAnimationFrame(gameLoop);
  });
});

// ============================================================================
// CONFETI DORADO
// ============================================================================
function launchConfetti() {
  const cCanvas = document.getElementById('confetti-canvas');
  const cCtx = cCanvas.getContext('2d');
  cCanvas.width = window.innerWidth;
  cCanvas.height = window.innerHeight;

  const colors = ['#F2C94C', '#3B82F6', '#FCFBF7', '#34D399'];
  const pieces = Array.from({ length: 85 }, () => ({
    x: Math.random() * cCanvas.width,
    y: -20 - Math.random() * 120,
    w: 7 + Math.random() * 5,
    h: 5 + Math.random() * 4,
    vy: 2.6 + Math.random() * 3.2,
    vx: (Math.random() - 0.5) * 2.8,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.18,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  let ticks = 0;
  function step() {
    ticks++;
    cCtx.clearRect(0, 0, cCanvas.width, cCanvas.height);
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vRot;
      cCtx.save();
      cCtx.translate(p.x, p.y);
      cCtx.rotate(p.rot);
      cCtx.fillStyle = p.color;
      cCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      cCtx.restore();
    }
    if (ticks < 150) requestAnimationFrame(step);
    else cCtx.clearRect(0, 0, cCanvas.width, cCanvas.height);
  }
  requestAnimationFrame(step);
}

// ============================================================================
// FORMULARIO RSVP POR CORREO
// ============================================================================
rsvpForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const nombre = document.getElementById('guest-name').value.trim();
  const asistencia = rsvpForm.querySelector('input[name="asistencia"]:checked').value;
  const mensaje = document.getElementById('guest-note').value.trim();
  if (!nombre) return;

  const mailBody = `Confirmación Parrillada de Cristoherd (27 Dic · 1:30 PM)\n\nInvitado: ${nombre}\nRespuesta: ${asistencia}\nMensaje: ${mensaje || 'Sin mensaje'}`;
  rsvpMailtoLink.href = `mailto:${RSVP_CONFIG.emailDestino}?subject=${encodeURIComponent(
    `${RSVP_CONFIG.asunto} — ${nombre}`
  )}&body=${encodeURIComponent(mailBody)}`;

  if (!navigator.onLine || RSVP_CONFIG.web3formsKey === 'PON_TU_ACCESS_KEY_AQUI') {
    rsvpStatus.className = 'rsvp-status warn';
    rsvpStatus.textContent = 'Falta configurar el Access Key o envíalo directo por correo:';
    rsvpFallback.classList.remove('hidden');
    return;
  }

  btnSubmitRsvp.disabled = true;
  btnSubmitRsvp.textContent = 'Enviando...';
  rsvpStatus.textContent = '';
  rsvpFallback.classList.add('hidden');

  try {
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: RSVP_CONFIG.web3formsKey,
        subject: `🥩🔥 [${asistencia.includes('Sí') ? 'CONFIRMADO' : 'NO ASISTE'}] ${nombre} — Cristoherd (27 Dic)`,
        from_name: '🍺 Invitación VIP · Cristoherd',
        '🎉 Evento': 'Cumpleaños de Cristoherd · Parrillada (Dom 27 Dic · 1:30 PM)',
        '👤 Invitado': nombre,
        '✅ Respuesta': asistencia.includes('Sí') ? '🍻 Sí, ¡ahí estará!' : '❌ No podrá asistir',
        '💬 Mensaje / Acompañantes': mensaje || 'Sin mensaje adicional',
        '📍 Ubicación': 'P.º Los Ilustres, Caracas 1041',
        '🕒 Confirmado el': new Date().toLocaleString('es-VE'),
      }),
    });

    const data = await response.json();
    if (!response.ok || !data.success) throw new Error('Error');

    rsvpStatus.className = 'rsvp-status ok';
    rsvpStatus.textContent = `¡Gracias por tu confirmación, ${nombre}!`;
    rsvpForm.reset();
  } catch (err) {
    rsvpStatus.className = 'rsvp-status warn';
    rsvpStatus.textContent = 'No se pudo enviar automáticamente. Envíalo por correo:';
    rsvpFallback.classList.remove('hidden');
  } finally {
    btnSubmitRsvp.disabled = false;
    btnSubmitRsvp.textContent = 'Confirmar asistencia';
  }
});
