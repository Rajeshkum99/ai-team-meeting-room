# AI Team Meeting Room

A mobile-first dark-mode video-call web app where you run live creator strategy meetings with a 4-agent AI team (**Instagram**, **YouTube**, **Thumbnail**, and **Editor**).

Built with **React 19 + Vite 6 + TypeScript + Tailwind CSS v4**. Works out of the box in **Demo Mode** (no server or API key needed), and connects to live **Gemini AI** (`@google/genai`) whenever you paste an API key in Settings.

---

## What This Repo Does

Instead of juggling multiple chat tabs, this app turns your AI creator team into a **phone-call-style meeting room**:

- **Top Host Video Box** — shows your live camera preview (with front/rear flip) or a clean avatar if camera permission is off. Displays meeting title (*"Team update meeting"*), live timer, Demo/Live badge, and speaker mute button.
- **2×2 AI Agent Grid** — matte dark tiles with 4 custom 3D clay bear mascot avatars:
  - **Instagram Agent** (pink) — Reels hooks, carousels, captions & hashtags
  - **YouTube Agent** (coral/red) — high-CTR video titles & intro retention
  - **Thumbnail Agent** (golden yellow) — visual layout hooks, 3-word overlays & image prompts
  - **Editor Agent** (periwinkle blue) — cut lists, pacing, J-cuts, B-roll & SFX cues
- **Live Caption Bar** — dark transcript bar right below the grid showing the active agent's mini avatar, speaking status, live streaming text, and mic/camera diagnostic messages.
- **Bottom Call Controls** — Mute/Unmute mic button, Emoji reactions popover (`🔥 👍 👏 😂 ✨ 💡`), 3-dot Menu (Settings drawer), red End Call button (+ summary & Rejoin), and *"Send message..."* input bar.

---

## How It Works

```text
Your Input (Tap Agent Card / Speak on Mic / Type Message)
        ↓
Single-Speaker Router (src/lib/router.ts)
  1. Checks if you named an agent ("Instagram", "YouTube", "Thumbnail", "Editor")
  2. Otherwise matches topic keywords ("hook", "title", "cover", "cut", etc.)
  3. Otherwise replies with the currently active agent
        ↓
Turn Coordinator (src/App.tsx)
  • Stops any previous agent's speech/stream first (never two agents talking at once!)
  • Lights up ONLY the chosen agent card (double glowing neon rings + blue 3-dot badge)
        ↓
AI Brain
  • No API Key  → Demo Mode (smart simulated streaming replies)
  • Gemini Key  → Live streaming via Gemini Interactions API (gemini-helium / gemini-3.5-flash-lite)
        ↓
Live Output
  • Text streams live in the Caption Bar
  • Browser Text-to-Speech reads it aloud with a distinct pitch/rate per agent
  • In voice mode, mic automatically re-opens after the reply finishes
```

---

## How to Install & Run on Computer (Windows / macOS / Linux)

