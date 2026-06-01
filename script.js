(function () {
  const MONTH_JUNE = 5; // 0-based

  function isPreviewMode() {
    try {
      if (new URLSearchParams(window.location.search).get("preview") === "1") return true;
    } catch (e) {}
    return /(^|\/)preview\.html$/i.test(window.location.pathname || "");
  }

  function isBirthdayToday() {
    if (isPreviewMode()) return true;
    const d = new Date();
    return d.getMonth() === MONTH_JUNE && d.getDate() === 10;
  }

  if (isPreviewMode()) {
    var t = document.title;
    if (t.indexOf("Превью") === -1) document.title = "Превью — " + t;
  }

  function nextJune10() {
    const now = new Date();
    let y = now.getFullYear();
    let target = new Date(y, MONTH_JUNE, 10, 0, 0, 0, 0);
    if (now >= target) {
      y += 1;
      target = new Date(y, MONTH_JUNE, 10, 0, 0, 0, 0);
    }
    return target;
  }

  const elCd = document.getElementById("screen-countdown");
  const elBd = document.getElementById("screen-birthday");
  const lockOverlay = document.getElementById("lock-overlay");
  const birthdayInner = document.getElementById("birthday-inner");

  function tickCountdown() {
    const target = nextJune10();
    const now = Date.now();
    let diff = Math.max(0, target - now);
    const s = Math.floor(diff / 1000) % 60;
    const m = Math.floor(diff / 60000) % 60;
    const h = Math.floor(diff / 3600000) % 24;
    const days = Math.floor(diff / 86400000);
    document.getElementById("cd-days").textContent = String(days);
    document.getElementById("cd-hours").textContent = String(h).padStart(2, "0");
    document.getElementById("cd-mins").textContent = String(m).padStart(2, "0");
    document.getElementById("cd-secs").textContent = String(s).padStart(2, "0");
  }

  if (isBirthdayToday()) {
    elBd.classList.add("active");
    lockOverlay.classList.remove("hidden");
  } else {
    elCd.classList.add("active");
    tickCountdown();
    setInterval(tickCountdown, 1000);
    lockOverlay.classList.add("hidden");
    lockOverlay.setAttribute("aria-hidden", "true");
  }

  /* Sparkles + dust */
  const sparkLayer = document.getElementById("sparkle-layer");
  for (let i = 0; i < 28; i++) {
    const sp = document.createElement("div");
    sp.className = "spark";
    sp.style.left = Math.random() * 100 + "%";
    sp.style.top = Math.random() * 100 + "%";
    sp.style.animationDelay = Math.random() * 4 + "s";
    sparkLayer.appendChild(sp);
  }
  for (let i = 0; i < 14; i++) {
    const d = document.createElement("div");
    d.className = "dust";
    d.style.left = Math.random() * 100 + "%";
    d.style.animationDelay = Math.random() * 18 + "s";
    d.style.animationDuration = 14 + Math.random() * 12 + "s";
    sparkLayer.appendChild(d);
  }

  /* Photo: show img if src set */
  const heroPhoto = document.getElementById("hero-photo");
  function syncPhoto() {
    const src = (heroPhoto.getAttribute("src") || "").trim();
    heroPhoto.hidden = !src;
  }
  heroPhoto.addEventListener("load", syncPhoto);
  heroPhoto.addEventListener("error", function () {
    heroPhoto.hidden = true;
  });
  syncPhoto();

  /* Swipe unlock */
  const track = document.getElementById("swipe-track");
  const knob = document.getElementById("swipe-knob");
  const fill = document.getElementById("swipe-fill");
  const swipeLabel = document.getElementById("swipe-label");
  let dragging = false;
  let startX = 0;
  let startLeft = 0;
  const padding = 4;

  function maxKnobLeft() {
    return track.clientWidth - knob.clientWidth - padding * 2;
  }

  function setKnobLeft(px) {
    const max = maxKnobLeft();
    const x = Math.max(padding, Math.min(max, px));
    knob.style.left = x + "px";
    const p = max <= 0 ? 0 : ((x - padding) / max) * 100;
    fill.style.width = p + "%";
    knob.setAttribute("aria-valuenow", Math.round(p));
    swipeLabel.style.opacity = String(1 - p / 120);
  }

  function unlock() {
    lockOverlay.classList.add("hidden");
    lockOverlay.setAttribute("aria-hidden", "true");
    birthdayInner.classList.add("revealed");
    startConfetti();
    startChatSequence();
    // Auto-play music when birthday screen opens
    setTimeout(function() {
      audio.play().then(function () {
        setPlayingUI(true);
        playerTrackTitle.classList.remove("is-error");
      }).catch(function () {
        playerTrackTitle.textContent = "Не удалось включить — положи music.mp3 рядом с сайтом";
        playerTrackTitle.classList.add("is-error");
        setPlayingUI(false);
      });
    }, 1000);
  }

  let unlocked = false;
  function tryUnlock() {
    if (unlocked || !isBirthdayToday()) return;
    const max = maxKnobLeft();
    const x = parseFloat(knob.style.left) || padding;
    if (max > 0 && x >= max - 6) {
      unlocked = true;
      setKnobLeft(max + padding);
      fill.style.width = "100%";
      setTimeout(unlock, 180);
    }
  }

  function onPointerDown(e) {
    if (!isBirthdayToday() || unlocked) return;
    dragging = true;
    startX = e.clientX;
    startLeft = parseFloat(knob.style.left) || padding;
    knob.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!dragging || unlocked) return;
    const dx = e.clientX - startX;
    setKnobLeft(startLeft + dx);
  }

  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    try {
      knob.releasePointerCapture(e.pointerId);
    } catch (_) {}
    const max = maxKnobLeft();
    const x = parseFloat(knob.style.left) || padding;
    if (!unlocked && x < max - 6) {
      knob.style.transition = "left 0.35s cubic-bezier(0.22, 1, 0.36, 1)";
      fill.style.transition = "width 0.35s cubic-bezier(0.22, 1, 0.36, 1)";
      setKnobLeft(padding);
      setTimeout(function () {
        knob.style.transition = "";
        fill.style.transition = "";
      }, 400);
    } else {
      tryUnlock();
    }
  }

  if (isBirthdayToday()) {
    setKnobLeft(padding);
    knob.addEventListener("pointerdown", onPointerDown);
    knob.addEventListener("pointermove", onPointerMove);
    knob.addEventListener("pointerup", onPointerUp);
    knob.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("resize", function () {
      if (!unlocked) setKnobLeft(padding);
    });
  }

  /* Touch hearts */
  document.body.addEventListener(
    "pointerdown",
    function (e) {
      if (e.target.closest("#swipe-knob") || e.target.closest(".glass-player")) return;
      const h = document.createElement("span");
      h.className = "heart-float";
      h.textContent = "💖";
      h.style.left = e.clientX + "px";
      h.style.top = e.clientY + "px";
      document.body.appendChild(h);
      setTimeout(function () {
        h.remove();
      }, 1200);
    },
    { passive: true }
  );

  /* Glass music player */
  const audio = document.getElementById("bg-audio");
  const glassPlayer = document.getElementById("glass-player");
  const playerPlay = document.getElementById("player-play");
  const playerBar = document.getElementById("player-bar");
  const playerBarFill = document.getElementById("player-bar-fill");
  const playerTimeCurr = document.getElementById("player-time-curr");
  const playerTimeDur = document.getElementById("player-time-dur");
  const playerTrackTitle = document.getElementById("player-track-title");
  const defaultTitle = (glassPlayer && glassPlayer.getAttribute("data-track-title")) || "";

  // Set initial volume to 20%
  audio.volume = 0.2;


  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  function updateProgressUI() {
    const d = audio.duration;
    const t = audio.currentTime;
    const pct = isFinite(d) && d > 0 ? (t / d) * 100 : 0;
    playerBarFill.style.width = pct + "%";
    playerTimeCurr.textContent = formatTime(t);
    playerTimeDur.textContent = isFinite(d) ? formatTime(d) : "—:—";
    var aria = Math.round(pct);
    playerBar.setAttribute("aria-valuenow", String(aria));
  }

  function setPlayingUI(playing) {
    glassPlayer.classList.toggle("is-playing", playing);
    playerPlay.setAttribute("aria-pressed", playing ? "true" : "false");
    playerPlay.setAttribute("aria-label", playing ? "Пауза" : "Воспроизвести");
  }

  playerPlay.addEventListener("click", function () {
    if (audio.paused) {
      audio.play().then(function () {
        setPlayingUI(true);
        playerTrackTitle.classList.remove("is-error");
      }).catch(function () {
        playerTrackTitle.textContent = "Не удалось включить — положи music.mp3 рядом с сайтом";
        playerTrackTitle.classList.add("is-error");
        setPlayingUI(false);
      });
    } else {
      audio.pause();
      setPlayingUI(false);
    }
  });

  audio.addEventListener("timeupdate", updateProgressUI);
  audio.addEventListener("loadedmetadata", function () {
    playerTrackTitle.textContent = defaultTitle;
    playerTrackTitle.classList.remove("is-error");
    updateProgressUI();
  });
  audio.addEventListener("ended", function () {
    if (!audio.loop) {
      setPlayingUI(false);
      updateProgressUI();
    }
  });
  audio.addEventListener("pause", function () {
    setPlayingUI(false);
  });
  audio.addEventListener("play", function () {
    setPlayingUI(true);
  });

  function seekFromClientX(clientX) {
    const rect = playerBar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    if (isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = ratio * audio.duration;
      updateProgressUI();
    }
  }

  let barDrag = false;
  playerBar.addEventListener("pointerdown", function (e) {
    barDrag = true;
    playerBar.classList.add("is-dragging");
    playerBar.setPointerCapture(e.pointerId);
    seekFromClientX(e.clientX);
  });
  playerBar.addEventListener("pointermove", function (e) {
    if (!barDrag) return;
    seekFromClientX(e.clientX);
  });
  function endBarDrag(e) {
    if (!barDrag) return;
    barDrag = false;
    playerBar.classList.remove("is-dragging");
    try {
      playerBar.releasePointerCapture(e.pointerId);
    } catch (err) {}
  }
  playerBar.addEventListener("pointerup", endBarDrag);
  playerBar.addEventListener("pointercancel", endBarDrag);

  playerBar.addEventListener("keydown", function (e) {
    if (!isFinite(audio.duration) || audio.duration <= 0) return;
    var step = 5;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      audio.currentTime = Math.min(audio.duration, audio.currentTime + step);
      e.preventDefault();
      updateProgressUI();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      audio.currentTime = Math.max(0, audio.currentTime - step);
      e.preventDefault();
      updateProgressUI();
    }
  });

  playerTrackTitle.textContent = defaultTitle;
  updateProgressUI();

  /* Chat message */
  const fullMessage =
    "С днем рождения,епт!Пусть глаза всегда улыбаются, пусть сердце всегда поет, пусть на душе будет тепло и спокойно.Смирись уже что я лучший!):"

  const typingRow = document.getElementById("typing-row");
  const msgBubble = document.getElementById("msg-bubble");
  const typedText = document.getElementById("typed-text");
  let chatStarted = false;

  function startChatSequence() {
    if (chatStarted || !isBirthdayToday()) return;
    chatStarted = true;
    typingRow.classList.add("visible");
    setTimeout(function () {
      typingRow.classList.remove("visible");
      msgBubble.classList.add("visible");
      let i = 0;
      function typeChar() {
        if (i <= fullMessage.length) {
          typedText.textContent = fullMessage.slice(0, i);
          i += 1;
          const delay = fullMessage[i - 1] === "\n" ? 280 : 18 + Math.random() * 22;
          setTimeout(typeChar, delay);
        }
      }
      typeChar();
    }, 2200);
  }

  /* Soft confetti */
  const canvas = document.getElementById("confetti-canvas");
  const ctx = canvas.getContext("2d");
  let confettiPieces = [];
  let confettiActive = false;
  let rafId = 0;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function startConfetti() {
    if (confettiActive || !isBirthdayToday()) return;
    confettiActive = true;
    const colors = ["#c9a0b4", "#b888a0", "#dcc6d2", "#f5eef2", "#9d6a82", "#d4c0cc"];
    for (let i = 0; i < 55; i++) {
      confettiPieces.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.5,
        w: 5 + Math.random() * 5,
        h: 7 + Math.random() * 8,
        vy: 0.6 + Math.random() * 1.2,
        vx: -0.6 + Math.random() * 1.2,
        rot: Math.random() * Math.PI,
        vr: -0.03 + Math.random() * 0.06,
        c: colors[Math.floor(Math.random() * colors.length)],
        a: 0.35 + Math.random() * 0.45,
      });
    }
    let frames = 0;
    function loop() {
      frames++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confettiPieces.forEach(function (p) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.y * 0.02) * 0.15;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      confettiPieces = confettiPieces.filter(function (p) {
        return p.y < canvas.height + 40;
      });
      if (confettiPieces.length && frames < 480) {
        rafId = requestAnimationFrame(loop);
      } else {
        confettiActive = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    rafId = requestAnimationFrame(loop);
  }

  if (!isBirthdayToday()) {
    canvas.style.display = "none";
  }
})();
