const TODAY_KEY = "stoa.today";
const KEPT_KEY = "stoa.kept";
const VIEWS = ["today", "consult", "kept"];
const STEP_ORDER = ["feeling", "topic", "control"];
const STEP_PROMPTS = {
  feeling: "How are you feeling?",
  topic: "What is it about?",
  control: "How much of it is in your control?"
};
/* Feeling outranks control and topic together, then control outranks topic. */
const SCORE = { feeling: 4, control: 2, topic: 1 };

const state = {
  deck: null,
  error: "",
  view: "today",
  face: "front",
  today: { id: null, date: "" },
  kept: [],
  keptOpenId: null,
  consult: freshConsult()
};

function freshConsult() {
  return {
    step: 0,
    answers: { feeling: null, topic: null, control: null },
    ranked: [],
    shown: 0
  };
}

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Private mode and full storage should not break the page. */
  }
}

function loadKept() {
  const saved = readJson(KEPT_KEY);
  if (!Array.isArray(saved)) return [];
  return saved.filter((id) => typeof id === "string");
}

function localDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/* Round, not floor: a DST day is 23 or 25 hours, and floor would skip a date. */
function daysSinceStart(date) {
  const start = new Date(2026, 0, 1);
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((day - start) / 86400000);
}

function roman(number) {
  const pairs = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"],
    [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
    [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]
  ];
  let rest = number;
  let out = "";
  if (!Number.isInteger(rest) || rest < 1) return "";
  for (const [value, glyph] of pairs) {
    while (rest >= value) {
      out += glyph;
      rest -= value;
    }
  }
  return out;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function capitalise(value) {
  const text = String(value);
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

function cards() {
  const list = state.deck && state.deck.cards;
  return Array.isArray(list) ? list : [];
}

function getCard(id) {
  return cards().find((card) => card.id === id) || null;
}

function cardForDate(date) {
  const list = cards();
  if (!list.length) return null;
  const index = ((daysSinceStart(date) % list.length) + list.length) % list.length;
  return list[index];
}

function resolveToday() {
  const today = localDateString(new Date());
  const card = cardForDate(new Date());
  state.today = { id: card ? card.id : null, date: today };
  if (card) writeJson(TODAY_KEY, state.today);
}

function optionLabel(key, value) {
  const labels = state.deck && state.deck.labels;
  if (key === "control" && labels && labels[value]) return labels[value];
  return capitalise(value);
}

function consultSteps() {
  const options = (state.deck && state.deck.options) || {};
  return STEP_ORDER
    .filter((key) => Array.isArray(options[key]) && options[key].length)
    .map((key) => ({ key, prompt: STEP_PROMPTS[key], options: options[key] }));
}

function scoreCard(card, answers) {
  const tags = card.tags || {};
  let score = 0;
  for (const key of Object.keys(SCORE)) {
    const have = tags[key];
    if (Array.isArray(have) && have.includes(answers[key])) score += SCORE[key];
  }
  return score;
}

function rankCards() {
  return cards()
    .map((card, index) => ({
      id: card.id,
      index,
      score: scoreCard(card, state.consult.answers),
      /* On a tie, a card written for fewer topics fits more closely. */
      breadth: ((card.tags && card.tags.topic) || []).length
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.breadth - b.breadth || a.index - b.index)
    .map((item) => item.id);
}

function coinMarkup(card) {
  const coin = card.coin || {};
  const name = coin.name || "";
  if (typeof coin.image === "string" && coin.image) {
    const alt = coin.subject ? `${name}: ${coin.subject}` : name;
    return `<img class="coin" src="${escapeHtml(coin.image)}" alt="${escapeHtml(alt)}" width="640" height="640" decoding="async">`;
  }
  if (!name) return `<span class="coin" aria-hidden="true"></span>`;
  return `<span class="coin" role="img" aria-label="${escapeHtml(name)}"></span>`;
}

/* Poster rows: a small label column, then the text. */
function quoteMarkup(quote) {
  if (!quote || !quote.text) return "";
  return `
    <figure class="row quote">
      <figcaption class="label">${escapeHtml(quote.author || "")}</figcaption>
      <blockquote><p>${escapeHtml(quote.text)}</p></blockquote>
    </figure>`;
}

function reverseMarkup(card) {
  const parts = [
    ["What it means", card.meaning],
    ["Try it today", card.try],
    ["Example", card.example]
  ].filter(([, text]) => text);
  return parts.map(([heading, text]) => {
    return `<section class="row"><h3 class="label">${escapeHtml(heading)}</h3><p>${escapeHtml(text)}</p></section>`;
  }).join("");
}

function metaMarkup(sectionName, card) {
  const numeral = card.numeral || roman(card.number);
  const total = roman(cards().length);
  const count = numeral && total ? `<span class="sr-only"> · </span><br>${escapeHtml(numeral)} of ${escapeHtml(total)}` : "";
  return `<p class="meta">${escapeHtml(sectionName)}${count}</p>`;
}

function renderCard(card, sectionName) {
  const turned = state.face === "back";
  const kept = state.kept.includes(card.id);
  const title = card.title
    ? `<h2 class="title" tabindex="-1" data-focus>${escapeHtml(card.title)}</h2>`
    : "";
  const frontHidden = turned ? ` inert aria-hidden="true"` : "";
  const backHidden = turned ? "" : ` inert aria-hidden="true"`;
  return `
    <article class="card${turned ? " is-turned" : ""}">
      <div class="card-inner">
        <div class="card-face card-front"${frontHidden}>
          <div class="head">
            ${title}
            ${metaMarkup(sectionName, card)}
          </div>
          ${coinMarkup(card)}
          ${quoteMarkup(card.quote)}
          <button type="button" class="big" data-action="use">Use it <span aria-hidden="true">→</span></button>
        </div>
        <div class="card-face card-back"${backHidden}>
          <div class="head head-back">
            <button type="button" class="small" data-action="front"><span aria-hidden="true">← </span>Turn back</button>
            <p class="numeral" aria-hidden="true">${escapeHtml(card.numeral || roman(card.number))}</p>
          </div>
          <h2 class="title" tabindex="-1" data-focus>${escapeHtml(card.title || "")}</h2>
          ${reverseMarkup(card)}
          <div class="card-actions">
            <button type="button" class="big" data-action="to-consult">Try it with mine <span aria-hidden="true">→</span></button>
            <button type="button" class="small keep" data-action="keep" data-id="${escapeHtml(card.id || "")}" aria-pressed="${kept ? "true" : "false"}">${kept ? "Kept" : "Keep"}</button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderToday() {
  const card = getCard(state.today.id) || cardForDate(new Date());
  if (!card) return `<p class="status">No card for today.</p>`;
  return renderCard(card, "Today");
}

function renderConsult() {
  const note = `<p class="emergency">In an emergency in Finland, call 112.</p>`;
  const steps = consultSteps();
  if (!steps.length) {
    return `<section class="consult">${note}<p class="status">No questions to ask.</p></section>`;
  }
  if (state.consult.step >= steps.length) {
    return `<section class="consult">${note}${renderConsultResult()}</section>`;
  }
  const step = steps[state.consult.step];
  const options = step.options.map((value) => {
    return `<button type="button" data-action="answer" data-value="${escapeHtml(value)}">${escapeHtml(optionLabel(step.key, value))}</button>`;
  }).join("");
  const disabled = state.consult.step === 0 ? " disabled" : "";
  return `
    <section class="consult">
      ${note}
      <p class="meta">Step ${state.consult.step + 1} of ${steps.length}</p>
      <h2 id="consult-heading" tabindex="-1">${escapeHtml(step.prompt)}</h2>
      <div class="choices">${options}</div>
      <button type="button" data-action="back-step"${disabled}>Back</button>
    </section>
  `;
}

function renderConsultResult() {
  const id = state.consult.ranked[state.consult.shown];
  const card = getCard(id);
  const last = state.consult.shown >= state.consult.ranked.length - 1;
  const cardHtml = card
    ? renderCard(card, "Consult")
    : `<p class="status">No card matches that.</p>`;
  return `
    ${cardHtml}
    <div class="follow">
      <button type="button" data-action="another"${last ? " disabled" : ""}>Show me another</button>
      <button type="button" data-action="restart">Start again</button>
    </div>
  `;
}

function renderKept() {
  if (state.keptOpenId) {
    const card = getCard(state.keptOpenId);
    if (card) {
      return `
        <button type="button" class="small back-link" data-action="close-kept"><span aria-hidden="true">← </span>All kept</button>
        ${renderCard(card, "Kept")}
      `;
    }
    state.keptOpenId = null;
  }
  const items = state.kept.map(getCard).filter(Boolean).map((card) => {
    const title = card.title ? `<span class="kept-title">${escapeHtml(card.title)}</span>` : "";
    const author = card.quote && card.quote.author
      ? `<span class="kept-author">${escapeHtml(card.quote.author)}</span>`
      : "";
    if (!title && !author) return "";
    return `
      <li>
        <button type="button" data-action="open" data-id="${escapeHtml(card.id)}">
          ${title}
          ${author}
        </button>
      </li>
    `;
  }).join("");
  if (!items) return `<p class="status">Nothing kept yet.</p>`;
  return `<ul class="kept-list">${items}</ul>`;
}

function setNav() {
  for (const button of document.querySelectorAll("nav [data-view]")) {
    if (button.dataset.view === state.view) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
}

function render(options) {
  const app = document.getElementById("app");
  if (!state.deck && !state.error) {
    app.innerHTML = `<p class="status">Loading.</p>`;
  } else if (state.error) {
    app.innerHTML = `<p class="status" role="alert">${escapeHtml(state.error)}</p>`;
  } else if (state.view === "consult") {
    app.innerHTML = renderConsult();
  } else if (state.view === "kept") {
    app.innerHTML = renderKept();
  } else {
    app.innerHTML = renderToday();
  }
  setNav();
  const selector = options && options.focus;
  if (!selector) return;
  const target = firstActive(selector);
  if (!target) return;
  if (!target.closest("button, a, input, textarea, select, [tabindex]")) {
    target.setAttribute("tabindex", "-1");
  }
  target.focus();
}

function firstActive(selector) {
  for (const node of document.querySelectorAll(selector)) {
    if (!node.closest("[inert]")) return node;
  }
  return null;
}

function viewFromHash() {
  const name = location.hash.slice(1);
  return VIEWS.includes(name) ? name : "today";
}

function focusForView() {
  if (!state.deck) return ".status";
  if (state.view === "consult") {
    if (state.consult.step < consultSteps().length) return "#consult-heading";
    return "[data-focus], [data-action='use'], .status";
  }
  if (state.view === "kept") {
    if (state.keptOpenId) return "[data-focus], [data-action='use']";
    return ".kept-list button, .status";
  }
  return "[data-action='use'], .status";
}

function onHash() {
  state.view = viewFromHash();
  state.face = "front";
  const openId = history.state && history.state.keptOpenId;
  state.keptOpenId = state.view === "kept" && typeof openId === "string" ? openId : null;
  render({ focus: focusForView() });
}

function ensureHash() {
  if (!VIEWS.includes(location.hash.slice(1))) {
    history.replaceState(null, "", "#today");
  }
  state.view = viewFromHash();
}

function turn(face) {
  state.face = face;
  const card = document.querySelector(".card");
  if (!card) return;
  card.classList.toggle("is-turned", face === "back");
  const front = card.querySelector(".card-front");
  const back = card.querySelector(".card-back");
  const show = face === "back" ? back : front;
  const hide = face === "back" ? front : back;
  hide.setAttribute("inert", "");
  hide.setAttribute("aria-hidden", "true");
  show.removeAttribute("inert");
  show.removeAttribute("aria-hidden");
  const target = show.querySelector("[data-focus]") || show.querySelector("button");
  if (target) target.focus();
}

function chooseAnswer(value) {
  const steps = consultSteps();
  const step = steps[state.consult.step];
  if (!step || !value) return;
  state.consult.answers[step.key] = value;
  state.face = "front";
  if (state.consult.step < steps.length - 1) {
    state.consult.step += 1;
    render({ focus: "#consult-heading" });
    return;
  }
  state.consult.ranked = rankCards();
  state.consult.shown = 0;
  state.consult.step = steps.length;
  render({ focus: "[data-focus], [data-action='use'], .status" });
}

function backStep() {
  if (state.consult.step <= 0) return;
  state.consult.step -= 1;
  state.face = "front";
  render({ focus: "#consult-heading" });
}

function showAnother() {
  if (state.consult.shown >= state.consult.ranked.length - 1) return;
  state.consult.shown += 1;
  state.face = "front";
  render({ focus: "[data-focus], [data-action='use'], .status" });
}

function restartConsult() {
  state.consult = freshConsult();
  state.face = "front";
  render({ focus: "#consult-heading" });
}

function goConsult() {
  state.consult = freshConsult();
  state.face = "front";
  state.keptOpenId = null;
  if (location.hash !== "#consult") location.hash = "consult";
  else render({ focus: "#consult-heading" });
}

function toggleKeep(id) {
  if (!id) return;
  const index = state.kept.indexOf(id);
  if (index === -1) state.kept.push(id);
  else state.kept.splice(index, 1);
  writeJson(KEPT_KEY, state.kept);
  const button = document.querySelector("[data-action='keep']");
  if (!button) {
    render();
    return;
  }
  const on = state.kept.includes(id);
  button.textContent = on ? "Kept" : "Keep";
  button.setAttribute("aria-pressed", on ? "true" : "false");
}

function openKept(id) {
  if (!getCard(id)) return;
  state.keptOpenId = id;
  state.face = "front";
  history.pushState({ keptOpenId: id }, "", "#kept");
  render({ focus: "[data-focus], [data-action='use']" });
}

function closeKept() {
  if (history.state && history.state.keptOpenId) {
    history.back();
    return;
  }
  state.keptOpenId = null;
  state.face = "front";
  render({ focus: ".kept-list button, .status" });
}

function onPop() {
  const name = viewFromHash();
  if (name !== state.view || name !== "kept") return;
  const openId = history.state && history.state.keptOpenId;
  state.keptOpenId = typeof openId === "string" && getCard(openId) ? openId : null;
  state.face = "front";
  const focus = state.keptOpenId
    ? "[data-focus], [data-action='use']"
    : ".kept-list button, .status";
  render({ focus });
}

function onAppClick(event) {
  const button = event.target.closest("button");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "answer") chooseAnswer(button.dataset.value);
  else if (action === "back-step") backStep();
  else if (action === "use") turn("back");
  else if (action === "front") turn("front");
  else if (action === "keep") toggleKeep(button.dataset.id);
  else if (action === "to-consult") goConsult();
  else if (action === "another") showAnother();
  else if (action === "restart") restartConsult();
  else if (action === "open") openKept(button.dataset.id);
  else if (action === "close-kept") closeKept();
}

function onNavClick(event) {
  const button = event.target.closest("button[data-view]");
  if (!button) return;
  const view = button.dataset.view;
  if (view === "kept" && state.view === "kept" && state.keptOpenId) {
    closeKept();
    return;
  }
  location.hash = view;
}

function onKeydown(event) {
  if (event.key !== "Escape" || state.face !== "back") return;
  event.preventDefault();
  turn("front");
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const swUrl = new URL("./sw.js", import.meta.url);
  navigator.serviceWorker.register(swUrl).catch(() => {});
}

async function init() {
  ensureHash();
  state.kept = loadKept();
  document.getElementById("app").addEventListener("click", onAppClick);
  document.querySelector("nav").addEventListener("click", onNavClick);
  window.addEventListener("hashchange", onHash);
  window.addEventListener("popstate", onPop);
  window.addEventListener("keydown", onKeydown);
  setNav();
  render();
  registerServiceWorker();
  try {
    const response = await fetch(new URL("./data/cards.json", import.meta.url));
    if (!response.ok) throw new Error("status");
    state.deck = await response.json();
    resolveToday();
  } catch {
    state.error = "The cards could not be loaded.";
  }
  render();
}

init();
