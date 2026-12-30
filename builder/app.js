// Skeletor's Bot Builder, storycard v6.
//
// This file is the pages: it asks the questions, keeps the answers in the
// browser, and hands the resolved card to card.js, which puts the text
// together. The method's own wording lives in templates.js, the questions live
// in fields.js, and the promo page lives in promo.js.

import {
  SECTIONS, LISTS, LOCKS_MIN, LOCKS_MAX, GREETING_STYLES, BEHAVE, LIES, RULE_MENU,
  LINTS, STYLE_LINTS, TAG_GROUPS, TAG_LIMIT, TIPSY_WRAP_OPEN, TIPSY_DIVIDER,
} from "./fields.js?v=00f04f04";
import { PERSONALITY_TYPES, CNC, FINISHES, KINKS, ALWAYS_21, RULE_BLOCKS } from "./templates.js?v=00f04f04";
import * as Card from "./card.js?v=00f04f04";
import * as Promo from "./promo.js?v=00f04f04";
import { VENDORS, buildFileRequest } from "./ai.js?v=00f04f04";
import { makeZip, textBytes } from "./zip.js?v=00f04f04";
import { embedCard, toPngBytes } from "./png.js?v=00f04f04";

const STORE = "skeletor-bot-builder-v6";
const OLDSTORES = ["skeletor-bot-builder-v5", "skeletor-bot-builder-v1"];
const NAMESTORE = "skeletor-bot-builder-names";
const KEYSTORE = "skeletor-bot-builder-key";

function blankCharacter(name = "") {
  return { values: name ? { first_name: name } : {}, enhanced: {}, choice: {} };
}

const state = load() || {};
state.characters ||= [blankCharacter()];
state.characters.forEach((c) => { c.values ||= {}; c.enhanced ||= {}; c.choice ||= {}; });
state.hard ||= {};
state.hard.types ||= []; state.hard.finishes ||= []; state.hard.kinks ||= {}; state.hard.choice ||= {};
state.hard.cnc ??= false; state.hard.edited ??= null;
state.lists ||= {};
for (const id of Object.keys(LISTS)) state.lists[id] ||= [];
state.rules ||= {};
state.narrator ||= {};
state.style ||= "";
state.promo ||= { on: false };
state.promo.look ||= Promo.rollLook();
state.tipsyHtml ??= false;
state.tags ||= {};
state.extraTags ||= "";
state.meta ||= { creator: "", version: "" };
state.ai ||= { on: false, vendor: "anthropic", model: "", remember: false, instruction: "",
               baseUrl: "http://localhost:11434/v1" };
{
  const known = new Set(TAG_GROUPS.flatMap((g) => g.tags));
  for (const name of Object.keys(state.tags)) if (!known.has(name)) delete state.tags[name];
}

let who = 0;                       // which character is on screen
let activeSection = state.ai.on ? "ai" : "bible";
let apiKey = sessionStorage.getItem(KEYSTORE) || localStorage.getItem(KEYSTORE) || "";
let reviewChangedOnly = false;
let hardEditing = false;

function current() { return state.characters[who] || state.characters[0]; }
function charName(index) { return value(`char.${index}.first_name`).trim() || `Character ${index + 1}`; }
function leadName() { return charName(0); }

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

/* ---------------------------------------------------------------- tooltip */
function tip(text) {
  const mark = el("button", "qmark", "?");
  mark.type = "button";
  mark.setAttribute("aria-label", text);
  const show = () => {
    hideTips();
    const bubble = el("div", "tipbubble show", text);
    document.body.append(bubble);
    const box = mark.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 24);
    bubble.style.width = width + "px";
    let left = box.left + box.width / 2 - width / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - width - 12));
    bubble.style.left = left + "px";
    const below = box.bottom + 8;
    if (below + bubble.offsetHeight > window.innerHeight - 70) {
      bubble.style.top = Math.max(12, box.top - bubble.offsetHeight - 8) + "px";
    } else {
      bubble.style.top = below + "px";
    }
    mark.classList.add("open");
  };
  mark.onclick = (e) => { e.preventDefault(); e.stopPropagation(); show(); };
  mark.onmouseenter = show;
  mark.onmouseleave = () => setTimeout(() => { if (!mark.matches(":hover")) hideTips(); }, 120);
  mark.onfocus = show;
  mark.onblur = hideTips;
  return mark;
}

function hideTips() {
  document.querySelectorAll(".tipbubble").forEach((b) => b.remove());
  document.querySelectorAll(".qmark.open").forEach((m) => m.classList.remove("open"));
}

const TIPS = {
  bible: "The history. It ships as its own file beside the card, and nothing in it is printed into the card as written. With AI assist on, this is what the model works from.",
  hard: "The Hard Rules. How the character behaves: conduct, pushback, locks, sex, and kinks. No scenario lines.",
  profile: "What a stranger can see. The body, the cover story, likes, dislikes. Nothing about how they behave: the Hard Rules hold that.",
  psych: "Why the character behaves that way. The Hard Rules say what they do, and this block says why.",
  cast: "Everybody else in the story, one line each. The AI never uses a person it has no reason to bring in, so each one also says what brings them into a scene.",
  scenario: "The story paragraph, the plot engine, the World block, and the scenario rules, in that order.",
  rules: "The rule blocks you pick go inside the card, after the scenario rules.",
  secrets: "The facts the character hides. The player earns them through evidence, slips, and contradictions, never through a confession.",
  trackers: "The status lines on top of every reply.",
  greeting: "The opening message. It starts with the filled tracker.",
  tags: "The tags the sites know. Ten at most on a card.",
  promo: "The page the sites show for the card. It never holds a secret.",
  ai: "Optional. Write everything in plain English, then run Enhance. The model fills what you left blank and offers a version of what you wrote. You pick, field by field.",
  review: "Your version and the AI's version, side by side. Nothing is replaced. You pick which one exports.",
  export: "The finished card in every format the sites ask for.",
  lintflag: "The safety check runs while you type: no child ages, no pre-adult words, nothing minor-coded. It checks every field, including anything the AI wrote.",
};

/* --------------------------------------------------------------- storage */
function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} }

function load() { try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; } }
// A save from an older method cannot be folded into this one: the fields are
// different. It is left where it is, untouched.
function hasOldSave() { try { return OLDSTORES.some((key) => localStorage.getItem(key)); } catch { return false; } }
function usedNames() { try { return localStorage.getItem(NAMESTORE) || ""; } catch { return ""; } }
function setUsedNames(text) { try { localStorage.setItem(NAMESTORE, text); } catch {} }

/* ------------------------------------------------------------ the checks */
function lintText(text, rules = LINTS) {
  if (!text) return [];
  const hits = [];
  for (const rule of rules) {
    rule.re.lastIndex = 0;
    const found = [...String(text).matchAll(rule.re)].map((m) => m[0]);
    if (found.length) hits.push({ ...rule, found: [...new Set(found)] });
  }
  return hits;
}

function allLintHits(rules = LINTS) {
  const out = [];
  for (const entry of registry()) {
    for (const hit of lintText(entry.get(), rules)) out.push({ where: entry.label, ...hit });
    const ai = state.characters[0] && aiOut(entry.key);
    if (ai) for (const hit of lintText(ai, rules)) out.push({ where: `${entry.label} (AI version)`, ...hit });
  }
  return out;
}

/* ------------------------------------------------------- the value layer */
// Everything fillable in the builder has one key. The steps write through
// their own state, and Review, the blanks sheet and the AI readback all walk
// the register, so nothing is left out of any of them.
//   char.<n>.<field>     every question in SECTIONS
//   <list>.<n>.<field>   a row the author added: lock, cast, tracker, device
//   narrator.<slot>      a blank in the Narrator block

function aiOut(key) {
  const [kind, ...rest] = key.split(".");
  if (kind === "char") {
    const index = Number(rest[0]);
    return (state.characters[index] || {}).enhanced?.[rest[1]] || "";
  }
  return (state.aiOut || {})[key] || "";
}

function pickAi(key, on) {
  const [kind, ...rest] = key.split(".");
  if (kind === "char") {
    const character = state.characters[Number(rest[0])];
    if (character) character.choice[rest[1]] = on ? "ai" : "mine";
    return;
  }
  state.pickAi ||= {};
  state.pickAi[key] = !!on;
}

function usingAi(key) {
  const [kind, ...rest] = key.split(".");
  if (kind === "char") {
    const character = state.characters[Number(rest[0])];
    return !!character && character.choice[rest[1]] === "ai";
  }
  return !!(state.pickAi || {})[key];
}

function setAi(key, text) {
  const [kind, ...rest] = key.split(".");
  if (kind === "char") {
    const character = state.characters[Number(rest[0])];
    if (character) character.enhanced[rest[1]] = text;
    return;
  }
  state.aiOut ||= {};
  state.aiOut[key] = text;
}

// What the author themselves wrote, straight out of the state the step keeps.
function own(key) {
  const [kind, a, b] = key.split(".");
  if (kind === "char") return (state.characters[Number(a)] || {}).values?.[b] || "";
  if (LISTS[kind]) return (state.lists[kind][Number(a)] || {})[b] || "";
  if (kind === "narrator") return state.narrator[a] || "";
  return "";
}

// What exports: the AI version where it is picked, otherwise what they wrote.
function value(key) {
  return usingAi(key) && aiOut(key) ? aiOut(key) : own(key);
}


// Typing in a box always goes back to the author's own version.
function write(key, text) {
  const [kind, a, b] = key.split(".");
  if (kind === "char") state.characters[Number(a)].values[b] = text;
  else if (LISTS[kind]) state.lists[kind][Number(a)][b] = text;
  else if (kind === "narrator") state.narrator[a] = text;
  pickAi(key, false);
}

// A row that goes takes its AI versions with it, and the rows after it move up.
function dropRow(kind, index) {
  state.lists[kind].splice(index, 1);
  for (const store of [state.aiOut, state.pickAi]) {
    if (!store) continue;
    const moved = {};
    for (const key of Object.keys(store)) {
      const [k, n, f] = key.split(".");
      if (k !== kind || Number(n) < index) { moved[key] = store[key]; }
      else if (Number(n) > index) moved[`${kind}.${Number(n) - 1}.${f}`] = store[key];
      delete store[key];
    }
    Object.assign(store, moved);
  }
}

