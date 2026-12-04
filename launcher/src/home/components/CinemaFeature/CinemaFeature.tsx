import type { ContinueItem } from "../../../contracts/launcher";
import { useStoreSelector } from "../../../shared/hooks/useStore";
import type { HomeEnvironment } from "../../types";

import { CinemaBackdrop } from "./CinemaBackdrop";
import styles from "./CinemaFeature.module.css";
import { CinemaProgrammeDetails } from "./CinemaProgrammeDetails";
import { useProgrammeBackdrop } from "./useProgrammeBackdrop";

interface Props {
  env: HomeEnvironment;
  items: readonly ContinueItem[];
  onBackdropVisibilityChange(visible: boolean): void;
}

export const CinemaFeature = ({ env, items, onBackdropVisibilityChange }: Props) => {
  const selected = useStoreSelector(env.state, (state) => (state.active ? state.selected : ""));
  const item = items.find((item) => "continue:" + item.key === selected);
  const { backdrop, pending, onError } = useProgrammeBackdrop(env, item);
  return (
    <div class={styles.feature} aria-hidden="true">
      <CinemaBackdrop
        src={backdrop}
        pending={pending}
        onVisibilityChange={onBackdropVisibilityChange}
        onError={onError}
      />
      {item && <CinemaProgrammeDetails env={env} item={item} />}
    </div>
  );
};
