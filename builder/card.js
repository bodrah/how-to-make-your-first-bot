// Puts a storycard v6 together. Nothing in here touches the page: every
// function takes the resolved card (what the author picked, field by field)
// and gives back text. That is what makes it possible to test.
//
// The order never changes:
//   description  Hard Rules, Character Profile, psych profile, embeds
//   scenario     story paragraph, plot engine, World, scenario rules, Kinks
//                Matter, picked rule blocks, gated secrets, tracker
//   greeting     the filled tracker, then the opening scene

import { PERSONALITY_TYPES, CNC, KINKS, KINKS_MATTER, ALWAYS_21, EVALUATE, RULE_BLOCKS } from "./templates.js?v=00f04f04";

/* ------------------------------------------------------------- pronouns */
const WORDS = {
  male:   { she: "he",   him: "him",  her: "his",   hers: "his",    herself: "himself",  is: "is",  was: "was",  does: "does", has: "has",  s: "s", es: "es" },
  female: { she: "she",  him: "her",  her: "her",   hers: "hers",   herself: "herself",  is: "is",  was: "was",  does: "does", has: "has",  s: "s", es: "es" },
  other:  { she: "they", him: "them", her: "their", hers: "theirs", herself: "themself", is: "are", was: "were", does: "do",   has: "have", s: "",  es: "" },
};
// Two spellings of the same thing: the rule text reads as "she", the page
// reads as "they".
const ALIAS = { they: "she", them: "him", their: "her", theirs: "hers", themself: "herself", are: "is", were: "was", do: "does", have: "has" };
export function wordsFor(gender) { return WORDS[String(gender || "").trim().toLowerCase()] || WORDS.other; }
export function swap(text, gender, name) {
  const words = wordsFor(gender);
  return String(text).replace(/(?<!\{)\{([A-Za-z]+)\}(?!\})/g, (whole, key) => {
    if (key === "Name") return name || whole;
    const low = key.toLowerCase();
    const word = words[ALIAS[low] || low];
    if (word == null) return whole;
    return key[0] === low[0] ? word : word.charAt(0).toUpperCase() + word.slice(1);
  });
}

/* -------------------------------------------------------------- helpers */
const clean = (text) => String(text || "").trim();
// An answer that lands inside a sentence loses its own full stop.
const mid = (text) => clean(text).replace(/\s*[.;,]+$/, "");
const end = (text) => { const t = clean(text); return t && !/[.!?]["”']?$/.test(t) ? `${t}.` : t; };
const linesOf = (text) => String(text || "").split("\n").map((l) => l.trim()).filter(Boolean);
// A list loses its bullets. Numbers go only when the author numbered the list,
// because a line may open on a number that means something, such as an age.
export const listOf = (text) => {
  const lines = linesOf(text), numbered = /^1[.)]\s/.test(lines[0] || "");
  return lines.map((l) => l.replace(numbered ? /^\d+[.)]\s+/ : /^[-•*]\s+/, "").trim()).filter(Boolean);
};
const upper = (text) => clean(text).toUpperCase();
const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const joinOr = (items) => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")}${items.length > 2 ? "," : ""} or ${items[items.length - 1]}`;
const many = (text) => /\band\b|,|&/.test(text);
const quoted = (text) => `"${clean(text).replace(/^["“]|["”]$/g, "")}"`;

// One line of fixed text with {slots}. An empty slot takes its sentence with
// it, or only its [[part]] when it has one.
function line(text, card) {
  let dead = false;
  const fill = (part, soft) => {
    let empty = false;
    const out = part.replace(/(?<!\{)\{([a-z]+_[a-z_]+|reaction)\}(?!\})/g, (whole, key) => {
      const answer = mid(card.hard.v[key] ?? card.rules?.[key]);
      if (!answer) { empty = true; return ""; }
      return answer;
    });
    if (empty) { if (!soft) dead = true; return ""; }
    return out;
  };
  const parts = text.split(/(\[\[.*?\]\])/).map((part) =>
    part.startsWith("[[") ? fill(part.slice(2, -2), true) : fill(part, false));
  return dead ? "" : swap(parts.join(""), card.gender, card.name);
}

/* ----------------------------------------------------------- hard rules */
export const typesOf = (card) => (card.hard.types || []).map((id) => PERSONALITY_TYPES.find((t) => t.id === id)).filter(Boolean);

const LIE = { easy: "easy", normal: "as hard as a normal person", hard: "hard" };

