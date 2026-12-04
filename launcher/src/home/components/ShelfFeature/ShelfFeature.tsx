import { useStore, useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import type { HomeEnvironment } from "../../types";
import { CinemaBackdrop } from "../CinemaFeature/CinemaBackdrop";
import { useProgrammeBackdrop } from "../CinemaFeature/useProgrammeBackdrop";

import styles from "./ShelfFeature.module.css";
import { getShelfSubject, shelfProgramme, type ShelfSubject } from "./shelfSubject";

interface Props {
  env: HomeEnvironment;
  onBackdropVisibilityChange(visible: boolean): void;
}

interface Copy {
  readonly kicker?: string;
  readonly meta?: string;
  readonly title: string;
}

// The full-screen shelf above the first row: artwork and words for the focused control.
export const ShelfFeature = ({ env, onBackdropVisibilityChange }: Props) => {
  const { t } = useTranslation();
  const selected = useStoreSelector(env.state, (state) => (state.active ? state.selected : ""));
  const collapsed = useStoreSelector(env.state, (state) => state.scroll > 0);
  const inventory = useStore(env.inventory);
  const settings = useStore(env.settings);
  const subject = getShelfSubject(selected, inventory);
  const programme = settings.continueWatching ? shelfProgramme(subject) : undefined;
  const { backdrop, pending, onError } = useProgrammeBackdrop(env, programme);
  const describe = (subject: ShelfSubject): Copy => {
    if (subject.kind === "input") {
      return {
        kicker: t("common.inputs"),
        title: env.runtime.inputs.label(subject.source, subject.source.type === "TV" ? t("inputs.liveTv") : undefined),
      };
    }
    if (!programme) {
      return { title: subject.kind === "app" ? subject.app.name : "" };
    }
    const episode =
      programme.season > 0 && programme.episode > 0
        ? t("continue.episode", { season: programme.season, episode: programme.episode })
        : "";
    return {
      kicker: t("home.continueWatching"),
      title: programme.title,
      meta: [episode, programme.sourceName].filter(Boolean).join(" · "),
    };
  };
  const copy = subject && describe(subject);
  return (
    <div class={styles.feature} data-shelf data-collapsed={collapsed ? "true" : "false"} aria-hidden="true">
      <div class={styles.art}>
        <CinemaBackdrop
          src={backdrop}
          pending={pending}
          onVisibilityChange={onBackdropVisibilityChange}
          onError={onError}
        />
      </div>
      <div class={styles.scrim} />
      <div class={styles.dim} />
      {copy && copy.title ? (
        <div key={selected} class={styles.details} data-shelf-details data-programme={programme ? "true" : "false"}>
          {copy.kicker ? <p class={styles.kicker}>{copy.kicker}</p> : null}
          <h1 class={styles.title}>{copy.title}</h1>
          {copy.meta ? <p class={styles.meta}>{copy.meta}</p> : null}
        </div>
      ) : null}
    </div>
  );
};
