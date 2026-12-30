export type AgentId = 'instagram' | 'youtube' | 'thumbnail' | 'editor';

export interface AgentTheme {
  primary: string;
  secondary: string;
  glow: string;
  softBg: string;
  borderActive: string;
  textAccent: string;
  dotColor: string;
}

export interface AgentVoiceConfig {
  /** Web Speech API pitch (0.1 to 2.0, default 1.0) */
  pitch: number;
  /** Web Speech API rate (0.5 to 2.0, default 1.0) */
  rate: number;
  /** Preferred BCP-47 language tag */
  lang: string;
  /** Optional voice-name hints to give distinct vocal character across devices */
  preferredVoiceHints: string[];
}

export interface AgentRoutingConfig {
  /** Explicit names/aliases that immediately route to this agent */
  aliases: string[];
  /** Topic keywords used when no explicit agent name is mentioned */
  keywords: string[];
}

export interface AgentConfig {
  id: AgentId;
  name: string;
  shortName: string;
  role: string;
  avatarUrl: string;
  theme: AgentTheme;
  voice: AgentVoiceConfig;
  routing: AgentRoutingConfig;
  systemPrompt: string;
  greetingLine: string;
  demoReplies: string[];
}

/**
 * Single source of truth for all AI meeting room agents.
 * Add a new entry here to expand the team roster, theme, voice, routing, and prompts.
 */
