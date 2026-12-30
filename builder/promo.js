// The promo page: one outer div with inline styles for CraveU, and the same
// page as markdown. The order of the sections is the method's. The colors, the
// fonts, the background, the labels, and the graphics are the author's, so no
// two pages have to look alike. Nothing is made up here: a line the author did
// not write is left out, and a picture without a link stays an uppercase slot.

export const FONTS = {
  "Georgia": "Georgia, 'Times New Roman', serif",
  "Palatino": "'Palatino Linotype', Palatino, 'Book Antiqua', serif",
  "Garamond": "Garamond, 'Times New Roman', serif",
  "Verdana": "Verdana, Geneva, sans-serif",
  "Trebuchet": "'Trebuchet MS', Helvetica, sans-serif",
  "Arial": "Arial, Helvetica, sans-serif",
  "Courier": "'Courier New', Courier, monospace",
};
export const MOTIFS = {
  "Plain": "", "Rain": "repeating-linear-gradient(105deg, transparent 0 14px, var(--line) 14px 15px)",
  "Lamp glow": "radial-gradient(520px 380px at 50% 8%, var(--line), transparent 70%)",
  "Boards": "repeating-linear-gradient(0deg, transparent 0 46px, var(--line) 46px 48px)",
  "Dots": "radial-gradient(var(--line) 1.5px, transparent 2px) 0 0 / 22px 22px",
};
export const COLORS = [["bg", "Background"], ["panel", "Panels"], ["accent", "Accent"], ["text", "Text"], ["muted", "Small text"]];
export const DEVICES = {
  badge: "ID badge", phone: "Phone with a text thread", pad: "Legal pad", file: "Case file",
  receipt: "Receipt", ticket: "Ticket", letter: "Letter", menu: "Menu",
};

function hex(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const part = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0");
  };
  return `#${part(0)}${part(8)}${part(4)}`;
}
// A fresh set of colors that stays readable: dark paper with light ink, or
// light paper with dark ink.
export function rollLook() {
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const hue = Math.random() * 360, away = (hue + any([30, 150, 180, 210, 330])) % 360, dark = Math.random() < 0.7;
  const fonts = Object.keys(FONTS);
  return {
    bg: hex(hue, 0.28, dark ? 0.08 : 0.93), panel: hex(hue, 0.24, dark ? 0.15 : 0.86), accent: hex(away, 0.62, dark ? 0.62 : 0.34),
    text: hex(hue, 0.18, dark ? 0.91 : 0.13), muted: hex(hue, 0.14, dark ? 0.68 : 0.36),
    body: any(fonts), head: any(fonts), motif: any(Object.keys(MOTIFS)),
  };
}

