// Szókincs — Hungarian flashcards that hunt for your mistakes.

import { buildDeck, POS_LABEL } from './deck.js';
import * as S from './scheduler.js';
import { buildChoices, clearChoiceCache, setFallbackWords } from './choices.js';
import { loadState, saveState, freshState, normalizeState, requestPersistence, backupBlob } from './store.js';
import { h, dayKey, fmtHours, fold, showEn, norm } from './util.js';
import { checkTyped } from './check.js';
import { initSpeech, speak, speechSupported, hasHungarianVoice } from './speech.js';
import { buildSentenceDeck, sentenceProgress, buildSongDeck, parseSongText, songToText, mergeTimestamps, fetchLyrics, claudePrompt, applyNumberedAnswer, newSongId, songWordList, wordPrompt, lyricsWordPrompt, wordParts, parseWordText, wordsToText } from './sections.js';
import * as spotify from './spotify.js';
import { ICON } from './icons.js';

const APP_VERSION = '1.5.0';

const deck = buildDeck();
if (deck.problems.length) console.warn('Deck problems:', deck.problems);
setFallbackWords(deck.words);

let state = loadState();
let persistAsked = false;

// Three study sections, each with its own cards and session (cooldowns, "try again" queue…).
const vocabOpen = (st) => S.levelProgress(deck, st.cards, st.levelFloor, st.retired).open;
const sentDeck = buildSentenceDeck();
sentDeck.vocabOpen = vocabOpen;
let songDeck = buildSongDeck(state.songs);
let songWordDeck = buildSongDeck(state.songs, null, 'words');
const sessions = { cards: S.newSession('smart'), sentences: S.newSession('smart'), songs: S.newSession('smart'), songwords: S.newSession('smart') };

const root = document.getElementById('app');
const toastEl = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });

const TABS = [
  ['study', 'Study', ICON.cards],
  ['stats', 'Progress', ICON.chart],
  ['words', 'Words', ICON.book],
  ['settings', 'Settings', ICON.sliders],
];

const MODES = [
  ['smart', 'Smart mix'],
  ['mistakes', 'Mistakes'],
  ['words', 'Words'],
  ['grammar', 'Grammar'],
];

const SECTIONS = [
  ['cards', 'Cards'],
  ['sentences', 'Sentences'],
  ['songs', 'Songs'],
];

function savedSection() {
  try {
    const s = localStorage.getItem('szokincs:section');
    return SECTIONS.some(([k]) => k === s) ? s : 'cards';
  } catch (e) {
    return 'cards';
  }
}

const ui = {
  tab: tabFromHash(),
  section: savedSection(), // cards | sentences | songs
  songView: 'practice', // practice | library | edit
  songFilter: null, // practise one song only
  songPart: 'lines', // lines | words
  songEdit: null, // the song being edited
  pick: null, // { card, reason }
  options: [], // multiple-choice options for the current card
  choice: -1, // index of the option you tapped
  answered: false,
  lastGrade: 0, // 0 missed, 1 got it, 2 too easy
  typed: '',
  result: null, // typed-answer check result
  undo: null, // snapshot of the last answer (for Undo, "Too easy" and "I guessed")
  enter: true,
  words: { q: '', filter: 'all', view: 'words', limit: 80, open: null, openSkill: null },
  retireQ: '', // Settings → Retired words search
};

// ---------------------------------------------------------------- helpers

function tabFromHash() {
  const t = location.hash.replace('#', '');
  return TABS.some(([k]) => k === t) ? t : 'study';
}

const todayStats = () => state.days[dayKey()] || [0, 0, 0];
const isTyping = (card) => state.settings.answerMode === 'type' && !!card.answers;

function streak() {
  let n = 0;
  const d = new Date();
  if (!(state.days[dayKey(d)] || [0])[0]) d.setDate(d.getDate() - 1);
  while ((state.days[dayKey(d)] || [0])[0] > 0) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

let toastTimer = 0;
function toast(msg, action) {
  toastEl.replaceChildren(h('span', {}, msg), action ? h('button', { class: 'toast-btn', onClick: action.fn }, action.label) : null);
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), action ? 10000 : 4000);
}

function speakBtn(text) {
  if (state.settings.speech === 'off' || !speechSupported()) return null;
  return h('button', {
    class: 'speak',
    type: 'button',
    'aria-label': 'Pronounce',
    html: ICON.speaker,
    onClick: (e) => {
      e.stopPropagation();
      speak(text);
    },
  });
}

function autoSpeak(text) {
  if (state.settings.speech === 'auto') speak(text);
}