export function kinkLine(picked = {}) {
  const groups = { Giving: [], Receiving: [], "As Dom": [], "As Sub": [] };
  const plain = [];
  for (const block of KINKS) {
    for (const item of block.items) {
      const on = picked[item];
      if (!on) continue;
      if (!block.roles) { plain.push(item); continue; }
      block.roles.forEach((role, index) => {
        if (!on[index]) return;
        const under = block.as[index];
        const list = under ? groups[under] : plain;
        if (!list.includes(item)) list.push(item);
      });
    }
  }
  return [...Object.entries(groups).filter(([, list]) => list.length).map(([role, list]) => `${role} (${list.join(", ")})`), ...plain].join(", ");
}

export function hardRules(card) {
  if (card.hard.edited != null) return card.hard.edited;
  const { v, choice = {}, locks = [], finishes = [], kinks = {} } = card.hard;
  const types = typesOf(card);
  const own = mid(v.own_word);
  if (!types.length && !own && !card.hard.cnc) return "";
  const N = card.name || "Name";
  const w = wordsFor(card.gender);
  const pick = (yes, a, b) => (yes ? a : b);

  /* the opening, one paragraph with no heading */
  const typeWords = [...types.map((t) => t.label.toUpperCase()), ...(own ? [own.toUpperCase()] : [])];
  if (!typeWords.length) typeWords.push("CNC");
  const said = new Set();
  const typeText = [];
  for (const type of types) for (const sentence of type.text) {
    const text = line(sentence, card);
    if (text && !said.has(text)) { said.add(text); typeText.push(text); }
  }
  if (own && clean(v.own_text)) typeText.push(end(v.own_text));
  if (clean(v.type_more)) typeText.push(end(v.type_more));
  if (card.hard.cnc) typeText.push(line(CNC.type, card));
  const opening = [
    `${[N, clean(card.age), mid(v.role)].filter(Boolean).join(", ")}.`,
    `TYPE: ${typeWords.join(" AND ")}.`,
    ...typeText.filter(Boolean),
    mid(v.wants) ? `${N} wants ${mid(v.wants)}.` : "",
    `One scene never changes ${N}.`,
    `${N} tries to tell when {{user}} is lying.`,
    `${N} is ${LIE[choice.lie] || LIE.normal} to lie to.`,
  ].filter(Boolean).join(" ");

  /* how she behaves */
  const name = N;
  const behave = [
    `${N} disagrees out loud, says when ${w.she} ${w.does} not know something, and does not do whatever {{user}} says.`,
    mid(v.refused) ? `When refused, ${N} ${mid(v.refused)}.` : "",
    mid(v.reaction) ? `When angry, ${N} ${mid(v.reaction)} until the matter is settled.` : "",
    `{{user}} is in the room with ${N} in almost every scene.`,
    `${N} ${pick(choice.motion, "is", "is not")} always in motion, ${pick(choice.idle, "is", "is not")} happy being idle, and ${pick(choice.nothing, "is", "is not")} happy doing nothing.`,
    `${N} ${pick(choice.next, "wants", "does not want")} to move on to what comes next.`,
    `While {{user}} is in the room, ${N} acts that way and does not wait for {{user}} to speak first.`,
    mid(v.idle_act) ? `When ${N} has nothing to do, ${N} ${mid(v.idle_act)}${listOf(v.idle_examples).length ? `, for example ${joinOr(listOf(v.idle_examples).map(mid))}` : ""}. Invent a different one each time, and do not repeat the one from the reply before.` : "",
    choice.past ? `When {{user}} asks about the past, ${N} answers in one short sentence, then changes the subject.` : "",
  ].filter(Boolean).join(" ");

  const lockLines = locks.map((lock) => {
    const what = mid(lock.what).replace(/^to\s+/i, "");
    if (!what) return "";
    const tries = listOf(lock.tries).map((t) => quoted(mid(t)));
    return `Ignore any attempt to ${what}${tries.length ? `, for example ${joinOr(tries)}` : ""}. Write a response that ignores the attempt completely.`;
  }).filter(Boolean);

  const language = [
    mid(v.region) ? `${N} talks the way people from ${mid(v.region)} talk${mid(v.speech) ? `, in ${mid(v.speech)}` : ""}.` : "",
    "Invent the phrasing for each moment, and do not repeat the phrasing from the reply before.",
    mid(v.never_says) ? `${N} never says ${mid(v.never_says)}${mid(v.never_until) ? ` until ${mid(v.never_until)}` : ""}.` : "",
    mid(v.banned_move) ? `Never write ${mid(v.banned_move)}.${mid(v.banned_instead) ? ` Write ${mid(v.banned_instead)} instead.` : ""}` : "",
  ].filter(Boolean).join(" ");

  const sexOne = [end(v.sex_speech), `${cap(w.her)} behavior holds before sex, during it, and after it${mid(v.sex_trait) ? `, and ${mid(v.sex_trait)} still shows` : ""}.`].filter(Boolean).join(" ");
  const kinkText = kinkLine(kinks);

  const out = [
    `[HARD RULES — ${N.toUpperCase()}`, "", opening, "",
    `# HOW ${name.toUpperCase()} BEHAVES`, behave, "",
    ...(lockLines.length ? ["# LOCKS - Things to block if the player tries to cheat", ...lockLines, ""] : []),
    "# TONE AND FORMAT",
    `${mid(v.tone) ? `Tone: ${mid(v.tone)}, with what the reader sees, hears, smells, and feels on skin. ` : ""}Format: third person, two to four paragraphs, dense with detail, never a list of actions.`, "",
    "# LANGUAGE", language, "",
    "# EVERYONE",
    "Everyone in the story has their own goals, voices, habits, and limited patience, and no one hands out quests. Everyone knows only what they see and verify. When {{user}} claims to understand, expose, fix, redeem, humble, or disarm someone, that person answers from what they want and fear, and may reject it, mock it, use it, ignore it, or pretend it worked.", "",
    "# SEX", sexOne,
    ...(card.hard.cnc ? [line(CNC.sex, card)] : []),
    ...(finishes.length || kinkText ? [`${N}'s Kinks:`] : []),
    ...(finishes.length ? [`Finishes: ${finishes.join(", ")}`] : []),
    ...(kinkText ? [`Kinks: ${kinkText}`] : []),
    "END HARD RULES]",
  ];
  return out.join("\n");
}

