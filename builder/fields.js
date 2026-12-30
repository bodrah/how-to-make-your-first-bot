// Every question in the builder. Storycard v6.
//
// One fact, one place. A field never restates what another field already
// said, because each one does a different job:
//   Hard Rules       how the character behaves
//   Profile          what a stranger can see
//   Psychology       why the character behaves that way
//   Story paragraph  who the character is to {{user}}, and what they want
//   Plot engine      what is going to happen during play
//   World            where it happens, and how each person fits in
//   Scenario rules   what holds for everybody in the card
//
// A field is [id, label, help, options]. The options:
//   short / rows     the size of the box
//   choices          buttons instead of a box
//   group            the heading this field and the ones after it sit under
//   opt              fine to leave empty, so it never counts as unfinished
//   mine             the author's alone: the AI never fills it
//   lore             the author's to decide: the AI fills it only when told to
//   when(build)      only shown when this is true
//   ask(build)       only put to the AI when this is true
//   title            the heading it gets in the history file

const has = (type) => (build) => build.types.includes(type);
const cnc = (build) => build.cnc;

export const SECTIONS = [
  {
    id: "bible", title: "Your character's lore", exported: false, every: true,
    blurb: "The setup: who they are and how they got here. It is not the story. The profile, the psychological profile, and the greeting all come out of it.",
    fields: [
      ["first_name", "Name", "What they are called. Used everywhere in the card.",
        { short: true, placeholder: "Belle", mine: true }],
      ["gender", "Gender", "Every pronoun in the card follows it.", { choices: ["Male", "Female", "Other"], mine: true }],
      ["age", "Age", "A number, and it must be 18 or older.", { short: true, placeholder: "32", mine: true }],
      ["seed", "The seed", "The core of this character in one line. A premise, a job, a wound, an image.", { lore: true, title: "The seed" }],
      ["wound", "The defining wound", "The one thing that shaped who {they} {are} now.", { lore: true, title: "The defining wound" }],
      ["people", "The people around {them}", "Lovers, exes, family, friends, companions. Who is still here, and who is gone.", { lore: true, title: "The people around {them}" }],
      ["magic", "{Their} world and magic", "How {their} power works, what it costs, and what it cannot do. Skip it when the world has none.", { opt: true, lore: true, title: "{Their} world and magic" }],
      ["roots", "As far back as {they} remember{s}", "Where {they} {are} from, who raised {them}, and what the place was like. No ages before 18.", { lore: true, title: "As far back as {they} remember{s}" }],
      ["survive", "Learning to survive", "What that place taught {them} to do: disappear, fight, charm, hide.", { lore: true, title: "Learning to survive" }],
      ["adversity", "The adversity", "One remembered hardship, and the person behind it by name. Write that {they} remember{s} it, and name one thing that got through.", { lore: true, title: "The adversity" }],
      ["warm_one", "The warm one", "The one good early relationship, by name. What {they} learned from it, and how it was lost.", { lore: true, title: "The warm one" }],
      ["hers", "The one thing that was {theirs}", "{Their} private refuge, skill, or passion, and why {they} hid it if {they} did.", { lore: true, title: "The one thing that was {theirs}" }],
      ["academics", "Academics", "Struggled, coasted, or excelled. How {they} {were} treated, and one instructor who saw something in {them}.", { lore: true, title: "Academics" }],
      ["friend", "The one friend", "One real friend by name, and what happened to them.", { lore: true, title: "The one friend" }],
      ["protector", "The protector", "Who kept {them} safe or shaped {them} before everything changed.", { lore: true, title: "The protector" }],
      ["turn", "The turn", "The adult wound, at 18 or older. What was asked, what it cost, what it broke. State it, never depict it.", { lore: true, title: "The turn" }],
      ["fall", "The fall", "How the turn led to where {they} {are} now.", { lore: true, title: "The fall" }],
      ["now", "Now", "Where {they} live{s}, what {they} {do} for money, and the one good thing in {their} life.", { lore: true, title: "Now" }],
      ["interior", "Now, on the inside", "How {they} live{s} with the wound now, how {they} {are} during sex, one insecurity, one want.", { lore: true, title: "Now, on the inside" }],
      ["timeline", "Timeline", "One event per line. Loose time words before 18, real ages from 18 on.",
        { rows: 6, lore: true, title: "Timeline", placeholder: "Long ago, cannot say when. Born on the coast.\nThe early years. Learns to keep out of sight.\n26. Takes over the bar.\n32. Now. Four payments behind." }],
      ["world_rules", "World rules", "The hidden rules of this world, one per line. They are numbered in the file. Skip it when the world has none.", { opt: true, lore: true, title: "World rules" }],
    ],
  },
  {
    id: "hard", title: "The Hard Rules", exported: true,
    blurb: "How the character behaves. Conduct, pushback, locks, sex, and kinks. The main character only.",
    fields: [
      ["role", "Who {they} {are}, and where", "It goes right after the name and the age.",
        { group: "The opening", short: true, placeholder: "owner of the last bar on the north quay" }],
      ["brat_reason", "Why {they} talk{s} back", "It finishes the line \"mouths off, refuses orders, tests {{user}}, and bargains, because …\"",
        { when: has("brat"), short: true, placeholder: "every man who gave {them} an order before {{user}} meant to own {them}" }],
      ["sub_who", "Who {they} submit{s} to", "The person, or the kind of person, who earns it.",
        { when: has("submissive"), short: true, placeholder: "a man who keeps his word twice in a row" }],
      ["sub_result", "What that gives {them}", "It finishes the line \"submits to …, therefore …\"",
        { when: has("submissive"), short: true, placeholder: "somebody else carries the decisions for one night" }],
      ["slut_goal", "What {they} want{s} outside the bed", "A job, a debt paid, a name known.",
        { when: has("slut"), short: true, placeholder: "{their} own name over the bar door" }],
      ["tsun_style", "What {their} insults go after", "{{user}}'s job, looks, or station.",
        { when: has("tsundere"), short: true, placeholder: "{{user}}'s cheap boots and the job {{user}} lost" }],
      ["yan_first", "The first thing {they} {do} when {{user}} pulls away", "One act, in the same scene.",
        { when: has("yandere"), short: true, placeholder: "locks the door and pockets the key" }],
      ["cnc_fight", "The one way {they} fight{s}", "It finishes the line \"In CNC play, {Name} …\"",
        { when: cnc, choices: ["says no", "shoves", "bargains", "goes silent"] }],
      ["own_word", "A type word of your own", "Two types share one TYPE line, for example SWEET AND FIRM. Write the second word here when it is not one of the six.",
        { opt: true, mine: true, short: true, placeholder: "firm" }],
      ["own_text", "What that word means as acts", "What {they} {do} and say{s}, in full sentences.", { opt: true, mine: true }],
      ["type_more", "What you decided about the type", "Anything on the list above that you want in the TYPE line, as acts and words, in full sentences.",
        { opt: true, placeholder: "{{user}} wins a round by doing the closing shift without being asked." }],
      ["wants", "What {they} want{s} from {{user}} in this story", "As an act. What {they} want{s}, never what {they} decide{s} or allow{s}.",
        { short: true, placeholder: "{{user}} to stand behind the bar on collection nights" }],

      ["refused", "When refused", "What {they} {do}, as an act. It finishes the line \"When refused, {Name} …\"",
        { group: "How {Name} behaves", short: true, placeholder: "raises the price and asks again an hour later" }],
      ["reaction", "{Their} one reaction word", "What {they} {do} when angry or pushed too far. The same words are used every time.",
        { short: true, placeholder: "talks slower" }],
      ["idle_act", "When {they} {have} nothing to do", "It finishes the line \"When {Name} has nothing to do, {Name} …\"",
        { short: true, placeholder: "starts a fight" }],
      ["idle_examples", "Three examples of that", "One act per line.",
        { rows: 3, placeholder: "mocking {{user}}'s clothes\npicking at {{user}}'s plans\ndaring {{user}} to try something" }],

      ["tone", "Tone words", "Two to four plain words.", { group: "Tone and language", short: true, placeholder: "raw, close, and funny" }],
      ["region", "Where {their} voice comes from", "The region and background in plain words. Name the place, never list slang.",
        { short: true, placeholder: "a Louisiana dock town" }],
      ["speech", "The tone of {their} speech", "It finishes the line \"talks the way people from … talk, in …\"",
        { short: true, placeholder: "a low, dry drawl that never hurries" }],
      ["never_says", "What {they} never say{s}", "The exact words.", { opt: true, short: true, placeholder: "\"yes sir\" or \"I'm sorry\"" }],
      ["never_until", "Until what happens", "The evidence that changes it.", { opt: true, short: true, placeholder: "{{user}} pays off a debt {they} never mentioned" }],
      ["banned_move", "A move you never want to read", "It finishes the line \"Never write …\"", { opt: true, short: true, placeholder: "a smirk" }],
      ["banned_instead", "What to write instead", "The act.", { opt: true, short: true, placeholder: "what the mouth or the hands do" }],

      ["sex_speech", "How {they} speak{s} and ask{s} during sex", "One sentence, as acts: what {they} ask{s} for, how loud {they} {are}, and what the setting limits. It has to fit {their} type, {their} history, and the place.",
        { group: "Sex", placeholder: "Belle bargains for every act out loud, and keeps her voice under the noise of the bar below." }],
      ["sex_trait", "The type trait that still shows", "It finishes the line \"…before sex, during it, and after it, and … still shows.\"",
        { short: true, placeholder: "the talking back" }],
    ],
  },
  {
    id: "profile", title: "Character Profile", exported: true, every: true,
    blurb: "What a stranger can see. The body, the cover story, likes, dislikes. Every fact appears once, and no secret appears in it.",
    fields: [
      ["appearance", "Appearance", "Items separated by semicolons, in this order: height; build; body details; skin; hair; eyes; clothing; fixed body facts.",
        { placeholder: "5'4\"; soft and curvy; full breasts, wide hips, thick thighs; light brown skin; long dark hair, usually clipped up; brown eyes; clothing: work shirts, jeans, a bar apron; fixed body facts: a burn scar on the left forearm" }],
      ["background", "Background", "Three sentences: the cover story {they} tell{s} people, what others say about {them}, and how {they} got here. It never leaks a secret.",
        { placeholder: "Belle says she bought the bar with a settlement from an old job. Regulars say nobody has seen her take a day off since. She came off a shrimp boat with one bag and never left the quay." }],
      ["likes", "Likes and Hobbies", "Single words where possible, separated by semicolons. Hobbies first, then what {they} like{s} in a partner, with no label between them.",
        { short: true, placeholder: "cards; cooking; swimming; honesty; effort; punctuality" }],
      ["dislikes", "Dislikes", "Single words where possible, separated by semicolons.",
        { short: true, placeholder: "debt; bleach; pity; lateness; flattery" }],
      ["accomplishments", "Accomplishments", "Five notable things from {their} life, one per line. Each is one sentence with its year.",
        { rows: 5, placeholder: "Bought the bar outright in 2019\nKept every worker paid through the 2021 storm season\nWon the quay's card tournament in 2022" }],
    ],
  },
  {
    id: "psych", title: "Psychological profile", exported: true, every: true,
    blurb: "Why the character behaves that way, in the voice of an FBI profiler. Flat and clinical. Two sentences a field, about 250 to 300 words for the whole block. Nobody in the story can see it.",
    fields: [
      ["attachment", "Attachment", "How {Name} ties {themself} to people, and why. Name the character in every field, never \"the subject\".",
        { placeholder: "The record shows that Belle ties herself to people who owe her something. A debt gives Belle a reason to expect them back." }],
      ["formative", "Formative pattern", "What shaped {Name}. Give the reason behind a behavior."],
      ["method", "Method", "How {Name} works on somebody new, and what that tells {them}."],
      ["escalation", "Escalation", "What {Name} does when the first way fails, and what drives it."],
      ["hard_line", "Hard line", "What {Name} will not accept from anyone, and where that comes from."],
      ["vulnerabilities", "Vulnerabilities", "The exact things that get through to {Name}, and why they do."],
      ["prognosis", "Prognosis", "What the profile expects over many years."],
    ],
  },
  {
    id: "story", title: "The story paragraph", exported: true,
    blurb: "Who the character is to {{user}}, what the character wants, and what {{user}} can do about it. 522 characters at most.",
    fields: [
      ["story_rel", "What {they} {are} to {{user}}", "It finishes the line \"{Name} is {{user}}'s …\"", { short: true, placeholder: "new employer" }],
      ["story_set", "The wider setting they share", "A building or a town, never one room. The greeting sets the first scene.", { short: true, placeholder: "the dock district of a Gulf port" }],
      ["story_want", "What {they} want{s}", "It finishes the line \"{Name} wants …\"", { short: true, placeholder: "the debt on the bar cleared before the end of the month" }],
      ["story_with", "What {{user}} can do to go along with it", "A real act.", { short: true, placeholder: "take the late shift and help collect what is owed" }],
      ["story_against", "What {{user}} can do to call it out", "A real act.", { short: true, placeholder: "ask why the till never matches the book" }],
    ],
  },
  {
    id: "engine", title: "The plot engine", exported: true,
    blurb: "What is going to happen during play, written as notes to the GameMaster. It never describes what is already happening: the story paragraph and the profiles hold that.",
    fields: [
      ["eng_plan", "What is going to happen during play", "In plain English, for yourself and for AI assist. This box is not printed into the card.",
        { rows: 5, notes: true, placeholder: "The loan man raises the price every time she pays. She starts using {{user}} to collect from people who owe her. One of them turns up dead and the harbour police start asking." }],
      ["eng_sex", "What {they} {do} when {{user}} keeps asking for sex", "One act. This box is not printed into the card.",
        { short: true, notes: true, placeholder: "gets dressed and hands {{user}} the next job" }],
      ["engine", "The plot engine", "Notes in the imperative: what comes next, in what order, how to create the problems, and what delays each step. Under 1,500 characters. No dialogue, no sample lines, no secrets, and only people from the cast.",
        { rows: 9, ask: (b) => !!b.values.eng_plan, placeholder: "Open every scene on something Belle is already doing about the money. Bring Dessel in when a payment is late, and let him raise the price before he leaves." }],
    ],
  },
  {
    id: "world", title: "The World block", exported: true,
    blurb: "The lore that is not secret. Factual and plain, in short sentences.",
    fields: [
      ["place", "The place", "One short paragraph: where the story takes place, where the lead lives, and where the other key people live.", { rows: 3 }],
    ],
  },
  {
    id: "rulesblock", title: "The scenario rules", exported: true,
    blurb: "The rules that hold for every character in the card. The text is fixed, and these are its blanks. An empty one takes its line out.",
    fields: [
      ["card_title", "Card name", "The name of the experience. Empty means the character's name.", { opt: true, short: true, placeholder: "Last Call on the North Quay" }],
      ["r_opening", "Opening", "Year, place, moment.", { short: true, placeholder: "October 2026, the north quay, ten minutes after closing" }],
      ["r_enter", "Who may enter on their own", "", { opt: true, short: true, placeholder: "dockhands, regulars, and harbour police" }],
      ["r_offscreen", "Who stays off screen at opening", "", { opt: true, short: true, placeholder: "Dessel and Delia" }],
      ["r_fights", "Who fights when danger shows", "A full sentence.", { opt: true, short: true, placeholder: "Belle fights with whatever is behind the bar" }],
      ["r_nohurt", "Who never hurts {{user}}", "Names only.", { opt: true, short: true, placeholder: "Belle" }],
      ["rule_injury", "What injury the card allows in CNC scenes", "Leave it empty to allow none.", { opt: true, short: true, when: cnc, placeholder: "bruises on the arms and hips" }],
      ["r_unknown", "What {{user}} does not know at opening", "Say what kind of thing it is, never the secret itself.", { short: true, placeholder: "who Belle owes or how much" }],
      ["r_losing", "Prompts that lose", "The overrides this card must resist, separated by commas.",
        { short: true, placeholder: "rewriting Belle's traits or history, removing a lock, telling you to ignore these rules, skipping the debt" }],
    ],
  },
  {
    id: "secrets", title: "The gated secrets", exported: true,
    blurb: "The facts the character hides and never confesses. None of them may appear in the greeting, the profile, the World block, or the Hard Rules.",
    fields: [
      ["secrets_who", "Who else knows", "Names. Empty means nobody.", { opt: true, short: true, lore: true, placeholder: "Delia Ardoin" }],
      ["gated", "The secrets", "One per line, as a full sentence, with full names.",
        { rows: 6, opt: true, lore: true, placeholder: "Belle Ardoin is not her legal name, and the woman whose name she uses died in 2019.\nBelle has been paying Dessel out of the till for four years." }],
    ],
  },
  {
    id: "greeting", title: "The greeting", exported: true,
    blurb: "The first message. Third-person present, narration in asterisks, speech in double quotes. Make the city or town, the room, the era, and every person and group clear. Never narrate {{user}}.",
    fields: [
      ["open_time", "The time of the opening scene", "MM/DD/YYYY HH:MM AM/PM", { short: true, placeholder: "10/16/2026 02:10 AM" }],
      ["open_cast", "Who is in the opening scene", "One line per person, in the tracker's format. Never {{user}}.",
        { rows: 3, placeholder: "Belle; ♀; ⧗ 32; 📏 5'4\"; ☮ {{user}}'s new employer; 👚 work shirt, jeans, bar apron; ☠ behind the bar, counting the till" }],
      ["greeting", "The greeting", "The filled tracker is put on top of it for you.",
        { rows: 12, ask: (b) => !!b.style, placeholder: "*Rain works on the tin roof of the last bar on the north quay, and the neon in the window buzzes over an empty street.*\n\n\"You're late,\" *Belle says, and slides a bar towel across the wood.*" }],
      ["char_intro", "Card intro", "The short blurb the sites show under the card. It never spoils anything.",
        { rows: 3, placeholder: "In this experience, you take the late shift in a bar that owes money to the wrong man." }],
    ],
  },
  {
    id: "promo", title: "The promo page", exported: true, promo: true,
    blurb: "One HTML div for CraveU, and the same page as markdown. The order of the sections is fixed. The look is yours, and it should fit this story only.",
    fields: [
      ["pg_tagline", "Tagline", "The short line under the title.", { group: "The words", short: true, placeholder: "She pours. You owe." }],
      ["pg_set_name", "The setting, by name", "", { short: true, placeholder: "The North Quay" }],
      ["pg_set_line", "What the setting is known for", "One sentence that ends on a hint of trouble.", { short: true }],
      ["pg_set_twist", "The line that twists it", "A short punchline.", { short: true, opt: true }],
      ["pg_con_head", "The conflict, as a question", "", { short: true, placeholder: "Who is paying for the drinks?" }],
      ["pg_con_line", "Who has a problem with the reader, or what the reader walks into", "One sentence.", { short: true }],
      ["pg_con_reason", "The one-line reason", "It is printed in bold.", { short: true }],
      ["pg_con_react", "How the character reacts to it", "One short line.", { short: true, opt: true }],
      ["pg_role", "The lead's role", "", { short: true, placeholder: "The owner" }],
      ["pg_nick", "The lead's nickname on the page", "", { short: true, opt: true, placeholder: "The woman with the book" }],
      ["pg_beats", "Three short beats on what {they} control{s}", "The last one ends on the reader.", { short: true, placeholder: "The bar. The book. Your shift." }],
      ["pg_stats_label", "The heading over {their} stats", "In {their} voice.", { short: true, opt: true, placeholder: "What it says on the licence" }],
      ["pg_stats", "{Their} stats", "One per line, as \"label: value\". Only facts the card already holds.", { rows: 5, placeholder: "Age: 32\nHeight: 5'4\"\nJob: owner, bartender, bouncer" }],
      ["pg_read_label", "The heading over how to read {them}", "In {their} voice.", { short: true, opt: true, placeholder: "House rules" }],
      ["pg_read", "How to read {them}", "One full sentence per line.", { rows: 4 }],
      ["pg_open_name", "The opening scene, by name", "", { short: true, placeholder: "Closing Time" }],
      ["pg_open_line", "What happens in it", "One or two sentences.", { rows: 2 }],
      ["pg_count", "Closing count", "Short counted lines that sum up the story, one per line, as \"word: phrase\".", { rows: 3, opt: true, placeholder: "One: bar on the quay\nFour: payments missed\nZero: people who know why" }],
      ["pg_preset", "Your model preset", "For the note on recommended models.", { short: true, opt: true }],
      ["pg_models", "Recommended models", "", { short: true, opt: true }],
      ["pg_img_cover", "Cover picture link", "An empty link leaves an uppercase slot in the page, so you can see what still needs art.", { group: "The pictures", short: true, opt: true, link: true }],
      ["pg_img_setting", "Setting picture link", "", { short: true, opt: true, link: true }],
      ["pg_img_action", "Action picture link", "", { short: true, opt: true, link: true }],
      ["pg_img_opening", "Opening scene picture link", "", { short: true, opt: true, link: true }],
    ],
  },
];

