# Radon AI — client

This is the client for [Radon AI](https://radonai.xyz): the Windows desktop app and the
web front-end that runs inside it.

We publish it so anyone can read exactly what the app does on your machine. It talks to
your executor (locally) and to the Radon API, and nothing else — it never reads your
Roblox login or sends your data anywhere it shouldn't. If you don't trust a closed-source
tool near your account (you shouldn't), read the code here.

The server side — accounts, keys, payments, and the script-hub safety review — is kept
private on purpose.

## What's here
- `app/` — the front-end (HTML/JS) that runs in the app window.
- `desktop/` — the C# WebView2 wrapper that hosts it (the `.exe`).

## Build it yourself
1. Bundle the front-end: `cd app && python build.py https://radonai.xyz`
   (makes `Radon AI.html`), then copy it to `desktop/app.html`.
2. Build the app: `cd desktop && dotnet build RadonAI.csproj -c Release`

## Heads up
Executors can get your Roblox account banned. That's the risk you take using any of this.

---
© Radon AI. Source published for transparency; all rights reserved.