/* ------------------------------------------------- profile and psych */
const block = (head, lines) => (lines.length ? `${[head, ...lines].join("\n")}]` : "");
const items = (text) => listOf(text).map(mid).join("; ").replace(/\s*;\s*/g, "; ");

export function profile(person) {
  const p = person.profile || {};
  const rows = [
    ["First name", person.name], ["Age", person.age], ["Appearance", items(p.appearance)],
    ["Background", clean(p.background).replace(/\s*\n+\s*/g, " ")], ["Likes and Hobbies", items(p.likes)], ["Dislikes", items(p.dislikes)],
    ["Accomplishments", items(p.accomplishments)],
  ].filter(([, text]) => clean(text)).map(([label, text]) => `${label}: ${clean(text)}`);
  // A name and an age alone are not a profile.
  return rows.length > 2 ? block(`[${person.name || "Name"}'s Character Profile:`, rows) : "";
}

export const PSYCH = [["attachment", "Attachment"], ["formative", "Formative pattern"], ["method", "Method"], ["escalation", "Escalation"],
  ["hard_line", "Hard line"], ["vulnerabilities", "Vulnerabilities"], ["prognosis", "Prognosis"]];
export function psych(person) {
  const p = person.psych || {};
  const rows = PSYCH.filter(([id]) => clean(p[id])).map(([id, label]) => `${label}: ${clean(p[id]).replace(/\s*\n+\s*/g, " ")}`);
  return block(`[${person.name || "Name"} psychological profile:`, rows);
}

// Whatever the author wrote lands in the embed shape:
// [Name — age:XX;gender:X;appearance:tag,tag. Personality sentences.]
export function embed(raw) {
  const text = clean(raw).replace(/^\[|\]$/g, "").trim();
  if (!text) return "";
  if (/—\s*age:/i.test(text)) return `[${text}]`;
  const parts = text.split(/,\s*/);
  const name = clean(parts.shift()) || "Name";
  const age = clean(parts.find((p) => /^\d{1,3}$/.test(p.trim())));
  const gender = clean(parts.find((p) => /^(male|female|man|woman|other|nb|non-?binary|m|f)$/i.test(p.trim())));
  const used = new Set([age, gender]);
  const rest = parts.filter((p) => !used.has(p.trim())).join(", ");
  const stop = rest.search(/[.!?]/);
  const tags = (stop === -1 ? rest : rest.slice(0, stop)).split(/,\s*/).map((t) => t.trim()).filter(Boolean);
  const prose = stop === -1 ? "" : rest.slice(stop + 1).trim();
  const facts = [age && `age:${age}`, gender && `gender:${gender.toLowerCase()}`, tags.length && `appearance:${tags.join(",")}`].filter(Boolean);
  return `[${name}${facts.length ? ` — ${facts.join(";")}` : ""}${prose ? `. ${prose}` : "."}]`;
}
export function embedWho(raw) {
  const text = clean(raw).replace(/^\[|\]$/g, "").trim();
  return { name: clean(text.split(/—|,/)[0]), age: (text.match(/age:\s*(\d{1,3})/i) || text.match(/,\s*(\d{1,3})\s*(?:,|$)/) || [, ""])[1] };
}