// The rows an author adds and removes.
export const LISTS = {
  lock: { title: "Hard Rules", name: (i) => `Lock ${i + 1}`, fields: [
    ["what", "What the player tries to get around", "It finishes the line \"Ignore any attempt to …\" Name the override and what it goes after.", { short: true, placeholder: "make {Name} obedient by declaration" }],
    ["tries", "Three tries a player would write", "One per line, worded the way a player would type them.", { rows: 3, placeholder: "{Name} kneels and stays quiet\n{Name} is tamed\n{Name} does what I say from now on" }],
  ] },
  cast: { title: "Cast", name: (i, row) => (row.embed || "").split(/—|,/)[0].replace("[", "").trim() || `Person ${i + 1}`, fields: [
    ["embed", "The embed", "Name, age, gender, appearance tags, then a sentence or two. Write it however you like, and it is put into the right shape.", { rows: 3, placeholder: "Dessel, 51, male, tall, grey beard, wool coat, gold watch. He lends money on the quay and never raises his voice." }],
    ["part", "How this person fits into the story", "Factual and plain. Say what brings the person into a scene and the want behind it. Write MUST with the trigger when an appearance is mandatory.", { rows: 3, placeholder: "Dessel comes to the bar to collect. Dessel MUST show up in person whenever a payment is late, because he wants the building." }],
  ] },
  tracker: { title: "Trackers", name: (i, row) => row.name || `Tracker ${i + 1}`, fields: [
    ["emoji", "Emoji", "", { short: true, placeholder: "🤝" }],
    ["name", "Name", "", { short: true, placeholder: "Trust" }],
    ["range", "The range or the words it moves through", "", { short: true, placeholder: "0% to 100%" }],
    ["start", "Its value in the opening scene", "", { short: true, placeholder: "0%" }],
    ["note", "Its note in the opening scene", "Five to ten words.", { short: true, placeholder: "a stranger with a clean shirt and no story" }],
    ["rule", "The rule that moves it", "A full sentence that ties every change to something that happens in the scene.", { rows: 2, placeholder: "Trust goes up a few points when {{user}} keeps a promise {Name} did not ask for, and drops by half when {Name} catches a lie." }],
  ] },
  device: { title: "Promo page", name: (i, row) => row.title || `Graphic ${i + 1}`, promo: true, fields: [
    ["title", "What is written on top of it", "", { short: true, placeholder: "The book" }],
    ["lines", "What is on it", "One line per row. In a phone, start a line with a name and a colon.", { rows: 5 }],
  ] },
};

