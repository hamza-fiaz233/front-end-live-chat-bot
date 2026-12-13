# 💬 Real-Time Chat Application

A responsive, real-time chat room built with **React 18**, **Vite**, **Tailwind CSS v4** and **Firebase Firestore**. Users choose a username, join a shared room, and see each other's messages instantly without refreshing. The app also includes a **Gemini AI assistant** (type `@gemini your question`), dark mode, an emoji picker, a "user is typing…" indicator, and an online users list.

- **Author:** Hamza Fiaz
- **Course:** Advanced Front-End Development
- **Team:** Hamza Fiaz (70172191), Areej Fatima (70176631), Shumail Mahdi (70173623), Avisa Raheel (70174468), Malaika Aziz (70150643)

---

## Table of contents

1. [Features](#-features)
2. [Tech stack](#-tech-stack)
3. [Prerequisites](#1-prerequisites)
4. [Firebase setup](#2-create-and-configure-a-firebase-project) (includes enabling Gemini)
5. [Environment variables](#3-create-your-env-file)
6. [Deploy Firestore rules](#4-deploy-the-firestore-security-rules)
7. [Run locally](#5-install-run-and-build)
8. [Deployment (Firebase Hosting & Vercel)](#6-deployment)
9. [Git & GitHub](#7-git-and-github)
10. [Manual testing checklist](#8-manual-testing-checklist)
11. [Project structure](#9-project-structure)
12. [How it works](#how-it-works)
13. [Security rules explained](#security-rules-explained)
14. [Troubleshooting](#troubleshooting)

---

## ✨ Features

### Core
| # | Feature | Where |
|---|---------|-------|
| 1 | Username screen with validation (2–20 chars, trimmed, not empty). The username is saved in `localStorage` so a refresh keeps you signed in. A **Leave chat** button signs you out. | `Login.jsx`, `App.jsx` |
| 2 | Chat room with a scrollable message list and an input box. **Enter** or the send button sends; **Shift+Enter** adds a new line. | `ChatRoom.jsx`, `MessageInput.jsx` |
| 3 | Real-time updates through Firestore `onSnapshot`: ordered by `createdAt` ascending, limited to the latest 100 messages. The listener is unsubscribed on unmount. | `useMessages.js` |
| 4 | Sender name and formatted time (e.g. `10:42 AM`) on every message. While the server timestamp is still pending (`null`), the message shows *"Sending…"*. | `Message.jsx` |
| 5 | Auto-scroll to the newest message **only if you are already near the bottom**. Otherwise a *"New messages"* button appears. | `ChatRoom.jsx` |
| 6 | Fully responsive layout (mobile, tablet, desktop) using `dvh` units and safe-area insets | all components |

### Optional (all implemented)
| Feature | Details |
|---------|---------|
| 🌙 Dark mode | Tailwind `dark:` class strategy. Follows the system preference on first load, and your choice is saved in `localStorage`. An inline script in `index.html` applies the theme before first paint, so the page never flashes the wrong colors. |
| 😀 Emoji picker | Lightweight custom picker with no extra dependency: 7 categories, inserts at the cursor, keyboard accessible, and closes with Esc or a click outside |
| ✍️ Typing indicator | Uses the `typing/{clientId}` collection. Writes are throttled to one every 2 s, the doc is auto-removed after 3 s idle, and it is cleaned up on send, blur, leave and tab close. Docs older than 6 s are ignored. |
| 🤖 Gemini AI assistant | Start a message with `@gemini`, e.g. `@gemini explain useEffect`. Gemini reads the last 10 messages for context and posts its reply into the room for everyone, with a ✨ avatar and an **AI** badge. While it works, everyone sees "Gemini is typing…". The call goes through **Firebase AI Logic**, so no Gemini API key is stored in the code. |
| 🟢 Online users | Uses the `presence/{clientId}` collection with a 10 s heartbeat. Shows users active in the last 30 s, in a sidebar on desktop and a drawer on mobile/tablet. |

### Quality
- Loading spinner, empty state (*"No messages yet, say hello!"*), and friendly error banners for permission, connection, quota and offline problems
- A setup screen (instead of a crash) when `.env` is missing
- Empty and whitespace-only messages are blocked; messages are capped at 500 characters, with a live counter near the limit
- No `dangerouslySetInnerHTML`: all text goes through React's escaping (`<b>hi</b>` shows as literal text)
- Accessibility: semantic landmarks, `role="log"` + `aria-live` on the message list, `aria-label` on every icon button, visible focus rings, AA color contrast, and reduced-motion support
- Performance: `React.memo` on `Message`, `Avatar`, `OnlineUsers` and `TypingIndicator`, with primitive props so old messages don't re-render. Presence and typing timers only call `setState` when the visible list actually changes.

---

## 🧰 Tech stack

| Area | Technology | Version |
|------|-----------|---------|
| UI library | React | 18.3.1 |
| Build tool / dev server | Vite (+ `@vitejs/plugin-react`) | 8.4.2 (plugin 6.3.1) |
| Styling | Tailwind CSS (via `@tailwindcss/vite`) | 4.3.5 |
| Real-time backend | Firebase Cloud Firestore (modular SDK, `onSnapshot`) | firebase 13.5.0 |
| AI assistant | Gemini via Firebase AI Logic (`firebase/ai`, Gemini Developer API) | included in firebase 13.5.0 |
| Prop validation | prop-types | 15.8.1 |
| Hosting | Firebase Hosting **or** Vercel | — |
| Version control | Git + GitHub | — |
| Editor | Visual Studio Code | — |

All versions are pinned (no `^` or `~`), so everyone on the team installs exactly the same packages.

---

## 1. Prerequisites

- **Node.js 20.19+ or 22.12+** (LTS recommended): check with `node -v`.
  > ℹ️ The course brief says Node 18+, but **Vite 8 (the current stable version) requires Node 20.19 or newer**, and Node 18 reached end-of-life in April 2025. If `node -v` shows 18.x, install the current LTS from <https://nodejs.org>.
- **npm 10+** (comes with Node)
- A **Google account** for Firebase
- **Git**, plus a **GitHub** account
- Optional: **Firebase CLI**, installed with `npm install -g firebase-tools` (needed to deploy rules and use Firebase Hosting)

---

## 2. Create and configure a Firebase project

1. Go to <https://console.firebase.google.com> and click **Create a project** (or **Add project**).
2. Enter a name, e.g. `realtime-chat-app`. Google Analytics is optional; you can turn it off. Click **Create project**.
3. **Enable Firestore:**
   - In the left menu, open **Build → Firestore Database** and click **Create database**.
   - Choose a location close to your users (it cannot be changed later).
   - Choose **Start in production mode**. You'll deploy the project's own rules in step 4.
4. **Register a web app:**
   - Go to **Project settings** (⚙️ next to *Project Overview*) → **General** → **Your apps**, and click the **Web** icon `</>`.
   - Give it a nickname (e.g. `chat-web`). You can leave *Firebase Hosting* unticked; it can be set up later from the CLI.
   - Click **Register app**.
5. **Copy the config.** Firebase shows a snippet like this:
   ```js
   const firebaseConfig = {
     apiKey: "AIza...",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project",
     storageBucket: "your-project.firebasestorage.app",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abc123"
   };
   ```
   You'll paste these values into `.env` in the next step. You can find them again later under **Project settings → General → Your apps → SDK setup and configuration → Config**.

6. **Enable Gemini (Firebase AI Logic):**
   - In the left menu, open **AI → AI Logic** (also listed under *Build*) and click **Get started**.
   - Choose **Gemini Developer API**. It works on the free Spark plan, and Firebase sets up the Gemini API for your project automatically.
   - That's all. There is no Gemini API key to copy, because the app talks to Gemini through your Firebase project.
   - Recommended before you deploy publicly: enable **App Check** (Build → App Check) so other websites can't use up your Gemini quota.

> 🔐 Firebase web config values are **not secrets**: they only identify your project. Access is controlled by `firestore.rules`. They still live in `.env`, which is git-ignored, so each environment can use its own project.

---

## 3. Create your `.env` file

```bash
# macOS / Linux / Git Bash
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Open `.env` and fill in each value from the config snippet:

| Variable | Firebase config key |
|----------|---------------------|
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `VITE_FIREBASE_APP_ID` | `appId` |

Example:
```env
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abc123
```

Optional: `VITE_GEMINI_MODEL` picks the Gemini model. Leave it empty to use the default, `gemini-3.5-flash-lite` (fast and cheap). You can also try `gemini-3.8-flash`. Model names change over time; see <https://ai.google.dev/gemini-api/docs/models>.

- No quotes and no spaces around `=`.
- Vite only exposes variables that start with `VITE_`.
- **Restart `npm run dev`** after editing `.env`; Vite reads it only at startup.

---

## 4. Deploy the Firestore security rules

The app **will not work until the rules are deployed**, because production mode denies everything by default.

**Option A: Firebase CLI (recommended)**
```bash
npm install -g firebase-tools     # once
firebase login                    # opens a browser
firebase use --add                # pick your project, alias it "default"
firebase deploy --only firestore:rules
```
`firebase use --add` creates a `.firebaserc` file that links this folder to your project.

**Option B: Firebase console**
Open **Firestore Database → Rules**, replace everything with the contents of `firestore.rules`, and click **Publish**.

No composite indexes are needed: every query uses a single field.

---

## 5. Install, run and build

```bash
npm install        # install pinned dependencies
npm run dev        # start the dev server → http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve the production build locally → http://localhost:4173
```

---

## 6. Deployment

### Option A: Firebase Hosting

`firebase.json` is already configured to serve `dist/` with a single-page-app rewrite and long-term caching for hashed assets.

```bash
npm install -g firebase-tools        # if you haven't already
firebase login
firebase use --add                   # skip if you already did this in step 4
npm run build                        # make sure .env is filled in first
firebase deploy                      # deploys Hosting + Firestore rules
# or only hosting:
firebase deploy --only hosting
```
Your app will be live at `https://<project-id>.web.app` and `https://<project-id>.firebaseapp.com`.

> The `VITE_*` values are baked in at **build time**, so run `npm run build` with a filled-in `.env` before every deploy.

### Option B: Vercel

1. Push the project to GitHub (see section 7).
2. Go to <https://vercel.com/new>, sign in with GitHub, and **Import** the repository.
3. Vercel detects **Vite** automatically. Keep the defaults:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install`
4. Expand **Environment Variables** and add **all six** `VITE_FIREBASE_*` variables with the same values as your `.env`, for the Production, Preview and Development environments.
5. Click **Deploy**. You'll get a URL like `https://realtime-chat-app-xyz.vercel.app`.
6. Changed or added a variable later? Go to **Project → Settings → Environment Variables**, edit it, then **Deployments → ⋯ → Redeploy**, because env vars are only applied at build time.

CLI alternative:
```bash
npm install -g vercel
vercel                                   # first deploy, follow the prompts
vercel env add VITE_FIREBASE_API_KEY     # repeat for each of the six variables
vercel --prod
```

> Remember to deploy the Firestore rules (step 4) no matter where you host. Vercel only serves the front end.

---

## 7. Git and GitHub

```bash
git init
git add .
git commit -m "Initial commit: real-time chat app"
git branch -M main
```

Create an **empty** repository on GitHub (no README, .gitignore or license), then:

```bash
git remote add origin https://github.com/<your-username>/realtime-chat-app.git
git push -u origin main
```

`.gitignore` already excludes `node_modules/`, `dist/` and `.env`, so your keys are never committed. Check with `git status` before your first commit: `.env` must **not** appear.

Suggested team workflow: create a branch per feature (`git checkout -b feature/emoji-picker`), push it, and open a Pull Request on GitHub for review.

---

## 8. Manual testing checklist

Use **separate browser profiles, an incognito/private window, or different browsers** to simulate different users. Normal windows of the same browser share `localStorage`, so they would be the same user.

**Login**
- [ ] Submitting an empty name shows "Please enter a username."
- [ ] `a` (1 char) is rejected; a 21+ character name is rejected; `"  Hamza  "` is accepted as `Hamza`
- [ ] Refreshing the page keeps you in the chat
- [ ] **Leave chat** returns to the login screen, and refreshing stays on login

**Messaging (two users side by side)**
- [ ] A message sent in window A appears in window B within about a second
- [ ] **Enter** sends, the **send button** sends, and **Shift+Enter** inserts a new line
- [ ] Empty or whitespace-only messages can't be sent (the button is disabled)
- [ ] The input stops at 500 characters, and the counter appears near the limit
- [ ] `<b>bold</b>` and `<script>alert(1)</script>` show as plain text
- [ ] Every message shows the sender name and a time like `10:42 AM`. A message briefly shows "Sending…" on a slow connection (test with DevTools → Network → Slow 3G).
- [ ] Your own messages are on the right in indigo; others' are on the left in white/gray
- [ ] With a fresh database, "No messages yet, say hello!" is shown

**Auto-scroll**
- [ ] At the bottom, new messages scroll into view automatically
- [ ] Scroll up, then send from the other window: your position is kept and a **New messages** button appears. Clicking it jumps to the bottom.
- [ ] Your own sent messages always scroll into view

**Optional features**
- [ ] Dark mode toggle works and persists after refresh. With no saved choice, it follows the OS setting.
- [ ] The emoji picker inserts at the cursor and closes with Esc or a click outside
- [ ] Typing in A shows "A is typing…" in B, which disappears about 3 s after A stops, or immediately when A sends
- [ ] `@gemini what is React?` shows "Gemini is typing…" in **both** windows, then one Gemini reply (✨ avatar, AI badge) appears for everyone
- [ ] `@gemini` with no question shows a hint banner; `I love @gemini` (mention not at the start) does **not** trigger the AI
- [ ] The online list shows both users. Close one tab: that user disappears within about 30 s (usually instantly).

**Errors**
- [ ] DevTools → Network → **Offline** shows the "You're offline" banner; messages sent while offline are delivered when you reconnect
- [ ] With the rules not deployed (or the default deny rules), a friendly "Permission denied" banner appears
- [ ] Remove `.env` and restart: the "Firebase setup required" screen appears instead of a crash

**Browsers & sizes**
- [ ] Chrome, Edge and Firefox (latest)
- [ ] DevTools device toolbar: iPhone SE (375 px), iPhone 14 Pro, Pixel 7, iPad (768 px), and desktop (1280 px+)
- [ ] On mobile, the input stays visible above the on-screen keyboard and there is no horizontal scrolling
- [ ] The online-users drawer opens from the 👥 button below 1024 px and closes with Esc or the ✕ button
- [ ] Keyboard only: Tab reaches every control, and focus rings are visible

---

## 9. Project structure

```
realtime-chat-app/
├── index.html               # HTML shell + no-flash theme script
├── package.json             # pinned dependencies & scripts
├── vite.config.js           # React + Tailwind v4 Vite plugins, vendor chunk splitting
├── .env.example             # template for Firebase config
├── .gitignore
├── firebase.json            # Hosting (dist/, SPA rewrite) + Firestore rules path
├── firestore.rules          # security rules
├── public/
│   └── favicon.svg
└── src/
    ├── main.jsx             # React entry point
    ├── App.jsx              # chooses Login / ChatRoom / setup screen; owns username
    ├── firebase.js          # initialises Firebase from import.meta.env.VITE_*
    ├── gemini.js            # Gemini model via Firebase AI Logic
    ├── index.css            # Tailwind v4 import, dark variant, theme tokens, animations
    ├── components/
    │   ├── Login.jsx            # username form + validation
    │   ├── ChatRoom.jsx         # layout, auto-scroll, banners, users drawer
    │   ├── Message.jsx          # one chat bubble (memoised)
    │   ├── MessageInput.jsx     # textarea, Enter-to-send, counter, emoji button
    │   ├── EmojiPicker.jsx      # dependency-free emoji popover
    │   ├── OnlineUsers.jsx      # presence list
    │   ├── TypingIndicator.jsx  # "X is typing…"
    │   ├── ThemeToggle.jsx      # light/dark switch
    │   ├── Avatar.jsx           # initials circle with stable color
    │   ├── ErrorBanner.jsx      # friendly alert banner
    │   └── Icons.jsx            # inline SVG icons
    ├── hooks/
    │   ├── useMessages.js       # onSnapshot listener + sendMessage
    │   ├── useTheme.js          # dark mode state + persistence
    │   ├── usePresence.js       # heartbeat + online users
    │   ├── useTyping.js         # typing writes + listener
    │   ├── useGemini.js         # @gemini mentions → Gemini → reply message
    │   └── useOnlineStatus.js   # browser online/offline
    └── utils/
        ├── storage.js           # safe localStorage + clientId
        ├── validation.js        # username/message rules & limits
        ├── format.js            # time formatting, initials, avatar colors
        ├── firebaseErrors.js    # error code → friendly message
        └── serverClock.js       # server/local clock offset estimate
```

The Tailwind v4 setup needs **no** `tailwind.config.js` or `postcss.config.js`. It is just the `@tailwindcss/vite` plugin in `vite.config.js` plus `@import "tailwindcss";` in `src/index.css`. Dark mode uses `@custom-variant dark (&:where(.dark, .dark *));`.

---

## How it works

### Data model (Firestore)

```
messages/{autoId}    { text, username, clientId, createdAt: serverTimestamp }
presence/{clientId}  { username, lastSeen: serverTimestamp }
typing/{clientId}    { username, updatedAt: serverTimestamp }
```

`clientId` is a random ID generated once per browser and kept in `localStorage`. It decides which messages are "mine" and names this browser's presence and typing docs, so two users with the same name are still told apart.

### Real-time messages
`useMessages` runs `query(collection('messages'), orderBy('createdAt', 'asc'), limitToLast(100))`. Combining **ascending order with `limitToLast`** returns the newest 100 messages already in display order. `onSnapshot` pushes every change to all connected clients, and the returned `unsubscribe` function is called in the effect cleanup.

### Pending timestamps
`serverTimestamp()` is `null` locally until the server confirms the write. The hook listens with `includeMetadataChanges: true`, so a new message first shows **"Sending…"** and then switches to its real time as soon as the server acknowledges it.

### Smart auto-scroll
`ChatRoom` tracks whether you're within 120 px of the bottom. When a new message arrives, it scrolls only if you're near the bottom or you sent it. Otherwise it shows a **New messages** button. While a smooth scroll is animating, its own scroll events are ignored, so a burst of messages can't break auto-follow.

### Gemini assistant
When you send a message that **starts with** `@gemini`, your message is posted first. Then `useGemini` sends Gemini the question plus the last 10 chat messages, with a system instruction asking for short, plain-text answers. The reply is saved as an ordinary Firestore message from `Gemini` (clientId `gemini-bot`), so every user receives it through the same `onSnapshot` listener. Some details:
- Only the asker's browser calls Gemini, so the room gets **one** reply, not one per user.
- While waiting, the app writes `typing/gemini-bot` so everyone sees "Gemini is typing…".
- Replies longer than 500 characters are cut to fit the security rules.
- Errors such as AI Logic not being enabled, rate limits or an unknown model show a friendly banner.

### Presence & typing
Each client writes a heartbeat every 10 s (and immediately when the tab becomes visible again). Everyone listens to the collection and shows users seen in the last 30 s. A 5 s re-check drops users whose heartbeats stopped, and state only updates when the list changes. Typing works the same way with shorter timeouts. Device clocks can be wrong, so the app estimates the server/local clock offset from its own confirmed heartbeat before comparing timestamps.

---

## Security rules explained

`firestore.rules` uses no authentication. Its job is to keep data **well-formed** and stop the obvious abuse:

| Collection | read | create | update | delete | Validation |
|-----------|------|--------|--------|--------|-----------|
| `messages` | ✅ anyone | ✅ if valid | ❌ never | ❌ never | Exactly the fields `text`, `username`, `clientId`, `createdAt`. `text` is a string, not blank after trim, and at most 500 chars. `username` is a string of 2–20 chars. `clientId` is a string of 1–64 chars. `createdAt == request.time`, so it must be `serverTimestamp()` and messages can't be back- or forward-dated. |
| `presence` | ✅ | ✅ if valid | ✅ if valid | ✅ | Exactly `username` (2–20 chars) and `lastSeen == request.time`; doc ID at most 64 chars |
| `typing` | ✅ | ✅ if valid | ✅ if valid | ✅ | Exactly `username` (2–20 chars) and `updatedAt == request.time` |
| anything else | ❌ | ❌ | ❌ | ❌ | Catch-all deny |

Key ideas:
- `keys().hasOnly([...])` + `keys().hasAll([...])` mean no missing fields and no extra fields.
- `allow update, delete: if false` on messages makes the chat history **append-only**.
- Presence and typing docs must be deletable so the app can clean up after itself. Without sign-in, ownership can't be proven, but these docs hold only a display name and are recreated by the next heartbeat.
- The Gemini bot uses the same rules: its name "Gemini" is 2–20 characters and its replies are capped at 500, so **no rule changes are needed**.
- **Limitation:** without Firebase Authentication, anyone can post under any username. A production version should add Firebase Anonymous Auth and check `request.auth.uid` (e.g. `request.resource.data.uid == request.auth.uid`).

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| "Firebase setup required" screen | Fill in `.env` (section 3), then restart `npm run dev` |
| "Permission denied" banner | Deploy `firestore.rules` (section 4) |
| "Firestore database not found" / "not ready" | Create the Firestore database in the console (section 2, step 3) |
| Spinner never stops | Check the network tab for blocked requests (ad blockers sometimes block `firestore.googleapis.com`) |
| Works locally but not on Vercel | Add all six `VITE_FIREBASE_*` env vars in Vercel and **redeploy** |
| `npm install` / `npm run dev` errors about the Node version | Upgrade to Node 20.19+ or 22.12+ |
| Gemini banner: "not enabled for this Firebase project" | Firebase console → AI Logic → Get started → Gemini Developer API (section 2, step 6). Wait a minute, then retry. |
| Gemini banner: "model was not found" | Set `VITE_GEMINI_MODEL` in `.env` to a current model from <https://ai.google.dev/gemini-api/docs/models>, then restart `npm run dev` |
| Gemini banner: "busy (rate limit reached)" | The free tier has per-minute limits. Wait a moment and try again. |
| Two windows show the same user | They share `localStorage`; use an incognito window or another browser |

---

© 2026 Hamza Fiaz and team. Built for the Advanced Front-End Development course.
