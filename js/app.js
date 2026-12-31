/* =========================================================
   PREFERÊNCIAS GLOBAIS (TEMA, FONTE, ANIMAÇÕES)
========================================================= */
const PREFS_KEY = "cc_rpg_prefs";

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw
      ? JSON.parse(raw)
      : { theme: "light", font: "md", reducedMotion: false };
  } catch {
    return { theme: "light", font: "md", reducedMotion: false };
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {}
}

function applyPrefs(prefs) {
  document.documentElement.setAttribute("data-theme", prefs.theme || "light");
  document.documentElement.setAttribute("data-font", prefs.font || "md");
  document.documentElement.setAttribute(
    "data-motion",
    prefs.reducedMotion ? "reduced" : "normal",
  );

  document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
    btn.classList.toggle(
      "active",
      btn.dataset.themeChoice === (prefs.theme || "light"),
    );
  });
  document.querySelectorAll("[data-font-choice]").forEach((btn) => {
    btn.classList.toggle(
      "active",
      btn.dataset.fontChoice === (prefs.font || "md"),
    );
  });
  const toggle = document.getElementById("toggleReducedMotion");
  if (toggle) toggle.checked = Boolean(prefs.reducedMotion);
}

/* =========================================================
   ESTADO, PERSISTÊNCIA POR ID ÚNICO E MÉTRICAS
========================================================= */
let currentUserId = localStorage.getItem("cc_rpg_active_id") || null;
let pendingGeneratedId = null;

// >>> ALTERAÇÃO: Controle de visualização (trail = RPG | free = SaaS) <<<
let appMode = localStorage.getItem("cc_rpg_mode") || "trail";

// >>> ALTERAÇÃO: Critério mínimo de 60% de acerto para avançar na trilha <<<
const MIN_PASS_PCT = 60;

function setAppMode(mode) {
  appMode = mode === "free" ? "free" : "trail";
  localStorage.setItem("cc_rpg_mode", appMode);

  const btnTrail = document.getElementById("btnModeTrail");
  const btnFree = document.getElementById("btnModeFree");
  const trailView = document.getElementById("worldTrailView");
  const freeSection = document.getElementById("freeSaasSection");
  const hint = document.getElementById("modeHintText");

  if (btnTrail) btnTrail.classList.toggle("active", appMode === "trail");
  if (btnFree) btnFree.classList.toggle("active", appMode === "free");

  if (trailView) {
    trailView.classList.toggle("hidden", appMode === "free");
  }
  if (freeSection) {
    freeSection.classList.remove("hidden");
  }

  if (hint) {
    hint.textContent =
      appMode === "trail"
        ? "Siga a trilha em ordem (mín. 60% de acerto) para desbloquear cada fase."
        : "Modo Livre (SaaS) ativo: todas as abas e disciplinas estão liberadas.";
  }

  showToast(
    appMode === "trail"
      ? "🗺️ Modo Trilha (RPG) ativado!"
      : "⚡ Modo Livre (SaaS) ativado — tudo liberado!",
  );
}

function generateFriendlyId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++)
    code += chars[Math.floor(Math.random() * chars.length)];
  return `CRC-2026-${code}`;
}

function defaultState() {
  return {
    introSeen: false,
    xp: 0,
    casesSolved: 0,
    warnings: 0,
    combo: 0,
    bestCombo: 0,
    answeredIds: [],
    reviewList: [],
    completedProjects: [],
    customQuestions: [],
    metrics: {
      totalAnswered: 0,
      totalCorrect: 0,
      bySubject: {},
      drillsDone: 0,
      simuladosDone: 0,
      bestSimuladoPct: 0,
      // >>> ALTERAÇÃO: melhores percentuais por etapa para a trava de 60% <<<
      bestCasePct: 0,
      bestDrillPct: 0,
      bestProjectPct: 0,
      studyDays: [new Date().toISOString().slice(0, 10)],
    },
  };
}

let state = defaultState();
let cloudQuestions = [];
let session = {
  subject: null,
  questions: [],
  idx: 0,
  correct: 0,
  used5050: false,
  usedHint: false,
  isSimulado: false,
};
let activeLibrarySubjectId = "geral";
// >>> ALTERAÇÃO: contadores de acerto/erro nas sessões de Treino e Projeto <<<
let drillSession = {
  items: [],
  idx: 0,
  selectedTokens: [],
  correct: 0,
  total: 0,
};
let activeProject = null;
let activeProjectStep = 0;
let activeProjectErrors = 0;
let simuladoTimer = null;

function storageKey(id) {
  return `cc_rpg_profile_${id}`;
}

function userExists(id) {
  return Boolean(localStorage.getItem(storageKey(id)));
}

function loadState() {
  if (!currentUserId) return;
  try {
    const raw = localStorage.getItem(storageKey(currentUserId));
    state = raw ? { ...defaultState(), ...JSON.parse(raw) } : defaultState();
  } catch {
    state = defaultState();
  }
  state.metrics = { ...defaultState().metrics, ...(state.metrics || {}) };
  const today = new Date().toISOString().slice(0, 10);
  if (!state.metrics.studyDays.includes(today)) {
    state.metrics.studyDays.push(today);
    saveState();
  }
}

function saveState() {
  if (!currentUserId) return;
  try {
    localStorage.setItem(storageKey(currentUserId), JSON.stringify(state));
  } catch {}
  if (typeof salvarProgressoNuvem === "function") {
    salvarProgressoNuvem(currentUserId, state);
  }
}

function getAllQuestions() {
  return [
    ...BASE_QUESTIONS,
    ...cloudQuestions,
    ...(state.customQuestions || []),
  ];
}

function getRoleIndex(xp = state.xp) {
  let idx = 0;
  ROLES.forEach((r, i) => {
    if (xp >= r.minXp) idx = i;
  });
  return idx;
}

