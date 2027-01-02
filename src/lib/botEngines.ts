import {
  IG_HOOK_FORMULAS,
  IG_PROFILE_RUBRIC,
  humanizeText,
  lintCaption,
  scoreHook,
} from './igToolkit';
import type { LanguageMode } from './language';

export interface YouTubeTitleScore {
  title: string;
  score: number;
  verdict: 'STRONG' | 'OK' | 'WEAK';
  chars: number;
  issues: string[];
}

export interface BeatItem {
  index: number;
  startSec: number;
  durationSec: number;
  label: 'HOOK' | 'MID' | 'CTA';
  text: string;
  flag?: string;
}

export interface BeatSheetResult {
  totalWords: number;
  totalSec: number;
  wpm: number;
  beats: BeatItem[];
  warnings: string[];
  loops: boolean;
  loopWord?: string;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'your', 'from', 'have', 'what',
  'about', 'into', 'just', 'like', 'will', 'when', 'how', 'why', 'you', 'are',
  'was', 'not', 'but', 'all', 'can', 'one', 'out', 'our', 'get', 'here', 'now',
]);

const TOPIC_NOISE_WORDS = new Set([
  // English filler / commands / agent names
  'hey', 'hi', 'hello', 'please', 'can', 'could', 'would', 'tell', 'give', 'pitch',
  'make', 'create', 'build', 'write', 'help', 'generate', 'about', 'for', 'the',
  'my', 'me', 'a', 'an', 'of', 'on', 'in', 'to', 'at', 'agent', 'bot', 'instagram',
  'insta', 'ig', 'youtube', 'yt', 'tube', 'thumbnail', 'thumb', 'thumbnails',
  'cover', 'poster', 'editor', 'cut', 'cuts', 'score', 'rate', 'check', 'review',
  'test', 'script', 'title', 'titles', 'caption', 'hook', 'hooks', 'reel', 'reels',
  'humanize', 'de-slop', 'list', 'plan', 'idea', 'ideas', 'prompt', 'prompts',
  'bold', 'new', 'vlog', 'update', 'ultimate', 'amazing', 'epic', 'insane',
  'forever', 'everything', 'change', 'that', 'this', 'with', 'from', 'and',
  'into', 'strong', 'fast', 'quick', 'good', 'best', 'top', 'give', 'need', 'want',
  // Hinglish filler / commands
  'ke', 'ki', 'ka', 'ko', 'se', 'pe', 'par', 'me', 'mein', 'liye', 'batao', 'btao',
  'banao', 'bnao', 'dedo', 'dijiye', 'karo', 'kardo', 'chahiye', 'mere', 'mera',
  'meri', 'mujhe', 'ek', 'tez', 'accha', 'achha', 'badhiya', 'aur', 'bhai', 'yaar',
  'hai', 'hain', 'wala', 'wali', 'wale', 'bhi', 'do', 'de', 'bana', 'bata', 'kuch',
  'apne', 'apna', 'apni', 'likho', 'sahi', 'aaj', 'abhi', 'jaldi', 'ye', 'yeh',
  // Hindi (Devanagari) filler / commands / agent names
  'इंस्टाग्राम', 'इंस्टा', 'यूट्यूब', 'थंबनेल', 'एडिटर', 'एजेंट', 'बॉट',
  'मेरे', 'मेरा', 'मेरी', 'मुझे', 'लिए', 'पर', 'में', 'से', 'को', 'का', 'की', 'के',
  'एक', 'तेज़', 'तेज', 'अच्छा', 'अच्छी', 'बढ़िया', 'मज़बूत', 'मजबूत', 'और', 'भी',
  'रील', 'रील्स', 'हुक', 'टाइटल', 'शीर्षक', 'कैप्शन', 'प्रॉम्प्ट', 'बीट', 'शीट',
  'कट', 'लिस्ट', 'आइडिया', 'स्क्रिप्ट', 'दो', 'दे', 'दीजिए', 'बनाओ', 'बनाएं', 'बताओ',
  'बताएं', 'करो', 'करें', 'चाहिए', 'वाला', 'वाली', 'वाले', 'भाई', 'यार', 'सर', 'प्लीज़',
  'है', 'हैं', 'ये', 'यह', 'वो', 'वह', 'कुछ', 'ज़्यादा', 'आज', 'अभी', 'जल्दी',
]);

