import type { MessageKey } from "./i18n/catalogues";

export type HomeSection = "apps" | "continueWatching" | "inputs";
export type HomeAppArrangement = "grid" | "scroll";

export interface HomeLayoutDefinition {
  // Scroll every row after the first to the same height, so the feature above the first row gives way.
  readonly alignRowsBelowFirst: boolean;
  readonly appArrangement: HomeAppArrangement | "preference";
  readonly backdropLookup: boolean;
  readonly belowFold: readonly HomeSection[];
  readonly dockInputsWhenSpaceAllows: boolean;
  readonly labelKey: MessageKey;
  readonly main: readonly HomeSection[];
  readonly scroll: "offset" | "native";
}

const homeLayouts = {
  standard: {
    appArrangement: "preference",
    alignRowsBelowFirst: false,
    backdropLookup: false,
    belowFold: [],
    dockInputsWhenSpaceAllows: true,
    labelKey: "appearance.standardLayout",
    main: ["apps", "continueWatching", "inputs"],
    scroll: "offset",
  },
  cinema: {
    appArrangement: "scroll",
    alignRowsBelowFirst: false,
    backdropLookup: true,
    belowFold: ["apps", "inputs"],
    dockInputsWhenSpaceAllows: false,
    labelKey: "appearance.cinemaLayout",
    main: ["continueWatching"],
    scroll: "native",
  },
  shelf: {
    appArrangement: "grid",
    alignRowsBelowFirst: true,
    backdropLookup: true,
    belowFold: ["continueWatching", "inputs"],
    dockInputsWhenSpaceAllows: false,
    labelKey: "appearance.shelfLayout",
    main: ["apps"],
    scroll: "offset",
  },
} as const satisfies Readonly<Record<string, HomeLayoutDefinition>>;

export type HomeLayoutId = keyof typeof homeLayouts;

export const DEFAULT_HOME_LAYOUT: HomeLayoutId = "standard";
export const HOME_LAYOUT_IDS: readonly HomeLayoutId[] = Object.keys(homeLayouts) as HomeLayoutId[];
export const HOME_LAYOUT_OPTIONS = HOME_LAYOUT_IDS.map((value) => ({ value, labelKey: homeLayouts[value].labelKey }));

export const getHomeLayout = (id: HomeLayoutId): HomeLayoutDefinition => homeLayouts[id];

export const usesHomeAppRail = (settings: { homeAppLayout: HomeAppArrangement; homeLayout: HomeLayoutId }) => {
  const { appArrangement } = getHomeLayout(settings.homeLayout);
  return appArrangement === "scroll" || (appArrangement === "preference" && settings.homeAppLayout === "scroll");
};
