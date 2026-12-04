import type { ContinueItem, InputSource, InstalledApp } from "../../../contracts/launcher";

const APP_KEY_PREFIX = "app:";
const CONTINUE_KEY_PREFIX = "continue:";
const INPUT_KEY_PREFIX = "input:";

export type ShelfSubject =
  | { readonly kind: "programme"; readonly item: ContinueItem }
  | { readonly kind: "app"; readonly app: InstalledApp; readonly item?: ContinueItem }
  | { readonly kind: "input"; readonly source: InputSource };

interface Inventory {
  readonly apps: readonly InstalledApp[];
  readonly inputs: readonly InputSource[];
  readonly items: readonly ContinueItem[];
}

// The focused Home control decides what the shelf shows: a programme, the newest
// programme of a focused app, or the focused input. Header controls keep the shelf empty.
export const getShelfSubject = (selected: string, inventory: Inventory): ShelfSubject | null => {
  if (selected.startsWith(CONTINUE_KEY_PREFIX)) {
    const item = inventory.items.find((item) => CONTINUE_KEY_PREFIX + item.key === selected);
    return item ? { kind: "programme", item } : null;
  }
  if (selected.startsWith(APP_KEY_PREFIX)) {
    const id = selected.slice(APP_KEY_PREFIX.length);
    const app = inventory.apps.find((app) => app.id === id);
    return app ? { kind: "app", app, item: inventory.items.find((item) => item.sourceId === id) } : null;
  }
  if (selected.startsWith(INPUT_KEY_PREFIX)) {
    const source = inventory.inputs.find((source) => INPUT_KEY_PREFIX + source.type + ":" + source.number === selected);
    return source ? { kind: "input", source } : null;
  }
  return null;
};

export const shelfProgramme = (subject: ShelfSubject | null) => {
  if (subject?.kind === "programme") {
    return subject.item;
  }
  return subject?.kind === "app" ? subject.item : undefined;
};