const clean = (text) => String(text || "").trim();
const esc = (text) => clean(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const lines = (text) => String(text || "").split("\n").map((l) => l.trim()).filter(Boolean);
const pair = (line) => { const at = line.indexOf(":"); return at < 1 ? ["", line] : [line.slice(0, at).trim(), line.slice(at + 1).trim()]; };
const rgba = (color, alpha) => {
  const n = parseInt(String(color).replace("#", ""), 16) || 0;
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${alpha})`;
};
const link = (url) => (/^https?:\/\/\S+$/i.test(clean(url)) ? esc(url) : "");
const IMAGES = [["cover", "COVER_IMAGE_URL"], ["setting", "SETTING_IMAGE_URL"], ["action", "ACTION_IMAGE_URL"], ["opening", "OPENING_IMAGE_URL"]];
const picture = (page, id) => link(page.v[`pg_img_${id}`]) || IMAGES.find(([key]) => key === id)[1];

const box = (style, inner) => (inner ? `<div style="${style}">${inner}</div>` : "");
const P = "margin:0 0 14px 0;";
const para = (text, style = "") => (clean(text) ? `<p style="${P}${style}">${esc(text)}</p>` : "");
const head = (text, size = 30) => (clean(text) ? `<h2 style="margin:0 0 14px 0;font-family:var(--font-head);font-size:${size}px;line-height:1.2;color:var(--accent);">${esc(text)}</h2>` : "");
const label = (text) => (clean(text) ? `<p style="margin:0 0 10px 0;font-size:13px;letter-spacing:2px;color:var(--muted);">${esc(text)}</p>` : "");
const band = (inner, back = "transparent") => box(`padding:34px 28px;background:${back};`, inner);
const image = (page, id, alt) => `<img src="${picture(page, id)}" alt="${esc(alt)}" style="display:block;width:100%;height:auto;">`;

/* The graphics. Flat objects only: paper, cards, and screens. */
const paper = "background:#f6f1e3;color:#26221b;";
const rows = (list, style) => list.map((line) => {
  const [key, value] = pair(line);
  return `<div style="${style}">${key ? `<span>${esc(key)}</span><strong>${esc(value)}</strong>` : `<span>${esc(value)}</span>`}</div>`;
}).join("");
const DRAW = {
  badge: (d, list, page) => box("max-width:300px;margin:0 auto;border-radius:14px;overflow:hidden;border:1px solid var(--accent);background:var(--panel);",
    `<div style="padding:12px 16px;background:var(--accent);color:var(--bg);font-family:var(--font-head);font-size:18px;text-align:center;">${esc(d.title)}</div>`
    + `<img src="${picture(page, "cover")}" alt="${esc(page.name)}" style="display:block;width:140px;height:auto;margin:18px auto;border-radius:8px;">`
    + box("padding:0 18px 18px 18px;", rows(list, "display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px solid var(--line);font-size:15px;"))),
  phone: (d, list, page) => box("max-width:320px;margin:0 auto;border-radius:30px;padding:16px 14px 24px 14px;background:#0c0c0f;border:2px solid var(--muted);color:#f2f2f4;",
    `<p style="margin:0 0 14px 0;text-align:center;font-size:14px;color:#b9b9c2;">${esc(d.title)}</p>`
    + list.map((line) => {
      const [who, text] = pair(line), lead = who.toLowerCase() === page.name.toLowerCase();
      return `<div style="max-width:82%;margin:0 ${lead ? "0 10px auto" : "auto 10px 0"};padding:9px 13px;border-radius:16px;font-size:15px;text-align:left;background:${lead ? "var(--accent)" : "#2b2b33"};color:${lead ? "var(--bg)" : "#f2f2f4"};">${who && !lead ? `<span style="display:block;font-size:12px;color:#b9b9c2;">${esc(who)}</span>` : ""}${esc(text)}</div>`;
    }).join("")),
  pad: (d, list) => box("max-width:460px;margin:0 auto;border-radius:4px;overflow:hidden;background:#fbf3b4;color:#2b2a1c;text-align:left;",
    `<div style="padding:12px 22px;background:#7a2f2a;color:#fbf3b4;font-family:var(--font-head);font-size:18px;">${esc(d.title)}</div>`
    + `<ol style="margin:0;padding:8px 22px 18px 44px;">${list.map((l) => `<li style="padding:9px 0;border-bottom:1px solid #d3c987;">${esc(l)}</li>`).join("")}</ol>`),
  file: (d, list) => box("max-width:500px;margin:0 auto;text-align:left;",
    `<div style="display:inline-block;padding:7px 20px;border-radius:10px 10px 0 0;background:#d8bd86;color:#2c2417;font-size:14px;">${esc(d.title)}</div>`
    + box("padding:22px;border-radius:0 10px 10px 10px;background:#d8bd86;", box(`padding:20px;${paper}font-family:'Courier New',Courier,monospace;font-size:15px;`, list.map((l) => `<p style="margin:0 0 10px 0;">${esc(l)}</p>`).join("")))),
  receipt: (d, list) => box(`max-width:300px;margin:0 auto;padding:22px 20px;${paper}font-family:'Courier New',Courier,monospace;font-size:15px;`,
    `<p style="margin:0 0 12px 0;padding-bottom:12px;border-bottom:1px dashed #8b8371;text-align:center;">${esc(d.title)}</p>` + rows(list, "display:flex;justify-content:space-between;gap:14px;padding:4px 0;")),
  ticket: (d, list) => box("max-width:460px;margin:0 auto;padding:20px 24px;border:2px dashed var(--accent);border-radius:12px;background:var(--panel);",
    `<p style="margin:0 0 10px 0;font-family:var(--font-head);font-size:24px;color:var(--accent);">${esc(d.title)}</p>` + rows(list, "display:flex;justify-content:space-between;gap:14px;padding:4px 0;")),
  letter: (d, list) => box(`max-width:480px;margin:0 auto;padding:30px 28px;${paper}font-family:Garamond,'Times New Roman',serif;font-size:18px;line-height:1.6;text-align:left;`,
    `<p style="margin:0 0 14px 0;">${esc(d.title)}</p>` + list.map((l) => `<p style="margin:0 0 12px 0;">${esc(l)}</p>`).join("")),
  menu: (d, list) => box("max-width:420px;margin:0 auto;padding:26px;border:1px solid var(--accent);outline:1px solid var(--accent);outline-offset:-8px;background:var(--panel);text-align:center;",
    `<p style="margin:0 0 14px 0;font-family:var(--font-head);font-size:24px;color:var(--accent);">${esc(d.title)}</p>` + rows(list, "display:flex;justify-content:space-between;gap:16px;padding:6px 8px;text-align:left;")),
};
const live = (page) => (page.devices || []).filter((d) => clean(d.title) || clean(d.lines)).slice(0, 4);
const device = (page, index) => {
  const d = live(page)[index];
  return d ? band((DRAW[d.kind] || DRAW.letter)(d, lines(d.lines), page)) : "";
};

