import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";

import type { FocusPosition } from "../../contracts/backgrounds";
import { useStore } from "../../shared/hooks/useStore";
import type { Store } from "../../shared/state/createStore";
import { isLightColour } from "../colours";
import type { BackgroundState } from "../createBackgrounds";
import { gradientMidpoint } from "../gradients";

import styles from "./BackgroundLayer.module.css";

interface Props {
  children?: ComponentChildren;
  cinemaBackdrop: Store<boolean>;
  document: Document;
  focusPosition: Store<FocusPosition>;
  state: BackgroundState;
}

export const BackgroundLayer = ({ children, cinemaBackdrop, document, focusPosition, state }: Props) => {
  const { current, suspended } = state;
  const darkBackdropVisible = useStore(cinemaBackdrop);
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // Focus moves often: write the parallax inputs on the layer instead of rendering the scene again.
    const apply = () => {
      const { x, y } = focusPosition.getSnapshot();
      layer.current?.style.setProperty("--focus-parallax-x", String(x));
      layer.current?.style.setProperty("--focus-parallax-y", String(y));
    };
    apply();
    return focusPosition.subscribe(apply);
  }, [focusPosition]);
  useLayoutEffect(() => {
    // The document is outside the Preact roots. Its background must stay transparent
    // during native TV playback, and a body background would cover the animated layer.
    const html = document.documentElement;
    const body = document.body;
    if (current && !suspended) {
      html.style.background = current.base;
      body.style.background = "transparent";
    }
  }, [document, current, suspended]);
  useLayoutEffect(() => {
    const light = Boolean(
      !suspended &&
      !darkBackdropVisible &&
      current &&
      (current.lightBackground ||
        (current.category === "solid" && isLightColour(current.base)) ||
        (current.gradient && isLightColour(gradientMidpoint(current.gradient)))),
    );
    document.documentElement.setAttribute("data-light-background", String(light));
  }, [document, current, suspended, darkBackdropVisible]);
  return (
    <div
      ref={layer}
      id="bg"
      class={styles.layer}
      data-background-host
      data-cinema-covered={darkBackdropVisible}
      hidden={suspended}
    >
      {!suspended && children}
    </div>
  );
};
