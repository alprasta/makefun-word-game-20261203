// Keyboard and mouse input. One-shot presses (submit, hint, no-weld, restart) are queued as
// flags and taken once by the loop, so a press between two frames is never lost or counted
// twice; typing goes straight into the answer box, which is a real input element.
//
// The letter shortcuts (H hint, N no weld, R restart) only fire when the answer box is NOT
// the key's target: while the player is typing, H, N and R are letters of the answer —
// "RAINBOW" must not restart the game, and "HAIRCUT" must not spend a hint. Enter always
// submits, from the box or anywhere else.
export const ACTION_SUBMIT = 1;
export const ACTION_HINT = 2;
export const ACTION_NOWELD = 4;
export const ACTION_RESTART = 8;
export const ACTION_START = 16;

export function createInput(doc) {
  let actions = 0;
  const input = doc.getElementById('answer-input');

  function queue(flag) {
    actions |= flag;
  }

  doc.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Enter') {
      queue(ACTION_SUBMIT);
      event.preventDefault();
      return;
    }
    // A letter key aimed at the answer box is part of the answer, never a shortcut.
    if (event.target === input) return;
    if (event.code === 'KeyH') queue(ACTION_HINT);
    else if (event.code === 'KeyN') queue(ACTION_NOWELD);
    else if (event.code === 'KeyR') queue(ACTION_RESTART);
  });

  function bindButton(id, flag, refocus) {
    const button = doc.getElementById(id);
    button.addEventListener('click', () => {
      queue(flag);
      // After a hint the player keeps typing, so the box takes focus back; after the
      // other buttons the round is over, and the next round focuses the box itself.
      if (refocus) input.focus();
    });
  }

  bindButton('btn-weld', ACTION_SUBMIT, false);
  bindButton('btn-noweld', ACTION_NOWELD, false);
  bindButton('btn-hint', ACTION_HINT, true);
  bindButton('btn-restart', ACTION_RESTART, false);
  bindButton('btn-start', ACTION_START, false);
  bindButton('btn-again', ACTION_START, false);

  return {
    /** The answer box's current text, upper-cased by the caller. */
    guess() {
      return input.value;
    },
    clearGuess() {
      input.value = '';
    },
    focus() {
      input.focus();
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
