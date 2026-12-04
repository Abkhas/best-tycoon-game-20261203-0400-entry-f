// Keyboard and clicks: Space starts, 1-4 pick a genre, up/down change
// the seat count, L stages a show, S cuts the drama ticket price to $8,
// R rests the lead actor, B opens the casting view, N ends the night,
// P pauses.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CAST_VIEW = 4;
export const ACTION_NEXT_NIGHT = 8;
export const ACTION_CUT_EMPTY = 16;
export const ACTION_STAGE_SHOW = 32;
export const ACTION_REST_LEAD = 64;

/** Wire the canvas up. Returns the drained input for one frame. */
export function createInput(canvas) {
  let actions = 0;
  let seatDelta = 0;
  let selected = 0;
  const clicks = [];

  function press(action) {
    actions |= action;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    switch (event.key) {
      case ' ':
      case 'Enter':
        press(ACTION_CONFIRM);
        event.preventDefault();
        break;
      case 'p':
      case 'P':
        press(ACTION_PAUSE);
        break;
      case 'b':
      case 'B':
        press(ACTION_CAST_VIEW);
        break;
      case 'n':
      case 'N':
        press(ACTION_NEXT_NIGHT);
        break;
      case 's':
      case 'S':
        press(ACTION_CUT_EMPTY);
        break;
      case 'l':
      case 'L':
        press(ACTION_STAGE_SHOW);
        break;
      case 'r':
      case 'R':
        press(ACTION_REST_LEAD);
        break;
      case 'ArrowUp':
        seatDelta += 1;
        event.preventDefault();
        break;
      case 'ArrowDown':
        seatDelta -= 1;
        event.preventDefault();
        break;
      case '1':
      case '2':
      case '3':
      case '4':
        selected = Number(event.key) - 1;
        break;
      default:
        break;
    }
  });

  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    });
  });

  return {
    /** The actions pressed since the last frame (cleared on read). */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The seat-count change since the last frame (cleared on read). */
    takeSeatDelta() {
      const taken = seatDelta;
      seatDelta = 0;
      return taken;
    },
    /** The clicks since the last frame (cleared on read). */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** The production the number keys picked. */
    selectedProduction() {
      return selected;
    },
    /** Pick a production from a click. */
    selectProduction(i) {
      selected = i;
    },
  };
}
