// Zentrale Einstellungen. proxyUrl zeigt auf den Cloudflare Worker, der den API-Schlüssel hält
// (siehe proxy/ANLEITUNG.md). Solange sie leer ist, läuft die App im Basismodus ohne KI.
export const CONFIG = {
  proxyUrl: "",
  model: "claude-opus-5-5",
  maxTokens: 2000,
};
