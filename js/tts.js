// Vorlesen über die Sprachausgabe des Browsers (Web Speech API). Nichts verlässt das Gerät.
import { LANGS } from "./i18n.js";
const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
let voices = [];
const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
if (synth) { loadVoices(); synth.addEventListener && synth.addEventListener("voiceschanged", loadVoices); }

export const tts = {
  muted: false,
  available: !!synth,
  hasVoice(lang) { const code = LANGS.find((l) => l.id === lang).speech.slice(0, 2); return voices.some((v) => v.lang.toLowerCase().startsWith(code)); },
  stop() { if (synth) synth.cancel(); },
  // spricht den Text; onEnd wird aufgerufen, wenn fertig (auch stumm, dann nach geschätzter Lesezeit)
  speak(text, lang, onEnd) {
    this.stop();
    clearTimeout(this._timer);
    const token = (this._token = {});
    const done = () => { if (this._token === token) onEnd && onEnd(); };
    const readingTime = Math.max(6000, text.length * 62);
    if (!synth || this.muted || !text) { this._timer = setTimeout(done, readingTime); return; }
    const info = LANGS.find((l) => l.id === lang);
    const code = info.speech.slice(0, 2);
    const voice = voices.find((v) => v.lang === info.speech) || voices.find((v) => v.lang.toLowerCase().startsWith(code));
    if (!voice && voices.length) { this._timer = setTimeout(done, readingTime); return; }   // keine Stimme für diese Sprache
    const u = new SpeechSynthesisUtterance(text);
    u.lang = info.speech; if (voice) u.voice = voice; u.rate = 0.96;
    u.onend = done; u.onerror = () => { this._timer = setTimeout(done, 1500); };
    synth.speak(u);
    // Sicherheitsnetz, falls der Browser kein Ende meldet
    this._timer = setTimeout(done, readingTime * 2.2);
  },
  cancelPending() { this._token = null; clearTimeout(this._timer); this.stop(); },
};