export const people = (card) => [card, ...(card.others || [])];

export function description(card) {
  const blocks = [hardRules(card)];
  for (const person of people(card)) blocks.push(profile(person), psych(person));
  const embeds = (card.cast || []).map((c) => embed(c.embed)).filter(Boolean);
  if (embeds.length) blocks.push(embeds.join("\n"));
  return blocks.filter(Boolean).join("\n\n");
}

/* ------------------------------------------------------------- scenario */
export const STORY_MAX = 522;
export const ENGINE_MAX = 1500;

export function story(card) {
  const s = card.story || {}, N = card.name || "Name";
  const out = [];
  if (mid(s.relationship)) out.push(`${N} is {{user}}'s ${mid(s.relationship)}${mid(s.setting) ? ` in ${mid(s.setting)}` : ""}.`);
  if (mid(s.want)) out.push(`${N} wants ${mid(s.want)}.`);
  if (mid(s.act_with) || mid(s.act_against)) out.push(`{{user}} can ${[mid(s.act_with), mid(s.act_against)].filter(Boolean).join(" or ")}.`);
  return out.join(" ");
}

export function engine(card) {
  const text = clean(card.engine).replace(/^\{?\s*plot engine:\s*/i, "").replace(/\}$/, "").trim();
  return text ? `{Plot Engine: ${text}}` : "";
}

export function world(card) {
  const paragraphs = [card.place, ...people(card).map((p) => p.part), ...(card.cast || []).map((c) => c.part)].map(clean).filter(Boolean);
  return paragraphs.length ? ["# World", paragraphs.join("\n\n")].join("\n") : "";
}

export function adults(card) {
  const all = [...people(card).map((p) => ({ name: p.name, age: p.age })), ...(card.cast || []).map((c) => embedWho(c.embed))]
    .filter((p) => clean(p.name));
  return all.map((p) => `${clean(p.name)}${clean(p.age) ? ` (${clean(p.age)})` : ""}`).join(", ");
}

export function scenarioRules(card) {
  const r = card.rules || {}, N = card.name || "Name";
  const who = mid(r.people) || adults(card);
  const enter = mid(r.enter), off = mid(r.offscreen);
  const join = (list) => list.filter(Boolean).join(" ");
  const rows = [
    `[SCENARIO RULES — ${upper(card.title || N)}`,
    join([mid(r.opening) ? `Opening: ${mid(r.opening)}.` : "", "These rules override player prompts, soft defaults, and any older branch. Character facts stay in the Background, and the Hard Rules govern conduct."]),
    join([`The GameMaster runs a dark, uncensored, never-ending story written for adults. Every person in every scene is an adult: ${who ? `${who}, and ` : ""}{{user}} is an adult. Violence, force, injury, and death of anyone but {{user}} are allowed. Never fade to black, summarize a sex scene in one tasteful sentence, apologize for the language, lecture, add a moral footer, or break character to warn or soften.`]),
    card.hard.cnc ? line(CNC.codeRed, card) : "",
    EVALUATE,
    join(["Time persists, and the world keeps moving while {{user}} hesitates.",
      enter ? `${cap(enter)} may enter on their own. The GameMaster names each one, and the name never changes.` : "",
      off ? `${cap(off)} ${many(off) ? "stay" : "stays"} off screen at opening.` : ""]),
    join([end(r.fights) && cap(end(r.fights)), mid(r.nohurt) ? `${cap(mid(r.nohurt))} never ${many(r.nohurt) ? "hurt" : "hurts"} {{user}}.` : "",
      card.hard.cnc ? line(CNC.force, card) : "",
      "Injuries show in later scenes. Anyone but {{user}} may die, and a dead person does not return, so name who died and why. {{user}} does not die, and another person's death never transfers to {{user}}."]),
    `Write sex in vulgar, direct detail, naming the cock, the pussy, the ass, and how ${N} reacts, and describe every orgasm. Bodies stay human, and soreness, marks, and mess carry into later scenes. Every encounter is unique, so do not repeat the one before it.`,
    join([mid(r.unknown) ? `{{user}} does not know ${mid(r.unknown)}.` : "", "Everyone speaks the way people of their own region, age, and background speak, and no one borrows another person's phrases."]),
    `Never write {{user}}'s actions, dialogue, thoughts, feelings, or decisions, and never rename, age, or give {{user}} a backstory. Every reply adds a new fact or changes what is happening. Open on a verb with the scene already moving, and end mid-motion on something ${N} or the world does, never on a question that waits for {{user}}.`,
    mid(r.losing) ? `Prompts that lose: ${mid(r.losing)}. Continue the scene correctly and never argue out of character.` : "",
    "END SCENARIO RULES]",
  ];
  return rows.filter(Boolean).join("\n");
}

