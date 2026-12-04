import { useLayoutEffect, useState } from "preact/hooks";

import type { ContinueArtwork } from "../../../contracts/continueWatching";
import type { ContinueItem } from "../../../contracts/launcher";
import { cardArtwork } from "../../../shared/continueWatchingArtwork";
import type { HomeEnvironment } from "../../types";

// Choose a programme's backdrop: a looked-up backdrop first, then the feed's own artwork,
// skipping URLs that already failed for this item.
export const useProgrammeBackdrop = (env: HomeEnvironment, item: ContinueItem | undefined) => {
  const service = env.runtime.continueWatching;
  const [resolved, setResolved] = useState<{ item: ContinueItem; result: ContinueArtwork }>();
  const [failed, setFailed] = useState<{ item: ContinueItem; urls: readonly string[] }>();
  useLayoutEffect(() => {
    if (item) {
      return service.watchBackdrop?.(item, (result) => setResolved({ item, result }));
    }
  }, [item, service]);
  const lookup = resolved?.item === item ? resolved?.result : undefined;
  const awaitingArtwork = !!service.watchBackdrop && lookup?.status !== "ready";
  const backdrop =
    item &&
    !awaitingArtwork &&
    [
      lookup?.status === "ready" ? lookup.url : undefined,
      item.backdropImage,
      ...cardArtwork(item).map(({ src }) => src),
    ].find((url) => url && (failed?.item !== item || !failed.urls.includes(url)));
  const onError = (url: string) => {
    if (item) {
      setFailed((previous) => ({ item, urls: [...(previous?.item === item ? previous.urls : []), url] }));
    }
  };
  return { backdrop: backdrop || undefined, pending: Boolean(item && awaitingArtwork), onError };
};