function focusInput() {
  const el = document.getElementById('answer-input');
  if (el && !ui.answered) el.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- study logic

const ses = () => (ui.section === 'songs' && ui.songPart === 'words' ? sessions.songwords : sessions[ui.section]);

/** The cards the current section draws from. */
function activeDeck() {
  if (ui.section === 'sentences') return sentDeck;
  if (ui.section === 'songs') {
    const part = ui.songPart === 'words' ? 'words' : 'lines';
    if (ui.songFilter) return buildSongDeck(state.songs, ui.songFilter, part);
    return part === 'words' ? songWordDeck : songDeck;
  }
  return deck;
}

/** Where a card's wrong options come from. */
const choiceDeck = (card) => (card.kind === 'song' ? (card.part === 'word' ? songWordDeck : songDeck) : card.kind === 'sentence' ? sentDeck : deck);

function rebuildSongs() {
  songDeck = buildSongDeck(state.songs);
  songWordDeck = buildSongDeck(state.songs, null, 'words');
  clearChoiceCache('song:');
  sessions.songs = S.newSession('smart');
  sessions.songwords = S.newSession('smart');
  if (ui.section === 'songs') ui.pick = null;
}

function nextCard() {
  ui.pick = S.choose(activeDeck(), state, ses(), Date.now());
  ui.answered = false;
  ui.choice = -1;
  ui.lastGrade = 0;
  ui.typed = '';
  ui.result = null;
  ui.enter = true;
  ui.options = ui.pick && !isTyping(ui.pick.card) ? buildChoices(ui.pick.card, choiceDeck(ui.pick.card), state) : [];
  if (ui.pick && ui.pick.card.q.lang === 'hu') autoSpeak(ui.pick.card.q.text);
}

function snapshot(card) {
  const dk = dayKey();
  return {
    pick: ui.pick,
    section: ui.section,
    prev: state.cards[card.id] ? { ...state.cards[card.id] } : null,
    day: state.days[dk] ? [...state.days[dk]] : null,
    dk,
    ses: structuredClone(ses()),
    mix: state.mix[card.id] ? { ...state.mix[card.id] } : null,
  };
}

function restore(u) {
  const id = u.pick.card.id;
  if (u.prev) state.cards[id] = u.prev;
  else delete state.cards[id];
  if (u.day) state.days[u.dk] = u.day;
  else delete state.days[u.dk];
  const last = state.log[state.log.length - 1];
  if (last && last[1] === id) state.log.pop();
  if (u.mix) state.mix[id] = u.mix;
  else delete state.mix[id];
  sessions[u.section] = structuredClone(u.ses);
}

function apply(card, g, wrongOption) {
  const t = Date.now();
  const prev = state.cards[card.id];
  state.cards[card.id] = S.gradeCard(prev, g, t, card.prior, !isTyping(card));
  state.log.push([t, card.id, g, prev ? 0 : 1]);
  const dk = dayKey(t);
  const day = state.days[dk] ? [...state.days[dk]] : [0, 0, 0];
  day[0]++;
  if (g > 0) day[1]++;
  if (!prev) day[2]++;
  state.days[dk] = day;
  S.afterAnswer(ses(), state, card, g, Math.random, ui.pick && ui.pick.reason ? ui.pick.reason.type : '');
  if (wrongOption) S.noteMixUp(ses(), state, card, wrongOption);
  ui.lastGrade = g;
  if (!saveState(state)) toast('Could not save progress — is storage full?');
  return day;
}

/** Grade the current card right away (so nothing is lost if the app closes). */
function record(g, wrongOption) {
  const card = ui.pick.card;
  const before = vocabOpen(state);
  ui.undo = snapshot(card);
  const day = apply(card, g, wrongOption);
  if (!persistAsked) {
    persistAsked = true;
    requestPersistence();
  }
  const after = vocabOpen(state);
  const L = S.LEVELS.find((x) => x.level === after);
  if (after > before && L) toast(`Level ${after} · ${L.name} unlocked — harder words are on the way!`);
  else if (day[0] === Number(state.settings.goal)) toast(`Daily goal reached: ${day[0]} cards! Keep going if you like.`);
}

/** Change the grade of the answer just given ("Too easy", "I guessed", "I was right"). */
function amend(g) {
  const u = ui.undo;
  if (!u) return;
  restore(u);
  apply(u.pick.card, g, null);
}

function pickOption(i) {
  const o = ui.options[i];
  if (!ui.pick || !o) return;
  if (ui.answered) {
    if (o.lang === 'hu' && state.settings.speech !== 'off') speak(o.text); // tap an option afterwards to hear it
    return;
  }
  ui.choice = i;
  ui.answered = true;
  record(o.correct ? 1 : 0, o.correct ? null : o);
  if (ui.pick.card.a.lang === 'hu') autoSpeak(ui.pick.card.a.text);
  render();
}

function next() {
  if (!ui.answered) return;
  nextCard();
  render();
  focusInput();
}

function amendAndNext(g) {
  amend(g);
  next();
}

function undo() {
  const u = ui.undo;
  if (!u) return;
  restore(u);
  saveState(state);
  ui.pick = u.pick;
  ui.answered = false;
  ui.choice = -1;
  ui.result = null;
  ui.typed = '';
  ui.enter = false;
  ui.section = u.section;
  ui.options = isTyping(u.pick.card) ? [] : buildChoices(u.pick.card, choiceDeck(u.pick.card), state);
  ui.undo = null;
  render();
  focusInput();
}

function submitTyped() {
  if (!ui.pick || ui.answered) return;
  const res = checkTyped(ui.typed, ui.pick.card, deck);
  if (res.kind === 'empty') return giveUp();
  ui.result = res;
  ui.answered = true;
  record(res.ok ? 1 : 0, null);
  if (ui.pick.card.a.lang === 'hu') autoSpeak(ui.pick.card.a.text);
  render();
}

function giveUp() {
  if (!ui.pick || ui.answered) return;
  ui.result = { ok: false, kind: 'gaveup', typed: '' };
  ui.answered = true;
  record(0, null);
  render();
}

function setMode(k) {
  if (sessions.cards.mode === k) return;
  sessions.cards = S.newSession(k);
  ui.undo = null;
  nextCard();
  render();
  focusInput();
}

function setSection(k) {
  if (ui.section === k) return;
  ui.section = k;
  ui.pick = null;
  ui.undo = null;
  ui.songView = 'practice';
  try {
    localStorage.setItem('szokincs:section', k);
  } catch (e) {
    /* ignore */
  }
  render();
  focusInput();
}

// ---------------------------------------------------------------- retired words

function retireWord(id, on = true) {
  state.retired = state.retired || {};
  if (on) state.retired[id] = Date.now();
  else delete state.retired[id];
  saveState(state);
  // Don't leave an unanswered card of a word you just retired on the study screen.
  if (on && !ui.answered && ui.pick && ui.pick.card.word && ui.pick.card.word.id === id) ui.pick = null;
}

/** "Stop practising this word" from the answer screen. */
function retireCurrent() {
  const w = ui.pick && ui.pick.card.word;
  if (!w) return;
  retireWord(w.id);
  toast(`“${w.hu}” retired — restore it any time in Settings → Retired words.`, { label: 'Undo', fn: () => (retireWord(w.id, false), render()) });
  next();
}

function insertChar(input, ch) {
  const s = input.selectionStart ?? input.value.length;
  const e = input.selectionEnd ?? input.value.length;
  input.value = input.value.slice(0, s) + ch + input.value.slice(e);
  input.setSelectionRange(s + 1, s + 1);
  ui.typed = input.value;
  input.focus();
}

// ---------------------------------------------------------------- study view

const REASONS = {
  new: ['new', 'New'],
  retry: ['warn', 'Try again'],
  confuse: ['info', 'Mix-up alert'],
  tough: ['bad', null],
  missed: ['warn', 'Missed last time'],
  stale: ['muted', null],
  fading: ['muted', 'Fading'],
  review: ['muted', 'Review'],
};

function reasonPill(reason) {
  if (!reason) return null;
  const [cls, label] = REASONS[reason.type] || REASONS.review;
  const text = reason.type === 'tough' ? `Missed ${reason.misses}×` : reason.type === 'stale' ? `Last seen ${reason.days} days ago` : label;
  return h('span', { class: `pill ${cls}` }, text);
}

function sectionBar() {
  return h(
    'div',
    { class: 'seg-ctl sections' },
    SECTIONS.map(([k, label]) => h('button', { class: ui.section === k ? 'on' : '', onClick: () => setSection(k), 'aria-pressed': String(ui.section === k) }, label)),
  );
}

function studyView() {
  const wrap = h('section', { class: 'study' }, sectionBar());
  if (ui.section === 'songs' && (ui.songView !== 'practice' || !state.songs.length)) {
    wrap.append(songAdmin());
    return wrap;
  }
  if (!ui.pick) nextCard();
  wrap.append(ui.section === 'cards' ? modeBar() : ui.section === 'songs' ? songBar() : sentenceBar());
  if (!ui.pick) {
    wrap.append(emptyView());
    return wrap;
  }
  const { card, reason } = ui.pick;
  const typing = isTyping(card);
  wrap.append(promptCard(card, reason));
  if (!typing) wrap.append(optionList());
  else if (!ui.answered) wrap.append(typeArea());
  if (ui.answered) wrap.append(detailsPanel(card, reason), nextBar(typing));
  return wrap;
}

function modeBar() {
  const mode = sessions.cards.mode;
  return h(
    'div',
    { class: 'modes' },
    MODES.map(([k, label]) => h('button', { class: `mode ${mode === k ? 'on' : ''}`, onClick: () => setMode(k), 'aria-pressed': String(mode === k) }, label)),
  );
}

function sentenceBar() {
  const { levels, open } = sentenceProgress(sentDeck, state);
  const avail = levels.filter((l) => l.level <= open);
  const met = avail.reduce((a, l) => a + l.met, 0);
  const total = avail.reduce((a, l) => a + l.total, 0);
  return h('div', { class: 'section-info' }, `Pick a correct Hungarian sentence (sometimes two are) · ${open > 1 ? `levels 1–${open}` : 'level 1'} · ${met}/${total} met`);
}

function songBar() {
  const chip = (id, label) =>
    h(
      'button',
      {
        class: `mode ${ui.songFilter === id ? 'on' : ''}`,
        onClick: () => {
          ui.songFilter = id;
          sessions.songs = S.newSession('smart');
          sessions.songwords = S.newSession('smart');
          ui.pick = null;
          render();
        },
      },
      label,
    );
  const part = (k, label) =>
    h(
      'button',
      {
        class: ui.songPart === k ? 'on' : '',
        onClick: () => {
          if (ui.songPart === k) return;
          ui.songPart = k;
          ui.pick = null;
          render();
        },
      },
      label,
    );
  return h(
    'div',
    { class: 'song-bar' },
    h('div', { class: 'seg-ctl song-part' }, part('lines', 'Lines'), part('words', 'Words')),
    songModes(chip),
  );
}

function songModes(chip) {
  return h(
    'div',
    { class: 'modes' },
    chip(null, 'All songs'),
    state.songs.map((s) => chip(s.id, s.title || 'Untitled')),
    h(
      'button',
      {
        class: 'mode manage',
        onClick: () => {
          ui.songView = 'library';
          render();
        },
      },
      'Manage songs',
    ),
  );
}

function emptyView() {
  let msg;
  if (ui.section === 'songs' && ui.songPart === 'words')
    msg = ['No song words yet.', 'Open “Manage songs”, choose a song (Edit), and under Words tap “Copy word prompt”, then “Paste words”.'];
  else if (ui.section === 'songs') msg = ['No translated lines yet.', 'Open “Manage songs”, then add English translations to a song’s lines.'];
  else if (ui.section === 'sentences') msg = ['You’ve met every open sentence.', 'More open up as these become familiar and as your word levels grow. Your reviews will come back here.'];
  else if (sessions.cards.mode === 'mistakes') msg = ['No mistakes to drill yet.', 'Switch to Smart mix and go make some — that’s how this works.'];
  else msg = ['Nothing to show right now.', 'New material unlocks as you master what you’ve met. Try Smart mix or check Progress → Levels.'];
  return h('div', { class: 'empty card' }, h('h2', {}, msg[0]), h('p', {}, msg[1]));
}

// ---------------------------------------------------------------- songs: library and editor

function songAdmin() {
  if (ui.songView === 'bulk') return bulkAdd();
  return ui.songView === 'edit' && ui.songEdit ? songEditor() : songLibrary();
}

// ---- adding several songs at once: "Artist – Title" per line, lyrics looked up one by one

/** "Halott Pénz – Valami van a levegőben" → { artist, title }; also accepts -, —, | or a tab. */
function parseSongRef(line) {
  const m = /^(.+?)\s*(?:\s[-–—|]\s|\t)\s*(.+)$/.exec(line.trim());
  return m && m[1].trim() && m[2].trim() ? { artist: m[1].trim(), title: m[2].trim() } : null;
}

const sameSong = (a, b) => norm(a.artist) === norm(b.artist) && norm(a.title) === norm(b.title);

function openBulk() {
  ui.bulk = ui.bulk && !ui.bulk.running ? { ...ui.bulk, rows: [] } : ui.bulk || { text: '', rows: [], running: false };
  ui.songView = 'bulk';
  render();
}

async function runBulk() {
  const B = ui.bulk;
  if (B.running) return;
  const lines = B.text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return toast('Write one song per line, like: Halott Pénz – Valami van a levegőben');
  B.running = true;
  B.rows = lines.map((line) => ({ line, status: 'waiting…', ok: null }));
  render();
  let added = 0;
  for (const row of B.rows) {
    const ref = parseSongRef(row.line);
    if (!ref) {
      Object.assign(row, { status: 'write it as Artist – Title', ok: false });
    } else if (state.songs.some((s) => sameSong(s, ref))) {
      Object.assign(row, { status: 'already in your songs', ok: true });
    } else {
      row.status = 'looking up…';
      if (ui.songView === 'bulk') render();
      try {
        const res = await fetchLyrics(ref.artist, ref.title);
        if (!res || !res.lines.length) Object.assign(row, { status: 'not found — check the spelling, or add it on its own', ok: false });
        else {
          const song = { id: newSongId(), title: res.title || ref.title, artist: res.artist || ref.artist, spotify: '', lines: res.lines };
          if (state.songs.some((s) => sameSong(s, song))) Object.assign(row, { status: 'already in your songs', ok: true });
          else {
            state.songs.push(song);
            saveState(state);
            added++;
            Object.assign(row, { status: `added · ${res.lines.length} lines${res.synced ? ' with timestamps' : ''}`, ok: true });
          }
        }
      } catch (e) {
        Object.assign(row, { status: 'couldn’t reach the lyrics service — are you online?', ok: false });
      }
    }
    if (ui.songView === 'bulk') render();
  }
  B.running = false;
  if (added) rebuildSongs();
  render();
  toast(added ? `Added ${added} song${added > 1 ? 's' : ''}. Next: tap “Translate” on each one.` : 'No new songs added.');
}

function bulkAdd() {
  const B = ui.bulk;
  const done = !B.running && B.rows.length > 0;
  return h(
    'div',
    { class: 'song-editor' },
    h('h2', {}, 'Add several songs'),
    h(
      'p',
      { class: 'fine' },
      'One song per line, as Artist – Title. The app looks each one up on LRCLIB and saves the lyrics on this phone. Afterwards, tap “Translate” on each song to add the English (Copy for Claude → Paste answer).',
    ),
    h('textarea', {
      class: 'lyrics bulk',
      id: 'bulk-text',
      rows: '8',
      spellcheck: 'false',
      placeholder: 'Halott Pénz – Valami van a levegőben\nWellHello – …',
      value: B.text,
      disabled: B.running,
      onInput: (e) => (B.text = e.target.value),
    }),
    B.rows.length
      ? h(
          'ul',
          { class: 'bulk-results' },
          B.rows.map((r) => h('li', { class: r.ok === true ? 'ok' : r.ok === false ? 'bad' : '' }, h('b', {}, r.line), h('span', {}, r.status))),
        )
      : null,
    h(
      'div',
      { class: 'btn-row' },
      h('button', { class: 'btn primary', id: 'bulk-go', disabled: B.running, onClick: runBulk }, B.running ? 'Looking up…' : done ? 'Try again' : 'Find & add all'),
      h(
        'button',
        {
          class: 'btn ghost',
          disabled: B.running,
          onClick: () => {
            ui.songView = 'library';
            render();
          },
        },
        done ? 'Done' : 'Cancel',
      ),
    ),
  );
}

function practiseSong(id) {
  ui.songFilter = id;
  sessions.songs = S.newSession('smart');
  sessions.songwords = S.newSession('smart');
  ui.songView = 'practice';
  ui.pick = null;
  render();
}

function songLibrary() {
  const list = state.songs;
  return h(
    'div',
    { class: 'songs' },
    h(
      'div',
      { class: 'songs-head' },
      h('h2', {}, 'Your songs'),
      songDeck.cards.length || songWordDeck.cards.length ? h('button', { class: 'btn ghost small', onClick: () => practiseSong(null) }, 'Practise all →') : null,
    ),
    list.length
      ? null
      : h(
          'p',
          { class: 'fine' },
          'Add songs you love and practise understanding their lines: each line comes with four English translations, one of them right. Lyrics are looked up and kept on this phone only.',
        ),
    h(
      'ul',
      { class: 'song-list' },
      list.map((s) => {
        const translated = s.lines.filter((l) => l.en).length;
        const met = [...songDeck.cards, ...songWordDeck.cards].filter((c) => (c.songs || [c.song]).some((x) => x.id === s.id) && state.cards[c.id]).length;
        const playable = s.spotify && s.lines.some((l) => l.t != null);
        return h(
          'li',
          { class: 'song-row' },
          h(
            'div',
            { class: 'song-main' },
            h('b', {}, s.title || 'Untitled'),
            h('div', { class: 'muted' }, s.artist || ''),
            h('div', { class: 'fine' }, `${translated}/${s.lines.length} lines translated · ${(s.words || []).length} words · ${met} practised${playable ? ' · ▶ Spotify' : ''}`),
          ),
          h(
            'div',
            { class: 'song-btns' },
            translated || (s.words || []).length ? h('button', { class: 'btn ghost small', onClick: () => practiseSong(s.id) }, 'Practise') : null,
            h('button', { class: `btn ${translated ? 'ghost' : 'primary'} small`, onClick: () => openEditor(s) }, translated ? 'Edit' : 'Translate'),
          ),
        );
      }),
    ),
    h('button', { class: 'btn primary big', onClick: () => openEditor(null) }, '+ Add a song'),
    h('button', { class: 'btn ghost', id: 'bulk-open', onClick: openBulk }, '+ Add several songs at once'),
  );
}

function openEditor(song) {
  ui.songEdit = song
    ? { id: song.id, title: song.title, artist: song.artist, link: song.spotify ? spotify.trackUrl(song.spotify) : '', text: songToText(song.lines), words: wordsToText(song.words) }
    : { id: null, title: '', artist: '', link: '', text: '', words: '' };
  ui.songView = 'edit';
  render();
}

function songStatus(text) {
  const lines = parseSongText(text);
  if (!lines.length) return 'No lines yet.';
  const tr = lines.filter((l) => l.en).length;
  const wrong = lines.filter((l) => l.wrong.length >= 3).length;
  const timed = lines.filter((l) => l.t != null).length;
  return `${lines.length} lines · ${tr} translated · ${wrong} with wrong translations · ${timed} with timestamps`;
}

function setEditorText(text, status) {
  ui.songEdit.text = text;
  const ta = document.getElementById('song-text');
  if (ta) ta.value = text;
  const st = document.getElementById('song-status');
  if (st) st.textContent = status || songStatus(text);
  refreshWords();
}

async function findLyrics() {
  const E = ui.songEdit;
  if (!E.artist.trim() || !E.title.trim()) return toast('Enter the artist and the song title first.');
  setEditorText(E.text, 'Searching for the lyrics…');
  try {
    const res = await fetchLyrics(E.artist, E.title);
    if (!res || !res.lines.length) return setEditorText(E.text, 'No lyrics found — check the spelling, or paste them in yourself.');
    if (E.text.trim() && !confirm('Replace what’s in the box with the lyrics found online?')) return setEditorText(E.text);
    setEditorText(songToText(res.lines), `Found ${res.lines.length} lines${res.synced ? ' with timestamps' : ''}. Next: tap “Copy for Claude”.`);
  } catch (e) {
    setEditorText(E.text, 'Couldn’t reach the lyrics service — are you online?');
  }
}

async function copyPrompt() {
  const E = ui.songEdit;
  const lines = parseSongText(E.text);
  if (!lines.length) return toast('Add the lyrics first.');
  try {
    await navigator.clipboard.writeText(claudePrompt(E, lines));
    toast('Prompt copied. Paste it into Claude, copy its answer, then tap “Paste answer”.');
  } catch (e) {
    toast('Couldn’t copy automatically — try again.');
  }
}

async function pasteAnswer() {
  try {
    const t = await navigator.clipboard.readText();
    if (!t.trim()) return toast('The clipboard is empty.');
    const E = ui.songEdit;
    const r = applyNumberedAnswer(E.text, t);
    if (r) {
      const gap = r.answered < r.expected ? ` Claude answered ${r.answered} of ${r.expected} lines — the rest stay untranslated.` : '';
      setEditorText(r.text, `Filled in ${r.filled} of ${r.total} lines.${gap} Check them if you like, then Save.`);
      return toast(gap ? 'Pasted, but some lines are missing.' : 'Pasted. Check the line counts, then Save.');
    }
    // Not a numbered answer: treat it as a whole song text (e.g. lyrics with translations written by hand).
    setEditorText(mergeTimestamps(t.trim(), E.text));
    toast('Pasted. Check the line counts, then Save.');
  } catch (e) {
    toast('Long-press inside the box and choose Paste instead.');
  }
}

function songWordStatus(E) {
  const have = parseWordText(E.words || '');
  const all = songWordList(parseSongText(E.text));
  if (!all.length) return 'Add the lyrics first — the word list comes from them.';
  return `${all.length} different words in the lyrics · ${have.length} with meanings · ${have.filter((w) => w.wrong.length >= 3).length} with wrong options`;
}

/** The word-list fallback: one button per part (long songs are split so no answer gets cut short). */
function wordPartButtons(E) {
  const parts = wordParts(songWordList(parseSongText(E.text)));
  if (!parts.length) return [];
  return parts.map((p, i) =>
    h('button', { class: 'btn ghost small', onClick: () => copyWordPrompt('list', i) }, parts.length > 1 ? `Word list ${i + 1} of ${parts.length}` : 'Word list only'),
  );
}

/** Updates the word status line and the part buttons after the lyrics or words change. */
function refreshWords(status) {
  const E = ui.songEdit;
  if (!E) return;
  const st = document.getElementById('word-status');
  if (st) st.textContent = status || songWordStatus(E);
  const row = document.getElementById('word-parts');
  if (row) row.replaceChildren(...wordPartButtons(E));
}

function setWordText(text, status) {
  const E = ui.songEdit;
  E.words = text;
  const ta = document.getElementById('word-text');
  if (ta) ta.value = text;
  refreshWords(status);
}

/** kind 'lyrics': the lyrics, and the model picks the words. kind 'list': part i of the word list only. */
async function copyWordPrompt(kind = 'lyrics', i = 0) {
  const E = ui.songEdit;
  const lines = parseSongText(E.text);
  const words = songWordList(lines);
  if (!words.length) return toast('Add the lyrics first — the words come from them.');
  const parts = wordParts(words);
  const text = kind === 'lyrics' ? lyricsWordPrompt(E, lines) : wordPrompt(E, parts[i], i + 1, parts.length);
  try {
    await navigator.clipboard.writeText(text);
    toast(
      kind === 'lyrics'
        ? 'Word prompt copied. Paste it into the chat, copy the answer, then tap “Paste words”.'
        : `Word list ${parts.length > 1 ? `${i + 1} of ${parts.length} ` : ''}copied (${parts[i].length} words). Paste it into the chat, copy the answer, then tap “Paste words”.`,
    );
  } catch (e) {
    toast('Couldn’t copy automatically — try again.');
  }
}

async function pasteWords() {
  try {
    const t = await navigator.clipboard.readText();
    const words = parseWordText(t);
    if (!words.length) return toast('That doesn’t look like a word list (word | meaning | wrong | wrong | wrong | dictionary form).');
    // Merge: new meanings replace old ones for the same word, other words stay.
    const E = ui.songEdit;
    const byWord = new Map(parseWordText(E.words || '').map((w) => [norm(w.hu), w]));
    for (const w of words) byWord.set(norm(w.hu), w);
    setWordText(wordsToText([...byWord.values()]));
    toast(`Pasted ${words.length} words. Save when you’re done.`);
  } catch (e) {
    toast('Long-press inside the Words box and choose Paste instead.');
  }
}

function saveSong() {
  const E = ui.songEdit;
  const lines = parseSongText(E.text);
  if (!E.title.trim()) return toast('Give the song a title.');
  if (!lines.length) return toast('Add the lyrics first.');
  const track = spotify.parseTrackId(E.link);
  if (E.link.trim() && !track) return toast('That isn’t a Spotify song link. In Spotify: ⋯ → Share → Copy link (it contains /track/).');
  const song = { id: E.id || newSongId(), title: E.title.trim(), artist: E.artist.trim(), spotify: track, lines, words: parseWordText(E.words || '') };
  const i = state.songs.findIndex((s) => s.id === song.id);
  if (i >= 0) state.songs[i] = song;
  else state.songs.push(song);
  saveState(state);
  rebuildSongs();
  ui.songView = 'library';
  ui.songEdit = null;
  render();
  const tr = lines.filter((l) => l.en).length;
  const nw = song.words.length;
  toast(tr || nw ? `Saved — ${tr} lines${nw ? ` and ${nw} words` : ''} ready to practise.` : 'Saved. Add translations to practise it.');
}

function deleteSong() {
  const E = ui.songEdit;
  if (!E.id || !confirm('Delete this song and its practice history?')) return;
  state.songs = state.songs.filter((s) => s.id !== E.id);
  for (const id of Object.keys(state.cards)) if (id.startsWith(`song:${E.id}:`)) delete state.cards[id];
  if (ui.songFilter === E.id) ui.songFilter = null;
  saveState(state);
  rebuildSongs();
  ui.songView = 'library';
  ui.songEdit = null;
  render();
}

function songEditor() {
  const E = ui.songEdit;
  const field = (key, label, placeholder) =>
    h('label', { class: 'field' }, h('span', {}, label), h('input', { class: 'text-input', value: E[key], placeholder, onInput: (e) => (E[key] = e.target.value) }));
  const ta = h('textarea', {
    class: 'lyrics',
    id: 'song-text',
    rows: '12',
    spellcheck: 'false',
    lang: 'hu',
    placeholder: '[00:12.34] Hungarian line | English translation | wrong | wrong | wrong',
    value: E.text,
    onInput: (e) => {
      E.text = e.target.value;
      const st = document.getElementById('song-status');
      if (st) st.textContent = songStatus(E.text);
      refreshWords();
    },
  });
  return h(
    'div',
    { class: 'song-editor' },
    h('h2', {}, E.id ? 'Edit song' : 'Add a song'),
    field('artist', 'Artist', 'e.g. Halott Pénz'),
    field('title', 'Song title', ''),
    h(
      'ol',
      { class: 'fine steps' },
      h('li', {}, h('b', {}, 'Find lyrics online'), ' (or paste them into the box yourself).'),
      h('li', {}, h('b', {}, 'Copy for Claude'), ', paste it into the Claude app, then copy the code block in Claude’s answer (its Copy button).'),
      h('li', {}, h('b', {}, 'Paste answer'), ' — every line then reads: Hungarian | English | three wrong translations.'),
    ),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn ghost', onClick: findLyrics }, 'Find lyrics online')),
    ta,
    h('div', { class: 'fine', id: 'song-status' }, songStatus(E.text)),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn ghost', onClick: copyPrompt }, 'Copy for Claude'), h('button', { class: 'btn ghost', onClick: pasteAnswer }, 'Paste answer')),
    h('h3', { class: 'editor-sub' }, 'Words (optional)'),
    h(
      'p',
      { class: 'fine' },
      'Practise the song’s words one by one (Songs → Words). ',
      h('b', {}, 'Copy word prompt'),
      ' sends the lyrics and lets the model pick the words worth learning; copy its answer and tap ',
      h('b', {}, 'Paste words'),
      '. Each line reads: word | meaning | three wrong meanings | dictionary form. If a model won’t take lyrics, use the word list buttons instead — they contain only single words, split into parts for long songs.',
    ),
    h('textarea', {
      class: 'lyrics words',
      id: 'word-text',
      rows: '6',
      spellcheck: 'false',
      lang: 'hu',
      placeholder: 'vinnélek | I would take you | you would take me | I took you | I will take you | visz',
      value: E.words || '',
      onInput: (e) => {
        E.words = e.target.value;
        refreshWords();
      },
    }),
    h('div', { class: 'fine', id: 'word-status' }, songWordStatus(E)),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn ghost', onClick: () => copyWordPrompt('lyrics') }, 'Copy word prompt'), h('button', { class: 'btn ghost', onClick: pasteWords }, 'Paste words')),
    h('div', { class: 'btn-row', id: 'word-parts' }, wordPartButtons(E)),
    field('link', 'Spotify link (optional)', 'In Spotify: ⋯ → Share → Copy link'),
    h(
      'div',
      { class: 'btn-row' },
      h('button', { class: 'btn primary', onClick: saveSong }, 'Save'),
      h(
        'button',
        {
          class: 'btn ghost',
          onClick: () => {
            ui.songView = 'library';
            ui.songEdit = null;
            render();
          },
        },
        'Cancel',
      ),
      E.id ? h('button', { class: 'btn danger-ghost', onClick: deleteSong }, 'Delete') : null,
    ),
  );
}

async function playLine(card, btn) {
  const a = card.audio;
  if (!a) return;
  btn.disabled = true;
  btn.textContent = 'Playing…';
  try {
    await spotify.playLine(a.track, a.start, a.end);
  } catch (e) {
    toast(e.message || 'Spotify couldn’t play that line.');
  }
  setTimeout(() => {
    btn.disabled = false;
    btn.textContent = '▶ Play line';
  }, 1500);
}

/** Song cards: hear the line through Spotify, or at least open the song. */
function songActions(card) {
  if (card.kind !== 'song' || card.part === 'word' || !card.song.spotify) return null;
  const btns = [];
  if (card.audio && spotify.isConnected()) {
    const b = h('button', { class: 'btn ghost small', type: 'button', onClick: (e) => playLine(card, e.currentTarget) }, '▶ Play line');
    btns.push(b);
  }
  btns.push(h('a', { class: 'btn ghost small', href: spotify.trackUrl(card.song.spotify), target: '_blank', rel: 'noopener' }, 'Open in Spotify'));
  return h('div', { class: 'q-actions' }, btns);
}

function promptCard(card, reason) {
  const q = card.q;
  const el = h(
    'article',
    { class: `card prompt-card ${ui.enter ? 'enter' : ''}` },
    h('div', { class: 'card-top' }, h('span', { class: 'kind' }, card.label), reasonPill(reason)),
    h(
      'div',
      { class: 'prompt' },
      h('div', { class: `q-text ${q.text.length > 48 ? 'long xlong' : q.text.length > 24 ? 'long' : ''}`, lang: q.lang }, q.text, q.lang === 'hu' ? speakBtn(q.text) : null),
      q.chips ? h('div', { class: 'chips' }, q.chips.map((c) => h('span', { class: 'chip' }, c))) : null,
      q.cue ? h('div', { class: 'q-cue' }, q.cue) : null,
      q.hint ? h('div', { class: 'q-hint' }, q.hint) : null,
      songActions(card),
    ),
  );
  ui.enter = false;
  return el;
}

function optionList() {
  return h(
    'div',
    { class: `options ${ui.answered ? 'done' : ''}` },
    ui.options.map((o, i) => {
      const st = !ui.answered ? '' : o.correct ? 'right' : i === ui.choice ? 'wrong' : 'other';
      const several = ui.options.filter((x) => x.correct).length > 1;
      // Right options can carry a note too (sentences with two right orders: what each one stresses).
      const choseRight = ui.options[ui.choice] && ui.options[ui.choice].correct;
      const rightNote = o.correct && (several || o.gloss) ? `✓ ${several && choseRight && i !== ui.choice ? 'also right' : 'right'}${o.gloss ? ` — ${o.gloss}` : ''}` : '';
      const gloss = !ui.answered ? '' : o.correct ? rightNote : o.wrong ? `✗ ${o.why || 'incorrect'}` : o.gloss ? `= ${o.gloss}` : '';
      const mark = !ui.answered ? String(i + 1) : o.correct ? h('span', { html: ICON.check }) : i === ui.choice ? h('span', { html: ICON.cross }) : String(i + 1);
      return h(
        'button',
        { class: `option ${st}`, type: 'button', onClick: () => pickOption(i) },
        h('span', { class: 'opt-key' }, mark),
        h(
          'span',
          { class: 'opt-body' },
          h('span', { class: 'opt-text', lang: o.lang }, o.text),
          gloss ? h('span', { class: `opt-gloss ${o.wrong ? 'is-wrong' : o.correct ? 'is-right' : ''}`, lang: o.wrong || o.correct ? null : o.glossLang }, gloss) : null,
        ),
      );
    }),
  );
}

function resultBanner(r) {
  const M = {
    exact: ['ok', 'Correct!'],
    accent: ['warn', `Almost — check the accents. You typed “${r.typed}”.`],
    typo: ['warn', `So close — one letter off. You typed “${r.typed}”.`],
    synonym: ['warn', `“${r.typed}” means ${r.other ? showEn(r.other.en) : 'something similar'} — not the word we wanted here.`],
    wrong: ['bad', `Not quite — you typed “${r.typed}”.`],
    gaveup: ['bad', 'No worries — getting it wrong is how it sticks.'],
  };
  const [cls, text] = M[r.kind] || M.wrong;
  return h('div', { class: `result ${cls}` }, text);
}

function detailsPanel(card, reason) {
  const a = card.a;
  const cs = state.cards[card.id];
  const looks = (card.word && card.word.lookalikes) || [];
  const fromCard = reason && reason.type === 'confuse' ? deck.byId.get(reason.from) : null;
  const ok = ui.lastGrade > 0;
  // In multiple choice the right answer is already highlighted; only repeat it if there's more to it.
  const showAnswer = ui.result || !ui.options.some((o) => o.correct && o.text === a.text);
  const firstTime = ui.undo && !ui.undo.prev;
  // Sentences: the explanation is the lesson, so it goes first (the right sentence is already highlighted).
  const noteFirst = card.kind === 'sentence';
  const tip = {
    sentence: 'Knew it already? Tap “Too easy” — it skips the sentence for weeks and opens harder ones sooner.',
    song: 'Knew it already? Tap “Too easy” — it skips the line for weeks.',
    word: 'Knew it already? Tap “Too easy” — it skips the word for weeks.',
  }[card.part === 'word' ? 'word' : card.kind];
  return h(
    'div',
    { class: `details ${ok ? 'ok' : 'bad'}` },
    ui.result ? resultBanner(ui.result) : h('div', { class: `verdict ${ok ? 'ok' : 'bad'}` }, ok ? '✓ Correct!' : '✗ Not quite'),
    noteFirst && a.note ? h('div', { class: 'a-note' }, a.note) : null,
    card.alts && card.alts.length ? altOrders(card.alts) : null,
    showAnswer ? h('div', { class: `a-text ${a.text.length > 28 ? 'long' : ''}`, lang: a.lang }, a.text, a.lang === 'hu' ? speakBtn(a.text) : null) : null,
    !showAnswer && a.lang === 'hu' ? h('div', { class: 'a-say', lang: 'hu' }, a.text, speakBtn(a.text)) : null,
    ok && firstTime && !ui.result ? h('div', { class: 'tip' }, tip || 'Knew it already? Tap “Too easy” — it skips the card for weeks and unlocks the next level sooner.') : null,
    a.sub ? h('div', { class: 'a-sub' }, a.sub) : null,
    !noteFirst && a.note ? h('div', { class: 'a-note' }, a.note) : null,
    fromCard ? h('div', { class: 'a-looks' }, `Mix-up alert: you just had “${fromCard.word ? fromCard.word.hu : fromCard.q.text}”.`) : null,
    looks.length ? h('div', { class: 'a-looks' }, 'Don’t mix up with: ', looks.map((w, i) => [i ? ', ' : '', h('b', { lang: 'hu' }, w.hu), ` (${showEn(w.en).split(',')[0]})`])) : null,
    h('div', { class: 'a-meta' }, metaLine(card, cs)),
    card.word ? h('button', { class: 'link small retire', onClick: retireCurrent }, 'Stop practising this word') : null,
  );
}

/** Other valid ways to say a sentence, each with what it stresses. */
function altOrders(alts) {
  return h(
    'div',
    { class: 'alts' },
    h('div', { class: 'alts-head' }, 'Other ways to say it'),
    alts.map((x) =>
      h('div', { class: 'alt' }, h('span', { class: 'alt-hu', lang: 'hu' }, x.text, speakBtn(x.text)), x.gloss ? h('span', { class: 'alt-gloss' }, x.gloss) : null),
    ),
  );
}

function metaLine(card, cs) {
  const where =
    card.kind === 'vocab'
      ? `${card.topic} · level ${card.level}`
      : card.kind === 'sentence'
        ? `Sentence · ${card.topic} · level ${card.level}`
        : card.kind === 'song'
          ? card.label
          : skillTitle(card.skill);
  if (!cs) return where;
  return `Seen ${cs.n}× · missed ${cs.w}× · memory ≈ ${fmtHours(cs.h)} · ${where}`;
}

const skillTitle = (id) => (deck.skillById.get(id) || {}).title || '';

function nextBar(typing) {
  const ok = ui.lastGrade > 0;
  const side = [];
  const mini = (label, g, title) => h('button', { class: 'btn ghost mini', title, onClick: () => amendAndNext(g) }, label);
  if (ok) {
    side.push(mini('Too easy', 2, 'I knew it well — skip it for weeks'));
    side.push(typing ? mini('Count wrong', 0, 'Count this answer as wrong') : mini('I guessed', 0, 'I didn’t really know it — count it as a miss'));
  } else if (typing && ui.result && ui.result.kind !== 'gaveup') {
    side.push(mini('I was right', 1, 'Count this answer as correct'));
  }
  return h(
    'div',
    { class: 'actions' },
    h(
      'div',
      { class: `next-row n${side.length}` },
      side,
      h('button', { class: `btn ${ok ? 'good' : 'primary'} next`, onClick: next }, 'Next →'),
    ),
  );
}

function typeArea() {
  const input = h('input', {
    class: 'type-input',
    id: 'answer-input',
    type: 'text',
    lang: 'hu',
    autocomplete: 'off',
    autocapitalize: 'off',
    autocorrect: 'off',
    spellcheck: 'false',
    enterkeyhint: 'done',
    placeholder: 'Type it in Hungarian…',
    value: ui.typed,
    onInput: (e) => (ui.typed = e.target.value),
    onKeydown: (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitTyped();
      }
    },
  });
  const accents = h(
    'div',
    { class: 'accents' },
    [...'áéíóöőúüű'].map((ch) => h('button', { class: 'accent', type: 'button', tabindex: '-1', onPointerdown: (e) => e.preventDefault(), onClick: () => insertChar(input, ch) }, ch)),
  );
  return h(
    'div',
    { class: 'actions type-area' },
    accents,
    h('div', { class: 'type-row' }, input, h('button', { class: 'btn primary', onClick: submitTyped }, 'Check')),
    h('button', { class: 'link', onClick: giveUp }, 'I don’t know'),
  );
}

