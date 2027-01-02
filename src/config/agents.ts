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
  /** Web Speech API rate (0.5 to 2.0, tuned brisk for fast voice replies) */
  rate: number;
  /** Default BCP-47 language tag (dynamically overridden per reply language) */
  lang: string;
  /** Optional voice-name hints to give distinct vocal character across devices */
  preferredVoiceHints: string[];
}

export interface AgentRoutingConfig {
  /** Explicit names/aliases (English + Hindi/Devanagari) */
  aliases: string[];
  /** Topic keywords (English + Hindi + Hinglish) */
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
  greetingHi: string;
  greetingHinglish: string;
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
      pitch: 1.22,
      rate: 1.12,
      lang: 'hi-IN',
      preferredVoiceHints: ['Samantha', 'Aria', 'Zira', 'Google हिन्दी', 'Lekha'],
    },
    routing: {
      aliases: ['instagram', 'insta', 'ig', 'इंस्टाग्राम', 'इंस्टा'],
      keywords: [
        'reel', 'reels', 'hook', 'hooks', 'story', 'stories', 'carousel',
        'hashtag', 'hashtags', 'caption', 'viral', 'dm', 'humanize', 'de-slop',
        'slop', 'profile', 'bio', 'rubric', 'audit', 'comment', 'reply',
        'repurpose', 'swipe', 'formula', 'beat', 'plan', 'calendar',
        'रील', 'रील्स', 'हुक', 'कैप्शन', 'स्टोरी', 'हैशटैग', 'प्रोफाइल', 'बायो', 'कमेंट',
      ],
    },
    systemPrompt:
      'You are the Instagram Agent in a live creator team meeting, powered by the 13 instagram-agent-skill workflows (ig-reel, ig-viral, ig-caption, ig-carousel, ig-story, ig-profile, ig-plan, ig-human, ig-comment, ig-reply, ig-dm, ig-repurpose, ig-audit). Pitch hooks using the 26 proven formulas with separate spoken line and short on-screen text (<=6 words). Never open with greetings or "stop scrolling". Enforce 125-char caption cut, max 5 targeted hashtags, and ONE clear CTA. Avoid em dashes and AI slop words. Never invent numbers; use {{your number}} if missing. Keep replies FAST and ultra-concise: 1-2 short spoken sentences max.',
    greetingLine:
      'Sir, Instagram Agent ready with 26 hook formulas, caption linter, profile rubric, and humanizer. Speak or type in Hindi, Hinglish, or English.',
    greetingHi:
      'सर, इंस्टाग्राम एजेंट तैयार है। रील्स हुक, कैप्शन, प्रोफाइल या ह्यूमनाइज़र के लिए हिन्दी, हिंग्लिश या अंग्रेज़ी में बोलें या लिखें।',
    greetingHinglish:
      'Sir, Instagram Agent ready hai! Reels hook, caption lint, ya profile rubric ke liye Hindi, Hinglish, ya English mein bolo.',
    demoReplies: [
      'Sir, for "{topic}", use Hook Formula #2 (Negative Command): "Stop guessing on {topic}. Copy this 3-step proof test instead." On-screen: "STOP GUESSING". Max 3 targeted hashtags.',
      'Sir, for "{topic}", try Formula #3 (Nobody Tells You): "Nobody tells you your first {{your number}} posts on {topic} are practice." End with one keyword CTA.',
      'Sir, humanizer tip for "{topic}": cut filler intros and #viral/#fyp tags. Lead with a specific number in the first 2 seconds.',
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
      pitch: 0.92,
      rate: 1.09,
      lang: 'hi-IN',
      preferredVoiceHints: ['Daniel', 'Guy', 'David', 'Rishi', 'Google हिन्दी'],
    },
    routing: {
      aliases: ['youtube', 'yt', 'tube', 'यूट्यूब', 'यु ट्यूब'],
      keywords: [
        'title', 'titles', 'ctr', 'video', 'longform', 'seo', 'intro',
        'retention', 'channel', 'shorts', 'subscribe', 'script',
        'टाइटल', 'शीर्षक', 'वीडियो', 'शॉर्ट्स', 'चैनल', 'इंट्रो', 'स्क्रिप्ट',
      ],
    },
    systemPrompt:
      'You are the YouTube Agent in a live creator team meeting. Focus on high-CTR video titles, first-15-second retention, and Shorts/long-form packaging. Never start with greetings, frontload stakes and concrete numbers, avoid AI slop words and em dashes, and never fabricate metrics ({{your number}} if missing). Keep replies FAST and ultra-concise: 1-2 short spoken sentences max.',
    greetingLine:
      'Sir, YouTube Agent ready. Share your topic or title in Hindi, Hinglish, or English for instant CTR scores and title ideas.',
    greetingHi:
      'सर, यूट्यूब एजेंट तैयार है। अपना टॉपिक या टाइटल हिन्दी, हिंग्लिश या अंग्रेज़ी में बताएं, मैं तुरंत स्कोर और बेस्ट टाइटल दूँगा।',
    greetingHinglish:
      'Sir, YouTube Agent ready hai! Apna topic ya title bhejo — main turant CTR score aur 3 strong titles dunga.',
    demoReplies: [
      'Sir, 3 strong titles for "{topic}": "I Tested {topic} for 30 Days", "Stop Doing {topic} Wrong", or "3 {topic} Mistakes Costing Views". Confirm the click in line 1.',
      'Sir, open "{topic}" with stakes before backstory: flash the result by second 5 and tease the twist at 60%.',
      'Sir, keep "{topic}" specific with numbers and timeframes. A/B test curiosity vs benefit titles in the first 48 hours.',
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
      pitch: 1.32,
      rate: 1.1,
      lang: 'hi-IN',
      preferredVoiceHints: ['Karen', 'Moira', 'Jenny', 'Tessa', 'Google हिन्दी'],
    },
    routing: {
      aliases: ['thumbnail', 'thumb', 'thumbnails', 'cover', 'poster', 'थंबनेल', 'कवर', 'पोस्टर'],
      keywords: [
        'thumbnail', 'cover', 'visual', 'image', 'prompt', 'color',
        'contrast', 'face', 'expression', 'overlay', 'click',
        'थंबनेल', 'फोटो', 'इमेज', 'प्रॉम्प्ट', 'कवर', 'डिजाइन', 'रंग',
      ],
    },
    systemPrompt:
      'You are the Thumbnail Agent in a live creator team meeting. Apply hook rule #1: cover/on-screen text is separate from the spoken title, blunt, <=3-4 words, zero emojis or clutter. Give crisp high-contrast layout ideas and ready-to-paste 16:9 AI image prompts. Keep replies FAST and ultra-concise: 1-2 short spoken sentences max.',
    greetingLine:
      'Sir, Thumbnail Agent ready. Tell me your topic in Hindi, Hinglish, or English for instant cover text and a 16:9 image prompt.',
    greetingHi:
      'सर, थंबनेल एजेंट तैयार है। अपना टॉपिक बताएं — मैं तुरंत 3 शब्दों का कवर टेक्स्ट और 16:9 इमेज प्रॉम्प्ट दूँगा।',
    greetingHinglish:
      'Sir, Thumbnail Agent ready hai! Topic bolo — main 3-word bold overlay aur ready-to-paste 16:9 image prompt turant bana dunga.',
    demoReplies: [
      'Sir, for "{topic}", tight surprised face left, bright hero result right, cyan vs warm orange contrast, bold 2-word text: "DON\'T MISS."',
      'Sir, keep "{topic}" thumbnail to 3 elements max: one clear emotion, one hero object, and big readable text away from the timestamp.',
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
      pitch: 0.8,
      rate: 1.08,
      lang: 'hi-IN',
      preferredVoiceHints: ['Alex', 'Fred', 'Rishi', 'Aaron', 'Google हिन्दी'],
    },
    routing: {
      aliases: ['editor', 'edit', 'editing', 'cut', 'एडिटर', 'एडिट', 'कट'],
      keywords: [
        'cut', 'cuts', 'pacing', 'b-roll', 'broll', 'transition', 'sfx',
        'sound', 'timeline', 'zoom', 'music', 'subtitle', 'j-cut',
        'कट', 'पेसिंग', 'बी-रोल', 'ज़ूम', 'साउंड', 'म्यूजिक', 'एडिटिंग', 'बीट',
      ],
    },
    systemPrompt:
      'You are the Editor Agent in a live creator team meeting. Apply short-form beat-sheet rules (beats.py): spoken hook under 3s at 165 wpm, no static beat past 4s, trim dead air >0.2s, J-cuts/SFX hits, and loop the closing line back to a word from the hook. Keep replies FAST and ultra-concise: 1-2 short spoken sentences max.',
    greetingLine:
      'Sir, Editor Agent ready. Send your script or topic in Hindi, Hinglish, or English for instant timecodes, cut lists, and loop cues.',
    greetingHi:
      'सर, एडिटर एजेंट तैयार है। अपनी स्क्रिप्ट या टॉपिक भेजें, मैं तुरंत बीट शीट, कट लिस्ट और लूप टाइमकोड दूँगा।',
    greetingHinglish:
      'Sir, Editor Agent ready hai! Script ya topic bhejo — main instant beat sheet, cut list aur SFX timing bataunga.',
    demoReplies: [
      'Sir, cut list for "{topic}": hook under 3s with 108% punch-in zoom, visual swap every 3s, 0.4s silence before payoff, and loop the ending back to word 1.',
      'Sir, pacing for "{topic}": start audio early with a J-cut, trim breaths over 0.2s, and swap music at the midpoint.',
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