export function promoHtml(page) {
  const { v, look } = page;
  const vars = `--bg:${look.bg};--panel:${look.panel};--accent:${look.accent};--text:${look.text};--muted:${look.muted};--line:${rgba(look.accent, 0.14)};`
    + `--font-body:${FONTS[look.body] || FONTS.Georgia};--font-head:${FONTS[look.head] || FONTS.Georgia};`;
  const motif = MOTIFS[look.motif];
  const stats = lines(v.pg_stats), read = lines(v.pg_read), count = lines(v.pg_count);
  const out = [
    /* header */
    band(`<h1 style="margin:0 0 12px 0;font-family:var(--font-head);font-size:42px;line-height:1.15;color:var(--accent);">${esc(page.title)}</h1>${para(v.pg_tagline, "font-size:20px;")}`),
    /* setting */
    clean(v.pg_set_name) || clean(v.pg_set_line) ? image(page, "setting", clean(v.pg_set_name) || "The setting") + band(head(v.pg_set_name) + para(v.pg_set_line) + para(v.pg_set_twist, "font-style:italic;color:var(--muted);"), "var(--panel)") : "",
    /* hook: the card intro, word for word */
    clean(page.intro) ? band(`<p style="margin:0;font-size:21px;line-height:1.5;">${esc(page.intro)}</p>`) : "",
    device(page, 0),
    /* conflict */
    band(head(v.pg_con_head) + para(v.pg_con_line) + (clean(v.pg_con_reason) ? `<p style="${P}"><strong>${esc(v.pg_con_reason)}</strong></p>` : "") + para(v.pg_con_react), "var(--panel)"),
    /* the lead */
    band(label(v.pg_role) + head(page.name, 38) + para(v.pg_nick, "font-size:20px;") + para(v.pg_beats, "font-style:italic;")),
    image(page, "cover", page.name),
    stats.length ? band(label(v.pg_stats_label) + rows(stats, "display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid var(--line);"), "var(--panel)") : "",
    device(page, 1),
    read.length ? image(page, "action", `${page.name} in action`) + band(head(v.pg_read_label, 24) + read.map((l) => para(l)).join("")) : "",
    device(page, 2),
    /* the opening scene */
    clean(v.pg_open_name) || clean(v.pg_open_line) ? band(head(v.pg_open_name)) + image(page, "opening", clean(v.pg_open_name) || "The opening scene") + band(lines(v.pg_open_line).map((l) => para(l)).join(""), "var(--panel)") : "",
    device(page, 3),
    /* the closing count, then the closing */
    count.length ? band(count.map((l) => { const [n, rest] = pair(l); return `<p style="margin:0 0 12px 0;font-size:20px;">${n ? `<strong style="color:var(--accent);">${esc(n)}</strong> ` : ""}${esc(rest)}</p>`; }).join("")) : "",
    band(head(page.title, 32), "var(--panel)"),
    clean(v.pg_models) || clean(v.pg_preset) ? band(`<p style="margin:0;">Use ${[clean(v.pg_preset) && `<strong>${esc(v.pg_preset)}</strong>`, clean(v.pg_models) && `<strong>${esc(v.pg_models)}</strong>`].filter(Boolean).join(" on ")} for a better roleplay experience.</p>`) : "",
    clean(page.creator) ? box("padding:18px 28px;font-size:14px;color:var(--muted);", `<p style="margin:0;">An experience by ${esc(page.creator)}.</p>`) : "",
  ].filter(Boolean).join("\n");
  return `<div style="${esc2(vars)}max-width:760px;margin:0 auto;overflow:hidden;text-align:center;font-family:var(--font-body);font-size:17px;line-height:1.6;color:var(--text);background-color:var(--bg);${motif ? `background-image:${motif.split(" 0 0 / ")[0]};${motif.includes(" / ") ? `background-size:${motif.split(" / ")[1]};` : ""}` : ""}">\n${out}\n</div>\n`;
}
// The style attribute sits in double quotes, so only those are unsafe in it.
function esc2(style) { return style.replace(/"/g, "'"); }

export function promoMd(page) {
  const { v } = page;
  const md = (text) => clean(text).replace(/\s*\n\s*/g, " ");
  const shot = (id, alt) => `![${md(alt)}](${picture(page, id)})`;
  const out = [`# ${md(page.title)}`, md(v.pg_tagline)];
  const devices = live(page);
  const graphic = (index) => {
    const d = devices[index];
    if (!d) return;
    const list = lines(d.lines);
    if (clean(d.title)) out.push(`### ${md(d.title)}`);
    if (d.kind === "phone") out.push(...list.map((l) => { const [who, text] = pair(l); return who ? `**${who}:** ${text}` : text; }));
    else if (d.kind === "pad") out.push(list.map((l, i) => `${i + 1}. ${l}`).join("\n"));
    else if (d.kind === "letter") out.push(...list);
    else out.push(list.map((l) => `- ${l}`).join("\n"));
  };
  if (clean(v.pg_set_name) || clean(v.pg_set_line)) out.push(shot("setting", clean(v.pg_set_name) || "The setting"), clean(v.pg_set_name) && `## ${md(v.pg_set_name)}`, md(v.pg_set_line), clean(v.pg_set_twist) && `*${md(v.pg_set_twist)}*`);
  if (clean(page.intro)) out.push(`> ${md(page.intro)}`);
  graphic(0);
  if (clean(v.pg_con_head)) out.push(`## ${md(v.pg_con_head)}`);
  out.push(md(v.pg_con_line), clean(v.pg_con_reason) && `**${md(v.pg_con_reason)}**`, md(v.pg_con_react));
  out.push(`## ${md(page.name)}`, [v.pg_role, v.pg_nick].map(md).filter(Boolean).map((t) => t.replace(/\.?$/, ".")).join(" "), clean(v.pg_beats) && `*${md(v.pg_beats)}*`, shot("cover", page.name));
  const stats = lines(v.pg_stats), read = lines(v.pg_read);
  if (stats.length) out.push(clean(v.pg_stats_label) && `### ${md(v.pg_stats_label)}`, stats.map((l) => { const [k, t] = pair(l); return k ? `- **${k}:** ${t}` : `- ${t}`; }).join("\n"));
  graphic(1);
  if (read.length) out.push(shot("action", `${page.name} in action`), clean(v.pg_read_label) && `### ${md(v.pg_read_label)}`, ...read);
  graphic(2);
  if (clean(v.pg_open_name) || clean(v.pg_open_line)) out.push(clean(v.pg_open_name) && `## ${md(v.pg_open_name)}`, shot("opening", clean(v.pg_open_name) || "The opening scene"), ...lines(v.pg_open_line));
  graphic(3);
  out.push(...lines(v.pg_count).map((l) => { const [n, rest] = pair(l); return n ? `**${n}** ${rest}` : rest; }));
  if (clean(page.creator)) out.push(`An experience by ${md(page.creator)}.`);
  return out.filter(Boolean).join("\n\n") + "\n";
}

// The picture slots that still need a link.
export const openSlots = (page) => IMAGES.map(([id]) => picture(page, id)).filter((slot) => /^[A-Z_]+$/.test(slot) && promoHtml(page).includes(slot));
