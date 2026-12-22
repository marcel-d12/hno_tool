// Oberfläche: verbindet 3D-Ansicht, Eingriffe, Freitext, Sprachen und Vorlesen.
import * as THREE from "three";
import { Viewer, GROUPS } from "./viewer.js";
import { loadEar } from "./ear3d.js";
import { addExtras, loadReal, loadFace, EXTRA_SETS } from "./extras.js";
import { Player, PROCEDURES } from "./procedures.js";
import { PROC_TEXT } from "./texts.js";
import { displayName, groupLabel } from "./names.js";
import { labelText } from "./labels.js";
import { LANGS, t } from "./i18n.js";
import { tts } from "./tts.js";
import { parseLocal, askClaude, explainPart, aiAvailable } from "./intent.js";
import { readAccessFromHash } from "./claude.js";

const $ = (id) => document.getElementById(id);
const ICON = {
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.500a5 5 0 0 1 0 7M18.500 6a8.500 8.500 0 0 1 0 12"/></svg>',
  muted: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6M21 9l-5 6"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.700"/><path d="M3 4v5h5"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.700"/><path d="M3 4v5h5"/><path d="m10 9 5 3-5 3z" fill="currentColor"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
};

const pref = {
  get(k, d) { try { return localStorage.getItem("hno-" + k) || d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("hno-" + k, v); } catch (e) { /* privat */ } },
};
const browserLang = (navigator.language || "de").slice(0, 2);
const state = {
  lang: pref.get("lang", LANGS.some((l) => l.id === browserLang) ? browserLang : "de"),
  level: pref.get("level", "patient"),
  card: null,          // { kind: "part"|"parts"|"proc"|"text", ... }
  busy: null,          // AbortController der laufenden KI-Anfrage
  view: "anatomy",     // anatomy | skeleton | outside
  cut: "off",          // off | side | front | top
  cutPos: 0.5,         // Lage des Schnitts, 0 bis 1
  labelSpec: [],       // Beschriftungen des laufenden Schritts
};
tts.muted = pref.get("mute", "0") === "1";

readAccessFromHash();
const viewer = new Viewer($("view"), $("labels"));
const player = new Player(viewer);
// Einstieg in den Mikroskopblick (vom Eingriff ausgelöst)
document.addEventListener("hno:scope", (e) => {
  const ep = $("eyepiece"), cv = $("view"), L = state.lang, d = e.detail || {};
  ep.dataset.kind = d.kind || "micro";
  $("ep-title").textContent = t(d.title || "scopeIntro", L); $("ep-sub").textContent = t(d.sub || "scopeIntroSub", L);
  for (const el of [ep, cv]) el.classList.remove("run", "zoomin");
  void ep.offsetWidth; ep.classList.add("run"); cv.classList.add("zoomin");
  clearTimeout(ep._t); ep._t = setTimeout(() => { ep.classList.remove("run"); cv.classList.remove("zoomin"); }, 3500);
});
viewer.insetEl = $("scope"); viewer.onInset = () => { $("scope-cap").textContent = t((viewer.inset && viewer.inset.caption) || "scopeView", state.lang); layoutStage(); };
window.__hno = { viewer, player, state, mute: () => { tts.muted = true; } };   // für Tests und zum Ausprobieren in der Konsole