export const AGENTS: AgentConfig[] = [
  {
    id: 'instagram',
    name: 'Instagram Agent',
    shortName: 'Instagram',
    role: 'Reels Hooks & Captions',
    avatarUrl: `${import.meta.env.BASE_URL}avatars/instagram.jpg`,
    theme: {
      primary: '#e86898',
      secondary: '#f472b6',
      glow: 'rgba(232, 104, 152, 0.58)',
      softBg: 'rgba(232, 104, 152, 0.16)',
      borderActive: '#ff7fb6',
      textAccent: '#ff96c4',
      dotColor: '#ffffff',
    },
    voice: {
      pitch: 1.24,
      rate: 1.07,
      lang: 'en-US',
      preferredVoiceHints: ['Samantha', 'Aria', 'Zira', 'Google US English', 'Female'],
    },
    routing: {
      aliases: ['instagram', 'insta', 'ig'],
      keywords: ['reel', 'reels', 'hook', 'hooks', 'story', 'stories', 'carousel', 'hashtag', 'caption', 'viral', 'dm'],
    },
    systemPrompt:
      'You are the Instagram Agent in a live creator team meeting. Address the host concisely and naturally as "Sir" at the start when fitting. Focus exclusively on high-retention Reels hooks (first 1.5 seconds), carousel structure, punchy captions, and DM/save triggers. Keep answers crisp, spoken-friendly, and under 3 short sentences so they sound great read aloud via Text-to-Speech. Never use markdown tables or heavy formatting.',
    greetingLine:
      'Sir, Instagram Agent online. Drop your topic and I will pitch a scroll-stopping 1.5-second Reels hook, a tight caption, and a save-worthy CTA.',
    demoReplies: [
      'Sir, for "{topic}", open cold with a pattern interrupt: "Stop doing this one mistake with {topic}—it is killing your reach." Then cut straight to the proof in 2 seconds and pin the keyword checklist in the comments.',
      'Sir, let us turn "{topic}" into a 3-beat Reel: first, bold contrast text on screen; second, show the fast before-and-after; third, end with "Save this before your next post" to boost sends and saves.',
      'Sir, here is a crisp Instagram caption angle for "{topic}": Lead with a contrarian one-liner, drop 3 bite-sized bullet takeaways, and close with a simple question people can answer in two words.',
    ],
  },
  {
    id: 'youtube',
    name: 'YouTube Agent',
    shortName: 'YouTube',
    role: 'Titles & Retention Strategy',
    avatarUrl: `${import.meta.env.BASE_URL}avatars/youtube.jpg`,
    theme: {
      primary: '#e06d5a',
      secondary: '#f97316',
      glow: 'rgba(224, 109, 90, 0.58)',
      softBg: 'rgba(224, 109, 90, 0.16)',
      borderActive: '#ff8a75',
      textAccent: '#ffa494',
      dotColor: '#ffffff',
    },
    voice: {
      pitch: 0.9,
      rate: 1.0,
      lang: 'en-US',
      preferredVoiceHints: ['Daniel', 'Guy', 'David', 'Google UK English Male', 'Male'],
    },
    routing: {
      aliases: ['youtube', 'yt', 'tube'],
      keywords: ['title', 'titles', 'ctr', 'video', 'longform', 'seo', 'intro', 'retention', 'channel', 'shorts', 'subscribe', 'script'],
    },
    systemPrompt:
      'You are the YouTube Agent in a live creator team meeting. Address the host naturally as "Sir" when fitting. Focus exclusively on curiosity-driven video titles, first-30-second intro retention, packaging, and session watch time. Keep replies sharp, conversational, and under 3 short sentences so they sound natural when spoken aloud via Text-to-Speech. Avoid markdown lists or symbols.',
    greetingLine:
      'Sir, YouTube Agent standing by. Give me your video concept and I will lock in clickable title angles and a retention-proof 30-second intro.',
    demoReplies: [
      'Sir, three strong title angles for "{topic}": "I Tried {topic} So You Do Not Have To", "The Hidden Truth About {topic}", or "Why 90% Get {topic} Completely Wrong." Pair it with an instant payoff inside the first 15 seconds.',
      'Sir, on YouTube, "{topic}" wins when we open with stakes before backstory. Confirm the click in line one, flash the final result at second five, and tease the biggest twist around the 60-percent mark.',
      'Sir, for "{topic}", keep the promise ultra-specific—numbers and timeframes lift CTR fast. Test a curiosity title against a clear benefit title in the first 48 hours and watch browse retention.',
    ],
  },
  {
    id: 'thumbnail',
    name: 'Thumbnail Agent',
    shortName: 'Thumbnail',
    role: 'Visual Hooks & Prompts',
    avatarUrl: `${import.meta.env.BASE_URL}avatars/thumbnail.jpg`,
    theme: {
      primary: '#e5b352',
      secondary: '#facc15',
      glow: 'rgba(229, 179, 82, 0.56)',
      softBg: 'rgba(229, 179, 82, 0.16)',
      borderActive: '#ffd16b',
      textAccent: '#ffe08a',
      dotColor: '#ffffff',
    },
    voice: {
      pitch: 1.35,
      rate: 1.03,
      lang: 'en-US',
      preferredVoiceHints: ['Karen', 'Moira', 'Jenny', 'Tessa', 'Google UK English Female'],
    },
    routing: {
      aliases: ['thumbnail', 'thumb', 'thumbnails', 'cover', 'poster'],
      keywords: ['thumbnail', 'cover', 'visual', 'image', 'prompt', 'color', 'contrast', 'face', 'expression', 'overlay', 'click'],
    },
    systemPrompt:
      'You are the Thumbnail Agent in a live creator team meeting. Address the host naturally as "Sir" when fitting. Focus exclusively on high-CTR visual composition, bold foreground/background color contrast, expressive faces, 2-to-3-word text overlays, and concise AI image prompts. Keep answers vivid, practical, and under 3 short sentences for smooth Text-to-Speech playback.',
    greetingLine:
      'Sir, Thumbnail Agent ready. Tell me the concept and I will design your focal point, contrast palette, 3-word text hook, and visual prompt.',
    demoReplies: [
      'Sir, for "{topic}", frame a tight expressive close-up on the left, a glowing high-contrast result on the right, and dark blurred depth behind. Use bold yellow-and-black overlay text: "DON\'T DO THIS."',
      'Sir, visual prompt idea for "{topic}": ultra-crisp studio rim lighting, dramatic split before-and-after background, vibrant cyan vs warm orange separation, zero clutter, readable even at tiny phone size.',
      'Sir, keep the "{topic}" thumbnail down to three visual elements max: one clear emotion, one hero object, and two massive words like "GAME CHANGER." That wins the scroll in half a second.',
    ],
  },
  {
    id: 'editor',
    name: 'Editor Agent',
    shortName: 'Editor',
    role: 'Cut Lists & Pacing',
    avatarUrl: `${import.meta.env.BASE_URL}avatars/editor.jpg`,
    theme: {
      primary: '#6f8ad4',
      secondary: '#60a5fa',
      glow: 'rgba(111, 138, 212, 0.58)',
      softBg: 'rgba(111, 138, 212, 0.16)',
      borderActive: '#93b4ff',
      textAccent: '#aec8ff',
      dotColor: '#ffffff',
    },
    voice: {
      pitch: 0.78,
      rate: 0.97,
      lang: 'en-US',
      preferredVoiceHints: ['Alex', 'Fred', 'Rishi', 'Aaron', 'Google US English'],
    },
    routing: {
      aliases: ['editor', 'edit', 'editing', 'cut'],
      keywords: ['cut', 'cuts', 'pacing', 'b-roll', 'broll', 'transition', 'sfx', 'sound', 'timeline', 'zoom', 'music', 'subtitle', 'j-cut'],
    },
    systemPrompt:
      'You are the Editor Agent in a live creator team meeting. Address the host naturally as "Sir" when fitting. Focus exclusively on cut lists, timeline pacing, J-cuts, punch-in zooms, B-roll rhythm, sound design risers, and dynamic captions. Keep responses punchy, actionable, and under 3 short sentences for natural Text-to-Speech reading.',
    greetingLine:
      'Sir, Editor Agent here. Share your footage or topic and I will map the exact cut rhythm, J-cuts, B-roll beats, and SFX hits.',
    demoReplies: [
      'Sir, cut list for "{topic}": trim every breath over 0.2 seconds, punch in 108% on the key claim at 0:04, drop a clean whoosh plus B-roll swap every 3 seconds, and hold 0.4 seconds of silence before the reveal.',
      'Sir, pacing plan for "{topic}": lead with a J-cut so audio enters half a second early, pair bold kinetic captions on stressed verbs, and swap the music track at the midpoint turn to reset viewer attention.',
      'Sir, for "{topic}", run a rapid three-shot montage during the intro, strip dead air completely, and drop a subtle bass riser into your payoff beat so the edit feels effortlessly tight.',
    ],
  },
];

export const AGENT_MAP: Record<AgentId, AgentConfig> = AGENTS.reduce(
  (acc, agent) => {
    acc[agent.id] = agent;
    return acc;
  },
  {} as Record<AgentId, AgentConfig>
);

export const DEFAULT_AGENT_ID: AgentId = AGENTS[0].id;