const say = (text, index = 0) => Card.swap(text, value(`char.${index}.gender`), value(`char.${index}.first_name`).trim() || "the character");

// What the questions look at to decide whether they are asked.
function build() {
  return {
    types: state.hard.types, cnc: state.hard.cnc, style: state.style,
    values: new Proxy({}, { get: (_, id) => value(`char.0.${String(id)}`).trim() }),
  };
}
const shown = (section, b = build()) => section.fields.filter(([, , , opts = {}]) => !opts.when || opts.when(b));

// key -> { label, help, own value, setter }
function registry() {
  const out = [], b = build();
  state.characters.forEach((character, index) => {
    const prefix = state.characters.length > 1 ? `${charName(index)} · ` : "";
    for (const section of SECTIONS) {
      if (index > 0 && !section.every) continue;           // one card, one story
      if (section.promo && !state.promo.on) continue;
      for (const [id, label, help, opts = {}] of shown(section, b)) {
        const key = `char.${index}.${id}`;
        out.push({ key, id, opts, label: prefix + say(label, index), help: say(help, index), section: section.title,
          skip: !!opts.link || !!opts.notes || (opts.ask && !opts.ask(b)) || (opts.lore && !state.ai.fillLore) || !!opts.mine,
          get: () => own(key), set: (v) => write(key, v) });
      }
    }
    const part = `char.${index}.part`;
    out.push({ key: part, id: "part", opts: {}, label: `${prefix}World block · ${charName(index)}`, help: PART_HELP, section: "The World block",
      get: () => own(part), set: (v) => write(part, v) });
  });
  for (const [kind, list] of Object.entries(LISTS)) {
    if (list.promo && !state.promo.on) continue;
    state.lists[kind].forEach((_, index) => {
      for (const [id, label, help, opts = {}] of list.fields) {
        const key = `${kind}.${index}.${id}`;
        out.push({ key, id, opts, label: `${list.name(index, resolved(kind, index))} · ${label}`, help: say(help), section: list.title,
          get: () => own(key), set: (v) => write(key, v) });
      }
    });
  }
  if (state.rules.narrator) {
    for (const [id, label, help] of RULE_MENU.find((r) => r.id === "narrator").slots)
      out.push({ key: `narrator.${id}`, id: `narrator_${id}`, opts: {}, label: `Narrator · ${label}`, help, section: "Rule blocks",
        get: () => own(`narrator.${id}`), set: (v) => write(`narrator.${id}`, v) });
  }
  return out;
}
const PART_HELP = "Factual and plain, in short sentences: how this person fits into the story, what brings them into a scene, and the want behind it. No secrets, and nothing another block already says.";

const byKey = () => Object.fromEntries(registry().map((e) => [e.key, e]));

// One row of a list with the picked version of every field in it.
function resolved(kind, index) {
  return { ...state.lists[kind][index], ...Object.fromEntries(LISTS[kind].fields.map(([id]) => [id, value(`${kind}.${index}.${id}`)])) };
}
const rowsOf = (kind) => state.lists[kind].map((_, index) => resolved(kind, index));

/* -------------------------------------------------------------- the card */
// Every answer the author picked, in the shape card.js takes.
function toCard() {
  const section = (id, index) => Object.fromEntries(SECTIONS.find((s) => s.id === id).fields.map(([f]) => [f, value(`char.${index}.${f}`)]));
  const person = (index) => ({
    name: value(`char.${index}.first_name`).trim(), age: value(`char.${index}.age`).trim(), gender: value(`char.${index}.gender`),
    profile: section("profile", index), psych: section("psych", index), part: value(`char.${index}.part`),
  });
  const b = build();
  const v = Object.fromEntries(SECTIONS.filter((s) => !s.every).flatMap((s) => shown(s, b)).map(([id]) => [id, value(`char.0.${id}`)]));
  return {
    ...person(0),
    title: v.card_title, place: v.place, engine: v.engine, intro: v.char_intro, greeting: v.greeting,
    hard: { ...state.hard, v, locks: rowsOf("lock") },
    others: state.characters.slice(1).map((_, i) => person(i + 1)),
    cast: rowsOf("cast"),
    story: { relationship: v.story_rel, setting: v.story_set, want: v.story_want, act_with: v.story_with, act_against: v.story_against },
    rules: { opening: v.r_opening, enter: v.r_enter, offscreen: v.r_offscreen, fights: v.r_fights, nohurt: v.r_nohurt, unknown: v.r_unknown, losing: v.r_losing, rule_injury: v.rule_injury },
    picked: state.rules,
    narrator: Object.fromEntries(RULE_MENU.find((r) => r.id === "narrator").slots.map(([id]) => [id, value(`narrator.${id}`)])),
    secrets: { who: v.secrets_who, list: v.gated },
    trackers: rowsOf("tracker"),
    opening: { time: v.open_time, cast: v.open_cast },
    tags: pickedTags(), creator: state.meta.creator, version: state.meta.version,
  };
}

function toPage() {
  const v = Object.fromEntries(SECTIONS.find((s) => s.promo).fields.map(([id]) => [id, value(`char.0.${id}`)]));
  return { v, look: state.promo.look, name: leadName(), title: value("char.0.card_title").trim() || leadName(),
    intro: value("char.0.char_intro"), creator: state.meta.creator, devices: rowsOf("device") };
}

function historyFile() {
  const fields = SECTIONS.find((s) => s.id === "bible").fields.filter(([, , , o = {}]) => o.title);
  return Card.history(toCard(), fields
    .filter(([id, , , o]) => !o.opt || value(`char.0.${id}`).trim())
    .map(([id, label, , o]) => [say(o.title), say(label), value(`char.0.${id}`)]));
}

// tipsy.chat: paragraphs separated by <p></p>, or the HTML greeting when the
// card has HTML switched on. The other files never use either.
function greetingTipsy() {
  const card = toCard(), text = card.greeting.trim();
  if (!text) return "";
  const top = Card.trackerFilled(card);
  const body = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (!state.tipsyHtml) return [top, ...body].join("\n<p></p>\n");
  // Narration is wrapped in <em>, spoken lines stay plain in their quotes.
  const markup = (p) => p.replace(/\*([^*]+)\*/g, (_, inner) => `<em>${inner.trim()}</em>`).replace(/\n/g, " ").trim();
  const [, , time, , , ...rest] = top.split("\n");
  return [TIPSY_WRAP_OPEN, TIPSY_DIVIDER, time, TIPSY_DIVIDER, rest.join("<br>\n"), "<br><br>", body.map(markup).join("<br><br>"), "</div>"].join("\n");
}

function buildTipsyTxt() {
  const card = toCard(), rules = Card.hardRules(card);
  const rest = Card.description(card).slice(rules.length).trim();
  return ["== HARD RULES ==", "", rules || "[nothing yet]", "", "== BACKGROUND ==", "",
    [rest, Card.scenario(card)].filter(Boolean).join("\n\n"), "", "== GREETING ==", "", greetingTipsy() || "[nothing yet]"].join("\n");
}

// The flat json linkin.love and CraveU take.
function buildSiteJson() {
  const { data } = Card.sillyTavern(toCard());
  const tags = pickedTags();
  return {
    spec: "", spec_version: "", avatar: "", tags, state: 5, style: 1,
    nsfw: tags.some((t) => /^nsfw$/i.test(t)),
    gender: value("char.0.gender").toLowerCase() === "male" ? 1 : 2,
    tg_bot_token: "", tg_bot_username: "", discord_bot_token: "", discord_bot_client_id: "",
    char_name: "", char_persona: "", world_scenario: "", char_greeting: "", example_dialogue: "",
    name: data.name, description: data.description, personality: "", char_intro: value("char.0.char_intro"), creator_notes: "",
    scenario: data.scenario, first_mes: data.first_mes, mes_example: "", opening_scene: "",
  };
}

/* ----------------------------------------------------------------- steps */
const STEPS = [
  { id: "bible", label: "Lore" }, { id: "hard", label: "Hard Rules" }, { id: "profile", label: "Profile" },
  { id: "psych", label: "Psychology" }, { id: "cast", label: "Cast" }, { id: "scenario", label: "Scenario" },
  { id: "rules", label: "Rule blocks" }, { id: "secrets", label: "Secrets" }, { id: "trackers", label: "Trackers" },
  { id: "greeting", label: "Greeting" }, { id: "tags", label: "Tags" }, { id: "promo", label: "Promo page" },
  { id: "ai", label: "AI assist" }, { id: "review", label: "Review" }, { id: "export", label: "Export" },
];
const stepTitle = (id, title) => `Step ${activeSteps().findIndex((s) => s.id === id) + 1} · ${title}`;
const section = (id) => SECTIONS.find((s) => s.id === id);

// How far a set of questions is. A question that is fine to leave empty only
// counts once it has an answer.
function tally(ids, also = []) {
  const b = build();
  let filled = 0, total = 0, problem = false;
  const see = (key, opt) => {
    const text = value(key).trim();
    if (text || !opt) total++;
    if (text) filled++;
    if (lintText(text).length || lintText(aiOut(key)).length) problem = true;
  };
  for (const id of ids) {
    const s = section(id);
    state.characters.forEach((_, index) => {
      if (index && !s.every) return;
      for (const [field, , , opts = {}] of shown(s, b)) see(`char.${index}.${field}`, opts.opt);
    });
  }
  also.forEach((key) => see(key));
  return { filled, total, problem };
}
const status3 = ({ filled, total, problem }) => ({
  state: problem ? "problem" : !filled ? "empty" : filled >= total ? "done" : "part", count: `${filled}/${total}`,
});
const listKeys = (kind) => state.lists[kind].flatMap((_, i) => LISTS[kind].fields.map(([id]) => `${kind}.${i}.${id}`));

