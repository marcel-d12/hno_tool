// Freitext verstehen: zuerst lokal (Stichwörter, Namen), mit Claude-Zugang zusätzlich über die KI.
import { NAMES, baseKey, searchTerms } from "./names.js";
import { access, askJson } from "./claude.js";

const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[„“”"«».,;:!?()\-\/]/g, " ").replace(/\s+/g, " ").trim();

// Stichwörter der Eingriffe (alle Sprachen, bereits normalisiert bzw. als Wortanfang)
const PROC_KEYS = {
  tympanoplasty: ["tympanoplastik", "myringoplastik", "trommelfell verschl", "loch im trommelfell", "trommelfellperforation", "trommelfelldefekt", "tympanoplasty", "myringoplasty", "hole in the eardrum", "perforated eardrum", "ثقب الطبلة", "راب الطبلة", "тимпанопласт", "мирингопласт", "мірингопласт"],
  stapes: ["stapesplastik", "stapes op", "otosklerose", "steigbugel", "stapedotomie", "stapes surgery", "stapedotomy", "stapedectomy", "otosclerosis", "تصلب الاذن", "отосклероз", "стапедопласт", "стапедотом"],
  adenoidectomy: ["rachenmandel", "adenotomie", "adenoide", "polypen", "nasenpolypen beim kind", "adenoid", "اللحمية", "لحمية", "аденоид", "аденоїд", "аденотом"],
  turbinoplasty: ["nasenmuschel", "muschelkappung", "conchotomie", "turbinoplastik", "turbinate", "turbinoplasty", "المحارات", "القرين", "носовые раковин", "носові раковин", "носовых раковин", "носових раковин", "турбинопласт", "турбінопласт", "конхотом"],
  tracheostomy: ["luftrohrenschnitt", "tracheotomie", "tracheostoma", "trachealkanule", "tracheostomy", "tracheotomy", "فغر الرغامى", "شق القصبة", "трахеотом", "трахеостом"],
  grommet: ["paukenrohr", "paukendrain", "parazentese", "paukenerguss", "rohrchen", "roehrchen", "grommet", "ear tube", "tympanostomy", "myringotomy", "glue ear", "أنبوب", "انبوب", "بضع الطبلة", "шунтуван", "шунтирован", "парацентез", "трубк", "трубочк"],
  tonsillectomy: ["mandelentfern", "mandel-op", "mandeloperation", "mandeln entfern", "mandeln raus", "tonsillektomie", "tonsillectomy", "tonsil removal", "tonsils out", "tonsils removed", "استئصال اللوز", "اللوزتين", "тонзилектом", "тонзиллэктом", "видалення мигдал", "удаление миндал"],
  septoplasty: ["septumplastik", "nasenscheidewand-op", "scheidewand begradig", "scheidewand-op", "nasenscheidewandbegradigung", "septumdeviation", "septoplasty", "deviated septum", "septum surgery", "الحاجز الأنفي", "انحراف الحاجز", "септопласт", "перегородк"],
  fess: ["nebenhohlen op", "nebenhohlenoperation", "nnh op", "fess", "kieferhohlen-op", "sinus surgery", "sinusitis", "nebenhohlenentzundung", "الجيوب", "синусит", "гаймор", "операція на пазух", "операция на пазух"],
  vocal: ["stimmlippen", "stimmband-op", "stimmbandpolyp", "mikrolaryngoskopie", "heiser", "vocal fold surgery", "vocal cord polyp", "microlaryngoscopy", "hoarse", "الطيتين الصوتيتين", "سليلة", "الحبال الصوتية", "поліп", "полип", "мікроларингоскоп", "микроларингоскоп", "голосов"],
};
// Wörter, die auf einen Eingriff (statt nur auf die Struktur) hindeuten
const PROC_HINT = /bekommt|\braus\b|mussen|herausnehm|удал|видал|operation|\bop\b|eingriff|entfern|surgery|procedure|removal|gets|getting|عملية|إجراء|операц|втручан|вмешател|видален|удален/;
const REGIONS = {
  ear: ["ohr", "mittelohr", "innenohr", "ear", "أذن", "اذن", "вухо", "ухо"],
  sinuses: ["nebenhohle", "nasennebenhohle", "sinus", "sinuses", "جيوب", "пазух"],
  tonsils: ["mandeln", "tonsils", "لوز", "мигдалик", "миндалин"],
  "@muscle": ["muskeln", "muskulatur", "muscles", "عضلات", "м'язи", "мышцы"],
  "@bone": ["knochen", "schadel", "skelett", "bones", "skull", "عظام", "جمجمة", "кістки", "череп", "кости"],
  "@larynx": ["kehlkopf", "larynx", "voice box", "حنجرة", "гортань"],
  "@nose": ["nase", "nose", "أنف", "انف", "ніс", "нос"],
  "@eye": ["auge", "augen", "eye", "eyes", "عين", "око", "очі", "глаз"],
  teeth: ["zahne", "zahn", "gebiss", "teeth", "tooth", "أسنان", "اسنان", "зуби", "зубы"],
};
const SIDE_L = /\blinks?\b|\blinke[nrs]?\b|\bleft\b|يسار|يسرى|ліво|ліве|ліва|лев/;
const SIDE_R = /\brechts?\b|\brechte[nrs]?\b|\bright\b|يمين|يمنى|прав/;

export function detectSide(text) {
  const n = norm(text);
  if (SIDE_L.test(n) && !SIDE_R.test(n)) return "L";
  if (SIDE_R.test(n) && !SIDE_L.test(n)) return "R";
  return null;
}

function scoreTerm(term, text, tokens) {
  const t = norm(term.replace(/\(.*?\)/g, " "));
  if (t.length < 3) return 0;
  if (text.includes(t)) return t.length + 3;
  const words = t.split(" ").filter((w) => w.length >= 4 && !/^(part|pars|musculus|cartilago|ligamentum)$/.test(w));
  if (!words.length) return 0;
  let s = 0;
  for (const w of words) {
    const stem = w.slice(0, Math.max(4, Math.min(w.length, Math.round(w.length * 0.75))));
    if (tokens.some((tok) => tok.length >= 4 && (tok.startsWith(stem) || (tok.length >= w.length * 0.7 && w.startsWith(tok.slice(0, Math.max(4, Math.round(tok.length * 0.8)))))))) s += w.length; else return 0;
  }
  return s * 0.8;
}

// Lokale Auswertung. Liefert { type: "procedure"|"parts"|"region"|"none", ... }
export function parseLocal(text, viewer) {
  const n = norm(text), tokens = n.split(" ");
  const side = detectSide(text);
  for (const [id, keys] of Object.entries(PROC_KEYS)) {
    if (keys.some((k) => n.includes(norm(k)))) {
      // "Stimmlippe" allein meint die Struktur, "Stimmlippen-OP"/"Polyp" den Eingriff
      const strong = id !== "vocal" || /polyp|поліп|полип|سليلة|\bop\b|operation|surgery|mikrolaryng|microlaryng|мікроларинг|микроларинг|heiser|hoarse/.test(n) || PROC_HINT.test(n);
      const strong2 = id !== "septoplasty" || /plast|\bop\b|begradig|deviat|انحراف|surgery|операц|викривл|искривл/.test(n) || PROC_HINT.test(n);
      const strong3 = id !== "fess" || /\bop\b|operation|fess|\bnnh\b|surgery|sinusitis|entzund|синусит|гаймор|операц|عملية|جراحة/.test(n) || PROC_HINT.test(n);
      if (strong && strong2 && strong3) return { type: "procedure", id, side };
    }
  }
  if (/mandel|tonsil|لوز|мигдал|миндал/.test(n) && PROC_HINT.test(n)) return { type: "procedure", id: "tonsillectomy", side };
  // einzelne Strukturen
  let best = 0; const hits = [];
  for (const part of viewer.parts.values()) {
    if (part.helper || part.capOnly) continue;  // Hilfsobjekte der Animationen
    let s = 0;
    for (const term of searchTerms(part)) s = Math.max(s, scoreTerm(term, n, tokens));
    if (s > 0) hits.push({ part, s });
    best = Math.max(best, s);
  }
  // Regionen
  for (const [region, keys] of Object.entries(REGIONS)) {
    const k = keys.find((key) => tokens.some((tok) => tok === norm(key) || (norm(key).length >= 5 && tok.startsWith(norm(key)))));
    if (k && norm(k).length + 2 >= best) return { type: "region", region, side };
  }
  if (best >= 4) {
    let parts = hits.filter((h) => h.s >= best - 0.01).map((h) => h.part);
    if (side && parts.some((p) => p.side === side)) parts = parts.filter((p) => p.side === side || !p.side);
    return { type: "parts", ids: parts.map((p) => p.id), side };
  }
  return { type: "none" };
}

// ---- Claude ---------------------------------------------------------------
let catalogCache = null;
function catalog(viewer) {
  if (catalogCache) return catalogCache;
  const keys = new Set();
  for (const p of viewer.parts.values()) if (!p.helper && !p.capOnly) keys.add(p.nameKey || baseKey(p.name));
  catalogCache = [...keys].sort().map((k) => `${k}${NAMES[k] ? ` = ${NAMES[k][0]} / ${NAMES[k][1]}` : ""}`).join("\n");
  return catalogCache;
}

const SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["action", "procedure", "structures", "region", "side", "explanation"],
  properties: {
    action: { type: "string", enum: ["procedure", "structures", "region", "answer", "none"] },
    procedure: { type: ["string", "null"], enum: ["grommet", "tonsillectomy", "septoplasty", "fess", "vocal", "tympanoplasty", "stapes", "adenoidectomy", "turbinoplasty", "tracheostomy", null] },
    structures: { type: "array", items: { type: "string" } },
    region: { type: ["string", "null"], enum: ["ear", "sinuses", "tonsils", "@muscle", "@bone", "@larynx", "@nose", "@eye", "@throat", "teeth", null] },
    side: { type: ["string", "null"], enum: ["L", "R", null] },
    explanation: { type: "string" },
  },
};

