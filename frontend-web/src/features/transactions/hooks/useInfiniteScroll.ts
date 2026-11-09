import { useEffect, useRef } from "react";

// Calls `onLoadMore` whenever the sentinel element scrolls into view.
// Attach `sentinelRef` to an empty element at the bottom of the list, and
// `scrollRef` to the container that scrolls (leave it unattached to use the viewport).
export function useInfiniteScroll<T extends HTMLElement = HTMLDivElement>(
  onLoadMore: () => void,
  enabled: boolean
) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<T | null>(null);
  // Keep the latest callback without re-creating the observer each render.
  const callbackRef = useRef(onLoadMore);
  useEffect(() => {
    callbackRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !enabled) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) callbackRef.current();
      },
      { root: scrollRef.current, rootMargin: "200px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled]);

  return { scrollRef, sentinelRef };
}
