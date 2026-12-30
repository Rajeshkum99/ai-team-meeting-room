# AI Team Meeting Room

A mobile-first dark-mode video-call web app where you run live creator strategy sessions with a 4-agent AI team (**Instagram**, **YouTube**, **Thumbnail**, and **Editor**).

Built with **React 19 + Vite 6 + TypeScript + Tailwind CSS v4**. Runs immediately in **Demo Mode** with zero backend required, and supports live streaming AI via the **Gemini Interactions API** (`@google/genai`).

## Features

- **Top Host Video Section** — live camera preview (`getUserMedia`) with front/rear camera flip, automatic fallback to a clean avatar when camera permission is off/denied/unavailable, overlay meeting header (*"Team update meeting"*), live timer, Demo/Live mode badge, speaker toggle, and floating emoji reaction bursts.
- **2×2 AI Agent Grid** — matte charcoal-gray tiles featuring 4 custom 3D clay mascot avatars:
  - **Instagram Agent** (pink) — Reels hooks, carousels, captions
  - **YouTube Agent** (coral/orange-red) — high-CTR titles, intro retention
  - **Thumbnail Agent** (golden yellow) — focal composition, overlays, image prompts
  - **Editor Agent** (periwinkle blue) — cut lists, pacing, J-cuts, B-roll & SFX
- **Single-Speaker Active State** — only **one** agent talks at a time. Saying or typing an agent's name (e.g., *"Thumbnail give me a bold cover idea"*) or tapping its card immediately stops any previous agent's speech/stream, lights up the active card with double concentric glowing neon rings + a blue 3-dot speaking badge + gentle talking animation, and streams text live.
- **Live Caption Bar** — dark transcript strip displaying the active agent's mini bear avatar, name, thinking/speaking status, live streaming text, interim microphone speech, and diagnostic errors when permissions are blocked.
- **Bottom Call Controls** — Mic Mute/Unmute (Web Speech STT with back-and-forth voice loop), Emoji reaction picker (native Popover API), 3-dot Menu (native `<dialog>` Settings drawer), red End Call button (+ Call Ended summary & Rejoin), and *"Send message..."* input bar.
- **Demo Mode + Optional Gemini Live** — starts working immediately with browser Speech-to-Text and Text-to-Speech (distinct voice pitch/rate per agent). Open **Settings (⋮)** to paste a Gemini API key and switch to real streaming responses using `gemini-helium` (default) or `gemini-3.5-flash-lite`.

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL in **Chrome** or **Edge** (`http://localhost:5173`) so camera, microphone, and speech features have secure-context permission.

To build for production:

```bash
npm run build
npm run preview
```

## Project Structure

```text
ai-team-meeting-room/
├── public/
│   └── avatars/                # 3D mascot avatar portraits (instagram, youtube, thumbnail, editor)
├── src/
│   ├── config/
│   │   └── agents.ts           # Single config file for prompts, colors, voices, routing & avatars
│   ├── lib/
│   │   ├── router.ts           # Single-speaker alias + keyword router
│   │   ├── demoService.ts      # Demo Mode word-by-word streamer
│   │   ├── geminiService.ts    # @google/genai Interactions API streamer
│   │   └── storage.ts          # localStorage settings persistence
│   ├── hooks/
│   │   ├── useCamera.ts        # getUserMedia camera + facingMode toggle + fallbacks
│   │   ├── useSpeechRecognition.ts # Web Speech STT + diagnostics
│   │   ├── useSpeechSynthesis.ts   # Web Speech TTS + gesture unlock + Chrome keepalive
│   │   └── useMeetingTimer.ts  # Live MM:SS / HH:MM:SS meeting clock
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

## Adding or Customizing Agents

Edit [`src/config/agents.ts`](src/config/agents.ts) to adjust any agent's:
- `name`, `shortName`, `role`, `avatarUrl`
- `theme` colors and glow styling
- `voice` pitch, rate, language, and preferred browser voice hints
- `routing` aliases and topic keywords
- `systemPrompt`, `greetingLine`, and `demoReplies`

## Notes

- **Camera & Microphone:** Browsers require either `localhost` or **HTTPS** for live camera (`getUserMedia`) and microphone (`SpeechRecognition`) access. When deploying publicly, use an HTTPS host (e.g., Vercel, Netlify, Firebase Hosting, or GitHub Pages).
- **Phase 1 API Key:** Any Gemini API key entered in the Settings drawer is stored in browser `localStorage` for personal testing. For public multi-user deployments, route Gemini requests through a backend proxy.
