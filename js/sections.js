// The Sentences and Songs sections. They have their own cards but share the memory model,
// the "make me mess up" card picker and the multiple-choice screen with everything else.

import SENTENCES from '../data/sentences.js';
import { norm, hash32 } from './util.js';

// ---------------------------------------------------------------- sentences

const splitList = (s) =>
  (s || '')
    .split(' / ')
    .map((x) => x.trim())
    .filter(Boolean);

/** "Tegnap ment el. (it was yesterday)" → { text: 'Tegnap ment el.', gloss: 'it was yesterday' } */
function withGloss(s) {
  const m = /\s*\(([^()]*)\)$/.exec(s);
  return m ? { text: s.slice(0, m.index).trim(), gloss: m[1].trim() } : { text: s, gloss: '' };
}

/**
 * "@2 Topic" sections, then one sentence per line:
 *   English | right [/ also right (what it stresses)] | wrong / wrong… | why | other valid orders (gloss) / …
 * The right and wrong options together make four. The last field is optional.
 */
export function parseSentences(text) {
  const out = [];
  let level = 1;
  let topic = '';
  String(text)
    .split(/\r?\n/)
    .forEach((raw, i) => {
      const line = raw.trim();
      if (!line || line.startsWith('//')) return;
      const m = /^@(\d)\s*(.*)$/.exec(line);
      if (m) {
        level = Number(m[1]);
        topic = m[2].trim();
        return;
      }
      const f = line.split('|').map((s) => s.trim());
      const right = splitList(f[1]).map(withGloss);
      out.push({
        en: f[0] || '',
        hu: right.length ? right[0].text : '',
        right,
        wrong: splitList(f[2]),
        note: f[3] || '',
        alts: splitList(f[4]).map(withGloss),
        level,
        topic,
        line: i + 1,
        nf: f.length,
      });
    });
  return out;
}

/** Sentence levels open with your vocabulary level, or once half of the previous level is familiar. */
export function sentenceProgress(deck, state) {
  const levels = [];
  let open = 1;
  for (const L of deck.levels) {
    const cards = deck.cards.filter((c) => c.level === L);
    let met = 0;
    let familiar = 0;
    for (const c of cards) {
      const cs = state.cards[c.id];
      if (!cs) continue;
      met++;
      if (cs.h >= 48) familiar++;
    }
    levels.push({ level: L, total: cards.length, met, familiar });
    if (L <= open && cards.length && familiar >= 0.5 * cards.length) open = L + 1;
  }
  const max = deck.levels[deck.levels.length - 1] || 1;
  return { levels, open: Math.min(max, Math.max(open, deck.vocabOpen(state))) };
}

export function buildSentenceDeck() {
  const items = parseSentences(SENTENCES);
  // New sentences come level by level, with the topics of a level taking turns.
  const topicNo = new Map();
  const inTopic = new Map();
  const cards = items
    .map((it) => {
      const key = `${it.level}|${it.topic}`;
      if (!topicNo.has(key)) topicNo.set(key, topicNo.size);
      const k = inTopic.get(key) || 0;
      inTopic.set(key, k + 1);
      return {
        id: `x:${it.hu}`,
        kind: 'sentence',
        group: `x:${it.hu}`,
        level: it.level,
        topic: it.topic,
        order: k * 1000 + topicNo.get(key),
        label: 'Which Hungarian works?', // the same for one or two right answers, so it gives nothing away
        q: { text: it.en, lang: 'en', hint: '' },
        a: { text: it.hu, lang: 'hu', sub: '', note: it.note },
        right: it.right,
        alts: it.alts,
        wrong: it.wrong,
        answers: null,
        prior: 0.32 + 0.03 * (it.level - 1),
      };
    })
    .sort((a, b) => a.level - b.level || a.order - b.order);
  const byId = new Map(cards.map((c) => [c.id, c]));
  const deck = {
    kind: 'sentences',
    cards,
    byId,
    items,
    levels: [...new Set(cards.map((c) => c.level))].sort((a, b) => a - b),
    vocabOpen: () => 1, // replaced by the app with the vocabulary level gate
    pickNew(state, avoid) {
      const { open } = sentenceProgress(deck, state);
      for (const c of cards) {
        if (c.level > open) break;
        if (!state.cards[c.id] && !avoid.has(c.group)) return c;
      }
      return null;
    },
  };
  return deck;
}