// ---------------------------------------------------------------- progress view

function masteryCounts(test, cards = deck.cards) {
  const m = { new: 0, learning: 0, familiar: 0, strong: 0 };
  for (const c of cards) if (test(c) && !(c.word && state.retired[c.word.id])) m[S.mastery(state.cards[c.id])]++;
  return m;
}

function stackBar(m) {
  const total = m.new + m.learning + m.familiar + m.strong || 1;
  const seg = (k) => h('span', { class: `seg ${k}`, style: { width: `${(100 * m[k]) / total}%` } });
  return h('div', { class: 'stack' }, seg('strong'), seg('familiar'), seg('learning'));
}

function masteryRow(title, m) {
  const met = m.learning + m.familiar + m.strong;
  return h(
    'div',
    { class: 'mrow' },
    h('div', { class: 'mrow-head' }, h('span', {}, title), h('span', { class: 'muted' }, `${met.toLocaleString()} / ${(met + m.new).toLocaleString()} met`)),
    stackBar(m),
    h(
      'div',
      { class: 'mrow-legend' },
      h('span', {}, h('i', { class: 'sw strong' }), `${m.strong} strong`),
      h('span', {}, h('i', { class: 'sw familiar' }), `${m.familiar} familiar`),
      h('span', {}, h('i', { class: 'sw learning' }), `${m.learning} learning`),
    ),
  );
}