function recordMetric(subjectId, isCorrect) {
  state.metrics.totalAnswered++;
  if (isCorrect) state.metrics.totalCorrect++;
  if (!state.metrics.bySubject[subjectId])
    state.metrics.bySubject[subjectId] = { total: 0, correct: 0 };
  state.metrics.bySubject[subjectId].total++;
  if (isCorrect) state.metrics.bySubject[subjectId].correct++;
}

function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.add("hidden"), 2600);
}

function switchView(id) {
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  const target = document.getElementById(id);
  if (target) target.classList.remove("hidden");

  const header = document.getElementById("appHeader");
  if (header) header.classList.toggle("hidden", id === "viewAuth");

  document
    .querySelectorAll(".nav-tab")
    .forEach((btn) => btn.classList.remove("active"));
  const map = {
    viewHome: "tabEscritorio",
    viewDrill: "tabDrill",
    viewProject: "tabProject",
    viewSimulado: "tabSimulado",
    viewLibrary: "tabLibrary",
    viewReview: "tabReview",
    viewMetrics: "tabMetrics",
  };
  if (map[id]) document.getElementById(map[id])?.classList.add("active");
}

// >>> ALTERAÇÃO: enterAppWithUser prioriza estado da nuvem e pula viewIntro se já visto <<<
async function enterAppWithUser(id, preloadedCloudState = null) {
  currentUserId = id.trim().toUpperCase();
  localStorage.setItem("cc_rpg_active_id", currentUserId);
  loadState();

  let cloudState = preloadedCloudState;
  if (!cloudState && typeof carregarProgressoNuvem === "function") {
    cloudState = await carregarProgressoNuvem(currentUserId);
  }

  if (cloudState) {
    state = {
      ...defaultState(),
      ...cloudState,
      metrics: { ...defaultState().metrics, ...(cloudState.metrics || {}) },
    };
    localStorage.setItem(storageKey(currentUserId), JSON.stringify(state));
  }

  setAppMode(appMode);
  updateCareerBanner();
  renderSubjectsGrid();

  const introIdEl = document.getElementById("introUserId");
  if (introIdEl) introIdEl.textContent = currentUserId;

  switchView(state.introSeen ? "viewHome" : "viewIntro");
}

function performLogout() {
  if (simuladoTimer) {
    clearInterval(simuladoTimer);
    simuladoTimer = null;
  }
  localStorage.removeItem("cc_rpg_active_id");
  currentUserId = null;
  document.getElementById("idModal")?.classList.add("hidden");
  document.getElementById("settingsModal")?.classList.add("hidden");
  const input = document.getElementById("authExistingIdInput");
  if (input) input.value = "";
  document.getElementById("authErrorMsg")?.classList.add("hidden");
  switchView("viewAuth");
  showToast("Você saiu da sua conta.");
}

