// Boot and the one loop: the game moves between three screens — title, play and game over —
// and the renderer paints what is there. Feedback lingers a moment, then the next round
// deals itself; Enter skips the wait.
//
// ?seed=N fixes the dealt rounds. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it once and sets window.__shotReady for a screenshot.
import { createGame, nextRound, startGame, submitGuess, callNoWeld, useHint } from './weld.js';
import { createRenderer } from './render.js';
import {
  ACTION_HINT,
  ACTION_NOWELD,
  ACTION_RESTART,
  ACTION_START,
  ACTION_SUBMIT,
  createInput,
} from './input.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'wordweld-best';
/** How long the weld feedback stays up before the next round deals itself. */
const FEEDBACK_MS = 1800;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const state = createGame(seed);
const renderer = createRenderer(document);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  renderer.draw(state, scene.best);
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(document);
  let best = readBest();
  let feedbackUntil = 0;

  function start() {
    startGame(state, performance.now());
    input.clearGuess();
    input.focus();
    renderer.draw(state, best);
  }

  function finish() {
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    renderer.draw(state, best);
  }

  function handleActions() {
    const actions = input.takeActions();
    const now = performance.now();
    if (actions & (ACTION_START | ACTION_SUBMIT) && (state.screen === 'title' || state.screen === 'over')) {
      start();
      return;
    }
    if (actions & ACTION_RESTART && state.screen === 'play') {
      start();
      return;
    }
    if (state.screen !== 'play') return;
    if (state.phase === 'feedback') {
      if (actions & (ACTION_SUBMIT | ACTION_START)) {
        nextRound(state, now);
        if (state.screen === 'over') finish();
        else {
          input.clearGuess();
          input.focus();
        }
        renderer.draw(state, best);
      }
      return;
    }
    if (actions & ACTION_HINT) {
      if (useHint(state) !== null) renderer.draw(state, best);
    } else if (actions & ACTION_NOWELD) {
      callNoWeld(state, now);
      feedbackUntil = now + FEEDBACK_MS;
      renderer.draw(state, best);
    } else if (actions & ACTION_SUBMIT) {
      if (submitGuess(state, input.guess(), now) !== null) {
        feedbackUntil = now + FEEDBACK_MS;
        renderer.draw(state, best);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    handleActions();
    if (state.screen === 'play' && state.phase === 'feedback' && now >= feedbackUntil) {
      nextRound(state, now);
      if (state.screen === 'over') finish();
      else {
        input.clearGuess();
        input.focus();
      }
      renderer.draw(state, best);
    }
  }

  renderer.draw(state, best);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