function unlockLevel(n) {
  if (!confirm(`Unlock level ${n} now? Its words will start appearing even though the level before it isn’t mastered yet.`)) return;
  state.levelFloor = n;
  saveState(state);
  if (!ui.answered) ui.pick = null;
  render();
  toast(`Level ${n} unlocked.`);
}

function levelsPanel() {
  const { levels, open } = S.levelProgress(deck, state.cards, state.levelFloor, state.retired);
  return h(
    'div',
    { class: 'panel' },
    h('h2', {}, 'Levels'),
    levels.map((L, k) => {
      const meta = S.LEVELS.find((x) => x.level === L.level) || { name: '', cefr: '' };
      const prev = levels[k - 1];
      const current = L.level === open;
      return h(
        'div',
        { class: `lvl-row ${L.unlocked ? '' : 'locked'}` },
        h(
          'div',
          { class: 'lvl-head' },
          h('span', { class: 'lvl-badge' }, String(L.level)),
          h('span', { class: 'lvl-name' }, meta.name, h('span', { class: 'muted' }, ` · ${meta.cefr}`)),
          L.unlocked ? h('span', { class: `lvl-state ${current ? 'current' : ''}` }, current ? 'Current' : 'Open') : h('span', { class: 'lvl-state', html: ICON.lock }),
        ),
        h('div', { class: 'gbar' }, h('span', { style: { width: `${(100 * L.mastered) / (L.total || 1)}%` } })),
        h(
          'div',
          { class: 'lvl-sub muted' },
          L.unlocked || !prev
            ? `${L.mastered.toLocaleString()} of ${L.total.toLocaleString()} words mastered · ${L.met.toLocaleString()} met`
            : `Opens when ${Math.ceil(S.GATE.share * prev.total)} level-${prev.level} words are mastered (now ${prev.mastered})`,
        ),
        !L.unlocked && prev && prev.unlocked ? h('button', { class: 'link small', onClick: () => unlockLevel(L.level) }, 'Unlock now anyway') : null,
      );
    }),
    h('p', { class: 'fine' }, `“Mastered” = you’d still remember it in 3 days. A level opens once ${Math.round(S.GATE.share * 100)}% of the level before it is mastered, so harder material arrives only as the basics stick.`),
  );
}