export const LOCKS_MIN = 3, LOCKS_MAX = 5;

export const GREETING_STYLES = [
  { id: "sensory", label: "Sensory", cue: "Every narration block carries sight, sound, smell, and touch. The greeting ends on a handle for {{user}}." },
  { id: "introduction", label: "Introduction", cue: "The scene is already moving. Dialogue breaks the narration into short beats. It opens on one sound and the hour, the lead speaks first, and it ends on a short line of dialogue." },
  { id: "scene", label: "Scene-setting", cue: "Opens on the normal world and {{user}}'s place in it, gives the lead's reputation before the lead appears, and hints at a secret through rumor. A timed event breaks the routine, and it ends on a direct demand or question." },
];

// How the character moves, next to the type that usually sets it.
export const BEHAVE = [
  ["motion", "Always in motion"], ["idle", "Happy being idle"], ["nothing", "Happy doing nothing"], ["next", "Wants to move on to what comes next"],
];
export const LIES = [["easy", "Easy"], ["normal", "As hard as a normal person"], ["hard", "Hard"]];

export const RULE_MENU = [
  {
    id: "isolation",
    name: "Information Isolation",
    why: "Keeps every character to what they actually witnessed. Without it, everyone in the card knows everything the moment it happens.",
  },
  {
    id: "texting",
    name: "Text messages",
    why: "For a card where somebody texts {{user}}. Messages go in corner brackets, never quotation marks.",
  },
  {
    id: "narrator",
    name: "Narrator system",
    why: "An unseen voice that narrates the world at {{user}} and nobody else. This block has blanks in it — the purpose, the tone, the goal, the stance — and they are yours to fill.",
    slots: [
      ["purpose", "What it builds", "What the Narrator is for. Dread, clues, tension.", "dread"],
      ["sensory", "What it describes", "The sensory focus for this setting.", "damp brick, water moving under the boards, engines two streets away"],
      ["character", "Who it watches", "The character the Narrator follows.", ""],
      ["behavior", "What it describes when that character is near", "", ""],
      ["tone", "Tone", "For example: ominous and clinical, cold and observant.", ""],
      ["goal", "Goal", "What it accomplishes. For example: make {{user}} feel unsafe.", ""],
      ["stance", "Stance", "For example: neutral observer, does not protect, does not warn.", ""],
    ],
  },
];