// ---- Sprache und feste Texte ----------------------------------------------
function applyLang() {
  const info = LANGS.find((l) => l.id === state.lang);
  document.documentElement.lang = state.lang; document.documentElement.dir = info.dir;
  const L = state.lang;
  document.title = t("title", L); $("title").textContent = t("title", L);
  $("prompt").placeholder = t("placeholder", L); $("prompt").setAttribute("aria-label", t("hint", L));
  $("send").textContent = t("send", L);
  if (state.hint) $("status").textContent = t("hint", L);
  $("h-proc").textContent = t("procedures", L); $("h-view").textContent = t("view", L); $("h-cut").textContent = t("cut", L); $("cutpos").setAttribute("aria-label", t("cutPos", L));
  $("level").children[0].textContent = t("patient", L); $("level").children[1].textContent = t("medical", L);
  for (const b of $("level").children) b.classList.toggle("on", b.dataset.level === state.level);
  $("mute").innerHTML = tts.muted ? ICON.muted : ICON.sound; $("mute").title = t(tts.muted ? "unmute" : "mute", L); $("mute").setAttribute("aria-label", $("mute").title); $("mute").setAttribute("aria-pressed", String(tts.muted));
  $("reset").innerHTML = ICON.home; $("reset").title = t("reset", L); $("reset").setAttribute("aria-label", t("reset", L));
  $("close").innerHTML = ICON.close; $("close").setAttribute("aria-label", t("close", L));
  $("fold").innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'; $("fold").setAttribute("aria-label", t("foldText", L));
  $("replay").innerHTML = ICON.replay; $("replay").title = t("replay", L); $("replay").setAttribute("aria-label", t("replay", L));
  $("menu").innerHTML = ICON.menu + `<span>${t("procedures", L)}</span>`; $("menu").setAttribute("aria-label", t("menu", L));
  $("reset2").textContent = "↺ " + t("resetAll", L); $("scope-cap").textContent = t((viewer.inset && viewer.inset.caption) || "scopeView", L);
  $("play").title = t("playPause", L); $("play").setAttribute("aria-label", t("playPause", L)); $("scrub").setAttribute("aria-label", t("scrub", L));
  $("prev").textContent = t("prev", L);
  $("disclaimer").textContent = t("disclaimer", L); $("credit").textContent = t("credit", L);
  $("loader-text").textContent = t("loading", L);
  $("ai").textContent = t(aiAvailable() ? "aiOn" : "aiOff", L); $("ai").classList.toggle("on", aiAvailable());
  $("lang").setAttribute("aria-label", info.label);
  renderChips(); renderCard(); renderLabels();
}

// ---- Ansichten und freier Querschnitt -------------------------------------
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const VIEWS = {
  anatomy: { off: ["brain"], xray: true },                       // Haut nur als Glaskontur
  skeleton: { off: ["muscle", "brain", "eye"], xray: true },
  outside: { off: [] },
};
// n zeigt in die Hälfte, die stehen bleibt; a..b = Bereich des Reglers entlang der Achse
const CUTS = {
  side: { n: V3(-1, 0, 0), axis: "x", a: 0.07, b: -0.07, dir: V3(1, 0.08, 0.3) },
  front: { n: V3(0, 0, -1), axis: "z", a: 0.1, b: -0.07, dir: V3(0.22, 0.1, 1) },
  top: { n: V3(0, -1, 0), axis: "y", a: 1.7, b: 1.465, dir: V3(0.15, 1, 0.75) },
};
function applyView() {
  if (player.active) return;
  const v = VIEWS[state.view];
  for (const g of GROUPS) viewer.layer[g] = !v.off.includes(g);
  viewer.xray = !!v.xray;
  const c = CUTS[state.cut];
  if (c) { const p = viewer.center.clone(); p[c.axis] = c.a + (c.b - c.a) * state.cutPos; viewer.setSection(c.n, p); }
  else viewer.setSection(null);
  viewer.apply();
}
function setCut(id) {
  state.cut = id; state.cutPos = id === "top" ? 0.62 : 0.48; $("cutpos").value = Math.round(state.cutPos * 1000);
  stopPlayer(); viewer.setFocus(null); state.card = null; renderCard();
  applyView(); renderChips();
  const c = CUTS[id];
  if (c) viewer.flyTo({ target: viewer.center.clone(), dir: c.dir, distance: viewer._fitDistance(0.2) }); else viewer.home();
}
function stopPlayer() { player.stop(true); state.labelSpec = []; renderLabels(); applyView(); }
function renderLabels() {
  viewer.setLabels(state.labelSpec.map((l) => ({ ...l, text: labelText(l.key, state.lang, state.level) })));
}