const SYSTEM = (cat) => `Du steuerst ein 3D-Anatomiemodell von Kopf und Hals, mit dem HNO-Ärztinnen und -Ärzte Patienten Strukturen und Eingriffe erklären. Du bekommst einen frei formulierten Satz und entscheidest, was das Modell zeigen soll. Du gibst keine individuelle medizinische Beratung, keine Diagnosen und keine Therapieempfehlungen; du erklärst allgemein, was eine Struktur ist und wie ein Eingriff grundsätzlich abläuft.

Vorbereitete Animationen (action "procedure"):
- grommet: Paukenröhrchen, Parazentese, Paukenerguss
- tonsillectomy: Mandelentfernung, Tonsillektomie
- septoplasty: Begradigung der Nasenscheidewand, Septumplastik
- fess: Nasennebenhöhlen-OP, chronische Sinusitis
- vocal: Stimmlippenpolyp, Mikrolaryngoskopie
- tympanoplasty: Loch im Trommelfell verschließen, Tympanoplastik
- stapes: Steigbügel ersetzen, Otosklerose
- adenoidectomy: Rachenmandel oder "Polypen" beim Kind entfernen, Adenotomie
- turbinoplasty: untere Nasenmuscheln verkleinern
- tracheostomy: Luftröhrenschnitt, Tracheotomie, Trachealkanüle

Regionen (action "region"): ear (Mittel- und Innenohr), sinuses (Nebenhöhlen), tonsils (Mandeln), @muscle, @bone, @larynx, @nose, @eye, @throat, teeth.

Einzelne Strukturen (action "structures"): Gib in "structures" die passenden Schlüssel aus der Liste unten exakt so zurück, wie sie links vom Gleichheitszeichen stehen. Schlüssel mit "x " am Anfang sind vereinfachte Ergänzungen (z. B. "x cochlea"). Wähle lieber wenige, genau passende Strukturen.

Regeln:
- Passt der Satz zu einer vorbereiteten Animation, nimm "procedure".
- Fragt jemand nach einer Struktur oder Region, zeige sie und erkläre in "explanation" in zwei bis drei Sätzen, was sie ist und wozu sie dient.
- Gibt es zu einer Frage nichts Passendes im Modell (z. B. ein Eingriff ohne Animation), nimm "answer", zeige wenn möglich die betroffene Region oder Struktur mit und erkläre kurz und allgemein.
- Hat die Eingabe nichts mit HNO-Anatomie zu tun, nimm "none" und sage in "explanation" freundlich, wofür das Werkzeug gedacht ist.
- "side": "L" oder "R", wenn eine Körperseite des Patienten genannt wird, sonst null.
- "explanation" bei "procedure" leer lassen (die Texte der Animation sind vorbereitet).
- Schreibe "explanation" in der verlangten Sprache und Sprachebene: "patient" bedeutet einfache Alltagssprache ohne Fachwörter, kurze Sätze, ruhiger Ton; "medical" bedeutet präzise Fachsprache für ärztliches Personal. Reiner Fließtext ohne Aufzählungen und ohne Markdown, weil der Text vorgelesen wird.

Strukturen im Modell (Schlüssel = lateinisch / deutsch):
${cat}`;

