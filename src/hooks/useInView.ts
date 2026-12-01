import { RefObject, useEffect, useState } from 'react';

/**
 * Lightweight IntersectionObserver hook used to pause offscreen CSS/canvas animations
 * without scroll listeners or layout-thrashing bounding-rect reads.
 */
export function useInView(
  ref: RefObject<Element | null>,
  rootMargin: string = '120px 0px',
  initialValue: boolean = false
): boolean {
  const [inView, setInView] = useState<boolean>(initialValue);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setInView(visible);
      },
      { rootMargin, threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return inView;
}