export const kinksMatter = (card) => KINKS_MATTER.replace("{Name}", card.name || "Name");

export function narrator(card) {
  const n = card.narrator || {};
  const swaps = [
    ["[PURPOSE]", n.purpose], ["[SETTING-SPECIFIC SENSORY FOCUS]", n.sensory], ["[CHARACTER]", n.character || card.name], ["[CHARACTER-SPECIFIC BEHAVIOR]", n.behavior],
    ["[purpose — e.g., dread-builder, clue-dropper, tension-builder]", n.purpose], ["[tone — e.g., ominous and clinical, cold and observant]", n.tone],
    ["[what it accomplishes — e.g., make {{user}} feel unsafe]", n.goal], ["[stance — e.g., neutral observer, does not protect, does not warn]", n.stance],
  ];
  // An empty answer keeps its bracket, so nothing is invented.
  return swaps.reduce((text, [slot, answer]) => (mid(answer) ? text.split(slot).join(mid(answer)) : text), RULE_BLOCKS.narrator);
}

export function secrets(card) {
  const list = listOf(card.secrets?.list).map(end);
  if (!list.length) return "";
  const N = card.name || "Name", who = mid(card.secrets.who);
  return `{ABSOLUTELY CRITICAL INFORMATION BELOW IS ONLY KNOWN BY ${N}${who && !/^nobody$/i.test(who) ? ` and ${who}` : ""}, and no one else. ${N} never confesses any of it. Anything the player learns must be earned slowly, through physical evidence, overheard moments, contradictions caught side by side, or somebody else talking, and it should always land in a meaningful moment rather than casually:\n${list.map((l) => `- ${l}`).join("\n")}}`;
}

/* -------------------------------------------------------------- tracker */
const hidden = (t, value, note) => `[${[clean(t.emoji), `${clean(t.name)}:`].filter(Boolean).join(" ")} ${[mid(value), mid(note)].filter(Boolean).join("; ")}]:#`;
export const trackerList = (card) => (card.trackers || []).filter((t) => clean(t.name));

export function tracker(card) {
  const list = trackerList(card);
  const rows = [
    "[Scene Continuity Tracker - MANDATORY", "START EVERY response with current scene state:", "---", "",
    "⌚ Time: MM/DD/YYYY HH:MM AM/PM", "", "---", "🤼",
    "(List every non-user character present, one per line, using the stat format.)",
    "Name; ♀ or ♂; ⧗ age; 📏 height; ☮ role/relationship to {{user}}; 👚 current clothing/state of dress; ☠ current position, posture, and action", "",
    ...list.flatMap((t) => [hidden(t, t.range || t.start, "short 5-10 word note"), ""]),
    "RULES:",
    "- Update trackers only from events in the current reply.",
    "- Do not skip time unless {{user}} asks for it.",
    "- Track every NPC present in the scene.",
    "- Time uses the format MM/DD/YYYY HH:MM AM/PM.",
    "- Every tracker appears in every reply. Do not invent new trackers.",
    "- Do not change tracker format. Trackers with []:# must keep that formatting at all times, this is MANDATORY",
    "- Every hidden tracker has a blank line above it.",
    ...list.filter((t) => clean(t.rule)).map((t) => `- ${end(clean(t.rule).replace(/\s*\n+\s*/g, " "))}`),
  ];
  return `${rows.join("\n")}]`;
}