// ---------------------------------------------------------------- songs

const TIMESTAMPS = /^\s*((?:\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]\s*)+)/;

export function tsToMs(ts) {
  const m = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/.exec(ts);
  if (!m) return null;
  const frac = m[3] ? Number((m[3] + '00').slice(0, 3)) : 0;
  return Number(m[1]) * 60000 + Number(m[2]) * 1000 + frac;
}

export function msToTs(ms) {
  const total = Math.max(0, Math.round(ms / 10));
  const cs = total % 100;
  const s = Math.floor(total / 100) % 60;
  const m = Math.floor(total / 6000);
  return `[${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}]`;
}

/**
 * Song text, one lyric line per row:
 *   [mm:ss.xx] Hungarian line | English translation | wrong | wrong | wrong
 * Timestamp, translation and wrong translations are all optional.
 */
export function parseSongText(text) {
  const out = [];
  for (const raw of String(text).split(/\r?\n/)) {
    let line = raw.trim();
    if (!line || /^\[[a-z]+:.*\]$/i.test(line) || line.startsWith('```')) continue; // LRC tags like [ar: …], code fences
    let t = null;
    const m = TIMESTAMPS.exec(line);
    if (m) {
      t = tsToMs(m[1]);
      line = line.slice(m[0].length).trim();
    }
    const f = line.split('|').map((s) => s.trim());
    if (!f[0]) continue;
    out.push({ t, hu: f[0], en: f[1] || '', wrong: f.slice(2).filter(Boolean).slice(0, 3) });
  }
  return out;
}

export function songToText(lines) {
  return lines
    .map((l) => [l.t != null ? `${msToTs(l.t)} ` : '', l.hu, l.en ? ` | ${l.en}` : '', l.wrong && l.wrong.length ? ` | ${l.wrong.join(' | ')}` : ''].join(''))
    .join('\n');
}

/** If a pasted answer lost the [mm:ss] timestamps, take them from the lyrics that were there before. */
export function mergeTimestamps(pasted, before) {
  const lines = parseSongText(pasted);
  const old = parseSongText(before);
  if (!old.some((l) => l.t != null) || lines.every((l) => l.t != null)) return pasted;
  const times = new Map();
  for (const l of old) {
    if (l.t == null) continue;
    const k = norm(l.hu);
    if (!times.has(k)) times.set(k, []);
    times.get(k).push(l.t);
  }
  for (const l of lines) {
    const q = l.t == null && times.get(norm(l.hu));
    if (q && q.length) l.t = q.shift();
  }
  return songToText(lines);
}

// ---- song words: each distinct word of a song, practised on its own

const WORD_RE = /[a-záéíóöőúüű]+(?:-[a-záéíóöőúüű]+)*/g;
/** Very common little words that aren't worth a card of their own. */
const SKIP = new Set('a az egy és s is nem de hogy ha mint csak már még se sem ne ez én te ő mi ti ők meg el ki be le fel oh ó jaj hé na hey yeah oh la na'.split(' '));
/** Word-list prompts are split into parts of at most this many words, so the answer is never cut short. */
export const WORD_PART = 100;

export const wordsOf = (hu) => String(hu).toLowerCase().match(WORD_RE) || [];

/** The song's distinct words, alphabetically (so the list never spells out the lyrics), minus tiny ones. */
export function songWordList(lines) {
  const set = new Set();
  for (const l of lines) for (const w of wordsOf(l.hu)) if (w.length > 1 && !SKIP.has(w)) set.add(w);
  return [...set].sort((a, b) => a.localeCompare(b, 'hu'));
}