function updateCareerBanner() {
  if (!currentUserId) return;
  const rIdx = getRoleIndex();
  const role = ROLES[rIdx];
  const next = ROLES[rIdx + 1];
  document.getElementById("careerRole").textContent = role.name;
  document.getElementById("careerXp").textContent = state.xp;
  document.getElementById("headerUserId").textContent = currentUserId;
  document.getElementById("badgeStreak").textContent =
    `🔥 Combo: ${state.combo}`;
  document.getElementById("badgeBank").textContent =
    `📚 ${getAllQuestions().length}/500`;
  document.getElementById("careerCases").textContent = state.casesSolved;
  const wIcons =
    "🔴".repeat(state.warnings) + "⚪".repeat(Math.max(0, 3 - state.warnings));
  document.getElementById("careerWarnings").textContent = wIcons;

  const pct = next
    ? Math.min(100, ((state.xp - role.minXp) / (next.minXp - role.minXp)) * 100)
    : 100;
  document.getElementById("careerNextXp").textContent = next
    ? `/ ${next.minXp}`
    : "(MÁX)";
  document.getElementById("careerBar").style.width = `${pct}%`;

  const badge = document.getElementById("reviewBadge");
  if (state.reviewList.length > 0) {
    badge.textContent = state.reviewList.length;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

/* =========================================================
   ESCRITÓRIO (HOME, BRIEFING, QUIZ)
========================================================= */
// >>> ALTERAÇÃO: Status da trilha obrigatória com critério de 60% <<<
function getTrailStatus() {
  const bestCase = state.metrics.bestCasePct || 0;
  const bestDrill = state.metrics.bestDrillPct || 0;
  const bestProj = state.metrics.bestProjectPct || 0;
  const bestSim = state.metrics.bestSimuladoPct || 0;

  const doneCases = state.casesSolved >= 1 && bestCase >= MIN_PASS_PCT;
  const doneDrill = state.metrics.drillsDone >= 1 && bestDrill >= MIN_PASS_PCT;
  const doneProj =
    state.completedProjects.length >= 1 && bestProj >= MIN_PASS_PCT;
  const doneSim = state.metrics.simuladosDone >= 1 && bestSim >= 50;

  return {
    doneCases,
    doneDrill,
    doneProj,
    doneSim,
    bestCase,
    bestDrill,
    bestProj,
    bestSim,
  };
}

function renderPhaseMap() {
  const box = document.getElementById("phaseMapBox");
  if (!box) return;
  const {
    doneCases,
    doneDrill,
    doneProj,
    doneSim,
    bestCase,
    bestDrill,
    bestProj,
    bestSim,
  } = getTrailStatus();

  const steps = [
    {
      label: "1. Escritório",
      sub: `Meta: ${MIN_PASS_PCT}% • Melhor: ${bestCase}%`,
      unlocked: true,
      done: doneCases,
      action:
        "document.getElementById('freeSaasSection').scrollIntoView({behavior:'smooth'})",
    },
    {
      label: "2. Treino Rápido",
      sub: `Meta: ${MIN_PASS_PCT}% • Melhor: ${bestDrill}%`,
      unlocked: doneCases,
      done: doneDrill,
      action: "exitDrillToMenu();switchView('viewDrill')",
    },
    {
      label: "3. Modo Projeto",
      sub: `Meta: ${MIN_PASS_PCT}% • Melhor: ${bestProj}%`,
      unlocked: doneDrill,
      done: doneProj,
      action: "renderProject();switchView('viewProject')",
    },
    {
      label: "4. Simulado CRC",
      sub: `Corte: 50% • Melhor: ${bestSim}%`,
      unlocked: doneProj,
      done: doneSim,
      action: "renderSimuladoMenu();switchView('viewSimulado')",
    },
  ];

  box.innerHTML = `
    <div class="mb-4">
      <div class="text-xs uppercase tracking-wider text-emerald-400 font-bold">🗺️ Trilha da Jornada (Estilo Mundo)</div>
      <div class="font-bold text-lg sm:text-xl">Alcance ${MIN_PASS_PCT}% de acerto em cada fase para liberar a próxima</div>
    </div>
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
      ${steps
        .map((st, idx) => {
          const isCurrent = st.unlocked && !st.done;
          return `
        <button
          ${st.unlocked ? `onclick="${st.action}"` : "disabled"}
          class="trail-node flex-1 border text-left ${
            st.done
              ? "unlocked bg-emerald-500/20 border-emerald-400 text-white"
              : isCurrent
                ? "unlocked current bg-white/15 border-emerald-300 hover:bg-white/25 text-white"
                : "bg-slate-900/50 border-slate-700 text-slate-400 opacity-60 cursor-not-allowed"
          }"
        >
          <div class="text-xl mb-1">${st.done ? "✅" : isCurrent ? "▶️" : "🔒"}</div>
          <div class="font-bold text-sm">${st.label}</div>
          <div class="text-[11px] opacity-80">${st.sub}</div>
        </button>
        ${idx < steps.length - 1 ? `<div class="hidden sm:block text-emerald-400 font-bold text-xl text-center">→</div>` : ""}
      `;
        })
        .join("")}
    </div>
  `;
}

function renderSubjectsGrid() {
  renderPhaseMap();
  const grid = document.getElementById("subjectsGrid");
  if (!grid) return;
  grid.innerHTML = SUBJECTS.map((s) => {
    const count = getAllQuestions().filter((q) => q.subjectId === s.id).length;
    return `
      <div class="card flex flex-col justify-between hover:border-emerald-400 transition">
        <div>
          <div class="flex items-center justify-between">
            <span class="text-2xl">${s.icon}</span>
            <span class="text-[11px] font-semibold text-slate-500">${count} questão(ões) no banco</span>
          </div>
          <h3 class="font-bold text-slate-900 mt-2">${s.name}</h3>
          <p class="text-xs text-slate-500 mt-1">${s.desc}</p>
        </div>
        <button onclick="openBriefing('${s.id}')" class="btn-primary mt-4 text-sm w-full">Abrir Caso do Dia</button>
      </div>
    `;
  }).join("");
}

function openBriefing(subjectId) {
  const s = SUBJECTS.find((x) => x.id === subjectId);
  session.subject = s;
  document.getElementById("briefingBadge").textContent = `${s.icon} ${s.name}`;
  document.getElementById("briefingTitle").textContent = `Briefing: ${s.name}`;
  document.getElementById("briefingCards").innerHTML = s.briefing
    .map(
      (b, i) => `
    <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm">
      <div class="font-bold text-emerald-700 text-xs mb-1">DICA ${i + 1}</div>
      <div class="text-slate-700">${b}</div>
    </div>
  `,
    )
    .join("");
  switchView("viewBriefing");
}

function startQuiz(customList = null, isSimulado = false) {
  let pool = customList;
  if (!pool) {
    const subPool = getAllQuestions().filter(
      (q) => q.subjectId === session.subject.id,
    );
    const unseen = subPool.filter((q) => !state.answeredIds.includes(q.id));
    const ordered = [
      ...unseen.sort(() => Math.random() - 0.5),
      ...subPool.sort(() => Math.random() - 0.5),
    ];
    const unique = [];
    ordered.forEach((q) => {
      if (!unique.find((u) => u.id === q.id)) unique.push(q);
    });
    pool = unique.slice(0, 5);
  }
  session = {
    subject: session.subject,
    questions: pool,
    idx: 0,
    correct: 0,
    used5050: false,
    usedHint: false,
    isSimulado,
  };
  document
    .getElementById("quizPowerups")
    .classList.toggle("hidden", isSimulado);
  switchView("viewQuiz");
  renderQuestion();
}

function renderQuestion() {
  const q = session.questions[session.idx];
  const total = session.questions.length;
  document.getElementById("quizProgressLabel").textContent =
    `Questão ${session.idx + 1}/${total}`;
  document.getElementById("quizProgressBar").style.width =
    `${((session.idx + 1) / total) * 100}%`;
  const sub = SUBJECTS.find((s) => s.id === q.subjectId);
  document.getElementById("quizSubjectTag").textContent = sub
    ? sub.name
    : q.subjectId;
  document.getElementById("quizQuestionText").textContent = q.text;
  document.getElementById("quizHintBox").classList.add("hidden");
  document.getElementById("quizFeedback").classList.add("hidden");
  document.getElementById("btnNextQuestion").classList.add("hidden");
  document.getElementById("btnPower5050").disabled = session.used5050;
  document.getElementById("btnPowerHint").disabled = session.usedHint;

  document.getElementById("quizOptions").innerHTML = q.options
    .map(
      (opt, i) => `
    <button class="option-btn" data-opt="${i}" onclick="selectOption(${i})">
      <strong>${String.fromCharCode(65 + i)})</strong> ${opt}
    </button>
  `,
    )
    .join("");
}

function selectOption(chosen) {
  const q = session.questions[session.idx];
  const isOk = chosen === q.answer;
  if (!state.answeredIds.includes(q.id)) state.answeredIds.push(q.id);
  recordMetric(q.subjectId, isOk);

  document.querySelectorAll(".option-btn").forEach((btn) => {
    const i = Number(btn.dataset.opt);
    btn.disabled = true;
    if (i === q.answer) btn.classList.add("correct");
    if (i === chosen && !isOk) btn.classList.add("wrong");
  });

  if (isOk) {
    session.correct++;
    state.combo++;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  } else {
    state.combo = 0;
    if (!state.reviewList.find((r) => r.id === q.id))
      state.reviewList.unshift(q);
  }
  saveState();
  updateCareerBanner();

  const fb = document.getElementById("quizFeedback");
  const sum = q.summary;
  fb.innerHTML = isOk
    ? `<div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm"><strong>✅ Excelente!</strong> Resposta correta. ${sum?.memory || ""}</div>`
    : `<div class="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm space-y-1.5">
         <div class="font-bold">❌ Resumo Consolidado — Aprendizado Guiado</div>
         <div><strong>Conceito-chave:</strong> ${sum?.concept || ""}</div>
         <div><strong>Regra / Fórmula:</strong> ${sum?.rule || ""}</div>
         <div><strong>Pegadinha da banca:</strong> ${sum?.trap || ""}</div>
         <div><strong>Como lembrar:</strong> ${sum?.memory || ""}</div>
       </div>`;
  fb.classList.remove("hidden");
  document.getElementById("btnNextQuestion").classList.remove("hidden");
}

function use5050() {
  if (session.used5050) return;
  session.used5050 = true;
  document.getElementById("btnPower5050").disabled = true;
  const q = session.questions[session.idx];
  const wrongs = [0, 1, 2, 3].filter((i) => i !== q.answer).slice(0, 2);
  document.querySelectorAll(".option-btn").forEach((btn) => {
    if (wrongs.includes(Number(btn.dataset.opt))) {
      btn.disabled = true;
      btn.style.opacity = "0.35";
    }
  });
}

function useHint() {
  if (session.usedHint) return;
  session.usedHint = true;
  document.getElementById("btnPowerHint").disabled = true;
  const q = session.questions[session.idx];
  const box = document.getElementById("quizHintBox");
  box.textContent = `💡 Dica do Sócio Sênior: ${q.hint}`;
  box.classList.remove("hidden");
}

function nextQuestion() {
  if (session.idx + 1 < session.questions.length) {
    session.idx++;
    renderQuestion();
  } else {
    finishQuiz();
  }
}

function finishQuiz() {
  if (simuladoTimer) {
    clearInterval(simuladoTimer);
    simuladoTimer = null;
  }
  const total = session.questions.length;
  const pct = total > 0 ? Math.round((session.correct / total) * 100) : 0;
  const passPct = session.isSimulado ? 50 : MIN_PASS_PCT;
  const passed = pct >= passPct;
  const xpEarned = session.correct * 20 + (passed ? 30 : 10);

  state.xp += xpEarned;
  if (session.isSimulado) {
    state.metrics.simuladosDone++;
    if (pct > state.metrics.bestSimuladoPct)
      state.metrics.bestSimuladoPct = pct;
  } else {
    state.casesSolved++;
    // >>> ALTERAÇÃO: salva o melhor percentual no Escritório <<<
    if (pct > (state.metrics.bestCasePct || 0)) {
      state.metrics.bestCasePct = pct;
    }
    state.warnings = passed ? 0 : state.warnings + 1;
    if (state.warnings >= 3) state.warnings = 0;
  }
  saveState();
  updateCareerBanner();

  document.getElementById("resultEmoji").textContent = passed ? "🎉" : "💪";
  document.getElementById("resultTitle").textContent = passed
    ? "Aprovada na Etapa!"
    : "Hora de Reforçar!";
  document.getElementById("resultSubtitle").textContent = session.isSimulado
    ? "Resultado do Simulado CRC"
    : "Avaliação de Desempenho do Escritório";
  document.getElementById("resultScore").textContent =
    `${session.correct}/${total} (${pct}%)`;
  document.getElementById("resultXp").textContent = `+${xpEarned}`;
  document.getElementById("resultWarn").textContent = `${state.warnings}/3`;
  document.getElementById("resultMessage").textContent = passed
    ? `Excelente desempenho! Você atingiu a meta de ${passPct}% e acumulou XP rumo ao próximo cargo.`
    : `Meta mínima: ${passPct}%. Cada erro foi salvo no Caderno de Erros com o Resumo Consolidado para revisão.`;
  switchView("viewResult");
}

/* =========================================================
   TREINO RÁPIDO (DUOLINGO)
========================================================= */
function startDrillSession(type) {
  const pool =
    type === "all" ? [...DRILLS] : DRILLS.filter((d) => d.type === type);
  drillSession = {
    items: pool.sort(() => Math.random() - 0.5),
    idx: 0,
    selectedTokens: [],
    // >>> ALTERAÇÃO: zera contadores da sessão <<<
    correct: 0,
    total: pool.length,
  };
  document.getElementById("drillMenu").classList.add("hidden");
  document.getElementById("drillArena").classList.remove("hidden");
  renderDrillItem();
}

function exitDrillToMenu() {
  document.getElementById("drillArena").classList.add("hidden");
  document.getElementById("drillMenu").classList.remove("hidden");
}

function renderDrillItem() {
  const arena = document.getElementById("drillArena");
  if (drillSession.idx >= drillSession.items.length) {
    // >>> ALTERAÇÃO: valida 60% de acerto para liberar a próxima fase <<<
    const pct =
      drillSession.total > 0
        ? Math.round((drillSession.correct / drillSession.total) * 100)
        : 0;
    const passed = pct >= MIN_PASS_PCT;

    state.metrics.drillsDone++;
    if (pct > (state.metrics.bestDrillPct || 0)) {
      state.metrics.bestDrillPct = pct;
    }
    saveState();
    updateCareerBanner();

    arena.innerHTML = `<div class="card text-center"><div class="text-4xl mb-2">${passed ? "🔥" : "💪"}</div><h3 class="text-xl font-bold">${passed ? "Treino Aprovado!" : "Reforce o Treino"}</h3><p class="text-sm text-slate-500 my-2">Você acertou <strong>${drillSession.correct}/${drillSession.total} (${pct}%)</strong>. ${passed ? "A próxima fase da trilha foi liberada!" : `Meta mínima para avançar: ${MIN_PASS_PCT}%.`}</p><button onclick="renderSubjectsGrid();switchView('viewHome')" class="btn-primary mr-2">Ir para a Trilha</button><button onclick="exitDrillToMenu()" class="btn-secondary">Refazer Treino</button></div>`;
    return;
  }
  const item = drillSession.items[drillSession.idx];
  drillSession.selectedTokens = [];
  let body = "";
  if (item.type === "wordbank") {
    const all = [...item.tokens, ...item.distractors].sort(
      () => Math.random() - 0.5,
    );
    body = `
      <div id="wbSelected" class="min-h-[48px] p-3 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex flex-wrap gap-2 mb-3"></div>
      <div class="flex flex-wrap gap-2 mb-4">${all.map((t) => `<button onclick="toggleWbTile('${t}')" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-emerald-50 text-sm font-medium">${t}</button>`).join("")}</div>
      <button onclick="checkWordbank()" class="btn-primary">Verificar</button>
    `;
  } else if (item.type === "gap") {
    body = `<div class="flex flex-wrap gap-2">${item.choices.map((c) => `<button onclick="checkGap('${c}')" class="btn-secondary">${c}</button>`).join("")}</div>`;
  } else if (item.type === "tf") {
    body = `<div class="flex gap-3"><button onclick="checkTF(true)" class="btn-primary flex-1">✅ Verdadeiro</button><button onclick="checkTF(false)" class="btn-secondary flex-1">❌ Falso</button></div>`;
  }
  arena.innerHTML = `
    <button onclick="exitDrillToMenu()" class="btn-ghost mb-3">← Voltar</button>
    <div class="card">
      <div class="text-xs text-slate-500 mb-1">Desafio ${drillSession.idx + 1}/${drillSession.items.length}</div>
      <h3 class="font-bold text-slate-900 mb-4">${item.prompt}</h3>
      ${body}
      <div id="drillFb" class="mt-4"></div>
    </div>
  `;
}

function toggleWbTile(token) {
  const idx = drillSession.selectedTokens.indexOf(token);
  if (idx >= 0) drillSession.selectedTokens.splice(idx, 1);
  else drillSession.selectedTokens.push(token);
  document.getElementById("wbSelected").innerHTML = drillSession.selectedTokens
    .map(
      (t) =>
        `<span class="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-sm font-semibold">${t}</span>`,
    )
    .join("");
}

// >>> ALTERAÇÃO: Erros no Treino Rápido vão para o Caderno de Erros e contam acerto <<<
function showDrillFeedback(ok, explain) {
  const item = drillSession.items[drillSession.idx];
  if (ok) {
    state.xp += 15;
    state.combo++;
    drillSession.correct++;
  } else {
    state.combo = 0;
    const revId = `drill_${item.type}_${drillSession.idx}`;
    if (!state.reviewList.find((r) => r.id === revId)) {
      state.reviewList.unshift({
        id: revId,
        text: `[Treino Rápido] ${item.prompt}`,
        options: [
          Array.isArray(item.tokens)
            ? item.tokens.join(" → ")
            : String(item.answer),
        ],
        answer: 0,
        summary: {
          concept: "Fixação de Conceito (Treino Rápido)",
          memory: explain,
        },
      });
    }
  }
  saveState();
  updateCareerBanner();

  document.getElementById("drillFb").innerHTML = `
    <div class="p-3 rounded-xl text-sm ${ok ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"}">
      <strong>${ok ? "✅ Correto! (+15 XP)" : "❌ Salvo no Caderno de Erros!"}</strong> ${explain}
    </div>
    <button onclick="drillSession.idx++;renderDrillItem()" class="btn-primary mt-3">Próximo →</button>
  `;
}

function checkWordbank() {
  const item = drillSession.items[drillSession.idx];
  const ok =
    JSON.stringify(drillSession.selectedTokens) === JSON.stringify(item.tokens);
  showDrillFeedback(ok, item.explain);
}
function checkGap(choice) {
  const item = drillSession.items[drillSession.idx];
  showDrillFeedback(choice === item.answer, item.explain);
}
function checkTF(val) {
  const item = drillSession.items[drillSession.idx];
  showDrillFeedback(val === item.answer, item.explain);
}

/* =========================================================
   MODO PROJETO
========================================================= */
function renderProject() {
  const box = document.getElementById("projectContainer");
  if (activeProject) {
    const step = activeProject.steps[activeProjectStep];
    box.innerHTML = `
      <div class="max-w-3xl mx-auto">
        <button onclick="activeProject=null;renderProject()" class="btn-ghost mb-3">← Voltar à Carteira</button>
        <div class="card">
          <div class="text-xs font-bold text-emerald-700">${activeProject.name} • Etapa ${activeProjectStep + 1}/${activeProject.steps.length} (${step.discipline})</div>
          <h3 class="text-xl font-bold mt-1">${step.title}</h3>
          <p class="text-slate-700 my-3">${step.text}</p>
          <div class="grid gap-2">${step.options.map((o, i) => `<button onclick="answerProjectStep(${i})" class="option-btn">${o}</button>`).join("")}</div>
          <div id="projFb" class="mt-4"></div>
        </div>
      </div>
    `;
    return;
  }
  const rIdx = getRoleIndex();
  box.innerHTML = `
    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mb-1">🗂️ Carteira de Clientes (Modo Projeto)</h2>
    <p class="text-sm text-slate-500 mb-5">Projetos práticos que conectam as 6 disciplinas do CRC. Desbloqueie novos dossiês conforme sobe de cargo.</p>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      ${PROJECTS.map((p) => {
        const locked = rIdx < p.requiredRoleIndex;
        const done = state.completedProjects.includes(p.id);
        return `
          <div class="card ${locked ? "opacity-60" : ""}">
            <div class="flex justify-between items-center text-xs font-semibold mb-1">
              <span class="text-emerald-700">${p.tag}</span>
              <span>${done ? "✅ Concluído" : locked ? `🔒 Exige ${ROLES[p.requiredRoleIndex].name}` : `+${p.xpReward} XP`}</span>
            </div>
            <h3 class="font-bold text-lg">${p.name}</h3>
            <button ${locked ? "disabled" : `onclick="activeProject=PROJECTS.find(x=>x.id==='${p.id}');activeProjectStep=0;activeProjectErrors=0;renderProject()"`} class="${locked ? "btn-ghost w-full mt-4" : "btn-primary w-full mt-4"}">
              ${locked ? "Suba de cargo para liberar" : done ? "Refazer Dossiê" : "Iniciar Dossiê"}
            </button>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

// >>> ALTERAÇÃO: Erros no Modo Projeto vão para o Caderno de Erros e contam para o % de 60% <<<
function answerProjectStep(choice) {
  const step = activeProject.steps[activeProjectStep];
  const ok = choice === step.answer;
  const fb = document.getElementById("projFb");
  if (ok) {
    if (activeProjectStep + 1 < activeProject.steps.length) {
      fb.innerHTML = `<div class="p-3 rounded-xl bg-emerald-50 text-emerald-900 text-sm">✅ ${step.explain}</div><button onclick="activeProjectStep++;renderProject()" class="btn-primary mt-3">Próxima Etapa →</button>`;
    } else {
      const totalSteps = activeProject.steps.length;
      const attempts = totalSteps + activeProjectErrors;
      const projPct = Math.round((totalSteps / attempts) * 100);
      const passed = projPct >= MIN_PASS_PCT;

      if (!state.completedProjects.includes(activeProject.id)) {
        state.completedProjects.push(activeProject.id);
        state.xp += activeProject.xpReward;
      }
      if (projPct > (state.metrics.bestProjectPct || 0)) {
        state.metrics.bestProjectPct = projPct;
      }
      saveState();
      updateCareerBanner();

      fb.innerHTML = `<div class="p-4 rounded-xl ${passed ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"} font-semibold">${passed ? "🎉" : "⚠️"} Dossiê concluído com <strong>${projPct}%</strong> de aproveitamento! ${passed ? `Você ganhou +${activeProject.xpReward} XP e liberou o Simulado CRC.` : `Meta mínima: ${MIN_PASS_PCT}%. Refaça para liberar o Simulado CRC.`}</div><button onclick="activeProject=null;renderSubjectsGrid();switchView('viewHome')" class="btn-primary mt-3 mr-2">Ir para a Trilha</button><button onclick="activeProject=null;renderProject()" class="btn-secondary mt-3">Voltar à Carteira</button>`;
    }
  } else {
    activeProjectErrors++;
    const revId = `proj_${activeProject.id}_${activeProjectStep}`;
    if (!state.reviewList.find((r) => r.id === revId)) {
      state.reviewList.unshift({
        id: revId,
        text: `[Projeto: ${activeProject.name} - ${step.discipline}] ${step.text}`,
        options: step.options,
        answer: step.answer,
        summary: {
          concept: `${step.discipline} — ${step.title}`,
          memory: step.explain,
        },
      });
      saveState();
      updateCareerBanner();
    }
    fb.innerHTML = `<div class="p-3 rounded-xl bg-rose-50 text-rose-900 text-sm">❌ Salvo no Caderno de Erros! Revise: ${step.explain}</div>`;
  }
}

/* =========================================================
   SIMULADO CRC
========================================================= */
function renderSimuladoMenu() {
  const totalQ = getAllQuestions().length;
  document.getElementById("simuladoContainer").innerHTML = `
    <div class="card text-center p-6 sm:p-10">
      <div class="text-4xl mb-2">🎯</div>
      <h2 class="text-2xl font-bold">Simulado Oficial do CRC</h2>
      <p class="text-sm text-slate-600 mt-2 max-w-xl mx-auto">
        Sem power-ups e com nota de corte oficial de <strong>50%</strong> (meta de segurança: <strong>70%</strong>).
        Atualmente o banco possui <strong>${totalQ}</strong> questões disponíveis (meta: 500 para 10 simulados inéditos).
      </p>
      <button onclick="startSimulado()" class="btn-primary mt-6 px-8 py-3 w-full sm:w-auto">Iniciar Simulado Agora</button>
    </div>
  `;
}

function startSimulado() {
  const pool = [...getAllQuestions()]
    .sort(() => Math.random() - 0.5)
    .slice(0, 50);
  startQuiz(pool, true);
}

/* =========================================================
   BIBLIOTECA, REVISÃO E INDICADORES
========================================================= */
function openLibrary(subId) {
  activeLibrarySubjectId = subId || "geral";
  document.getElementById("libraryTabs").innerHTML = SUBJECTS.map(
    (s) => `
    <button onclick="openLibrary('${s.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold ${s.id === activeLibrarySubjectId ? "bg-emerald-600 text-white" : "bg-white border border-slate-200 text-slate-700"}">${s.icon} ${s.name}</button>
  `,
  ).join("");
  const sub = SUBJECTS.find((s) => s.id === activeLibrarySubjectId);
  document.getElementById("libraryContent").innerHTML = sub.library
    .map(
      (card) => `
    <div class="card">
      <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">${card.level}</span>
      <h3 class="font-bold mt-2">${card.title}</h3>
      <p class="text-sm text-slate-600 mt-1">${card.text}</p>
    </div>
  `,
    )
    .join("");
  switchView("viewLibrary");
}

function renderReview() {
  const list = document.getElementById("reviewList");
  if (state.reviewList.length === 0) {
    list.innerHTML = `<div class="card text-center text-slate-500 col-span-full">🎉 Nenhum erro pendente! Seu caderno está limpo.</div>`;
    return;
  }
  list.innerHTML = state.reviewList
    .map(
      (q) => `
    <div class="card">
      <p class="font-semibold text-sm text-slate-900">${q.text}</p>
      <div class="mt-2 p-3 rounded-xl bg-emerald-50 text-emerald-900 text-xs">
        <strong>Correta:</strong> ${q.options[q.answer]}<br/>
        <strong>Conceito:</strong> ${q.summary?.concept || ""}<br/>
        <strong>Como lembrar:</strong> ${q.summary?.memory || ""}
      </div>
      <button onclick="markReviewed('${q.id}')" class="btn-secondary text-xs mt-3">✓ Marcar como revisado</button>
    </div>
  `,
    )
    .join("");
}

function markReviewed(id) {
  state.reviewList = state.reviewList.filter((q) => q.id !== id);
  saveState();
  updateCareerBanner();
  renderReview();
}

function renderMetrics() {
  const m = state.metrics;
  const pct =
    m.totalAnswered > 0
      ? Math.round((m.totalCorrect / m.totalAnswered) * 100)
      : 0;
  const seen = state.answeredIds.length;
  const bars = SUBJECTS.map((s) => {
    const st = m.bySubject[s.id] || { total: 0, correct: 0 };
    const sp = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
    return `
      <div>
        <div class="flex justify-between text-xs mb-1"><span>${s.icon} ${s.name}</span><strong>${sp}% (${st.correct}/${st.total})</strong></div>
        <div class="w-full bg-slate-200 rounded-full h-2"><div class="h-2 rounded-full ${sp >= 60 ? "bg-emerald-500" : "bg-amber-500"}" style="width:${sp}%"></div></div>
      </div>
    `;
  }).join("");

  document.getElementById("metricsContainer").innerHTML = `
    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mb-5">📊 Painel de Indicadores (Data PM)</h2>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5">
      <div class="card"><div class="text-xs text-slate-500">Taxa de Acerto</div><div class="text-2xl font-bold text-emerald-600">${pct}%</div></div>
      <div class="card"><div class="text-xs text-slate-500">Banco Explorado</div><div class="text-2xl font-bold">${seen}/500</div></div>
      <div class="card"><div class="text-xs text-slate-500">Dias de Estudo</div><div class="text-2xl font-bold">${m.studyDays.length}</div></div>
      <div class="card"><div class="text-xs text-slate-500">Melhor Simulado</div><div class="text-2xl font-bold">${m.bestSimuladoPct}%</div></div>
    </div>
    <div class="card space-y-3">
      <h3 class="font-bold text-sm">Desempenho por Disciplina</h3>
      ${bars}
    </div>
  `;
}

/* =========================================================
   IMPORTAÇÃO JSON
========================================================= */
function confirmImportPackage() {
  try {
    const raw = document.getElementById("importTextarea").value.trim();
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) throw new Error("Precisa ser um array JSON.");
    state.customQuestions = [...(state.customQuestions || []), ...arr].slice(
      0,
      500,
    );
    saveState();
    updateCareerBanner();
    renderSubjectsGrid();
    document.getElementById("importModal").classList.add("hidden");
    document.getElementById("importTextarea").value = "";
    showToast(`${arr.length} questão(ões) importada(s)!`);
  } catch (err) {
    showToast("JSON inválido: " + err.message);
  }
}

