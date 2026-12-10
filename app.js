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
const REVEAL_DATE = "2026-12-27";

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

function syncRevealVisibility() {
  const unlocked = isRevealUnlocked();
  document.body.classList.toggle("is-reveal-day", unlocked);

  const results = document.getElementById("results");
  if (results) results.hidden = !unlocked;

  document.querySelectorAll(".finale-results-link, [data-reveal-link]").forEach((el) => {
    el.hidden = !unlocked;
  });

  if (!unlocked && window.location.hash === "#results") {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }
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
      </aside>
    `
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
        <p class="stage-seal-status" id="seal-status" hidden></p>
        <div class="done-split${foyFriend ? " has-foy" : ""}">
          <ol class="trophy-reel">${reel}</ol>
          ${foyPortrait}
        </div>
        ${
          state.submitted
            ? isRevealUnlocked()
              ? `<div class="stage-nav stage-nav-row">
                  <a class="btn stage-cta" href="#results" data-reveal-link>See the reveal →</a>
                </div>`
              : `<div class="stage-nav stage-nav-row">
                  <p class="announce-chip">Reveal unlocks 27 December</p>
                </div>`
            : `<div class="stage-nav stage-nav-row">
                <button type="button" class="btn btn-ghost" data-action="back">← Edit last</button>
                <button type="button" class="btn stage-cta" data-action="submit">Seal the ballot</button>
              </div>`
        }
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

function renderResultsLocked(payload) {
  const count = payload?.ballot_count ?? 0;
  return `
    <div class="results-locked">
      <p class="announce-chip">Locked until 27 December</p>
      <p class="results-copy">
        Ballots stay sealed. ${count} ${count === 1 ? "vote" : "votes"} in the vault so far.
        Come back on 27 December for the crowns.
      </p>
    </div>
  `;
}

function renderResultsWinners(payload) {
  const winners = payload?.winners || {};
  const catalog = awardCatalog();
  const items = catalog
    .map((award) => {
      const entry = winners[award.id];
      if (!entry) {
        return `
          <li class="results-item${award.isFoy ? " is-foy" : ""}">
            <span class="results-award">${award.title}</span>
            <span class="results-winner">No votes</span>
          </li>
        `;
      }
      const leaders = entry.leaders || [];
      const names = leaders.map((l) => l.name).join(" · ");
      const friend = leaders.length === 1 ? friendByName(leaders[0].name) : null;
      const votes = entry.votes;
      return `
        <li class="results-item${award.isFoy ? " is-foy" : ""}">
          <span class="results-award">${award.title}${entry.tie ? " · tie" : ""}</span>
          <span class="results-winner">
            ${
              friend?.photo
                ? `<img class="reel-avatar reel-avatar-photo" src="${friend.photo}" alt="" />`
                : leaders.length === 1
                  ? `<span class="reel-avatar" style="background: hsl(${friend?.hue ?? 30} 48% 38%)">${initials(names)}</span>`
                  : ""
            }
            ${names}
            <span class="results-votes">${votes} ${votes === 1 ? "vote" : "votes"}</span>
          </span>
        </li>
      `;
    })
    .join("");

  return `
    <p class="announce-chip">Unlocked · ${payload.ballot_count || 0} ballots</p>
    <ol class="results-reel">${items}</ol>
  `;
}

async function loadResultsPanel() {
  const panel = document.getElementById("results-panel");
  if (!panel) return;

  syncRevealVisibility();
  if (!isRevealUnlocked()) {
    panel.innerHTML = "";
    return;
  }

  if (!window.FoyApi?.isConfigured()) {
    panel.innerHTML = `
      <div class="results-locked">
        <p class="results-copy">Vault not connected yet. Add your Supabase URL and anon key in <code>config.js</code>.</p>
      </div>
    `;
    return;
  }

  panel.innerHTML = `<p class="results-loading">Checking the vault…</p>`;
  try {
    const payload = await window.FoyApi.getReveal();
    panel.innerHTML = payload?.unlocked
      ? renderResultsWinners(payload)
      : renderResultsLocked(payload);
  } catch (err) {
    panel.innerHTML = `
      <div class="results-locked">
        <p class="results-copy">Couldn’t reach the vault. ${err.message || "Try again soon."}</p>
      </div>
    `;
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

async function unlockApp() {
  document.body.classList.remove("is-locked");
  els.gate.hidden = true;
  els.app.removeAttribute("inert");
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
  loadResultsPanel();

  if (window.location.hash && !(isRevealUnlocked() && window.location.hash === "#results")) {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  window.scrollTo(0, 0);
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
    document.body.classList.remove("is-locked");
    els.gate.hidden = true;
    els.app.removeAttribute("inert");
    hideReveal();
    if (!hasVoteProgress()) reshuffleAwards();
    else ensureAwardOrder();
    await syncRemoteBallot();
    syncStepFromVotes();
    if (state.submitted) state.step = doneStep();
    if (state.step < 1) state.step = 1;
    // Keep votes, but always seal until they click open.
    state.ceremonyOpen = false;
    saveState();
    syncCeremonyLock();
    syncRevealVisibility();
    renderCeremony();
    loadResultsPanel();
    if (window.location.hash && !(isRevealUnlocked() && window.location.hash === "#results")) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    window.scrollTo(0, 0);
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

window.addEventListener("hashchange", () => {
  if (!isRevealUnlocked()) {
    if (window.location.hash === "#results") {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    return;
  }
  if (window.location.hash === "#results") loadResultsPanel();
});