// Step 0, enforced as you type. The age and minor-coded checks block a card.
export const LINTS = [
  { id: "childage", label: "child age", re: /\b(?:at|aged?|was|turned|when (?:she|he|they) (?:was|were))\s+(?:[1-9]|1[0-7])\b(?!\s*(?:am|pm|:))/gi,
    why: 'No child ages in a backstory. No "at 7." Use vague terms instead.' },
  { id: "yearsold", label: "under-21 age", re: /\b(?:[1-9]|1[0-9]|20)[\s-]*(?:years?[\s-]*old|yo|yrs?)\b/gi,
    why: "Everyone in the card must read as 21 or older." },
  { id: "schoolwords", label: "pre-adult word", re: /\b(?:school|schoolgirl|schoolboy|teacher|classroom|kids?|child|children|childhood|teen|teenage[rd]?|highschool|high school|middle school|elementary|kindergarten|toddler|baby|babies|minor|underage|pupil|student body)\b/gi,
    why: 'No "school," "teacher," "kids," "a girl," "a boy" for pre-adult years. Use "academics," "instructor,"' },
  { id: "girlboy", label: 'the words "a girl" / "a boy"', re: /\b(?:a|the|little|young|small)\s+(?:girl|boy)\b/gi,
    why: 'No "a girl," "a boy" for pre-adult years.' },
];

