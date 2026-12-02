// WordWeld's rules, kept apart from the screen: the deck, the scoring, the lives and the
// ranks. It knows nothing about the DOM or the clock — the caller passes `now` in, so the
// same logic drives the live game and the staged screenshot scenes.
import { DECOY_PAIRS, FUSE_WORDS } from './words.js';

export const TOTAL_ROUNDS = 10;
export const START_LIVES = 3;
export const HINT_COST = 25;
export const BASE_POINTS = 100;
export const MAX_SPEED_BONUS = 50;
export const MAX_STREAK_BONUS = 50;

export const KIND_FUSE = 'fuse';
export const KIND_SPLIT = 'split';
export const KIND_DECOY = 'decoy';

export const PHASE_ANSWER = 'answer';
export const PHASE_FEEDBACK = 'feedback';

/** A small deterministic generator, so one seed always deals the same ten rounds. */
export function createRandom(seed) {
  let value = seed >>> 0;
  return function random() {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, random) {
  const out = list.slice();
  for (let index = out.length - 1; index > 0; index -= 1) {
    const pick = Math.floor(random() * (index + 1));
    const held = out[index];
    out[index] = out[pick];
    out[pick] = held;
  }
  return out;
}

/** Deal ten rounds: five fuse, three split, two decoys, in a shuffled order. */
export function dealDeck(seed) {
  const random = createRandom(seed);
  const words = shuffle(FUSE_WORDS, random);
  const decoys = shuffle(DECOY_PAIRS, random);
  const rounds = [];
  for (let index = 0; index < 5; index += 1) {
    const word = words[index];
    rounds.push({ kind: KIND_FUSE, a: word.a, b: word.b, clue: word.clue, answer: word.a + word.b });
  }
  for (let index = 5; index < 8; index += 1) {
    const word = words[index];
    rounds.push({ kind: KIND_SPLIT, a: word.a, b: word.b, clue: word.clue, answer: word.a + word.b });
  }
  for (let index = 0; index < 2; index += 1) {
    const pair = decoys[index];
    rounds.push({ kind: KIND_DECOY, a: pair.a, b: pair.b, clue: pair.note, answer: null });
  }
  return shuffle(rounds, random);
}

export function createGame(seed) {
  return {
    seed,
    screen: 'title',
    deck: [],
    roundIndex: 0,
    score: 0,
    lives: START_LIVES,
    streak: 0,
    bestStreak: 0,
    correct: 0,
    hintsUsed: 0,
    phase: PHASE_ANSWER,
    roundStart: 0,
    revealed: [],
    feedback: null,
  };
}

/** The round on the table, or null once the deck is done. */
export function currentRound(state) {
  return state.roundIndex < state.deck.length ? state.deck[state.roundIndex] : null;
}

export function startGame(state, now) {
  state.deck = dealDeck(state.seed);
  state.roundIndex = 0;
  state.score = 0;
  state.lives = START_LIVES;
  state.streak = 0;
  state.bestStreak = 0;
  state.correct = 0;
  state.hintsUsed = 0;
  state.screen = 'play';
  beginRound(state, now);
}

function beginRound(state, now) {
  state.phase = PHASE_ANSWER;
  state.roundStart = now;
  state.revealed = [];
  state.feedback = null;
}

function speedBonus(now, roundStart) {
  const seconds = Math.floor((now - roundStart) / 1000);
  return Math.max(0, MAX_SPEED_BONUS - 5 * seconds);
}

function award(state, now) {
  const speed = speedBonus(now, state.roundStart);
  const streakBonus = Math.min(MAX_STREAK_BONUS, 10 * state.streak);
  return BASE_POINTS + speed + streakBonus;
}

function weldWord(round) {
  return `${round.a} + ${round.b}`;
}

/** Letters of the answer, with hint-revealed ones shown and the rest blanked. */
export function hintPattern(state) {
  const round = currentRound(state);
  if (round === null || round.answer === null) return '';
  return round.answer
    .split('')
    .map((letter, index) => (state.revealed.includes(index) ? letter : '_'))
    .join(' ');
}

/** Spend 25 points to reveal the next hidden letter of the answer. */
export function useHint(state) {
  const round = currentRound(state);
  if (state.phase !== PHASE_ANSWER || round === null || round.answer === null) return null;
  if (state.score < HINT_COST) return null;
  const hidden = round.answer.split('').findIndex((_, index) => !state.revealed.includes(index));
  if (hidden === -1) return null;
  state.score -= HINT_COST;
  state.hintsUsed += 1;
  state.revealed.push(hidden);
  return hintPattern(state);
}

export function normalizeGuess(text) {
  return (text ?? '').toUpperCase().replace(/[^A-Z]/g, '');
}

function miss(state, message) {
  state.lives -= 1;
  state.streak = 0;
  state.phase = PHASE_FEEDBACK;
  state.feedback = { ok: false, points: 0, message };
}

function hit(state, now, message) {
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.correct += 1;
  const points = award(state, now);
  state.score += points;
  state.phase = PHASE_FEEDBACK;
  state.feedback = { ok: true, points, message };
}

/**
 * The typed answer for a fuse or split round. A split answer is the two parts run together,
 * so "BUTTER FLY" and "BUTTERFLY" both count; a guess on a decoy round is always wrong.
 */
export function submitGuess(state, text, now) {
  const round = currentRound(state);
  if (state.phase !== PHASE_ANSWER || round === null) return null;
  const guess = normalizeGuess(text);
  if (guess.length === 0) return null;
  if (round.kind === KIND_DECOY) {
    miss(state, `TRAP! ${guess} is not a word — ${round.a} and ${round.b} do NOT weld.`);
    return state.feedback;
  }
  if (guess === round.answer) {
    const verb = round.kind === KIND_SPLIT ? 'SPLIT!' : 'WELDED!';
    hit(state, now, `${verb} ${round.answer} — ${weldWord(round)}.`);
    return state.feedback;
  }
  miss(state, `NOT QUITE — ${round.a} + ${round.b} welds into ${round.answer}.`);
  return state.feedback;
}

/** The NO WELD call: right only on a decoy round, a lost life on a real weld. */
export function callNoWeld(state, now) {
  const round = currentRound(state);
  if (state.phase !== PHASE_ANSWER || round === null) return null;
  if (round.kind === KIND_DECOY) {
    hit(state, now, `GOOD EYE! ${round.a} + ${round.b} is a fake — no such word.`);
    return state.feedback;
  }
  miss(state, `IT DOES WELD! ${round.a} + ${round.b} makes ${round.answer}.`);
  return state.feedback;
}

/** Move on after the feedback; when the deck or the lives run out, the game is over. */
export function nextRound(state, now) {
  state.roundIndex += 1;
  if (state.roundIndex >= state.deck.length || state.lives <= 0) {
    state.screen = 'over';
    return;
  }
  beginRound(state, now);
}

export function rankFor(score) {
  if (score >= 1700) return { title: 'GRAND MASTER WELDER', line: 'The workshop bows to you. Every weld held.' };
  if (score >= 1300) return { title: 'MASTER WELDER', line: 'Clean welds, sharp eye — a true craftsperson.' };
  if (score >= 900) return { title: 'WELDER', line: 'Solid work at the bench. The sparks flew true.' };
  if (score >= 500) return { title: 'JOURNEYMAN WELDER', line: 'You can tell a real weld from a fake. Keep practising.' };
  return { title: 'APPRENTICE WELDER', line: 'Every master started with a wobbly first weld.' };
}
