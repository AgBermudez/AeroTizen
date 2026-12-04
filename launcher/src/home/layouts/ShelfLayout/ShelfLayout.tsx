import { ShelfFeature } from "../../components/ShelfFeature/ShelfFeature";
import type { HomeLayoutSectionsProps, HomeLayoutView } from "../types";

import styles from "./ShelfLayout.module.css";

const ShelfSections = ({ definition, sections }: HomeLayoutSectionsProps) => (
  <>
    {[...definition.main, ...definition.belowFold].map((section) => (
      <div key={section} class={styles.section} hidden={!sections[section].visible}>
        {sections[section].content}
      </div>
    ))}
  </>
);

export const shelfLayout: HomeLayoutView = {
  Backdrop: ShelfFeature,
  Sections: ShelfSections,
  rootClass: styles.home,
  showProgrammeDetails: true,
};
