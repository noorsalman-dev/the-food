# Switchboard — voice & automation prototype

A mobile-friendly browser dashboard added alongside the original **The Food** recipe page. It demonstrates typed and spoken commands, spoken responses, local reminders, and daily or interval-based spoken automations.

> **Important:** This is a browser prototype, not a remote phone controller. It cannot operate Android settings, apps, messages, or hardware. Real Android automation needs an installed companion app with explicitly granted Android permissions and a secure pairing service. The repository does not include that Android app or a backend.

## Open the site

This is a dependency-free static website. Open `index.html` in a browser, or start a local static server from the repository root:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000/>. The original recipe site remains at <http://localhost:8000/the%20main.html>. You can also deploy the files to GitHub Pages using the repository's existing workflow.

Use a recent browser for speech features. Speech recognition support varies by browser (Chrome-based browsers commonly support it); microphone permission and a secure context may be required. Text input works without speech support.

## Try it

- Type **“what time is it?”** or **“say hello there”** and submit.
- Type **“remind me in 5 minutes to stretch”** to schedule a one-time spoken reminder.
- Add a spoken automation to repeat daily at a chosen time or every 5–720 minutes; pause or remove it from the list.
- View or clear recent activity in the activity card.

Automations and activity are stored in this browser's `localStorage`. Scheduled actions run only while the page is open and active, speech requires browser support, and reminders are not guaranteed in background tabs or after the browser closes. The daily schedule uses the device's local time. No data is sent to an AI service.

## AI API keys and Android control

There is no AI API integration or API key in this prototype. **Never put a private API key in browser JavaScript or a static GitHub Pages site**—visitors can inspect and steal it. To add AI safely, create a backend that keeps the key in a server-side environment variable and exposes an authenticated, rate-limited endpoint. For example, supply the key as `OPENAI_API_KEY` to the backend deployment; do not commit it or send it to the webpage. A hosted model API also incurs usage charges under the key owner's account.

To implement actual Android control, add a native Android companion (not present in this repository), obtain the necessary Android permissions through explicit user consent, and establish authenticated, encrypted pairing with a protected backend or local connection. Restrict commands to an explicit allowlist, show which actions will run, and require confirmation for consequential actions. Do not enable covert monitoring, bypass device security, or execute unrestricted commands. The browser UI must not claim a device is connected until a real companion verifies the pairing.

## Project files

- `index.html` — standalone dashboard markup.
- `styles.css` — responsive styles.
- `app.js` — local command parsing, speech, timers, and browser storage.
- `the main.html` — original recipes page.
- `Screenshot from 2025-11-11 06-05-58.png`, `thepicture1.png` — existing recipe-page assets.
