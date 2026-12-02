// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh game with a fixed seed, so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import {
  KIND_DECOY,
  KIND_SPLIT,
  callNoWeld,
  currentRound,
  nextRound,
  startGame,
  submitGuess,
} from './weld.js';

/** Answer the round on the table correctly, as a quick player would; returns what was typed. */
function answerCorrectly(state, now) {
  const round = currentRound(state);
  if (round === null) return '';
  if (round.kind === KIND_DECOY) {
    callNoWeld(state, now);
    return '';
  }
  submitGuess(state, round.answer, now);
  return round.kind === KIND_SPLIT ? `${round.a} ${round.b}` : round.answer;
}

/** Answer the round on the table wrong, on purpose. */
function answerWrongly(state, now) {
  const round = currentRound(state);
  if (round === null) return;
  if (round.kind === KIND_DECOY) submitGuess(state, 'ZZZZ', now);
  else submitGuess(state, 'ZZZZ', now);
}

/**
 * Set `state` to the named scene (start, play or end; any other name is start) and return
 * the best score to show.
 */
export function stageShot(name, state) {
  if (name !== 'play' && name !== 'end') {
    state.screen = 'title';
    return { best: 0 };
  }
  let now = 1000;
  startGame(state, now);
  if (name === 'play') {
    // Two clean welds, then a third that has just landed: the feedback and the streak show.
    // The answer box keeps what the player typed, as the live game leaves it during feedback.
    answerCorrectly(state, now + 2500);
    nextRound(state, now + 3000);
    now += 3000;
    answerCorrectly(state, now + 2500);
    nextRound(state, now + 3000);
    now += 3000;
    const typed = answerCorrectly(state, now + 2500);
    const box = document.getElementById('answer-input');
    if (box !== null) box.value = typed;
    return { best: 0 };
  }
  // The end scene: a full game, eight welds right and two missed, ending on the rank screen.
  const missed = new Set([3, 6]);
  while (state.screen === 'play') {
    if (missed.has(state.roundIndex)) answerWrongly(state, now + 2500);
    else answerCorrectly(state, now + 2500);
    now += 3000;
    nextRound(state, now);
  }
  return { best: state.score };
}
