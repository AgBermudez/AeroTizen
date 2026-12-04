import { expect, test } from "vitest";

import { getFocusPosition } from "./useFocusPosition";

const canvas = { width: 1920, height: 1080 };

test("focus positions span the canvas from -1 to 1 and stay within it", () => {
  expect(getFocusPosition({ left: 910, top: 490, width: 100, height: 100 }, canvas)).toEqual({ x: 0, y: 0 });
  expect(getFocusPosition({ left: 0, top: 0, width: 0, height: 0 }, canvas)).toEqual({ x: -1, y: -1 });
  // A card scaled past the right and bottom edges still reports the edge.
  expect(getFocusPosition({ left: 1900, top: 1070, width: 200, height: 200 }, canvas)).toEqual({ x: 1, y: 1 });
});