function renderChips() {
  const L = state.lang;
  $("procs").replaceChildren(...PROCEDURES.map((p) => {
    const b = document.createElement("button"); b.type = "button";
    b.textContent = PROC_TEXT[p.id][state.level === "medical" ? "medTitle" : "title"][L];
    b.classList.toggle("on", player.proc === p);
    b.onclick = () => { closeMenu(); playProcedure(p.id, "R"); };
    return b;
  }));
  const mk = (label, on, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); b.onclick = fn; return b; };
  const free = !player.active;
  $("views").replaceChildren(...[["anatomy", "vAnatomy"], ["skeleton", "vSkeleton"], ["outside", "vOutside"]].map(([id, key]) =>
    mk(t(key, L), free && state.view === id, () => { state.view = id; stopPlayer(); state.card && state.card.kind === "proc" && (state.card = null); renderCard(); applyView(); renderChips(); })));
  $("cuts").replaceChildren(...[["off", "cOff"], ["side", "cSide"], ["front", "cFront"], ["top", "cTop"]].map(([id, key]) =>
    mk(t(key, L), free && state.cut === id, () => setCut(id))));
  $("cutpos").hidden = !free || state.cut === "off";
  $("h-cut").hidden = $("cuts").hidden = $("cutpos").hidden = true;      // Schnitte sind vorerst aus der Oberfläche genommen
}

// ---- Karte ----------------------------------------------------------------
function setStatus(text, busy = false) { state.hint = false; $("status").textContent = text || ""; $("status").classList.toggle("busy", busy); }

// Flächen, die Beschriftungen meiden (Layoutmaße, unabhängig von laufenden Einblendungen)
viewer.labelAvoid = () => [$("panel"), $("card"), $("scope")].filter((el) => !el.hidden && el.offsetWidth)
  .map((el) => ({ left: el.offsetLeft, top: el.offsetTop, right: el.offsetLeft + el.offsetWidth, bottom: el.offsetTop + el.offsetHeight }));

// Modell in die freie Fläche zwischen Bedienfeld und Karte rücken
function layoutStage() {
  const W = window.innerWidth, H = window.innerHeight, sc0 = $("scope"), narrow = window.matchMedia("(max-width: 860px)").matches;
  const pr = $("panel").getBoundingClientRect(), cr = $("card").getBoundingClientRect(), tight = !narrow && cr.width && pr.width && cr.left - pr.right < 420 && document.dir !== "rtl";   // wenig Platz zwischen den Karten
  { // großes Mikroskopbild (während des Eingriffs): auf breiten Bildschirmen in die freie Fläche über der Karte
    const sc = $("scope"), card = $("card"), st = sc.style;
    st.left = st.top = st.bottom = st.width = st.insetInlineStart = "";
    if (sc.classList.contains("big") && !card.hidden && !narrow && !tight) {
      const r = card.getBoundingClientRect(), w = Math.max(150, Math.min(330, r.width, r.top - 56 - 58));
      st.insetInlineStart = "auto"; st.left = `${r.left + (r.width - w) / 2}px`; st.top = "56px"; st.bottom = "auto"; st.width = `${w}px`;
    }
  }
  if ((tight || !sc0.classList.contains("big")) && !sc0.hidden && !narrow) {   // kleines Nebenbild: neben das Bedienfeld, wenn es darunter nicht mehr passt
    const p = $("panel").getBoundingClientRect(), rtl = document.dir === "rtl";
    if (p.width && p.bottom > H - 34 - sc0.offsetHeight - 8) sc0.style.insetInlineStart = `${(rtl ? W - p.left : p.right) + 12}px`;
  }
  if (window.matchMedia("(max-width: 860px)").matches) {
    // Handy/Tablet hochkant: Modell mittig in die freie Fläche zwischen Kopfleiste und Karte, Nebenbild unten rechts in diese Fläche
    const card = $("card"), sc = $("scope"), on = !card.hidden;
    document.body.classList.toggle("card-on", on);
    const top = 96, bottom = on ? card.getBoundingClientRect().top - 8 : H - 90;
    let fx = 0;
    if (!sc.hidden) {
      const st = sc.style, w = Math.round(Math.max(96, Math.min(sc.classList.contains("big") ? 168 : 128, (bottom - top) * 0.45, W * 0.36)));
      st.width = `${w}px`; st.top = "auto"; st.bottom = `${H - bottom}px`;
      fx = -Math.min(0.08, w / W * 0.22) * (document.dir === "rtl" ? -1 : 1);
    }
    viewer.viewAspect = null;
    viewer.setShift(fx, Math.max(0, ((top + bottom) / 2 - H / 2) / -H));
    return;
  }
  let lo = 0, hi = W;
  for (const el of [$("panel"), $("card")]) {
    if (el.hidden) continue;
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    if ((r.left + r.right) / 2 < W / 2) lo = Math.max(lo, r.right); else hi = Math.min(hi, r.left);
  }
  const card = $("card");
  if (tight) {   // schmaler Querformat-Bildschirm: Modell über der Karte statt daneben
    const top = card.getBoundingClientRect().top;
    viewer.viewAspect = (W - lo) / H * 0.8;
    return viewer.setShift(((lo + W) / 2 - W / 2) / W, Math.max(0, Math.min(0.22, (H / 2 - (56 + top) / 2) / H)));
  }
  viewer.viewAspect = (hi - lo) / H;
  viewer.setShift(((lo + hi) / 2 - W / 2) / W, 0);
}