function stepState(id) {
  if (id === "bible" || id === "profile" || id === "psych") {
    const how = tally([id]);
    if (id === "bible" && ageProblem()) how.problem = true;
    return status3(how);
  }
  if (id === "hard") {
    if (state.hard.edited != null) return { state: lintText(state.hard.edited).length ? "problem" : "done", count: "edited" };
    if (!hasType()) return { state: "empty", count: "" };
    const how = tally(["hard"], listKeys("lock"));
    how.total += 1 + Math.max(0, LOCKS_MIN - state.lists.lock.length);
    if (state.hard.finishes.length) how.filled += 1;
    return status3(how);
  }
  if (id === "scenario") return status3(tally(["story", "engine", "world", "rulesblock"], state.characters.map((_, i) => `char.${i}.part`)));
  if (id === "cast" || id === "trackers") {
    const kind = id === "cast" ? "cast" : "tracker", n = state.lists[kind].length;
    if (!n) return { state: "empty", count: "0" };
    return { ...status3(tally([], listKeys(kind))), count: String(n) };
  }
  if (id === "secrets") {
    const n = Card.listOf(value("char.0.gated")).length;
    return { state: tally(["secrets"]).problem ? "problem" : n ? "done" : "empty", count: String(n) };
  }
  if (id === "greeting") return status3(tally(["greeting"]));
  if (id === "rules") return { state: "done", count: String(RULE_MENU.filter((r) => state.rules[r.id]).length + 2) };
  if (id === "promo") return state.promo.on ? status3(tally(["promo"])) : { state: "empty", count: "off" };
  if (id === "tags") {
    const on = pickedTags().length;
    return { state: on ? "done" : "empty", count: String(on) };
  }
  if (id === "ai") return { state: aiCount() ? "done" : "part", count: aiCount() ? String(aiCount()) : "" };
  if (id === "review") {
    if (allLintHits().length) return { state: "problem", count: String(allLintHits().length) };
    return { state: aiCount() ? "done" : "empty", count: aiCount() ? String(aiCount()) : "" };
  }
  return { state: allLintHits().length ? "problem" : "done", count: "" };
}
const hasType = () => state.hard.types.length > 0 || state.hard.cnc || !!value("char.0.own_word").trim();

function activeSteps() {
  return STEPS.filter((s) => (s.id === "ai" || s.id === "review") ? state.ai.on : true);
}

function renderRail() {
  const rail = $("#rail");
  rail.innerHTML = "";
  renderAiSwitch();
  const steps = activeSteps();
  steps.forEach((step, index) => {
    const status = stepState(step.id);
    const pill = el("div", `pill status-${status.state}` + (activeSection === step.id ? " on" : ""));
    const go = el("button", "pillbtn");
    go.append(el("span", "pillnum", String(index + 1)));
    go.append(el("span", "pilllabel", step.label));
    if (status.count) go.append(el("span", "pillcount", status.count));
    go.onclick = () => {
      const problem = ageProblem();
      if (problem && activeSection === "bible" && step.id !== "bible") return status(problem, true);
      activeSection = step.id; render();
    };
    pill.append(go);
    if (TIPS[step.id]) pill.append(tip(TIPS[step.id]));
    rail.append(pill);
  });

  const index = Math.max(0, steps.findIndex((s) => s.id === activeSection));
  $("#progress").textContent = `Step ${index + 1} of ${steps.length} · ${steps[index].label}`;
  const back = $("#back"), next = $("#next");
  back.disabled = index === 0;
  next.disabled = index === steps.length - 1;
  const leaving = () => {
    const problem = ageProblem();
    if (problem && activeSection === "bible") { status(problem, true); return false; }
    return true;
  };
  back.onclick = () => { if (leaving()) { activeSection = steps[Math.max(0, index - 1)].id; render(); } };
  next.onclick = () => { if (leaving()) { activeSection = steps[Math.min(steps.length - 1, index + 1)].id; render(); } };

  const hits = allLintHits();
  const flag = $("#lintflag");
  if (!hits.length) { flag.hidden = true; return; }
  flag.hidden = false;
  flag.className = "lintflag bad";
  flag.textContent = `${hits.length} to fix`;
  flag.onclick = () => { activeSection = "review"; render(); };
  flag.append(tip(TIPS.lintflag));
}

function aiCount() {
  const mine = state.characters.reduce((n, c) => n + Object.values(c.enhanced).filter(Boolean).length, 0);
  return mine + Object.values(state.aiOut || {}).filter(Boolean).length;
}


/* ---------------------------------------------------------------- fields */
function fieldBox(id, label, help, text, onInput, opts = {}) {
  const wrap = el("div", "field");
  const head = el("div", "fieldhead");
  head.append(el("label", null, label));
  if (opts.tip) head.append(tip(opts.tip));
  wrap.append(head);
  if (help) wrap.append(el("p", "help", help));
  if (opts.choices) {
    const picks = el("div", "choices");
    for (const choice of opts.choices) {
      const btn = el("button", "choice" + (text === choice ? " on" : ""), choice);
      btn.type = "button";
      btn.onclick = () => { onInput(choice); save(); render(); };
      picks.append(btn);
    }
    wrap.append(picks);
    return wrap;
  }
  const input = el("textarea");
  if (opts.short) input.rows = 1;
  if (opts.rows) input.rows = opts.rows;
  if (opts.placeholder) input.placeholder = opts.placeholder;
  input.value = text || "";
  input.oninput = (e) => {
    onInput(e.target.value);
    save();
    showLint(wrap, e.target.value);
    renderRail();
    if (id === "first_name") refreshChips();
    if (activeSection === "hard") refreshHard();
  };
  wrap.append(input);
  showLint(wrap, text);
  return wrap;
}

function showLint(wrap, text) {
  wrap.querySelectorAll(".lint").forEach((n) => n.remove());
  for (const hit of lintText(text)) {
    const warn = el("p", "lint");
    warn.append(el("strong", null, `Safety check, ${hit.label}: `));
    warn.append(document.createTextNode(`“${hit.found.join("”, “")}”. ${hit.why}`));
    wrap.append(warn);
  }
  for (const hit of lintText(text, STYLE_LINTS)) {
    const warn = el("p", "lint soft");
    warn.append(el("strong", null, `Worth another look, ${hit.label}: `));
    warn.append(document.createTextNode(`“${hit.found.join("”, “")}”. ${hit.why}`));
    wrap.append(warn);
  }
}

// Nobody in a card may be written as younger than 18, wherever the age sits.
function ageProblem() {
  const all = state.characters.map((_, i) => [charName(i), value(`char.${i}.age`)])
    .concat(rowsOf("cast").map((c) => { const p = Card.embedWho(c.embed); return [p.name || "Somebody in the cast", p.age]; }));
  for (const [name, raw] of all) {
    const numbers = String(raw || "").match(/\d{1,3}/g);
    if (!numbers) continue;
    const lowest = Math.min(...numbers.map(Number));
    if (lowest < 18) return `${name} is written as ${lowest}. Everyone in a card must be 18 or older. Fix the age before moving on.`;
  }
  return "";
}

function sectionHeading(main, title, blurb, tipText) {
  const head = el("div", "sectionhead");
  head.append(el("h2", null, title));
  if (tipText) head.append(tip(tipText));
  main.append(head);
  if (blurb) main.append(el("p", "blurb", blurb));
}

function refreshChips() {
  const chips = document.querySelectorAll(".chips .chip:not(.add)");
  chips.forEach((chip, index) => { chip.textContent = charName(index); });
}

function portraitBox() {
  const card = el("div", "card portrait");
  const head = el("div", "fieldhead");
  head.append(el("label", null, "Picture (optional)"));
  head.append(tip("Two uses. With AI assist on, the model looks at it while writing the appearance. On export it becomes the card image, with the character written inside the file."));
  card.append(head);
  card.append(el("p", "help", "Stays on your device. It is sent to the AI only when you run Enhance, and only to the vendor you picked."));

  const row = el("div", "portraitrow");
  const preview = el("div", "shot");
  if (current().image) {
    const img = el("img");
    img.src = current().image;
    preview.append(img);
  } else {
    preview.append(el("span", "shotempty", "no picture"));
  }
  row.append(preview);

  const buttons = el("div", "portraitbuttons");
  const pick = el("button", "ghost", current().image ? "Replace picture" : "Add a picture");
  const file = el("input");
  file.type = "file";
  file.accept = "image/*";
  file.hidden = true;
  file.onchange = async () => {
    const chosenFile = file.files[0];
    if (!chosenFile) return;
    try { current().image = await shrink(chosenFile); save(); render(); }
    catch (err) { status(err.message, true); }
  };
  pick.onclick = () => file.click();
  buttons.append(pick, file);
  if (current().image) {
    const drop = el("button", "ghost danger", "Remove");
    drop.onclick = () => { delete current().image; save(); render(); };
    buttons.append(drop);
  }
  row.append(buttons);
  card.append(row);
  return card;
}

function shrink(file, maxSide = 1024) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      };
      img.onerror = () => reject(new Error("That file could not be read as an image."));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("That file could not be read."));
    reader.readAsDataURL(file);
  });
}

function castBar(main) {
  const bar = el("div", "castbar");
  const label = el("div", "rowlabel wide");
  label.append(el("label", null, "Leads"));
  label.append(tip("A lead gets a full profile and a psychological profile. The Hard Rules cover the first one only. Everybody else belongs on the Cast step."));
  bar.append(label);
  const chips = el("div", "chips");
  state.characters.forEach((c, index) => {
    const chip = el("button", "chip" + (index === who ? " on" : ""), charName(index));
    chip.onclick = () => { who = index; render(); };
    chips.append(chip);
  });
  const add = el("button", "chip add", "+ Add a lead");
  add.onclick = () => { state.characters.push(blankCharacter()); who = state.characters.length - 1; save(); render(); };
  chips.append(add);
  bar.append(chips);
  if (who > 0) {
    const del = el("button", "mini danger", `Remove ${charName(who)}`);
    del.onclick = () => {
      if (!confirm(`Remove ${charName(who)} and everything written for them?`)) return;
      state.characters.splice(who, 1);
      who = Math.max(0, who - 1);
      save(); render();
    };
    bar.append(del);
  }
  main.append(bar);
}