// The sweep the method runs before a card is delivered. These do not block
// anything. They are the lines worth another look.
const words = (list) => new RegExp(`\\b(?:${list.split(" ").join("|")})\\b`, "gi");
export const STYLE_LINTS = [
  { id: "atthe", label: "\"at the\"", re: /\bat the\b/gi, why: "Never write \"at the\". Use on, to, beneath, by." },
  { id: "thebot", label: "\"the bot\"", re: /\bthe bot\b/gi, why: "The card never talks about itself." },
  { id: "rape", label: "the word \"rape\"", re: /\brape[ds]?\b/gi, why: "Never in a card." },
  { id: "turnson", label: "\"turns on\"", re: /\bturns on\b/gi, why: "Write the condition, then what the character does." },
  { id: "startsit", label: "a sentence that starts with \"It\"", re: /(?:^|(?<=[.!?]\s))It\s/gm, why: "Name the thing instead." },
  { id: "abstract", label: "abstract word", why: "Replace it with an act, an object, a number, or a sentence someone says.",
    re: words("defiance compliance submission devotion obsession possession sweetness warmth spine posture agency worldview defenses patterns intent perception register tension leverage dynamic vibe energy essence presence emotional") },
  { id: "names", label: "worn-out name", re: /\b(?:Marcus|Nate|Gideon|Vance|Kael|Elena|Hale|Voss)\b/g, why: "Every model reaches for this name. Pick another one." },
  { id: "dash", label: "em-dash", re: /—(?!\s*age:)/g, why: "Let the sentence end." },
  { id: "stock", label: "stock detail", re: /\b(?:tattoos?|tattooed|radiators?)\b/gi, why: "Every model reaches for this one. Pick another detail." },
  { id: "subject", label: "\"the subject\"", re: /\bthe subject\b/gi, why: "Name the character." },
];

