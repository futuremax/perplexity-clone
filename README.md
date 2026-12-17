# Lumen — Perplexity-artige Answer Engine mit eigenem Backend

Eine eigene, von Perplexity inspirierte Answer-Engine-Oberfläche: Streamende Antworten mit
Web-Quellen, Citation-Markern, Focus-Modi, Threads und Dark/Light-Theme — angetrieben von
**OpenRouter** (dein API-Key, deine Modelle). Es wird kein Code oder Asset von perplexity.ai
verwendet; das UI ist eine eigenständige Neuimplementierung des Bedienkonzepts.

## Features

- Startseite mit zentrierter Suchleiste und Focus-Modi (Alles, Akademisch, Schreiben, Video, Sozial)
- Token-für-Token-Streaming der Antwort über SSE
- Quellen-Leiste mit Favicons + klickbare `[1]`-Citations im Antworttext (aus den
  `url_citation`-Annotationen des OpenRouter-Web-Plugins)
- Verwandte Fragen als Chips, Threads in der Sidebar (localStorage), Follow-up-Fragen im Thread
- Modell-Auswahl aus der OpenRouter-Modellliste (oder freie Modell-ID)
- Dark/Light-Theme, Express-Server serviert Build + API

## Setup

```bash
npm install
cp .env.example .env   # OPENROUTER_API_KEY eintragen
```

## Entwicklung

```bash
npm run dev
# Frontend: http://localhost:5173  (API-Proxy auf :8787)
```

## Produktion

```bash
npm run build
npm start              # serviert dist/ + API auf http://localhost:8787
```

## Docker

```bash
cp .env.example .env   # OPENROUTER_API_KEY eintragen (liegt neben docker-compose.yml)
docker compose up -d --build
# → http://localhost:8787
```

`docker-compose.yml` liest `OPENROUTER_API_KEY` und optional `DEFAULT_MODEL` aus der
`.env`-Datei im Projektverzeichnis, baut das Image (Multi-Stage: Build → Runtime ohne
Dev-Dependencies) und startet den Server mit Healthcheck auf Port 8787.

## Wie die Web-Suche funktioniert

Der Server hängt bei allen Focus-Modi außer „Schreiben“ das OpenRouter-Plugin
`plugins: [{ id: 'web', max_results: 8 }]` an den Chat-Request an. OpenRouter führt dann die
Websuche aus und liefert `url_citation`-Annotationen zurück, aus denen die Quellenleiste und
die Citation-Marker gebaut werden. Für „Schreiben“ wird die Suche deaktiviert.