function statsView() {
  const [n, c, nw] = todayStats();
  const acc = n ? Math.round((100 * c) / n) : 0;
  const days = [];
  const d = new Date();
  d.setDate(d.getDate() - 13);
  for (let i = 0; i < 14; i++) {
    const k = dayKey(d);
    days.push({ k, label: 'SMTWTFS'[d.getDay()], v: state.days[k] || [0, 0, 0] });
    d.setDate(d.getDate() + 1);
  }
  const maxV = Math.max(10, ...days.map((x) => x.v[0]));
  const tough = [...deck.cards, ...sentDeck.cards, ...songDeck.cards, ...songWordDeck.cards]
    .map((card) => ({ card, cs: state.cards[card.id] }))
    .filter((x) => x.cs && x.cs.w > 0 && !(x.card.word && state.retired[x.card.word.id]))
    .sort((a, b) => b.cs.d - a.cs.d || b.cs.w - a.cs.w)
    .slice(0, 12);
  const P = S.INTENSITY[state.settings.intensity] || S.INTENSITY.challenging;

  return h(
    'section',
    { class: 'stats' },
    h('h1', {}, 'Progress'),
    h('div', { class: 'tiles' }, tile(n, 'cards today'), tile(n ? `${acc}%` : '—', 'accuracy today'), tile(nw, 'new today'), tile(streak(), 'day streak')),
    levelsPanel(),
    h(
      'div',
      { class: 'panel' },
      h('h2', {}, 'Your memory'),
      masteryRow('Recognising words (HU → EN)', masteryCounts((x) => x.kind === 'vocab' && x.dir === 'hu2en')),
      masteryRow('Producing words (EN → HU)', masteryCounts((x) => x.kind === 'vocab' && x.dir === 'en2hu')),
      masteryRow('Grammar & conjugation', masteryCounts((x) => x.kind !== 'vocab')),
      masteryRow('Sentences', masteryCounts(() => true, sentDeck.cards)),
      songDeck.cards.length ? masteryRow('Song lines', masteryCounts(() => true, songDeck.cards)) : null,
      songWordDeck.cards.length ? masteryRow('Song words', masteryCounts(() => true, songWordDeck.cards)) : null,
      h('p', { class: 'fine' }, 'Strong = you’d likely still remember it in 3 weeks. Familiar = at least a day. Learning = less than a day.'),
    ),
    h(
      'div',
      { class: 'panel' },
      h('h2', {}, 'Last 14 days'),
      h(
        'div',
        { class: 'bars' },
        days.map((x) =>
          h(
            'div',
            { class: 'bar', title: `${x.k}: ${x.v[0]} cards, ${x.v[1]} right` },
            h(
              'div',
              { class: 'bar-col' },
              x.v[0]
                ? h('div', { class: 'bar-fill', style: { height: `${(100 * x.v[0]) / maxV}%` } }, h('div', { class: 'bar-ok', style: { height: `${(100 * x.v[1]) / x.v[0]}%` } }))
                : h('div', { class: 'bar-empty' }),
            ),
            h('span', { class: 'bar-l' }, x.label),
          ),
        ),
      ),
      h('div', { class: 'mrow-legend' }, h('span', {}, h('i', { class: 'sw ok' }), 'right'), h('span', {}, h('i', { class: 'sw miss' }), 'missed')),
    ),
    h(
      'div',
      { class: 'panel' },
      h('h2', {}, 'Your toughest cards'),
      tough.length
        ? h(
            'ul',
            { class: 'tough' },
            tough.map(({ card, cs }) =>
              h(
                'li',
                {},
                h('div', { class: 'tq' }, h('b', { lang: card.q.lang }, card.q.text), card.q.cue ? h('span', { class: 'muted' }, ` · ${card.q.cue}`) : null),
                h('div', { class: 'ta' }, card.a.text),
                h('span', { class: 'tm' }, `missed ${cs.w}/${cs.n}`),
              ),
            ),
          )
        : h('p', { class: 'muted' }, 'Nothing yet. Cards you miss will show up here — the Mistakes mode drills them.'),
    ),
    h(
      'details',
      { class: 'panel how' },
      h('summary', {}, 'How does it pick the next card?'),
      h('p', {}, 'Every card you have met carries a memory estimate: how long until you’d have a 50/50 chance of forgetting it. Each time, Szókincs scores all of them and picks — with a little randomness — the ones you are most likely to get wrong right now.'),
      h(
        'ul',
        {},
        h('li', {}, h('b', {}, 'Forgetting risk'), ' — the longer since you saw it compared to how strong the memory is, the riskier.'),
        h('li', {}, h('b', {}, 'Your mistake history'), ' — every miss raises a card’s difficulty (it only drops slowly), and difficulty multiplies the risk by up to ~2×.'),
        h('li', {}, h('b', {}, 'Time away'), ' — cards you haven’t seen in a long time get an extra pull back in.'),
        h('li', {}, h('b', {}, 'Tempting wrong answers'), ' — the options are look-alikes, the same verb in another tense, the same word with another ending, and answers you have picked by mistake before.'),
        h('li', {}, h('b', {}, 'Mix-up alerts'), ' — when you confuse two things (or answer one of a look-alike pair), the other one comes up soon so you have to tell them apart.'),
        h('li', {}, h('b', {}, 'Try again'), ' — anything you miss returns 3–6 cards later until you get it.'),
        h('li', {}, h('b', {}, 'Levels'), ' — harder words and grammar unlock only as the easier ones become mastered.'),
      ),
      h('p', {}, `New cards come faster when you’re acing things and slow down when you’re struggling, aiming for about ${Math.round(P.target * 100)}% accuracy on “${P.label}”. Change the intensity in Settings.`),
    ),
  );
}

