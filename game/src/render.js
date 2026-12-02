// Drawing only, in the DOM: the game's state in, text and classes out. The page's skeleton
// lives in index.html; this module fills it in and switches between the three screens.
import { KIND_DECOY, KIND_SPLIT, TOTAL_ROUNDS, currentRound, hintPattern, rankFor } from './weld.js';

function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function show(element, visible) {
  element.classList.toggle('hidden', !visible);
}

export function createRenderer(doc) {
  const hud = doc.getElementById('hud');
  const roundLabel = doc.getElementById('hud-round');
  const scoreLabel = doc.getElementById('hud-score');
  const streakLabel = doc.getElementById('hud-streak');
  const livesLabel = doc.getElementById('hud-lives');
  const titleScreen = doc.getElementById('screen-title');
  const playScreen = doc.getElementById('screen-play');
  const overScreen = doc.getElementById('screen-over');
  const bestLine = doc.getElementById('title-best');
  const kindBadge = doc.getElementById('round-kind');
  const chips = doc.getElementById('chips');
  const chipA = doc.getElementById('chip-a');
  const chipB = doc.getElementById('chip-b');
  const whole = doc.getElementById('whole-word');
  const clue = doc.getElementById('clue');
  const pattern = doc.getElementById('hint-pattern');
  const input = doc.getElementById('answer-input');
  const feedback = doc.getElementById('feedback');
  const feedbackWord = doc.getElementById('feedback-word');
  const feedbackMessage = doc.getElementById('feedback-message');
  const feedbackPoints = doc.getElementById('feedback-points');
  const sparks = doc.getElementById('sparks');
  const hintButton = doc.getElementById('btn-hint');
  const weldButton = doc.getElementById('btn-weld');
  const noWeldButton = doc.getElementById('btn-noweld');
  const rankTitle = doc.getElementById('final-rank');
  const rankLine = doc.getElementById('final-rank-line');
  const finalScore = doc.getElementById('final-score');
  const finalStats = doc.getElementById('final-stats');
  const finalBest = doc.getElementById('final-best');

  function drawHud(state) {
    const roundNumber = Math.min(state.roundIndex + 1, TOTAL_ROUNDS);
    setText(roundLabel, `Round ${roundNumber} / ${TOTAL_ROUNDS}`);
    setText(scoreLabel, `Score ${state.score}`);
    setText(streakLabel, state.streak > 1 ? `Streak x${state.streak}` : 'Streak —');
    setText(livesLabel, `♥`.repeat(Math.max(0, state.lives)) + `♡`.repeat(Math.max(0, 3 - state.lives)));
    show(hud, state.screen === 'play');
  }

  function drawPlay(state) {
    const round = currentRound(state);
    if (round === null) return;
    const isSplit = round.kind === KIND_SPLIT;
    const isDecoy = round.kind === KIND_DECOY;
    setText(kindBadge, isSplit ? 'SPLIT IT!' : isDecoy ? 'FAKE OR REAL?' : 'FUSE IT!');
    kindBadge.className = `kind-badge ${isSplit ? 'kind-split' : isDecoy ? 'kind-decoy' : 'kind-fuse'}`;
    show(chips, !isSplit);
    show(whole, isSplit);
    if (!isSplit) {
      setText(chipA, round.a);
      setText(chipB, round.b);
    } else {
      setText(whole, round.answer);
    }
    setText(
      clue,
      isDecoy ? 'Do these two weld into a real word — or is this a FAKE?' : `“${round.clue}”`,
    );
    setText(pattern, state.revealed.length > 0 ? hintPattern(state) : '');
    const answering = state.phase === 'answer';
    input.disabled = !answering;
    input.placeholder = isSplit
      ? 'type the two parts…'
      : isDecoy
        ? 'type a guess — or NO WELD'
        : 'type the welded word…';
    weldButton.disabled = !answering;
    noWeldButton.disabled = !answering;
    hintButton.disabled = !answering || round.answer === null || state.score < 25;
    setText(hintButton, 'HINT  (−25 pts)');

    const note = state.feedback;
    show(feedback, note !== null);
    show(sparks, note !== null && note.ok);
    if (note !== null) {
      feedback.className = note.ok ? 'feedback ok' : 'feedback miss';
      setText(feedbackWord, note.ok && round.answer !== null ? round.answer : isDecoy ? 'NO WELD' : round.answer);
      setText(feedbackMessage, note.message);
      setText(feedbackPoints, note.ok ? `+${note.points} pts` : '−1 life');
      if (note.ok) {
        chips.classList.add('welded');
        whole.classList.add('welded');
      } else {
        chips.classList.remove('welded');
        whole.classList.remove('welded');
      }
    } else {
      chips.classList.remove('welded');
      whole.classList.remove('welded');
    }
  }

  function drawOver(state, best) {
    const rank = rankFor(state.score);
    setText(rankTitle, rank.title);
    setText(rankLine, rank.line);
    setText(finalScore, `${state.score} pts`);
    setText(
      finalStats,
      `${state.correct} of ${TOTAL_ROUNDS} welded right · best streak x${state.bestStreak} · ${state.hintsUsed} hint${state.hintsUsed === 1 ? '' : 's'}`,
    );
    setText(finalBest, `Best score: ${Math.max(best, state.score)}`);
  }

  /** Paint one frame from the state: the HUD, then whichever screen the game is on. */
  function draw(state, best) {
    drawHud(state);
    show(titleScreen, state.screen === 'title');
    show(playScreen, state.screen === 'play');
    show(overScreen, state.screen === 'over');
    if (state.screen === 'title') setText(bestLine, best > 0 ? `Best score: ${best}` : 'Your first weld is free — no experience needed.');
    if (state.screen === 'play') drawPlay(state);
    if (state.screen === 'over') drawOver(state, best);
  }

  return { draw, input };
}