function renderCard() {
  const c = state.card, L = state.lang, el = $("card");
  el.hidden = !c;
  layoutStage();
  if (!c) return;
  $("stepper").hidden = c.kind !== "proc";
  const actions = [];
  if (c.kind === "proc") {
    const txt = PROC_TEXT[c.proc.id];
    const sideTxt = c.proc.sided ? ` (${t(c.side === "L" ? "left" : "right", L)})` : "";
    $("card-kicker").textContent = `${t("step", L)} ${c.step + 1} ${t("of", L)} ${txt.steps.length}`;
    $("card-title").textContent = txt[state.level === "medical" ? "medTitle" : "title"][L] + sideTxt;
    $("card-sub").textContent = state.level === "medical" ? txt.title[L] : txt.medTitle[L];
    $("card-text").textContent = txt.steps[c.step][state.level === "medical" ? "m" : "p"][L];
    $("dots").replaceChildren(...txt.steps.map((_, i) => { const d = document.createElement("i"); d.className = i === c.step ? "on" : i < c.step ? "done" : ""; return d; }));
    $("prev").disabled = c.step === 0;
    $("next").textContent = c.step === txt.steps.length - 1 ? t("close", L) : t("next", L);
  } else if (c.kind === "part" || c.kind === "parts") {
    const first = viewer.parts.get(c.ids[0]);
    const n = displayName(first, L, state.level);
    const many = c.ids.length > 1;
    const sameKey = c.ids.every((id) => (viewer.parts.get(id).nameKey || viewer.parts.get(id).name.replace(/\b(left|right) /ig, "")) === (first.nameKey || first.name.replace(/\b(left|right) /ig, "")));
    $("card-kicker").textContent = c.label || groupLabel(first.group, L) + (first.extra ? " · " + t("schematic", L) : "");
    if (c.title) { $("card-title").textContent = c.title; $("card-sub").textContent = `${c.ids.length} ${t("structures", L)}`; }
    else if (many && sameKey) { const strip = (s) => s.replace(/\s*\((links|rechts|left|right|يسار|يمين|ліворуч|праворуч|слева|справа|sin\.|dext\.)\)$/, "").replace(/, (links|rechts|left|right|يسار|يمين|ліворуч|праворуч|слева|справа)\)$/, ")"); $("card-title").textContent = strip(n.title); $("card-sub").textContent = strip(n.sub); }
    else if (many) { $("card-title").textContent = c.ids.slice(0, 4).map((id) => displayName(viewer.parts.get(id), L, state.level).title).join(" · ") + (c.ids.length > 4 ? " …" : ""); $("card-sub").textContent = `${c.ids.length} ${t("structures", L)}`; }
    else { $("card-title").textContent = n.title; $("card-sub").textContent = n.sub; }
    $("card-text").textContent = c.text || "";
    actions.push([viewer.isolate ? t("showAll", L) : t("isolate", L), () => { viewer.setFocus(c.ids, !viewer.isolate); renderCard(); }]);
    if (aiAvailable() && !c.text && c.kind === "part") actions.push([t("explain", L), () => explainSelected(), "ai-btn"]);
  } else {
    $("card-kicker").textContent = c.label || ""; $("card-title").textContent = c.title || ""; $("card-sub").textContent = ""; $("card-text").textContent = c.text || "";
  }
  $("card-actions").replaceChildren(...actions.map(([label, fn, cls]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; if (cls) b.className = cls; b.onclick = fn; return b; }));
  layoutStage();     // Karte hat jetzt ihre endgültige Höhe
}