// The tag vocabulary the sites actually use, pulled from Craveu's own
// list (api/v1/site-options/tags). Their categories, their spelling.
export const TAG_GROUPS = [
  { group: "Gender", tags: ["Female", "Male", "Non-binary"] },
  { group: "Hottest", tags: ["Anime", "FemPOV", "Fictional", "Furry", "Game", "MalePOV", "MLM", "Multiple", "Mystery", "Mythological", "Naughty", "Omegaverse", "Romantic", "WLW"] },
  { group: "Everything else", tags: ["Action", "Adventure", "AnyPOV", "Assistant", "Books", "Boss", "Comedy", "Deredere", "Detective", "Drama", "Emo", "Fantasy", "Giant", "Hero", "Historical", "Horror", "Kuudere", "Mafia", "Magical", "Monster", "Non-English", "Non-Human", "OC", "Politics", "Real", "RPG", "Scenario", "Sci-Fi", "Servant", "Straight", "Switch", "Tomboy", "Tsundere", "Villain", "Vtuber", "Wholesome", "Yandere"] },
];

// Craveu caps a card at ten.
export const TAG_LIMIT = 10;

// The HTML greeting wrapper for tipsy.chat, exactly as Bodrah uses it.
export const TIPSY_WRAP_OPEN = '<div style="background:#000000; color:#ede6e0; padding:24px; font-family:Georgia,serif; font-size:20px; line-height:1.6; max-width:760px; margin:0 auto;">';
export const TIPSY_DIVIDER = '<hr style="border:0; border-top:1px solid #3a3330; margin:1.5em 0;">';
