import hooksData from '../config/ig/hooks.json';
import slopData from '../config/ig/slop.json';
import rubricData from '../config/ig/rubric.json';

export interface HookFormula {
  id: number;
  name: string;
  template: string;
  example: string;
  on_screen: string;
  best_for: string;
  trap: string;
  match: string;
}

export interface HookScoreCheck {
  name: 'LENGTH' | 'SPECIFICITY' | 'STAKES' | 'FRONTLOAD' | 'ADDRESS';
  score: number;
  detail: string;
}

export interface HookScoreResult {
  hook: string;
  score: number;
  verdict: 'STRONG' | 'OK' | 'WEAK';
  weakest: HookScoreCheck['name'];
  checks: HookScoreCheck[];
  flags: string[];
  formula: HookFormula | null;
}

export interface HumanizeReport {
  clean: string;
  removedInvisible: number;
  replacedTypographic: number;
  replacedSlop: number;
  replacedTerms: string[];
  flaggedStructures: string[];
}

export interface CaptionLintResult {
  characters: number;
  limit: number;
  visible: string;
  truncated: boolean;
  hashtags: string[];
  fillerTags: string[];
  asks: string[];
  hasLinks: boolean;
  verdict: 'READY' | 'REVIEW' | 'FIX';
  issues: string[];
}

export const IG_HOOK_FORMULAS: HookFormula[] = hooksData.hooks as HookFormula[];
export const IG_HOOK_RULES: string[] = hooksData.rules as string[];
export const IG_CLASSIFY_ORDER: number[] = hooksData.classify_order as number[];
export const IG_PROFILE_RUBRIC = rubricData;
export const IG_SLOP_COUNT = slopData.words.length + slopData.phrases.length;