function clearAll({ keepCamera = false } = {}) {
  tts.cancelPending();
  if (state.busy) { state.busy.abort(); state.busy = null; }
  stopPlayer();
  viewer.setFocus(null);
  state.card = null; setStatus(""); renderCard(); renderChips();
  if (!keepCamera) viewer.home();
}

// ---- Strukturen -----------------------------------------------------------
function selectParts(ids, { isolate = true, fly = true, text = "", label = "", title = "" } = {}) {
  tts.cancelPending();
  if (fly) state.cut = "off";          // gesuchte Strukturen könnten sonst im weggeschnittenen Teil liegen
  stopPlayer();
  viewer.setFocus(ids, isolate);
  if (fly) viewer.flyToParts(ids, { zoom: ids.length > 3 ? 1.25 : 1.7 });
  state.card = { kind: ids.length > 1 ? "parts" : "part", ids, text, label, title };
  renderCard(); renderChips();
  const spoken = [$("card-title").textContent, text].filter(Boolean).join(". ");
  tts.speak(spoken, state.lang);
}

function showRegion(region, side) {
  const L = state.lang;
  let ids = [], title = "";
  if (region === "ear") { const S = side || "R"; ids = EXTRA_SETS.ear(S); title = t("xEar", L) + ` (${t(S === "L" ? "left" : "right", L)})`; }
  else if (region === "sinuses") { ids = EXTRA_SETS.sinuses; title = t("xSinuses", L); }
  else if (region === "tonsils") { ids = EXTRA_SETS.tonsils; title = t("xTonsils", L); }
  else if (region === "teeth") { ids = [...viewer.parts.values()].filter((p) => /tooth/.test(p.name)).map((p) => p.id); title = groupLabel("throat", L); }
  else if (region && region[0] === "@") { const g = region.slice(1); ids = [...viewer.parts.values()].filter((p) => p.group === g && !p.extra).map((p) => p.id); title = groupLabel(g, L); }
  if (!ids.length) return false;
  selectParts(ids, { title, label: /^(ear|sinuses|tonsils)$/.test(region) ? t("schematic", L) : "" });
  return true;
}

async function explainSelected() {
  const c = state.card;
  if (!c || c.kind !== "part") return;
  const part = viewer.parts.get(c.ids[0]);
  const ctl = (state.busy = new AbortController());
  setStatus(t("thinking", state.lang), true);
  try {
    const text = await explainPart(part, displayName(part, "de", "medical").title, state.lang, state.level, ctl.signal);
    if (state.card !== c) return;
    c.text = text; renderCard(); tts.speak(text, state.lang); setStatus("");
  } catch (e) { if (!ctl.signal.aborted) setStatus(t("aiError", state.lang)); }
  finally { if (state.busy === ctl) state.busy = null; }
}

// ---- Eingriffe ------------------------------------------------------------
function playProcedure(id, side) {
  tts.cancelPending();
  viewer.setFocus(null);
  setStatus("");
  // Eingriffe bringen ihre eigene Ansicht und ihren eigenen Schnitt mit
  player.stop(true);
  $("card").hidden = false; layoutStage();      // Platz der Karte schon für den ersten Kameraflug einrechnen
  for (const g of GROUPS) viewer.layer[g] = true;
  viewer.xray = false;
  player.start(id, side || "R");
}

player.onLabels = (spec) => { state.labelSpec = spec || []; renderLabels(); };
player.onStep = (proc, step, side) => {
  if (!proc) { state.card = null; applyView(); renderCard(); renderChips(); return; }
  state.card = { kind: "proc", proc, step, side };
  renderCard(); renderChips();
  speakStep();
};