/** Splits a word list into even parts of at most WORD_PART words (230 → 115 + 115, not 100 + 100 + 30). */
export function wordParts(words) {
  const n = Math.max(1, Math.ceil(words.length / WORD_PART));
  const size = Math.ceil(words.length / n);
  return Array.from({ length: n }, (_, i) => words.slice(i * size, (i + 1) * size)).filter((p) => p.length);
}

const WORD_ANSWER = [
  'Answer with one line per word, in this exact format, and nothing else:',
  '<word> | <meaning> | <wrong 1> | <wrong 2> | <wrong 3> | <dictionary form>',
  'The wrong meanings are for a multiple-choice quiz: plausible but WRONG (wrong person, tense or case, or a look-alike word mistaken for another), never a synonym of the right meaning.',
  'Put all the lines in ONE code block, and don’t stop early or write “…and so on”.',
];

/** Word-list prompt (no lyrics): for models that won't take song lyrics. part/parts e.g. 1 of 2. */
export function wordPrompt(song, words, part = 1, parts = 1) {
  return [
    'I am learning Hungarian. Below is a list of single words from a song I listen to, in the exact forms they appear in.',
    'For each word give its English meaning in exactly this form (e.g. "vinnélek" → "I would take you", "házban" → "in the house"), three wrong meanings, and its dictionary form.',
    'Skip names and words that are not Hungarian.',
    '',
    ...WORD_ANSWER,
    '',
    `Song: ${song.artist || '?'} – ${song.title || '?'}${parts > 1 ? ` (word list part ${part} of ${parts})` : ''}`,
    `Words: ${words.join(', ')}`,
  ].join('\n');
}

/** Prompt with the lyrics: the model picks the words worth learning and gives their meaning in this song. */
export function lyricsWordPrompt(song, lines) {
  return [
    'I am learning Hungarian (around A2 level) and want to learn the vocabulary of a song I listen to. Its lyrics are below.',
    'Pick out every word a learner at my level probably doesn’t know yet: skip very basic words (like a, és, nem, van, ez, én), names, and sounds like "oh" or "na". Include each word only once, written exactly as it appears in the lyrics (keep its endings).',
    'For each word give its English meaning in exactly that form and in the sense it has in this song (e.g. "vinnélek" → "I would take you"), three wrong meanings, and its dictionary form.',
    '',
    ...WORD_ANSWER,
    '',
    `Song: ${song.artist || '?'} – ${song.title || '?'}`,
    'Lyrics:',
    ...lines.map((l) => l.hu),
  ].join('\n');
}

/** "vinnélek | I would take you | wrong | wrong | wrong | visz" per line → [{ hu, en, wrong, base }] */
export function parseWordText(text) {
  const out = [];
  const seen = new Set();
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('```') || !line.includes('|')) continue;
    const f = line.split('|').map((s) => s.trim());
    const hu = f[0].replace(/^\d+[.)]\s*/, '');
    const k = norm(hu);
    if (!hu || !f[1] || seen.has(k)) continue;
    seen.add(k);
    out.push({ hu, en: f[1], wrong: f.slice(2, 5).filter(Boolean), base: f[5] || '' });
  }
  return out;
}

/** Back to the text format; empty wrong slots are kept when a dictionary form follows them. */
export function wordsToText(words) {
  return (words || [])
    .map((w) => {
      const f = [w.hu, w.en, ...[0, 1, 2].map((i) => (w.wrong || [])[i] || ''), w.base || ''];
      while (f.length > 2 && !f[f.length - 1]) f.pop();
      return f.join(' | ');
    })
    .join('\n');
}

export const newSongId = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;

/**
 * Cards for every unique translated line (choruses count once), or with part 'words' for the song's
 * words. Word cards are song cards whose "line" is one word, so they share the song machinery.
 * onlyId limits it to one song.
 */
