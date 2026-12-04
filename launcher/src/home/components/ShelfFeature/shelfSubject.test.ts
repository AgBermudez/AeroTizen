import { describe, expect, it } from "vitest";

import type { ContinueItem, InputSource, InstalledApp } from "../../../contracts/launcher";

import { getShelfSubject, shelfProgramme } from "./shelfSubject";

const item = (key: string, sourceId: string): ContinueItem => ({
  duration: 100,
  episode: 0,
  key,
  playback: 10,
  season: 0,
  sourceId,
  sourceName: sourceId,
  title: key,
});
const apps: InstalledApp[] = [
  { id: "films", name: "Films" },
  { id: "music", name: "Music" },
];
const inputs: InputSource[] = [{ type: "HDMI", number: 1 }];
const items = [item("newest", "films"), item("older", "films")];
const inventory = { apps, inputs, items };

describe("getShelfSubject", () => {
  it("shows the newest programme of a focused app", () => {
    const subject = getShelfSubject("app:films", inventory);
    expect(subject).toMatchObject({ kind: "app", app: apps[0] });
    expect(shelfProgramme(subject)?.key).toBe("newest");
  });

  it("shows a focused app without a programme by itself", () => {
    const subject = getShelfSubject("app:music", inventory);
    expect(subject).toMatchObject({ kind: "app", app: apps[1] });
    expect(shelfProgramme(subject)).toBeUndefined();
  });

  it("shows the focused programme and input", () => {
    expect(shelfProgramme(getShelfSubject("continue:older", inventory))?.key).toBe("older");
    expect(getShelfSubject("input:HDMI:1", inventory)).toEqual({ kind: "input", source: inputs[0] });
  });

  it("stays empty for header controls and stale keys", () => {
    expect(getShelfSubject("home-tab", inventory)).toBeNull();
    expect(getShelfSubject("app:removed", inventory)).toBeNull();
  });
});