// One question, by its key.
function ask(key, [id, label, help, opts = {}], index = 0) {
  const o = { ...opts };
  if (o.placeholder) o.placeholder = say(o.placeholder, index);
  return fieldBox(id, say(label, index), say(help, index), value(key), (v) => write(key, v), o);
}
// Every question of a section, with its group headings.
function askAll(main, id, index = 0) {
  for (const field of shown(section(id))) {
    if (field[3]?.group) main.append(el("h3", "castheading", say(field[3].group, index)));
    main.append(ask(`char.${index}.${field[0]}`, field, index));
  }
}
function shipCard(main, title, text, empty = "Nothing yet.") {
  const card = el("div", "card");
  card.append(el("h3", null, title));
  card.append(el("pre", "output", text || empty));
  main.append(card);
  return card;
}
// The rows of a list, each in its own card.
function askRows(main, kind, addLabel, extra) {
  const list = LISTS[kind];
  state.lists[kind].forEach((_, index) => {
    const card = el("div", "card");
    const head = el("div", "cardhead");
    head.append(el("h3", null, list.name(index, resolved(kind, index))));
    const del = el("button", "mini danger", "Remove");
    del.onclick = () => { dropRow(kind, index); save(); render(); };
    head.append(del);
    card.append(head);
    if (extra) extra(card, index);
    for (const field of list.fields) card.append(ask(`${kind}.${index}.${field[0]}`, field));
    main.append(card);
  });
  const add = el("button", "go", addLabel);
  add.onclick = () => { state.lists[kind].push({}); save(); render(); };
  return add;
}
function choiceRow(options, picked, onPick) {
  const wrap = el("div", "choices");
  for (const [id, label] of options) {
    const btn = el("button", "choice" + (picked === id ? " on" : ""), label);
    btn.type = "button";
    btn.onclick = () => { onPick(id); save(); render(); };
    wrap.append(btn);
  }
  return wrap;
}
function tick(label, on, onChange) {
  const row = el("label", "tagpick" + (on ? " on" : ""));
  const box = el("input");
  box.type = "checkbox";
  box.checked = on;
  box.onchange = () => { row.classList.toggle("on", box.checked); onChange(box.checked); };
  row.append(box, el("span", null, label));
  return row;
}

/* ------------------------------------------- lore, profile, psychology */
function renderSection(id) {
  const main = $("#main"), s = section(id);
  sectionHeading(main, stepTitle(id, s.title), s.blurb, TIPS[id]);
  castBar(main);
  if (id === "bible") main.append(portraitBox());
  askAll(main, id, who);
  if (id === "bible") {
    main.append(fieldBox("used_names", "Names you will not use again",
      "Every name you have already used or turned down, separated by commas. It stays in this browser for every card you build, and AI assist never uses a name that is on it.",
      usedNames(), setUsedNames, { rows: 2 }));
  }
}

/* ----------------------------------------------------------- hard rules */
function pickRow(main, title, help, list, picked, onToggle) {
  const card = el("div", "card");
  const head = el("div", "fieldhead");
  head.append(el("h3", null, title));
  head.append(tip(help));
  card.append(head);
  card.append(el("p", "help", help));
  const wrap = el("div", "pickwrap");
  for (const item of list) {
    const on = picked.includes(item.id);
    const row = el("label", "pickcard" + (on ? " on" : ""));
    const box = el("input");
    box.type = "checkbox";
    box.checked = on;
    box.onchange = () => { onToggle(item.id, box.checked); };
    row.append(box);
    const text = el("div", "picktext");
    text.append(el("strong", null, item.label));
    text.append(el("span", null, item.cue));
    row.append(text);
    wrap.append(row);
  }
  card.append(wrap);
  main.append(card);
}

function renderHard() {
  const main = $("#main"), s = section("hard");
  sectionHeading(main, stepTitle("hard", s.title), s.blurb, TIPS.hard);
  const changed = () => { save(); render(); };

  pickRow(main, "The type", "One type fits most characters. Two types share one TYPE line.",
    PERSONALITY_TYPES.map((t) => ({ ...t, cue: say(t.cue) })), state.hard.types, (id, on) => {
      const list = state.hard.types, type = PERSONALITY_TYPES.find((t) => t.id === id);
      if (on && list.length >= 2) { status("Two types are the most one TYPE line can carry. Untick one first.", true); return render(); }
      if (on) list.push(id); else list.splice(list.indexOf(id), 1);
      // The first type sets how the character moves and lies. Each can be changed below.
      if (on && list.length === 1) Object.assign(state.hard.choice, type.behave, { lie: type.lie });
      changed();
    });
  pickRow(main, "The scene type", "Add it only when the story needs it. A dominant, cold, cruel, or predator character uses it as the base.",
    [{ ...CNC, cue: say(CNC.cue) }], state.hard.cnc ? ["cnc"] : [], (_, on) => { state.hard.cnc = on; changed(); });

  if (!hasType()) return;

  const picked = [...Card.typesOf(toCard()), ...(state.hard.cnc ? [CNC] : [])];
  if (picked.length) {
    const card = el("div", "card");
    card.append(el("h3", null, "Decide these first"));
    for (const type of picked) {
      card.append(el("h4", "castheading", type.label));
      card.append(el("p", "help", say(type.decide)));
    }
    main.append(card);
  }

  for (const field of shown(s)) {
    const [id, , , opts = {}] = field;
    if (opts.group) main.append(el("h3", "castheading", say(opts.group)));
    main.append(ask(`char.0.${id}`, id === "idle_act" && picked[0]?.idle
      ? [field[0], field[1], `${field[2]} A ${picked[0].label.toLowerCase()} type usually ${say(picked[0].idle)}.`, opts] : field));
    if (id === "wants") {
      const lie = el("div", "field");
      lie.append(el("label", null, say("How hard {Name} is to lie to")));
      lie.append(choiceRow(LIES, state.hard.choice.lie || "normal", (v) => { state.hard.choice.lie = v; }));
      main.append(lie);
    }
    if (id === "reaction") {
      const card = el("div", "tagwrap");
      for (const [key, label] of BEHAVE)
        card.append(tick(label, !!state.hard.choice[key], (on) => { state.hard.choice[key] = on; changed(); }));
      card.append(tick(say("Hides a past, and changes the subject when {{user}} asks"), !!state.hard.choice.past, (on) => { state.hard.choice.past = on; changed(); }));
      main.append(card);
    }
    if (id === "idle_examples") renderLocks(main, picked);
  }
  renderKinks(main);
  renderHardFile(main);
}

function renderLocks(main, picked) {
  const head = el("div", "fieldhead enginehead");
  head.append(el("h3", "castheading", "The locks"));
  head.append(tip(`${LOCKS_MIN} to ${LOCKS_MAX} locks. Each one names what the player tries to get around and gives three tries a player would write. The last sentence of every lock is fixed.`));
  main.append(head);
  const add = askRows(main, "lock", "Add a lock");
  const row = el("div", "row buttons");
  if (state.lists.lock.length < LOCKS_MAX) row.append(add);
  // The usual locks of the picked types, minus the ones already here.
  const mine = new Set(state.lists.lock.map((l) => l.what));
  const usual = picked.flatMap((t) => t.locks).map((l) => ({ what: say(l.what), tries: l.tries.map((t) => say(t)).join("\n") })).filter((l) => !mine.has(l.what));
  if (usual.length && state.lists.lock.length < LOCKS_MAX) {
    const fill = el("button", "ghost", "Add the usual locks for this type");
    fill.onclick = () => {
      state.lists.lock = state.lists.lock.filter((l) => l.what || l.tries).concat(usual).slice(0, LOCKS_MAX);
      save(); render();
    };
    row.append(fill);
  }
  main.append(row);
}

function renderKinks(main) {
  main.append(el("h3", "castheading", "Kinks"));
  main.append(el("p", "help", say("Only names from this list go into the card. Finishes come first: a woman picks where the male finishes, and a male picks how he finishes. Never pick a finish for {{user}}.")));
  const touched = () => { save(); renderRail(); refreshHard(); };
  const finishes = el("div", "card");
  finishes.append(el("h3", null, "Finishes"));
  const wrap = el("div", "tagwrap");
  for (const name of FINISHES)
    wrap.append(tick(name, state.hard.finishes.includes(name), (on) => {
      state.hard.finishes = FINISHES.filter((f) => (f === name ? on : state.hard.finishes.includes(f))); touched();
    }));
  finishes.append(wrap);
  main.append(finishes);
  for (const block of KINKS) {
    const fold = el("details", "card kinks");
    const count = block.items.filter((i) => state.hard.kinks[i]).length;
    fold.open = !!state.open?.[block.group];
    fold.ontoggle = () => { (state.open ||= {})[block.group] = fold.open; };
    const top = el("summary", null, block.group);
    const badge = el("span", "badge", String(count));
    badge.hidden = !count;
    top.append(badge);
    fold.append(top);
    const seen = () => { const n = block.items.filter((i) => state.hard.kinks[i]).length; badge.textContent = n; badge.hidden = !n; touched(); };
    if (!block.roles) {
      const box = el("div", "tagwrap");
      for (const item of block.items)
        box.append(tick(item, !!state.hard.kinks[item], (on) => { if (on) state.hard.kinks[item] = [1]; else delete state.hard.kinks[item]; seen(); }));
      fold.append(box);
    } else {
      for (const item of block.items) {
        const line = el("div", "kinkrow");
        line.append(el("span", "kinkname", item));
        block.roles.forEach((role, index) => line.append(tick(role, !!state.hard.kinks[item]?.[index], (on) => {
          const now = state.hard.kinks[item] || [0, 0];
          now[index] = on ? 1 : 0;
          if (now.some(Boolean)) state.hard.kinks[item] = now; else delete state.hard.kinks[item];
          seen();
        })));
        fold.append(line);
      }
    }
    main.append(fold);
  }
}

function refreshHard() { const out = $("#hardout"); if (out) out.textContent = Card.hardRules(toCard()); }