const LANG_NAME = { de: "Deutsch", en: "Englisch", ar: "Arabisch", uk: "Ukrainisch", ru: "Russisch" };

export const aiAvailable = () => access.ready();

export async function askClaude(text, viewer, lang, level, signal) {
  const out = await askJson({
    system: SYSTEM(catalog(viewer)),
    user: `Sprache der Erklärung: ${LANG_NAME[lang]}\nSprachebene: ${level}\nEingabe: ${text}`,
    schema: SCHEMA, signal,
  });
  // Schlüssel auf vorhandene Teile abbilden
  const wanted = new Set((out.structures || []).map((k) => k.toLowerCase()));
  let parts = [...viewer.parts.values()].filter((p) => wanted.has(p.nameKey || baseKey(p.name)));
  if (out.side && parts.some((p) => p.side === out.side)) parts = parts.filter((p) => p.side === out.side || !p.side);
  return { ...out, ids: parts.map((p) => p.id) };
}

// Erklärung zu einer angeklickten Struktur
export async function explainPart(part, title, lang, level, signal) {
  const out = await askJson({
    system: "Du erklärst Strukturen der Kopf-Hals-Anatomie für ein HNO-Aufklärungswerkzeug. Antworte in zwei bis drei Sätzen: was die Struktur ist, wo sie liegt und wozu sie dient. Keine individuelle Beratung. \"patient\" bedeutet einfache Alltagssprache ohne Fachwörter; \"medical\" bedeutet präzise Fachsprache. Reiner Fließtext ohne Markdown, weil der Text vorgelesen wird.",
    user: `Sprache: ${LANG_NAME[lang]}\nSprachebene: ${level}\nStruktur: ${title} (${part.name})`,
    schema: { type: "object", additionalProperties: false, required: ["explanation"], properties: { explanation: { type: "string" } } },
    signal,
  });
  return out.explanation;
}