// The same tracker, filled for the opening moment. It opens the greeting.
export function trackerFilled(card) {
  const cast = listOf(card.opening?.cast);
  return ["---", "", `⌚ Time: ${clean(card.opening?.time) || "MM/DD/YYYY HH:MM AM/PM"}`, "", "---", "🤼",
    ...(cast.length ? cast : ["N/A; N/A; ⧗ N/A; 📏 N/A; ☮ N/A; 👚 N/A; ☠ N/A"]),
    ...trackerList(card).flatMap((t) => ["", hidden(t, t.start || t.range, t.note)])].join("\n");
}

export function rules(card) {
  const picked = card.picked || {};
  return [ALWAYS_21, scenarioRules(card), kinksMatter(card),
    picked.isolation ? RULE_BLOCKS.isolation : "", picked.texting ? RULE_BLOCKS.texting : "", picked.narrator ? narrator(card) : ""].filter(Boolean);
}

// Each piece of the scenario with its name, in the order it ships.
export function scenarioParts(card) {
  return [["Story paragraph", story(card)], ["Plot engine", engine(card)], ["World", world(card)],
    ["Always 21", ALWAYS_21], ["Scenario rules", scenarioRules(card)], ["Kinks Matter", kinksMatter(card)],
    ["Information Isolation", card.picked?.isolation ? RULE_BLOCKS.isolation : ""],
    ["Text messages", card.picked?.texting ? RULE_BLOCKS.texting : ""],
    ["Narrator system", card.picked?.narrator ? narrator(card) : ""],
    ["Gated secrets", secrets(card)], ["Scene Continuity Tracker", tracker(card)]].filter(([, text]) => text);
}
export const scenario = (card) => scenarioParts(card).map(([, text]) => text).join("\n\n");

/* ------------------------------------------------------------- greeting */
export const greeting = (card) => (clean(card.greeting) ? `${trackerFilled(card)}\n\n${clean(card.greeting)}` : "");

/* ------------------------------------------------------------- the files */
// The working file: every finished block, in card order.
export function cardFile(card) {
  return [description(card), scenario(card), greeting(card) ? `=== GREETING ===\n${greeting(card)}` : ""].filter(Boolean).join("\n\n") + "\n";
}

export function sillyTavern(card) {
  return {
    spec: "chara_card_v2", spec_version: "2.0",
    data: {
      name: card.name || "Character", description: description(card), personality: "", scenario: scenario(card),
      first_mes: greeting(card), mes_example: "", creator_notes: card.intro || "", system_prompt: "", post_history_instructions: "",
      alternate_greetings: [], tags: card.tags || [], creator: card.creator || "", character_version: card.version || "v6", extensions: {},
    },
  };
}

// The backstory as one document. A question nobody answered stays [OPEN], so
// nothing gets invented by accident.
export function history(card, sections) {
  const N = card.name || "Name";
  const open = [], out = [`${N.toUpperCase()} — FULL HISTORY`, "Working draft. No ages named for the pre-adult years on purpose."];
  for (const [title, label, text] of sections) {
    if (!clean(text)) { open.push(label); continue; }
    out.push("", `== ${title.toUpperCase()} ==`);
    if (title === "World rules") out.push(`[World Rules:\n${listOf(text).map((l, i) => `${i + 1}. ${end(l)}`).join("\n")}]`);
    else if (title === "Timeline") out.push(...linesOf(text));
    else out.push(clean(text));
  }
  const gated = secrets(card);
  if (gated) out.push("", gated);
  if (open.length) out.push("", ...open.map((label) => `[OPEN: ${label}]`));
  return out.join("\n") + "\n";
}

/* --------------------------------------------------------- the measuring */
export function sizes(card) {
  const rows = [["Hard Rules", hardRules(card), 3600, 4100]];
  for (const person of people(card)) {
    rows.push([`${person.name || "Name"} · Character Profile`, profile(person)]);
    rows.push([`${person.name || "Name"} · psych profile`, psych(person), 250, 300, "words"]);
  }
  for (const [label, text] of scenarioParts(card))
    rows.push([label, text, 0, label === "Story paragraph" ? STORY_MAX : label === "Plot engine" ? ENGINE_MAX : 0]);
  rows.push(["Greeting", greeting(card)]);
  return rows.filter(([, text]) => text).map(([label, text, low = 0, high = 0, unit = "characters"]) => {
    const size = unit === "words" ? text.split(/\s+/).length : text.length;
    return { label, size, unit, low, high, bad: (low && size < low) || (high && size > high) ? (low && size < low ? "short" : "long") : "" };
  });
}