function renderHardFile(main) {
  const file = el("div", "card");
  const head = el("div", "fieldhead");
  head.append(el("h3", null, "The block as it ships"));
  if (state.hard.edited != null) head.append(el("span", "badge", "edited by hand"));
  file.append(head);
  const text = Card.hardRules(toCard());
  const row = el("div", "row buttons");
  if (hardEditing || state.hard.edited != null) {
    const area = el("textarea", "hardedit");
    area.rows = 24;
    area.value = text;
    area.oninput = () => { state.hard.edited = area.value; save(); renderRail(); };
    file.append(area);
    const back = el("button", "ghost danger", "Throw my edits away");
    back.onclick = () => {
      if (!confirm("Drop the hand edits and go back to the block your answers build?")) return;
      state.hard.edited = null; hardEditing = false; save(); render();
    };
    row.append(back);
    file.append(el("p", "note", "While this is edited by hand, the answers above no longer change it."));
  } else {
    const out = el("pre", "output", text);
    out.id = "hardout";
    file.append(out);
    const edit = el("button", "ghost", "Edit it by hand");
    edit.onclick = () => { hardEditing = true; render(); };
    row.append(edit, copyButton(() => Card.hardRules(toCard())));
  }
  file.append(row);
  main.append(file);
}

function copyButton(text) {
  const copy = el("button", "ghost", "Copy it");
  copy.onclick = async () => {
    await navigator.clipboard.writeText(text());
    copy.textContent = "Copied";
    setTimeout(() => (copy.textContent = "Copy it"), 1500);
  };
  return copy;
}

/* ----------------------------------------------------------------- cast */
function renderCast() {
  const main = $("#main");
  sectionHeading(main, stepTitle("cast", "The cast"),
    "Everybody the story needs besides the leads. Naming them stops the model from inventing somebody else. Never add a person whose existence is itself a secret.", TIPS.cast);
  main.append(askRows(main, "cast", "Add a person"));
  const lines = rowsOf("cast").map((c) => Card.embed(c.embed)).filter(Boolean).join("\n");
  if (lines) shipCard(main, "The embeds as they ship", lines);
}

/* ------------------------------------------------------------- scenario */
function renderScenario() {
  const main = $("#main"), card = toCard();
  const part = (id, text) => {
    const s = section(id);
    main.append(el("hr", "enginerule"));
    sectionHeading(main, s.title, s.blurb, null);
    askAll(main, id);
    if (id === "world")
      state.characters.forEach((_, index) => main.append(ask(`char.${index}.part`, ["part", charName(index), PART_HELP, { rows: 3 }], index)));
    shipCard(main, "The block as it ships", text);
  };
  sectionHeading(main, stepTitle("scenario", "The scenario"), "Four pieces, in the order they ship.", TIPS.scenario);
  part("story", Card.story(card));
  part("engine", Card.engine(card));
  part("world", Card.world(card));
  part("rulesblock", Card.scenarioRules(card));
}

/* ---------------------------------------------------------- rule blocks */
function renderRules() {
  const main = $("#main"), card = toCard();
  sectionHeading(main, stepTitle("rules", "Rule blocks"), "Fixed text that goes inside the card, right after the scenario rules.", TIPS.rules);
  for (const [name, text] of [["The always 21 rule", ALWAYS_21], ["Kinks Matter", Card.kinksMatter(card)]]) {
    const fixed = el("div", "card");
    const head = el("div", "fieldhead");
    head.append(el("h3", null, name), el("span", "badge", "every card"));
    fixed.append(head, el("pre", "rulebox", text));
    main.append(fixed);
  }
  for (const rule of RULE_MENU) {
    const box = el("div", "card");
    const label = el("label", "toggle");
    const on = el("input");
    on.type = "checkbox";
    on.checked = !!state.rules[rule.id];
    on.onchange = () => { state.rules[rule.id] = on.checked; save(); render(); };
    label.append(on, el("span", null, rule.name));
    box.append(label);
    box.append(el("p", "help", rule.why));
    if (rule.slots && state.rules[rule.id])
      for (const [id, slotLabel, slotHelp, placeholder] of rule.slots)
        box.append(ask(`narrator.${id}`, [`narrator_${id}`, slotLabel, slotHelp, { short: true, placeholder }]));
    box.append(el("pre", "rulebox", rule.id === "narrator" ? Card.narrator(card) : RULE_BLOCKS[rule.id]));
    main.append(box);
  }
}

/* -------------------------------------------------------------- secrets */
function renderSecrets() {
  const main = $("#main"), s = section("secrets");
  sectionHeading(main, stepTitle("secrets", s.title), s.blurb, TIPS.secrets);
  askAll(main, "secrets");
  shipCard(main, "The block as it ships", Card.secrets(toCard()));
}

function toggleSwitch(label, checked, onChange) {
  const wrap = el("div", "switchrow");
  const sw = el("button", "switch" + (checked ? " on" : ""));
  sw.type = "button";
  sw.append(el("span", "switchtrack"));
  sw.append(el("span", "switchword", checked ? "on" : "off"));
  sw.onclick = () => onChange(!checked);
  wrap.append(sw);
  wrap.append(el("span", "switchlabel", label));
  return wrap;
}

function renderAiSwitch() {
  const slot = $("#aiswitch");
  slot.innerHTML = "";
  slot.append(toggleSwitch("AI assist", state.ai.on, (on) => {
    state.ai.on = on;
    if (on) activeSection = "ai";
    else if (activeSection === "ai" || activeSection === "review") activeSection = "bible";
    save();
    render();
  }));
  slot.append(tip(TIPS.ai));
}


/* ------------------------------------------------------------- trackers */
function renderTrackers() {
  const main = $("#main");
  sectionHeading(main, stepTitle("trackers", "Trackers"),
    "The time and a stat line for everybody in the scene are in every card. Add a tracker of your own only when the story turns on it.", TIPS.trackers);
  main.append(askRows(main, "tracker", "Add a tracker"));
  shipCard(main, "The block as it ships", Card.tracker(toCard()));
}

/* ------------------------------------------------------------- greeting */
function renderGreeting() {
  const main = $("#main"), s = section("greeting");
  sectionHeading(main, stepTitle("greeting", s.title), s.blurb, TIPS.greeting);
  pickRow(main, "The style", "Pick one before you write.", GREETING_STYLES, [state.style], (id, on) => { state.style = on ? id : ""; save(); render(); });
  askAll(main, "greeting");
  shipCard(main, "The greeting as it ships", Card.greeting(toCard()));
  const html = el("div", "card");
  html.append(toggleSwitch("tipsy.chat is using HTML for this card", !!state.tipsyHtml, (on) => { state.tipsyHtml = on; save(); render(); }));
  html.append(el("p", "help", "Off, the tipsy greeting is the same words with <p></p> between paragraphs. On, the same words go out as HTML. The other files always keep the plain greeting."));
  main.append(html);
}

