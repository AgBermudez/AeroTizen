import type { Store } from "../shared/state/createStore";

import type { Background } from "./launcher";
import type { CustomGradient } from "./preferences";

export type BackgroundPreview =
  | { readonly kind: "solid"; readonly colour: string }
  | { readonly kind: "gradient"; readonly gradient: CustomGradient };

// The focused control's centre on the launcher canvas, from -1 (left/top) to 1 (right/bottom).
export interface FocusPosition {
  readonly x: number;
  readonly y: number;
}

export const CENTRED_FOCUS: FocusPosition = { x: 0, y: 0 };

export type ParticleKind = "snow" | "rain" | "fireflies";

export type BackgroundScene = Background & { readonly base: string; readonly gradient?: CustomGradient } &
  // A still photo; its name selects the bundled image and its Settings thumbnail.
  (
    | { readonly anim?: undefined; readonly photo?: string }
    | { readonly anim: "blobs"; readonly blobs: readonly string[]; readonly slow?: boolean; readonly stars?: boolean }
    | { readonly anim: "stars" | "waves" }
    | { readonly anim: "particles"; readonly kind: ParticleKind }
    | { readonly anim: "stage" }
  );

export const needsWebGL = (scene: BackgroundScene): boolean =>
  scene.anim === "stars" ||
  scene.anim === "particles" ||
  scene.anim === "stage" ||
  (scene.anim === "blobs" && scene.stars === true);

export interface BackgroundGraphics extends Store<boolean | undefined> {
  check(): void;
}

export interface BackgroundBridge {
  apply(id: string | undefined, speed?: number, customColour?: string, customGradient?: CustomGradient): void;
  readonly list: readonly BackgroundScene[];
  preview(background: BackgroundScene): string;
  setSpeed(speed: number): void;
  suspend(): void;
  webGL: BackgroundGraphics;
}
