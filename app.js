const FRIENDS = [
  { name: "Ajik", hue: 12, photo: "assets/friends/ajik.jpg" },
  { name: "Nizam", hue: 168, photo: "assets/friends/nizam.jpg" },
  { name: "Zamri", hue: 28, photo: "assets/friends/zamri.jpg" },
  { name: "Lina", hue: 340, photo: "assets/friends/lina.jpg" },
  { name: "Nora", hue: 200, photo: "assets/friends/nora.jpg" },
  { name: "Airil", hue: 145, photo: "assets/friends/airil.jpg" },
  { name: "Mastura", hue: 45, photo: "assets/friends/mastura.jpg" },
  { name: "Arel", hue: 255, photo: "assets/friends/arel.jpg" },
  { name: "Wana", hue: 5, photo: "assets/friends/wana.jpg" },
  { name: "Dayah", hue: 185, photo: "assets/friends/dayah.jpg" },
];

/** Hardcoded email → friend name (lowercase keys) */
const EMAIL_MAP = {
  "elairil76@gmail.com": "Airil",
};

const AWARDS = [
  {
    id: "main-character",
    title: "Main Character Energy",
    blurb: "Walks in like the night has a spotlight. Spoiler: it does now.",
    accent: "#d4553a",
  },
  {
    id: "laugh",
    title: "Loudest Laugh",
    blurb: "One joke. Whole restaurant turns. Zero regrets.",
    accent: "#b84a2a",
  },
  {
    id: "secret-keeper",
    title: "Worst Secret Keeper",
    blurb: "“Don’t tell anyone.” Tells three people before the night ends.",
    accent: "#c45d7a",
  },
  {
    id: "people-pleaser",
    title: "Professional Yes Machine",
    blurb: "Can’t say no. Will rearrange their whole week just so nobody feels awkward.",
    accent: "#4a6a8a",
  },
  {
    id: "reliable",
    title: "Most Reliable",
    blurb: "Flat tire, lost keys, bad day, random crisis — somehow they’re the one everyone calls.",
    accent: "#1f6f6a",
  },
  {
    id: "ghost",
    title: "Group Chat Ghost",
    blurb: "Seen everything. Said nothing. Returns in 6 days like a cryptid.",
    accent: "#3d4f7a",
  },
  {
    id: "planner",
    title: "Unofficial Event Planner",
    blurb: "Already booked, pinned, and chasing “maybe.” The rest of us just show up.",
    accent: "#2a7a5c",
  },
  {
    id: "soft",
    title: "Softest Heart",
    blurb: "Will tear up if you say “I’m proud of you.”",
    accent: "#c45d7a",
  },
  {
    id: "wing",
    title: "Best Wingperson",
    blurb: "Talks you up like a press agent on unpaid overtime.",
    accent: "#2a7a5c",
  },
  {
    id: "competitive",
    title: "Most Competitive",
    blurb: "Friendly game? Cute. They’re playing for blood and bragging rights.",
    accent: "#d4553a",
  },
  {
    id: "ragebaiter",
    title: "Ragebaiter",
    blurb: "One sentence. Whole group chat on fire. Claims it was “just a question.”",
    accent: "#b84a2a",
  },
  {
    id: "thinker",
    title: "The Thinker",
    blurb: "Goes quiet, stares into space, comes back with a take nobody expected.",
    accent: "#6a3d7a",
  },
  {
    id: "unpredictable",
    title: "Unpredictable Chaos",
    blurb: "Plan A dies in 10 minutes. Plan D somehow becomes the highlight.",
    accent: "#e8795a",
  },
  {
    id: "wallet-ghost",
    title: "Wallet Ghost",
    blurb: "Pays with vibes. Cash left the chat years ago.",
    accent: "#c48a2a",
  },
];

const FOY = {
  id: "foy",
  title: "Friend of the Year",
  blurb: "The one dinner is worth funding. Winner drops 27 December — no pressure.",
  accent: "#e8b84a",
  isFoy: true,
};

const STORAGE_KEY = "foy-ceremony-v10";
const TERMS_KEY = "foy-terms-v5";
/** Official crowns unlock (Asia/Kuala_Lumpur), matches get_reveal in schema.sql */
const REVEAL_DATE = "2026-12-11";
const REVEAL_AT_MS = Date.parse("2026-12-11T00:00:00+08:00");

const state = {
  voter: null,
  email: null,
  votes: {},
  submitted: false,
  ceremonyOpen: false,
  awardOrder: [],
  step: 1, // 1..N = awards+FOY, N+1 = locked/done
  ...loadState(),
};

const els = {
  stage: document.getElementById("stage"),
  ceremony: document.getElementById("ceremony"),
  railDots: document.getElementById("rail-dots"),
  railVoter: document.getElementById("rail-voter"),
  reveal: document.getElementById("reveal"),
  revealPhoto: document.getElementById("reveal-photo"),
  revealName: document.getElementById("reveal-name"),
  revealAward: document.getElementById("reveal-award"),
  gate: document.getElementById("gate"),
  app: document.getElementById("app"),
  gateEmail: document.getElementById("gate-email"),
  gateEmailError: document.getElementById("gate-email-error"),
  gateEmailContinue: document.getElementById("gate-email-continue"),
  gateEmailHint: document.getElementById("gate-email-hint"),
  gateStepEmail: document.getElementById("gate-step-email"),
  gateVoterName: document.getElementById("gate-voter-name"),
  termAlone: document.getElementById("term-alone"),
  termChipin: document.getElementById("term-chipin"),
  termChipinAgain: document.getElementById("term-chipin-again"),
  gateEnter: document.getElementById("gate-enter"),
  gateConfirm: document.getElementById("gate-confirm"),
  gateHint: document.getElementById("gate-hint"),
  gateHint2: document.getElementById("gate-hint-2"),
  gateStep1: document.getElementById("gate-step-1"),
  gateStep2: document.getElementById("gate-step-2"),
};

let revealTimer = null;

function todayInKualaLumpur() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
  }).format(new Date());
}

function isRevealUnlocked() {
  return todayInKualaLumpur() >= REVEAL_DATE;
}

let crownCountdownTimer = null;
let heroRevealTimer = null;

function formatCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
  return `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
}

function stopCrownCountdown() {
  clearInterval(crownCountdownTimer);
  crownCountdownTimer = null;
}

function startCrownCountdown() {
  const countdown = document.getElementById("crown-countdown");
  const digits = document.getElementById("crown-countdown-digits");
  if (!countdown) return;

  stopCrownCountdown();
  countdown.hidden = false;

  const tick = () => {
    const left = REVEAL_AT_MS - Date.now();
    if (left <= 0) {
      stopCrownCountdown();
      syncRevealVisibility();
      loadResultsPanel();
      return;
    }
    if (digits) digits.textContent = formatCountdown(left);
  };

  tick();
  crownCountdownTimer = setInterval(tick, 1000);
}

function canAccessReveal() {
  return Boolean(state.submitted);
}

function syncHeroRevealLink() {
  const link = document.getElementById("hero-reveal-link");
  const meta = document.getElementById("hero-reveal-link-meta");
  if (!link || !meta) return;

  clearInterval(heroRevealTimer);
  heroRevealTimer = null;

  if (!canAccessReveal()) {
    link.hidden = true;
    return;
  }

  link.hidden = false;

  if (isRevealUnlocked()) {
    meta.textContent = "Open crowns →";
    return;
  }

  const tick = () => {
    const left = REVEAL_AT_MS - Date.now();
    if (left <= 0) {
      clearInterval(heroRevealTimer);
      heroRevealTimer = null;
      syncRevealVisibility();
      return;
    }
    meta.textContent = formatCountdown(left);
  };

  tick();
  heroRevealTimer = setInterval(tick, 1000);
}

function syncRevealVisibility() {
  const unlocked = isRevealUnlocked();
  const voted = canAccessReveal();
  document.body.classList.toggle("is-reveal-day", unlocked);

  document.querySelectorAll(".finale-results-link, [data-reveal-link]").forEach((el) => {
    el.hidden = !voted;
  });

  syncHeroRevealLink();

  if (!voted && isRevealPageOpen()) closeRevealPage();
}

function isRevealPageOpen() {
  const results = document.getElementById("results");
  return Boolean(results && !results.hidden);
}

function openRevealPage({ syncHash = true } = {}) {
  const results = document.getElementById("results");
  const app = document.getElementById("app");
  if (!results || !canAccessReveal()) return;

  results.hidden = false;
  document.body.classList.add("is-reveal-page", "is-crown-night");
  if (app && !document.body.classList.contains("is-locked")) {
    app.setAttribute("inert", "");
  }
  if (syncHash && window.location.hash !== "#results") {
    history.pushState(null, "", "#results");
  }
  loadResultsPanel();
  window.scrollTo(0, 0);
}

function closeRevealPage({ syncHash = true } = {}) {
  const results = document.getElementById("results");
  const app = document.getElementById("app");
  if (!results) return;

  results.hidden = true;
  document.body.classList.remove("is-reveal-page", "is-crown-night");
  clearCrownAdvance();
  stopCrownCountdown();
  if (app && !document.body.classList.contains("is-locked")) {
    app.removeAttribute("inert");
  }
  if (syncHash && window.location.hash === "#results") {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }
}

function syncRevealPageFromHash() {
  if (window.location.hash === "#results") openRevealPage({ syncHash: false });
  else if (isRevealPageOpen()) closeRevealPage({ syncHash: false });
}

function initials(name) {
  return name.slice(0, 2).toUpperCase();
}

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      voter: state.voter,
      email: state.email,
      votes: state.votes,
      submitted: state.submitted,
      ceremonyOpen: state.ceremonyOpen,
      awardOrder: state.awardOrder,
      step: state.step,
    })
  );
}

function shuffleIds(ids) {
  const next = [...ids];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function hasVoteProgress() {
  return !state.submitted && Object.keys(state.votes || {}).length > 0;
}

function reshuffleAwards() {
  state.awardOrder = shuffleIds(AWARDS.map((a) => a.id));
}

function ensureAwardOrder({ force = false } = {}) {
  const valid =
    Array.isArray(state.awardOrder) &&
    state.awardOrder.length === AWARDS.length &&
    AWARDS.every((a) => state.awardOrder.includes(a.id));

  if (force || !valid) {
    reshuffleAwards();
  }
}

function syncCeremonyLock() {
  const open = Boolean(state.ceremonyOpen);
  els.ceremony.classList.toggle("is-sealed", !open);
  const lock = document.getElementById("ceremony-lock");
  const content = document.getElementById("ceremony-content");
  if (lock) lock.hidden = open;
  if (content) {
    if (open) content.removeAttribute("inert");
    else content.setAttribute("inert", "");
  }
}

function openCeremony({ scroll = true } = {}) {
  // Fresh run each open unless mid-ballot — keeps order stable while voting.
  if (!hasVoteProgress()) {
    reshuffleAwards();
    if (!state.submitted) {
      state.votes = {};
      state.step = 1;
    }
  } else {
    ensureAwardOrder();
  }
  state.ceremonyOpen = true;
  syncStepFromVotes();
  saveState();
  syncCeremonyLock();
  renderCeremony();
  if (scroll) {
    els.ceremony.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function normalizeEmail(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function resolveVoterFromEmail(email) {
  return EMAIL_MAP[normalizeEmail(email)] || null;
}

function friendByName(name) {
  return FRIENDS.find((f) => f.name === name) || null;
}

function nominees() {
  return FRIENDS.filter((f) => f.name !== state.voter);
}

function orderedAwards() {
  ensureAwardOrder();
  const byId = Object.fromEntries(AWARDS.map((a) => [a.id, a]));
  return state.awardOrder.map((id) => byId[id]).filter(Boolean);
}

function regularAwards() {
  return orderedAwards();
}

function regularCount() {
  return regularAwards().length;
}

function summaryStep() {
  return regularCount() + 1;
}

function foyIntroStep() {
  return regularCount() + 2;
}

function foyVoteStep() {
  return regularCount() + 3;
}

function doneStep() {
  return regularCount() + 4;
}

function ceremonySteps() {
  return [...regularAwards(), FOY];
}

function currentAward() {
  if (state.step >= 1 && state.step <= regularCount()) {
    return regularAwards()[state.step - 1] || null;
  }
  return null;
}

function allRegularVoted() {
  return regularAwards().every((a) => Boolean(state.votes[a.id]));
}

function syncStepFromVotes() {
  if (state.submitted) {
    state.step = doneStep();
    return;
  }
  if (!state.voter) {
    state.step = 1;
    return;
  }

  const awards = regularAwards();
  const nextOpen = awards.findIndex((a) => !state.votes[a.id]);
  if (nextOpen !== -1) {
    state.step = nextOpen + 1;
    return;
  }

  // All 14 done
  if (!state.votes[FOY.id]) {
    // Keep user on summary / intro / FOY if already there
    if (
      state.step === summaryStep() ||
      state.step === foyIntroStep() ||
      state.step === foyVoteStep()
    ) {
      return;
    }
    state.step = summaryStep();
    return;
  }

  state.step = doneStep();
}

function renderRail() {
  const awards = regularAwards();
  els.railVoter.textContent = state.voter ? `Voting as ${state.voter}` : "Guest";

  const foyActive =
    state.step === foyIntroStep() ||
    state.step === foyVoteStep() ||
    state.step === summaryStep();
  const foyDone = Boolean(state.votes[FOY.id]);

  els.railDots.innerHTML = [
    ...awards.map((award, i) => {
      const n = i + 1;
      const done = Boolean(state.votes[award.id]);
      const active = state.step === n;
      return `<button type="button" class="dot${active ? " is-active" : ""}${done ? " is-done" : ""}" data-goto="${n}" aria-label="${award.title}"></button>`;
    }),
    `<button type="button" class="dot is-foy${foyActive ? " is-active" : ""}${foyDone ? " is-done" : ""}" data-goto="${foyDone ? foyVoteStep() : summaryStep()}" aria-label="Friend of the Year" ${allRegularVoted() ? "" : "disabled"}></button>`,
  ].join("");
}

function portrait(friend, { selected = false, action = "pick", awardId = "", epic = false, delay = 0 } = {}) {
  const cue = epic
    ? selected
      ? "Your FOY"
      : "Crown them"
    : selected
      ? "Crowned"
      : "Tap to crown";

  let media = `<span class="portrait-mark" aria-hidden="true">${initials(friend.name)}</span>`;
  if (friend.photo && epic) {
    media = `<img class="portrait-photo" src="${friend.photo}" alt="" loading="lazy" />`;
  } else if (friend.photo) {
    media = `<img class="portrait-corner" src="${friend.photo}" alt="" loading="lazy" />`;
  }

  return `
    <button
      type="button"
      class="portrait${selected ? " is-selected" : ""}${epic ? " portrait-epic" : ""}${epic && friend.photo ? " has-photo" : ""}"
      data-action="${action}"
      data-friend="${friend.name}"
      data-award="${awardId}"
      style="--hue: ${friend.hue}; --delay: ${delay}s"
      aria-pressed="${selected}"
    >
      <span class="portrait-glow" aria-hidden="true"></span>
      ${epic ? `<span class="portrait-ring" aria-hidden="true"></span>` : ""}
      ${media}
      <span class="portrait-name">${friend.name}</span>
      <span class="portrait-cue">${cue}</span>
    </button>
  `;
}

function renderPreFoySummary() {
  els.ceremony.dataset.mode = "summary";
  els.ceremony.style.setProperty("--stage-accent", "#1f6f6a");

  const awards = regularAwards();
  const reel = awards
    .map((award, i) => {
      const friend = friendByName(state.votes[award.id]);
      return `
        <li class="reel-item" style="animation-delay: ${i * 0.04}s">
          <span class="reel-award">${award.title}</span>
          <span class="reel-winner">
            ${
              friend?.photo
                ? `<img class="reel-avatar reel-avatar-photo" src="${friend.photo}" alt="" />`
                : `<span class="reel-avatar" style="background: hsl(${friend?.hue ?? 30} 48% 38%)">${initials(state.votes[award.id] || "?")}</span>`
            }
            ${state.votes[award.id]}
          </span>
        </li>
      `;
    })
    .join("");

  els.stage.innerHTML = `
    <div class="stage-panel stage-enter stage-finale-panel">
      <div class="stage-topline">
        <p class="stage-kicker">Checkpoint · ${awards.length} crowns locked</p>
        <button type="button" class="text-btn" data-action="back">← Back</button>
      </div>
      <h2 class="stage-title">Your roast so far</h2>
      <p class="stage-blurb">
        Review the ${awards.length} awards before the final crown. FOY is next — dinner on the line.
      </p>
      <ol class="trophy-reel">${reel}</ol>
      <div class="stage-nav stage-nav-row">
        <button type="button" class="btn btn-ghost" data-action="back">← Edit last</button>
        <button type="button" class="btn stage-cta" data-action="next">Continue to FOY →</button>
      </div>
    </div>
  `;
}

function renderFoyIntro() {
  els.ceremony.dataset.mode = "foy-intro";
  els.ceremony.style.setProperty("--stage-accent", "#e8b84a");

  els.stage.innerHTML = `
    <div class="stage-panel stage-enter foy-stage">
      <div class="foy-burst" aria-hidden="true"></div>
      <div class="stage-topline">
        <p class="stage-kicker foy-kicker">Intermission · Final act</p>
        <button type="button" class="text-btn" data-action="back">← Back</button>
      </div>
      <p class="foy-eyebrow">One crown. One dinner. One legend.</p>
      <h2 class="stage-title foy-title">
        <span class="foy-title-line">Friend of</span>
        <span class="foy-title-line foy-title-year">the Year</span>
      </h2>
      <p class="stage-blurb foy-blurb">
        Not a roast. This is the friend you’re willing to buy dinner for.
        Winner drops 27 December. Choose like the bill depends on it — because it does.
      </p>
      <div class="foy-prize-banner">
        <span class="foy-prize-tag">Grand prize</span>
        <span class="foy-prize-text">Dinner on the entire crew</span>
      </div>
      <div class="stage-nav">
        <button type="button" class="btn stage-cta foy-cta" data-action="next">Open the envelope →</button>
      </div>
    </div>
  `;
}

function renderFoy() {
  const award = FOY;
  const winner = state.votes[award.id];

  els.ceremony.dataset.mode = "foy";
  els.ceremony.style.setProperty("--stage-accent", award.accent);

  els.stage.innerHTML = `
    <div class="stage-panel stage-enter foy-stage">
      <div class="foy-burst" aria-hidden="true"></div>
      <div class="stage-topline">
        <p class="stage-kicker foy-kicker">Final award · Cast your FOY</p>
        <button type="button" class="text-btn" data-action="back">← Back</button>
      </div>
      <p class="foy-prompt">Who takes the crown?</p>
      <div class="portrait-grid portrait-grid-foy" role="group" aria-label="FOY nominees">
        ${nominees()
          .map((f, i) =>
            portrait(f, {
              selected: winner === f.name,
              action: "vote",
              awardId: award.id,
              epic: true,
              delay: i * 0.05,
            })
          )
          .join("")}
      </div>
      <div class="stage-nav">
        ${
          winner
            ? `<button type="button" class="btn stage-cta foy-cta" data-action="next">Lock FOY · ${winner} →</button>`
            : `<p class="stage-hint foy-hint">Choose carefully. This one ends with dinner.</p>`
        }
      </div>
    </div>
  `;
}

function renderAward() {
  const award = currentAward();
  if (!award) return renderDone();

  const index = state.step;
  const total = regularCount();
  const winner = state.votes[award.id];

  els.ceremony.dataset.mode = "award";
  els.ceremony.style.setProperty("--stage-accent", award.accent);

  els.stage.innerHTML = `
    <div class="stage-panel stage-enter">
      <div class="stage-topline">
        <p class="stage-kicker">Award ${String(index).padStart(2, "0")} / ${String(total).padStart(2, "0")}</p>
        <button type="button" class="text-btn" data-action="back" ${index <= 1 ? "disabled" : ""}>← Back</button>
      </div>
      <h2 class="stage-title">${award.title}</h2>
      <p class="stage-blurb">${award.blurb}</p>
      <div class="portrait-grid" role="group" aria-label="Nominees for ${award.title}">
        ${nominees()
          .map((f) =>
            portrait(f, {
              selected: winner === f.name,
              action: "vote",
              awardId: award.id,
            })
          )
          .join("")}
      </div>
      <div class="stage-nav">
        ${
          winner
            ? `<button type="button" class="btn stage-cta" data-action="next">Continue →</button>`
            : `<p class="stage-hint">Crown someone to continue.</p>`
        }
      </div>
    </div>
  `;
}

function awardCatalog() {
  return [...regularAwards(), FOY];
}

function renderDone() {
  els.ceremony.dataset.mode = state.submitted ? "locked" : "ready";
  els.ceremony.style.setProperty("--stage-accent", "#e8b84a");

  const steps = ceremonySteps().filter((award) => !award.isFoy);
  const foyFriend = friendByName(state.votes[FOY.id]);
  const reel = steps
    .map((award, i) => {
      const friend = FRIENDS.find((f) => f.name === state.votes[award.id]);
      return `
        <li class="reel-item" style="animation-delay: ${i * 0.06}s">
          <span class="reel-award">${award.title}</span>
          <span class="reel-winner">
            ${
              friend?.photo
                ? `<img class="reel-avatar reel-avatar-photo" src="${friend.photo}" alt="" />`
                : `<span class="reel-avatar" style="background: hsl(${friend?.hue ?? 30} 48% 38%)">${initials(state.votes[award.id] || "?")}</span>`
            }
            ${state.votes[award.id]}
          </span>
        </li>
      `;
    })
    .join("");

  const foyActions = state.submitted
    ? `<a class="btn stage-cta done-foy-seal" href="#results" data-reveal-link>Reveal day →</a>`
    : `<button type="button" class="btn stage-cta done-foy-seal" data-action="submit">Seal the ballot</button>
       <button type="button" class="text-btn done-foy-edit" data-action="back">← Edit last</button>`;

  const foyPortrait = foyFriend
    ? `
      <aside class="done-foy" aria-label="Friend of the Year · ${foyFriend.name}">
        <p class="done-foy-kicker">Your FOY pick</p>
        <div class="done-foy-frame">
          ${
            foyFriend.photo
              ? `<img class="done-foy-photo" src="${foyFriend.photo}" alt="${foyFriend.name}" />`
              : `<span class="done-foy-fallback" style="--hue: ${foyFriend.hue}">${initials(foyFriend.name)}</span>`
          }
        </div>
        <p class="done-foy-name">${foyFriend.name}</p>
        <p class="done-foy-note">Dinner on the crew · 27 Dec</p>
        <p class="stage-seal-status" id="seal-status" hidden></p>
        <div class="done-foy-actions">
          ${foyActions}
        </div>
      </aside>
    `
    : "";

  const fallbackActions = !foyFriend
    ? state.submitted
      ? `<div class="stage-nav stage-nav-row">
          <a class="btn stage-cta" href="#results" data-reveal-link>Reveal day →</a>
        </div>`
      : `<div class="stage-nav stage-nav-row">
          <button type="button" class="btn btn-ghost" data-action="back">← Edit last</button>
          <button type="button" class="btn stage-cta" data-action="submit">Seal the ballot</button>
        </div>
        <p class="stage-seal-status" id="seal-status" hidden></p>`
    : "";

  els.stage.innerHTML = `
    <div class="stage-panel stage-enter stage-finale-panel done-layout">
      <div class="done-main">
        <p class="stage-kicker">${state.submitted ? "Ballot sealed" : "Curtain call"}</p>
        <h2 class="stage-title">${state.submitted ? `Locked · ${state.voter}` : "Your night of truth"}</h2>
        <p class="stage-blurb">
          ${
            state.submitted
              ? "These crowns are sealed in the vault. Official winners unlock 27 December — FOY gets dinner on the crew."
              : "Review the crowns, then seal the ballot to the vault. Reveal day: 27 December."
          }
        </p>
        <div class="done-split${foyFriend ? " has-foy" : ""}">
          <ol class="trophy-reel">${reel}</ol>
          ${foyPortrait}
        </div>
        ${fallbackActions}
      </div>
    </div>
  `;
}

async function syncRemoteBallot() {
  if (!window.FoyApi?.isConfigured() || !state.email) return false;
  try {
    const sealed = await window.FoyApi.hasBallot(state.email);
    if (sealed) {
      state.submitted = true;
      state.step = doneStep();
      saveState();
      return true;
    }
  } catch (err) {
    console.warn("Ballot sync failed", err);
  }
  return false;
}

async function sealBallotToVault() {
  if (!window.FoyApi?.isConfigured()) {
    throw new Error("Supabase is not configured yet. Add url + anonKey in config.js");
  }
  if (!state.email || !state.voter) {
    throw new Error("Missing voter identity");
  }
  const required = awardCatalog();
  for (const award of required) {
    if (!state.votes[award.id]) {
      throw new Error(`Missing vote for ${award.title}`);
    }
  }
  await window.FoyApi.insertBallot({
    email: state.email,
    voter: state.voter,
    votes: state.votes,
  });
}

function setSealStatus(message, tone = "info") {
  const el = document.getElementById("seal-status");
  if (!el) return;
  el.hidden = !message;
  el.textContent = message || "";
  el.dataset.tone = tone;
}

/** Fixed award order for crown night (not the voter's shuffle). */
function crownCatalog() {
  return [...AWARDS, FOY];
}

let crownPayload = null;
let crownQueue = [];
let crownIndex = 0;
let crownAdvanceTimer = null;
let crownWired = false;
let crownFoyIntroShown = false;
const CROWN_REVIEW_MS = 6500;
const CROWN_FOY_REVIEW_MS = 9000;
const CROWN_FOY_INTRO_MS = 7000;

function crownEls() {
  return {
    root: document.getElementById("results"),
    landing: document.getElementById("crown-landing"),
    lede: document.getElementById("crown-landing-lede"),
    actions: document.getElementById("crown-landing-actions"),
    meta: document.getElementById("crown-landing-meta"),
    start: document.getElementById("crown-start"),
    stage: document.getElementById("crown-stage"),
    curtain: document.getElementById("crown-curtain"),
    reel: document.getElementById("crown-curtain-reel"),
    replay: document.getElementById("crown-replay"),
  };
}

function setCrownView(view) {
  const { root, landing, stage, curtain } = crownEls();
  if (!root) return;
  root.dataset.crownView = view;
  if (!root.hidden) document.body.classList.add("is-crown-night");
  if (landing) landing.hidden = view !== "landing" && view !== "locked";
  if (stage) stage.hidden = view !== "stage";
  if (curtain) curtain.hidden = view !== "curtain";
}

function clearCrownAdvance() {
  clearTimeout(crownAdvanceTimer);
  crownAdvanceTimer = null;
}

function winnerEntry(awardId) {
  return crownPayload?.winners?.[awardId] || null;
}

function renderCrownPortrait(leaders) {
  if (!leaders?.length) {
    return `<div class="crown-portrait is-empty"><span>?</span></div>`;
  }
  if (leaders.length > 1) {
    return `
      <div class="crown-portrait is-tie">
        ${leaders
          .slice(0, 3)
          .map((l) => {
            const f = friendByName(l.name);
            return f?.photo
              ? `<img src="${f.photo}" alt="" />`
              : `<span class="crown-portrait-fallback" style="--hue:${f?.hue ?? 30}">${initials(l.name)}</span>`;
          })
          .join("")}
      </div>
    `;
  }
  const f = friendByName(leaders[0].name);
  if (f?.photo) {
    return `<div class="crown-portrait"><img src="${f.photo}" alt="${f.name}" /></div>`;
  }
  return `
    <div class="crown-portrait">
      <span class="crown-portrait-fallback" style="--hue:${f?.hue ?? 30}">${initials(leaders[0].name)}</span>
    </div>
  `;
}

function renderCrownCard(award, index, total) {
  const entry = winnerEntry(award.id);
  const leaders = entry?.leaders || [];
  const names = leaders.map((l) => l.name).join(" · ") || "No votes";
  const votes = entry?.votes ?? 0;
  const epic = Boolean(award.isFoy);
  const progress = `${index + 1} / ${total}`;

  return `
    <article class="crown-card${epic ? " is-foy" : ""}" data-crown-card>
      <div class="crown-card-burst" aria-hidden="true"></div>
      <p class="crown-card-progress">${progress}</p>
      <p class="crown-card-kicker">${epic ? "The grand prize" : "And the award goes to"}</p>
      <p class="crown-card-award">${award.title}${entry?.tie ? " · tie" : ""}</p>
      ${renderCrownPortrait(leaders)}
      <h2 class="crown-card-name">${names}</h2>
      ${
        epic
          ? `<p class="crown-card-script">Dinner on the crew. They eat free.</p>`
          : `<p class="crown-card-votes">${votes} ${votes === 1 ? "vote" : "votes"} sealed</p>`
      }
      <p class="crown-card-skip">Tap to continue</p>
    </article>
  `;
}

function renderCrownFoyIntro() {
  return `
    <article class="crown-card is-foy is-foy-intro" data-crown-card data-crown-foy-intro>
      <div class="crown-card-burst" aria-hidden="true"></div>
      <p class="crown-card-progress">Final award</p>
      <p class="crown-card-kicker">Intermission · One last crown</p>
      <p class="crown-card-award">Friend of the Year</p>
      <p class="crown-card-script">Not a roast. The friend you’re willing to buy dinner for.</p>
      <p class="crown-card-votes">Winner eats free. The circle pays.</p>
      <p class="crown-card-skip">Tap to reveal FOY</p>
    </article>
  `;
}

function bindCrownAdvance(stage, onAdvance, delayMs) {
  clearCrownAdvance();
  stage.onclick = (e) => {
    if (e.target.closest("a, button")) return;
    onAdvance();
  };
  crownAdvanceTimer = setTimeout(onAdvance, delayMs);
}

function showCrownFoyIntro(index) {
  const { stage } = crownEls();
  if (!stage) return;

  clearCrownAdvance();
  crownIndex = index;
  crownFoyIntroShown = true;
  setCrownView("stage");
  stage.innerHTML = renderCrownFoyIntro();

  const card = stage.querySelector("[data-crown-card]");
  requestAnimationFrame(() => card?.classList.add("is-in"));

  const advance = () => {
    if (crownIndex !== index) return;
    clearCrownAdvance();
    card?.classList.remove("is-in");
    card?.classList.add("is-out");
    setTimeout(() => showCrownCard(index), 320);
  };

  bindCrownAdvance(stage, advance, CROWN_FOY_INTRO_MS);
}

function showCrownCard(index) {
  const { stage } = crownEls();
  if (!stage || !crownQueue.length) return;

  clearCrownAdvance();
  crownIndex = index;
  const award = crownQueue[index];
  const epic = Boolean(award.isFoy);

  if (epic && !crownFoyIntroShown) {
    showCrownFoyIntro(index);
    return;
  }

  setCrownView("stage");
  stage.innerHTML = renderCrownCard(award, index, crownQueue.length);

  const card = stage.querySelector("[data-crown-card]");
  requestAnimationFrame(() => card?.classList.add("is-in"));

  const advance = () => {
    if (crownIndex !== index) return;
    goNextCrown();
  };

  bindCrownAdvance(stage, advance, epic ? CROWN_FOY_REVIEW_MS : CROWN_REVIEW_MS);
}

function goNextCrown() {
  clearCrownAdvance();
  const { stage } = crownEls();
  const card = stage?.querySelector("[data-crown-card]");
  if (card) {
    card.classList.remove("is-in");
    card.classList.add("is-out");
  }

  const next = crownIndex + 1;
  setTimeout(() => {
    if (next >= crownQueue.length) {
      showCrownCurtain();
      return;
    }
    showCrownCard(next);
  }, 320);
}

function showCrownCurtain() {
  const { reel } = crownEls();
  setCrownView("curtain");
  if (!reel) return;

  const curtainOrder = [
    ...crownQueue.filter((award) => award.isFoy),
    ...crownQueue.filter((award) => !award.isFoy),
  ];

  reel.innerHTML = curtainOrder
    .map((award) => {
      const entry = winnerEntry(award.id);
      const leaders = entry?.leaders || [];
      const names = leaders.map((l) => l.name).join(" · ") || "—";
      const friend = leaders.length === 1 ? friendByName(leaders[0].name) : null;
      return `
        <li class="crown-curtain-item${award.isFoy ? " is-foy" : ""}">
          <span class="crown-curtain-award">${award.isFoy ? "Friend of the Year" : award.title}</span>
          <span class="crown-curtain-winner">
            ${
              friend?.photo
                ? `<img class="crown-curtain-avatar" src="${friend.photo}" alt="" />`
                : leaders.length === 1
                  ? `<span class="crown-curtain-avatar is-fallback" style="--hue:${friend?.hue ?? 30}">${initials(names)}</span>`
                  : ""
            }
            ${names}
          </span>
        </li>
      `;
    })
    .join("");
}

function startCrownSequence() {
  if (!crownPayload?.unlocked) return;
  crownQueue = crownCatalog();
  crownIndex = 0;
  crownFoyIntroShown = false;
  showCrownCard(0);
}

function wireCrownNight() {
  if (crownWired) return;
  crownWired = true;
  const { start, replay } = crownEls();
  start?.addEventListener("click", startCrownSequence);
  replay?.addEventListener("click", startCrownSequence);
  document.querySelectorAll("[data-close-reveal]").forEach((el) => {
    el.addEventListener("click", () => closeRevealPage());
  });
}

function renderCrownLanding(payload) {
  const { lede, actions, meta, start } = crownEls();
  const countdown = document.getElementById("crown-countdown");
  const count = payload?.ballot_count ?? 0;

  if (!payload?.unlocked) {
    setCrownView("locked");
    if (lede) {
      lede.textContent =
        count > 0
          ? `${count} ${count === 1 ? "ballot" : "ballots"} sealed. Crowns unlock 27 December.`
          : "Ballots stay sealed. Crowns unlock 27 December.";
    }
    if (actions) actions.hidden = true;
    if (meta) meta.hidden = true;
    startCrownCountdown();
    return;
  }

  stopCrownCountdown();
  if (countdown) countdown.hidden = true;
  setCrownView("landing");
  if (lede) {
    lede.textContent = "Fourteen awards. One Friend of the Year. Every crown, from the vault.";
  }
  if (actions) actions.hidden = false;
  if (meta) {
    meta.hidden = false;
    meta.textContent = `${count} ${count === 1 ? "ballot" : "ballots"} in the vault`;
  }
  if (start) start.disabled = false;
}

async function loadResultsPanel() {
  const { root, lede, actions } = crownEls();
  if (!root || root.hidden) return;

  wireCrownNight();
  syncRevealVisibility();
  clearCrownAdvance();

  const countdown = document.getElementById("crown-countdown");

  if (!isRevealUnlocked()) {
    setCrownView("locked");
    if (lede) lede.textContent = "Crowns unlock 27 December.";
    if (actions) actions.hidden = true;
    if (document.getElementById("crown-landing-meta")) {
      document.getElementById("crown-landing-meta").hidden = true;
    }
    startCrownCountdown();
    return;
  }

  stopCrownCountdown();
  if (countdown) countdown.hidden = true;

  if (!window.FoyApi?.isConfigured()) {
    setCrownView("locked");
    if (lede) {
      lede.textContent = "Vault not connected yet. Add your Supabase URL and anon key in config.js.";
    }
    if (actions) actions.hidden = true;
    return;
  }

  setCrownView("landing");
  if (lede) lede.textContent = "Checking the vault…";
  if (actions) actions.hidden = true;

  try {
    crownPayload = await window.FoyApi.getReveal();
    renderCrownLanding(crownPayload);
  } catch (err) {
    setCrownView("locked");
    if (lede) {
      lede.textContent = `Couldn’t reach the vault. ${err.message || "Try again soon."}`;
    }
    if (actions) actions.hidden = true;
  }
}

function renderCeremony() {
  renderRail();

  if (!state.voter) {
    els.stage.innerHTML = `
      <div class="stage-panel stage-enter">
        <p class="stage-kicker">Locked</p>
        <h2 class="stage-title">Sign in with email</h2>
        <p class="stage-blurb">Refresh and enter your circle email to vote.</p>
      </div>
    `;
    return;
  }

  if (state.step >= doneStep()) renderDone();
  else if (state.step === foyVoteStep()) renderFoy();
  else if (state.step === foyIntroStep()) renderFoyIntro();
  else if (state.step === summaryStep()) renderPreFoySummary();
  else if (state.step >= 1 && state.step <= regularCount()) renderAward();
  else renderPreFoySummary();
}

function hideReveal() {
  clearTimeout(revealTimer);
  revealTimer = null;
  els.reveal.hidden = true;
  els.reveal.classList.remove("is-in", "is-out", "is-foy-reveal");
  els.ceremony.classList.remove("is-revealing");
  if (els.revealPhoto) {
    els.revealPhoto.removeAttribute("src");
    els.revealPhoto.alt = "";
    els.revealPhoto.hidden = true;
  }
}

function showReveal(friendName, awardTitle, { epic = false } = {}) {
  return new Promise((resolve) => {
    hideReveal();

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      els.reveal.classList.remove("is-in", "is-foy-reveal");
      els.reveal.classList.add("is-out");
      clearTimeout(revealTimer);
      revealTimer = setTimeout(() => {
        hideReveal();
        resolve();
      }, 280);
    };

    const friend = friendByName(friendName);
    els.reveal.querySelector(".reveal-kicker").textContent = epic
      ? "Friend of the Year goes to"
      : "And the award goes to";
    if (friend?.photo) {
      els.revealPhoto.src = friend.photo;
      els.revealPhoto.alt = friend.name;
      els.revealPhoto.hidden = false;
    } else {
      els.revealPhoto.removeAttribute("src");
      els.revealPhoto.alt = "";
      els.revealPhoto.hidden = true;
    }
    els.revealName.textContent = friendName;
    els.revealAward.textContent = epic
      ? "Dinner on the crew · Reveal 27 December"
      : awardTitle;
    els.reveal.hidden = false;
    els.reveal.classList.remove("is-out");
    els.reveal.classList.add("is-in");
    els.reveal.classList.toggle("is-foy-reveal", epic);
    els.ceremony.classList.add("is-revealing");

    els.reveal.onclick = finish;
    revealTimer = setTimeout(finish, epic ? 1800 : 1400);
  });
}

function clearVotesFromStep(stepNumber) {
  if (stepNumber <= regularCount()) {
    const awards = regularAwards();
    for (let i = Math.max(1, stepNumber) - 1; i < awards.length; i += 1) {
      delete state.votes[awards[i].id];
    }
    delete state.votes[FOY.id];
  } else {
    delete state.votes[FOY.id];
  }
  state.submitted = false;
}

function goToStep(n) {
  if (!state.voter || state.submitted) return;

  if (n >= 1 && n <= regularCount()) {
    const awards = regularAwards();
    const firstOpen = awards.findIndex((a) => !state.votes[a.id]);
    const allowed = firstOpen === -1 ? regularCount() : firstOpen + 1;
    if (n > allowed && !state.votes[awards[n - 1]?.id]) return;
    // Going backward re-opens that award so the same person can be picked again.
    if (n < state.step || state.votes[awards[n - 1]?.id]) {
      clearVotesFromStep(n);
    }
    state.step = n;
  } else if (n >= summaryStep() && n <= foyVoteStep()) {
    if (!allRegularVoted()) return;
    if (n < state.step || (n === foyVoteStep() && state.votes[FOY.id])) {
      clearVotesFromStep(n);
    }
    state.step = n;
  } else if (n >= doneStep() && state.votes[FOY.id]) {
    state.step = doneStep();
  } else {
    return;
  }
  saveState();
  renderCeremony();
}

els.stage.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === "vote") {
    if (state.submitted) return;
    const awardId = btn.dataset.award;
    const friend = btn.dataset.friend;
    const award =
      awardId === FOY.id ? FOY : regularAwards().find((a) => a.id === awardId);
    if (!award || friend === state.voter) return;

    const changing = state.votes[awardId] !== friend;
    state.votes[awardId] = friend;
    // Clear later awards if this pick changed — ballot from here is open again.
    if (changing) {
      if (award.isFoy) {
        state.submitted = false;
      } else {
        const awards = regularAwards();
        const idx = awards.findIndex((a) => a.id === awardId);
        for (let i = idx + 1; i < awards.length; i += 1) {
          delete state.votes[awards[i].id];
        }
        delete state.votes[FOY.id];
        state.submitted = false;
      }
    }
    saveState();
    renderCeremony();

    await showReveal(friend, award.title, { epic: Boolean(award.isFoy) });
    if (award.isFoy) {
      state.step = doneStep();
    } else if (state.step >= regularCount()) {
      state.step = summaryStep();
    } else {
      state.step += 1;
    }
    saveState();
    renderCeremony();
    return;
  }

  if (action === "next") {
    if (state.step === summaryStep()) {
      state.step = foyIntroStep();
    } else if (state.step === foyIntroStep()) {
      state.step = foyVoteStep();
    } else if (state.step === foyVoteStep() && state.votes[FOY.id]) {
      state.step = doneStep();
    } else if (state.step >= 1 && state.step < regularCount()) {
      state.step += 1;
    } else if (state.step === regularCount() && state.votes[currentAward()?.id]) {
      state.step = summaryStep();
    }
    saveState();
    renderCeremony();
    return;
  }

  if (action === "back") {
    if (state.step >= doneStep()) {
      state.step = foyVoteStep();
      clearVotesFromStep(state.step);
    } else if (state.step === foyVoteStep()) {
      state.step = foyIntroStep();
      clearVotesFromStep(state.step);
    } else if (state.step === foyIntroStep()) {
      state.step = summaryStep();
    } else if (state.step === summaryStep()) {
      state.step = regularCount();
      clearVotesFromStep(state.step);
    } else if (state.step > 1) {
      state.step -= 1;
      clearVotesFromStep(state.step);
    }
    saveState();
    renderCeremony();
    return;
  }

  if (action === "submit") {
    const submitBtn = btn;
    submitBtn.disabled = true;
    setSealStatus("Sealing ballot to the vault…", "info");
    try {
      await sealBallotToVault();
      state.submitted = true;
      state.step = doneStep();
      saveState();
      renderCeremony();
      syncRevealVisibility();
      setSealStatus("Sealed in the vault. Reveal unlocks 27 December.", "ok");
    } catch (err) {
      const already =
        err.status === 409 ||
        /duplicate|unique/i.test(String(err.message || ""));
      if (already) {
        state.submitted = true;
        state.step = doneStep();
        saveState();
        renderCeremony();
        syncRevealVisibility();
        setSealStatus("This email already sealed a ballot.", "ok");
      } else {
        submitBtn.disabled = false;
        setSealStatus(err.message || "Seal failed. Try again.", "error");
      }
    }
    return;
  }

});

els.railDots.addEventListener("click", (e) => {
  const dot = e.target.closest("[data-goto]");
  if (!dot || dot.disabled) return;
  goToStep(Number(dot.dataset.goto));
});

function termsAccepted() {
  try {
    return localStorage.getItem(TERMS_KEY) === "accepted";
  } catch {
    return false;
  }
}

function syncGateEmail() {
  const email = normalizeEmail(els.gateEmail.value);
  const voter = resolveVoterFromEmail(email);
  const looksLikeEmail = email.includes("@") && email.includes(".");
  els.gateEmailContinue.disabled = !looksLikeEmail;
  els.gateEmailError.hidden = true;
  els.gateEmailHint.textContent = looksLikeEmail
    ? "Continue to terms."
    : "Use your mapped circle email.";
  return voter;
}

function syncGateStep1() {
  const ready = els.termAlone.checked && els.termChipin.checked;
  els.gateEnter.disabled = !ready;
  els.gateHint.textContent = ready
    ? "Ready — tap Enter FOY."
    : "Check both boxes to continue.";
}

function syncGateStep2() {
  const ready = els.termChipinAgain.checked;
  els.gateConfirm.disabled = !ready;
  els.gateHint2.textContent = ready
    ? "Last step. Confirm to open FOY."
    : "Check the box to unlock the page.";
}

function showGatePanel(panel) {
  els.gateStepEmail.hidden = panel !== "email";
  els.gateStep1.hidden = panel !== "terms1";
  els.gateStep2.hidden = panel !== "terms2";
  els.gate.dataset.step = panel;

  const active =
    panel === "email"
      ? els.gateStepEmail
      : panel === "terms1"
        ? els.gateStep1
        : els.gateStep2;
  active.classList.remove("stage-enter");
  void active.offsetWidth;
  active.classList.add("stage-enter");
}

function showGateTerms1() {
  els.gateVoterName.textContent = state.voter || "friend";
  els.termAlone.checked = false;
  els.termChipin.checked = false;
  syncGateStep1();
  showGatePanel("terms1");
}

function showGateStep2() {
  els.termChipinAgain.checked = false;
  syncGateStep2();
  showGatePanel("terms2");
}

function jumpToHeroLanding() {
  const hash = window.location.hash;
  if (hash === "#results") {
    if (!canAccessReveal()) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  } else if (hash) {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
}

async function prepareAppSession() {
  hideReveal();
  // New land = new random award order (unless mid-ballot).
  if (!hasVoteProgress()) reshuffleAwards();
  else ensureAwardOrder();
  await syncRemoteBallot();
  syncStepFromVotes();
  if (state.submitted) state.step = doneStep();
  if (state.step < 1) state.step = 1;
  // Always land on hero with voting sealed until they click to open.
  state.ceremonyOpen = false;
  saveState();
  syncCeremonyLock();
  syncRevealVisibility();
  renderCeremony();
  jumpToHeroLanding();
}

function revealAppShell() {
  jumpToHeroLanding();
  document.body.classList.remove("is-locked");
  els.gate.hidden = true;
  els.app.removeAttribute("inert");
  requestAnimationFrame(() => {
    jumpToHeroLanding();
    syncRevealPageFromHash();
  });
}

async function unlockApp() {
  // Stay locked until session is ready so we don't flash the vote section.
  await prepareAppSession();
  revealAppShell();
}

function sessionReady() {
  return termsAccepted() && Boolean(state.voter) && Boolean(state.email);
}

document.addEventListener("click", (e) => {
  const opener = e.target.closest("#ceremony-lock [data-open-ceremony]");
  if (!opener) return;
  openCeremony({ scroll: true });
});

async function initGate() {
  if (sessionReady()) {
    document.body.classList.add("is-locked");
    els.gate.hidden = true;
    els.app.setAttribute("inert", "");
    await prepareAppSession();
    revealAppShell();
    return;
  }

  document.body.classList.add("is-locked");
  els.gate.hidden = false;
  els.app.setAttribute("inert", "");
  showGatePanel("email");
  syncGateEmail();

  els.gateEmail.addEventListener("input", syncGateEmail);
  els.gateEmail.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      els.gateEmailContinue.click();
    }
  });

  els.gateEmailContinue.addEventListener("click", () => {
    const email = normalizeEmail(els.gateEmail.value);
    const voter = resolveVoterFromEmail(email);
    if (!voter) {
      els.gateEmailError.hidden = false;
      els.gateEmailError.textContent = "That email isn’t in the circle.";
      els.gateEmailContinue.disabled = true;
      return;
    }

    if (state.voter && state.voter !== voter) {
      state.votes = {};
      state.submitted = false;
      state.step = 1;
    }

    state.email = email;
    state.voter = voter;
    saveState();
    showGateTerms1();
  });

  els.termAlone.addEventListener("change", syncGateStep1);
  els.termChipin.addEventListener("change", syncGateStep1);
  els.termChipinAgain.addEventListener("change", syncGateStep2);

  els.gateEnter.addEventListener("click", () => {
    if (els.gateEnter.disabled) return;
    showGateStep2();
  });

  els.gateConfirm.addEventListener("click", () => {
    if (els.gateConfirm.disabled) return;
    try {
      localStorage.setItem(TERMS_KEY, "accepted");
    } catch {
      /* ignore */
    }
    unlockApp();
  });
}

initGate();

/** Eye-center FOY by ink center-of-mass (not geometric box center). */
function initHeroType() {
  const hero = document.getElementById("top");
  if (!hero) return;

  let revealed = false;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    hero.classList.add("is-type-ready");
  };

  const fonts = document.fonts;
  const finish = () => requestAnimationFrame(reveal);

  if (!fonts || !fonts.ready) {
    finish();
  } else {
    Promise.all([
      fonts.load('700 40vw "Lust Display"'),
      fonts.load('400 5.5vw "Great Vibes"'),
      fonts.ready,
    ])
      .catch(() => {})
      .finally(finish);

    setTimeout(finish, 1200);
  }
}
initHeroType();

syncRevealVisibility();
syncRevealPageFromHash();

window.addEventListener("hashchange", () => {
  syncRevealPageFromHash();
});

document.addEventListener("click", (e) => {
  const revealLink = e.target.closest('a[href="#results"], [data-reveal-link]');
  if (!revealLink) return;
  e.preventDefault();
  if (!canAccessReveal()) return;
  openRevealPage();
});