### Prerequisites
- Install **Node.js 20+** (includes `npm`) from [nodejs.org](https://nodejs.org/)
- Install **Git** from [git-scm.com](https://git-scm.com/)
- Use **Google Chrome** or **Microsoft Edge** (best support for microphone Speech-to-Text + Text-to-Speech)

### Step-by-Step
```bash
# 1. Clone this repository
git clone https://github.com/Rajeshkum99/ai-team-meeting-room.git
cd ai-team-meeting-room

# 2. Install packages
npm install

# 3. Start the app locally
npm run dev
```

Open **`http://localhost:5173`** in Chrome or Edge:
1. Allow **Camera** permission when asked (for the top Host video box).
2. Allow **Microphone** permission when tapping the Mic button (for voice conversation).
3. Tap any agent card (or say/type *"Instagram..."*, *"YouTube..."*, *"Thumbnail..."*, *"Editor..."*).
4. *(Optional)* Tap the **3-dot Menu (⋮)** to open **Settings**, paste your **Gemini API Key**, and switch from **Demo Mode** to **Gemini Live**.

### Production Build
```bash
npm run build
npm run preview
```

---

## Direct Installers (Android APK & Windows EXE)

Download ready-to-install packages directly over HTTPS:

- **Android (`AI-Team-Meeting-Room.apk`, ~194 KB):**
  - **[Download AI-Team-Meeting-Room.apk](https://raw.githubusercontent.com/Rajeshkum99/ai-team-meeting-room/gh-pages/downloads/AI-Team-Meeting-Room.apk)**
  - Native Android app (Android 7.0+ / API 24–35) with **3D bear mascot launcher icon**, dark status/navigation bars, native **Camera + Microphone permissions**, and a built-in **native Android `SpeechRecognizer` + `TextToSpeech` voice bridge** (`window.AndroidSpeech`) so voice conversation works directly inside the app!
  - Download the `.apk` on your phone → tap to install (allow *"Install unknown apps"* if prompted) → open **AI Meeting Room** → grant Camera & Microphone permissions.
- **Windows 10/11 (`AI-Team-Meeting-Room-Setup.exe`, ~1.9 MB):**
  - **[Download AI-Team-Meeting-Room-Setup.exe](https://raw.githubusercontent.com/Rajeshkum99/ai-team-meeting-room/gh-pages/downloads/AI-Team-Meeting-Room-Setup.exe)**
  - Native 64-bit Windows installer & desktop launcher with embedded mascot icon.
  - Double-click to install to `%LOCALAPPDATA%\AITeamMeetingRoom\`, add **Desktop + Start Menu shortcuts**, and open **AI Team Meeting Room** in its own chromeless app window (uses Microsoft Edge or Google Chrome for full Windows camera, microphone, Speech-to-Text, Text-to-Speech, and Gemini Live support).
  - Run **Uninstall AI Team Meeting Room** from the Start Menu (or run with `--uninstall`) to remove cleanly.
  - *(Because the `.exe` is self-built/unsigned, Windows SmartScreen may show "More info → Run anyway" on first launch.)*

Also see **[GitHub Releases v1.0.0](https://github.com/Rajeshkum99/ai-team-meeting-room/releases/tag/v1.0.0)** for release notes.

### Rebuild Installers From Source
- **Android APK:** `bash android-apk/build-apk.sh` *(requires JDK 21 + Android SDK 35)*
- **Windows EXE:** `bash windows-exe/build-exe.sh` *(requires Go 1.24+)*

---

## How to Use & Install on Android Mobile (PWA / Browser)

> **Important Android requirement:** Android Chrome **only** allows live Camera (`getUserMedia`) and Microphone (`SpeechRecognition`) on **HTTPS** websites (or `localhost`). A plain `http://192.168.x.x` LAN address will load the UI, but Android blocks mic/camera on insecure HTTP.

### Option A — Best & Easiest (One-Tap Install via GitHub Pages HTTPS)
1. Open **`https://rajeshkum99.github.io/ai-team-meeting-room/`** in **Chrome on your Android phone**.
2. Tap **Allow** for Camera and Microphone permissions.
3. Tap Chrome's **⋮ menu → "Install app"** (or **"Add to Home screen"**).
4. Launch **AI Meeting** straight from your Android home screen like a native video-call app!

*(This app includes a PWA `manifest.webmanifest`, service worker, and GitHub Actions auto-deploy workflow — every push to `main` updates the live Android app automatically.)*

### Option B — Quick Local Wi-Fi Test (UI + Typing + Speaker)
If you want to view it from your phone while running on your PC over the same Wi-Fi:
```bash
npm run dev -- --host
```
Open the `Network: http://192.168.x.x:5173` URL shown in your terminal on your Android phone. *(Use Option A with HTTPS for full live camera + microphone on Android.)*

---

## Customizing Agents

All 4 agents' names, prompts, avatar images, colors, voices, and routing keywords live in one file:

- [`src/config/agents.ts`](src/config/agents.ts)
- Avatar images: `public/avatars/{instagram,youtube,thumbnail,editor}.jpg`

To add a 5th agent later, drop its image into `public/avatars/` and append one object to `AGENTS` in `src/config/agents.ts`.

---

## Project Structure

```text
ai-team-meeting-room/
├── public/
│   └── avatars/                # 3D clay bear mascot portraits
├── src/
│   ├── config/agents.ts        # Prompts, colors, voices, routing & avatars
│   ├── lib/
│   │   ├── router.ts           # Single-speaker alias + keyword router
│   │   ├── demoService.ts      # Demo Mode word-by-word streamer
│   │   ├── geminiService.ts    # @google/genai Interactions API streamer
│   │   └── storage.ts          # localStorage settings helper
│   ├── hooks/
│   │   ├── useCamera.ts        # Camera preview + flip + fallback diagnostics
│   │   ├── useSpeechRecognition.ts # Web Speech STT + continuous voice turn
│   │   ├── useSpeechSynthesis.ts   # TTS + audio unlock + per-agent pitch
│   │   └── useMeetingTimer.ts  # Live MM:SS call timer
│   └── components/
│       ├── HostVideoSection.tsx
│       ├── AgentAvatarIcon.tsx
│       ├── AgentCard.tsx
│       ├── AgentGrid.tsx
│       ├── CaptionBar.tsx
│       ├── BottomControls.tsx
│       ├── SettingsDrawer.tsx
│       └── CallEndedScreen.tsx
└── index.html
```

## Integrated Instagram Agent Skill Pack

This app integrates the MIT-licensed [`Jakeschincariol/instagram-agent-skill`](https://github.com/Jakeschincariol/instagram-agent-skill) workflows directly into the AI team bots (`src/config/ig/` + `src/lib/igToolkit.ts`):

- **All 13 Instagram workflows** baked into **Instagram Agent** (`ig-reel`, `ig-viral`, `ig-caption`, `ig-carousel`, `ig-story`, `ig-profile`, `ig-plan`, `ig-human`, `ig-comment`, `ig-reply`, `ig-dm`, `ig-repurpose`, `ig-audit`).
- **26 scored hook formulas (`hooks.json`)** — pitch and classify Reel hooks with separate spoken + short on-screen lines.
- **Live Hook Scorer** (`hookscore.py` port) — scores length, specificity, stakes, frontload, and address, flagging dealbreakers (*"hey guys"*, *"stop scrolling"*, hashtags/emojis in hooks).
- **Caption Linter** (`caption.py` port) — checks the 125-character `"… more"` visible feed window, December 2025 **5-hashtag cap**, filler tags, dead links, and single-CTA rule.
- **Humanizer (`slop.json`)** — strips 18 invisible Unicode classes, em dashes, curly quotes, and 154+ AI slop words/phrases automatically when **Auto-Humanize Replies** is enabled in Settings (default ON).
- **12-part Profile Rubric (`rubric.json`)** — 100-point priority checklist for name field, bio, pinned three, links, and grid legibility.
- **Cross-bot upgrades** — **YouTube Agent** applies anti-slop & concrete hook discipline, **Thumbnail Agent** enforces short blunt cover text (separate from spoken hook), and **Editor Agent** enforces `beats.py` pacing (hook < 3s, no static beat > 4s, seamless loop).

Open **Settings (⋮)** inside the app to toggle **Auto-Humanize Replies** or tap the one-click **Score Hook**, **Humanize Slop**, **Caption Lint**, and **Profile Rubric** tests.

---

## Privacy & API Key Note

- In Phase 1 (frontend-only), any **Gemini API key** entered in Settings is stored locally in your browser's `localStorage` so no backend server is required.
- For personal testing, use a restricted API key. If you share the deployed URL publicly, route Gemini requests through a secure backend proxy.
