// Die fünf vorbereiteten Eingriffe: je vier oder fünf Schritte (Normalzustand, Erkrankung, Eingriff, danach).
// Jeder Eingriff bringt sein aufgeschnittenes 3D-Modell mit und beschreibt Kamera, Beschriftungen und Bewegung selbst.
import { ease } from "./tools.js";
import { NECK_FADE } from "./viewer.js";
import { grommet } from "./ear3d.js";
import { tonsillectomy } from "./mouth3d.js";
import { septoplasty, fess } from "./nose3d.js";
import { vocal } from "./larynx3d.js";
import { adenoidectomy, turbinoplasty, tracheostomy } from "./airway3d.js";
import { tympanoplasty, stapes } from "./earmore3d.js";

export const PROCEDURES = [grommet, tympanoplasty, stapes, adenoidectomy, tonsillectomy, septoplasty, turbinoplasty, fess, vocal, tracheostomy];

// ---------------------------------------------------------------------------
// Abspielen
const sameSection = (a, b) => !!a && !!b && a.n.distanceTo(b.n) < 1e-4 && Math.abs(a.n.dot(a.p) - b.n.dot(b.p)) < 1e-5;
export class Player {
  constructor(viewer) {
    this.viewer = viewer; this.ctx = null; this.proc = null; this.step = 0; this.t = 0; this.animSeconds = 8;
    this.onStep = null; this.onLabels = null; this.paused = false; this.sec = null; this.sweep = null; this.labelWait = 0; this.labelSpec = null;
    viewer.tickers.add((dt) => this._tick(dt));
  }
  get active() { return !!this.proc; }
  get last() { return ((this.proc && this.proc.steps) || 4) - 1; }
  start(id, side = "R") {
    this.stop(true);
    const proc = PROCEDURES.find((p) => p.id === id);
    if (!proc) return;
    if (proc.ready && !proc.ready()) {                          // Modell wird erst bei Bedarf geladen
      const w = (this.waiting = {}); this.onLoading && this.onLoading(true);
      proc.load().then(() => { if (this.waiting === w) { this.waiting = null; this.onLoading && this.onLoading(false); this.start(id, side); } }, () => { this.waiting = null; this.onLoading && this.onLoading(false, true); });
      return;
    }
    this.proc = proc; this.ctx = { viewer: this.viewer, side };
    this.viewer.peel = true; NECK_FADE.set(1.4525, 1.46);      // Kehlkopf liegt im Auslauf: währenddessen nur ein schmaler Rand
    proc.setup(this.ctx);
    this.go(0);
  }
  go(step) {
    if (!this.proc) return;
    const v = this.viewer;
    this.step = Math.max(0, Math.min(this.last, step)); this.t = 0; this.paused = false;
    v.setFocus(null);
    const view = this.proc.view(this.ctx, this.step);
    view.section = null;                 // Eingriffe laufen ohne Schnitt, Schichten werden abgetragen
    // neue Schnittebene fährt von außen herein
    if (!sameSection(view.section, this.sec)) this.sweep = view.section ? { t: 0 } : null;
    this.sec = view.section || null;
    this._section();
    v.setOverrides(this.proc.vis ? this.proc.vis(this.ctx, this.step) : null);
    // Wechsel in eine eigene Szene (z. B. Blick durchs Mikroskop) oder zurück: harter Schnitt mit kurzer Überblendung statt Kameraflug
    const cut = !!view.cut !== !!this.wasCut; this.wasCut = !!view.cut;
    if (cut) { const el = v.canvas; el.style.transition = "none"; el.style.opacity = "0"; requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = "opacity 0.6s ease"; el.style.opacity = "1"; })); }
    v.camera.fov = view.fov || 30; v.camera.updateProjectionMatrix();
    v.flyTo({ target: view.target, dir: view.dir, distance: view.distance * v.narrowFactor() ** (view.wide || 1), duration: cut ? 0.02 : 1.7 });
    this.proc.update(this.ctx, this.step, 0, 0);
    this.labelSpec = this.proc.labels ? this.proc.labels(this.ctx, this.step) : [];
    this.labelSig = ""; this.secs = (this.proc.secs && this.proc.secs[this.step]) || this.animSeconds;
    this.labelWait = this.sweep ? 2.3 : cut && view.cut ? 3.4 : 1.5;
    this.hold = cut && view.cut ? 2.6 : 0;            // Einstieg ins Mikroskop: Animation wartet, bis sich das Okular geöffnet hat
    this.onLabels && this.onLabels([]);
    this.onStep && this.onStep(this.proc, this.step, this.ctx.side);
  }
  _section() {
    const s = this.sec;
    if (!s) return this.viewer.setSection(null);
    const off = this.sweep ? 0.14 * (1 - ease(this.sweep.t)) : 0;
    this.viewer.setSection(s.n, s.p.clone().addScaledVector(s.n, -off));
  }
  replay() { this.t = 0; this.paused = false; }
  stop(silent = false) {
    this.waiting = null;
    if (!this.proc) return;
    this.proc.dispose(this.ctx); this.viewer.camera.fov = 30; this.viewer.camera.updateProjectionMatrix();
    this.proc = null; this.ctx = null; this.wasCut = false; this.sec = null; this.sweep = null; this.labelSpec = null;
    this.viewer.setSection(null);
    this.viewer.peel = false; NECK_FADE.set(1.453, 1.482);
    this.viewer.setOverrides(null);
    this.onLabels && this.onLabels([]);
    if (!silent) this.onStep && this.onStep(null, 0);
  }
  _tick(dt) {
    if (!this.proc) return;
    if (this.sweep) {
      this.sweep.t = Math.min(1, this.sweep.t + dt / 1.7);
      this._section();
      if (this.sweep.t >= 1) this.sweep = null;
    }
    if (this.hold > 0) this.hold -= dt;
    else if (!this.paused && !this.viewer.fly && !this.sweep) this.t = Math.min(1, this.t + dt / (this.secs || this.animSeconds));
    if (this.labelWait > 0) this.labelWait -= dt;
    if (this.labelWait <= 0 && this.onLabels) {
      // Beschriftungen können an einen Zeitabschnitt des Schritts gebunden sein (when: [von, bis])
      const act = (this.labelSpec || []).filter((l) => !l.when || (this.t >= l.when[0] && this.t < l.when[1]));
      const sig = this.step + ":" + act.map((l) => l.key).join(",");
      if (sig !== this.labelSig) { this.labelSig = sig; this.onLabels(act); }
    }
    this.proc.update(this.ctx, this.step, this.t, this.paused ? 0 : dt);
  }
}