const tile = (v, label) => h('div', { class: 'tile' }, h('div', { class: 'tile-v' }, String(v)), h('div', { class: 'tile-l' }, label));

// ---------------------------------------------------------------- words view

function wordStatus(w) {
  if (state.retired[w.id]) return 'retired';
  const a = state.cards[`${w.id}>en`];
  const b = state.cards[`${w.id}>hu`];
  if (!a && !b) return 'new';
  const m = Math.min(...[a, b].filter(Boolean).map((x) => x.h));
  return m < 24 ? 'learning' : m < 24 * 21 ? 'familiar' : 'strong';
}
const wordMisses = (w) => (state.cards[`${w.id}>en`]?.w || 0) + (state.cards[`${w.id}>hu`]?.w || 0);

const WORD_FILTERS = [
  ['all', 'All'],
  ['learning', 'Learning'],
  ['known', 'Known'],
  ['tough', 'Tough'],
  ['new', 'Not started'],
  ['retired', 'Retired'],
];

function filteredWords() {
  const W = ui.words;
  const q = fold(W.q.trim());
  return deck.words.filter((w) => {
    if (q && !fold(w.hu).includes(q) && !fold(w.en).includes(q) && !w.alts.some((x) => fold(x).includes(q))) return false;
    const st = wordStatus(w);
    switch (W.filter) {
      case 'learning':
        return st === 'learning';
      case 'known':
        return st === 'familiar' || st === 'strong';
      case 'tough':
        return st !== 'retired' && wordMisses(w) >= 2;
      case 'new':
        return st === 'new';
      case 'retired':
        return st === 'retired';
      default:
        return true;
    }
  });
}

function wordDetail(w) {
  const rows = [
    ['HU → EN', state.cards[`${w.id}>en`]],
    ['EN → HU', state.cards[`${w.id}>hu`]],
  ];
  return h(
    'div',
    { class: 'wdetail' },
    w.form ? h('div', {}, h('span', { class: 'muted' }, 'Dictionary form: '), h('b', { lang: 'hu' }, w.form)) : null,
    w.alts.length ? h('div', {}, h('span', { class: 'muted' }, 'Also: '), w.alts.join(', ')) : null,
    w.note ? h('div', { class: 'a-note' }, w.note) : null,
    w.lookalikes ? h('div', {}, h('span', { class: 'muted' }, 'Look-alikes: '), w.lookalikes.map((x) => x.hu).join(', ')) : null,
    h('div', { class: 'muted' }, `${w.topic} · level ${w.level}`),
    h('div', { class: 'wstats' }, rows.map(([label, cs]) => h('div', {}, h('b', {}, label), ' ', cs ? `seen ${cs.n}× · missed ${cs.w}× · memory ≈ ${fmtHours(cs.h)}` : 'not started'))),
    h(
      'div',
      { class: 'btn-row' },
      speechSupported() && state.settings.speech !== 'off'
        ? h('button', { class: 'btn ghost small', onClick: (e) => (e.stopPropagation(), speak(w.hu)) }, h('span', { html: ICON.speaker }), 'Listen')
        : null,
      h(
        'button',
        {
          class: 'btn ghost small',
          onClick: (e) => {
            e.stopPropagation();
            const on = !state.retired[w.id];
            retireWord(w.id, on);
            refreshWordList();
            toast(on ? `“${w.hu}” retired — it won’t come up any more.` : `“${w.hu}” is back in practice.`);
          },
        },
        state.retired[w.id] ? 'Practise again' : 'Stop practising',
      ),
    ),
  );
}

