// Anbindung an Claude über das offizielle Anthropic-SDK. Der API-Schlüssel liegt nie im Browser:
// Alle Anfragen gehen an den Proxy (Cloudflare Worker), der Zugang läuft über einen Demo-Code.
import Anthropic from "../vendor/anthropic-sdk.min.js";
import { CONFIG } from "./config.js";

const store = {
  get(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } },
  set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* privater Modus */ } },
};

export const access = {
  get proxyUrl() { return store.get("hno-proxy") || CONFIG.proxyUrl; },
  set proxyUrl(v) { store.set("hno-proxy", v); },
  get code() { return store.get("hno-code"); },
  set code(v) { store.set("hno-code", v); },
  ready() { return !!(this.proxyUrl && this.code); },
};

// Zugang aus dem Link übernehmen: …/hno/#code=XYZ (optional &proxy=https://…)
export function readAccessFromHash() {
  const h = location.hash.replace(/^#/, "");
  if (!h) return;
  const params = new URLSearchParams(h);
  let changed = false;
  if (params.get("code")) { access.code = params.get("code"); changed = true; }
  if (params.get("proxy")) { access.proxyUrl = params.get("proxy"); changed = true; }
  if (changed) history.replaceState(null, "", location.pathname + location.search);
}

function client() {
  return new Anthropic({
    apiKey: "proxy",                       // der Proxy ersetzt das durch den echten Schlüssel
    baseURL: access.proxyUrl.replace(/\/+$/, ""),
    dangerouslyAllowBrowser: true,         // unkritisch: im Browser liegt kein Schlüssel
    defaultHeaders: { "x-demo-code": access.code },
    maxRetries: 1,
    timeout: 45 * 1000,
  });
}

// Eine Anfrage mit festem JSON-Schema. Liefert das geparste Objekt.
export async function askJson({ system, user, schema, signal }) {
  const stream = client().beta.messages.stream({
    model: CONFIG.model,
    max_tokens: CONFIG.maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: user }],
  }, { signal });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === "refusal") throw new Error("refusal");
  if (msg.stop_reason === "max_tokens") throw new Error("max_tokens");
  // Text nach dem letzten Fallback-Block lesen
  const blocks = msg.content || [];
  let start = 0;
  blocks.forEach((b, i) => { if (b.type === "fallback") start = i + 1; });
  const text = blocks.slice(start).filter((b) => b.type === "text").map((b) => b.text).join("");
  return JSON.parse(text);
}