export function buildSongDeck(songs, onlyId = null, part = 'lines') {
  if (part === 'words') return buildSongWordDeck(songs || [], onlyId);
  const cards = [];
  for (const song of songs || []) {
    if (onlyId && song.id !== onlyId) continue;
    const timed = song.lines.filter((l) => l.t != null).sort((a, b) => a.t - b.t);
    const seen = new Set();
    song.lines.forEach((line) => {
      if (!line.en) return;
      const key = norm(line.hu);
      if (!key || seen.has(key)) return;
      seen.add(key);
      const id = `song:${song.id}:${hash32(key).toString(36)}`;
      const next = line.t != null ? timed.find((l) => l.t > line.t) : null;
      cards.push({
        id,
        kind: 'song',
        group: id,
        level: 1,
        song,
        line,
        label: `${song.artist} – ${song.title}`,
        q: { text: line.hu, lang: 'hu', hint: '' },
        a: { text: line.en, lang: 'en', sub: '', note: '' },
        audio: song.spotify && line.t != null ? { track: song.spotify, start: line.t, end: next ? next.t : line.t + 5000 } : null,
        wrong: line.wrong || [],
        answers: null,
        prior: 0.33,
      });
    });
  }
  const byId = new Map(cards.map((c) => [c.id, c]));
  return {
    kind: 'songs',
    cards,
    byId,
    pickNew(state, avoid) {
      for (const c of cards) if (!state.cards[c.id] && !avoid.has(c.group)) return c;
      return null;
    },
  };
}

/**
 * One card per word form across all songs (shared memory): the meaning comes from the first song
 * that has the word, and the card lists every song it's in. onlyId keeps the words of one song.
 */