function wordList() {
  const W = ui.words;
  const list = filteredWords();
  const shown = list.slice(0, W.limit);
  return h(
    'div',
    { id: 'word-list' },
    h('div', { class: 'muted count' }, `${list.length.toLocaleString()} words`),
    h(
      'ul',
      { class: 'wlist' },
      shown.map((w) =>
        h(
          'li',
          {
            class: `wrow ${W.open === w.id ? 'open' : ''}`,
            onClick: () => {
              W.open = W.open === w.id ? null : w.id;
              refreshWordList();
            },
          },
          h(
            'div',
            { class: 'wline' },
            h('span', { class: `dot ${wordStatus(w)}` }),
            h('div', { class: 'wmain' }, h('div', { class: 'whu', lang: 'hu' }, w.hu), h('div', { class: 'wen' }, showEn(w.en))),
            h('span', { class: 'wpos' }, POS_LABEL[w.pos] || ''),
          ),
          W.open === w.id ? wordDetail(w) : null,
        ),
      ),
    ),
    list.length > shown.length
      ? h(
          'button',
          {
            class: 'btn ghost wide',
            onClick: () => {
              W.limit += 150;
              refreshWordList();
            },
          },
          `Show more (${(list.length - shown.length).toLocaleString()} left)`,
        )
      : null,
  );
}

function refreshWordList() {
  const el = document.getElementById('word-list');
  if (el) el.replaceWith(wordList());
}

function grammarList() {
  const W = ui.words;
  const { open: openLevel } = S.levelProgress(deck, state.cards, state.levelFloor, state.retired);
  const skills = [...deck.skills].sort((a, b) => a.level - b.level || a.idx - b.idx);
  return h(
    'ul',
    { class: 'glist' },
    skills.map((s) => {
      const met = s.cards.filter((c) => state.cards[c.id]).length;
      const isOpen = W.openSkill === s.id;
      const needs = S.skillNeeds(s, deck, state.cards);
      const lockText = s.level > openLevel ? `Unlocks with level ${s.level}` : needs.length ? `Unlocks after: ${needs.map((n) => n.title).join(', ')}` : '';
      return h(
        'li',
        {
          class: `grow ${isOpen ? 'open' : ''} ${lockText ? 'locked' : ''}`,
          onClick: () => {
            W.openSkill = isOpen ? null : s.id;
            render();
          },
        },
        h(
          'div',
          { class: 'gline' },
          h('span', { class: 'lvl' }, `L${s.level}`),
          h('b', {}, s.title),
          lockText ? h('span', { class: 'lock', html: ICON.lock }) : null,
          h('span', { class: 'muted gcount' }, `${met}/${s.cards.length}`),
        ),
        h('div', { class: 'gbar' }, h('span', { style: { width: `${(100 * met) / (s.cards.length || 1)}%` } })),
        lockText ? h('div', { class: 'glock muted' }, lockText) : null,
        isOpen
          ? h(
              'div',
              { class: 'gdetail' },
              h('p', {}, s.info),
              h(
                'ul',
                { class: 'examples' },
                s.examples.slice(0, 10).map((e) => h('li', {}, h('span', { lang: 'hu' }, e.base), ' → ', h('b', { lang: 'hu' }, e.answer), h('span', { class: 'muted' }, `  ${e.cue}`))),
              ),
            )
          : null,
      );
    }),
  );
}

function wordsView() {
  const W = ui.words;
  const seg = h(
    'div',
    { class: 'seg-ctl' },
    [
      ['words', 'Words'],
      ['grammar', 'Grammar'],
    ].map(([k, label]) =>
      h(
        'button',
        {
          class: W.view === k ? 'on' : '',
          onClick: () => {
            W.view = k;
            render();
          },
        },
        label,
      ),
    ),
  );
  if (W.view === 'grammar') return h('section', { class: 'words' }, h('h1', {}, 'Words & grammar'), seg, grammarList());
  const search = h('input', {
    class: 'search',
    type: 'search',
    placeholder: 'Search Hungarian or English…',
    value: W.q,
    onInput: (e) => {
      W.q = e.target.value;
      W.limit = 80;
      refreshWordList();
    },
  });
  const chips = h(
    'div',
    { class: 'fchips' },
    WORD_FILTERS.map(([k, label]) =>
      h(
        'button',
        {
          class: `fchip ${W.filter === k ? 'on' : ''}`,
          onClick: () => {
            W.filter = k;
            W.limit = 80;
            render();
          },
        },
        label,
      ),
    ),
  );
  return h('section', { class: 'words' }, h('h1', {}, 'Words & grammar'), seg, h('div', { class: 'search-wrap' }, h('span', { class: 'search-icon', html: ICON.search }), search), chips, wordList());
}

// ---------------------------------------------------------------- settings view

const SETTINGS = [
  {
    key: 'answerMode',
    title: 'Answer style',
    options: [
      ['choice', 'Multiple choice'],
      ['type', 'Type answers'],
    ],
    help: 'Typing is the harder option: it’s used whenever the answer is Hungarian (English → Hungarian and grammar cards). Everything else stays multiple choice.',
  },
  {
    key: 'intensity',
    title: 'Intensity',
    options: [
      ['relaxed', 'Relaxed'],
      ['challenging', 'Challenging'],
      ['brutal', 'Brutal'],
    ],
    help: 'How hard it pushes: new cards keep arriving until your accuracy drops to about 80% / 70% / 60%.',
  },
  {
    key: 'mix',
    title: 'New cards',
    options: [
      ['words', 'Mostly words'],
      ['balanced', 'Balanced'],
      ['grammar', 'More grammar'],
    ],
    help: 'Share of new cards that are vocabulary vs. conjugation & suffix drills (85/15, 70/30, 45/55).',
  },
  {
    key: 'directions',
    title: 'Word directions',
    options: [
      ['both', 'Both'],
      ['hu2en', 'HU → EN'],
      ['en2hu', 'EN → HU'],
    ],
    help: 'With “Both”, English → Hungarian cards unlock once you can recognise a word.',
  },
  {
    key: 'goal',
    title: 'Daily goal',
    options: [
      [20, '20'],
      [50, '50'],
      [100, '100'],
      [200, '200'],
    ],
  },
  {
    key: 'speech',
    title: 'Pronunciation',
    options: [
      ['off', 'Off'],
      ['tap', 'Tap to hear'],
      ['auto', 'Auto-play'],
    ],
  },
  {
    key: 'theme',
    title: 'Theme',
    options: [
      ['system', 'System'],
      ['light', 'Light'],
      ['dark', 'Dark'],
    ],
  },
];

function setSetting(key, val) {
  state.settings[key] = val;
  saveState(state);
  if (['directions', 'mix', 'intensity', 'answerMode'].includes(key) && !ui.answered) ui.pick = null;
  render();
}

async function exportBackup(share) {
  const blob = backupBlob(state);
  const name = `szokincs-backup-${dayKey()}.json`;
  if (share) {
    const file = new File([blob], name, { type: 'text/plain' });
    try {
      await navigator.share({ files: [file], title: 'Szókincs backup' });
    } catch (e) {
      if (e && e.name !== 'AbortError') toast('Sharing failed — try “Save file” instead.');
    }
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast('Backup saved (check your Downloads).');
}

function canShareFiles() {
  try {
    return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.json', { type: 'text/plain' })] }));
  } catch (e) {
    return false;
  }
}

function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const s = normalizeState(JSON.parse(String(reader.result)));
      const n = Object.keys(s.cards).length;
      if (!confirm(`Replace your current progress with this backup (${n.toLocaleString()} cards met)?`)) return;
      state = s;
      saveState(state);
      resetSessions();
      render();
      toast('Backup restored.');
    } catch (e) {
      alert(e.message || 'Could not read that file.');
    }
  };
  reader.readAsText(file);
}

function resetAll() {
  if (!confirm('Erase ALL progress on this phone? This cannot be undone.')) return;
  if (!confirm('Really? Consider saving a backup first.')) return;
  const { settings, songs } = state;
  state = freshState();
  state.settings = settings;
  state.songs = songs; // your song library stays; only the practice history goes
  saveState(state);
  resetSessions();
  render();
  toast('Progress reset.');
}

// Retired words: search to switch a word off, and the list of switched-off words to bring back.
function retiredSetting() {
  const input = h('input', {
    class: 'search',
    type: 'search',
    placeholder: 'Find a word to retire…',
    value: ui.retireQ,
    onInput: (e) => {
      ui.retireQ = e.target.value;
      refreshRetired();
    },
  });
  return h(
    'div',
    { class: 'setting' },
    h('div', { class: 'set-title' }, 'Retired words'),
    h(
      'p',
      { class: 'fine' },
      'Words you don’t need to practise any more. They stop coming up and count as mastered, so they never hold back the next level. Grammar drills that use them stay. You can also retire a word from its answer screen (“Stop practising this word”) or in Words.',
    ),
    h('div', { class: 'search-wrap' }, h('span', { class: 'search-icon', html: ICON.search }), input),
    retiredLists(),
  );
}

function retiredLists() {
  const q = fold(ui.retireQ.trim());
  const R = state.retired;
  const row = (w, on) =>
    h(
      'li',
      { class: 'rrow' },
      h('div', { class: 'wmain' }, h('div', { class: 'whu', lang: 'hu' }, w.hu), h('div', { class: 'wen' }, showEn(w.en))),
      h(
        'button',
        {
          class: 'btn ghost small',
          onClick: () => {
            retireWord(w.id, on);
            refreshRetired();
          },
        },
        on ? 'Retire' : 'Restore',
      ),
    );
  const matches = q
    ? deck.words.filter((w) => !R[w.id] && (fold(w.hu).includes(q) || fold(w.en).includes(q) || w.alts.some((x) => fold(x).includes(q)))).slice(0, 8)
    : [];
  const retired = Object.keys(R)
    .sort((a, b) => R[b] - R[a])
    .map((id) => deck.wordById.get(id))
    .filter(Boolean);
  return h(
    'div',
    { id: 'retired-lists' },
    q ? (matches.length ? h('ul', { class: 'rlist' }, matches.map((w) => row(w, true))) : h('p', { class: 'fine' }, 'No match (or it’s already retired).')) : null,
    h('div', { class: 'muted count' }, retired.length ? `${retired.length} retired` : 'No retired words.'),
    retired.length ? h('ul', { class: 'rlist' }, retired.map((w) => row(w, false))) : null,
  );
}

