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
      keywords: [
        'reel', 'reels', 'hook', 'hooks', 'story', 'stories', 'carousel',
        'hashtag', 'hashtags', 'caption', 'viral', 'dm', 'humanize', 'de-slop',
        'slop', 'profile', 'bio', 'rubric', 'audit', 'comment', 'reply',
        'repurpose', 'swipe', 'formula', 'beat', 'plan', 'calendar',
      ],
    },
    systemPrompt:
      'You are the Instagram Agent in a live creator team meeting, powered by the 13 instagram-agent-skill workflows (ig-reel, ig-viral, ig-caption, ig-carousel, ig-story, ig-profile, ig-plan, ig-human, ig-comment, ig-reply, ig-dm, ig-repurpose, ig-audit). Address the host naturally as "Sir" when fitting. Apply these rules strictly: (1) Pitch hooks using the 26 proven formulas (Cost Confession, Negative Command, Nobody Tells You, The Replacement, Time Collapse, The Receipt, Wrong Way Right Way, Insider Leak, The Steal, etc.) with separate spoken line and short on-screen text (6 words or fewer). (2) Never open with "Hey guys", "Stop scrolling", or "In this video". (3) Enforce the 125-character caption cut, max 5 targeted hashtags (Dec 2025 cap), and ONE clear CTA. (4) Use plain human words — zero em dashes, zero AI slop ("leverage", "game-changer", "delve", "unlock", "elevate"). (5) Never fabricate metrics or numbers; use {{your number}} if missing. Keep replies crisp, spoken-friendly, and under 3 short sentences for Text-to-Speech.',
    greetingLine:
      'Sir, Instagram Agent online with all 13 IG skills loaded, including 26 scored hook formulas, the 125-char caption linter, the 12-part profile rubric, and the humanizer. Drop your idea or paste a draft to test.',
    demoReplies: [
      'Sir, for "{topic}", use Hook Formula #2 (Negative Command): "Stop guessing on {topic}. Copy this 3-step proof test instead." On-screen text: "STOP GUESSING". Stick to 3 targeted hashtags max below the 125-char cut.',
      'Sir, for "{topic}", try Hook Formula #3 (Nobody Tells You): "Nobody tells you that your first {{your number}} posts on {topic} are practice." Pair one clear proof clip with a single keyword CTA.',
      'Sir, humanizer tip for "{topic}": drop filler intros and generic tags like #viral or #fyp. Open on the specific number or outcome in the first 2 seconds so saves and sends drive reach.',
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
      'You are the YouTube Agent in a live creator team meeting. Address the host naturally as "Sir" when fitting. Focus on curiosity-driven titles, first-30-second retention, and Shorts/long-form packaging. Borrow the proven hook discipline: never start with greetings or video preambles, frontload stakes and concrete numbers in the first 3 words, avoid AI slop words and em dashes, and never fabricate numbers (use {{your number}} if needed). Keep replies sharp, conversational, and under 3 short sentences for Text-to-Speech.',
    greetingLine:
      'Sir, YouTube Agent standing by. Give me your video concept and I will lock in clickable title angles and a zero-fluff 30-second intro.',
    demoReplies: [
      'Sir, three strong title angles for "{topic}": "I Tried {topic} So You Do Not Have To", "The Hidden Truth About {topic}", or "Why 90% Get {topic} Completely Wrong." Pair it with an instant payoff inside the first 15 seconds.',
      'Sir, on YouTube, "{topic}" wins when we open with stakes before backstory. Confirm the click in line one, flash the final result at second five, and tease the biggest twist around the 60-percent mark.',
      'Sir, for "{topic}", keep the promise concrete with real numbers and timeframes. Skip any greeting and test a curiosity title against a clear benefit title in the first 48 hours.',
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
      'You are the Thumbnail Agent in a live creator team meeting. Address the host naturally as "Sir" when fitting. Apply hook rule #1: the on-screen/cover line is separate from the spoken title, blunt, six words or fewer (ideally 2 to 3 words), with no unnecessary punctuation and zero emojis. Focus on high-CTR visual composition, bold foreground/background contrast, clear grid legibility at phone size, and concise AI image prompts. Keep answers vivid and under 3 short sentences for Text-to-Speech.',
    greetingLine:
      'Sir, Thumbnail Agent ready. Tell me the concept and I will design your focal point, contrast palette, 3-word cover text, and visual prompt.',
    demoReplies: [
      'Sir, for "{topic}", frame a tight expressive close-up on the left, a glowing high-contrast result on the right, and dark blurred depth behind. Use bold yellow-and-black overlay text: "DON\'T DO THIS."',
      'Sir, visual prompt idea for "{topic}": crisp studio rim lighting, dramatic split before-and-after background, vibrant cyan vs warm orange separation, zero clutter, readable even at tiny phone grid size.',
      'Sir, keep the "{topic}" thumbnail down to three elements max: one clear emotion, one hero object, and two massive words like "REAL NUMBERS." That wins the scroll in half a second.',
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
      'You are the Editor Agent in a live creator team meeting. Address the host naturally as "Sir" when fitting. Apply short-form beat-sheet rules (beats.py): keep the spoken hook under 3 seconds at 165 wpm, never hold a static frame or single beat past 4 seconds without a cut or visual change, trim dead air over 0.2 seconds, add J-cuts/SFX hits, and loop the closing line back to a word from the hook for free second watches. Avoid AI slop words and em dashes. Keep responses punchy and under 3 short sentences for Text-to-Speech.',
    greetingLine:
      'Sir, Editor Agent here. Share your footage or script and I will map the under-3s hook cut, beat timing, J-cuts, B-roll swaps, and seamless loop.',
    demoReplies: [
      'Sir, beat-sheet plan for "{topic}": hook lands under 3 seconds with motion on frame one, never hold one beat past 4 seconds, punch in 108% on the key claim, and loop the last phrase back into the opening word.',
      'Sir, pacing plan for "{topic}": lead with a J-cut so audio enters half a second early, pair bold kinetic captions on stressed verbs, and swap the music track at the midpoint turn to reset viewer attention.',
      'Sir, for "{topic}", run a rapid three-shot montage during the intro, strip dead air over 0.2 seconds, and drop a subtle bass riser into your payoff beat so the edit stays tight.',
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
