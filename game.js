(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  // HUD & Overlay Elements
  const hudScore = document.getElementById("hud-score");
  const hudLevel = document.getElementById("hud-level");
  const hudTimer = document.getElementById("hud-timer");
  const hudSync = document.getElementById("hud-sync");
  const hudLap = document.getElementById("hud-lap");
  const hudThroughput = document.getElementById("hud-throughput");
  const hudBalance = document.getElementById("hud-balance");
  const hudFracture = document.getElementById("hud-fracture");
  const hudLives = document.getElementById("hud-lives");
  const hudBest = document.getElementById("hud-best");
  const btnMute = document.getElementById("btn-mute");
  const btnPause = document.getElementById("btn-pause");
  const btnSplitLap = document.getElementById("btn-split-lap");
  const btnResetChrono = document.getElementById("btn-reset-chrono");

  const overlayStart = document.getElementById("overlay-start");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayEnd = document.getElementById("overlay-end");
  const endPanel = document.getElementById("end-panel");
  const endEyebrow = document.getElementById("end-eyebrow");
  const endTitle = document.getElementById("end-title");
  const endSummary = document.getElementById("end-summary");
  const endStats = document.getElementById("end-stats");

  const btnStart = document.getElementById("btn-start");
  const btnResume = document.getElementById("btn-resume");
  const btnRestartLevel = document.getElementById("btn-restart-level");
  const btnRestartPause = document.getElementById("btn-restart-pause");
  const btnNextLevel = document.getElementById("btn-next-level");
  const btnRetry = document.getElementById("btn-retry");
  const btnMenu = document.getElementById("btn-menu");

  // Animated Main Menu & Sub-Panel Elements
  const menuPanels = document.querySelectorAll(".menu-panel");
  const menuMain = document.getElementById("menu-main");
  const menuLevels = document.getElementById("menu-levels");
  const menuInstructions = document.getElementById("menu-instructions");
  const menuSettings = document.getElementById("menu-settings");
  const menuExit = document.getElementById("menu-exit");

  const btnOpenLevels = document.getElementById("btn-open-levels");
  const btnOpenInstructions = document.getElementById("btn-open-instructions");
  const tutTabs = document.getElementById("tut-tabs");
  const tutTitle = document.getElementById("tut-title");
  const tutBody = document.getElementById("tut-body");
  const tutKeys = document.getElementById("tut-keys");
  const btnTutPrev = document.getElementById("btn-tut-prev");
  const btnTutNext = document.getElementById("btn-tut-next");
  const btnOpenSettings = document.getElementById("btn-open-settings");
  const btnLevelsPlay = document.getElementById("btn-levels-play");
  const btnMenuMusic = document.getElementById("btn-menu-music");
  const btnMenuSound = document.getElementById("btn-menu-sound");
  const btnSetMusic = document.getElementById("btn-set-music");
  const btnSetSound = document.getElementById("btn-set-sound");
  const volMusic = document.getElementById("vol-music");
  const volSfx = document.getElementById("vol-sfx");
  const btnSetDiff = document.getElementById("btn-set-diff");
  const btnExit = document.getElementById("btn-exit");
  const levelCardsContainer = document.getElementById("level-cards");

  // Procedural Web Audio SFX & Royalty-Free Level/Outcome Music
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let audioCtx = null;
  let muted = false;
  let musicEnabled = true;
  let musicVolume = 0.6;
  let sfxVolume = 0.8;
  let musicTimer = null;
  let musicStep = 0;
  let difficulty = "NORMAL"; // NORMAL | HARD
  const LEVEL_THEMES = [
    [130.81, 164.81, 196.0, 246.94, 196.0, 164.81], // L1: Cryo-Gate
    [146.83, 174.61, 220.0, 261.63, 220.0, 174.61], // L2: Thermal Drift
    [110.0, 146.83, 164.81, 220.0, 164.81, 146.83], // L3: Valve Labyrinth
    [123.47, 155.56, 185.0, 246.94, 185.0, 155.56], // L4: Chronos Surge
    [98.0, 130.81, 155.56, 196.0, 233.08, 155.56],  // L5: Frost Sovereign
  ];

  function startMusicLoop() {
    if (musicTimer || !musicEnabled) return;
    musicTimer = setInterval(() => {
      if (!musicEnabled || state === "paused" || musicVolume <= 0) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const notes = LEVEL_THEMES[levelIdx] || LEVEL_THEMES[0];
      const freq = notes[musicStep % notes.length];
      musicStep += 1;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = musicStep % 4 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.05 * musicVolume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.34);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    }, 360);
  }

  function playVictoryMusic() {
    if (!musicEnabled || musicVolume <= 0) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.22, "triangle", 0.09 * musicVolume, 20), i * 120);
    });
  }

  function playDefeatMusic() {
    if (!musicEnabled || musicVolume <= 0) return;
    [329.63, 293.66, 246.94, 196.0].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.25, "sawtooth", 0.07 * musicVolume, -20), i * 150);
    });
  }

  function stopMusicLoop() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function playTone(freq, duration, type = "square", gainVal = 0.08, slide = 0) {
    if (muted || sfxVolume <= 0) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slide !== 0) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freq + slide),
        audioCtx.currentTime + duration
      );
    }
    gain.gain.setValueAtTime(gainVal * sfxVolume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  const sfx = {
    shoot: () => playTone(620, 0.08, "square", 0.05, -260),
    hit: () => playTone(210, 0.09, "triangle", 0.08, -90),
    explode: () => playTone(120, 0.22, "sawtooth", 0.1, -75),
    powerup: () => {
      playTone(520, 0.09, "sine", 0.09, 240);
      setTimeout(() => playTone(780, 0.12, "sine", 0.09, 200), 65);
    },
    damage: () => playTone(140, 0.25, "sawtooth", 0.12, -80),
    levelUp: () => {
      playTone(440, 0.1, "triangle", 0.09, 120);
      setTimeout(() => playTone(660, 0.14, "triangle", 0.09, 180), 90);
    },
    chronoRotate: () => playTone(340, 0.035, "triangle", 0.04, 40),
    lapSplit: () => {
      playTone(880, 0.06, "sine", 0.07, 120);
      setTimeout(() => playTone(1174, 0.08, "sine", 0.06, 0), 45);
    },
    relaySync: () => {
      playTone(587, 0.1, "triangle", 0.09, 160);
      setTimeout(() => playTone(880, 0.14, "sine", 0.09, 120), 60);
    },
    supplyMove: () => playTone(480, 0.045, "sine", 0.035, 90),
    valveActivate: () => playTone(260, 0.18, "sawtooth", 0.08, 420),
    fracture: () => playTone(190, 0.12, "square", 0.07, -110),
    button: () => playTone(520, 0.04, "sine", 0.05, 80),
    victory: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.18, "triangle", 0.09, 30), i * 100);
      });
    },
  };

  // Level Definitions (5 Playable Levels)
  const LEVELS = [
    {
      num: 1,
      name: "CRYO-GATE",
      difficulty: "EASY",
      subtitle: "Single chronograph array, stable frost, unlimited practice",
      targetKills: 12,
      spawnInterval: 1.15,
      enemyTypes: ["drone"],
      obstacles: 0,
      bgTint: "#050d1a",
      accent: "#38bdf8",
    },
    {
      num: 2,
      name: "THERMAL DRIFT",
      difficulty: "MEDIUM",
      subtitle: "3 stations, faster supply, 90s countdown timer",
      targetKills: 16,
      spawnInterval: 0.95,
      enemyTypes: ["drone", "striker"],
      obstacles: 2,
      bgTint: "#071124",
      accent: "#a855f7",
    },
    {
      num: 3,
      name: "VALVE LABYRINTH",
      difficulty: "HARD",
      subtitle: "2 arrays, dual lap divisions, 1.0s relay beat",
      targetKills: 18,
      spawnInterval: 0.9,
      enemyTypes: ["drone", "striker", "sentinel"],
      obstacles: 4,
      bgTint: "#081428",
      accent: "#f59e0b",
    },
    {
      num: 4,
      name: "CHRONOS SURGE",
      difficulty: "EXPERT",
      subtitle: "Unstable icy floors, frost fractures, 60s timer",
      targetKills: 22,
      spawnInterval: 0.78,
      enemyTypes: ["striker", "sentinel", "seeker"],
      obstacles: 3,
      bgTint: "#0d1026",
      accent: "#f43f5e",
    },
    {
      num: 5,
      name: "THE FROST SOVEREIGN",
      difficulty: "BOSS",
      subtitle: "Interconnected arrays, 0.65s rapid sync & boss",
      targetKills: 1,
      spawnInterval: 2.2,
      enemyTypes: ["drone", "seeker"],
      obstacles: 0,
      boss: true,
      bgTint: "#140b24",
      accent: "#a5f3fc",
    },
  ];

  // Per-Level Progress (Unlocked, Completed, Highest Score, Earned Stars) & Achievements
  const PROGRESS_KEY = "frost_valve_level_progress";
  const ACHIEVEMENTS_KEY = "frost_valve_achievements";
  const defaultProgress = LEVELS.map((_, i) => ({
    unlocked: i === 0,
    completed: false,
    best: 0,
    stars: 0,
  }));
  let levelProgress = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null") || defaultProgress;
  let achievements = JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY) || "null") || [];

  function saveLevelProgress() {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(levelProgress));
  }

  function unlockAchievement(id) {
    if (!achievements.includes(id)) {
      achievements.push(id);
      localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(achievements));
    }
  }

  function recordLevelResult(idx, lvlScore) {
    const p = levelProgress[idx];
    p.completed = true;
    if (lvlScore > p.best) p.best = lvlScore;
    const earned = lvlScore >= 2500 ? 3 : lvlScore >= 1200 ? 2 : 1;
    if (earned > p.stars) p.stars = earned;
    if (idx + 1 < LEVELS.length) levelProgress[idx + 1].unlocked = true;
    if (idx === 0) unlockAchievement("FIRST_SECTOR_CLEARED");
    if (idx === 4) unlockAchievement("FROST_SOVEREIGN_DEFEATED");
    if (earned === 3) unlockAchievement("THREE_STAR_MASTER");
    saveLevelProgress();
  }

  function makePreviewSVG(cfg) {
    return `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='44' viewBox='0 0 64 44'>
        <rect width='64' height='44' fill='${cfg.bgTint}'/>
        <line x1='0' y1='8' x2='64' y2='8' stroke='${cfg.accent}' stroke-width='2' stroke-opacity='0.6'/>
        <circle cx='32' cy='24' r='10' fill='none' stroke='${cfg.accent}' stroke-width='2'/>
        <line x1='32' y1='24' x2='38' y2='17' stroke='#fbbf24' stroke-width='2'/>
      </svg>`
    )}`;
  }

  function renderLevelCards() {
    levelCardsContainer.innerHTML = "";
    LEVELS.forEach((cfg, idx) => {
      const prog = levelProgress[idx] || { unlocked: idx === 0, best: 0, stars: 0 };
      const card = document.createElement("button");
      card.className = "lvl-card" + (cfg.num === selectedStartLevel ? " selected" : "") + (prog.unlocked ? "" : " locked");
      card.disabled = !prog.unlocked;
      const starsStr = "★".repeat(prog.stars) + "☆".repeat(3 - prog.stars);
      card.innerHTML = `
        <img class="lvl-thumb" src="${makePreviewSVG(cfg)}" alt="Level ${cfg.num} preview" />
        <div class="lvl-info">
          <div class="lvl-head">
            <strong>${cfg.num}. ${cfg.name}</strong>
            <span class="diff-badge">${cfg.difficulty}</span>
          </div>
          <span class="lvl-desc">${cfg.subtitle}</span>
        </div>
        <div class="lvl-meta">
          <span class="lvl-stars">${prog.unlocked ? starsStr : "🔒 LOCKED"}</span>
          <span class="lvl-best">BEST: ${prog.best}</span>
        </div>
      `;
      if (prog.unlocked) {
        card.addEventListener("click", () => {
          selectedStartLevel = cfg.num;
          renderLevelCards();
        });
      }
      levelCardsContainer.appendChild(card);
    });
  }

  // Game State
  const BEST_KEY = "frost_valve_best_score";
  let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
  let selectedStartLevel = 1;
  let state = "menu"; // menu | playing | paused | gameover | victory
  let score = 0;
  let levelIdx = 0;
  let levelKills = 0;
  let bannerTimer = 0;
  let spawnTimer = 0;
  let lastTime = 0;

  // Input State
  const keys = {};
  const touchState = { up: false, down: false, left: false, right: false, fire: false };

  // Entities
  let player = null;
  let bullets = [];
  let enemyBullets = [];
  let enemies = [];
  let obstacles = [];
  let powerups = [];
  let particles = [];
  let stars = [];
  let snow = [];
  let crystals = [];
  let boss = null;
  let vaultTime = 0;
  let chronoOffset = 0;
  let lapSplitActive = false;
  let lapPathAngle = 0;
  let relayFlash = [0, 0, 0];
  let masterBeatTimer = 0;
  let syncStreak = 0;
  let syncErrors = 0;
  let syncBannerTimer = 0;
  let frostValveTimer = 0;
  let supplyUnits = [];
  let supplySpawnTimer = 0;
  let supplyThroughput = 1.0; // 0.5x to 2.5x
  let chuteCounts = [0, 0];
  let chuteBias = 0.5; // 0.1 to 0.9 toward C1
  let levelTimer = 0; // >0 when level has a countdown timer
  let fractures = [];
  let fractureSpawnTimer = 2.5;

  function initStars() {
    stars = Array.from({ length: 75 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.8 + 0.5,
      speed: Math.random() * 45 + 18,
      alpha: Math.random() * 0.6 + 0.25,
    }));
    snow = Array.from({ length: 55 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 2.2 + 0.8,
      vx: -25 - Math.random() * 35,
      vy: 18 + Math.random() * 28,
      alpha: Math.random() * 0.5 + 0.2,
    }));
    crystals = Array.from({ length: 18 }, () => ({
      x: Math.random() * W,
      y: 26 + Math.random() * (H - 52),
      size: 3 + Math.random() * 4,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  function createPlayer() {
    return {
      x: 90,
      y: H / 2,
      w: 34,
      h: 24,
      speed: 330,
      lives: 4,
      maxLives: 4,
      invuln: 0,
      fireCooldown: 0,
      weapon: "normal", // normal | rapid | triple
      weaponTimer: 0,
    };
  }

  function updateHUD() {
    hudScore.textContent = String(score).padStart(5, "0");
    hudLevel.textContent = `${levelIdx + 1} / 5`;
    hudTimer.textContent = levelTimer > 0 ? `${Math.ceil(levelTimer)}s` : "∞";
    hudSync.textContent = syncStreak > 0 ? `x${syncStreak}` : "READY";
    if (lapSplitActive) {
      const deg = Math.round((((lapPathAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) * (180 / Math.PI));
      hudLap.textContent = `${deg}°`;
    } else {
      hudLap.textContent = "SINGLE";
    }
    hudThroughput.textContent = `${supplyThroughput.toFixed(1)}x`;
    const c1Pct = Math.round(chuteBias * 100);
    hudBalance.textContent = `${c1Pct}/${100 - c1Pct}`;
    if (fractures.length > 0) {
      hudFracture.textContent = `⚠ ${fractures.length}`;
      hudFracture.classList.add("hud-warn");
    } else {
      hudFracture.textContent = "STABLE";
      hudFracture.classList.remove("hud-warn");
    }
    hudBest.textContent = String(bestScore).padStart(5, "0");
    hudLives.innerHTML = "";
    const lives = player ? player.lives : 0;
    const maxLives = player ? player.maxLives : 4;
    for (let i = 0; i < maxLives; i++) {
      const pip = document.createElement("span");
      pip.className = "life-pip" + (i < lives ? "" : " empty");
      hudLives.appendChild(pip);
    }
  }

  function spawnParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * 160 + 40;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        color,
        size: Math.random() * 3 + 2,
      });
    }
  }

  function setupLevel(idx) {
    levelIdx = idx;
    levelKills = 0;
    spawnTimer = 0.6;
    bannerTimer = 2.4;
    bullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    obstacles = [];
    boss = null;

    const cfg = LEVELS[levelIdx];
    levelTimer = idx === 1 ? 90 : idx === 3 ? 60 : 0; // L2: 90s, L4: 60s
    for (let i = 0; i < cfg.obstacles; i++) {
      obstacles.push({
        x: 260 + i * 145 + Math.random() * 30,
        y: 80 + Math.random() * (H - 160),
        r: 24 + Math.random() * 12,
        vy: (Math.random() < 0.5 ? -1 : 1) * (35 + Math.random() * 35),
      });
    }

    if (cfg.boss) {
      boss = {
        x: W - 120,
        y: H / 2,
        r: 46,
        hp: 45,
        maxHp: 45,
        vy: 110,
        fireTimer: 1.0,
        orbAngle: 0,
      };
    }
    updateHUD();
  }

  function startGame() {
    score = 0;
    player = createPlayer();
    setupLevel(selectedStartLevel - 1);
    state = "playing";
    startMusicLoop();
    overlayStart.classList.remove("active");
    overlayPause.classList.remove("active");
    overlayEnd.classList.remove("active");
    updateHUD();
  }

  function endGame(victory) {
    state = victory ? "victory" : "gameover";
    stopMusicLoop();
    if (victory) {
      playVictoryMusic();
      sfx.victory();
    } else {
      playDefeatMusic();
    }
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(BEST_KEY, String(bestScore));
    }
    updateHUD();
    endEyebrow.textContent = victory ? "SECTOR CLEARED" : "MISSION FAILED";
    endTitle.textContent = victory ? "CONGRATULATIONS!" : "GAME OVER";
    endSummary.textContent = `Final Score: ${score}  •  Best: ${bestScore}`;
    endPanel.classList.toggle("victory-popup", victory);
    endPanel.classList.toggle("gameover-popup", !victory);
    btnRetry.textContent = victory ? "PLAY AGAIN" : "TRY AGAIN";
    if (victory) {
      const earned = score >= 2500 ? 3 : score >= 1200 ? 2 : 1;
      const starsStr = "★".repeat(earned) + "☆".repeat(3 - earned);
      const c1Pct = Math.round(chuteBias * 100);
      endStats.innerHTML = `
        <div class="end-stat-box"><span class="end-stat-label">OBJECTIVES</span><span class="end-stat-val">COMPLETED</span></div>
        <div class="end-stat-box"><span class="end-stat-label">EARNED STARS</span><span class="end-stat-val" style="color:#fbbf24">${starsStr}</span></div>
        <div class="end-stat-box"><span class="end-stat-label">SYNCED RELAYS</span><span class="end-stat-val">x${syncStreak}</span></div>
        <div class="end-stat-box"><span class="end-stat-label">SUPPLY BALANCE</span><span class="end-stat-val">${c1Pct}/${100 - c1Pct} (${chuteCounts[0] + chuteCounts[1]})</span></div>
      `;
    } else {
      const cfg = LEVELS[levelIdx] || LEVELS[0];
      const objStr = cfg.boss ? "BOSS ACTIVE" : `${levelKills} / ${cfg.targetKills}`;
      const timeStr = levelTimer > 0 ? `${Math.ceil(levelTimer)}s` : "∞";
      const imbalance = Math.abs(chuteCounts[0] - chuteCounts[1]);
      endStats.innerHTML = `
        <div class="end-stat-box"><span class="end-stat-label">INCOMPLETE OBJ.</span><span class="end-stat-val" style="color:#fb7185">${objStr}</span></div>
        <div class="end-stat-box"><span class="end-stat-label">REMAINING TIME</span><span class="end-stat-val">${timeStr}</span></div>
        <div class="end-stat-box"><span class="end-stat-label">SYNC ERRORS</span><span class="end-stat-val" style="color:#fb7185">${syncErrors}</span></div>
        <div class="end-stat-box"><span class="end-stat-label">SUPPLY IMBALANCE</span><span class="end-stat-val">Δ ${imbalance}</span></div>
      `;
    }
    endStats.classList.remove("hidden");
    btnNextLevel.classList.toggle("hidden", !(victory && levelIdx + 1 < LEVELS.length));
    overlayEnd.classList.add("active");
  }

  function spawnEnemy() {
    const cfg = LEVELS[levelIdx];
    levelTimer = idx === 1 ? 90 : idx === 3 ? 60 : 0; // L2: 90s, L4: 60s
    const type = cfg.enemyTypes[Math.floor(Math.random() * cfg.enemyTypes.length)];
    const y = 45 + Math.random() * (H - 90);
    if (type === "drone") {
      enemies.push({
        type,
        x: W + 24,
        y,
        r: 15,
        hp: 1,
        vx: -175 - levelIdx * 15,
        vy: 0,
        phase: Math.random() * Math.PI * 2,
        fireTimer: 99,
        color: "#38bdf8",
        points: 100,
      });
    } else if (type === "striker") {
      enemies.push({
        type,
        x: W + 26,
        y,
        r: 17,
        hp: 2,
        vx: -155 - levelIdx * 12,
        vy: 0,
        phase: Math.random() * Math.PI * 2,
        fireTimer: 1.4,
        color: "#a855f7",
        points: 180,
      });
    } else if (type === "sentinel") {
      enemies.push({
        type,
        x: W + 30,
        y,
        r: 22,
        hp: 4,
        vx: -95,
        vy: 0,
        phase: 0,
        fireTimer: 1.2,
        color: "#f59e0b",
        points: 260,
      });
    } else if (type === "seeker") {
      enemies.push({
        type,
        x: W + 24,
        y,
        r: 14,
        hp: 2,
        vx: -210,
        vy: 0,
        phase: 0,
        fireTimer: 99,
        color: "#f43f5e",
        points: 220,
      });
    }
  }

  function maybeDropPowerup(x, y) {
    if (Math.random() > 0.18) return;
    const kinds = ["rapid", "triple", "shield"];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    powerups.push({ x, y, r: 12, kind, vx: -90 });
  }

  function damagePlayer() {
    if (player.invuln > 0) return;
    player.lives -= 1;
    player.invuln = 1.4;
    sfx.damage();
    spawnParticles(player.x, player.y, "#f43f5e", 18);
    updateHUD();
    if (player.lives <= 0) {
      endGame(false);
    }
  }

  function firePlayer() {
    const cooldown = player.weapon === "rapid" ? 0.11 : 0.21;
    player.fireCooldown = cooldown;
    sfx.shoot();
    if (player.weapon === "triple") {
      [-0.18, 0, 0.18].forEach((ang) => {
        bullets.push({
          x: player.x + 18,
          y: player.y,
          vx: Math.cos(ang) * 560,
          vy: Math.sin(ang) * 560,
          r: 4,
        });
      });
    } else {
      bullets.push({ x: player.x + 18, y: player.y, vx: 580, vy: 0, r: 4.5 });
    }
  }

  function drawCryoVault() {
    const cfg = LEVELS[levelIdx] || LEVELS[0];

    // Atmospheric Lighting Wash per Level
    const atmoGrad = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.65);
    atmoGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    atmoGrad.addColorStop(1, levelIdx === 3 ? "rgba(244, 63, 94, 0.14)" : levelIdx === 4 ? "rgba(168, 85, 247, 0.18)" : "rgba(56, 189, 248, 0.08)");
    ctx.fillStyle = atmoGrad;
    ctx.fillRect(0, 0, W, H);

    // 1. Icy Floor (bottom deck with perspective grid & sheen; unstable shimmer in Level 4)
    const floorFlicker = levelIdx === 3 ? 0.12 * Math.sin(vaultTime * 14) : 0;
    const floorGrad = ctx.createLinearGradient(0, H - 72, 0, H);
    floorGrad.addColorStop(0, `rgba(14, 116, 144, ${0.18 + floorFlicker})`);
    floorGrad.addColorStop(1, levelIdx === 4 ? "rgba(168, 85, 247, 0.28)" : "rgba(56, 189, 248, 0.32)");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, H - 72, W, 72);

    ctx.strokeStyle = "rgba(165, 243, 252, 0.18)";
    ctx.lineWidth = 1;
    const scroll = (vaultTime * (40 + levelIdx * 12)) % 60;
    for (let x = -scroll; x < W + 60; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, H - 72);
      ctx.lineTo(x - 36, H);
      ctx.stroke();
    }

    // 1.5 Moving Brittle Frost Fractures across icy floor
    for (const f of fractures) {
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(f.x - f.len / 2, f.y);
      ctx.lineTo(f.x - f.len / 6, f.y - 10);
      ctx.lineTo(f.x + f.len / 6, f.y + 8);
      ctx.lineTo(f.x + f.len / 2, f.y - 4);
      ctx.stroke();

      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    // 2. Supply Pipelines (distinct layouts per level)
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 34, W, 12);
    if (levelIdx >= 1) ctx.fillRect(0, 52, W, 8);
    if (levelIdx >= 3) ctx.fillRect(0, 26, W, 5);
    ctx.strokeStyle = cfg.accent;
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(W, 40);
    ctx.stroke();

    // Pulsing coolant nodes & animated Frost Valve mechanisms on supply pipes
    for (let x = 80; x < W; x += 180) {
      const pulse = 0.4 + 0.4 * Math.sin(vaultTime * 3 + x);
      const valveOpen = frostValveTimer > 0 ? 6 * Math.abs(Math.sin(vaultTime * 10)) : 0;
      ctx.fillStyle = frostValveTimer > 0 ? "#a5f3fc" : `rgba(165, 243, 252, ${pulse})`;
      ctx.fillRect(x, 32 - valveOpen * 0.5, 16, 16 + valveOpen);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 2, 30, 20, 20);
    }

    // 3. Animated Frost Valve Chronograph Arrays
    // Synchronized Relay Conduit + Master Beat Pulse
    const beatPhase = masterBeatTimer / 1.2;
    const relayPulse = 0.35 + 0.45 * Math.max(0, 1 - beatPhase * 2);
    ctx.strokeStyle = `rgba(56, 189, 248, ${relayPulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, H - 103);
    ctx.lineTo(750, H - 103);
    ctx.stroke();

    if (syncBannerTimer > 0) {
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`RELAY SYNC x${syncStreak}!`, W / 2, H - 150);
    }

    for (let i = 0; i < 3; i++) {
      if (levelIdx === 0 && i !== 1) continue; // Level 1: one chronograph array
      if (levelIdx === 2 && i === 1) continue; // Level 3: two chronograph arrays
      const mx = 150 + i * 300;
      const cy = H - 103;

      // Mechanical Gears (interlocking rotating toothed gear)
      ctx.save();
      ctx.translate(mx - 32, cy + 8);
      ctx.rotate(vaultTime * (i % 2 === 0 ? 1.2 : -1.2));
      ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      for (let t = 0; t < 8; t++) {
        const a = (t * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
        ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
        ctx.stroke();
      }
      ctx.restore();

      // Machinery Housing & Frost Cap
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.fillRect(mx - 28, H - 134, 56, 62);
      ctx.strokeRect(mx - 28, H - 134, 56, 62);
      ctx.fillStyle = "rgba(224, 242, 254, 0.5)";
      ctx.fillRect(mx - 30, H - 138, 60, 7);

      // Glowing Control Panel (right side of housing)
      ctx.fillStyle = "#020617";
      ctx.fillRect(mx + 32, H - 126, 22, 46);
      ctx.strokeStyle = "#38bdf8";
      ctx.strokeRect(mx + 32, H - 126, 22, 46);
      for (let b = 0; b < 4; b++) {
        const active = Math.sin(vaultTime * 5 + b + i) > 0;
        ctx.fillStyle = active ? "#38bdf8" : "rgba(56, 189, 248, 0.2)";
        ctx.fillRect(mx + 36, H - 120 + b * 10, 14, 5);
      }

      // Chronograph Station Dial + Timing Indicators + Sync Shockwave Ring
      if (relayFlash[i] > 0) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${relayFlash[i] * 2})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mx, cy, 24 + (0.35 - relayFlash[i]) * 45, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = relayFlash[i] > 0 ? "#fbbf24" : "#38bdf8";
      ctx.lineWidth = relayFlash[i] > 0 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(mx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();

      // Timing Indicator Arc
      const timingProg = ((vaultTime * 0.6 + i * 0.33) % 1) * Math.PI * 2;
      ctx.strokeStyle = frostValveTimer > 0 ? "#a5f3fc" : "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, cy, 20, -Math.PI / 2, -Math.PI / 2 + timingProg);
      ctx.stroke();

      // Rotating Main Hand (Primary Timing Path)
      const handAng = vaultTime * 1.8 + chronoOffset + i;
      ctx.strokeStyle = "#a5f3fc";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(mx, cy);
      ctx.lineTo(mx + Math.cos(handAng) * 12, cy + Math.sin(handAng) * 12);
      ctx.stroke();

      // Split-Driven Lap Hand (Separate Rotating Timing Path)
      if (lapSplitActive) {
        const splitAng = lapPathAngle + i * 1.05;
        ctx.strokeStyle = "#fbbf24";
        ctx.beginPath();
        ctx.moveTo(mx, cy);
        ctx.lineTo(mx + Math.cos(splitAng) * 12, cy + Math.sin(splitAng) * 12);
        ctx.stroke();

        // Level 3+: Second divided lap hand for multiple lap hand divisions
        if (levelIdx >= 2) {
          const splitAng2 = lapPathAngle * 1.5 + i * 1.6;
          ctx.strokeStyle = "#fb7185";
          ctx.beginPath();
          ctx.moveTo(mx, cy);
          ctx.lineTo(mx + Math.cos(splitAng2) * 10, cy + Math.sin(splitAng2) * 10);
          ctx.stroke();
        }
      }
    }

    // 4. Two Competing Output Chutes & Traveling Supply Units
    const chuteXs = [220, 560];
    chuteXs.forEach((cx, idx) => {
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = idx === 0 ? "#38bdf8" : "#fbbf24";
      ctx.lineWidth = 1.5;
      ctx.fillRect(cx, 60, 48, 24);
      ctx.strokeRect(cx, 60, 48, 24);
      ctx.fillStyle = "rgba(165, 243, 252, 0.2)";
      ctx.fillRect(cx + 8, 84, 32, 8);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`C${idx + 1}:${chuteCounts[idx]}`, cx + 24, 76);
    });

    // Supply Units traveling through frozen pipe
    for (const u of supplyUnits) {
      ctx.fillStyle = u.targetChute === 0 ? "#38bdf8" : "#fbbf24";
      ctx.beginPath();
      ctx.arc(u.x, u.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Throughput & Dual-Output Distribution indicator on pipe
    const c1Pct = Math.round(chuteBias * 100);
    const balanced = Math.abs(chuteCounts[0] - chuteCounts[1]) <= 2;
    ctx.fillStyle = balanced ? "#22c55e" : "rgba(165, 243, 252, 0.75)";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(
      `SPLIT ${c1Pct}/${100 - c1Pct} (1/2)  •  THROUGHPUT: ${supplyThroughput.toFixed(1)}x ([ / ])`,
      W - 16,
      44
    );

    // 5. Frozen Walls (top & bottom armored bulkheads with frost rim)
    ctx.fillStyle = "#0b1324";
    ctx.fillRect(0, 0, W, 24);
    ctx.fillRect(0, H - 18, W, 18);
    ctx.fillStyle = "rgba(165, 243, 252, 0.55)";
    ctx.fillRect(0, 22, W, 3);
    ctx.fillRect(0, H - 20, W, 3);

    // 6. Frozen Mist, Sparkling Ice Crystals, & Freezing Effects
    const mistX = (vaultTime * 22) % W;
    const mistGrad = ctx.createLinearGradient(0, H - 95, 0, H);
    mistGrad.addColorStop(0, "rgba(165, 243, 252, 0)");
    mistGrad.addColorStop(1, "rgba(165, 243, 252, 0.14)");
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, H - 95, W, 95);
    ctx.fillStyle = "rgba(224, 242, 254, 0.06)";
    ctx.beginPath();
    ctx.ellipse(mistX, H - 30, 140, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sparkling Ice Crystals
    for (const c of crystals) {
      const sparkle = 0.2 + 0.65 * Math.abs(Math.sin(vaultTime * 2.5 + c.phase));
      ctx.strokeStyle = `rgba(224, 242, 254, ${sparkle})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(c.x - c.size, c.y);
      ctx.lineTo(c.x + c.size, c.y);
      ctx.moveTo(c.x, c.y - c.size);
      ctx.lineTo(c.x, c.y + c.size);
      ctx.stroke();
    }

    // Drifting Snow Particles
    for (const sn of snow) {
      ctx.fillStyle = `rgba(224, 242, 254, ${sn.alpha})`;
      ctx.beginPath();
      ctx.arc(sn.x, sn.y, sn.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Freezing Frost-Spreading Border Effect (intensifies during Frost Valve surge)
    const frostAlpha = frostValveTimer > 0 ? 0.28 : 0.08 + 0.04 * Math.sin(vaultTime * 2);
    ctx.strokeStyle = `rgba(165, 243, 252, ${frostAlpha})`;
    ctx.lineWidth = frostValveTimer > 0 ? 10 : 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);
  }

  function update(dt) {
    vaultTime += dt;
    for (const sn of snow) {
      sn.x += sn.vx * dt;
      sn.y += sn.vy * dt;
      if (sn.x < 0) sn.x = W;
      if (sn.y > H) sn.y = 0;
    }
    // Background stars always drift
    for (const s of stars) {
      s.x -= s.speed * dt;
      if (s.x < 0) {
        s.x = W;
        s.y = Math.random() * H;
      }
    }

    if (state !== "playing") return;

    updateHUD();

    if (frostValveTimer > 0) frostValveTimer -= dt;
    if (keys["KeyQ"]) {
      chronoOffset -= 2.4 * dt;
      if (Math.random() < 0.25) sfx.chronoRotate();
    }
    if (keys["KeyE"]) {
      chronoOffset += 2.4 * dt;
      if (Math.random() < 0.25) sfx.chronoRotate();
    }

    // Split-driven chronograph timing paths & staggered relay activations
    if (lapSplitActive) {
      const prevLap = lapPathAngle;
      lapPathAngle += dt * 2.75;
      for (let i = 0; i < 3; i++) {
        const a0 = (prevLap + i * 1.05) % (Math.PI * 2);
        const a1 = (lapPathAngle + i * 1.05) % (Math.PI * 2);
        if (a1 < a0) {
          relayFlash[i] = 0.35;
          spawnParticles(150 + i * 300, H - 103, "#fbbf24", 6);
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      if (relayFlash[i] > 0) relayFlash[i] -= dt;
    }

    // Moving Brittle Frost Fractures (stable frost conditions in Level 1)
    if (levelIdx > 0) {
      fractureSpawnTimer -= dt;
      if (fractureSpawnTimer <= 0 && fractures.length < (levelIdx >= 3 ? 5 : 3)) {
        fractureSpawnTimer = levelIdx >= 3 ? 2.8 : 4.5;
        sfx.fracture();
        fractures.push({
          x: W + 40,
          y: H - 46 + (Math.random() * 20 - 10),
          len: 64 + Math.random() * 32,
          vx: -55 - levelIdx * 8,
        });
      }
    }
    for (let i = fractures.length - 1; i >= 0; i--) {
      const f = fractures[i];
      f.x += f.vx * dt;
      f.len = Math.min(120, f.len + 4 * dt);
      if (Math.abs(player.x - f.x) < f.len / 2 && Math.abs(player.y - f.y) < 18) {
        damagePlayer();
      }
      if (frostValveTimer > 0) {
        spawnParticles(f.x, f.y, "#e0f2fe", 6);
        fractures.splice(i, 1);
        continue;
      }
      if (f.x < -80) fractures.splice(i, 1);
    }

    // Master Beat & Timing-Based Relay Synchronization
    const beatInterval = levelIdx === 4 ? 0.65 : levelIdx >= 3 ? 0.85 : levelIdx >= 2 ? 1.0 : 1.2;
    masterBeatTimer += dt;
    if (syncBannerTimer > 0) syncBannerTimer -= dt;
    if (masterBeatTimer >= beatInterval) {
      masterBeatTimer -= beatInterval;
      if (lapSplitActive) {
        const diff = Math.abs(Math.atan2(Math.sin(lapPathAngle + Math.PI / 2), Math.cos(lapPathAngle + Math.PI / 2)));
        if (diff < 0.5) {
          syncStreak += 1;
          syncBannerTimer = 1.1;
          score += 150 * syncStreak;
          if (syncStreak >= 3) unlockAchievement("CHRONO_SYNC_STREAK");
          sfx.relaySync();
          spawnParticles(W / 2, H - 103, "#fbbf24", 14);
          updateHUD();
        } else {
          syncStreak = 0;
          syncErrors += 1;
        }
      }
    }

    // Auto-generate & route supply units through frozen pipes
    const levelSpeedMult = levelIdx === 1 ? 1.45 : 1 + levelIdx * 0.12;
    supplySpawnTimer -= dt * supplyThroughput * levelSpeedMult;
    if (supplySpawnTimer <= 0) {
      supplySpawnTimer = 1.1;
      const targetChute = Math.random() < chuteBias ? 0 : 1;
      supplyUnits.push({ x: 10, y: 40, targetChute });
    }
    const chuteTargets = [244, 584];
    for (let i = supplyUnits.length - 1; i >= 0; i--) {
      const u = supplyUnits[i];
      u.x += 140 * supplyThroughput * levelSpeedMult * dt;
      if (u.x >= chuteTargets[u.targetChute]) {
        chuteCounts[u.targetChute] += 1;
        if (Math.abs(chuteCounts[0] - chuteCounts[1]) <= 2) {
          score += 50;
          updateHUD();
        }
        sfx.supplyMove();
        spawnParticles(u.x, 64, u.targetChute === 0 ? "#38bdf8" : "#fbbf24", 4);
        supplyUnits.splice(i, 1);
      }
    }

    if (bannerTimer > 0) bannerTimer -= dt;
    if (levelTimer > 0) {
      levelTimer -= dt;
      if (levelTimer <= 0) {
        levelTimer = 0;
        endGame(false);
        return;
      }
    }
    if (player.invuln > 0) player.invuln -= dt;
    if (player.fireCooldown > 0) player.fireCooldown -= dt;
    if (player.weaponTimer > 0) {
      player.weaponTimer -= dt;
      if (player.weaponTimer <= 0) player.weapon = "normal";
    }

    // Player Movement
    let dx = 0;
    let dy = 0;
    if (keys["ArrowLeft"] || keys["KeyA"] || touchState.left) dx -= 1;
    if (keys["ArrowRight"] || keys["KeyD"] || touchState.right) dx += 1;
    if (keys["ArrowUp"] || keys["KeyW"] || touchState.up) dy -= 1;
    if (keys["ArrowDown"] || keys["KeyS"] || touchState.down) dy += 1;
    if (dx !== 0 && dy !== 0) {
      dx *= 0.7071;
      dy *= 0.7071;
    }
    player.x = Math.max(24, Math.min(W - 24, player.x + dx * player.speed * dt));
    player.y = Math.max(22, Math.min(H - 22, player.y + dy * player.speed * dt));

    if ((keys["Space"] || touchState.fire) && player.fireCooldown <= 0) {
      firePlayer();
    }

    // Spawn Enemies
    const cfg = LEVELS[levelIdx];
    levelTimer = idx === 1 ? 90 : idx === 3 ? 60 : 0; // L2: 90s, L4: 60s
    const diffMult = difficulty === "HARD" ? 0.78 : 1;
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnEnemy();
      spawnTimer = cfg.spawnInterval * diffMult;
    }

    // Obstacles
    for (const ob of obstacles) {
      ob.y += ob.vy * dt;
      if (ob.y < ob.r + 12 || ob.y > H - ob.r - 12) ob.vy *= -1;
      const dist = Math.hypot(player.x - ob.x, player.y - ob.y);
      if (dist < ob.r + 14) damagePlayer();
    }

    // Player Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x > W + 20 || b.y < -20 || b.y > H + 20) {
        bullets.splice(i, 1);
        continue;
      }
      let hitObstacle = false;
      for (const ob of obstacles) {
        if (Math.hypot(b.x - ob.x, b.y - ob.y) < ob.r + b.r) {
          hitObstacle = true;
          spawnParticles(b.x, b.y, "#94a3b8", 4);
          break;
        }
      }
      if (hitObstacle) {
        bullets.splice(i, 1);
      }
    }

    // Enemies
    const cryoSlow = frostValveTimer > 0 ? 0.45 : 1;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.x += e.vx * dt * cryoSlow;
      if (e.type === "striker") {
        e.phase += dt * 4;
        e.y += Math.sin(e.phase) * 110 * dt;
      } else if (e.type === "seeker") {
        const ang = Math.atan2(player.y - e.y, player.x - e.x);
        e.y += Math.sin(ang) * 130 * dt;
      }
      e.y = Math.max(e.r + 10, Math.min(H - e.r - 10, e.y));

      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = e.type === "sentinel" ? 1.5 : 2.0;
        const ang = Math.atan2(player.y - e.y, player.x - e.x);
        enemyBullets.push({
          x: e.x - e.r,
          y: e.y,
          vx: Math.cos(ang) * 260,
          vy: Math.sin(ang) * 260,
          r: 5,
        });
      }

      if (Math.hypot(player.x - e.x, player.y - e.y) < e.r + 15) {
        damagePlayer();
        enemies.splice(i, 1);
        continue;
      }

      let destroyed = false;
      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + b.r) {
          bullets.splice(j, 1);
          e.hp -= 1;
          sfx.hit();
          spawnParticles(b.x, b.y, e.color, 5);
          if (e.hp <= 0) {
            score += e.points;
            levelKills += 1;
            sfx.explode();
            spawnParticles(e.x, e.y, e.color, 14);
            maybeDropPowerup(e.x, e.y);
            enemies.splice(i, 1);
            destroyed = true;
            updateHUD();
          }
          break;
        }
      }
      if (!destroyed && e.x < -40) {
        enemies.splice(i, 1);
      }
    }

    // Boss (Level 5)
    if (boss) {
      boss.y += boss.vy * dt;
      if (boss.y < boss.r + 24 || boss.y > H - boss.r - 24) boss.vy *= -1;
      boss.orbAngle += dt * 2.2;
      boss.fireTimer -= dt;
      if (boss.fireTimer <= 0) {
        boss.fireTimer = boss.hp < boss.maxHp / 2 ? 0.75 : 1.1;
        [-0.28, 0, 0.28].forEach((offset) => {
          const ang = Math.atan2(player.y - boss.y, player.x - boss.x) + offset;
          enemyBullets.push({
            x: boss.x - boss.r,
            y: boss.y,
            vx: Math.cos(ang) * 290,
            vy: Math.sin(ang) * 290,
            r: 6,
          });
        });
      }

      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        if (Math.hypot(b.x - boss.x, b.y - boss.y) < boss.r + b.r) {
          bullets.splice(j, 1);
          boss.hp -= 1;
          sfx.hit();
          spawnParticles(b.x, b.y, "#a5f3fc", 6);
          if (boss.hp <= 0) {
            score += 2500;
            sfx.explode();
            spawnParticles(boss.x, boss.y, "#38bdf8", 40);
            boss = null;
            recordLevelResult(levelIdx, score);
            endGame(true);
            return;
          }
        }
      }
    }

    // Enemy Bullets
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const eb = enemyBullets[i];
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;
      if (eb.x < -20 || eb.x > W + 20 || eb.y < -20 || eb.y > H + 20) {
        enemyBullets.splice(i, 1);
        continue;
      }
      if (Math.hypot(eb.x - player.x, eb.y - player.y) < eb.r + 12) {
        enemyBullets.splice(i, 1);
        damagePlayer();
      }
    }

    // Powerups
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.x += p.vx * dt;
      if (Math.hypot(p.x - player.x, p.y - player.y) < p.r + 16) {
        sfx.powerup();
        if (p.kind === "shield") {
          player.lives = Math.min(player.maxLives, player.lives + 1);
          updateHUD();
        } else {
          player.weapon = p.kind;
          player.weaponTimer = 8;
        }
        powerups.splice(i, 1);
        continue;
      }
      if (p.x < -20) powerups.splice(i, 1);
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // Level Progression (Levels 1-4)
    if (!cfg.boss && levelKills >= cfg.targetKills) {
      recordLevelResult(levelIdx, score);
      sfx.levelUp();
      setupLevel(levelIdx + 1);
    }
  }

  function draw() {
    const cfg = LEVELS[levelIdx] || LEVELS[0];
    ctx.fillStyle = cfg.bgTint;
    ctx.fillRect(0, 0, W, H);

    // Stars
    for (const s of stars) {
      ctx.fillStyle = `rgba(165, 243, 252, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Futuristic Cryogenic Storage Vault Environment
    drawCryoVault();

    // Obstacles
    for (const ob of obstacles) {
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Powerups
    for (const p of powerups) {
      ctx.fillStyle = p.kind === "shield" ? "#22c55e" : p.kind === "triple" ? "#fbbf24" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#030712";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.kind[0].toUpperCase(), p.x, p.y);
    }

    // Player Bullets
    ctx.fillStyle = "#a5f3fc";
    for (const b of bullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemy Bullets
    ctx.fillStyle = "#fb7185";
    for (const eb of enemyBullets) {
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemies
    for (const e of enemies) {
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Boss
    if (boss) {
      ctx.fillStyle = "#0284c7";
      ctx.strokeStyle = "#a5f3fc";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, boss.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Orbiting Frost Orbs
      for (let k = 0; k < 3; k++) {
        const a = boss.orbAngle + (k * Math.PI * 2) / 3;
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.arc(boss.x + Math.cos(a) * 68, boss.y + Math.sin(a) * 68, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Boss HP Bar
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(W / 2 - 140, 18, 280, 12);
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(W / 2 - 140, 18, 280 * (boss.hp / boss.maxHp), 12);
    }

    // Player
    if (player && (player.invuln <= 0 || Math.floor(player.invuln * 16) % 2 === 0)) {
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-14, -12);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-14, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // Level Progress / Banner
    if (state === "playing") {
      if (levelIdx === 0) {
        ctx.fillStyle = "rgba(165, 243, 252, 0.75)";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("GUIDE: L/R-Click Split Lap • V/L-Click Frost Valve • 1/2 Balance Chutes • Unlimited Practice", W - 16, H - 16);
      }
      if (!cfg.boss) {
        ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "left";
        const timeText = levelTimer > 0 ? `  •  TIME: ${Math.ceil(levelTimer)}s` : "";
        ctx.fillText(`SECTOR PROGRESS: ${levelKills} / ${cfg.targetKills}${timeText}`, 16, H - 16);
      } else {
        ctx.fillStyle = "rgba(165, 243, 252, 0.85)";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`FINAL OBJECTIVE: DEFEAT BOSS  •  DELIVERED: ${chuteCounts[0] + chuteCounts[1]}`, 16, H - 16);
      }
      if (bannerTimer > 0) {
        ctx.fillStyle = "rgba(3, 7, 18, 0.65)";
        ctx.fillRect(0, H / 2 - 44, W, 88);
        ctx.fillStyle = "#a5f3fc";
        ctx.font = "bold 26px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`LEVEL ${cfg.num}: ${cfg.name}`, W / 2, H / 2 - 6);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "14px sans-serif";
        ctx.fillText(cfg.subtitle, W / 2, H / 2 + 22);
      }
    }
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0);
    lastTime = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function splitLapHand() {
    lapSplitActive = !lapSplitActive;
    if (lapSplitActive) lapPathAngle = vaultTime * 1.8 + chronoOffset;
    sfx.lapSplit();
  }

  function activateFrostValve() {
    if (frostValveTimer > 0) return;
    frostValveTimer = 3.0;
    sfx.valveActivate();
    spawnParticles(W / 2, 70, "#a5f3fc", 22);
  }

  // Event Listeners
  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (e.code === "Space" && state === "playing") e.preventDefault();
    if (e.code === "KeyL" && state === "playing") splitLapHand();
    if (e.code === "KeyV" && state === "playing") activateFrostValve();
    if (e.code === "BracketLeft") supplyThroughput = Math.max(0.5, +(supplyThroughput - 0.2).toFixed(1));
    if (e.code === "BracketRight") supplyThroughput = Math.min(2.5, +(supplyThroughput + 0.2).toFixed(1));
    if (e.code === "Digit1") chuteBias = Math.min(0.9, +(chuteBias + 0.1).toFixed(1));
    if (e.code === "Digit2") chuteBias = Math.max(0.1, +(chuteBias - 0.1).toFixed(1));
    if ((e.code === "KeyP" || e.code === "Escape") && (state === "playing" || state === "paused")) {
      togglePause();
    }
  });

  canvas.addEventListener("wheel", (e) => {
    if (state !== "playing") return;

    updateHUD();
    e.preventDefault();
    chronoOffset += e.deltaY * 0.004;
    sfx.chronoRotate();
  }, { passive: false });

  canvas.addEventListener("mousedown", (e) => {
    if (state !== "playing") return;

    updateHUD();
    if (e.button === 2) {
      splitLapHand();
    } else if (e.button === 0) {
      activateFrostValve();
    }
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      overlayPause.classList.add("active");
    } else if (state === "paused") {
      state = "playing";
      overlayPause.classList.remove("active");
    }
  }

  function syncAudioUI() {
    btnMute.textContent = muted ? "🔇" : "🔊";
    btnMenuSound.textContent = muted ? "🔇 SOUND: OFF" : "🔊 SOUND: ON";
    btnMenuSound.classList.toggle("active", !muted);
    btnSetSound.textContent = muted ? "OFF" : "ON";
    btnSetSound.classList.toggle("active", !muted);

    btnMenuMusic.textContent = musicEnabled ? "🎵 MUSIC: ON" : "🎵 MUSIC: OFF";
    btnMenuMusic.classList.toggle("active", musicEnabled);
    btnSetMusic.textContent = musicEnabled ? "ON" : "OFF";
    btnSetMusic.classList.toggle("active", musicEnabled);
  }

  function toggleSound() {
    muted = !muted;
    syncAudioUI();
  }

  function toggleMusic() {
    musicEnabled = !musicEnabled;
    if (musicEnabled) startMusicLoop();
    else stopMusicLoop();
    syncAudioUI();
  }

  function showMenuPanel(panel) {
    menuPanels.forEach((p) => p.classList.add("hidden"));
    panel.classList.remove("hidden");
  }

  btnMute.addEventListener("click", toggleSound);
  btnMenuSound.addEventListener("click", toggleSound);
  btnSetSound.addEventListener("click", toggleSound);
  btnMenuMusic.addEventListener("click", toggleMusic);
  btnSetMusic.addEventListener("click", toggleMusic);
  volMusic.addEventListener("input", (e) => {
    musicVolume = Number(e.target.value) / 100;
  });
  volSfx.addEventListener("input", (e) => {
    sfxVolume = Number(e.target.value) / 100;
  });

  btnSetDiff.addEventListener("click", () => {
    difficulty = difficulty === "NORMAL" ? "HARD" : "NORMAL";
    btnSetDiff.textContent = difficulty;
    btnSetDiff.classList.toggle("active", difficulty === "HARD");
  });

  function resetChronograph() {
    chronoOffset = 0;
    lapSplitActive = false;
    lapPathAngle = 0;
    syncStreak = 0;
    relayFlash = [0, 0, 0];
    sfx.button();
  }

  btnSplitLap.addEventListener("click", () => {
    if (state === "playing") splitLapHand();
  });
  btnResetChrono.addEventListener("click", resetChronograph);
  btnRestartLevel.addEventListener("click", startGame);
  btnNextLevel.addEventListener("click", () => {
    if (levelIdx + 1 < LEVELS.length) {
      selectedStartLevel = levelIdx + 2;
      startGame();
    }
  });

  btnPause.addEventListener("click", togglePause);
  btnStart.addEventListener("click", startGame);
  btnLevelsPlay.addEventListener("click", startGame);
  btnResume.addEventListener("click", togglePause);
  btnRetry.addEventListener("click", startGame);

  btnOpenLevels.addEventListener("click", () => {
    renderLevelCards();
    showMenuPanel(menuLevels);
  });
  const TUTORIAL_STEPS = [
    {
      title: "1. Chronograph Alignment",
      body: "Rotate the chronograph station dials to align the sweeping cyan main hands with incoming sector timings.",
      keys: "Controls: Q / E or Mouse Wheel",
    },
    {
      title: "2. Lap Hand Splitting",
      body: "Divide the rotating lap hand into an independent gold timing path (and rose-pink harmonic in Level 3+).",
      keys: "Controls: L key, Right-Click, or HUD ⏱ button",
    },
    {
      title: "3. Master Beat Synchronization",
      body: "Align the split lap hand near 12 o'clock as the master beat pulses across the relay conduit to build Sync Streaks.",
      keys: "Reward: +150 × Streak bonus points",
    },
    {
      title: "4. Relay & Frost Valve Activation",
      body: "Trigger a Frost Valve surge to vent cryo-coolant, slow incoming enemies, and shatter active floor hazards.",
      keys: "Controls: V key or Left-Click on canvas",
    },
    {
      title: "5. Supply Balancing",
      body: "Balance cryo-capsules between Output Chutes C1 and C2 while adjusting pipe throughput for +50 balance bonuses.",
      keys: "Controls: 1 / 2 (Split Ratio) • [ / ] (Throughput)",
    },
    {
      title: "6. Brittle Frost Fracture Avoidance",
      body: "Watch the FROST HUD warning. Avoid jagged ice fractures creeping across the floor, or shatter them with a Frost Valve.",
      keys: "Move: WASD / Arrow Keys • Fire: Space",
    },
  ];
  let tutStep = 0;

  function renderTutorial() {
    const step = TUTORIAL_STEPS[tutStep];
    tutTitle.textContent = step.title;
    tutBody.textContent = step.body;
    tutKeys.textContent = step.keys;
    tutTabs.innerHTML = "";
    TUTORIAL_STEPS.forEach((_, idx) => {
      const tab = document.createElement("button");
      tab.className = "tut-tab" + (idx === tutStep ? " active" : "");
      tab.textContent = String(idx + 1);
      tab.addEventListener("click", () => {
        tutStep = idx;
        renderTutorial();
      });
      tutTabs.appendChild(tab);
    });
  }

  btnTutPrev.addEventListener("click", () => {
    tutStep = (tutStep - 1 + TUTORIAL_STEPS.length) % TUTORIAL_STEPS.length;
    renderTutorial();
  });
  btnTutNext.addEventListener("click", () => {
    tutStep = (tutStep + 1) % TUTORIAL_STEPS.length;
    renderTutorial();
  });

  btnOpenInstructions.addEventListener("click", () => {
    renderTutorial();
    showMenuPanel(menuInstructions);
  });
  btnOpenSettings.addEventListener("click", () => showMenuPanel(menuSettings));
  btnExit.addEventListener("click", () => {
    stopMusicLoop();
    showMenuPanel(menuExit);
    window.close();
  });

  document.querySelectorAll(".btn-back-menu").forEach((btn) => {
    btn.addEventListener("click", () => showMenuPanel(menuMain));
  });

  function goToMenu() {
    state = "menu";
    overlayPause.classList.remove("active");
    overlayEnd.classList.remove("active");
    overlayStart.classList.add("active");
    showMenuPanel(menuMain);
  }
  btnRestartPause.addEventListener("click", goToMenu);
  btnMenu.addEventListener("click", goToMenu);

  levelCards.forEach((card) => {
    card.addEventListener("click", () => {
      levelCards.forEach((c) => c.classList.remove("selected"));
      card.classList.add("selected");
      selectedStartLevel = Number(card.dataset.level);
    });
  });

  // Touch Controls
  document.querySelectorAll(".touch-btn").forEach((btn) => {
    const dir = btn.dataset.dir;
    btn.addEventListener("touchstart", (e) => {
      e.preventDefault();
      touchState[dir] = true;
    });
    btn.addEventListener("touchend", () => {
      touchState[dir] = false;
    });
  });
  const touchFire = document.getElementById("touch-fire");
  touchFire.addEventListener("touchstart", (e) => {
    e.preventDefault();
    touchState.fire = true;
  });
  touchFire.addEventListener("touchend", () => {
    touchState.fire = false;
  });

  document.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => sfx.button());
  });

  initStars();
  updateHUD();
  requestAnimationFrame(loop);
})();
