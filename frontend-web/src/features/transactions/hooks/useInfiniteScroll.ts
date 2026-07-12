import { useEffect, useRef, type RefObject } from "react";

// Calls `onLoadMore` whenever the returned sentinel element scrolls into view.
// Attach the ref to an empty element placed at the bottom of the list.
// Pass `rootRef` when the list scrolls inside a fixed-height container rather
// than the viewport.
export function useInfiniteScroll<T extends HTMLElement = HTMLDivElement>(
  onLoadMore: () => void,
  enabled: boolean,
  rootRef?: RefObject<HTMLElement | null>
) {
  const sentinelRef = useRef<T | null>(null);
  // Keep the latest callback without re-creating the observer each render.
  const callbackRef = useRef(onLoadMore);
  callbackRef.current = onLoadMore;

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !enabled) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) callbackRef.current();
      },
      { root: rootRef?.current ?? null, rootMargin: "200px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, rootRef]);

  return sentinelRef;
}
