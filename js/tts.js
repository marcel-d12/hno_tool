// Vorlesen: zuerst eine eingesprochene Aufnahme (audio/<Sprache>/<Eingriff>-<Schritt>-<p|m>.mp3), falls sie vorhanden ist,
// sonst die Sprachausgabe des Browsers (Web Speech API). Nichts verlässt das Gerät.
import { LANGS } from "./i18n.js";
const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
let voices = [];
const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
if (synth) { loadVoices(); synth.addEventListener && synth.addEventListener("voiceschanged", loadVoices); }

// Beste verfügbare Stimme: natürliche (neuronale) Stimmen von Edge, Chrome und Apple zuerst, Roboterstimmen zuletzt
function bestVoice(speech) {
  const code = speech.slice(0, 2).toLowerCase();
  const score = (v) => {
    const n = v.name.toLowerCase(); let s = 0;
    if (v.lang === speech) s += 3;
    if (/natural|neural/.test(n)) s += 40;
    if (/online/.test(n)) s += 12;
    if (/google/.test(n)) s += 20;
    if (/premium|enhanced|siri/.test(n)) s += 18;
    if (/katja|seraphina|florian|aria|jenny|sonia|ava|anna|petra|polina|svetlana|salma|zariyah/.test(n)) s += 4;
    if (/espeak|compact|desktop|eloquence/.test(n)) s -= 25;
    return s;
  };
  return voices.filter((v) => v.lang.toLowerCase().startsWith(code)).sort((a, b) => score(b) - score(a))[0] || null;
}
// kurze Pause zwischen den Sätzen, damit es nicht abgelesen klingt
const sentences = (text) => text.match(/[^.!?。؟]+[.!?。؟]*/g)?.map((x) => x.trim()).filter(Boolean) || [text];

export const tts = {
  muted: false,
  available: !!synth,
  hasVoice(lang) { const code = LANGS.find((l) => l.id === lang).speech.slice(0, 2); return voices.some((v) => v.lang.toLowerCase().startsWith(code)); },
  stop() { if (synth) synth.cancel(); if (this._audio) { this._audio.onended = this._audio.onerror = null; this._audio.pause(); this._audio = null; } },
  // spricht den Text; onEnd wird aufgerufen, wenn fertig (auch stumm, dann nach geschätzter Lesezeit)
  speak(text, lang, onEnd, clip) {
    this.stop();
    clearTimeout(this._timer);
    const token = (this._token = {});
    const done = () => { if (this._token === token) onEnd && onEnd(); };
    const readingTime = Math.max(6000, text.length * 62);
    if (clip && !this.muted && !this._noClip?.has(clip)) {
      const a = (this._audio = new Audio(clip));
      a.onended = done;
      a.onerror = () => { (this._noClip || (this._noClip = new Set())).add(clip); if (this._token === token) this.speak(text, lang, onEnd); };
      a.play().catch(() => a.onerror && a.onerror());
      return;
    }
    if (!synth || this.muted || !text) { this._timer = setTimeout(done, readingTime); return; }
    const info = LANGS.find((l) => l.id === lang);
    const code = info.speech.slice(0, 2);
    const voice = bestVoice(info.speech);
    if (!voice && voices.length) { this._timer = setTimeout(done, readingTime); return; }   // keine Stimme für diese Sprache
    const natural = voice && /natural|neural|google|premium|enhanced|siri/i.test(voice.name);
    const parts = sentences(text);
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = info.speech; if (voice) u.voice = voice; u.rate = natural ? 0.98 : 0.93; u.pitch = 1;
      if (i === parts.length - 1) { u.onend = done; u.onerror = () => { this._timer = setTimeout(done, 1500); }; }
      synth.speak(u);
    });
    // Sicherheitsnetz, falls der Browser kein Ende meldet
    this._timer = setTimeout(done, readingTime * 2.2);
  },
  cancelPending() { this._token = null; clearTimeout(this._timer); this.stop(); },
};