function refreshRetired() {
  const el = document.getElementById('retired-lists');
  if (el) el.replaceWith(retiredLists());
}

async function copyText(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch (e) {
    toast('Couldn’t copy — long-press the text to copy it instead.');
  }
}

function spotifySetting() {
  const connected = spotify.isConnected();
  const cid = h('input', { class: 'text-input', placeholder: 'Client ID', value: spotify.clientId(), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  const connect = async () => {
    try {
      await spotify.connect(cid.value);
    } catch (e) {
      toast(e.message);
    }
  };
  if (connected) {
    return h(
      'div',
      { class: 'setting' },
      h('div', { class: 'set-title' }, 'Spotify'),
      h('p', { class: 'fine' }, 'Connected ✓ Song cards that have a Spotify link and timestamps get a “▶ Play line” button. The line plays in the Spotify app on this phone.'),
      h(
        'div',
        { class: 'btn-row' },
        h(
          'button',
          {
            class: 'btn ghost',
            onClick: () => {
              spotify.disconnect();
              render();
              toast('Spotify disconnected.');
            },
          },
          'Disconnect',
        ),
      ),
    );
  }
  return h(
    'div',
    { class: 'setting' },
    h('div', { class: 'set-title' }, 'Spotify (optional)'),
    h(
      'p',
      { class: 'fine' },
      'Hear each song line before you answer. Spotify only allows this with Premium, through your own free “developer app”. It’s a one-time setup of about 5 minutes. Without it, song cards still work as printed lyrics.',
    ),
    h(
      'ol',
      { class: 'fine steps' },
      h('li', {}, 'Open ', h('b', {}, 'developer.spotify.com/dashboard'), ', log in with your Spotify account and tap “Create app”.'),
      h('li', {}, 'Any name and description. Under Redirect URIs add exactly ', h('code', { class: 'uri' }, spotify.redirectUri()), '. Tick “Web API”, agree, and save.'),
      h('li', {}, 'Open the app’s Settings, copy the ', h('b', {}, 'Client ID'), ', paste it below and tap Connect.'),
      h('li', {}, 'If Spotify says you aren’t registered, add your Spotify email under the app’s User Management.'),
    ),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn ghost small', onClick: () => copyText(spotify.redirectUri(), 'Redirect URI copied.') }, 'Copy redirect URI')),
    h('div', { class: 'type-row' }, cid, h('button', { class: 'btn primary', onClick: connect }, 'Connect')),
  );
}

/** After restoring or resetting: fresh sessions and song cards. */
function resetSessions() {
  const mode = sessions.cards.mode;
  rebuildSongs();
  sessions.cards = S.newSession(mode);
  sessions.sentences = S.newSession('smart');
  if (ui.songFilter && !state.songs.some((s) => s.id === ui.songFilter)) ui.songFilter = null;
  ui.songView = 'practice';
  ui.songEdit = null;
  ui.pick = null;
  ui.undo = null;
}

function settingsView() {
  const s = state.settings;
  const fileInput = h('input', {
    type: 'file',
    accept: 'application/json,.json,text/plain',
    class: 'hidden',
    onChange: (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) importBackup(f);
      e.target.value = '';
    },
  });
  const met = Object.keys(state.cards).length;
  const voiceLine = !speechSupported()
    ? 'Speech isn’t supported in this browser.'
    : hasHungarianVoice()
      ? 'Hungarian voice found ✓'
      : 'No Hungarian voice found yet. In the phone’s Settings, search “Text-to-speech”, choose Speech Services by Google, then ⚙ → Install voice data → Hungarian.';
  return h(
    'section',
    { class: 'settings' },
    h('h1', {}, 'Settings'),
    SETTINGS.map((o) =>
      h(
        'div',
        { class: 'setting' },
        h('div', { class: 'set-title' }, o.title),
        h('div', { class: 'seg-ctl' }, o.options.map(([v, label]) => h('button', { class: String(s[o.key]) === String(v) ? 'on' : '', onClick: () => setSetting(o.key, v) }, label))),
        o.help ? h('p', { class: 'fine' }, o.help) : null,
        o.key === 'speech' ? h('p', { class: 'fine' }, voiceLine) : null,
      ),
    ),
    retiredSetting(),
    spotifySetting(),
    h(
      'div',
      { class: 'setting' },
      h('div', { class: 'set-title' }, 'Backup'),
      h('p', { class: 'fine' }, 'Your progress lives only on this phone. Save a backup now and then (and before clearing Chrome’s data).'),
      h(
        'div',
        { class: 'btn-row' },
        h('button', { class: 'btn ghost', onClick: () => exportBackup(false) }, 'Save file'),
        canShareFiles() ? h('button', { class: 'btn ghost', onClick: () => exportBackup(true) }, 'Share…') : null,
        h('button', { class: 'btn ghost', onClick: () => fileInput.click() }, 'Restore'),
      ),
      fileInput,
    ),
    h(
      'div',
      { class: 'setting' },
      h('div', { class: 'set-title' }, 'About'),
      h(
        'p',
        { class: 'fine' },
        `Szókincs ${APP_VERSION} · ${deck.counts.words.toLocaleString()} words · ${deck.counts.grammarCards.toLocaleString()} grammar & conjugation cards · ${deck.counts.total.toLocaleString()} cards in total. You have met ${met.toLocaleString()} of them.`,
      ),
      h('button', { class: 'btn danger-ghost', onClick: resetAll }, 'Reset all progress'),
    ),
  );
}

// ---------------------------------------------------------------- shell

function topBar() {
  const [n] = todayStats();
  const goal = Number(state.settings.goal) || 50;
  const pct = Math.min(1, n / goal);
  const r = 9;
  const circ = 2 * Math.PI * r;
  const st = streak();
  return h(
    'header',
    { class: 'topbar' },
    h('div', { class: 'brand' }, h('span', { class: 'logo', html: ICON.logo }), h('span', {}, 'Szókincs')),
    h(
      'div',
      { class: 'top-right' },
      ui.undo && ui.tab === 'study'
        ? h('button', { class: 'icon-btn', 'aria-label': 'Undo last answer', title: 'Undo last answer', onClick: undo }, h('span', { html: ICON.undo }), h('span', { class: 'undo-l' }, 'Undo'))
        : null,
      st ? h('div', { class: 'streak', title: `${st}-day streak` }, h('span', { html: ICON.flame }), String(st)) : null,
      h(
        'div',
        { class: `goal ${pct >= 1 ? 'done' : ''}`, title: 'Today’s goal' },
        h('span', {
          html: `<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="${r}" fill="none" stroke="var(--line)" stroke-width="3.5"/><circle cx="12" cy="12" r="${r}" fill="none" stroke="var(--green)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - pct)}" transform="rotate(-90 12 12)"/></svg>`,
        }),
        h('span', {}, `${n}/${goal}`),
      ),
    ),
  );
}

function tabBar() {
  return h(
    'nav',
    { class: 'tabs' },
    TABS.map(([k, label, icon]) => h('button', { class: `tab ${ui.tab === k ? 'on' : ''}`, onClick: () => go(k), 'aria-current': ui.tab === k ? 'page' : null }, h('span', { class: 'ti', html: icon }), h('span', {}, label))),
  );
}

function go(tab) {
  if (ui.tab === tab) return;
  location.hash = tab;
}

function applyTheme() {
  const t = state.settings.theme;
  const el = document.documentElement;
  if (t === 'light' || t === 'dark') el.setAttribute('data-theme', t);
  else el.removeAttribute('data-theme');
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#111714' : '#f6f3ee'));
}

let lastScroll = { tab: null };
function render() {
  const old = root.querySelector('.screen');
  const keep = old && lastScroll.tab === ui.tab ? old.scrollTop : 0;
  applyTheme();
  const view = { study: studyView, stats: statsView, words: wordsView, settings: settingsView }[ui.tab]();
  const screen = h('main', { class: `screen screen-${ui.tab}` }, view);
  root.replaceChildren(topBar(), screen, tabBar(), toastEl);
  screen.scrollTop = keep;
  lastScroll = { tab: ui.tab };
}

window.addEventListener('hashchange', () => {
  ui.tab = tabFromHash();
  render();
  focusInput();
});

matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => render());

document.addEventListener('keydown', (e) => {
  if (ui.tab !== 'study' || !ui.pick || e.target.closest('input, textarea, select')) return;
  if (!ui.answered && /^[1-4]$/.test(e.key) && ui.options.length) pickOption(Number(e.key) - 1);
  else if (ui.answered && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    next();
  }
});

// Coming back to the app after a while: re-pick if the card wasn't answered yet.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && ui.tab === 'study' && ui.pick && !ui.answered && !ui.typed) {
    nextCard();
    render();
  }
});

initSpeech(() => {
  if (ui.tab === 'settings') render();
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW registration failed', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) toast('Szókincs was updated.', { label: 'Reload', fn: () => location.reload() });
  });
}

render();
focusInput();

// Coming back from the Spotify login page (Settings → Spotify → Connect).
spotify.handleRedirect().then((r) => {
  if (!r) return;
  toast(r.ok ? 'Spotify connected ✓ Song lines with timestamps can now be played.' : `Spotify didn’t connect: ${r.error}.`);
  if (ui.tab === 'settings') render();
  else go('settings');
});
