(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI elements
  const startOverlay = document.getElementById("startOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseRestartBtn = document.getElementById("pauseRestartBtn");
  const mainMenuBtn = document.getElementById("mainMenuBtn");
  const pauseMuteBtn = document.getElementById("pauseMuteBtn");
  const pauseVolumeSlider = document.getElementById("pauseVolumeSlider");
  const levelCompleteOverlay = document.getElementById("levelCompleteOverlay");
  const levelCompleteTitle = document.getElementById("levelCompleteTitle");
  const levelCompleteMsg = document.getElementById("levelCompleteMsg");
  const lcOrbs = document.getElementById("lcOrbs");
  const lcBonus = document.getElementById("lcBonus");
  const lcUnlocked = document.getElementById("lcUnlocked");
  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const nextLevelBtnText = document.getElementById("nextLevelBtnText");
  const levelValue = document.getElementById("levelValue");
  const timerValue = document.getElementById("timerValue");
  const lcStars = document.getElementById("lcStars");
  const startBtn = document.getElementById("startBtn");
  const restartBtn = document.getElementById("restartBtn");
  const playAgainBtn = document.getElementById("playAgainBtn");
  const overMainMenuBtn = document.getElementById("overMainMenuBtn");
  const tutorialOverlay = document.getElementById("tutorialOverlay");
  const tutBadge = document.getElementById("tutBadge");
  const tutTitle = document.getElementById("tutTitle");
  const tutDesc = document.getElementById("tutDesc");
  const tutPrevBtn = document.getElementById("tutPrevBtn");
  const tutNextBtn = document.getElementById("tutNextBtn");
  const tutSkipBtn = document.getElementById("tutSkipBtn");
  const scoreValue = document.getElementById("scoreValue");
  const bestValue = document.getElementById("bestValue");
  const comboValue = document.getElementById("comboValue");
  const flashCountValue = document.getElementById("flashCountValue");
  const energyFill = document.getElementById("energyFill");
  const energyText = document.getElementById("energyText");
  const healthFill = document.getElementById("healthFill");
  const healthText = document.getElementById("healthText");
  const livesValue = document.getElementById("livesValue");
  const windIndicator = document.getElementById("windIndicator");
  const statusHint = document.getElementById("statusHint");
  const strobePill = document.getElementById("strobePill");
  const finalScore = document.getElementById("finalScore");
  const finalBest = document.getElementById("finalBest");
  const finalOrbs = document.getElementById("finalOrbs");
  const muteBtn = document.getElementById("muteBtn");
  const muteIcon = document.getElementById("muteIcon");
  const volumeSlider = document.getElementById("volumeSlider");

  // Logical canvas size
  const W = canvas.width;
  const H = canvas.height;

  // 10 progressive levels with distinct gear speeds, conveyor layouts, and wind profiles
  const LEVELS = [
    { name: "Turbine Gate",      orbsGoal: 5,  gearSpeed: 0.75, beltSpeed: 0.85, beltDirs: [1, 1, -1, -1, 1, -1],   wind: "med" },
    { name: "Crosswind Deck",    orbsGoal: 6,  gearSpeed: 0.90, beltSpeed: 0.95, beltDirs: [-1, 1, 1, -1, -1, 1],   wind: "strong" },
    { name: "Low-Draft Vault",   orbsGoal: 7,  gearSpeed: 1.00, beltSpeed: 1.00, beltDirs: [1, -1, -1, 1, 1, -1],   wind: "low" },
    { name: "Twin Cog Foundry",  orbsGoal: 8,  gearSpeed: 1.15, beltSpeed: 1.10, beltDirs: [-1, -1, 1, 1, -1, -1],  wind: "med" },
    { name: "Gale Concourse",    orbsGoal: 9,  gearSpeed: 1.25, beltSpeed: 1.20, beltDirs: [1, 1, 1, -1, -1, 1],    wind: "strong" },
    { name: "Static Overpass",   orbsGoal: 10, gearSpeed: 1.35, beltSpeed: 1.25, beltDirs: [-1, 1, -1, 1, -1, 1],   wind: "low" },
    { name: "Brass Dynamo",      orbsGoal: 11, gearSpeed: 1.48, beltSpeed: 1.35, beltDirs: [1, -1, 1, -1, 1, 1],    wind: "med" },
    { name: "Cyclone Shaft",     orbsGoal: 12, gearSpeed: 1.60, beltSpeed: 1.45, beltDirs: [-1, -1, -1, 1, 1, -1],  wind: "strong" },
    { name: "Zero-Draft Core",   orbsGoal: 13, gearSpeed: 1.72, beltSpeed: 1.52, beltDirs: [1, -1, -1, -1, 1, -1],  wind: "low" },
    { name: "Apex Stroboscope",  orbsGoal: 15, gearSpeed: 1.88, beltSpeed: 1.65, beltDirs: [-1, 1, -1, 1, 1, -1],   wind: "strong" },
  ];

  let currentLevel = 1;
  let unlockedLevel = Math.min(LEVELS.length, Number(localStorage.getItem("kinetic_strobe_unlocked") || 1));
  let levelOrbs = 0;
  let levelTimeLimit = 60;
  let levelTimeLeft = 60;
  let levelEnergyUsed = 0;

  // Game state
  let mode = "title"; // "title" | "playing" | "levelcomplete" | "gameover"
  let score = 0;
  let orbsCollected = 0;
  let bestScore = Number(localStorage.getItem("kinetic_strobe_best") || 0);
  bestValue.textContent = bestScore;

  let energy = 100;
  const MAX_HEALTH = 100;
  let health = MAX_HEALTH;
  let lives = 3;
  let damageFlash = 0;
  let combo = 1;
  let comboTimer = 0;
  let strobeTimer = 0;
  let strobeCooldown = 0;
  let strobeCount = 0;
  const STROBE_DURATION = 3.0;
  const STROBE_COOLDOWN_MAX = 5.0;
  const STROBE_RADIUS = 440;
  let strobeFlash = 0;
  let strobeWave = null; // { x, y, r, maxR, alpha }
  let elapsed = 0;
  let difficulty = 1;

  // Dynamic wind current (-1.8 to +1.8)
  let wind = 1.0;
  let windTarget = 1.0;
  let windChangeTimer = 4;

  // Sound synthesis & ambient industrial music (Web Audio API)
  let audioCtx = null;
  let muted = false;
  let masterVolume = 0.7;
  let bgmTimer = null;
  let bgmStep = 0;

  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    if (audioCtx && !bgmTimer) {
      const bassNotes = [110, 110, 130.8, 98, 110, 146.8, 130.8, 98];
      bgmTimer = setInterval(() => {
        if (muted || mode !== "playing" || !audioCtx) return;
        const note = bassNotes[bgmStep % bassNotes.length];
        bgmStep += 1;
        playTone(note, note * 0.98, 0.24, "triangle", 0.025);
        if (bgmStep % 2 === 0) {
          playTone(note * 2, note * 2, 0.08, "sine", 0.015);
        }
      }, 360);
    }
    return audioCtx;
  }

  function playTone(freq, endFreq, duration, type = "sine", vol = 0.08) {
    const ac = ensureAudio();
    if (!ac) return;
    const finalVol = vol * masterVolume;
    if (finalVol <= 0.001) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(finalVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  // Input state
  const keys = { left: false, right: false, jump: false, strobe: false };
  let jumpBuffer = 0;

  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(code)) {
      e.preventDefault();
    }
    if (code === "ArrowLeft" || code === "KeyA") keys.left = true;
    if (code === "ArrowRight" || code === "KeyD") keys.right = true;
    if (code === "ArrowUp" || code === "KeyW") {
      if (!keys.jump) jumpBuffer = 0.14;
      keys.jump = true;
    }
    if (code === "Escape") {
      if (mode === "playing") togglePause();
      else if (mode === "paused") togglePause();
      return;
    }
    if (code === "Space" || code === "ShiftLeft" || code === "KeyF") {
      if (mode === "playing") triggerStrobe();
      else if (mode === "levelcomplete") {
        if (currentLevel < LEVELS.length) startGame(currentLevel + 1);
        else startGame(1);
      } else if (mode === "gameover") {
        startGame(currentLevel);
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    const code = e.code;
    if (code === "ArrowLeft" || code === "KeyA") keys.left = false;
    if (code === "ArrowRight" || code === "KeyD") keys.right = false;
    if (code === "ArrowUp" || code === "KeyW") {
      keys.jump = false;
      // Variable jump height: releasing jump early cuts upward momentum smoothly
      if (player.vy < -180) {
        player.vy *= 0.55;
      }
    }
  });

  // Touch buttons
  function bindTouch(id, onDown, onUp) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      onDown();
    });
    const up = (e) => {
      e.preventDefault();
      if (onUp) onUp();
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", up);
  }

  bindTouch("btnLeft", () => (keys.left = true), () => (keys.left = false));
  bindTouch("btnRight", () => (keys.right = true), () => (keys.right = false));
  bindTouch("btnJump", () => { jumpBuffer = 0.14; keys.jump = true; }, () => (keys.jump = false));
  bindTouch("btnStrobe", () => { if (mode === "playing") triggerStrobe(); });

  muteBtn.addEventListener("click", () => {
    muted = !muted;
    const icon = muted ? "🔇" : "🔊";
    muteIcon.textContent = icon;
    if (pauseMuteBtn) pauseMuteBtn.textContent = icon;
  });

  if (volumeSlider) {
    volumeSlider.addEventListener("input", () => {
      masterVolume = Number(volumeSlider.value);
      if (pauseVolumeSlider) pauseVolumeSlider.value = volumeSlider.value;
      muted = masterVolume <= 0.01;
      const icon = muted ? "🔇" : "🔊";
      muteIcon.textContent = icon;
      if (pauseMuteBtn) pauseMuteBtn.textContent = icon;
    });
  }

  if (pauseMuteBtn) {
    pauseMuteBtn.addEventListener("click", () => {
      muted = !muted;
      const icon = muted ? "🔇" : "🔊";
      muteIcon.textContent = icon;
      pauseMuteBtn.textContent = icon;
    });
  }

  if (pauseVolumeSlider) {
    pauseVolumeSlider.addEventListener("input", () => {
      masterVolume = Number(pauseVolumeSlider.value);
      if (volumeSlider) volumeSlider.value = pauseVolumeSlider.value;
      muted = masterVolume <= 0.01;
      const icon = muted ? "🔇" : "🔊";
      muteIcon.textContent = icon;
      if (pauseMuteBtn) pauseMuteBtn.textContent = icon;
    });
  }

  function togglePause() {
    if (mode === "playing") {
      mode = "paused";
      if (pauseOverlay) pauseOverlay.classList.add("visible");
      statusHint.textContent = "Game paused — press ESC to resume";
    } else if (mode === "paused") {
      mode = "playing";
      if (pauseOverlay) pauseOverlay.classList.remove("visible");
      statusHint.textContent = "Resumed!";
    }
  }

  if (playAgainBtn) playAgainBtn.addEventListener("click", () => startGame(1));
  if (overMainMenuBtn) {
    overMainMenuBtn.addEventListener("click", () => {
      mode = "title";
      if (gameOverOverlay) gameOverOverlay.classList.remove("visible");
      startOverlay.classList.add("visible");
      statusHint.textContent = "Ready — Press Start to engage the turbines";
    });
  }
  if (resumeBtn) resumeBtn.addEventListener("click", togglePause);
  if (pauseRestartBtn) pauseRestartBtn.addEventListener("click", () => startGame(currentLevel));
  if (mainMenuBtn) {
    mainMenuBtn.addEventListener("click", () => {
      mode = "title";
      if (pauseOverlay) pauseOverlay.classList.remove("visible");
      if (gameOverOverlay) gameOverOverlay.classList.remove("visible");
      if (levelCompleteOverlay) levelCompleteOverlay.classList.remove("visible");
      startOverlay.classList.add("visible");
      statusHint.textContent = "Ready — Press Start to engage the turbines";
    });
  }

  // Interactive tutorial slides before Level 1
  const TUTORIAL_STEPS = [
    {
      title: "Movement & Jumping",
      desc: "Use <kbd>A</kbd><kbd>D</kbd> or <kbd>←</kbd><kbd>→</kbd> to move across platforms and conveyor belts. Press <kbd>W</kbd> or <kbd>↑</kbd> to jump (press twice for a double jump!).",
    },
    {
      title: "Stroboscope Flash",
      desc: "Press <kbd>SPACE</kbd> to fire a bright cyan shockwave that <strong>freezes nearby rotating gears for 3 seconds</strong> so you can cross safely and unlock aligned boarding gaps.",
    },
    {
      title: "Energy & Wind Power",
      desc: "Each flash costs <strong>20 / 100 energy</strong>. Watch the animated wind turbines and HUD readout—<strong>STRONG</strong> wind recharges energy quickly, while <strong>LOW</strong> wind slows regeneration.",
    },
    {
      title: "Conveyor Reversal",
      desc: "Track the <strong>FLASH 0/3</strong> counter on the HUD. Every <strong>3rd stroboscope flash</strong> reverses the direction of nearby conveyor belts! Press <kbd>ESC</kbd> anytime to pause.",
    },
  ];
  let tutIndex = 0;

  function renderTutorial() {
    const step = TUTORIAL_STEPS[tutIndex];
    if (!step) return;
    tutBadge.textContent = `TUTORIAL ${tutIndex + 1} / ${TUTORIAL_STEPS.length}`;
    tutTitle.textContent = step.title;
    tutDesc.innerHTML = step.desc;
    tutPrevBtn.disabled = tutIndex === 0;
    tutPrevBtn.style.opacity = tutIndex === 0 ? "0.4" : "1";
    tutNextBtn.textContent = tutIndex === TUTORIAL_STEPS.length - 1 ? "PLAY LEVEL 1" : "NEXT";
  }

  function openTutorial() {
    tutIndex = 0;
    renderTutorial();
    startOverlay.classList.remove("visible");
    if (tutorialOverlay) tutorialOverlay.classList.add("visible");
  }

  if (tutPrevBtn) {
    tutPrevBtn.addEventListener("click", () => {
      if (tutIndex > 0) {
        tutIndex -= 1;
        renderTutorial();
      }
    });
  }
  if (tutNextBtn) {
    tutNextBtn.addEventListener("click", () => {
      if (tutIndex < TUTORIAL_STEPS.length - 1) {
        tutIndex += 1;
        renderTutorial();
      } else {
        if (tutorialOverlay) tutorialOverlay.classList.remove("visible");
        startGame(1);
      }
    });
  }
  if (tutSkipBtn) {
    tutSkipBtn.addEventListener("click", () => {
      if (tutorialOverlay) tutorialOverlay.classList.remove("visible");
      startGame(1);
    });
  }

  startBtn.addEventListener("click", openTutorial);
  restartBtn.addEventListener("click", () => startGame(currentLevel));
  if (nextLevelBtn) {
    nextLevelBtn.addEventListener("click", () => {
      if (currentLevel < LEVELS.length) {
        startGame(currentLevel + 1);
      } else {
        startGame(1);
      }
    });
  }

  // Animated background wind turbines
  const turbines = [
    { x: 185, y: 260, bladeLen: 72, towerH: 270, angle: 0 },
    { x: 600, y: 230, bladeLen: 88, towerH: 300, angle: 1.1 },
    { x: 1015, y: 260, bladeLen: 72, towerH: 270, angle: 2.2 },
  ];

  // Background wind-powered gears
  const bgGears = [
    { x: 140, y: 150, r: 96, teeth: 14, ratio: 0.45, color: "#1c2530", rim: "#2c3949", angle: 0 },
    { x: 295, y: 245, r: 68, teeth: 10, ratio: -0.63, color: "#212a34", rim: "#334252", angle: 0.3 },
    { x: 600, y: 120, r: 125, teeth: 18, ratio: 0.32, color: "#1a222b", rim: "#2a3745", angle: 0 },
    { x: 810, y: 215, r: 82, teeth: 12, ratio: -0.49, color: "#212b36", rim: "#354454", angle: 0.2 },
    { x: 1050, y: 165, r: 110, teeth: 16, ratio: 0.38, color: "#1d2630", rim: "#303f4f", angle: 0.1 },
    { x: 460, y: 420, r: 88, teeth: 12, ratio: -0.5, color: "#182029", rim: "#283543", angle: 0.4 },
    { x: 930, y: 410, r: 74, teeth: 10, ratio: 0.56, color: "#1a222c", rim: "#2b3948", angle: 0 },
  ];

  // Safe boarding gaps positioned between rotating gear platforms
  // Crossable only when the linked gear is frozen AND aligned in the safe window
  const boardingGaps = [
    { x: 390, y: 358, w: 70, h: 14, gearIndex: 2, safe: false, aligned: false }, // Between mid-left & center belt
    { x: 740, y: 358, w: 70, h: 14, gearIndex: 2, safe: false, aligned: false }, // Between center & mid-right belt
    { x: 452, y: 215, w: 96, h: 14, gearIndex: 3, safe: false, aligned: false }, // Upper-left bridge gap
    { x: 652, y: 215, w: 96, h: 14, gearIndex: 4, safe: false, aligned: false }, // Upper-right bridge gap
  ];

  // Solid industrial steel platforms (stationary)
  const platforms = [
    { x: 40,   y: 465, w: 120, h: 18 }, // Lower-left step
    { x: 1040, y: 465, w: 120, h: 18 }, // Lower-right step
    { x: 520,  y: 445, w: 160, h: 18 }, // Center low bridge
    { x: 120,  y: 285, w: 120, h: 18 }, // Left mid-high ledge
    { x: 960,  y: 285, w: 120, h: 18 }, // Right mid-high ledge
    { x: 525,  y: 155, w: 150, h: 18 }, // Top catwalk
  ];

  // Conveyor belt platforms (moving)
  const belts = [
    { x: 70,  y: 525, w: 1060, h: 34, dir: 1,  speed: 85,  offset: 0 }, // Main floor belt
    { x: 110, y: 395, w: 280,  h: 26, dir: 1,  speed: 105, offset: 0 }, // Mid-left
    { x: 460, y: 330, w: 280,  h: 26, dir: -1, speed: 120, offset: 0 }, // Center-high
    { x: 810, y: 395, w: 280,  h: 26, dir: -1, speed: 105, offset: 0 }, // Mid-right
    { x: 250, y: 215, w: 200,  h: 22, dir: 1,  speed: 110, offset: 0 }, // Upper-left
    { x: 750, y: 215, w: 200,  h: 22, dir: -1, speed: 110, offset: 0 }, // Upper-right
  ];

  // Foreground spinning hazard gears (saw/cog hazards)
  let hazards = [];
  let movingPlatforms = [];
  let barriers = [];
  let unstableBridges = [];
  let orbs = [];
  let floatingTexts = [];
  let particles = [];
  let windStreaks = [];
  let orbSpawnTimer = 0;

  for (let i = 0; i < 34; i++) {
    windStreaks.push({
      x: Math.random() * W,
      y: Math.random() * (H - 60),
      len: 30 + Math.random() * 80,
      speed: 180 + Math.random() * 240,
      alpha: 0.08 + Math.random() * 0.16,
    });
  }

  // Player character
  const player = {
    x: 600,
    y: 460,
    w: 32,
    h: 46,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    jumpsLeft: 2,
    coyoteTimer: 0,
    animPhase: 0,
    scarfPoints: [],
    invuln: 0,
    squash: 1,
  };

  function resetScarf() {
    player.scarfPoints = [];
    for (let i = 0; i < 6; i++) {
      player.scarfPoints.push({ x: player.x, y: player.y + 16 });
    }
  }

  function initHazards() {
    hazards = [
      // Large, slow heavy floor cog
      { x: 240, y: 508, r: 34, teeth: 12, vx: 85,  rotSpeed: 2.2, minX: 110, maxX: 520, angle: 0, type: "heavy" },
      // Medium floor patrol cog
      { x: 960, y: 512, r: 28, teeth: 10, vx: -125, rotSpeed: -4.2, minX: 680, maxX: 1090, angle: 0, type: "medium" },
      // Small, fast center belt cog
      { x: 600, y: 318, r: 20, teeth: 8,  vx: 155, rotSpeed: 6.5, minX: 485, maxX: 715, angle: 0, type: "fast" },
      // Upper-left spinning blade gear
      { x: 350, y: 204, r: 17, teeth: 8,  vx: -105, rotSpeed: -7.2, minX: 270, maxX: 430, angle: 0, type: "fast" },
      // Upper-right spinning blade gear
      { x: 850, y: 204, r: 17, teeth: 8,  vx: 105, rotSpeed: 7.2, minX: 770, maxX: 930, angle: 0, type: "fast" },
    ];
  }

  function emitText(x, y, text, color) {
    floatingTexts.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  function spawnOrb(bonusPhase = false) {
    const allSurfaces = [...belts, ...platforms];
    const surface = allSurfaces[Math.floor(Math.random() * allSurfaces.length)];
    const x = surface.x + 28 + Math.random() * Math.max(10, surface.w - 56);
    const y = surface.y - 34 - Math.random() * 44;
    const isPhase = bonusPhase || Math.random() < 0.35; // Energy crystal vs mechanical coin
    orbs.push({
      x,
      y,
      r: isPhase ? 13 : 11,
      phase: isPhase, // true = energy crystal, false = mechanical coin
      bob: Math.random() * Math.PI * 2,
      spin: Math.random() * Math.PI * 2,
      life: isPhase ? 10 : 15,
    });
  }

  function emitParticles(x, y, color, count = 10, speed = 160) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.85);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
      });
    }
  }

  function triggerStrobe() {
    if (strobeCooldown > 0) return;
    if (energy < 20) {
      playTone(150, 110, 0.14, "square", 0.05);
      statusHint.textContent = "LOW ENERGY — Need 20/100 energy to fire Stroboscope Flash!";
      return;
    }
    energy = Math.max(0, energy - 20);
    levelEnergyUsed += 20;
    strobeCount += 1;
    strobeTimer = STROBE_DURATION;
    strobeCooldown = STROBE_COOLDOWN_MAX;
    strobeFlash = 1.0;

    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    strobeWave = { x: px, y: py, r: 18, maxR: STROBE_RADIUS, alpha: 0.95 };

    // Temporarily freeze nearby rotating gears for 3 seconds
    let frozenCount = 0;
    for (const h of hazards) {
      if (Math.hypot(h.x - px, h.y - py) <= STROBE_RADIUS) {
        h.frozenTimer = STROBE_DURATION;
        frozenCount += 1;
        emitParticles(h.x, h.y, "#38e8ff", 10, 140);
      }
    }

    // Every 3rd flash reverses the direction of nearby conveyor belts
    let reversedCount = 0;
    if (strobeCount % 3 === 0) {
      for (const b of belts) {
        const bx = b.x + b.w / 2;
        const by = b.y + b.h / 2;
        if (Math.hypot(bx - px, by - py) <= STROBE_RADIUS + 80) {
          b.dir *= -1;
          b.flipFlash = 1.0;
          reversedCount += 1;
          emitParticles(bx, by, "#ffd066", 12, 180);
        }
      }
    }

    playTone(reversedCount > 0 ? 780 : 620, 160, 0.34, "triangle", 0.12);
    if (frozenCount > 0) {
      playTone(1240, 620, 0.28, "sine", 0.07);
    }
    if (reversedCount > 0) {
      playTone(420, 880, 0.26, "sawtooth", 0.06);
    }
    emitParticles(px, py, "#e6fdff", 20, 260);
    statusHint.textContent = reversedCount > 0
      ? `3RD FLASH! Reversed ${reversedCount} conveyor belt${reversedCount > 1 ? "s" : ""} & froze ${frozenCount} gear${frozenCount !== 1 ? "s" : ""}!`
      : frozenCount > 0
        ? `STROBOSCOPE FLASH — ${frozenCount} nearby gear${frozenCount > 1 ? "s" : ""} frozen for 3s!`
        : "STROBOSCOPE FLASH — No gears in range!";
  }

  function applyLevelConfig(lvlNum) {
    const cfg = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, lvlNum - 1))];
    // Update conveyor belt directions & speeds
    belts.forEach((b, i) => {
      b.dir = cfg.beltDirs[i % cfg.beltDirs.length];
      b.speed = (i === 0 ? 85 : i === 2 ? 120 : 105) * cfg.beltSpeed;
      b.flipFlash = 0;
    });
    // Set initial wind profile for the level
    if (cfg.wind === "low") wind = windTarget = 0.22;
    else if (cfg.wind === "strong") wind = windTarget = 1.45;
    else wind = windTarget = 0.9;
    // Scale hazard gear speeds for this level
    hazards.forEach((h) => {
      h.vx *= cfg.gearSpeed;
      h.rotSpeed *= cfg.gearSpeed;
      h.frozenTimer = 0;
    });

    // Level-specific mechanical obstacle combinations
    movingPlatforms = [];
    barriers = [];
    unstableBridges = [];

    if (lvlNum >= 2) {
      movingPlatforms.push({ x: 300, y: 270, w: 96, h: 16, baseX: 300, baseY: 270, rangeX: 70, rangeY: 0, speed: 1.4 + lvlNum * 0.12, phase: 0, dx: 0, dy: 0 });
    }
    if (lvlNum >= 4) {
      movingPlatforms.push({ x: 820, y: 270, w: 96, h: 16, baseX: 820, baseY: 270, rangeX: 0, rangeY: 48, speed: 1.6 + lvlNum * 0.1, phase: 1.5, dx: 0, dy: 0 });
    }
    if (lvlNum >= 3) {
      barriers.push({ x: 600, y: 405, len: 74, angle: 0, rotSpeed: 1.8 * cfg.gearSpeed });
    }
    if (lvlNum >= 6) {
      barriers.push({ x: 250, y: 340, len: 64, angle: 1.0, rotSpeed: -2.0 * cfg.gearSpeed });
      barriers.push({ x: 950, y: 340, len: 64, angle: 2.0, rotSpeed: 2.0 * cfg.gearSpeed });
    }
    if (lvlNum >= 2) {
      unstableBridges.push({ x: 155, y: 460, w: 110, h: 16, timer: 0, state: "solid", respawn: 0 });
    }
    if (lvlNum >= 5) {
      unstableBridges.push({ x: 935, y: 460, w: 110, h: 16, timer: 0, state: "solid", respawn: 0 });
    }
    if (lvlNum >= 7) {
      unstableBridges.push({ x: 545, y: 265, w: 110, h: 16, timer: 0, state: "solid", respawn: 0 });
    }
  }

  function completeLevel() {
    mode = "levelcomplete";
    const timeTaken = Math.max(1, levelTimeLimit - levelTimeLeft);
    const timeBonus = Math.round(levelTimeLeft * 10);
    const efficiencyBonus = Math.max(0, 120 - levelEnergyUsed);
    const bonus = currentLevel * 100 + timeBonus + efficiencyBonus;
    score += bonus;
    if (score > bestScore) {
      bestScore = Math.floor(score);
      localStorage.setItem("kinetic_strobe_best", String(bestScore));
    }

    // 1-star, 2-star, or 3-star rating based on time left & energy efficiency
    const timeRatio = levelTimeLeft / levelTimeLimit;
    let stars = 1;
    if (timeRatio >= 0.45 && levelEnergyUsed <= 120) stars = 3;
    else if (timeRatio >= 0.22) stars = 2;

    const isFinal = currentLevel >= LEVELS.length;
    if (!isFinal && currentLevel + 1 > unlockedLevel) {
      unlockedLevel = currentLevel + 1;
      localStorage.setItem("kinetic_strobe_unlocked", String(unlockedLevel));
    }
    playTone(523, 784, 0.22, "triangle", 0.11);
    playTone(659, 1046, 0.28, "sine", 0.08);

    if (levelCompleteOverlay) {
      levelCompleteTitle.textContent = isFinal
        ? "VICTORY! All 10 Levels Cleared!"
        : `Level ${currentLevel} Complete!`;
      if (lcStars) {
        lcStars.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
      }
      levelCompleteMsg.textContent = isFinal
        ? `Master Engineer! Final Score: ${Math.floor(score)} • Time: ${timeTaken.toFixed(1)}s • Energy used: ${levelEnergyUsed}`
        : `Time: ${timeTaken.toFixed(1)}s • Energy used: ${levelEnergyUsed} • Next: Level ${currentLevel + 1}!`;
      lcOrbs.textContent = `${orbsCollected}`;
      lcBonus.textContent = `+${bonus}`;
      lcUnlocked.textContent = isFinal ? "10/10" : `LVL ${unlockedLevel}`;
      nextLevelBtnText.textContent = isFinal ? "PLAY AGAIN" : "NEXT LEVEL";
      levelCompleteOverlay.classList.add("visible");
    }
    if (isFinal) {
      // Special victory celebration burst
      const colors = ["#ffd066", "#38e8ff", "#34f5a8", "#ff858d", "#ffffff"];
      for (let i = 0; i < 6; i++) {
        emitParticles(180 + i * 165, 160 + (i % 2) * 80, colors[i % colors.length], 22, 290);
      }
    }
    updateHUD();
  }

  function startGame(lvlNum = 1) {
    ensureAudio();
    currentLevel = Math.max(1, Math.min(LEVELS.length, Number(lvlNum) || 1));
    levelOrbs = 0;
    levelTimeLimit = 55 + currentLevel * 5;
    levelTimeLeft = levelTimeLimit;
    levelEnergyUsed = 0;
    mode = "playing";
    if (currentLevel === 1) {
      score = 0;
      orbsCollected = 0;
      lives = 3;
    }
    energy = 100;
    health = MAX_HEALTH;
    damageFlash = 0;
    combo = 1;
    comboTimer = 0;
    strobeTimer = 0;
    strobeCooldown = 0;
    strobeCount = 0;
    strobeFlash = 0;
    strobeWave = null;
    elapsed = 0;
    difficulty = 1 + (currentLevel - 1) * 0.14;
    windChangeTimer = 4;

    player.x = 600 - player.w / 2;
    player.y = 460;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.jumpsLeft = 2;
    player.invuln = 0.8;
    resetScarf();

    orbs = [];
    floatingTexts = [];
    particles = [];
    initHazards();
    applyLevelConfig(currentLevel);
    for (let i = 0; i < 6; i++) spawnOrb(i === 0);

    startOverlay.classList.remove("visible");
    if (tutorialOverlay) tutorialOverlay.classList.remove("visible");
    gameOverOverlay.classList.remove("visible");
    if (pauseOverlay) pauseOverlay.classList.remove("visible");
    if (levelCompleteOverlay) levelCompleteOverlay.classList.remove("visible");
    const cfg = LEVELS[currentLevel - 1];
    statusHint.textContent = `Level ${currentLevel}: ${cfg.name} — Collect ${cfg.orbsGoal} orbs to unlock next level!`;
    updateHUD();
  }

  function damagePlayer(amount, reason = "gear") {
    if (mode !== "playing") return;
    health = Math.max(0, health - amount);
    damageFlash = 0.85;
    player.invuln = 1.25;
    combo = 1;
    playTone(180, 75, 0.25, "sawtooth", 0.1);
    emitParticles(player.x + player.w / 2, player.y + player.h / 2, "#ff5964", 18, 220);

    if (health <= 0) {
      lives -= 1;
      if (lives <= 0) {
        lives = 0;
        updateHUD();
        endGame();
        return;
      }
      // Respawn with full health if lives remain
      health = MAX_HEALTH;
      player.x = 600 - player.w / 2;
      player.y = 440;
      player.vx = 0;
      player.vy = -120;
      player.jumpsLeft = 2;
      resetScarf();
      statusHint.textContent = `Life lost (${reason})! ${lives} live${lives === 1 ? "" : "s"} remaining.`;
    } else if (reason === "fall") {
      // Safe lift back onto the arena after falling
      player.x = 600 - player.w / 2;
      player.y = 440;
      player.vx = 0;
      player.vy = -180;
      player.jumpsLeft = 2;
      resetScarf();
      statusHint.textContent = `Fell from platform! -${amount} HP`;
    } else {
      // Knockback bounce from gear hit
      player.vy = -340;
      player.vx = -player.facing * 240;
      statusHint.textContent = `Hit by moving gear! -${amount} HP`;
    }
    updateHUD();
  }

  function endGame() {
    mode = "gameover";
    playTone(220, 55, 0.45, "sawtooth", 0.12);
    emitParticles(player.x + player.w / 2, player.y + player.h / 2, "#ff5964", 26, 260);
    if (score > bestScore) {
      bestScore = Math.floor(score);
      localStorage.setItem("kinetic_strobe_best", String(bestScore));
    }
    finalScore.textContent = Math.floor(score);
    finalBest.textContent = `${Math.max(0, currentLevel - 1)}/10`;
    finalOrbs.textContent = orbsCollected;
    bestValue.textContent = bestScore;
    gameOverOverlay.classList.add("visible");
    statusHint.textContent = "Cycle interrupted — press Play Again to restart";
  }

  function updateHUD() {
    if (timerValue) {
      timerValue.textContent = `${Math.ceil(levelTimeLeft)}s`;
      timerValue.style.color = levelTimeLeft <= 10 ? "#ff5964" : "";
    }
    if (levelValue) {
      levelValue.textContent = `${currentLevel}/${LEVELS.length}`;
    }
    scoreValue.textContent = Math.floor(score);
    bestValue.textContent = bestScore;
    comboValue.textContent = `x${combo}`;
    if (flashCountValue) {
      const cycle = strobeCount % 3;
      flashCountValue.textContent = `${cycle}/3`;
    }
    const eVal = Math.max(0, Math.min(100, Math.round(energy)));
    energyFill.style.width = `${eVal}%`;
    energyText.textContent = `${eVal} / 100`;

    if (healthFill && healthText) {
      const hPct = Math.max(0, Math.min(100, Math.round(health)));
      healthFill.style.width = `${hPct}%`;
      healthText.textContent = `${hPct}`;
    }
    if (livesValue) {
      livesValue.textContent = "♥".repeat(Math.max(0, lives)) + "♡".repeat(Math.max(0, 3 - lives));
    }

    const absW = Math.abs(wind);
    const arrow = wind >= 0 ? "→" : "←";
    const windLabel = absW >= 1.2 ? "STRONG" : absW <= 0.38 ? "LOW" : "MED";
    windIndicator.textContent = `${arrow} ${absW.toFixed(1)}x (${windLabel})`;

    if (strobeTimer > 0) {
      strobePill.textContent = `FROZEN: ${strobeTimer.toFixed(1)}s`;
      strobePill.classList.add("active");
    } else if (strobeCooldown > 0) {
      strobePill.textContent = `COOLDOWN: ${strobeCooldown.toFixed(1)}s`;
      strobePill.classList.remove("active");
    } else {
      strobePill.textContent = energy >= 20 ? "STROBE: READY" : "STROBE: CHARGING";
      strobePill.classList.remove("active");
    }
  }

  // Update loop
  function update(dt) {
    if (mode === "paused") return; // Freeze all animations and timers while paused
    elapsed += dt;

    // Randomly shift between low-wind, medium, and strong-wind periods
    windChangeTimer -= dt;
    if (windChangeTimer <= 0) {
      windChangeTimer = 3.5 + Math.random() * 4.5;
      const dir = Math.random() < 0.5 ? -1 : 1;
      const roll = Math.random();
      if (roll < 0.32) {
        // Low-wind period
        windTarget = dir * (0.08 + Math.random() * 0.24);
      } else if (roll < 0.68) {
        // Normal wind period
        windTarget = dir * (0.65 + Math.random() * 0.45);
      } else {
        // Strong wind period
        windTarget = dir * (1.25 + Math.random() * 0.55);
      }
    }
    wind += (windTarget - wind) * Math.min(1, dt * 1.2);

    // Time scale for gears & hazards during Stroboscope Pulse
    const worldScale = strobeTimer > 0 ? 0.24 : 1.0;

    if (strobeTimer > 0) strobeTimer = Math.max(0, strobeTimer - dt);
    if (strobeCooldown > 0) strobeCooldown = Math.max(0, strobeCooldown - dt);
    if (strobeFlash > 0) strobeFlash = Math.max(0, strobeFlash - dt * 2.5);
    if (damageFlash > 0) damageFlash = Math.max(0, damageFlash - dt * 2.6);

    // Spin wind turbines based on current wind speed
    for (const t of turbines) {
      t.angle += wind * 2.9 * dt * (strobeTimer > 0 ? 0.35 : 1);
    }

    // Animate background wind-powered gears even on title screen
    for (const g of bgGears) {
      g.angle += wind * g.ratio * dt * 1.25 * worldScale;
    }

    // Animate wind streaks
    for (const s of windStreaks) {
      s.x += wind * s.speed * dt * (strobeTimer > 0 ? 0.35 : 1);
      if (s.x > W + s.len) s.x = -s.len;
      if (s.x < -s.len) s.x = W + s.len;
    }

    // Animate conveyor belts
    for (const b of belts) {
      b.offset += b.dir * b.speed * dt * worldScale * (0.85 + difficulty * 0.15);
      if (b.flipFlash > 0) b.flipFlash = Math.max(0, b.flipFlash - dt * 1.8);
    }

    if (mode !== "playing") {
      updateParticles(dt);
      return;
    }

    difficulty = Math.min(2.6, 1 + elapsed / 45);
    score += dt * 4 * difficulty;

    // Level countdown timer
    levelTimeLeft = Math.max(0, levelTimeLeft - dt);
    if (levelTimeLeft <= 0) {
      statusHint.textContent = "Time's up!";
      endGame();
      return;
    }

    // Passive energy regeneration powered by wind (reduced during low-wind periods)
    const windStrength = Math.abs(wind);
    const regenRate = windStrength <= 0.38 ? 1.4 : windStrength * 5.2;
    energy = Math.min(100, energy + dt * regenRate);

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);

    // Player horizontal movement
    const moveAccel = 2200;
    const maxSpeed = 350;
    let moveDir = 0;
    if (keys.left) moveDir -= 1;
    if (keys.right) moveDir += 1;

    if (moveDir !== 0) {
      player.vx += moveDir * moveAccel * dt;
      player.facing = moveDir;
      player.animPhase += dt * 14;
    } else {
      const friction = player.grounded ? 11 : 3.5;
      player.vx -= player.vx * Math.min(1, friction * dt);
    }
    // Slight wind push when airborne
    if (!player.grounded) {
      player.vx += wind * 48 * dt;
    }
    player.vx = Math.max(-maxSpeed, Math.min(maxSpeed, player.vx));

    // Jump & double jump with coyote time + jump buffer
    if (player.grounded) player.coyoteTimer = 0.1;
    else player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);

    if (jumpBuffer > 0) {
      jumpBuffer -= dt;
      if (player.coyoteTimer > 0 || player.jumpsLeft > 0) {
        player.vy = player.coyoteTimer > 0 ? -570 : -510;
        player.grounded = false;
        player.coyoteTimer = 0;
        player.jumpsLeft = Math.max(0, player.jumpsLeft - 1);
        player.squash = 1.24;
        jumpBuffer = 0;
        playTone(210, 420, 0.14, "sine", 0.08);
        emitParticles(player.x + player.w / 2, player.y + player.h, "#d8e2ec", 6, 90);
      }
    }

    // Gravity
    player.vy += 1420 * dt;
    player.vy = Math.min(820, player.vy);

    const prevBottom = player.y + player.h;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Keep inside horizontal arena bounds
    if (player.x < 40) {
      player.x = 40;
      player.vx = Math.max(0, player.vx);
    }
    if (player.x + player.w > W - 40) {
      player.x = W - 40 - player.w;
      player.vx = Math.min(0, player.vx);
    }

    // Collision detection with conveyor belts and static platforms (one-way landing from above)
    const wasGrounded = player.grounded;
    player.grounded = false;

    for (const b of belts) {
      const horizOverlap = player.x + player.w > b.x + 4 && player.x < b.x + b.w - 4;
      const landing = player.vy >= 0 && prevBottom <= b.y + 14 && player.y + player.h >= b.y;
      if (horizOverlap && landing) {
        player.y = b.y - player.h;
        player.vy = 0;
        player.grounded = true;
        player.jumpsLeft = 2;
        // Conveyor belt pushes the player smoothly in its direction
        const beltPush = b.dir * b.speed * worldScale * (0.85 + difficulty * 0.15);
        player.x += beltPush * dt;
        // Clamp against arena walls after conveyor push
        if (player.x < 40) player.x = 40;
        if (player.x + player.w > W - 40) player.x = W - 40 - player.w;
        if (!wasGrounded) {
          player.squash = 0.78;
          emitParticles(player.x + player.w / 2, b.y, "#f0a830", 5, 80);
        }
        break;
      }
    }

    if (!player.grounded) {
      for (const g of boardingGaps) {
        if (!g.safe) continue; // Only crossable when gear is frozen at the safe position
        const horizOverlap = player.x + player.w > g.x + 2 && player.x < g.x + g.w - 2;
        const landing = player.vy >= 0 && prevBottom <= g.y + 14 && player.y + player.h >= g.y;
        if (horizOverlap && landing) {
          player.y = g.y - player.h;
          player.vy = 0;
          player.grounded = true;
          player.jumpsLeft = 2;
          if (!wasGrounded) {
            player.squash = 0.8;
            emitParticles(player.x + player.w / 2, g.y, "#34f5a8", 6, 75);
          }
          break;
        }
      }
    }

    if (!player.grounded) {
      for (const p of platforms) {
        const horizOverlap = player.x + player.w > p.x + 3 && player.x < p.x + p.w - 3;
        const landing = player.vy >= 0 && prevBottom <= p.y + 14 && player.y + player.h >= p.y;
        if (horizOverlap && landing) {
          player.y = p.y - player.h;
          player.vy = 0;
          player.grounded = true;
          player.jumpsLeft = 2;
          if (!wasGrounded) {
            player.squash = 0.8;
            emitParticles(player.x + player.w / 2, p.y, "#b7c7d8", 5, 70);
          }
          break;
        }
      }
    }

    // Animate moving platforms
    for (const mp of movingPlatforms) {
      const prevX = mp.x;
      const prevY = mp.y;
      mp.phase += dt * mp.speed * worldScale;
      mp.x = mp.baseX + Math.sin(mp.phase) * mp.rangeX;
      mp.y = mp.baseY + Math.cos(mp.phase) * mp.rangeY;
      mp.dx = mp.x - prevX;
      mp.dy = mp.y - prevY;
    }

    // Animate rotating barriers
    for (const br of barriers) {
      br.angle += br.rotSpeed * dt * worldScale;
    }

    // Animate unstable gear bridges
    for (const ub of unstableBridges) {
      if (ub.state === "shaking") {
        ub.timer -= dt;
        if (ub.timer <= 0) {
          ub.state = "broken";
          ub.respawn = 3.0;
          emitParticles(ub.x + ub.w / 2, ub.y + ub.h / 2, "#f0a830", 12, 160);
        }
      } else if (ub.state === "broken") {
        ub.respawn -= dt;
        if (ub.respawn <= 0) {
          ub.state = "solid";
          ub.timer = 0;
        }
      }
    }

    if (!player.grounded) {
      for (const mp of movingPlatforms) {
        const horizOverlap = player.x + player.w > mp.x + 3 && player.x < mp.x + mp.w - 3;
        const landing = player.vy >= 0 && prevBottom <= mp.y + 14 && player.y + player.h >= mp.y;
        if (horizOverlap && landing) {
          player.y = mp.y - player.h;
          player.x += mp.dx;
          player.vy = 0;
          player.grounded = true;
          player.jumpsLeft = 2;
          break;
        }
      }
    }

    if (!player.grounded) {
      for (const ub of unstableBridges) {
        if (ub.state === "broken") continue;
        const horizOverlap = player.x + player.w > ub.x + 3 && player.x < ub.x + ub.w - 3;
        const landing = player.vy >= 0 && prevBottom <= ub.y + 14 && player.y + player.h >= ub.y;
        if (horizOverlap && landing) {
          player.y = ub.y - player.h;
          player.vy = 0;
          player.grounded = true;
          player.jumpsLeft = 2;
          if (ub.state === "solid") {
            ub.state = "shaking";
            ub.timer = 1.1;
          }
          break;
        }
      }
    }

    // Rotating barrier collision check (damage when active & not frozen by strobe)
    if (player.invuln <= 0 && strobeTimer <= 0) {
      const px = player.x + player.w / 2;
      const py = player.y + player.h / 2;
      for (const br of barriers) {
        const x1 = br.x - Math.cos(br.angle) * br.len;
        const y1 = br.y - Math.sin(br.angle) * br.len;
        const x2 = br.x + Math.cos(br.angle) * br.len;
        const y2 = br.y + Math.sin(br.angle) * br.len;
        const vx = x2 - x1;
        const vy = y2 - y1;
        const lenSq = vx * vx + vy * vy || 1;
        const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
        const dist = Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
        if (dist < 16) {
          damagePlayer(28, "barrier");
          return;
        }
      }
    }

    // Handle falling off platforms / bottom edge
    if (player.y > H + 40) {
      damagePlayer(35, "fall");
      return;
    }

    // Smooth squash recovery
    player.squash += (1 - player.squash) * Math.min(1, dt * 12);

    // Update trailing scarf
    if (player.scarfPoints.length > 0) {
      player.scarfPoints[0].x = player.x + player.w / 2 - player.facing * 6;
      player.scarfPoints[0].y = player.y + 16;
      for (let i = 1; i < player.scarfPoints.length; i++) {
        const prev = player.scarfPoints[i - 1];
        const cur = player.scarfPoints[i];
        cur.x += (prev.x - player.facing * 5 + wind * 8 - cur.x) * Math.min(1, dt * 18);
        cur.y += (prev.y + Math.sin(elapsed * 12 + i) * 3 - cur.y) * Math.min(1, dt * 18);
      }
    }

    // Animate expanding strobe shockwave ring
    if (strobeWave) {
      strobeWave.r += 1100 * dt;
      strobeWave.alpha = Math.max(0, 1 - strobeWave.r / strobeWave.maxR);
      if (strobeWave.r >= strobeWave.maxR) strobeWave = null;
    }

    // Update spinning gear hazards
    for (const h of hazards) {
      const isFrozen = (h.frozenTimer || 0) > 0;
      if (isFrozen) {
        h.frozenTimer = Math.max(0, h.frozenTimer - dt);
        continue; // Completely frozen & safe to cross while frozen
      }

      h.x += h.vx * dt * worldScale * (0.9 + difficulty * 0.25);
      h.angle += h.rotSpeed * dt * worldScale * (0.9 + difficulty * 0.15);
      if (h.x < h.minX) {
        h.x = h.minX;
        h.vx = Math.abs(h.vx);
        h.rotSpeed = Math.abs(h.rotSpeed);
      }
      if (h.x > h.maxX) {
        h.x = h.maxX;
        h.vx = -Math.abs(h.vx);
        h.rotSpeed = -Math.abs(h.rotSpeed);
      }

      // Collision with player (only dangerous while moving)
      if (player.invuln <= 0) {
        const px = player.x + player.w / 2;
        const py = player.y + player.h / 2;
        const dist = Math.hypot(px - h.x, py - h.y);
        if (dist < h.r + 12) {
          damagePlayer(34, "gear");
          return;
        }
      }
    }

    // Update safe boarding gaps based on linked gear freeze & rotation alignment
    for (const gap of boardingGaps) {
      const g = hazards[gap.gearIndex];
      if (!g) {
        gap.safe = false;
        gap.aligned = false;
        continue;
      }
      const isFrozen = (g.frozenTimer || 0) > 0;
      const isAligned = Math.cos(g.angle * 2) > -0.25;
      gap.aligned = isAligned;
      gap.safe = isFrozen && isAligned;
    }

    // Spawn and collect orbs
    orbSpawnTimer -= dt;
    if (orbSpawnTimer <= 0 && orbs.length < 9) {
      orbSpawnTimer = Math.max(0.8, 1.8 - difficulty * 0.28);
      spawnOrb(strobeTimer > 0);
    }

    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      o.bob += dt * 4;
      o.spin = (o.spin || 0) + dt * 3.5;
      o.life -= dt;
      const ox = o.x;
      const oy = o.y + Math.sin(o.bob) * 5;
      const px = player.x + player.w / 2;
      const py = player.y + player.h / 2;

      if (Math.hypot(px - ox, py - oy) < o.r + 22) {
        orbsCollected += 1;
        levelOrbs += 1;
        combo = Math.min(8, combo + 1);
        comboTimer = 4.2;
        const base = o.phase ? 50 : 30;
        const bonus = strobeTimer > 0 ? 1.5 : 1.0;
        const pts = Math.round(base * combo * bonus);
        score += pts;
        energy = Math.min(100, energy + (o.phase ? 25 : 10));
        if (o.phase) {
          playTone(720, 1180, 0.18, "triangle", 0.09);
          emitParticles(ox, oy, "#38e8ff", 16, 180);
          emitText(ox, oy - 12, `+${pts} ⚡`, "#38e8ff");
        } else {
          playTone(540, 820, 0.14, "sine", 0.08);
          emitParticles(ox, oy, "#ffd066", 12, 150);
          emitText(ox, oy - 12, `+${pts}`, "#ffd066");
        }
        orbs.splice(i, 1);

        const cfg = LEVELS[currentLevel - 1];
        if (levelOrbs >= cfg.orbsGoal) {
          completeLevel();
          return;
        }
      } else if (o.life <= 0) {
        orbs.splice(i, 1);
      }
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 42 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    updateParticles(dt);
    updateHUD();
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  // Drawing helpers
  function drawGear(x, y, r, teeth, angle, fill, stroke, hubColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const innerR = r * 0.84;
    const step = (Math.PI * 2) / teeth;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.72;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
      ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = stroke;
    ctx.stroke();

    // Inner cutouts
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Spokes
    ctx.lineWidth = Math.max(3, r * 0.08);
    for (let s = 0; s < 4; s++) {
      const a = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
      ctx.lineTo(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52);
      ctx.stroke();
    }

    // Center hub
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = hubColor;
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawTurbine(t) {
    ctx.save();
    // Tower pole
    ctx.fillStyle = "#18212b";
    ctx.beginPath();
    ctx.moveTo(t.x - 5, t.y);
    ctx.lineTo(t.x + 5, t.y);
    ctx.lineTo(t.x + 12, t.y + t.towerH);
    ctx.lineTo(t.x - 12, t.y + t.towerH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(186, 204, 224, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Rotating 3 blades
    ctx.translate(t.x, t.y);
    ctx.rotate(t.angle);
    const bladeColor = strobeTimer > 0
      ? "rgba(56, 232, 255, 0.45)"
      : Math.abs(wind) >= 1.2
        ? "rgba(255, 208, 102, 0.48)"
        : "rgba(195, 212, 228, 0.36)";
    ctx.fillStyle = bladeColor;
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(-2, -t.bladeLen);
      ctx.lineTo(2, -t.bladeLen);
      ctx.lineTo(4, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Center nacelle hub
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#2b3948";
    ctx.fill();
    ctx.strokeStyle = strobeTimer > 0 ? "#38e8ff" : "#f0a830";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawBackground() {
    // Deep factory gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, strobeTimer > 0 ? "#0a1d2a" : "#111720");
    bgGrad.addColorStop(0.6, "#0d131a");
    bgGrad.addColorStop(1, "#090d12");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle industrial steel girders / columns
    ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
    for (let x = 100; x < W; x += 260) {
      ctx.fillRect(x, 0, 36, H);
      ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
      ctx.fillRect(x + 36, 0, 6, H);
      ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
    }

    // Background wind-powered gears with soft glow when wind is strong or strobe active
    const strongWind = Math.abs(wind) >= 1.2;
    for (const g of bgGears) {
      const rim = strobeTimer > 0 ? "#38e8ff" : strongWind ? "#f0a830" : g.rim;
      drawGear(g.x, g.y, g.r, g.teeth, g.angle, g.color, rim, "#121820");
    }

    // Animated industrial wind turbines
    for (const t of turbines) drawTurbine(t);

    // Diagonal wind streaks
    ctx.save();
    for (const s of windStreaks) {
      ctx.strokeStyle = strobeTimer > 0
        ? `rgba(56, 232, 255, ${s.alpha * 1.4})`
        : `rgba(195, 220, 245, ${s.alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + (wind >= 0 ? s.len : -s.len), s.y);
      ctx.stroke();
    }
    ctx.restore();

    // Warm overhead factory lamps & subtle volumetric shafts
    for (const lx of [260, 600, 940]) {
      const glow = ctx.createRadialGradient(lx, 0, 8, lx, 140, 260);
      glow.addColorStop(0, strobeTimer > 0 ? "rgba(56, 232, 255, 0.26)" : "rgba(240, 168, 48, 0.20)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 260, 0, 520, 360);
    }

    // Bottom industrial furnace ambient glow
    const floorGlow = ctx.createLinearGradient(0, H - 110, 0, H);
    floorGlow.addColorStop(0, "rgba(0, 0, 0, 0)");
    floorGlow.addColorStop(1, strobeTimer > 0 ? "rgba(56, 232, 255, 0.14)" : "rgba(240, 120, 30, 0.14)");
    ctx.fillStyle = floorGlow;
    ctx.fillRect(0, H - 110, W, 110);
  }

  function drawBoardingGaps() {
    for (const gap of boardingGaps) {
      const g = hazards[gap.gearIndex];
      const isFrozen = g && (g.frozenTimer || 0) > 0;
      ctx.save();

      if (gap.safe) {
        // Glowing emerald/cyan safe boarding bridge
        ctx.shadowColor = "#34f5a8";
        ctx.shadowBlur = 14;
        ctx.fillStyle = "rgba(52, 245, 168, 0.28)";
        ctx.strokeStyle = "#34f5a8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(gap.x, gap.y, gap.w, gap.h, 5);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#b8ffe0";
        ctx.font = "bold 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("SAFE", gap.x + gap.w / 2, gap.y + gap.h / 2 + 0.5);
      } else {
        // Dangerous warning gap indicator (dashed red/amber barrier)
        const pulse = 0.55 + Math.sin(elapsed * 8) * 0.35;
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = isFrozen
          ? `rgba(255, 208, 102, ${pulse})`
          : `rgba(255, 89, 100, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(gap.x, gap.y, gap.w, gap.h, 4);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = isFrozen ? "#ffd066" : "#ff858d";
        ctx.font = "bold 8px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(isFrozen ? "UNALIGNED" : "DANGER", gap.x + gap.w / 2, gap.y + gap.h / 2 + 0.5);
      }

      ctx.restore();
    }
  }

  function drawPlatform(p) {
    ctx.save();
    ctx.fillStyle = "#26323f";
    ctx.strokeStyle = strobeTimer > 0 ? "#38e8ff" : "#708499";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 4);
    ctx.fill();
    ctx.stroke();

    // Top metallic grip plate
    ctx.fillStyle = strobeTimer > 0 ? "rgba(56, 232, 255, 0.35)" : "rgba(255, 255, 255, 0.18)";
    ctx.fillRect(p.x + 4, p.y + 2, p.w - 8, 3);

    // Corner rivets
    ctx.fillStyle = "#f0a830";
    for (const rx of [p.x + 10, p.x + p.w - 10]) {
      ctx.beginPath();
      ctx.arc(rx, p.y + p.h / 2 + 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBelt(b) {
    const r = b.h / 2;
    ctx.save();

    // Belt body
    const flipping = (b.flipFlash || 0) > 0;
    ctx.fillStyle = flipping ? "#2c3846" : "#1c242e";
    ctx.strokeStyle = flipping ? "#ffd066" : strobeTimer > 0 ? "#38e8ff" : "#5e6e80";
    ctx.lineWidth = flipping ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, r);
    ctx.fill();
    ctx.stroke();

    // Reversal glow flash overlay
    if (flipping) {
      ctx.fillStyle = `rgba(255, 208, 102, ${b.flipFlash * 0.25})`;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, r);
      ctx.fill();
    }

    // Animated tread chevrons clipped inside
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4, r - 2);
    ctx.clip();

    const spacing = 28;
    const shift = ((b.offset % spacing) + spacing) % spacing;
    ctx.strokeStyle = strobeTimer > 0 ? "rgba(56, 232, 255, 0.45)" : "rgba(240, 168, 48, 0.45)";
    ctx.lineWidth = 3;
    for (let x = b.x - spacing + shift; x < b.x + b.w + spacing; x += spacing) {
      ctx.beginPath();
      if (b.dir > 0) {
        ctx.moveTo(x - 6, b.y + 4);
        ctx.lineTo(x + 4, b.y + b.h / 2);
        ctx.lineTo(x - 6, b.y + b.h - 4);
      } else {
        ctx.moveTo(x + 6, b.y + 4);
        ctx.lineTo(x - 4, b.y + b.h / 2);
        ctx.lineTo(x + 6, b.y + b.h - 4);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Top metallic highlight rail
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x + r, b.y + 2);
    ctx.lineTo(b.x + b.w - r, b.y + 2);
    ctx.stroke();

    // End rollers with animated rotating spokes
    for (const rx of [b.x + r, b.x + b.w - r]) {
      ctx.beginPath();
      ctx.arc(rx, b.y + r, r - 4, 0, Math.PI * 2);
      ctx.fillStyle = "#2c3846";
      ctx.fill();
      ctx.strokeStyle = strobeTimer > 0 ? "#38e8ff" : "#f0a830";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Rotating cross spoke driven by belt offset
      const spokeAngle = (b.offset / Math.max(8, r)) * b.dir;
      ctx.strokeStyle = "rgba(255, 208, 102, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rx - Math.cos(spokeAngle) * (r - 6), b.y + r - Math.sin(spokeAngle) * (r - 6));
      ctx.lineTo(rx + Math.cos(spokeAngle) * (r - 6), b.y + r + Math.sin(spokeAngle) * (r - 6));
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(rx, b.y + r, 3, 0, Math.PI * 2);
      ctx.fillStyle = strobeTimer > 0 ? "#b7fbff" : "#ffd066";
      ctx.fill();
    }

    // Center direction indicator badge
    const cx = b.x + b.w / 2;
    const cy = b.y + r;
    ctx.fillStyle = "rgba(13, 19, 26, 0.85)";
    ctx.beginPath();
    ctx.roundRect(cx - 12, cy - 8, 24, 16, 4);
    ctx.fill();
    ctx.fillStyle = flipping ? "#ffd066" : "#38e8ff";
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.dir > 0 ? "▶" : "◀", cx, cy + 0.5);

    ctx.restore();
  }

  function drawOrbs() {
    for (const o of orbs) {
      const oy = o.y + Math.sin(o.bob) * 5;
      const color = o.phase ? "#38e8ff" : "#ffd066";
      const glow = ctx.createRadialGradient(o.x, oy, 2, o.x, oy, o.r * 2.4);
      glow.addColorStop(0, color);
      glow.addColorStop(0.45, o.phase ? "rgba(56, 232, 255, 0.35)" : "rgba(255, 208, 102, 0.35)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(o.x, oy, o.r * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(o.x, oy);
      if (o.phase) {
        // Faceted glowing energy crystal (diamond)
        ctx.fillStyle = "#b7fbff";
        ctx.strokeStyle = "#38e8ff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -o.r - 2);
        ctx.lineTo(o.r * 0.78, 0);
        ctx.lineTo(0, o.r + 2);
        ctx.lineTo(-o.r * 0.78, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Spinning mechanical brass coin
        const scaleX = Math.max(0.35, Math.abs(Math.cos(o.spin || 0)));
        ctx.scale(scaleX, 1);
        ctx.fillStyle = "#f0a830";
        ctx.strokeStyle = "#fff1b8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, o.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#5c3900";
        ctx.beginPath();
        ctx.arc(0, 0, o.r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawObstacles() {
    // Moving platforms
    for (const mp of movingPlatforms) {
      ctx.save();
      ctx.fillStyle = "#203344";
      ctx.strokeStyle = "#38e8ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(mp.x, mp.y, mp.w, mp.h, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#38e8ff";
      ctx.fillRect(mp.x + 12, mp.y + mp.h / 2 - 1.5, mp.w - 24, 3);
      ctx.restore();
    }

    // Unstable gear bridges
    for (const ub of unstableBridges) {
      ctx.save();
      if (ub.state === "broken") {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = "rgba(255, 89, 100, 0.35)";
        ctx.lineWidth = 2;
        ctx.strokeRect(ub.x, ub.y, ub.w, ub.h);
        ctx.setLineDash([]);
      } else {
        const shake = ub.state === "shaking" ? Math.sin(elapsed * 55) * 2.5 : 0;
        ctx.fillStyle = ub.state === "shaking" ? "#4d2c19" : "#2f2a1d";
        ctx.strokeStyle = ub.state === "shaking" ? "#ff5964" : "#f0a830";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(ub.x + shake, ub.y, ub.w, ub.h, 4);
        ctx.fill();
        ctx.stroke();
        if (ub.state === "shaking") {
          ctx.fillStyle = "#ff5964";
          ctx.fillRect(ub.x + shake + 6, ub.y + 4, (ub.w - 12) * Math.max(0, ub.timer / 1.1), 4);
        }
      }
      ctx.restore();
    }

    // Rotating barriers
    for (const br of barriers) {
      const frozen = strobeTimer > 0;
      const x1 = br.x - Math.cos(br.angle) * br.len;
      const y1 = br.y - Math.sin(br.angle) * br.len;
      const x2 = br.x + Math.cos(br.angle) * br.len;
      const y2 = br.y + Math.sin(br.angle) * br.len;
      ctx.save();
      ctx.strokeStyle = frozen ? "#38e8ff" : "#ff5964";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.fillStyle = frozen ? "#b7fbff" : "#ffd066";
      ctx.beginPath();
      ctx.arc(br.x, br.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawHazards() {
    for (const h of hazards) {
      const isFrozen = (h.frozenTimer || 0) > 0;
      const fill = isFrozen ? "#14384a" : "#3a1b20";
      const stroke = isFrozen ? "#38e8ff" : "#ff5964";
      const hubColor = isFrozen ? "#b7fbff" : "#ff858d";

      // Soft outer danger/frozen aura
      ctx.save();
      const aura = ctx.createRadialGradient(h.x, h.y, h.r * 0.4, h.x, h.y, h.r * 1.45);
      aura.addColorStop(0, isFrozen ? "rgba(56, 232, 255, 0.35)" : "rgba(255, 89, 100, 0.28)");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Rotation motion-blur arc streaks (only when moving)
      if (!isFrozen) {
        ctx.strokeStyle = "rgba(255, 110, 120, 0.45)";
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const a = h.angle * 1.3 + (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r + 5, a, a + 0.55);
          ctx.stroke();
        }
      }
      ctx.restore();

      drawGear(h.x, h.y, h.r, h.teeth, h.angle, fill, stroke, hubColor);

      // Frozen countdown label above gear
      if (isFrozen) {
        ctx.save();
        ctx.fillStyle = "#b7fbff";
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${h.frozenTimer.toFixed(1)}s`, h.x, h.y - h.r - 8);
        ctx.restore();
      }
    }
  }

  function drawPlayer() {
    // Blink briefly during invulnerability frames after taking damage
    if (player.invuln > 0 && Math.floor(elapsed * 18) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    // Trailing scarf
    if (player.scarfPoints.length > 1) {
      ctx.save();
      ctx.strokeStyle = strobeTimer > 0 ? "#38e8ff" : "#f0a830";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(player.scarfPoints[0].x, player.scarfPoints[0].y);
      for (let i = 1; i < player.scarfPoints.length; i++) {
        ctx.lineTo(player.scarfPoints[i].x, player.scarfPoints[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    const cx = player.x + player.w / 2;
    const by = player.y + player.h;

    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(1 / Math.sqrt(player.squash), player.squash);

    // Subtle ground shadow
    if (player.grounded) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated legs
    const swing = player.grounded && Math.abs(player.vx) > 20 ? Math.sin(player.animPhase) * 7 : 0;
    ctx.strokeStyle = "#b7c7d8";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5, -14);
    ctx.lineTo(-5 + swing, -2);
    ctx.moveTo(5, -14);
    ctx.lineTo(5 - swing, -2);
    ctx.stroke();

    // Torso
    ctx.fillStyle = "#263445";
    ctx.strokeStyle = strobeTimer > 0 ? "#38e8ff" : "#f0a830";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -34, 28, 22, 6);
    ctx.fill();
    ctx.stroke();

    // Chest core glow
    ctx.beginPath();
    ctx.arc(0, -23, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = strobeTimer > 0 ? "#38e8ff" : "#ffd066";
    ctx.fill();

    // Head
    ctx.fillStyle = "#d9e4f0";
    ctx.beginPath();
    ctx.roundRect(-12, -48, 24, 16, 7);
    ctx.fill();

    // Glowing visor
    ctx.fillStyle = "#38e8ff";
    const visorX = player.facing > 0 ? -1 : -10;
    ctx.beginPath();
    ctx.roundRect(visorX, -43, 11, 5, 2.5);
    ctx.fill();

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawParticles() {
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const ft of floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = "bold 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawStrobeOverlay() {
    if (strobeWave) {
      ctx.save();
      ctx.strokeStyle = `rgba(183, 251, 255, ${strobeWave.alpha})`;
      ctx.lineWidth = 6 * strobeWave.alpha + 2;
      ctx.beginPath();
      ctx.arc(strobeWave.x, strobeWave.y, strobeWave.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (strobeTimer > 0) {
      // Rhythmic stroboscopic vignette lines
      const pulse = 0.06 + Math.sin(elapsed * 28) * 0.04;
      ctx.fillStyle = `rgba(56, 232, 255, ${pulse})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (strobeFlash > 0) {
      ctx.fillStyle = `rgba(215, 252, 255, ${strobeFlash * 0.58})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (damageFlash > 0) {
      ctx.fillStyle = `rgba(255, 65, 80, ${damageFlash * 0.36})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function render() {
    drawBackground();
    for (const b of belts) drawBelt(b);
    drawBoardingGaps();
    for (const p of platforms) drawPlatform(p);
    drawOrbs();
    drawObstacles();
    drawHazards();
    drawPlayer();
    drawParticles();
    drawStrobeOverlay();
  }

  // Main animation loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Initialize title scene
  initHazards();
  resetScarf();
  for (let i = 0; i < 4; i++) spawnOrb(i % 2 === 0);
  updateHUD();
  requestAnimationFrame(loop);
})();
