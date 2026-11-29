// Self-test: data validation, multiple-choice quality, a 30-day simulated learner, and a UI smoke test.
import { buildDeck, parseVocab, parseGrammar, POS_LABEL } from '../js/deck.js';
import * as S from '../js/scheduler.js';
import { buildChoices } from '../js/choices.js';
import { checkTyped } from '../js/check.js';
import { norm, showEn } from '../js/util.js';
import V1 from '../data/vocab-1.js';
import V2 from '../data/vocab-2.js';
import V3 from '../data/vocab-3.js';
import V4 from '../data/vocab-4.js';
import V5 from '../data/vocab-5.js';
import V6 from '../data/vocab-6.js';
import GRAMMAR from '../data/grammar.js';
import { VERBS } from '../data/verbs.js';
import SENTENCES from '../data/sentences.js';
import { parseSentences, buildSentenceDeck, sentenceProgress, parseSongText, songToText, mergeTimestamps, tsToMs, msToTs, buildSongDeck, claudePrompt, applyNumberedAnswer, songWordList, wordPrompt, lyricsWordPrompt, wordParts, parseWordText, wordsToText } from '../js/sections.js';
import { parseTrackId, playLine } from '../js/spotify.js';

// A made-up song for the parser and UI tests (no real lyrics in this repo).
const SONG_TEXT = [
  '[ar: Teszt Elek]',
  '[00:05.10] Ma este táncolni megyünk | Tonight we are going dancing | Yesterday we went dancing | Tonight we are not going dancing | Tonight they are going dancing',
  '[00:09.80] Hol vagy most, kedvesem? | Where are you now, my dear? | Where were you then, my dear? | Why are you here, my dear? | Where am I now, my dear?',
  '[00:14.00] Ma este táncolni megyünk | Tonight we are going dancing',
  '[00:18.5] Nem félek semmitől | I am not afraid of anything',
  'Időbélyeg nélkül | Without a timestamp',
  '',
  '[01:02.03] Csak egy sor fordítás nélkül',
].join('\n');

const out = { errors: [], warnings: [], info: {} };
const err = (m) => out.errors.push(m);
const warn = (m) => out.warnings.push(m);

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- data validation
const t0 = performance.now();
const deck = buildDeck();
out.info.buildMs = Math.round(performance.now() - t0);
out.info.counts = deck.counts;
deck.problems.forEach((p) => err(`deck: ${p}`));