function buildSongWordDeck(songs, onlyId) {
  const byWord = new Map();
  for (const song of songs) {
    for (const w of song.words || []) {
      const k = norm(w.hu);
      if (!k || !w.en) continue;
      if (!byWord.has(k)) byWord.set(k, { k, w, songs: [] });
      const e = byWord.get(k);
      if (!e.songs.includes(song)) e.songs.push(song);
    }
  }
  const cards = [];
  for (const { k, w, songs: inSongs } of byWord.values()) {
    if (onlyId && !inSongs.some((s) => s.id === onlyId)) continue;
    const id = `song:w:${hash32(k).toString(36)}`;
    // An example line from the first song whose lyrics contain this exact form.
    let example = null;
    for (const s of inSongs) {
      const l = s.lines.find((x) => wordsOf(x.hu).some((y) => norm(y) === k));
      if (l) {
        example = { song: s, hu: l.hu };
        break;
      }
    }
    const titles = inSongs.map((s) => `“${s.title || 'Untitled'}”`);
    const note = [
      example ? `In ${titles.length > 1 ? `“${example.song.title || 'Untitled'}”` : 'the song'}: “${example.hu}”` : '',
      titles.length > 1 ? `Found in ${titles.length} songs: ${titles.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    const song = inSongs[0];
    cards.push({
      id,
      kind: 'song',
      part: 'word',
      group: id,
      level: 1,
      song,
      songs: inSongs,
      line: { t: null, hu: w.hu, en: w.en, wrong: w.wrong || [] },
      label: inSongs.length > 1 ? `${inSongs.length} songs · word` : `${song.artist} – ${song.title} · word`,
      q: { text: w.hu, lang: 'hu', hint: '' },
      a: { text: w.en, lang: 'en', sub: w.base && norm(w.base) !== k ? `Dictionary form: ${w.base}` : '', note },
      audio: null,
      wrong: w.wrong || [],
      answers: null,
      prior: 0.3,
    });
  }
  const byId = new Map(cards.map((c) => [c.id, c]));
  return {
    kind: 'songs',
    cards,
    byId,
    pickNew(state, avoid) {
      for (const c of cards) if (!state.cards[c.id] && !avoid.has(c.group)) return c;
      return null;
    },
  };
}

/** Looks the song up on LRCLIB (free, no account): synced lines with timestamps if available. */
export async function fetchLyrics(artist, title) {
  const base = 'https://lrclib.net/api';
  const q = `artist_name=${encodeURIComponent(artist.trim())}&track_name=${encodeURIComponent(title.trim())}`;
  let hit = null;
  const r = await fetch(`${base}/get?${q}`);
  if (r.ok) hit = await r.json();
  if (!hit || (!hit.syncedLyrics && !hit.plainLyrics && !hit.instrumental)) {
    // No exact match: search instead (spelling, accents or a "feat." in the title can differ).
    const s = await fetch(`${base}/search?${q}`);
    if (!s.ok) throw new Error(`lyrics search failed (${s.status})`);
    const list = await s.json();
    hit = list.find((x) => x.syncedLyrics) || list.find((x) => x.plainLyrics) || null;
  }
  if (!hit || hit.instrumental) return null;
  const synced = hit.syncedLyrics ? parseSongText(hit.syncedLyrics).filter((l) => l.hu) : [];
  const lines = synced.length ? synced : parseSongText(hit.plainLyrics || '');
  return { lines, synced: synced.length > 0, artist: hit.artistName, title: hit.trackName };
}

/** The distinct lines of a song in order (a chorus counts once) — numbered 1, 2, 3… in the Claude prompt. */
export function distinctLines(lines) {
  const seen = new Set();
  const out = [];
  for (const l of lines) {
    const k = norm(l.hu);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(l.hu);
  }
  return out;
}

/**
 * A prompt to paste into the Claude app. Claude only has to answer with numbers and English —
 * it is never asked to write the lyrics back out (it won't reproduce song lyrics).
 */
export function claudePrompt(song, lines) {
  const uniq = distinctLines(lines);
  return [
    'I am learning Hungarian and quiz myself on the meaning of lines from a song I listen to.',
    'Below are its lines, numbered. For each number, give a natural English translation of that line,',
    'plus three plausible but WRONG translations for a multiple-choice quiz (wrong tense or person, a',
    'flipped negation, or a similar-looking Hungarian word mistaken for another — never a synonym of the',
    'right one), about the same length as the right one.',
    '',
    'Answer with one line per number, in this exact format, and nothing else:',
    '<number> | <translation> | <wrong 1> | <wrong 2> | <wrong 3>',
    'Do not repeat the Hungarian text. Put all the answer lines in ONE code block.',
    '',
    `Song: ${song.artist || '?'} – ${song.title || '?'}`,
    '',
    ...uniq.map((hu, i) => `${i + 1}. ${hu}`),
  ].join('\n');
}

/**
 * Fills a song text with Claude's numbered answer ("3 | translation | wrong | wrong | wrong").
 * Returns null if the answer has no numbered lines (then it's treated as a full pasted song text).
 */
export function applyNumberedAnswer(text, answer) {
  const rows = new Map();
  for (const raw of String(answer).split(/\r?\n/)) {
    const m = /^\s*(\d+)\s*[.):]?\s*\|(.*)$/.exec(raw);
    if (!m) continue;
    const f = m[2].split('|').map((s) => s.trim());
    if (f[0]) rows.set(Number(m[1]), { en: f[0], wrong: f.slice(1).filter(Boolean).slice(0, 3) });
  }
  if (!rows.size) return null;
  const lines = parseSongText(text);
  const num = new Map(distinctLines(lines).map((hu, i) => [norm(hu), i + 1]));
  let filled = 0;
  for (const l of lines) {
    const r = rows.get(num.get(norm(l.hu)));
    if (!r) continue;
    l.en = r.en;
    l.wrong = r.wrong;
    filled++;
  }
  return { text: songToText(lines), filled, total: lines.length, answered: rows.size, expected: num.size };
}