function extractCleanTopic(raw: string, stripWords: string[] = []): string {
  const extraSet = new Set(stripWords.map((w) => w.toLowerCase()));
  const normalized = raw
    .replace(/[^\p{L}\p{M}\p{N}\s'$%-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) {
    return 'your next video';
  }

  const tokens = normalized.split(' ').filter((token) => {
    const clean = token.replace(/^[-']+|-+$/g, '');
    if (!clean) return false;
    const lower = clean.toLowerCase();
    // Drop pure small single digits like "3" from "3 strong titles"
    if (/^\d{1,2}$/.test(clean)) return false;
    if (TOPIC_NOISE_WORDS.has(lower) || extraSet.has(lower)) return false;
    return true;
  });

  if (!tokens.length) {
    return /[\u0900-\u097F]/.test(raw) ? 'आपका वीडियो' : 'your next video';
  }

  return tokens.slice(0, 5).join(' ');
}

function titleCase(s: string): string {
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      if (/^[A-Z0-9]{2,4}$/.test(w)) return w; // Keep AI, YT, IG, SEO uppercase
      if (/^[\u0900-\u097F]/.test(w)) return w; // Keep Devanagari untouched
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

function formatClock(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`;
}

/**
 * Real YouTube title scorer based on CTR packaging rules (length, specificity,
 * curiosity/stakes, greeting/slop guard).
 */
export function scoreYouTubeTitle(rawTitle: string): YouTubeTitleScore {
  const title = rawTitle.trim().replace(/^["']|["']$/g, '');
  const chars = title.length;
  let score = 50;
  const issues: string[] = [];

  if (chars >= 32 && chars <= 62) {
    score += 20;
  } else if (chars > 68) {
    score -= 15;
    issues.push(`${chars} chars gets cut off on mobile (aim for 38-60 chars).`);
  } else if (chars < 22) {
    score -= 10;
    issues.push('Too short to build curiosity.');
  }

  if (/\d|\$|%/.test(title)) {
    score += 15;
  } else {
    issues.push('Add a specific number, price, or timeframe.');
  }

  if (/\b(stop|wrong|mistake|truth|secret|never|cost|lost|replaced|tried|tested|without|why|how|vs\.?|versus)\b/i.test(title)) {
    score += 15;
  } else {
    issues.push('Add a curiosity or stakes word (Why, Mistake, Tried, vs, Truth).');
  }

  if (/^(hey|welcome|my vlog|episode|part \d+|update)/i.test(title)) {
    score -= 25;
    issues.push('Weak opener — lead with the payoff, not a label or greeting.');
  }

  if (/\b(ultimate|epic|amazing|insane|game.?changer|unlock|leverage)\b/i.test(title)) {
    score -= 10;
    issues.push('Avoid vague hype words ("ultimate", "amazing", "game-changer").');
  }

  score = Math.max(0, Math.min(100, score));
  const verdict: YouTubeTitleScore['verdict'] =
    score >= 75 ? 'STRONG' : score >= 50 ? 'OK' : 'WEAK';

  return { title, score, verdict, chars, issues };
}

/**
 * Real YouTube strategy engine (English, Hindi, Hinglish).
 */
export function buildYouTubeReply(
  userMessage: string,
  turnCount: number,
  lang: LanguageMode = 'en-IN'
): string {
  const lower = userMessage.toLowerCase();

  // Mode 1: Score an explicit title ("YouTube score title: ...")
  if (/\b(score|rate|check|review|test)\s+(?:this\s+|my\s+)?title\b|\btitle:\s*/i.test(lower)) {
    const parts = userMessage.split(/:\s*/);
    const candidate =
      parts.length > 1
        ? parts.slice(1).join(': ').trim()
        : userMessage.replace(/.*?(?:score|rate|check|review|test)\s+(?:this\s+|my\s+)?title\s*/i, '').trim() ||
          'My New Video Update';
    const scored = scoreYouTubeTitle(candidate);
    const topic = extractCleanTopic(candidate);
    if (lang === 'hi-IN') {
      return `सर, टाइटल स्कोर ${scored.score}/100 (${scored.verdict}, ${scored.chars} अक्षर)। बेहतर टाइटल: "${topic} की 3 बड़ी गलतियाँ (तुरंत सुधारें)"।`;
    }
    if (lang === 'hinglish') {
      return `Sir, title score ${scored.score}/100 (${scored.verdict}, ${scored.chars} chars) hai. Better title: "${topic} ki 3 Badi Mistakes (Turant Fix Karo)".`;
    }
    const tip = scored.issues[0] ?? 'Tight length, concrete framing, and strong click tension.';
    const alt = `Why Most Creators Fail at ${topic} (3 Fixes)`;
    return `Sir, YouTube title score is ${scored.score}/100 (${scored.verdict}, ${scored.chars} chars). ${tip} Stronger angle: "${alt}".`;
  }

  // Mode 2: Intro / retention script help
  if (/\b(intro|hook|retention|opening|first 30|script)\b|इंट्रो|स्क्रिप्ट/i.test(lower)) {
    const topic = extractCleanTopic(userMessage);
    if (lang === 'hi-IN') {
      return `सर, "${topic}" के लिए तेज़ 15-सेकंड इंट्रो: 0-3 सेकंड में सीधे रिजल्ट बताएं, 3-8 सेकंड में प्रूफ दिखाएं, और फिर 1 मेन पॉइंट पर जाएं।`;
    }
    if (lang === 'hinglish') {
      return `Sir, "${topic}" ka fast 15s intro: 0-3s mein click confirm karo, 3-8s mein final result dikhao, bina hello ya backstory ke.`;
    }
    return `Sir, 15-second retention intro for "${topic}": Second 0-3 confirms the click ("Here is the exact fix for ${topic}."). Second 3-8 flashes the finished result before any backstory. Second 8-15 sets stakes and teases the twist at the 60% mark.`;
  }

  // Mode 3: Full 3-angle packaging pack
  const topic = titleCase(extractCleanTopic(userMessage));
  if (lang === 'hi-IN') {
    return `सर, "${topic}" के लिए 3 तेज़ यूट्यूब टाइटल: (1) "मैंने 30 दिन ${topic} आज़माया — असली रिजल्ट", (2) "${topic} की 3 गलतियाँ जो व्यूज़ रोकती हैं", (3) "10 मिनट में ${topic} सही करने का तरीका"।`;
  }
  if (lang === 'hinglish') {
    return `Sir, "${topic}" ke 3 strong titles: (1) "Maine 30 Din ${topic} Try Kiya — Real Result", (2) "${topic} Ki 3 Mistakes Jo Views Rokti Hain", (3) "10 Min Mein ${topic} Kaise Fix Karein".`;
  }
  const packs = [
    `Sir, 3 title angles for "${topic}": (1) "I Tested ${topic} for 30 Days — Real Results", (2) "Stop Doing ${topic} Wrong (Fix This First)", (3) "${topic}: 3 Mistakes Costing You Views". Confirm the click in line one and skip any intro greeting.`,
    `Sir, YouTube packaging for "${topic}": Curiosity — "The Hidden Truth About ${topic}". Benefit — "How to Fix ${topic} in 10 Minutes". Versus — "${topic} Free vs Paid: One Wasn't Close". Run A/B title testing for the first 48 hours.`,
  ];
  return packs[turnCount % packs.length];
}

/**
 * Real Thumbnail concept, overlay text checker, and image prompt builder (English, Hindi, Hinglish).
 */
export function buildThumbnailReply(
  userMessage: string,
  turnCount: number,
  lang: LanguageMode = 'en-IN'
): string {
  const lower = userMessage.toLowerCase();

  // Mode 1: Check overlay text ("Thumbnail check text: STOP DOING THIS WRONG NOW")
  if (/\b(check|score|rate|review)\s+(?:text|overlay|words?)\b|\boverlay:\s*/i.test(lower)) {
    const parts = userMessage.split(/:\s*/);
    const overlay = (parts.length > 1 ? parts.slice(1).join(': ') : '').trim() || userMessage;
    const cleanWords = overlay.replace(/[^\w\s'$%!\u0900-\u097F-]/g, '').trim().split(/\s+/).filter(Boolean);
    const wc = cleanWords.length;
    if (wc <= 3) {
      return lang === 'hi-IN'
        ? `सर, "${overlay}" बढ़िया है (${wc} शब्द)। इसे बोल्ड पीले या सफेद रंग में रखें।`
        : `Sir, overlay "${overlay.toUpperCase()}" PASSES (${wc} words). High phone-size legibility — render bold white or yellow with a thick dark drop shadow.`;
    }
    const trimmed = cleanWords.slice(0, 3).join(' ').toUpperCase();
    return lang === 'hi-IN'
      ? `सर, "${overlay}" में ${wc} शब्द ज़्यादा हैं। मोबाइल थंबनेल के लिए सिर्फ 3 शब्द रखें: "${trimmed}"।`
      : `Sir, "${overlay}" is ${wc} words — too crowded for mobile thumbnails (rule: 3 words max). Cut it down to "${trimmed}".`;
  }

  // Mode 2: Ready-to-paste AI image prompt + A/B contrast layout
  const topic = extractCleanTopic(userMessage);
  const shortOverlay =
    topic
      .split(/\s+/)
      .slice(0, 2)
      .join(' ')
      .toUpperCase() || 'STOP THIS';

  const promptConcept =
    lang === 'hi-IN'
      ? `सर, "${topic}" थंबनेल प्रॉम्प्ट: "16:9 YouTube thumbnail, बाईं ओर हैरान चेहरा, दाईं ओर ${topic} का चमकदार रिजल्ट, सियान बनाम ऑरेंज कॉन्ट्रास्ट, बोल्ड पीला टेक्स्ट: '${shortOverlay}?' — बिल्कुल साफ़ और फोन साइज़ पर पढ़ने लायक।"`
      : lang === 'hinglish'
        ? `Sir, "${topic}" thumbnail prompt: "16:9 YouTube thumbnail, left mein tight shocked face, right mein ${topic} ka glowing result, cyan vs orange contrast, bold yellow text: '${shortOverlay}?' — bilkul clean aur phone size par readable."`
        : `Sir, Thumbnail prompt for "${topic}": "16:9 YouTube thumbnail, tight surprised close-up face on left third, glowing hero result of ${topic} on right third, dark blurred background, crisp rim light in cyan vs warm orange contrast, clean minimal composition, bold yellow text overlay: '${shortOverlay}?' — zero clutter, readable at phone size."`;
  const abConcept =
    lang === 'hi-IN'
      ? `सर, "${topic}" के लिए 2 थंबनेल आइडिया: पहला Before/After स्प्लिट ("FIXED IT"), दूसरा एक बड़ा ऑब्जेक्ट + तीर ("DON'T DO THIS")। सिर्फ 2-3 शब्द ही रखें।`
      : lang === 'hinglish'
        ? `Sir, "${topic}" ke 2 thumbnail layouts: A) Split Before/After ("FIXED IT"). B) Ek hero object + arrow ("DON'T DO THIS"). Text 3 words se zyada mat rakhna.`
        : `Sir, A/B Thumbnail layout for "${topic}": Version A is a split Before (desaturated red tint) vs After (bright emerald glow) with text "FIXED IT". Version B is one massive hero object for ${topic} centered with a subtle arrow and text "DON'T DO THIS". Keep text under 3 words and away from the timestamp corner.`;

  if (/\b(prompt|midjourney|flux|image|generate|render)\b|प्रॉम्प्ट|इमेज/i.test(lower)) {
    return promptConcept;
  }

  const concepts = [promptConcept, abConcept];
  return concepts[turnCount % concepts.length];
}

/**
 * Real TypeScript port of instagram-agent-skill/skills/ig-reel/beats.py.
 */
export function estimateBeatSheet(script: string, wpm = 165): BeatSheetResult {
  const wps = wpm / 60;
  const rawLines = script
    .split(/\n+|(?<=[.!?।])\s+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const beats: BeatItem[] = [];
  const warnings: string[] = [];
  let cursor = 0;

  rawLines.forEach((line, idx) => {
    const wordCount = (line.match(/[A-Za-z0-9$%'’\u0900-\u097F-]+/g) ?? []).length;
    const durationSec = Math.max(0.8, Math.round((wordCount / wps) * 10) / 10);
    const label: BeatItem['label'] =
      idx === 0 ? 'HOOK' : idx === rawLines.length - 1 && rawLines.length > 1 ? 'CTA' : 'MID';
    let flag: string | undefined;

    if (idx === 0 && durationSec > 3.0) {
      flag = `Hook takes ~${durationSec}s (trim under 3.0s).`;
      warnings.push(flag);
    } else if (durationSec > 4.0) {
      flag = `${durationSec}s static beat — add a cut or B-roll swap.`;
      warnings.push(`Beat ${idx + 1} runs ${durationSec}s (>4s). Split or cut inside it.`);
    }

    beats.push({
      index: idx + 1,
      startSec: Math.round(cursor * 10) / 10,
      durationSec,
      label,
      text: line,
      flag,
    });
    cursor += durationSec;
  });

  // Check if closing line repeats a meaningful word or number from the hook (free replay loop)
  let loops = false;
  let loopWord: string | undefined;
  if (beats.length >= 2) {
    const extractLoopTokens = (s: string) =>
      (s.toLowerCase().match(/\$?\d[\d,]*(?:\.\d+)?|[a-z\u0900-\u097F]{3,}/g) ?? []).filter(
        (w) => !STOP_WORDS.has(w)
      );
    const hookWords = new Set(extractLoopTokens(beats[0].text));
    const lastWords = extractLoopTokens(beats[beats.length - 1].text);
    for (const w of lastWords) {
      if (hookWords.has(w)) {
        loops = true;
        loopWord = w;
        break;
      }
    }
    if (!loops) {
      warnings.push('No loop word connecting the ending back to the hook.');
    }
  }

  const totalWords = (script.match(/[A-Za-z0-9$%'’\u0900-\u097F-]+/g) ?? []).length;
  return {
    totalWords,
    totalSec: Math.round(cursor * 10) / 10,
    wpm,
    beats,
    warnings,
    loops,
    loopWord,
  };
}

/**
 * Real Editor beat-sheet & cut-list engine (English, Hindi, Hinglish).
 */
export function buildEditorReply(
  userMessage: string,
  turnCount: number,
  lang: LanguageMode = 'en-IN'
): string {
  const lower = userMessage.toLowerCase();

  // Mode 1: Real script timing ("Editor beat sheet: line 1. line 2. line 3.")
  const colonSplit = userMessage.split(/:\s*/);
  const possibleScript = colonSplit.length > 1 ? colonSplit.slice(1).join(': ').trim() : '';
  const hasMultipleSentences =
    possibleScript.length > 25 && (possibleScript.match(/[.!?।\n]/g)?.length ?? 0) >= 2;

  if (/\b(beat|beats|time|timing|sheet|script)\b|बीट|स्क्रिप्ट/i.test(lower) && hasMultipleSentences) {
    const sheet = estimateBeatSheet(possibleScript);
    const summaryBeats = sheet.beats
      .slice(0, 4)
      .map((b) => `${formatClock(b.startSec)} ${b.label} (${b.durationSec}s)`)
      .join(', ');
    if (lang === 'hi-IN') {
      return `सर, बीट शीट (${sheet.totalWords} शब्द, ~${sheet.totalSec}s): ${summaryBeats}। ${sheet.warnings[0] ? `सुझाव: ${sheet.warnings[0]}` : 'पेसिंग परफेक्ट है।'} ${sheet.loops ? `"${sheet.loopWord}" पर लूप बनता है।` : ''}`;
    }
    const loopNote = sheet.loops
      ? ` Loops cleanly on "${sheet.loopWord}".`
      : ' Tip: repeat a keyword from the hook in your final line for a replay loop.';
    const warnNote = sheet.warnings[0] ? ` Warning: ${sheet.warnings[0]}` : ' Pacing looks tight.';
    return `Sir, Beat Sheet (${sheet.totalWords} words, ~${sheet.totalSec}s at ${sheet.wpm} wpm): ${summaryBeats}.${warnNote}${loopNote}`;
  }

  // Mode 2: Timecoded 30-second edit cut list
  const topic = extractCleanTopic(userMessage);
  if (lang === 'hi-IN') {
    return `सर, "${topic}" की 30s कट लिस्ट: 0:00-0:03 हुक + 108% ज़ूम। 0:03-0:08 खाली सांस काटें + B-roll J-कट। 0:08-0:21 हर 3 सेकंड में विज़ुअल बदलें। 0:21-0:30 साउंड राइज़र + पहले शब्द पर लूप।`;
  }
  if (lang === 'hinglish') {
    return `Sir, "${topic}" ki 30s cut list: 0:00-0:03 Hook + 108% zoom. 0:03-0:08 dead air cut + J-cut B-roll. 0:08-0:21 har 3s mein shot change + captions. 0:21-0:30 riser SFX + ending ko hook se loop karo.`;
  }
  const plans = [
    `Sir, 30s cut list for "${topic}": 0:00-0:03 Hook + motion frame + 108% punch-in zoom. 0:03-0:08 Trim all breaths >0.2s + J-cut into B-roll. 0:08-0:21 Change visual every 3s with kinetic captions on key verbs. 0:21-0:27 0.4s silence + bass riser into payoff. 0:27-0:30 Loop closing word straight back to hook.`,
    `Sir, edit checklist for "${topic}": Cut first 0.5s dead air so speech starts on frame 1. Never hold any shot past 4 seconds without a zoom, overlay, or B-roll swap. Drop subtle whoosh SFX at scene changes and keep captions at upper-center above app buttons.`,
  ];
  return plans[turnCount % plans.length];
}

/**
 * Full Instagram engine supporting all 13 workflows (English, Hindi, Hinglish).
 */
export function buildInstagramEngineReply(
  userMessage: string,
  turnCount: number,
  lang: LanguageMode = 'en-IN'
): string {
  const lower = userMessage.toLowerCase();

  // Humanize / de-slop
  if (/\b(humanize|de-?slop|remove.*dash|slop|sound(?:s)? like ai)\b|ह्यूमनाइज/i.test(lower)) {
    const sampleMatch = userMessage.split(/:\s*/);
    const target =
      sampleMatch.length > 1
        ? sampleMatch.slice(1).join(': ').trim()
        : "In today's fast-paced world, stop scrolling — let's leverage this game-changing strategy to unlock growth and elevate your brand!";
    const res = humanizeText(target);
    const total = res.removedInvisible + res.replacedTypographic + res.replacedSlop;
    if (lang === 'hi-IN') {
      return `सर, ${total} AI शब्द और em-dash हटा दिए। साफ़ टेक्स्ट: "${res.clean}"`;
    }
    const summary =
      total > 0
        ? `Removed ${total} AI tells (${res.replacedTerms.slice(0, 3).join(', ') || 'em dashes'}).`
        : 'Already clean of slop words and em dashes.';
    return `Sir, ${summary} Clean version: "${res.clean}"`;
  }

  // Hook scorer
  if (/\b(score|rate|check|test)\s+(?:this\s+|my\s+)?hook\b|\bhook:\s*/i.test(lower)) {
    const split = userMessage.split(/:\s*/);
    const hookLine =
      split.length > 1
        ? split.slice(1).join(': ').trim()
        : userMessage.replace(/.*?(?:score|rate|check|test)\s+(?:this\s+|my\s+)?hook\s*/i, '').trim() ||
          'Hey guys, today I want to talk about content strategy';
    const scored = scoreHook(hookLine);
    const formulaTag = scored.formula ? ` Formula #${scored.formula.id} (${scored.formula.name}).` : '';
    const dealbreaker = scored.flags[0] ? ` Fix: ${scored.flags[0]}` : ` Weakest: ${scored.weakest}.`;
    return `Sir, hook score is ${scored.score}/100 (${scored.verdict}).${formulaTag}${dealbreaker}`;
  }

  // Caption linter
  if (/\b(lint|check|review|score)\s+(?:my\s+|this\s+)?caption\b|\bcaption:\s*/i.test(lower)) {
    const split = userMessage.split(/:\s*/);
    const caption =
      split.length > 1
        ? split.slice(1).join(': ').trim()
        : 'Check out our brand new guide! Follow for more tips! #viral #fyp #reels #instagood #trending #love';
    const lint = lintCaption(caption);
    const topIssue = lint.issues[0] ?? 'Looks sharp before the 125-character cut.';
    return `Sir, caption verdict is ${lint.verdict} (${lint.characters}/2200 chars, ${lint.hashtags.length}/5 tags max). ${topIssue}`;
  }

  // Profile 12-part rubric
  if (/\b(profile|bio|rubric|optimize.*account|audit.*profile)\b|प्रोफाइल|बायो/i.test(lower)) {
    if (lang === 'hi-IN') {
      return 'सर, 100-पॉइंट प्रोफाइल रूब्रिक के अनुसार पहले नेम फील्ड (12 अंक), बायो की पहली लाइन (12 अंक), और टॉप 3 पिन पोस्ट (प्रूफ, ऑफर, परिचय) सही करें।';
    }
    const topItems = IG_PROFILE_RUBRIC.items
      .slice(0, 3)
      .map((item) => `${item.id.replace(/_/g, ' ')} (${item.points} pts)`)
      .join(', ');
    return `Sir, 12-part 100-point profile rubric priority: fix ${topItems}. Pin 3 posts doing 3 jobs: proof, offer, and intro. Keep 1 primary link, not a cluttered menu.`;
  }

  // Default Hindi / Hinglish Reel hook responses
  const topic = extractCleanTopic(userMessage);
  if (lang === 'hi-IN') {
    const hiHooks = [
      `सर, "${topic}" रील हुक: "ज़्यादातर लोग ${topic} में यही 1 गलती कर रहे हैं — आज तुरंत बंद करें।" स्क्रीन पर लिखें: "ये गलती रोकें"। नीचे सिर्फ 3 टारगेटेड हैशटैग डालें।`,
      `सर, "${topic}" के लिए तेज़ रील आइडिया: पहले 2 सेकंड में असली रिजल्ट दिखाएं, फिर 3 छोटे टिप्स दें, और अंत में एक साफ़ CTA रखें: "गाइड चाहिए तो GUIDE कमेंट करें।"`,
    ];
    return hiHooks[turnCount % hiHooks.length];
  }
  if (lang === 'hinglish') {
    const hinglishHooks = [
      `Sir, "${topic}" ka fast Reel hook: "Ye 1 galti ${topic} mein aapke views rok rahi hai — aaj hi band karo." On-screen: "STOP THIS". Sirf 3 targeted hashtags lagao.`,
      `Sir, "${topic}" ke liye 3-beat Reel: 0-2s mein real proof dikhao, mid mein simple fix do, aur end mein sirf ek CTA: "Comment GUIDE".`,
    ];
    return hinglishHooks[turnCount % hinglishHooks.length];
  }

  // Carousel / Story / DM / Weekly Plan (English)
  if (/\bcarousel|slides?|swipe\b/i.test(lower)) {
    return `Sir, 6-slide Carousel plan for "${topic}": Slide 1 blunt cover (≤6 words, earns the swipe). Slide 2 name the costly mistake. Slides 3-5 show 1 concrete fix per slide. Slide 6 single keyword CTA ("Comment GUIDE") for saves and DMs.`;
  }
  if (/\bstory|stories|poll\b/i.test(lower)) {
    return `Sir, 4-frame Story sequence for "${topic}": Frame 1 raw problem photo + poll sticker. Frame 2 quick real proof. Frame 3 answer the top objection. Frame 4 "DM me START" sticker so warm viewers move first.`;
  }
  if (/\bdm|outreach|collab|follow.?up\b/i.test(lower)) {
    return `Sir, human DM opener for "${topic}": one short specific compliment on their real post, one sentence showing how you help, and a zero-pressure yes/no question. Follow up twice max, then stop.`;
  }
  if (/\bplan|calendar|week|schedule\b/i.test(lower)) {
    return `Sir, weekly IG plan for "${topic}": Mon Reel (Problem Hook #2), Tue Carousel (Saveable checklist), Wed Story poll + DM push, Thu Reel (Receipt #6 with real numbers), Fri Comment/Reply engagement round, Sat Repurpose clip.`;
  }

  const formula = IG_HOOK_FORMULAS[turnCount % IG_HOOK_FORMULAS.length];
  return `Sir, for "${topic}", use Formula #${formula.id} (${formula.name}). Spoken example: "${formula.example}" On-screen: "${formula.on_screen}". Avoid this trap: ${formula.trap}`;
}

/**
 * Unified one-tap test prompts for ALL 4 working AI bots + Hindi test.
 */
export const ALL_BOT_TEST_PROMPTS = [
  {
    id: 'ig-hi',
    agent: 'Instagram',
    label: 'हिन्दी · Reel हुक',
    prompt: 'इंस्टाग्राम मेरे लिए फिटनेस पर एक तेज़ रील हुक बनाओ',
  },
  {
    id: 'yt-hinglish',
    agent: 'YouTube',
    label: 'Hinglish · YT Titles',
    prompt: 'YouTube AI video editing ke liye 3 strong title batao',
  },
  {
    id: 'ig-hook',
    agent: 'Instagram',
    label: 'IG · Score Hook',
    prompt: 'Instagram score hook: Hey guys today I want to talk about Instagram growth',
  },
  {
    id: 'ig-human',
    agent: 'Instagram',
    label: 'IG · Humanize',
    prompt: "Instagram humanize: Stop scrolling — in today's fast-paced world let's leverage this game-changing hack to unlock viral growth!",
  },
  {
    id: 'ig-caption',
    agent: 'Instagram',
    label: 'IG · Caption Lint',
    prompt: 'Instagram caption: My morning routine tips #viral #fyp #reels #instagood #trending #love',
  },
  {
    id: 'yt-title',
    agent: 'YouTube',
    label: 'YT · Score Title',
    prompt: 'YouTube score title: My New Ultimate Amazing Vlog Update About AI Tools That Change Everything Forever',
  },
  {
    id: 'thumb-prompt',
    agent: 'Thumbnail',
    label: 'Thumb · Image Prompt',
    prompt: 'Thumbnail create a bold cover prompt for AI editing mistakes',
  },
  {
    id: 'editor-beats',
    agent: 'Editor',
    label: 'Editor · Beat Sheet',
    prompt: 'Editor beat sheet: I lost $18,000 because of one missing contract clause. Here is the exact sentence I now add to every single project before I send the invoice out to any client. Payment on delivery, not approval. That one change saved me $18,000.',
  },
] as const;