// Das Ohrmodell lädt im Hintergrund; ist es beim Start eines Eingriffs noch nicht da, erscheint die Ladeanzeige
player.onLoading = (on, failed) => {
  $("loader").classList.toggle("gone", !on && !failed); $("loader-bar").style.width = "100%";
  if (failed) { $("loader-text").textContent = t("loadFailed", state.lang); setTimeout(() => { $("loader").classList.add("gone"); $("loader-text").textContent = t("loading", state.lang); clearAll({}); }, 3500); }
};

function speakStep() {
  const c = state.card;
  if (!c || c.kind !== "proc") return;
  const text = PROC_TEXT[c.proc.id].steps[c.step][state.level === "medical" ? "m" : "p"][state.lang];
  const clip = `audio/${state.lang}/${c.proc.id}-${c.step + 1}-${state.level === "medical" ? "m" : "p"}.mp3`;   // eingesprochene Aufnahme, falls vorhanden
  tts.speak(text, state.lang, () => {
    // automatisch weiter, sobald auch die Animation fertig ist
    const wait = () => {
      if (state.card !== c || !player.active || tts.muted) return;     // ohne Ton bestimmt die Ärztin das Tempo
      if (player.t < 1) return setTimeout(wait, 300);
      if (c.step < player.last) setTimeout(() => { if (state.card === c) player.go(c.step + 1); }, 900);
    };
    wait();
  }, clip);
}

// ---- Freitext -------------------------------------------------------------
function applyLocal(res) {
  if (res.type === "procedure") { playProcedure(res.id, res.side); return true; }
  if (res.type === "region") return showRegion(res.region, res.side);
  if (res.type === "parts" && res.ids.length) { selectParts(res.ids); return true; }
  return false;
}

async function handlePrompt(text) {
  text = text.trim();
  if (!text) return;
  if (state.busy) state.busy.abort();
  const local = parseLocal(text, viewer);
  // vorbereitete Eingriffe sofort starten; alles andere geht, wenn möglich, an die KI
  if (local.type === "procedure" || !aiAvailable()) {
    if (!applyLocal(local)) { setStatus(t("notFound", state.lang)); } else setStatus("");
    return;
  }
  const ctl = (state.busy = new AbortController());
  setStatus(t("thinking", state.lang), true); $("send").disabled = true;
  try {
    const r = await askClaude(text, viewer, state.lang, state.level, ctl.signal);
    setStatus("");
    if (r.action === "procedure" && r.procedure) playProcedure(r.procedure, r.side);
    else if (r.ids.length) selectParts(r.ids, { text: r.explanation });
    else if (r.region && showRegion(r.region, r.side)) { state.card.text = r.explanation; renderCard(); tts.speak(r.explanation, state.lang); }
    else if (r.explanation) { tts.cancelPending(); stopPlayer(); viewer.setFocus(null); state.card = { kind: "text", title: "", text: r.explanation }; renderCard(); tts.speak(r.explanation, state.lang); }
    else setStatus(t("notFound", state.lang));
  } catch (e) {
    if (ctl.signal.aborted) return;
    console.warn("KI-Anfrage fehlgeschlagen:", e);
    if (!applyLocal(local)) setStatus(t("aiError", state.lang)); else setStatus(t("aiError", state.lang));
  } finally { if (state.busy === ctl) state.busy = null; $("send").disabled = false; }
}