const WORD_RE = /[A-Za-z0-9$%'’-]+/g;
const NUMBER_RE = /\$\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:%|k\b|x\b|hrs?\b|hours?\b|mins?\b|minutes?\b|days?\b|weeks?\b|months?\b|years?\b)?/gi;
const PROPER_RE = /(?<!^)\b[A-Z][a-z]{2,}\b/g;
const HASHTAG_RE = /(?:^|\s)(#[A-Za-z0-9_]+)/g;
const LINK_RE = /https?:\/\/\S+|\bwww\.\S+|\b[a-z0-9-]+\.(?:com|co|io|net|org|ai|app)\/\S*/gi;
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu;

const SPOKEN_NUMBERS = new Set([
  'zero', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'fifteen', 'twenty', 'thirty', 'forty', 'fifty',
  'sixty', 'seventy', 'eighty', 'ninety', 'hundred', 'thousand', 'million',
  'billion', 'dozen', 'half', 'twice', 'triple',
]);

const MONEY_WORDS = new Set([
  'dollars', 'dollar', 'bucks', 'grand', 'percent', 'cents',
  'millionaire', 'billionaire', 'revenue', 'profit', 'salary', 'rent',
]);

const STAKES_WORDS = new Set([
  'stop', 'never', 'wrong', 'mistake', 'mistakes', 'lost', 'lose', 'losing',
  'cost', 'costs', 'broke', 'broken', 'failed', 'failure', 'fail', 'nobody',
  'no', 'not', "don't", 'dont', "doesn't", "didn't", "can't", "won't",
  'quit', 'quitting', 'fired', 'deleted', 'delete', 'killed', 'kills', 'kill',
  'replaced', 'replaces', 'cut', 'beat', 'free', 'paid', 'charged', 'hired',
  'saved', 'first', 'banned', 'illegal', 'worst', 'hate', 'hated', 'wasted',
  'waste', 'scam', 'lie', 'lied', 'lying', 'truth', 'secret', 'hidden',
  'stole', 'stolen', 'before', 'until', 'instead', 'but', 'except', 'unless',
  'problem', 'risk', 'danger', 'warning', 'regret', 'wish', 'should',
  "shouldn't", 'still', 'already', 'only', 'without', 'versus', 'vs', 'actually',
]);

const WEAK_OPENERS = [
  'so', 'ok', 'okay', 'hey', 'hi', 'hello', 'guys', 'yo', 'alright',
  'welcome', 'today', 'basically', 'honestly', 'look', 'listen', 'um',
  'just', 'let', 'lets', "let's", 'i wanted', 'i want', 'one of',
  'have you', 'did you', 'do you', 'are you', 'in this', 'in today',
  'the thing', 'a lot', 'there is', 'there are', 'this is', 'it is',
  'as a', 'when it', "if you've", 'you know',
];

const IMPERATIVES = new Set([
  'stop', 'steal', 'copy', 'delete', 'try', 'watch', 'read', 'save',
  'use', 'build', 'make', 'write', 'send', 'take', 'start', 'quit',
  'never', 'always', "don't", 'dont', 'do', 'put', 'run', 'check',
]);

const FILLER_TAGS = new Set([
  '#viral', '#fyp', '#explore', '#explorepage', '#foryou', '#foryoupage',
  '#trending', '#instagood', '#love', '#follow', '#like4like', '#reels',
  '#reelsinstagram', '#viralreels', '#instadaily',
]);

const CAPTION_ASKS: Array<[RegExp, string]> = [
  [/\bcomment (?:the word |")?[A-Z0-9]{2,}\b/i, 'comment a keyword'],
  [/\b(?:dm|message) me\b/i, 'DM me'],
  [/\bsave (?:this|it)\b/i, 'save this'],
  [/\bshare (?:this|it)\b/i, 'share this'],
  [/\bfollow (?:me|for)\b/i, 'follow'],
  [/\blink in (?:my )?bio\b/i, 'link in bio'],
  [/\b(?:swipe|tap) (?:through|left|right|for|to)\b/i, 'swipe or tap'],
  [/\btell me\b|\bwhat would you\b|\bwhich one\b/i, 'answer a question'],
];

const DEALBREAKERS: Array<[RegExp, string]> = [
  [/^\s*(?:stop scrolling|don'?t scroll)/i, 'Opens with "stop scrolling".'],
  [/\b(?:in (?:this|today'?s) (?:video|reel)|i'?m going to show you|i'?ll show you how)\b/i, 'Uses a video preamble instead of opening on the payoff.'],
  [/^\s*(?:hey |hi |what'?s up |welcome )/i, 'Opens with a greeting.'],
  [/(?:^|\s)#\w+/, 'Contains a hashtag in the hook.'],
  [EMOJI_RE, 'Contains an emoji in the hook.'],
];

function clamp(n: number): number {
  return Math.max(0, Math.min(100, n));
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchCase(src: string, repl: string): string {
  if (!repl) return '';
  if (src === src.toUpperCase() && src.length > 1) return repl.toUpperCase();
  if (src[0] === src[0].toUpperCase()) return repl[0].toUpperCase() + repl.slice(1);
  return repl;
}

function tokenizeWords(text: string): string[] {
  const noCommaNumbers = text.replace(/(?<=\d),(?=\d)/g, '');
  return noCommaNumbers.match(WORD_RE) ?? [];
}

/**
 * Classifies a hook line against the 26 formulas in hooks.json (most specific first).
 */
export function classifyHookFormula(text: string): HookFormula | null {
  const byId = new Map<number, HookFormula>();
  for (const hook of IG_HOOK_FORMULAS) {
    byId.set(hook.id, hook);
  }
  for (const id of IG_CLASSIFY_ORDER) {
    const formula = byId.get(id);
    if (!formula) continue;
    try {
      if (new RegExp(formula.match, 'i').test(text)) {
        return formula;
      }
    } catch {
      // Skip invalid regex entries defensively
    }
  }
  return null;
}

/**
 * Port of instagram-agent-skill/skills/ig-reel/hookscore.py.
 */
export function scoreHook(raw: string): HookScoreResult {
  const text = raw.trim();
  const ws = tokenizeWords(text);
  const low = ws.map((w) => w.toLowerCase().replace(/^['’]+|['’]+$/g, ''));

  // LENGTH
  const wc = ws.length;
  const secs = wc / 2.75;
  let lengthScore = wc >= 5 && wc <= 12 ? 100 : wc < 5 ? clamp(100 - (5 - wc) * 20) : clamp(100 - (wc - 12) * 11);
  if (text.length > 60) lengthScore -= 12;
  lengthScore = clamp(lengthScore);

  // SPECIFICITY
  const nums = (text.match(NUMBER_RE) ?? []).map((n) => n.trim()).filter(Boolean);
  const propers = new Set(text.match(PROPER_RE) ?? []);
  const spoken = low.filter((w) => SPOKEN_NUMBERS.has(w) || MONEY_WORDS.has(w));
  const specHits = nums.length + propers.size + spoken.length;
  const specScore = specHits === 0 ? 15 : clamp(45 + specHits * 30);

  // STAKES
  const stakesSet = new Set(low.filter((w) => STAKES_WORDS.has(w)));
  if (/\$\s?\d/.test(text)) stakesSet.add('a price');
  const stakesCount = stakesSet.size;
  const stakesScore = stakesCount === 0 ? 20 : stakesCount === 1 ? 70 : 100;

  // FRONTLOAD
  const opener = low.slice(0, 2).join(' ');
  const hitWeak = WEAK_OPENERS.find((wk) => opener.startsWith(wk) || low[0] === wk);
  const penalty = hitWeak ? 30 : 0;
  let payloadIdx = -1;
  for (let i = 0; i < low.length; i += 1) {
    const token = low[i];
    if (
      STAKES_WORDS.has(token) ||
      SPOKEN_NUMBERS.has(token) ||
      MONEY_WORDS.has(token) ||
      /^\$?\d/.test(ws[i]) ||
      (i > 0 && /^[A-Z][a-z]{2,}$/.test(ws[i]))
    ) {
      payloadIdx = i;
      break;
    }
  }
  const frontBase = payloadIdx === -1 ? 30 : payloadIdx <= 3 ? 100 : payloadIdx <= 6 ? 70 : 40;
  const frontScore = clamp(frontBase - penalty);

  // ADDRESS
  let addrScore = 35;
  let addrDetail = 'third person';
  if (/\b(you|your|you're|youre|yourself)\b/i.test(text)) {
    addrScore = 100;
    addrDetail = 'speaks directly to viewer';
  } else if (low[0] && IMPERATIVES.has(low[0])) {
    addrScore = 90;
    addrDetail = `imperative opener ("${low[0]}")`;
  } else if (/\b(i|my|me|we|our)\b/i.test(text)) {
    addrScore = 70;
    addrDetail = 'first person';
  }

  const checks: HookScoreCheck[] = [
    { name: 'LENGTH', score: lengthScore, detail: `${wc} words (~${secs.toFixed(1)}s)` },
    { name: 'SPECIFICITY', score: specScore, detail: `${specHits} concrete marker(s)` },
    { name: 'STAKES', score: stakesScore, detail: `${stakesCount} tension marker(s)` },
    { name: 'FRONTLOAD', score: frontScore, detail: payloadIdx === -1 ? 'no payload word' : `payload at word ${payloadIdx + 1}` },
    { name: 'ADDRESS', score: addrScore, detail: addrDetail },
  ];

  const flags = DEALBREAKERS.filter(([re]) => re.test(text)).map(([, msg]) => msg);
  const scores = checks.map((c) => c.score);
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  const minScore = Math.min(...scores);
  const overall = clamp(mean * 0.6 + minScore * 0.4 - flags.length * 15);
  const verdict: HookScoreResult['verdict'] =
    overall >= 70 && minScore >= 55 && flags.length === 0
      ? 'STRONG'
      : overall >= 50
        ? 'OK'
        : 'WEAK';

  const weakest = checks.reduce((w, c) => (c.score < w.score ? c : w), checks[0]).name;

  return {
    hook: text,
    score: Math.round(overall * 10) / 10,
    verdict,
    weakest,
    checks,
    flags,
    formula: classifyHookFormula(text),
  };
}

/**
 * Port of instagram-agent-skill/skills/ig-human/humanize.py.
 * Strips invisible Unicode characters, normalizes typographic tells, and replaces
 * the 154-entry slop lexicon while leaving URLs untouched.
 */
export function humanizeText(raw: string): HumanizeReport {
  const urls: string[] = [];
  let text = raw.replace(/https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+/g, (m) => {
    const idx = urls.push(m) - 1;
    return `\x00URL${idx}\x00`;
  });

  // 1. Invisible characters
  let removedInvisible = 0;
  for (const entry of slopData.invisible) {
    let re: RegExp;
    if (entry.cp.includes('-')) {
      const [a, b] = entry.cp.split('-').map((x) => parseInt(x.slice(2), 16));
      re = new RegExp(`[${String.fromCodePoint(a)}-${String.fromCodePoint(b)}]`, 'gu');
    } else {
      const code = parseInt(entry.cp.slice(2), 16);
      re = new RegExp(escapeRegExp(String.fromCodePoint(code)), 'g');
    }
    const matches = text.match(re);
    if (matches?.length) {
      removedInvisible += matches.length;
      text = text.replace(re, entry.action === 'delete' ? '' : ' ');
    }
  }

  // 2. Typographic tells
  let replacedTypographic = 0;
  for (const entry of slopData.typographic) {
    const count = text.split(entry.from).length - 1;
    if (!count) continue;
    replacedTypographic += count;
    if (entry.from === '—') {
      text = text.replace(/\s*—\s*/g, ', ');
    } else if (entry.from === '–') {
      text = text.replace(/\s*–\s*(?=\d)/g, '-').replace(/\s+–\s+/g, ', ').replace(/–/g, '-');
    } else {
      text = text.split(entry.from).join(entry.to);
    }
  }
  text = text.replace(/,\s*([,.;:!?])/g, '$1');

  // 3. Lexical slop pass (longest phrases first)
  let replacedSlop = 0;
  const replacedTerms: string[] = [];
  const entries = [...slopData.phrases, ...slopData.words].sort(
    (a, b) => b.find.length - a.find.length
  );
  for (const entry of entries) {
    const pattern = new RegExp(
      `\\b${escapeRegExp(entry.find).replace(/\\ /g, '\\s+')}\\b`,
      'gi'
    );
    const matches = text.match(pattern);
    if (matches?.length) {
      replacedSlop += matches.length;
      replacedTerms.push(entry.find);
      text = text.replace(pattern, (m) => matchCase(m, entry.replace));
    }
  }

  // Clean orphaned punctuation after deletions
  text = text
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^[ \t]*(?:[,.;:]+[ \t]*)+/gm, '')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/,\s*([,.;:!?])/g, '$1')
    .replace(/\.{2,}/g, (m) => (m.length === 3 ? '...' : '.'))
    .replace(/([!?])\s*\./g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Restore sentence-leading capitals when deleting an opener leaves a lowercase start
  if (/^[A-Z]/.test(raw.trim())) {
    text = text.replace(/(?:^|[.!?]\s+|\n)([a-z])/g, (m) => m.toUpperCase());
  }

  // Restore URLs
  urls.forEach((url, idx) => {
    text = text.replace(`\x00URL${idx}\x00`, url);
  });

  // Structural tell scan (key patterns without Python-only (?i) inline syntax)
  const flaggedStructures: string[] = [];
  if (/\bit'?s not (?:just|only) [^.!?\n]{2,60}[,.] it'?s\b/i.test(text)) {
    flaggedStructures.push('"It\'s not just X, it\'s Y"');
  }
  if (/\b(?:in (?:this|today'?s) (?:video|reel|post)|today i'?m going to show you)\b/i.test(text)) {
    flaggedStructures.push('Video preamble opener');
  }
  if (/(?:^|\n)\s*(?:stop scrolling|don'?t scroll|wait[,.]? don'?t scroll)\b/i.test(text)) {
    flaggedStructures.push('"Stop scrolling" opener');
  }
  if (/(?:#\w+[ \t]*){6,}/.test(text)) {
    flaggedStructures.push('Hashtag wall (over 5-tag cap)');
  }
  if (/\b(?:follow for more|tag someone who|double tap if)\b/i.test(text)) {
    flaggedStructures.push('Generic follow/tag bait');
  }

  return {
    clean: text,
    removedInvisible,
    replacedTypographic,
    replacedSlop,
    replacedTerms,
    flaggedStructures,
  };
}

/**
 * Port of instagram-agent-skill/skills/ig-caption/caption.py.
 * Enforces the 125-char "... more" window and December 2025 5-hashtag cap.
 */
export function lintCaption(raw: string, cut = 125): CaptionLintResult {
  const text = raw.trim();
  const visible = text.length <= cut ? text : text.slice(0, cut);
  const hashtags = [...text.matchAll(HASHTAG_RE)].map((m) => m[1]);
  const fillerTags = hashtags.filter((t) => FILLER_TAGS.has(t.toLowerCase()));
  const hasLinks = LINK_RE.test(text);
  LINK_RE.lastIndex = 0;
  const asks = CAPTION_ASKS.filter(([re]) => re.test(text)).map(([, name]) => name);
  const issues: string[] = [];

  if (text.length > 2200) issues.push(`Over 2,200 char limit (${text.length}).`);
  const firstLine = (text.split('\n')[0] ?? '').trim();
  if (!firstLine) issues.push('Opens on a blank line.');
  else if (firstLine.startsWith('#') || firstLine.startsWith('@')) {
    issues.push('Opens on a hashtag or mention instead of a hook.');
  } else if (firstLine.length > cut) {
    issues.push(`First line is ${firstLine.length} chars (cut at ${cut} mid-thought).`);
  }
  if (!/\$\s?\d|\b\d[\d,.]*\b/.test(visible)) {
    issues.push('No number in the first 125-char feed window.');
  }
  if (hashtags.length > 5) {
    issues.push(`${hashtags.length} hashtags exceeds Instagram's 5-tag cap.`);
  }
  if (fillerTags.length > 0) {
    issues.push(`Generic filler tag(s): ${fillerTags.slice(0, 3).join(', ')}.`);
  }
  if (hasLinks) issues.push('Dead URL in caption — move it to bio or DM.');
  if (asks.length === 0) issues.push('Missing one clear call-to-action.');
  if (asks.length > 1) issues.push(`Multiple CTAs (${asks.join(', ')}) — stick to one.`);

  const hasFail =
    text.length > 2200 ||
    hashtags.length > 5 ||
    firstLine.startsWith('#') ||
    firstLine.startsWith('@');
  const verdict: CaptionLintResult['verdict'] = hasFail
    ? 'FIX'
    : issues.length > 0
      ? 'REVIEW'
      : 'READY';

  return {
    characters: text.length,
    limit: 2200,
    visible,
    truncated: text.length > cut,
    hashtags,
    fillerTags,
    asks,
    hasLinks,
    verdict,
    issues,
  };
}

/**
 * Generates a spoken-friendly smart Demo Mode reply powered by the real
 * instagram-agent-skill datasets & scorers (26 formulas, hookscore, humanize, caption lint, 12-part rubric).
 */
export function buildIgSkillDemoReply(userMessage: string, turnCount: number): string | null {
  const lower = userMessage.toLowerCase();

  // 1. Humanize / de-slop request
  if (/\b(humanize|de-?slop|remove.*dash|slop|sound(?:s)? like ai)\b/i.test(lower)) {
    const sampleMatch = userMessage.split(/:\s*/);
    const target =
      sampleMatch.length > 1
        ? sampleMatch.slice(1).join(': ').trim()
        : 'In today\'s fast-paced world, stop scrolling — let\'s leverage this game-changing strategy to unlock growth and elevate your brand!';
    const res = humanizeText(target);
    const total = res.removedInvisible + res.replacedTypographic + res.replacedSlop;
    const summary = total > 0
      ? `Removed ${total} AI tells (${res.replacedTerms.slice(0, 3).join(', ') || 'em dashes'}).`
      : 'Already clean of slop words and em dashes.';
    return `Sir, ${summary} Clean version: "${res.clean}"`;
  }

  // 2. Score hook request
  if (/\b(score.*hook|rate.*hook|check.*hook|test.*hook)\b/i.test(lower)) {
    const split = userMessage.split(/:\s*/);
    const hookLine =
      split.length > 1
        ? split.slice(1).join(': ').trim()
        : userMessage.replace(/.*?(?:score|rate|check|test)\s+(?:this\s+|my\s+)?hook\s*/i, '').trim() ||
          'Hey guys, today I want to talk about content strategy';
    const scored = scoreHook(hookLine);
    const formulaTag = scored.formula ? ` Formula #${scored.formula.id} (${scored.formula.name}).` : '';
    const dealbreaker = scored.flags[0] ? ` Fix: ${scored.flags[0]}` : ` Weakest: ${scored.weakest}.`;
    return `Sir, hook score is ${scored.score} out of 100 (${scored.verdict}).${formulaTag}${dealbreaker}`;
  }

  // 3. Caption lint request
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

  // 4. Profile audit rubric request
  if (/\b(profile|bio|rubric|optimize.*account|audit.*profile)\b/i.test(lower)) {
    const topItems = IG_PROFILE_RUBRIC.items
      .slice(0, 3)
      .map((item) => `${item.id.replace(/_/g, ' ')} (${item.points} pts)`)
      .join(', ');
    return `Sir, using the 12-part 100-point profile rubric, fix these highest-weight spots first: ${topItems}. Also pin 3 posts doing different jobs: proof, offer, and intro.`;
  }

  // 5. Reel hook pitched from the real 26 formulas
  if (/\b(reel|hook|formula|script|viral|idea|carousel|story|dm|comment|reply|plan|repurpose|audit)\b/i.test(lower)) {
    const formula = IG_HOOK_FORMULAS[turnCount % IG_HOOK_FORMULAS.length];
    return `Sir, try Hook Formula #${formula.id}, ${formula.name}. Spoken line: "${formula.example}" On-screen text: "${formula.on_screen}". Avoid this trap: ${formula.trap}`;
  }

  return null;
}

export const IG_QUICK_PROMPTS = [
  {
    id: 'score-hook',
    label: 'Score Hook',
    prompt: 'Instagram score hook: Hey guys today I want to talk about Instagram growth',
  },
  {
    id: 'humanize',
    label: 'Humanize Slop',
    prompt: "Instagram humanize: Stop scrolling — in today's fast-paced world let's leverage this game-changing hack to unlock viral growth!",
  },
  {
    id: 'caption-lint',
    label: 'Caption Lint',
    prompt: 'Instagram caption: My morning routine tips #viral #fyp #reels #instagood #trending #love',
  },
  {
    id: 'profile-rubric',
    label: 'Profile Rubric',
    prompt: 'Instagram optimize my profile using the 12-part rubric',
  },
] as const;
