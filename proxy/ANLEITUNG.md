# HNO erklärt: Claude-Zugang einrichten

Die App ist statisch und darf den API-Schlüssel nicht enthalten, sonst könnte ihn jeder auslesen. Deshalb läuft jede
KI-Anfrage über einen kleinen Cloudflare Worker (`worker.js`), genau wie bei Kapellmeister. Er hält den Schlüssel
geheim, lässt nur Anfragen mit gültigem Demo-Code und von den erlaubten Adressen durch, erlaubt nur das Modell
`claude-opus-5-5`, begrenzt die Antwortlänge und zählt Anfragen pro Code und Tag.

Ohne diesen Schritt funktioniert die App trotzdem: Die fünf Eingriffe und die Suche nach Strukturen laufen lokal.

## 1. API-Schlüssel

Der Schlüssel aus der Anthropic-Konsole, den Kapellmeister nutzt, funktioniert auch hier. Sauberer ist ein eigener:
https://console.anthropic.com → **API Keys → Create Key**, Name `hno-demo`. Das Monatslimit unter **Limits** ist der
eigentliche Kostenschutz.

## 2. Cloudflare Worker (ca. 10 Minuten)

1. https://dash.cloudflare.com → **Workers & Pages → Create → Create Worker**, Name `hno`, **Deploy**.
2. **Edit code**: den gesamten Inhalt von `worker.js` einfügen, **Deploy**.
3. **Settings → Variables and Secrets → Add**, jeweils als Typ **Secret**:
   - `ANTHROPIC_API_KEY` = der Schlüssel aus Schritt 1
   - `DEMO_CODE` = ein oder mehrere Zugangscodes, durch Komma getrennt (z. B. einer für Rosi, einer für dich)
4. Optional als normale Variable: `DAILY_LIMIT` (Standard 300 Anfragen pro Code und Tag) und `ALLOWED_ORIGINS`.
5. Die Adresse des Workers kopieren: `https://hno.<name>.workers.dev`.

## 3. App verbinden

Die Worker-Adresse in `js/config.js` bei `proxyUrl` eintragen. Danach reicht ein Link mit Code:

```
https://marcelhorstmann.com/hno/#code=DEIN-CODE
```

Zum Ausprobieren ohne Änderung an `config.js` geht auch beides im Link:

```
http://localhost:8000/#code=DEIN-CODE&proxy=https://hno.<name>.workers.dev
```

Der Code wird im Browser gespeichert und aus der Adresszeile entfernt. Im Bedienfeld steht dann „KI verbunden“.

Der Worker erlaubt Anfragen von `marcelhorstmann.com`, `marcelhorstmann.de`, `marcel-d12.github.io` und `localhost`.

## Kosten (Schätzung, Opus 5.5: 4 $ pro Million Eingabe-, 20 $ pro Million Ausgabe-Token)

Eine Anfrage schickt die Liste der Strukturen mit (etwa 4.000 Token) und bekommt eine kurze Antwort. Das sind grob
2 bis 3 Cent pro Anfrage, eine Demo mit 30 Anfragen kostet also unter 1 $.

## Abschalten

Im Cloudflare-Dashboard den Worker deaktivieren oder das Secret `DEMO_CODE` ändern.
