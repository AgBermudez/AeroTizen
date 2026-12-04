import { useEffect } from "preact/hooks";

import type { FocusPosition } from "../../../contracts/backgrounds";
import type { HomeEnvironment } from "../../types";

// Home rows and rails finish their scroll movement (up to 0.32s) before focus is measured.
const FOCUS_SETTLE_MS = 340;

const clampUnit = (value: number) => Math.max(-1, Math.min(1, value));

// Map a control's centre on the canvas to -1..1 on each axis.
export const getFocusPosition = (
  rect: Readonly<{ left: number; top: number; width: number; height: number }>,
  canvas: Readonly<{ width: number; height: number }>,
): FocusPosition => ({
  x: clampUnit(((rect.left + rect.width / 2) / canvas.width) * 2 - 1),
  y: clampUnit(((rect.top + rect.height / 2) / canvas.height) * 2 - 1),
});

// Report where focus rests once Home has scrolled to the new selection. Waiting for it to settle
// keeps layout reads out of key presses and lets a held key move focus without moving the wallpaper.
export const useFocusPosition = (env: HomeEnvironment, onChange: (position: FocusPosition) => void) => {
  useEffect(() => {
    let timer: number | undefined;
    let reported = "";
    const measure = () => {
      timer = undefined;
      const node = env.nodes.get(env.state.getSnapshot().selected);
      const root = node?.ownerDocument.documentElement;
      if (!node || !root) {
        return;
      }
      const position = getFocusPosition(node.getBoundingClientRect(), {
        width: root.clientWidth,
        height: root.clientHeight,
      });
      const key = position.x.toFixed(3) + "," + position.y.toFixed(3);
      if (key !== reported) {
        reported = key;
        onChange(position);
      }
    };
    const schedule = () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
      timer = window.setTimeout(measure, FOCUS_SETTLE_MS);
    };
    schedule();
    const unsubscribe = env.state.subscribe(schedule);
    return () => {
      unsubscribe();
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [env, onChange]);
};
