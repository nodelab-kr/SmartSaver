(function () {
  const DEFAULT_CONFIG = {
    workStart: "09:00",
    workEnd: "18:00",
    lunchStart: "12:00",
    lunchEnd: "13:00",
    payday: 31,
    character: "pikachu",
    characterMode: "fixed",
    pokemonId: 25,
    spriteStyle: "pixel",
    theme: "auto",
    nickname: "직장인",
    customMessage: "",
    secondaryMode: "mini",
    showSeconds: true,
    showConfetti: true,
    checkHolidays: true,
    adjustPaydayToBizDay: true,
    workDays: [1, 2, 3, 4, 5]
  };

  const config = Object.assign({}, DEFAULT_CONFIG, window.__SMARTSAVER_CONFIG__ || {});
  const params = new URLSearchParams(window.location.search);
  const role = params.get("role") || "primary";
  const forcedMood = params.get("mood") || "";
  const lockMode = params.get("lock") === "1";
  const holidayLib = window.SmartSaverHolidays || null;
  const pokedex = window.SmartSaverPokedex || null;

  if (role === "mini") {
    document.body.classList.add("role-mini");
  }

  const WEEKDAYS_KO = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
  const MOOD_TITLES = {
    before_work: "출근 준비 중",
    morning: "오전 근무 중",
    pre_lunch: "점심 임박",
    lunch: "점심시간",
    afternoon: "오후 근무 중",
    almost_done: "퇴근 임박",
    after_work: "퇴근 완료",
    weekend: "휴일"
  };

  // DOM refs
  const elDate = document.getElementById("dateText");
  const elStatusTitle = document.getElementById("statusTitle");
  const elClockHM = document.getElementById("clockHM");
  const elClockSec = document.getElementById("clockSec");
  const elSpeech = document.getElementById("speechBubble");
  const elCharWrap = document.getElementById("characterWrap");
  const elCharCaption = document.getElementById("characterCaption");
  const elCountdownTitle = document.getElementById("countdownTitle");
  const elCountdownVal = document.getElementById("countdownValue");
  const elProgressSection = document.getElementById("progressSection");
  const elProgressPct = document.getElementById("progressPercent");
  const elProgressFill = document.getElementById("progressFill");
  const elTickStart = document.getElementById("tickStart");
  const elTickEnd = document.getElementById("tickEnd");
  const elSummaryBar = document.getElementById("summaryBar");
  const elCustomBanner = document.getElementById("customBanner");
  const elMiniSecLabel = document.getElementById("miniSecondaryLabel");
  const elMiniSecCountdown = document.getElementById("miniSecondaryCountdown");
  const elFooterHint = document.getElementById("footerHint");
  const elConfetti = document.getElementById("confettiLayer");
  const elStage = document.getElementById("stage");

  // Setup static UI elements from config
  elTickStart.textContent = config.workStart;
  elTickEnd.textContent = config.workEnd;

  if (lockMode && elFooterHint) {
    elFooterHint.textContent = "마우스를 움직이거나 아무 키나 누르면 Windows 잠금 화면으로 전환됩니다";
  }


  if (config.customMessage && config.customMessage.trim()) {
    elCustomBanner.textContent = config.customMessage.trim();
    elCustomBanner.classList.add("visible");
  }

  // Build celebratory confetti pieces (only shown on after_work / weekend)
  const confettiColors = ["#f43f5e", "#fbbf24", "#38bdf8", "#4ade80", "#c084fc", "#fb923c"];
  for (let i = 0; i < 24; i++) {
    const c = document.createElement("div");
    c.className = "confetti-piece";
    c.style.left = (Math.random() * 100).toFixed(2) + "%";
    c.style.backgroundColor = confettiColors[i % confettiColors.length];
    c.style.setProperty("--fall-dur", (3.8 + Math.random() * 3.8).toFixed(2) + "s");
    c.style.animationDelay = (-Math.random() * 5).toFixed(2) + "s";
    elConfetti.appendChild(c);
  }

  function pad2(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  function parseHM(hm, baseDate) {
    const parts = (hm || "09:00").split(":");
    const h = parseInt(parts[0], 10) || 0;
    const m = parseInt(parts[1], 10) || 0;
    const d = new Date(baseDate.getTime());
    d.setHours(h, m, 0, 0);
    return d;
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return h + "시간 " + m + "분 " + s + "초";
    if (m > 0) return m + "분 " + s + "초";
    return s + "초";
  }

  function formatShortHM(ms) {
    const totalMin = Math.max(0, Math.ceil(ms / 60000));
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (h > 0 && m > 0) return h + "시간 " + m + "분";
    if (h > 0) return h + "시간";
    return m + "분";
  }

  function getHolidayName(date) {
    if (!config.checkHolidays || !holidayLib) return null;
    return holidayLib.getHolidayName(date);
  }

  function isBankNonWorkday(date) {
    if (holidayLib) {
      return holidayLib.isBankHoliday(date, !!config.checkHolidays);
    }
    const dow = date.getDay();
    return dow === 0 || dow === 6;
  }

  function getPaydayForMonth(year, month, payday, adjustToBizDay) {
    const lastDay = new Date(year, month + 1, 0).getDate();
    const target = new Date(year, month, Math.min(payday, lastDay));
    if (adjustToBizDay) {
      let guard = 0;
      while (isBankNonWorkday(target) && guard < 15) {
        target.setDate(target.getDate() - 1);
        guard++;
      }
    }
    return target;
  }

  function computePaydayInfo(now, payday, adjustToBizDay) {
    if (!payday || payday <= 0) return { text: "", isToday: false };
    const y = now.getFullYear();
    const m = now.getMonth();
    const todayStart = new Date(y, m, now.getDate());
    let target = getPaydayForMonth(y, m, payday, adjustToBizDay);

    if (target.getTime() < todayStart.getTime()) {
      target = getPaydayForMonth(y, m + 1, payday, adjustToBizDay);
    }

    const diffDays = Math.round((target.getTime() - todayStart.getTime()) / 86400000);
    if (diffDays === 0) return { text: "D-DAY", isToday: true };
    return { text: "D-" + diffDays, isToday: false };
  }

  function computeNextHolidayInfo(now, workDays) {
    const todayHoliday = getHolidayName(now);
    if (todayHoliday) return "";
    if (!workDays.includes(now.getDay())) return "";

    const y = now.getFullYear();
    const m = now.getMonth();
    const dayOfMonth = now.getDate();

    for (let i = 1; i <= 60; i++) {
      const candidate = new Date(y, m, dayOfMonth + i);
      const hName = getHolidayName(candidate);
      const isOff = !workDays.includes(candidate.getDay()) || !!hName;
      if (isOff) {
        if (i === 1) {
          return hName ? ("내일 " + hName) : "내일";
        }
        return hName ? ("D-" + i + " " + hName) : ("D-" + i);
      }
    }
    return "";
  }

  // Procedural subtle background color generator (continuous 0-360° hue, no preset palettes)
  function createSeededRng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function wrapHue(h) {
    return ((h % 360) + 360) % 360;
  }

  function hsl(h, s, l) {
    return "hsl(" + h.toFixed(1) + ", " + s.toFixed(1) + "%, " + l.toFixed(1) + "%)";
  }

  function hsla(h, s, l, a) {
    return "hsla(" + h.toFixed(1) + ", " + s.toFixed(1) + "%, " + l.toFixed(1) + "%, " + a + ")";
  }

  function generateSubtleRandomVars(seed) {
    const rng = createSeededRng(seed);
    const h = rng() * 360;

    // Dampen yellow-olive saturation/lightness gently so every hue stays refined and cozy
    const dWarm = Math.min(Math.abs(h - 68), 360 - Math.abs(h - 68));
    const satDamp = 1 - 0.36 * Math.exp(-(dWarm * dWarm) / (46 * 46));
    const lumDamp = 1 - 0.16 * Math.exp(-(dWarm * dWarm) / (55 * 55));

    const baseSat = (22 + rng() * 14) * satDamp;
    const drift = (rng() < 0.5 ? -1 : 1) * (12 + rng() * 18);

    const l1 = (6.8 + rng() * 2.4) * lumDamp;
    const l2 = l1 + (5.2 + rng() * 2.0) * lumDamp;
    const l3 = l2 + (5.8 + rng() * 2.4) * lumDamp;

    const h1 = wrapHue(h - drift * 0.45);
    const h2 = wrapHue(h);
    const h3 = wrapHue(h + drift);

    const s1 = Math.max(12, baseSat * 0.88);
    const s2 = baseSat;
    const s3 = Math.min(38, baseSat * 1.12);

    const accentHue = wrapHue(h + 155 + rng() * 55);
    const dBlue = Math.min(Math.abs(accentHue - 245), 360 - Math.abs(accentHue - 245));
    const accentBlueBoost = 6 * Math.exp(-(dBlue * dBlue) / (48 * 48));
    const accentSat = 66 + rng() * 14;
    const accentLight = Math.min(87, 78 + rng() * 4 + accentBlueBoost);

    const accent2Hue = wrapHue(h + (drift > 0 ? 1 : -1) * (28 + rng() * 36));
    const accent2Sat = 54 + rng() * 14;
    const accent2Light = 70 + rng() * 6;

    const accentColor = hsl(accentHue, accentSat, accentLight);
    const accent2Color = hsl(accent2Hue, accent2Sat, accent2Light);

    return {
      "--bg-1": hsl(h1, s1, l1),
      "--bg-2": hsl(h2, s2, l2),
      "--bg-3": hsl(h3, s3, l3),
      "--text-main": hsl(h2, 22, 96),
      "--text-sub": hsl(h2, 20, 84),
      "--text-muted": hsl(h2, 16, 70),
      "--accent": accentColor,
      "--accent-2": accent2Color,
      "--accent-glow": hsla(accentHue, accentSat, accentLight, 0.22),
      "--progress-track": "rgba(255, 255, 255, 0.10)",
      "--progress-fill-1": accent2Color,
      "--progress-fill-2": accentColor,
      "--divider": "rgba(255, 255, 255, 0.14)"
    };
  }

  const rawBgSeed = parseInt(window.__SMARTSAVER_SESSION_BG_SEED__, 10);
  const sessionBgSeed = (!isNaN(rawBgSeed) && rawBgSeed > 0)
    ? rawBgSeed
    : (Math.floor(Math.random() * 1000000) + 1);
  const sessionSubtleVars = (config.theme === "auto") ? generateSubtleRandomVars(sessionBgSeed) : null;
  let themeApplied = false;

  function applyTheme() {
    if (themeApplied) return;
    themeApplied = true;

    document.body.classList.remove("theme-dark", "theme-cream", "theme-sunset", "theme-neon");

    if (sessionSubtleVars) {
      Object.keys(sessionSubtleVars).forEach(function (k) {
        document.body.style.setProperty(k, sessionSubtleVars[k]);
      });
      return;
    }

    if (config.theme && config.theme !== "dark") {
      document.body.classList.add("theme-" + config.theme);
    }
  }

  function formatCountdownHeading(baseLabel) {
    const nick = (config.nickname || "").trim();
    if (nick && nick !== "직장인") {
      return nick + "님 · " + baseLabel;
    }
    return baseLabel;
  }

  let currentMood = "";
  let currentPokemonId = 0;
  let lastQuoteTime = 0;
  let lastSummaryKey = "";

  function updateCharacterCaption(pokemonId) {
    if (!elCharCaption || !pokedex) return;
    const p = pokedex.getById(pokemonId);
    const numStr = "#" + pokedex.pad3(p.id);
    elCharCaption.innerHTML =
      '<span class="cap-num">' + numStr + '</span>' +
      '<span>' + p.name + '</span>';
  }

  function setMoodVisuals(mood, pokemonId, dayOfWeek, isPayday) {
    const moodChanged = currentMood !== mood;
    const pokeChanged = currentPokemonId !== pokemonId;
    if (moodChanged || pokeChanged) {
      const wasLoaded = currentPokemonId !== 0;
      currentMood = mood;
      currentPokemonId = pokemonId;

      elCharWrap.innerHTML = window.SmartSaverCharacters.render(pokemonId, mood);
      elCharWrap.className = "character-wrap mood-" + mood;
      updateCharacterCaption(pokemonId);

      if (wasLoaded && pokeChanged) {
        elCharWrap.classList.add("swapping");
        setTimeout(function () {
          elCharWrap.classList.remove("swapping");
        }, 520);
      }

      const showParty = config.showConfetti && (mood === "after_work" || mood === "weekend");
      elConfetti.classList.toggle("active", showParty);
      updateQuote(mood, dayOfWeek, isPayday, true);
    }
  }

  function updateQuote(mood, dayOfWeek, isPayday, immediate) {
    lastQuoteTime = Date.now();
    const quote = window.SmartSaverCharacters.getRandomQuote(mood, dayOfWeek, isPayday, currentPokemonId || config.pokemonId);
    if (immediate) {
      elSpeech.textContent = quote;
      return;
    }
    elSpeech.classList.add("fading");
    setTimeout(function () {
      elSpeech.textContent = quote;
      elSpeech.classList.remove("fading");
    }, 320);
  }

  function renderSummary(items) {
    const key = items.map(function (it) { return it.label + ":" + it.value; }).join("|");
    if (key === lastSummaryKey) return;
    lastSummaryKey = key;

    elSummaryBar.innerHTML = "";
    items.forEach(function (it) {
      const span = document.createElement("span");
      span.className = "summary-item";

      const lbl = document.createTextNode(it.label + " ");
      const val = document.createElement("span");
      val.className = "summary-val";
      val.textContent = it.value;

      span.appendChild(lbl);
      span.appendChild(val);
      elSummaryBar.appendChild(span);
    });
  }

  function getSimulatedNow(realNow) {
    if (!forcedMood) return realNow;
    const sim = new Date(realNow.getTime());
    const ws = parseHM(config.workStart, sim);
    const we = parseHM(config.workEnd, sim);
    const ls = parseHM(config.lunchStart, sim);

    if (forcedMood === "before_work") sim.setTime(ws.getTime() - 45 * 60000);
    else if (forcedMood === "morning") sim.setTime(ws.getTime() + 75 * 60000);
    else if (forcedMood === "pre_lunch") sim.setTime(ls.getTime() - 18 * 60000);
    else if (forcedMood === "lunch") sim.setTime(ls.getTime() + 20 * 60000);
    else if (forcedMood === "afternoon") sim.setTime(ls.getTime() + 150 * 60000);
    else if (forcedMood === "almost_done") sim.setTime(we.getTime() - 14 * 60000);
    else if (forcedMood === "after_work") sim.setTime(we.getTime() + 12 * 60000);
    return sim;
  }

  function tick() {
    const realNow = new Date();
    const now = getSimulatedNow(realNow);

    elDate.textContent =
      realNow.getFullYear() + "년 " +
      (realNow.getMonth() + 1) + "월 " +
      realNow.getDate() + "일 " +
      WEEKDAYS_KO[realNow.getDay()];

    elClockHM.textContent = pad2(realNow.getHours()) + " : " + pad2(realNow.getMinutes());
    elClockSec.textContent = " : " + pad2(realNow.getSeconds());

    const dayOfWeek = realNow.getDay();
    const workDays = Array.isArray(config.workDays) ? config.workDays : [1, 2, 3, 4, 5];
    const holidayName = forcedMood ? null : getHolidayName(realNow);
    const isWorkDay = forcedMood === "weekend"
      ? false
      : (forcedMood ? true : (workDays.includes(dayOfWeek) && !holidayName));

    const workStart = parseHM(config.workStart, now);
    const workEnd = parseHM(config.workEnd, now);
    const lunchStart = parseHM(config.lunchStart, now);
    const lunchEnd = parseHM(config.lunchEnd, now);
    if (lunchStart >= lunchEnd && lunchStart.getHours() >= 12) {
      const amCandidate = new Date(lunchStart.getTime());
      amCandidate.setHours(lunchStart.getHours() - 12);
      if (amCandidate < lunchEnd) {
        lunchStart.setTime(amCandidate.getTime());
      }
    }
    const hasValidLunch = lunchStart < lunchEnd;
    if (workEnd <= workStart) {
      workEnd.setDate(workEnd.getDate() + 1);
    }

    const totalWorkMs = Math.max(1, workEnd.getTime() - workStart.getTime());
    const elapsedMs = now.getTime() - workStart.getTime();
    const remainMs = workEnd.getTime() - now.getTime();

    let mood = "morning";
    let pct = 0;

    if (!isWorkDay) {
      mood = "weekend";
      pct = 100;
      if (holidayName) {
        elCountdownTitle.textContent = "오늘의 공휴일";
        elCountdownVal.textContent = holidayName;
        elMiniSecLabel.textContent = holidayName;
        elMiniSecCountdown.textContent = "푹 쉬세요";
      } else {
        elCountdownTitle.textContent = "오늘은 휴일";
        elCountdownVal.textContent = "푹 쉬세요";
        elMiniSecLabel.textContent = "오늘은 휴일";
        elMiniSecCountdown.textContent = "푹 쉬세요";
      }
    } else if (now < workStart) {
      mood = "before_work";
      pct = 0;
      const untilStart = workStart.getTime() - now.getTime();
      elCountdownTitle.textContent = formatCountdownHeading("출근까지");
      elCountdownVal.textContent = formatDuration(untilStart);
      elMiniSecLabel.textContent = "출근까지";
      elMiniSecCountdown.textContent = formatDuration(untilStart);
    } else if (now >= workEnd) {
      mood = "after_work";
      pct = 100;
      const overtimeMs = now.getTime() - workEnd.getTime();
      elCountdownTitle.textContent = formatCountdownHeading("퇴근 시간 돌파");
      elCountdownVal.textContent = "퇴근 완료!";
      elMiniSecLabel.textContent = "퇴근 완료";
      elMiniSecCountdown.textContent = "+" + formatDuration(overtimeMs);
    } else {
      pct = Math.max(0, Math.min(100, (elapsedMs / totalWorkMs) * 100));
      elCountdownTitle.textContent = formatCountdownHeading("퇴근까지");
      elCountdownVal.textContent = formatDuration(remainMs);
      elMiniSecLabel.textContent = "퇴근까지";
      elMiniSecCountdown.textContent = formatDuration(remainMs);

      if (remainMs <= 60 * 60000) {
        mood = "almost_done";
      } else if (hasValidLunch && now >= lunchStart && now < lunchEnd) {
        mood = "lunch";
      } else if (hasValidLunch && now >= new Date(lunchStart.getTime() - 40 * 60000) && now < lunchStart) {
        mood = "pre_lunch";
      } else if (hasValidLunch ? (now < lunchStart) : (elapsedMs < totalWorkMs * 0.45)) {
        mood = "morning";
      } else {
        mood = "afternoon";
      }
    }

    if (forcedMood) {
      mood = forcedMood;
    }

    // Status text next to date
    const statusLabel = holidayName || MOOD_TITLES[mood] || "근무 중";
    elStatusTitle.textContent = forcedMood ? (statusLabel + " · 미리보기") : statusLabel;

    // Progress bar (hidden on non-workdays)
    elProgressSection.classList.toggle("hidden", !isWorkDay);
    elProgressPct.textContent = pct.toFixed(1) + "%";
    elProgressFill.style.width = pct.toFixed(2) + "%";

    // One-line summary items
    const summaryItems = [];
    if (isWorkDay && hasValidLunch) {
      if (now < lunchStart) {
        summaryItems.push({ label: "점심까지", value: formatShortHM(lunchStart.getTime() - now.getTime()) });
      } else if (now < lunchEnd) {
        summaryItems.push({ label: "점심시간", value: "진행 중" });
      } else {
        summaryItems.push({ label: "점심", value: "완료" });
      }
    }

    const nextHoliday = computeNextHolidayInfo(realNow, workDays);
    if (nextHoliday) {
      summaryItems.push({
        label: config.checkHolidays ? "다음 휴일" : "주말까지",
        value: nextHoliday
      });
    }

    const paydayInfo = computePaydayInfo(realNow, config.payday, !!config.adjustPaydayToBizDay);
    if (paydayInfo.text) {
      summaryItems.push({ label: "월급날", value: paydayInfo.text });
    }

    renderSummary(summaryItems);

    const activePokemonId = window.SmartSaverCharacters.resolvePokemonId(config);
    applyTheme();
    setMoodVisuals(mood, activePokemonId, dayOfWeek, paydayInfo.isToday);

    // Rotate quote every 15 seconds
    if (Date.now() - lastQuoteTime >= 15000) {
      updateQuote(mood, dayOfWeek, paydayInfo.isToday, false);
    }
  }

  // Subtle OLED burn-in prevention shift every 60s
  function applyBurnInShift() {
    const dx = Math.round((Math.random() - 0.5) * 28);
    const dy = Math.round((Math.random() - 0.5) * 22);
    elStage.style.transform = "translate(" + dx + "px, " + dy + "px)";
  }
  setInterval(applyBurnInShift, 60000);

  // Secondary JS exit signal to WebView2 host (after grace period)
  const bootAt = Date.now();
  const exitGraceMs = lockMode ? 1000 : 700;
  let startMouse = null;

  function requestExit() {
    if (Date.now() - bootAt < exitGraceMs) return;
    if (window.chrome && window.chrome.webview) {
      window.chrome.webview.postMessage("exit");
    }
  }

  window.addEventListener("keydown", requestExit);
  window.addEventListener("mousedown", requestExit);
  window.addEventListener("wheel", requestExit);
  window.addEventListener("mousemove", function (e) {
    if (Date.now() - bootAt < exitGraceMs) return;
    if (!startMouse) {
      startMouse = { x: e.clientX, y: e.clientY };
      return;
    }
    const dist = Math.hypot(e.clientX - startMouse.x, e.clientY - startMouse.y);
    if (dist >= 18) {
      requestExit();
    }
  });

  tick();
  setInterval(tick, 250);
})();