// ---- Ereignisse -----------------------------------------------------------
const closeMenu = () => { $("panel").classList.remove("open"); document.body.classList.remove("panel-open"); $("menu").setAttribute("aria-expanded", "false"); };
$("menu").onclick = () => { const open = $("panel").classList.toggle("open"); document.body.classList.toggle("panel-open", open); $("menu").setAttribute("aria-expanded", String(open)); };
$("ask").addEventListener("submit", (e) => { e.preventDefault(); closeMenu(); $("prompt").blur(); handlePrompt($("prompt").value); });
$("lang").replaceChildren(...LANGS.map((l) => { const o = document.createElement("option"); o.value = l.id; o.textContent = l.label; return o; }));
$("lang").value = state.lang;
$("lang").onchange = () => { state.lang = $("lang").value; pref.set("lang", state.lang); applyLang(); if (state.card && state.card.kind === "proc") speakStep(); else tts.cancelPending(); };
for (const b of $("level").children) b.onclick = () => { state.level = b.dataset.level; pref.set("level", state.level); applyLang(); if (state.card && state.card.kind === "proc") speakStep(); };
$("mute").onclick = () => { tts.muted = !tts.muted; pref.set("mute", tts.muted ? "1" : "0"); if (tts.muted) tts.stop(); applyLang(); if (!tts.muted && state.card && state.card.kind === "proc") speakStep(); };
$("reset").onclick = () => { state.view = "anatomy"; state.cut = "off"; viewer.extraOn.clear(); clearAll(); };
$("cutpos").oninput = () => { state.cutPos = $("cutpos").value / 1000; applyView(); };
$("fold").onclick = () => { const m = $("card").classList.toggle("mini"); $("fold").setAttribute("aria-expanded", String(!m)); layoutStage(); };
$("close").onclick = () => clearAll({ keepCamera: !player.active });
$("prev").onclick = () => player.go(player.step - 1);
$("next").onclick = () => { if (player.step === player.last) clearAll(); else player.go(player.step + 1); };
$("replay").onclick = () => { player.go(player.step); };
$("reset2").onclick = () => { closeMenu(); $("reset").onclick(); };
// Im Schritt vor und zurück: Regler hält die Animation an, der Knopf daneben spielt weiter
let scrubbing = false;
$("scrub").oninput = () => { if (!player.active) return; scrubbing = true; player.paused = true; player.t = $("scrub").value / 1000; tts.cancelPending(); };
$("scrub").onchange = () => { scrubbing = false; };
$("play").onclick = () => { if (!player.active) return; if (player.t >= 1) player.t = 0; player.paused = !player.paused; };
(function syncScrub() {
  requestAnimationFrame(syncScrub);
  const on = !!player.active; if ($("scrubrow").hidden === on) $("scrubrow").hidden = !on;
  if (!on) return;
  if (!scrubbing) $("scrub").value = Math.round(player.t * 1000);
  const glyph = player.paused || player.t >= 1 ? "▶" : "❚❚"; if ($("play").textContent !== glyph) $("play").textContent = glyph;
})();
viewer.onPick = (part) => {
  if (player.active) return;
  if (!part) { if (state.card && state.card.kind !== "proc") { viewer.setFocus(null); state.card = null; renderCard(); tts.cancelPending(); } return; }
  selectParts([part.id], { isolate: false, fly: false });
};
window.addEventListener("keydown", (e) => {
  if (e.target === $("prompt")) return;
  if (e.key === "Escape") clearAll({ keepCamera: true });
  if (player.active && e.key === "ArrowRight") player.go(player.step + 1);
  if (player.active && e.key === "ArrowLeft") player.go(player.step - 1);
});

window.addEventListener("resize", () => renderCard());
// Karte ändert ihre Höhe auch nach dem Rendern (Text, Schriften): Bühne nachführen
if (window.ResizeObserver) new ResizeObserver(() => layoutStage()).observe($("card"));

// ---- Start ----------------------------------------------------------------
applyLang();
viewer.load("./models/", (p) => { $("loader-bar").style.width = Math.round(p * 100) + "%"; }).then(() => loadReal("./models/")).then((real) => {
  addExtras(viewer, real); applyView(); if (window.__hno) window.__hno.real = real;
  loadFace("./models/").then((face) => { if (!face) return; viewer.scene.add(face); viewer.face = face; viewer.apply(true); });
  $("loader").classList.add("gone");
  setStatus(t("hint", state.lang)); state.hint = true;
  window.ready = true;
  loadEar().catch(() => { /* beim Start des Eingriffs wird es erneut versucht */ });
}).catch((e) => { $("loader-text").textContent = "Fehler beim Laden: " + e.message; });
