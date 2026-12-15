"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { resultLanding } from "@/lib/sakuga";

/**
 * The gold card at the top of every result. When a play has just finished,
 * it lands (`resultLanding`): it drops from above and slams down. A result
 * restored after a refresh shows as it is.
 */
export function ResultCard({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  // Before paint, so a card that will land never shows in place first.
  useLayoutEffect(() => resultLanding(ref.current), []);
  return (
    <section ref={ref} className="sheet--gold mt-8 rounded-card p-6 sm:p-8">
      {children}
    </section>
  );
}