/* =========================================================
   EVENT LISTENERS & INICIALIZAÇÃO
========================================================= */
function bindClick(id, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", fn);
}

function bindSettingsAndLogout() {
  applyPrefs(loadPrefs());

  bindClick("btnHeaderLogout", performLogout);
  bindClick("btnLogoutId", performLogout);

  bindClick("btnOpenSettings", () => {
    applyPrefs(loadPrefs());
    document.getElementById("settingsModal").classList.remove("hidden");
  });
  bindClick("btnCloseSettings", () =>
    document.getElementById("settingsModal").classList.add("hidden"),
  );
  bindClick("btnDoneSettings", () =>
    document.getElementById("settingsModal").classList.add("hidden"),
  );

  document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = loadPrefs();
      p.theme = btn.dataset.themeChoice;
      savePrefs(p);
      applyPrefs(p);
    });
  });

  document.querySelectorAll("[data-font-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = loadPrefs();
      p.font = btn.dataset.fontChoice;
      savePrefs(p);
      applyPrefs(p);
    });
  });

  document
    .getElementById("toggleReducedMotion")
    ?.addEventListener("change", (e) => {
      const p = loadPrefs();
      p.reducedMotion = e.target.checked;
      savePrefs(p);
      applyPrefs(p);
    });

  bindClick("btnExportBackup", () => {
    if (!currentUserId) return;
    const blob = new Blob(
      [JSON.stringify({ id: currentUserId, state }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup-${currentUserId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup exportado!");
  });

  bindClick("btnResetProgress", () => {
    if (!currentUserId) return;
    const ok = confirm(
      "Tem certeza que deseja zerar todo o XP, histórico e revisões deste ID?",
    );
    if (!ok) return;
    state = defaultState();
    saveState();
    updateCareerBanner();
    renderSubjectsGrid();
    document.getElementById("settingsModal").classList.add("hidden");
    showToast("Progresso resetado.");
  });
}

function initApp() {
  bindSettingsAndLogout();

  // >>> ALTERAÇÃO: Botões do seletor Modo Trilha (RPG) vs. Modo Livre (SaaS) <<<
  bindClick("btnModeTrail", () => setAppMode("trail"));
  bindClick("btnModeFree", () => setAppMode("free"));

  // 1) Gera um ID único e exibe com aviso (NÃO entra direto)
  bindClick("btnAuthCreateId", () => {
    if (!pendingGeneratedId) {
      pendingGeneratedId = generateFriendlyId();
      localStorage.setItem(
        storageKey(pendingGeneratedId),
        JSON.stringify(defaultState()),
      );
    }
    document.getElementById("generatedIdText").textContent = pendingGeneratedId;
    document.getElementById("generatedIdBox").classList.remove("hidden");
    document.getElementById("authErrorMsg").classList.add("hidden");
    showToast("ID gerado! Copie e use no campo de login abaixo.");
  });

  bindClick("btnCopyGeneratedId", () => {
    if (!pendingGeneratedId) return;
    navigator.clipboard?.writeText(pendingGeneratedId);
    showToast("ID copiado! Agora cole no campo de login.");
  });

  // >>> ALTERAÇÃO: Login busca no Supabase primeiro antes de validar erro <<<
  bindClick("btnAuthLoginId", async () => {
    const input = document.getElementById("authExistingIdInput");
    const errEl = document.getElementById("authErrorMsg");
    const val = input.value.trim().toUpperCase();

    if (!val) {
      errEl.textContent = "Digite ou cole seu ID de acesso.";
      errEl.classList.remove("hidden");
      return;
    }

    errEl.classList.add("hidden");
    showToast("Carregando seu progresso...");

    const localOk = userExists(val);
    let cloudState = null;
    if (typeof carregarProgressoNuvem === "function") {
      cloudState = await carregarProgressoNuvem(val);
    }

    if (!localOk && !cloudState) {
      errEl.textContent =
        "ID não encontrado. Clique em 'Gerar Meu ID Único' acima para criar um novo.";
      errEl.classList.remove("hidden");
      return;
    }

    pendingGeneratedId = null;
    document.getElementById("generatedIdBox").classList.add("hidden");
    await enterAppWithUser(val, cloudState);
    showToast(`Bem-vinda! ID carregado: ${val}`);
  });

  // Navegação principal
  // >>> ALTERAÇÃO: Trava de 60% nas abas apenas quando estiver no Modo Trilha <<<
  bindClick("btnHomeBrand", () => {
    renderSubjectsGrid();
    switchView("viewHome");
  });
  bindClick("tabEscritorio", () => {
    renderSubjectsGrid();
    switchView("viewHome");
  });
  bindClick("tabDrill", () => {
    if (appMode === "trail" && !getTrailStatus().doneCases) {
      showToast(
        `🔒 Conclua 1 Caso do Escritório com ${MIN_PASS_PCT}%+ para liberar o Treino Rápido!`,
      );
      return;
    }
    exitDrillToMenu();
    switchView("viewDrill");
  });
  bindClick("tabProject", () => {
    if (appMode === "trail" && !getTrailStatus().doneDrill) {
      showToast(
        `🔒 Conclua 1 Treino Rápido com ${MIN_PASS_PCT}%+ para liberar o Modo Projeto!`,
      );
      return;
    }
    renderProject();
    switchView("viewProject");
  });
  bindClick("tabSimulado", () => {
    if (appMode === "trail" && !getTrailStatus().doneProj) {
      showToast(
        `🔒 Conclua 1 Dossiê no Modo Projeto com ${MIN_PASS_PCT}%+ para liberar o Simulado CRC!`,
      );
      return;
    }
    renderSimuladoMenu();
    switchView("viewSimulado");
  });
  bindClick("tabLibrary", () => openLibrary(activeLibrarySubjectId));
  bindClick("tabReview", () => {
    renderReview();
    switchView("viewReview");
  });
  bindClick("tabMetrics", () => {
    renderMetrics();
    switchView("viewMetrics");
  });

  bindClick("btnOpenIntro", () => {
    document.getElementById("introUserId").textContent = currentUserId || "—";
    switchView("viewIntro");
  });
  bindClick("btnStartJourney", () => {
    state.introSeen = true;
    saveState();
    renderSubjectsGrid();
    switchView("viewHome");
  });

  bindClick("btnBriefingBack", () => switchView("viewHome"));
  bindClick("btnBriefingLibrary", () => openLibrary(session.subject?.id));
  bindClick("btnStartQuiz", () => startQuiz());
  bindClick("btnPower5050", use5050);
  bindClick("btnPowerHint", useHint);
  bindClick("btnNextQuestion", nextQuestion);
  bindClick("btnQuitQuiz", () => {
    renderSubjectsGrid();
    switchView("viewHome");
  });
  bindClick("btnResultHome", () => {
    renderSubjectsGrid();
    switchView("viewHome");
  });
  bindClick("btnResultRetry", () => {
    if (session.subject) openBriefing(session.subject.id);
    else startSimulado();
  });
  bindClick("btnResultReview", () => {
    renderReview();
    switchView("viewReview");
  });
  bindClick("btnLibraryBack", () => switchView("viewHome"));
  bindClick("btnReviewBack", () => switchView("viewHome"));

  // Importação JSON
  bindClick("btnOpenImport", () =>
    document.getElementById("importModal").classList.remove("hidden"),
  );
  bindClick("btnCloseImport", () =>
    document.getElementById("importModal").classList.add("hidden"),
  );
  bindClick("btnCancelImport", () =>
    document.getElementById("importModal").classList.add("hidden"),
  );
  bindClick("btnConfirmImport", confirmImportPackage);

  // Modal de ID no topo
  bindClick("btnOpenIdModal", () => {
    document.getElementById("modalCurrentId").textContent =
      currentUserId || "—";
    document.getElementById("idModal").classList.remove("hidden");
  });
  bindClick("btnCloseIdModal", () =>
    document.getElementById("idModal").classList.add("hidden"),
  );
  bindClick("btnCopyId", () => {
    navigator.clipboard?.writeText(currentUserId);
    showToast("ID copiado!");
  });

  if (typeof carregarQuestoesNuvem === "function") {
    carregarQuestoesNuvem().then((qs) => {
      if (qs.length > 0) {
        cloudQuestions = qs;
        updateCareerBanner();
        renderSubjectsGrid();
      }
    });
  }

  switchView("viewAuth");
}

if (document.readyState === "loading")
  window.addEventListener("DOMContentLoaded", initApp);
else initApp();