const BAD_CHARS = /[õûôũÕÛÔŨ]/; // common wrong substitutes for ő / ű
const HU_OK = /^[a-zA-ZáéíóöőúüűÁÉÍÓÖŐÚÜŰ\s.,!?…'’\-–/()]+$/;
const ALL_TEXT = [V1, V2, V3, V4, V5, V6, GRAMMAR, JSON.stringify(VERBS)].join('\n');
ALL_TEXT.split('\n').forEach((l) => {
  if (BAD_CHARS.test(l)) err(`wrong accent character (õ/û instead of ő/ű) on data line: ${l.trim()}`);
});

const words = [V1, V2, V3, V4, V5, V6].flatMap((t, k) => parseVocab(t, `v${k + 1}`));
const NON_INF_VERBS = new Set(['nincs', 'sincs']);
for (const w of words) {
  if (w.nf < 3) err(`${w.src}: needs at least 3 fields: ${w.hu}`);
  if (!POS_LABEL[w.pos]) err(`${w.src}: unknown part of speech "${w.pos}" for ${w.hu}`);
  if (!w.en) err(`${w.src}: missing English for ${w.hu}`);
  if (!HU_OK.test(w.hu)) err(`${w.src}: odd characters in Hungarian "${w.hu}"`);
  if (w.hu.includes('(')) err(`${w.src}: parentheses in a non-verb headword "${w.hu}" (put extra info in the note)`);
  if (w.pos === 'v' && !NON_INF_VERBS.has(w.hu)) {
    if (!/ni$/.test(w.hu)) err(`${w.src}: verb should be an infinitive ending in -ni: ${w.hu}`);
    if (!w.form) err(`${w.src}: verb missing (3rd-person form): ${w.hu}`);
  }
}
const seenIds = new Map();
for (const w of words) {
  const id = `${w.hu}|${w.pos}`;
  if (seenIds.has(id)) err(`duplicate word ${id} (${seenIds.get(id)} and ${w.src})`);
  else seenIds.set(id, w.src);
}
// English prompts that are identical for different words make EN→HU cards ambiguous
const byEn = new Map();
for (const w of words) {
  const k = showEn(w.en).toLowerCase();
  if (!byEn.has(k)) byEn.set(k, []);
  byEn.get(k).push(`${w.hu} (${w.src})`);
}
for (const [k, list] of byEn) if (list.length > 1) err(`same English prompt "${k}" for: ${list.join(', ')}`);
out.info.wordsPerLevel = Object.fromEntries(Object.entries(deck.wordIdsByLevel).map(([L, ids]) => [L, ids.length]));

// grammar
const skills = parseGrammar(GRAMMAR);
for (const s of skills) {
  if (!s.title || !s.info) err(`grammar skill ${s.id} needs a title and explanation`);
  if (!s.items.length) err(`grammar skill ${s.id} has no items`);
  const cues = new Map();
  for (const it of s.items) {
    if (it.nf < 3 || !it.base || !it.cue || !it.answer) err(`grammar ${s.id} line ${it.line}: needs base | cue | answer`);
    if (it.nf > 5) err(`grammar ${s.id} line ${it.line}: too many | separators`);
    if (!HU_OK.test(it.answer)) err(`grammar ${s.id} line ${it.line}: odd characters in "${it.answer}"`);
    const answers = it.answer.split('/').map((x) => norm(x));
    for (const w of it.wrong) if (answers.includes(norm(w))) err(`grammar ${s.id} line ${it.line}: wrong option "${w}" equals the answer`);
    if (it.wrong.length && it.wrong.length < 3) warn(`grammar ${s.id} line ${it.line}: only ${it.wrong.length} hand-written wrong options`);
    const k = `${it.base}|${it.cue}`;
    if (cues.has(k)) err(`grammar ${s.id}: same base+cue twice: ${k}`);
    cues.set(k, 1);
  }
}
out.info.skills = deck.skills.map((s) => `${s.id} L${s.level}${s.after.length ? ` after ${s.after.join('+')}` : ''}: ${s.cards.length}`);

// verbs: forms must look Hungarian
for (const v of VERBS) {
  for (const k of ['pres', 'def', 'past', 'pdef', 'cond', 'cdef', 'imp', 'idef', 'lak', 'subj', 'kell', 'pcond']) {
    if (!v[k]) continue;
    for (const f of v[k].split(/[,/]/).map((x) => x.trim())) if (!/^[a-záéíóöőúüű]+( [a-záéíóöőúüű]+)*$/.test(f)) err(`verb ${v.inf}.${k}: odd form "${f}"`);
  }
}

// every card renders something sensible
for (const c of deck.cards) {
  if (!c.q || !c.q.text) err(`card ${c.id} has no prompt`);
  if (!c.a || !c.a.text) err(`card ${c.id} has no answer`);
  if (c.answers && !c.answers.length) err(`card ${c.id} has an empty answer list`);
  if (c.req && !deck.byId.has(c.req)) err(`card ${c.id} requires missing ${c.req}`);
  for (const x of c.confuse || []) if (!deck.byId.has(x)) err(`card ${c.id} confuses with missing ${x}`);
  if (!c.level || c.level > 6) err(`card ${c.id} has odd level ${c.level}`);
}

// answer checker (typing mode)
const sample = deck.byId.get('w:menni|v>hu');
for (const [typed, ok] of [
  ['menni', true],
  ['Menni!', true],
  ['megy', true],
  ['meny', false],
  ['menny', false],
]) {
  const r = checkTyped(typed, sample, deck);
  if (r.ok !== ok) err(`checkTyped("${typed}") expected ok=${ok}, got ${JSON.stringify(r)}`);
}
if (checkTyped('kerek', deck.byId.get('w:kerék|n>hu'), deck).kind !== 'accent') err('accent slip not detected');
const postp = deck.cards.find((c) => c.id === 'g:post:a ház előtt>p');
if (!postp || !checkTyped('ház előtt', postp, deck).ok) err('article-less answer "ház előtt" should be accepted');

// ---------------------------------------------------------------- multiple choice quality
{
  const rand = mulberry32(42);
  const pickN = (arr, n) => {
    const a = [...arr];
    const outA = [];
    while (outA.length < n && a.length) outA.push(a.splice(Math.floor(rand() * a.length), 1)[0]);
    return outA;
  };
  const vocab = deck.cards.filter((c) => c.kind === 'vocab');
  const gram = deck.cards.filter((c) => c.item);
  const verb = deck.cards.filter((c) => c.kind !== 'vocab' && !c.item);
  const sampleCards = [...pickN(vocab, 400), ...pickN(gram, 350), ...pickN(verb, 350)];
  const st = { mix: {} };
  let fallbacks = 0;
  const t1 = performance.now();
  for (const c of sampleCards) {
    const opts = buildChoices(c, deck, st, rand);
    if (opts.length !== 4) err(`choices for ${c.id}: expected 4 options, got ${opts.length}`);
    if (opts.filter((o) => o.correct).length !== 1) err(`choices for ${c.id}: expected exactly one correct option`);
    const texts = opts.map((o) => norm(o.text));
    if (new Set(texts).size !== texts.length) err(`choices for ${c.id}: duplicate options ${texts.join(' | ')}`);
    if (opts.some((o) => !o.text)) err(`choices for ${c.id}: empty option`);
    for (const o of opts) {
      if (o.correct) continue;
      if (c.answers && c.answers.includes(norm(o.text))) err(`choices for ${c.id}: wrong option "${o.text}" is an accepted answer`);
      if (c.readings && c.readings.some((r) => norm(r.en) === norm(o.text))) err(`choices for ${c.id}: wrong option "${o.text}" is a correct reading`);
      if (o.s === 0) fallbacks++;
    }
  }
  out.info.choiceMsPerCard = +((performance.now() - t1) / sampleCards.length).toFixed(2);
  out.info.choiceFallbacks = fallbacks;
  // Print a few questions of each kind for a human to eyeball.
  const show = (c) => {
    const opts = buildChoices(c, deck, st, rand);
    const q = c.q.cue ? `${c.q.text} → ${c.q.cue}` : c.q.text;
    return `[${c.label}] ${q}  ::  ${opts.map((o) => (o.correct ? `*${o.text}*` : o.text)).join('  |  ')}`;
  };
  const ids = [
    'w:kés|n>en',
    'w:menni|v>hu',
    'w:kérni|v>hu',
    'w:hozni|v>en',
    'w:Hogy vagy?|phr>hu',
    'w:tegnap|adv>hu',
    'w:Ausztria|n>hu',
    'w:Kutya baja.|phr>en',
    'g:in-ban:szobában>p',
    'g:in-ban:házban>r',
    'g:plural:lovak>p',
    'g:acc:vizet>p',
    'g:on-n:egyetemen>p',
    'g:order:Nem megyek be.>p',
    'g:clock:fél három>p',
    'g:pers:nekem>p',
    'g:pref:bemegy>p',
    'c:látni:pdef:3',
    'c:menni:past:5',
    'r:menni:mentek',
    'c:szeretni:cond:0',
    'c:menni:kell:0',
    'c:menni:pcond:0',
  ];
  out.info.choiceSamples = ids.map((id) => (deck.byId.get(id) ? show(deck.byId.get(id)) : `(missing ${id})`));
  for (const c of pickN(sampleCards, 12)) out.info.choiceSamples.push(show(c));
}

// ---------------------------------------------------------------- sentences
{
  const items = parseSentences(SENTENCES);
  const SENT_OK = /^[a-zA-ZáéíóöőúüűÁÉÍÓÖŐÚÜŰ0-9\s.,!?…'’\-–:;()"„”]+$/;
  const seenHu = new Map();
  const seenEn = new Map();
  const perLevel = {};
  let multiRight = 0;
  let withAlts = 0;
  for (const it of items) {
    const where = `sentences line ${it.line}`;
    perLevel[it.level] = (perLevel[it.level] || 0) + 1;
    if (it.nf !== 4 && it.nf !== 5) err(`${where}: needs English | right | wrong / wrong… | why [| other orders] (has ${it.nf} fields)`);
    if (!it.en || !it.hu || !it.note) err(`${where}: missing English, Hungarian or explanation`);
    if (it.right.length < 1 || it.right.length > 2) err(`${where}: needs one or two right sentences, has ${it.right.length}`);
    if (it.right.length + it.wrong.length !== 4) err(`${where}: right + wrong options should make 4, has ${it.right.length} + ${it.wrong.length}`);
    if (it.right.length === 1 && it.right[0].gloss) err(`${where}: a single right sentence doesn't need a (gloss) — put it in the explanation`);
    for (const r of it.right.slice(1)) if (!r.gloss) err(`${where}: an extra right sentence needs a (note) on what it stresses: ${r.text}`);
    if (it.nf === 5 && !it.alts.length) err(`${where}: empty "other orders" field`);
    multiRight += it.right.length > 1 ? 1 : 0;
    withAlts += it.alts.length ? 1 : 0;
    const shown = [...it.right.map((r) => r.text), ...it.wrong];
    const all = [...shown, ...it.alts.map((a) => a.text)];
    const texts = all.map(norm);
    if (new Set(texts).size !== texts.length) err(`${where}: options repeat each other: ${all.join(' / ')}`);
    for (const s of shown) if (/[()]/.test(s)) err(`${where}: brackets left inside "${s}" (a gloss on a wrong option?)`);
    for (const s of all) {
      if (!SENT_OK.test(s)) err(`${where}: odd characters in "${s}"`);
      if (BAD_CHARS.test(s)) err(`${where}: õ/û instead of ő/ű in "${s}"`);
      // Capitals and final punctuation must not give the right answer away.
      if (!/^[A-ZÁÉÍÓÖŐÚÜŰ]/.test(s) || !/[.!?…]$/.test(s)) err(`${where}: "${s}" should start with a capital and end with . ! ? or …`);
    }
    const endsRight = it.hu.slice(-1);
    if (shown.some((s) => s.slice(-1) !== endsRight)) err(`${where}: options end with different punctuation`);
    const k = norm(it.hu);
    if (seenHu.has(k)) err(`${where}: same Hungarian sentence as line ${seenHu.get(k)}`);
    seenHu.set(k, it.line);
    const e = norm(it.en);
    if (seenEn.has(e)) err(`${where}: same English prompt as line ${seenEn.get(e)}`);
    seenEn.set(e, it.line);
  }
  out.info.sentencesPerLevel = perLevel;
  out.info.sentenceShapes = `${items.length} sentences · ${multiRight} with two right options · ${withAlts} with other valid orders`;
  if (multiRight < 30) err(`sentences: only ${multiRight} have two right options`);
  for (const L of [1, 2, 3, 4, 5]) if ((perLevel[L] || 0) < 12) err(`sentences: level ${L} has only ${perLevel[L] || 0} sentences`);

  const sd = buildSentenceDeck();
  let vocabLevel = 1;
  sd.vocabOpen = () => vocabLevel;
  const rand = mulberry32(5);
  for (const c of sd.cards) {
    const opts = buildChoices(c, sd, { mix: {} }, rand);
    const nRight = opts.filter((o) => o.correct).length;
    if (opts.length !== 4 || nRight !== c.right.length) err(`sentence ${c.id}: expected 4 options with ${c.right.length} right, got ${opts.length} with ${nRight}`);
    if (!opts.some((o) => o.correct && o.text === c.a.text)) err(`sentence ${c.id}: the main right sentence is missing from the options`);
    if (new Set(opts.map((o) => norm(o.text))).size !== 4) err(`sentence ${c.id}: duplicate options`);
  }
  out.info.sentenceSamples = [0, 17, 40, 63, 88, sd.cards.length - 1]
    .map((i) => sd.cards[Math.min(i, sd.cards.length - 1)])
    .map((c) => `${c.q.text}  ::  ${buildChoices(c, sd, { mix: {} }, rand).map((o) => (o.correct ? `*${o.text}*` : o.text)).join('  |  ')}`);

  // Levels: start at 1; open the next when half the current is familiar, or with the vocabulary level.
  const fam = { n: 3, c: 3, w: 0, s: 3, h: 72, d: 0.2, t: Date.now(), f: Date.now() };
  const st = { cards: {} };
  if (sentenceProgress(sd, st).open !== 1) err('sentences: a new learner should start at level 1');
  const l1 = sd.cards.filter((c) => c.level === 1);
  l1.slice(0, Math.ceil(l1.length / 2)).forEach((c) => (st.cards[c.id] = fam));
  if (sentenceProgress(sd, st).open !== 2) err('sentences: knowing half of level 1 should open level 2');
  vocabLevel = 4;
  if (sentenceProgress(sd, { cards: {} }).open !== 4) err('sentences: vocabulary level 4 should open sentence level 4');
  vocabLevel = 1;

  // The picker in the Sentences section: no repeats in a row, new sentences only from open levels.
  const S2 = { v: 1, cards: {}, log: [], days: {}, mix: {}, retired: {}, levelFloor: 1, settings: { intensity: 'challenging', mix: 'balanced', directions: 'both' } };
  const ses = S.newSession('smart');
  let now = Date.UTC(2026, 10, 1, 8);
  let prev = null;
  for (let i = 0; i < 120; i++) {
    const open = sentenceProgress(sd, S2).open;
    const p = S.choose(sd, S2, ses, now, rand);
    if (!p) {
      err('sentences: the picker returned nothing');
      break;
    }
    if (prev && prev.id === p.card.id) err('sentences: same sentence twice in a row');
    if (p.reason.type === 'new' && p.card.level > open) err(`sentences: new sentence from locked level ${p.card.level} (open ${open})`);
    const g = rand() < 0.7 ? 1 : 0;
    const old = S2.cards[p.card.id];
    S2.cards[p.card.id] = S.gradeCard(old, g, now, p.card.prior, true);
    S2.log.push([now, p.card.id, g, old ? 0 : 1]);
    S.afterAnswer(ses, S2, p.card, g, rand, p.reason.type);
    prev = p.card;
    now += 9000;
  }
  out.info.sentenceSim = `${Object.keys(S2.cards).length} sentences met in 120 answers, open level ${sentenceProgress(sd, S2).open}`;
}

// ---------------------------------------------------------------- songs
{
  if (tsToMs('[01:02.03]') !== 62030 || tsToMs('[1:02]') !== 62000 || tsToMs('[00:18.5]') !== 18500) err('song timestamps parse wrongly');
  if (msToTs(62030) !== '[01:02.03]') err(`msToTs(62030) gave ${msToTs(62030)}`);
  const lines = parseSongText(SONG_TEXT);
  if (lines.length !== 6) err(`parseSongText: expected 6 lines, got ${lines.length}`);
  if (lines[0].t !== 5100 || lines[3].t !== 18500 || lines[4].t !== null) err('parseSongText: wrong timestamps');
  if (lines[0].wrong.length !== 3 || lines[3].wrong.length !== 0 || lines[5].en !== '') err('parseSongText: wrong translations parsed wrongly');
  if (JSON.stringify(parseSongText(songToText(lines))) !== JSON.stringify(lines)) err('songToText → parseSongText does not round-trip');
  if (JSON.stringify(parseSongText('```\n' + songToText(lines) + '\n```')) !== JSON.stringify(lines)) err('parseSongText should ignore code fences around a pasted answer');
  // An answer without timestamps gets them back from the lyrics that were in the box (chorus lines in order).
  const noTimes = songToText(lines.map((l) => ({ ...l, t: null })));
  const merged = parseSongText(mergeTimestamps(noTimes, songToText(lines)));
  if (merged.map((l) => l.t).join() !== lines.map((l) => l.t).join()) err(`mergeTimestamps lost timestamps: ${merged.map((l) => l.t).join()}`);
  if (mergeTimestamps(SONG_TEXT, '') !== SONG_TEXT) err('mergeTimestamps should leave a pasted answer alone when there is nothing to merge');
  const song = { id: 's1', title: 'Próbadal', artist: 'Teszt Elek', spotify: '4uLU6hMCjMI75M1A2tKUQC', lines };
  const sd = buildSongDeck([song]);
  if (sd.cards.length !== 4) err(`song deck: expected 4 unique translated lines, got ${sd.cards.length}`);
  const first = sd.cards[0];
  if (!first.audio || first.audio.start !== 5100 || first.audio.end !== 9800) err(`song deck: line audio should run from its timestamp to the next line: ${JSON.stringify(first.audio)}`);
  if (sd.cards.find((c) => c.line.t == null).audio) err('song deck: a line without a timestamp cannot be played');
  const rand = mulberry32(3);
  for (const c of sd.cards) {
    for (let k = 0; k < 5; k++) {
      const opts = buildChoices(c, sd, { mix: {} }, rand);
      if (opts.length !== 4 || opts.filter((o) => o.correct).length !== 1) err(`song card ${c.id}: expected 4 options with one right`);
      if (new Set(opts.map((o) => norm(o.text))).size !== 4) err(`song card ${c.id}: duplicate options`);
      if (opts.some((o) => !o.correct && norm(o.text) === norm(c.line.en))) err(`song card ${c.id}: the right translation shown as wrong`);
    }
  }
  const handWritten = buildChoices(first, sd, { mix: {} }, rand).filter((o) => !o.correct);
  if (!handWritten.every((o) => first.line.wrong.includes(o.text))) err('song card: hand-written wrong translations should be used first');
  if (buildSongDeck([song], 'other').cards.length) err('song deck: filtering by another song should give nothing');
  const prompt = claudePrompt(song, lines);
  if (!prompt.includes('\n1. Ma este táncolni megyünk\n2. Hol vagy most, kedvesem?') || !prompt.trim().endsWith('5. Csak egy sor fordítás nélkül'))
    err('Claude prompt should number each distinct line once (the chorus only once)');
  if (prompt.includes('[00:') || prompt.includes('Tonight')) err('Claude prompt should contain neither timestamps nor existing translations');
  // Claude answers with numbers only; the app maps them back onto every line (chorus included), keeping timestamps.
  const bare = songToText(lines.map((l) => ({ ...l, en: '', wrong: [] })));
  const ans = '```\n1 | Tonight we go dancing | a | b | c\n2. | Where are you now? | x | y | z\n5 | Just one line | p | q | r\n```';
  const filled = applyNumberedAnswer(bare, ans);
  const fl = filled ? parseSongText(filled.text) : [];
  if (!filled || filled.filled !== 4 || filled.answered !== 3 || filled.expected !== 5) err(`applyNumberedAnswer counts wrong: ${JSON.stringify(filled && { ...filled, text: undefined })}`);
  else if (fl[0].t !== 5100 || fl[2].en !== 'Tonight we go dancing' || fl[1].wrong.join() !== 'x,y,z' || fl[3].en !== '' || fl[5].en !== 'Just one line')
    err(`applyNumberedAnswer filled the wrong lines: ${filled.text}`);
  if (applyNumberedAnswer(bare, SONG_TEXT) !== null) err('a whole pasted song text is not a numbered answer');

  // Song words: an alphabetical word list (never lyric lines) for the prompt; answers become word cards.
  const wl = songWordList(lines);
  if (wl.length !== 14 || wl.includes('nem') || wl.includes('egy') || wl[0] !== 'este' || wl[wl.length - 1] !== 'vagy') err(`songWordList gave: ${wl.join(', ')}`);
  const wp = wordPrompt(song, wl);
  if (wp.includes('Ma este táncolni') || wp.includes('Hol vagy') || !wp.includes('Words: este, félek, fordítás')) err('the word prompt must list single words alphabetically, never lyric lines');
  const WT = '```\ntáncolni | to dance | to sing | to run | danced | táncol\nkedvesem | my dear | your dear | his dear | my enemy | kedves\nmost | now | then | never | soon\nmost | a duplicate | x | y | z\nsor | row |  |  |  | sor\n```';
  const ws = parseWordText(WT);
  if (ws.length !== 4 || ws[0].base !== 'táncol' || ws[1].wrong.length !== 3 || ws[2].base !== '' || ws[2].en !== 'now' || ws[3].wrong.length || ws[3].base !== 'sor')
    err(`parseWordText gave: ${JSON.stringify(ws)}`);
  if (JSON.stringify(parseWordText(wordsToText(ws))) !== JSON.stringify(ws)) err(`word text does not round-trip: ${wordsToText(ws)}`);
  const wsong = { ...song, words: ws };
  const wd = buildSongDeck([wsong], null, 'words');
  if (wd.cards.length !== 4 || wd.cards.some((c) => c.part !== 'word' || c.audio)) err('song word deck: expected 4 word cards without audio');
  const kc = wd.cards.find((c) => c.q.text === 'kedvesem');
  if (!kc || !kc.a.note.includes('Hol vagy most, kedvesem?') || kc.a.sub !== 'Dictionary form: kedves') err(`song word card: context or dictionary form missing: ${kc && JSON.stringify(kc.a)}`);
  if (wd.cards.find((c) => c.q.text === 'sor').a.sub) err('song word card: no dictionary form line when it equals the word');
  if (buildSongDeck([wsong]).cards.some((c) => c.part === 'word')) err('the lines deck should not contain word cards');

  // The same word in two songs is one card (shared memory), listing both songs; the first song's meaning wins.
  const other = { id: 's2', title: 'Másik dal', artist: 'Valaki', spotify: '', lines: parseSongText('Szia, kedvesem\nMegyek haza'), words: parseWordText('kedvesem | my darling | a | b | c | kedves\nhaza | home | x | y | z') };
  const both = buildSongDeck([wsong, other], null, 'words');
  const shared = both.cards.filter((c) => c.q.text === 'kedvesem');
  if (both.cards.length !== 5 || shared.length !== 1) err(`merged word deck: expected 5 cards with kedvesem once, got ${both.cards.length} (${shared.length}×)`);
  else {
    const c = shared[0];
    if (c.a.text !== 'my dear' || c.songs.length !== 2 || !/Found in 2 songs: “Próbadal”, “Másik dal”/.test(c.a.note) || c.label !== '2 songs · word') err(`merged word card looks wrong: ${c.label} · ${c.a.text} · ${c.a.note}`);
    const only2 = buildSongDeck([wsong, other], 's2', 'words').cards;
    if (only2.length !== 2 || !only2.some((x) => x.id === c.id)) err('one song’s word deck should reuse the shared card (same memory)');
  }

  // Word-list prompts split evenly when long; the lyrics prompt carries the lyrics without timestamps.
  const many = Array.from({ length: 230 }, (_, i) => `szó${i}`);
  const sizes = wordParts(many).map((p) => p.length);
  if (sizes.join() !== '77,77,76' || wordParts(many.slice(0, 150)).map((p) => p.length).join() !== '75,75' || wordParts(many.slice(0, 100)).length !== 1 || wordParts([]).length !== 0)
    err(`wordParts gave ${sizes.join()}`);
  if (!wordPrompt(song, many.slice(0, 115), 1, 2).includes('(word list part 1 of 2)')) err('a split word list should say which part it is');
  const lp = lyricsWordPrompt(song, lines);
  if (!lp.includes('\nMa este táncolni megyünk\n') || lp.includes('[00:') || lp.includes('Tonight')) err('the lyrics word prompt should hold the plain lyric lines only');
  for (const c of wd.cards) {
    const opts = buildChoices(c, wd, { mix: {} }, rand);
    if (opts.length !== 4 || opts.filter((o) => o.correct).length !== 1 || new Set(opts.map((o) => norm(o.text))).size !== 4) err(`song word card ${c.q.text}: bad options ${opts.map((o) => o.text).join(' / ')}`);
  }
  for (const [link, id] of [
    ['https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=abc123', '4uLU6hMCjMI75M1A2tKUQC'],
    ['https://open.spotify.com/intl-de/track/4uLU6hMCjMI75M1A2tKUQC', '4uLU6hMCjMI75M1A2tKUQC'],
    ['spotify:track:4uLU6hMCjMI75M1A2tKUQC', '4uLU6hMCjMI75M1A2tKUQC'],
    ['https://open.spotify.com/album/4uLU6hMCjMI75M1A2tKUQC', ''],
    ['', ''],
  ])
    if (parseTrackId(link) !== id) err(`parseTrackId("${link}") gave "${parseTrackId(link)}"`);
}

// ---------------------------------------------------------------- retired words
{
  const l1 = deck.wordIdsByLevel[1];
  const retired = Object.fromEntries(l1.slice(0, Math.ceil(l1.length * 0.45)).map((id) => [id, 1]));
  if (S.levelProgress(deck, {}, 1, retired).open !== 2) err('retired words should count as mastered when unlocking levels');
  const now = Date.UTC(2026, 10, 1, 8);
  const st = { v: 1, cards: {}, log: [], days: {}, mix: {}, retired, levelFloor: 1, settings: { intensity: 'challenging', mix: 'balanced', directions: 'both' } };
  // Some retired words were already met and are due for review: they must still never come up.
  for (const id of Object.keys(retired).slice(0, 40)) st.cards[`${id}>en`] = { n: 2, c: 1, w: 1, s: 0, h: 2, d: 0.6, t: now - 3 * S.DAY, f: now - 4 * S.DAY };
  const rand = mulberry32(8);
  const ses = S.newSession('smart');
  let shown = 0;
  for (let i = 0; i < 200; i++) {
    const p = S.choose(deck, st, ses, now + i * 9000, rand);
    if (!p) break;
    if (p.card.word && retired[p.card.word.id]) shown++;
    const old = st.cards[p.card.id];
    st.cards[p.card.id] = S.gradeCard(old, 1, now + i * 9000, p.card.prior, true);
    st.log.push([now + i * 9000, p.card.id, 1, old ? 0 : 1]);
    S.afterAnswer(ses, st, p.card, 1, rand, p.reason.type);
  }
  if (shown) err(`retired words were shown ${shown}× in 200 cards`);
}

// ---------------------------------------------------------------- memory model unit checks
{
  const now = Date.UTC(2026, 0, 1);
  let cs = S.gradeCard(undefined, 0, now, 0.3);
  if (!(cs.h < 0.1 && cs.w === 1)) err('first miss should give a tiny half-life');
  cs = S.gradeCard(cs, 1, now + 2 * 60e3, 0.3);
  if (!(cs.h > 0.05)) err('a correct retry should grow the half-life');
  const strong = S.gradeCard(undefined, 2, now, 0.3);
  if (strong.h !== 21 * 24) err('Too easy on a new card should give 3 weeks');
  if (S.gradeCard(undefined, 1, now, 0.3, true).h >= S.gradeCard(undefined, 1, now, 0.3, false).h) err('a first multiple-choice hit (maybe a guess) should count less than a typed one');
  const later = S.gradeCard(strong, 1, now + 30 * S.DAY, 0.3);
  if (!(later.h > strong.h)) err('remembering after a long gap should strengthen the card');
  const lapse = S.gradeCard(later, 0, now + 31 * S.DAY, 0.3);
  if (!(lapse.h <= 24 && lapse.d > later.d)) err('a lapse should bring the card back within a day and raise difficulty');
  const base = { n: 3, c: 2, w: 1, s: 1, h: 10, d: 0.3, t: now, f: now };
  if (!(S.gradeCard(base, 0, now + 40 * S.HOUR, 0.3).h > S.gradeCard(base, 0, now + 1 * S.HOUR, 0.3).h)) err('expected misses should cost less than surprising misses');
}

// ---------------------------------------------------------------- level gating checks
{
  const st = {};
  if (S.levelProgress(deck, st).open !== 1) err('a new learner should start with only level 1 open');
  const l1 = deck.wordIdsByLevel[1];
  for (const id of l1.slice(0, Math.ceil(l1.length * 0.45))) st[id + '>en'] = { n: 3, c: 3, w: 0, s: 3, h: 200, d: 0.2, t: Date.now(), f: Date.now() };
  if (S.levelProgress(deck, st).open !== 2) err('mastering 45% of level 1 should open level 2');
  const lockedSkill = deck.skillById.get('v-pdef');
  if (!S.skillNeeds(lockedSkill, deck, st).length) err('past-definite should wait for past and definite to be partly mastered');
  if (S.levelProgress(deck, {}, 3).open !== 3) err('unlocking level 3 by hand should open it');
}

// ---------------------------------------------------------------- 30-day simulation
function simulate({ days = 30, perSession = 40, intensity = 'challenging', mix = 'balanced', seed = 7, label = '', tooEasy = 0.5 } = {}) {
  const rand = mulberry32(seed);
  const START = Date.UTC(2026, 10, 1, 6);
  const state = { v: 1, cards: {}, log: [], days: {}, mix: {}, settings: { answerMode: 'choice', intensity, mix, directions: 'both', goal: 50 } };
  // Hidden "true" memory of the simulated learner (knows lots of level 1, little of level 4+).
  const truth = new Map();
  for (const c of deck.cards) {
    const lv = { 1: 0.6, 2: 0.3, 3: 0.1, 4: 0.05, 5: 0.02, 6: 0.01 }[c.level] || 0.02;
    const f = (c.dir === 'en2hu' ? 0.7 : 1) * (c.kind === 'vocab' ? 1 : 0.5);
    if (rand() < lv * f) truth.set(c.id, { h: 24 * (5 + rand() * 60), t: START - rand() * 5 * S.DAY });
  }
  // Exponential forgetting; seeing the answer after a miss relearns it; hard recalls strengthen more.
  // Multiple choice: a forgotten card can still be guessed right 1 time in 4.
  const answer = (card, now) => {
    const s = truth.get(card.id);
    const p = s ? Math.pow(2, -(now - s.t) / S.HOUR / s.h) : 0.02;
    const ok = rand() < p + (1 - p) * 0.25;
    if (!s) truth.set(card.id, { h: 0.5, t: now });
    else {
      s.h = ok ? Math.max(s.h, (now - s.t) / S.HOUR) * (2.5 + 4 * (1 - p)) : Math.max(0.5, s.h * 0.7);
      s.t = now;
    }
    if (!ok) return 0;
    if (p > 0.9 && rand() < tooEasy) return 2; // "Too easy"
    if (p < 0.2 && rand() < 0.5) return 0; // honest "I guessed"
    return 1;
  };
  const daily = [];
  const reasons = {};
  let immediateRepeats = 0;
  let sameGroupAdjacent = 0;
  let chooseMs = 0;
  let picks = 0;
  const newByLevel = {};
  for (let d = 0; d < days; d++) {
    const day = { n: 0, ok: 0, newV: 0, newG: 0, newEn2hu: 0 };
    for (const at of [8, 20]) {
      let now = START + d * S.DAY + at * S.HOUR;
      const ses = S.newSession('smart');
      let prev = null;
      for (let k = 0; k < perSession; k++) {
        const t1 = performance.now();
        const pick = S.choose(deck, state, ses, now, rand);
        chooseMs += performance.now() - t1;
        picks++;
        if (!pick) break;
        const c = pick.card;
        if (prev && prev.id === c.id) immediateRepeats++;
        if (prev && prev.group === c.group) sameGroupAdjacent++;
        reasons[pick.reason.type] = (reasons[pick.reason.type] || 0) + 1;
        const g = answer(c, now);
        const old = state.cards[c.id];
        if (!old) {
          if (c.kind === 'vocab') day.newV++;
          else day.newG++;
          if (c.dir === 'en2hu') day.newEn2hu++;
          newByLevel[c.level] = (newByLevel[c.level] || 0) + 1;
        }
        state.cards[c.id] = S.gradeCard(old, g, now, c.prior, true);
        state.log.push([now, c.id, g, old ? 0 : 1]);
        S.afterAnswer(ses, state, c, g, rand, pick.reason.type);
        day.n++;
        if (g > 0) day.ok++;
        prev = c;
        now += 7000 + rand() * 9000;
      }
    }
    day.acc = Math.round((100 * day.ok) / Math.max(1, day.n));
    day.open = S.levelProgress(deck, state.cards).open;
    daily.push(day);
  }
  const later = daily.slice(5);
  const mast = { learning: 0, familiar: 0, strong: 0 };
  for (const cs of Object.values(state.cards)) mast[S.mastery(cs)]++;
  return {
    settings: label || `${intensity}/${mix}`,
    summary: {
      avgAccuracyAfterDay5: Math.round(later.reduce((a, x) => a + x.acc, 0) / later.length),
      avgNewPerDay: +(daily.reduce((a, x) => a + x.newV + x.newG, 0) / daily.length).toFixed(1),
      grammarShareOfNew: Math.round((100 * daily.reduce((a, x) => a + x.newG, 0)) / Math.max(1, daily.reduce((a, x) => a + x.newV + x.newG, 0))),
      openLevelByDay: daily.map((x) => x.open).join(''),
      newByLevel,
    },
    daily: daily.filter((_, i) => [0, 1, 2, 4, 9, 14, 19, 24, 29].includes(i)).map((x) => `acc ${x.acc}% · new ${x.newV}w+${x.newG}g (en→hu ${x.newEn2hu}) · open L${x.open}`),
    totals: { met: Object.keys(state.cards).length, mastery: mast },
    reasons,
    immediateRepeats,
    sameGroupAdjacent,
    avgChooseMs: +(chooseMs / picks).toFixed(2),
  };
}

const sims = [
  simulate(),
  simulate({ intensity: 'brutal', seed: 11 }),
  simulate({ intensity: 'relaxed', mix: 'words', seed: 3 }),
  simulate({ days: 60, perSession: 60, seed: 5, label: 'challenging, 120/day for 60 days' }),
  simulate({ days: 30, perSession: 40, seed: 9, tooEasy: 0.9, label: 'A2 learner who taps Too easy for known words' }),
];
out.info.simulations = sims;
for (const s of sims) {
  if (s.immediateRepeats > 0) err(`${s.settings}: the same card was shown twice in a row ${s.immediateRepeats}×`);
  if (s.avgChooseMs > 25) warn(`${s.settings}: choosing a card is slow (${s.avgChooseMs} ms)`);
}

// Mistakes mode only shows missed cards; it must not crash on an empty history.
{
  const st = { v: 1, cards: {}, log: [], days: {}, mix: {}, settings: { intensity: 'challenging', mix: 'balanced', directions: 'both' } };
  if (S.choose(deck, st, S.newSession('mistakes'), Date.now()) !== null) err('Mistakes mode with no history should return nothing');
  const g = S.choose(deck, st, S.newSession('grammar'), Date.now());
  if (!g || g.card.kind === 'vocab') err('Grammar mode from scratch should offer a grammar card');
}

// ---------------------------------------------------------------- UI smoke test (real app in an iframe)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stored0 = (w) => JSON.parse(w.localStorage.getItem('szokincs:v1'));
async function uiTest() {
  const frame = document.getElementById('app');
  const ui = { steps: [], pageErrors: [] };
  localStorage.clear();
  frame.src = '../index.html';
  await new Promise((r) => (frame.onload = r));
  const w = frame.contentWindow;
  w.addEventListener('error', (e) => ui.pageErrors.push(String(e.message)));
  w.addEventListener('unhandledrejection', (e) => ui.pageErrors.push(String(e.reason)));
  const $ = (sel) => w.document.querySelector(sel);
  const $$ = (sel) => [...w.document.querySelectorAll(sel)];
  for (let i = 0; i < 40 && !$('.card'); i++) await sleep(50);
  if (!$('.card')) {
    err('UI: no card rendered');
    return ui;
  }
  ui.steps.push(`first card: ${$('.q-text').textContent} [${$('.kind').textContent}] options: ${$$('.option .opt-text').map((x) => x.textContent).join(' | ')}`);
  if (!/Hungarian → English/.test($('.kind').textContent)) err('UI: a new user should start with a word card');
  let wrongShown = 0;
  for (let i = 0; i < 60; i++) {
    const opts = $$('.option');
    if (opts.length !== 4) {
      err(`UI: expected 4 options, got ${opts.length} on round ${i}`);
      break;
    }
    opts[i % 4].click();
    await sleep(3);
    if (!$('.details')) err(`UI: no answer panel after answering on round ${i}`);
    if ($$('.option.right').length !== 1) err(`UI: exactly one option should be marked right (round ${i})`);
    if ($('.option.wrong')) wrongShown++;
    const links = $$('.next-row .mini');
    if (i % 9 === 4 && links.length) links[0].click(); // "Too easy"
    else if (i % 9 === 7 && links.length > 1) links[1].click(); // "I guessed"
    else $('.actions .next').click();
    await sleep(3);
  }
  ui.steps.push(`60 answers done (${wrongShown} wrong picks shown) · top bar: ${$('.goal').textContent}`);
  // Undo brings the last card back unanswered.
  const beforeUndo = $('.q-text').textContent;
  $$('.option')[0].click();
  await sleep(3);
  $('.actions .next').click();
  await sleep(3);
  $('.icon-btn').click();
  await sleep(3);
  if ($('.details') || $$('.option').length !== 4) err('UI: undo should show the previous card again, unanswered');
  if ($('.q-text').textContent !== beforeUndo) err(`UI: undo showed "${$('.q-text').textContent}" instead of "${beforeUndo}"`);
  for (const [i, sel] of [
    [1, '.lvl-row'],
    [2, '.wlist'],
    [3, '.settings'],
  ]) {
    $$('.tab')[i].click();
    await sleep(30);
    if (!$(sel)) err(`UI: tab ${i} did not show ${sel}`);
  }
  $$('.tab')[1].click();
  await sleep(20);
  ui.steps.push(`levels: ${$$('.lvl-row').map((x) => x.querySelector('.lvl-state')?.textContent || 'locked').join(', ')}`);
  $$('.tab')[2].click();
  await sleep(20);
  $$('.seg-ctl button')[1].click();
  await sleep(20);
  ui.steps.push(`grammar topics: ${$$('.grow').length}, locked: ${$$('.grow.locked').length}`);
  // typing mode
  $$('.tab')[3].click();
  await sleep(30);
  $$('.setting')[0].querySelectorAll('button')[1].click();
  await sleep(20);
  $$('.tab')[0].click();
  await sleep(30);
  // Grammar mode, so typeable cards come up even though this random clicker gets most cards wrong
  // (at ~25% accuracy the smart mix rightly holds back new material).
  $$('.mode')[3].click();
  await sleep(10);
  let typedOnce = false;
  const typingKinds = {};
  for (let i = 0; i < 30; i++) {
    const kindNow = $('.kind') ? $('.kind').textContent : '(none)';
    typingKinds[kindNow] = (typingKinds[kindNow] || 0) + 1;
    const input = $('#answer-input');
    if (input) {
      input.value = 'xyz';
      input.dispatchEvent(new w.Event('input'));
      $('.type-row .btn').click();
      await sleep(3);
      if (!$('.result')) err('UI: typed answer gave no result banner');
      typedOnce = true;
    } else {
      $$('.option')[0].click();
      await sleep(3);
    }
    $('.actions .next').click();
    await sleep(3);
  }
  if (!typedOnce) warn(`UI: never got a typeable card in 30 tries (answer mode: ${stored0(w).settings.answerMode}; cards: ${JSON.stringify(typingKinds)})`);
  ui.steps.push(`typing mode cards: ${JSON.stringify(typingKinds)}`);
  for (const m of [1, 2, 3, 0]) {
    $$('.mode')[m].click();
    await sleep(10);
  }
  ui.steps.push(`modes ok, card: ${$('.q-text') ? $('.q-text').textContent : '(empty view)'}`);
  const stored = () => JSON.parse(w.localStorage.getItem('szokincs:v1'));
  let shownTwoRight = 0;
  let shownAlts = 0;
  const answerAndNext = async (i) => {
    const opts = $$('.option');
    if (opts.length !== 4) return false;
    opts[i % 4].click();
    await sleep(3);
    const nRight = $$('.option.right').length;
    if (nRight < 1 || nRight > 2) err(`UI: ${nRight} options marked right`);
    if (nRight === 2) {
      shownTwoRight++;
      if ($$('.opt-gloss.is-right').length !== 2) err('UI: with two right options, both should be labelled');
    }
    if ($('.alts')) shownAlts++;
    $('.actions .next').click();
    await sleep(3);
    return true;
  };

  // Sentences section
  $$('.sections button')[1].click();
  await sleep(20);
  const sentKind = $('.kind') ? $('.kind').textContent : '';
  if (!/Which Hungarian works/.test(sentKind)) err(`UI: the Sentences section showed "${sentKind}"`);
  for (let i = 0; i < 40; i++) if (!(await answerAndNext(i))) err(`UI: sentence card ${i} did not have 4 options`);
  if (!shownAlts) err('UI: 40 sentence cards and none showed other valid orders');
  ui.steps.push(`sentences ok · ${shownTwoRight} with two right, ${shownAlts} with other orders in 40 · ${$('.section-info') ? $('.section-info').textContent : '(no info line)'}`);

  // Songs section: empty library → add a song by pasting lines → practise it
  $$('.sections button')[2].click();
  await sleep(20);
  if (!$('.songs')) err('UI: the Songs section without songs should show the library');
  else {
    $('.songs .btn.primary').click();
    await sleep(20);
    const ed = $('.song-editor');
    if (!ed) err('UI: “+ Add a song” should open the editor');
    else {
      const [artist, title, link] = ed.querySelectorAll('.text-input');
      const type = (el, v) => {
        el.value = v;
        el.dispatchEvent(new w.Event('input'));
      };
      type(artist, 'Teszt Elek');
      type(title, 'Próbadal');
      type($('#song-text'), SONG_TEXT);
      type(link, 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=x');
      if (!/14 different words/.test($('#word-status').textContent)) err(`UI: word status says "${$('#word-status').textContent}"`);
      type($('#word-text'), 'táncolni | to dance | to sing | to run | danced | táncol\nkedvesem | my dear | your dear | his dear | my enemy | kedves\nmost | now | then | never | soon');
      const status = $('#song-status').textContent;
      if (!/6 lines · 5 translated/.test(status)) err(`UI: song editor status says "${status}"`);
      [...ed.querySelectorAll('button')].find((b) => b.textContent === 'Save').click();
      await sleep(20);
      if ($$('.song-row').length !== 1) err('UI: the saved song should be listed');
      else {
        $('.song-row .btn').click(); // Practise
        await sleep(20);
        const k = $('.kind') ? $('.kind').textContent : '';
        if (!/Teszt Elek – Próbadal/.test(k)) err(`UI: song practice showed "${k}"`);
        if (!$('.q-actions a')) err('UI: a song with a Spotify link should offer “Open in Spotify”');
        for (let i = 0; i < 6; i++) if (!(await answerAndNext(i))) err(`UI: song card ${i} did not have 4 options`);
        if ((stored().songs[0].words || []).length !== 3) err('UI: the song’s words were not saved');
        $$('.song-part button')[1].click(); // Words
        await sleep(20);
        const wk = $('.kind') ? $('.kind').textContent : '';
        if (!/· word/.test(wk)) err(`UI: Songs → Words showed "${wk}"`);
        if ($('.q-actions')) err('UI: word cards should not offer Spotify buttons');
        for (let i = 0; i < 3; i++) if (!(await answerAndNext(i))) err(`UI: song word card ${i} did not have 4 options`);
        const wordCards = Object.keys(stored().cards).filter((id) => /^song:w:/.test(id)).length;
        if (wordCards !== 3) err(`UI: expected the 3 song words practised, got ${wordCards}`);
        ui.steps.push(`song words ok · ${wordCards} words practised`);
        $$('.song-part button')[0].click(); // back to Lines for the rest of the test
        await sleep(20);
        ui.steps.push(`songs ok · ${stored().songs.length} song saved · ${Object.keys(stored().cards).filter((id) => id.startsWith('song:')).length} lines practised`);
      }
    }
  }

  // Bulk add: lyrics service stubbed — one found, one not found, one already saved, one badly written
  {
    const realFetch = w.fetch;
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
    w.fetch = async (url, init) => {
      const u = new URL(String(url), w.location.href);
      if (u.hostname !== 'lrclib.net') return realFetch(url, init);
      const t = u.searchParams.get('track_name');
      if (u.pathname.endsWith('/get') && t === 'Első dal')
        return json({ artistName: 'Teszt Elek', trackName: 'Első dal', instrumental: false, plainLyrics: null, syncedLyrics: '[00:01.00] Egy sor\n[00:03.50] Két sor' });
      return u.pathname.endsWith('/get') ? json({ message: 'not found' }, 404) : json([]);
    };
    try {
      const before = stored().songs.length;
      $('.mode.manage').click();
      await sleep(20);
      $('#bulk-open').click();
      await sleep(20);
      const ta = $('#bulk-text');
      ta.value = 'Teszt Elek – Első dal\nTeszt Elek - Nincs ilyen dal\nteszt elek – próbadal\ncsak egy cím';
      ta.dispatchEvent(new w.Event('input'));
      $('#bulk-go').click();
      for (let i = 0; i < 200 && $('#bulk-go') && $('#bulk-go').disabled; i++) await sleep(20);
      const ok = $$('.bulk-results li.ok').length;
      const bad = $$('.bulk-results li.bad').length;
      const songs = stored().songs;
      if (songs.length !== before + 1) err(`UI: bulk add should add exactly one new song, went from ${before} to ${songs.length}`);
      const added = songs.find((s) => s.title === 'Első dal');
      if (!added || added.lines.length !== 2 || added.lines[1].t !== 3500) err('UI: bulk-added song should keep its lyrics and timestamps');
      if (ok !== 2 || bad !== 2) err(`UI: bulk add results should be 2 ok (added, already there) and 2 failed, got ${ok} ok / ${bad} failed`);
      [...$$('.song-editor button')].find((b) => /Done/.test(b.textContent)).click();
      await sleep(20);
      const tr = $$('.song-row .btn').filter((b) => b.textContent === 'Translate').length;
      if (tr !== 1) err(`UI: an untranslated song should offer “Translate” (found ${tr})`);
      ui.steps.push(`bulk add ok · ${ok} ok, ${bad} failed · ${songs.length} songs`);
    } finally {
      w.fetch = realFetch;
    }
  }

  // Retire a word from its answer screen, restore it in Settings, retire one by searching
  $$('.sections button')[0].click();
  await sleep(20);
  let retiredId = null;
  for (let i = 0; i < 30 && !retiredId; i++) {
    const input = $('#answer-input');
    if (input) {
      input.value = 'xyz';
      input.dispatchEvent(new w.Event('input'));
      $('.type-row .btn').click();
    } else $$('.option')[0].click();
    await sleep(3);
    const r = $('.retire');
    if (r) {
      r.click();
      await sleep(10);
      retiredId = Object.keys(stored().retired)[0] || 'none';
    } else {
      $('.actions .next').click();
      await sleep(3);
    }
  }
  if (!retiredId || retiredId === 'none') err('UI: “Stop practising this word” did not retire the word');
  $$('.tab')[3].click();
  await sleep(30);
  const restore = $$('#retired-lists .rrow .btn');
  if (restore.length !== 1) err(`UI: Settings should list 1 retired word, found ${restore.length}`);
  else {
    restore[0].click();
    await sleep(10);
    if (Object.keys(stored().retired).length) err('UI: Restore should bring the word back');
  }
  const rs = $('.settings .search');
  rs.value = 'kutya';
  rs.dispatchEvent(new w.Event('input'));
  await sleep(10);
  const hit = $('#retired-lists .rrow .btn');
  if (!hit) err('UI: searching “kutya” under Retired words found nothing');
  else {
    hit.click();
    await sleep(10);
    if (Object.keys(stored().retired).length !== 1) err('UI: retiring from the search did not work');
  }
  if (!$$('.set-title').some((x) => /Spotify/.test(x.textContent))) err('UI: Settings should have a Spotify section');
  $$('.tab')[2].click();
  await sleep(30);
  $$('.seg-ctl button')[0].click();
  await sleep(20);
  const chip = $$('.fchip').find((b) => b.textContent === 'Retired');
  if (!chip) err('UI: Words should have a “Retired” filter');
  else {
    chip.click();
    await sleep(20);
    if ($$('.wrow').length !== 1) err(`UI: the Retired filter should show 1 word, shows ${$$('.wrow').length}`);
  }
  ui.steps.push(`retire ok · retired now: ${Object.keys(stored().retired).join(', ')}`);
  $$('.tab')[0].click();
  await sleep(30);

  const saved = JSON.parse(w.localStorage.getItem('szokincs:v1'));
  ui.steps.push(`saved state: ${Object.keys(saved.cards).length} cards met, ${saved.log.length} log entries, ${Object.keys(saved.mix).length} cards with remembered mix-ups`);
  if (ui.pageErrors.length) ui.pageErrors.forEach((e) => err(`UI page error: ${e}`));
  // Offline support: the service worker must install and cache every asset it lists.
  try {
    // Headless Chrome fast-forwards timers, but the worker downloads its files in real time,
    // so wait with real network round trips instead of a timeout.
    let reg = null;
    for (let i = 0; i < 300 && !reg; i++) {
      const r = await w.navigator.serviceWorker.getRegistration();
      if (r && r.active && r.active.state === 'activated') reg = r;
      else await fetch(`../manifest.webmanifest?wait=${i}`, { cache: 'no-store' }).catch(() => {});
    }
    if (!reg) {
      const r = await w.navigator.serviceWorker.getRegistration();
      const sw = r && (r.installing || r.waiting || r.active);
      let cacheOk = 'yes';
      try {
        await (await w.caches.open('probe')).put('/probe', new w.Response('x'));
        await w.caches.delete('probe');
      } catch (e) {
        cacheOk = `no (${e.name}: ${e.message})`;
      }
      err(`service worker never became ready (registration: ${r ? 'yes' : 'none'}, worker state: ${sw ? sw.state : 'none'}, cache storage works: ${cacheOk})`);
    }
    else {
      const swText = await (await fetch('../sw.js')).text();
      const listed = (swText.match(/'\.\/[^']*'/g) || []).length;
      const keys = await w.caches.keys();
      const mine = keys.find((k) => k.startsWith('szokincs-'));
      const cached = mine ? (await (await w.caches.open(mine)).keys()).length : 0;
      ui.steps.push(`service worker ready; cache ${mine} holds ${cached} files (sw.js lists ${listed})`);
      if (cached < listed) err(`offline cache incomplete: ${cached}/${listed}`);
    }
  } catch (e) {
    err(`service worker check failed: ${e}`);
  }
  try {
    const man = await (await fetch('../manifest.webmanifest')).json();
    for (const ic of man.icons) if (!(await fetch(`../${ic.src}`)).ok) err(`manifest icon missing: ${ic.src}`);
    ui.steps.push(`manifest ok: ${man.name}, ${man.icons.length} icons`);
  } catch (e) {
    err(`manifest check failed: ${e}`);
  }
  return ui;
}

// ---------------------------------------------------------------- Spotify line playback (fake Spotify, no account)
async function spotifyTest() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const realFetch = window.fetch;
  const track = '4uLU6hMCjMI75M1A2tKUQC';
  const results = [];
  localStorage.setItem('szokincs:spotify', JSON.stringify({ clientId: 'x'.repeat(32), access: 'tok', refresh: 'ref', expires: Date.now() + 3600e3 }));
  try {
    for (const honours of [false, true]) {
      // A fake Spotify app: it may ignore position_ms (the bug seen on a phone) and start at 0:00.
      const p = { playing: false, pos: 0, calls: [] };
      window.fetch = async (url, init = {}) => {
        const u = new URL(String(url));
        if (u.hostname !== 'api.spotify.com') return realFetch(url, init);
        const call = `${init.method || 'GET'} ${u.pathname}`;
        p.calls.push(call + (u.search ? u.search : ''));
        if (call === 'PUT /v1/me/player/play') {
          p.playing = true;
          p.pos = honours ? JSON.parse(init.body).position_ms : 0;
          return new Response(null, { status: 204 });
        }
        if (call === 'PUT /v1/me/player/seek') {
          p.pos = Number(u.searchParams.get('position_ms'));
          return new Response(null, { status: 204 });
        }
        if (call === 'PUT /v1/me/player/pause') {
          p.playing = false;
          p.pausedAt = Date.now();
          return new Response(null, { status: 204 });
        }
        if (call === 'GET /v1/me/player') return new Response(JSON.stringify({ is_playing: p.playing, progress_ms: p.pos, item: { id: track } }), { status: 200 });
        return new Response('{}', { status: 404 });
      };
      const t0 = Date.now();
      await playLine(track, 5100, 9800);
      const seeks = p.calls.filter((c) => c.startsWith('PUT /v1/me/player/seek'));
      if (!honours && (seeks.length !== 1 || !seeks[0].includes('position_ms=4700'))) err(`Spotify: a device that starts at 0:00 should be sent to 4.7 s, calls: ${p.calls.join(', ')}`);
      if (honours && seeks.length) err(`Spotify: no seek needed when the start position is honoured, calls: ${p.calls.join(', ')}`);
      await wait(8000);
      const played = p.pausedAt ? p.pausedAt - t0 : null;
      if (!played) err('Spotify: the line was never paused');
      else if (played < 5000 || played > 7500) err(`Spotify: line should play about 5.8 s (4.7 s → 10.5 s), paused after ${played} ms`);
      results.push(`${honours ? 'honours start' : 'ignores start'}: ${seeks.length} seek, paused after ${played} ms`);
    }
    return results.join(' · ');
  } finally {
    window.fetch = realFetch;
    localStorage.removeItem('szokincs:spotify');
  }
}
try {
  out.info.spotify = await spotifyTest();
} catch (e) {
  err(`Spotify test crashed: ${e && e.stack ? e.stack : e}`);
}

try {
  out.info.ui = await uiTest();
} catch (e) {
  err(`UI test crashed: ${e && e.stack ? e.stack : e}`);
}

out.ok = out.errors.length === 0;
document.getElementById('out').textContent = JSON.stringify(out, null, 1);
document.title = out.ok ? 'PASS' : 'FAIL';