/* ----------------------------------------------------------- promo page */
function renderPromo() {
  const main = $("#main"), s = section("promo");
  sectionHeading(main, stepTitle("promo", s.title), s.blurb, TIPS.promo);
  const on = el("div", "card");
  on.append(toggleSwitch("Make a promo page for this card", state.promo.on, (v) => { state.promo.on = v; save(); render(); }));
  main.append(on);
  if (!state.promo.on) return;

  const look = state.promo.look;
  const card = el("div", "card");
  const head = el("div", "cardhead");
  head.append(el("h3", null, "The look"));
  const roll = el("button", "mini", "Roll another look");
  roll.onclick = () => { state.promo.look = Promo.rollLook(); save(); render(); };
  head.append(roll);
  card.append(head);
  const colors = el("div", "swatches");
  for (const [id, label] of Promo.COLORS) {
    const wrap = el("label", "swatch");
    const input = el("input");
    input.type = "color";
    input.value = look[id];
    input.oninput = () => { look[id] = input.value; save(); drawPromo(); };
    wrap.append(input, el("span", null, label));
    colors.append(wrap);
  }
  card.append(colors);
  for (const [id, label, options] of [["body", "Body font", Object.keys(Promo.FONTS)], ["head", "Headline font", Object.keys(Promo.FONTS)], ["motif", "Backdrop", Object.keys(Promo.MOTIFS)]])
    card.append(pickList(label, options.map((o) => [o, o]), look[id], (v) => { look[id] = v; save(); drawPromo(); }));
  main.append(card);

  askAll(main, "promo");
  main.append(el("h3", "castheading", say("Graphics from {Name}'s life")));
  main.append(el("p", "help", "Two to four. A graphic that would fit another character is the wrong one."));
  const add = askRows(main, "device", "Add a graphic", (box, index) =>
    box.append(pickList("What it is", Object.entries(Promo.DEVICES), state.lists.device[index].kind || "letter", (v) => { state.lists.device[index].kind = v; save(); drawPromo(); })));
  if (state.lists.device.length < 4) main.append(add);

  const out = el("div", "card");
  out.append(el("h3", null, "The page"));
  const stage = el("div", "stage");
  stage.id = "stage";
  out.append(stage);
  const row = el("div", "row buttons");
  row.append(copyButton(() => Promo.promoHtml(toPage())));
  out.append(row);
  main.append(out);
  main.oninput = () => { if (activeSection === "promo") drawPromo(); };
  drawPromo();
}
function pickList(label, options, picked, onPick) {
  const wrap = el("div", "row");
  wrap.append(el("label", null, label));
  const select = el("select");
  for (const [id, text] of options) {
    const option = el("option", null, text);
    option.value = id;
    option.selected = id === picked;
    select.append(option);
  }
  select.onchange = () => onPick(select.value);
  wrap.append(select);
  return wrap;
}
// This site allows no inline styles and no outside pictures, and it should stay
// that way. So the page is parsed on the side, each style is set by script, and
// a picture shows as a box with its slot name in it.
function drawPromo() {
  const stage = $("#stage");
  if (!stage) return;
  const parsed = new DOMParser().parseFromString(Promo.promoHtml(toPage()).replace(/(<[^>]*?) style="/g, '$1 data-look="'), "text/html");
  const copy = (from) => {
    if (from.nodeType === 3) return document.createTextNode(from.data);
    const picture = from.tagName === "IMG";
    const node = el(picture ? "div" : from.tagName.toLowerCase(), picture ? "shotslot" : null, picture ? from.getAttribute("alt") : null);
    node.style.cssText = from.dataset.look || "";
    if (!picture) for (const child of from.childNodes) if (child.nodeType === 1 || child.nodeType === 3) node.append(copy(child));
    return node;
  };
  stage.replaceChildren(...[...parsed.body.children].map(copy));
}

/* ----------------------------------------------------------------- tags */
function pickedTags() {
  const picked = Object.keys(state.tags).filter((t) => state.tags[t]);
  const extra = (state.extraTags || "").split(",").map((t) => t.trim()).filter(Boolean);
  return [...new Set([...picked, ...extra])];
}

function renderTags() {
  const main = $("#main");
  sectionHeading(main, stepTitle("tags", "Tags"), `Tick what fits. ${TAG_LIMIT} at most on a card, and the card has to earn every one.`, TIPS.tags);
  const picked = pickedTags();
  const counter = el("p", "note", `${picked.length} of ${TAG_LIMIT} picked.`);
  const clear = el("button", "mini danger", "Clear all");
  clear.onclick = () => { state.tags = {}; state.extraTags = ""; save(); render(); };
  const countRow = el("div", "row buttons");
  countRow.append(counter, clear);
  main.append(countRow);

  main.append(fieldBox("extraTags", "Your own tags",
    "Separated by commas. The sites take words that are not on the list below — nsfw and original are both tags, not switches.",
    state.extraTags || "", (v) => { state.extraTags = v; }, { short: true, placeholder: "nsfw, original, slow burn" }));

  for (const block of TAG_GROUPS) {
    main.append(el("h3", "castheading", block.group));
    const wrap = el("div", "tagwrap");
    for (const name of block.tags) {
      const on = !!state.tags[name];
      const row = el("label", "tagpick" + (on ? " on" : ""));
      const box = el("input");
      box.type = "checkbox";
      box.checked = on;
      box.onchange = () => {
        if (box.checked && pickedTags().length >= TAG_LIMIT) {
          box.checked = false;
          return status(`That is the limit — a card carries ${TAG_LIMIT} tags. Untick one first.`, true);
        }
        state.tags[name] = box.checked;
        row.classList.toggle("on", box.checked);
        counter.textContent = `${pickedTags().length} of ${TAG_LIMIT} picked.`;
        save(); renderRail();
      };
      row.append(box);
      row.append(el("span", null, name));
      wrap.append(row);
    }
    main.append(wrap);
  }
}

/* -------------------------------------------------------------- ai panel */
function renderAI() {
  const main = $("#main");
  sectionHeading(main, "AI assist", null, TIPS.ai);
  const pitch = el("div", "card");
  pitch.append(el("p", "blurb",
    "Optional. Write everything in plain English, then run Enhance. The model is handed the whole build and writes what is missing."));
  pitch.append(el("p", "warnline",
    "You do not use what the AI gives you as is. Use it as a starting point — edit, rewrite, expand. If you publish a bot written entirely by AI, people WILL notice, and they will NOT have a good time."));
  main.append(pitch);

  if (!state.ai.on) {
    const off = el("div", "card");
    off.append(el("p", null, "AI assist is off. Turn it on with the switch at the top of the page."));
    main.append(off);
    return;
  }

  const card = el("div", "card");
  const vendorRow = row("Vendor", "Who runs the model. Your key goes straight to them from your browser — this page has no server to send it to.");
  const select = el("select");
  for (const [id, vendor] of Object.entries(VENDORS)) {
    const option = el("option", null, vendor.label);
    option.value = id;
    if (state.ai.vendor === id) option.selected = true;
    select.append(option);
  }
  select.onchange = () => { state.ai.vendor = select.value; state.ai.model = ""; save(); render(); };
  vendorRow.append(select);
  card.append(vendorRow);

  const vendor = VENDORS[state.ai.vendor];

  if (vendor.needsBaseUrl) {
    const urlRow = row("Server address", "The address your own server listens on. Ollama's default is http://localhost:11434/v1.");
    const url = el("input");
    url.placeholder = vendor.baseUrlHint;
    url.value = state.ai.baseUrl || vendor.baseUrlHint;
    url.oninput = () => { state.ai.baseUrl = url.value.trim(); save(); };
    urlRow.append(url);
    card.append(urlRow);
    const notes = el("ul", "setup");
    for (const line of vendor.setup) notes.append(el("li", null, line));
    card.append(notes);
  }

  const keyRow = row(vendor.keyOptional ? "API key (optional)" : "API key",
    "Kept in this browser only. Without “remember”, it is forgotten when you close the tab.");
  const key = el("input");
  key.type = "password";
  key.placeholder = vendor.keyHint;
  key.value = apiKey;
  key.oninput = () => { apiKey = key.value.trim(); storeKey(); };
  keyRow.append(key);
  card.append(keyRow);

  const remember = el("label", "toggle small");
  const rbox = el("input");
  rbox.type = "checkbox";
  rbox.checked = state.ai.remember;
  rbox.onchange = () => { state.ai.remember = rbox.checked; save(); storeKey(); };
  remember.append(rbox, el("span", null, "Remember the key on this device"));
  card.append(remember);

  if (vendor.keyUrl) {
    const link = el("p", "help");
    link.append(document.createTextNode("Get a key: "));
    const a = el("a", null, vendor.keyUrl);
    a.href = vendor.keyUrl; a.target = "_blank"; a.rel = "noreferrer";
    link.append(a);
    card.append(link);
  }

  const modelRow = row("Model", "Load the list to see what your key can reach, or type an id yourself.");
  const model = el("input");
  model.placeholder = vendor.fallbackModels[0] || "load the list, or type a model id";
  model.value = state.ai.model || vendor.fallbackModels[0] || "";
  model.oninput = () => { state.ai.model = model.value.trim(); save(); };
  modelRow.append(model);
  const list = el("button", "mini", "Load models");
  list.onclick = async () => {
    list.disabled = true; list.textContent = "Loading…";
    try {
      const ids = await vendor.listModels(apiKey, { baseUrl: state.ai.baseUrl });
      const picker = el("select");
      for (const id of ids) {
        const option = el("option", null, id);
        option.value = id;
        if (id === state.ai.model) option.selected = true;
        picker.append(option);
      }
      picker.onchange = () => { state.ai.model = picker.value; save(); };
      modelRow.replaceChild(picker, model);
      state.ai.model = state.ai.model || ids[0];
      save();
    } catch (err) {
      status(`Could not list models — ${err.message}`, true);
    } finally {
      list.disabled = false; list.textContent = "Load models";
    }
  };
  modelRow.append(list);
  card.append(modelRow);
  main.append(card);

  main.append(fieldBox("ai_instruction", "Anything to tell the model?",
    "Optional. Plain English. \"Keep her colder than I wrote her.\" \"She should read as tired, not sad.\"",
    state.ai.instruction, (v) => { state.ai.instruction = v; },
    { tip: "This rides along with your lore and your written fields." }));

  const lore = el("div", "card");
  lore.append(toggleSwitch("Let the AI invent the lore and the secrets you left empty", !!state.ai.fillLore, (on) => { state.ai.fillLore = on; save(); render(); }));
  lore.append(el("p", "help", "Off, an empty question stays yours, and the history file marks it as open. The name is always yours."));
  main.append(lore);

  const blanks = blanksList();
  const go = el("button", "go", "Enhance the card");
  go.onclick = () => confirmThenEnhance(go, main);
  main.append(go);
  main.append(el("p", "note",
    `${blanks.length} blank${blanks.length === 1 ? "" : "s"} to write. Nothing you typed is overwritten: where you wrote something, the AI version lands beside yours in Review and you pick which one exports. Run it again later and anything the AI has already written is left alone.`));
}

function row(label, tipText) {
  const wrap = el("div", "row");
  const labelWrap = el("div", "rowlabel");
  labelWrap.append(el("label", null, label));
  labelWrap.append(tip(tipText));
  wrap.append(labelWrap);
  return wrap;
}

/* --------------------------------------------------------------- review */
function renderReview() {
  const main = $("#main");
  sectionHeading(main, "Review", "Your words on the left, the AI's on the right. Pick one per field — the one you pick is the one that exports.", TIPS.review);

  const hits = allLintHits();
  const check = el("div", "card" + (hits.length ? " warn" : ""));
  const checkHead = el("div", "fieldhead");
  checkHead.append(el("h3", null, hits.length
    ? `${hits.length} thing${hits.length > 1 ? "s" : ""} to fix before this card is safe to publish`
    : "Safety check passed"));
  checkHead.append(tip(TIPS.lintflag));
  check.append(checkHead);
  if (hits.length) {
    for (const hit of hits) {
      const line = el("p", "help");
      line.append(el("strong", null, `${hit.where}: `));
      line.append(document.createTextNode(`“${hit.found.join("”, “")}” — ${hit.why}`));
      check.append(line);
    }
  } else {
    check.append(el("p", "help", "No child ages, no pre-adult words, nothing minor-coded — checked across every field, including anything the AI wrote."));
  }
  main.append(check);

  const style = allLintHits(STYLE_LINTS);
  if (style.length) {
    const card = el("div", "card");
    const styleHead = el("div", "fieldhead");
    styleHead.append(el("h3", null, `${style.length} house-style note${style.length > 1 ? "s" : ""}`));
    styleHead.append(tip("The sweep the method runs before a card is delivered. None of it blocks an export — they are the lines worth another look."));
    card.append(styleHead);
    for (const hit of style.slice(0, 40)) {
      const line = el("p", "help");
      line.append(el("strong", null, `${hit.where}: `));
      line.append(document.createTextNode(`“${hit.found.join("”, “")}” — ${hit.why}`));
      card.append(line);
    }
    if (style.length > 40) card.append(el("p", "note", `${style.length - 40} more.`));
    main.append(card);
  }

  const pairs = registry()
    .map((entry) => ({ entry, mine: entry.get(), ai: aiOut(entry.key) }))
    .filter((pair) => pair.mine || pair.ai);

  if (!pairs.some((p) => p.ai)) {
    const none = el("div", "card");
    none.append(el("p", "help", "No AI versions to compare — this is the card as you have written it."));
    main.append(none);
    filePreview(main);
    return;
  }

  const bar = el("div", "row buttons");
  const takeAll = el("button", "go", "Use every AI version");
  takeAll.onclick = () => { pairs.forEach((p) => p.ai && pickAi(p.entry.key, true)); save(); render(); };
  const keepAll = el("button", "ghost", "Keep all of mine");
  keepAll.onclick = () => { pairs.forEach((p) => pickAi(p.entry.key, false)); save(); render(); };
  const only = el("label", "toggle small");
  const onlyBox = el("input");
  onlyBox.type = "checkbox";
  onlyBox.checked = reviewChangedOnly;
  onlyBox.onchange = () => { reviewChangedOnly = onlyBox.checked; render(); };
  only.append(onlyBox, el("span", null, "Only show fields the AI changed"));
  bar.append(takeAll, keepAll, only);
  main.append(bar);

  let lastSection = null;
  for (const pair of pairs) {
    const changed = pair.ai && pair.ai.trim() !== pair.mine.trim();
    if (reviewChangedOnly && !changed) continue;
    if (pair.entry.section !== lastSection) {
      lastSection = pair.entry.section;
      main.append(el("h3", "castheading", lastSection));
    }
    const card = el("div", "card compare");
    const head = el("div", "fieldhead");
    head.append(el("h3", null, pair.entry.label));
    head.append(tip(`From ${pair.entry.section}. The version you pick here is the one that goes into the card.`));
    if (!pair.ai) head.append(el("span", "badge", "no AI version"));
    else if (!changed) head.append(el("span", "badge", "unchanged"));
    card.append(head);
    const cols = el("div", "cols");
    cols.append(versionCol(pair, "mine", "Yours", pair.mine));
    cols.append(versionCol(pair, "ai", "AI version", pair.ai));
    card.append(cols);
    main.append(card);
  }
  filePreview(main);
}

function filePreview(main) {
  const card = el("div", "card");
  const head = el("div", "fieldhead");
  head.append(el("h3", null, `${leadName()}_tipsy.txt`));
  head.append(tip("The card as it goes to tipsy.chat, and the same text the json and the png are built from."));
  card.append(head);
  card.append(el("pre", "output", buildTipsyTxt()));
  const copy = el("button", "ghost", "Copy it");
  copy.onclick = async () => {
    await navigator.clipboard.writeText(buildTipsyTxt());
    copy.textContent = "Copied";
    setTimeout(() => (copy.textContent = "Copy it"), 1500);
  };
  card.append(copy);
  main.append(card);
}

function versionCol(pair, which, title, text) {
  const using = usingAi(pair.entry.key) ? "ai" : "mine";
  const chosenNow = using === which;
  const col = el("div", "col" + (chosenNow ? " picked" : ""));
  const head = el("div", "colhead");
  head.append(el("strong", null, title));
  if (text) {
    const pick = el("button", "mini" + (chosenNow ? " on" : ""), chosenNow ? "In use" : "Use this");
    pick.onclick = () => { pickAi(pair.entry.key, which === "ai"); save(); render(); };
    head.append(pick);
  }
  col.append(head);
  col.append(el("p", "coltext", text || "—"));
  for (const hit of lintText(text)) {
    const warn = el("p", "lint");
    warn.append(el("strong", null, `Safety check, ${hit.label}: `));
    warn.append(document.createTextNode(`“${hit.found.join("”, “")}”`));
    col.append(warn);
  }
  return col;
}


/* --------------------------------------------------------------- export */
// The check the method runs before a card is delivered: the size of every
// block, then every line worth another look.
function renderCheck(main) {
  const rows = Card.sizes(toCard());
  const off = rows.filter((r) => r.bad), style = allLintHits(STYLE_LINTS);
  const card = el("div", "card" + (off.length ? " warn" : ""));
  card.append(el("h3", null, "The check"));
  const table = el("div", "sizes");
  for (const r of rows) {
    table.append(el("span", null, r.label));
    const goal = r.low ? `${r.low.toLocaleString("en-US")} to ${r.high.toLocaleString("en-US")}` : r.high ? `${r.high.toLocaleString("en-US")} at most` : "";
    table.append(el("span", r.bad ? "off" : null, `${r.size.toLocaleString("en-US")} ${r.unit}${r.bad ? `, too ${r.bad} (${goal})` : ""}`));
  }
  card.append(table);
  for (const hit of style) {
    const line = el("p", "help");
    line.append(el("strong", null, `${hit.where}: `));
    line.append(document.createTextNode(`“${hit.found.join("”, “")}”. ${hit.why}`));
    card.append(line);
  }
  main.append(card);
}

function cardFiles() {
  const name = leadName().replace(/[\\/:*?"<>|]+/g, "").trim() || "Card", card = toCard();
  const files = [
    [`${name}_Card.txt`, Card.cardFile(card)],
    [`${name}_tipsy.txt`, buildTipsyTxt()],
    [`${name}_sillytavern.json`, JSON.stringify(Card.sillyTavern(card), null, 2)],
    [`${name}.json`, JSON.stringify(buildSiteJson(), null, 2)],
    [`${name}_History.txt`, historyFile()],
  ];
  if (state.promo.on) files.push([`${name}_Craveu.html`, Promo.promoHtml(toPage())], [`${name}.md`, Promo.promoMd(toPage())]);
  return { name, files };
}

function renderExport() {
  const main = $("#main");
  sectionHeading(main, "Export the card", null, TIPS.export);
  const stop = (title, text, label, to) => {
    const warn = el("div", "card warn");
    warn.append(el("h3", null, title));
    warn.append(el("p", "help", text));
    const jump = el("button", "go", label);
    jump.onclick = () => { activeSection = to; render(); };
    warn.append(jump);
    main.append(warn);
  };
  const hits = allLintHits(), age = ageProblem();
  if (hits.length) {
    stop(`${hits.length} unresolved safety check${hits.length > 1 ? "s" : ""}`, "Each one is below, in the field it sits in.", "Back to the lore", "bible");
    const card = el("div", "card warn");
    for (const hit of hits) {
      const line = el("p", "help");
      line.append(el("strong", null, `${hit.where}: `));
      line.append(document.createTextNode(`“${hit.found.join("”, “")}”. ${hit.why}`));
      card.append(line);
    }
    main.append(card);
  }
  if (age) stop("An age is too low", age, "Back to the lore", "bible");
  if (state.promo.on) {
    const open = Promo.openSlots(toPage());
    if (open.length) stop("The promo page still needs art", open.join(", "), "Back to the promo page", "promo");
  }
  renderCheck(main);

  const meta = el("div", "card");
  meta.append(el("h3", null, "Who made it"));
  meta.append(fieldBox("creator", "Creator", "Your name or handle, as you want it on the card.",
    state.meta.creator || "", (v) => { state.meta.creator = v; }, { short: true }));
  meta.append(fieldBox("version", "Card version", "Change it when you upload the card again.",
    state.meta.version || "", (v) => { state.meta.version = v; }, { short: true, placeholder: "v6" }));
  main.append(meta);

  const lead = state.characters[0];
  const box = el("div", "card");
  const boxHead = el("div", "fieldhead");
  boxHead.append(el("h3", null, "Download"));
  boxHead.append(tip("The Card txt is the whole card in order. The tipsy txt is split into the three boxes tipsy.chat asks for. The sillytavern json is the character file, and the other json is for linkin.love and CraveU."));
  box.append(boxHead);
  const { name, files } = cardFiles();
  const names = files.map(([file]) => file).concat(lead.image ? [`${name}.png`] : []);
  const list = el("ul", "ridelist");
  names.forEach((file) => list.append(el("li", null, file)));
  box.append(list);
  if (!lead.image) box.append(el("p", "note", "Add a picture on step 1 and the card comes as a .png too, with the character written inside the file."));
  const grab = el("button", "go", "Download the card (.zip)");
  grab.disabled = !!age;
  grab.onclick = async () => {
    grab.disabled = true;
    try {
      const now = cardFiles();
      const out = now.files.map(([file, text]) => ({ name: file, bytes: textBytes(text) }));
      if (lead.image) out.push({ name: `${now.name}.png`, bytes: embedCard(await toPngBytes(lead.image), Card.sillyTavern(toCard()).data) });
      downloadBlob(`${now.name}.zip`, makeZip(out));
      status(`Saved ${now.name}.zip.`);
    } catch (err) { status(err.message, true); }
    finally { grab.disabled = false; }
  };
  box.append(grab);
  main.append(box);

  const show = (title, text) => {
    const card = shipCard(main, title, text, "Nothing written yet.");
    card.append(copyButton(() => text));
  };
  const card = toCard();
  show("Description", Card.description(card));
  show("Scenario", Card.scenario(card));
  show("Greeting", Card.greeting(card));
  show(`${name}_tipsy.txt`, buildTipsyTxt());

  const buttons = el("div", "row buttons");
  const saveWork = el("button", "ghost", "Save your work (.json)");
  saveWork.onclick = () => download(`${name}-builder-save.json`, JSON.stringify(state, null, 2));
  const loadWork = el("button", "ghost", "Open a saved build");
  const picker = el("input");
  picker.type = "file";
  picker.accept = ".json,application/json";
  picker.hidden = true;
  picker.onchange = async () => {
    const file = picker.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || !parsed.characters) throw new Error("That file is not a builder save.");
      if (!parsed.lists) throw new Error("That save is from the old method. Its fields are different, so it cannot be opened here.");
      if (!confirm("Replace everything in the builder with that saved build?")) return;
      localStorage.setItem(STORE, JSON.stringify(parsed));
      location.reload();
    } catch (err) { status(err.message, true); }
  };
  loadWork.onclick = () => picker.click();
  const wipe = el("button", "ghost danger", "Start over");
  wipe.onclick = () => {
    if (!confirm("Erase everything in this builder and start a new character?")) return;
    // The names of this card are used up now.
    const spent = [...state.characters.map((_, i) => value(`char.${i}.first_name`)), ...rowsOf("cast").map((c) => Card.embedWho(c.embed).name)];
    const all = usedNames().split(",").concat(spent).map((n) => n.trim()).filter(Boolean);
    setUsedNames([...new Set(all)].join(", "));
    localStorage.removeItem(STORE);
    location.reload();
  };
  buttons.append(saveWork, loadWork, picker, wipe);
  main.append(buttons);
  main.append(el("p", "help", "Everything saves to your device. Nothing is uploaded."));
}

/* ------------------------------------------------------------------ main */
let lastRendered = null;
const PAGES = {
  bible: () => renderSection("bible"), profile: () => renderSection("profile"), psych: () => renderSection("psych"),
  hard: renderHard, cast: renderCast, scenario: renderScenario, rules: renderRules, secrets: renderSecrets, trackers: renderTrackers,
  greeting: renderGreeting, tags: renderTags, promo: renderPromo, ai: renderAI, review: renderReview, export: renderExport,
};
function render() {
  const main = $("#main");
  const sameStep = lastRendered === activeSection;
  const scrollWas = window.scrollY;
  lastRendered = activeSection;
  main.innerHTML = "";
  main.oninput = null;
  renderRail();
  (PAGES[activeSection] || renderExport)();
  if (sameStep) requestAnimationFrame(() => window.scrollTo(0, scrollWas));
  else window.scrollTo(0, 0);
}

/* -------------------------------------------------------------- ai bridge */
function storeKey() {
  sessionStorage.setItem(KEYSTORE, apiKey);
  if (state.ai.remember) localStorage.setItem(KEYSTORE, apiKey);
  else localStorage.removeItem(KEYSTORE);
}

function status(message, bad = false) {
  const bar = $("#status");
  bar.textContent = message;
  bar.className = "status" + (bad ? " bad" : "") + (message ? " show" : "");
  if (message && !bad) setTimeout(() => { bar.className = "status"; }, 4000);
}

// Every blank the AI may fill, by key. The keys come back in its reply, so each
// answer lands in its own field.
function blanksList() {
  return registry().filter((entry) => !entry.skip && !entry.get().trim() && !aiOut(entry.key).trim());
}
function blanksSheet() {
  const lines = blanksList().map((entry) =>
    `${entry.key}: [FILL: ${entry.label}.${entry.help ? ` ${entry.help}` : ""}${entry.opts.opt ? " Leave this line out when the card has no need for it." : ""}]`);
  if (!lines.length) return "";
  return [
    "BLANKS. Every line below is empty in the build. Fill each one: keep the key and the colon, and replace the whole [FILL: ...] bracket with your writing. One answer per line unless the label asks for several lines, and then keep every line under that same key.",
    ...lines,
  ].join("\n");
}

// Everything the model needs that is not in the card text itself.
function buildContext() {
  const out = [], card = toCard();
  const types = [...Card.typesOf(card), ...(state.hard.cnc ? [CNC] : [])];
  if (types.length)
    out.push(`THE TYPE: ${types.map((t) => `${t.label} (${say(t.cue)})`).join("; ")}. The fixed lines of each type are already in the card. Fill their blanks and nothing else. What to decide for this type: ${types.map((t) => say(t.decide)).join(" ")}`);
  if (state.hard.edited != null) out.push("The author has edited the Hard Rules by hand. Leave them alone.");
  const plan = value("char.0.eng_plan").trim(), loop = value("char.0.eng_sex").trim();
  if (plan) out.push(`WHAT IS GOING TO HAPPEN DURING PLAY, in the author's words. Turn it into the plot engine. Never hand it back as written, and add no story event that is not in it:\n${plan}`);
  if (loop) out.push(`WHEN {{user}} KEEPS ASKING FOR SEX, the character does this, and the plot engine says so: ${loop}`);
  const style = GREETING_STYLES.find((s) => s.id === state.style);
  if (style) out.push(`GREETING STYLE: ${style.label}. ${style.cue}`);
  const names = usedNames().trim();
  if (names) out.push(`NAMES YOU MAY NOT GIVE TO ANYBODY NEW: ${names}.`);
  const tags = pickedTags();
  if (tags.length) out.push(`TAGS the author picked, and the card has to earn every one: ${tags.join(", ")}.`);
  out.push("THE BUILDER ASSEMBLES THESE AFTER YOU: the Hard Rules headings and fixed lines, the scenario rules, Kinks Matter, the rule blocks, the wrapper of the secrets, and the Scene Continuity Tracker. Do not write them and do not repeat them.");
  return out;
}

// The lore is not in the card, so it rides along.
function loreNotes() {
  const fields = section("bible").fields.filter(([id]) => !["first_name", "gender", "age"].includes(id));
  return state.characters.map((_, index) => {
    const lines = fields.map(([id, label]) => [say(label, index), value(`char.${index}.${id}`).trim()])
      .filter(([, text]) => text).map(([label, text]) => `  ${label}: ${text}`);
    return lines.length ? `${charName(index)}:\n${lines.join("\n")}` : "";
  }).filter(Boolean).join("\n\n");
}

function unfinishedSteps() {
  return activeSteps()
    .filter((step) => !["ai", "review", "export", "promo", "cast", "trackers", "secrets"].includes(step.id))
    .map((step) => ({ step, status: stepState(step.id) }))
    .filter(({ status }) => status.state !== "done");
}

function confirmThenEnhance(button, main) {
  main.querySelectorAll(".precheck").forEach((n) => n.remove());
  if (!hasType()) {
    const card = el("div", "card precheck warn");
    card.append(el("h3", null, "No type picked yet"));
    card.append(el("p", "help", "The type decides how the character behaves, and that is not the AI's to pick. Pick it on step 2 first."));
    const jump = el("button", "go", "Go to the Hard Rules");
    jump.onclick = () => { activeSection = "hard"; render(); };
    card.append(jump);
    main.append(card);
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return;
  }
  const loose = unfinishedSteps();
  if (!loose.length) return enhanceAll(button);

  const card = el("div", "card precheck warn");
  const problems = loose.filter((l) => l.status.state === "problem");
  card.append(el("h3", null, problems.length
    ? "Some steps have a problem, and some are unfinished"
    : "Some steps are not finished"));
  card.append(el("p", "help", "The AI works from what is there. Anything still empty is the AI's to invent, which is rarely what you want. Worth a look before you spend a request:"));
  const list = el("ul", "ridelist");
  for (const { step, status: how } of loose) {
    const what = how.state === "problem" ? "has a problem"
      : how.state === "empty" ? "nothing written"
      : `part written${how.count ? ` — ${how.count}` : ""}`;
    const item = el("li", null, "");
    const link = el("button", "linky", step.label);
    link.onclick = () => { activeSection = step.id; render(); };
    item.append(link, document.createTextNode(` — ${what}`));
    list.append(item);
  }
  card.append(list);

  const row = el("div", "row buttons");
  const goOn = el("button", "go", "Write it anyway");
  goOn.onclick = () => { card.remove(); enhanceAll(button); };
  const stop = el("button", "ghost", "Cancel");
  stop.onclick = () => card.remove();
  row.append(goOn, stop);
  card.append(row);
  main.append(card);
  card.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function enhanceAll(button) {
  const vendor = VENDORS[state.ai.vendor];
  if (!apiKey && !vendor.keyOptional) return status("Add your API key first.", true);
  const model = state.ai.model || vendor.fallbackModels[0];
  if (!model) return status("Pick a model first.", true);
  const anything = registry().some((entry) => entry.get().trim());
  if (!anything) return status("Write something first — the model works from what you put in.", true);

  // A card carries three locks, so the ones that are missing are blanks too.
  while (state.hard.edited == null && state.lists.lock.length < LOCKS_MIN) state.lists.lock.push({});

  button.disabled = true;
  const label = button.textContent;
  button.textContent = "Writing…";

  try {
    status(`Sending the whole build to ${vendor.label} (${model})…`);
    const { system, user } = buildFileRequest({
      file: buildTipsyTxt(),
      lore: loreNotes(),
      context: buildContext(),
      blanks: blanksSheet(),
      instruction: state.ai.instruction,
    });
    const image = state.characters.find((c) => c.image);
    const reply = await vendor.complete(apiKey, model, system, user,
      { baseUrl: state.ai.baseUrl, image: image ? image.image : null });

    const { written, kept } = readReply(reply);
    if (!written && !kept) throw new Error("The model sent back something this builder could not read. Try again, or try a stronger model.");
    save();
    activeSection = "review";
    render();
    status(written
      ? `${written} field${written === 1 ? "" : "s"} came back${kept ? `, and ${kept} the AI had already written were left alone` : ""}. Yours are untouched — compare them and pick.`
      : `Nothing new to write — the ${kept} field${kept === 1 ? "" : "s"} the AI had already written were left alone.`);
  } catch (err) {
    status(err.message, true);
    save();
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
}

function readReply(reply) {
  const text = String(reply || "").replace(/```[a-z]*\n?/gi, "");
  const known = byKey();
  const isKey = (line) => {
    const match = line.match(/^\s*([a-z]+(?:\.[A-Za-z0-9_-]+)+)\s*:\s*(.*)$/);
    return match && known[match[1]] ? match : null;
  };

  const answers = {};
  let key = null, buffer = [];
  const flush = () => {
    if (key) {
      const value = buffer.join("\n").trim();
      if (value) answers[key] = value;
    }
    key = null; buffer = [];
  };
  for (const raw of text.split("\n")) {
    const match = isKey(raw);
    if (match) {
      flush();
      key = match[1];
      buffer = match[2] ? [match[2]] : [];
      continue;
    }
    if (key) buffer.push(raw.replace(/\r$/, ""));
  }
  flush();

  let written = 0, kept = 0;
  for (const [id, value] of Object.entries(answers)) {
    const clean = value.replace(/^\[FILL:[\s\S]*?\]$/i, "").trim();
    if (!clean || /^\[FILL:/i.test(clean)) continue;
    if (aiOut(id).trim()) { kept++; continue; }        // a second run fills the gaps only
    const own = known[id].get().trim();
    if (clean === own) continue;
    setAi(id, clean);
    if (!own) pickAi(id, true);                        // nothing to compare against
    written++;
  }
  return { written, kept };
}

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = el("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function download(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = el("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}


document.addEventListener("click", (e) => { if (!e.target.closest(".qmark")) hideTips(); });
window.addEventListener("scroll", hideTips, true);

if (hasOldSave() && !localStorage.getItem(STORE)) {
  setTimeout(() => status("A build from the old method is still saved in this browser. The method changed, so it is not loaded here. The old save is untouched.", true), 400);
}

render();
